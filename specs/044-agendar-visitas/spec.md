# Feature Specification: Schedule an Auction Visit

**Feature Branch**: `044-agendar-visitas` (spec folder only; work stays on `main`)

**Created**: 2026-11-27

**Status**: Draft

**Input**: Owner (2026-11-27): "On /subastas/{uid} I want to implement scheduling visits. There is no backend API yet, so start with mocks. The screenshots are from a competitor; they do not let you add companions — add up to two extra companions as our improvement. What matters is also how it is laid out visually, at the UI/UX level." The owner supplied the API contract, kept in [`reference/visits-api.md`](reference/visits-api.md), and four competitor screenshots: the date select, the time select, the "Agenda tu visita" button and the scheduled-visit detail.

> **Changed 2026-11-30** (owner): The backend now publishes the visits API. The authoritative contract is [`docs/api-visitas-subastas 2.md`](../../docs/api-visitas-subastas%202.md). The live client follows it: paths `/auctions/{uid}/visits/me/`, `/availability/` and `/visits/` with `company_id`, where `{uid}` is the auction uid and no longer the numeric id; snake_case bodies. The front builds the date and time labels from `YYYY-MM-DD` and `HH:mm` (`lib/visit-labels.ts`, shared with the mock). Companions send the document type id of the user's profile, read only when a companion needs it, never hardcoded. DRF errors map to the internal codes (`lib/visit-errors.ts`): 404 on the visit read is "no visit", a `time` error is a taken slot, a `detail` error on create is an existing visit, other 400s become field errors. A companion whose document type the profile does not list is refused before the call. The location, address and reference rows are hidden when empty. Validation rules are unchanged. The mock stays under `VISITS_API_MODE=mock`; it now also refuses a companion whose type the profile lacks. **Open item:** the sealed-auction code still calls the retired `available-schedules` and `visit-reservation` endpoints (`features/auctions/sealed-writes.ts`, `lib/visit-info.ts`, `actions.ts`, `components/sealed/book-visit-button.tsx`). It is not changed here.

> **Changed 2026-11-30** (owner): mock removed. With the real visits API live, nothing of the mock remains: `features/auction-visits/service/mock/` (mock service, store and calendar), the `select-visits-service.ts` selector, its tests, the `resolveOwnDocument` option and the `VISITS_API_MODE` variable are deleted. `server.ts` builds the live client directly. The constitution's temporary Principle IV exception is retired (constitution 2.3.0). Historical mentions of the mock in this folder are kept as history.

## Context

Buyers want to see a vehicle in person before bidding. Today the online auction detail page (`/subastas/{uid}`) has no way to book a visit. Sealed-offer auctions already have their own reservation dialog (016); this feature does not change it.

The competitor shows a "VISITAS" card in the right column: an intro, a date select, then a time select, and an "Agenda tu visita" button. Once booked, the card switches to "Detalle de tu visita agendada" with the location, address, date, time and a reference with a Google Maps link. The exact location is only given after booking.

Our version keeps that flow and improves it:

- the visitor can add up to two companions;
- the flow does not live in the right column. On the online detail page, the header's "Reservar visita" WhatsApp link becomes an "Agenda tu visita" button in the same place, and the flow opens in a centered dialog (a bottom sheet on mobile). The sticky right column keeps its current height, so the bidding card and its terms checkbox stay visible on small laptops.

The backend does not exist yet. The first iteration runs against a temporary simulated service that follows the owner's contract exactly. The owner approved this as a temporary exception (constitution 2.2.0, Principle IV). Switching to the real service later must not change what the visitor sees.

## Clarifications

### Session 2026-11-27

- Q: Should visit booking let the user add companions, which the competitor lacks? → A: Yes, at most two companions, as our improvement over the competitor.
- Q: The constitution forbids mock backends. How should the missing API be handled? → A: A temporary mock for this case only, replaced later by the real API (constitution 2.2.0 exception).
- Q: What should the design focus on? → A: The UI/UX: how date, time, companions and the submit action are laid out.
- Q: Where should the visit flow live, given the right column is already about 590 px tall and sticky? → A: Not in the right column. On the online detail page only, the header's default "Reservar visita" WhatsApp link (stats row, right side) is replaced by an "Agenda tu visita" button in the same place, which opens the flow in a centered dialog; below 768 px the dialog is a near-full-height bottom sheet. The right column and the page shell do not change. Sealed (016) keeps what it has today; multiple auctions reuse this feature (User Story 6).
- Q: What does the button show once the visitor has a visit? → A: "Visita: {fecha} · {hora}" with a check icon and a distinct style; pressing it opens the visit's detail.
- Q: How is the time picked inside the dialog? → A: First the date in a select, then the time as selectable chips that wrap in rows; before a date is chosen, the hint "Elige una fecha primero" is shown instead.
- Q: Where do guests land after logging in? → A: Back on `/subastas/{uid}#visitas`; that address opens the dialog automatically, and closing the dialog removes `#visitas` from the address.
- Q: Were tabs or a side drawer considered? → A: Yes, and rejected: tabs hide the action and cost SEO; a drawer needs a new component while a centered dialog already exists (research R16).
- Q: What happens to the entered data when the visitor closes the dialog without booking? → A: It is kept while the visitor stays on the page and cleared after a successful booking (FR-022).
- Q: Should multiple auctions also get visit scheduling? → A: Yes. `/subastas-multiples/{uid}` uses the same button and dialog; without a company identifier the WhatsApp link stays (User Story 6).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Book a visit with date and time (Priority: P1)

