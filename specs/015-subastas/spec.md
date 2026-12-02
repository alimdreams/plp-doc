# Feature Specification: Subastas (online individual auctions) and the shared auctions foundation

> **Superseded 2026-11-24** (owner, spec 036 follow-up): an unknown/ended auction or malformed uid answers HTTP 404 via `notFound()`, no redirect to `/`.

**Feature Branch**: `015-subastas`

**Created**: 2026-09-24

**Status**: Draft

**Input**: Migrate the legacy Angular route `subastas` (online individual
auctions: the list at `/subastas` and the detail at `/subastas/[uid]`) to
Next.js, building the shared auctions foundation that `016-subastas-sobre-cerrado`
and `017-subastas-multiples` will reuse, with visual and functional parity
against production (`https://www.pasalaposta.com/subastas`).

Behaviour was taken from the Angular code and from a GET-only production
survey of 2026-09-24 (see `specs/_source-maps/auctions.md`, cited below as
"map §n" and its risks R1–R13 as "MR1–MR13", so they never clash with
research.md's own R1–R18).

## Clarifications

### Session 2026-09-24 (delegated decisions)

The user delegated every decision; they are recorded here and are final.

- Inherited: parity against production at 1440/1024/768/375; Spanish routes,
  English identifiers; the browser never talks to the auction service
  directly for anything that needs the session; outside production every
  write goes to a deterministic simulated backend.
- Writes (visit counter, favorites, pre-offer) → simulated by default; they
  reach the real service only when the auctions environment mode is `live`
  (same pattern as `AUTH_API_MODE`, 014). Tests never write to production.
- The 60-second-early "start" (MR5) → kept: at 60 s or less before the start
  time the card switches to "Ingresar a subasta en vivo", as production does.
- Times → the service sends naive Lima times in two spellings
  (`2026-09-25 14:00:00` and `2026-09-25T14:00:00`); both are read as
  America/Lima (UTC−5, no DST) whatever the visitor's time zone (MR7).
- Links to unmigrated modules → production URLs kept: `/en-vivo/{uid}` and
  `/admin/recargar-saldo` (they show the not-found page until migrated) (MR8).
- Filters in the URL → yes, including price and date (production kept price
  in memory only); the legacy `?type={company|category|subcategory}&id={n}`
  spelling is kept so existing links keep working.
- Detail of an unknown or removed auction → redirect to `/` (production).
- Legacy bugs are not ported (MR11, MR12, MR1): see FR-030.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse and filter online auctions (Priority: P1)

A visitor opens `/subastas` (from the menu "Subastas Online - Individual"),
sees the heading "Subastas online", its intro text and a grid of auction
cards, narrows the list by company, category/subcategory, price range or
date, and scrolls to load more.

**Why this priority**: the list is the entry point to every auction and the
base the other two auction types reuse.

**Independent Test**: load `/subastas` against production data (read-only),
apply each filter, reload the page and check the same filtered list returns.

**Acceptance Scenarios**:

1. **Given** a filter/price change is loading, **Then** 12 card skeletons
   show in the grid and skeletons show in the filter bar (the first load
   arrives server-rendered, without skeletons).
2. **Given** auctions exist, **Then** each card shows production's content:
   image, badge `¡Empieza dentro de 22 horas!` (`¡Ya inició hace …!` when
   past; `¡Empieza en …!` on mobile), name (two lines max), `del {year} -
   {state}` (year omitted when unknown), `{n} Visitas`, `{n} Ofertas`,
   `{n} Participantes`, `Subasta: 25 de set. / 2:00 p. m.`, `Garantía: USD
   …`, `Subastado por: …`, `Precio base {S/.|USD} …`, favorite heart and
   `Participar`.
3. **Given** the filter bar ("Filtrar Subasta"), **When** a company, a
   category or a subcategory is picked, **Then** the list reloads with only
   that filter active, the dropdown label shows the choice with `({qty})`
   counts in the options, and the URL reflects it.

> **Changed 2026-11-27** (owner): the inline "Filtrar Subasta" bar is replaced by a floating bubble "Filtrar subastas", fixed at the bottom centre. Pressing it opens a modal with the company or category (one of them), the price range and "Aplicar"; nothing navigates before "Aplicar". The sealed list keeps the inline bar. See Change log.
4. **Given** the price slider (bounds from the service, labels `Precio min:
   USD 3,200.00` / `Precio max: USD 8,000.00`, stacked on mobile), **When**
   the visitor releases a handle, **Then** the list reloads from the first
   page combined with the active filter and date, and the URL reflects it.
5. **Given** an active filter, **When** "Limpiar filtro" (X) is pressed,
   **Then** all filters clear, the URL is replaced without them and the full
   list reloads.
6. **Given** a URL carrying filters (shared link, reload, back/forward),
   **Then** the list and the filter labels match those filters on first
   render.
7. **Given** more pages exist, **When** the visitor nears the end of the
   grid, **Then** the next page is appended (3 skeletons and a spinner while
   loading) until no next page remains.
8. **Given** no auction matches, **Then** "No hay resultados" shows; **given**
   the service fails, **Then** an error state with a retry action shows
   instead of an empty grid.
9. **Given** any list state, **Then** the register banner and the brands
   strip show below the grid, as in production.

---

### User Story 2 - View an auction's detail (Priority: P1)

A visitor opens a card and lands on `/subastas/{uid}`: a photo gallery,
the company logo, `{n} visitas | {n} inscritos | {n} ofertas`, a "Reservar
visita" link, the "Descripción" and "Ficha técnica" panels, the
testimonials block, the right-hand card with the countdown and the
promotional banners.

**Why this priority**: the detail is where visitors decide to participate;
it must render for everyone, even when secondary calls fail.

**Independent Test**: open a production auction detail as a guest in
simulated mode and check every block renders and no write reaches
production.

**Acceptance Scenarios**:

1. **Given** an auction with images, **Then** a vertical thumbnail strip and
   a main image, both with previous/next arrows, stay in sync; without
   images the gallery is omitted.
2. **Given** the "Ficha técnica" panel, **Then** it lists `Operatividad`,
   `Modelo`, `Categoría`, `Año`, `Subcategoría` and `Marca` (each omitted
   when unknown, `Operatividad` shows `--` when empty), a "Video del bien"
   link when a video exists and "Descargar ficha técnica" opening the data
   sheet in a new tab.
3. **Given** rich text (description, terms, testimonials), **Then** it keeps
   production's formatting (tables, lists, bold) with scripts, event
   handlers and unsafe links removed.
4. **Given** "Reservar visita", **Then** it opens production's WhatsApp
   contact (`https://wa.me/51965942141`) in a new tab.
5. **Given** the page loads, **Then** one visit is counted (simulated unless
   live) without delaying the page; a failed count never hides content.
6. **Given** an unknown or removed `uid`, **Then** the visitor is redirected
   to `/`; **given** an extra path segment under `/subastas/{uid}/…`,
   **Then** they land on `/subastas`.
7. **Given** a guest, **Then** the right card shows `Inicia en:` countdown,
   name, `Subasta: 25 de septiembre / 2:00 PM`, `Precio base USD …`,
   `{fee} del precio adjudicado`, `Garantía USD …` and "Haz tu pre-oferta",
   which goes to `/auth/login` (and returns to this detail after login).

---

### User Story 3 - Countdown and live hand-off (Priority: P1)

The right card counts down to the auction start and, once the start is
reached, lets a logged-in participant enter the live room.

**Why this priority**: arriving on time to the live auction is the core
business moment.

**Independent Test**: with a simulated auction starting 90 s from now,
watch the card flip at 60 s regardless of the browser's time zone.

**Acceptance Scenarios**:

1. **Given** more than 60 s remain, **Then** `Inicia en:` shows
   `{d} d : {h} h : {m} m : {s} s`, ticking every second, with whole days
   rounded down (1.6 days shows `1 d`).
2. **Given** 60 s or less remain (at load or while watching), **Then** the
   countdown disappears and a logged-in eligible user sees "Ingresar a
   subasta en vivo" linking to `/en-vivo/{uid}`; the start sound plays once
   when the flip happens while watching (if the browser allows audio).
3. **Given** a guest at that moment, **Then** the countdown disappears and
   "Haz tu pre-oferta" keeps going to `/auth/login`.
4. **Given** a visitor in another time zone, **Then** the countdown and all
   displayed dates are identical to what a Lima visitor sees.

---

### User Story 4 - Place a pre-offer (Priority: P2)

A logged-in, non-sanctioned user accepts the terms and presses "Haz tu
pre-oferta / USD {next amount}". The service raises the pre-offer by its
own increment; the card updates live for everyone watching.

**Why this priority**: the only bidding action in this module; it depends
on login (014) and on the real-time channel.

**Independent Test**: in simulated mode, log in, open a detail, accept the
terms and pre-offer; check the current offer, the counters and the checkbox
update; repeat with the simulated "insufficient balance" and "sanctioned"
accounts.

**Acceptance Scenarios**:

1. **Given** a logged-in eligible user, **Then** the card shows the current
   top offer (bidder alias, or "Oferta actual" when none) and its amount,
   the fee tag, `Garantía USD …`, the heart, the button with the next
   amount and the checkbox "He leído y acepto los términos y condiciones de
   la subasta." whose link opens the terms dialog ("Términos y
   condiciones").
2. **Given** the terms unchecked, **When** the button is pressed, **Then**
   an alert says "Antes de realizar una preoferta debes aceptar los términos
   y condiciones." and nothing is sent.

   > **Changed 2026-11-25** (owner): the terms-required alert also shows a "Cancelar" button. See Change log.
   > **Changed 2026-11-27** (owner): the terms checkbox and the terms-required alert are gone from the online footer ("la tarjeta donde está los términos y condiciones no debe estar visible"). Pressing "Haz tu pre-oferta" opens the terms modal until the visitor accepts it there. Accepting closes the modal and runs the pre-offer press, as if the visitor pressed "Haz tu pre-oferta" again. See Change log.

3. **Given** the terms checked, **When** the button is pressed, **Then** one
   pre-offer is sent (no amount, no confirmation, as production), the
   button ignores repeat presses until the service answers, and the
   checkbox locks (checked and disabled) once the service confirms it; on a
   service error it stays enabled.
4. **Given** the user already holds a pre-offer, **Then** the checkbox loads
   checked and disabled.
5. **Given** the service answers "insufficient balance", **Then** the
   "Saldo insuficiente" dialog shows with "Ir a recargar saldo." linking to
   `/admin/recargar-saldo`; any other service error shows its message in an
   alert.
6. **Given** another bidder pre-offers, **Then** the current offer, next
   amount, `inscritos` and `ofertas` update without a reload.
7. **Given** a sanctioned user, **Then** no live connection opens, no
   countdown is shown, the button keeps "Haz tu pre-oferta" with the base
   price (also at and after the start time — it never becomes "Ingresar a
   subasta en vivo", as production) and pressing it shows "CUENTA
   SUSPENDIDA" — "Tu cuenta ha sido suspendida hasta el {sanction end}".
8. **Given** the live connection drops, **Then** the card shows a
   reconnecting state, retries automatically and resumes when back; after
   repeated failures it shows an error state with a retry action. The page
   is never reloaded.

---

### User Story 5 - Favorites (Priority: P2)

**Acceptance Scenarios**:

1. **Given** a guest, **When** a heart (card or detail) is pressed, **Then**
   they go to `/auth/login`.
2. **Given** a logged-in user, **When** a heart is pressed, **Then** it
   toggles filled/empty immediately and is saved (simulated unless live); on
   failure it reverts and a toast explains it.
3. **Given** a logged-in user, **Then** hearts load filled for auctions
   already in their favorites.

---

### User Story 6 - Search engines and shared links (Priority: P3)

**Acceptance Scenarios**:

1. **Given** `/subastas`, **Then** the title is "Subastas Online - Individual
   | Pasa La Posta" and the description "Subasta online en Perú de carros,
   camiones, chatarra, maquinaria pesada, etc.", with canonical, social
   preview and production's online-auctions structured data.
2. **Given** `/subastas/{uid}`, **Then** the server-rendered title is
   "{name} | Subasta Online - Individual", with a description naming the
   auction and its company, canonical and a social preview using the main
   image.
3. **Given** the sitemap, **Then** it lists `/subastas` and the current
   online auction details.

### Edge Cases

- Missing category, subcategory, state, fee, brand, model, color, year or
  company on an item → the card/detail omits that piece and never crashes.
- Guarantee as a number (`200`) in the list and as a string (`"200.00"`) in
  the detail → both shown as `USD 200.00`.
- Price range with no maximum (`max` empty) or `min == max` → the slider is
  disabled and shows the available bound(s); no request with an empty bound.
- Filter URL with an unknown type, a non-numeric id or a malformed date →
  ignored as if absent; price values are clamped to the service's bounds.
- A filter or price change after scrolling → the list restarts from the
  first page (never from a stored "next page" address).
- The service reports an out-of-range page → scrolling stops; loaded cards
  stay.
- Auction start already passed at load → the card is in the post-flip state
  immediately (no negative countdown).
- The tab is hidden for 60 s or more → on return the page data refreshes in
  place (production reloads the page).
- Session expires while on the detail (the service rejects the session) →
  the session is cleared as in 014 and the card falls back to the guest
  variant.
- Live channel sends an unknown or malformed message → ignored.
- Double press on "Haz tu pre-oferta" or a heart → one request.
- A detail with no banners → the promotions carousel is omitted.

## Requirements *(mandatory)*

### Functional Requirements

**List (`/subastas`)**

- **FR-001**: The list MUST render production's layout and copy (heading
  "Subastas online", intro text, filter bar, grid, register banner, brands
  strip) at the four widths.
- **FR-002**: The list MUST model loading (12 skeletons), success, empty
  ("No hay resultados") and error (message + retry) as distinct states.
- **FR-003**: The filter bar MUST offer a company dropdown ("Empresa") and a
  category dropdown ("Categoría") with nested subcategories, each option
  with its `({qty})`; only one of company/category/subcategory MAY be active
  at a time.
- **FR-004**: The price slider MUST take its bounds from the service, show
  production's labels and apply on release, combined with the active filter
  and date.
- **FR-005**: Every active filter (type/id, price min/max, date) MUST be
  reflected in the URL and restored from it on load, reload and
  back/forward; the legacy `?type=&id=` and `?date=YYYY-MM-DD` links MUST
  keep working.
- **FR-006**: "Limpiar filtro" MUST clear every filter, replace the URL and
  refetch the full list.
- **FR-007**: The list MUST load further pages by following the service's
  next-page link as the visitor scrolls, show 3 skeletons and a spinner
  while loading, and stop when none remains; any filter change MUST restart
  from the first page.
- **FR-008**: Cards MUST reuse the home page auction card, extended with the
  favorite toggle, production's relative-time badge (`¡Empieza dentro de
  …!`, `¡Ya inició hace …!`, `en` on mobile), and variant options
  (start/end wording, visible stats, heart visibility) that 016/017 need.
- **FR-009**: Clicking a card image or "Participar" MUST open
  `/subastas/{uid}`.

**Detail (`/subastas/[uid]`)**

- **FR-010**: The detail MUST render production's blocks: gallery with
  synced thumbnails, company logo, stats line, "Reservar visita" WhatsApp
  link, "Descripción" and "Ficha técnica" panels, global testimonials
  (avatar, name, relative date, message), right card and promotions
  carousel (auto-advancing every 2.5 s).

> **Changed 2026-11-27** (owner): the detail gallery (synced thumbnails + slider) is replaced by spec `045-galeria-imagenes`: a bento grid from a 640 px gallery area, a swipe carousel below, and a full-screen lightbox with zoom. The component is shared by the 015, 016 and 017 detail shell. See Change log.

> **Changed 2026-11-25** (owner): testimonials are an accessible carousel under a "Testimonios" heading, not a plain list. See Change log.

- **FR-011**: The detail content MUST render without waiting for the visit
  counter; the visit MUST be counted once per page load, silently ignoring
  failures.
- **FR-012**: Every rich-text field MUST be sanitized before display while
  preserving production's formatting.
- **FR-013**: Unknown `uid` MUST redirect to `/`; unknown sub-paths MUST
  redirect to `/subastas`.
- **FR-014**: Stats MUST start from the auction's own `participants` and
  `total_offers` and update from the live channel when connected.

**Countdown and times**

- **FR-015**: The countdown MUST show `{d} d : {h} h : {m} m : {s} s`
  (title "Inicia en:"), tick every second, round whole days down and switch
  to the started state at 60 s or less before the start time (at load or
  while running).

> **Changed 2026-11-25** (owner): the countdown uses production's title line and four outlined boxes with lime units and separators; format and behaviour are unchanged. See Change log.

- **FR-016**: All auction times MUST be read as America/Lima from either
  spelling and displayed in production's formats: card `25 de set. / 2:00
  p. m.`, detail `25 de septiembre / 2:00 PM`.
- **FR-017**: In the started state a logged-in, non-sanctioned user MUST see
  "Ingresar a subasta en vivo" linking to `/en-vivo/{uid}`; the start sound
  MUST play once on a live flip when the browser allows it.

**Pre-offer (logged-in only)**

- **FR-018**: Guests MUST see the guest card; its "Haz tu pre-oferta" MUST
  go to `/auth/login` and return to the detail after login. Guests MUST
  never open a live connection.
- **FR-019**: For logged-in users the system MUST read the account's
  sanction status and end date; sanctioned users MUST get the suspended
  card behaviour (no countdown, "Haz tu pre-oferta" with the base price on
  the button before and after the start time, "CUENTA SUSPENDIDA" alert)
  and no live connection.
- **FR-020**: For eligible users the system MUST obtain the per-auction
  live-channel credential on the server using the session, and only that
  credential MUST reach the browser; the session token MUST never reach it.
- **FR-021**: The live channel MUST drive the next amount, current top
  offer (alias + amount), `inscritos`, `ofertas` and the "pre-offer placed"
  state, and MUST ignore unknown messages.
- **FR-022**: Pressing "Haz tu pre-oferta" MUST require the accepted terms
  (else production's alert), send exactly one pre-offer request, and lock
  the checkbox once the service confirms.

  > **Changed 2026-11-27** (owner): the checkbox and the alert are replaced by the terms modal. Without accepted terms the press opens the modal; "Aceptar" enables only after the visitor reads to the end, accepting closes the modal and sends the pre-offer as the press would, and closing without accepting does not accept. See Change log.
- **FR-023**: Service errors MUST map to the "Saldo insuficiente" dialog
  (with "Ir a recargar saldo." → `/admin/recargar-saldo`) for insufficient
  balance and to an alert with the service message otherwise.
- **FR-024**: The account balance MUST be refreshed only after a pre-offer
  is confirmed or rejected, never on every live message (MR6).
- **FR-025**: A dropped live channel MUST reconnect automatically with
  back-off, show a reconnecting state, fall back to an error state with
  retry after repeated failures, and close when the visitor leaves; the
  page MUST never reload itself.

**Favorites, dialogs, SEO, safety**

- **FR-026**: Hearts on cards and the logged-in detail card MUST send
  guests to `/auth/login` and toggle favorites for logged-in users with
  optimistic update and rollback on failure.
- **FR-027**: The terms dialog ("Términos y condiciones" + close X) MUST
  show the auction's sanitized purchase conditions; the shared foundation
  MUST also provide the requirements dialog ("REQUERIMIENTOS" + bullet
  list), the alert dialog ("Mensaje", "Aceptar"/"Cancelar") and the
  embedded location map used by 016.

> **Changed 2026-11-25** (owner): the alert dialog centers its title and shows "Aceptar" (filled) and "Cancelar" (outlined, full width). See Change log.

- **FR-028**: The list and each detail MUST publish server-rendered title,
  description, canonical and social preview; the list MUST publish
  production's online-auctions structured data; the sitemap MUST include
  the list and current details.
- **FR-029**: Visit counts, favorites and pre-offers MUST go to the
  simulated backend (including a simulated live channel) unless the
  auctions environment mode is `live`; no automated test MAY write to
  production.
- **FR-030**: The following legacy defects MUST NOT be reproduced:
  countdown days rounded up; unsanitized rich HTML; the price slider refetching the stored next-page
  address; the detail blocked (spinner forever) by the visit counter; the
  full-page reload on the first live-channel error; one balance request
  per live message; crashes on missing nested fields; guests seeing 0
  inscritos/ofertas; filters lost on reload because price lived only in
  memory.
- **FR-031**: The page MUST refresh its data in place when the tab returns
  after being hidden for 60 s or more.

### Key Entities

- **Auction (summary)**: uid, numeric id, name, start time (Lima), base
  price + currency, guarantee, state, year, category, subcategory, fee,
  company (name, slug, logo), main image, visits, offers, participants,
  favorite reference.
- **Auction (detail)**: summary plus images, video, data sheet, description,
  purchase conditions, banners, "user already holds a pre-offer" flag,
  winner alias.
- **Filter options**: price bounds (max may be empty), categories with
  nested subcategories and counts, companies with counts.
- **List query**: one of company/category/subcategory + id, price min/max,
  date, page.
- **Testimonial**: name, message (rich text), creation date.
- **Live pre-offer state**: next amount, current top offer (alias, amount),
  participants, total offers, placed flag, connection status.
- **Account standing**: sanctioned flag, sanction end, available balance.
- **Auction kind**: online (this spec), sealed (016), multiple (017) —
  selects endpoints, wording, card variant and structured data.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: List and detail (guest, logged-in eligible, sanctioned,
  started states) match production within 4 px at 1440/1024/768/375 for
  the filter bar, cards, gallery, panels, right card and testimonials.
- **SC-002**: 100 % of automated test runs produce zero write requests to
  production (verified by recording outgoing requests).
- **SC-003**: The detail's main content is visible in 100 % of loads where
  the visit counter fails or times out.
- **SC-004**: The countdown differs by at most 1 s from Lima time and flips
  within 1 s of the 60-second mark for visitors in at least three different
  time zones.
- **SC-005**: For outages shorter than 30 s, after a live-channel drop the
  card resumes live updates within 10 s of the channel becoming reachable
  again, with zero page reloads; longer outages show the retry action
  (FR-025).
- **SC-006**: A filtered list URL reproduces the same results and labels in
  100 % of reloads and shared-link opens.
- **SC-007**: Rich-text fields render with zero executable content across
  every sampled production auction.
- **SC-008**: Unit coverage ≥ 80 % (target 100 %) for the auctions module
  and changed shared files; end-to-end flows for every user story pass.
- **SC-009**: The list and every detail expose a unique title, description
  and canonical to crawlers without running client scripts (filtered list
  URLs share the list's title and canonical `/subastas`); mobile Lighthouse
  for `/subastas` and one detail is recorded.

## Assumptions

- **Shared foundation for 016/017**: auction kinds and their data mapping
  (tolerating the number/string guarantee, both time spellings, empty price
  maximum and missing nested fields), list and filter fetching, the list
  page shell (filter bar, slider, grid, skeletons, infinite scroll, empty
  and error states, banner and brands strip), the card with its variants,
  the detail shell (gallery, panels, testimonials, promotions, stats), the
  countdown with a configurable title ("Finaliza en:" for 016), Lima time
  helpers, favorites, visit counter, dialogs (terms, requirements, alert,
  location map), metadata helpers and the simulated backend mode.
- **Out of scope for 015**: the sealed-offer form, "OFERTA ENVIADA",
  "Subasta cerrada", winner block and visit-reservation modal (016); the
  multiple variant and "Participar Ahora" hand-off (017); the live room
  (`/en-vivo`), the multiple room and `/admin/*` pages; posting
  testimonials; the "Venta a sobre cerrado" header rename for
  `visibility == 2` (not observed on online auctions, MR9).
- The online detail keeps production's WhatsApp "Reservar visita"; the
  requirements dialog and location map are delivered as shared pieces and
  verified in isolation until 016 uses them.
- Testimonials are the global list shared by all auction kinds (map §2.4).
- The pre-offer message carries no amount; the service decides the
  increment. Live payload shapes other than those in map §6.1 and the
  channel credential lifetime are unverified (MR4); the simulated channel
  follows map §6.1.
- The list page size is unknown; production never returned a second page,
  so infinite scroll is verified against the simulated backend.
- The visit counter response is unknown (MR1) and is not used.
- The legacy "inciar" typo ("Antes de realizar una preoferta debes inciar
  sesión…", guest branch of `offert()`) is unreachable in 015 because the
  guest button is a link to `/auth/login`; any copy constant that carries
  that sentence spells "iniciar".
- The login flow of 014 returns the visitor to the previous in-app page,
  which covers "Haz tu pre-oferta" and hearts for guests.
- The account balance response exposes the sanction flag and end date
  (legacy fields `is_sanctioned`, `sanction_end`).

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
- **2026-11-27** (owner): In the floating filter modal, option labels written in capitals (most company names) render 2px smaller (13 px instead of 15 px in the list, `text-sm` instead of `text-base` in the closed select) and long names wrap onto two lines instead of being cut (the base `SelectItem` text is `whitespace-nowrap shrink-0`, overridden on its first child; owner: "el texto es muy largo y no se ve todo, debería verse en dos líneas") ("en el filtro cuando es mayúscula se puede reducir dos puntos la fuente"). Files: features/auctions/components/list/filter-select.tsx, features/auctions/__tests__/filter-select.test.tsx.
- **2026-11-27** (owner): The badge gradient is more saturated so it reads on any photo ("resalta un poco más el fondo para que sea más visible"): `#E4F98F` → `#CFDDFF` plus `shadow-sm`; the text is a slightly deeper blue `#1d47d1` so it keeps ≥ 4.5:1 contrast on both ends (primary `#2556f0` was 4.2:1 on the blue end). Files: features/auctions/components/auction-card.tsx, features/auctions/__tests__/auction-card.test.tsx.
- **2026-11-27** (owner): The time badge combines the pastel lime with the brand light blue ("¿puedes combinar con un color azul light o algo parecido?"): a left-to-right gradient `#F3FCD2` → `secondary-light` (`#eff5ff`) with primary-blue text and the time in bold; the orange urgency dot stays. Files: features/auctions/components/auction-card.tsx, features/auctions/__tests__/auction-card.test.tsx.
- **2026-11-27** (owner): The card's time badge ("¡Empieza dentro de 35 minutos!") was too much yellow ("hay mucho amarillo"). A dark `#353845` variant was tried and rejected the same day ("se ve mucho negro ... colores más cálidos pero menos amarillo"). It now sits on a soft pastel lime `#F3FCD2` with dark text and the time words in bold; under 24 h a warm orange dot pulses before the text (static with reduced motion). Shared by every list card (015–020). Files: features/auctions/components/auction-card.tsx, features/auctions/components/relative-time-badge.tsx, features/auctions/__tests__/auction-card.test.tsx, features/auctions/__tests__/relative-time-badge.test.tsx.
- **2026-11-27** (owner): The floating filter bubble uses the PLP lime (`bg-accent`, dark `text-accent-foreground`, a faint ring) instead of the primary blue, and its active-count badge flips to blue ("quizás el fondo del botón de la burbuja que sea el amarillo que utiliza PLP y no el azul"). Shared by the online, multiple and collection lists. Files: features/auctions/components/list/floating-filter-shell.tsx, features/auctions/__tests__/floating-filters.test.tsx.
- **2026-11-27** (owner): The online list's filters float, as on the multiple list. "los filtros colocar en una burbuja fixed en la parte inferior centrado, luego cuando haga click la burbuja abrir el modal para aplicar los filtros" and "ahora aplica en subastas, vehiculos-seminuevos, vehiculos-siniestrados y subastas-del-dia". Pressing the bubble opens the modal; the company and category selects and the price slider are staged and applied with "Aplicar". The bubble, the modal frame and the footer are shared (`components/list/floating-filter-shell.tsx`, `filter-select.tsx`, `price-slider-field.tsx`). Mobile (owner): the label reads "Filtrar" below 640 px, never wraps, and the bubble is capped so it never reaches the WhatsApp button. The config flag `filterLayout: "floating"` is set on the `auctions` kind; sealed (016) stays on the bar. Files: features/auctions/kinds.ts, features/auctions/components/list/floating-filters.tsx, features/auctions/components/list/floating-filter-shell.tsx, features/auctions/__tests__/kinds.test.ts, features/auctions/__tests__/auction-list-floating-filters.test.tsx, features/auctions/__tests__/auction-list-empty.test.tsx.
- **2026-11-27** (owner, from 017): Header spacing (owner 2026-11-27: "la altura debe mejorar y homologar"): when the inline filter bar is not rendered (empty and unfiltered list) the heading block uses `pt-8 pb-8 min-[992px]:pt-10 min-[992px]:pb-10` instead of `pt-6 pb-8 min-[992px]:pt-0`; with the bar the classes are unchanged. Applies to this list only when it is empty and unfiltered (no inline bar); with results or filters nothing changes. Files: features/auctions/components/list/auction-list-page.tsx, features/auctions/__tests__/auction-list-floating-filters.test.tsx.
- **2026-11-27** (owner): The auctions list with nothing to show gets a real empty state instead of the bare "No hay resultados" ("cuando no hay subastas puedes mejorar la comunicación visual ... si no hay subastas tampoco debería aparecer los filtros"). Without filters in the URL the filter bar is hidden and a soft card shows a lime gavel icon, "Por ahora no hay subastas disponibles", a short hint and a link to the other kind (online ↔ multiple; sealed is never suggested — owner: "este botón no debes colocar Ver subastas a sobre cerrado"). With filters the bar stays and the card says "No encontramos subastas con estos filtros" with a "Limpiar filtros" link to the bare list path. `AuctionListPage` is shared, so 015, 016 and 017 lists change together; the curated collections keep `ListEmpty`. Files: features/auctions/components/list/list-states.tsx, features/auctions/components/list/auction-list-page.tsx, features/auctions/constants.ts, features/auctions/__tests__/auction-list-empty.test.tsx.
- **2026-11-27** (owner): "Ficha técnica" is a bordered table instead of a `label : value` list ("colocar como una tabla con bordes ... dale un estilo de Pasa la Posta"): rounded `border-line` frame, row dividers, the label as a `th scope=row` on `bg-secondary-light` in the primary blue (a third of the width from 768 px), the value in the foreground colour. Same rows, order and `--` rule. The component is shared by the online (015), sealed (016) and multiple (017) detail. Files: features/auctions/components/detail/technical-sheet.tsx, features/auctions/__tests__/technical-sheet.test.tsx.
- **2026-11-27** (owner): The "Ingresar a subasta en vivo" label of the right card's button overflowed ("el texto ingresar ... reducir de tamaño porque se desborda"): every text-only label (no name line: the live-room link, the guest "Haz tu pre-oferta" — "aquí también haz tu pre-oferta se ve muy grande" — and the sealed submit) is 16 px (18 px from 1400 px, was 20/25 px) with tight leading, and the label column has 12 px side padding and `min-w-0`. The pre-offer amount keeps its size. Shared by 016/017 live links. Files: features/auctions/components/online/right-card.tsx, features/auctions/__tests__/right-card.test.tsx.
- **2026-11-27** (owner): The right card's body is vertically tighter ("dentro de la tarjeta también reduce espacios verticales"): body padding-top 21 → 16 px and gap 10 → 8 px; the price block's bottom margin 25 → 0 px; the offer label 11 → 2 px, the amount 5 → 4 px, the icons 7 → 4 px below; the warranty line loses its 5 px block padding and 11 px margin (6 px above only). `CardSummary`/`RightCard` are shared, so the sealed (016) and multiple (017) cards tighten too. Files: features/auctions/components/online/right-card.tsx, features/auctions/__tests__/right-card.test.tsx.
- **2026-11-27** (owner): The online card's countdown drops the visible "Inicia en:" line (it stays the timer's accessible name) and its vertical spacing: only the strip's 12 px padding remains around the four boxes (was title + 10 px inner padding + 7 px margin), so the dark strip is about 50 px shorter ("del contador elimina: Inicia en: y reduce los espacios verticales"). New `compact` prop on `Countdown` / `CountdownFrame` / `CountdownPlaceholder`, passed only by `OnlineCard`; sealed ("Finaliza en:") and multiple keep the title. Files: features/auctions/components/detail/countdown.tsx, countdown-placeholder.tsx, features/auctions/components/online/online-card.tsx, features/auctions/__tests__/countdown.test.tsx.
- **2026-11-27** (owner): The pre-offer terms modal keeps its header ("Términos y condiciones" and the close X) fixed above the terms, and the terms region always shows its scrollbar (`overflow-y-scroll` plus the new `scrollbar-always` utility in app/globals.css: a styled WebKit/Blink scrollbar that does not auto-hide, with `scrollbar-width`/`scrollbar-color` for Firefox), so the visitor knows there is more to read ("lo que está sombreado siempre visible y el scroll del body del modal siempre debe estar visible para que el usuario sepa que tiene que hacer scroll"). Files: features/auctions/components/dialogs/terms-dialog.tsx, app/globals.css, features/auctions/__tests__/terms-dialog.test.tsx.
- **2026-11-27** (owner): The online card's offer button (pre-offer, live-room link, guest login, suspended) is the card's flush last row: square top corners, 7 px bottom corners (the card's 8 px radius inside its 1 px border) and no 15 px margin below, so the white strip under it is gone ("mejora o elimina ese borde blanco ... top left radius 0, top right 0, bottom left/right aplica radius"). New constant `CARD_FOOTER_BUTTON`; `OFFER_BUTTON` stays for the sealed form, whose checkbox sits below the button. Files: features/auctions/components/online/right-card.tsx, preoffer-footer.tsx, guest-card.tsx, online-card.tsx, features/auctions/__tests__/preoffer-footer.test.tsx.
- **2026-11-27** (owner): Two changes to the online detail. (A) The pre-offer terms checkbox ("He leído y acepto…") and its terms-required alert are removed from the online footer: "la tarjeta donde está los términos y condiciones no debe estar visible". Pressing "Haz tu pre-oferta" opens the terms modal while the terms are not accepted. Its "Aceptar" button stays disabled until the visitor scrolls to the end ("recién se habilita el botón de aceptar"), and the hint "Desplázate hasta el final para aceptar." shows until then. Closing with the X, Escape or the backdrop does not accept, so the next press opens the modal again. Accepting closes the modal and runs the "Haz tu pre-oferta" action (owner, final decision the same day: "después de que acepta los términos y condiciones que ejecute la acción del botón como si estuviera llamando a haz tu pre-oferta"; it briefly ran no action). Once accepted, or with a placed pre-offer, the press sends directly. The modal's header (title and close X) briefly scrolled with the terms ("El botón de cerrar no debería ser fijo"); the same day the owner asked for it to stay visible, see the entry above. The sealed form is unchanged. (B) The right card has a border (`border-line`) and a soft shadow around the countdown and the body, as one card ("el card tmb debe tener un borde y box shadow"). `RightCard` is shared, so 016 and 017 change too. Files: features/auctions/components/online/preoffer-footer.tsx, features/auctions/components/dialogs/terms-dialog.tsx, features/auctions/constants.ts, features/auctions/components/online/right-card.tsx, features/auctions/__tests__/preoffer-footer.test.tsx, features/auctions/__tests__/terms-dialog.test.tsx, features/auctions/__tests__/right-card.test.tsx.
- **2026-11-27** (owner): The detail header is grouped into one row from 768 px: the company logo (40 px tall), a thin divider and the stats on the left, the visit action on the right. Before, the logo sat alone on its own line above the stats. Below 768 px the identity group wraps and the action drops under it. The header is shared by the online (015), sealed (016) and multiple (017) detail shell. Owner request: "agrupar mejor esto pq el logo se ve muy solito". Files: features/auctions/components/detail/detail-header.tsx, features/auctions/__tests__/detail-header.test.tsx.
- **2026-11-27** (owner, 045): The detail gallery is replaced by `specs/045-galeria-imagenes` (bento grid with "+N fotos" and "Ver galería (N)" from a 640 px gallery area, CSS scroll-snap carousel below it, full-screen lightbox with counter, arrows, keyboard, thumbnails and zoom, loaded on demand). The `Gallery` component is shared by the online (015), sealed (016) and multiple (017) detail shell, so all three change together. Implemented in commit 1b91038. Files: features/auctions/components/detail/gallery.tsx and new gallery-* components.
- **2026-11-25** (040): The shared `AuctionCard` is more compact. The tag ("del {year} - {state}") moved from the body to the bottom-left corner of the image (overlay, `pointer-events-none`), so the body starts with the title. "Precio base" and the amount share one centered line (label first, amount bold `text-lg`), and the footer padding went from `py-3` to `py-2.5`. The visits count moved from the stats row to an overlay on the image's bottom-right corner (`data-slot="card-visits"`), so offers and participants stay in the body (2026-11-25, owner request: "459 Visitas también colocar en la imagen inferior derecha"). The card's links, heart, relative badge, date, warranty and company are unchanged. Owner request: "compactar la información". Data: no change. Files: features/auctions/components/auction-card.tsx, features/auctions/__tests__/auction-card.test.tsx, specs/040-tarjeta-subasta-compacta/.
- **2026-11-25** (owner, 039): The online detail right column no longer offsets below a pinned site header. The `body:has(header[data-pinned]) [data-sticky-right]` rule was removed because the header no longer pins. The column keeps its own `position: sticky` at `top-4` (16px) at or above 1200px. Files: app/globals.css.
- **2026-11-25** (owner): Matched production's right card and message dialog. The countdown uses production's title line and four outlined boxes (lime units and separators). The right card takes production's measured sizes (14px text, 8px radius, no shadow, footer outside the padded box), a lime fee tag, a left-aligned offer icon (BasePriceIcon for guests, OfferIcon for logged-in users), a plus-icon offer button (84/98px) and a custom 24px terms checkbox with check.svg. The shared AlertDialog centers its 28px bold title, shows Aceptar filled and Cancelar outlined full width, and the terms-required alert now shows Cancelar. Why: visual parity with production. Commit bca3725. Files: features/auctions/components/detail/countdown-placeholder.tsx, features/auctions/components/online/right-card.tsx, features/auctions/components/online/online-card.tsx, features/auctions/components/online/guest-card.tsx, features/auctions/components/online/preoffer-card.tsx, features/auctions/components/online/preoffer-footer.tsx, features/auctions/components/dialogs/alert-dialog.tsx, features/auctions/components/multiple/multiple-icons.tsx, public/images/check.svg.
- **2026-11-25** (owner): Online detail right column is sticky on desktop (at or above 1200px), below the pinned site header. body overflow-x changed from hidden to clip, because hidden made body a scroll container and broke position: sticky. The site header publishes --site-header-height and data-pinned. Commit 7cf8ae1. Files: app/globals.css, features/auctions/components/detail/auction-detail-shell.tsx, features/auctions/components/detail/auction-detail-page.tsx, features/layout/components/site-header.tsx.
- **2026-11-25** (owner): Testimonials changed from a plain list to an accessible Swiper carousel under an h2 "Testimonios" (figure/blockquote/figcaption cards; 3 per view at or above 1200px, 2 at or above 768px, 1.1 on mobile; pages move a full view; no autoplay or loop; labelled prev/next; aria-live range status; reduced-motion speed 0). This departs from production's list at the owner's UX request. Commit 4c71e59. Files: features/auctions/components/detail/testimonials.tsx, features/auctions/components/detail/testimonials-carousel.tsx.
- **2026-11-25** (owner): Default avatar replaced by a brand speech-bubble SVG (lime #E1FE2F on #23252E) in the testimonials and the sealed winner block. Commit 0b8b3b9. Files: public/images/avatars/avatar.svg, features/auctions/constants.ts.
- **2026-11-25** (owner): Default avatar redesigned again as an online-auction bidder: a smiling illustrated character in a lime sweater raising a white bidding paddle numbered "1" on a brand-blue gradient (#4A84FF to #1D3FC4; a first flat-silhouette draft was rejected by the owner) (replaces the speech bubble, which the owner rejected). Same path, so testimonials and the sealed winner block pick it up. Files: public/images/avatars/avatar.svg.
