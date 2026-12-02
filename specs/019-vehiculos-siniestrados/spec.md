# Feature Specification: Vehículos siniestrados (curated collection page)

**Feature Branch**: `019-vehiculos-siniestrados`

**Created**: 2026-09-25

**Status**: Draft

**Input**: Migrate the legacy Angular page `/vehiculos-siniestrados` to
Next.js. It is the second of the three legacy "curated collection" pages
(with `/vehiculos-seminuevos`, delivered by 018, and `/subastas-del-dia`,
020) that share one component and differ only by configuration: route,
fallback heading and backend collection. 018 built the configuration-driven
collection foundation; this feature is that foundation's second
configuration, backed by the `siniestrados` collection service.

Behaviour was taken from the Angular code and from GET-only production checks
of 2026-09-25 (see `specs/_source-maps/vehicles-and-daily.md`, cited as
"map §n", its risks as "R1-R13"). Everything 018 settled for the collection
page (banner, filters in the address, cards by kind, favorites, error state,
freshness) and 015-017 settled for cards, filters, favorites, time handling
and the simulated backend applies here and is referenced, not re-specified
("018 FR-0nn", "015 FR-0nn").

## Clarifications

### Session 2026-09-25

No human was available; each question was answered with the choice 018
made for the same question, so the two collection pages stay identical.

- Q: Do the company/price filters live in the page address or only in the
  browser (production)? -> A: In the page address, like 018 and 015
  (FR-011).
- Q: Heading copy - the service's title as-is (lowercase "vehículos
  siniestrados" on production) or fixed copy? -> A: Fixed capitalised copy
  "Vehículos siniestrados" (FR-004).
- Q: Register call-to-action and brands strip - reuse the home page's, none,
  or brands only? -> A: Reuse the home page's register banner and brands
  strip, as 018 and 015-017 (FR-003).
- Q: Are the company/price filters applied by the service or by the site? ->
  A: By the site, in memory, on the collection it already read; the service
  never receives filter parameters (FR-009).
- Q: Banner presentation - a dedicated page banner or the home carousel? ->
  A: Always the home `HeroBanner` swiper, also with a single banner
  (HeroBanner hides its arrows/dots/autoplay/loop for one image); the
  mock fixture exposes 3 banners (FR-003, Story 1 scenario 6).
- Q: The navigation menu link? -> A: Already present in the shared layout
  (map §3); it is verified, not changed (Assumptions, SC-005).

### Inherited from 015–017 (final)

- Parity at 1440/1024/768/375; Spanish routes, English identifiers; the
  browser never talks to the auction service directly for anything that
  needs the session.
- Every write (favorites) goes to the deterministic simulated backend unless
  the auctions environment mode is `live`. Tests never write to production.
- Auction times are naive America/Lima and are read as Lima time whatever the
  visitor's time zone.
- A card links to its own auction's detail page; the detail pages
  (`/subastas/{uid}`, `/subastas-sobre-cerrado/{uid}`,
  `/subastas-multiples/{uid}`) already exist and are not changed here.
- Legacy defects are not ported (R12): see FR-015.

### Resolved while writing this spec (informed defaults)

- **Not a new auction kind.** A curated collection is a backend-chosen list
  of existing auctions (map §6.3). It has no detail page, no pagination and no
  filter-options service of its own; each item keeps its own auction kind.
- **Card links by item kind.** Each card links to the detail page of the
  auction kind the item belongs to (online, sealed or multiple), not always to
  the online detail as the legacy does (R2). An item whose kind cannot be
  determined links to the online detail (the legacy default).
- **Card presentation by item kind.** Each card shows the countdown wording,
  offer statistics and favorite heart that its own kind shows on its own list
  (015–017), so the same auction looks the same wherever it appears.
