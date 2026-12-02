# Feature Specification: Recuperar saldo (private balance refund request)

**Feature Branch**: `024-admin-recuperar-saldo` (no git branch is created; the directory name is the identifier)

**Created**: 2026-09-26

**Status**: Draft

**Input**: Migrate the private "Recuperar saldo" page of the legacy Angular app: `/admin/recuperar-saldo`. A signed-in bidder asks for the refund of the guarantee balance they hold to a bank account of their own: account type, account currency, bank, account number, interbank account number (CCI) and the amount in USD, confirms it in a dialog and gets a success message (or an error). It reuses the admin shell, the guest guard and the session handling built by `021-admin-perfil`, `022-admin-estado-cuenta-listado` and `023-admin-recargar-saldo`. Only this page is in scope; the other `/admin/*` pages stay unmigrated. Behaviour, copy, endpoint, quirks and risks were taken from the legacy code and GET-only production checks of 2026-09-26 (see `specs/_source-maps/admin-recover-balance.md`, cited as "map §n"); nothing was submitted, no credentials were used and no refund or withdrawal was requested.

## Clarifications

### Session 2026-09-26

Decisions taken while writing the spec (no human was available: faithful parity with the legacy where it is clear, the safest option where it is ambiguous or touches money). The clarify pass appends its own questions below.

- Route title: the legacy reuses `Recargar saldo | Pasa La Posta` (a copy-paste); this page uses `Recuperar saldo | Pasa La Posta` with the site's default description. FR-003.
- The migrated page validates on the server (the legacy validated nothing but `required`); see FR-008.

Clarify pass (five questions, self-answered):

