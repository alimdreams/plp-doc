# Feature Specification: Recargar saldo (private balance top-up flow)

**Feature Branch**: `023-admin-recargar-saldo` (no git branch is created; the directory name is the identifier)

**Created**: 2026-09-26

**Status**: Draft

**Input**: Migrate the private "Recargar saldo" flow of the legacy Angular app: `/admin/recargar-saldo` (notice modal, twelve USD packages, confirm dialog), `/admin/recargar-saldo/checkout` (Niubiz/Visanet card gateway), `/admin/recargar-saldo/gracias/[id]` and `/admin/recargar-saldo/error/[id]` (standalone result pages). A signed-in bidder picks a package, confirms it, pays with a card in the gateway's own window and lands on a result page that shows the order. It reuses the admin shell, the guest guard and the session handling built by `021-admin-perfil`/`022-admin-estado-cuenta-listado`. Only this flow is in scope; the other `/admin/*` pages stay unmigrated. Behaviour, copy, endpoints, gateway contract and risks were taken from the legacy code and GET-only production checks of 2026-09-26 (see `specs/_source-maps/admin-recharge-balance.md`, cited as "map §n"); nothing was submitted and no payment was made.

## Clarifications

### Session 2026-09-26

No human was available; each question was answered with "faithful parity with the legacy behaviour" where the legacy is clear and with the safest option otherwise (especially for anything touching money).

- Q: What if the API answers an order whose `total` differs from the amount the visitor confirmed? → A: The order is refused with "Error al procesar pago" and nothing is handed to the gateway (the legacy passed `total` on blindly). Safest: never charge an amount other than the confirmed one; if the real backend legitimately adds fees to `total` this shows up in the first QA run and the rule is relaxed then. FR-008, SC-003.
- Q: How is a double submit prevented beyond the disabled button? → A: A server-side in-flight lock per session token: concurrent identical order requests share one API call; a repeated request after it finished creates a new order (gateway sessions are single-use, so an abandoned one is harmless). The legacy only had the `loading` flag. No idempotency header is sent to the API (unknown contract). FR-008, US5-3.
- Q: Where do the order's gateway session and total travel from the form to the checkout? → A: In an httpOnly, `SameSite=Lax` cookie scoped to `/admin/recargar-saldo`, 20 minutes (the gateway's expiry), written by the order Server Action; the URL keeps only `?id=`. A legacy-style URL with `session`/`total` is ignored (their values are not trusted and they would leak in history). FR-008, FR-010.
- Q: Should the missing white background of the confirm dialog be fixed only in that dialog or in the shared `Dialog` for the whole app? → A: Only in the recharge confirm dialog: its surface gets an explicit white background (the shared `bg-popover` token is undefined in the theme, so the dialog rendered transparent over the blurred page); the shared `Dialog` and the theme are left untouched. FR-007, US1-4.
- Q: What does a "pending" gateway outcome show, and on which route? → A: A neutral "Pago en proceso" card ("Estamos confirmando tu pago. Tu saldo se actualizará apenas se confirme."), no success wording, with "Actualizar estado" (server re-read) and "Regresar"; it renders on both `gracias` and `error` routes, so neither ever redirects into a loop. Safest: the legacy had no such state and showing success or failure would be a claim about money. FR-015.
- Q: What happens in live mode when the gateway configuration is missing or invalid, or the script fails to load? → A: The checkout shows "No pudimos cargar la pasarela de pago. Inténtalo nuevamente." with a link back to the form; there is no silent fallback to the mock and no charge. FR-011, Edge Cases.
- Q: Does the legacy's skeleton-forever on a failed status read carry over? → A: No: 404 is the site's not-found page, any other failure an error with "Reintentar". FR-016.


## Resolved while writing this spec (informed defaults)

