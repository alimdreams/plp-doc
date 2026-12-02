# Feature Specification: Subastas a sobre cerrado (sealed-offer auctions)

> **Superseded 2026-11-24** (owner, spec 036 follow-up): an unknown/ended auction or malformed uid answers HTTP 404 via `notFound()`, no redirect to `/`.

**Feature Branch**: `016-subastas-cerradas`

**Created**: 2026-09-24

**Status**: Draft

**Input**: Migrate the legacy Angular route `subastas-sobre-cerrado` (sealed
or "sobre cerrado" auctions: the list at `/subastas-sobre-cerrado` and the
detail at `/subastas-sobre-cerrado/[uid]`) to Next.js, reusing the shared
auctions foundation delivered by `015-subastas` (list shell, filters, card,
detail shell, favorites, visit counter, dialogs, SEO helpers, simulated
backend), with visual and functional parity against production
(`https://www.pasalaposta.com/subastas-sobre-cerrado`).

Behaviour was taken from the Angular code and from GET-only production
checks of 2026-09-24 (see `specs/_source-maps/auctions.md`, cited as
"map §n", its risks as "MR1–MR13"). Everything 015 already specifies for
all auction kinds (filters, URL state, infinite scroll, card layout,
gallery, panels, testimonials, time handling, favorites, visit counter,
visibility refresh, sanitisation) applies here unchanged and is only
referenced, not re-specified ("015 FR-0nn").

## Clarifications

### Inherited from 015 (final)

- Parity at 1440/1024/768/375; Spanish routes, English identifiers; the
  browser never talks to the auction service directly for anything that
  needs the session.
- Every write (visit counter, favorites, and here the sealed offer and the
  visit reservation) goes to the deterministic simulated backend unless the
  auctions environment mode is `live`. Tests never write to production.
- Times are naive America/Lima in two spellings and are read as Lima time
  whatever the visitor's time zone (MR7).
- The 60-second-early flip (MR5) is kept: here the auction counts as
  **closed** at 60 s or less before its closing time, as production does.
- Unknown or removed `uid` → redirect to `/`; extra sub-path → the list.
- Card badge switches to the short (mobile) wording below **992px**; base
  prices use production's grouping without decimals (`USD 3,200`), while
  guarantee and slider keep two decimals (`USD 200.00`).
- The visit counter never delays or blocks the detail (MR1). A first
  render whose upstream read fails shows the site's generic error page
  ("No pudimos cargar esta página." + retry), as 015 settled.
- Legacy defects are not ported (MR11): see FR-024.

### Resolved while writing this spec (informed defaults)

- The "Venta a sobre cerrado" header rename for `visibility == 2` (MR9) is
  **dead code** in the legacy app: the toolbar sets a title variable that
  no template renders. Nothing is migrated.
- `/subastas-sobre-cerrado` stays out of the main menu (production); it is
  reached from the home sealed section, cards and shared links.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse and filter sealed auctions (Priority: P1)

A visitor opens `/subastas-sobre-cerrado` (from the home sealed section or
a shared link), sees the heading "Subastas a sobre cerrado", the shared
intro text and a grid of sealed-auction cards, filters by company,
category/subcategory, price or date, and scrolls for more — the same
experience as the online list (015 US1) with sealed data and wording.

**Why this priority**: the list is the only entry point to sealed
auctions; without it no detail is reachable except by shared link.

**Independent Test**: load `/subastas-sobre-cerrado` against production
(read-only; currently empty) and against the simulated backend with
sealed fixtures; apply each filter, reload, and check the same list and
labels return.

**Acceptance Scenarios**:

1. **Given** the list loads, **Then** it shows production's layout: filter
   bar "Filtrar Subasta", heading "Subastas a sobre cerrado", the intro
   "Lleva tu negocio más lejos con nuestras subastas online. Conecta con
   más compradores y amplía tus oportunidades de venta.", the grid, the
   register banner and the brands strip.