- Q: Which format rules apply to the account number and the CCI, given that the legacy only required them? → A: Digits only after removing spaces and hyphens; account number 6-20 digits, CCI exactly 20 digits (Peruvian CCIs have 20). Safest for a payout: a typo in a bank number is the most likely way to misroute money, and the bounds are wide enough not to reject real accounts; a value the bank rejects afterwards is the backend's message. FR-007.
- Q: What limits apply to the amount? → A: A whole number of USD from 1 to 9,999,999,999 (the legacy mask's ten digits; `USD 0` passed the legacy `required` and is now invalid), plus a server pre-check against the available balance when it can be read; when the balance cannot be read the backend decides. Safest without inventing a business limit the legacy never had. FR-006, FR-008, US2-4.
- Q: What does the visitor read when a field is invalid, since the legacy showed only a red field and no text? → A: The red state is kept (parity) and a short message is added only where the migrated rules go beyond the legacy: "(*) Campo requerido." for an empty field (the site's existing required copy) and "(*) Formato no válido." for a malformed account number, CCI or amount; the first invalid field is focused. Safest for usability with the site's existing wording; no new tone of copy. FR-007.
- Q: Which message is shown when the pre-check refuses an amount above the available balance? → A: "El monto solicitado supera tu saldo disponible." (own copy, the only sentence not in the legacy besides the format message); when the backend refuses instead, its `message` is shown verbatim. Safest: a clear cause instead of the generic error. FR-008, FR-012.
- Q: Is the Soles option visible before a bank is chosen (legacy quirk) and does the button text recover after a success (legacy bug)? → A: Soles is hidden until BCP is chosen (a Soles request without BCP is never valid) and the button always returns to "Guardar cambios" after a success or an error. Faithful to the legacy's intent (map §3.1, §3.3) and safest for the money rule. FR-005, FR-011.

## Resolved while writing this spec (informed defaults)

- **Scope** (map §0, §1): one page, one form, no steps and no result page; feedback is a confirm dialog before and an alert dialog after. There are no aliases and no `**` child in the legacy, so there are no redirects to add (an unknown child is a not-found).
- **Shell** (map §1): header, footer and WhatsApp widget from the shared admin layout, and the community banner after the form, like the profile.
- **Hand-offs** (map §1): the only link into the page is the header user menu item "Recuperar saldo" (the account dropdown, at every width), already pointing to `/admin/recuperar-saldo`; the legacy statement has no link to it and the FAQ only names the option in text. Nothing else needs redirecting.
- **Fields** (map §2): tipo de cuenta, currency radio, banco (ten banks, hint), nro de cuenta, CCI and "Importe en USD"; copy verbatim, including the header "Recupera tu saldo" and the form title "Registrar Operación".
- **Bank and currency rule** (map §2, §3.1): only Banco de Crédito del Perú (BCP) offers "S/. (Soles)"; every other bank forces USD and hides the Soles option; the hint says "Cuentas en dólares y soles" for BCP and "Solo cuentas en dólares" for the rest.
- **Amount** (map §3.2): whole US dollars, formatted `USD 1,234` while typing, up to ten digits; the amount is always in USD, the currency radio only describes the destination account.
- **Feedback** (map §3.3): confirm dialog "¿Está seguro de enviar la información?", success dialog "Tu datos fueron enviados exitosamente" (verbatim, including its grammar) followed by a form reset, error toast "Error al procesar datos" or the message the backend gives for a business error.
- **Money is defensive**: the server re-validates every field, the bank travels as a choice and the server maps it to its name, a double press or a repeated identical request creates one request, and no account number, CCI or token is ever logged, stored or placed in a URL.
- **Mock**: outside production a deterministic in-memory backend, stateful per session token, answers success, validation error, server error and insufficient balance with no external call.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Request the refund of my balance (Priority: P1)

A signed-in visitor opens "Recuperar saldo" from the account menu, fills the form and asks for the refund: they choose the account type and the bank, type the account number, the CCI and the USD amount, press "Guardar cambios", confirm in the dialog and read the success message; the form is then empty and ready for another request.

**Why this priority**: it is the whole page.

**Independent Test**: with the mock backend, sign in, open `/admin/recuperar-saldo`, complete the form, confirm, see "Tu datos fueron enviados exitosamente" and an empty form.

**Acceptance Scenarios**:

1. **Given** a signed-in visitor, **When** the page opens, **Then** it shows the `h1` "Recupera tu saldo", the text "Consulta y restaura el saldo pendiente de manera rápida.", a divider, the form title "Registrar Operación" with its explanatory paragraph, the six controls (account type, currency, bank, account number, CCI, amount) all empty except the currency (USD), the button "Guardar cambios", and the community banner.
2. **Given** the form, **When** the visitor chooses BCP, **Then** the hint under the bank reads "Cuentas en dólares y soles" and the radio group offers "USD (Dólares)" and "S/. (Soles)"; **when** they choose any other bank, **Then** the hint reads "Solo cuentas en dólares", only "USD (Dólares)" is offered and the currency is USD (even if Soles had been chosen before); before any bank is chosen there is no hint and only USD is offered.
3. **Given** the amount field, **When** the visitor types digits, **Then** the field shows `USD ` followed by the number with thousands separators (`USD 1,234`), ignores every non-digit, drops anything after a decimal point (no decimals, no shifting) and stops at ten digits.
4. **Given** the form is incomplete or invalid, **When** the visitor presses "Guardar cambios", **Then** nothing is sent, no dialog opens, the first invalid field receives focus and the invalid fields show their red state with a message ("(*) Campo requerido." or "(*) Formato no válido.").
5. **Given** a valid form, **When** "Guardar cambios" is pressed, **Then** a dialog "Mensaje" asks "¿Está seguro de enviar la información?" (with a summary of the amount, bank and the last four digits of the account) with "Aceptar" and "Cancelar"; only those buttons close it; "Cancelar" changes nothing.
6. **Given** the dialog, **When** "Aceptar" is pressed, **Then** the fields are covered by a loading mask with "Procesando...", the button reads "Procesando..." and is disabled; on success a dialog "Mensaje" says "Tu datos fueron enviados exitosamente" with only "Aceptar", and when it is closed the form is reset to its initial state (empty fields, currency USD, button "Guardar cambios").
7. **Given** a viewport below 768px, **Then** the type and currency controls are stacked and the account number and CCI are stacked; from 768px they sit side by side.

---

### User Story 2 - Understand why a request failed (Priority: P1)

When the request cannot be completed, the visitor sees a message and can correct the data and try again, without losing what they typed.

**Why this priority**: refunds fail for business reasons (balance, bank data) and the visitor must know which.

**Independent Test**: with the mock, request an amount above the available balance, then a reserved invalid account, then a reserved failing account.

**Acceptance Scenarios**:

1. **Given** the backend refuses the request with a business message (for instance insufficient balance), **Then** the message is shown as a dismissible error toast, the mask disappears, the button returns to "Guardar cambios" and the typed data is kept.
2. **Given** the backend rejects a field (validation error), **Then** the first message it gives is shown the same way.
3. **Given** any other failure (server error, network, unreadable answer), **Then** the toast reads "Error al procesar datos" and the form stays editable.
4. **Given** the available balance is known and lower than the requested amount, **Then** the request is refused before reaching the backend with the message "El monto solicitado supera tu saldo disponible." and nothing is sent; **given** the balance cannot be read, **Then** the backend decides.
5. **Given** the toast text comes from the backend, **Then** it is rendered as plain text, limited in length, never as markup.

---

### User Story 3 - Guests and expired sessions (Priority: P1)

A visitor without a session opening the page is sent to `/auth/login` carrying the page they wanted and returns to it after logging in; a session the API rejects is cleared and follows the same route. This reuses the 021 guard unchanged.

**Why this priority**: the page is private and touches money.

**Independent Test**: with no cookies open `/admin/recuperar-saldo`; the URL becomes `/auth/login?returnUrl=%2Fadmin%2Frecuperar-saldo`.

**Acceptance Scenarios**:

1. **Given** no session, **When** opening the page, **Then** the visitor is redirected to `/auth/login?returnUrl=<encoded path>` before any private content renders.
2. **Given** a session the API rejects (a 403, or a 401 that is not a business message) when submitting, **Then** the session is cleared and the visitor goes to the login with the same `returnUrl` (through `/api/auth/expired`).
3. **Given** the page, **Then** it is `noindex, nofollow`, absent from the sitemap, titled `Recuperar saldo | Pasa La Posta` with the site's default description.

---

### User Story 4 - Safe money handling (Priority: P1)

The refund request moves money out: it must be validated on the server, sent once, and never leave sensitive data behind.

**Why this priority**: a wrong or duplicated refund is the worst failure of this page.

**Independent Test**: unit tests on the server action (invalid inputs, duplicates, unauthenticated, logs) and E2E with the mock.

**Acceptance Scenarios**:

1. **Given** the action receives an account type, currency, bank, account number, CCI or amount that breaks a rule (unknown bank, Soles with a bank other than BCP, non-digit account numbers, CCI not 20 digits, amount not a whole number of dollars between 1 and 9,999,999,999, non-string or non-numeric types), **Then** it refuses without calling the API.
2. **Given** a double click, two tabs or a quick repeat of "Aceptar", **Then** at most one request reaches the API for the in-flight one, and an identical request that succeeded in the last 30 seconds for the same session is answered with success without reaching the API again.
3. **Given** any code path, **Then** no account number, CCI or token is logged, stored in the browser, placed in a URL or echoed in an error.
4. **Given** live mode is not fully enabled (`RECOVER_API_MODE=live` together with `AUTH_API_MODE=live`), **Then** the mock answers and no external call is made.

### Edge Cases

- Account numbers and CCIs pasted with spaces or hyphens are accepted and cleaned; letters, other symbols, and lengths outside the bounds are refused with a red field.
- An amount typed with cents (`12.50`) keeps only the whole dollars (the field shows `USD 12.` and ignores what follows the point): the legacy dropped just the point and would have sent `1250`, a hundred times more (safest: cents are truncated, never shifted).
- The amount `USD 0`, an empty amount or one that only contains separators is invalid.
- A previously chosen Soles currency is reset to USD when the bank changes to a non-BCP bank.
- After a success, the button is restored to "Guardar cambios" (the legacy left it on "Procesando...").
- Pressing Enter in a field submits the same way as the button.
- The backend answers extra or missing keys: parsed leniently; any 2xx is a success.
- Navigating away while the request is in flight does not create a second request; reopening the page shows an empty form.
- Below 992px the button is right-aligned; the fixed 48px rhythm separates the header, divider, form and banner sections.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `/admin/recuperar-saldo` MUST render for a signed-in visitor inside the shared admin shell (header, footer, WhatsApp widget), with the structure and copy of map §2 and the community banner after the form.
- **FR-002**: Guests MUST be redirected to `/auth/login?returnUrl=<encoded path>` (the `/admin/*` guard), the page MUST re-check the session on the server, and a session the API rejects MUST be cleared and sent to the login with the same `returnUrl` (reusing `/api/auth/expired`; the submit action answers `unauthenticated` without touching cookies and the client navigates to that endpoint).
- **FR-003**: The page MUST be `noindex, nofollow`, absent from the sitemap, with title `Recuperar saldo | Pasa La Posta` and the site's default description, and MUST have a loading skeleton.
- **FR-004**: The page MUST show the `h1` "Recupera tu saldo", its subtitle, a divider, the form title "Registrar Operación" with its paragraph, and the fields in the order of map §2 (account type + currency, bank, account number + CCI, amount) with the geometry of the legacy (660px wrapper, 32/80px paddings, 24/48px divider margins, two columns from 768px) and 48px between the header, form and banner sections.
- **FR-005**: The account type select MUST offer "Ahorros" and "Cuenta Corriente"; the bank select MUST offer the ten banks of map §2 in that order; the bank hint MUST follow map §2; the currency radio MUST offer "USD (Dólares)" always and "S/. (Soles)" only when BCP is the selected bank, and choosing another bank MUST reset the currency to USD.
- **FR-006**: The amount field MUST be masked as `USD 1,234` (digits only, thousands separators, at most ten digits, no decimals) with the placeholder `USD` and the label "Importe en USD"; the numeric value sent is the digits.
- **FR-007**: The form MUST require all six fields; the account number and the CCI MUST accept only digits (spaces and hyphens are removed) with length bounds (account 6-20 digits, CCI exactly 20 digits); the amount MUST be a whole number from 1 to 9,999,999,999. Invalid fields MUST show the red state with "(*) Campo requerido." when empty and "(*) Formato no válido." when malformed (account number, CCI, amount); an invalid submit MUST send nothing, open nothing and focus the first invalid field; the submit button MUST NOT be disabled by validity (map §2), only while sending.
- **FR-008**: Submitting MUST be a Server Action that re-reads the session, re-validates every field (FR-007 plus: account type and currency in their sets, the bank an id of the list mapped to its name on the server, Soles only for BCP), pre-checks the amount against the available balance when it can be read, sends `POST /recover-balance/` with `{account_type, currency, bank, account_number, cci, amount}` (bank as name, amount as a digit string) using the Bearer token, and answers `{ok:true}`, `unauthenticated` (without clearing the cookies), a `message` failure (backend business or validation message) or an `unknown` failure. It MUST serialise concurrent identical requests of one session and answer success to an identical request that succeeded within the last 30 seconds without calling the API.
- **FR-009**: A 401 whose body carries a string `message` and no `detail` (the legacy business-error branch), and a 400 with `{field: [message]}`, MUST be reported as their message; any other 401 and every 403 MUST be treated as a rejected session; any other status, network failure or unreadable body MUST be the generic failure. Any 2xx is a success.
- **FR-010**: The confirm dialog MUST show the title "Mensaje", the question "¿Está seguro de enviar la información?" and a summary (amount, bank, account type and the last four digits of the account number), with "Aceptar" and "Cancelar"; it MUST NOT close by Esc or backdrop; only "Aceptar" sends the request; while sending, the fields MUST be covered by a mask with "Procesando..." and the button MUST read "Procesando..." and be disabled, and a second press MUST be ignored.
- **FR-011**: On success the visitor MUST see the dialog "Mensaje" with "Tu datos fueron enviados exitosamente" and only "Aceptar"; closing it MUST reset the form to its initial state (empty fields, currency USD) and restore the button text "Guardar cambios".
- **FR-012**: On failure the visitor MUST see an error toast with the backend message (plain text, at most 200 characters) or "Error al procesar datos", the mask MUST be removed, the typed data MUST be kept and the form editable.
- **FR-013**: A `RECOVER_API_MODE` switch MUST decide between the real API (`live`, honoured only together with `AUTH_API_MODE=live`) and a stateful per-token mock for every other value; the constitution's env table and `env.example` MUST document it.
- **FR-014**: The mock backend MUST be stateful per session token (it remembers the accepted requests and reduces the remaining balance), MUST answer 403 to unknown tokens, and MUST answer with no external call: success; a validation error for a reserved account number; a server error for another reserved account number; and the insufficient-balance business message (401 with `message`) when the amount exceeds the remaining balance.
- **FR-015**: No account number, CCI, session token or API body MAY be logged, stored in the browser (no storage, no cookie), put in a URL or echoed back beyond the last four digits in the confirm dialog; no secret MAY exist in client code or in the repository.
- **FR-016**: Layout MUST reuse the shared design tokens and components (`PageContainer`, `BannerCta`, `OutlinedField`/`OutlinedInput`/`OutlinedSelect`, `Dialog`, `Skeleton`, toasts) and the button style of the profile forms.
- **FR-017**: UI copy is Spanish and verbatim from the map; identifiers, comments, tests and documentation are English.
- **FR-018**: The existing hand-off (`USER_MENU` item "Recuperar saldo", the account dropdown at every width) MUST keep landing on `/admin/recuperar-saldo` and this MUST be covered by tests; no other page is migrated.

### Key Entities

- **Bank**: one of the ten selectable banks (`{id, name}`); only BCP (`id` 1) offers Soles.
- **RecoveryRequest**: the six values of the form as the visitor gave them (`accountType`, `currency`, `bankId`, `accountNumber`, `cci`, `amount`), validated on the server and sent as the legacy body.
- **RecoveryResult**: `ok`, `unauthenticated`, a `message` failure or `unknown`; never carries the request's sensitive fields.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A guest opening the page reaches the login in one redirect and, after logging in, the page, in 100% of the E2E runs.
- **SC-002**: With the mock, a visitor completes a request (fill, confirm, see the success) in under 60 seconds and the four simulated outcomes (success, validation error, server error, insufficient balance) each show the expected feedback.
- **SC-003**: No request is ever sent to the API with an invalid account type, currency, bank, account number, CCI or amount, and a double press or an identical repeat within 30 seconds reaches the API once.
- **SC-004**: The page is not indexable, no account data or token is present in a URL, a log line or browser storage, and no external request is made in mock mode.
- **SC-005**: At 1440, 1024, 768 and 375 px there is no horizontal scroll and the layout matches the legacy geometry (wrapper, paddings, columns, radio group, button alignment) within 2 px.
- **SC-006**: Every label and message listed in the map appears verbatim; the documented decisions are the only differences.
- **SC-007**: All existing E2E suites keep passing; unit coverage of the new and changed files is at least 80%.

## Assumptions

- The authenticated endpoint `POST /recover-balance/` could not be observed (no credentials may be used, nothing may be submitted): its request body comes from the legacy code and its success and error shapes are modelled (any 2xx is success; a 401 `{message}` is a business error; a 400 carries `{field: [message]}`) and read leniently. A maintainer must observe one real request in the QA environment before enabling `RECOVER_API_MODE=live`.
- The account holder must match the registered name (map §2 paragraph); the form does not collect or verify the holder: it is a back-office control, not solvable from the front.
- The amount is always USD; any conversion for a Soles account is a backend matter.
- The admin shell, guard, `/api/auth/expired`, session handling, shared form fields and the menu link already exist (021-023) and are reused unchanged.
- The other admin pages (facturación, mis subastas, favoritos) are out of scope; their links stay as they are.
- The duplicate window and the in-flight lock are in-memory, per server instance (best effort); the backend remains the authority.
