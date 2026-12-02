# Research: Vehículos seminuevos (curated collection page)

**Feature**: `018-vehiculos-seminuevos` | **Date**: 2026-09-25

Builds on everything 015–017 decided (their research is binding and cited
as "015 R*n*", "016 R*n*", "017 R*n*"): `features/auctions` with a
client-safe `index.ts` and a server-only `server.ts` (015 T028 deviation),
`AUCTIONS_API_MODE` (015 R14), the Data Cache + tag pattern for list reads,
the list shell pieces (`FilterMenu`, `PriceRange`, `ClearFilterButton`,
`ListPendingBoundary`, `ListEmpty`, `AuctionCard`), favorites machinery
(`FavoriteButton`, `useFavoriteToggle`, `addFavorite`/`removeFavorite`),
metadata/sitemap helpers, E2E and builds on port 3100 only, per-test mock
logins `postor-<suffix>@pasalaposta.test`, never `pkill` (only the `:3100`
PID), `vitest.config.ts` `coverage.include` globs with escaped parens.
Learned values reused verbatim: card badge breakpoint **992 px**, base
prices `USD 3,200` (`formatPrice`), guarantees `USD 200.00`
(`formatUsd`). Only what is new or different is recorded here.

**Sources**:
- Spec `specs/018-vehiculos-seminuevos/spec.md` (FR-001–FR-016,
  SC-001–SC-008, clarifications Q1–Q3).
- `specs/_source-maps/vehicles-and-daily.md` §0–§9 (cited "map §n", its
  risks "map R1–R13").
- Legacy Angular: `main/modules/front/vehicles-page/*`,
  `main/modules/front/vehiculos-seminuevos/index.module.ts`,
  `main/core/services/api/api.service.ts:274-284`.
- Code read: `features/auctions/{index,server,kinds,constants,types,
  mappers,client,writes,actions,metadata,sitemap}.ts`,
  `features/auctions/lib/list-query.ts`,
  `features/auctions/components/list/*`, `components/auction-card.tsx`,
  `hooks/use-list-favorites.ts`, `mocks/{mock-backend,mock-list,fixtures,
  multiple-fixtures,sealed-fixtures}.ts`, `features/home/{index,types}.ts`,
  `features/home/components/hero-banner.tsx`,
  `shared/components/{page-banner,retry-button}.tsx`,
  `app/(public)/subastas/page.tsx`, `app/sitemap.ts`,
  `.specify/memory/constitution.md` (Principles II–IX).
- Next docs read (`node_modules/next/dist/docs/01-app/03-api-reference/`):
  `04-functions/updateTag.md` (Server Actions only; next request waits for
  fresh data), `04-functions/fetch.md` (`next.revalidate`, `next.tags`),
  `03-file-conventions/page.md` (`searchParams` is a Promise),
  `03-file-conventions/route.md`, `04-functions/generate-metadata.md`,
  `03-file-conventions/01-metadata/sitemap.md`. Nothing beyond what 015
  already exercised.

---

## R1. A curated collection, not a kind; lives in `features/auctions`

**Decision**: Model `/vehiculos-seminuevos` as a **curated collection**:
a registry entry (`AUCTION_COLLECTIONS.seminuevos`) + one server read +
one generic list page. It is **not** a new `AuctionKind`/`AUCTION_KINDS`
entry, and it lives in `features/auctions` (new `collections.ts`,
`collection-mappers.ts`, `lib/collection-query.ts`,
`components/collection/`).