A logged-in visitor on an online auction's detail page presses "Agenda tu visita" next to the auction's stats. A dialog opens; the visitor picks one of the free dates, then one of that date's free times, and presses "Agenda tu visita". The dialog then shows the booked visit's details, including the exact location, and the header button shows the visit's date and time.

**Why this priority**: This is the core value: without it nothing else in this feature matters, and it matches what the competitor offers.

**Independent Test**: Log in, open an auction detail, press "Agenda tu visita", choose a date and a time, and submit. The dialog shows "Detalle de tu visita agendada" with the date, time, location, address and reference. Reloading the page shows the button as "Visita: {fecha} · {hora}", and pressing it opens the detail, not the form.

**Acceptance Scenarios**:

1. **Given** a logged-in visitor with no visit for this auction, **When** they press "Agenda tu visita", **Then** the dialog shows the intro text, a "Fecha" select listing only dates with free times, a "Hora" group showing "Elige una fecha primero" instead of times, and a disabled "Agenda tu visita" button.
2. **Given** a date is chosen, **When** the "Hora" group updates, **Then** it shows only that date's free times as selectable chips, by their labels, such as "11:00 am"; exactly one can be chosen.
3. **Given** a date and a time are chosen, **When** the visitor presses "Agenda tu visita", **Then** the button shows a busy state and cannot be pressed again. On success the dialog shows the booked visit's detail and the header button changes to "Visita: {fecha} · {hora}".
4. **Given** the visitor changes the date after choosing a time, **When** the new date does not offer that time, **Then** the time selection is cleared and the button is disabled again.
5. **Given** a logged-in visitor who already booked a visit for this auction, **When** the page loads, **Then** the header button shows "Visita: {fecha} · {hora}" with a check icon, and pressing it opens the dialog with the visit's detail, without the form.

---

### User Story 2 - Bring up to two companions (Priority: P1)

While booking, the visitor can add up to two people who will come with them. For each one they enter the first name, last name, document type (DNI, Carnet de extranjería or Pasaporte) and document number. Each companion can be removed before submitting.

**Why this priority**: This is the owner's improvement over the competitor, and the owner made it an explicit part of this feature.

**Independent Test**: Choose a date and a time, add two companions with valid data and submit. The detail lists both companions. Try to add a third: the action is not available.

**Acceptance Scenarios**:

1. **Given** the booking form, **When** no companion has been added, **Then** an "Acompañantes (opcional · máx. 2)" group shows an "Agregar acompañante" action.
2. **Given** one companion was added, **When** the visitor adds another, **Then** the second companion block appears and the "Agregar acompañante" action is no longer shown, because the maximum of 2 is reached.
3. **Given** a companion block, **When** the visitor presses its remove action, **Then** that block disappears, the rest keep their data, and they are renumbered.
4. **Given** a companion with document type DNI, **When** the number is not exactly 8 digits, **Then** an inline error is shown under the field and the booking cannot be sent.
5. **Given** document type Carnet de extranjería, **When** the number is not 9–12 letters or digits, **Then** an inline error is shown. **Given** Pasaporte, **When** it is not 6–12 letters or digits, **Then** an inline error is shown.
6. **Given** a first or last name shorter than 2 or longer than 100 characters, **When** the visitor leaves the field or submits, **Then** an inline error is shown.
7. **Given** both companions have the same document type and number, or one matches the visitor's own document, **When** the visitor submits, **Then** an inline error on the repeated document explains it, and nothing is sent.
8. **Given** a booked visit with companions, **When** the detail is shown, **Then** it lists each companion's full name and document. This holds only when the service returns the companions.

---

### User Story 3 - Clear feedback when something goes wrong (Priority: P2)