2. **Given** sealed auctions exist, **Then** each card shows the 015 card
   content with the sealed variant: badge `¡Finaliza dentro de 22 horas!`
   (`¡Finaliza en 22 horas!` below 992px; `¡Ya inició hace …!` when the
   time has passed, as production), `{n} Visitas`, `{n} Ofertas`,
   `{n} Participantes`, `Precio base {S/.|USD} …` following the auction's
   currency, and **no favorite heart**.
3. **Given** a card, **When** its image or "Participar" is clicked,
   **Then** `/subastas-sobre-cerrado/{uid}` opens.
4. **Given** the filter bar, **When** a company, category, subcategory,
   price range or date is applied or cleared, **Then** the list, the
   labels and the URL behave as 015 US1 scenarios 3–7, staying on
   `/subastas-sobre-cerrado` (options and bounds come from the sealed
   filter source).
5. **Given** no sealed auction exists (production today), **Then** "No hay
   resultados" shows and the price slider is disabled showing the available
   bound, with no request carrying an empty bound.
6. **Given** the service fails, **Then** the 015 error state with retry
   shows instead of an empty grid.

---

### User Story 2 - View a sealed auction's detail (Priority: P1)

A visitor opens a card and lands on `/subastas-sobre-cerrado/{uid}`: the
015 detail shell (gallery, company logo, "Descripción" and "Ficha técnica"
panels, testimonials, promotions) with the sealed header and the sealed
right card counting down to the **closing** time.

**Why this priority**: the detail is where a bidder decides and acts; it
must render for guests and logged-in users even when secondary calls
fail.

**Independent Test**: in simulated mode open a sealed fixture as a guest;
check every block, the `Finaliza en:` countdown, the guest card, and that
no write reaches production.

**Acceptance Scenarios**:

1. **Given** the detail, **Then** the header shows the company logo,
   `{n} visitas | {n} ofertas` (ofertas = the auction's participant count,
   as production) and a "Reservar visita" **button** (not the WhatsApp
   link used by 015).
2. **Given** the right card while open, **Then** it shows the `Finaliza
   en:` countdown (`{d} d : {h} h : {m} m : {s} s`, days rounded down),
   the name, `Subasta: 25 de septiembre / 2:00 PM`, "Precio base",
   `{S/.|USD} 3,200` per the auction currency, `{fee} del precio
   adjudicado` and `Garantía USD 200.00`.
3. **Given** a guest, **Then** the card ends with "Haz tu pre-oferta"
   (production copy), which goes to `/auth/login` and returns to this
   detail after login; guests see it whether the auction is open or
   closed, and never see the offer form or the winner block.
4. **Given** 60 s or less remain before closing (at load or while
   watching), **Then** the countdown disappears and the card enters the
   closed state (User Story 3 scenarios 5–6); no negative countdown ever
   shows.
5. **Given** the page loads, **Then** one visit is counted for the sealed
   auction (simulated unless live) without delaying the page; a failed
   count never hides content.
6. **Given** an unknown or removed `uid`, **Then** the visitor is
   redirected to `/`; **given** an extra segment under
   `/subastas-sobre-cerrado/{uid}/…`, **Then** they land on
   `/subastas-sobre-cerrado`.
7. **Given** a detail with banners, **Then** the promotions carousel shows
   and auto-advances every 2.5 s; without banners it is omitted.

---

### User Story 3 - Submit a sealed offer (Priority: P1)

A logged-in, non-sanctioned user who has not yet offered fills "Monto a
ofertar" (and optionally "Comentario"), accepts the terms and presses
"Enviar oferta". The offer is recorded once and the card confirms it with
"OFERTA ENVIADA".

**Why this priority**: the sealed offer is the business action of this
auction type; it is what distinguishes it from the online flow.

**Independent Test**: in simulated mode log in, open an open sealed
fixture, submit an offer; check the confirmation, that it persists on
reload, and repeat with the simulated validation-error, service-error,
sanctioned and already-offered accounts/fixtures.

**Acceptance Scenarios**:

