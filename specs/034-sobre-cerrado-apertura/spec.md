# Feature Specification: Sealed-envelope opening page (`/sobre-cerrado`)

**Feature Branch**: `034-sobre-cerrado-apertura` (spec folder only; no branch was created, work stays on the current branch)

**Created**: 2026-11-11

**Status**: Draft

**Input**: User description: "Port Angular's /sobre-cerrado?token= page (app-routing.module.ts:213-222 →
closed-envelope/index.module.ts) to plp-fend with strict Angular parity, per
specs/_source-maps/sealed-envelope-opening.md: standalone page, no token → home; form 'ABRIR SUBASTAS A
SOBRE CERRADO' with email, PIN, reCAPTCHA; POST /sealed/{token}/open/; result view 'Ofertas recibidas'
with lot name, base price, image carousel and offer cards; 'Regresar'. Builds on 016."

In sealed-envelope auctions (spec 016) bidders submit one hidden offer each. In the Angular site, the
person entitled to see those offers receives a link `/sobre-cerrado?token=…`, enters an email and a PIN,
passes the reCAPTCHA and sees every offer received for that lot: who offered, how much and when.
plp-fend has nothing for this: 016 left it out (`specs/016-subastas-cerradas/spec.md:478-480`) and the
UI-parity map lists it as not ported (`specs/_source-maps/ui-parity.md:68`). After cutover such a link
would land on a 404.

Behaviour was taken from the Angular code at `feature/live` HEAD `9cffef03` (see
`specs/_source-maps/sealed-envelope-opening.md`, cited as "map §n"; its legacy defects as "SE1–SE10";
its open questions as "SQ1–SQ4"). No token or PIN was available: the backend answer was never observed;
its shape is inferred from the Angular template (map §7).

## Clarifications

### Session 2026-11-11

- Q: Does the backend still send `/sobre-cerrado?token=…` links and issue PINs, and if the flow is
  retired should `/sobre-cerrado` collapse to a redirect home (SQ1)? → A: Follow the same logic as the
  Angular project. The page is ported with exactly Angular's behaviour (form, request, result, redirects);
  it is not reduced to a redirect. Generating and emailing token links and PINs is the backend's concern
  and stays out of scope; this spec defines no behaviour for a "backend no longer sends links" case.
