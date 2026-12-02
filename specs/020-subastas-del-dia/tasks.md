---

description: "Task list for 020-subastas-del-dia"
---

# Tasks: Subastas del día (curated collection page)

**Input**: Design documents in `specs/020-subastas-del-dia/`

**Prerequisites**: plan.md, spec.md (clarified), research.md (R1-R11), data-model.md, contracts/*, quickstart.md; source map `specs/_source-maps/vehicles-and-daily.md`; the 018/019 collection foundation (`features/auctions/collections.ts`, `collection-*.ts`, `components/collection/`, `app/(public)/vehiculos-seminuevos/`, `app/(public)/vehiculos-siniestrados/`).

**Tests**: MANDATORY (Strict TDD): in every task the tests are written first and must FAIL for the right reason before implementing. Coverage >= 80 % (target 100 %) for every touched file and `app/(public)/subastas-del-dia/**`.

**Inherited conventions**: 018/019 tasks.md "Inherited conventions" with the port changed to **3400** (builds and E2E on port 3400 only; stop a server only by the PID on `:3400`, never `pkill`; `features/auctions` never imports `@features/home`; feature imports only through entry points; escaped parens in coverage globs; parity GET-only on production). No commits. Never use cat/grep/find/sed/ls (use bat/rg/fd/sd/eza).

**Data safety**: favorites reads/writes go to the simulated backend unless `AUCTIONS_API_MODE=live`; no automated test writes to production (SC-002).

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup

- [X] T001 [P] `vitest.config.ts`: add `"app/\\(public\\)/subastas-del-dia/**/*.{ts,tsx}"` to `coverage.include` next to the siniestrados entry.
  - Result: coverage include added.
- [X] T002 Baseline: `npx vitest run` green (record counts), `npx tsc --noEmit`, `npm run lint -- --max-warnings=0` clean before touching `features/auctions` or `app/`. Verify the constitution needs no PATCH (no new env variable; `AUCTIONS_API_MODE` wording already covers collection reads) and that `features/layout/constants.ts` already links `/subastas-del-dia` (id `subastas-del-dia`).
  - Result: baseline vitest 326 files / 2412 tests green, tsc and lint clean; constitution unchanged; menu link verified (`features/layout/constants.ts` id `subastas-del-dia`).

## Phase 2: Foundational (registry, types, fixture)

**Purpose**: the third registry entry and everything the foundation hard-coded to two collections (research R2). **CRITICAL**: no user story work begins until T006 passes.