1. **Given** a logged-in eligible user who has not offered on an open
   auction, **Then** the card shows the heart and the form: legend
   "SUBASTA A SOBRE CERRADO", text "Realiza tu oferta a sobre cerrado con
   tu mejor oferta.", "Monto a ofertar" (currency-prefixed `S/. ` or
   `USD `, thousands separated by `,`, whole amounts only, placeholder
   `0`), "Comentario" (optional), the checkbox "He leído y acepto los
   términos y condiciones de la subasta." whose link opens the terms
   dialog, and "Enviar oferta".
2. **Given** the amount is empty, **Then** "Enviar oferta" is disabled and,
   once the field was touched, "(*) Campo requerido." shows.
3. **Given** the terms unchecked, **When** "Enviar oferta" is pressed,
   **Then** the alert "Antes de realizar una preoferta debes aceptar los
   términos y condiciones." shows and nothing is sent.

   > **Changed 2026-11-25** (owner): the terms-required alert also shows a "Cancelar" button. See Change log.

4. **Given** a valid amount and the terms checked, **When** "Enviar oferta"
   is pressed, **Then** a confirmation dialog shows the formatted amount;
   cancelling sends nothing and keeps the form values; confirming sends
   exactly one offer (amount + comment), the form is locked with a sending
   indicator until the service answers, and on success the form is
   replaced by "OFERTA ENVIADA" — "¡Tu oferta se envió con éxito! Te
   enviaremos un correo con los detalles y pasos a seguir." (Deliberate
   deviation from production, which sends on the first press — clarified
   2026-09-24.)
5. **Given** the service rejects the offer with a validation message,
   **Then** that first message shows in the alert dialog and the form stays
   editable with its values; **given** any other failure, **Then** "Error
   al procesar datos" shows and the form stays editable.
6. **Given** the user already holds an offer on this auction (on load or
   after sending), **Then** "OFERTA ENVIADA" shows instead of the form,
   both while open and after closing.
7. **Given** the auction closed and the user never offered, **Then** the
   card shows "Subasta cerrada"; **given** a winner is known, **Then**
   "EL GANADOR DE LA SUBASTA ES", the avatar and the winner's alias show
   below the footer.
8. **Given** a sanctioned user with no offer on record on an open auction,
   **Then** no form is
   shown; instead the card shows "CUENTA SUSPENDIDA" — "Tu cuenta ha sido
   suspendida hasta el {sanction end}" (production shows an empty footer,
   a gap not ported).
9. **Given** the session expired, **When** the offer is sent, **Then** the
   session is cleared as in 014, the card falls back to the guest variant
   and nothing is recorded.

---

### User Story 4 - Reserve a visit to inspect the goods (Priority: P2)

Before offering, a logged-in user opens "Reservar visita", sees the
available visit slots and the entry requirements, books one slot and gets
the visit details with a map.

**Why this priority**: sealed auctions are usually physical goods that
bidders inspect first; it is valuable but does not block offering.

**Independent Test**: in simulated mode, as a guest press "Reservar
visita" (alert), then log in and book a slot; check the thank-you view,
that the slot shows "Agendado" when reopened, and the empty, full and
error cases.

**Acceptance Scenarios**:

1. **Given** a guest, **When** "Reservar visita" is pressed, **Then** the
   alert dialog shows "Para ver los horarios disponibles debes iniciar
   sesión o crear una cuenta." with only "Aceptar".
2. **Given** a logged-in user, **When** "Reservar visita" is pressed,
   **Then** a dialog "AGENDA PARA LAS VISITAS" (with close X) loads the
   slots for this auction and lists each as `Fecha: dd/MM/yyyy` and
   `Desde: h:mm a - h:mm a`, with an "Agendado" badge on the slot the user
   already booked and a selectable marker otherwise; slots with no places
   left and not booked by the user are hidden.
3. **Given** no slot is available, **Then** "NO HAY DATOS PARA MOSTRAR"
   shows.
