# Feature Specification: Multiple auctions — company terms and conditions

**Feature Branch**: `028-multiple-terms-conditions`

**Created**: 2026-10-12

**Status**: Draft

**Input**: User description: "Review the `017-subastas-multiples` module in the
Angular project: changes were made and they must be reviewed in depth, both in
the multiple-auctions list (`/subastas-multiples`) and in the multiple-auction
detail (`/subastas-multiples/6cfd67f5-d229-4d34-a5c5-fe6740bd35a7`), UI and
functionality, because terms and conditions are now integrated. Review
rigorously."

Between 2026-09-30 and 2026-10-12 the Angular app (`feature/live`, HEAD
`9cffef03`) integrated company terms and conditions into the multiple-auction
experience. Two places changed: the **list** now shows a company header (logo,
name, description and a terms button) when filtered by one company, and the
detail's **"Participar Ahora"** button no longer goes straight to the live
room — it now checks the session, the visitor's balance and an
acceptance of the company's terms (a PDF or rich text) before entering. This
feature brings `plp-fend` to parity with that behaviour on top of the
already-delivered `017-subastas-multiples`, reusing the shared auctions
foundation of `015-subastas`.

The behaviour was taken from a commit-by-commit review of the Angular code and
from GET-only production reads of 2026-10-12 (see
`specs/_source-maps/multiple-terms-conditions.md`, cited as "map §n"; its
risks and observations as "MT1–MT12"). Everything `017` already specifies
and this document does not change (list, filters, card, gallery, panels,
countdown, favorites, visit counter, SEO, simulated backend) stays as is and
is only referenced ("017 FR-0nn"). The live multi-participant room the detail
hands off to (`/sala-subasta-multiple/{slug}`) remains a separate, unmigrated
module and stays out of scope.

## Clarifications

### Inherited from 015/016/017 (final)

- Parity at 1440/1024/768/375; Spanish routes and copy, English identifiers;
  the browser never talks to the auction service directly for anything that
  needs the session.
- Every read or write goes to the deterministic simulated backend unless the
  auctions environment mode is `live`. Tests never touch production.
- Times are naive America/Lima and read as Lima time whatever the visitor's
  time zone (017 Clarifications; 015 MR7).
- A guest who must sign in goes to `/auth/login` and is returned to the page
  they came from afterwards — plp-fend's login does not read `?returnUrl=`
  (017 FR-015).
- The link to `/sala-subasta-multiple/{slug}` keeps production's URL and
  resolves to the site's not-found page until that module exists (017
  FR-014).
- Product-owner rule for this feature: **the behaviour must be exactly the
  Angular app's.** Only the dead pre-offer code is left out (017 FR-016).
  Quirks such as MT5 (balance link) are reproduced as they are, and recorded
  in the source map. **One deliberate difference** (owner decision): when the
  terms PDF cannot be loaded and there is no text to fall back to, the dialog
  shows a message instead of Angular's empty reading area (MT1); the owner
  will ask the backend team to lift any CORS restriction on the PDF host.

### Amendments to 017 (this feature supersedes)

| 017 item | Was | Now |
| -------- | --- | --- |
| FR-008 (hand-off) | logged-in press → straight to the room | logged-in press → balance check → terms acceptance (once per day) → room (FR-001 to FR-012 below) |
| FR-009 (no terms/balance on the detail) | "MUST NOT present any … terms checkbox … or balance … lookup" | the detail's entry flow **does** read the balance and shows the terms acceptance dialog; pre-offer UI, live channel, sealed form and sanction lookup are still absent |
| User Story 3, scenario 4 | logged-in press goes to the room | same destination, only after the checks above |
| FR-001 (list heading) | fixed heading "Subastas Múltiple" | fixed heading **unless** the list is filtered by one company (FR-020) |
| Assumptions: "out of scope: … terms" | n/a | company terms are in scope; the room's own rules are not |

### Resolved while writing this spec (informed defaults)

- The balance check is a read on **every** press, even if the terms were
  accepted earlier the same day (map §3.2, MT7).
- A visitor without balance never sees the terms: balance is checked first
  (map §3.2).
- A missing or unreadable balance answer counts as "cannot participate"
  (fail closed, MT3); a failed validation shows the generic retry message
  (FR-005).
- The room's own entry guard and the room itself are **not** built here. The
  acceptance record this feature writes is documented (FR-011) so the future
  room module can enforce the same rule (map §6.1).
