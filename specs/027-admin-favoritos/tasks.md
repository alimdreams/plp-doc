# Tasks: Favoritos (`/admin/favoritos`)

**Input**: `specs/027-admin-favoritos/` (plan, spec, research, data-model, contracts, quickstart)

**Tests**: MANDATORY, strict TDD. Every implementation task is preceded by a test task that MUST be run and seen failing (red) before the implementation (green). Test files live in `__tests__/` next to the code. The e2e spec is written before the page exists and is observed red first.

**Format**: `- [ ] T### [P?] [US?] Description with file path`. `[P]` = different files, no dependency on an incomplete task.

**Rules**: no commits, no branches; servers only on `:4200` (stop by PID, never `pkill`); use `bat/rg/fd/sd/eza`, never `cat/grep/find/sed/ls`; English identifiers/comments/tests, Spanish UI copy verbatim from the source map (`specs/_source-maps/admin-favoritos.md`, "map"); do not modify any file of module 026 or earlier except additive appends to `env.example`, the constitution env table and `vitest.config.ts`; do not modify `features/auctions` internals — only import its public entry (`AuctionCard`, `AUCTION_KINDS`, `auctionKindOfType`, `mapAuctionItem`, `formatUsd`) and, if not already exported there by the time this feature starts (check first — 026 may already have added it), additively export `FavoriteButton`/`useFavoriteToggle`/`FavoriteTarget` from `features/auctions/index.ts` (an additive export-list change only, never touch the components/hooks themselves).

## Phase 1: Setup

