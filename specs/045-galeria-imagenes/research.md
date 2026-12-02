# Research: Auction Detail Image Gallery (045)

**Date**: 2026-11-27 | **Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

Each item records the decision, why, and what else was considered. Codebase facts were read from the files named and confirmed with `rg`.

---

## R1. Current state and blast radius

**Facts**:
- `features/auctions/components/detail/gallery.tsx` (`"use client"`): Swiper `Navigation` + `Thumbs`; a vertical 4-thumb strip shown from 1200 px (`hidden min-[1200px]:block`) and a looping main slider, `aspect-[4/3]` (≈ 580 px tall in the ≈ 773 px left column at 1200 px). First image `loading="eager"` + `fetchPriority="high"`; alt `${name} - imagen ${n}`; `unoptimized`; `null` without images.
- Rendered once by `features/auctions/components/detail/auction-detail-shell.tsx` (`<Gallery images name />`), the shell used by `AuctionDetailPage` (015), `SealedDetailPage` (016) and `MultipleDetailPage` (017). One change covers the three pages.
- Exported as `Gallery` from `features/auctions/index.ts` and reused by `features/my-auctions/components/gallery-trigger.tsx`, which puts the whole `Gallery` inside a `Dialog`.
- Tests that reference it: `features/auctions/__tests__/gallery.test.tsx` (mocks `swiper/react`), `features/my-auctions/__tests__/gallery-trigger.test.tsx` (expects `gallery-main`), and two tests that mock it by path (`auction-detail-shell.test.tsx`, `auction-detail-page.test.tsx` mock `@features/auctions/components/detail/gallery` → keep the module path and the `Gallery` name so those mocks keep working).
- `features/multiple-auction-room/components/gallery-carousel.tsx` is a Swiper-in-base-UI-dialog precedent (scroll lock via `documentElement.style.overflow`, `[&.swiper-button-disabled]:hidden`). Out of scope; patterns only.

**Decision**: Keep the module path `features/auctions/components/detail/gallery.tsx` and the `Gallery({ images, name })` signature; rewrite its internals. The shell does not change.

## R2. Grid/carousel switch: container query at 640 px, both rendered, CSS decides

**Decision**: The `Gallery` root is a Tailwind v4 named container (`@container/gallery`). It renders both the bento grid and the mobile carousel in the HTML; CSS shows one:
- grid: `hidden @min-[640px]/gallery:grid`
- carousel: `@min-[640px]/gallery:hidden`

**Rationale**:
- Works without JavaScript and without a hydration mismatch (043): no `matchMedia` branch in render.
- The gallery area is the left column: ≈ 720 px at a 768 px viewport (`px-6`), ≈ 773 px at 1200 px, ≈ 920 px at 1440 px. 640 px gives the grid to tablets and desktops and the carousel to phones (375–639 px). A container query, not a viewport breakpoint, so the same component behaves right if mounted in a narrower place later.
- Lazy images inside `display:none` are not fetched by browsers, so the hidden layout costs no extra photo requests. The first photo is eager in both layouts with the **same URL**, so the browser fetches it once.

**Alternatives**: a viewport `min-[768px]` breakpoint (couples the gallery to the page layout); JS `matchMedia` render (breaks no-JS HTML and causes a layout flash).

## R3. Bento grid layout (static HTML, no Swiper)