- The company header and the shared terms dialog are built reusable, but the
  online list (`/subastas`) and the sealed/online details keep their current
  behaviour in this feature (MT10, Assumptions).
- The "already accepted" variant of the dialog (checkbox hidden, button
  "Cerrar") has no caller in production and is not built (MT8).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Accept the company's terms before entering the live room (Priority: P1)

A signed-in visitor opens a multiple auction whose start time has been
reached, presses "Participar Ahora", has their balance verified, reads and
accepts the company's terms and conditions, and is taken to the live room. On
the same day, for the same company, they are not asked to accept again.

**Why this priority**: this is the legal and commercial gate of the whole
multiple-auction experience; entering without an accepted contract is the
failure the Angular change exists to prevent.

**Independent Test**: in simulated mode open a started multiple fixture as a
signed-in user with balance and no acceptance record; press "Participar Ahora",
accept the terms, and check the navigation; press again and check the dialog
does not reappear.

**Acceptance Scenarios**:

1. **Given** a guest and a started auction, **When** "Participar Ahora" is
   pressed, **Then** the visitor goes to `/auth/login` and returns to this
   detail afterwards; no balance or terms request is made and no busy state
   shows.
2. **Given** a signed-in visitor with balance and no acceptance for this
   company today, **When** they press "Participar Ahora", **Then** the button
   immediately shows its busy state, the balance and the terms are
   retrieved, the terms dialog opens, and the busy state ends as soon as the
   dialog is shown.
3. **Given** the terms dialog in acceptance mode, **When** the visitor
   reaches the end of the document, ticks "Acepto los términos y condiciones"
   and presses "Aceptar", **Then** the dialog closes, the acceptance is
   recorded for today (Lima) and exactly one navigation to
   `/sala-subasta-multiple/{company.slug}` happens (the site's not-found
   page until that module ships).
4. **Given** the dialog, **When** the visitor closes it with the "X" (the
   only way out besides accepting), **Then** nothing is recorded, nothing is
   navigated and the visitor stays on the detail with a usable button.
5. **Given** the visitor already accepted this company's terms today,
   **When** they press "Participar Ahora" again, **Then** the balance is
   still checked but the terms dialog is skipped and the navigation happens.
6. **Given** the Lima calendar day changed since the acceptance, **When** the
   visitor presses the button, **Then** the terms are requested again —
   whatever time zone the browser is in.
7. **Given** a rapid double press while the checks run, **Then** only one
   check sequence, at most one dialog and at most one navigation happen.
8. **Given** the auction's company has no slug, **Then** the button is shown
   inactive and does nothing (017 behaviour).

---

### User Story 2 - Be stopped, with a clear message, when entry is not possible (Priority: P1)

A signed-in visitor without enough balance — or whose entry check fails — is
stopped before seeing the terms, with a message that tells them what to do.

**Why this priority**: it protects the room from non-funded participants and
prevents a visitor from accepting a contract they cannot use.

**Independent Test**: with simulated fixtures for "no balance", "balance
indicator missing" and "entry check fails", press "Participar Ahora" and
check the message, that no terms dialog opens and that the button recovers.

**Acceptance Scenarios**:

1. **Given** a visitor without balance, **When** they press the button,
   **Then** a "Saldo insuficiente" dialog explains they have no balance to
   participate and that they can recharge in "Admin / Recargar Saldo" (a link
   to `/admin/recargar-saldo`), with a single "Aceptar" button; no terms
   dialog opens and nothing is navigated.
2. **Given** the entry check does not state whether the visitor has balance,
   **Then** it is treated as no balance (same dialog).
3. **Given** the entry check fails (network error or service error), **Then**
   a dialog says "No se pudo validar tu participación. Inténtalo
   nuevamente.", the button leaves its busy state and can be pressed again.
4. **Given** the company terms cannot be retrieved **and** the auction's own
   terms are empty **and** there is no PDF, **Then** an "Advertencia" dialog
   says "No se pudieron cargar los términos y condiciones."; entry is blocked
   and nothing is recorded.
5. **Given** the company terms retrieval fails but the auction carries its
   own terms text or a PDF address, **Then** the dialog opens with that
   fallback content and the default title.
6. **Given** the visitor's session is no longer valid when the checks run,
   **Then** the session is cleared as in 014 and the visitor is sent to
   `/auth/login`.

