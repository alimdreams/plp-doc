# Feature Specification: Auction Detail Image Gallery

**Feature Branch**: `045-galeria-imagenes` (spec folder only; work stays on `main`)

**Created**: 2026-11-27

**Status**: Draft

**Input**: Owner (2026-11-27): replace the auction detail gallery (a vertical thumbnail strip next to a large slider about 580 px tall) with a modern gallery: a "bento" photo grid on desktop, a swipe carousel on mobile, and a full-screen lightbox with zoom, keyboard and thumbnails. It applies to the online detail (`/subastas/{uid}`) and, at the owner's explicit request, to the multiple detail (`/subastas-multiples/{uid}`). The sealed detail uses the same shell and gets it too. "Mis subastas" opens the new lightbox from its card image.

## Context

Every auction detail (015 online, 016 sealed, 017 multiple) renders the same `Gallery` through the shared detail shell. Today it is a Swiper slider in a 4:3 box, about 580 px tall at 1200 px, with a vertical strip of four thumbnails from 1200 px. It pushes the auction's name, stats and description below the fold, shows one photo at a time, and has no full-screen view or zoom. Buyers inspect vehicles from photos, so they need to see many photos at once, open any of them large and zoom into details (dents, odometer, tyres).

Most photos are watermarked 4:3 landscape shots served from a remote bucket.

The live multiple room (`/sala-subasta-multiple/{slug}`, 029) has its own lot carousel and is out of scope.

## Clarifications

### Session 2026-11-27

- Q: Which layout on desktop? → A: A bento grid: one large photo spanning two columns and two rows, plus up to four small tiles; the last tile says "+N fotos" when more photos exist. About 420 px tall.
- Q: Which pages? → A: Every page that uses the shared detail shell: online, sealed and multiple (owner asked for multiple explicitly). "Mis subastas" opens the lightbox from its card image. The live multiple room is not touched.
- Q: Mobile? → A: A swipe carousel with a "3 / 12" counter; tapping a photo opens the lightbox at that photo.
- Q: Lightbox? → A: Full screen, dark backdrop, close, counter "3 de 12", previous/next, keyboard, swipe, zoom, and a thumbnail strip that follows the active photo. It opens at the photo pressed.
- Q: Does the lightbox loop from the last photo to the first? → A: No (research R5). The arrows stop at the ends.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See many photos at once on desktop (Priority: P1)

A visitor on a wide screen opens an auction detail and sees a grid with a large first photo and up to four smaller ones, without scrolling past a tall slider. A "Ver galería (12)" button and a "+7 fotos" tile tell them more photos exist.

**Why this priority**: It is the visible change the owner asked for, and it moves the auction's name and stats up the page.

**Independent Test**: Open an auction with 12 photos at 1440 px. The grid shows 5 photos in about 420 px of height, the fifth tile reads "+7 fotos", and the "Ver galería (12)" button sits at the large photo's bottom-right. Disable JavaScript and reload: the grid and its photos are still visible.

**Acceptance Scenarios**:

1. **Given** an auction with 5 or more photos and a gallery area at least 640 px wide, **When** the page loads, **Then** the grid shows the first photo large (two columns by two rows) and the next four as small tiles in a four-column, two-row grid.
2. **Given** more than 5 photos, **When** the grid renders, **Then** the fifth tile shows a dark overlay with "+N fotos", where N is the number of photos not shown.
3. **Given** 1, 2, 3 or 4 photos, **When** the grid renders, **Then** it uses the layout for that count (FR-003) and leaves no empty cell.
4. **Given** a pointer over a tile, **When** the visitor hovers it, **Then** the photo scales up slightly and a magnifier icon appears. With reduced motion requested, the photo does not scale.
5. **Given** JavaScript is disabled, **When** the page loads, **Then** the grid and its photos are in the HTML and visible.

---

### User Story 2 - Open any photo full screen and browse (Priority: P1)

The visitor presses any tile or "Ver galería (N)". A full-screen viewer opens at that photo. They move with the arrows, the keyboard or a swipe, jump with the thumbnails, and close it to return where they were.

**Why this priority**: A grid without a large view does not let buyers inspect the vehicle.

**Independent Test**: Press the third tile: the viewer opens on photo 3 and reads "3 de 12". Press → twice: "5 de 12", and thumbnail 5 is highlighted and visible. Press Esc: the viewer closes and focus is back on the third tile.

**Acceptance Scenarios**:

1. **Given** the grid, **When** the visitor presses tile N, **Then** the viewer opens on photo N. **When** they press "Ver galería (N)", **Then** it opens on photo 1.
2. **Given** the open viewer, **When** the visitor presses "Imagen siguiente", → or swipes left, **Then** the next photo shows and the counter updates. On the last photo "Imagen siguiente" is disabled; on the first, "Imagen anterior" is disabled.
3. **Given** the open viewer, **When** the visitor presses a thumbnail, **Then** that photo shows. **When** the active photo changes, **Then** its thumbnail is highlighted and scrolled into view.
4. **Given** the open viewer, **When** the visitor presses Esc, "Cerrar" or the backdrop, **Then** the viewer closes and focus returns to the control that opened it.
5. **Given** the open viewer, **When** it is shown, **Then** the photo is fully visible (not cropped) on a dark backdrop, and the page behind does not scroll.

---

### User Story 3 - Swipe through photos on a phone (Priority: P1)

On a phone the visitor sees one photo at a time, swipes between them, sees "3 / 12", and taps a photo to open the full-screen viewer at that photo.

**Why this priority**: Most visitors browse on phones; a grid of small tiles is too small there.

**Independent Test**: At 375 px, swipe twice: the counter reads "3 / 12". Tap the photo: the viewer opens on photo 3. With JavaScript disabled, the photos can still be scrolled sideways.

**Acceptance Scenarios**:

1. **Given** a gallery area narrower than 640 px, **When** the page loads, **Then** a one-photo-wide carousel shows instead of the grid, with a counter "1 / N" and a magnifier button.
2. **Given** the carousel, **When** the visitor swipes, **Then** it snaps to the next photo and the counter updates.
3. **Given** photo K is showing, **When** the visitor taps the photo or the magnifier button, **Then** the viewer opens on photo K.
4. **Given** a single photo, **When** the carousel renders, **Then** no counter is shown.

---

### User Story 4 - Zoom into a detail (Priority: P2)

In the viewer the visitor double-clicks (or double-taps) a photo, or pinches on touch, to zoom in and pan; doing it again zooms out.

**Why this priority**: Zoom lets buyers check details, but browsing works without it.

**Independent Test**: Open the viewer, double-click the photo: it zooms in; drag pans; double-click again: it returns to normal. Move to the next photo: the previous one is no longer zoomed.

**Acceptance Scenarios**:

1. **Given** the open viewer, **When** the visitor double-clicks or double-taps the photo, **Then** it zooms in up to 3×; doing it again zooms out.
2. **Given** a touch screen, **When** the visitor pinches, **Then** the photo zooms within 1× to 3×.
3. **Given** a zoomed photo, **When** the visitor moves to another photo, **Then** the zoom resets.

---

### User Story 5 - Open the viewer from "Mis subastas" (Priority: P2)

On "Mis subastas", pressing an auction's card image opens the same full-screen viewer on the first photo.

**Why this priority**: One viewer for the whole site; the card already opened a gallery dialog.

**Independent Test**: Press a card image with photos: the viewer opens on "1 de N". A card with no photos shows a plain image with no button.

**Acceptance Scenarios**:

1. **Given** a card with photos, **When** the visitor presses its image ("Ver galería de fotos"), **Then** the viewer opens on photo 1.
2. **Given** a card with no photos, **When** it renders, **Then** it shows the plain image and no button, as today.

---

### Edge Cases

