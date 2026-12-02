# Feature Specification: Auth — login, session and logged-in header

**Feature Branch**: `014-auth-login`

**Created**: 2026-09-24

**Status**: Draft

**Input**: Migrate the Angular `AuthModule`
(`src/app/main/modules/front/auth`: login, forgot password, reset password
and their thank-you pages) to Next.js, add the session (httpOnly cookie) and
the logged-in state of the shared header (avatar, `alias | code`, balance,
dropdown with the account links and "Cerrar sesión"), with visual and
functional parity against production (`https://www.pasalaposta.com/auth/login`).

Behavior was taken from the Angular code and from production (survey of
2026-09-24, see research.md "Sources" and R11: the logged-in header was
measured with a client-side fake session because the API requires a solved
reCAPTCHA to log in).

## Clarifications

### Session 2026-09-24 (delegated decisions)

The user delegated every decision; they are recorded here and are final.

- Inherited: parity against production; Spanish routes, English
  identifiers; the browser never calls `api.pasalaposta.com` (the server
  does); no route-level loading screen; outside production every auth call
  goes to a deterministic mock backend (`AUTH_API_MODE=live` only in
  production); analytics only via GTM (not wired, nothing added here).
- Route of the login → `/auth/login`, production's (not `/ingresar`, which
  production does not have). `/ingresar` and `/auth` redirect to it (R1).
- Forgot/reset password in scope? → Yes: same Angular module (R2).
- Where does the session live? → An httpOnly cookie with the API token set
  by a Server Action; the header reads a token-free view from a Route
  Handler; pages stay static (R3).
- Should a logged-in visitor see the login page? → No: constitution V
  requires the inverted guard; `/auth/login`, `/auth/forgot-password` and
  `/auth/reset-password` redirect to `/` (Angular's unused `NoAuthGuard`
  targets `/admin/perfil`, not migrated yet).
- Where to go after login? → The previous in-app page, `/` when none (R6).
- Dropdown targets → production's `/admin/*` paths; the pages are not
  migrated (404 until then).
- Profile-required modal after login → out of scope (it submits profile
  data; admin/profile module).
- Mobile hamburger menu → production shows no session items inside it; the
  logged-in state on mobile is the header's right block (R9).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Log in (Priority: P1)