**Rationale**: `AuctionKind` is the detail-route/API-prefix axis
(`/products`, `/sealed`, `/multiple`) with DRF pages, a filters endpoint,
detail pages and per-kind card settings; a collection has none of that and
may mix kinds (020's `/today/`, map §6.3). Everything the page renders
(card, filter widgets, list states, favorites, mappers, mock mode) is
internal to `features/auctions`.

**Alternatives**: a 4th kind (breaks the `listPath`/`apiPrefix`/`filtersPath`
unions, sitemap and detail assumptions); a filtered view of `/products/`
(no reliable filter reproduces the curated list, map §6.3); a new
`features/vehicle-collections` mapped 1:1 to the legacy `vehicles-page`
module (Principle II letter) — rejected because it would import ~10
auctions internals across the entry point or force exporting them. This is
recorded as a Principle II ⚠ deviation (plan Constitution Check),
confirmed by the user on 2026-09-25.

## R2. Server read: one Data Cache fetch per collection

**Decision**: `fetchAuctionCollection(slug)` in `client.ts` (server-only):
`httpClient.get(config.endpoint, {next: {revalidate: 60, tags:
[auctionCollectionTag(slug)]}})`, tag `auctions:collection:{slug}`;
**never** appends a query string (the backend ignores every param, map
§2.1, FR-002). Mock mode (`isMockAuctionsReads()`) answers
`mockAuctionCollection(slug)` without network. Non-2xx, non-object body or
unknown slug → `{status: "error"}`; otherwise `{status: "success", data:
mapAuctionCollection(body)}` (also when `items` is empty).

**Rationale**: same caching contract as 015's list reads (60 s, tag for the
retry); filter/price navigations re-render the dynamic route but hit the
Data Cache, so the service is read at most once per 60 s (FR-009).

**Alternatives**: `"use cache"` (not used anywhere in the project,
`cacheComponents` off); passing filters upstream (ignored by the service).

## R3. Tolerant envelope mapper

**Decision**: `mapAuctionCollection(value)` (pure, client-safe, never
throws) normalises:
- `data = results[0]` when `results` is a non-empty array, else the body
  (legacy mock shape, map §2.1/§2.2);
- items: `data.items` → `data.subastas.items` → `[]`, each through
  `mapCollectionItem` (invalid items dropped);
- subtitle: `data.sub_title` → `data.subastas.subtitulo` → `null` (text
  only; `title`/`page_title`/`titulo` are **ignored**, clarified Q2);
- banners: `data.banners[]` → `data.banner` when it is an array →
  `[{image: data.banner, image_mobile: data.banner_mobile}]` → `[]`; a
  banner without any image is dropped; one missing image falls back to
  the other;
- companies: `data.companies` → `data.empresas` → `[]`, kept as
  `{name, slug}` only (no id/qty/logo exists, map §2.4);
- pricing: `data.pricing` → `data.precios`, then `normalizeCollectionPricing`
  (R6).

**Rationale**: faithful to `VehiclesPageService.get()` (map §2.2) without
its crashes (map R12).

**Alternatives**: only the current shape — cheap to keep the legacy one,
and it is what the dev mock of the legacy used.

## R4. Per-item kind without touching `AuctionItem`

**Decision**: `RawAuctionItem` gains `type?: number | null`. A new pure
`auctionKindOfType(type)` maps `1 → "auctions"`, `2 → "sealed"`, `3 →
"multiple"`, anything else (missing, 0, 4, string) → `"auctions"` (spec
default). Collections carry `CollectionItem = {kind: AuctionKind; auction:
AuctionItem}` built by `mapCollectionItem(value) = mapAuctionItem(value)`
+ `auctionKindOfType(value.type)`. `mapAuctionItem` and `AuctionItem` are
unchanged.

**Rationale**: every `mapAuctionItem` consumer (015–017 lists, home,
layout search) and every `toEqual` on its output stays green; the wrapper
is only built by collections. Card presentation then reads
`AUCTION_KINDS[kind]` (`timeWording`, `card.showOfferStats`,
`card.heart`) and links with `auctionDetailUrl(kind, uid)` (spec
"Resolved": card links and presentation by item kind; map R2 fixed, not
ported).