**Decision** (owner, 2026-11-27): CSS grid `grid-cols-[3fr_3fr_2fr_2fr] grid-rows-2 gap-2` (the hero's two columns are wider than the two small columns; was four equal columns), box `aspect-[13/7] max-h-[440px] w-full` (≈ 416 px at 773 px wide, capped at 440 px on wider columns). A pure function `bentoLayout(count)` returns the visible tiles with their span classes and the hidden count:

| Count | Tiles (index → grid placement) | Hidden |
|---|---|---|
| 1 | 0 → `col-span-4 row-span-2` | 0 |
| 2 | 0, 1 → `col-span-2 row-span-2` | 0 |
| 3 | 0 → `col-span-2 row-span-2`; 1, 2 → `col-span-2 row-span-1` | 0 |
| 4 | 0 → `col-span-2 row-span-2`; 1 → `col-span-2 row-span-1`; 2, 3 → `col-span-1 row-span-1` | 0 |
| ≥5 | 0 → `col-span-2 row-span-2`; 1–4 → `col-span-1 row-span-1` | `count − 5` |

Cell shape (owner decision, `plan.md` #3, resolved 2026-11-27): with `grid-cols-[3fr_3fr_2fr_2fr]` at a 773 px gallery area (749 px of columns after the 8 px gaps, 416 px box), the hero is ≈ 457 × 416 px (≈ 1.10:1) and the small tiles are ≈ 150 × 204 px (≈ 0.73:1). A 4:3 photo is cropped by `object-cover` by ≈ 17% of its width in the hero and ≈ 45% in a small tile (with the previous equal columns: ≈ 0.93:1 everywhere, ≈ 30%). The lightbox shows the whole photo.

The 4-photo layout (wide tile on top, two below) fills the 4×2 grid with no empty cell and keeps the hero dominant. Rounded corners only on the grid's outer corners (`rounded-lg overflow-hidden` on the grid wrapper) for a single-card look.

Each tile is a `<button type="button">` wrapping a `next/image` (`object-cover size-full`). Hover: `group-hover:scale-[1.03] transition-transform duration-300 motion-reduce:transform-none motion-reduce:transition-none`; magnifier overlay (`lucide-react` `Search`/`ZoomIn`) fades in on `group-hover` and `group-focus-visible`. "+N fotos": absolute overlay `bg-black/55 text-white` with the text, `aria-hidden` (the button label already says "Ampliar imagen 5 de 12"; an extra sr-only "y 7 fotos más" is added to the label instead, see contract).

**Alternatives**: Swiper grid (needless JS, no-JS breakage); masonry (uneven with 4:3 photos).

## R4. Mobile carousel: CSS scroll-snap, not Swiper

**Decision**: `<ul>` with `flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain scrollbar-none` and `<li class="w-full shrink-0 snap-center">`, `aspect-[4/3]`. Counter computed client-side from `scrollLeft / clientWidth` (rounded) in a `scroll` listener throttled with `requestAnimationFrame`; `scrollend` is not required.

**Rationale**: Zero library JS on the page (SC-003); native, smooth momentum swipe on iOS/Android; it scrolls without JavaScript (FR-008); no Swiper CSS/JS before the viewer opens. The counter pill is `aria-hidden` (visual only); each slide is `aria-roledescription="diapositiva"` + `aria-label="K de N"` inside a region `aria-roledescription="carrusel"` labelled "Galería de imágenes", so screen readers get position without a noisy live region on every scroll.

**Alternatives**: Swiper (≈ 40 KB+ JS before the viewer, needs JS to render slides correctly); a custom touch handler (reinventing scroll-snap).

## R5. Viewer engine: Swiper in a base UI dialog, no loop

**Decision**: The viewer (`GalleryLightbox`) uses Swiper 14 (already a dependency) with modules `Navigation`, `Keyboard`, `Zoom`, `Thumbs`, `A11y`:
- main: `initialSlide={index}`, `slidesPerView={1}`, `spaceBetween={16}`, `keyboard={{ enabled: true }}`, `zoom={{ maxRatio: 3, toggle: true }}`, `lazyPreloadPrevNext={1}`, `loop={false}`, `navigation` bound to our own buttons, `thumbs={{ swiper: thumbs, autoScrollOffset: 1 }}`, `a11y={{ enabled: true, containerRoleDescriptionMessage: "carrusel", itemRoleDescriptionMessage: "diapositiva", slideLabelMessage: "{{index}} de {{slidesLength}}" }}`, `speed` 300 (0 with reduced motion).
- thumbs: `slidesPerView="auto"`, `spaceBetween={8}`, `watchSlidesProgress`, `freeMode` not needed; active thumb styled through `[&.swiper-slide-thumb-active]`.

**No loop**: loop clones slides, which breaks the "K de N" mental model at the seam, duplicates images (extra requests), has known interaction issues with `Zoom` and `Thumbs` sync, and makes `initialSlide` index mapping harder. Disabled arrows at the ends are clearer for a finite photo set.

**Verified in `node_modules/swiper` (14.2.0)**: `modules/index.d.ts` exports `Keyboard`, `Zoom`, `A11y`; `modules/zoom/zoom.d.ts` has `maxRatio`, `toggle`, `limitToOriginalSize`, `panOnMouseMove`; `swiper-react.d.ts` `SwiperSlide` has `zoom?: boolean` ("enables additional wrapper required for zoom mode"); `types/options.d.ts` has `lazyPreloadPrevNext`; `shared/swiper-core.mjs` `unlazy()` removes `loading="lazy"` from neighbour slides' images; `modules/thumbs/thumbs.d.ts` has `autoScrollOffset`.

**CSS**: add `@import "swiper/css/zoom";` to `app/globals.css` next to the existing Swiper imports (it styles `.swiper-zoom-container`). `swiper/css/thumbs` is not needed (active thumb styled with our own classes). Global CSS is small and already loaded; only the viewer's JS is deferred.

**Alternatives**: a hand-written viewer with CSS scroll-snap (pinch zoom and pan would need a gesture library); `yet-another-react-lightbox` / PhotoSwipe (new dependency, constitution I).

## R6. Viewer frame: base UI Dialog primitive, controlled

**Decision**: Use `Dialog as DialogPrimitive` from `@base-ui/react/dialog` directly (same as the room's `gallery-carousel.tsx`), because `@/components/ui/dialog`'s `DialogContent` carries centered/`max-w`/`bg-popover` classes and its own close button that would all need overriding:
- `DialogPrimitive.Root open onOpenChange` (controlled by the gallery).
- `Backdrop`: `fixed inset-0 z-[100] bg-black/90` (explicit color; the theme has no `bg-popover` token).
- `Popup`: `fixed inset-0 z-[101] flex flex-col text-white outline-none`, `aria-label` via `DialogPrimitive.Title` (sr-only "Galería de imágenes: {name}"), `finalFocus={returnFocusRef}` so focus returns to the exact tile or button that opened it (`DialogPopup.d.ts` accepts `finalFocus?: boolean | RefObject<HTMLElement | null> | fn`).
- Header: counter `<p aria-live="polite" aria-atomic="true">K de N</p>`, `DialogPrimitive.Close` `size-11` (44 px) `aria-label="Cerrar"`.
- Scroll lock: base UI `Dialog` locks body scroll when modal (default `modal`). Confirm in a quickstart step; fall back to the room's `documentElement.style.overflow` effect only if the test page still scrolls.
- Esc: base UI closes on Esc. Swiper's `Keyboard` handles ←/→ only, no conflict.

## R7. Lazy loading the viewer

**Decision**: `features/auctions/components/detail/gallery-lightbox-lazy.tsx` exports:
- `loadGalleryLightbox = () => import("@features/auctions/components/detail/gallery-lightbox")`;
- `LazyGalleryLightbox = dynamic(() => loadGalleryLightbox().then((m) => m.GalleryLightbox), { ssr: false })`.

`Gallery` mounts `<LazyGalleryLightbox>` only after the first open (`hasOpened` state), and calls `loadGalleryLightbox()` on the root's `pointerenter`/`focus`/`touchstart` (once) to warm the chunk. `next/dynamic` with `ssr: false` is documented for Client Components in `node_modules/next/dist/docs/01-app/02-guides/lazy-loading.md` ("`ssr: false` option will only work for Client Components"). No other file in the repo uses `next/dynamic` yet; this is the first.

**Rationale**: SC-003 — Swiper (core + 5 modules) and the viewer stay out of the detail's initial JS. First-open latency is hidden by the intent prefetch.

## R8. Images and LCP

**Decision**: Keep `next/image` with `unoptimized` (remote bucket, as today). First photo in grid and carousel: `loading="eager"` + `fetchPriority="high"`; everything else `loading="lazy"`. Do not use `priority` (deprecated in Next 16, `image.md` §priority) or `preload` (docs: not with `loading`/`fetchPriority`). `width`/`height` intrinsic hints: grid hero 800×600, tiles 400×300, carousel 800×600, viewer 1600×1200, thumbs 96×72; CSS controls the rendered size. `sizes` is irrelevant with `unoptimized`.

## R9. Accessibility

- Grid: `<section aria-label="Galería de imágenes">` (shared root); tiles are buttons with `aria-label="Ampliar imagen {n} de {N}"` (+ ", y {k} fotos más" on the "+N" tile); images inside keep their alt (the button label wins as accessible name; alt stays for no-CSS/SEO).
- "Ver galería (N)" button: visible text, icon `aria-hidden`.
- Carousel: region with `aria-roledescription="carrusel"`, slides `role="group"` `aria-roledescription="diapositiva"` `aria-label="K de N"`; the photo button labelled "Ampliar imagen K de N".
- Viewer: dialog labelled; Swiper `A11y` sets slide roles/labels in Spanish; counter `aria-live="polite"`; arrows `aria-label` "Imagen anterior/siguiente" and `disabled` at the ends (Swiper adds `swiper-button-disabled` + `aria-disabled`; style with `disabled:` and `[&.swiper-button-disabled]:opacity-30`); thumbs are buttons "Ver imagen {n}" with `aria-current="true"` on the active one.
- Reduced motion: tiles use `motion-reduce:` utilities; viewer `speed` 0 when `matchMedia("(prefers-reduced-motion: reduce)")` matches (read in an effect, not render; **deviation 2026-11-27**: read once in a lazy `useState` initializer on mount instead, because a `setState` inside an effect fails `react-hooks` lint. The viewer body mounts only inside the client-only dialog portal, so this never runs on the server). Motion (`@shared/animations`) is not needed: the dialog fade uses the backdrop's `data-open:animate-in fade-in-0` utilities already used by `dialog.tsx`, which `motion-reduce:animate-none` disables.
- Focus ring visible on every tile/button (`focus-visible:ring-2 ring-offset-2`).

## R10. "Mis subastas" trigger

**Decision**: `GalleryTrigger` keeps its cover button (`aria-label` "Ver galería de fotos", hover overlay) but no longer renders `Dialog` + `Gallery`. It owns `open` state and renders `<LazyGalleryLightbox images name open initialIndex={0} onOpenChange returnFocusRef />`, exported from `@features/auctions` as `GalleryLightbox` (the lazy one). The `Gallery` export stays (used by the detail shell through its module path).

**Copy** stays in `AUCTION_COPY.gallery` (`features/auctions/constants.ts`); `CARD_COPY.gallery` in my-auctions is unchanged.
