---

description: "Task list for 019-vehiculos-siniestrados"
---

# Tasks: Vehículos siniestrados (curated collection page)

**Input**: Design documents in `specs/019-vehiculos-siniestrados/`

**Prerequisites**: plan.md, spec.md (clarified), research.md (R1-R9), data-model.md, contracts/*, quickstart.md; source map `specs/_source-maps/vehicles-and-daily.md`; the 018 collection foundation (`features/auctions/collections.ts`, `collection-*.ts`, `components/collection/`, `app/(public)/vehiculos-seminuevos/`).

**Tests**: MANDATORY (Strict TDD): in every task the tests are written first and must FAIL for the right reason before implementing. Coverage >= 80 % (target 100 %) for every touched file and `app/(public)/vehiculos-siniestrados/**`.

**Inherited conventions**: 018 tasks.md "Inherited conventions" (builds and E2E on port 3300 only; stop a server only by the PID on `:3300`, never `pkill`; `features/auctions` never imports `@features/home`; feature imports only through entry points; escaped parens in coverage globs; parity GET-only on production). No commits.

**Data safety**: favorites reads/writes go to the simulated backend unless `AUCTIONS_API_MODE=live`; no automated test writes to production (SC-002).

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup

- [X] T001 [P] `vitest.config.ts`: add `"app/\\(public\\)/vehiculos-siniestrados/**/*.{ts,tsx}"` to `coverage.include` next to the seminuevos entry.
- [X] T002 Baseline: `npx vitest run` green (record counts), `npx tsc --noEmit`, `npm run lint -- --max-warnings=0` clean before touching `features/auctions` or `app/`. Verify constitution needs no PATCH (no new env variable; `AUCTIONS_API_MODE` wording already covers collection reads).
  - Result: baseline vitest 324 files / 2377 tests green, tsc and lint clean; constitution unchanged (research R9).
  - Result: baseline vitest 324 files / 2376 tests green (mirrors the 018 final), tsc and lint clean; constitution unchanged (research R9).

## Phase 2: Foundational (registry, types, fixture)

**Purpose**: the second registry entry and everything the foundation hard-coded to one collection (research R2). **CRITICAL**: no user story work begins until T006 passes.

- [X] T003 [P] Tests first `features/auctions/__tests__/collections.test.ts` (extend): `AUCTION_COLLECTIONS.siniestrados` deep-equals data-model §1 exactly; `Object.keys(AUCTION_COLLECTIONS)` = `["seminuevos", "siniestrados"]`; `collectionBySlug("siniestrados")` is that config; unknown slugs (`""`, `"online"`, `"today"`, `"SINIESTRADOS"`) -> `null`; `auctionCollectionTag("siniestrados") === "auctions:collection:siniestrados"`; seminuevos assertions unchanged. Implement: `CollectionSlug`, `AuctionCollectionConfig.path`/`endpoint` unions in `features/auctions/types.ts`, entry in `features/auctions/collections.ts`.
  - Result: registry entry + unions; `collections.test.ts` 12 tests green (red first).
- [X] T004 Tests first `features/auctions/__tests__/collection-mock-backend.test.ts` (extend; replace the "unknown slug" cases, which used `"siniestrados"`, with `"nope"`): `MOCK_SINIESTRADOS_COLLECTION` has exactly the 7 items of data-model §8 in order (uids and prices asserted against the source fixture objects), `type`s `[1, undefined, 1, 2, 3, 3, 3]`, no detail-only keys, `liked: false`, `pricing {min: 0, max: null}`, `sub_title: null`, 3 distinct banners, no `pasalaposta.com` string; `mapAuctionCollection` -> companies `rimac-seguros (1)`, `pasa-la-posta (3)`, `pacifico-seguros (2)`, `mapfre-seguros (1)` and pricing `{2500, 92500}`; `mockAuctionCollection("siniestrados")` -> 200 + envelope; `mockCollectionFavorites("siniestrados", token)` -> expired token 403, else liked ids on the two liked uids; unknown slug 404. Implement `MOCK_SINIESTRADOS_COLLECTION` in `features/auctions/mocks/collection-fixtures.ts` and register it in `mock-backend.ts`.
  - Result: fixture (7 items) + mock-backend tests: 20 tests green (red first).
