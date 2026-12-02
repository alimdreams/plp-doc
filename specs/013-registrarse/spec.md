# Feature Specification: "Registrarse" (user registration) page

**Feature Branch**: `013-registrarse`

**Created**: 2026-09-24

**Status**: Draft

**Input**: Migrate the public user registration (routes `/registrarse`,
`/registrarse/paso/:step` and `/registrarse/gracias/:type`) from the Angular
module
`/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/app/main/modules/front/register`
to Next.js, with visual and functional parity against production
(`https://www.pasalaposta.com/registrarse`). A visitor creates a bidder
account (natural person, or company when "¿Eres una empresa?" is checked) in
a single-page form; afterwards a standalone thank-you page asks them to
activate the account from the welcome email.

Behavior was taken from the real Angular code and from production (survey of
2026-09-24):
- `index.component.{html,ts,scss}` (the single-page form), `index.model.ts`,
  `index.module.ts` (routes, reCAPTCHA settings), `index.service.ts`
  (endpoints), `thank/index.component.{html,ts}` and the shared
  `@core/components/thank-email` component, `register-guard.guard.ts`,
  `@core/utils/{date.validator,confirm-password,index}.ts`, the
  `appLowercase` directive and `app-routing.module.ts`.
- Production measured with Playwright at 1440, 1024, 768 and 375px (every
  non-GET request to the API aborted; only `GET /register-page/1/` and
  `GET /occupations/` were sent). `POST /users/` was **never** executed:
  the form was only submitted empty or partially filled (no reCAPTCHA), which
  Angular blocks client-side.

## Clarifications

### Session 2026-09-24 (delegated decisions)

The user delegated every decision; they are recorded here and are final.

- Inherited from previous features (apply to all):
  - Parity is measured against production.
  - The browser never calls `api.pasalaposta.com`; the server does.
  - Routes stay in Spanish; code identifiers and the feature folder are in
    English, named after the Angular module (`features/register`).
  - No route-level loading screen: the page arrives whole in the initial
    response (lesson of `007`).
  - Outside production, submissions go to a deterministic server-side mock
    backend (success; field rejection for `rechazo@pasalaposta.test`;
    general error for `error@pasalaposta.test`). Only the production deploy
    sends to the real API, through this page's own variable
    (`REGISTER_SUBMIT_MODE=live`). No test ever creates a real account.