- Q: Can the owner provide a QA token + email + PIN to capture the real success answer and the 400 cases
  before planning (SQ2, SQ3)? → A: Follow the same logic as the Angular project; no QA credentials were
  provided. The answer shape and the 400 handling are taken from the Angular source (Angular
  `pasalaposta-frontend` at `9cffef03`): request in `src/app/main/core/services/auth.service.ts:43-57`
  (`POST sealed/{token}/open/`, success delayed 1 s); fields read in
  `src/app/main/modules/closed-envelope/index.component.html:50-58,133` (`name`, `currency`, `base_price`,
  `media.images[].image`, `envelopes[]`) and
  `src/app/main/modules/closed-envelope/components/user-item/index.component.html:9-22`
  (`user_full_name`, `user_code`, `user_alias`, `currency`, `amount`, `created_at`); errors in
  `src/app/main/modules/closed-envelope/components/form-closed-envelope/index.component.ts:67-77`
  (400 → first message of the body via `src/@core/utils/index.ts:37-44`, otherwise "Error al procesar
  datos"); see map §4.2, §5, §7. A live capture with a real QA token is an owner-gated verification task
  deferred to implementation/QA (like spec 032's opt-in live e2e); it does not block planning. DV1 stays.

### Inherited from 005/013/016/031 (final)

- Parity at 1440/1024/768/375; Spanish routes and copy, English identifiers.
- The browser never calls the backend directly; the site's server does (013, 016; production CORS).
- reCAPTCHA v2 checkbox in Spanish with the production site key (005 Clarification Q2; shared component).
- Error feedback uses the site's toast instead of Angular's snackbar (constitution decision #2; 005,
  006, 013).
- Money is shown as the backend's currency code followed by the amount in es-PE grouping (016); dates
  and times of auction data are read as Lima time whatever the visitor's time zone (016 MR7).
- No mock backend and no `*_API_MODE` switch (constitution IV).
- Standalone pages reuse the shared standalone header (logo to home, "Visítanos" + social links), as the
  thank-you pages (005/013).

### Resolved while writing this spec (informed defaults)

- **Access**: no sign-in is needed and none is checked; possession of the token link, the email and the
  PIN is what grants access (map §1). If a session exists it is irrelevant to this page.
- **No token**: `/sobre-cerrado` without a `token` (or with an empty one) sends the visitor to `/`
  (map §2). Any deeper path `/sobre-cerrado/…` goes to `/sobre-cerrado`, keeping the query string
  (map §1).
- **Values sent**: email and PIN exactly as typed (map §4.2, SE5 kept).
- **"Regresar"**: returns to an empty form; the visitor types email and PIN again and solves a new
  reCAPTCHA (map §2, SE6 kept — the data shown is sensitive and the PIN should not linger).
- **Time format**: kept as Angular, `HH:mm:ss` followed by the day period (SE3 kept).

### Legacy defects fixed by this spec (approved deviations, pending owner review)

- **DV1** A 400 answer shows the backend's whole message: the first message of the first field, or the
  `detail` text when the answer has one; Angular showed only its first character for a `detail` string
  (SE2). If no message can be read, "Error al procesar datos" is shown.
- **DV2** After a failed attempt the reCAPTCHA widget is visibly reset, so the visitor sees they must
  solve it again (SE4).
- **DV3** The carousel is ready as soon as the result shows; no 1-second unstyled phase (SE7).
- **DV4** When there are no offers the result says so instead of showing an empty list (SE9); the copy
  is the project's existing empty-list wording unless the owner provides one.
- **DV5** The page is not indexed by search engines and is not listed in the sitemap: without a token it
  only redirects home, and with a token it shows private offer data (SE1, SQ4).
- **DV6** Accessibility: the back control is a real button named "Regresar" at every width, carousel
  arrows have names, and images have empty alternative text when decorative (031 accessibility).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Open the sealed offers with the token link (Priority: P1)

The holder of a token link opens it, sees "ABRIR SUBASTAS A SOBRE CERRADO", types the email and the PIN
they were given, ticks the reCAPTCHA and presses "ABRIR SOBRES". After a moment they see "Ofertas
recibidas": the lot's name, its base price, its photos and the list of offers received.

**Why this priority**: This is the whole purpose of the page; without it sealed auctions cannot be
closed by whoever reviews the offers.

**Independent Test**: With a QA token, email and PIN, open `/sobre-cerrado?token=…`, submit valid data
and compare the result with Angular QA for the same token.

**Acceptance Scenarios**:

1. **Given** `/sobre-cerrado?token=ABC`, **When** the page loads, **Then** it shows the standalone header
   (logo to `/`, "Visítanos" and social links), the yellow band, and a white card with the heading
   "ABRIR SUBASTAS A SOBRE CERRADO", the text "Para iniciar con el proceso, es necesario que ingrese un
   correo electrónico válido y un pin.", the fields "Correo electrónico" and "Pin", the reCAPTCHA and the
   button "ABRIR SOBRES"; no site header, footer or WhatsApp button.
2. **Given** the form is incomplete or the email is invalid or the reCAPTCHA is unsolved, **When** the
   visitor looks at the button, **Then** "ABRIR SOBRES" is disabled.
3. **Given** valid data, **When** the visitor presses "ABRIR SOBRES", **Then** the button reads
   "Procesando...", the card is covered by a white translucent layer with a spinner, and one request is
   sent with the token, email, PIN and reCAPTCHA answer.
4. **Given** the backend accepts, **When** the answer arrives, **Then** after Angular's extra 1-second
   pause the form is replaced by the result card: a back control "Regresar", the heading "Ofertas
   recibidas", the lot name in capitals, "Precio base: {currency} {base price}", a one-photo-at-a-time
   carousel with yellow previous/next arrows that loops, the heading "Resultado de ofertas recibidas"
   and one card per offer.
5. **Given** an offer, **When** its card shows, **Then** it has the generic avatar, the bidder's full
   name, "{code} | {alias}", "{currency} {amount}" and "Fecha: dd/MM/yyyy" with the time
   "HH:mm:ss a. m./p. m." below, in Lima time.
6. **Given** the result card, **When** the visitor presses "Regresar", **Then** the empty form is shown
   again with a fresh reCAPTCHA.
7. **Given** the result card, **When** the visitor presses the carousel arrows, **Then** the photos move
   one at a time and wrap around.

---

### User Story 2 - Wrong data or a failed request (Priority: P1)

If the email, PIN or token is not accepted, the visitor is told why and can try again.

**Why this priority**: The PIN is typed by hand; mistakes are expected and must be recoverable.

**Independent Test**: Submit a wrong PIN, a wrong email and an invalid token against QA; then simulate a
server error; compare the messages with Angular.

**Acceptance Scenarios**:

1. **Given** the backend rejects the data with a validation answer, **When** it arrives, **Then** a toast
   shows the backend's message (DV1), the button reads "ABRIR SOBRES" again, the typed email and PIN stay,
   and the reCAPTCHA is reset (DV2).
2. **Given** any other failure (server error, no answer), **When** it happens, **Then** the toast says
   "Error al procesar datos" and the form behaves as above.
3. **Given** the reCAPTCHA was touched and is unsolved or expired, **When** the form shows, **Then**
   "(*) Campo requerido." appears under it.
4. **Given** the request is in flight, **When** the visitor presses the button again or presses Enter,
   **Then** no second request is sent.

---

### User Story 3 - Arriving without a token or with a broken link (Priority: P2)

Someone who opens `/sobre-cerrado` without a token, or with an extra path, ends up somewhere sensible.

**Why this priority**: Links get truncated in emails; the bare URL is also in Angular's sitemap.

**Independent Test**: Open `/sobre-cerrado`, `/sobre-cerrado?token=`, and `/sobre-cerrado/x?token=ABC`.

**Acceptance Scenarios**:

1. **Given** `/sobre-cerrado` with no `token` or an empty one, **When** it is opened, **Then** the visitor
   is sent to `/`.
2. **Given** `/sobre-cerrado/anything?token=ABC`, **When** it is opened, **Then** the visitor lands on
   `/sobre-cerrado?token=ABC`.

---

### User Story 4 - Looks like Angular (Priority: P3)

The page matches Angular's layout at the four reference widths.

**Why this priority**: Visual parity is the project rule (031), after behaviour.

**Independent Test**: Capture form, loading and result states in Angular QA and plp-fend at
1440/1024/768/375 and compare with the 031 harness.

**Acceptance Scenarios**:

1. **Given** the form card, **When** measured, **Then** it is 572 px wide from 768 px (full width minus
   15 px margins below), radius 8 px, inner padding 34/24 px (50 px from 576 px, 83 px from 1200 px), title
   22 px (31 px from 1200 px), bold, centred (map §4.3).
2. **Given** the result card, **When** measured, **Then** it is at most 572 px wide, the back label is
   hidden below 992 px (icon only), the heading is 25 px capitals, offer cards have a 5 px black left bar
   and amounts 18 px (22 px from 992 px) (map §5).
3. **Given** any width, **When** the page shows, **Then** a 383 px yellow band runs across the top behind
   the header and the card.

### Edge Cases

- The token is unknown, expired or already used, or the email/PIN is wrong: whatever 400 message the
  backend returns is shown (US2.1, DV1), as Angular handles every 400 alike; the page does not
  distinguish individual cases (SQ3, Clarification 2026-11-11).
- The result has no photos: the carousel area is not shown and the rest renders.
- The result has no offers: an empty-list message is shown under "Resultado de ofertas recibidas" (DV4).
- Very long names or aliases wrap inside the offer card without overlapping the amount.
- A missing currency, amount or date in an offer: the field shows empty rather than "undefined" or
  "NaN".
- The visitor reloads the page while viewing the result: the form is shown again (the result is never
  stored), as in Angular.
- A signed-in visitor whose session is rejected by the backend on this call: treated as a normal failure
  on this page; the session handling stays the site's usual one.
- reCAPTCHA script blocked: the button stays disabled (no way to submit), as in Angular.

## Requirements *(mandatory)*

### Functional Requirements

**Scope and access**

- **FR-001**: The site MUST serve the page at `/sobre-cerrado`, standalone (no site header, footer,
  mobile menu or WhatsApp button), with title "Sobre cerrado | Pasa La Posta" and description "Subasta
  online en Perú de carros, camiones, chatarra, maquinaria pesada, etc." (map §1). The page MUST be
  ported with exactly Angular's behaviour (form, request, result, redirects) and MUST NOT be reduced to a
  redirect; how and to whom the backend issues token links and PINs is outside this spec
  (Clarification 2026-11-11, SQ1).
- **FR-002**: Without a non-empty `token` query value the page MUST send the visitor to `/`; any
  `/sobre-cerrado/{anything}` MUST go to `/sobre-cerrado` keeping the query string (map §1, §2).
- **FR-003**: The page MUST NOT require or check a session (map §1).
- **FR-004**: The page MUST NOT be indexed and MUST NOT be listed in the sitemap (DV5).

**Form**

- **FR-005**: The form MUST show the heading, intro text, fields "Correo electrónico" and "Pin", the
  reCAPTCHA and the button "ABRIR SOBRES" with Angular's exact copy (map §4.1).
- **FR-006**: The email MUST be required and match Angular's email pattern; the PIN MUST be required
  (any characters, no length rule); the reCAPTCHA MUST be solved. Invalid email/PIN fields show the red
  outline only (no message); the reCAPTCHA shows "(*) Campo requerido." when touched and unsolved
  (map §4.1, §4.2).
- **FR-007**: The button MUST be disabled while the form is invalid or a request is in flight; while in
  flight it MUST read "Procesando..." and the card MUST show the white overlay with a spinner
  (map §4.1).
- **FR-008**: Submitting MUST send exactly one opening request for the token with `email`, `pin` and the
  reCAPTCHA answer, values as typed (map §7).

**Result**

- **FR-009**: On success the page MUST, after a 1-second pause (Angular parity, map §7), replace the
  form with the result card described in US1.4–US1.5, using the answer's `name`, `currency`,
  `base_price`, `media.images[].image` and `envelopes[]` (`user_full_name`, `user_code`, `user_alias`,
  `currency`, `amount`, `created_at`). This shape is the one the Angular templates read (map §5, §7;
  Clarification 2026-11-11); confirming it against a live QA answer is an owner-gated verification task
  for implementation/QA, not a planning prerequisite (SQ2).
- **FR-010**: Amounts and base price MUST be shown as "{currency} {amount}" with es-PE grouping (up to 3
  decimals, as Angular's number format); offer dates as `dd/MM/yyyy` and times as `HH:mm:ss` plus the day
  period, in Lima time (map §5.2; 016).
- **FR-011**: The carousel MUST show one photo at a time, loop, slide in 800 ms with 26 px spacing, and be
  driven by the yellow previous/next arrows (map §6).
- **FR-012**: "Regresar" MUST return to an empty form with a fresh reCAPTCHA (map §2).
- **FR-013**: Zero offers MUST show an empty-list message (DV4); no photos MUST hide the carousel.

**Errors**

- **FR-014**: A validation (400) answer MUST show the backend's message in a toast (DV1); any other
  failure MUST show "Error al procesar datos"; both MUST keep the typed values and reset the reCAPTCHA
  (DV2; map §4.2).
- **FR-015**: The browser MUST NOT call the backend directly; the site's server makes the request and
  never logs the PIN.

**Look**

- **FR-016**: Layout, sizes and colours MUST match map §3–§5 at 1440/1024/768/375 (031 harness).

### Key Entities

- **Opening token**: opaque value from the link's `token` query; identifies one sealed lot to open.
- **Opening credentials**: email + PIN typed by the visitor, plus the reCAPTCHA answer.
- **Opened lot**: name, currency, base price, photos.
- **Received offer**: bidder full name, bidder code, bidder alias, currency, amount, date-time received.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With valid QA credentials, a visitor goes from opening the link to seeing the offers in
  under 1 minute, in one submit.
- **SC-002**: For the same QA token, 100 % of the offers, names, amounts, dates and photos shown match
  Angular QA.
- **SC-003**: Every failure case tried (wrong PIN, wrong email, bad token, server error) shows a
  readable message (never a single character, never empty) and lets the visitor retry without reloading.
- **SC-004**: Opening `/sobre-cerrado` without a token lands on the home page 100 % of the time.
- **SC-005**: Visual comparison with Angular at 1440/1024/768/375 passes the 031 harness thresholds for
  the form, loading and result states.

## Assumptions

- The endpoint `POST /sealed/{token}/open/` still exists with Angular's body and answer (map §7).
- The answer shape and the 400 handling are those of the Angular source (map §4.2, §5, §7; file:line in
  Clarification 2026-11-11). No QA token, email or PIN was provided; a live capture with real QA
  credentials (success and one wrong-PIN attempt) is an owner-gated, opt-in verification task deferred
  to implementation/QA, like spec 032's live e2e. If it reveals a different shape, the spec is corrected
  then.
- Whether and to whom the backend still issues token links and PINs is the backend's concern; the page
  is ported as Angular has it regardless (SQ1).
- The person opening the offers is not necessarily a registered bidder; the page never shows the
  site's account data.
- Depends on 002 (standalone header, social links), 005/013 (reCAPTCHA, toasts, outlined fields) and 016
  (money and Lima-time formatting, sealed vocabulary).
- Out of scope: generating or sending token links and PINs (backend), choosing a winner or any action
  on the offers (Angular has none), and the dead "Venta a sobre cerrado" header rename (016).
