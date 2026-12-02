# Feature Specification: "Libro de reclamaciones" (Complaints Book) page

**Feature Branch**: `011-libro-de-reclamaciones`

**Created**: 2026-09-24

**Status**: Draft

**Input**: Migrate the virtual complaints book (routes `/libro-de-reclamaciones`
and `/libro-de-reclamaciones/gracias`) from the Angular module
`/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/app/main/modules/front/complaints-book`
to Next.js, with visual and functional parity against production
(`https://www.pasalaposta.com/libro-de-reclamaciones`). It is a public,
single-step form where a customer files a claim ("Reclamo") or a complaint
("Queja") about Pasa La Posta's service; afterwards a standalone thank-you
page is shown.

Behavior was taken from the real Angular code and from production (survey of
2026-09-24):
- `index.component.{html,ts,scss}` (header text + form column),
  `components/form/complaints/index.component.{html,ts,scss}` (the form),
  `thank/index.component.{html,ts,scss}` (thank-you page), `index.module.ts`
  (routes, reCAPTCHA settings) and `index.service.ts` (endpoints).
- `app-routing.module.ts` (title/description), `SchemaService.addComplaintsBookSchema()`,
  `AppUtils.showErrors`.
- Production measured with Playwright at 1440, 1024, 768 and 375px (every
  non-GET request to the API aborted; only `GET /complaint-book/option/` was
  ever sent). `POST /complaint-book/` was **never** executed.

## Clarifications

### Session 2026-09-24 (delegated decisions)

The user delegated every decision; they are recorded here and are final.

- Inherited from previous features (apply to all):
  - Parity is measured against production.
  - The browser never calls `api.pasalaposta.com`; the server does.
  - Routes stay in Spanish (`/libro-de-reclamaciones`); code identifiers and
    the feature folder are in English, named after the Angular module
    (`features/complaints-book`).
  - No route-level loading screen: the full page arrives in the initial
    response (lesson of `007`).
  - Outside production, submissions go to a deterministic server-side mock
    backend (success; field rejection for `rechazo@pasalaposta.test`; general
    error for `error@pasalaposta.test`). Only the production deploy sends to
    the real API, through this page's own variable
    (`COMPLAINTS_BOOK_SUBMIT_MODE=live`). No test ever files a real complaint.
- Which fields does the form have? → Exactly production's 14 fields and the
  reCAPTCHA, in production's order and with its labels. No INDECOPI fields
  that production lacks (minor/guardian, product vs service, amount, order
  number, address, sheet number). Choosing "Reclamo" or "Queja" does not
  change the form.
- Where do the "Tipo de reclamo" options come from? → From the backend
  (`GET /complaint-book/option/`, today "Reclamo" and "Queja"), requested by
  the site's server and refreshed at most every hour. They are not hardcoded.
- What if those options cannot be loaded (error or empty list)? → Improvement:
  production shows an empty select and the form can never be sent. Here the
  page still shows its title and text (which include the
  `info@pasalaposta.com` mailbox) and, in place of the form, an explicit
  error with a "Reintentar" button.
- Which "Tipo de documento" options? → Angular's 4 fixed ones, in order: DNI
  (1), Pasaporte (3), Carnet de extranjería (4), Otros (5) — the same list as
  "Contacto".
- Department, province and district: free text (as production), not a
  location picker.
- Length limits? → The backend does not publish them. Short texts up to 150
  characters, document number 20, phone 20, RUC 11 and comment 2000. The
  inputs do not let the visitor type more, so no length error is ever shown;
  no character counter (production has none).
- Phone and RUC → digits only; other characters show "(*) Solo números".
  RUC and business name stay optional.
- Email → typed as-is (production does not force lowercase here, unlike
  "Contacto").
- Which message on a backend rejection? → A validation rejection shows the
  backend's first message; anything else shows "Error al procesar datos"
  (production shows nothing readable in those cases).
- What does the button show while sending? → Parity: the button is disabled
  and shows a spinner and "Procesando..."; back to "Enviar solicitud" after a
  failure. No overlay on the form.
- After a failed submission → the reCAPTCHA is reset and must be solved
  again (production clears the value but leaves the box ticked, so the next
  attempt fails with "(*) Campo requerido."); the other data stays.
- Does the thank-you page require a submission? → No (parity): it can be
  opened directly. It is not indexed.
- Canonical, Open Graph and structured data → the page's own (production
  points the canonical at the home, uses the global Open Graph and declares a
  wrong URL, `/libro-reclamaciones`, in its structured data: bugs that are
  fixed).
- The mailbox `info@pasalaposta.com` in the intro text stays plain text (as in
  production), not a link.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - File a claim or complaint (Priority: P1)