**Alternatives**: `kind` field on `AuctionItem` (touches ~30 existing
assertions and home's `FilterCard` typing); resolving by
`company.menu_type` (a company attribute, not the auction's own — map §5
prefers `type`).

## R5. URL filter params and server-side application

**Decision**: `?company={key}&min={int}&max={int}` on
`/vehiculos-seminuevos`, where `key` = the company's `slug` (or its `name`
when the service sends no slug). `parseCollectionQuery(searchParams,
collection)` keeps `company` only if it matches a company present in the
collection's items; `min`/`max` as in 015 (`/^\d+$/`, `min ≤ max`), then
`clampPrice` (015, reused) against the normalised bounds, so a range equal
to the full bounds is `null` (no filter). `filterCollectionItems(items,
query)` applies company AND price (`basePrice` between bounds, inclusive,
currency-blind as production, map R6). `serializeCollectionQuery` orders
`company, min, max`; `collectionHref(path, query)` builds links. Unknown
params (015's `type`/`id`/`date`, `page`) are ignored.

**Rationale**: clarified Q1 (filters in the address, like 015). A new
param name is needed because collection companies have no numeric id, so
015's `?type=company&id={id}` cannot identify them (map R5); `company` is
the natural English identifier and reads the same as 015's
`type=company`. Filtering on the server keeps the first view filtered
(FR-001, FR-011) and needs no client state.

**Alternatives**: client-only filtering (production; rejected by Q1);
reusing `type=company&id=` with synthetic ids (unstable between
responses); `?empresa=` (Spanish identifiers are for routes only).

## R6. Price bounds normalisation

**Decision**: `normalizeCollectionPricing(pricing, items)`:
1. `min = toNumber(pricing.min)`, `max = toNumber(pricing.max)` (null,
   non-numeric → `null`).
2. If `max` is `null` (production sends `max: null`, map §2.4) **or** `min`
   is `null`, both bounds come from the items' `basePrice` values
   (`Math.min`/`Math.max` of the non-null ones); no item prices →
   `pricing: null` (no slider).
3. If `min === max`, widen by `max(round(max * 0.2), 100)` on both sides,
   `min` clamped at 0 (legacy `resolvePriceRange`, map §2.3).
4. Bounds are rounded to integers (URL params are integers).

**Rationale**: spec Edge Cases (no upper bound; single price still usable);
fixes the legacy's `Number(null) === 0` bug (map §2.3, R12).

**Alternatives**: trusting `pricing` as-is (0–0 slider on production data).

## R7. Banner: always home's `HeroBanner` swiper

**Decision**: the **route** renders the banner from
`collection.banners` (success state only): 0 banners → nothing; ≥ 1 →
`HeroBanner` from `@features/home` (the same swiper carousel as the home
page, inside home's own container: `mx-auto w-full max-w-[1344px] px-4 pt-8 pb-12`, i.e. home's `max-w-[1344px] px-4 py-8` with the 48px `gap-12` to the next block expressed as bottom padding) with the banners mapped to home's `Banner`
(`title1`, `title2`, `description`, `url`, `textButton` = `null`) inside
`{status: "success"}`. A single banner is still rendered by the swiper.

**Rationale**: the page must look like the home page's banner in every
state; `HeroBanner` is the only carousel in the codebase and already
handles one slide (no loop). Revised from the original decision (PageBanner
for a single banner, padded container), which showed a different look for
one banner. `features/home` already imports `@features/auctions`, so the
composition must happen in `app/` (as `/subastas` already composes
`RegisterCta`/`BrandsSection`).

**Alternatives**: `PageBanner` for one banner (rejected: inconsistent with
home); a new carousel in `features/auctions` (duplicate swiper wiring).

**Visible gap under the hero (measured 2026-09-25, mock build, Playwright: hero bottom -> top of the first visible h2/h4/button of the collection shell)**: the hero container's `pb-12` gives the 48px, but the filter bar's own `min-[992px]:py-8` added 32px above the controls at >= 992px (measured 80px at 1440/1200/1024/992, 48px at 768/375), and the heading's `pt-6` added 24px at < 992px when no filter bar precedes it (empty/error state, measured 72px at 768/375). Fixed collection-only in `features/auctions/components/collection/` (filter bar `min-[992px]:pb-8`; heading top spacing only below a filter bar); the 015-017 list components are untouched. Final: **48px at 1440, 1200, 1024, 992, 768 and 375** on `/vehiculos-seminuevos`, `/vehiculos-siniestrados` and `/subastas-del-dia`, asserted by the hero-box e2e tests (width 992 added) and by `collection-list-page` unit tests.

## R8. List states and a collection-scoped retry

**Decision**: `CollectionListPage` (server) renders, inside
`ListPendingBoundary` (015, reused, so filter/price/clear navigations show
a skeleton): the filter bar **only when the collection has items**
(FR-003), the fixed heading (`config.heading`, clarified Q2) and the
optional subtitle, then:
- `state.status === "error"` → `CollectionError` = 015's
  `AUCTION_COPY.list.error` + `RetryButton` bound to a new Server Action
  `retryAuctionCollection(slug)` (`updateTag(auctionCollectionTag(slug))`
  for a registered slug; unknown slug no-op);
- no items after filtering (or none at all) → 015's `ListEmpty`
  ("No hay resultados");
- otherwise `CollectionCards`.
No intro paragraph (map §4.2). No infinite scroll, no pagination (the
service returns the whole list, map R4). No `VisibilityRefresh` (not in the
legacy, not in the spec).

**Rationale**: FR-007 (015 error + retry), R12 (no endless skeleton).
`ListError`/`retryAuctionList` are bound to `AuctionSlug`; a small sibling
avoids changing them.

**Alternatives**: generalising `ListError` with an `onRetry` prop (touches
015; the sibling is 15 lines); reusing `AuctionListPage` (kind-bound,
paginated, infinite scroll).

## R9. Favorites for a collection

**Decision**: US3 via a **dynamic** Route Handler
`GET /api/auctions/collections/[slug]/favorites` (unknown slug → 404) over
`fetchCollectionFavorites(slug)` (`writes.ts`, server-only): no session →
`{}`; session → Bearer `GET {config.endpoint}` (live) or
`mockCollectionFavorites(slug, token)` (default and mock modes), mapping
items whose `liked` is a positive integer to `{[uid]: liked}`; 401/403 →
`clearSession()` + `{}`; other failure → `{}` (hearts stay empty, never
blocks). Response `private, no-store`, `dynamic = "force-dynamic"`.
Client: `useCollectionFavorites(slug, enabled)` (`useQuery`, key
`["auctions", "collections", slug, "favorites"]`, enabled only for an
authenticated header session, `retry: false`, `refetchOnWindowFocus:
false`). `CollectionCards` renders a `FavoriteButton` only for items whose
kind's `card.heart` is `"interactive"` (online, multiple; sealed has none,
016), with target `{kind: "list", uid, queryKey}` — so the existing
`useFavoriteToggle` writes optimistically into this query and rolls back
with the existing toast. Adds/removes reuse `addFavorite`/`removeFavorite`
(kind-agnostic, by auction id).