- Is it a multi-step wizard? → No. The Angular module still declares two
  step components (`account`, `personal-information`) and a `RegisterGuard`
  for `paso/1..3`, but no route or template uses them: production renders one
  form, and `/registrarse/paso/:step` only redirects to `/registrarse`. The
  dead step components and the guard are **not** migrated (as `NoAccessGuard`
  in the constitution's decision log); the redirect is.
- What is the route `n`? → It does not exist in `app-routing.module.ts`.
  Production's `/n` falls into the wildcard route and lands on the home page.
  Nothing to migrate for this module.
- Is there a "registered user" guard? → No. Angular never redirects a
  logged-in visitor away from `/registrarse`, and the Next.js app has no
  session yet (`core/auth` does not exist). Nothing to migrate; recorded as a
  follow-up for the auth module.
- Where do the texts and lists come from? → Title, subtitle, document types
  and thank-you copy from `GET /register-page/1/`; occupations from
  `GET /occupations/`. Both requested by the site's server and refreshed at
  most every hour.
- What if either request fails (or returns no document types / no
  occupations)? → Improvement: production shows no form at all when the page
  content fails, and silently falls back to a local occupation list whose ids
  (1–5, 999999) do not match the backend's (id 1 is "Arquitecto" there), so it
  would register wrong occupations. Here the page keeps its title and, in
  place of the form, shows an explicit error with a "Reintentar" button. No
  hardcoded fallback list.
- Which fields show a message when invalid? → Exactly production's: birth
  date, phone, occupation, "Especifica tu ocupación", password, confirmation,
  RUC, reCAPTCHA and terms. Names, surnames, document type, document number,
  email, pseudonym, business name and address only turn red (border, label
  and the red icon), as in production.

> **Changed 2026-11-25** (owner): the document number now shows a message: its rule follows the selected document type (DNI 8 digits; carnet de extranjería 9–12 digits; pasaporte 6–12 uppercase alphanumeric characters; otro 4–20 alphanumeric characters), and its input is filtered as typed. See the change log.

- Phone with fewer than 9 digits → Fix: production prints two lines
  ("(*) Campo requerido." and "(*) Ingresa un teléfono válido de 9 dígitos.",
  the second one overlapping the next row) because a generic loop prints
  "Campo requerido" for every error. Here only the specific message shows.
- Impossible dates ("31/02/2000") → Fix: production says "(*) Debes ser
  mayor de 18 años." (its age check parses leniently); here the format
  message shows. Order: required → format → under age.
- Password visibility eye → As production: a toggle per password field; it
  is replaced by the red error icon while the field is invalid.
- Where does the visitor land after registering? → `/registrarse/gracias/1`
  (natural person) or `/registrarse/gracias/2` (company). `"1"` shows the
  `thanks1_*` copy and any other value the `thanks2_*` copy (fixing Angular's
  string/number comparison, as `005`). Today both copies are identical.
- Failure feedback → A toast with the backend's first field message for a
  400, otherwise "Error al procesar datos" (Angular's alert dialog, replaced
  by the project's `sonner` toast as in `006`/`011`). The data stays and the
  reCAPTCHA must be solved again.
- Meta Pixel `user-registration` event → The thank-you page fires
  `fbq('track', 'user-registration')` once on arrival when a Meta Pixel is
  present. The site does not load the pixel yet (global, out of scope), so
  today it is a no-op. Angular subscribed after the navigation ended, so it
  only fired on the *next* navigation — a bug not reproduced.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Register as a natural person (Priority: P1)

A visitor opens `/registrarse`, fills names, surnames, document, email,
birth date, phone, occupation, pseudonym and password (twice), solves the
reCAPTCHA, accepts the terms and presses "Registrarse". The account is
created and they land on the thank-you page that asks them to activate it.

**Why this priority**: it is the only way to become a bidder; without it the
auction site has no new users.

**Independent Test**: fill a valid natural-person form with the mock
backend and check the navigation to `/registrarse/gracias/1`.

**Acceptance Scenarios**:

1. **Given** the page loaded, **When** the visitor fills every required field
   validly, solves the reCAPTCHA, accepts the terms and submits, **Then**
   exactly one registration request is made with production's payload and
   the browser goes to `/registrarse/gracias/1`.
2. **Given** the email or pseudonym are typed with capitals, **When** typing,
   **Then** they are shown and sent in lowercase.
3. **Given** the birth date is typed as digits, **When** typing, **Then** it
   is masked as `DD/MM/YYYY` and sent as `YYYY-MM-DD`.
4. **Given** "Otro" is chosen as occupation, **When** the field
   "Especifica tu ocupación" appears, **Then** it is required and sent as
   `occupation_other`; with any other occupation it is hidden, cleared and
   not sent.
5. **Given** a submit is in flight, **When** the visitor clicks again,
   **Then** no second request is made (the button is disabled).

---

### User Story 2 - Register as a company (Priority: P1)

The visitor checks "¿Eres una empresa?", which reveals "Razón Social",
"RUC" (11 digits) and "Dirección" (full row from 768px). The account is
created as a legal entity (`person_type` 2) and they land on
`/registrarse/gracias/2`.

**Independent Test**: fill a valid company form and check the payload's
business fields and the `/registrarse/gracias/2` navigation.

**Acceptance Scenarios**:

1. **Given** the box is checked, **When** the business fields are empty,
   **Then** they block the submit (RUC shows "(*) Campo requerido.").
2. **Given** the RUC field, **When** letters are typed, **Then** only digits
   remain, at most 11; fewer than 11 shows "(*) El RUC debe tener 11 dígitos
   numéricos.".
3. **Given** the box is unchecked again, **Then** the business fields hide,
   are cleared and are not sent.

---

### User Story 3 - Validation and failures (Priority: P2)

**Acceptance Scenarios**:

1. **Given** an empty form, **When** submitting, **Then** production's seven
   messages show in DOM order (birth date, phone, occupation, password
   "(*) Campo requerido.", "(*) Confirmar contraseña.", "(*) Debes completar
   el captcha.", "(*) Debes aceptar los términos y condiciones."), the other
   required fields turn red, and the first invalid field (Nombres) gets the
   focus.
2. **Given** a birth date less than 18 years ago, **Then** "(*) Debes ser
   mayor de 18 años."; an incomplete or impossible date, "(*) Formato no
   válido (DD/MM/YYYY).".
3. **Given** a password shorter than 6, **Then** "La contraseña debe tener al
   menos 6 caracteres"; a different or too short confirmation, "Las
   contraseñas no coinciden."; each password field counts `n/32` below it and
   accepts at most 32 characters.
4. **Given** the backend rejects a field (400), **Then** a toast shows its
   first message, the data stays and the reCAPTCHA is reset; any other
   failure shows "Error al procesar datos".
5. **Given** the page content or the occupations cannot be loaded, **Then**
   the title stays and the form is replaced by an alert and "Reintentar".

---

### User Story 4 - Thank-you page and legacy step URLs (Priority: P3)

**Acceptance Scenarios**:

1. **Given** `/registrarse/gracias/1` or `/2`, **Then** a standalone page
   (no site header/footer) shows the dark logo, "Visítanos" with the socials
   (from 992px), the lime band, and a white card with the email
   illustration, the CMS title ("¡ACTIVA TU CUENTA!"), its rich-text
   description and "Regresar a inicio".
2. **Given** `/registrarse/paso/2` (any single segment), **Then** the
   visitor is redirected to `/registrarse`.

> **Changed 2026-11-27** (owner): the thank-you page `/registrarse/gracias/{type}` is redesigned as a modern layout in the Pasa la Posta colours: a soft lime wash instead of the solid band, a centred rounded card with a pulsing mail icon (replacing the envelope image), the CMS title and text, a numbered list of the next steps, a spam tip, and the actions "Iniciar sesión" and "Ir al inicio". Without CMS copy the card shows the error and keeps the actions. See the change log.

### Edge Cases

- Whitespace-only values count as empty (as in `005`/`006`/`011`).
- Phone: digits only, at most 9 (Angular's `onDigitsOnlyInput`).
- The document types come from the CMS (today DNI, Pasaporte, Carnet de
  extranjería, Otro), not from the fixed contact list ("Otros").
- Two occupations share the name "Docente" (ids 10 and 11): both are listed,
  as in production.
- The thank-you page can be opened directly (no guard, as production).
- A server-side re-validation rejects a tampered payload (generic error).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `/registrarse` MUST render, inside the public layout, the CMS
  title (h1) and subtitle, the form and the community banner, as production.
- **FR-002**: The form MUST have production's fields, labels and order:
  Nombres, Apellidos, Tipo de documento, Nro. Documento, Correo electrónico,
  Fecha de nacimiento, Teléfono, Ocupación, [Especifica tu ocupación],
  Seudónimo, Crea tu contraseña, Confirmar contraseña; the "¿Eres una
  empresa?" checkbox; [Razón Social, RUC, Dirección]; the reCAPTCHA; the
  terms checkbox with a link to `/terminos-y-condiciones` in a new tab; and
  the "Registrarse" button.
- **FR-003**: Validation rules and messages MUST match production (see
  Clarifications and research R6), showing a field's error once it is
  touched or after a submit attempt.
- **FR-004**: The birth date MUST be masked `DD/MM/YYYY`; the phone and RUC
  MUST keep digits only (9 / 11); email and pseudonym MUST be lowercased.
- **FR-005**: The password fields MUST have the lock icon, the visibility
  toggle (accessible name) and the `n/32` counter.
- **FR-006**: Submission MUST go through a server action that re-validates,
  builds production's `POST /users/` payload and calls the real API only
  when `REGISTER_SUBMIT_MODE=live`; otherwise the mock backend.
- **FR-007**: After success the browser MUST navigate to
  `/registrarse/gracias/{person_type}`; on failure the toast of US3.4.
- **FR-008**: The first invalid field MUST be scrolled into view and
  focused after a failed submit (reCAPTCHA scrolled into view when it is the
  only one missing).
- **FR-009**: Content and occupations MUST be fetched on the server with a
  one-hour revalidation and tags; the retry expires both tags.
- **FR-010**: `/registrarse/gracias/[type]` MUST be standalone and noindex.
- **FR-011**: `/registrarse/paso/:step` MUST redirect (temporary) to
  `/registrarse`.
- **FR-012**: `/registrarse` MUST export title "Registrarse | Pasa La Posta",
  production's description, canonical and Open Graph, JSON-LD `WebPage`, and
  be listed in the sitemap.
- **FR-013**: Shared pieces reused by a second consumer MUST move to
  `shared/` without changing the existing pages (checkbox box, invalid-only
  and prefix/suffix support in outlined fields, dark logo in the standalone
  header).

### Key Entities

- **RegisterContent**: title, subtitle, document types, thank-you copies
  (natural / legal).
- **Occupation**: `{ id, name }` from the backend.
- **Registration**: the form values; the payload sent to `POST /users/`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Visual parity with production at 1440/1024/768/375px for the
  empty form, the error state and the thank-you page (differences only those
  documented).
- **SC-002**: 100% of production's validation messages reproduced (except the
  two documented fixes).
- **SC-003**: Zero requests from the browser to `api.pasalaposta.com`; zero
  real accounts created by tests.
- **SC-004**: Unit coverage of `features/register` ≥ 80% (target 100%).
- **SC-005**: E2E flows (natural, company, validation, backend errors,
  thank-you, redirect) green.
- **SC-006**: Existing pages that share the promoted pieces keep their tests
  and E2E green.

## Assumptions

- The backend keeps `POST /users/` with Angular's payload; it sends the
  activation email.
- The Meta Pixel and a session-aware "already registered" redirect belong to
  later modules (global analytics, auth).

## Change log

- **2026-11-27** (dev): `RegisterThanks` now renders through the shared `ThanksCard` (`shared/components/thanks-card.tsx`), with the same output; the keyframe is renamed `thanks-pop` (`--animate-thanks-pop`). Files: `features/register/components/register-thanks.tsx`, `app/globals.css`.
- **2026-11-27** (owner): The thank-you page keeps the social links on mobile ("en mobile también se debe seguir mostrando las redes sociales"); below 992px only the "Visítanos" label hides to make room. New opt-in `socialsOnMobile` on `StandaloneHeader` (other standalone pages unchanged). Files: shared/components/standalone-header.tsx, features/register/components/register-thanks.tsx, and their tests.
- **2026-11-27** (owner): "rediseñar esta página /registrarse/gracias, crear diseño UX/UI nuevo pero respetando los colores de Pasa la Posta, dame un diseño más moderno". The thank-you page is redesigned: a white page with a soft lime gradient, a centred `rounded-3xl` card with a lime mail icon (pulsing ring, motion off under reduced motion), the CMS title and text, the three next steps in an ordered list ("Próximos pasos"), a spam tip, and the actions "Iniciar sesión" (`/auth/login`) and "Ir al inicio" (`/`). The header keeps the dark logo, now on white. The envelope image constant is removed; the asset `public/images/register/email.svg` is no longer referenced. The route is unchanged. Files: `features/register/components/register-thanks.tsx`, `features/register/constants.ts`, `features/register/__tests__/register-thanks.test.tsx` (new), `app/(standalone)/registrarse/gracias/[type]/__tests__/page.test.tsx`, `app/globals.css` (`register-pop` keyframe).
  Compact follow-up (owner, same day): "hay que reducir espacios porque todo debe encajar en el viewport", then "reduce espacio pero mantén el mismo tamaño de logo como antes y los íconos de redes color negro para que se vea mejor". At about 1280×700 the page fits without scrolling: the header keeps the default logo size (110px from 1200px); the "Visítanos" label and the social icons are black on this page only (`StandaloneHeader tone="dark"`, `SocialNetworks tone="dark"`; the default look is unchanged); the card is top-aligned (no vertical centring) with `pt-6` (`pt-8` from 768px) and `pb-8`, and is `max-w-[620px]` with a 56px icon, a smaller title, steps and tip. On short mobile screens scrolling is allowed. Files: `shared/components/standalone-header.tsx` and its test, `features/layout/components/social-networks.tsx` and `features/layout/__tests__/social-networks.test.tsx`, `app/(standalone)/registrarse/gracias/[type]/page.tsx` and its test, `features/register/components/register-thanks.tsx`, `features/register/__tests__/register-thanks.test.tsx`.
- **2026-11-25** (owner): the document rules moved to `shared/lib/document-rules.ts` (with their tests) and are shared with `/quiero-vender` (005). The register copy and messages are unchanged.
- **2026-11-25** (owner): document number validated per document type (matched by name): DNI 8 digits; carnet de extranjería 9–12 digits; pasaporte 6–12 uppercase alphanumeric; otro 4–20 alphanumeric; per-type input filter and visible messages; server action re-validates with the CMS types (falls back to required + max 20 if the CMS read fails). Files: `features/register/lib/document-rules.ts` (new), `features/register/schemas.ts`, `features/register/constants.ts`, `features/register/actions.ts`, `features/register/components/register-form.tsx`, `features/register/__tests__/` (document-rules, schemas, actions, register-form tests).
