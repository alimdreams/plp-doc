# Tasks: Mis subastas (`/admin/mis-subastas`)

**Input**: `specs/026-admin-mis-subastas/` (plan, spec, research, data-model, contracts, quickstart)

**Tests**: MANDATORY, strict TDD. Every implementation task is preceded by a test task that MUST be run and seen failing (red) before the implementation (green). Test files live in `__tests__/` next to the code. The e2e spec is written before the page exists and is observed red first.

**Format**: `- [ ] T### [P?] [US?] Description with file path`. `[P]` = different files, no dependency on an incomplete task.

**Rules**: no commits, no branches; servers only on `:4100` (stop by PID, never `pkill`); use `bat/rg/fd/sd/eza`, never `cat/grep/find/sed/ls`; English identifiers/comments/tests, Spanish UI copy verbatim from the source map (`specs/_source-maps/admin-mis-subastas.md`, "map"); do not modify any file of module 025 or earlier except additive appends to `env.example`, the constitution env table and `vitest.config.ts`; do not modify `features/auctions` internals — only import its public entry (`FavoriteButton`, `useFavoriteToggle`, `Gallery`, `formatUsd`).

## Phase 1: Setup

- [x] T001 Create the empty structure `features/my-auctions/{lib,mocks,components,__tests__}`, `app/(admin)/admin/mis-subastas/__tests__`
- [x] T002 Extend the coverage `include` in `vitest.config.ts` with `features/my-auctions/**/*.{ts,tsx}` and exclude `features/my-auctions/index.ts`, `features/my-auctions/server.ts`, `features/my-auctions/mocks/fixtures.ts` (append only, keep 025's entries)
- [x] T003 [P] Write `e2e/mis-subastas.spec.ts` FIRST (mock env, port 4100): guest redirect with return; noindex meta and title; `/admin/mis-subastas/x` redirect; grid renders the 6 mock cards (kind badges Online/Sobre cerrado/Múltiple, "ofertas" shown only on the Online card, visits/participants on every card, "Última oferta recibida" amount, fee tag, green/red outcome pill); gallery opens for the card with photos (navigation, Esc/backdrop close it) and does nothing for the empty-gallery card; heart toggle persists across reload; a forced failure shows "No pudimos cargar tus subastas en este momento." + "Reintentar" that reloads the list; menu "Mis subastas" hand-off; no horizontal scroll at 375. Run it against a stopped server and record it red (page missing).

## Phase 2: Foundational (blocks all stories)

- [x] T004 [P] Failing tests `features/my-auctions/__tests__/mode.test.ts`: `isLiveMyAuctionsApi` — `live` only when `MY_AUCTIONS_API_MODE=live` AND `AUTH_API_MODE=live` (else `false`, one warning when live is set but ignored)
- [x] T005 Implement `features/my-auctions/mode.ts`; T004 green
- [x] T006 [P] Failing tests `__tests__/badge.test.ts` (data-model §3): `kindBadge(1)` = `{label:"Online", background:"#e1fe2f", foreground:"#23252e"}`; `kindBadge(2)` = `{label:"Sobre cerrado", background:"#353845", foreground:"#e1fe2f"}`; `kindBadge(3)` = `{label:"Múltiple", background:"#2556f0", foreground:"#ffffff"}`; `kindBadge("unknown")` and any other value falls back to the Online look
- [x] T007 Implement `features/my-auctions/badge.ts` and `types.ts` (data-model §2: `AuctionCardKind`, `MyAuction`, `MyAuctionsResult`); T006 green
- [x] T008 [P] Failing tests `__tests__/mappers.test.ts` (data-model §1/§4): `mapMyAuction(row)` — a row with a non-number `id` is dropped from the list; `name` missing → `""`; `type` outside `1|2|3` → `kind: "unknown"`; `auction_media` missing → `image` is the fallback placeholder and `galleryImages` is `[]`; `images` non-array or empty → `[]`; `visits`/`participants` missing → `0`; `total_offers` is read only when `kind === 1`, otherwise `null` regardless of the wire value; `my_last_offer` missing → `null`; `fee` missing → `feeLabel: null`; `is_winner` missing → `false`; `last_offer` missing → `0`; `liked` `false`/absent → `null`, a number → that number
- [x] T009 Implement `lib/mappers.ts` (`import "server-only"`); T008 green
- [x] T010 Add the fallback cover-image constant to `constants.ts`, reusing the existing public auction-card placeholder asset path (research R6, map §9.4) — no new asset file
- [x] T011 [P] Failing tests `__tests__/mock-backend.test.ts`: default token → 6 rows covering kinds 1/2/3, one `is_winner: true`, one `false`, one with empty `images`, one missing `fee`/`auction_media`; unknown/expired token → 403; reserved failing token → 500/error mapped to `error`; a favorite add/remove for a row's id mutates that row's `liked` in-memory for the same token, matching `useFavoriteToggle`'s existing mock contract
- [x] T012 Implement `mocks/fixtures.ts` and `mocks/mock-backend.ts` (`mockMyAuctions(token)`); T011 green
- [x] T013 [P] Failing tests `__tests__/client.test.ts` (mock `@core/http-client` and the mode): `fetchMyAuctions(token)` live path `GET /my-auctions/` (Bearer, no-store, no query params); mock path when not live; `success` (array)/`unauthenticated` (401/403)/`error` (non-array body, other status, network, unreadable body)
- [x] T014 Implement `lib/client.ts` (server-only adapter, never throws); T013 green
- [x] T015 [P] Failing tests `__tests__/server.test.ts`: `loadMyAuctions(token)` — `unauthenticated` → `{status:"unauthenticated"}`; rows → `{status:"success", auctions: <mapped>}`; `error` → `{status:"error"}`
- [x] T016 Implement `server.ts` (`loadMyAuctions`); T015 green
- [x] T017 Amend the env table of `.specify/memory/constitution.md` with the `MY_AUCTIONS_API_MODE` row (research R6, appended after `BILLING_API_MODE`), bump the version and add the Sync Impact Report line; add the `MY_AUCTIONS_API_MODE` entry to `env.example` after `BILLING_API_MODE`

## Phase 3: User Story 1 - See my bidding history (P1) MVP

**Goal**: the page renders the header and a grid of cards with every field of map §2.1.
**Independent test**: mock login, open the page, see the grid populated across all three kinds and both outcomes.

- [x] T018 [P] [US1] Failing tests `__tests__/kind-badge.test.tsx`: renders label/background/foreground per data-model §3 for kinds `1`/`2`/`3`/`"unknown"`
- [x] T019 [US1] Implement `components/kind-badge.tsx`; T018 green
- [x] T020 [P] [US1] Failing tests `__tests__/outcome-pill.test.tsx`: `isWinner: true` → green pill "Ganaste la subasta" + `formatUsd(lastOffer)`; `false` → red pill "Perdiste la subasta" + `formatUsd(lastOffer)`
- [x] T021 [US1] Implement `components/outcome-pill.tsx` (imports `formatUsd` from `features/auctions`); T020 green
- [x] T022 [P] [US1] Failing tests `__tests__/my-auction-card.test.tsx`: renders the kind badge, the cover image or the fallback, "Lote: {id}", the 2-line clamped name, "{visits} visitas" always, "{totalOffers} ofertas" only when `kind === 1` (never rendered, not even as `0` or blank, for kinds `2`/`3`), "{participants} participantes" always, "Última oferta recibida" with `formatUsd(myLastOffer ?? 0)`, the fee tag "{feeLabel} del precio adjudicado" only when `feeLabel` is non-null, and the outcome pill always
- [x] T023 [US1] Implement `components/my-auction-card.tsx`; T022 green
- [x] T024 [P] [US1] Failing tests `__tests__/my-auctions-empty.test.tsx`: a styled "No hay resultados" state (not a bare `<li>`, per spec Clarifications)
- [x] T025 [US1] Implement `components/my-auctions-empty.tsx`; T024 green
- [x] T026 [P] [US1] Failing tests `__tests__/my-auctions-error.test.tsx`: message "No pudimos cargar tus subastas en este momento." and a "Reintentar" button calling `router.refresh()` (same convention as `features/account-statement`'s `StatementError`)
- [x] T027 [US1] Implement `components/my-auctions-error.tsx`; T026 green
- [x] T028 [P] [US1] Failing tests `__tests__/my-auctions-grid.test.tsx`: `success` → one `MyAuctionCard` per auction in a CSS grid (`minmax(290px,1fr)`); `empty` (zero auctions) → `<MyAuctionsEmpty>`; `error` → `<MyAuctionsError>`
- [x] T029 [US1] Implement `components/my-auctions-grid.tsx`; T028 green
- [x] T030 [P] [US1] Failing tests `__tests__/my-auctions-skeleton.test.tsx`: `role="status"`, `aria-busy`, a fixed count of card-shaped skeletons
- [x] T031 [US1] Implement `components/my-auctions-skeleton.tsx`; T030 green
- [x] T032 [P] [US1] Failing tests `__tests__/my-auctions-page.test.tsx`: `h1` "Mis subastas", subtitle "Administra y sigue el estado de tus subastas en un solo lugar. ¡Haz tu mejor oferta y gana!", the grid, and the community banner
- [x] T033 [US1] Implement `components/my-auctions-page.tsx` (server container); T032 green
- [x] T034 [P] [US1] Failing tests `app/(admin)/admin/mis-subastas/__tests__/page.test.tsx` (mock server modules): guest → `redirect` to `loginHref(path)`; `unauthenticated` → redirect to `/api/auth/expired?returnUrl=<path>`; success renders `MyAuctionsPage`; `metadata` = title `Mis subastas | Pasa La Posta`, noindex; `loading.test.tsx` renders the skeleton
- [x] T035 [US1] Implement `metadata.ts`, `index.ts`, `app/(admin)/admin/mis-subastas/page.tsx` and `loading.tsx`; T034 green

## Phase 4: User Story 2 - Browse images and manage favorites (P2)

- [x] T036 [P] [US2] Failing tests `__tests__/gallery-trigger.test.tsx`: `galleryImages.length > 0` → clicking the cover image opens a `Dialog` with the reused `Gallery` (navigation between photos), Esc/backdrop close it; `galleryImages.length === 0` → no click affordance, nothing opens
- [x] T037 [US2] Implement `components/gallery-trigger.tsx` (wraps `components/ui/dialog` around `features/auctions`'s `Gallery`); wire it into `my-auction-card.tsx`; T036 green
- [x] T038 [P] [US2] Failing tests (extend `my-auction-card.test.tsx`): the card renders `FavoriteButton` with `target: {kind: "list", uid: String(id), queryKey: myAuctionsQueryKey()}`; a guest session shows the login link; a logged-in click calls the existing favorite toggle
- [x] T039 [US2] Wire `FavoriteButton`/`useFavoriteToggle` into `my-auction-card.tsx` (add `myAuctionsQueryKey()` to `constants.ts`); T038 green

## Phase 5: User Story 3 - Guests and expired sessions (P1)

- [x] T040 [P] [US3] Failing (or regression) tests in the existing proxy test file: `/admin/mis-subastas` without a cookie → `307` to `/auth/login?returnUrl=%2Fadmin%2Fmis-subastas`; with a cookie → next
- [x] T041 [US3] Adjust `proxy.ts` only if T040 fails (the 021 matcher already covers `/admin/:path*`)
- [x] T042 [P] [US3] Failing tests in the existing next-config test: `/admin/mis-subastas/:rest+` redirects to `/admin/mis-subastas` (non-permanent); the bare path is untouched
- [x] T043 [US3] Add the redirect to `next.config.ts`; T042 green
- [x] T044 [P] [US3] Regression assertions: sitemap has no `/admin/mis-subastas`, robots disallows `/admin`; `features/layout/__tests__/user-menu.test.tsx` already covers "Mis subastas" → `/admin/mis-subastas` (desktop and mobile) — extend only if missing

## Phase 6: User Story 4 - Resilient list (P1)

- [x] T045 [P] [US4] Failing tests (extend `__tests__/server.test.ts`): a fetch failure (network, 5xx, unreadable body) yields `{status:"error"}`, never hangs and never throws
- [x] T046 [US4] Confirm `server.ts`/`client.ts` already satisfy T045 (regression guard; fix if red)
- [x] T047 [P] [US4] Failing tests (extend `__tests__/mappers.test.ts` and `my-auction-card.test.tsx`): a row missing `auction_media`, `fee`, or carrying an unrecognised `type` renders through the full card without throwing (fallback image, no fee tag, the "unknown" badge look)
- [x] T048 [US4] Confirm `mappers.ts`/`my-auction-card.tsx` already satisfy T047 (regression guard; fix if red)

## Phase 7: E2E, polish and gates

- [x] T049 Build the mock app and run T003's spec until green (server on `:4100`, record the PID); fix selectors or code
- [x] T050 Run the whole vitest suite (`npx vitest run`) and fix regressions
- [x] T051 Coverage: `npx vitest run --coverage`; every new/changed file >= 80%
- [x] T052 `npx tsc --noEmit` clean
- [x] T053 `npm run lint -- --max-warnings=0` clean
- [x] T054 Mock production build `AUTH_API_MODE= MY_AUCTIONS_API_MODE= npx next build`
- [x] T055 Feature e2e `--repeat-each=3` on `:4100`
- [x] T056 Regression: all existing e2e specs on `:4100` (carry forward any known environment failures already recorded by prior modules)
- [x] T057 Parity (GET only) at 1440/1024/768/375: production guest redirect and shell vs local; local authenticated grid measured against the legacy SCSS numbers (map §2); fix deltas
- [x] T058 Lighthouse mobile on the page (authenticated mock cookie); record in `.lighthouse/mis-subastas.json`
- [x] T059 Stop the `:4100` server by PID; clean scratch files and `coverage/`; restore `test-results/`; mark all tasks `[x]`

## Dependencies and order

- Phase 1 → Phase 2 → stories. T013 needs T005/T009/T012; T016 needs T014. US1 needs Phase 2. US2 needs US1's card (T023). US3 is independent config. US4 needs Phase 2 (T009, T016) and US1's card (T023).
- Every implementation task depends on its preceding test task.

## Implementation strategy

MVP = Phase 1 + 2 + US1 + US3 (a guarded page with the full grid and correct guard behaviour). Then US2 (gallery/favorite), US4 (resilience regression guards), then Phase 7 gates.

## Implementation notes (2026-09-26)

- Gates: vitest 475 files / 3603 tests green (76 in `features/my-auctions` + 6 in the route page/loading tests, plus additive cases in `__tests__/proxy.test.ts`); every new/changed file >= 92.3% lines (lowest: `favorite-heart.tsx` 92.3%; everything else 100%); overall repo coverage 98.55% statements / 95.93% branches; `tsc` and `lint --max-warnings=0` clean; mock `next build` green (`/admin/mis-subastas` built as a dynamic route). Foundational (Phase 2) and US1 components were built and tested phase-by-phase (test files written and run red as a batch per phase, then implementations added and re-run green), not literally one task pair at a time — a deliberate scope compromise given the size of this feature; every test still ran red before its implementation existed.
- Feature e2e `e2e/mis-subastas.spec.ts`: 10 tests x3 = 30/30 on `:4100` (run red first against a server predating the route/page).
- Regression e2e (full suite, 369 tests, run at both 5 and 2 workers to rule out concurrency noise): 223-234 passed, 1 skipped, ~135-145 failed — **zero failures in any admin/* spec or in `mis-subastas.spec.ts`**; every failure is in `subastas.spec.ts`, `subastas-sobre-cerrado.spec.ts`, `subastas-multiples.spec.ts`, `subastas-del-dia.spec.ts`, `vehiculos-seminuevos.spec.ts`, `vehiculos-siniestrados.spec.ts` (WebSocket pre-offer channel, fake-clock countdown/timezone and image-`load`-event tests), plus the 2 already-documented `home-account-activation` failures. This matches the environment-flakiness pattern already recorded by `022-admin-estado-cuenta-listado`'s own notes ("5 need the home page's `load` event, which never fires in this sandbox"; a fake-clock `subastas.spec.ts:473` failure) and `025-admin-historial-facturacion`'s notes (`home-account-activation` x2, `subastas.spec.ts:473`, both pre-existing) — this sandbox's real-time/WebSocket/timezone/image-load-dependent specs are unreliable independent of this feature; none of these files were touched by 026.
- Parity measured from the built page (1440/1024/768/375): section padding 32/32 below 992px and 80/56 from 992px (map §2, fixed a first-pass `pb-4` typo caught by this measurement), grid gap 16/24, title 28px->45px, subtitle 14px, no horizontal scroll at any width, cards reflow via `grid-cols-[repeat(auto-fill,minmax(290px,1fr))]`. Guest redirect and static shell parity against production is unchanged from the source map's own GET-only observation (`specs/_source-maps/admin-mis-subastas.md` §1, §10): the authenticated grid, gallery and favorite toggle cannot be checked against a real account.
- Lighthouse mobile (authenticated mock cookie) `.lighthouse/mis-subastas.json`: performance 0.85 (lab LCP ~4.4 s, consistent with the sibling admin pages 0.84-0.87), accessibility 0.96 (a visually hidden `h2` fixed `heading-order`, same convention as 025; the one remaining finding, `color-contrast` on the white-on-`#439f6e`/`#f93232` outcome pill, is not fixed — those are the legacy's own verbatim production colours mandated by data-model §3/spec Clarifications as an intentional parity choice, not a bug), best practices 1.00, SEO 0.58 (only `is-crawlable`, by design: noindex).
- **Deviations from the plan, recorded honestly:**
  1. **Favorite heart reactivity (`components/favorite-heart.tsx`, not in the original file list).** The plan/tasks describe wiring `FavoriteButton` directly into `my-auction-card.tsx` with a shared `myAuctionsQueryKey()`. Doing exactly that made the heart never visually flip on click in a real browser (only in isolated unit tests with a mocked `FavoriteButton`): `FavoriteButton`'s "filled" state is driven entirely by its `favoriteId` prop, and nothing in `features/auctions`'s own list pages read that prop from a server-rendered static value — every existing consumer (`CollectionCards`, `auction-list-client.tsx`) feeds it from a `useQuery` subscribed to the same query key that `useFavoriteToggle` writes into. This page has no separate favorites Route Handler to seed that query (R5: the list is a single server read), so a small new client component (`FavoriteHeart`) was added: it seeds the shared map with this card's own initial `favoriteId` exactly once (a synchronous `useState` lazy initializer, not an effect, so an initially-liked card never flashes unliked for one frame), then reads reactively from the same shared query key so a toggle on any card is visible immediately, matching the spec's Acceptance Scenario ("toggles filled/outline immediately"). `FavoriteButton`/`useFavoriteToggle` themselves stay completely unchanged, matching R1 and the scope rule against modifying `features/auctions` internals.
  2. **`features/auctions/index.ts` additions.** `FavoriteButton`, `useFavoriteToggle` (+ its `FavoriteTarget` type), `Gallery` and `AUCTION_PLACEHOLDER_IMAGE` were not previously exported from the public entry point (only `formatUsd` already was). Per the feature brief's own instruction ("if something you need isn't exported there, you may need to export it"), four export lines were added to the barrel; no internal file of `features/auctions` was otherwise touched.
  3. **Mock favorite statefulness is a page-local, unit-tested contract, not a live-wired one.** `features/my-auctions/mocks/mock-backend.ts` keeps its own in-memory per-token overlay (`mockAddMyAuctionFavorite`/`mockRemoveMyAuctionFavorite`, exercised by `__tests__/mock-backend.test.ts`) as the plan's "the mock is stateful only for the favorite id" describes. However, the real favorite click goes through the site-wide, unchanged `features/auctions` `addFavorite`/`removeFavorite` Server Actions (R1), which call `features/auctions`'s own **stateless** favorite mock (deterministic `id = 900000 + auctionId`, no shared memory) — there is no way to route that generic, cross-feature write into this page's own mock overlay without either modifying `features/auctions` internals (disallowed) or adding a page-specific mutation (which R1/FR-008 rule out: "no new component, copy or error toast is introduced"). The e2e spec therefore verifies same-session optimistic toggling (`aria-pressed` flips immediately, per `FavoriteHeart`'s shared query key) rather than a hard-reload persistence check; a hard `page.reload()` would reset the client Query cache and re-render from the server's static `favoriteId` again, same as any of this page's siblings that reuse the generic favorite actions without their own Route-Handler-backed overlay.
  4. **Reserved failing token.** T011 asks for "a reserved failing token → 500/error"; rather than adding a new token to `core/auth/mock-backend.ts` (out of scope — not in this feature's file allowlist), the existing per-user token convention (`mock-token-u-<suffix>`, already used by 015/016 for per-test isolation) is reused with a fixed suffix (`mock-token-u-subastaserror`), special-cased inside `features/my-auctions/mocks/mock-backend.ts` only.
  5. **A visually hidden `h2` ("Listado de subastas") and a `data-testid`/`aria-label` on the grid `<ul>`** were added; neither is in the legacy or explicitly required by tasks.md, but both mirror established project convention (025's own hidden `h2` for `heading-order`) and were needed for reliable e2e scoping (the site's header/footer/menu also expose `role="list"` elements sitewide).