- **SEO.** Keep production's route title (`Vehículos siniestrados | Pasa La
  Posta`) and description; replace the legacy canonical (which points at the
  home page, R13) with this page's own canonical URL, and add Open Graph
  tags. No structured data, as production. The page is listed in the site
  map.
- **Error state.** A failed load shows 015's list error message with a retry
  action instead of the legacy's endless skeletons (R12).
- **Company filter** matches on the company's identity as the collection
  sends it (name/slug, no numeric id, R5); each option shows how many items
  of the current collection belong to that company (computed from the list,
  since the service sends no count) instead of the legacy's empty `()`.
- **Price filter** spans the collection's price bounds; when the service
  sends no upper bound (R1, `max` absent) the bounds come from the items'
  base prices. Clearing the filters resets both company and price (the
  legacy only resets the company, R12).
- **Freshness.** The collection is re-read at most every 60 seconds, like the
  auction lists.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse the siniestrados collection (Priority: P1)

A visitor opens `/vehiculos-siniestrados` (from the "Vehículos" menu) and sees
the collection's banner, its heading and the grid of auction cards the
business has curated, each card identical to the card of that auction on its
own list, and each linking to that auction's detail page. When the
collection is empty (as on production today, R1) they see the banner, the
heading and "No hay resultados".

**Why this priority**: It is the page itself: the menu already links here and
currently leads to a not-found page (map §1).

**Independent Test**: With deterministic collection data, open the page as a
guest: banner, heading, one card per item in the service's order, each card
linking to its kind's detail; with an empty collection: banner, heading and
"No hay resultados" only; with a failing service: the error message and a
working retry.

**Acceptance Scenarios**:

1. **Given** the collection has items, **When** a visitor opens
   `/vehiculos-siniestrados`, **Then** they see the banner, the heading and one
   card per item in the order the service returns them, rendered on the
   server (no loading flash on first view).
2. **Given** an item of the online kind and an item of the multiple kind,
   **When** the visitor presses each card's image or "Participar", **Then**
   they land on `/subastas/{uid}` and `/subastas-multiples/{uid}`
   respectively.
3. **Given** the collection is empty, **When** the page loads, **Then** it
   shows the banner, the heading and "No hay resultados", and no filter bar.
4. **Given** the collection service fails, **When** the page loads, **Then**
   it shows 015's list error message with "Reintentar", and retrying reloads
   the collection.
5. **Given** a desktop and a mobile viewport, **When** the banner renders,
   **Then** the desktop image is used at ≥ 992 px and the mobile image below.
6. **Given** a collection with more than one banner, **When** the page
   renders, **Then** the banners rotate as the home page's swiper carousel
   (previous/next controls, pagination); with exactly one banner, the same
   home swiper is still used, which hides its own arrows, dots, autoplay and
   loop for a single image (the banner is always the home carousel).

---

### User Story 2 - Narrow the collection by company and price (Priority: P2)

A visitor who sees many cards narrows them by the company holding the
auction and by base-price range, and clears both with one action.

**Why this priority**: Useful only when the collection has several items;
the page is valuable without it.

**Independent Test**: With a collection of items from several companies and
prices, pick a company, then a price range, then clear: the grid shows only
matching items each time and "No hay resultados" when nothing matches.

**Acceptance Scenarios**:

1. **Given** a collection with items, **When** the page loads, **Then** a
   filter bar titled "Filtrar por empresa" shows a company menu ("Empresa",
   one option per company with its item count) and a price range spanning the
   collection's bounds; there is no category menu.

> **Changed 2026-11-27** (owner): the inline "Filtrar por empresa" bar is replaced by a floating bubble "Filtrar subastas", fixed at the bottom centre, shown only when the collection has items. The modal offers the company and the price (no category) and applies with "Aplicar". See Change log.
2. **Given** the visitor picks a company, **When** the grid updates, **Then**
   only that company's items remain.
3. **Given** the visitor releases the price range at new bounds, **When** the
   grid updates, **Then** only items whose base price lies within the bounds
   remain, combined with any company choice.
4. **Given** a filter matches nothing, **When** the grid updates, **Then** it
   shows "No hay resultados" and the filter bar stays visible.
5. **Given** filters are applied, **When** the visitor presses "Limpiar
   filtro", **Then** company and price are both reset and every item shows
   again.
6. **Given** filters are applied, **When** the visitor reloads, shares the
   link or goes back/forward, **Then** the same company and price filters
   are applied, because they live in the page address (like 015's lists);
   the collection is still read unfiltered from the service and narrowed by
   the site itself.

---

### User Story 3 - Favorites on collection cards (Priority: P3)

A logged-in visitor sees and toggles the favorite heart on the cards whose
auction kind shows a heart on its own list; a guest's heart leads to login.

**Why this priority**: Parity with the auction lists; secondary to browsing.

**Independent Test**: As a guest, a heart links to login; logged in, hearts
of already-favorited auctions load filled, toggling is optimistic and rolls
back with the favorites error toast on failure.

**Acceptance Scenarios**:

1. **Given** a guest, **When** they press a card's heart, **Then** they go to
   the login and come back to this page afterwards.
2. **Given** a logged-in visitor with favorited auctions in the collection,
   **When** the page loads, **Then** those hearts show filled without making
   the public page per-user.
3. **Given** a logged-in visitor, **When** a toggle fails, **Then** the heart
   rolls back and "No se pudo actualizar tus favoritos." is shown.

---

### User Story 4 - Search engines and shared links (Priority: P3)

Search engines and link previews get this page's own title, description,
canonical URL and preview tags, and the page appears in the site map.

**Why this priority**: SEO parity-plus; the page works without it.

**Independent Test**: Read the raw server HTML and the site map.

**Acceptance Scenarios**:

1. **Given** the raw HTML of `/vehiculos-siniestrados`, **Then** its title is
   `Vehículos siniestrados | Pasa La Posta`, its description is production's,
   its canonical is the page's own absolute URL (never with query
   parameters) and it carries Open Graph title/description/URL.
2. **Given** the site map, **Then** it lists `/vehiculos-siniestrados`.

---

### Edge Cases

- The service returns banners in the older single-banner form (one desktop
  and one mobile image instead of a list), or no banner at all: the page shows
  the single banner in the home swiper carousel, or no banner area.
- `pricing` has no upper bound (`max` absent) while items exist: the price
  range uses the items' lowest and highest base prices; when all items share
  one price, the range still has a usable width (as the legacy widens it).
- An item misses optional data (image, company, category, fee, operation
  state): the card renders the missing pieces as on the auction lists, never
  crashing (the legacy model crashes, R12).
- Items in PEN and USD in one collection: the price filter compares base
  prices as numbers, as production does (R6); each card still shows its own
  currency.
- The collection is very large (hundreds of items): all items render; the
  service offers no paging (R4).
- An unknown sub-path under `/vehiculos-siniestrados/…` is not a page of this
  feature and resolves to the site's not-found handling.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The site MUST serve `/vehiculos-siniestrados`, rendered on the
  server with the collection's first view (no client loading state on first
  view).
- **FR-002**: The page MUST read the "siniestrados" collection once per render
  from the auctions service and MUST NOT send it any filter, paging or date
  parameter (the service ignores them).
- **FR-003**: The page MUST show, in order: the collection's banner(s), the
  filter bar (only when the collection has items), the heading, the card grid
  (or the empty/error state), then the home page's register banner and
  brands strip (with logos), exactly as the auction lists (015–017) close,
  in every list state (populated, empty, error).
- **FR-004**: The heading MUST be the collection's fixed copy "Vehículos
  siniestrados", whatever title the service sends (the service's title is not
  displayed). A subtitle MUST show under it only when the service sends one.
  No intro paragraph is shown.
- **FR-005**: Each card MUST be the auction lists' card for that item's
  auction kind (countdown wording, offer statistics, heart) and MUST link to
  that kind's detail page; items of undeterminable kind MUST behave as
  online items.
- **FR-006**: Cards MUST appear in the order the service returns them.
- **FR-007**: The empty state MUST show "No hay resultados"; the error state
  MUST show 015's list error message and a retry action that reloads the
  collection.
- **FR-008**: When the collection has items, the page MUST offer a company
  filter ("Filtrar por empresa", default label "Empresa", one option per
  company present in the collection with its item count) and a base-price
  range filter; no category filter.
- **FR-009**: Company and price filters MUST combine (AND) and MUST be
  applied by the site to the collection it already read; the service never
  receives filter parameters and a filter change never triggers a fresh
  service read beyond the normal 60-second freshness window.
- **FR-010**: "Limpiar filtro" MUST reset both the company and the price
  range.
- **FR-011**: The active company and price filters MUST be kept in the page
  address, so reload, shared links and back/forward restore them; invalid or
  unknown filter values in the address MUST be ignored, and a price range
  equal to the full collection bounds MUST count as no price filter (015
  conventions). The first view MUST already be filtered on the server.
- **FR-012**: Favorite hearts MUST follow 015 FR-026 (guest → login;
  logged-in optimistic toggle with rollback and toast; pre-filled for
  favorited auctions) and MUST NOT make the public page per-user.
- **FR-013**: The page MUST carry its title, description, self-canonical and
  Open Graph tags on the server, and MUST be listed in the site map; no
  structured data.
- **FR-014**: This page MUST be added purely as a second configuration of
  018's collection foundation (identity "siniestrados", route, service
  collection, fixed heading, metadata, site-map entry) without changing
  the behaviour of `/vehiculos-seminuevos` (018) or of any shared collection
  code path; the menu link to `/vehiculos-siniestrados` already exists.
- **FR-015**: Legacy defects MUST NOT be ported: endless skeletons on error,
  every card linking to the online detail, clear not resetting price,
  missing upper price bound treated as zero, empty company counts `()`,
  carousel controls on a single banner, crashes on missing item data, and
  the canonical pointing at the home page.
- **FR-016**: With the auctions environment in mock mode, the page MUST be
  served from deterministic fixtures (populated, since production is empty,
  R1) and MUST make no call to the auctions service; the browser MUST never
  call the auctions service directly.

### Key Entities

- **Curated collection**: a backend-chosen list of existing auctions with its
  own presentation: identity (e.g. "siniestrados"), route, fixed heading,
  optional subtitle from the service, banners, the companies present, the
  price bounds and the items.
- **Collection banner**: a desktop image and a mobile image (older responses
  carry a single desktop/mobile pair instead of a list).
- **Collection company**: the service sends name and slug only (no numeric
  id, count or logo); the company filter identifies a company by its slug
  (else its name) and computes its item count from the collection.
- **Collection item**: an existing auction as the auction lists show it,
  plus the auction kind it belongs to (online, sealed, multiple).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The page matches production within 4 px at 1440, 1024, 768
  and 375 px for the states production can show (empty collection: banner,
  heading, "No hay resultados"), except the deliberate changes settled in
  Clarifications (capitalised heading, register banner and brands strip),
  which match the auction lists (015–017) instead; populated fixtures match
  the auction lists' card layout.
- **SC-002**: No automated test writes to production, and the browser makes
  zero requests to the auctions service domain during any test.
- **SC-003**: 100 % of cards open a detail page that loads (no card leads to
  a missing detail), for every auction kind present in the collection.
- **SC-004**: Choosing a company or releasing the price range shows the
  filtered grid within 1 second on a warm cache (no fresh service read, the
  filters being applied by the site to the collection it already read), for
  a collection of 100 items.
- **SC-005**: The menu entry "Vehículos → Vehículos siniestrados" leads to a
  working page instead of a not-found page.
- **SC-006**: A failing collection service always ends in a visible error
  with retry within the page's normal load time (never an endless loading
  state).
- **SC-007**: Test coverage of the new collection code is ≥ 80 % (target
  100 %).
- **SC-008**: Adding this collection required no change to the behaviour
  verified by 018's tests (all 018 tests still pass unchanged).

## Assumptions

- The "siniestrados" collection service is public and returns one flat,
  non-paginated response; guest responses carry no favorite state (R11).
- Collection items carry the same fields as the auction lists' items plus a
  numeric auction type (1 online, 2 sealed — inferred, never observed — and
  3 multiple, R3).
- Production's collection is empty today (R1), so populated behaviour is
  verified with deterministic fixtures modelled on the `/today/` items.
- Banner artwork is CMS content; stale or mismatched artwork is not a defect
  of this feature (R9).
- The navigation menu already links to `/vehiculos-siniestrados`; no menu
  change is needed.
- The detail pages for all three auction kinds already exist (015–017).

## Change log

- **2026-11-27** (owner): Online and multiple auction cards share the blue top bar (light blue ↔ primary) used by the home company cards ("ese mismo color de borde aplicar a los cards de subastas online y múltiples"); sealed cards keep their dark bar. Files: features/auctions/components/auction-card.tsx, features/auctions/__tests__/auction-card.test.tsx.
- **2026-11-27** (owner): The shared animated accent bar (`shared/lib/accent-bar.ts`) is absolutely positioned over the card's top edge (`absolute inset-x-0 top-0 z-10`, `pointer-events-none`), so growing from 3 to 5 px on hover no longer pushes the content and the card keeps its height ("el borde animado que aparece en la parte superior debe ser con posición absoluta para que cuando se aplique el hover no se hinche la tarjeta"). Every card using it is `relative` (the auction card gained it). Files: shared/lib/accent-bar.ts, features/auctions/components/auction-card.tsx, features/blog/components/post-header.tsx, shared/lib/__tests__/accent-bar.test.ts.
- **2026-11-27** (owner): Auction card titles are bold ("los títulos de los cards de subastas en bold"); was `font-normal`. Shared by every list card. Files: features/auctions/components/auction-card.tsx, features/auctions/__tests__/auction-card.test.tsx.
- **2026-11-27** (owner): Auction cards get the same animated kind bar as the home company cards ("esa misma animación y degradado aplicar a las tarjetas de subastas"): a 3 px looping gradient along the top (online light blue ↔ blue, multiple lime ↔ light blue, sealed dark ↔ light blue) that slides and grows to 5 px while the card is hovered; no motion with reduced motion. Shared classes in `shared/lib/accent-bar.ts`. Files: features/auctions/components/auction-card.tsx, shared/lib/accent-bar.ts, features/auctions/__tests__/auction-card.test.tsx.
- **2026-11-27** (owner): The gap between the hero banner and the collection heading now equals the gap between the heading and the list ("tiene que tener la misma altura"): the banner wrapper's bottom padding goes from 48 px to 24/32 px (`pb-6`, `pb-8` from 992 px), matching the heading's `pb-6`/`pb-8`. Files: app/(public)/vehiculos-seminuevos/page.tsx, app/(public)/vehiculos-siniestrados/page.tsx, app/(public)/subastas-del-dia/page.tsx.
- **2026-11-27** (owner): The siniestrados hero banner wrapper drops its `px-4` side padding so the banner fills the container without side gaps ("al banner quitar .px-4 para evitar espacios"). Seminuevos and del día followed the same day. Files: app/(public)/vehiculos-siniestrados/page.tsx.
- **2026-11-27** (owner): The collection heading sat too far from the hero and from the list ("reducir espacios"): the hero section already leaves 48 px above the list, so the heading drops its own top padding (was 32/40 px, about 88 px in total) and its bottom space goes from 32/40 px to 24/32 px (`pt-0 pb-6`, `pb-8` from 992 px). Files: features/auctions/components/collection/collection-list-page.tsx, features/auctions/__tests__/collection-empty.test.tsx.
- **2026-11-27** (owner): In the floating filter modal, option labels written in capitals (most company names) render 2px smaller (13 px instead of 15 px in the list, `text-sm` instead of `text-base` in the closed select) and long names wrap onto two lines instead of being cut (the base `SelectItem` text is `whitespace-nowrap shrink-0`, overridden on its first child; owner: "el texto es muy largo y no se ve todo, debería verse en dos líneas") ("en el filtro cuando es mayúscula se puede reducir dos puntos la fuente"). Files: features/auctions/components/list/filter-select.tsx, features/auctions/__tests__/filter-select.test.tsx.
- **2026-11-27** (owner): The badge gradient is more saturated so it reads on any photo ("resalta un poco más el fondo para que sea más visible"): `#E4F98F` → `#CFDDFF` plus `shadow-sm`; the text is a slightly deeper blue `#1d47d1` so it keeps ≥ 4.5:1 contrast on both ends (primary `#2556f0` was 4.2:1 on the blue end). Files: features/auctions/components/auction-card.tsx, features/auctions/__tests__/auction-card.test.tsx.
- **2026-11-27** (owner): The time badge combines the pastel lime with the brand light blue ("¿puedes combinar con un color azul light o algo parecido?"): a left-to-right gradient `#F3FCD2` → `secondary-light` (`#eff5ff`) with primary-blue text and the time in bold; the orange urgency dot stays. Files: features/auctions/components/auction-card.tsx, features/auctions/__tests__/auction-card.test.tsx.
- **2026-11-27** (owner): The card's time badge ("¡Empieza dentro de 35 minutos!") was too much yellow ("hay mucho amarillo"). A dark `#353845` variant was tried and rejected the same day ("se ve mucho negro ... colores más cálidos pero menos amarillo"). It now sits on a soft pastel lime `#F3FCD2` with dark text and the time words in bold; under 24 h a warm orange dot pulses before the text (static with reduced motion). Shared by every list card (015–020). Files: features/auctions/components/auction-card.tsx, features/auctions/components/relative-time-badge.tsx, features/auctions/__tests__/auction-card.test.tsx, features/auctions/__tests__/relative-time-badge.test.tsx.
- **2026-11-27** (owner): The floating filter bubble uses the PLP lime (`bg-accent`, dark `text-accent-foreground`, a faint ring) instead of the primary blue, and its active-count badge flips to blue ("quizás el fondo del botón de la burbuja que sea el amarillo que utiliza PLP y no el azul"). Shared by the online, multiple and collection lists. Files: features/auctions/components/list/floating-filter-shell.tsx, features/auctions/__tests__/floating-filters.test.tsx.
- **2026-11-27** (owner): The curated collection's filters float, as on the auctions lists. "ahora aplica en subastas, vehiculos-seminuevos, vehiculos-siniestrados y subastas-del-dia". The inline "Filtrar por empresa" bar becomes the floating bubble with a modal that has only "Empresa" and "Precio" (no category, no hint). Choices are staged and applied with "Aplicar" through `collectionHref`; the price is null at the full range; the price section is hidden without pricing. The bubble shows only while the collection has items. Heading spacing matches the auctions lists (`pt-8 pb-8 min-[992px]:pt-10 min-[992px]:pb-10`). The bubble, the modal frame and the footer are shared (`components/list/floating-filter-shell.tsx`, `filter-select.tsx`, `price-slider-field.tsx`). Mobile (owner): the label reads "Filtrar" below 640 px, never wraps, and the bubble is capped so it never reaches the WhatsApp button. Files: features/auctions/components/collection/collection-floating-filters.tsx, features/auctions/components/collection/collection-list-page.tsx, features/auctions/lib/collection-staging.ts, features/auctions/components/list/floating-filter-shell.tsx, features/auctions/__tests__/collection-floating-filters.test.tsx, features/auctions/__tests__/collection-staging.test.ts, features/auctions/__tests__/collection-empty.test.tsx; removed features/auctions/components/collection/collection-filter-bar.tsx and its test.
- **2026-11-27** (owner): The collection page with nothing to show uses the shared rich empty state instead of the bare "No hay resultados" ("aplicar lo mismo aquí ... /vehiculos-seminuevos, vehiculos-siniestrados y /subastas-del-dia"). With no items the filter bar stays hidden (as before) and a soft card shows a lime gavel icon, "Por ahora no hay subastas disponibles", a short hint and links to the online and multiple auctions (never sealed). When the company/price filters leave nothing, the bar stays and the card says "No encontramos subastas con estos filtros" with "Limpiar filtros" back to the collection path. `CollectionListPage` is shared by 018, 019 and 020. Files: features/auctions/components/collection/collection-list-page.tsx, features/auctions/components/list/list-states.tsx, features/auctions/__tests__/collection-empty.test.tsx.