4. **Given** the link "(*) Requisitos para el ingreso a la subasta.",
   **When** pressed, **Then** the requirements dialog "REQUERIMIENTOS"
   lists each requirement.
5. **Given** an unbooked slot, **When** it is selected, **Then** the
   confirmation "¿Estás seguro de registrar en este horario?"
   ("Aceptar"/"Cancelar") shows; on "Aceptar" one reservation is sent
   (simulated unless live) to the same auction service production uses —
   the online-auction reservation endpoint — even though the slots come
   from the sealed one (production parity, clarified 2026-09-24; the
   legacy modal omits its "closed" flag, a likely bug to raise with the
   backend team, not fixed here).
6. **Given** the reservation succeeds, or a booked slot is selected,
   **Then** the thank-you view shows "Regresar", "VISITA RESERVADA", "Tu
   visita ha sido reservada con éxito. Hemos enviado a tu correo toda la
   información de la visita.", the embedded location map and "Dirección:",
   "Fecha y hora:", "Referencia:", "Contacto:", "Teléfono:".
7. **Given** the reservation is rejected with a message, **Then** that
   message shows; any other failure shows "Error al procesar los datos.";
   in both cases the slots reload.
8. **Given** loading the slots fails, **Then** the dialog shows an error
   state with a retry action (production shows nothing).

---

### User Story 5 - Favorites on the sealed detail (Priority: P3)

**Acceptance Scenarios**:

1. **Given** a logged-in user on the detail, **Then** the heart loads
   filled when the auction is already a favorite and toggles as 015 US5
   (optimistic, rollback with a toast on failure).
2. **Given** a guest, **Then** no heart is shown on the detail or the
   sealed cards (production).

---

### User Story 6 - Search engines and shared links (Priority: P3)

**Acceptance Scenarios**:

1. **Given** `/subastas-sobre-cerrado`, **Then** the server-rendered title
   is "Subastas a sobre cerrado | Pasa La Posta" and the description
   "Subasta sobres cerrados en Perú de carros, camiones, chatarra,
   maquinaria pesada, etc.", with canonical and social preview; filtered
   URLs share the list's title and canonical.
2. **Given** `/subastas-sobre-cerrado/{uid}`, **Then** the server-rendered
   title is "{name} | Subasta Online - Sobre cerrado", with a description
   naming the auction and its company, canonical and a social preview
   using the main image.
3. **Given** the sitemap, **Then** it lists `/subastas-sobre-cerrado` and
   the current sealed auction details (none today).

### Edge Cases

- Everything listed in 015's edge cases for missing nested fields, both
  guarantee types, both time spellings, empty/equal price bounds, malformed
  filter URLs, filter change after scrolling, out-of-range page, hidden
  tab ≥ 60 s and double presses applies to sealed auctions too.
- Currency `PEN` → base price and amount input use `S/.`; anything else
  → `USD`. The guarantee is always shown in `USD` (production).
- An amount typed with separators or pasted text → only digits are kept;
  zero or negative amounts are not accepted.
- The countdown reaches the 60-second mark while the user is typing →
  the form is replaced by "Subasta cerrada" (or "OFERTA ENVIADA" if an
  offer is on record); an offer already in flight still reports its
  result.
- An offer confirmed by the service after the card flipped to closed →
  "OFERTA ENVIADA" shows.
- The balance/sanction lookup fails for a logged-in user → the card still
  renders (production waits forever); the form is shown and the service's
  own rejection decides.
- Winner known but the auction is still open → the winner block shows
  (it follows the data, as production).
- Reservation dialog closed while a request is in flight → no error shows
  after closing; the next open reloads the slots.
- Slot data with a missing map address → the thank-you view omits the map
  and keeps the text fields present.
- The service never returned a sealed auction on production or QA on
  2026-09-24 (MR10) → all detail states are proven against simulated
  fixtures.

## Requirements *(mandatory)*

### Functional Requirements

**List (`/subastas-sobre-cerrado`)**

