---

description: "Task list for 045 Auction Detail Image Gallery"

---

# Tasks: Auction Detail Image Gallery

**Input**: Design documents from `specs/045-galeria-imagenes/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/gallery-ui.md, quickstart.md

**Tests**: Required (Strict TDD, constitution VII). Every test task is written first and must fail (red) before its implementation task. Vitest + RTL, colocated `__tests__/`; Playwright + axe for E2E. All imports and `vi.mock` paths use `@` aliases (`@features/*`, `@shared/*`, `@core/*`, `@app/*`, `@/*`), never relative paths.

**Organization**: Foundations (copy, layout fn, hook) → US1 bento grid → US3 mobile carousel → US2 + US4 lightbox (browse + zoom, one component) → root wiring → US5 "Mis subastas" → polish. The exact DOM, classes, copy and test ids are in `contracts/gallery-ui.md`; follow them literally.

**Shell rules for every task**: use `rg`, `fd`, `bat`, `eza`, `sd` (never `grep`, `find`, `cat`, `ls`, `sed`). Never run `next build` in the main tree. Never `prettier --write` whole files. No git commits.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US5 from spec.md

---

## Phase 1: Setup

- [x] T001 Read `node_modules/next/dist/docs/01-app/02-guides/lazy-loading.md` (`next/dynamic`, `ssr: false` only in Client Components) and `node_modules/next/dist/docs/01-app/03-api-reference/02-components/image.md` (§`loading`, §`preload`, §`priority` deprecated). Confirm research R7/R8; record any deviation in `specs/045-galeria-imagenes/research.md`.
- [x] T002 [P] Confirm Swiper 14 API used by research R5: `rg -n "Zoom|Keyboard|A11y|Thumbs|Navigation" node_modules/swiper/modules/index.d.ts`, `rg -n "maxRatio|toggle" node_modules/swiper/modules/zoom/zoom.d.ts`, `rg -n "autoScrollOffset" node_modules/swiper/modules/thumbs/thumbs.d.ts`, `rg -n "lazyPreloadPrevNext" node_modules/swiper/types/options.d.ts`, `rg -n "zoom\?: boolean" node_modules/swiper/swiper-react.d.ts`, `rg -n "finalFocus" node_modules/@base-ui/react/dialog/popup/DialogPopup.d.ts`. Every command must print a match.
- [x] T003 Add `@import "swiper/css/zoom";` to `app/globals.css` on the line after `@import "swiper/css/effect-fade";` (one-line edit with Edit; do not reformat the file).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Copy, the pure layout function and the viewer-state hook. Every story depends on them.

### Tests first (red)

- [x] T004 [P] Add a `describe("AUCTION_COPY.gallery")` block to `features/auctions/__tests__/constants.test.ts`: every key and exact value of the Copy table in `contracts/gallery-ui.md` (functions called with sample args, e.g. `viewAll(12)` → `"Ver galería (12)"`, `more(7)` → `"+7 fotos"`, `moreLabel(7)` → `", y 7 fotos más"`, `openImage(3, 12)` → `"Ampliar imagen 3 de 12"`, `counter(3, 12)` → `"3 de 12"`, `counterShort(3, 12)` → `"3 / 12"`, `alt("TOYOTA YARIS", 2)` → `"TOYOTA YARIS - imagen 2"`, `thumbnail(4)` → `"Ver imagen 4"`, `dialogTitle("X")` → `"Galería de imágenes: X"`, plus the plain strings).
- [x] T005 [P] Write `features/auctions/__tests__/gallery-layout.test.ts` for `bentoLayout(count)` from `@features/auctions/lib/gallery-layout`: `0` and negative → `null`; `1` → variant `single`, one tile `{ index: 0, placement: "col-span-4 row-span-2", hero: true }`, `hiddenCount 0`; `2` → `pair`, tiles 0 and 1 both `"col-span-2 row-span-2"`; `3` → `trio`, tile 0 `"col-span-2 row-span-2"`, tiles 1–2 `"col-span-2 row-span-1"`; `4` → `quad`, tile 0 `"col-span-2 row-span-2"`, tile 1 `"col-span-2 row-span-1"`, tiles 2–3 `"col-span-1 row-span-1"`; `5` → `full`, 5 tiles, tiles 1–4 `"col-span-1 row-span-1"`, `hiddenCount 0`; `12` → `full`, 5 tiles (indexes 0–4), `hiddenCount 7`; only tile 0 has `hero: true` in every case.
- [x] T006 [P] Write `features/auctions/__tests__/use-gallery-lightbox.test.tsx` (`renderHook` from `@testing-library/react`) for `useGalleryLightbox(count)` from `@features/auctions/hooks/use-gallery-lightbox`: starts `{ status: "closed" }`, `hasOpened false`; `openAt(2, el)` → `{ status: "open", index: 2 }`, `hasOpened true`, `returnFocusRef.current === el`; `openAt(99, el)` with count 5 → index 4; `openAt(-1, el)` → index 0; `close()` → closed and `hasOpened` stays `true`; `openAt(1, null)` keeps `returnFocusRef.current` null.

### Implementation

- [x] T007 Add `gallery: { … }` to `AUCTION_COPY` in `features/auctions/constants.ts` (after `detail`), exactly as the Copy table in `contracts/gallery-ui.md` (arrow functions for parameterized strings) (T004 green).
- [x] T008 [P] Implement `features/auctions/lib/gallery-layout.ts`: types `BentoVariant`, `BentoTile`, `BentoLayout` and `bentoLayout(count)` per data-model §1 and research R3. Placement strings are literal constants (Tailwind must see them in source). JSDoc header citing spec FR-003 (T005 green).
- [x] T009 [P] Implement `features/auctions/hooks/use-gallery-lightbox.ts` (`"use client"`): `LightboxState`, `GalleryLightboxControl`, `useGalleryLightbox(count)` with `useState` + `useRef`, clamping per data-model §2 (T006 green).

**Checkpoint**: `npx vitest run features/auctions/__tests__/constants.test.ts features/auctions/__tests__/gallery-layout.test.ts features/auctions/__tests__/use-gallery-lightbox.test.tsx` green.

---

## Phase 3: User Story 1 - Bento grid on desktop (Priority: P1) 🎯 MVP

**Goal**: Static grid with adaptive layouts, "+N fotos", "Ver galería (N)", hover affordance, every tile a button.

**Independent Test**: spec US1.

### Tests first (red)

- [x] T010 [US1] Write `features/auctions/__tests__/gallery-bento.test.tsx` for `GalleryBento` from `@features/auctions/components/detail/gallery-bento` (props `images`, `name`, `onOpen = vi.fn()`):
  - 12 images: 5 `gallery-tile` buttons with `data-index` 0–4; tile 0 has class `col-span-2 row-span-2`; `gallery-more` shows `"+7 fotos"` inside tile 4; tile 4's accessible name is `"Ampliar imagen 5 de 12, y 7 fotos más"`; tile 1's is `"Ampliar imagen 2 de 12"`.
  - images: tile 0 img `loading="eager"` + `fetchpriority="high"`; tile 1 img `loading="lazy"` and no `fetchpriority`; alt `"TOYOTA YARIS - imagen 1"`; `src` of tiles equal `images[0..4]`; every img has class `object-cover`.
  - `gallery-view-all` has text `"Ver galería (12)"`; clicking it calls `onOpen(0, <the button>)`.
  - clicking tile 3 calls `onOpen(3, <tile 3 button>)`.
  - 5 images: no `gallery-more`. 1 image: one tile with class `col-span-4`, no `gallery-view-all`. 2, 3, 4 images: tile count 2, 3, 4 with the placements of research R3.
  - root (`gallery-bento`) has classes `grid grid-cols-[3fr_3fr_2fr_2fr] grid-rows-2 aspect-[13/7] max-h-[440px]` and merges a passed `className`.
  - tile img has `motion-reduce:transition-none`.

### Implementation

- [x] T011 [US1] Implement `features/auctions/components/detail/gallery-bento.tsx` (no `"use client"` directive; it is only rendered inside the client `Gallery`): DOM, classes, labels and test ids exactly as `contracts/gallery-ui.md` §GalleryBento; uses `bentoLayout`, `AUCTION_COPY.gallery`, `next/image` (`unoptimized`, hero 800×600, tiles 400×300), `ZoomIn` from `lucide-react`, `cn` from `cn` (as `components/ui/dialog.tsx` imports it) (T010 green).

**Checkpoint**: `npx vitest run features/auctions/__tests__/gallery-bento.test.tsx` green.

---

## Phase 4: User Story 3 - Mobile swipe carousel (Priority: P1)

**Goal**: Scroll-snap carousel with "K / N" and a magnifier button.

**Independent Test**: spec US3.

### Tests first (red)

- [x] T012 [US3] Write `features/auctions/__tests__/gallery-mobile-carousel.test.tsx` for `GalleryMobileCarousel` from `@features/auctions/components/detail/gallery-mobile-carousel`:
  - region `aria-roledescription="carrusel"` labelled `"Galería de imágenes"`; one `li` per image with `aria-roledescription="diapositiva"` and `aria-label` `"1 de 3"`, `"2 de 3"`, …; track `gallery-carousel-track` has `snap-x snap-mandatory overflow-x-auto`.
  - first img eager + `fetchpriority="high"`, others lazy; alt per copy; class `object-cover`.
  - `gallery-counter` reads `"1 / 3"` and is `aria-hidden="true"`.
  - scroll: mock the track's `clientWidth` (`Object.defineProperty(track, "clientWidth", { value: 300 })`), set `track.scrollLeft = 600`, `fireEvent.scroll(track)`, flush rAF (`vi.useFakeTimers()` + `vi.advanceTimersToNextFrame()` or stub `requestAnimationFrame` to call back synchronously) → counter `"3 / 3"`; `clientWidth` 0 keeps the value.
  - clicking slide 2's button calls `onOpen(1, button)`; after scrolling to index 2, clicking `gallery-zoom` calls `onOpen(2, zoomButton)`; `gallery-zoom` accessible name follows the active index (`"Ampliar imagen 3 de 3"`).
  - 1 image: no `gallery-counter`; `gallery-zoom` still present.

### Implementation

- [x] T013 [US3] Implement `features/auctions/components/detail/gallery-mobile-carousel.tsx` (`"use client"`) per `contracts/gallery-ui.md` §GalleryMobileCarousel: `activeIndex` state, `scroll` listener via `onScroll` with a rAF guard (cancel on unmount), `next/image` 800×600 `unoptimized` (T012 green).

**Checkpoint**: `npx vitest run features/auctions/__tests__/gallery-mobile-carousel.test.tsx` green.

---

## Phase 5: User Story 2 + User Story 4 - Lightbox: browse and zoom (Priority: P1/P2)

**Goal**: Full-screen viewer with counter, arrows, keyboard, thumbs, zoom, no loop, focus return; loaded lazily.

**Independent Test**: spec US2 and US4.

### Tests first (red)

- [x] T014 [US2] Write `features/auctions/__tests__/gallery-lightbox.test.tsx` for `GalleryLightbox` from `@features/auctions/components/detail/gallery-lightbox`. Mock `swiper/react` and `swiper/modules` with alias-free package paths exactly like the current `features/auctions/__tests__/gallery.test.tsx` (record props per `data-testid` in a hoisted `Map`; `SwiperSlide` renders `<div data-testid="slide" data-zoom={String(props.zoom)}>`; modules mocked as strings `"Navigation"`, `"Keyboard"`, `"Zoom"`, `"Thumbs"`, `"A11y"`). Cases:
  - `open={false}` renders no dialog.
  - `open`, 12 images, `initialIndex={2}`: `gallery-lightbox` present with role `dialog` named `"Galería de imágenes: TOYOTA YARIS"`; `lightbox-counter` `"3 de 12"` with `aria-live="polite"`; buttons `"Cerrar"`, `"Imagen anterior"`, `"Imagen siguiente"`.
  - `lightbox-main` props match `{ modules: ["Navigation","Keyboard","Zoom","Thumbs","A11y"], initialSlide: 2, slidesPerView: 1, loop: false, lazyPreloadPrevNext: 1, keyboard: { enabled: true }, zoom: { maxRatio: 3, toggle: true } }` and `a11y` includes `containerRoleDescriptionMessage: "carrusel"`, `itemRoleDescriptionMessage: "diapositiva"`, `slideLabelMessage: "{{index}} de {{slidesLength}}"`; every main slide has `data-zoom="true"`.
  - main imgs: alt per copy, class `object-contain`, the `initialIndex` img eager, others lazy.
  - `lightbox-thumbs` props include `watchSlidesProgress: true`, `slidesPerView: "auto"`; 12 thumb buttons named `"Ver imagen 1"`…; `"Ver imagen 3"` has `aria-current="true"`.
  - thumbs sync: calling the recorded `lightbox-thumbs` `onSwiper({ destroyed: false })` inside `act` makes `lightbox-main`'s `thumbs` equal `{ swiper: instance, autoScrollOffset: 1 }`; a destroyed instance yields `swiper: null`.
  - counter follows Swiper: call the recorded `lightbox-main` `onSlideChange({ activeIndex: 5 })` in `act` → `"6 de 12"` and `"Ver imagen 6"` gets `aria-current`.
  - pressing `"Cerrar"` calls `onOpenChange(false, …)` (assert first arg `false`).
  - 1 image: no `"Imagen anterior"`/`"Imagen siguiente"`, no `lightbox-thumbs`; counter `"1 de 1"`.
  - reduced motion: stub `window.matchMedia` to match `(prefers-reduced-motion: reduce)` → `lightbox-main` `speed` 0 after effects; otherwise 300.
  - backdrop has class `bg-black/90`; close button has class `size-11`.

### Implementation

- [x] T015 [US2] Implement `features/auctions/components/detail/gallery-lightbox.tsx` (`"use client"`) per `contracts/gallery-ui.md` §GalleryLightbox and research R5/R6: `DialogPrimitive` from `@base-ui/react/dialog`; module-level `MODULES` array; navigation bound with `useState<HTMLButtonElement | null>` refs + `useMemo` (pattern of the old gallery); thumbs instance guarded against `destroyed`; `activeIndex` from `onSlideChange`; reduced motion read in `useEffect` via `window.matchMedia`; `finalFocus={returnFocusRef}`; images 1600×1200 main, 96×72 thumbs, `unoptimized`; `XIcon`, `ChevronLeft`, `ChevronRight` from `lucide-react`. Export `GalleryLightbox` and `GalleryLightboxProps` (T014 green).
- [x] T016 [US2] Create `features/auctions/components/detail/gallery-lightbox-lazy.tsx` (`"use client"`): `export const loadGalleryLightbox = () => import("@features/auctions/components/detail/gallery-lightbox");` and `export const LazyGalleryLightbox = dynamic(() => loadGalleryLightbox().then((m) => m.GalleryLightbox), { ssr: false });` with `import dynamic from "next/dynamic"`. JSDoc citing research R7. No test file of its own (covered by T017/T020).

**Checkpoint**: `npx vitest run features/auctions/__tests__/gallery-lightbox.test.tsx` green.

---

## Phase 6: Root wiring - `Gallery` (US1 + US2 + US3)

### Tests first (red)

- [x] T017 Rewrite `features/auctions/__tests__/gallery.test.tsx` for the new `Gallery` from `@features/auctions/components/detail/gallery`. Remove every old assertion (thumbs strip, `gallery-thumbs`, `gallery-main`, loop). Mock `@features/auctions/components/detail/gallery-lightbox-lazy` with `vi.mock("@features/auctions/components/detail/gallery-lightbox-lazy", () => ({ loadGalleryLightbox: vi.fn(() => Promise.resolve({})), LazyGalleryLightbox: (props) => props.open ? <div data-testid="gallery-lightbox" data-index={props.initialIndex} /> : null }))`. Cases:
  - no images → empty container.
  - root `gallery` is a `section` named `"Galería de imágenes"` with class `@container/gallery`.
  - `gallery-bento` has `hidden` and `@min-[640px]/gallery:grid`; `gallery-carousel` has `@min-[640px]/gallery:hidden`.
  - lightbox not rendered before any click.
  - clicking bento tile 3 renders `gallery-lightbox` with `data-index="3"`; clicking `gallery-view-all` → `data-index="0"`; clicking the carousel's `gallery-zoom` → `data-index="0"`.
  - `pointerenter` on the root calls `loadGalleryLightbox` once even after two events (`fireEvent.pointerEnter` twice).
- [x] T018 [P] Run `npx vitest run features/auctions/__tests__/auction-detail-shell.test.tsx features/auctions/__tests__/auction-detail-page.test.tsx` and confirm they still pass unchanged (they mock `@features/auctions/components/detail/gallery` by path; no edit expected).

### Implementation

- [x] T019 Rewrite `features/auctions/components/detail/gallery.tsx` (`"use client"`) per `contracts/gallery-ui.md` §Gallery: same export name and `GalleryProps`; `useGalleryLightbox(images.length)`; renders `GalleryBento` and `GalleryMobileCarousel` with the visibility classes, and `LazyGalleryLightbox` only when `hasOpened`, with `open={state.status === "open"}`, `initialIndex`, `onOpenChange={(open) => { if (!open) close(); }}`, `returnFocusRef`; intent prefetch via a `useRef` flag on `onPointerEnter`, `onFocus`, `onTouchStart`. Replace the JSDoc with one describing spec 045 (FR-001–FR-008, FR-014) (T017 green).

**Checkpoint**: `npx vitest run features/auctions` green.

---

## Phase 7: User Story 5 - "Mis subastas" opens the lightbox (Priority: P2)

### Tests first (red)

- [x] T020 [US5] Update `features/my-auctions/__tests__/gallery-trigger.test.tsx`: mock `@features/auctions` partially with `vi.mock("@features/auctions", async (importOriginal) => ({ ...(await importOriginal()), GalleryLightbox: (props) => props.open ? <div role="dialog" data-testid="gallery-lightbox" data-index={props.initialIndex} /> : null }))`. Case 1: clicking `"Ver galería de fotos"` shows `gallery-lightbox` with `data-index="0"` (replaces the `gallery-main` assertion). Case 2 (empty gallery) unchanged.

### Implementation

- [x] T021 [US5] Export `GalleryLightbox` (aliasing `LazyGalleryLightbox`) and `type GalleryLightboxProps` from `features/auctions/index.ts`, next to the existing `Gallery` export, per `contracts/gallery-ui.md` §Public entries.
- [x] T022 [US5] Edit `features/my-auctions/components/gallery-trigger.tsx`: drop `Dialog*` and `Gallery` imports; keep the cover button markup (now a plain `<button type="button">` with `ref`, same classes, same `aria-label={CARD_COPY.gallery}` and overlay); `open`/`hasOpened` state; render `<GalleryLightbox images name open initialIndex={0} onOpenChange={setOpen} returnFocusRef={buttonRef} />` after the first open. Update the JSDoc (spec 045 FR-017) (T020 green).

**Checkpoint**: `npx vitest run features/my-auctions features/auctions` green.

---

## Phase 8: Polish & Cross-Cutting

- [x] T023 [P] Write `e2e/galeria-imagenes.spec.ts` (Playwright + `@axe-core/playwright`, pattern of `e2e/agendar-visitas.spec.ts`; uid from `E2E_GALLERY_UID` or the first `/subastas` link): at 1440×900 the `gallery-bento` is visible, its box height ≤ 440; press `gallery-tile` with `data-index="2"` → `lightbox-counter` `"3 de N"`; `ArrowRight` → `"4 de N"`; `Escape` closes and the tile is focused; axe on the page and on the open lightbox has no serious/critical violations. At 375×812: `gallery-carousel` visible, bento hidden; tap `gallery-zoom` → lightbox opens. With `javaScriptEnabled: false` at 1440: `gallery-bento img` count ≥ 1 and visible.
- [x] T024 [P] Leftover check: `rg -n "gallery-thumbs|gallery-main|Miniatura anterior|Miniatura siguiente" features e2e app` returns nothing.
- [x] T025 [P] Coverage: `npx vitest run --coverage features/auctions/__tests__/gallery features/auctions/__tests__/use-gallery-lightbox.test.tsx` → ≥ 80 % statements/branches for `gallery*.tsx`, `gallery-layout.ts`, `use-gallery-lightbox.ts`; add missing cases to the matching test file if below.
- [x] T026 Final verification (all must pass, zero warnings): `npx tsc --noEmit`, `npx eslint .`, `npx vitest run` (full suite). Fix only files touched by this feature.
- [ ] T027 Manual quickstart walk Q1–Q15 at 375 / 768 / 1440 with `pnpm dev` (owner or implementer with a browser); note results.
- [x] T028 Append a dated entry to `## Change log` in `specs/045-galeria-imagenes/spec.md` listing files changed, test counts and verification results; mark completed tasks `[x]` here.

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 → (Phase 3 ∥ Phase 4 ∥ Phase 5) → Phase 6 → Phase 7 → Phase 8.
- T007 before T011, T013, T015 (copy). T008 before T011. T009 before T019. T015 before T016. T016 before T019 and T021.
- Within each phase, the test task precedes its implementation task and must be red first.

## Implementation Strategy

### MVP First

Phases 1–3 + 6 with the lightbox mocked: the grid is visible and correct. Then Phase 5 to make tiles open the real viewer.

### Incremental Delivery

1. US1 grid → Q1, Q2, Q11, Q12.
2. US3 carousel → Q9 (counter), Q10, Q12.
3. US2/US4 lightbox → Q3–Q7.
4. US5 → Q14.
5. Polish: E2E, coverage, full suite, quickstart walk, change log.

---

## Notes

- [P] = different files, no dependency on an incomplete task.
- UI copy only from `AUCTION_COPY.gallery` in `features/auctions/constants.ts`.
- Do not edit `features/auctions/components/detail/auction-detail-shell.tsx`, `components/ui/dialog.tsx` or anything under `features/multiple-auction-room/`.
- Never commit as part of these tasks unless the owner asks; record changes in the spec Change log first (project convention).