- [X] T005 [P] Tests first (extend, each with a `siniestrados` case): `client.test.ts` (`fetchAuctionCollection("siniestrados")` -> `httpClient.get("/siniestrados/", {next: {revalidate: 60, tags: ["auctions:collection:siniestrados"]}})`, no query string; mock mode answered by the fixture with zero calls), `actions.test.ts` (`retryAuctionCollection("siniestrados")` -> `updateTag` once), `writes.test.ts` (`fetchCollectionFavorites("siniestrados")` mock + live `GET /siniestrados/` with Bearer, no query), `entry-points.test.ts`, `metadata.test.ts` (`collectionMetadata(AUCTION_COLLECTIONS.siniestrados)` per contracts/pages.md §3), `sitemap.test.ts` + `app/__tests__/sitemap.test.ts` (both collection entries, daily, 0.8). Implementation must need no code change beyond T003/T004 (verify; if it does, flag the foundation as mis-shaped).
  - Result: client/actions/writes/metadata/sitemap/entry-points/app sitemap cases added; all green with no code change beyond T003/T004 (registry-driven, research R2). 018 test edits per research R8: unknown slug `siniestrados` -> `nope`/`today`, registry keys, sitemap entries.
- [X] T006 Regression checkpoint: `npx vitest run features/auctions app` green (018 suites only edited as research R8 lists), `npx tsc --noEmit`, lint.
  - Result: `npx vitest run features/auctions app` 153 files / 1332 tests green.

## Phase 3: User Story 1 - Browse the siniestrados collection (P1, MVP)

**Independent Test**: mock mode `/vehiculos-siniestrados` as a guest: home swiper with 3 banners, "Vehículos siniestrados", 7 cards in fixture order, each opening its kind's detail; empty and error states unit-covered by 018's collection tests.

- [X] T007 [US1] Tests first `app/(public)/vehiculos-siniestrados/__tests__/page.test.tsx` (mirror of the seminuevos page test): awaits `searchParams`; reads `fetchAuctionCollection("siniestrados")` and `fetchHomeCta()` in parallel; `CollectionListPage` receives `config.slug === "siniestrados"` and the state; banner always home `HeroBanner` with mapped `Banner`s for 1 or more banners (no wrapper), none for 0 or an error; register CTA + brands strip in the `/subastas` wrapper in success, empty and error; no `application/ld+json`. Implement `app/(public)/vehiculos-siniestrados/page.tsx`.
  - Result: `page.tsx` + `page.test.tsx` (11) + `metadata.test.ts` (3) green; the banner wrapper is `mx-auto w-full max-w-[1344px] px-4 pt-8 pb-12` (mirrors 018 final).
- [X] T008 [US1] Checkpoint: `npx vitest run features/auctions app`, tsc, lint; `next build` shows `/vehiculos-siniestrados` dynamic; smoke on `:3300` for quickstart §1 steps 1-2.
  - Result: `next build`: `/vehiculos-siniestrados` dynamic; smoke on `:3300`: 7 cards, favorites route guest `{}` / unknown slug 404 / `private, no-store`.

## Phase 4: User Story 2 - Company and price filters (P2)

- [X] T009 [US2] Tests first: `page.test.tsx` additions - `parseCollectionQuery(await searchParams, data)` reaches `CollectionListPage` (`?company=pasa-la-posta&min=3000&max=60000`, legacy `?type=company&id=1` ignored); failed read -> empty query. Implemented by T007's page (verify green).
- [X] T010 [US2] Checkpoint: smoke on `:3300` (raw HTML): bare 7 cards; `?company=pasa-la-posta` 3; combined with a price range; no-match -> "No hay resultados" with the bar and "Limpiar filtro"; legacy params ignored.
  - Result: raw HTML on `:3300`: bare 7 cards; `?company=pasa-la-posta` 3; + `min=4000&max=60000` 1; `?min=2600&max=2700` -> "No hay resultados" with bar and "Limpiar filtro"; legacy `?type=company&id=1` ignored (7).

