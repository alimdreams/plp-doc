# Feature Specification: Subastas múltiples (multiple-lot auction preview)

> **Superseded 2026-11-24** (owner, spec 036 follow-up): an unknown/ended auction or malformed uid answers HTTP 404 via `notFound()`, no redirect to `/`.

**Feature Branch**: `017-subastas-multiples`

**Created**: 2026-09-25

**Status**: Draft

**Input**: Migrate the legacy Angular route `subastas-multiples` (multiple
auctions: the list at `/subastas-multiples` and the static preview detail at
`/subastas-multiples/[uid]`) to Next.js, reusing the shared auctions
foundation delivered by `015-subastas` (list shell, filters, card, detail
shell, favorites, visit counter, dialogs, SEO helpers, simulated backend),
with visual and functional parity against production
(`https://www.pasalaposta.com/subastas-multiples`). The live multi-participant
auction room the detail hands off to (`/sala-subasta-multiple/{slug}`) is a
separate, unmigrated module and stays out of scope.

Behaviour was taken from the Angular code and from GET-only production
checks of 2026-09-24 (see `specs/_source-maps/auctions.md`, cited as
"map §n", its risks as "MR1–MR13"). Everything 015 already specifies for all
auction kinds (filters, URL state, infinite scroll, card layout, gallery,
panels, testimonials, time handling, favorites, visit counter, visibility
refresh, sanitisation) applies here unchanged and is only referenced, not
re-specified ("015 FR-0nn"). Per the source map's recommended split (§8),
this is the smallest of the three auction specs: mostly configuration on top
of 015, with no pre-offer, no sealed form and no live channel.

## Clarifications

### Inherited from 015/016 (final)

- Parity at 1440/1024/768/375; Spanish routes, English identifiers; the
  browser never talks to the auction service directly for anything that
  needs the session.
- Every write (visit counter, favorites) goes to the deterministic simulated
  backend unless the auctions environment mode is `live`. Tests never write
  to production.
- Times are naive America/Lima in two spellings and are read as Lima time
  whatever the visitor's time zone (MR7).
- The 60-second-early flip (MR5) is kept: the auction counts as **started**
  at 60 s or less before its start time, as production does, or immediately
  if that moment already passed at load.
- Unknown or removed `uid` → redirect to `/`; extra sub-path → the list.
- The visit counter never delays or blocks the detail (MR1). A first render
  whose upstream read fails shows the site's generic error page, as 015/016
  settled.
- Links to unmigrated modules keep production's URL and resolve to the
  site's not-found page until that module exists (MR8) — the same treatment
  015 gives `/en-vivo/{uid}`. Here that applies to
  `/sala-subasta-multiple/{company.slug}`.
- Legacy defects are not ported (MR11): see FR-016.

### Resolved while writing this spec (informed defaults)