- [x] T001 Create the empty structure `features/favorites/{lib,mocks,components,__tests__}`, `app/(admin)/admin/favoritos/__tests__`
- [x] T002 Extend the coverage `include` in `vitest.config.ts` with `features/favorites/**/*.{ts,tsx}` and exclude `features/favorites/index.ts`, `features/favorites/server.ts`, `features/favorites/mocks/fixtures.ts` (append only, keep 026's entries)
- [x] T003 [P] Write `e2e/favoritos.spec.ts` FIRST (mock env, port 4200): guest redirect with return; noindex meta and title; `/admin/favoritos/x` redirect; grid renders page 1 (online/sealed/multiple cards, each with its own kind's badge/stats/time-wording, a card with no recognisable `type` rendered as online); every card (including the sealed one) shows a filled, interactive heart; sealed/multiple cards link to their real detail routes, never `/subastas/{uid}`; "Ver más" appends page 2 without losing page 1, then disappears; clicking a heart removes that card from the grid immediately, and it stays gone after reload; a forced failure shows an error state with "Reintentar" that reloads the list; menu "Mis favoritos" hand-off; no horizontal scroll at 375. Run it against a stopped server and record it red (page missing).

## Phase 2: Foundational (blocks all stories)

- [x] T004 Check `features/auctions/index.ts`'s current export list (026 may have already done this for its own favorite-heart reuse); if `FavoriteButton`, `useFavoriteToggle` and `FavoriteTarget` are not yet exported there, add them as additive named exports only (no change to the components/hooks themselves)
- [x] T005 [P] Failing tests `features/favorites/__tests__/mode.test.ts`: `isLiveFavoritesApi` — `live` only when `FAVORITES_API_MODE=live` AND `AUTH_API_MODE=live` (else `false`, one warning when live is set but ignored)
- [x] T006 Implement `features/favorites/mode.ts`; T005 green
- [x] T007 [P] Failing tests `__tests__/mappers.test.ts` (data-model §3): `mapFavoriteItem(row)` — a row with a non-number `id` is dropped; `type` read from the row first, then from a nested `auction.type`, defaulting to online (`kind: "auctions"`) via the reused `auctionKindOfType` for `2`→sealed, `3`→multiple, anything else/missing→online; a row whose `auction` fails `mapAuctionItem` (e.g. missing `uid`/`id`) is dropped; `mapFavoritesPage(body)` — non-array `results` is treated as invalid (caller reports `error`); `count` derived from `items.length` when the wire `count` is missing/non-numeric; `hasNext` true only when `next` is a non-empty string
- [x] T008 Implement `lib/mappers.ts` (`import "server-only"`, imports `mapAuctionItem`/`auctionKindOfType` from `features/auctions`); T007 green
- [x] T009 [P] Failing tests `__tests__/mock-backend.test.ts`: default token → 2 pages (page 1 has `next`, page 2 has `next: null`) covering all three kinds across both pages, including one sealed and one multiple favorite and one row with no/unrecognised `type`; unknown/expired token → 403; reserved failing token → 500/error; a favorite removal via the existing add/remove mock plumbing (shared with `features/auctions`) is reflected on the next fetch of the same token
- [x] T010 Implement `mocks/fixtures.ts` and `mocks/mock-backend.ts` (`mockFavorites(token, page)`); T009 green
- [x] T011 [P] Failing tests `__tests__/client.test.ts` (mock `@core/http-client` and the mode): `fetchFavorites(token, page)` live path `GET /favorites/?page=N` (Bearer, no-store); mock path when not live; `success`/`unauthenticated` (401/403)/`error` (non-array `results`, other status, network, unreadable body)
- [x] T012 Implement `lib/client.ts` (server-only adapter, never throws); T011 green
- [x] T013 [P] Failing tests `__tests__/server.test.ts`: `loadFavoritesPage(token)` — `unauthenticated` → `{status:"unauthenticated"}`; rows → `{status:"success", page: <mapped FavoritesPage>}`; `error` → `{status:"error"}`, never hangs or throws on a fetch failure
- [x] T014 Implement `server.ts` (`loadFavoritesPage`); T013 green
- [x] T015 [P] Failing tests `__tests__/actions.test.ts` for `loadMoreFavorites`: no session → `unauthenticated`; invalid `page` (`1`, `0`, `1.5`, `"x"`, negative) → `unknown` without an upstream call; success → `{ok:true, items, hasNext}`; 401/403 → session cleared + `unauthenticated`; other error → `unknown`
- [x] T016 Implement `actions.ts` (mirrors `features/billing-history/actions.ts`'s `loadMoreInvoices`); T015 green
- [x] T017 Amend the env table of `.specify/memory/constitution.md` with the `FAVORITES_API_MODE` row (research R8, appended after `MY_AUCTIONS_API_MODE`), bump the version and add the Sync Impact Report line; add the `FAVORITES_API_MODE` entry to `env.example` after `MY_AUCTIONS_API_MODE`

## Phase 3: User Story 1 - See my favorited auctions (P1) MVP

**Goal**: the page renders the header and a grid of correctly-kinded cards, with "Ver más".
**Independent test**: mock login, open the page, see online/sealed/multiple favorites each linking to their own real detail route, and load page 2 via "Ver más".

- [x] T018 [P] [US1] Failing tests `__tests__/favorite-card.test.tsx`: renders the reused `AuctionCard` with the item's own `kind` (badge/time-wording/stats per `AUCTION_KINDS`), passing `heart="interactive"` and a `heartSlot` `FavoriteButton` regardless of kind (including sealed); the card's `href` resolves to that kind's real detail route (`auctionDetailUrl`)
- [x] T019 [US1] Implement `components/favorite-card.tsx` (thin wrapper composing `AuctionCard` + `FavoriteButton`); T018 green
- [x] T020 [P] [US1] Failing tests `__tests__/favorites-empty.test.tsx`: styled "No hay resultados" state
- [x] T021 [US1] Implement `components/favorites-empty.tsx`; T020 green
- [x] T022 [P] [US1] Failing tests `__tests__/favorites-error.test.tsx`: an error message and a "Reintentar" button calling `router.refresh()` (same convention as `features/account-statement`'s `StatementError`)
- [x] T023 [US1] Implement `components/favorites-error.tsx`; T022 green
- [x] T024 [P] [US1] Failing tests `__tests__/load-more.test.tsx`: visible only when `hasNext`; press → pending state, calls `loadMoreFavorites({page: page+1})`, appends items on success, hides once the response's `hasNext` is false; a failure keeps the button and shows a brief error; a double press only calls the action once
- [x] T025 [US1] Implement `components/load-more.tsx`; T024 green
- [x] T026 [P] [US1] Failing tests `__tests__/favorites-grid.test.tsx`: `success` → one `FavoriteCard` per item in the reused `CollectionCards`-style grid (`grid-cols-1 min-[768px]:grid-cols-2 min-[992px]:grid-cols-3 min-[1200px]:grid-cols-4`) plus `LoadMore`; `empty` (zero items on page 1) → `<FavoritesEmpty>`; `error` → `<FavoritesError>`
- [x] T027 [US1] Implement `components/favorites-grid.tsx` (client container holding the appended-pages state); T026 green
- [x] T028 [P] [US1] Failing tests `__tests__/favorites-skeleton.test.tsx`: `role="status"`, `aria-busy`, a fixed count of card-shaped skeletons (reusing `AuctionCardSkeleton` from `features/auctions`)
- [x] T029 [US1] Implement `components/favorites-skeleton.tsx`; T028 green
- [x] T030 [P] [US1] Failing tests `__tests__/favorites-page.test.tsx`: `h1` "Mis favoritos", subtitle "Encuentra aquí todos los artículos que has marcado como favoritos para acceder a ellos fácilmente.", the grid, the community banner
- [x] T031 [US1] Implement `components/favorites-page.tsx` (server container); T030 green
- [x] T032 [P] [US1] Failing tests `app/(admin)/admin/favoritos/__tests__/page.test.tsx` (mock server modules): guest → `redirect` to `loginHref(path)`; `unauthenticated` → redirect to `/api/auth/expired?returnUrl=<path>`; success renders `FavoritesPage`; `metadata` = title `Favoritos | Pasa La Posta`, noindex; `loading.test.tsx` renders the skeleton
- [x] T033 [US1] Implement `metadata.ts`, `index.ts`, `app/(admin)/admin/favoritos/page.tsx` and `loading.tsx`; T032 green

## Phase 4: User Story 2 - Remove a favorite from here (P1)

- [x] T034 [P] [US2] Failing tests (extend `favorites-grid.test.tsx` with a mocked favorite-toggle cache): when an item's cached `favoriteId` becomes `null` (a successful removal), the grid filters that item out of its own state without a reload or a re-fetch
- [x] T035 [US2] Wire the removal-by-`favoriteId` effect into `favorites-grid.tsx` (research R5: subscribe to the same React Query key `FavoriteButton` writes through, per item); T034 green
- [x] T036 [P] [US2] Failing tests (extend `favorite-card.test.tsx`): a failed removal leaves the card in place with its heart reverted to filled (delegated to the reused `useFavoriteToggle`'s own rollback — a regression guard, not new logic)
- [x] T037 [US2] Confirm T036 passes with no extra code (regression guard on the reused hook's existing behaviour; fix only if red)

## Phase 5: User Story 3 - Guests and expired sessions (P1)

- [x] T038 [P] [US3] Failing (or regression) tests in the existing proxy test file: `/admin/favoritos` without a cookie → `307` to `/auth/login?returnUrl=%2Fadmin%2Ffavoritos`; with a cookie → next
- [x] T039 [US3] Adjust `proxy.ts` only if T038 fails (the 021 matcher already covers `/admin/:path*`)
- [x] T040 [P] [US3] Failing tests in the existing next-config test: `/admin/favoritos/:rest+` redirects to `/admin/favoritos` (non-permanent); the bare path is untouched
- [x] T041 [US3] Add the redirect to `next.config.ts`; T040 green
- [x] T042 [P] [US3] Regression assertions: sitemap has no `/admin/favoritos`, robots disallows `/admin`; `features/layout/__tests__/user-menu.test.tsx` already covers "Mis favoritos" → `/admin/favoritos` (desktop and mobile) — extend only if missing

## Phase 6: User Story 4 - Resilient list (P1)

- [x] T043 [P] [US4] Failing tests (extend `__tests__/server.test.ts`): a fetch failure (network, 5xx, unreadable body) yields `{status:"error"}`, never hangs
- [x] T044 [US4] Confirm `server.ts`/`client.ts` already satisfy T043 (regression guard; fix if red)
- [x] T045 [P] [US4] Failing tests (extend `__tests__/mappers.test.ts` and `favorite-card.test.tsx`): a row with no/unrecognised `type` renders through the full card as online without throwing
- [x] T046 [US4] Confirm `mappers.ts`/`favorite-card.tsx` already satisfy T045 (regression guard; fix if red)

## Phase 7: E2E, polish and gates

- [x] T047 Build the mock app and run T003's spec until green (server on `:4200`, record the PID); fix selectors or code
- [x] T048 Run the whole vitest suite (`npx vitest run`) and fix regressions
- [x] T049 Coverage: `npx vitest run --coverage`; every new/changed file >= 80%
- [x] T050 `npx tsc --noEmit` clean
- [x] T051 `npm run lint -- --max-warnings=0` clean
- [x] T052 Mock production build `AUTH_API_MODE= FAVORITES_API_MODE= npx next build`
- [x] T053 Feature e2e `--repeat-each=3` on `:4200`
- [x] T054 Regression: all existing e2e specs on `:4200` (carry forward any known environment failures already recorded by prior modules)
- [x] T055 Parity (GET only) at 1440/1024/768/375: production guest redirect and shell vs local; local authenticated grid measured against the legacy SCSS numbers (map §2), noting the deliberate grid-layout deviation (research R7); fix any other deltas
- [x] T056 Lighthouse mobile on the page (authenticated mock cookie); record in `.lighthouse/favoritos.json`
- [x] T057 Stop the `:4200` server by PID; clean scratch files and `coverage/`; restore `test-results/`; mark all tasks `[x]`

## Dependencies and order

- Phase 1 → Phase 2 → stories. T011 needs T006/T008/T010; T014 needs T012; T016 needs T014. US1 needs Phase 2. US2 needs US1's card and grid (T019, T027). US3 is independent config. US4 needs Phase 2 (T008, T014) and US1's card (T019).
- Every implementation task depends on its preceding test task.
- **Cross-feature note**: T004 touches `features/auctions/index.ts`, a file 026 may also touch for the same reason. If 026's implementation is still in progress when this feature starts, read the file fresh immediately before T004 rather than assuming its state from the plan.

## Implementation strategy

MVP = Phase 1 + 2 + US1 + US3 (a guarded page with the full, correctly-kinded, paginated grid). Then US2 (live removal), US4 (resilience regression guards), then Phase 7 gates.

- Regression e2e (full suite on `:4200`): 230 passed, 1 skipped; the only failures are in the auction/collection specs (`vehiculos-siniestrados` and siblings) and match the sandbox-environment pattern already recorded by 022/025/026 (WebSocket, fake clock, image `load`); every admin/* spec and `favoritos.spec.ts` (x3) pass.
- Parity measured from the built page (1440/1024/768/375): section padding 80/56 from 992px and 32/32 below, grid gap 24, h1 45px/28px, no horizontal scroll; columns 4/3/2/1 are the deliberate R7 deviation. The authenticated grid cannot be compared with a real account.
- Lighthouse mobile (authenticated mock cookie) `.lighthouse/favoritos.json`: performance 0.84 (LCP ~4.4 s, in line with sibling admin pages), accessibility 1.00, best practices 1.00, SEO 0.58 (only `is-crawlable`, by design: noindex).