The visitor understands every non-success outcome and knows what to do next.

**Why this priority**: Slots are shared between bidders, so conflicts will happen. Without clear feedback, visitors would retry blindly or leave.

**Independent Test**: Simulate each error outcome and check the message and the dialog state.

**Acceptance Scenarios**:

1. **Given** the chosen time was taken by someone else, **When** the visitor submits, **Then** the dialog shows "Ese horario ya fue tomado. Elige otro." The free dates and times are reloaded, the time selection is cleared, and the date and companions are kept.
2. **Given** the visitor already has a visit for this auction, for example one booked in another tab, **When** the visitor submits, **Then** the dialog switches to that visit's detail.
3. **Given** the service rejects a field, **When** the response names the field, **Then** the error is shown on that field. **Otherwise** a general message is shown above the button.
4. **Given** the visitor's session expired, **When** any visit request is made, **Then** the dialog shows the logged-out state with a prompt to log in again, and the header button returns to "Agenda tu visita".
5. **Given** the service fails or cannot be reached, **When** loading or submitting, **Then** the dialog shows "No pudimos cargar las visitas" or "No pudimos agendar tu visita" with a "Reintentar" action, and data already entered is kept.
6. **Given** the auction has no free dates, **When** the dialog loads, **Then** it shows "Por ahora no hay horarios disponibles para visitar esta subasta." instead of the form.

---

### User Story 4 - Guests are invited to log in (Priority: P2)

A visitor who is not logged in sees the same "Agenda tu visita" button. Pressing it opens the dialog with the intro and an "Inicia sesión para agendar tu visita" action. The action takes them to log in and brings them back to the same auction with the dialog open.

**Why this priority**: The service identifies the visitor from their session, so guests cannot book. They must still learn that visits exist.

**Independent Test**: Log out, open an auction detail, press "Agenda tu visita", press the log-in action, log in, and land back on the same auction with the dialog open and the form shown.

**Acceptance Scenarios**:

1. **Given** a guest, **When** they press "Agenda tu visita", **Then** the dialog shows the intro and the log-in action, and no date or time fields.
2. **Given** a guest presses the log-in action, **When** the log-in succeeds, **Then** the visitor returns to `/subastas/{uid}#visitas` and the dialog opens automatically.
3. **Given** the dialog was opened from `#visitas`, **When** the visitor closes it, **Then** `#visitas` is removed from the address without adding a history entry.

---

### User Story 5 - Compact, readable dialog on every screen (Priority: P2)

The visit action fits the header without moving it, the right column keeps its current height, and the dialog is easy to scan on desktop and mobile.

**Why this priority**: The owner stressed the visual distribution as a key part of the improvement.

**Independent Test**: View the page at 375 px, 768 px, 1440 px and 1366×768. The stats row does not move while the page loads; the right column is unchanged and its terms checkbox stays visible at 1366×768. Open the dialog in each state: guest, loading, form without companions, form with two companions, error, and detail. Nothing overflows horizontally, the header and footer stay visible while the body scrolls, and every control is reachable.

**Acceptance Scenarios**:

1. **Given** the online detail page, **When** it loads, **Then** the "Agenda tu visita" button sits at the right of the stats row (below them on narrow screens), already present before the visitor's data loads, and only its label may change afterwards. Nothing is added to the right column.
2. **Given** a screen 768 px wide or more, **When** the dialog opens, **Then** it is centered with a header (title and close X), a scrollable body and a footer that stays visible. **Given** a narrower screen, **Then** the same dialog is a near-full-height bottom sheet.
3. **Given** the form, **When** it is shown, **Then** the body order top to bottom is:
   1. the intro;
   2. ① Fecha, a full-width date select;
   3. ② Hora, the time chips wrapping in rows, or the hint "Elige una fecha primero" before a date;
   4. ③ "Acompañantes (opcional · máx. 2)" with "Agregar acompañante".
   The footer shows a one-line summary, such as "martes, 03 de noviembre · 12:00 pm · 1 acompañante", once date and time are chosen, and the "Agenda tu visita" button: full width on mobile, right-aligned on desktop.
4. **Given** a companion block, **When** it is shown, **Then** it is a compact sub-card titled "Acompañante 1" or "Acompañante 2" with a remove action at its top right. Nombres and Apellidos are stacked. Tipo de documento and Número de documento share one row when the dialog content is at least 328 px wide, with the type control narrower, and are stacked below that.
5. **Given** the detail, **When** it is shown, **Then** it opens with a short success confirmation the first time it appears after booking. Fecha, Hora, Ubicación, Dirección, Referencia (with "Ver en Google Maps", opening a new tab, never a raw long URL) and Acompañantes when present are label/value items, in two columns when the dialog content is at least 480 px wide. The footer offers "Cerrar".
6. **Given** the dialog loads its data, **When** it is waiting, **Then** its body shows a placeholder of roughly the final height.

