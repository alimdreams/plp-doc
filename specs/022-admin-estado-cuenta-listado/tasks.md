# Tasks: Mi estado de cuenta (`/admin/estado-cuenta/listado`)

**Input**: `specs/022-admin-estado-cuenta-listado/` (plan, spec, research, data-model, contracts, quickstart)

**Tests**: MANDATORY, strict TDD. Every implementation task is preceded by a test task that MUST be run and seen failing (red) before the implementation (green). Test files live in `__tests__/` next to the code.

**Format**: `- [ ] T### [P?] [US?] Description with file path`. `[P]` = different files, no dependency on an incomplete task.

**Rules**: no commits, no branches; servers only on `:3700` (stop by PID, never `pkill`); use `bat/rg/fd/sd/eza`, never `cat/grep/find/sed/ls`; English identifiers/comments/tests, Spanish UI copy verbatim from the source map (`specs/_source-maps/admin-status-account.md`, "map").

## Phase 1: Setup

- [x] T001 Create the empty structure `features/account-statement/{lib,mocks,components,__tests__}`, `app/(admin)/admin/estado-cuenta/listado/__tests__`, `shared/hooks/__tests__` (exists), `core/auth/__tests__` (exists)
- [x] T002 Extend the coverage `include` in `vitest.config.ts` with `features/account-statement/**/*.{ts,tsx}` and exclude `features/account-statement/index.ts`, `features/account-statement/server.ts`, `features/account-statement/mocks/fixtures.ts`

## Phase 2: Foundational (blocks all stories)

### Promotions

- [x] T003 [P] Failing tests `core/auth/__tests__/upstream.test.ts`: `bearer(token)` returns the Authorization header and `cache: "no-store"`; `toResponse` maps ok/typed failures (with and without body) to `{status, body?}`; `isSuccess` is true only for 2xx
- [x] T004 Move `features/profile/lib/upstream.ts` to `core/auth/upstream.ts` (`import "server-only"` not needed: pure); update `features/profile/client.ts` and `features/profile/actions.ts` imports to `@core/auth/upstream`; T003 green, `features/profile` tests green
- [x] T005 [P] Add `shared/hooks/__tests__/use-session-expired.test.tsx` first (red: module missing): pushes `loginHref(pathname + search)`; move `features/profile/components/use-session-expired.ts` to `shared/hooks/use-session-expired.ts` and update profile imports; green, profile tests green

### Feature foundations