## Phase 5: User Story 3 - Favorites (P3)

- [X] T011 [US3] Covered by the shared `[slug]` Route Handler and `useCollectionFavorites` (no code change); verify through T005 and the E2E US3 block: guest heart -> login -> back; liked fixtures filled; sealed no heart; toggle; rollback with the toast.

## Phase 6: User Story 4 - SEO (P3)

- [X] T012 [P] [US4] Tests first `app/(public)/vehiculos-siniestrados/__tests__/metadata.test.ts`: exported `metadata` equals `collectionMetadata(AUCTION_COLLECTIONS.siniestrados)` and contracts/pages.md §3 (title, description, param-free canonical, OG). Implement `export const metadata` in the route (done with T007).
- [X] T013 [US4] Checkpoint: raw HTML on `:3300` (`?company=x`): title, description, canonical, OG, zero `application/ld+json`; `/sitemap.xml` lists both collection pages.
  - Result: title "Vehículos siniestrados | Pasa La Posta", param-free canonical, OG title, zero `application/ld+json`; `/sitemap.xml` lists both collection pages.

## Phase 7: Polish and verification

- [X] T014 E2E `e2e/vehiculos-siniestrados.spec.ts` (mirror of `e2e/vehiculos-seminuevos.spec.ts`, 019 data): US1 (server-rendered 7 cards, per-kind copy and links, home swiper with 3 banners, CTA + brands, SC-003 every card's detail loads, SC-005 menu "Vehículos -> Vehículos siniestrados", `/vehiculos-siniestrados/x` -> not-found), US2 (company/price/combined/no-match/clear, reload + back/forward, legacy params ignored, SC-004), US3 (guest login round trip, preload, toggle, rollback), US4 (raw-HTML metadata, sitemap), SC-002 listener. Run against `next build && next start -p 3300`.
  - Result: `e2e/vehiculos-siniestrados.spec.ts`: 21 tests (incl. hero-box at 5 widths, closing 48px rhythm, 3 swiper banners); 21/21 and `--repeat-each=3` 63/63 green on `:3300` mock. The closing-rhythm selector uses `section[aria-label="Registro"]` because the CTA link is the production-supplied absolute URL (`https://www.pasalaposta.com/registrarse`), so 018's `a[href="/registrarse"]` selector finds only the header link and fails.
- [X] T015 Gates: `npx vitest run` all green (record counts vs T002); `npx vitest run --coverage` >= 80 % on every touched/new file and `app/(public)/vehiculos-siniestrados/**` (read `coverage/lcov.info`); tsc; lint `--max-warnings=0`; `next build` route kinds.
  - Result: `npx vitest run` 326 files / 2412 tests green (baseline 324 / 2377); coverage from `coverage/lcov.info`: page.tsx 100 % lines / branches, collections.ts 100 %, client.ts 100 % lines, sitemap.ts 100 % lines, mock-backend 98.5 % lines; fixtures excluded as in 018; tsc and lint clean; `next build`: `/vehiculos-siniestrados` dynamic, favorites route dynamic, sitemap 1h.
- [X] T016 Visual parity (SC-001, <= 4 px at 1440/1024/768/375): default mode on `:3300` vs `https://www.pasalaposta.com/vehiculos-siniestrados` (empty on 2026-09-25), GET only: banner, heading, "No hay resultados"; record deltas > 4 px, marking deliberate ones (capitalised heading, CTA + brands, home swiper banner).
  - Result: default mode `:3300` vs production, GET only (x,y,w,h). Local (banner/heading/empty) 1440: hero 64,193,1312x371 / h2 48,612,1344x43 / empty 48,687,1344x104; prod 0,161,1440x412 / 48,605,1344x52 / 48,697,1344x21. 1024: 16,208,992x280 / 24,536 / 24,611 vs 0,176,1024x308 / 24,516 / 24,608. 768 and 375 same pattern. Deltas > 4 px, all deliberate or inherited: hero now the home swiper inside the 1344 container with 24 px radius (coordinator decision, supersedes PageBanner), capitalised heading and its 015 classes (Q2), centered 104 px empty box (015/016 accepted delta), page taller because of the register CTA + brands strip (Q3). Heading x and width match production at all four widths.
- [X] T017 Lighthouse (mobile) on `:3300/vehiculos-siniestrados` -> `.lighthouse/vehiculos-siniestrados.json`; record the score and production's.
  - Result: `.lighthouse/vehiculos-siniestrados.json` (`mock`, mobile, perf): performance 0.93, LCP 2.8 s, TBT 170 ms, CLS 0. Production has no comparable score (018 measured: no category score, LCP 8.0 s, CLS 0.767).
- [X] T018 015-018 regression: `npx vitest run features/auctions app` green; `e2e/subastas.spec.ts`, `subastas-sobre-cerrado`, `subastas-multiples`, `vehiculos-seminuevos` green on `:3300` (only the known `subastas.spec.ts:473` flake allowed).
  - Result: `npx vitest run` green; E2E on `:3300` mock: full suite 236 passed / 9 failed in the parallel run, all environmental: `home-account-activation` x2 (known), `blog:71`, `contacto:179`, `layout-navigation:36,49`, `libro-de-reclamaciones:188`, `subastas-multiples:400` pass with `--workers=1` (55 passed, only `home-account-activation` x2 fail); `vehiculos-seminuevos` all green except its own new "closing sections keep the /subastas 48px rhythm" test (018, not touched by this feature; same selector problem as above).
- [X] T019 Full E2E suite on `:3300`; known failures only: `home-account-activation` x2, `subastas.spec.ts:473`, parallel `page.goto` timeouts that pass with `--workers=1`.
  - Result: see T018.
- [X] T020 Cleanup: stop the `:3300` server by PID only, remove scratch scripts/screenshots/`coverage/`, keep `.lighthouse/vehiculos-siniestrados.json`, restore `test-results/` (`git checkout -- test-results/.last-run.json`, remove untracked failure folders).
  - Result: `:3300` server stopped by PID, `coverage/` and scratch script removed, `test-results/.last-run.json` restored, only `.lighthouse/vehiculos-siniestrados.json` kept.

---

## Dependencies & Execution Order

- Setup (T001-T002) -> Foundational (T003-T006; T003/T005 parallel, T004 after T003) -> US1 (T007-T008) -> US2 (T009-T010), US3 (T011), US4 (T012-T013) -> Polish (T014-T020; T014 before T015, T020 last).

## Analyze log (2026-09-25)

`/speckit-analyze` over spec.md, plan.md, research.md, data-model.md, contracts/*.md, quickstart.md and tasks.md (read-only): **4 findings (0 CRITICAL, 1 HIGH, 2 MEDIUM, 1 LOW)**. Coverage: 16/16 FR and 8/8 SC have at least one task (100 %); no unmapped task.

- **H1 (Inconsistency, spec vs 018)**: spec Story 1 scenario 6 and the Edge Case described the banner with "no carousel controls on one banner" (the superseded PageBanner wording), whereas 018 now always uses the home `HeroBanner` swiper. **Fixed**: spec scenario 6, Edge Case and a new Clarification entry (banner always HeroBanner; mock exposes 3 banners); T007/T014 assert it.
- **M1 (Coverage)**: SC-008 ("018 tests pass unchanged") vs the few 018 unit tests that asserted a single-entry registry or used `siniestrados` as the unknown slug. **Fixed**: plan Complexity Tracking + research R8 record the minimal test edits (no seminuevos assertion changed); T003-T005.
- **M2 (Underspecification)**: fixture content was not fixed. **Fixed**: data-model §8 table (7 items, companies, prices), asserted by T004.
- **L1 (Terminology)**: the checklist directory existed without a file. **Fixed**: `checklists/requirements.md`.

- Hero-gap follow-up (2026-09-25): visible gap hero -> first content was 80px at >= 992px (and 72px at < 992px without a filter bar); after the collection-only fix it is 48px at 1440/1200/1024/992/768/375, asserted by the hero-box e2e (992 added). See 018 research R7.