---

### User Story 3 - Read and accept the terms document (Priority: P1)

The terms dialog presents the company's document — a PDF when the company
has one, rich text otherwise — and only lets the visitor accept after
reading it to the end.

**Why this priority**: acceptance is only meaningful if the document is
readable and the "read to the end" rule works for both formats and on mobile.

**Independent Test**: open the dialog for a PDF company, a text-only company
and a company whose PDF fails; verify the reading experience and the
acceptance gating in each case at 375 px and 1440 px.

**Acceptance Scenarios**:

1. **Given** a company with a terms PDF, **Then** the dialog shows the
   document's pages one after another, scaled to the dialog width, scrolling
   inside a fixed-height reading area, with a loading indicator ("Cargando
   documento") until the first pages are ready, and the dialog title is the
   company's terms title (e.g. "BASES ADMINISTRATIVAS") or "Términos y
   condiciones" when none.
2. **Given** a company without a PDF, **Then** the dialog shows the company's
   terms as sanitized rich text in a scrollable body.
3. **Given** acceptance mode, **Then** the checkbox "Acepto los términos y
   condiciones" is disabled and the "Aceptar" button is disabled until the
   visitor has scrolled to the very end of the document; a document short
   enough to fit without scrolling enables the checkbox immediately.
4. **Given** the checkbox enabled, **When** it is ticked, **Then** "Aceptar"
   is enabled; **when** it is unticked again, **Then** "Aceptar" is disabled
   again.
5. **Given** a PDF that fails to load but the company also has text terms,
   **Then** the dialog falls back to the text, and the same end-of-document
   gating applies to it.
6. **Given** a PDF that fails to load and **no** text terms exist, **Then**
   the reading area shows the message "No se pudo cargar el documento.",
   acceptance stays impossible, the "X" remains available, and nothing is
   recorded (the one deliberate difference from Angular, MT1). A PDF host that
   refuses the site's origin (CORS) is just another failure here.
7. **Given** acceptance mode, **Then** neither Esc nor clicking outside
   closes the dialog; the "X" is the way out. Keyboard users can reach the
   "X", the checkbox and the button, and focus returns to the "Participar
   Ahora" button when the dialog closes.
8. **Given** the dialog at 375 px, **Then** it uses the screen width, the
   reading area stays scrollable and the footer controls remain visible
   without horizontal scrolling.

---

### User Story 4 - See the company and its terms on a company-filtered list (Priority: P1)

A visitor who filters `/subastas-multiples` by one company sees a company
header in place of the generic heading — logo, name, description — with a
button to read that company's terms and conditions.

**Why this priority**: it is the only place on the public list where a
visitor can read a company's conditions before joining an auction.

**Independent Test**: load `/subastas-multiples?type=company&id={id}` in
simulated mode for a company with a logo, description and PDF terms; then for
one with neither logo nor terms; then clear the filter.

**Acceptance Scenarios**:

1. **Given** the list is filtered by one company, **Then** the generic
   heading and intro are replaced by the company header: logo (when it loads),
   company name as heading, the description (when present) and, when the
   company has terms (text or PDF), a button labelled with the company's
   terms title or "Ver términos y condiciones".
2. **Given** the company's logo fails to load, **Then** the logo is omitted
   without leaving a broken image.
3. **Given** the list is not filtered by a company — no filter, or a category,
   subcategory, price or date filter — **Then** the generic heading
   "Subastas Múltiple" and its intro text are shown exactly as in 017.
4. **Given** the company changes (another company chosen, or the filter
   cleared) while a company read is in flight, **Then** the late answer is
   ignored and never overwrites the newer state.
5. **Given** the company header, **Then** filters, the grid, infinite scroll,
   counts, the register banner and the brands strip behave exactly as in 017;
   the page title, description and canonical do not change with the company
   (017 FR-011).
6. **Given** the company has neither terms nor PDF, **Then** no terms button
   shows (name, logo and description still do).
7. **Given** the company header at 1440/1024/768/375 px, **Then** it is a
   single card — stacked on small screens, logo and information side by side
   with a divider from 768 px — with the logo's proportions preserved.

---

### User Story 5 - Read the terms from the header, even while they load (Priority: P2)

A visitor presses the company's terms button; if the terms are still being
fetched the button waits and the terms open as soon as they arrive.

**Why this priority**: the company header shows from the filter data right
away while the terms come from a slower read; pressing early must feel
responsive, not broken.

**Independent Test**: delay the simulated company read; press the button
before it answers; check the busy state and that the dialog opens on arrival;
repeat with a failing read.

**Acceptance Scenarios**:

1. **Given** the company terms are still loading, **Then** the terms button is
   already visible.
2. **Given** the visitor presses it while loading, **Then** it becomes
   inactive and busy (spinner) and the terms dialog opens by itself when the
   terms arrive; further presses do nothing.
3. **Given** the terms loaded, **When** the button is pressed, **Then** the
   dialog opens at once.
4. **Given** the company read fails while the visitor waits, **Then** the busy
   state ends, no dialog opens, and the list keeps working; the button
   disappears when the company has no terms data (MT2).
5. **Given** the header's dialog, **Then** it is read-only: it shows only the
   title, the document and the "X"; there is no checkbox or "Aceptar"; it can
   be closed with the "X", Esc or by clicking outside, and nothing is ever
   recorded from it.

---

### User Story 6 - Terms open fast and survive transient failures (Priority: P3)

The terms document is fetched ahead of time so the dialog does not make the
visitor wait for the download, and a failed download can be retried.

**Why this priority**: the PDFs are large and the service sends no caching
headers; without a pre-fetch every open would wait on the network.

**Independent Test**: load a detail or a company-filtered list, wait for the
document to be fetched, then open the dialog and measure time to first page;
fail the first download and open the dialog again.

**Acceptance Scenarios**:

1. **Given** a detail whose company has a PDF, **When** the page loads, **Then**
   the document starts downloading without blocking the page and without
   showing anything to the visitor.
2. **Given** a company-filtered list for a company with a PDF, **When** the
   company terms arrive, **Then** the document starts downloading the same
   way.
3. **Given** the document is already downloaded, **When** the dialog opens,
   **Then** the first page shows without a visible wait; opening it a second
   time reuses the download.
4. **Given** a pre-fetch that failed, **Then** the visitor sees no error until
   the dialog is opened, and opening it triggers a fresh attempt rather than
   reusing the failure.

---

### Edge Cases

- Everything 017 lists for missing nested fields, time spellings, double
  presses, hidden tabs and session expiry still applies.
- A company with a PDF whose title is empty → the dialog uses "Términos y
  condiciones"; the list button uses "Ver términos y condiciones".
- Text terms that contain only tags or `&nbsp;` count as empty (no visible
  text); with no PDF either, FR-008 applies.
- Terms text with scripts or event handlers renders with no executable
  content (SC-007).
- A company filter id that matches no company in the filter options → the
  generic heading shows (the company read may still be attempted and, if it
  answers, the header may appear without waiting for the filter list).
- The filter options arrive after the company id is already in the URL → the
  header is filled from them when they arrive if the company read has not
  answered yet.
- The company read answers with data different from the filter options
  (e.g. a changed logo) → the read wins.
- The visitor's browser has storage disabled or full → acceptance cannot be
  recorded; the visitor still enters this time and is asked again next time
  (never blocked, never an error screen).
- The Lima day changes while the dialog is open → the acceptance is recorded
  with the day on which it was accepted.
- Two tabs open on the same auction → each tab runs its own check; an
  acceptance recorded in one is honoured by the other on its next press.
- A signed-in visitor logs out and another account signs in on the same
  browser the same day → the acceptance still applies (FR-011, parity with
  Angular).
- A visitor whose balance dropped to zero after accepting → they still reach
  the "Saldo insuficiente" dialog on the next press (MT7).
- A very long terms title or company name wraps inside the header card
  instead of overflowing it.
- The terms PDF has hundreds of pages → the dialog stays responsive while
  scrolling; the "end of document" gate only opens at the real end.
- A company logo with extreme proportions (wide or tall) keeps its
  proportions inside the allowed size; it is never cropped or stretched.

## Requirements *(mandatory)*

### Functional Requirements

**"Participar Ahora" entry flow (multiple detail)**

- **FR-001**: Pressing "Participar Ahora" as a guest MUST send the visitor to
  `/auth/login` (returning to this detail afterwards, 017 FR-015) with no
  balance or terms request and no busy state.
- **FR-002**: Pressing it as a signed-in visitor MUST immediately put the
  button in a busy state — its icon replaced by a spinner, the button not
  pressable again, marked busy for assistive technology, label unchanged —
  and MUST ignore any further press until the flow ends or the terms dialog
  is shown.
- **FR-003**: The checks MUST run in this order: session, balance, terms
  acceptance, navigation. The balance MUST be read on every press by a
  signed-in visitor, including when today's acceptance already exists
  (map §3.2, §4).
- **FR-004**: A visitor without balance — or whose balance answer is missing
  — MUST see the "Saldo insuficiente" dialog (message and link as in User
  Story 2 scenario 1) with a single "Aceptar" button; the terms dialog and
  the navigation MUST NOT happen. The dialog text is fixed copy, not
  service-provided, and its "Admin / Recargar Saldo" link goes to
  `/admin/recargar-saldo` as a normal link (a full page load, as in
  Angular).
- **FR-005**: Any failure of the entry check or of the surrounding flow MUST
  show "No se pudo validar tu participación. Inténtalo nuevamente.", MUST NOT
  navigate and MUST leave the button usable.
- **FR-006**: When there is no valid acceptance for this company today, the
  terms dialog MUST open in acceptance mode after the balance passes; the
  button's busy state MUST end when the dialog is shown (not when the
  visitor answers).