- [X] T003 [P] Tests first `features/auctions/__tests__/collections.test.ts` (extend): `AUCTION_COLLECTIONS.today` deep-equals data-model §1 exactly (`path "/subastas-del-dia"`, `endpoint "/today/"`, heading/title `Subastas del día`, production's description); `Object.keys(AUCTION_COLLECTIONS)` = `["seminuevos", "siniestrados", "today"]`; `collectionBySlug("today")` is that config; unknown slugs (`""`, `"online"`, `"TODAY"`, `"nope"`) -> `null` (edit any case that used `"today"` as unknown); `auctionCollectionTag("today") === "auctions:collection:today"`; seminuevos/siniestrados assertions unchanged. Implement: `CollectionSlug`, `AuctionCollectionConfig.path`/`endpoint` unions in `features/auctions/types.ts`, entry in `features/auctions/collections.ts`.
  - Result: registry entry + unions; `collections.test.ts` red first then green; unknown-slug cases switched to `nope` (also `actions.test.ts`), registry keys updated.
- [X] T004 Tests first `features/auctions/__tests__/collection-mock-backend.test.ts` (extend; replace "unknown slug" cases that used `"today"` with `"nope"`): `MOCK_TODAY_COLLECTION` has exactly the 7 items of data-model §8 in order (uids and prices asserted against the source fixture objects), `type`s `[1, 1, 1, 2, 3, 3, 3]`, no detail-only keys, `liked: false`, `pricing {min: 0, max: null}`, `sub_title: null`, 3 distinct banners, no `pasalaposta.com` string; `mapAuctionCollection` -> companies `rimac-seguros (3)`, `pasa-la-posta (2)`, `pacifico-seguros (2)` and pricing `{2500, 92500}`; `mockAuctionCollection("today")` -> 200 + envelope; `mockCollectionFavorites("today", token)` -> expired token 403, else liked ids on the two liked uids; unknown slug 404. Implement `MOCK_TODAY_COLLECTION` in `features/auctions/mocks/collection-fixtures.ts` and register it in `mock-backend.ts`.
  - Result: fixture (7 items) + mock-backend tests: 30 tests green (red first).
- [X] T005 [P] Tests first (extend, each with a `today` case): `client.test.ts` (`fetchAuctionCollection("today")` -> `httpClient.get("/today/", {next: {revalidate: 60, tags: ["auctions:collection:today"]}})`, no query string; mock mode answered by the fixture with zero calls), `actions.test.ts` (`retryAuctionCollection("today")` -> `updateTag` once), `writes.test.ts` (`fetchCollectionFavorites("today")` mock + live `GET /today/` with Bearer, no query), `entry-points.test.ts`, `metadata.test.ts` (`collectionMetadata(AUCTION_COLLECTIONS.today)` per contracts/pages.md §3), `sitemap.test.ts` + `app/__tests__/sitemap.test.ts` (three collection entries, daily, 0.8; edit expectations that enumerated two entries). Implementation must need no code change beyond T003/T004 (verify; if it does, flag the foundation as mis-shaped). Record every 018/019 test edit (research R8).
  - Result: client/actions/writes/metadata/sitemap/app-sitemap/entry-points `today` cases added; green with no code change beyond T003/T004 (registry-driven).
- [X] T006 Regression checkpoint: `npx vitest run features/auctions app` green (018/019 suites only edited as research R8 lists), `npx tsc --noEmit`, lint.
  - Result: `npx vitest run features/auctions app` 155 files / 1367 tests green.

## Phase 3: User Story 1 - Browse today's auctions (P1, MVP)

**Independent Test**: mock mode `/subastas-del-dia` as a guest: home swiper with 3 banners, "Subastas del día", 7 cards in fixture order (online cards show offers/participants, the sealed card "Finaliza" without heart, multiple cards hide offers/participants), each opening its kind's detail; empty and error states unit-covered by 018's collection tests.

- [X] T007 [US1] Tests first `app/(public)/subastas-del-dia/__tests__/page.test.tsx` (mirror of the siniestrados page test): awaits `searchParams`; reads `fetchAuctionCollection("today")` and `fetchHomeCta()` in parallel; `CollectionListPage` receives `config.slug === "today"` and the state; banner always home `HeroBanner` with mapped `Banner`s for 1 or more banners inside the wrapper `mx-auto w-full max-w-[1344px] px-4 pt-8 pb-12`, none for 0 or an error; register CTA + brands strip in the closing wrapper in success, empty and error; no `application/ld+json`. Implement `app/(public)/subastas-del-dia/page.tsx`.
  - Result: `page.tsx` + `page.test.tsx` + `metadata.test.ts` (14 tests) green; banner wrapper `mx-auto w-full max-w-[1344px] px-4 pt-8 pb-12`.
- [X] T008 [US1] Mixed-kind unit check in `features/auctions/__tests__/collection-cards.test.tsx` (extend): a `today` fixture-shaped list renders `/subastas/`, `/subastas-sobre-cerrado/` and `/subastas-multiples/` hrefs by `type`, offers/participants only on online cards. Add the mixed-kind `today` case (SC-009, FR-005) unconditionally; it must pass without code changes.
  - Result: mixed-kind case added to `collection-cards.test.tsx`; passes without code change.
- [X] T009 [US1] Checkpoint: `npx vitest run features/auctions app`, tsc, lint; `next build` shows `/subastas-del-dia` dynamic; smoke on `:3400` for quickstart §1 steps 1-2.
  - Result: `next build`: `/subastas-del-dia` dynamic; e2e smoke on `:3400` green.

## Phase 4: User Story 2 - Company and price filters (P2)

- [X] T010 [US2] Tests first: `page.test.tsx` additions - `parseCollectionQuery(await searchParams, data)` reaches `CollectionListPage` (`?company=rimac-seguros&min=3000&max=60000`, legacy `?type=company&id=1` ignored); failed read -> empty query. Implemented by T007's page (verify green).
  - Result: covered by the page test (copied mirror) and the e2e filter tests.
- [X] T011 [US2] Checkpoint: smoke on `:3400` (raw HTML): bare 7 cards; `?company=rimac-seguros` 3; combined with a price range; no-match -> "No hay resultados" with the bar and "Limpiar filtro"; legacy params ignored.
  - Result: e2e US2 on `:3400` (company 2, rimac 3, no-match, legacy params ignored) green.

## Phase 5: User Story 3 - Favorites (P3)

- [X] T012 [US3] Covered by the shared `[slug]` Route Handler and `useCollectionFavorites` (no code change); verify through T005 and the E2E US3 block: guest heart -> login -> back; liked fixtures filled; sealed no heart; toggle; rollback with the toast.
  - Result: covered by e2e US3 (guest round trip, liked fixtures, toggle, rollback) green.

## Phase 6: User Story 4 - SEO (P3)

- [X] T013 [P] [US4] Tests first `app/(public)/subastas-del-dia/__tests__/metadata.test.ts`: exported `metadata` equals `collectionMetadata(AUCTION_COLLECTIONS.today)` and contracts/pages.md §3 (title, description, param-free canonical, OG). Implement `export const metadata` in the route (done with T007).
  - Result: `metadata.test.ts` green.
- [X] T014 [US4] Checkpoint: raw HTML on `:3400` (`?company=x`): title, description, canonical, OG, zero `application/ld+json`; `/sitemap.xml` lists the three collection pages.
  - Result: e2e US4: title, description, canonical, OG, no JSON-LD; sitemap lists `/subastas-del-dia`.

## Phase 7: Polish and verification

- [X] T015 E2E `e2e/subastas-del-dia.spec.ts` (mirror of `e2e/vehiculos-siniestrados.spec.ts`, 020 data): US1 (server-rendered 7 cards, per-kind copy and links, mixed-kind presentation: online cards show offers/participants, multiple cards hide them, sealed "Finaliza" without heart; home swiper with 3 banners, CTA + brands, SC-003 every card's detail loads, SC-005 menu "Vehículos -> Subastas del día", `/subastas-del-dia/x` -> not-found, hero box at 5 widths, closing 48px rhythm using `section[aria-label="Registro"]`), US2 (company/price/combined/no-match/clear, reload + back/forward, legacy params ignored, SC-004), US3 (guest login round trip, preload, toggle, rollback), US4 (raw-HTML metadata, sitemap), SC-002 listener. Run against `next build && next start -p 3400`. Green once and with `--repeat-each=3`.
  - Result: `e2e/subastas-del-dia.spec.ts`: 21 tests; 21/21 and `--repeat-each=3` 63/63 green on `:3400` mock.
- [X] T016 Test-only fix in `e2e/vehiculos-seminuevos.spec.ts`: the test "closing sections keep the /subastas 48px rhythm" locates the register CTA with `section[aria-label="Registro"]` (as 019 does) instead of `a[href="/registrarse"]` (research R10). No product code change; run that spec green on `:3400`.
  - Result: selector changed to `section[aria-label="Registro"]`; `vehiculos-seminuevos.spec.ts` 21/21 green (test-only).
- [X] T017 Gates: `npx vitest run` all green (record counts vs T002); `npx vitest run --coverage` >= 80 % on every touched/new file and `app/(public)/subastas-del-dia/**` (read `coverage/lcov.info`); tsc; lint `--max-warnings=0`; `next build` route kinds (`/subastas-del-dia` dynamic).
  - Result: `npx vitest run` 328 files / 2448 tests green (baseline 326 / 2412); coverage: page.tsx 12/12 lines, 6/6 branches; collections.ts 100 %; client.ts 49/49 lines; sitemap.ts 20/20; mock-backend 65/66 lines; tsc and lint clean; `next build` `/subastas-del-dia` dynamic.
- [X] T018 Visual parity (SC-001, <= 4 px at 1440/1024/768/375): default mode on `:3400` vs `https://www.pasalaposta.com/subastas-del-dia`, GET only: banner, filter bar, heading, cards (production content is dynamic; compare structure/geometry); record deltas > 4 px, marking deliberate ones (capitalised heading, CTA + brands with logos, home swiper banner in the 1344 container).
  - Result: default mode `:3400` vs production, GET only (x,y,w,h). h2: 1440 local 48,716,1344x43 vs prod 48,717,1344x52; 1024 24,640,976x43 vs 24,628,976x52; 768 24,545,720x32 vs 24,715,720x36; 375 16,698,343x32 vs 16,615,343x36. Heading x and width match at all four widths; y deltas are the deliberate hero (home swiper in the 1344 container, 24 px radius) and filter-bar layout; heading height/copy differ by the capitalised plural fixed copy (prod "Subasta del día"). Page carries the register CTA + brands with logos (deliberate).
- [X] T019 Lighthouse (mobile) on `:3400/subastas-del-dia` -> `.lighthouse/subastas-del-dia.json`; record the score.
  - Result: `.lighthouse/subastas-del-dia.json` (mock, mobile, perf): performance 0.91, LCP 2.7 s, TBT 220 ms, CLS 0 (default mode against production media measured 0.61, LCP 23 s, dominated by external S3 images, not comparable).
- [X] T020 015-019 regression: `npx vitest run features/auctions app` green; `e2e/subastas.spec.ts`, `subastas-sobre-cerrado`, `subastas-multiples`, `vehiculos-seminuevos`, `vehiculos-siniestrados` green on `:3400` (only known flakes allowed: `subastas.spec.ts:473`).
  - Result: regression: `subastas`, `subastas-sobre-cerrado`, `vehiculos-seminuevos`, `vehiculos-siniestrados`, `subastas-del-dia` green; `subastas-multiples:338,350` fail only in parallel and pass with `--workers=1` (28/28).
- [X] T021 Full E2E suite on `:3400`; known failures only: `home-account-activation` x2, `subastas.spec.ts:473`, parallel `page.goto` timeouts that pass with `--workers=1`.
  - Result: full suite on `:3400`: 260 passed / 7 failed in parallel; all environmental: `como-participar:18`, `contacto:179`, `layout-navigation:36,49`, `libro-de-reclamaciones:188` pass with `--workers=1` (22 passed); only `home-account-activation` x2 (known) fail.
- [X] T022 Cleanup: stop the `:3400` server by PID only, remove scratch scripts/screenshots/`coverage/`, keep `.lighthouse/subastas-del-dia.json`, restore `test-results/` (`git checkout -- test-results/.last-run.json`, remove untracked failure folders).
  - Result: `:3400` server stopped by PID, `coverage/` and scratch removed (scratch stayed in the session scratchpad), `test-results/.last-run.json` restored, `.lighthouse/subastas-del-dia.json` kept.

---

## Dependencies & Execution Order

- Setup (T001-T002) -> Foundational (T003-T006; T003/T005 parallel, T004 after T003) -> US1 (T007-T009) -> US2 (T010-T011), US3 (T012), US4 (T013-T014) -> Polish (T015-T022; T015/T016 before T017, T022 last).

## Follow-ups (out of scope)

- Home "Subastas del día" tab still links every item to `/subastas/{uid}` (map Q6, research R7).

## Analyze log (2026-09-25)

`/speckit-analyze` over spec.md, plan.md, research.md, data-model.md, contracts/*.md, quickstart.md and tasks.md (read-only): **3 findings (0 CRITICAL, 0 HIGH, 2 MEDIUM, 1 LOW)**. Coverage: 17/17 FR and 9/9 SC have at least one task (100 %); no unmapped task; constitution: no conflict (no new env variable, Principle II deviation inherited).

- **M1 (Ambiguity)**: T008 said "add the case only if missing" for the mixed-kind card test (SC-009). **Fixed**: the case is added unconditionally.
- **M2 (Coverage)**: FR-017 (no own freshness/midnight handling) had no explicit task. **Covered**: T005 asserts `revalidate: 60` and the per-collection tag for `today` with no extra options; noted here.
- **L1 (Terminology)**: the fixture pricing (`{min: 0, max: null}` on the wire, `{2500, 92500}` normalised) differs from production's `{3200, 11250}` on purpose (exercises item-derived bounds); stated in data-model §8.

Coverage map: FR-001/003/004/005/006/007/013/016 -> T007-T009, T013, T015; FR-002/009/011 -> T005, T010-T011; FR-008/010 -> T010, T015; FR-012 -> T012, T015; FR-014 -> T003-T006; FR-015 -> T007-T010, T015; FR-017 -> T005. SC-001 -> T018; SC-002 -> T015; SC-003/005/009 -> T008, T015; SC-004 -> T015; SC-006 -> T007 + 018 error tests; SC-007 -> T017; SC-008 -> T006, T020.

- Hero-gap follow-up (2026-09-25): visible gap hero -> first content was 80px at >= 992px (and 72px at < 992px without a filter bar); after the collection-only fix it is 48px at 1440/1200/1024/992/768/375, asserted by the hero-box e2e (992 added). See 018 research R7.