A visitor opens `/auth/login` (from the header's "Ingresar"), types their
pseudonym or email and password, solves the reCAPTCHA and presses "Iniciar
sesión". They return to the page they came from, now logged in.

**Why this priority**: every bidding, balance and account feature needs a
session.

**Independent Test**: with the mock backend, log in from `/quienes-somos`
and check the redirect back and the header's user block.

**Acceptance Scenarios**:

1. **Given** the login page, **When** a field is empty or the reCAPTCHA is
   unsolved, **Then** "Iniciar sesión" is disabled.
2. **Given** valid input, **When** submitting, **Then** the button reads
   "Procesando...", a mask covers the form, and on success the visitor lands
   on the previous page (or `/`).
3. **Given** wrong credentials, **When** submitting, **Then** a toast shows
   the backend's first message, the data stays and the reCAPTCHA resets.
4. **Given** a server/network failure, **Then** the toast says "Error al
   procesar datos".
5. **Given** a touched empty field, **Then** it turns red without a message;
   an expired reCAPTCHA shows "(*) Campo requerido.".

### User Story 2 - Logged-in header and account menu (Priority: P1)

A logged-in visitor sees, instead of "Ingresar" and "¡Regístrate ya!", their
avatar, "<alias> | <user id>", "Saldo USD <balance>" and a round chevron;
clicking opens a card with Mi perfil, Mis estado de cuenta, Recargar saldo,
Recuperar saldo, Facturación, Mis subastas, Mis favoritos and a blue
"Cerrar sesión" pill.

**Independent Test**: log in with the mock and inspect the header on every
public page at 1440 and 375px, open the dropdown.

**Acceptance Scenarios**:

1. **Given** a session, **When** any public page loads, **Then** the guest
   buttons never flash and the user block shows with the live balance.
2. **Given** the dropdown, **Then** every link points to production's path
   and Escape / outside click closes it.
3. **Given** a balance of 0, **Then** a blue tooltip "No tienes saldo.
   Recarga aquí." shows under the block until dismissed (remembered).
4. **Given** the API rejects the token (401/403), **Then** the session is
   cleared and the guest buttons return.
5. **Given** mobile widths, **Then** the same block replaces the guest
   buttons in the top row (no "¡Regístrate ya!").

### User Story 3 - Log out (Priority: P1)

**Acceptance Scenarios**:

1. **Given** the open dropdown, **When** "Cerrar sesión" is pressed,
   **Then** the API logout is called (live mode), the session cookies are
   deleted, the header returns to the guest state and the visitor lands on
   `/`, even if the API call fails.

### User Story 4 - Recover the password (Priority: P2)

**Acceptance Scenarios**:

1. **Given** `/auth/forgot-password`, **When** a valid email is sent,
   **Then** the visitor lands on `/auth/forgot-password/gracias` (also when
   the API answers 400 about the email: no account enumeration).
2. **Given** an invalid email, **Then** "(*) No es un correo válido"; empty →
   "(*) Campo requerido"; "Enviar" stays disabled.
3. **Given** `/auth/reset-password?token=…`, **When** two equal passwords
   of 6–10 characters are saved, **Then** the visitor lands on
   `/auth/reset-password/gracias`; production's messages otherwise.

### User Story 5 - Guest-only pages (Priority: P3)

1. **Given** a session, **When** opening `/auth/login`,
   `/auth/forgot-password` or `/auth/reset-password`, **Then** the visitor
   is redirected to `/`.

### Edge Cases

- Tampered or unreadable session cookie → treated as guest (and cleared).
- Balance request fails for another reason → the block shows "Saldo USD 0"
  and no tooltip (Angular keeps the login snapshot's 0).
- Avatar missing → `/images/avatars/6.png`.
- Numeric strings from the API (`"1234.50"`) are formatted as numbers.
- Stale hint cookie without a session → skeleton, then guest buttons.
- `/auth/reset-password` without `?token` → the button never enables.
- Double submit is ignored while a request is in flight.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `/auth/login` MUST render production's standalone split layout
  and form (fields, hint, reCAPTCHA, links, disabled rules, mask).
- **FR-002**: Login MUST be a Server Action that re-validates input and calls
  `POST /auth/` (live) or the mock, and on success MUST set the httpOnly
  session cookie; the token MUST never reach client JS.
- **FR-003**: Login failures MUST show the first 400 message or "Error al
  procesar datos" in a toast and reset the reCAPTCHA.
- **FR-004**: After login the visitor MUST return to the previous in-app
  page (safe same-origin path), else `/`.
- **FR-005**: The header MUST show the guest buttons without a session and
  the user block (avatar, `alias | code`, "Saldo USD n", chevron) with one,
  on every public page, without making those pages dynamic.
- **FR-006**: The dropdown MUST list the seven items with production's copy
  and paths plus "Cerrar sesión".
- **FR-007**: The balance MUST be fetched on the server per request, never
  cached; a 401/403 MUST invalidate the session.
- **FR-008**: The zero-balance tooltip MUST follow production (copy, link,
  dismissal remembered).
- **FR-009**: Logout MUST call `GET /auth/logout/` in live mode, delete the
  cookies regardless, reset the header and navigate to `/`.
- **FR-010**: `/auth/forgot-password`, `/auth/reset-password` and both
  thank-you pages MUST follow production (fields, messages, payloads,
  navigation).
- **FR-011**: `proxy.ts` MUST redirect a visitor with a session away from
  the three auth forms to `/`.
- **FR-012**: `/ingresar`, `/auth` and `/auth/<unknown>` MUST redirect to
  `/auth/login`; the header "Ingresar" MUST link `/auth/login`.
- **FR-013**: Outside `AUTH_API_MODE=live` no auth request MUST reach the
  real API.
- **FR-014**: Each page MUST export metadata (title as production; the
  forms with description, canonical and Open Graph; reset and thank-you
  pages `noindex`).
- **FR-015**: Existing pages and the register form MUST keep working
  unchanged after the password field moves to `shared/`.

### Key Entities

- **Session** (cookie): token + `alias`, `code`, `avatar`.
- **SessionView** (Route Handler answer): guest, or user + balance.
- **Credentials**: identifier, password, reCAPTCHA token.

## Success Criteria *(mandatory)*

- **SC-001**: Login, forgot and reset pages match production within 4px at
  1440/1024/768/375 (boxes of logo, title, subtitle, fields, reCAPTCHA,
  button, links).
- **SC-002**: The logged-in header block and the open dropdown match
  production within 4px at the four widths.
- **SC-003**: Unit coverage ≥ 80 % (target 100 %) for `features/auth`,
  `core/auth` and the changed layout files; E2E for the flows green.
- **SC-004**: `next build` keeps every previously static/ISR route static;
  only `/auth/reset-password` (search params) and the Route Handler are
  dynamic.
- **SC-005**: No request from the browser to `api.pasalaposta.com`; no
  token in any response body or readable cookie.
- **SC-006**: Lighthouse (mobile, local) for `/auth/login` recorded.

## Assumptions

- The login response is Angular's: `access_token`, `user_alias`,
  `user_code`, `avatar` (+ unused fields); balance `{ available }`.
- Bad-credential copy and the token lifetime could not be observed (R11).