---

### User Story 6 - Schedule a visit on a multiple auction (Priority: P2)

A visitor opens a multiple-lot auction (`/subastas-multiples/{uid}`) that has a company, presses "Agenda tu visita" in the header and books a date and time exactly as on an online auction.

**Why this priority**: The owner extended the feature to multiple auctions after the online version was built (2026-11-27). It reuses the whole flow; only the auction kind changes.

**Independent Test**: Open a multiple auction with a company, book a visit, reload: the button shows the visit. Open one without a company: the WhatsApp link stays.

**Acceptance Scenarios**:

1. **Given** a multiple auction with a company identifier, **When** the page renders, **Then** the header shows the "Agenda tu visita" button in place of the WhatsApp link.
2. **Given** a multiple auction without a company identifier, **When** the page renders, **Then** the WhatsApp "Reservar visita" link stays and no button renders.
3. **Given** a logged-in visitor with a booked visit on a multiple auction, **When** they open the dialog, **Then** they see their own visit for that auction.
4. **Given** an online and a multiple auction with the same numeric id, **When** a visitor books on one, **Then** the other is not affected.

---

### Edge Cases

- The auction has no company identifier: the visit service cannot be called, so the "Agenda tu visita" button is not shown and the header keeps today's WhatsApp "Reservar visita" link.
- The visitor's own document is unknown on the client: the "not your own document" check is left to the service, and its error is shown on the field.
- A free date disappears between loading and submitting: this is handled like a taken time (US3-1). If the chosen date no longer exists after the reload, the date is cleared too.
- Lowercase letters in CE or passport numbers are accepted as typed. Surrounding spaces in every field are trimmed before checking and sending.
- The visitor switches a companion's document type after typing the number: the number is checked again against the new type.
- A double press on "Agenda tu visita" sends only one booking.
- Responses that arrive after the visitor left the page are ignored.
- The visitor closes the dialog with data entered: the form starts empty next time (nothing was sent).
- The page is opened at `#visitas` while the visitor already has a visit: the dialog opens on the detail.
- A booked visit cannot be changed or cancelled from this dialog. The contract offers no such operation, so this is out of scope.
- The simulated service keeps bookings only while the server runs. A restart clears them, which is acceptable for a temporary simulation.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: On the online auction detail page (`/subastas/{uid}`), when the auction has a company identifier, the header's "Reservar visita" WhatsApp link (stats row, right side) MUST be replaced by an "Agenda tu visita" button in the same place. Nothing MUST be added to the right column, and its height and sticky behavior MUST NOT change. Without a company identifier the WhatsApp link stays. Sealed-offer (016 reservation dialog) auctions MUST NOT change. Multiple auctions get the same button and dialog (FR-023).
- **FR-002**: The button MUST:
  - show "Agenda tu visita" with a calendar icon, in the same look as today's link, when the visitor has no visit, is a guest, or while their data loads;
  - show "Visita: {fecha} · {hora}" with a check icon and a distinct style when the visitor has a visit for this auction;
  - be part of the page's initial HTML with the default label, so the stats row does not shift;
  - open the visits dialog when pressed.
- **FR-003**: The visits flow MUST happen in a dialog: centered on screens 768 px and wider, a near-full-height bottom sheet below that. It MUST have a header with the title ("Agenda tu visita", or "Detalle de tu visita agendada" for a booked visit) and a close action, a scrollable body, and a footer that stays visible. For a logged-in visitor:
  - the visitor's visit for this auction MUST be read when the page loads, to label the button;
  - when one exists, the dialog MUST show its detail (FR-010);
  - when none exists, the free dates and times MUST be loaded when the dialog opens, and the form shown (FR-004).
- **FR-004**: The form MUST offer, in this order:
  - a "Fecha" select with only the dates that have free times, shown by their label;
  - a "Hora" group showing the chosen date's free times as single-choice chips that wrap in rows, and the hint "Elige una fecha primero" until a date is chosen;
  - the companions group (FR-006);
  - in the footer, a summary line and an "Agenda tu visita" button, disabled until a date and a time are chosen and while a booking is being sent.