- [x] T006 [P] Failing tests `features/account-statement/__tests__/mode.test.ts`: `live` only when `ACCOUNT_STATEMENT_API_MODE=live` AND `AUTH_API_MODE=live` (else false, one warning when live is ignored)
- [x] T007 Implement `features/account-statement/mode.ts` (`isLiveStatementApi`); T006 green
- [x] T008 [P] Failing tests `features/account-statement/__tests__/query.test.ts`: `parseStatementQuery` — page matching `^[1-9][0-9]{0,5}$` is that integer; letters, `0`, negative, decimals, empty, 7+ digits, arrays (first item) fall back to 1; `search` trimmed, cut to 100 chars, array first item, missing `""`; `statementHref({page, search})` = `/admin/estado-cuenta/listado` + `?page=N` only when `page > 1` + `search=` only when non-empty, URL-encoded, page first
- [x] T009 Implement `features/account-statement/types.ts` (data-model §2) and `features/account-statement/lib/query.ts`; T008 green
- [x] T010 [P] Failing tests `features/account-statement/__tests__/money.test.ts`: `formatUsd(1234.5)` = `USD 1,234.50`; `0` = `USD 0.00`; `-10` = `USD -10.00`; `1234567.891` = `USD 1,234,567.89`; `null` / `NaN` = `USD --`; `toAmount` accepts numbers and numeric strings (`"100.00"`), rejects `""`, `"abc"`, `undefined`, objects
- [x] T011 Implement `features/account-statement/lib/money.ts` (`toAmount`, `formatUsd` with `Intl.NumberFormat("es-PE")`); T010 green
- [x] T012 [P] Failing tests `features/account-statement/__tests__/mappers.test.ts`: `mapBalance` (numbers/strings/missing → `null`; `sanction_end` non-empty string else `null`; non-object → `null`); `mapOperationsPage(body, page)` (rows `{id: "<page>-<index>", number: string|number → string, description sanitised (a `<script>`/`onerror`/`style` is removed, `<b>` and `<br>` kept), date as received, amount via `toAmount`}`; `next` non-empty string → `hasNext`; `count` missing derived: `(page-1)*30+rows` when no next else `page*30+1`; `results` missing/not array → `null`; extra keys ignored)
- [x] T013 Implement `features/account-statement/lib/mappers.ts` (`import "server-only"`, uses `sanitizeRichText`); T012 green
- [x] T014 [P] Failing tests `features/account-statement/__tests__/range.test.ts`: `rangeLabel({page, rows, count})` → `1 – 30 de 75`, `31 – 60 de 75`, `61 – 75 de 75`, empty → `0 de 0`; `PAGE_SIZE` is 30; `hasPrevious(page)` / `hasNext` helpers
- [x] T015 Implement `features/account-statement/constants.ts` (paths, page size 30, debounce 500, max search 100, copy verbatim from map §2, pager Spanish labels, messages) and `features/account-statement/lib/range.ts`; T014 green
- [x] T016 [P] Failing tests `features/account-statement/__tests__/mock-backend.test.ts`: default token → 75 ops, page 1 = 30 rows with `next`, page 3 = 15 rows and `next: null`, page 4 → 404; per-user tokens same; zero-balance token → empty list and zero balances; sanctioned token → `sanction_end "31/12/2026"`; company token → 4 ops; unknown/expired token → 403; search is case-insensitive over number/description/date; `error-servidor` → 500; no `search` param blank; balance shape numbers and strings
- [x] T017 Implement `features/account-statement/mocks/fixtures.ts` and `mocks/mock-backend.ts` (`mockBalance`, `mockOperations`); T016 green
- [x] T018 [P] Failing tests `features/account-statement/__tests__/client.test.ts` (mock `@core/http-client` and the mode): `fetchBalance(token)` mock vs live paths (`/billing/balance/`, Bearer, no-store), 401/403 → `unauthorized`, other failure → `error`; `fetchOperations(token, {page, search})` live path `/billing/operations/?page=N[&search=Q]` (blank search not sent, search URL-encoded), success/`unauthorized`/`out-of-range` (404 on page > 1)/`error` (404 on page 1, non-array results, network)
- [x] T019 Implement `features/account-statement/client.ts` (server-only adapter, never throws); T018 green
- [x] T020 [P] Failing tests `features/account-statement/__tests__/load-statement-page.test.ts`: parallel reads; unauthorized from either read → `{status:"unauthorized"}`; balance error → `balance: null`; operations `out-of-range` → page 1 re-read; rows → `success`, none → `empty`, error → `error`; a search is passed through
- [x] T021 Implement `features/account-statement/server.ts` (`loadStatementPage`); T020 green
- [x] T022 Amend the env table of `.specify/memory/constitution.md` with the `ACCOUNT_STATEMENT_API_MODE` row (research R11), bump to 1.1.10 and update the Sync Impact Report; add the entry to `env.example`

## Phase 3: User Story 1 - See my balances and my operations (P1) MVP

**Goal**: the page renders balances, the sanction bar and the operations (table/cards) with all states.
**Independent test**: mock login, open the page, see three chips and 30 rows/cards.

