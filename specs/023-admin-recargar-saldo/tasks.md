# Tasks: Recargar saldo (`/admin/recargar-saldo`)

**Input**: `specs/023-admin-recargar-saldo/` (plan, spec, research, data-model, contracts, quickstart)

**Tests**: MANDATORY, strict TDD. Every implementation task is preceded by a test task that MUST be run and seen failing (red) before the implementation (green), including the e2e (written before the pages, red against the missing routes). Test files live in `__tests__/` next to the code.

**Format**: `- [ ] T### [P?] [US?] Description with file path`. `[P]` = different files, no dependency on an incomplete task.

**Rules**: no commits, no branches; servers only on `:3800` (stop by PID, never `pkill`); use `bat/rg/fd/sd/eza`, never `cat/grep/find/sed/ls`; English identifiers/comments/tests, Spanish UI copy verbatim from the source map (`specs/_source-maps/admin-recharge-balance.md`, "map"); never log card data or tokens; no secrets in the repo.

## Phase 1: Setup

- [x] T001 Create the empty structure `features/recharge-balance/{lib,mocks,components,__tests__}`, `app/(admin)/admin/recargar-saldo/{checkout,__tests__,checkout/__tests__}`, `app/(standalone)/admin/recargar-saldo/{gracias/[id],error/[id]}`, `app/api/recharge/mock-gateway/[id]`; confirm `public/images/recharge/{notice.jpeg,cards.png,logo-visa.png}` exist
- [x] T002 Extend the coverage `include` in `vitest.config.ts` with `features/recharge-balance/**/*.{ts,tsx}`, `app/\\(standalone\\)/admin/recargar-saldo/**/*.{ts,tsx}` and `app/api/recharge/**/*.{ts,tsx}` (`app/\\(admin\\)/**` is already included) and exclude `features/recharge-balance/index.ts`, `features/recharge-balance/server.ts`, `features/recharge-balance/mocks/fixtures.ts`
- [x] T003 Make `playwright.config.ts` derive `webServer.url` from `PLAYWRIGHT_BASE_URL` (default `http://localhost:3000`) so a server on `:3800` is reused and none is started on `:3000`

## Phase 2: Foundational (blocks all stories)

### Reserved mock login

- [x] T004 [P] Failing test in `core/auth/__tests__/mock-backend.test.ts`: `recarga-error@pasalaposta.test` logs in with `mock-token-recharge-error`, and `mockBalance` accepts that token (200)
- [x] T005 Add `MOCK_RECHARGE_ERROR_EMAIL` / `MOCK_RECHARGE_ERROR_TOKEN` to `core/auth/mock-backend.ts` (identifier map + accepted tokens); T004 green

### Feature foundations