A customer, without logging in, wants to register a claim or complaint. On
`/libro-de-reclamaciones` they read what the book is for, fill in their data
and their comment, solve the reCAPTCHA and send. Then they see a thank-you
page.

**Why this priority**: it is the page's only purpose and a legal channel
for customers; without submission the page is useless.

**Independent Test**: fill the form with valid data, send, and verify that
one submission with the right data is made and the thank-you page is shown.

**Acceptance Scenarios**:

1. **Given** the visitor opens `/libro-de-reclamaciones`, **Then** they see,
   within the site's header, footer and WhatsApp widget:
   - the title "Libro de reclamaciones Virtual" and the two intro
     paragraphs (the second one mentions `info@pasalaposta.com`), on the left
     on desktop and above the form on mobile;
   - in this order, the fields "Código de usuario", "Tipo de reclamo",
     "Nombres", "Apellidos", "Tipo de documento", "Nro. de documento",
     "Teléfono", "Correo electrónico", "RUC", "Razón social",
     "Departamento", "Provincia", "Distrito" and "Comentario", without
     placeholders;
   - the reCAPTCHA, the two-line note ("* Se le recuerda al usuario…" and
     "* La entidad deberá brindarle una respuesta en un plazo máximo de 30
     (treinta) días hábiles.") and the button "Enviar solicitud";
   - below the section, the WhatsApp community banner.
2. **Given** the "Tipo de reclamo" field, **When** they open it, **Then**
   they see the backend's options (today "Reclamo" and "Queja", in that
   order).
3. **Given** the "Tipo de documento" field, **When** they open it, **Then**
   they see exactly "DNI", "Pasaporte", "Carnet de extranjería" and "Otros",
   in that order.
4. **Given** the complete, valid form with the reCAPTCHA solved, **When**
   they press "Enviar solicitud", **Then**:
   - a single submission is made with the 14 values and the reCAPTCHA token
     (RUC and business name empty when not filled);
   - while it is in flight the button is disabled and shows a spinner and
     "Procesando...", and a second submission is impossible;
   - if it is accepted, the visitor lands on
     `/libro-de-reclamaciones/gracias`.
5. **Given** `/libro-de-reclamaciones/gracias`, **Then** they see the
   standalone thank-you page (no header, footer or WhatsApp widget): logo
   linking home, "Visítanos" with the social links (desktop only), a lime
   band, and a white card with the envelope illustration, "MUCHAS GRACIAS POR
   ESCRIBIRNOS", "Revisaremos tu caso a la brevedad y nos pondremos en
   contacto contigo para ayudarte a resolver tu queja o reclamo." and the
   link "Regresar a inicio" to `/`.

---

### User Story 2 - See validation and submission errors (Priority: P2)

**Why this priority**: without clear messages the visitor cannot tell why
the form is not sent or why it failed; the happy path works without this.

**Independent Test**: press "Enviar solicitud" with the form empty or with
invalid data, and simulate a backend rejection and a backend failure.

**Acceptance Scenarios**:

1. **Given** the empty form, **When** they press "Enviar solicitud",
   **Then**:
   - nothing is sent;
   - production's 13 messages appear, in field order: Código de usuario,
     Tipo de reclamo, Nombres, Apellidos and Tipo de documento "(*) Campo
     requerido."; Nro. de documento "(*) Campo requerido" (no dot); Teléfono
     "(*) Campo requerido."; Correo electrónico "(*) Campo requerido" (no
     dot); Departamento, Provincia, Distrito, Comentario and reCAPTCHA
     "(*) Campo requerido.". RUC and Razón social show no error;
   - the page scrolls to the first invalid field ("Código de usuario") and
     focuses it.
2. **Given** a document number with non-numeric characters (e.g. "abc"),
   **Then** "(*) Solo números" is shown.
3. **Given** an invalid email (e.g. "foo@"), **Then** "(*) No es un correo
   válido" is shown.
4. **Given** a phone or a RUC with non-digit characters, **Then**
   "(*) Solo números" is shown.
5. **Given** the backend rejects the submission with validation errors,
   **Then** the backend's first message is shown in an alert, the reCAPTCHA
   is reset, the button reads "Enviar solicitud" again and the data stays.
6. **Given** any other failure, **Then** "Error al procesar datos" is shown
   in an alert, with the same reset and the data kept.

---

### User Story 3 - Complaint types unavailable (Priority: P2)

The "Tipo de reclamo" options come from the backend. If they cannot be
loaded, the visitor must not face a form that can never be sent.

**Why this priority**: it only matters when the backend fails, but then it
decides whether the visitor understands what happened and has another
channel.

**Independent Test**: render the page with the options service failing or
answering an empty list.

**Acceptance Scenarios**:

1. **Given** the options cannot be loaded, **Then** the page shows the title
   and both intro paragraphs (including `info@pasalaposta.com`) and, in place
   of the form, the message "No pudimos cargar el formulario del libro de
   reclamaciones en este momento." with a "Reintentar" button; the community
   banner is still shown.
2. **Given** the service answers an empty list, **Then** the same message
   and button are shown.
3. **Given** they press "Reintentar" and the service has recovered,
   **Then** the form appears with the options, without the browser calling
   `api.pasalaposta.com`.

---

### User Story 4 - Find the page from search engines (Priority: P3)

**Why this priority**: constitutional requirement (Principle IX).

**Independent Test**: inspect the served HTML of both routes and the
sitemap.

**Acceptance Scenarios**:

1. **Given** `/libro-de-reclamaciones`, **Then** the page declares:
   - the title "Libro de reclamaciones | Pasa La Posta";
   - the description "Subasta online en Perú de carros, camiones, chatarra,
     maquinaria pesada, etc.";
   - its own canonical URL (`https://www.pasalaposta.com/libro-de-reclamaciones`)
     and its own Open Graph;
   - structured data describing a contact page named "Libro de
     Reclamaciones" with the page's real URL;
   - and it is listed in the sitemap.
2. **Given** `/libro-de-reclamaciones/gracias`, **Then** its title is
   "Libro de reclamaciones | Pasa La Posta", it is not indexable and it is
   not in the sitemap.

---

### Edge Cases

- **Options unavailable or empty**: explicit error with retry instead of an
  unusable empty select (Story 3). The intro text with the mailbox remains.
- **Document number**: accepts what Angular accepts (digits and dots, an
  optional leading sign and exponent notation such as `1e5`), up to 20
  characters. Anything else shows "(*) Solo números".
- **Phone**: digits only, up to 20. Angular uses a numeric input that
  accepts `e`, `.` and `-`; that is not replicated.
- **RUC**: optional; if filled, digits only, up to 11. Not checked for
  exactly 11 digits (production does not either).
- **Whitespace-only values**: count as empty and show "(*) Campo requerido."
  (or its no-dot variant). Values are sent trimmed.
- **Long texts**: inputs stop at their limit (150 / 20 / 20 / 11 / 2000); no
  counter is shown.
- **Expired reCAPTCHA**: becomes unsolved again and shows "(*) Campo
  requerido." on submit.
- **reCAPTCHA on localhost**: if `localhost` is not an allowed domain of the
  site key, the widget shows an error and a manual local submission is
  impossible. E2E tests are unaffected (stubbed reCAPTCHA, mock backend).
- **Double submission**: while a submission is in flight, pressing again does
  nothing.
- **Thank-you page without a submission**: shown anyway (parity).
- **Logged-in visitor**: nothing changes; the submission needs no session.
- **"Código de usuario"**: required as in production, with no format rule;
  the page does not explain it (parity; content follow-up).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `/libro-de-reclamaciones` MUST be a public route, reachable
  without a session, with the site's header, footer and WhatsApp widget. The
  existing footer link "Libro de reclamaciones" MUST lead to it.
- **FR-002**: The page MUST show the fixed title "Libro de reclamaciones
  Virtual" and the two intro paragraphs verbatim (Story 1), with the
  mailbox as plain text.
- **FR-003**: The form MUST have, in this order and with these labels:
  "Código de usuario", "Tipo de reclamo", "Nombres", "Apellidos", "Tipo de
  documento", "Nro. de documento", "Teléfono", "Correo electrónico", "RUC",
  "Razón social", "Departamento", "Provincia", "Distrito", "Comentario"
  (5-line text area), the reCAPTCHA, the two-line note and the button
  "Enviar solicitud". No field has a placeholder.
- **FR-004**: The "Tipo de reclamo" options MUST come from the backend
  (complaint options resource), requested by the site's server, refreshed at
  most every hour; the browser never calls `api.pasalaposta.com`.
- **FR-005**: "Tipo de documento" MUST offer the fixed options DNI,
  Pasaporte, Carnet de extranjería and Otros, in that order.
- **FR-006**: Every field except "RUC" and "Razón social", plus the
  reCAPTCHA, MUST be required. Document number MUST follow Angular's numeric
  pattern; email, Angular's email format; phone and (when filled) RUC,
  digits only. Messages MUST be exactly those of Story 2, including the
  no-dot variants.
- **FR-007**: Inputs MUST be limited to 150 characters (short texts), 20
  (document number, phone), 11 (RUC) and 2000 (comment).
- **FR-008**: The reCAPTCHA (v2 checkbox, Spanish) MUST use production's site
  key through the site's shared reCAPTCHA component.