- **FR-005**: Changing the date MUST clear a time that the new date does not offer.
- **FR-006**: The visitor MUST be able to add 0, 1 or 2 companions and remove any of them. The add action MUST be hidden once there are 2.
- **FR-007**: Each companion MUST have the following fields, with inline errors in Spanish:
  - first name and last name, required, 2–100 characters after trimming;
  - document type, required, one of DNI, Carnet de extranjería or Pasaporte;
  - document number, required: exactly 8 digits for DNI, 9–12 letters or digits for CE, 6–12 letters or digits for Pasaporte.
- **FR-008**: Companion documents (type plus number) MUST NOT repeat among companions. When the visitor's own document is known, they MUST NOT match it either. A violation MUST block sending and be shown on the repeated field.
- **FR-009**: Submitting MUST send the chosen date, time and companions once. On success the dialog MUST show the returned visit's detail without reloading the page, and the header button MUST show the visit (FR-002).
- **FR-010**: The detail MUST show:
  - the heading "Detalle de tu visita agendada";
  - Fecha, Hora, Ubicación and Dirección, using the service's labels;
  - Referencia, with the reference text and a "Ver en Google Maps" link that opens in a new tab and only when the URL is an `https` link;
  - Acompañantes, when the service returns them;
  - a "Cerrar" action in the footer.
- **FR-011**: Error outcomes MUST behave as in User Story 3:
  - a taken slot reloads availability and keeps the entered data;
  - an existing visit shows that visit;
  - field errors land on their field;
  - an expired session shows the log-in prompt;
  - other failures show a message with "Reintentar" and keep the entered data.
- **FR-012**: When no dates are free, the dialog MUST show the empty-availability message instead of the form.
- **FR-013**: Guests MUST see the "Agenda tu visita" button; the dialog MUST show the intro and an "Inicia sesión para agendar tu visita" action that returns them to `/subastas/{uid}#visitas` after logging in.
- **FR-014**: The dialog MUST show a placeholder of roughly the final height while loading. Its layout MUST follow User Story 5 and show no horizontal overflow at 375 px, 768 px and 1440 px. The button MUST NOT shift the stats row when its label changes.
- **FR-015**: The button and the dialog MUST be accessible:
  - the dialog keeps focus inside while open, closes with Escape and the close action, and returns focus to the button when closed;
  - every control has a visible label;
  - the time chips behave as one radio group: one tab stop, arrow keys move between times;
  - errors are tied to their field and announced;
  - the busy state is announced;
  - after a successful booking, focus moves to the detail heading;
  - everything is operable with the keyboard;
  - text contrast meets WCAG 2.1 AA.
- **FR-016**: The visit service MUST be reached through one interface with two implementations: a simulated one, used now, and the real contract client. The simulated one is selected only by a server-side setting, and real is the default. Switching MUST NOT change any visible behavior.
- **FR-017**: The simulated service MUST follow the contract in `reference/visits-api.md`:
  - same request and response shapes, status codes and error codes;
  - only free dates and times returned;
  - one booking per visitor per auction;
  - no double booking of a date and time;
  - all body validations.
  It MUST offer a few upcoming dates with times between 11:00 and 13:30 every 30 minutes, with at least one time already taken. It MUST be removable without touching the button or the dialog.
- **FR-018**: The visitor's session credential MUST never be exposed to the browser (constitution Principle V). Visit requests are made on the visitor's behalf on the server.
- **FR-019**: The booked visit's details, including the exact location, MUST NOT be part of the page's cached public HTML. They are loaded per visitor.
- **FR-020**: Nothing else on the detail page changes: the right column (bidding card, countdown, terms checkbox, height and sticky behavior), the stats and the description.
- **FR-021**: Opening `/subastas/{uid}#visitas` MUST open the visits dialog automatically. Closing the dialog MUST remove `#visitas` from the address without adding a history entry.
- **FR-022**: Closing the dialog without booking MUST keep the entered date, time and companions for as long as the visitor stays on the page; reopening shows them again. A date or time no longer offered by the reloaded availability is cleared, and companions are kept. The values are cleared after a successful booking and are never stored beyond the page.
- **FR-023**: On the multiple auction detail page (`/subastas-multiples/{uid}`), when the auction has a company identifier, the header's "Reservar visita" WhatsApp link MUST be replaced by the same "Agenda tu visita" trigger and dialog as the online page, with kind `multiple`.
- **FR-024**: Without a company identifier, the multiple page MUST keep the WhatsApp "Reservar visita" link. No trigger renders.
- **FR-025**: The auction kind MUST be threaded through the feature: the auction detail is read with `fetchAuctionDetail(uid, kind)`, and `loadMyVisit`, `loadVisitAvailability` and `scheduleVisitFor` take a `kind` that defaults to `auctions`.
- **FR-026**: The `scheduleVisit` Server Action MUST accept the kind as an untrusted argument and MUST answer `failed` unless it is exactly `auctions` or `multiple`. It MUST NOT read the session or call upstream for an invalid kind.
- **FR-027**: The client hooks (`useMyVisit`, `useVisitAvailability`, `useScheduleVisit`) and `VisitsTrigger` MUST accept a kind. Read URLs MUST be `/api/auctions/{slug}/{uid}/scheduled-visit` and `/visit-availability`, where the slug is `online` for `auctions` and `multiple` for `multiple`.
- **FR-028**: Query keys MUST include the kind, so the two kinds never share cache entries.
- **FR-029**: The mock visits service MUST NOT let an online and a multiple auction with the same numeric id share bookings, taken slots or the seed slot. Its store keys include the kind.
- **FR-030**: The multiple BFF routes MUST behave as the online routes (same status codes, same error bodies, `private, no-store`, no token, no auction id, no company id in the response). See `contracts/bff.md` §4.
- **FR-031**: The two route handlers for each kind MUST share one implementation (`features/auction-visits/route-responses.ts`); each route file is a thin wrapper.
- **FR-032**: The sealed (016) flow and the right column MUST NOT change.