- [x] T023 [P] [US1] Failing tests `__tests__/balance-chips.test.tsx`: three chips with labels "Saldo Contable", "Saldo Disponible", "Saldo Garantía", values `USD 1,500.50` etc.; `null` balance → `USD --` x3; colour classes (`#353845` dark, `#e1fe2f` lime, white with `#d6d8e1` border); layout classes (column gap 8, row gap 12 from 576px, `flex-1` below 992px, full width below 576px)
- [x] T024 [US1] Implement `components/balance-chips.tsx` and `components/statement-layout.ts`; T023 green
- [x] T025 [P] [US1] Failing tests `__tests__/sanction-bar.test.tsx`: renders "Cuenta suspendida hasta el: 31/12/2026" with the red background, icon `aria-hidden`, nothing when `sanctionEnd` is null/blank; `role="status"`
- [x] T026 [US1] Implement `components/sanction-bar.tsx`; T025 green
- [x] T027 [P] [US1] Failing tests `__tests__/operations-table.test.tsx`: `<table>` with headers "N° de comprobante", "Descripción", "Fecha", "Importe USD"; rows show number, sanitised HTML description (via `dangerouslySetInnerHTML`), date, `USD 1,234.50` / `USD --`; header `#2556f0` radius 8, row striping (`#f6f7f9` even / white odd), column widths 150/110/180, cells 12px justified
- [x] T028 [US1] Implement `components/operations-table.tsx`; T027 green
- [x] T029 [P] [US1] Failing tests `__tests__/operation-card.test.tsx`: "Fecha de movimiento:" with bold date, "N° de comprobante" + number, "Importe" + `USD 1,234.50`, "Descripción de la operación" + HTML; border `#ecedf2` radius 8 padding 16, header divider `#e8e8e8`; no download link
- [x] T030 [US1] Implement `components/operation-card.tsx`; T029 green
- [x] T031 [P] [US1] Failing tests `__tests__/operations-view.test.tsx` (mock `next/navigation`): both trees present (table wrapper `hidden min-[992px]:block`, cards wrapper `min-[992px]:hidden`, card grid 1 col / 2 cols from 768px); `empty` → "No hay resultados"; `error` → message + "Reintentar" calling `router.refresh()`; rows present in both trees
- [x] T032 [US1] Implement `components/operations-view.tsx` (client container, states), `components/statement-error.tsx`, `components/operations-cards.tsx` (list only, no "Ver más" yet); T031 green
- [x] T033 [P] [US1] Failing tests `__tests__/statement-page.test.tsx`: composition for success (sanction bar only when suspended, `h1` "Mi estado de cuenta", subtitle "Resumen claro de tus movimientos y saldo actual.", chips, view, community banner), balance `null`, error, empty; wrapper classes (max 888, `min-h-[70vh]`, paddings 40/32 and 80/80 from 992px, `pt-4` / `pt-8` content, column-reverse toolbar → row from 992px)
- [x] T034 [US1] Implement `components/statement-page.tsx` (server container) and `components/statement-skeleton.tsx`; T033 green; also `__tests__/statement-skeleton.test.tsx` (role status, aria-busy)
- [x] T035 [P] [US1] Failing tests `app/(admin)/admin/estado-cuenta/listado/__tests__/page.test.tsx` (mock server modules): guest → `redirect` to `loginHref(path + query)`; `unauthorized` → redirect to `/api/auth/expired?returnUrl=<path+query>`; success renders `StatementPage` with the parsed query; `metadata` = title `Estado de cuenta | Pasa La Posta`, noindex; `loading.test.tsx` renders the skeleton
- [x] T036 [US1] Implement `features/account-statement/metadata.ts`, `index.ts`, `app/(admin)/admin/estado-cuenta/listado/page.tsx` and `loading.tsx`; T035 green

## Phase 4: User Story 2 - Guests are sent to the login and come back (P1)

**Goal**: guard, redirects and noindex for the new route.
**Independent test**: no cookies, open the page, log in, land back on it.

- [x] T037 [P] [US2] Failing tests in `__tests__/proxy.test.ts`: `/admin/estado-cuenta/listado?page=2&search=x` without cookie → 307 to `/auth/login?returnUrl=<encoded path+query>`; with cookie → next (regression cases of 021 stay)
- [x] T038 [US2] Adjust `proxy.ts` only if T037 fails (the 021 matcher already covers `/admin/:path*`); otherwise T037 is a regression guard
- [x] T039 [P] [US2] Failing tests in the existing `app/__tests__/next-config.test.ts`: the three new rules — `/admin/estado-cuenta`, `/admin/estado-cuenta/:slug((?!listado$)[^/]+)`, `/admin/estado-cuenta/listado/:rest+` and `/admin/estado-cuenta/:slug((?!listado$)[^/]+)/:rest+` — redirect to `/admin/estado-cuenta/listado` (non-permanent); `listado` itself is untouched
- [x] T040 [US2] Add the redirects to `next.config.ts`; T039 green
- [x] T041 [P] [US2] Add regression assertions to `app/__tests__/sitemap.test.ts` / `robots.test.ts` (no `/admin/estado-cuenta` in the sitemap, `/admin` disallowed); expected green (021 already covers it)

## Phase 5: User Story 3 - Search my operations (P2)

**Goal**: debounced URL-driven search.
**Independent test**: type a term, the list filters and the URL has `search`.