- **Flow membership** (map §1): the legacy module `up-balance` maps exactly four routes under `admin/recargar-saldo` (form, `checkout`, `gracias/:id`, `error/:id`), all behind the same guard, and no aliases. All four are migrated; there are no redirects to add (an unknown child is a not-found, as in the legacy app-level wildcard).
- **Shell**: form and checkout live in the `(admin)` group (header, footer, WhatsApp widget); thank and error are standalone (no header/footer), in the `(standalone)` group, with the logo and social links like the legacy `.billing-visa` chrome (map §4).
- **Notice modal** (map §2.1): the legal notice image about the 3.8% card surcharge opens on every visit of the form, closes only with its "X" (Esc and backdrop do nothing), exactly like the legacy.
- **Packages and money** (map §2.3, §8 R3): the twelve packages 52, 104, 208, 311, 415, 519, 623, 727, 830, 934, 1038 and 2076 (USD) are the only amounts the flow accepts; minimum 52, maximum 2076, single choice, no free amount. The amount already includes the 3.8% bank fee, as the legacy note says.
- **The gateway card window is never ours**: the card is typed only in the gateway's modal; this app renders no card field, never receives card data and never logs a card or a token.
- **Order hand-off** (map §8 R1/R2): the order's gateway session and total are not put in the URL; the server keeps them in a short-lived httpOnly cookie and the checkout URL carries only the order id. Anything the URL says is validated, never trusted.
- **Return pages verify the real outcome** (map §8 R6): a success URL for a failed payment shows the failure page and vice versa; an unreadable outcome is an error state, never a success.
- **Pending outcome** (map §8 R9): the legacy has none. This flow adds a neutral "processing" result that makes no claim about the balance.
- **Errors are visible**: the legacy used a native `alert('Error al procesar pago')` and endless skeletons on the result pages; here the order failure is an inline message (same copy) and a failed status read is an error state with a retry.
- **Mock**: outside production a deterministic in-memory gateway simulates approval, refusal, error and pending with no external call, stateful per session token.