- **FR-007**: The terms shown MUST come from the company (text, title, PDF).
  If the company read fails, the dialog MUST fall back to the auction's own
  terms text and the PDF address carried by the auction's company, and to the
  default title "Términos y condiciones" (map §4, MT11).
- **FR-008**: If there is neither a PDF nor visible text after those
  fallbacks, the flow MUST show the "Advertencia" dialog "No se pudieron
  cargar los términos y condiciones.", block the entry and record nothing.
- **FR-009**: Accepting in the dialog MUST record the acceptance and then
  navigate to `/sala-subasta-multiple/{company.slug}` exactly once; closing
  the dialog without accepting MUST record nothing and MUST NOT navigate.
- **FR-010**: A company without a slug MUST leave the button inactive with no
  navigation and no request (017 behaviour).
- **FR-011**: The acceptance record MUST be keyed by company and by Lima
  calendar day, valid until Lima midnight, compared on the Lima date
  whatever the browser's time zone, and MUST hold no credentials or personal
  data. Its scope is exactly the Angular app's: remembered **per browser and
  company**, not per signed-in account — a second account on the same
  browser the same day inherits it and logging out does not clear it (MT6;
  decided by the product owner: "it must work exactly as in the Angular
  project"). The record's format MUST be documented in the plan so the
  future room module can enforce the same rule.
- **FR-012**: If the acceptance cannot be recorded (storage unavailable), the
  visitor MUST still be allowed in for that press and asked again on the
  next one; no error is shown.

**Terms dialog**

- **FR-013**: One dialog MUST serve both modes: **acceptance** (multiple
  "Participar Ahora") and **read-only** (company header). Both show the title,
  a close "X" and the document; only acceptance mode shows the footer
  (checkbox "Acepto los términos y condiciones" and button "Aceptar") and
  forbids dismissal by Esc or outside click.
- **FR-014**: When a PDF exists the dialog MUST show it as the document:
  every page, scaled to the dialog width, scrolling inside a fixed-height
  reading area (about 65 % of the viewport height) with a loading indicator
  until it is ready, without a horizontal scrollbar. When the PDF is
  missing, or fails, and visible text exists, the dialog MUST show the text.
- **FR-015**: When the PDF fails and no visible text exists, the dialog MUST
  show the message "No se pudo cargar el documento." in the reading area,
  keep acceptance impossible and keep the "X" available (owner decision,
  replaces Angular's empty area, MT1).
- **FR-016**: In acceptance mode the checkbox MUST be disabled until the
  visitor has scrolled to the very end of the document being shown (a
  document that fits enables it at once); "Aceptar" MUST be disabled until
  the checkbox is ticked and MUST close the dialog as "accepted" only then.
  The reading position MUST be re-evaluated when the document finishes
  rendering, on every scroll, and when falling back from PDF to text.
- **FR-017**: Rich text MUST be sanitized before it is shown; no executable
  content may ever reach the page (017 FR-016 precedent).
- **FR-018**: The dialog MUST be labelled by its title, move focus into
  itself when it opens, be fully operable by keyboard, and return focus to
  the control that opened it when it closes.
- **FR-019**: The dialog MUST be at most 900 px wide and use the full usable
  width on small screens; the footer controls MUST stay visible without
  horizontal scrolling at 375 px.

**Company header on the list**

- **FR-020**: When the list is filtered by exactly one company, the generic
  heading and intro MUST be replaced by the company header: logo (omitted if
  it fails to load or is absent), company name as the heading, the
  description when present and, when the company has terms text or a terms
  PDF, a terms button labelled with the company's terms title or "Ver
  términos y condiciones". For any other state the 017 heading and intro MUST
  show unchanged.
- **FR-021**: The header MUST render from the filter options as soon as they
  are available and then be completed by the company read (terms, title,
  PDF); the read's data wins on conflict. A late answer for a company that is
  no longer selected MUST be ignored. A failing read MUST leave the filter
  data in place and show no terms button when there are no terms.
- **FR-022**: The terms button MUST be visible while the terms are loading.
  Pressing it while they load MUST make it inactive and busy and open the
  read-only dialog when they arrive; if the read fails the busy state MUST
  end without opening anything.
- **FR-023**: The read-only dialog MUST be dismissible with the "X", Esc and
  outside click, and MUST NOT record anything.
- **FR-024**: The header MUST NOT change filters, pagination, counters, page
  title, description, canonical or structured data (017 FR-001, FR-011).
- **FR-025**: The header and the dialog MUST be built reusable so the online
  list and the online/sealed details can adopt them later, but this feature
  MUST NOT change those pages.

**Performance and resilience**

- **FR-026**: The terms PDF MUST be requested ahead of time — when a multiple
  detail loads and when the list's company terms arrive — without blocking
  the page, without a visible state and with errors swallowed; the downloaded
  document MUST be reused for the rest of the page session, and a failed
  download MUST NOT be reused (the next open retries).

**Backend and test support**

- **FR-027**: The company read and the entry check MUST follow the
  environment-mode rules of the rest of the auctions feature: the company
  read is a public read (real, or from fixtures in fixture mode, like the
  list and detail reads); the entry check is a session-bound read and is
  simulated unless the mode is `live`. The browser MUST reach both only
  through the site's own server layer (never directly). The terms PDF is the
  exception, as in Angular: the browser downloads it directly from the
  address the backend returns, and a refusal by that host (CORS) is handled
  as a failed load (FR-014, FR-015).
- **FR-028**: The simulated backend MUST provide: a company with logo,
  description, terms title and PDF; a company with text terms only; a company
  with neither terms nor logo; a company read that fails; an entry check with
  balance, without balance, with the balance answer missing and failing; and
  locally served PDFs (one valid, one that fails). No automated test MAY call
  production for these.
- **FR-029**: 017's FR-008 and FR-009 are amended as listed in
  Clarifications; every other 017 requirement remains in force.

### Key Entities

- **Company (terms view)**: id, name, slug, logo, description, optional
  terms text (rich), optional terms title, optional terms PDF address.
  Available in compact form from the filter options (no terms) and in full
  from the company read; the auction detail carries id, slug and PDF address.
- **Entry check result**: whether the visitor has balance to participate
  (plus flags this feature ignores — map §4, MT4).
- **Terms acceptance record**: company + Lima calendar day (+ account, per
  Q1); valid until Lima midnight.
- **Terms document**: a PDF address and/or rich terms text, with a title.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 100 % of automated runs a signed-in visitor without an
  acceptance for today reaches the live-room address only after accepting the
  terms; no run reaches it with the dialog dismissed, with no balance, or with
  the entry check failing.
- **SC-002**: In 100 % of runs, a second press for the same company on the
  same Lima day skips the dialog, and the first press after Lima midnight
  asks again — verified with browsers set to at least three different time
  zones.
- **SC-003**: Rapid double presses produce exactly one check sequence and at
  most one dialog and one navigation in 100 % of runs.
- **SC-004**: With the document already downloaded, the first page of a
  terms PDF is visible within 1 second of opening the dialog in 95 % of
  opens; the text variant is visible immediately.
- **SC-005**: The company header (with and without logo, description and
  terms button, in loading, pending and failed states), the terms dialog (PDF,
  text, loading, error, both modes), the busy "Participar Ahora" button and
  the "Saldo insuficiente" dialog match the Angular app within 4 px at
  1440/1024/768/375.
- **SC-006**: 100 % of automated test runs produce zero requests to
  production for the company read, the entry check or the PDFs (verified by
  recording outgoing requests).
- **SC-007**: Terms text from every sampled production company renders with
  zero executable content.
- **SC-008**: The dialog and header pass an automated accessibility check
  with zero critical violations, and the full acceptance flow (open, read to
  the end, tick, accept, close) is completable with the keyboard alone.
- **SC-009**: Unit coverage ≥ 80 % (target 100 %) for the new and changed
  files; end-to-end flows exist for User Stories 1, 2, 3 and 4.
- **SC-010**: A list filtered by a company with a slow company read shows the
  company name and logo within the same time as the unfiltered list's heading,
  never later than the grid, and never delays the list's first results.

## Assumptions

- **Source of truth**: the Angular code at `feature/live` HEAD `9cffef03`
  (2026-10-12). Whether production's deployed web bundle already contains it
  was **not verified**; the production API does already return the new terms
  fields (map §7). Differences found later against the deployed site are
  handled as corrections to this spec.
- **Dependencies**: `014-auth-login` (session, login-return, session
  clearing), `015-subastas` (shared list/detail foundation, simulated
  backend, environment modes) and `017-subastas-multiples` (the screens being
  extended).
- **Out of scope**: the live room and its entry guard (they will need to
  honour the acceptance record of FR-011, map §6.1); terms inside the online
  live room (`/en-vivo`); changes to the online list, the online detail and
  the sealed detail (including their terms dialogs and PDF); the dead
  pre-offer paths (017 FR-016); adding the company terms to the sitemap or
  structured data.
- **Copy** is Spanish and taken verbatim from the Angular app: "Participar
  Ahora", "Saldo insuficiente", "No cuentas con saldo para participar en esta
  subasta. Por favor, recarga tu cuenta en Admin / Recargar Saldo para poder
  participar en los lotes.", "No se pudo validar tu participación. Inténtalo
  nuevamente.", "Advertencia", "No se pudieron cargar los términos y
  condiciones.", "Términos y condiciones", "Ver términos y condiciones",
  "Acepto los términos y condiciones", "Aceptar", "Cargando documento".
  The only new copy is "No se pudo cargar el documento." (not production
  copy).
- **PDF host and CORS (verified 2026-10-12, HEAD only)**: the terms PDF
  bucket answers cross-origin access only for `https://www.pasalaposta.com`;
  other origins (local, QA, previews) get no CORS header. Decision (product
  owner): no workaround in this app — the PDF is downloaded directly from the
  address the backend returns, exactly like Angular; where the host refuses
  the origin the dialog falls back to the text or shows the failure message,
  and the owner asks the backend team to lift the restriction. Until then
  the PDF can only be exercised end to end on `www.pasalaposta.com` or with
  the local fixture PDFs.
- **Production data on 2026-10-12** (GET-only): 26 multiple auctions, 7
  companies; of those, only BBVA (the example detail's company) has a terms
  PDF and title; the other six share one default text. All sampled terms
  are rich text.
- **The terms rule applies to every visitor and every multiple company**
  regardless of any "terms enabled" flag the entry check may return (MT4).
- **Which PDF-rendering approach and which storage mechanism to use** are
  planning decisions; this spec fixes only the observable behaviour.
- The company header's description and logo are plain data from the service;
  no markup from them is rendered as HTML.
- The balance answer needs a session, so it cannot be cached or served from
  the shared Data Cache.

## Change log

- **2026-11-27** (owner): The company card of a company-filtered multiple list gets the same vertical spacing as the default heading (`pt-8 pb-8`, `pt-10 pb-10` from 992 px); it sat glued to the nav and to the cards ("está muy pegado a la parte superior, revisar los espacios verticales"). Its unknown-company fallback heading is unspaced inside the slot, so the spacing never doubles. Files: features/auctions/components/list/auction-list-page.tsx, features/auctions/__tests__/company-header-empty.test.tsx.
- **2026-11-27** (owner): A company-filtered multiple list that ends up empty no longer shows the company block at all (logo, description and "Términos y condiciones" button); the default "Subastas Múltiple" heading shows instead, above the "No encontramos subastas con estos filtros" state ("si no hay subastas al aplicar los filtros no se debe mostrar ver términos y condiciones ... todo el bloque no se debe mostrar"). Files: features/auctions/components/list/auction-list-page.tsx, features/auctions/__tests__/company-header-empty.test.tsx.