- **FR-001**: The list MUST reuse the 015 list experience (015 FR-001 to
  FR-007) with the heading "Subastas a sobre cerrado", sealed auctions and
  the sealed filter options, staying on `/subastas-sobre-cerrado` for
  every filter link, including legacy `?type=&id=` and `?date=` links.
- **FR-002**: Sealed cards MUST use the card's sealed variant: "Finaliza"
  wording in the relative-time badge (desktop from 992px, short below),
  visible Visitas/Ofertas/Participantes, currency-aware base price, and no
  favorite heart; they MUST link to `/subastas-sobre-cerrado/{uid}`.
- **FR-003**: The list MUST NOT publish auction structured data
  (production publishes none for sealed auctions).

**Detail (`/subastas-sobre-cerrado/[uid]`)**

- **FR-004**: The detail MUST reuse the 015 detail shell (gallery, logo,
  "Descripción" and "Ficha técnica" panels, testimonials, promotions
  carousel, sanitised rich text, visit counted once without delay,
  redirects for unknown uid and extra segments) for sealed auctions.

> **Changed 2026-11-27** (owner): the detail gallery (synced thumbnails + slider) is replaced by spec `045-galeria-imagenes`: a bento grid from a 640 px gallery area, a swipe carousel below, and a full-screen lightbox with zoom. The component is shared by the 015, 016 and 017 detail shell. See Change log.

- **FR-005**: The header MUST show `{visits} visitas | {participants}
  ofertas` and a "Reservar visita" button that opens the reservation
  dialog for logged-in users and production's login alert for guests.
- **FR-006**: The right card MUST count down with the title "Finaliza en:"
  to the auction's closing time and MUST treat the auction as closed at
  60 s or less before it, at load or while watching.
- **FR-007**: The right card MUST show name, auction date, "Precio base"
  with the auction currency (`S/.` for PEN, else `USD`), the fee tag and
  `Garantía USD …`.
- **FR-008**: Guests MUST see the guest card ending with "Haz tu
  pre-oferta" → `/auth/login`, returning to the detail after login.
- **FR-009**: For logged-in users the system MUST read the account's
  sanction status and end date and whether the user already holds an
  offer on this auction, and MUST select exactly one footer state:
  offer form (open, not sanctioned, no offer), "OFERTA ENVIADA" (offer on
  record, open or closed), suspended notice (open, sanctioned, no offer),
  or "Subasta cerrada" (closed, no offer).
- **FR-010**: When a winner alias is known, logged-in users MUST see "EL
  GANADOR DE LA SUBASTA ES", the default avatar and the alias.

**Sealed offer**

- **FR-011**: The offer form MUST require a whole, positive amount entered
  with a currency prefix and thousands separators, accept an optional
  comment, and keep "Enviar oferta" disabled while the amount is invalid
  or an offer is being sent.
- **FR-012**: Sending MUST require the accepted terms (else production's
  alert) and an explicit confirmation in a dialog showing the formatted
  amount (cancel sends nothing), send exactly one offer (amount + comment)
  per confirmation, and switch to "OFERTA ENVIADA" only after the service confirms.
- **FR-013**: A service validation rejection MUST show its first message
  in the alert dialog; any other failure MUST show "Error al procesar
  datos"; in both cases the entered values MUST be kept.
- **FR-014**: The offer MUST be sent on the server with the user's
  session; the session token MUST never reach the browser, and an
  expired session MUST clear the session and fall back to the guest card.

**Visit reservation**

- **FR-015**: The reservation dialog MUST load the auction's visit slots,
  requirements, address, reference, contact name, contact phone and map
  location on the server with the user's session.
- **FR-016**: The dialog MUST list slots with production's date and time
  formats (Lima time), mark the user's booked slot "Agendado", hide full
  slots the user has not booked, and show "NO HAY DATOS PARA MOSTRAR"
  when none remain.
- **FR-017**: Selecting an unbooked slot MUST ask for confirmation and, on
  "Aceptar", send exactly one reservation; success or selecting a booked
  slot MUST show the thank-you view with the map and visit details.