- [x] T042 [P] [US3] Failing tests `__tests__/statement-navigation.test.tsx`: `navigate(query, "replace"|"push")` calls the router with `statementHref`, exposes `pending` during the transition
- [x] T043 [US3] Implement `components/statement-navigation.tsx` (client provider with `useTransition`); T042 green
- [x] T044 [P] [US3] Failing tests `__tests__/search-box.test.tsx` (fake timers): placeholder "Buscar...", accessible name, prefilled from `defaultValue`, magnifier icon; typing fires ONE `replace` 500 ms after the last input with the trimmed text and without `page`; unchanged text (same as URL) does nothing; blank clears `search`; `maxLength` 100; styles (`#f6f7f9`, radius 60, padding-left 48, 312px from 992px / 100% below); paste (input event) works
- [x] T045 [US3] Implement `components/search-box.tsx`; wire the provider and box into `statement-page.tsx`; T044 green
- [x] T046 [P] [US3] Add pending-state tests in `operations-view.test.tsx`: `pending` → `aria-busy`, skeleton rows on the table tree ("6 bars, 46px") and "Procesando" spinner on the card tree
- [x] T047 [US3] Implement `components/list-pending.tsx` and wire it in `operations-view.tsx`; T046 green

## Phase 6: User Story 4 - Browse pages and load more (P2)

**Goal**: pager (table) and "Ver más" (cards).
**Independent test**: next page via URL; "Ver más" appends 30 rows and disappears at the end.

