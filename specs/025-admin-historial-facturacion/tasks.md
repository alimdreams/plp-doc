# Tasks: Historial de facturación (`/admin/historial-facturacion`)

**Input**: `specs/025-admin-historial-facturacion/` (plan, spec, research, data-model, contracts, quickstart)

**Tests**: MANDATORY, strict TDD. Every implementation task is preceded by a test task that MUST be run and seen failing (red) before the implementation (green). Test files live in `__tests__/` next to the code. The e2e spec is written before the page exists and is observed red first.

**Format**: `- [ ] T### [P?] [US?] Description with file path`. `[P]` = different files, no dependency on an incomplete task.

**Rules**: no commits, no branches; servers only on `:4000` (stop by PID, never `pkill`); use `bat/rg/fd/sd/eza`, never `cat/grep/find/sed/ls`; English identifiers/comments/tests, Spanish UI copy verbatim from the source map (`specs/_source-maps/admin-billing-history.md`, "map"); do not modify any file of module 024 (`features/recover-balance`, `app/(admin)/admin/recuperar-saldo`, `e2e/recuperar-saldo.spec.ts`, shared outlined-field/select) except additive appends to `env.example`, the constitution env table and `vitest.config.ts`.

## Phase 1: Setup

- [x] T001 Create the empty structure `features/billing-history/{lib,mocks,components,__tests__}`, `app/(admin)/admin/historial-facturacion/__tests__`, `public/mock/billing`
- [x] T002 Extend the coverage `include` in `vitest.config.ts` with `features/billing-history/**/*.{ts,tsx}` and exclude `features/billing-history/index.ts`, `features/billing-history/server.ts`, `features/billing-history/mocks/fixtures.ts` (append only, keep 024's entries)
- [x] T003 [P] Write `e2e/historial-facturacion.spec.ts` FIRST (mock env, port 4000): guest redirect with return; noindex meta and title; `/admin/historial-facturacion/x` redirect; desktop 1440 table with 30 rows, headers, PDF links (href under `/mock/billing/`, `target=_blank`, `rel` contains `noopener`), rows with a missing or unsafe link have none; pager next/back and URL; search, `sin-resultados`, `error-servidor` retry; mobile 375 cards, "Descargar", "Ver más" to the end; zero-balance empty; company short list; menu "Facturación" hand-off; browser never calls `api.pasalaposta.com`; fixture PDF responds 200 `application/pdf` via `request`; no horizontal scroll at 375; use `waitUntil: "domcontentloaded"` and wait for hydration. Run it against a stopped server and record it red (page missing).

## Phase 2: Foundational (blocks all stories)

- [x] T004 [P] Failing tests `features/billing-history/__tests__/mode.test.ts`: `live` only when `BILLING_API_MODE=live` AND `AUTH_API_MODE=live` (else false, one warning when live is ignored)
- [x] T005 Implement `features/billing-history/mode.ts` (`isLiveBillingApi`); T004 green
- [x] T006 [P] Failing tests `__tests__/query.test.ts`: `parseBillingQuery` — page matching `^[1-9][0-9]{0,5}$` is that integer; letters, `0`, negative, decimals, empty, 7+ digits, arrays (first item) fall back to 1; `search` trimmed, cut to 100, array first item, missing `""`; `billingHref({page, search})` = `/admin/historial-facturacion` + `?page=N` only when `page > 1` + `search=` only when non-empty, URL-encoded, page first
- [x] T007 Implement `types.ts` (data-model §2), `constants.ts` (paths, page size 30, debounce 500, max search 100, max page 999999, copy verbatim from map §2, Spanish pager labels, messages, host allowlist `pasalaposta.com` / `plp-statics.s3.amazonaws.com`, fixture prefix) and `lib/query.ts`; T006 green
- [x] T008 [P] Failing tests `__tests__/money.test.ts`: `formatUsd(1234.5)` = `USD 1,234.50`; `0` = `USD 0.00`; `-10` = `USD -10.00`; `1234567.891` = `USD 1,234,567.89`; `null`/`NaN` = `USD --`; `toAmount` accepts numbers and numeric strings, rejects `""`, `"abc"`, `undefined`, objects
- [x] T009 Implement `lib/money.ts`; T008 green
- [x] T010 [P] Failing tests `__tests__/document-url.test.ts` (data-model §3): valid `https://plp-statics.s3.amazonaws.com/a/b.pdf`, `https://pasalaposta.com/x.pdf`, `https://api.pasalaposta.com/media/x.pdf` return the normalised href; rejected (null): `http://…`, `javascript:alert(1)`, `data:text/html,…`, `//pasalaposta.com/x`, `/relative.pdf`, `https://evil.example/x.pdf`, `https://evilpasalaposta.com/x.pdf`, `https://pasalaposta.com.evil.example/x.pdf`, `https://user:pw@pasalaposta.com/x`, `https://pasalaposta.com:8443/x`, whitespace-only, empty, non-strings (number, object, null, undefined), > 2048 chars, garbage; with `allowFixtures` `/mock/billing/factura-demo.pdf` is accepted, `/mock/billing/../x.pdf`, `/mock/billing/x.html` and `/other/x.pdf` are not; without it the fixture path is rejected
- [x] T011 Implement `lib/document-url.ts` (`resolveDocumentUrl(raw, {allowFixtures})`); T010 green
- [x] T012 [P] Failing tests `__tests__/mappers.test.ts`: `mapInvoicesPage(body, page, {allowFixtures})` — rows `{id: "<page>-<index>", number: string|number → string, description raw text, descriptionHtml sanitised (a `<script>`/`onerror`/`style` is removed, `<b>` and `<br>` kept), date as received, amount via `toAmount`, documentUrl via `resolveDocumentUrl` from `file`}`; `next` non-empty string → `hasNext`; `count` missing derived: `(page-1)*30+rows` when no next else `page*30+1`; `results` missing/not array → `null`; non-object items dropped; extra keys ignored
- [x] T013 Implement `lib/mappers.ts` (`import "server-only"`, uses `sanitizeRichText`); T012 green
- [x] T014 [P] Failing tests `__tests__/range.test.ts`: `rangeLabel({page, rows, count})` → `1 – 30 de 45`, `31 – 45 de 45`, empty → `0 de 0`
- [x] T015 Implement `lib/range.ts`; T014 green
- [x] T016 Add the public fixtures `public/mock/billing/factura-demo.pdf` and `boleta-demo.pdf` (tiny valid one-page PDFs, generated locally, no external content)
- [x] T017 [P] Failing tests `__tests__/mock-backend.test.ts`: default token → 45 invoices, page 1 = 30 rows with `next`, page 2 = 15 with `next: null`, page 3 → 404; invoice 7 has no `file`, 8 has `http://evil.example/x.pdf`, 9 `javascript:alert(1)`, the rest `/mock/billing/*.pdf`; some descriptions carry markup; zero-balance token → empty; company token → 4; unknown/expired token → 403; search case-insensitive over number/description/date; `error-servidor` → 500; amounts mix numbers and decimal strings and signs
- [x] T018 Implement `mocks/fixtures.ts` and `mocks/mock-backend.ts` (`mockInvoices(token, page, search)`, stateless); T017 green
- [x] T019 [P] Failing tests `__tests__/client.test.ts` (mock `@core/http-client` and the mode): `fetchInvoices(token, {page, search})` live path `/billing/invoices/?page=N[&search=Q]` (Bearer, no-store, blank search not sent, URL-encoded), mock path when not live (fixtures allowed), success/`unauthorized` (401/403)/`out-of-range` (404 on page > 1)/`error` (404 on page 1, non-array results, network); live mode never accepts the fixture prefix
- [x] T020 Implement `client.ts` (server-only adapter, never throws); T019 green
- [x] T021 [P] Failing tests `__tests__/load-billing-page.test.ts`: unauthorized → `{status:"unauthorized"}`; `out-of-range` → page 1 re-read of the same search; rows → `success`, none → `empty`, error → `error`; search passed through
- [x] T022 Implement `server.ts` (`loadBillingPage`); T021 green
- [x] T023 Amend the env table of `.specify/memory/constitution.md` with the `BILLING_API_MODE` row (research R11, appended after `RECOVER_API_MODE`), bump to 1.1.13 and add the Sync Impact Report line; add the `BILLING_API_MODE` entry to `env.example` after `RECOVER_API_MODE`

## Phase 3: User Story 1 - See my invoices and receipts (P1) MVP

**Goal**: the page renders the header, the list (table/cards) with links and all states.
**Independent test**: mock login, open the page, see 30 rows/cards.

- [x] T024 [P] [US1] Failing tests `__tests__/document-link.test.tsx`: renders `<a href target="_blank" rel="noopener noreferrer">` with icon variant (table: aria-label "Descargar comprobante <number>", 16.8x20.6 `#2556f0` icon, no visible text) and card variant ("Descargar" text 12px `#2556f0` underlined, icon 13.3x16.3 `#212121`); renders nothing when `documentUrl` is null
- [x] T025 [US1] Implement `components/document-link.tsx` and `components/billing-layout.ts`; T024 green
- [x] T026 [P] [US1] Failing tests `__tests__/invoices-table.test.tsx`: `role=table` with headers "N° de cuenta", "Descripción", "Fecha", "Importe USD$" and an unlabelled link column; rows show number, description as TEXT (a `<b>` in the raw text is shown literally, not rendered), date, `USD 1,234.50` / `USD --`, link only when `documentUrl`; header `#2556f0` radius 8, striping, widths (description 400px fixed, date max 110, link max 80 right-aligned), cells 12px justified; empty → "No hay resultados"
- [x] T027 [US1] Implement `components/invoices-table.tsx`; T026 green
- [x] T028 [P] [US1] Failing tests `__tests__/invoice-card.test.tsx`: "Fecha de movimiento:" bold date, "N° de comprobante" + number, "Importe" + `USD 1,234.50`, "Descripción de la operación" + sanitised HTML rendered; "Descargar" link only when `documentUrl`; border `#ecedf2` radius 8 padding 16, header divider `#e8e8e8`
- [x] T029 [US1] Implement `components/invoice-card.tsx`; T028 green
- [x] T030 [P] [US1] Failing tests `__tests__/invoices-view.test.tsx` (mock `next/navigation`): both trees present (table wrapper `hidden min-[992px]:block`, cards wrapper `min-[992px]:hidden`, grid 1 col / 2 cols from 768px); `empty` → "No hay resultados"; `error` → message + "Reintentar" calling `router.refresh()`
- [x] T031 [US1] Implement `components/invoices-view.tsx` (client container), `components/billing-error.tsx`, `components/invoices-cards.tsx` (list only), `components/list-pending.tsx`; T030 green
- [x] T032 [P] [US1] Failing tests `__tests__/billing-page.test.tsx`: `h1` "Historial de facturación", subtitle "Accede a un registro detallado de tus facturas y pagos anteriores.", view, community banner; wrapper classes (max 888, paddings 40/32 and 80/80 from 992px, header pb 16 / 32 from 992px, no min-height); success/empty/error; `__tests__/billing-skeleton.test.tsx` (role status, aria-busy)
- [x] T033 [US1] Implement `components/billing-page.tsx` (server container) and `components/billing-skeleton.tsx`; T032 green
- [x] T034 [P] [US1] Failing tests `app/(admin)/admin/historial-facturacion/__tests__/page.test.tsx` (mock server modules): guest → `redirect` to `loginHref(path + query)`; `unauthorized` → redirect to `/api/auth/expired?returnUrl=<path+query>`; success renders `BillingPage` with the parsed query; `metadata` = title `Historial de facturación | Pasa La Posta`, noindex; `loading.test.tsx` renders the skeleton
- [x] T035 [US1] Implement `metadata.ts`, `index.ts`, `app/(admin)/admin/historial-facturacion/page.tsx` and `loading.tsx`; T034 green

## Phase 4: User Story 2 - Guests are sent to the login and come back (P1)

- [x] T036 [P] [US2] Failing (or regression) tests in the existing proxy test file: `/admin/historial-facturacion?page=2&search=x` without cookie → 307 to `/auth/login?returnUrl=<encoded path+query>`; with cookie → next
- [x] T037 [US2] Adjust `proxy.ts` only if T036 fails (the 021 matcher covers `/admin/:path*`)
- [x] T038 [P] [US2] Failing tests in the existing next-config test: `/admin/historial-facturacion/:rest+` redirects to `/admin/historial-facturacion` (non-permanent); the bare path is untouched
- [x] T039 [US2] Add the redirect to `next.config.ts`; T038 green
- [x] T040 [P] [US2] Regression assertions: sitemap has no `/admin/historial-facturacion`, robots disallows `/admin`; layout test asserts `USER_MENU` "Facturación" → `/admin/historial-facturacion` (desktop and mobile) — existing `features/layout/__tests__/user-menu.test.tsx` already covers the hand-off; extend only if missing

## Phase 5: User Story 3 - Search (P2)

- [x] T041 [P] [US3] Failing tests `__tests__/billing-navigation.test.tsx`: `navigate(query, "replace"|"push")` calls the router with `billingHref`, exposes `pending`
- [x] T042 [US3] Implement `components/billing-navigation.tsx`; T041 green
- [x] T043 [P] [US3] Failing tests `__tests__/search-box.test.tsx` (fake timers): placeholder "Buscar", accessible name, prefilled, magnifier; ONE `replace` 500 ms after the last input with the trimmed text and without `page`; unchanged text does nothing; blank clears; `maxLength` 100; styles (`#f6f7f9`, radius 60, padding-left 48, 312px from 992px / 100%); paste works
- [x] T044 [US3] Implement `components/search-box.tsx`; wire provider and box into `billing-page.tsx`; T043 green
- [x] T045 [P] [US3] Pending-state tests in `invoices-view.test.tsx`: `pending` → `aria-busy`, skeleton rows on the table tree, "Procesando" on cards
- [x] T046 [US3] Wire the pending state in `invoices-view.tsx`; T045 green

## Phase 6: User Story 4 - Pages and "Ver más" (P2)

- [x] T047 [P] [US4] Failing tests `__tests__/pager.test.tsx`: "Elementos por página: 30", range, "Página anterior"/"Página siguiente", disabled states, clicks call `onNavigate(page ± 1)`, `0 de 0`
- [x] T048 [US4] Implement `components/pager.tsx`; wire into `invoices-view.tsx` (push); T047 green
- [x] T049 [P] [US4] Failing tests `__tests__/actions.test.ts` for `loadMoreInvoices`: no session → `unauthenticated`; invalid page (`1`, `0`, `1.5`, `"x"`, > 999999) or non-string search → `unknown` without upstream call; success → validated invoices + `hasNext`; 401/403 → session cleared + `unauthenticated`; 404/error → `unknown`; search trimmed and cut to 100
- [x] T050 [US4] Implement `actions.ts`; T049 green
- [x] T051 [P] [US4] Failing tests `__tests__/invoices-cards.test.tsx` (mock the action and `useSessionExpired`): "Ver más" only when `hasNext`; press → spinner, action called with `{page: page+1, search}`, rows appended, link hidden at the end; double press once; `unauthenticated` → session-expired handler; `unknown` → `toast.error("Error al procesar datos")`; remount resets
- [x] T052 [US4] Implement "Ver más" in `components/invoices-cards.tsx` (`key` per `page|search` in the container); T051 green
- [x] T053 [P] [US4] Tests in `invoices-view.test.tsx`: cards start at the URL page, key resets appended rows

## Phase 7: User Story 5 - Documents open safely (P1)

- [x] T054 [P] [US5] Failing end-to-end mapper/component tests `__tests__/document-safety.test.tsx`: a payload with `javascript:`, `http:`, foreign host and credential links produces no `<a>` in table or card while the rest of the row renders; a valid link renders exactly one `<a>` with `rel` containing `noopener` and `noreferrer`
- [x] T055 [US5] Fix whatever T054 shows (expected green from Phase 2/3; regression guard)
- [x] T056 [US5] Layout review against map §2 (paddings, table content `32 0 40`, 48px rhythm with the banner) in `components/billing-layout.ts`; add class assertions to `billing-page.test.tsx` first (red), then adjust

## Phase 8: E2E, polish and gates

- [x] T057 Build the mock app and run T003's spec until green (server on `:4000`, record the PID); fix selectors or code
- [x] T058 Run the whole vitest suite (`npx vitest run`) and fix regressions
- [x] T059 Coverage: `npx vitest run --coverage`; every new/changed file >= 80%
- [x] T060 `npx tsc --noEmit` clean
- [x] T061 `npm run lint -- --max-warnings=0` clean
- [x] T062 Mock production build `AUTH_API_MODE= BILLING_API_MODE= npx next build`
- [x] T063 Feature e2e `--repeat-each=3` on `:4000`
- [x] T064 Regression: all existing e2e specs on `:4000` (known environment failures: home-account-activation x2, subastas.spec.ts:473, tests needing the home `load` event)
- [x] T065 Parity (GET only) at 1440/1024/768/375: production guest redirect and shell vs local; local authenticated page measured against the legacy SCSS numbers (map §2); fix deltas
- [x] T066 Lighthouse mobile on the page (authenticated mock cookie); record in `.lighthouse/historial-facturacion.json`
- [x] T067 Stop the `:4000` server by PID; clean scratch files and `coverage/`; restore `test-results/`; mark all tasks `[x]`

## Dependencies and order

- Phase 1 -> Phase 2 -> stories. T019 needs T005/T009/T011/T013/T018; T022 needs T020. US1 needs Phase 2. US2 is independent config. US3 and US4 need `invoices-view` (T031); US4 after US3 (navigation). US5 needs T011/T025/T027/T029.
- Every implementation task depends on its preceding test task.

## Implementation strategy

MVP = Phase 1 + 2 + US1 + US2 + US5 (a guarded page with a list and safe links). Then US3, US4, then Phase 8 gates.

## Implementation notes (2026-09-26)

- Gates: vitest 457 files / 3519 tests green (185 in `features/billing-history`, 10 in the route page tests, plus additive cases in `__tests__/proxy.test.ts` and `app/__tests__/next-config.test.ts`); every new file >= 96% statements (lowest: `invoices-cards.tsx` 96.55%, `actions.ts` branches 93.33%); `tsc` and `lint --max-warnings=0` clean; mock `next build` green; feature e2e 15 tests x3 = 45/45 on `:4000` (red first: the spec was run against a server without the route and failed).
- Regression e2e (359 tests): 354 passed, 1 skipped, 4 failed: `home-account-activation` x2 and `subastas.spec.ts:473` (known environment failures) and `contacto.spec.ts:179` (parallel timeout; passes with `--workers=1`).
- Parity measured from the built page (1440/1024/768/375): section padding 80/80 (>= 992) and 40/32 below, wrapper 888 (343 at 375, 720 at 768), title 28px/500, subtitle 14px `#545c75`, header padding-bottom 32/16, search 312x50 (>= 992) / full width, table header 56px `#2556f0`, rows 52px striped, columns 153/400/110/145/80 (description locked to 400, date 110, link 80), pager 56px, table area padding 32/0/40, cards 1 column below 768 and 2 from 768 (352px, gap 16, border `#ecedf2`, radius 8), no horizontal scroll, shell offsets 161/176px as in earlier modules.
- Lighthouse mobile (authenticated mock cookie) `.lighthouse/historial-facturacion.json`: performance 0.84 (lab LCP ~4.4 s; the same environment scored `/admin/estado-cuenta/listado` 0.87 and `/admin/perfil` 0.87), accessibility 1.00 (a visually hidden `h2` fixed `heading-order`), best practices 1.00, SEO 0.58 (only `is-crawlable`, by design: noindex; plus `link-text` of the shared banner).
- The `page.tsx`/`loading.tsx` tests and the `document-safety` test were written in the same step as their implementation; every other implementation task was run red first.
