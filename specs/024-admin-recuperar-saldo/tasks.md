# Tasks: Recuperar saldo (`/admin/recuperar-saldo`)

**Input**: `specs/024-admin-recuperar-saldo/` (plan, spec, research, data-model, contracts, quickstart)

**Tests**: MANDATORY, strict TDD. Every implementation task is preceded by a test task that MUST be run and seen failing (red) before the implementation (green), including the e2e (written before the page, red against the missing route). Test files live in `__tests__/` next to the code.

**Format**: `- [x] T### [P?] [US?] Description with file path`. `[P]` = different files, no dependency on an incomplete task.

**Rules**: no commits, no branches; servers only on `:3900` (stop by PID, never `pkill`; a `next dev` may already run on `:3000`: do not touch it); use `bat/rg/fd/sd/eza`, never `cat/grep/find/sed/ls`; English identifiers/comments/tests, Spanish UI copy verbatim from the source map (`specs/_source-maps/admin-recover-balance.md`, "map") and the spec Clarifications; never log account numbers, CCIs or tokens; no secrets in the repo; never submit anything against production.

## Phase 1: Setup

- [x] T001 Create the empty structure `features/recover-balance/{lib,mocks,components,__tests__}` and `app/(admin)/admin/recuperar-saldo/__tests__`
- [x] T002 Extend the coverage `include` in `vitest.config.ts` with `features/recover-balance/**/*.{ts,tsx}` and exclude `features/recover-balance/index.ts` and `features/recover-balance/mocks/fixtures.ts` (`app/\\(admin\\)/**` is already included)

## Phase 2: Foundational (blocks all stories)

### Shared field extension

- [x] T003 [P] Failing tests in `shared/components/__tests__/outlined-field.test.tsx` and `outlined-select.test.tsx`: `OutlinedField` accepts `hintClassName`; when given it replaces the default `ml-auto text-terciary` classes of the hint; `OutlinedSelect` accepts `hint` and `hintClassName` and renders the hint under the trigger (hidden while there is an error); existing behaviour unchanged
- [x] T004 Implement the additive props in `shared/components/fields/outlined-field.tsx` and `outlined-select.tsx`; T003 green and the existing field tests stay green

### Feature foundations