**Rationale**: FR-012 (015 FR-026) without making the public page
per-user (map R11: `vary: Cookie`, guest `liked: false`). A dynamic
`[slug]` segment keeps 019/020 config-only (no new route file per
collection), unlike 015–017's per-kind concrete favorites routes.

**Alternatives**: reading `liked` on the page render (per-user, uncacheable);
reusing `/api/auctions/{kindSlug}/favorites` (list query + page semantics
don't exist for collections, and items span kinds).

## R10. SEO and sitemap

**Decision**: `collectionMetadata(config)` → `title` = config title
(`Vehículos seminuevos | Pasa La Posta`), `description` = production's
text (`Bienvenido a Pasa La Posta! La Mejor plataforma de subastas online
de carros, camiones, chatarra, maquinaria pesada, etc.`, map §1),
`alternates.canonical` = `${SITE_URL}/vehiculos-seminuevos` (never with
params), `openGraph` `{title, description, url, siteName: "Pasa la Posta",
locale: "es_PE", type: "website"}` (015's `OPEN_GRAPH`). No JSON-LD.
`getCollectionSitemapEntries(now)` returns one `{url, changeFrequency:
"daily", priority: 0.8}` entry per registered collection; `app/sitemap.ts`
appends it (no per-item entries: items already appear under their kind).

**Rationale**: FR-013, Principle IX; fixes the legacy home canonical (map
R13).

**Alternatives**: new copy for the description (not asked; production's
text kept).

## R11. Mock fixtures reuse existing kind fixtures

**Decision**: `mocks/collection-fixtures.ts` builds the `seminuevos`
envelope from **existing** raw fixtures plus `type`:
online `MOCK_AUCTIONS` n=1 (`FIXTURE_UIDS.liked`, pre-favorited), n=5 and
n=6 (PEN), sealed `MOCK_SEALED_AUCTIONS` n=1 (`type: 2`, no heart),
multiple `MOCK_MULTIPLE_AUCTIONS` n=1 and n=5 (bare: no company, category,
fee, operation state, year), the multiple special `MULTIPLE_FIXTURE_UIDS.liked`
(pre-favorited), and online n=10 (no company) with `type` removed (falls
back to online) — 8 items, exact list in data-model §6 (online n=2–4 are
avoided: they are the visit-failure / pre-offer / channel-error specials); banners = three desktop/mobile pairs via `banners[]` (so the swiper shows in mock mode; the single-`banner` string shape stays supported by the mapper);
`pricing: {min: 0, max: null}` (production's quirk, exercises R6);
`companies` = `{name, slug}` of the companies present; `sub_title: null`;
`title: "vehículos seminuevos"` (ignored). `mockAuctionCollection(slug)`
answers this for `seminuevos`, `404` for an unknown slug.
`mockCollectionFavorites(slug, token)`: expired mock token → 403; else the
same items with `liked` = `LIKED_FAVORITE_ID` for `FIXTURE_UIDS.liked` and
`MULTIPLE_LIKED_FAVORITE_ID` for `MULTIPLE_FIXTURE_UIDS.liked`, `false`
otherwise. Items keep their fixture order (the service's order,
FR-006).

**Rationale**: SC-003 (every card opens a detail that loads) is only true
in mock mode if the uids exist in the kind mocks; production is empty (map
R1), so the fixture is the only populated source. Several companies (the
shared `pacifico-seguros` slug across online and multiple fixtures
exercises grouping by key), mixed kinds, a PEN and a bare item cover the
spec's edge cases.

**Alternatives**: new synthetic uids (cards would 404 in mock mode); the
production `/today/` items (real uids unknown to the mocks).

## R12. What E2E can and cannot trigger in mock mode

**Decision**: E2E (`e2e/vehiculos-seminuevos.spec.ts`) covers the
populated page, card links per kind (opening the mock detail), filters in
the URL (company, price, combined, no-match, clear, reload/back/forward),
favorites (guest login link, preload, toggle, rollback via 015's
Server-Action body rewrite to auction id 999), SEO raw HTML and the
sitemap. The **collection-level** empty and error states are covered by
unit/component tests (route test with a mocked `fetchAuctionCollection`,
`CollectionListPage`, `CollectionError`, `retryAuctionCollection`) and by
a manual default-mode check against production, which is empty today
(quickstart §1 step 5, GET only).

**Rationale**: the collection read takes no parameters, so mock mode has
no request-scoped trigger (015's `?type=company&id=500` trick needs params
that reach the mock); adding a cookie/header test hook to production code
for one state is not worth it.

**Alternatives**: a mock-only cookie scenario (test hook in shipped code);
a second mock-only collection slug (would need a route).

## R13. Generalisations of shipped 015 widgets (additive only)

**Decision**:
- `FilterMenuOption` gains optional `href?: string` and `active?: boolean`;
  when present `FilterMenu` uses them instead of
  `listHref(listPath, {...query, filter})` / the `query.filter` match.
  `CollectionFilterBar` passes company options with precomputed
  `collectionHref`s (id = 1-based position, used only as the React key).
- `PriceRange` gains optional `preserve?: Record<string, string>`: the
  params placed **before** `min`/`max` in the price navigation href
  (`company` for collections), so hrefs serialise as `company, min, max`.
  Collections pass `query = {filter: null, price, date: null}`.
- `ClearFilterButton(listPath)` and `ListPendingBoundary` are reused as-is
  (clear navigates to the bare path: company and price reset, FR-010).

**Rationale**: functions cannot be passed from Server Components to these
Client Components; precomputed hrefs/params keep them server-driven, and
omitting the new props yields byte-identical output for 015–017 (guarded
by their suites). The legacy filter's category dropdown is simply not
rendered (map §3: hidden by CSS).

**Alternatives**: forking both widgets (drift from production parity
fixes); a callback prop (not serialisable).