- **FR-018**: A rejected reservation MUST show the service's first message,
  any other failure "Error al procesar los datos.", and then reload the
  slots; a failed slot load MUST show an error state with retry.
- **FR-019**: The requirements dialog ("REQUERIMIENTOS") MUST list the
  auction's entry requirements.

**Favorites, SEO, safety, modes**

- **FR-020**: The logged-in detail card MUST offer the favorite toggle of
  015 FR-026; guests MUST NOT see a heart on sealed cards or the detail.
- **FR-021**: The list and each detail MUST publish server-rendered title,
  description, canonical and social preview with production's titles
  (User Story 6); the sitemap MUST include the list and the current sealed
  details.
- **FR-022**: Visit counts, favorites, sealed offers and visit
  reservations MUST go to the simulated backend unless the auctions
  environment mode is `live`; the simulated backend MUST provide sealed
  fixtures for every card and footer state (open, closing within 90 s,
  closed, offer on record, winner, PEN currency, sanctioned account,
  validation rejection, service failure, slots booked/available/full/
  empty); no automated test MAY write to production.
- **FR-023**: The page MUST refresh its data in place when the tab returns
  after being hidden for 60 s or more (015 FR-031).
- **FR-024**: The following legacy defects MUST NOT be reproduced: the
  empty footer for sanctioned users; the detail never loading when the
  visit counter or the balance lookup fails; native browser alerts for
  offer errors (the shared alert dialog is used instead); a silent empty
  reservation dialog when slots fail to load; countdown days rounded up;
  unsanitised rich HTML; crashes on missing nested fields.

### Key Entities

- **Sealed auction (summary)**: the 015 auction summary with kind
  "sealed"; its time is the **closing** time.
- **Sealed auction (detail)**: the 015 auction detail plus "user already
  holds an offer" flag and winner alias (may be empty).
- **Sealed offer**: amount (whole number, auction currency), optional
  comment, owner (the logged-in user), auction.
- **Visit slot**: id, date, start and end time (Lima), booked-by-me flag,
  remaining places.
- **Visit information**: slots, entry requirements (names), address,
  reference, contact name, contact phone, map location.
- **Visit reservation**: slot, owner, auction.
- **Account standing**: sanctioned flag and sanction end (from 015).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The sealed list (populated and empty) matches production
  within 4 px at 1440/1024/768/375; the sealed right card in each footer
  state and the reservation dialog match the legacy layout within 4 px at
  the same widths (verified against the legacy styles, since production
  has no sealed auction to compare).
- **SC-002**: 100 % of automated test runs produce zero write requests to
  production (verified by recording outgoing requests).
- **SC-003**: The detail's main content is visible in 100 % of loads where
  the visit counter or the account standing lookup fails or times out.
- **SC-004**: 100 % of offer attempts produce at most one recorded offer,
  including double presses and presses during sending.
- **SC-005**: The card enters the closed state within 1 s of the
  60-second mark, identically for visitors in at least three different
  time zones.
- **SC-006**: A user can go from opening a sealed detail to "OFERTA
  ENVIADA" in under 1 minute, and from "Reservar visita" to "VISITA
  RESERVADA" in under 30 seconds, in the simulated environment.
- **SC-007**: A filtered sealed list URL reproduces the same results and
  labels in 100 % of reloads and shared-link opens.
- **SC-008**: Unit coverage ≥ 80 % (target 100 %) for the sealed-specific
  parts and changed shared files; end-to-end flows for every user story
  pass.
- **SC-009**: The list and every sealed detail expose a unique title,
  description and canonical to crawlers without running client scripts;
  mobile Lighthouse for the list and one simulated detail is recorded.

## Assumptions

- **Dependency on 015-subastas**: this feature adds the "sealed" auction
  kind (its list, filter, detail, visit and favorite sources, wording and
  card variant), the sealed right card, the offer submission, and the
  reservation dialog wiring. It reuses without change 015's list shell,
  filter bar and slider, card, detail shell, countdown (configurable
  title), Lima time and money formatting, favorites, visit counter,
  alert/terms/requirements/location-map dialogs, metadata helpers,
  sitemap mechanism, visibility refresh and simulated-backend mode. Any
  gap found in those pieces is fixed in the shared foundation so 015 keeps
  passing.