- Guest "Participar Ahora" sends the visitor to `/auth/login`, which returns
  them to this detail page afterwards — the same login-return convention
  015 already settled for "Haz tu pre-oferta" and hearts — rather than to
  `?returnUrl=/sala-subasta-multiple/{slug}` (production's own querystring,
  which plp-fend's login does not read). Because the room itself is out of
  scope, a logged-in visitor who then presses "Participar Ahora" again still
  reaches the not-found page until that module ships.
- The multiple detail card is identical for guests and logged-in users
  (map §6.3): no separate guest/eligible/sanctioned variants exist for this
  auction kind, unlike 015 and 016.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse and filter multiple auctions (Priority: P1)

A visitor opens `/subastas-multiples` (from the menu "Subastas Online -
Múltiple" or a shared link), sees the heading "Subastas Múltiple", the
shared intro text and a grid of multiple-auction cards, filters by company,
category/subcategory, price or date, and scrolls for more — the same
experience as the online list (015 US1) with multiple data, wording and a
card that hides the offers/participants counters.

**Why this priority**: the list is the only entry point to multiple
auctions and, on production, the auction type with the most live inventory
(29 cards on 2026-09-24) among the three kinds.

**Independent Test**: load `/subastas-multiples` against production data
(read-only) and against the simulated backend with multiple fixtures; apply
each filter, reload, and check the same list and labels return.

**Acceptance Scenarios**:

1. **Given** the list loads, **Then** it shows production's layout: filter
   bar "Filtrar Subasta", heading "Subastas Múltiple", the shared intro
   text, the grid, the register banner and the brands strip.
2. **Given** multiple auctions exist, **Then** each card shows the 015 card
   content with the multiple variant: badge `¡Empieza dentro de 22 horas!`
   (`¡Ya inició hace …!` when past), the favorite heart, `{n} Visitas` only
   (no `Ofertas` or `Participantes` line), `Precio base {S/.|USD} …`
   following the auction's currency, and links to
   `/subastas-multiples/{uid}`.
3. **Given** the filter bar, **When** a company, category, subcategory,
   price range or date is applied or cleared, **Then** the list, the labels
   and the URL behave as 015 US1 scenarios 3–7, staying on
   `/subastas-multiples` (options and bounds come from the multiple filter
   source, which on production spans four categories and several
   companies).

> **Changed 2026-11-27** (owner): on `/subastas-multiples` the inline "Filtrar Subasta" bar is replaced by a floating bubble "Filtrar subastas", fixed at the bottom centre of the screen. Pressing it opens a modal where the visitor chooses the company or category (one of them), the price range and presses "Aplicar"; nothing navigates before "Aplicar". The bubble shows the count of active filters. Only the multiple list changes; `/subastas` and the sealed list keep the inline bar. See Change log.
4. **Given** no multiple auction matches, **Then** "No hay resultados"
   shows and the price slider is disabled showing the available bound(s),
   with no request carrying an empty bound.
5. **Given** the service fails, **Then** the 015 error state with retry
   shows instead of an empty grid.

---

### User Story 2 - View a multiple auction's static preview detail (Priority: P1)

A visitor opens a card and lands on `/subastas-multiples/{uid}`: the 015
detail shell (gallery, company logo, "Descripción" and "Ficha técnica"
panels, testimonials) plus a single informational right card — identical
for guests and logged-in users — showing the countdown, the lot's base
price and guarantee, with no bidding action of any kind.

**Why this priority**: the detail is where a visitor previews the lot
before the live room opens; it must render for everyone, even when
secondary calls fail.

**Independent Test**: in simulated mode open a multiple fixture as a guest
and again as a logged-in user; check both render the same right-card
content and that no write reaches production.

**Acceptance Scenarios**:

1. **Given** the detail, **Then** the header shows the company logo and
   only `{n} visitas` (no `inscritos`/`ofertas`), and "Reservar visita"
   opens production's WhatsApp contact in a new tab, as 015.
2. **Given** the right card before the start, **Then** it shows the
   `Inicia en:` countdown (`{d} d : {h} h : {m} m : {s} s`, days rounded
   down), the name, the favorite heart, `Subasta: 25 de septiembre / 2:00
   PM`, `USD {base_price}` with no preceding label, `{fee} del precio
   adjudicado` and `Garantía USD {warranty_price}` — identically for guests
   and logged-in visitors.
3. **Given** the favorite heart, **When** a guest presses it, **Then** they
   go to `/auth/login`; **when** a logged-in visitor presses it, **Then**
   it toggles as 015 US5 (optimistic, rollback with a toast on failure).
4. **Given** the page loads, **Then** one visit is counted for the multiple
   auction (simulated unless live) without delaying the page; a failed
   count never hides content.
5. **Given** an unknown or removed `uid`, **Then** the visitor is
   redirected to `/`; **given** an extra segment under
   `/subastas-multiples/{uid}/…`, **Then** they land on
   `/subastas-multiples`.
6. **Given** any multiple detail, **Then** no promotions carousel renders,
   even when the auction has banners (production never shows it for this
   kind).

---

### User Story 3 - Countdown flip and hand-off to the live room (Priority: P1)

Once the auction's start time is reached (or has already passed at load),
the right card replaces the countdown with a "Participar Ahora" button that
hands the visitor to the live multiple-auction room.

**Why this priority**: this hand-off is the entire business purpose of the
preview detail; it is the one interactive action this auction kind offers.

**Independent Test**: with a simulated auction starting 90 s from now,
watch the card flip at 60 s regardless of the browser's time zone, then
press "Participar Ahora" as a guest and as a logged-in visitor.

**Acceptance Scenarios**:

1. **Given** more than 60 s remain, **Then** the countdown ticks every
   second and no "Participar Ahora" button shows.
2. **Given** 60 s or less remain (at load or while watching), **Then** the
   countdown disappears, the start sound plays once if the browser allows
   it, and "Participar Ahora" appears in its place.
3. **Given** a guest, **When** "Participar Ahora" is pressed, **Then** they
   go to `/auth/login` and return to this detail afterwards; no navigation
   to the live room happens for a guest.
4. **Given** a logged-in visitor, **When** "Participar Ahora" is pressed,
   **Then** they are sent to `/sala-subasta-multiple/{company.slug}`, which
   is out of scope for this feature and resolves to the site's not-found
   page until that module is migrated.
5. **Given** an auction whose start time already passed at load, **Then**
   the card shows the started state immediately, with no negative countdown
   and no flip animation.
6. **Given** a visitor in another time zone, **Then** the countdown and the
   flip moment are identical to what a Lima visitor sees.
7. **Given** a double press on "Participar Ahora", **Then** only one
   navigation happens.

---

### User Story 4 - Favorites on multiple cards and detail (Priority: P2)

**Acceptance Scenarios**:

1. **Given** a guest, **When** a heart (card or detail) is pressed,
   **Then** they go to `/auth/login`.
2. **Given** a logged-in visitor, **When** a heart is pressed, **Then** it
   toggles filled/empty immediately and is saved (simulated unless live);
   on failure it reverts and a toast explains it.
3. **Given** a logged-in visitor, **Then** hearts load filled for multiple
   auctions already in their favorites.

---

### User Story 5 - Search engines and shared links (Priority: P3)

**Acceptance Scenarios**:

1. **Given** `/subastas-multiples`, **Then** the server-rendered title is
   "Subastas Online - Múltiples | Pasa La Posta" and the description
   "Subasta online en Perú de carros, camiones, chatarra, maquinaria
   pesada, etc.", with canonical, social preview and production's
   multiple-auctions structured data; filtered URLs share the list's title
   and canonical.
2. **Given** `/subastas-multiples/{uid}`, **Then** the server-rendered
   title is "{name} | Subasta Online - Múltiple", with a description naming
   the auction, canonical and a social preview using the main image.
3. **Given** the sitemap, **Then** it lists `/subastas-multiples` and the
   current multiple auction details.

### Edge Cases

- Everything listed in 015's edge cases for missing nested fields, both
  guarantee types, both time spellings, empty/equal price bounds, malformed
  filter URLs, filter change after scrolling, out-of-range page, hidden tab
  ≥ 60 s and double presses applies to multiple auctions too.
- A multiple item's `end_hour` field is present in the data but is not
  surfaced anywhere in this feature's UI, matching production.
- A detail with no images → the gallery is omitted, as 015.
- Session expires while a logged-in visitor is on the detail → the session
  is cleared as in 014 and the right card keeps showing (the multiple card
  has no guest/logged-in split, so only the heart's affordance changes).
- Currency `PEN` on the list card → base price shows `S/.`; anything else →
  `USD` (as 015). The detail card's price always shows `USD`, unlabelled,
  as production (parity, not a bug to fix here).

## Requirements *(mandatory)*

### Functional Requirements

**List (`/subastas-multiples`)**

- **FR-001**: The list MUST reuse the 015 list experience (015 FR-001 to
  FR-007) with the heading "Subastas Múltiple", multiple auctions and the
  multiple filter options, staying on `/subastas-multiples` for every
  filter link, including legacy `?type=&id=` and `?date=` links.
- **FR-002**: Multiple cards MUST use the card's multiple variant: the
  "Empieza"/start wording in the relative-time badge (as 015's default),
  the favorite heart, only the `Visitas` counter (no `Ofertas` or
  `Participantes`), currency-aware base price; they MUST link to
  `/subastas-multiples/{uid}`.
- **FR-003**: The list MUST publish production's multiple-auctions
  structured data, following the same verbatim-schema approach 015 used for
  the online list's structured data.

**Detail (`/subastas-multiples/[uid]`)**

- **FR-004**: The detail MUST reuse the 015 detail shell (gallery, logo,
  "Descripción" and "Ficha técnica" panels, testimonials, sanitised rich
  text, visit counted once without delay, redirects for unknown uid and
  extra segments) for multiple auctions, without the promotions carousel,
  which MUST never render for this kind regardless of banner data.

> **Changed 2026-11-27** (owner): the detail gallery (synced thumbnails + slider) is replaced by spec `045-galeria-imagenes`: a bento grid from a 640 px gallery area, a swipe carousel below, and a full-screen lightbox with zoom. The component is shared by the 015, 016 and 017 detail shell. See Change log.

- **FR-005**: The header MUST show only `{visits} visitas` and a "Reservar
  visita" link opening production's WhatsApp contact in a new tab, as 015.
- **FR-006**: The right card MUST be a single layout shared by guests and
  logged-in visitors — no separate guest/eligible/sanctioned variants —
  showing the `Inicia en:` countdown while not started, the name, the
  favorite heart, the auction date, `USD {base_price}` with no label, the
  fee tag and `Garantía USD …`.
- **FR-007**: The countdown MUST switch to the started state at 60 s or
  less before the start time (at load or while watching), or immediately if
  that moment already passed at load, per 015 FR-015's rules (days rounded
  down, ticking every second) minus the "Ingresar a subasta en vivo" link,
  which does not apply here.
- **FR-008**: In the started state the card MUST show "Participar Ahora" in
  place of the countdown; pressing it MUST send a guest to `/auth/login`
  (returning to this detail afterwards) and MUST send a logged-in visitor
  to `/sala-subasta-multiple/{company.slug}` exactly once per press,
  regardless of repeated presses.
- **FR-009**: The detail MUST NOT present any pre-offer UI, live/real-time
  connection, terms checkbox, sealed-offer form or balance/sanction lookup;
  this auction kind is informational-only until the live room hand-off.
- **FR-010**: The favorite heart on cards and the detail MUST behave as 015
  FR-026 (guest → `/auth/login`, logged-in optimistic toggle with rollback
  on failure); hearts load filled for auctions already favorited.
- **FR-011**: The list and each detail MUST publish server-rendered title,
  description, canonical and social preview with production's titles (User
  Story 5); the sitemap MUST include the list and the current multiple
  auction details.
- **FR-012**: Visit counts and favorites for multiple auctions MUST go to
  the simulated backend unless the auctions environment mode is `live`; the
  simulated backend MUST provide multiple fixtures covering: a populated
  list, an empty list, an auction more than 60 s from start, one within
  60 s or already started, PEN and USD currency, and an item missing
  optional nested fields (brand/model/color/year); no automated test MAY
  write to production.
- **FR-013**: The page MUST refresh its data in place when the tab returns
  after being hidden for 60 s or more (015 FR-031).
- **FR-014**: Links to `/sala-subasta-multiple/{slug}` MUST use production's
  URL and MUST NOT be redirected or stubbed; that module stays unmigrated
  and out of scope, and the app's ordinary not-found page is the expected
  result until it exists.
- **FR-015**: The `?returnUrl=` query parameter is not read by this
  feature; a guest returning from `/auth/login` after pressing "Participar
  Ahora" MUST land back on the multiple detail page, matching 015's
  login-return convention.
- **FR-016**: The following legacy defects/dead code MUST NOT be
  reproduced: countdown days rounded up; unsanitised rich HTML; crashes on
  missing nested fields; the dead pre-offer/WebSocket code paths that exist
  unreachable in the legacy multiple detail (`initPreoffer`, `offert`,
  `offerSancioned`, `modalTerm` — none of these are built at all here, not
  merely hidden).

### Key Entities

- **Multiple auction (summary)**: the 015 auction summary with kind
  "multiple"; includes a non-null `end_hour` that this feature does not
  display.
- **Multiple auction (detail)**: the 015 auction detail; the "user already
  holds an offer" flag and winner alias are not applicable to this kind and
  are not read.
- **Filter options**: price bounds, categories with nested subcategories
  and counts, companies with counts — scoped to the multiple filter source
  (015 shape, reused).
- **Favorite reference**: whether the current user has favorited this
  multiple auction (015 shape, reused).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The multiple list (populated and empty) and the right card in
  both its countdown and started states match production within 4 px at
  1440/1024/768/375.
- **SC-002**: 100 % of automated test runs produce zero write requests to
  production (verified by recording outgoing requests).
- **SC-003**: The detail's main content is visible in 100 % of loads where
  the visit counter fails or times out.
- **SC-004**: The countdown differs by at most 1 s from Lima time and flips
  within 1 s of the 60-second mark for visitors in at least three different
  time zones.
- **SC-005**: 100 % of "Participar Ahora" presses, including double
  presses, produce exactly one navigation to the correct destination for
  the visitor's login state.
- **SC-006**: A filtered multiple list URL reproduces the same results and
  labels in 100 % of reloads and shared-link opens.
- **SC-007**: Rich-text fields render with zero executable content across
  every sampled production multiple auction.
- **SC-008**: Unit coverage ≥ 80 % (target 100 %) for the multiple-specific
  parts and changed shared files; end-to-end flows for every user story
  pass.
- **SC-009**: The list and every multiple detail expose a unique title,
  description and canonical to crawlers without running client scripts;
  mobile Lighthouse for the list and one detail is recorded.

## Assumptions

- **Dependency on 015-subastas**: this feature adds the "multiple" auction
  kind (its list, filter, detail, visit and favorite sources, wording and
  card variant) and the static preview right card. It reuses without change
  015's list shell, filter bar and slider, card component, detail shell
  minus the promotions carousel, countdown (start-only), Lima time and
  money formatting, favorites, visit counter, metadata helpers, sitemap
  mechanism, visibility refresh and simulated-backend mode. Any gap found
  in those pieces is fixed in the shared foundation so 015/016 keep
  passing.
- **Dependency on 014-auth-login**: session and login-return-to-previous-page
  behaviour for the heart and "Participar Ahora" guest branches.
- **Out of scope**: the live multi-participant auction room itself
  (`/sala-subasta-multiple/{slug}`) and any of its participation, real-time
  bidding or lot-switching behaviour; `016-subastas-cerradas`'s sealed offer
  and visit-reservation flows; `015-subastas`'s pre-offer and live-channel
  flow; `/en-vivo/{uid}`; `/admin/*` pages; posting testimonials; adding
  `/subastas-multiples` filter results to the main menu (only the bare list
  route is in the menu today).
- Production held 29 multiple auctions on 2026-09-24 (unlike 016's sealed
  list, which was empty), so the populated-list and populated-detail states
  can be verified directly against production in addition to simulated
  fixtures.
- The exact content of production's multiple-auctions structured data
  (`addMultipleAuctionsSchema()`) was not sampled while writing this spec;
  it is captured verbatim from production during planning research, the
  same way 015 captured its online-auctions schema as a hard-coded
  constant.
- The favorite heart is present on multiple cards and on the multiple
  detail (unlike 016's sealed cards/detail, which hide it), per map §4.1
  and §6.3.
- The detail's base price is always labelled `USD`, uncomma-grouped in the
  card's currency-aware style is not applied here — this mirrors
  production's hard-coded behaviour for this one field and is not treated
  as a bug to fix (015's MR11/FR-030 precedent only covers defects that
  actively break the experience, not preserved display quirks).
- No new mock-backend dispatch surface beyond what 016 already added for
  kind-based routing (`features/auctions/mocks/mock-backend.ts`) is
  required; this feature only adds the "multiple" branch and its fixtures.

## Change log

- **2026-11-27** (owner): Online and multiple auction cards share the blue top bar (light blue ↔ primary) used by the home company cards ("ese mismo color de borde aplicar a los cards de subastas online y múltiples"); sealed cards keep their dark bar. Files: features/auctions/components/auction-card.tsx, features/auctions/__tests__/auction-card.test.tsx.
- **2026-11-27** (owner): The shared animated accent bar (`shared/lib/accent-bar.ts`) is absolutely positioned over the card's top edge (`absolute inset-x-0 top-0 z-10`, `pointer-events-none`), so growing from 3 to 5 px on hover no longer pushes the content and the card keeps its height ("el borde animado que aparece en la parte superior debe ser con posición absoluta para que cuando se aplique el hover no se hinche la tarjeta"). Every card using it is `relative` (the auction card gained it). Files: shared/lib/accent-bar.ts, features/auctions/components/auction-card.tsx, features/blog/components/post-header.tsx, shared/lib/__tests__/accent-bar.test.ts.
- **2026-11-27** (owner, client feedback): Labels in both the "Descripción" and "Ficha técnica" tables go back to left-aligned ("cliente me dice que los textos mejor a la izquierda"); the shared 144/192 px width stays. This supersedes the right alignment noted below. Files: features/auctions/components/detail/detail-panel.tsx, features/auctions/components/detail/technical-sheet.tsx, and their tests.
- **2026-11-27** (owner): The "Ficha técnica" labels are right-aligned too, like the description table ("también los textos a la derecha"). Files: features/auctions/components/detail/technical-sheet.tsx, features/auctions/__tests__/technical-sheet.test.tsx.
- **2026-11-27** (owner): The "Descripción" and "Ficha técnica" label columns share one fixed width, 144 px (192 px from 768 px), so both tables line up ("el mismo ancho que tiene Descripción"); long labels wrap inside it instead of widening the column. Files: features/auctions/components/detail/detail-panel.tsx, features/auctions/components/detail/technical-sheet.tsx, and their tests.
- **2026-11-27** (owner): The "Ficha técnica" label column is only as wide as its longest label (`w-px whitespace-nowrap`, was 2/5 and a third from 768 px), matching the description table ("en ficha técnica reducir el ancho de la primera columna"). Files: features/auctions/components/detail/technical-sheet.tsx, features/auctions/__tests__/technical-sheet.test.tsx.
- **2026-11-27** (owner): The description table's labels are right-aligned in their column, next to the values ("los textos apilados a la derecha de la primera columna"). Files: features/auctions/components/detail/detail-panel.tsx, features/auctions/__tests__/detail-panel.test.tsx.
- **2026-11-27** (owner): The description table's label column is only as wide as its longest label (`w-px whitespace-nowrap`, was a third of the width), so the values get the room ("reducir el ancho de la primera columna"). Files: features/auctions/components/detail/detail-panel.tsx, features/auctions/__tests__/detail-panel.test.tsx.
- **2026-11-27** (owner): The "Descripción" tables (CMS HTML) now look like the "Ficha técnica" table ("la sección de descripción, aplicar el mismo estilo que aplicaste en Ficha técnica"): a rounded `border-line` frame, row dividers, roomier cells (`px-4 py-2.5`), and the label column (the first cell of any row with more than one cell) on `bg-secondary-light` in the primary blue, medium weight, a third of the width; single-cell rows (notes, blank spacers) stay plain. `DescriptionPanel` is shared, so online (015), sealed (016) and multiple (017) change together. Files: features/auctions/components/detail/detail-panel.tsx, features/auctions/__tests__/detail-panel.test.tsx.
- **2026-11-27** (owner): Auction card titles are bold ("los títulos de los cards de subastas en bold"); was `font-normal`. Shared by every list card. Files: features/auctions/components/auction-card.tsx, features/auctions/__tests__/auction-card.test.tsx.
- **2026-11-27** (owner): Auction cards get the same animated kind bar as the home company cards ("esa misma animación y degradado aplicar a las tarjetas de subastas"): a 3 px looping gradient along the top (online light blue ↔ blue, multiple lime ↔ light blue, sealed dark ↔ light blue) that slides and grows to 5 px while the card is hovered; no motion with reduced motion. Shared classes in `shared/lib/accent-bar.ts`. Files: features/auctions/components/auction-card.tsx, shared/lib/accent-bar.ts, features/auctions/__tests__/auction-card.test.tsx.
- **2026-11-27** (owner): "Participar Ahora" is two points smaller ("reducir el font size de Participar Ahora 2 puntos menos"): 18 px, 23 px from 1400 px (was 20/25 px). Files: features/auctions/components/multiple/participate-button.tsx, features/auctions/__tests__/participate-button.test.tsx.
- **2026-11-27** (owner): The company card of a company-filtered multiple list gets the same vertical spacing as the default heading (`pt-8 pb-8`, `pt-10 pb-10` from 992 px); it sat glued to the nav and to the cards ("está muy pegado a la parte superior, revisar los espacios verticales"). Its unknown-company fallback heading is unspaced inside the slot, so the spacing never doubles. Files: features/auctions/components/list/auction-list-page.tsx, features/auctions/__tests__/company-header-empty.test.tsx.
- **2026-11-27** (owner): A company-filtered multiple list that ends up empty no longer shows the company block at all (logo, description and "Términos y condiciones" button); the default "Subastas Múltiple" heading shows instead, above the "No encontramos subastas con estos filtros" state ("si no hay subastas al aplicar los filtros no se debe mostrar ver términos y condiciones ... todo el bloque no se debe mostrar"). Files: features/auctions/components/list/auction-list-page.tsx, features/auctions/__tests__/company-header-empty.test.tsx.
- **2026-11-27** (owner): In the floating filter modal, option labels written in capitals (most company names) render 2px smaller (13 px instead of 15 px in the list, `text-sm` instead of `text-base` in the closed select) and long names wrap onto two lines instead of being cut (the base `SelectItem` text is `whitespace-nowrap shrink-0`, overridden on its first child; owner: "el texto es muy largo y no se ve todo, debería verse en dos líneas") ("en el filtro cuando es mayúscula se puede reducir dos puntos la fuente"). Files: features/auctions/components/list/filter-select.tsx, features/auctions/__tests__/filter-select.test.tsx.
- **2026-11-27** (owner): The badge gradient is more saturated so it reads on any photo ("resalta un poco más el fondo para que sea más visible"): `#E4F98F` → `#CFDDFF` plus `shadow-sm`; the text is a slightly deeper blue `#1d47d1` so it keeps ≥ 4.5:1 contrast on both ends (primary `#2556f0` was 4.2:1 on the blue end). Files: features/auctions/components/auction-card.tsx, features/auctions/__tests__/auction-card.test.tsx.
- **2026-11-27** (owner): The time badge combines the pastel lime with the brand light blue ("¿puedes combinar con un color azul light o algo parecido?"): a left-to-right gradient `#F3FCD2` → `secondary-light` (`#eff5ff`) with primary-blue text and the time in bold; the orange urgency dot stays. Files: features/auctions/components/auction-card.tsx, features/auctions/__tests__/auction-card.test.tsx.
- **2026-11-27** (owner): The card's time badge ("¡Empieza dentro de 35 minutos!") was too much yellow ("hay mucho amarillo"). A dark `#353845` variant was tried and rejected the same day ("se ve mucho negro ... colores más cálidos pero menos amarillo"). It now sits on a soft pastel lime `#F3FCD2` with dark text and the time words in bold; under 24 h a warm orange dot pulses before the text (static with reduced motion). Shared by every list card (015–020). Files: features/auctions/components/auction-card.tsx, features/auctions/components/relative-time-badge.tsx, features/auctions/__tests__/auction-card.test.tsx, features/auctions/__tests__/relative-time-badge.test.tsx.
- **2026-11-27** (owner): The floating filter bubble uses the PLP lime (`bg-accent`, dark `text-accent-foreground`, a faint ring) instead of the primary blue, and its active-count badge flips to blue ("quizás el fondo del botón de la burbuja que sea el amarillo que utiliza PLP y no el azul"). Shared by the online, multiple and collection lists. Files: features/auctions/components/list/floating-filter-shell.tsx, features/auctions/__tests__/floating-filters.test.tsx.
- **2026-11-27** (owner, spacing): Header spacing (owner 2026-11-27: "la altura debe mejorar y homologar"): when the inline filter bar is not rendered (empty and unfiltered list) the heading block uses `pt-8 pb-8 min-[992px]:pt-10 min-[992px]:pb-10` instead of `pt-6 pb-8 min-[992px]:pt-0`; with the bar the classes are unchanged. Shared `AuctionListPage`; the spacing is applied on the multiple list (the 015 and 016 lists change only when empty and unfiltered, where they have no inline bar). Files: features/auctions/components/list/auction-list-page.tsx, features/auctions/__tests__/auction-list-floating-filters.test.tsx.
- **2026-11-27** (owner): The multiple list's filters float. "los filtros colocar en una burbuja fixed en la parte inferior centrado, luego cuando haga click la burbuja abrir el modal para aplicar los filtros" and "primero apliquemos a múltiple". On `/subastas-multiples` only, the inline filter bar becomes a bubble fixed at the bottom centre ("Filtrar subastas", with a count of active filters). Pressing it opens a modal (bottom sheet below 768 px, centred from 768 px) with the company and category selects (one filter at a time, a hint says so), the price slider and a sticky footer: "Limpiar" resets the staged choices, "Aplicar" navigates once and closes. Choices are staged and reset from the URL each time the modal opens. The filters are hidden when the list is empty and unfiltered, or when the filter options failed to load. Owner-facing copy lives in `AUCTION_COPY.filters`. The config flag `filterLayout: "floating"` on the multiple kind selects it; `/subastas` and sealed stay on the bar. Mobile (owner, 375 px): "mejora en mobile para que no compita con el WhatsApp". The label never wraps (`whitespace-nowrap`); below 640 px the bubble is compact (`min-h-11`, `px-4`, `text-sm`, `shadow-md`) and reads "Filtrar", from 640 px it reads "Filtrar subastas" (the accessible name stays "Filtrar subastas" plus the count); below 768 px its width is capped at `calc(100vw-10rem)` so it never reaches the WhatsApp button. Files: features/auctions/types.ts, features/auctions/kinds.ts, features/auctions/constants.ts, features/auctions/lib/filter-staging.ts, features/auctions/components/list/floating-filters.tsx, features/auctions/components/list/auction-list-page.tsx, features/auctions/components/list/floating-filters.tsx, features/auctions/__tests__/floating-filters.test.tsx, features/auctions/__tests__/filter-staging.test.ts, features/auctions/__tests__/auction-list-floating-filters.test.tsx, features/auctions/__tests__/kinds.test.ts, features/auctions/__tests__/constants.test.ts, features/auctions/__tests__/auction-list-empty.test.tsx.
- **2026-11-27** (owner): Confirmed for `/subastas-multiples` ("aplicar lo mismo aquí subastas-multiples cuando no haya subastas"): the empty list hides the filters and suggests "Ver subastas online"; a filtered empty list keeps them and offers "Limpiar filtros" back to `/subastas-multiples`. Same shared change as the entry below. Files: features/auctions/__tests__/auction-list-empty.test.tsx.
- **2026-11-27** (owner): The auctions list with nothing to show gets a real empty state instead of the bare "No hay resultados" ("cuando no hay subastas puedes mejorar la comunicación visual ... si no hay subastas tampoco debería aparecer los filtros"). Without filters in the URL the filter bar is hidden and a soft card shows a lime gavel icon, "Por ahora no hay subastas disponibles", a short hint and a link to the other kind (online ↔ multiple; sealed is never suggested — owner: "este botón no debes colocar Ver subastas a sobre cerrado"). With filters the bar stays and the card says "No encontramos subastas con estos filtros" with a "Limpiar filtros" link to the bare list path. `AuctionListPage` is shared, so 015, 016 and 017 lists change together; the curated collections keep `ListEmpty`. Files: features/auctions/components/list/list-states.tsx, features/auctions/components/list/auction-list-page.tsx, features/auctions/constants.ts, features/auctions/__tests__/auction-list-empty.test.tsx.
- **2026-11-27** (owner): "Ficha técnica" is a bordered table instead of a `label : value` list ("colocar como una tabla con bordes ... dale un estilo de Pasa la Posta"): rounded `border-line` frame, row dividers, the label as a `th scope=row` on `bg-secondary-light` in the primary blue (a third of the width from 768 px), the value in the foreground colour. Same rows, order and `--` rule. The component is shared by the online (015), sealed (016) and multiple (017) detail. Files: features/auctions/components/detail/technical-sheet.tsx, features/auctions/__tests__/technical-sheet.test.tsx.
- **2026-11-27** (owner): The multiple card matches the online card (015): the countdown is compact (no visible "Inicia en:", kept as the timer's accessible name; only the strip's 12 px padding) and "Participar Ahora" is the card's flush last row (no 15 px margin below, bottom-only 7 px corners instead of the left/right 8 px ones), so there is no white strip under it ("en subastas-multiples elimina también Inicia en: y reduce los espacios verticales"). The body was already tightened by the shared card change. Files: features/auctions/components/multiple/multiple-card.tsx, features/auctions/components/multiple/participate-button.tsx, features/auctions/__tests__/multiple-card-compact.test.tsx, features/auctions/__tests__/participate-button.test.tsx.
- **2026-11-27** (owner, from 015): The shared right card's body is vertically tighter (smaller body padding, gap and price-block margins). See the 015 Change log. Files: features/auctions/components/online/right-card.tsx.
- **2026-11-27** (owner): The shared right card (`RightCard`, from 015) has a border (`border-line`) and a soft shadow around the countdown and the body, as one card. Owner request: "el card tmb debe tener un borde y box shadow". Files: features/auctions/components/online/right-card.tsx, features/auctions/__tests__/right-card.test.tsx.
- **2026-11-27** (owner): The detail header is grouped into one row from 768 px: the company logo (40 px tall), a thin divider and the stats on the left, the visit action on the right. Before, the logo sat alone on its own line above the stats. Below 768 px the identity group wraps and the action drops under it. The header is shared by the online (015), sealed (016) and multiple (017) detail shell. Owner request: "agrupar mejor esto pq el logo se ve muy solito". Files: features/auctions/components/detail/detail-header.tsx, features/auctions/__tests__/detail-header.test.tsx.
- **2026-11-27** (owner, 045): The detail gallery is replaced by `specs/045-galeria-imagenes` (bento grid with "+N fotos" and "Ver galería (N)" from a 640 px gallery area, CSS scroll-snap carousel below it, full-screen lightbox with counter, arrows, keyboard, thumbnails and zoom, loaded on demand). The `Gallery` component is shared by the online (015), sealed (016) and multiple (017) detail shell, so all three change together. Implemented in commit 1b91038. Files: features/auctions/components/detail/gallery.tsx and new gallery-* components.
- **2026-11-25** (owner): Shared pieces of the 015 changes now apply: countdown boxes, card radius, text and shadow, and the lime fee tag. The multiple room keeps its centered OfferIcon. Commit bca3725. Files: features/auctions/components/detail/countdown-placeholder.tsx, features/auctions/components/dialogs/alert-dialog.tsx, features/auctions/components/multiple/multiple-icons.tsx.