- **FR-009**: On an invalid attempt, the system MUST NOT send anything, MUST
  show every error next to its field and MUST scroll to and focus the first
  invalid field (or scroll to the reCAPTCHA when it is the only one
  missing).
- **FR-010**: On submit, the system MUST send a single request with the 14
  values (trimmed; RUC and business name as empty values when not filled)
  and the reCAPTCHA token, under the same keys Angular sends.
  Outside production it MUST go to the mock backend; only production sends
  to the real API (`COMPLAINTS_BOOK_SUBMIT_MODE=live`).
- **FR-011**: While sending, the button MUST be disabled and show a spinner
  and "Procesando...", and a second submission MUST be impossible.
- **FR-012**: After an accepted submission, the system MUST take the visitor
  to `/libro-de-reclamaciones/gracias`.
- **FR-013**: On a rejection, the system MUST show the message defined in
  Story 2 in an alert, reset the reCAPTCHA, restore the button text and keep
  the other data.
- **FR-014**: If the options cannot be loaded or are empty, the page MUST
  keep the title and intro text and replace the form with an explicit error
  and a retry that re-requests them from the server (Story 3).
- **FR-015**: `/libro-de-reclamaciones/gracias` MUST be a standalone page (no
  header, footer or WhatsApp widget), reachable without a submission, with
  the fixed texts, illustration and "Regresar a inicio" link of Story 1.
- **FR-016**: Below the complaints section the WhatsApp community banner
  MUST be shown, reusing the existing one.
- **FR-017**: `/libro-de-reclamaciones` MUST declare title, description, its
  own canonical and Open Graph, and `ContactPage` structured data with its
  real URL, and MUST be in the sitemap. `/libro-de-reclamaciones/gracias`
  MUST be non-indexable and outside the sitemap.
- **FR-018**: Visible sizes, colors, fonts and spacing MUST match production
  (`/libro-de-reclamaciones` and `/libro-de-reclamaciones/gracias`) at 1440,
  1024, 768 and 375px.
- **FR-019**: What this page shares with "Contacto" and "Quiero vender"
  (outlined fields, reCAPTCHA error line, standalone thank-you header,
  document types) MUST be shared without changing those pages' behavior or
  appearance.

### Key Entities

- **Complaint option**: identifier and name from the backend ("Reclamo",
  "Queja").
- **Document type**: identifier and name; fixed list of 4.
- **Complaint**: user code, complaint option, names, last names, document
  type and number, phone, email, optional RUC and business name, department,
  province, district, comment and the reCAPTCHA token.
- **Submission result**: accepted, or rejected with a message to show
  (validation or general).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A visitor completes and sends the form in under 3 minutes.
- **SC-002**: 100% of attempts to send the empty form show the 13 messages
  with production's exact text and take the visitor to the first invalid
  field, without sending anything.
- **SC-003**: 0 real complaints are filed during development and testing.
- **SC-004**: No double click or retry during an in-flight submission
  produces a second complaint.
- **SC-005**: Side by side with production at 1440, 1024, 768 and 375px,
  every block of both pages differs by 4px or less.
- **SC-006**: 100% of rejected submissions show an understandable message and
  keep the data typed.
- **SC-007**: When the options are unavailable, 100% of visits still show
  the intro text with the mailbox and a retry, never an unusable form.
- **SC-008**: After the shared pieces are promoted, "Contacto" and "Quiero
  vender" keep 100% of their automated checks green and their pages
  unchanged (≤1px against the pre-refactor measurements).

## Assumptions

- The page is public; no session is needed (as in Angular). The submission
  carries no session credentials.
- Endpoints are Angular's: `GET /complaint-book/option/` and
  `POST /complaint-book/`, with the payload keys that Angular sends
  (`form.getRawValue()`), observed in the code on 2026-09-24. The backend
  does not publish field types or lengths (`OPTIONS` has no `actions`).
- Phone and RUC are sent as digit strings; Angular sends numbers from
  `type="number"` inputs. The backend is Django REST Framework, whose
  character and integer fields both accept digit strings.
- A validation rejection (400) is a `{ field: [messages] }` object, as in
  "Contacto" and "Quiero vender". Not verified with a real submission.
- The reCAPTCHA token is handed to the backend, which is assumed to verify it
  (same open question with backend as `005`/`006`).
- Alerts use the site's notification system (toasts), not Angular's
  snackbar.
- The thank-you texts are fixed in Angular (no CMS) and stay fixed.
- **Out of scope** (business/legal follow-up): the fields and artifacts that
  Peru's regulation for virtual complaints books may require and production
  lacks (minor/guardian data, product vs service, amount claimed, sheet
  number, copy by email). This feature migrates production as it is.