- **Dependency on 014-auth-login**: session, sanction status/end date from
  the account balance, login return to the previous page.
- **Out of scope**: `017-subastas-multiples` (multiple auctions and
  "Participar Ahora"); opening sealed envelopes or any live session
  (legacy `/sealed/{uid}/open/`); the online pre-offer flow (015);
  `/admin/*` pages; posting testimonials; the dead "Venta a sobre cerrado"
  header rename; adding `/subastas-sobre-cerrado` to the main menu.
- The offer amount has no client minimum (production has none, e.g. it is
  not checked against the base price); the service decides and its
  message is shown (MR2). Repeat offers are not possible from the UI once
  one is on record.
- The guarantee is shown in `USD` for every currency, as production;
  whether it is really USD for PEN auctions is to be confirmed with the
  business but does not change the layout.
- The copy "Haz tu pre-oferta" on the guest card and "preoferta" in the
  terms alert are kept verbatim from production even though the action is
  a sealed offer.
- The detail response for sealed auctions has the same fields as the
  online one plus the winner (MR10); the slot and visit-information shapes
  are inferred from the legacy code (map §6.4) because they need a
  session; both are verified on QA with a test account, never production.
- Offer and reservation service responses and validation messages are
  unknown (MR2); the simulated backend follows map §6.2 and §6.4.
- The confirmation email after an offer or reservation is sent by the
  service, not by this feature.