- Q: How does the order action end a session the API rejects? → A: It answers `unauthenticated` without clearing cookies, and the client navigates to `/api/auth/expired?returnUrl=<here>` (the endpoint clears the session and goes to the login). If the action call itself fails because the session was already cleared under the page (the header checks it on load and the proxy then answers the action's POST with a login redirect), the client asks `/api/auth/session` and, if it says guest, takes the same route; any other failure is the inline "Error al procesar pago". Safest: no cookie mutation inside the action, no chance of a payment error message hiding an expired session. FR-002, FR-008, US4.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Choose an amount and confirm it (Priority: P1)

A signed-in visitor opens "Recargar saldo" from the account menu (or the balance tooltip, the no-credit dialog or the statement note). A notice about the card surcharge appears; after closing it they see the title, a help-video button and twelve package cards; choosing one updates "Total: USD n" and enables "Continuar"; a confirm dialog repeats the amount and, once accepted, the order is created and the visitor moves to the checkout.

**Why this priority**: it is the entry to every recharge and the only place where the amount is decided.

**Independent Test**: sign in with the mock backend, open `/admin/recargar-saldo`, close the notice, select USD 104, press Continuar, accept; the URL becomes `/admin/recargar-saldo/checkout?id=<order>`.

**Acceptance Scenarios**:

1. **Given** a signed-in visitor, **When** the form opens, **Then** the notice image is shown in a modal that only its close button dismisses, and behind it the `h1` "Recargar saldo", the text "Elige el monto de garantía que deseas recargar con tu tarjeta." and the button "Video de como recargar saldo" (new tab, `https://www.youtube.com/watch?v=G61ejOfDRhc`) are visible.
2. **Given** the form, **Then** twelve cards "USD 52" ... "USD 2076" are shown (1 column below 576px, 2 from 576px, 3 from 992px), none selected, "Total: USD 0" and "Continuar" disabled, followed by the note "Los valores de recarga de garantía incluyen el 3.8% de gastos bancarios por pago con tarjeta de crédito o débito.".
3. **Given** a card is chosen, **Then** only that card is highlighted (choosing another moves the highlight; a card cannot be unselected), "Total: USD 1,038" style formatting is used and "Continuar" is enabled.
4. **Given** a selection, **When** "Continuar" is pressed, **Then** a dialog "Mensaje" says "**USD n** Es el monto a recargar. ¿Estás seguro de continuar?" with "Aceptar" and "Cancelar"; only those two buttons close it; "Cancelar" changes nothing.
5. **Given** the dialog, **When** "Aceptar" is pressed, **Then** the package cards are covered by a loading mask, "Continuar" is disabled, and on success the visitor arrives at the checkout with the order id in the URL.
6. **Given** the order cannot be created (server error, rejected amount), **Then** the mask disappears and the message "Error al procesar pago" is shown inline; the visitor can try again.
7. **Given** a viewport below 576px, **Then** the total and "Continuar" sit in a fixed bottom bar.

---

### User Story 2 - Pay with a card in the gateway (Priority: P1)

After the confirmation the checkout page shows "Completar proceso de recarga de saldo", the accepted-terms line, the accepted-cards block and the gateway's payment window (opened automatically 3.5 seconds after its script loads). The visitor pays inside the gateway; this app never sees the card.

**Why this priority**: it is the money step.

**Independent Test**: with the mock gateway, the simulated payment window opens on the checkout page; choosing "Aprobado" and paying lands on the success page.

**Acceptance Scenarios**:

1. **Given** a valid order, **When** the checkout opens, **Then** it shows the `h1`, the checked and disabled checkbox "He leído y acepto los términos y condiciones." (link to `/terminos-y-condiciones` in a new tab), the gateway area and "ACEPTAMOS TODAS LAS TARJETAS DE CRÉDITO" with its sentence and the cards image.
2. **Given** live mode, **Then** the gateway script is loaded from the configured server-side URL with the legacy attributes (merchant logo, session token, channel `web`, merchant id, purchase number = order id, amount = order total, 20 minutes expiry, timeout URL `/`), inside a form whose action is the API's process endpoint for that order, and its start button is clicked 3500 ms after the script loads.
3. **Given** no valid order for the id in the URL (missing, tampered, expired, belongs to another order), **Then** the visitor is sent back to `/admin/recargar-saldo`.
4. **Given** mock mode, **Then** no request leaves the machine for the gateway: a local simulated payment window offers the outcomes approved, refused, error and pending and posts to a local endpoint that records the outcome and redirects to the matching result page.
5. **Given** the payment window is closed without paying, **Then** the visitor stays on the checkout with the button to open it again.

---

### User Story 3 - See the result of the payment (Priority: P1)

After the gateway, the visitor lands on a standalone page: "Transacción exitosa" with the order data, or "Transacción fallida" with the reason, or a neutral "Pago en proceso" when the gateway has not decided; each has "Regresar" to the form.

**Why this priority**: the visitor must know whether their money became balance.

**Independent Test**: with the mock, complete each of the four outcomes and check the page.

**Acceptance Scenarios**:

1. **Given** an approved payment, **When** `/admin/recargar-saldo/gracias/<id>` opens, **Then** it shows the title "Transacción exitosa", "¡Enhorabuena! Ya puedes verificar tu saldo y participar en nuestras subastas." and the rows Número del pedido, Fecha, Email, Monto, Tarjeta, Moneda, and the "Regresar" button to `/admin/recargar-saldo`.
2. **Given** a refused or failed payment, **When** `/admin/recargar-saldo/error/<id>` opens, **Then** it shows "Transacción fallida", "No hemos podido procesar tu pago por las siguientes razones:", the same rows (currency `USD`) plus "Motivo", and "Regresar".
3. **Given** the URL says success but the payment failed (or the reverse), **Then** the visitor is redirected to the page that matches the real outcome; the success title is never shown for a payment that did not succeed.
4. **Given** a payment still in process, **Then** either route shows "Pago en proceso" with a neutral text and a refresh action, never the success title.
5. **Given** an unknown order id (backend 404), **Then** the site's not-found page is shown; **given** an unreadable or failed status read, **Then** a short error with "Reintentar" is shown.
6. **Given** a masked card, **Then** it is shown as received; a value that looks like a full card number is masked to its last four digits.
7. **Given** the pages, **Then** they have the lime band, logo and "Visítanos" social links of the legacy, `noindex, nofollow`, and the box (572px from 768px) with dashed-border rows.

---

### User Story 4 - Guests and expired sessions (Priority: P1)

A visitor without a session opening any page of the flow is sent to `/auth/login` carrying the page they wanted and returns to it after logging in; a session the API rejects is cleared and follows the same route. This reuses the 021 guard unchanged.

**Why this priority**: the flow is private and touches money.

**Independent Test**: with no cookies open `/admin/recargar-saldo`; the URL becomes `/auth/login?returnUrl=%2Fadmin%2Frecargar-saldo`.

**Acceptance Scenarios**:

1. **Given** no session, **When** opening any of the four routes, **Then** the visitor is redirected to `/auth/login?returnUrl=<encoded path and query>` before any private data renders.
2. **Given** a session the API rejects (401/403) on a page read or on the order action, **Then** the session is cleared and the visitor goes to the login with the same `returnUrl` (through `/api/auth/expired` in both cases; the action answers `unauthenticated` and the client hands over to that endpoint).
3. **Given** the pages, **Then** all are `noindex, nofollow`, absent from the sitemap, title `Recargar saldo | Pasa La Posta` with the site's default description.

---

### User Story 5 - Safe payment handling (Priority: P1)

Money handling must be defensive: the amount is decided on the server from the fixed list, a double press creates one order, nothing sensitive reaches the URL or the logs, and the pages coming back from the gateway never trust their own address.

**Why this priority**: a wrong charge or a double charge is the worst failure of this product.

**Acceptance Scenarios**:

1. **Given** the order action receives an amount that is not one of the twelve packages (non-integer, zero, negative, huge, a string), **Then** it refuses without calling the API.
2. **Given** the API answers an order whose total differs from the confirmed amount, **Then** the order is refused ("Error al procesar pago") and nothing is sent to the gateway.
3. **Given** a double click, two tabs or a quick repeat on "Aceptar", **Then** at most one order is created for the in-flight request.
4. **Given** any code path, **Then** no card data, gateway session token or session token is logged.
5. **Given** live mode is not fully enabled (`RECHARGE_API_MODE=live` together with `AUTH_API_MODE=live` and the gateway configuration), **Then** the mock answers and no external call is made.

### Edge Cases

- The order id in the URL has an invalid shape: the visitor goes back to the form (checkout) or sees not-found (result pages).
- The order cookie expired (20 minutes) or belongs to another order: back to the form.
- The gateway script fails to load (network, blocked): the checkout shows "No pudimos cargar la pasarela de pago. Inténtalo nuevamente." with a link back to the form; nothing is charged.
- The configured gateway URL is not `https` on the gateway's domain: the checkout treats the gateway as unavailable.
- The API answers extra or missing keys: lenient parsing, missing fields show `--`, extra keys are ignored.
- A very old order status (page reload minutes later) keeps working: the result pages are read-only views.
- The visitor opens the checkout twice (two tabs): the gateway's single-use session refuses the second payment.
- `Fecha`, `Monto` and `Email` are printed as received; nothing is reformatted.
- Below 576px the fixed bottom bar must not cover the last package card (bottom padding compensates).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `/admin/recargar-saldo` and `/admin/recargar-saldo/checkout` MUST render for a signed-in visitor inside the shared admin shell; `/admin/recargar-saldo/gracias/[id]` and `/admin/recargar-saldo/error/[id]` MUST render standalone (no header, footer, WhatsApp widget), with the structure and copy of the source map (§2-§4).
- **FR-002**: Guests MUST be redirected to `/auth/login?returnUrl=<encoded path and query>` (the `/admin/*` guard), each page MUST re-check the session on the server, and a 401/403 MUST clear the session and redirect to login with the same `returnUrl` (reusing `/api/auth/expired`; the order action answers `unauthenticated` without touching the cookies and the client navigates to that endpoint).
- **FR-003**: All four pages MUST be `noindex, nofollow`, absent from the sitemap, with title `Recargar saldo | Pasa La Posta` and the site's default description; every page MUST have a `loading.tsx`-style skeleton where it reads data.
- **FR-004**: The form MUST show the `h1` "Recargar saldo", the intro text, the help-video button, a divider, the twelve package cards, the fee note, the total and "Continuar", followed by the community banner, with the geometry of map §2.
- **FR-005**: The notice modal MUST open on every visit of the form, dismiss only through its close button, and show the legal notice image with an accessible name.
- **FR-006**: Package selection MUST be single-choice, the total MUST equal the selected package, formatted with the es-PE thousands separator; "Continuar" MUST be disabled with no selection or while an order is being created.
- **FR-007**: "Continuar" MUST open the confirm dialog with the legacy copy; only "Aceptar" creates the order; the dialog surface MUST be opaque white (like the legacy Material dialog) so the text never sits directly on the blurred page; the dialog MUST NOT close by Esc or backdrop.
- **FR-008**: Creating the order MUST be a Server Action that re-reads the session, validates the amount (integer, one of the twelve packages, USD), calls `POST /billing/payment/` with `{amount}`, validates the response (`id` shape, `session` present, `total` numeric and equal to the amount) and stores `{id, session, total}` in an httpOnly, `SameSite=Lax`, path-scoped cookie that expires in 20 minutes; it MUST answer `{ok:true, orderId}`, `unauthenticated` (without clearing the cookies: Next would re-render the guarded page inside the action's response) or a generic failure and MUST serialise concurrent identical requests of one session.
- **FR-009**: On success the client MUST navigate to `/admin/recargar-saldo/checkout?id=<orderId>`; on failure it MUST show "Error al procesar pago" inline and re-enable the form.
- **FR-010**: The checkout MUST validate the id in the query against the order cookie on the server and redirect to `/admin/recargar-saldo` when it is missing, malformed, expired or different; it MUST never take the session token or the total from the URL.
- **FR-011**: In live mode the checkout MUST load the gateway script from server-only configuration (merchant id, script URL allow-listed to `https` and the gateway's domain), set the legacy `data-*` attributes exactly as map §3, place it in a form whose action is `{API}/billing/payment/{id}/process/`, and click the start button 3500 ms after the script's `load`; merchant logo MUST be served from this site.

> **Changed 2026-11-25** (owner): `data-merchantlogo` is this app's own `public/assets/images/logo-visa.png`: the server sends the path `GATEWAY_LOGO_PATH` (`/assets/images/logo-visa.png`) and the gateway loader resolves it against the current page origin (`new URL(path, window.location.origin)`), with no hard-coded domain. Not `/images/recharge/logo-visa.png`. See Change log.

- **FR-012**: In mock mode the checkout MUST render a local simulated payment window instead of the script (no external request), offering approved, refused, error and pending, and posting to a local endpoint that (a) only answers in mock mode, (b) requires the session, (c) validates the order id and (d) records the outcome and answers a 303 redirect to the matching result page.
- **FR-013**: The result pages MUST validate the `id` shape, read `GET /billing/payment/{id}/status/` with the Bearer token on the server (never cached), map it leniently to `{outcome, orderNumber, date, email, amount, card, currency, reason}` and render the outcome-appropriate page, redirecting when the route does not match the outcome.
- **FR-014**: The success page MUST show the rows Número del pedido, Fecha, Email, Monto, Tarjeta and Moneda; the failure page the same rows with currency `USD` and "Motivo"; missing values print `--`; the masked card is defensively masked to its last four digits if it looks like a full number.

> **Changed 2026-11-27** (owner): the result pages (`/admin/recargar-saldo/gracias/{id}` and `/error/{id}`) are redesigned like the approved thank-you pages, through the shared `ThanksShell` and `ThanksIcon` (`shared/components/thanks-card.tsx`). Each outcome has a status icon: success a lime check with the pulsing ring, failed a red cross, pending a blue clock (no ring; reduced motion respected). The title (h1) and text are unchanged. The rows become a receipt (a `<dl>` in a rounded box with dividers; the amount in bold; "Motivo" in red on failure; `--` when missing). Success shows "Regresar" and "Ver subastas" (`/subastas`); failed shows "Regresar"; pending keeps "Actualizar estado" and "Regresar" as pill buttons. The error state uses the red icon and keeps "Reintentar". The route logic is unchanged; the routes pass `SocialNetworks tone="dark"`.
- **FR-015**: The pending outcome MUST render "Pago en proceso" ("Estamos confirmando tu pago. Tu saldo se actualizará apenas se confirme.", "Actualizar estado" and "Regresar") on either route and MUST NOT display any success wording.
- **FR-016**: A 404 status MUST render the site's not-found page; any other failed read MUST render an error with "Reintentar".
- **FR-017**: A `RECHARGE_API_MODE` switch MUST decide between the real API (`live`, honoured only together with `AUTH_API_MODE=live`) and a stateful per-token mock for every other value; the constitution's env table and `env.example` MUST document it together with the server-only gateway variables (placeholders only).
- **FR-018**: The mock backend MUST be stateful per session token (orders by id), MUST simulate approval, refusal, error and pending, MUST answer 403 to unknown tokens, and MUST reserve one login (`recarga-error@pasalaposta.test`) whose order creation fails.
- **FR-019**: No card data, gateway session token or session token MAY be logged or placed in a URL; no secret MAY exist in client code or in the repository.
- **FR-020**: Layout MUST follow the source map (form section paddings 32/45, content 888px, checkout `min-height 80vh`, result box 572px, 48px rhythm between sections where sections stack), reusing design tokens and shared components (`PageContainer`, `StandaloneHeader`, `BannerCta`, `Dialog`, `Skeleton`).
- **FR-021**: UI copy is Spanish and verbatim from the source map; identifiers, comments, tests and documentation are English.
- **FR-022**: The existing hand-offs (`USER_MENU`, balance tooltip, no-credit dialog, statement note, FAQ) MUST keep landing on `/admin/recargar-saldo` and this MUST be covered by tests.

### Key Entities

- **Package**: one of the twelve USD amounts a visitor can buy (`{id, amount}`).
- **RechargeOrder**: `{id, session, total}` returned by the API on creation; only `id` is public, `session` and `total` live in the httpOnly order cookie.
- **PaymentStatus**: `{outcome: success | failed | pending, orderNumber, date, email, amount, card, currency, reason}` — the lenient view of the status read.
- **GatewayConfig**: server-only `{merchantId, scriptUrl, logoUrl}`, or "unavailable".

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A guest opening any page of the flow reaches the login in one redirect and, after logging in, the requested page, in 100% of the E2E runs.
- **SC-002**: With the mock, a visitor completes a recharge (choose, confirm, pay, see the result) in under 60 seconds and lands on the page matching each of the four simulated outcomes.
- **SC-003**: No order is ever created for an amount outside the twelve packages or with a total different from the confirmed amount, and a double press creates one order.
- **SC-004**: No page of the flow is indexable, the session and gateway tokens are never present in a URL, a log line or an HTML response other than the gateway's own attribute, and no external request is made in mock mode.
- **SC-005**: At 1440, 1024, 768 and 375 px there is no horizontal scroll and the layouts match the legacy geometry (package grid, action bar, result box, paddings) within 2 px.
- **SC-006**: Every label and message listed in the source map appears verbatim; the documented decisions are the only differences.
- **SC-007**: All existing E2E suites keep passing; unit coverage of the new and changed files is at least 80%.

## Assumptions

- The authenticated payloads of `POST /billing/payment/` and `GET /billing/payment/{id}/status/` and the process endpoint's redirect behaviour could not be observed (no credentials may be used, no payment may be made); they are modelled from the legacy code and read leniently. A maintainer must observe one real order in the QA environment before enabling `RECHARGE_API_MODE=live`, and must configure the backend so the gateway redirect lands on this site's result pages.
- The merchant id and script URL are public gateway values (they ship in the legacy bundle); they are still kept out of the repository and out of client code as server-only environment variables (placeholders in `env.example`).
- The admin shell, guard, `/api/auth/expired`, session handling and the menu links already exist (021/022) and are reused unchanged.
- The other admin pages ("Recuperar saldo", facturación, mis subastas, favoritos) are out of scope; their links stay as they are.
- The 3.8% fee is already included in the package values; the front-end never computes it.

## Change log

- **2026-11-27** (owner): "/admin/recargar-saldo/gracias/{id} y /error/{id}, mejora aquí también", after the approved thank-you redesign. The result pages use the shared thank-you shell: a status icon per outcome (lime check, red cross, blue clock), the h1 and text unchanged, the receipt as a definition list with the amount highlighted and "Motivo" in red, and pill actions ("Regresar", "Ver subastas" on success). The error keeps "Reintentar" under the red icon. Route logic unchanged; the routes pass `SocialNetworks tone="dark"`. Files: `features/recharge-balance/components/{result-shell,result-page,result-rows,result-error,pending-actions}.tsx` (`result-layout.ts` removed), `features/recharge-balance/constants.ts` (`RESULT_COPY.auctions`), `features/recharge-balance/__tests__/{result-page,result-rows,result-error,result-skeleton}.test.tsx`, `shared/components/thanks-card.tsx` (`ThanksShell`, `ThanksIcon`, `ThanksActions`), `app/(standalone)/admin/recargar-saldo/{gracias,error}/[id]/page.tsx`.
- **2026-11-25** (owner): Two fixes to the gateway opener and logo. (1) Added production's global rule for the Niubiz-injected opener `button.start-js-btn, button.default` (162x48, background-image self-hosted at public/images/recharge/gateway-button.svg, copied from production's /assets/images/button.svg, !important like production) and a :focus-visible ring, because production removed the outline. Test: features/recharge-balance/__tests__/gateway-button-style.test.ts. (2) data-merchantlogo was `${SITE_URL}/images/recharge/logo-visa.png`, which on www.pasalaposta.com (still Angular) returns the HTML shell, so Niubiz showed no logo. It now comes from this app's own file with no hard-coded domain (owner): the PNG moved to public/assets/images/logo-visa.png, the server sends the path GATEWAY_LOGO_PATH = "/assets/images/logo-visa.png", and the gateway loader resolves it against the current page origin, because the Niubiz window runs on the gateway's domain and would resolve a bare relative path there. Uncommitted. Files: app/globals.css, features/recharge-balance/constants.ts, features/recharge-balance/lib/gateway-config.ts, features/recharge-balance/components/gateway-loader.tsx, features/recharge-balance/__tests__/gateway-button-style.test.ts, public/images/recharge/gateway-button.svg, public/assets/images/logo-visa.png (moved from public/images/recharge/logo-visa.png).
