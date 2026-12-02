---

description: "Task list for 018-vehiculos-seminuevos"
---

# Tasks: Vehículos seminuevos (curated collection page)

**Input**: Design documents in `specs/018-vehiculos-seminuevos/`

**Prerequisites**: plan.md, spec.md (clarified Q1–Q3), research.md
(R1–R13), data-model.md, contracts/api.md, contracts/pages.md,
contracts/route-handlers.md, quickstart.md; source map
`specs/_source-maps/vehicles-and-daily.md`; the shipped 015–017 foundation
(`features/auctions`, `app/(public)/subastas*/**`, `app/api/auctions/**`,
commit `f048737`).

**Tests**: MANDATORY (Principle VII, Strict TDD). In every task the tests
are written first and must FAIL for the right reason before implementing.
Coverage ≥ 80 % (target 100 %) for every new collection module, every
changed 015 module and `app/(public)/vehiculos-seminuevos/**`,
`app/api/auctions/collections/**`.

**Inherited conventions**: everything in 015–017 tasks.md "Inherited
conventions" (parity vs production, the browser never calls
`api.pasalaposta.com`, Spanish routes / English identifiers,
`min-[768|992|1200px]:` variants only, `vi.mock("server-only", () => ({}))`
where needed, no `loading.tsx`, feature imports only through the entry
points, `params`/`searchParams` awaited, builds and E2E on port 3100
only). `features/auctions` has two entries — `@features/auctions`
(client-safe) and `@features/auctions/server` (`server-only`, imported
**only** from `app/`). `features/auctions` must never import
`@features/home` (home already imports auctions): home pieces
(`HeroBanner`, `RegisterCta`, `BrandsSection`, `fetchHomeCta`, type
`Banner`) are composed in the route only. `vitest.config.ts`'s
`coverage.include` needs escaped parens for `app/(public)/...` globs. 017
learnings: a one-line re-export file needs its own trivial test to count
as covered; with fake timers use `vi.advanceTimersByTimeAsync` in `act`
(no `findBy*`); coverage is read from `coverage/lcov.info` (no json
reporter). Stop a server only by the PID listening on `:3100` (`lsof -ti
tcp:3100 | xargs kill`); **never `pkill` by name** (the user's own `next
dev` must keep running). Legacy repo
`/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src`.
**Verify every task's specific deliverable in the source before marking
it `[X]`** (017 lesson: never infer completion from a green suite).

**⚠️ Data safety**: the collection favorites Bearer read and every
favorite write go to the simulated backend unless `AUCTIONS_API_MODE=live`
(production only, only with `AUTH_API_MODE=live`). No automated test
writes to production (SC-002). Parity is GET-only on production.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[US#]**: user story from spec.md (US1–US4)

---

## Phase 1: Setup

**Purpose**: coverage scope, environment documentation, baseline.

- [X] T001 [P] `vitest.config.ts`: add `"app/\\(public\\)/vehiculos-seminuevos/**/*.{ts,tsx}"` to `coverage.include` (escaped parens, as the `subastas-multiples` entry; `features/auctions/**` and `app/api/auctions/**` are already included) and `features/auctions/mocks/collection-fixtures.ts` to `coverage.exclude` next to the other fixture files; keep the `unit` + `tz-*` projects unchanged.
- [X] T002 [P] Constitution env table in `.specify/memory/constitution.md`: extend the `AUCTIONS_API_MODE` row so the `mock` wording names the curated collection reads (fixtures) and the simulated set names the collection favorites Bearer read (`018-vehiculos-seminuevos`); no new variable; PATCH 1.1.7 → 1.1.8 + Sync Impact Report entry + footer "Versión"/"Última Enmienda" 2026-09-25 (wording-only; Principles untouched; confirm the current version is 1.1.7 first).
- [X] T003 Baseline: `npx vitest run` green (record file/test counts here), `npx tsc --noEmit` clean, `npm run lint -- --max-warnings=0` clean, before touching `features/auctions` or `app/`.

---

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: the collection registry, types, per-item kind, envelope
mapper, URL query lib, fixtures/mock, the server read, the retry action
and the two additive 015 widget props (research R1–R6, R11, R13). 015–017
stay green throughout (defaults keep their output unchanged).

**⚠️ CRITICAL**: no user story work begins until T014 passes.

- [X] T004 [P] Tests first `features/auctions/__tests__/collection-mappers.test.ts` (per-item kind part): `auctionKindOfType` — `1 → "auctions"`, `2 → "sealed"`, `3 → "multiple"`, and `undefined`, `null`, `0`, `4`, `"3"` (string), `1.5` → `"auctions"`; `mapCollectionItem(value)` returns `{kind, auction}` where `auction` deep-equals `mapAuctionItem(value)` for the same input (the raw `type` never changes the `AuctionItem`) and returns `null` when `mapAuctionItem` does (no `uid`/`id`, non-object); plus one assertion in `features/auctions/__tests__/mappers.test.ts` that a raw item with `type: 3` maps to output identical to the same item without `type`. Implement: `RawAuctionItem.type?: number | string | null` in `features/auctions/types.ts` (documented "collections only, never read by mapAuctionItem"), `CollectionItem = {kind: AuctionKind; auction: AuctionItem}` in `types.ts`, `auctionKindOfType` and `mapCollectionItem` in new `features/auctions/collection-mappers.ts` (client-safe, pure). `mapAuctionItem` and `AuctionItem` MUST NOT change.
- [X] T005 [P] Tests first `features/auctions/__tests__/collections.test.ts` + `constants.test.ts` addition: `AUCTION_COLLECTIONS.seminuevos` deep-equals data-model §1 exactly (`slug: "seminuevos"`, `path: "/vehiculos-seminuevos"`, `endpoint: "/seminuevos/"`, `heading: "Vehículos seminuevos"`, `title: "Vehículos seminuevos | Pasa La Posta"`, `description: "Bienvenido a Pasa La Posta! La Mejor plataforma de subastas online de carros, camiones, chatarra, maquinaria pesada, etc."`); it is the only entry; `collectionBySlug("seminuevos")` → that config, `collectionBySlug("siniestrados" | "" | "online")` → `null`; `auctionCollectionTag("seminuevos") === "auctions:collection:seminuevos"`; `COLLECTION_COPY.filterTitle === "Filtrar por empresa"`. Implement types `CollectionSlug = "seminuevos"`, `AuctionCollectionConfig` in `features/auctions/types.ts`, the registry in new `features/auctions/collections.ts`, `auctionCollectionTag` and `COLLECTION_COPY` in `features/auctions/constants.ts`.
- [X] T006 Tests first `features/auctions/__tests__/collection-mappers.test.ts` (envelope part), per data-model §3–§5: `mapAuctionCollection` on the production shape (map §2.4: `sub_title: null`, `banners[1]`, `banner: null`, `companies` name/slug only, `pricing {min: 0, max: null}`, items with `type`) → `subtitle: null`, one banner `{image, imageMobile}`, items in input order, companies derived, pricing from item prices; legacy shape `{results: [{subastas: {titulo, subtitulo: "x", items}, banner: "d.webp", banner_mobile: "m.webp", empresas, precios: {min: 100, max: 900}}]}` → `subtitle "x"`, one banner from the pair, pricing `{100, 900}`; `title`/`page_title`/`titulo` never appear in the output; banners: list preferred over the pair, `banner` as an array used as a list, a banner with only `image_mobile` → `image` = mobile, one without any image dropped, none → `[]`; non-object / `null` / array body → empty collection (`subtitle null`, `[]`, `[]`, `[]`, `pricing null`), never throws; invalid items dropped. `collectionCompanies`: key = slug else name, items without company skipped, first-appearance order, `count` per key, the same slug on items of different kinds grouped once. `normalizeCollectionPricing`: `{min: 0, max: null}` + prices 2500…92500 → `{2500, 92500}`; missing `min` → from items; no item prices → `null`; `min === max === 3200` → `{2560, 3840}` (w = 640); `min === max === 50` → `{0, 150}` (w = 100, min clamped at 0); fractional bounds → floor/ceil; numeric strings accepted (`toNumber`). Implement in `features/auctions/collection-mappers.ts`; types `RawAuctionCollection`, `AuctionCollection`, `CollectionBanner`, `CollectionCompany`, `CollectionPricing` in `types.ts`.
- [X] T007 [P] Tests first `features/auctions/__tests__/collection-query.test.ts` (data-model §6, contracts/pages.md §2): `parseCollectionQuery(params, collection)` accepts `URLSearchParams` and the Next record form (array values → first); `company` kept only when it equals a `companies[].key` (exact), else `null`; `min`/`max` only `/^\d+$/` with `min ≤ max`, then `clampPrice` (015, reused from `lib/list-query.ts`) against `collection.pricing` — full-bounds range → `null`, `pricing: null` → `null`, out-of-bounds values clamped; `type`, `id`, `date`, `page` ignored; `serializeCollectionQuery` → `company=…&min=…&max=…` in that order, empty string when nothing is set; `collectionHref("/vehiculos-seminuevos", query)` → bare path or `path?serialized`; `filterCollectionItems` — company match by key, price inclusive on `basePrice`, items with `basePrice: null` excluded only when a price filter is active, both combined (AND), order preserved, empty input → `[]`. Implement new `features/auctions/lib/collection-query.ts` (pure, client-safe); type `CollectionQuery` in `types.ts`.
- [X] T008 Tests first `features/auctions/__tests__/collection-mock-backend.test.ts`: `MOCK_SEMINUEVOS_COLLECTION` has exactly the 8 items of data-model §8 in that order (uids taken from `FIXTURE_UIDS.liked`, online n=5, n=6, n=10, sealed n=1, multiple n=1, n=5, `MULTIPLE_FIXTURE_UIDS.liked`), each item's `type` as in the table (item 6 without `type`), base prices/currencies copied from the source fixtures (assert against the source fixture objects, not retyped literals), no detail-only keys (`details`, `purchase_condition`, `warranty`, `consider_reservation_price`, `banners`, `winner`), `liked: false`, `pricing: {min: 0, max: null}`, three banners via `banners[]`, `sub_title: null`, no string contains `pasalaposta.com`; `mapAuctionCollection(MOCK_SEMINUEVOS_COLLECTION)` → companies `rimac-seguros (3)`, `pasa-la-posta (2)`, `pacifico-seguros (1)` and pricing `{2500, 92500}`; `mockAuctionCollection("seminuevos")` → 200 + that envelope, unknown slug → 404; `mockCollectionFavorites("seminuevos", token)` → expired mock token (`MOCK_EXPIRED_TOKEN`) 403, otherwise the same items with `liked` = `LIKED_FAVORITE_ID` for `FIXTURE_UIDS.liked`, `MULTIPLE_LIKED_FAVORITE_ID` for `MULTIPLE_FIXTURE_UIDS.liked`, `false` elsewhere; unknown slug → 404. Implement new `features/auctions/mocks/collection-fixtures.ts` (reuse the fixture objects; export `toListItem` from `mocks/mock-list.ts` instead of duplicating it) and the two functions in `features/auctions/mocks/mock-backend.ts`; existing mock tests unchanged.
- [X] T009 Tests first `features/auctions/__tests__/client.test.ts` additions (contracts/api.md §1): `fetchAuctionCollection("seminuevos")` calls `httpClient.get("/seminuevos/", {next: {revalidate: 60, tags: ["auctions:collection:seminuevos"]}})` with **no query string**; 200 object body → `{status: "success", data: mapAuctionCollection(body)}` (also with `items: []`); non-2xx, network failure, array/`null` body → `{status: "error"}`; an unregistered slug (cast) → `{status: "error"}` without any call; with `AUCTIONS_API_MODE=mock` → answered by `mockAuctionCollection` with zero `httpClient` calls. Implement `fetchAuctionCollection` in `features/auctions/client.ts` (server-only, reusing its `read`/`toResponse` helpers).
- [X] T010 [P] Tests first `features/auctions/__tests__/actions.test.ts` additions: `retryAuctionCollection("seminuevos")` → `updateTag("auctions:collection:seminuevos")` exactly once; unknown slug, `""`, `3`, `null` → no call; `retryAuctionList` cases unchanged. Implement in `features/auctions/actions.ts`.
- [X] T011 [P] Tests first `features/auctions/__tests__/filter-menu.test.tsx` additions: an option with `href`/`active` uses them (link `href`, `aria-current="true"` when `active`) and ignores `listPath`/`query` for that option; options without them behave exactly as today (existing assertions green). Implement optional `href?: string; active?: boolean` on `FilterMenuOption` in `features/auctions/components/list/filter-menu.tsx`.
- [X] T012 [P] Tests first `features/auctions/__tests__/price-range.test.tsx` additions: with `preserve={{company: "rimac-seguros"}}` and `query = {filter: null, price: null, date: null}`, committing `[3000, 60000]` navigates to `/vehiculos-seminuevos?company=rimac-seguros&min=3000&max=60000` (preserved params first); committing the full range navigates to `/vehiculos-seminuevos?company=rimac-seguros`; committing the current range makes no navigation; without `preserve` every existing assertion stays green (015 hrefs byte-identical). Implement optional `preserve?: Record<string, string>` in `features/auctions/components/list/price-range.tsx`.
- [X] T013 Entry points and audits: `features/auctions/index.ts` exports (client-safe) `AUCTION_COLLECTIONS`, `collectionBySlug`, `COLLECTION_COPY`, `auctionKindOfType`, `mapCollectionItem`, `mapAuctionCollection`, `parseCollectionQuery`, `serializeCollectionQuery`, `collectionHref`, `filterCollectionItems` and the new types (`CollectionItem`, `AuctionCollection`, `CollectionBanner`, `CollectionCompany`, `CollectionPricing`, `CollectionQuery`, `AuctionCollectionConfig`, `CollectionSlug`); `features/auctions/server.ts` exports `fetchAuctionCollection`; `features/auctions/__tests__/entry-points.test.ts` asserts the new client-safe exports exist and `@features/auctions` still loads without `server-only`; audits: `rg "@features/home" features/auctions` → nothing; `rg "@/?features/auctions/(?!server)" app features --pcre2` → no deep import; `rg "@features/auctions/server" features shared core` → nothing but comments.
- [X] T014 Regression checkpoint: `npx vitest run` green (015–017 suites unchanged), `npx tsc --noEmit`, `npm run lint -- --max-warnings=0`, `npx next build` green (015–017 routes' kinds unchanged), and `e2e/subastas.spec.ts` + `e2e/subastas-sobre-cerrado.spec.ts` + `e2e/subastas-multiples.spec.ts` green on `:3100` (`next start -p 3100`; stop it by the `:3100` PID only). Known pre-existing flake allowed: `e2e/subastas.spec.ts:473` ("Ingresar a subasta en vivo"), record if it fails.

**Checkpoint**: collection foundation ready; `/subastas*` render exactly as before.

---

## Phase 3: User Story 1 — Browse the seminuevos collection (Priority: P1) 🎯 MVP

**Goal**: `/vehiculos-seminuevos` renders banner, fixed heading, the card
grid with per-item kind cards and links, empty/error states, and closes
with the home register banner and brands strip.

**Independent Test**: in `mock` mode open `/vehiculos-seminuevos` as a
guest: the home swiper banner, "Vehículos seminuevos", 8 cards in
fixture order (sealed card "Finaliza" without heart, multiple cards visits
only, PEN card `S/.`), each card opening its kind's detail; unit tests
cover empty ("No hay resultados", no filter bar) and error (message +
working retry).

- [X] T015 [P] [US1] Tests first `features/auctions/__tests__/collection-error.test.tsx`: `CollectionError {slug}` renders `AUCTION_COPY.list.error` with `role="alert"` and a "Reintentar" `RetryButton` whose action is `retryAuctionCollection` bound to `slug` (mock `../actions`, click → action called with `"seminuevos"`, then `router.refresh`). Implement `features/auctions/components/collection/collection-error.tsx` (server).
- [X] T016 [P] [US1] Tests first `features/auctions/__tests__/collection-cards.test.tsx` (no hearts yet — US3): `CollectionCards {items, renderedAt}` renders one `AuctionCard` per item in order inside 015's grid (`ul` with `grid-cols-1 … min-[1200px]:grid-cols-4`); per item: `kind`, `timeWording`, `showOfferStats`, `heart` from `AUCTION_KINDS[item.kind]` — online card shows `N Ofertas`/`N Participantes` and "Empieza", sealed shows "Finaliza" and renders no heart slot, multiple shows only visits; links via `auctionDetailUrl(item.kind, uid)` (`/subastas/…`, `/subastas-sobre-cerrado/…`, `/subastas-multiples/…`); a PEN item shows `S/.`; an item with missing optional data renders without crashing. Implement `features/auctions/components/collection/collection-cards.tsx` (`"use client"`; interactive kinds get no `heartSlot` yet).
- [X] T017 [US1] Tests first `features/auctions/__tests__/collection-list-page.test.tsx`: `CollectionListPage {config, state, query, renderedAt}` (server) renders 015's section container, `h2` = `config.heading` (never the service title), the subtitle `p` only when `state.data.subtitle` is a non-empty string, **no** intro paragraph; `error` → `CollectionError slug={config.slug}`; success with no items → `ListEmpty` ("No hay resultados"); success with items → `CollectionCards` with the items; the content sits inside `ListPendingBoundary` (fallback = heading + 4 `AuctionCardSkeleton`s); no filter bar in this story (added in US2); SC-008 guard: one case renders it with a synthetic second config (cast, e.g. `{slug: "demo", heading: "Demo", …}`) and asserts only config values appear — nothing seminuevos-specific is hard-coded. Implement `features/auctions/components/collection/collection-list-page.tsx`; export `CollectionListPage` from `features/auctions/index.ts`.
- [X] T018 [US1] Tests first `app/(public)/vehiculos-seminuevos/__tests__/page.test.tsx` (mock `@features/auctions/server`, `@features/home`, spy on `@features/auctions` components as `app/(public)/subastas/__tests__/page.test.tsx` does): awaits `searchParams`; reads `fetchAuctionCollection("seminuevos")` and `fetchHomeCta()` in parallel; banner: success with ≥ 1 banner (including exactly 1) → `HeroBanner` with `{status: "success", data}` mapped to home `Banner` (`title1`, `title2`, `description`, `url`, `textButton` = `null`), 0 or error → no banner; then `CollectionListPage config={AUCTION_COLLECTIONS.seminuevos}`; then `RegisterCta` + `BrandsSection` in the `/subastas` wrapper (`max-w-[1440px] … pb-12`) in success, empty and error states; no `application/ld+json`. Implement `app/(public)/vehiculos-seminuevos/page.tsx` (metadata in US4).
- [X] T019 [US1] Checkpoint: `npx vitest run features/auctions app/\(public\)/vehiculos-seminuevos`, `tsc`, lint; `next build` shows `/vehiculos-seminuevos` ƒ; smoke on `:3100` for quickstart §1 steps 1–2 (without filters); record results here.

---

## Phase 4: User Story 2 — Narrow by company and price (Priority: P2)

**Goal**: company + price filters in the URL, applied on the server to
the in-memory collection (clarified Q1).

**Independent Test**: in `mock` mode pick `RÍMAC SEGUROS (3)`, then a
price range, then a no-match range, then "Limpiar filtro"; reload and
back/forward keep the state.

- [X] T020 [P] [US2] Tests first `features/auctions/__tests__/collection-filter-bar.test.tsx`: `CollectionFilterBar {path, companies, pricing, query}` (server) renders `h4` "Filtrar por empresa", one `FilterMenu` (label "Empresa", or the chosen company's name) with one option per company (`type: "company"`, `id` = 1-based position (React key only, never in a URL), `name`, `qty` = `count`, `href` = `collectionHref(path, {...query, company: key})`, `active` for the chosen key) and **no** category menu; `ClearFilterButton listPath={path}` only when `query.company` or `query.price` is set; `PriceRange` only when `pricing` is non-null, with `pricing = {min, max}`, `query = {filter: null, price: query.price, date: null}`, `listPath = path` and `preserve = {company}` when a company is chosen. Implement `features/auctions/components/collection/collection-filter-bar.tsx`.
- [X] T021 [US2] Tests first: `collection-list-page.test.tsx` additions — the filter bar renders before the heading only when the collection has items **before filtering** (hidden for an empty collection and for error), the grid shows `filterCollectionItems(items, query)`, a no-match filter shows "No hay resultados" with the bar still visible; `page.test.tsx` additions — `parseCollectionQuery(await searchParams, data)` is passed to `CollectionListPage` (e.g. `?company=rimac-seguros&min=3000&max=60000`, legacy `?type=company&id=1` ignored); when the read failed the route passes the empty query `{company: null, price: null}`. Implement the wiring in `collection-list-page.tsx` and `app/(public)/vehiculos-seminuevos/page.tsx`.
- [X] T022 [US2] Checkpoint: vitest/tsc/lint; smoke on `:3100` (`mock`) for quickstart §1 step 3 (company, price, combined, no-match, clear, reload, back/forward); record here.
  - Result: `npx vitest run features/auctions app` 149 files / 1271 tests green, `tsc` clean, lint clean, `next build` ok. Smoke on `:3100` (raw HTML): bare 8 cards; `?company=rimac-seguros` 3; `+min=3000&max=60000` 2; `?min=2600&max=2700` and combined with company → "No hay resultados" with the filter bar + "Limpiar filtro" still present; legacy `?type=company&id=1` ignored (8 cards); out-of-range price is clamped to the 015 pricing bounds (`min=99000&max=99999` → the 92,500 item). Reload/back-forward are URL-driven (server-rendered) and asserted in the T031 E2E.

---

## Phase 5: User Story 3 — Favorites on collection cards (Priority: P3)

**Goal**: hearts on online/multiple cards per 015 FR-026 without making the
page per-user (research R9).

**Independent Test**: guest heart → login → back here; logged in, the two
liked fixtures load filled; toggle; forced failure rolls back with the
toast.

- [X] T023 [P] [US3] Tests first `features/auctions/__tests__/writes.test.ts` additions (contracts/api.md §2): `fetchCollectionFavorites("seminuevos")` — no session → `{}` with no upstream call; session in mock/default mode → `mockCollectionFavorites` → `{[FIXTURE_UIDS.liked]: LIKED_FAVORITE_ID, [MULTIPLE_FIXTURE_UIDS.liked]: MULTIPLE_LIKED_FAVORITE_ID}`; `AUCTIONS_API_MODE=live` + `AUTH_API_MODE=live` → `httpClient.get("/seminuevos/", {cache: "no-store", headers: Bearer})` with no query string, only positive-integer `liked` kept; 401/403 → `clearSession()` + `{}`; other failure / non-object body → `{}`; unknown slug → `{}` without calls. Implement in `features/auctions/writes.ts`; export from `features/auctions/server.ts`.
- [X] T024 [US3] Tests first `app/api/auctions/collections/[slug]/favorites/__tests__/route.test.ts` (contracts/route-handlers.md §1): unknown slug → 404 `{"error":"not-found"}`; guest → `{}`; authenticated → the map; a rejected `fetchCollectionFavorites` → 200 `{}` (logged); every answer `private, no-store`; `dynamic === "force-dynamic"`; the token never in the body. Implement `app/api/auctions/collections/[slug]/favorites/route.ts`.
- [X] T025 [P] [US3] Tests first `features/auctions/__tests__/use-collection-favorites.test.tsx`: key `["auctions", "collections", slug, "favorites"]` (`collectionFavoritesQueryKey`); guest or `enabled: false` → zero requests, `{}`; authenticated → `GET /api/auctions/collections/{slug}/favorites` (`cache: "no-store"`, `credentials: "same-origin"`), keeps only `uid → positive integer`; non-OK / bad shape → `{}`; `retry: false`, `refetchOnWindowFocus: false`. Implement `features/auctions/hooks/use-collection-favorites.ts`.
- [X] T026 [US3] Tests first `collection-cards.test.tsx` additions: `CollectionCards` gains `slug`; online and multiple cards get a `FavoriteButton` (`auctionId`, `favoriteId` from `useCollectionFavorites`, `target: {kind: "list", uid, queryKey: collectionFavoritesQueryKey(slug)}`), sealed cards none; the favorites query is disabled when no item has an interactive heart; guest heart = login link; preloaded ids fill hearts; a toggle writes optimistically into that query and a failing `addFavorite` rolls back with "No se pudo actualizar tus favoritos." (reusing `useFavoriteToggle` unchanged). Implement in `collection-cards.tsx`; `CollectionListPage` passes `config.slug`.
- [X] T027 [US3] Checkpoint: vitest/tsc/lint; manual on `:3100` (`mock`) for quickstart §1 step 4; record here.
  - Result: vitest/tsc/lint green (see T030). Verified on `:3100` (`mock`) through the T031 E2E US3 block: guest heart → `/auth/login` → back on `/vehiculos-seminuevos`; logged in, cards 1 and 8 (liked fixtures) load `aria-pressed=true`, the sealed card has no heart, toggling online n=5 fills it; forcing auction id 999 on the `addFavorite` Server Action rolls back with "No se pudo actualizar tus favoritos.". Route: guest `{}`, unknown slug 404, `private, no-store`.

---

## Phase 6: User Story 4 — Search engines and shared links (Priority: P3)

**Goal**: title, description, self-canonical, OG on the server; sitemap
entry (research R10).

**Independent Test**: raw HTML of `/vehiculos-seminuevos?company=x` and
`/sitemap.xml`.

- [X] T028 [P] [US4] Tests first `features/auctions/__tests__/metadata.test.ts` additions + `app/(public)/vehiculos-seminuevos/__tests__/metadata.test.ts`: `collectionMetadata(AUCTION_COLLECTIONS.seminuevos)` equals contracts/pages.md §3 (title, production description, canonical `${SITE_URL}/vehiculos-seminuevos`, OG `{title, description, url, siteName: "Pasa la Posta", locale: "es_PE", type: "website"}`), no JSON-LD; the route's exported `metadata` equals it. Implement `collectionMetadata` in `features/auctions/metadata.ts` (export from `index.ts`) and `export const metadata` in `app/(public)/vehiculos-seminuevos/page.tsx`.
- [X] T029 [P] [US4] Tests first `features/auctions/__tests__/sitemap.test.ts` additions + `app/__tests__/sitemap.test.ts` additions: `getCollectionSitemapEntries(now)` → exactly `[{url: "${SITE_URL}/vehiculos-seminuevos", lastModified: now, changeFrequency: "daily", priority: 0.8}]` (one per registered collection, no per-item entries, no upstream read); `app/sitemap.ts` appends them after the auctions entries, `revalidate = 3600` kept (update the tail-slice assertions as 017 did). Implement in `features/auctions/sitemap.ts` (export from `server.ts`) and `app/sitemap.ts`.
- [X] T030 [US4] Checkpoint: vitest/tsc/lint; `next build`; raw HTML on `:3100` (quickstart §1 step 6); record here.
  - Result: vitest features/auctions app 153 files / 1311 tests green, tsc + lint clean; `next build`: `/vehiculos-seminuevos` ƒ, `/api/auctions/collections/[slug]/favorites` ƒ, `/sitemap.xml` ○ 1h. Raw HTML on `:3100` (`?company=x`): title "Vehículos seminuevos | Pasa La Posta", production description, canonical `https://www.pasalaposta.com/vehiculos-seminuevos` (no params), OG title/description/url/site_name/locale es_PE/type website, zero `application/ld+json`; `/sitemap.xml` lists `/vehiculos-seminuevos`. Favorites route: guest → 200 `{}`, unknown slug → 404, both `private, no-store`.

---

## Phase 7: Polish & verification

- [X] T031 E2E `e2e/vehiculos-seminuevos.spec.ts` (quickstart §3) against `npx next build && npx next start -p 3100`, `PLAYWRIGHT_BASE_URL=http://localhost:3100`: one `describe` per story US1–US4 as quickstart §3 lists; copy the SC-002 listener, `RECAPTCHA_STUB` route and login helpers from `e2e/subastas-multiples.spec.ts`; every stateful test logs in as its own `postor-<suffix>@pasalaposta.test`; US1 also asserts SC-003 (open every card's link in turn — each detail loads with its auction's name, none redirects to `/`), SC-005 (from `/`, the menu "Vehículos → Vehículos seminuevos" reaches this page) and that `/vehiculos-seminuevos/x` answers the not-found page; US2 also asserts SC-004 (each filter navigation shows the filtered grid within 1 s after the first, warm load); the rollback test rewrites the `addFavorite` Server Action body to auction id 999 (015 convention; start from a non-favorited online card).
  - Result: `e2e/vehiculos-seminuevos.spec.ts`: 15 tests (US1 ×5 incl. SC-003/SC-005/404, US2 ×5 incl. SC-004, US3 ×3, US4 ×2) + SC-002 listener; 15/15 green on `:3100` mock; `--repeat-each=3` 45/45 with `--workers=2`. With 5 parallel workers the SC-005 test (`page.goto("/")`, the home reads production's banners/logos) occasionally hits the known parallel `page.goto` timeout; it passes with `--workers=1` (5/5).
- [X] T032 Gates: `npx vitest run` all green (record counts vs T003); `npx vitest run --coverage` ≥ 80 % (target 100 %) for every new collection file, each changed 015 file, `app/(public)/vehiculos-seminuevos/**`, `app/api/auctions/collections/**` (read `coverage/lcov.info`); `npx tsc --noEmit`; `npm run lint -- --max-warnings=0`; `next build` route kinds (`/vehiculos-seminuevos` ƒ, `/api/auctions/collections/[slug]/favorites` ƒ, `/sitemap.xml` ○ 1h, 015–017 unchanged).
  - Result: `npx vitest run` 324 files / 2375 tests green (T003 recorded no baseline counts; 149 files / 1271 tests of `features/auctions app` before US3/US4 → 153 / 1311 after). Coverage (v8, `coverage/lcov.info`), overall 98.19 % stmts / 95.21 % branches; every new/changed file ≥ 80 %: lines 100 % for page.tsx, favorites route, collections, collection-{mappers,cards,error,filter-bar,list-page,query}, use-collection-favorites, actions, client, writes, metadata, sitemap, filter-menu, price-range, constants; mocks/mock-backend 98.5 % lines; branches 83–100 % (lowest price-range 83.3 %, metadata 85.7 %); types.ts is type-only. `tsc` clean, lint 0 warnings, `next build` route kinds: `/vehiculos-seminuevos` ƒ, `/api/auctions/collections/[slug]/favorites` ƒ, `/sitemap.xml` ○ 1h, 015–017 routes unchanged.
- [X] T033 Visual parity (SC-001, ≤ 4 px at 1440/1024/768/375): default mode on `:3100` vs `https://www.pasalaposta.com/vehiculos-seminuevos` (empty on 2026-09-25), GET only: banner, heading, "No hay resultados"; record each delta > 4 px here, marking the deliberate ones (capitalised heading Q2, CTA + brands Q3, padded single banner research R7; superseded: the banner is now always the home `HeroBanner` swiper in home's container, no padded `PageBanner`). Hero geometry (x, width, height, 24px radius, 48px arrows straddling the edge at -24px, dots) measured identical to `/` at 1440/1200/1024/768/640/375; header to hero 32px and hero to the next block 48px like home; asserted in `e2e/vehiculos-seminuevos.spec.ts`.
  - Result: Default mode (`:3100`, real empty read) vs production, GET only, banner / heading / empty-state boxes (x,y,w,h). Fixed during this task: the single banner rendered edge-to-edge (x=0, full width) while production's sits in the page container (x=48/24/24/16); `page.tsx` then wrapped `PageBanner` in the `max-w-[1440px] px-4 min-[768px]:px-6 min-[1200px]:px-12` container (test added), so banner x/width match at all four widths (48/1344, 24/976, 24/720, 16/343). Remaining deltas > 4 px: (1) banner height 400 vs 380 at 1440 and 290 vs 276 at 1024 (≤ 1 px at 768/375): `PageBanner`'s shared 1344×400 image ratio vs production's fixed slide height, not changed to avoid touching the static pages that share it (deliberate, research R7); (2) heading 43 vs 52 px tall (32 vs 36 at ≤ 768) and y 593 vs 605 (1440), 498 vs 516 (1024), 638 vs 657 (768), 418 vs 437 (375): consequence of (1) plus 015's heading classes and the capitalised heading (Q2, deliberate; inherited from 015); (3) "No hay resultados": centered in 015's empty box (104 px tall, y 668 vs 697 at 1440) vs production's left-aligned 21 px line — 015/016's already-accepted "No hay resultados alignment" delta, inherited; (4) page is taller (1671 vs 1015 at 1440) because of the register CTA + brands strip (Q3, deliberate); production shows carousel arrows on its single slide, this page originally had none by design; superseded, the banner is always the home swiper (research R7).
  - Visible-gap follow-up (2026-09-25): hero bottom -> first visible content measured 80px at >= 992px (filter bar `py-8`) and 72px at < 992px without a filter bar (heading `pt-6`) vs home's 48px; fixed collection-only (filter bar `pb-8` only, heading offset only below a filter bar): now 48px at 1440/1200/1024/992/768/375, asserted in the three hero-box e2e tests and `collection-list-page.test.tsx`; see research R7.

- [X] T034 Lighthouse (mobile) on `:3100/vehiculos-seminuevos` (`mock`) per quickstart §5 (`.lighthouse/vehiculos-seminuevos.json`); record the score and production's here.
  - Result: `:3100/vehiculos-seminuevos` (`mock`, mobile, perf preset, `.lighthouse/vehiculos-seminuevos.json`): performance 0.94 (94), LCP 2.7 s, TBT 160 ms, CLS 0. Production (`https://www.pasalaposta.com/vehiculos-seminuevos`, same command, run twice): Lighthouse could not compute a category score (TBT metric missing, `DOM.resolveNode` errors on the Angular page), LCP 8.0 s, CLS 0.767, so the migrated page is clearly better on the comparable metrics.
- [X] T035 015–017 regression: `npx vitest run features/auctions app` green; `e2e/subastas.spec.ts`, `e2e/subastas-sobre-cerrado.spec.ts`, `e2e/subastas-multiples.spec.ts` green on `:3100` (`mock`) incl. `--repeat-each=3` (only the known `subastas.spec.ts:473` flake allowed, recorded).
  - Result: `npx vitest run features/auctions app` green (153+ files, see T032). `:3100` (`mock`): `subastas` + `subastas-sobre-cerrado` + `subastas-multiples` 101/102 (only the known `subastas.spec.ts:473` flake); `--repeat-each=3` 304/306 (the two failures are again `subastas.spec.ts:473`).
- [X] T036 Full E2E suite on `:3100` (`mock`); only known failures allowed: `home-account-activation` ×2, the `subastas.spec.ts:473` flake, and parallel `page.goto` timeouts that pass with `--workers=1`; record results here.
  - Result: Full E2E on `:3100` (`mock`, 5 workers): 213 passed, 1 skipped, 6 failed — `home-account-activation` ×2 and `subastas.spec.ts:473` (known), plus `contacto.spec.ts:179` and `layout-navigation.spec.ts:36,49`, which are the known parallel `page.goto` timeouts: re-run with `--workers=1` all 10 tests of `contacto` + `layout-navigation` pass. All 15 `vehiculos-seminuevos` tests passed.
- [X] T037 Cleanup: stop the `:3100` server by its PID only, remove scratch scripts/screenshots/`coverage/`, keep only `.lighthouse/vehiculos-seminuevos.json` from this feature, restore `test-results/` (`git checkout -- test-results/.last-run.json`, remove untracked failure folders).
  - Result: `:3100` server stopped by PID (port free), `coverage/` and scratch screenshots/scripts removed, `test-results/.last-run.json` restored, no failure folders left; only `.lighthouse/vehiculos-seminuevos.json` kept. Final: vitest 324 files / 2376 tests, tsc and lint clean.

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (T001–T003)**: none.
- **Foundational (T004–T014)**: after Setup; blocks every story. Inside:
  T004 and T005 first (types); T006 after T004; T007 after T006 (needs
  `AuctionCollection`); T008 after T006 (mapper assertions); T009 after
  T005/T006/T008; T010 after T005; T011/T012 independent; T013 after
  T004–T012; T014 last.
- **US1 (T015–T019)**: after Foundational; T015/T016 parallel → T017 → T018 → T019.
- **US2 (T020–T022)**: after US1 (edits `CollectionListPage` and the route); T020 → T021 → T022.
- **US3 (T023–T027)**: after US1 (edits `CollectionCards`); independent of US2. T023/T025 parallel, T024 after T023, T026 after T025.
- **US4 (T028–T030)**: after US1 (route exists); independent of US2/US3.
- **Polish (T031–T037)**: after all stories; T031 before T032; T037 last.

### Within each story

Tests first and failing → implementation → story checkpoint. Pure/config
modules before hooks, hooks before components, components before routes.

## Parallel Examples

```bash
# Foundational
T004 per-item kind | T005 registry | T011 FilterMenu href | T012 PriceRange preserve
# US1
T015 CollectionError | T016 CollectionCards
# US3
T023 fetchCollectionFavorites | T025 useCollectionFavorites
# US4
T028 metadata | T029 sitemap
```

## Implementation Strategy

### MVP first

1. Setup (T001–T003) → Foundational (T004–T014): 015–017 still green.
2. US1 (T015–T019): `/vehiculos-seminuevos` browsable. **STOP and VALIDATE**
   (quickstart §1 steps 1–2) — MVP = Setup + Foundational + US1.

### Incremental delivery

3. US2 → URL filters. 4. US3 → favorites. 5. US4 → SEO + sitemap.
6. Polish (T031–T037).

## Notes

- 019 (`/vehiculos-siniestrados`, `/siniestrados/`) and 020
  (`/subastas-del-dia`, `/today/`) should need only: a registry entry, the
  `CollectionSlug`/`path`/`endpoint` union members, fixtures, one route
  file, and (020) the home "Subastas del día" tab link fix. If either needs
  more, the foundation here is mis-shaped — flag it rather than patching
  around it.

## Analyze log (2026-09-25)

`/speckit-analyze` over spec.md, plan.md, research.md, data-model.md,
contracts/*.md, quickstart.md and tasks.md reported **8 findings (0
CRITICAL, 2 HIGH, 4 MEDIUM, 2 LOW)**. Coverage: 16/16 FR and 8/8 SC have at
least one task (100 %); no unmapped task. Every HIGH and MEDIUM item was
fixed in these docs (no source, config or constitution change); task IDs
stayed stable (T001–T037).

- **H1 (Inconsistency, spec vs clarification Q1)**: SC-004 ("grid updates in
  under 200 ms") assumed browser-side filtering; after Q1 (filters in the
  URL) every filter change is a server re-render. **Fixed**: SC-004 now
  reads "filtered grid within 1 s on a warm cache (no fresh service read)",
  plan Performance Goals aligned, T031 asserts it.
- **H2 (Constitution, Principle II)**: collections live in
  `features/auctions` instead of a folder for the legacy `vehicles-page`
  module. Not auto-resolvable (the constitution's referenced "tabla de
  migración" is not in the document, and the alternative forces exporting
  ~10 auctions internals). **Kept as a documented ⚠ deviation** (plan
  Constitution Check + Complexity Tracking, research R1), same treatment as
  015's two-entry deviation — **confirmed by the user on 2026-09-25
  (option A: collections inside `features/auctions`)**.
- **M1 (Coverage)**: SC-003 (every card opens a loading detail) and SC-005
  (menu entry works) had no explicit task assertion. **Fixed**: T031 US1.
- **M2 (Coverage)**: spec Edge Case "unknown sub-path → not-found" had no
  task. **Fixed**: T031 US1.
- **M3 (Underspecification)**: `FilterMenuOption` requires `type`, `id`,
  `qty`; T020 did not say what a slug-keyed company passes. **Fixed**: T020
  (`type: "company"`, `id` = position as React key only, `qty` = count).
- **M4 (Underspecification)**: the query passed on a failed read was
  undefined. **Fixed**: T021 (empty query).
- **L1 (Terminology)**: spec "Collection company: name and slug only" vs
  data-model `CollectionCompany {key, name, count}`. **Fixed**: spec Key
  Entities distinguishes the wire shape from the derived filter option.
- **L2 (Coverage)**: SC-008 (a second collection needs no behaviour change)
  had no guard test. **Fixed**: T017 renders with a synthetic config.
