# Feature Specification: Mi perfil (private account profile page)

**Feature Branch**: `021-admin-perfil` (no git branch is created; the directory name is the identifier)

**Created**: 2026-09-25

**Status**: Draft

**Input**: Migrate the private "Mi perfil" page (`/admin/perfil`) of the legacy Angular app. Signed-in bidders see their name and avatar, edit their personal data, change their password and pick a new avatar. Guests are sent to the login and come back afterwards. Only this page and the minimal admin shell around it are in scope; the other `/admin/*` pages stay unmigrated. Behaviour, fields, validations, endpoints and copy were taken from the legacy code and from GET-only production checks of 2026-09-25 (see `specs/_source-maps/admin-profile.md`, cited as "map §n").

## Clarifications

### Session 2026-09-25

No human was available; each question was answered with "faithful parity with the legacy behaviour" where the legacy is clear, and with the safest option otherwise.

- Q: How strict are the phone, RUC and document fields (the legacy used `type=number`, required only)? → A: Parity: phone and RUC are required and accept digits only (non-digits are stripped as typed, so `e`, `.`, `-` cannot get in); no length rule is added (register's 9/11-digit rules are NOT applied, so existing accounts with other lengths can still save); the document type and number are read-only. The backend stays the final barrier (its 400 message is shown). FR-009.
- Q: What happens when the occupation catalog (or the profile) cannot be loaded? → A: The page shows an error message with a retry action instead of the forms; the legacy fallback list (ids the backend does not know, which would corrupt data) is not ported. Safest option. Edge Cases.
- Q: Are the avatars fetched when the dialog opens (legacy, with an artificial 500 ms delay and skeleton tiles) or with the page? → A: Prefetched on the server with the page (public catalog, cached one hour), so the dialog opens instantly; the artificial delay and skeleton tiles are dropped; if the list is empty or failed the dialog shows a short error. Deliberate delta, no user-visible loss. FR-015.

> **Changed 2026-11-25** (owner): the avatars are no longer prefetched with the page. The dialog requests `GET /avatars/` (uncached) each time it opens, with eight skeleton tiles while it loads and a retry on error or empty. The answer above describes the earlier decision. See Change log.
- Q: Are the password fields cleared after a successful change, and which copy do failures use (the legacy kept the values and showed "Error al activar cuenta.")? → A: Cleared after success (safest: no secrets left on screen); non-400 failures use the site's shared "Error al procesar datos" instead of the legacy's copy-paste message; a 400 shows the backend's first message as in the legacy. FR-012, FR-014.
- Q: How are the tab, the `returnUrl` and the session refresh handled? → A: Tab in the URL fragment as the legacy (`#datos`, `#contrasenia`; anything else is the first tab; back button switches tabs; tabs are `role="tab"` for accessibility, a deliberate improvement). `returnUrl` accepted only if it is a same-origin path (starts with a single `/`, not `//`, not `/\`, no control characters, not `/auth...`); otherwise the previous-page fallback of 014 applies. The header avatar is refreshed by updating the cached session view and by rewriting the httpOnly session cookie's avatar in the same Server Action. FR-003, FR-007, FR-015.

### Resolved while writing this spec (informed defaults)

- Mock reserved values (never a real account): sign in as `postor@...`-style identifiers already supported by 014 gives a natural person; `empresa@pasalaposta.test` gives a company (occupation "Otro" with free text); saving a last name equal to `Rechazo` gives a 400 field message; a first name equal to `Error` gives a 500; a current password equal to `incorrecta` gives a 400 message; `error-servidor` gives a 500. State is per token in server memory so parallel E2E users (`postor-<suffix>@pasalaposta.test`) do not collide.
- The snackbar (100 s, "OK"/"Error" action) becomes the site's toast; a save shows a loading state on the button and a full-form mask, as the legacy.
- Unknown `/admin/*` sub-paths of the profile (legacy `'**' → 'editar'` loop) are not ported: they show the not-found page.
- The document types select is populated from the profile's own `document_types`; if the list is missing the current value is shown as the only option.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See and edit my personal data (Priority: P1)

A signed-in visitor opens "Mi perfil" from the account menu. They see a card with their avatar, "Bienvenido" and their full name, and, beside it, the tab "Datos personales" with their data prefilled: names, surnames, document type and number (read-only), birth date, phone, email and occupation; a natural person sees only that block, a company also sees "Información de la empresa" (business name, RUC, address). They change what they want and press "Guardar datos".

**Why this priority**: it is the core purpose of the page and the reason the menu link exists.

**Independent Test**: sign in with the mock backend, open `/admin/perfil`, change the first name, save; the card's name and a success message reflect it, and a reload shows the new value.

**Acceptance Scenarios**:

1. **Given** a signed-in natural person, **When** they open `/admin/perfil`, **Then** they see the card and the tab "Datos personales" with all fields prefilled, document type and number disabled, and no company block.
2. **Given** a signed-in company, **When** the page loads, **Then** the "Información de la empresa" block appears with its three fields prefilled and required.
3. **Given** valid changes, **When** they press "Guardar datos", **Then** the button shows "Procesando..." and is disabled, the data is sent, a "Datos actualizados" message appears, the card shows the new name and the button reads "Guardar cambios".
4. **Given** the form is invalid (a required field empty, malformed birth date or email), **When** the visitor looks at the button, **Then** it is disabled; touched invalid fields turn red and show production's messages where production shows one.
5. **Given** a birth date typed as `DD/MM/YYYY` (mask `00/00/0000`), **When** it is not a real calendar date, **Then** "(*) Formato no válido (DD/MM/YYYY)." is shown once the field is touched; empty shows "(*) Campo requerido.". No minimum-age rule applies here.
6. **Given** the occupation "Otro", **When** it is selected (or the stored occupation is free text), **Then** "Especifica tu ocupación" appears, is required and is sent; choosing another occupation hides and clears it.
7. **Given** the backend rejects the data with a field message (400), **When** the visitor saves, **Then** that first message is shown and the data stays; any other failure shows a generic "Error al procesar datos" message.

---

### User Story 2 - Guests are sent to the login and come back (Priority: P1)

A visitor without a session who opens `/admin/perfil` (or any `/admin/*` link) is redirected to `/auth/login` carrying the page they wanted. After a successful login they land on that page.

**Why this priority**: the page is private; without the guard nothing else is safe to ship. The legacy guard was broken (guests ended on the home page), so this is also a fix.

**Independent Test**: with no cookies, open `/admin/perfil#contrasenia`; the URL becomes `/auth/login?returnUrl=%2Fadmin%2Fperfil`; log in; the page `/admin/perfil` opens.

**Acceptance Scenarios**:

1. **Given** no session, **When** opening `/admin/perfil`, **Then** the visitor is redirected to `/auth/login?returnUrl=%2Fadmin%2Fperfil` before any private data is rendered.
2. **Given** that login page, **When** the visitor logs in, **Then** they are taken to the `returnUrl` path instead of the previous-page fallback.
3. **Given** an unsafe `returnUrl` (another origin, protocol-relative, backslash, an `/auth/*` page, control characters), **When** login succeeds, **Then** it is ignored and the existing behaviour applies (previous page, otherwise home).
4. **Given** a session cookie the API no longer accepts (401/403), **When** the page loads, **Then** the session is cleared and the visitor goes to the login with the same `returnUrl`.
5. **Given** the page is prerendered or crawled, **Then** it carries a `noindex` directive, is not in the sitemap and `/admin` stays disallowed in robots.

---

### User Story 3 - Change my password (Priority: P2)

On the tab "Usuario y contraseña" the visitor sees their user code and alias (read-only), types the current and a new password (6 to 32 characters, with an eye toggle and an `n / 32` counter) and presses "Guardar cambios".

**Why this priority**: a common account task, second in value to editing data.

**Independent Test**: in mock mode, change the password with the right current one and see the success message; with the reserved wrong current one see the backend's message.

**Acceptance Scenarios**:

1. **Given** the tab, **When** it opens, **Then** user code and alias are prefilled and disabled, both password fields are empty and the button is disabled.
2. **Given** a current password and a new one of 6 to 32 characters, **When** saved, **Then** a success message shows and the password fields are cleared.
3. **Given** the backend rejects it (400), **Then** its first message is shown; other failures show "Error al procesar datos".
4. **Given** the eye icon is pressed, **Then** that password is shown or hidden.

---

### User Story 4 - Change my avatar (Priority: P2)

"Cambiar avatar" opens a dialog titled "Avatars" with a grid of avatars. Picking one closes the dialog, shows it at once on the card and saves it; the header's user menu shows the new avatar too.

**Why this priority**: personalisation, self-contained.

**Independent Test**: open the dialog, pick the third avatar; the card and the header show it, and it survives a reload.

**Acceptance Scenarios**:

1. **Given** the card, **When** "Cambiar avatar" is pressed, **Then** a dialog lists the available avatars (2 per row on mobile, 3 from 768px) and can be closed with its X, the Escape key or the backdrop.
2. **Given** an avatar is picked, **Then** the dialog closes, the card and the header show it immediately and the choice is saved.
3. **Given** saving fails, **Then** the previous avatar is restored and an error message is shown (the legacy failed silently).
4. **Given** the avatar list cannot be loaded, **Then** the dialog shows a short error instead of an empty grid.

---

### User Story 5 - Tabs, deep links and layout (Priority: P3)

The two tabs are addressable: `#datos` and `#contrasenia`. Opening a URL with the fragment opens that tab; clicking a tab updates the fragment; the browser's back button moves between tabs. The layout follows production: card at the left (227px) and content at the right from 992px, stacked below; header, footer and the community banner as on other pages.

**Why this priority**: polish and parity.

**Acceptance Scenarios**:

1. **Given** `/admin/perfil#contrasenia`, **Then** the tab "Usuario y contraseña" is active.
2. **Given** either tab, **When** the other is clicked, **Then** the fragment changes and only that form is shown.
3. **Given** the viewport widths 1440, 1024, 768 and 375, **Then** the page matches the legacy geometry recorded in the source map.

### Edge Cases

- The profile or the occupation catalog cannot be read: an error message with a retry action replaces the forms (the header and footer stay); nothing is guessed. The legacy fallback occupation list (ids the backend does not have) is not ported.
- Slow load: a skeleton of the card, tabs and form is shown.
- `occupation` arrives as an id, a name or free text: resolved in the legacy order (free text field first, then id, then name, otherwise "Otro" with the raw text).
- The birth date arrives in an unexpected format: the field is left empty and required instead of breaking.
- Double submit while a save is in flight is ignored.
- A stale `#fragment` (any value other than `#contrasenia`) shows the first tab.
- An unmigrated `/admin/*` link (e.g. `/admin/recargar-saldo`) for a signed-in visitor still shows the site's not-found page; for a guest it redirects to login first.
- Switching tabs discards the unsaved values of the other tab (as the legacy).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `/admin/perfil` MUST render for a signed-in visitor inside the shared site shell (header, footer, WhatsApp widget) followed by the community banner, with the card and the tabs described in the source map (§2).
- **FR-002**: Guests MUST be redirected to `/auth/login?returnUrl=<encoded path and query>` by an optimistic check before rendering, and the page itself MUST re-check the session on the server; the same guard MUST apply to every `/admin/*` path.
- **FR-003**: The login MUST honour a `returnUrl` only when it is a same-origin path that is not an `/auth/*` page, contains no control characters and is not protocol-relative or backslash-prefixed; otherwise the existing previous-page fallback applies.
- **FR-004**: An invalid session (401/403 from the profile API) MUST clear the session cookies and redirect to the login with the same `returnUrl` (constitution IV).
- **FR-005**: The page MUST be `noindex, nofollow`, MUST NOT appear in the sitemap and MUST keep `/admin` disallowed in robots. Title `Perfil | Pasa La Posta` and the site's default description.
- **FR-006**: The card MUST show the avatar (default avatar when missing), the link "Cambiar avatar", "Bienvenido" and the full name, and MUST show skeletons while loading.
- **FR-007**: Tabs "Datos personales" and "Usuario y contraseña" MUST be keyboard-operable tabs bound to the URL fragments `#datos` / `#contrasenia` (default first tab) and react to fragment changes.
- **FR-008**: The personal-data form MUST contain, in this order and grid: Nombres, Apellidos; Tipo de documento (disabled select), Nro. Documento (disabled); Fecha de nacimiento (mask, placeholder `dd/mm/yyyy`), Teléfono; Correo electrónico (typed in lowercase), Ocupación; Especifica tu ocupación (only for "Otro/Otros"). Titles and subtitles as in the source map.
- **FR-009**: Validation MUST match the legacy: names, phone (digits only), email (the shared email pattern) and occupation required; birth date required and a real `DD/MM/YYYY` date; occupation text required for "Otro/Otros"; company fields (RUC digits only, no length rule) required only for a company; no age rule; messages only where production shows them; submit disabled while invalid or sending.

> **Changed 2026-11-25** (owner): the phone MUST have exactly 9 digits, with the message `ERROR_PHONE_DIGITS` ("(*) Ingresa un teléfono válido de 9 dígitos."), and the input is capped at 9 digits (`PHONE_LENGTH`); an empty phone stays red without text. The document type and number stay read-only (disabled, not sent), so the document-number rules from register and want-to-sell do not apply here. This replaces the "no length rule" answer for the phone in the Clarifications and FR-009.
- **FR-010**: The occupations MUST come from the backend catalog (`GET /occupations/`) and the "Otro" rule MUST reuse the register form's normalised match (trim, lowercase, no accents, "otro"/"otros").
- **FR-011**: The save MUST send the legacy payload keys (names, disabled document type and number, birth date as `YYYY-MM-DD`, phone, numeric occupation, occupation text only for "Otro", email and company fields) to `POST /profile/info/`, server-side, with the session token; the browser MUST never see the token.
- **FR-012**: The button label MUST follow the legacy: "Guardar datos" initially, "Procesando..." while sending, "Guardar cambios" afterwards; success shows "Datos actualizados"; a 400 shows the first backend message; anything else shows "Error al procesar datos".
- **FR-013**: The account form MUST show user code and alias disabled, "Contraseña actual" and "Nueva contraseña" with lock, eye toggle, `maxlength` 32 and an `n / 32` counter; current required, new required and 6 to 32 characters; only red state, no message (as production).
- **FR-014**: The password save MUST send `{user_code, user_alias, old_password, new_password}` to `POST /profile/user/`, with the same feedback rules as FR-012, and MUST clear both password fields after a success.
- **FR-015**: The avatar dialog MUST list the backend avatars (`GET /avatars/`), close by X, Escape or backdrop, and picking one MUST update the card at once, save `{avatar: id}` to `POST /profile/info/`, update the header's avatar and the stored session's avatar, and roll back with an error message on failure.
- **FR-016**: All backend reads and writes MUST go through the server (Server Components/Actions, Route Handlers), typed, with explicit loading/empty/error/success states; no CORS, no token in the browser.
- **FR-017**: A `PROFILE_API_MODE` switch MUST decide between the real API (`live`, honoured only together with `AUTH_API_MODE=live`) and a deterministic stateful mock backend for every other value, so no test or preview ever touches a real account. The mock MUST offer a natural person, a company and reserved failure identifiers.
- **FR-018**: Layout MUST follow the source map (content max 888px, card 227px from 992px, section paddings 24px / 80px from 992px, 48px rhythm to the community banner), reusing the existing design tokens and the outlined field, select, password field, dialog, skeleton and banner components.
- **FR-019**: UI copy is Spanish and verbatim from the source map; identifiers, comments, tests and documentation are English.

### Key Entities

- **Profile**: the signed-in bidder's data: names, document type/number, birth date, phone, email, occupation (+ free text), person type (natural/company), company block, user code, alias, avatar, and the selectable document types.
- **Occupation / Avatar**: catalog items `{id, name}` and `{id, name, image}` read from the backend.
- **Session**: the existing httpOnly session (token + header fields); its avatar changes when the visitor picks a new one.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A guest opening any `/admin/*` URL reaches the login in one redirect and, after logging in, the requested page in one navigation, in 100% of the E2E runs.
- **SC-002**: A signed-in visitor can update their data, their password and their avatar, each in under 30 seconds from opening the page, and sees the result without reloading.
- **SC-003**: The page contains zero indexable signals (noindex present, absent from the sitemap) and never exposes the session token to the browser.
- **SC-004**: At 1440, 1024, 768 and 375 px the layout has no horizontal scroll and matches the legacy geometry (card width, content width, paddings, field grid) within 2 px.
- **SC-005**: Every validation message and label listed in the source map appears verbatim; no validation rule beyond the legacy's is introduced except the documented decisions.
- **SC-006**: All existing E2E suites keep passing; unit coverage of the new and changed files is at least 80%.

## Assumptions

- The authenticated payloads of `GET /profile/` and of the two POSTs could not be observed (no credentials, and none may be used); they are modelled from the legacy code and read leniently. A maintainer must compare one real response before enabling `PROFILE_API_MODE=live`.
- The site shell (header with the account menu that already links to "Mi perfil", footer, community banner) already exists and is reused unchanged apart from the header avatar refresh.
- The other admin pages are out of scope; their menu links stay as they are.
- The existing login ignores `?returnUrl=`; this feature amends it in a safe, minimal way (FR-003).
- Avatars are hosted outside the site's own domain and are rendered as plain remote images (no optimisation), as the header does.
- Snackbar timing and the "OK" action of the legacy are replaced by the site's toast component.

## Change log

- **2026-11-25** (owner): Default avatar replaced by the brand speech-bubble SVG in the profile fallback. Commit 0b8b3b9. Files: public/images/avatars/avatar.svg, features/profile/constants.ts.
- **2026-11-25** (owner): avatar dialog now requests `GET /avatars/` (uncached, `no-store`) every time it opens instead of prefetching on page load; eight skeleton tiles while loading, and a retry button on empty or error. Fluid square tiles in a grid of 2 columns (mobile), 3 from 768px and 4 from 1200px; the panel is 480px wide from 640px and 680px from 1200px. White panel background (`bg-popover` was undefined, so the panel was transparent); fixed header with a scrolling grid and the brand scrollbar; flat dark backdrop (black at 63%) with no blur, as production. Files: features/profile/components/avatar-dialog.tsx, features/profile/components/profile-workspace.tsx, features/profile/actions.ts, features/profile/client.ts, features/profile/server.ts, features/profile/types.ts, features/profile/constants.ts, features/profile/__tests__/avatar-dialog.test.tsx.
- **2026-11-25** (owner): Profile fallback avatar redesigned as an online-auction bidder: a smiling illustrated character in a lime sweater raising a white paddle numbered "1" on a brand-blue gradient (replaces the speech bubble). Files: public/images/avatars/avatar.svg.
- **2026-11-25** (owner): personal-data phone validated like register and want-to-sell: exactly 9 digits with `ERROR_PHONE_DIGITS`, input capped at 9 and `autoComplete="tel-national"`; empty stays red without text. Files: features/profile/schemas.ts, features/profile/components/personal-form.tsx, features/profile/__tests__/schemas.test.ts, specs/021-admin-perfil/spec.md.
- **2026-12-01** (owner): The profile page has a third tab, "Preferencias de subasta" (fragment `#preferencias`, after "Usuario y contraseña"), with its own form and its own "Guardar cambios" button (spec 046). The personal tab ("Datos personales") no longer shows, validates or sends the preferences, so "Guardar datos" is never blocked by the preferences minimum. Files: features/profile/components/preferences-form.tsx (new), features/profile/components/profile-workspace.tsx, features/profile/components/personal-form.tsx, features/profile/actions.ts, features/profile/constants.ts.