- [x] T048 [P] [US4] Failing tests `__tests__/pager.test.tsx`: "Elementos por página: 30", range `1 – 30 de 75`, buttons "Página anterior" / "Página siguiente" (aria-labels), previous disabled on page 1, next disabled without next page, clicks call `onNavigate(page ± 1)`, `0 de 0` when empty
- [x] T049 [US4] Implement `components/pager.tsx`; wire into `operations-view.tsx` (push navigation); T048 green
- [x] T050 [P] [US4] Failing tests in `__tests__/actions.test.ts` for `loadMoreOperations`: no session → `unauthenticated`; invalid page (`1`, `0`, `1.5`, `"x"`, > 999999) or non-string search → `unknown` without calling upstream; success → sanitised operations + `hasNext`; 401/403 → session cleared + `unauthenticated`; 404/error → `unknown`; search trimmed and cut to 100
- [x] T051 [US4] Implement `features/account-statement/actions.ts`; T050 green
- [x] T052 [P] [US4] Failing tests `__tests__/operations-cards.test.tsx` (mock the action and `useSessionExpired`): "Ver más" shown only when `hasNext`; press → spinner replaces the link, action called with `{page: page+1, search}`, rows appended, link hidden when `hasNext` false; double press calls once; `unauthenticated` → session-expired handler; `unknown` → `toast.error("Error al procesar datos")` and the link stays; remount (key change) resets appended rows
- [x] T053 [US4] Implement "Ver más" in `components/operations-cards.tsx` (`key` per `page|search` in the container); T052 green
- [x] T054 [P] [US4] Failing tests in `operations-view.test.tsx`: cards start at the URL page (first cards = that page's rows), the container passes the key so a search/page change resets the appended rows

## Phase 7: User Story 5 - Recharge note and layout (P3)

**Goal**: note copy, links and geometry.
**Independent test**: links open in new tabs; layout classes match the map.

- [x] T055 [P] [US5] Failing tests `__tests__/recharge-note.test.tsx`: title "¿No tienes saldo disponible?", intro, three numbered options verbatim (map §2.6), `www.viabcp.com` link (`https://www.viabcp.com/`, `target=_blank`, `rel="noopener noreferrer"`), "Recargar saldo" → `/admin/recargar-saldo`, button "Cómo recargar saldo" → `https://www.youtube.com/watch?v=G61ejOfDRhc` new tab, decimal list style, layout classes (`min-[992px]:pt-10`, row from 992px, gap 32, button full width below 992px / `min-w-[240px]` from 992px)
- [x] T056 [US5] Implement `components/recharge-note.tsx`; wire it in `statement-page.tsx`; T055 green
- [x] T057 [US5] Layout review against map §2 (content max 888, paddings, table content `32 0 40`, note spacing, 48px rhythm with the community banner) in `components/statement-layout.ts`; add class assertions to `statement-page.test.tsx` first (red), then adjust

## Phase 8: E2E, polish and gates

- [x] T058 [P] Write `e2e/estado-cuenta.spec.ts` (red until built): guest redirect and return; noindex meta; chips and 30 rows at 1440; pager next/previous and URL; search filters and URL, `sin-resultados`, `error-servidor` retry; mobile cards and "Ver más" to the end; sanctioned bar; zero-balance empty; `/admin/estado-cuenta` and `/x` redirect; browser never calls `api.pasalaposta.com`; no horizontal scroll at 375
- [x] T059 Run the whole vitest suite (`npx vitest run`) and fix regressions (profile tests after the promotions included)
- [x] T060 Coverage: `npx vitest run --coverage`; every new/changed file >= 80% (statements/branches/functions/lines); add tests where short
- [x] T061 `npx tsc --noEmit` clean
- [x] T062 `npm run lint -- --max-warnings=0` clean
- [x] T063 Mock production build: `AUTH_API_MODE= ACCOUNT_STATEMENT_API_MODE= npx next build`
- [x] T064 Start `next start -p 3700` (record the PID by `lsof -ti tcp:3700`), run `PLAYWRIGHT_BASE_URL=http://localhost:3700 npx playwright test e2e/estado-cuenta.spec.ts --repeat-each=3` with a scratch config that has no `webServer`
- [x] T065 Regression: run all existing e2e specs against `:3700` (same scratch config)
- [x] T066 Parity (GET only) at 1440/1024/768/375: production guest redirect and shell vs local; local authenticated page measured against the legacy SCSS numbers (map §2); save notes in the scratchpad, fix deltas
- [x] T067 Lighthouse mobile on `/admin/estado-cuenta/listado` (authenticated mock cookie); record scores in `.lighthouse/estado-cuenta.json`
- [x] T068 Stop the `:3700` server by PID; clean scratch files, `coverage/`, extra `.lighthouse` files not meant to stay, and restore `test-results/` to its original state (`git status` review); mark all tasks `[x]`

## Implementation notes (2026-09-26)

- Gates: vitest 377 files / 2862 tests green; every new/changed file >= 80% (lowest: `operations-cards.tsx` 93%); `tsc` and `lint --max-warnings=0` clean; mock `next build` green; feature e2e 16 tests x3 = 48/48 on `:3700`.
- Regression e2e: 296 passed, 1 skipped, 7 failed, none in this feature. 5 need the home page's `load` event, which never fires in this sandbox (S3 images stay pending); 1 (multiples favorites) passed on rerun; 1 (`subastas.spec.ts:473`, fake-clock pre-offer) fails in this environment and touches nothing changed here (baseline build was not possible: Turbopack refuses a symlinked `node_modules`).
- Parity numbers recorded from the built page: header row 56px, rows 52px, columns 150/448/110/180 at 888px, search 312x50 from 992px, pager 56px, chips 232px each at 768px, radii 8px (the site's `rounded-lg` is 12px, so arbitrary `rounded-[8px]` is used), shell heights 161/176px equal to production.
- Lighthouse mobile (authenticated mock cookie) `.lighthouse/estado-cuenta.json`: performance 0.87 (the untouched `/admin/perfil` scores the same 0.87 in this environment: lab LCP 4.1 s, observed LCP 57 ms), accessibility 1.00, best practices 1.00, SEO 0.58 (only `is-crawlable`, by design: noindex; plus `link-text` of the shared banner's "Click aquí").
- T058: the e2e spec was written after the components (no literal red run); its first run had two selector problems, fixed in the spec.

## Dependencies and order

- Phase 1 -> Phase 2 -> stories. Within Phase 2: T003-T005 (promotions), T006-T021 (feature foundations) are mutually parallel groups except T019 needs T007/T011/T013/T017 and T021 needs T019.
- US1 needs Phase 2. US2 needs only the existing 021 guard (independent of US1 code except T039-T040 which are pure config). US3, US4 need US1's `operations-view` (T032); US3 and US4 share `statement-navigation` (T043): do US3 first. US5 is independent of US3/US4 (needs T034 only).
- Every implementation task depends on its preceding test task. E2E (T058) can be written after US1 and finished after US5.

## Parallel examples

- Phase 2: T003, T005, T006, T008, T010, T012, T014, T016 can be written in parallel (different test files); implementations follow.
- US1: T023, T025, T027, T029 (tests) in parallel, then implementations.

## Implementation strategy

MVP = Phase 1 + 2 + US1 + US2 (a guarded page with balances and a list). Then US3, US4, US5, then Phase 8 gates. Each story is verified with its independent test before moving on.