### Key Entities

- **Scheduled visit**: the visitor's booking for one auction. It has an identifier, the auction and company, location, address, date and its label, time and its label, a reference, a maps link and, optionally, companions.
- **Availability**: the free dates for an auction. Each has a date, a label and its free times, each with a time and a label.
- **Companion**: a person joining the visit. It has a first name, a last name, a document type (DNI, CE or PASSPORT) and a document number.
- **Visit error**: a code from the contract's list, a message and optional field-level details.
- **Auction kind (visits)**: `auctions` (online) or `multiple`; default `auctions`. The visit target carries it; the live contract does not change, and the mock keys use it.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A logged-in visitor can book a visit with date and time only in under 30 seconds and in at most 5 interactions: open the dialog, open the date select, choose a date, choose a time chip, submit.
- **SC-002**: A visitor can add two companions and book in under 2 minutes, with no error left unexplained.
- **SC-003**: 100% of the contract's error codes lead to a defined, visible dialog state; none leaves the dialog blank or stuck in a busy state.
- **SC-004**: At 375 px, 768 px and 1440 px the stats row does not shift when the button's label changes, and the dialog shows no horizontal overflow in every state listed in User Story 5. At 1366×768 the right column is unchanged and its terms checkbox is visible without scrolling the column.
- **SC-005**: An automated accessibility check of the button and of the dialog in every state reports no serious or critical violations.
- **SC-006**: Replacing the simulated service with the real one requires no change to the button, the dialog or the page, only the server setting and the real client.
- **SC-007**: A multiple auction with a company shows the visit button; one without shows the WhatsApp link. An online booking never blocks a multiple booking with the same numeric id in the simulated service.

## Assumptions

- The online (`/subastas/{uid}`) and multiple (`/subastas-multiples/{uid}`) auction details get the button and dialog. Sealed auctions keep their 016 reservation dialog.
- `subastaId` is the auction's numeric id and `companyId` is the auction company's id, both already available on the detail page.
- The site's existing dialog component is reused for the visits dialog, as in the sealed reservation (016).
- The visitor's own document comes from their profile when available. When it is not, the service enforces the rule (Edge Cases).
- Rescheduling and cancelling a visit are out of scope; the contract has no operation for them.
- Labels for dates and times come ready from the service; the front end does not format them.
- The competitor's UI is a reference for the flow, not for its placement: we use a header button and a dialog instead of their right-column card, in the site's own design language.
- The simulated service's bookings live only in server memory.
- **Open backend question**: the visits API identifies an auction by its numeric `subastaId` only (`/api/subastas/{subastaId}`), with no auction kind. Ids of online and multiple auctions must not collide upstream, or the backend must distinguish them (for example with a `kind` field). The simulated service scopes its data by kind. The owner must confirm before go-live.

## Dependencies

- The owner's visits API contract: [`reference/visits-api.md`](reference/visits-api.md).
- Constitution 2.2.0, Principle IV temporary exception and `VISITS_API_MODE`; Principle V, session in httpOnly cookies.
- Existing log-in with return URL and the profile data that holds the visitor's document.
- The detail header's visit-action slot (used by 016) and the site's dialog component.

## Change log

