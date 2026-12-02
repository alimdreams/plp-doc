# Contract: Gallery, mobile carousel and lightbox UI

Public entries from `@features/auctions`:

```ts
export { Gallery } from "@features/auctions/components/detail/gallery";                       // unchanged name and props
export { LazyGalleryLightbox as GalleryLightbox } from "@features/auctions/components/detail/gallery-lightbox-lazy";
export type { GalleryLightboxProps } from "@features/auctions/components/detail/gallery-lightbox";
```

`Gallery({ images, name })` is rendered by `AuctionDetailShell` (unchanged). States and types: [data-model.md](../data-model.md). Decisions: [research.md](../research.md).

---

## Copy (`AUCTION_COPY.gallery`, `features/auctions/constants.ts`)

| Key | Value (Spanish, exact) |
|---|---|
| `region` | `"Galería de imágenes"` |
| `viewAll` | `(total: number) => \`Ver galería (${total})\`` |
| `more` | `(hidden: number) => \`+${hidden} fotos\`` |
| `moreLabel` | `(hidden: number) => \`, y ${hidden} fotos más\`` (appended to the "+N" tile's `aria-label`) |
| `openImage` | `(n: number, total: number) => \`Ampliar imagen ${n} de ${total}\`` |
| `counter` | `(n: number, total: number) => \`${n} de ${total}\`` (viewer) |
| `counterShort` | `(n: number, total: number) => \`${n} / ${total}\`` (mobile pill) |
| `alt` | `(name: string, n: number) => \`${name} - imagen ${n}\`` |
| `previous` | `"Imagen anterior"` |
| `next` | `"Imagen siguiente"` |
| `close` | `"Cerrar"` |
| `thumbnail` | `(n: number) => \`Ver imagen ${n}\`` |
| `thumbnails` | `"Miniaturas"` |
| `carousel` | `"carrusel"` (roledescription) |
| `slide` | `"diapositiva"` (roledescription) |
| `dialogTitle` | `(name: string) => \`Galería de imágenes: ${name}\`` (sr-only) |

## `Gallery` (root, `"use client"`)

```text
<section aria-label="Galería de imágenes" data-testid="gallery" class="@container/gallery mb-4 min-[1200px]:mb-6"
         onPointerEnter/onFocus/onTouchStart → loadGalleryLightbox() once>
  <GalleryBento  … class="hidden @min-[640px]/gallery:grid" />          data-testid="gallery-bento"
  <GalleryMobileCarousel … class="@min-[640px]/gallery:hidden" />       data-testid="gallery-carousel"
  {hasOpened && <LazyGalleryLightbox … />}
</section>
```

- `images.length === 0` → returns `null` (FR-019).
- One `useGalleryLightbox(images.length)` instance; both layouts call `openAt(index, event.currentTarget)`.

## `GalleryBento` (presentational, no state)

Props: `{ images: string[]; name: string; onOpen(index: number, trigger: HTMLElement): void; className?: string }`.

- Wrapper: `relative grid w-full grid-cols-[3fr_3fr_2fr_2fr] grid-rows-2 gap-2 overflow-hidden rounded-lg aspect-[13/7] max-h-[440px]` (owner 2026-11-27: the two hero columns are wider, `3fr` each, than the two small columns, `2fr` each).
- One `<button type="button" data-testid="gallery-tile" data-index={i}>` per `bentoLayout(count).tiles` entry, class `group relative overflow-hidden bg-muted cursor-pointer {placement} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset`.
  - `<Image src alt={copy.alt(name, i+1)} width height unoptimized className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100" loading={hero ? "eager" : "lazy"} fetchPriority={hero ? "high" : undefined} />`
  - Magnifier overlay `<span aria-hidden class="… opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">` with `ZoomIn` icon.
  - `aria-label={copy.openImage(i+1, count) + (isLast && hiddenCount > 0 ? copy.moreLabel(hiddenCount) : "")}`.
  - "+N fotos": `<span aria-hidden data-testid="gallery-more" class="absolute inset-0 flex items-center justify-center bg-black/55 text-lg font-semibold text-white">` on the last tile when `hiddenCount > 0`.
- "Ver galería (N)" (`count >= 2`): `<button type="button" data-testid="gallery-view-all">` absolutely positioned at the hero's bottom-right: inside the hero tile's area, so place it as a sibling positioned in the grid cell (`col-start-1 col-end-3 row-start-1 row-end-3 self-end justify-self-end m-3 z-10`), class `inline-flex items-center gap-2 rounded-full bg-black/70 px-4 py-2 text-sm font-medium text-white backdrop-blur-sm hover:bg-black/80`. For `count === 2` the hero is the left half (same cell). Opens index 0.
  - Implementation note (2026-11-27): the button lives in a `pointer-events-none absolute inset-0` overlay grid with the same column template, inside a `col-span-2 row-span-2` cell with `flex items-end justify-end p-3`; the button itself is `pointer-events-auto`. A grid sibling with explicit placement would push the auto-placed tiles out of their cells.

## `GalleryMobileCarousel` (`"use client"`)

Props: `{ images; name; onOpen(index, trigger); className? }`.

```text
<div class="relative" role="region" aria-roledescription="carrusel" aria-label="Galería de imágenes">
  <ul data-testid="gallery-carousel-track" class="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-lg [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
    <li role="group" aria-roledescription="diapositiva" aria-label="K de N" class="w-full shrink-0 snap-center">
      <button type="button" aria-label="Ampliar imagen K de N" class="block w-full">
        <Image … class="aspect-[4/3] w-full object-cover" loading eager/high only for K=1 />
      </button>
    </li> …
  </ul>
  {count >= 2 && <span aria-hidden data-testid="gallery-counter" class="absolute left-3 bottom-3 rounded-full bg-black/70 px-2.5 py-1 text-xs font-medium text-white tabular-nums">K / N</span>}
  <button type="button" data-testid="gallery-zoom" aria-label="Ampliar imagen K de N" class="absolute right-3 bottom-3 grid size-11 place-items-center rounded-full bg-black/70 text-white"><ZoomIn/></button>
</div>
```

- `activeIndex` updates from the track's `scroll` event (rAF-throttled): `Math.round(scrollLeft / clientWidth)`, clamped; `clientWidth === 0` → keep the current value.
- The zoom button opens `activeIndex`; a slide's button opens its own index.

## `GalleryLightbox` (`"use client"`, loaded lazily)

Frame: `DialogPrimitive` from `@base-ui/react/dialog` (research R6).

```text
Root(open, onOpenChange)
└ Portal
  ├ Backdrop  class="fixed inset-0 z-[100] bg-black/90 data-open:animate-in data-open:fade-in-0 motion-reduce:animate-none"
  └ Popup     class="fixed inset-0 z-[101] flex flex-col text-white outline-none" finalFocus={returnFocusRef} data-testid="gallery-lightbox"
     ├ Title (sr-only) "Galería de imágenes: {name}"
     ├ header  class="flex h-14 items-center justify-between px-4"
     │   ├ <p aria-live="polite" aria-atomic="true" data-testid="lightbox-counter" class="text-sm tabular-nums">K de N</p>
     │   └ Close  aria-label="Cerrar" class="grid size-11 place-items-center rounded-full hover:bg-white/10"  (XIcon)
     ├ main    class="relative min-h-0 flex-1"
     │   ├ Swiper data-testid="lightbox-main" (R5 options) class="size-full"
     │   │   └ SwiperSlide zoom ×N → <Image width=1600 height=1200 unoptimized loading="lazy" (eager for initialIndex) className="max-h-full w-auto object-contain mx-auto" alt />
     │   ├ prev button aria-label="Imagen anterior" class="absolute left-2 top-1/2 z-10 -translate-y-1/2 size-11 … max-[639px]:hidden"   (count >= 2)
     │   └ next button aria-label="Imagen siguiente" … right-2 …                                                                   (count >= 2)
     └ footer  (count >= 2) class="px-4 pb-4 pt-2"
         └ Swiper data-testid="lightbox-thumbs" aria-label="Miniaturas" slidesPerView="auto" spaceBetween=8 watchSlidesProgress
             └ SwiperSlide class="!w-16 sm:!w-20 opacity-50 [&.swiper-slide-thumb-active]:opacity-100 [&.swiper-slide-thumb-active]:ring-2 ring-white rounded-md overflow-hidden"
                 └ <button type="button" aria-label="Ver imagen n" aria-current={n-1 === active ? "true" : undefined}> <Image 96×72 lazy object-cover alt="" /> </button>
```

Behavior:

| Input | Result |
|---|---|
| open with `initialIndex = k` | main `initialSlide = k`, counter "k+1 de N", thumbs active k |
| → / "Imagen siguiente" / swipe left | next slide; disabled on the last |
| ← / "Imagen anterior" / swipe right | previous slide; disabled on the first |
| thumbnail n | `mainSwiper.slideTo(n-1)` (Thumbs does this on click) |
| double-click / double-tap / pinch | zoom toggle up to 3×; reset on slide change (Swiper default) |
| Esc / Cerrar / backdrop | `onOpenChange(false)`; focus → `returnFocusRef.current` |
| `prefers-reduced-motion: reduce` | `speed = 0` |
| `count === 1` | no arrows, no thumbs footer; counter "1 de 1" |

Arrow buttons are hidden below a 640 px viewport (swipe is the touch affordance; ←/→ still work there through Swiper `Keyboard`). From 640 px they are visible and focusable.

## `GalleryTrigger` (my-auctions, changed)

- With photos: `<button type="button" aria-label="Ver galería de fotos">` (same cover image and hover overlay as today) → `setOpen(true)`; renders `<GalleryLightbox images name open initialIndex={0} onOpenChange={setOpen} returnFocusRef={buttonRef} />` from `@features/auctions` only after the first open.
- Without photos: plain image, no button (unchanged).

## Test ids

`gallery`, `gallery-bento`, `gallery-tile` (+ `data-index`), `gallery-more`, `gallery-view-all`, `gallery-carousel`, `gallery-carousel-track`, `gallery-counter`, `gallery-zoom`, `gallery-lightbox`, `lightbox-counter`, `lightbox-main`, `lightbox-thumbs`.