## Change log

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
- **2026-11-27** (owner): The badge gradient is more saturated so it reads on any photo ("resalta un poco más el fondo para que sea más visible"): `#E4F98F` → `#CFDDFF` plus `shadow-sm`; the text is a slightly deeper blue `#1d47d1` so it keeps ≥ 4.5:1 contrast on both ends (primary `#2556f0` was 4.2:1 on the blue end). Files: features/auctions/components/auction-card.tsx, features/auctions/__tests__/auction-card.test.tsx.
- **2026-11-27** (owner): The time badge combines the pastel lime with the brand light blue ("¿puedes combinar con un color azul light o algo parecido?"): a left-to-right gradient `#F3FCD2` → `secondary-light` (`#eff5ff`) with primary-blue text and the time in bold; the orange urgency dot stays. Files: features/auctions/components/auction-card.tsx, features/auctions/__tests__/auction-card.test.tsx.
- **2026-11-27** (owner): The card's time badge ("¡Empieza dentro de 35 minutos!") was too much yellow ("hay mucho amarillo"). A dark `#353845` variant was tried and rejected the same day ("se ve mucho negro ... colores más cálidos pero menos amarillo"). It now sits on a soft pastel lime `#F3FCD2` with dark text and the time words in bold; under 24 h a warm orange dot pulses before the text (static with reduced motion). Shared by every list card (015–020). Files: features/auctions/components/auction-card.tsx, features/auctions/components/relative-time-badge.tsx, features/auctions/__tests__/auction-card.test.tsx, features/auctions/__tests__/relative-time-badge.test.tsx.
- **2026-11-27** (owner, from 017): Header spacing (owner 2026-11-27: "la altura debe mejorar y homologar"): when the inline filter bar is not rendered (empty and unfiltered list) the heading block uses `pt-8 pb-8 min-[992px]:pt-10 min-[992px]:pb-10` instead of `pt-6 pb-8 min-[992px]:pt-0`; with the bar the classes are unchanged. Applies to this list only when it is empty and unfiltered (no inline bar); with results or filters nothing changes. Files: features/auctions/components/list/auction-list-page.tsx, features/auctions/__tests__/auction-list-floating-filters.test.tsx.
- **2026-11-27** (owner): The auctions list with nothing to show gets a real empty state instead of the bare "No hay resultados" ("cuando no hay subastas puedes mejorar la comunicación visual ... si no hay subastas tampoco debería aparecer los filtros"). Without filters in the URL the filter bar is hidden and a soft card shows a lime gavel icon, "Por ahora no hay subastas disponibles", a short hint and a link to the other kind (online ↔ multiple; sealed is never suggested — owner: "este botón no debes colocar Ver subastas a sobre cerrado"). With filters the bar stays and the card says "No encontramos subastas con estos filtros" with a "Limpiar filtros" link to the bare list path. `AuctionListPage` is shared, so 015, 016 and 017 lists change together; the curated collections keep `ListEmpty`. Files: features/auctions/components/list/list-states.tsx, features/auctions/components/list/auction-list-page.tsx, features/auctions/constants.ts, features/auctions/__tests__/auction-list-empty.test.tsx.
- **2026-11-27** (owner): "Ficha técnica" is a bordered table instead of a `label : value` list ("colocar como una tabla con bordes ... dale un estilo de Pasa la Posta"): rounded `border-line` frame, row dividers, the label as a `th scope=row` on `bg-secondary-light` in the primary blue (a third of the width from 768 px), the value in the foreground colour. Same rows, order and `--` rule. The component is shared by the online (015), sealed (016) and multiple (017) detail. Files: features/auctions/components/detail/technical-sheet.tsx, features/auctions/__tests__/technical-sheet.test.tsx.
- **2026-11-27** (owner, from 015): The shared right card's body is vertically tighter (smaller body padding, gap and price-block margins). See the 015 Change log. Files: features/auctions/components/online/right-card.tsx.
- **2026-11-27** (owner): The shared right card (`RightCard`, from 015) has a border (`border-line`) and a soft shadow around the countdown and the body, as one card. Owner request: "el card tmb debe tener un borde y box shadow". Files: features/auctions/components/online/right-card.tsx, features/auctions/__tests__/right-card.test.tsx.
- **2026-11-27** (owner): The detail header is grouped into one row from 768 px: the company logo (40 px tall), a thin divider and the stats on the left, the visit action on the right. Before, the logo sat alone on its own line above the stats. Below 768 px the identity group wraps and the action drops under it. The header is shared by the online (015), sealed (016) and multiple (017) detail shell. Owner request: "agrupar mejor esto pq el logo se ve muy solito". Files: features/auctions/components/detail/detail-header.tsx, features/auctions/__tests__/detail-header.test.tsx.
- **2026-11-27** (owner, 045): The detail gallery is replaced by `specs/045-galeria-imagenes` (bento grid with "+N fotos" and "Ver galería (N)" from a 640 px gallery area, CSS scroll-snap carousel below it, full-screen lightbox with counter, arrows, keyboard, thumbnails and zoom, loaded on demand). The `Gallery` component is shared by the online (015), sealed (016) and multiple (017) detail shell, so all three change together. Implemented in commit 1b91038. Files: features/auctions/components/detail/gallery.tsx and new gallery-* components.
- **2026-11-25** (owner): Shared pieces of the 015 right-card and dialog changes now apply: countdown boxes, card radius, text and shadow, the lime fee tag, the sealed footer outside the padded box, the base-price icon in the sealed card, and the terms-required alert with Cancelar. Commit bca3725. Files: features/auctions/components/detail/countdown-placeholder.tsx, features/auctions/components/sealed/sealed-card.tsx, features/auctions/components/sealed/sealed-offer-form.tsx, features/auctions/components/dialogs/alert-dialog.tsx.
- **2026-11-25** (owner): Winner block default avatar replaced by the brand speech-bubble SVG (was avatar.png). Commit 0b8b3b9. Files: features/auctions/constants.ts, public/images/avatars/avatar.svg.
- **2026-11-25** (owner): Winner block default avatar redesigned as an online-auction bidder: a smiling illustrated character in a lime sweater raising a white paddle numbered "1" on a brand-blue gradient (replaces the speech bubble). Files: public/images/avatars/avatar.svg.