- **2026-11-27** (owner, bug): A guest on a multiple auction detail was sent to log in with `returnUrl=/subastas/{uid}#visitas` (the online path), so they came back to the wrong page ("debe regresar a la misma página ... debería ser subastas-multiples"). The guest footer now builds the return URL from the auction kind: `/subastas/{uid}#visitas` for online and `/subastas-multiples/{uid}#visitas` for multiple (`VISIT_DETAIL_PATH`). Files: features/auction-visits/components/visits-guest.tsx, features/auction-visits/components/visits-trigger.tsx, features/auction-visits/constants.ts, features/auction-visits/__tests__/visits-guest.test.tsx, features/auction-visits/__tests__/visits-trigger.test.tsx.
- **2026-11-27** (owner): Field error texts in the visits form (names, document type/number, date, time) are 10 px with snug leading ("los textos de error font-size debe ser 9px ... o dejarlo en 10px"); was 14 px. Form-level alerts (submit failures) keep their size. Note: register and quiero-vender show errors at 12 px. Files: features/auction-visits/components/visit-field.tsx, features/auction-visits/components/date-time-fields.tsx, features/auction-visits/__tests__/field-error-size.test.tsx.
- **2026-11-27** (owner): Companion document numbers use the same rules as register and quiero-vender (`@shared/lib/document-rules`) ("aplicar las mismas validaciones de tipo y número documento que ya hicimos, DNI solo número, revisar cómo se hizo en quiero-vender o regístrate"). As the visitor types, DNI keeps digits only (8), CE digits only (9–12, numeric keypad) and passport capitals and digits only (6–12, `autocapitalize=characters`); a type change re-filters the typed number and re-checks it. Messages: "El DNI debe tener 8 dígitos numéricos.", "El carnet de extranjería debe tener entre 9 y 12 dígitos numéricos.", "El pasaporte debe tener entre 6 y 12 caracteres alfanuméricos." Note: the backend contract (reference/visits-api.md) allows letters in CE; the form is now stricter, and the mock keeps the contract's patterns. Files: features/auction-visits/components/companion-block.tsx, features/auction-visits/lib/visit-request-schema.ts, features/auction-visits/constants.ts, features/auction-visits/__tests__/companion-block.test.tsx, features/auction-visits/__tests__/visit-request-schema.test.ts, features/auction-visits/__tests__/visit-form.test.tsx.
- 2026-11-27: Spec created (owner request). Constitution amended to 2.2.0 to allow this module's temporary mock.
- 2026-11-27: Planning and task generation done: `plan.md`, `research.md` (R1–R15, UI/UX layout in R11), `data-model.md`, `contracts/` (`visits-service.md`, `bff.md`, `visits-card-ui.md`, since renamed `visits-dialog-ui.md`), `quickstart.md` and `tasks.md` (80 tasks, 8 phases, Strict TDD). No code changed. Open questions for the owner are listed in `plan.md`.
- 2026-11-27: Owner placement decision. The right-column "VISITAS" card is dropped: on the online detail the header's WhatsApp "Reservar visita" link becomes an "Agenda tu visita" button (or "Visita: {fecha} · {hora}" once booked) that opens a centered dialog, a bottom sheet on mobile. Times are chips; the dialog has a sticky footer with the summary and submit; `#visitas` opens it (log-in return). The planned internal scroll of the sticky right column is dropped. Updated US1–US5, FR-001–FR-004, FR-009, FR-010, FR-012–FR-015, FR-020, new FR-021, SC-001, SC-003–SC-006, Clarifications, Edge Cases and Assumptions; `research.md` (R1, R2, R11, R12 rewritten, new R16), `data-model.md` (split reads, dialog state), `contracts/bff.md` (two read routes), `contracts/visits-card-ui.md` renamed to `contracts/visits-dialog-ui.md`, `plan.md`, `quickstart.md` and `tasks.md` (92 tasks, 8 phases). No code changed.
- 2026-11-27: Owner: closing the dialog keeps the draft (FR-022; data-model §Draft; T043, T044, T057, T059).
- 2026-11-27: Implemented `044-agendar-visitas` (tasks T001–T090, T092). New feature `features/auction-visits/` (client entry `index.ts`, server entry `server.ts`, `actions.ts`, `constants.ts` with the Spanish copy, `types.ts`, `lib/` guards, view mapping, field errors, zod request schema, own document, dialog state, draft reconciliation), `service/` (`VisitsService` interface, live client with `httpClient`, `VISITS_API_MODE` selector, temporary mock under `service/mock/`), `hooks/` (`use-my-visit`, `use-visit-availability`, `use-schedule-visit`, `use-visit-hash`), `components/` (trigger, dialog frame, form with ①②③, companions, detail, guest, message, skeleton). Two Route Handlers (`scheduled-visit`, `visit-availability`), the `scheduleVisit` Server Action, and the header mount in `auction-detail-page.tsx` (`bookVisitSlot` when the auction has a company). `profile/server.ts` re-exports `fetchProfile`. Tests: 32 Vitest files (30 in the feature, 2 in the route handlers) with 270 feature tests; coverage of `features/auction-visits` 97% statements, 93.5% branches. Verification: `vitest run features/auction-visits features/auctions "app/(public)/subastas"` 99 files / 985 tests green; full `vitest run` 547 files / 4377 tests green; `tsc --noEmit` clean; `eslint .` clean. Playwright spec `e2e/agendar-visitas.spec.ts` written (guest block always, logged-in block opt-in) but NOT executed (no running app in this session). Remaining: T091, the manual quickstart walk Q1–Q16 at 375/768/1440 and 1366×768 with `VISITS_API_MODE=mock pnpm dev`, and running the Playwright spec; open questions in `plan.md` (API path prefix, `details[].field` format, proposed copy, WhatsApp fallback without company, not-found message) still pending the owner. Mock removal follows the constitution 2.2.0 follow-up (delete `service/mock/`, the mock branch, the env row and the exception). Nothing committed.
- 2026-11-27: Owner: multiple auctions use the same button and dialog (User Story 6, FR-023–FR-032, SC-007).
- 2026-11-27: Multiple implemented. Kind threaded through `features/auction-visits` (server, actions, hooks, trigger, form, mock keys, query keys). Shared route response helper `features/auction-visits/route-responses.ts`; new Route Handlers `app/api/auctions/multiple/[uid]/scheduled-visit/route.ts` and `app/api/auctions/multiple/[uid]/visit-availability/route.ts`. `MultipleDetailPage` mounts `VisitsTrigger kind="multiple"` when the auction has a company. Tests: route tests for the multiple routes, action kind validation, hook URL and cache keys, mock collision, and the multiple detail page. Verification: targeted suites green; full `vitest run`, `tsc --noEmit` and `eslint .` green. Nothing committed.
- 2026-11-27: Owner: the temporary split into `044-agendar-visitas-online` and `044-agendar-visitas-multiple` was merged back into this single module.
- **2026-11-30** (owner): The real backend contract replaces the mock contract (`docs/api-visitas-subastas 2.md`). Live paths and snake_case mapping, front-built labels (`lib/visit-labels.ts`), profile document type ids, DRF error mapping (`lib/visit-errors.ts`, `lib/contract-guards.ts`), nullable display rows hidden in `components/visit-detail.tsx`, `VisitsTarget.uid`. Mock and UI copy unchanged except the shared labels module. Open item: the sealed-auction visit code still uses the retired endpoints.
- **2026-11-30** (owner): mock removed: `service/mock/`, `select-visits-service.ts`, the `resolveOwnDocument` option, `VISITS_API_MODE` (code, e2e comments, constitution row and exception). Files: features/auction-visits/service/mock/ (deleted), features/auction-visits/service/select-visits-service.ts (deleted), features/auction-visits/server.ts, features/auction-visits/constants.ts, features/auction-visits/service/visits-service.ts, features/auction-visits/lib/visit-labels.ts, features/auction-visits/components/visit-detail.tsx, e2e/agendar-visitas.spec.ts, .specify/memory/constitution.md.
- **2026-11-30** (owner): The real backend contract replaces the mock contract (`docs/api-visitas-subastas 2.md`). Files: features/auction-visits/service/live-visits-service.ts, features/auction-visits/server.ts, features/auction-visits/types.ts, features/auction-visits/constants.ts, features/auction-visits/lib/contract-guards.ts, features/auction-visits/lib/visit-errors.ts, features/auction-visits/lib/visit-labels.ts, features/auction-visits/lib/document-type-ids.ts, features/auction-visits/components/visit-detail.tsx, features/auction-visits/service/mock/mock-calendar.ts, features/auction-visits/service/mock/mock-visits-service.ts, and the matching tests under features/auction-visits/__tests__/.
- **2026-11-30** (owner): Verified end to end against QA (`https://qa-api.pasalaposta.com/api`, online auction `66fcb67d-48dd-4857-8c2e-39377c84a98d`, `company_id=175`). Visit read 404 is shown as "no visit", availability 200, and create 201 with two companions; the visit read then answers 200. Two backend bugs found and fixed by the backend on the way: availability 500 (`localtime()` on a naive datetime) and create 400 `time` on a slot that availability listed as free. The temporary request logging used to diagnose them was removed. Files: features/auction-visits/service/live-visits-service.ts.