- [x] T006 [P] Failing tests `features/recharge-balance/__tests__/mode.test.ts`: `live` only when `RECHARGE_API_MODE=live` AND `AUTH_API_MODE=live` (else false, one warning when live is ignored)
- [x] T007 Implement `features/recharge-balance/mode.ts` (`isLiveRechargeApi`); T006 green
- [x] T008 [P] Failing tests `__tests__/schemas.test.ts`: `orderAmountSchema` accepts exactly the twelve packages (52, 104, 208, 311, 415, 519, 623, 727, 830, 934, 1038, 2076) and rejects 0, -52, 51, 53, 100, 2077, 52.5, `"52"`, `NaN`, `Infinity`, `null`; `orderIdSchema` matches `^[A-Za-z0-9-]{1,64}$` (rejects empty, 65 chars, spaces, `../`, `<`, `%`); `orderSessionSchema` matches `^[\w.~+/=-]{8,512}$`
- [x] T009 Implement `features/recharge-balance/constants.ts` (paths `RECHARGE_PATH`, `CHECKOUT_PATH`, `thankYouPath(id)`, `failurePath(id)`, `PACKAGES`, `MIN_AMOUNT`/`MAX_AMOUNT`, cookie name `plp_recharge_order`, TTL 1200, `GATEWAY_AUTO_OPEN_DELAY_MS` 3500, Spanish copy verbatim from map §2-§4, `RECHARGE_VIDEO_URL`), `types.ts` (data-model) and `schemas.ts`; T008 green
- [x] T010 [P] Failing tests `__tests__/money.test.ts`: `formatTotal(0)` = `0`, `formatTotal(1038)` = `1,038`, `formatTotal(52)` = `52`; `formatPackage(1038)` = `USD 1038` (legacy prints the raw integer); `formatTotal` of non-finite = `--`
- [x] T011 Implement `features/recharge-balance/lib/money.ts` (`Intl.NumberFormat("es-PE")` with max 3 fraction digits like Angular's default `number` pipe); T010 green
- [x] T012 [P] Failing tests `__tests__/card-mask.test.ts`: a masked card (`4551 08** **** 0002`) is returned as is; a 16-digit number (with or without spaces/dashes) becomes `**** **** **** 1234`; 13-19 digit runs are masked; short digit runs (< 13) are kept; `null`/`""` -> `null`
- [x] T013 Implement `features/recharge-balance/lib/card-mask.ts`; T012 green
- [x] T014 [P] Failing tests `__tests__/mappers.test.ts`: `mapOrder(body, amount)` returns `{id: string, session, total}` for numbers or strings (`id: 1001` -> `"1001"`, `total: "104.00"` -> 104) and `null` for a non-object, invalid id/session shape, missing total, non-numeric total, total different from `amount` by more than 0.005; `mapPaymentStatus(body)`: `operation.id` shape -> `success` (order number, date, email, amount as received, card from `transactional.dataMap.CARD`, currency from `transactional.order.currency`); top-level `error` string -> `failed` (id/amount top-level, card from `transactional.data.CARD`, currency `USD`, reason = error); `transactional.data` without `operation` and without `error` -> `failed` with `reason null`; `status`/`state`/`estado` matching `/pend|proces/i` -> `pending`; missing fields -> `null` entries; the card is masked through `maskCard`; a non-object or an object with none of the shapes -> `null`; unknown keys ignored
- [x] T015 Implement `features/recharge-balance/lib/mappers.ts` (`mapOrder`, `mapPaymentStatus`); T014 green
- [x] T016 [P] Failing tests `__tests__/order-cookie.test.ts`: `encodeOrder`/`decodeOrder` round-trip; tampered base64, invalid JSON, missing/invalid fields, expired `exp` -> `null`; `orderCookieOptions(production)` = httpOnly, `sameSite: "lax"`, `path: "/admin/recargar-saldo"`, `maxAge: 1200`, `secure` only in production; `readOrder`/`writeOrder`/`clearOrder` use `cookies()` (mocked)
- [x] T017 Implement `features/recharge-balance/lib/order-cookie.ts` (server-only); T016 green
- [x] T018 [P] Failing tests `__tests__/gateway-config.test.ts`: `VISANET_MERCHANT_ID`/`VISANET_SCRIPT_URL` win over the `NEXT_PUBLIC_VISANET_*` names; merchant id must match `^\d{6,12}$`; script URL must be `https` on `vnforapps.com` or a subdomain (rejects `http`, other hosts, `javascript:`, hosts like `evilvnforapps.com`, credentials in the URL); `logoUrl` = `SITE_URL/images/recharge/logo-visa.png`; anything invalid or missing -> `null`
- [x] T019 Implement `features/recharge-balance/lib/gateway-config.ts` (server-only, `getGatewayConfig`); T018 green
- [x] T020 [P] Failing tests `__tests__/in-flight.test.ts`: concurrent calls with the same key share one execution and one result; different keys run separately; after settling (resolve or reject) the key is free again; a rejection reaches every waiter
- [x] T021 Implement `features/recharge-balance/lib/in-flight.ts` (`runOnce`); T020 green
- [x] T022 [P] Failing tests `__tests__/mock-backend.test.ts`: `mockCreateOrder(token, amount)` returns `{id, session, total}` (ids per token from 1001, session `mock-session-<id>`), 403 for unknown tokens, 500 for `mock-token-recharge-error`, 400 for an amount outside the packages; state is per token (two tokens do not share ids); `mockCompletePayment(token, id, scenario)` for `approved | declined | error | pending` (404 for unknown id, 403 unknown token; pending can be re-completed, terminal states are kept); `mockPaymentStatus(token, id)` answers the two legacy shapes (approved: `operation`, `transactional.dataMap.CARD` masked, `order.currency`; declined/error: top-level `error` reason and `transactional.data.CARD`; pending: `status: "PENDING"`), 404 unknown id; `resetMockOrders()`
- [x] T023 Implement `features/recharge-balance/mocks/fixtures.ts` and `mocks/mock-backend.ts`; T022 green
- [x] T024 [P] Failing tests `__tests__/client.test.ts` (mock `@core/http-client` and the mode): `createOrder(token, amount)` mock vs live (`POST /billing/payment/` with `{amount}`, Bearer, no-store), 401/403 -> `unauthorized`, 400/5xx/network/unmappable/total mismatch -> `error`; `fetchPaymentStatus(token, id)` live path `/billing/payment/{id}/status/` (id URL-safe), success, `unauthorized`, 404 -> `not-found`, unmappable -> `error`
- [x] T025 Implement `features/recharge-balance/client.ts` (server-only adapter, never throws, never logs bodies); T024 green
- [x] T026 [P] Failing tests `__tests__/actions.test.ts` (mock session, client, cookie): no session -> `unauthenticated`; amount outside the list or wrong type -> `invalid` and the client is not called; success writes the order cookie and returns `{ok:true, orderId}`; API `unauthorized` -> `handleUnauthorized` + `unauthenticated`; API error -> `unknown` and no cookie; two concurrent identical calls call the API once and both get the same order id; no `console.*` call receives the token/session
- [x] T027 Implement `features/recharge-balance/actions.ts` (`createRechargeOrder`); T026 green
- [x] T028 [P] Failing tests `__tests__/load-checkout.test.ts` and `__tests__/load-payment-result.test.ts` (server module): `loadCheckout(id)` -> `no-order` for invalid id / no cookie / different id / expired; `ready` with mock gateway view in mock mode; live mode -> `gateway-unavailable` without a valid config, else `ready` with `{merchantId, scriptUrl, logoUrl, action: <API>/billing/payment/<id>/process/}`; `loadPaymentResult(token, id)` maps client results (`success`, `not-found`, `unauthorized`, `error`); `completeMockPayment(token, id, scenario)` rejects live mode
- [x] T029 Implement `features/recharge-balance/server.ts` (`loadCheckout`, `loadPaymentResult`, `completeMockPayment`); T028 green
- [x] T030 Amend the env table of `.specify/memory/constitution.md` with the rows `RECHARGE_API_MODE`, `VISANET_MERCHANT_ID` and `VISANET_SCRIPT_URL` (server-only, take precedence over the `NEXT_PUBLIC_VISANET_*` rows), bump to 1.1.11 and update the Sync Impact Report; add the three entries (placeholders only) to `env.example` (and `env.local.example` comment)

## Phase 3: User Story 1 - Choose an amount and confirm it (P1) MVP

**Goal**: the form, the notice modal, the selection, the confirm dialog and the order creation.
**Independent test**: mock login, open `/admin/recargar-saldo`, close the notice, choose USD 104, confirm, land on `/checkout?id=`.

- [x] T031 [US1] Write the e2e `e2e/recargar-saldo.spec.ts` sections "form" (notice modal dismissal rules, twelve cards, selection, total, dialog, order creation -> checkout URL, order failure with `recarga-error@pasalaposta.test`, no request to the production API/gateway host) and run it: RED (route missing)
- [x] T032 [P] [US1] Failing tests `__tests__/package-card.test.tsx`: `USD 52` / `USD 1038`, `role="radio"` with `aria-checked`, active border class `border-primary`, calls `onSelect`, money-bag icon present
- [x] T033 [US1] Implement `components/money-bag-icon.tsx` (legacy SVG paths, lime fill, 30px) and `components/package-card.tsx`; T032 green
- [x] T034 [P] [US1] Failing tests `__tests__/notice-dialog.test.tsx`: opens by default with the image (`/images/recharge/notice.jpeg`, accessible name), only the close button closes it (Esc and outside press do not), 580px width class, close button 40px (32px below 992px)
- [x] T035 [US1] Implement `components/notice-dialog.tsx` (Base UI dialog through `components/ui/dialog`, `disablePointerDismissal`, ignores escape); T034 green
- [x] T036 [P] [US1] Failing tests `__tests__/confirm-dialog.test.tsx`: title "Mensaje", the line, "USD {total}" strong + "Es el monto a recargar." + "¿Estás seguro de continuar?", buttons "Aceptar" / "Cancelar", Esc/outside do not close, `onConfirm`/`onCancel`
- [x] T037 [US1] Implement `components/confirm-dialog.tsx`; T036 green
- [x] T038 [P] [US1] Failing tests `__tests__/total-bar.test.tsx`: `Total: USD 0` and disabled "Continuar" with no selection; `Total: USD 1,038` and enabled with a selection; disabled while loading; fixed-bar classes below 576px (`max-[575px]:fixed`, bottom bar background `#f6f7f9`), 35px/25px total size
- [x] T039 [US1] Implement `components/total-bar.tsx` and `components/form-mask.tsx` (white 80% over the cards, spinner); T038 green
- [x] T040 [P] [US1] Failing tests `__tests__/recharge-workspace.test.tsx` (mock the action and `next/navigation`): single selection (choosing another moves the highlight, cannot unselect); "Continuar" opens the confirm; "Cancelar" changes nothing and does not call the action; "Aceptar" calls `createRechargeOrder(amount)` once (a second press while loading is ignored), shows the mask, then `router.push("/admin/recargar-saldo/checkout?id=1001")`; `invalid`/`unknown` -> inline `role="alert"` "Error al procesar pago" and re-enabled; `unauthenticated` -> push to `/api/auth/expired?returnUrl=`; a throwing action + guest session view -> the same, otherwise the inline error; the fee note text is present
- [x] T041 [US1] Implement `components/recharge-workspace.tsx` (client) and `components/recharge-layout.ts` (map §2 classes); T040 green
- [x] T042 [P] [US1] Failing tests `__tests__/recharge-page.test.tsx`: `h1` "Recargar saldo", intro text, video link (`https://www.youtube.com/watch?v=G61ejOfDRhc`, new tab, `rel="noopener noreferrer"`, label "Video de como recargar saldo"), divider, workspace, community banner; geometry classes (padding 32/45, wrapper 888px, header centred, divider margins 24/48)
- [x] T043 [US1] Implement `components/recharge-page.tsx` (server container) and `components/recharge-skeleton.tsx` (+ its test); T042 green
- [x] T044 [P] [US1] Failing tests `app/(admin)/admin/recargar-saldo/__tests__/page.test.tsx` and `loading.test.tsx`: guest -> `redirect(loginHref("/admin/recargar-saldo"))`; signed-in renders `RechargePage`; `metadata` is `noindex, nofollow` with the title `Recargar saldo | Pasa La Posta`; `Loading` renders the skeleton
- [x] T045 [US1] Implement `features/recharge-balance/index.ts`, `metadata.ts`, `app/(admin)/admin/recargar-saldo/page.tsx` and `loading.tsx`; T044 green; run the e2e "form" section (still red until US2 provides the checkout page: only the checkout-URL assertion), record the state

## Phase 4: User Story 2 - Pay with a card in the gateway (P1)

**Goal**: the checkout page, the live script loader, the simulated gateway and the mock Route Handler.
**Independent test**: mock: checkout opens the simulated window; approved lands on the success URL.

- [x] T046 [US2] Extend `e2e/recargar-saldo.spec.ts` with "checkout" (h1, terms line, accepted-cards block, simulated window opens, invalid/absent id -> form, tampered id -> form, no external request, direct POST to the mock endpoint without session -> 401) and run: RED
- [x] T047 [P] [US2] Failing tests `__tests__/gateway-loader.test.tsx` (jsdom, fake timers): appends a `<script>` inside `form#formScript` with `src` = the given URL, `data-merchantlogo`, `data-sessiontoken`, `data-channel="web"`, `data-merchantid`, `data-purchasenumber`, `data-amount`, `data-expirationminutes="20"`, `data-timeouturl="/"`, `charset utf-8`, `async`; the form has `method="post"` and the given `action`; after `load` + 3500 ms it clicks `.start-js-btn.modal-opener` if present (no error if missing); `error` event -> shows "No pudimos cargar la pasarela de pago. Inténtalo nuevamente." with a link to `/admin/recargar-saldo`; unmount removes the script and clears the timer; no double injection in React strict re-mount
- [x] T048 [US2] Implement `components/gateway-loader.tsx` (client); T047 green
- [x] T049 [P] [US2] Failing tests `__tests__/mock-gateway-window.test.tsx`: a start button opens a dialog with four radios (Aprobado, Rechazado, Error, Pendiente; default Aprobado) and "Pagar", inside a `form method="post"` whose action is `/api/recharge/mock-gateway/<id>` with `scenario` as the checked value; no card inputs exist; closing the window leaves the start button; it opens automatically (delay 0) like the legacy click
- [x] T050 [US2] Implement `components/mock-gateway-window.tsx`; T049 green
- [x] T051 [P] [US2] Failing tests `__tests__/checkout-page.test.tsx`: `h1` "Completar proceso de recarga de saldo"; checked disabled checkbox + "He leído y acepto los" + link `términos y condiciones` (`/terminos-y-condiciones`, new tab) + "."; `form#formScript`/gateway area (mock -> mock window, live -> loader with props); accepted-cards block (`ACEPTAMOS TODAS LAS TARJETAS DE CRÉDITO` in `text-[#f93232]`, sentence, `cards.png` 350px wide); `gateway-unavailable` renders the error message and the back link; padding 40/60, `min-h-[80vh]`
- [x] T052 [US2] Implement `components/checkout-page.tsx`, `components/accepted-cards.tsx`, `components/checkout-skeleton.tsx` (+ test); T051 green
- [x] T053 [P] [US2] Failing tests `app/(admin)/admin/recargar-saldo/checkout/__tests__/page.test.tsx` and `loading.test.tsx`: guest -> login redirect with the query; `no-order` -> `redirect("/admin/recargar-saldo")`; (no 401/403 case: the checkout makes no API call) `ready` renders `CheckoutPage`; `gateway-unavailable` renders the error; `noindex` metadata; a `session`/`total` in the query is ignored
- [x] T054 [US2] Implement `app/(admin)/admin/recargar-saldo/checkout/page.tsx` and `loading.tsx`; T053 green
- [x] T055 [P] [US2] Failing tests `app/api/recharge/mock-gateway/[id]/__tests__/route.test.ts`: live mode -> 404; no session -> 401; invalid id -> 400; invalid scenario -> 400; unknown order -> 404; `approved` -> 303 `/admin/recargar-saldo/gracias/<id>`; `pending` -> 303 gracias; `declined`/`error` -> 303 `/admin/recargar-saldo/error/<id>`; unknown token (mock 403) -> 401 and the session is cleared; the response never echoes the token
- [x] T056 [US2] Implement `app/api/recharge/mock-gateway/[id]/route.ts`; T055 green; run the e2e "checkout" section: green for the pages that exist

## Phase 5: User Story 3 - See the result of the payment (P1)

**Goal**: the standalone result pages with the three outcomes and the redirects.
**Independent test**: mock: approved -> success page; declined -> error page; pending -> processing page.

- [x] T057 [US3] Extend `e2e/recargar-saldo.spec.ts` with "result" (approved, declined, error, pending outcomes end to end from the simulated window; success URL of a failed order redirects to `/error/<id>` and the reverse; unknown id -> not-found; the pages have no header/footer; refresh action on pending re-reads; "Regresar" -> form) and run: RED
- [x] T058 [P] [US3] Failing tests `__tests__/result-rows.test.tsx`: rows "Número del pedido:", "Fecha:", "Email:", "Monto:", "Tarjeta:", "Moneda:" (+ "Motivo:" when a reason is given, also when it is `--`), labels uppercase via class, dashed `#b4b5b5` border, `--` for null values, values printed as received
- [x] T059 [US3] Implement `components/result-rows.tsx`; T058 green
- [x] T060 [P] [US3] Failing tests `__tests__/result-page.test.tsx`: success -> `h2` "Transacción exitosa" + "¡Enhorabuena! Ya puedes verificar tu saldo y participar en nuestras subastas." + rows + "Regresar" (`btn` yellow `#e1fe2f`, href `/admin/recargar-saldo`); failed -> "Transacción fallida" + "No hemos podido procesar tu pago por las siguientes razones:" + rows with "Motivo"; pending -> "Pago en proceso" + "Estamos confirmando tu pago. Tu saldo se actualizará apenas se confirme." + "Actualizar estado" and "Regresar", and never the words "Transacción exitosa"; standalone chrome: `StandaloneHeader` with the `socials` slot, 383px lime band, box 572px from 768px, padding 24 / `34px 84px`
- [x] T061 [US3] Implement `components/result-page.tsx`, `components/pending-actions.tsx` (client, `router.refresh` in a transition), `components/result-error.tsx` ("Reintentar", `role="alert"`) and `components/result-skeleton.tsx` (+ tests); T060 green
- [x] T062 [P] [US3] Failing tests `app/(standalone)/admin/recargar-saldo/gracias/[id]/__tests__/page.test.tsx` and `error/[id]/__tests__/page.test.tsx`: invalid id -> `notFound()`; guest -> login redirect; `unauthorized` -> `/api/auth/expired?returnUrl=<path>`; `not-found` -> `notFound()`; `error` -> the error card; gracias: success renders, failed -> `redirect(error path)`, pending renders; error: failed renders, success -> `redirect(gracias path)`, pending renders; `noindex` metadata; loading files render the skeleton
- [x] T063 [US3] Implement `app/(standalone)/admin/recargar-saldo/gracias/[id]/{page,loading}.tsx` and `error/[id]/{page,loading}.tsx` (pass `socials={<SocialNetworks />}`); T062 green; e2e "result" green

## Phase 6: User Story 4 - Guests and expired sessions (P1)

**Goal**: the four routes are private and hand-offs land correctly.
**Independent test**: no cookies -> login with `returnUrl`; existing hand-off tests stay green.

- [x] T064 [US4] Extend `e2e/recargar-saldo.spec.ts` with "guard" (each of the four routes redirects a guest to `/auth/login?returnUrl=<encoded>`, login returns to the form; expired session `sesion-expirada@pasalaposta.test` on the order action / result page goes to the login; menu link "Recargar saldo" and balance tooltip land on the form; raw HTML has `noindex, nofollow`) and run: RED where the behaviour is new
- [x] T065 [P] [US4] Failing tests in `__tests__/proxy.test.ts`: `/admin/recargar-saldo/checkout?id=1`, `/admin/recargar-saldo/gracias/1` and `/admin/recargar-saldo/error/1` redirect a guest with the encoded `returnUrl` (the form case exists)
- [x] T066 [US4] Fix anything the tests reveal (the proxy matcher already covers `/admin/:path*`); T065 and the existing hand-off unit tests (`user-menu`, `balance-tooltip`, `no-credit-dialog`, `recharge-note`) green; record the verified hand-offs in the source map
- [x] T067 [P] [US4] Add a robots/sitemap regression test (in `app/__tests__/`, if a sitemap test exists extend it) proving the four paths are absent from the sitemap and `/admin` stays disallowed

## Phase 7: User Story 5 - Safe payment handling (P1)

**Goal**: prove the money rules end to end.

- [x] T068 [P] [US5] Extend `e2e/recargar-saldo.spec.ts` with "safety": a double click on "Aceptar" creates one order (the next order id is +1 only); no request leaves for `vnforapps.com` or the production API host; the checkout URL never contains `session` or `total`; the HTML of the checkout never contains the session token of the login; a tampered `?id=` never renders the gateway
- [x] T069 [US5] Add unit assertions where missing (action refuses amounts outside the list without calling the client, total mismatch refused, no `console.*` with tokens across the feature via a spy in `actions.test.ts` and `client.test.ts`); all green

## Phase 8: Polish and gates

- [x] T070 Run the unit suite `npx vitest run`: all green (record counts)
- [x] T071 Run `npx vitest run --coverage`: thresholds pass; every new/changed file >= 80% (statements, branches, functions, lines); add tests for any gap
- [x] T072 Run `npx tsc --noEmit` and `npm run lint -- --max-warnings=0`: clean
- [x] T073 Build with mock env (`AUTH_API_MODE= RECHARGE_API_MODE= npx next build`), start it with `npx next start -p 3800`, run `PLAYWRIGHT_BASE_URL=http://localhost:3800 npx playwright test e2e/recargar-saldo.spec.ts --repeat-each=3`: all green
- [x] T074 Parity against the legacy at 1440, 1024, 768 and 375 px: production guest shell of `/admin/recargar-saldo` (GET only) and the authenticated pages against the legacy SCSS numbers of the source map (package grid columns, card 70px block, action bar fixed below 576px, result box widths, paddings); no horizontal scroll; record measured values in the source map (§9)
- [x] T075 Lighthouse mobile on `/admin/recargar-saldo` (and the success page) with the mock `plp_session` cookie; store the report in `.lighthouse/recargar-saldo.json`; note scores
- [x] T076 Regression: run the existing e2e suites (known environment failures only: `home-account-activation` x2, `subastas.spec.ts:473`, tests needing the home `load` event, occasional parallel `goto` timeouts that pass with `--workers=1`)
- [x] T077 Close the docs: mark every task `[x]`, add the "Verification" and "Deviations" notes to `spec.md`/`quickstart.md` if needed, complete the source map §8-§9 with what was and was not observable
- [x] T078 Clean up: stop the `:3800` server by PID, remove scratch files, `coverage/`, and restore `test-results/` to its committed state; confirm `git status` shows only the intended changes and nothing is committed

## Dependencies and order

- Phase 1 -> Phase 2 (T004..T030 mostly `[P]` pairs: each test task precedes its implementation task).
- Phase 3 (US1) needs Phase 2 (`actions`, `constants`, `money`). Phase 4 (US2) needs Phase 2 `server.ts`, `mock-backend`, `gateway-config` and the US1 skeleton pattern. Phase 5 (US3) needs `mappers`, `client`, `server`. Phase 6-7 need Phases 3-5.
- The e2e tasks T031, T046, T057, T064, T068 are written and seen RED before the pages of their phase exist.

## Implementation strategy

MVP = Phase 1 + 2 + US1 (a correct, safe order creation). Then checkout (US2), results (US3), guard and safety proofs (US4, US5), then the gates.

## Verification (2026-09-26)

- `npx vitest run`: 415 files, 3152 tests passed (feature: 34 files under `features/recharge-balance/__tests__`, plus the four `app/` route suites, the mock-gateway route, `core/auth`, proxy and next-config additions). Coverage run: all new/changed files >= 80% on statements, branches, functions and lines (global 98.5/95.8/99.1/99.5).
- `npx tsc --noEmit` and `npm run lint -- --max-warnings=0`: clean. Mock `next build`: ok.
- `e2e/recargar-saldo.spec.ts` against `next start -p 3800` with the mock env: 22 tests, `--repeat-each=3` = 66 passed.
- Regression (full e2e, one run): 319 passed, 6 failed, all the known environment cases (`home-account-activation` x2, `subastas.spec.ts:473`) or parallel `goto` timeouts that pass with `--workers=1` (`contacto.spec.ts:179`, `layout-navigation.spec.ts:36` and `:49`).
- Parity and Lighthouse: source map §9 (`.lighthouse/recargar-saldo.json`: performance 80, accessibility 100, best practices 100, SEO 58 by design).

## Deviations from the plan

- T053: the checkout makes no API call, so it has no 401/403 branch (the expiry redirect only exists on the result pages).
- The order action does not clear the session on 401/403 and the client hands over to `/api/auth/expired` (spec Clarifications, research R2); `useSessionExpired` is therefore not used. A failing action call is checked against `/api/auth/session` first.
- The mock orders live on `globalThis` because the Route Handler is a separate bundle from the Server Action and the pages.
- The e2e `home` navigations use `waitUntil: "domcontentloaded"` (the sandbox never fires the home `load` event).