- No photos: nothing renders, as today (no grid, no carousel, no button).
- One photo: the grid shows it alone at full width; no "Ver galería" button and no counter on mobile; the viewer shows no arrows and no thumbnail strip.
- Exactly 5 photos: no "+N fotos" overlay.
- The same URL repeated: each position is its own photo (keys use the index).
- A photo fails to load: its tile keeps its size (no layout shift) and stays pressable.
- Portrait photos: cropped to fill in the grid and carousel; shown whole in the viewer.
- Very many photos (40+): the viewer loads only the current photo and its neighbours; the thumbnail strip scrolls.
- The visitor resizes across 640 px: the grid and the carousel swap by CSS without reloading; an open viewer stays open.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The detail gallery MUST be replaced on every page that renders the shared detail shell (online `/subastas/{uid}`, sealed, multiple `/subastas-multiples/{uid}`). The live multiple room MUST NOT change.
- **FR-002**: When the gallery area is at least 640 px wide, it MUST show a grid of four columns (`3fr 3fr 2fr 2fr`, so the first photo's two columns are the wider ones) and two rows about 420 px tall (never more than 440 px), with the first photo spanning two columns and two rows.
- **FR-003**: The grid layout MUST depend on the photo count:
  - 1 photo: the photo alone, full width;
  - 2: two equal halves;
  - 3: the first photo on the left half, two photos stacked on the right half;
  - 4: the first photo on the left half; on the right half, one wide photo on top and two small photos below;
  - 5 or more: the first photo plus four small tiles; with more than 5, the last tile shows "+N fotos" over a dark overlay.
- **FR-004**: Every visible photo in the grid MUST be a button that opens the viewer at that photo. The "+N fotos" tile MUST open the viewer at its own photo (the fifth).
- **FR-005**: With 2 or more photos, a "Ver galería (N)" button with a magnifier icon MUST sit at the bottom-right of the first photo and open the viewer at photo 1.
- **FR-006**: Hovering or focusing a tile MUST show a magnifier icon; hovering MUST scale the photo slightly, except when the visitor asks for reduced motion.
- **FR-007**: When the gallery area is narrower than 640 px, it MUST show a one-photo-wide swipe carousel that snaps per photo, a "K / N" counter (2 or more photos) and a magnifier button. Tapping the photo or the button MUST open the viewer at photo K.
- **FR-008**: The grid and the carousel MUST be in the page's initial HTML and visible without JavaScript; the carousel MUST still scroll sideways without JavaScript.
- **FR-009**: The viewer MUST be a full-screen dialog with a dark backdrop (about 90% black) containing:
  - a header with the counter "K de N" and a "Cerrar" button with a hit area of at least 44 × 44 px;
  - the photo, fully visible (not cropped);
  - "Imagen anterior" / "Imagen siguiente" buttons (2 or more photos), disabled at the ends (no loop);
  - a thumbnail strip (2 or more photos) where the active thumbnail is highlighted and kept in view.
- **FR-010**: The viewer MUST support ← / → to move, Esc to close, swipe on touch, and pressing a thumbnail to jump.
- **FR-011**: The viewer MUST zoom up to 3× by double-click, double-tap or pinch, allow panning while zoomed, and reset the zoom when the photo changes.
- **FR-012**: The viewer MUST open at the requested photo, keep focus inside while open, lock the page scroll, and return focus to the control that opened it when it closes.
- **FR-013**: The first photo of the grid and of the carousel MUST load eagerly with high fetch priority. Every other gallery photo MUST load lazily. In the viewer only the current photo and its direct neighbours MUST be requested.
- **FR-014**: The viewer's code MUST NOT be part of the page's initial JavaScript; it MUST load when the visitor first opens the viewer (or shows intent to, such as hovering the gallery).
- **FR-015**: Each photo's alternative text MUST be "{name} - imagen {n}". Tile buttons MUST be labelled "Ampliar imagen {n} de {N}". The viewer MUST be labelled as an image gallery, announce the counter politely when it changes, and use carousel semantics for the photos.
- **FR-016**: Photos MUST keep being served as they are today (remote URLs, unoptimized). Grid and carousel photos MUST fill their box (cropped); viewer photos MUST be contained.
- **FR-017**: On "Mis subastas", a card image with photos MUST open the same viewer at photo 1; a card without photos MUST keep showing a plain image with no button.
- **FR-018**: All visible copy MUST be in Spanish and come from the auctions copy constants: "Ver galería (N)", "+N fotos", "K de N", "K / N", "Imagen anterior", "Imagen siguiente", "Cerrar", "Galería de imágenes", "Ampliar imagen {n} de {N}", "Ver imagen {n}".
- **FR-019**: With no photos the gallery MUST render nothing.

### Key Entities

- **Gallery photo**: a URL and its position (1-based) in the auction's photo list.
- **Grid layout**: the arrangement chosen from the photo count: which photos are visible, where each sits, and how many are hidden behind "+N fotos".
- **Viewer state**: closed, or open at a photo position, plus the control to return focus to.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At 1440 × 900 the gallery is at most 440 px tall, about 140 px shorter than today, so the auction name and stats show above the fold.
- **SC-002**: Any photo is reachable in at most 2 interactions from the detail page (press its tile, or press "Ver galería" and a thumbnail).
- **SC-003**: The page's initial JavaScript for the detail does not include the viewer, and the grid/carousel adds no carousel library to it.
- **SC-004**: Largest Contentful Paint on the detail is not worse than before at 375 px and 1440 px (the first photo stays eager and high priority).
- **SC-005**: An automated accessibility check of the grid, the carousel and the open viewer reports no serious or critical violations.
- **SC-006**: With JavaScript disabled, the grid (≥ 640 px) or carousel (< 640 px) shows every photo position it should, with no blank box.

## Assumptions

- The gallery area is the detail's left column: about 773 px wide at 1200 px, about 920 px at 1440 px, the full content width below 1200 px. The 640 px switch is measured on the gallery area, so a tablet (768 px viewport) gets the grid.
- Photos are mostly 4:3 landscape. The grid uses `grid-cols-[3fr_3fr_2fr_2fr]` (owner decision, 2026-11-27), so the hero is ≈ 1.1:1 and the small tiles ≈ 0.75:1; grid photos are cropped at the sides (less in the hero). The viewer always shows the whole photo.
- The existing site dialog primitive (base UI) is used for the viewer; its scroll lock and focus handling are sufficient.
- The live multiple room's lot carousel stays as is.

## Dependencies

- 015, 016 and 017 detail shell (`AuctionDetailShell`), which renders the gallery.
- 043 (content without JavaScript): the grid and carousel follow its rule.
- 042 (animations): reduced motion is honoured site-wide.
- "Mis subastas" card image (`GalleryTrigger`).

## Change log

- **2026-11-27** (owner): The lightbox thumbnail strip is centred horizontally when it is narrower than the screen (Swiper `centerInsufficientSlides`); a longer strip still scrolls from the left and follows the active photo ("en la galería los thumbnails deben estar centrados horizontalmente"). Files: features/auctions/components/detail/gallery-lightbox.tsx, features/auctions/__tests__/gallery-lightbox.test.tsx.
- **2026-11-27** (owner): The gallery's bottom margin is reduced from 45 px (10 px below 1200 px) to 24 px (16 px below 1200 px), so the header block sits closer to the photos. Files: features/auctions/components/detail/gallery.tsx, contracts/gallery-ui.md.
- 2026-11-27 (owner decisions, applied): (1) the bento grid uses `grid-cols-[3fr_3fr_2fr_2fr]` instead of four equal columns, so the hero is wider and 4:3 photos are cropped less in it (FR-002, Assumptions, research R3, contracts, tasks T010); box still `aspect-[13/7] max-h-[440px]`, height unchanged (≈ 416 px at a 773 px gallery area). (2) Hover zoom stays at 1.03. (3) A single photo has no "Ver galería" pill: the whole photo is the button. Resolved in `plan.md` "Open Questions".
- 2026-11-27 (implementation, tasks T001–T026 and T028; T027 manual walk not run): New: `features/auctions/lib/gallery-layout.ts`, `features/auctions/hooks/use-gallery-lightbox.ts`, `features/auctions/components/detail/gallery-bento.tsx`, `gallery-mobile-carousel.tsx`, `gallery-lightbox.tsx`, `gallery-lightbox-lazy.tsx`, `e2e/galeria-imagenes.spec.ts`; tests `features/auctions/__tests__/gallery-layout.test.ts`, `use-gallery-lightbox.test.tsx`, `gallery-bento.test.tsx`, `gallery-mobile-carousel.test.tsx`, `gallery-lightbox.test.tsx`. Rewritten: `features/auctions/components/detail/gallery.tsx`, `features/auctions/__tests__/gallery.test.tsx`. Changed: `features/auctions/constants.ts` (`AUCTION_COPY.gallery`), `features/auctions/__tests__/constants.test.ts`, `features/auctions/index.ts` (`GalleryLightbox`, `GalleryLightboxProps`), `features/my-auctions/components/gallery-trigger.tsx` and its test, `app/globals.css` (`swiper/css/zoom`). Not touched: `auction-detail-shell.tsx`, `components/ui/dialog.tsx`, `features/multiple-auction-room/*`.
  - Deviations from the contract, all recorded in the files: (a) "Ver galería (N)" sits in a `pointer-events-none` overlay grid with the same columns, not as a grid sibling (a sibling with explicit placement would push the auto-placed tiles out of their cells; see contracts/gallery-ui.md). (b) The viewer reads reduced motion once in a lazy `useState` initializer, not in an effect (a `setState` in an effect fails the `react-hooks` lint; the body mounts only in the client-only dialog portal; see research R9). (c) Test ids added: `gallery-carousel` on the carousel root, `lightbox-backdrop` on the backdrop.
  - Owner trade-off (2026-11-27 grid columns): a small tile crops a 4:3 photo by about 45% of its width (the hero by about 17%).
  - Verification: `npx tsc --noEmit` exit 0; `npx eslint .` exit 0 (the new files' import order was auto-fixed with `eslint --fix`, no formatter run); `npx vitest run` 554 files, 4458 tests, all passed; `--coverage` on the new gallery files: 98% statements, 95% branches. The Playwright spec `e2e/galeria-imagenes.spec.ts` is written but not run (needs a running dev server and a real auction uid). The quickstart manual walk Q1–Q15 is not done.
- 2026-11-27: Spec created (owner request). Planning artifacts written: `plan.md`, `research.md` (R1–R10), `data-model.md`, `contracts/gallery-ui.md`, `quickstart.md`, `tasks.md`, `checklists/requirements.md`. Notes added to 015, 016 and 017 specs. No code changed.