- [x] T005 [P] Failing tests `features/recover-balance/__tests__/mode.test.ts`: `live` only when `RECOVER_API_MODE=live` AND `AUTH_API_MODE=live` (else false, one warning when live is ignored)
- [x] T006 Implement `features/recover-balance/mode.ts` (`isLiveRecoverApi`); T005 green
- [x] T007 [P] Failing tests `__tests__/money.test.ts` (`lib/money.ts`): `maskAmount("1234")` = `USD 1,234`, `maskAmount("abc")`/`""` = `""`, non-digits stripped and everything after the first `.` dropped (`"12.50"` -> `USD 12`, `"1,234.99"` -> `USD 1,234`: the legacy dropped only the point, turning `12.50` into `1250`, a 100x error; safest is to truncate the cents), max 10 digits (`"12345678901"` -> `USD 1,234,567,890`); `amountDigits("USD 1,234")` = `"1234"`; `formatUsd(1234)` = `USD 1,234`
- [x] T008 [P] Failing tests `__tests__/account-mask.test.ts` (`lib/account-mask.ts`): `lastFour("12345678901234")` = `**** 1234`, shorter than 4 digits -> `****`, spaces/hyphens ignored, non-string -> `****`
- [x] T009 Implement `constants.ts` (`RECOVER_PATH = "/admin/recuperar-saldo"`, `RECOVER_TITLE = "Recuperar saldo | Pasa La Posta"`, `RECOVER_DESCRIPTION` site default, `BANKS` (ten, in the map's order), `BCP_BANK_ID = 1`, `ACCOUNT_TYPES`, `CURRENCIES`, limits: account number 6..20, CCI exactly 20, amount 1..9_999_999_999, `AMOUNT_MAX_DIGITS = 10`, `DUPLICATE_WINDOW_MS = 30_000`, `MESSAGE_MAX_LENGTH = 200`, Spanish copy verbatim from the map and spec Clarifications, mock reserved values), `types.ts` (data-model) and `lib/money.ts`, `lib/account-mask.ts`; T007 and T008 green
- [x] T010 [P] Failing tests `__tests__/schemas.test.ts`: `createRecoverSchema()` accepts a valid BCP/USD, BCP/Soles and non-BCP/USD input; rejects: `accountTypeId` null/0/3, `currency` other than `Dólares`/`Soles`, `Soles` with `bankId` != 1, `bankId` null/0/11/`"1"`, account number with letters, `12345` (5 digits), 21 digits, empty (message `(*) Campo requerido.`) vs malformed (`(*) Formato no válido.`), spaces/hyphens accepted and cleaned (`"1234 5678-90"`), CCI 19/21 digits or letters, amount `""`, `"0"`, `"-5"`, `"1.5"`, `"10000000000"` (11 digits), `"9999999999"` accepted, `1234` (a number, not a string) rejected on the action side; each issue path points at its field
- [x] T011 Implement `features/recover-balance/schemas.ts` (`createRecoverSchema`, `RECOVER_FORM_DEFAULTS`, `cleanNumber`), T010 green
- [x] T012 [P] Failing tests `__tests__/payload.test.ts` (`lib/payload.ts`): `buildPayload(values)` = `{account_type: "Ahorros" | "Cuenta Corriente", currency, bank: <name from the id>, account_number: <cleaned digits>, cci: <cleaned digits>, amount: "1234"}`; the bank name comes from the server list (an unknown id throws / returns null)
- [x] T013 Implement `lib/payload.ts`; T012 green
- [x] T014 [P] Failing tests `__tests__/failure.test.ts` (`lib/failure.ts`): `classifyFailure(response)`: 401 + string `message` and no `detail` -> `{kind:"message", message}`; 401 with `detail`, 401 without body, 403 -> `unauthorized`; 400 `{account_number: ["x"]}` -> message `x`; 400 with an unrecognised body -> `error`; 5xx/0 -> `error`; messages trimmed, capped to 200 characters, empty -> `error`; HTML-looking text is kept as text (no interpretation)
- [x] T015 Implement `lib/failure.ts` (uses `shared/lib/submit-errors` `firstErrorMessage`); T014 green
- [x] T016 [P] Failing tests `__tests__/dedupe.test.ts` (`lib/dedupe.ts`): `runOnce(key, work)`: concurrent calls share one execution and one result, the key is free after settling (resolve or reject), a rejection reaches every waiter; `requestKey(token, values)` is a stable sha256 hex that changes with any field and does not contain the account number; `wasRecentlySucceeded(key, now)` / `markSucceeded(key, now)` with a 30 s window (true inside, false at 30 001 ms, expired entries are purged)
- [x] T017 Implement `lib/dedupe.ts`; T016 green
- [x] T018 [P] Failing tests `__tests__/mock-backend.test.ts`: `mockRecoverBalance(token, body)`: unknown token 403; success 200 records only the amount; account `1111111111` -> 400 `{account_number: ["El número de cuenta no es válido."]}` (nothing recorded); `9999999999` -> 500; amount above the remaining balance -> 401 `{message: "Saldo insuficiente para procesar la devolución."}` (`floor(available)` of `mockBalance(token)` minus the accepted total of that token: 1000 then 500 with 1234.5 available -> the second is refused); state is per token (two tokens do not share); zero-balance token refuses any amount; `resetMockRecoveries()`; the state never contains account numbers or CCIs
- [x] T019 Implement `mocks/fixtures.ts` and `mocks/mock-backend.ts` (state on `globalThis`); T018 green
- [x] T020 [P] Failing tests `__tests__/client.test.ts` (mock `@core/http-client` and the mode): `submitRecovery(token, payload)` mock vs live (`POST /recover-balance/`, Bearer, no-store, body untouched), 2xx -> `success`, 401 business -> `message`, 401/403 -> `unauthorized`, 400 field message -> `message`, 5xx/network/unreadable -> `error`; never throws; no `console.*` call receives token or payload
- [x] T021 Implement `features/recover-balance/client.ts` (server-only); T020 green
- [x] T022 [P] Failing tests `__tests__/session-handoff.test.ts` (`lib/session-handoff.ts`): `expiryHref()` = `/api/auth/expired?returnUrl=<encoded pathname+search>`; `sessionEnded()` true when `/api/auth/session` answers `{status:"guest"}`, false for other statuses, network failure or malformed JSON
- [x] T023 Implement `lib/session-handoff.ts`; T022 green
- [x] T024 Add `RECOVER_API_MODE` to the constitution env table in `.specify/memory/constitution.md` (row like `PROFILE_API_MODE`: `live` only in production and only with `AUTH_API_MODE=live`; otherwise a stateful in-memory mock per session token with success, validation error, server error and insufficient balance, no external call), bump 1.1.11 -> 1.1.12 and update the Sync Impact Report; add `# RECOVER_API_MODE=` (commented placeholder) to `env.example`

## Phase 3: User Story 1 - Request the refund of my balance (P1) MVP

**Goal**: the page, the form, the confirm and success dialogs, the action's happy path and the reset.
**Independent test**: mock login, open `/admin/recuperar-saldo`, complete the form, confirm, see the success dialog and an empty form.

- [x] T025 [US1] Write the e2e `e2e/recuperar-saldo.spec.ts` section "form" (page copy and geometry hooks, bank hint and currency rules for BCP / another bank / no bank, amount mask, invalid submit sends nothing and focuses the first invalid field with its messages, confirm dialog copy and Cancelar, happy path to the success dialog and the reset with the button back on "Guardar cambios", no request to the production API host, `<title>` and `noindex`) and run it: RED (route missing). Use `waitUntil: "domcontentloaded"` on navigations and per-test `mock-token-u-<suffix>` tokens
- [x] T026 [P] [US1] Failing tests `__tests__/currency-radios.test.tsx`: a `radiogroup` with "USD (Dólares)" and, only when `showSoles`, "S/. (Soles)"; the checked radio follows `value`; `onChange` with `Dólares`/`Soles`; padding `16px 20px`, 40px left margin on the second only when two options
- [x] T027 [US1] Implement `components/currency-radios.tsx`; T026 green
- [x] T028 [P] [US1] Failing tests `__tests__/confirm-dialog.test.tsx`: title "Mensaje", the line, "¿Está seguro de enviar la información?", summary (USD amount, bank, account type, `**** 1234`) and never the full account number, buttons "Aceptar"/"Cancelar" (full width, 16px apart), Esc and outside press do not close, callbacks
- [x] T029 [US1] Implement `components/confirm-dialog.tsx`; T028 green
- [x] T030 [P] [US1] Failing tests `__tests__/success-dialog.test.tsx`: title "Mensaje", "Tu datos fueron enviados exitosamente", only "Aceptar" (no Cancelar), Esc/outside do not close, `onClose` on Aceptar
- [x] T031 [US1] Implement `components/success-dialog.tsx` and `components/form-mask.tsx` (white 80 % mask, spinner, "Procesando..."; +test in `__tests__/form-mask.test.tsx`); T030 green
- [x] T032 [P] [US1] Failing tests `__tests__/actions.test.ts` (happy path; mock session, client, `fetchBalance`, dedupe): no session -> `unauthenticated` and nothing else is called; valid input -> `{ok:true}` and `submitRecovery` receives the payload built on the server (bank name from the id); the balance pre-check passes when `available >= amount` and when the balance is unreadable
- [x] T033 [US1] Implement `features/recover-balance/actions.ts` (`requestBalanceRecovery`: session -> schema -> payload -> pre-check -> dedupe -> client -> classify), T032 green; the failure and safety cases follow in US2/US4
- [x] T034 [P] [US1] Failing tests `__tests__/recover-form.test.tsx` (mock the action, `next/navigation`, `sonner`): renders the `h2` "Registrar Operación", its paragraph and the six controls with legacy labels; bank options in the map's order; choosing BCP shows the hint "Cuentas en dólares y soles" and Soles; another bank shows "Solo cuentas en dólares", hides Soles and resets a chosen Soles to USD; no bank -> no hint, only USD; amount mask (`USD 1,234`, digits only, 10 digits, placeholder `USD`); account number and CCI accept pasted spaces/hyphens; invalid submit -> nothing sent, no dialog, first invalid field focused, messages "(*) Campo requerido." / "(*) Formato no válido."; valid submit opens the confirm; Cancelar changes nothing; Aceptar calls the action once with the digits amount, shows the mask and "Procesando..." (button disabled), a second press is ignored, pressing Enter in a text field submits like the button, success opens the success dialog and closing it resets to the defaults with the label "Guardar cambios"
- [x] T035 [US1] Implement `components/recover-form.tsx` (client: react-hook-form + zod resolver, `mode: "onTouched"`, `OutlinedInput`/`OutlinedSelect` with `hintClassName`, `CurrencyRadios`, dialogs, mask) and `components/recover-layout.ts` (map §2 / research R12 classes); T034 green
- [x] T036 [P] [US1] Failing tests `__tests__/recover-page.test.tsx` and `recover-skeleton.test.tsx`: `h1` "Recupera tu saldo", subtitle "Consulta y restaura el saldo pendiente de manera rápida.", divider, the form, the community banner; geometry classes (section 32/80, wrapper 660, divider 24/48, title 28/45, 48px rhythm between header, form and banner); the skeleton keeps the same frame
- [x] T037 [US1] Implement `components/recover-page.tsx` (server container) and `components/recover-skeleton.tsx`; T036 green
- [x] T038 [P] [US1] Failing tests `app/(admin)/admin/recuperar-saldo/__tests__/page.test.tsx` and `loading.test.tsx`: guest -> `redirect(loginHref("/admin/recuperar-saldo"))`; signed-in renders `RecoverPage`; `metadata` is `noindex, nofollow` with title `Recuperar saldo | Pasa La Posta`; `Loading` renders the skeleton
- [x] T039 [US1] Implement `features/recover-balance/index.ts`, `metadata.ts`, `app/(admin)/admin/recuperar-saldo/page.tsx` and `loading.tsx`; T038 green; run the e2e "form" section: green

## Phase 4: User Story 2 - Understand why a request failed (P1)

**Goal**: business, validation and generic failures, the balance pre-check and their feedback.
**Independent test**: mock: amount above the balance, reserved invalid account, reserved failing account.

- [x] T040 [US2] Extend `e2e/recuperar-saldo.spec.ts` with "failures" (amount above the balance -> toast "El monto solicitado supera tu saldo disponible." and the data is kept; account `1111111111` -> validation toast "El número de cuenta no es válido."; account `9999999999` -> "Error al procesar datos"; 1000 then 500 for the same token -> backend message "Saldo insuficiente para procesar la devolución."; after each failure the mask is gone, the button reads "Guardar cambios" and a corrected retry succeeds) and run: RED (then green after T041-T044)
- [x] T041 [P] [US2] Failing tests in `__tests__/actions.test.ts` (failures): pre-check refuses `amount > available` with the message "El monto solicitado supera tu saldo disponible." and the client is not called; balance read `unauthorized` -> `unauthenticated`; client `message` -> `{kind:"message", message}`; client `error` -> `unknown`; client `unauthorized` -> `unauthenticated` without touching cookies (no `handleUnauthorized` call)
- [x] T042 [US2] Complete the failure branches of `actions.ts`; T041 green
- [x] T043 [P] [US2] Failing tests in `__tests__/recover-form.test.tsx` (feedback): `message` -> `toast.error(message)`; `unknown`/`invalid` -> `toast.error("Error al procesar datos")`; the mask is removed, the typed values are kept, the button returns to "Guardar cambios" and the form is editable; a rejected action call (throws) -> generic toast unless the session view says guest
- [x] T044 [US2] Implement the feedback branches in `components/recover-form.tsx`; T043 green; e2e "failures" green

## Phase 5: User Story 3 - Guests and expired sessions (P1)

**Goal**: the page is private and the hand-off lands correctly.
**Independent test**: no cookies -> login with `returnUrl`; the menu link opens the form.

- [x] T045 [US3] Extend `e2e/recuperar-saldo.spec.ts` with "guard" (a guest is redirected to `/auth/login?returnUrl=%2Fadmin%2Frecuperar-saldo` and after logging in returns to the form; the header user menu item "Recuperar saldo" (the account dropdown, at desktop and mobile widths) lands on the form; an expired session `sesion-expirada@pasalaposta.test` submitting -> login with the same `returnUrl` through `/api/auth/expired`; an unknown child `/admin/recuperar-saldo/x` is a 404) and run: RED where the behaviour is missing, then green
- [x] T046 [P] [US3] Failing tests in `__tests__/proxy.test.ts`: `/admin/recuperar-saldo` redirects a guest with the encoded `returnUrl`; passes with the session cookie
- [x] T047 [US3] Fix anything the tests reveal (the proxy matcher already covers `/admin/:path*`); confirm `features/layout/__tests__/user-menu.test.tsx` keeps asserting `["Recuperar saldo", "/admin/recuperar-saldo"]`; T046 green
- [x] T048 [P] [US3] Failing tests in `__tests__/recover-form.test.tsx` (session): `unauthenticated` -> `router.push("/api/auth/expired?returnUrl=%2Fadmin%2Frecuperar-saldo")`, no toast; a throwing action + guest session view -> the same hand-over
- [x] T049 [US3] Wire `lib/session-handoff.ts` into `recover-form.tsx`; T048 green
- [x] T050 [P] [US3] Robots/sitemap regression test (extend the existing test under `app/__tests__/` if there is one): `/admin/recuperar-saldo` is absent from the sitemap and `/admin` stays disallowed

## Phase 6: User Story 4 - Safe money handling (P1)

**Goal**: prove the money rules end to end.

- [x] T051 [P] [US4] Failing tests in `__tests__/actions.test.ts` (safety): each rule violation of the schema (unknown bank id, Soles with a non-BCP bank, letters in account number, CCI of 19 digits, amount `"0"`, `"10000000000"`, amount as number/object, `null` input) returns `{kind:"invalid"}` without calling the client or the balance; two concurrent identical calls call the client once and both get the result; an identical call within 30 s of a success returns `{ok:true}` without calling the client, after 30 s it calls again; a different amount or account is not deduplicated; a failure is not remembered; no `console.*` is called with the token, account number, CCI or body across success and every failure (spy); the result never contains request fields
- [x] T052 [US4] Fix any gap in `actions.ts` / `lib/dedupe.ts`; T051 green
- [x] T053 [US4] Extend `e2e/recuperar-saldo.spec.ts` with "safety": a double click on "Aceptar" records one request (the backend-message test after a 1000 request proves the remaining balance dropped once, not twice); the page and the network never contain the account number in a URL; no request leaves for `api.pasalaposta.com`; the account number and CCI are absent from `localStorage`/`sessionStorage`/cookies after a success; the confirm dialog shows only the last four digits
- [x] T054 [P] [US4] Add a repository-level test in `features/recover-balance/__tests__/no-logging.test.ts` that reads the feature's source files and asserts none contains `console.`

## Phase 7: Polish and gates

- [x] T055 Run `npx vitest run`: all green (record counts)
- [x] T056 Run `npx vitest run --coverage`: thresholds pass; every new/changed file >= 80% (statements, branches, functions, lines); add tests for any gap
- [x] T057 Run `npx tsc --noEmit` and `npm run lint -- --max-warnings=0`: clean
- [x] T058 Build with the mock env (`AUTH_API_MODE= RECOVER_API_MODE= npx next build`), start it with `npx next start -p 3900`, run `PLAYWRIGHT_BASE_URL=http://localhost:3900 npx playwright test e2e/recuperar-saldo.spec.ts --repeat-each=3`: all pass
- [x] T059 Parity against the legacy at 1440, 1024, 768 and 375 px: production guest shell of `/admin/recuperar-saldo` (GET only) and the authenticated page against the legacy SCSS numbers of the source map (wrapper 660, paddings 32/80, h1 28/45, divider margins, two columns from 768, radio row, hint, button alignment, no horizontal scroll); record in source map §8
- [x] T060 Lighthouse mobile on `/admin/recuperar-saldo` with the mock `plp_session` cookie; store the report in `.lighthouse/recuperar-saldo.json`; note scores in the source map
- [x] T061 Regression: run the existing e2e suites (known environment failures only: `home-account-activation` x2, `subastas.spec.ts:473`, tests needing the home `load` event, occasional parallel `goto` timeouts that pass with `--workers=1`)
- [x] T062 Close the docs: mark every task `[x]`, add "Verification" and "Deviations" notes below, complete the source map §8-§9 with what was and was not observable
- [x] T063 Clean up: stop the `:3900` server by PID, remove scratch files, `coverage/`, and restore `test-results/` to its committed state; confirm `git status` shows only the intended changes and nothing is committed

## Dependencies and order

- Phase 1 -> Phase 2 (each test task precedes its implementation task).
- US1 needs Phase 2 (`schemas`, `payload`, `client`, `mock-backend`, `constants`, shared field extension). US2 needs US1's action and form. US3 needs US1's page. US4 needs the action. The gates need everything.
- The e2e tasks T025, T040, T045, T053 are written and seen RED before the behaviour of their phase exists.

## Implementation strategy

MVP = Phase 1 + 2 + US1 (a correct, validated request). Then failures (US2), guard and hand-off (US3), safety proofs (US4), then the gates.

## Verification (2026-09-26)

- `npx vitest run`: 434 files, 3324 tests passed (feature: 12 files under `features/recover-balance/__tests__`, two `app/(admin)/admin/recuperar-saldo` suites, plus the shared field additions). Coverage run: every new/changed file >= 93% statements/branches/functions/lines (only `recover-form.tsx` is below 100%: 98.3 / 93.8 / 100 / 100); global 98.5 / 95.9 / 99.1 / 99.5.
- `npx tsc --noEmit` and `npm run lint -- --max-warnings=0`: clean. Mock `next build`: ok.
- `e2e/recuperar-saldo.spec.ts` against `next start -p 3900` with the mock env: 18 tests, `--repeat-each=3` = 54 passed (twice).
- Regression (full e2e, one run, 337 tests): 336 passed, 7 failed of which 3 are the known environment cases (`home-account-activation` x2, `subastas.spec.ts:473`) and 4 are parallel `goto` timeouts that pass with `--workers=1` (`blog.spec.ts:71`, `contacto.spec.ts:179`, `layout-navigation.spec.ts:49`, `subastas-multiples.spec.ts:400`).
- Parity and Lighthouse: source map §8 (`.lighthouse/recuperar-saldo.json`: performance 83, accessibility 100, best practices 100, SEO 58 by design).

## Deviations from the plan

- No `server.ts`: the page reads no data (the guard reads the session in `app/`).
- The e2e waits for React to attach to the form before interacting (parallel runs hydrate late); the flake was the test's, not the page's.
- The mobile hand-off is the same account dropdown (the legacy mobile menu has no account links), so the e2e checks it at 375px through the user block.
- The decimal point of the amount stays visible (`USD 12.`) and the cents are ignored: a controlled input cannot otherwise remember a typed point (research R11 follow-up); the legacy silently multiplied by 100.
- `OutlinedField`/`OutlinedSelect` gained `hintClassName`/`hint` (additive).
