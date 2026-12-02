# Implementation Plan: Vehículos seminuevos (curated collection page)

**Branch**: `018-vehiculos-seminuevos` | **Date**: 2026-09-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/018-vehiculos-seminuevos/spec.md`

## Summary

Migrate the legacy `/vehiculos-seminuevos` page (legacy
`main/modules/front/vehiculos-seminuevos` → shared `vehicles-page`
component, map §0) on top of the `features/auctions` foundation shipped by
015–017, introducing a small **curated collection** concept instead of a
new auction kind (map §6.3, research R1):

- **Collection registry** (`AUCTION_COLLECTIONS`, client-safe): one entry
  `seminuevos` = route `/vehiculos-seminuevos`, upstream `/seminuevos/`,
  fixed heading `Vehículos seminuevos`, route title/description. 019
  (`siniestrados`) and 020 (`today`) are one registry entry + one route
  file each (FR-014, R1).
- **Server read** `fetchAuctionCollection(slug)` (server-only, Data Cache
  60 s, tag `auctions:collection:{slug}`, never any query param upstream,
  FR-002) + a pure, tolerant mapper for the flat envelope (banners list vs
  single pair, `pricing.max: null`, name/slug-only companies, the legacy
  `results[0]`/`subastas`/`empresas`/`precios` shape) returning
  `SectionState<AuctionCollection>` (R2, R3).
- **Per-item kind**: `RawAuctionItem.type` (1/2/3) → a `CollectionItem =
  {kind, auction}` wrapper around the untouched `mapAuctionItem`, so every
  card renders and links as its own kind (`AUCTION_KINDS[kind].card`,
  `auctionDetailUrl`) without changing `AuctionItem` or any 015–017 test
  (R4).
- **Filters in the URL** (clarified Q1): `?company={slug}&min=&max=`,
  parsed and applied on the server to the in-memory collection (first view
  already filtered, no client loading), company options + counts derived
  from the items. Reuses `FilterMenu`, `PriceRange`, `ClearFilterButton`
  and `ListPendingBoundary` through two **additive, default-preserving**
  props (`FilterMenuOption.href/active`, `PriceRange.preserve`) (R5, R6).
- **Page**: route composes the banner (always the home `HeroBanner`
  carousel, also for one banner, R7), `CollectionListPage`
  (filter bar only with items, fixed heading + optional service subtitle,
  card grid / `No hay resultados` / list error + collection-scoped retry,
  R8) and closes with the home `RegisterCta` + `BrandsSection`
  (`fetchHomeCta`, clarified Q3) exactly like `/subastas`.
- **Favorites** (US3): a dynamic `GET /api/auctions/collections/[slug]/favorites`
  Route Handler (Bearer read of the collection endpoint → `{uid:
  favoriteId}`, simulated unless `AUCTIONS_API_MODE=live`) +
  `useCollectionFavorites`; toggles reuse `FavoriteButton` /
  `useFavoriteToggle` / `addFavorite` / `removeFavorite` unchanged (R9).
- **SEO**: `collectionMetadata(config)` (title, production description,
  self-canonical, OG, no JSON-LD) + one sitemap entry per registered
  collection (R10).
- **Mock mode**: a populated deterministic `seminuevos` fixture built from
  **existing** online / sealed / multiple fixture auctions (so every card
  opens a working mock detail, SC-003) plus `type` (R11).

## Technical Context

- **Language/Version**: TypeScript 5 strict, React 19.2, Next.js 16.3.6
  (App Router, Turbopack, `cacheComponents` **off**, as 015–017).
- **Primary Dependencies**: none new. `@tanstack/react-query`
  (`useCollectionFavorites`), `@base-ui/react` (reused `FilterMenu`),
  `swiper` (reused through `HeroBanner`), `sonner` (reused favorites
  toast).
- **Storage**: none new. httpOnly `plp_session` read server-side; Next Data
  Cache for the collection read (60 s, per-collection tag) and the home
  CTA (as 015).
- **Testing**: Vitest + RTL (Strict TDD, coverage ≥ 80 %, target 100 % for
  every new collection module and each generalised 015 file); Playwright
  `e2e/vehiculos-seminuevos.spec.ts` + regression of `e2e/subastas*.spec.ts`
  (015/016/017), `AUCTIONS_API_MODE=mock` on port **3100** only.
- **Target Platform**: modern browsers, 375–1440 px+; Node server.
- **Project Type**: web app (single Next.js project).
- **Performance Goals**: server render only touches the Data Cache;
  filter/price changes re-render the route without a fresh upstream read
  inside the 60 s window (FR-009); a filter/price navigation shows the
  filtered grid within 1 s on a warm cache for 100 items (SC-004; the
  in-memory filter itself is O(n) and negligible).
- **Constraints**: zero browser requests to `*.pasalaposta.com` except S3
  media; no upstream query params (the backend ignores them, map §2.1);
  no write outside `AUCTIONS_API_MODE=live`; token never reaches the
  browser; production GET-only in every automated or parity step.
- **Scale/Scope**: 1 route, 1 dynamic Route Handler (collection
  favorites), 1 new Server Action (`retryAuctionCollection`), ~9 new
  modules in `features/auctions` (registry, mappers, query lib, 4
  components, 1 hook, fixtures), 5 small additive generalisations of
  shipped 015 modules (defaults unchanged), 0 new dependencies, 0 new env
  variables.

## Constitution Check

*GATE: evaluated before Phase 0 and again after Phase 1.*

| Principle | Compliance | Status |
|---|---|---|
| I. Fixed stack | Client fetch only through TanStack Query (`useCollectionFavorites` → `useQuery`; toggles reuse `useFavoriteToggle` → `useMutation`); UI primitives reused (`Menu`, `Slider`, `Skeleton`, `Button`); `swiper` already audited (home). | ✅ |
| II. Features | The legacy `vehicles-page` module renders only auction cards, the auctions filter and auction detail links; its 3 route modules are config-only (map §0). It lives in `features/auctions` as a `collections` sub-area (R1) instead of a new `features/vehicle-collections`, because the pieces it needs (card, filter widgets, list states, favorites machinery, mock mode, mappers) are internal to `features/auctions` and a sibling feature would have to import them across the entry point or widen `@features/auctions`' public surface. **Deviation** from "one feature folder per migrated Angular module": recorded in Complexity Tracking; confirmed by the user on 2026-09-25, like 015's two-entry deviation. Inherited: 015's two entry points (`index.ts` + `server.ts`); 018 adds exports to both, never a third. Home pieces (`HeroBanner`, `RegisterCta`, `BrandsSection`, `fetchHomeCta`) are composed by the **route**, never imported by `features/auctions` (home already depends on auctions; the reverse would be a cycle). | ⚠ deviation (R1) + ⚠ inherited (015 T028) |
| III. Server by default | Route, `CollectionListPage`, `CollectionFilterBar`, `CollectionError`: Server Components. Client islands only: `CollectionCards` (favorites query + hearts), reused `FilterMenu`, `PriceRange`, `ClearFilterButton`, `ListPendingBoundary`, `HeroBanner` (any ≥ 1 banners), `FavoriteButton`, `RelativeTimeBadge`. | ✅ |
| IV. Explicit states, 403 | `SectionState<AuctionCollection>` (`success` \| `error`; the empty collection is a `success` with `items: []` because it still carries banners/subtitle — data-model §3); `httpClient` never throws; a 401/403 on the Bearer favorites read → `clearSession()` + `{}` (015 pattern). | ✅ |
| V. httpOnly auth | Bearer only on the server (`readSession()`); the browser receives only `{uid: favoriteId}`. | ✅ |
| VI. Next 16 | `searchParams` awaited; fetch `next: {revalidate: 60, tags}`; `updateTag` only inside the new Server Action (docs `04-functions/updateTag.md`); Route Handler `force-dynamic` + `private, no-store`; no `"use cache"`; no `proxy.ts` change. | ✅ |
| VII. TDD ≥ 80 % | Tests first per module (tasks.md); coverage `include` += `app/\(public\)/vehiculos-seminuevos/**` (escaped parens); `exclude` += `features/auctions/mocks/collection-fixtures.ts`; E2E for US1–US4; 015/016/017 unit + E2E regression after each generalisation. | ✅ |
| VIII. Aliases, zero warnings | `@core`, `@shared`, `@features`, `@app`; `lint --max-warnings=0`. | ✅ |
| IX. SEO | Title, description, self-canonical, OG on the route; sitemap entry; no JSON-LD (production has none, map §1). | ✅ |
| Env variables | No new variable. `AUCTIONS_API_MODE`'s row now also covers the collection read (mock fixtures) and the collection favorites Bearer read: wording-only PATCH as a DoD task (as 016/017). | ✅ (DoD task) |

**Post-design re-check** (after data-model and contracts): no new
violations. The Principle II row stays ⚠ (R1, same scope); every 015
generalisation is additive with defaults that keep 015–017 output
byte-identical (guarded by their unit + E2E suites at the Foundational
checkpoint).

## Project Structure

### Documentation (this feature)

```text
specs/018-vehiculos-seminuevos/
├── spec.md
├── plan.md                 # this file
├── research.md             # R1–R13
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── api.md              # upstream collection endpoint + mock behaviour
│   ├── pages.md            # route, query params, metadata, copy, sitemap
│   └── route-handlers.md   # collection favorites Route Handler, Server Action, query keys
├── checklists/requirements.md
└── tasks.md                # /speckit-tasks
```

### Source Code (repository root)

```text
app/(public)/vehiculos-seminuevos/
├── page.tsx                      # dynamic; collectionMetadata(AUCTION_COLLECTIONS.seminuevos); await searchParams; fetchAuctionCollection("seminuevos") + fetchHomeCta(); banner (HeroBanner) + CollectionListPage + RegisterCta + BrandsSection
└── __tests__/{page,metadata}.test.tsx

app/api/auctions/collections/[slug]/favorites/route.ts   # GET {uid: favoriteId}; unknown slug → 404; private, no-store
app/sitemap.ts                    # + getCollectionSitemapEntries()
vitest.config.ts                  # coverage include += app/\(public\)/vehiculos-seminuevos/**; exclude += mocks/collection-fixtures.ts

features/auctions/
├── index.ts                      # + AUCTION_COLLECTIONS, collectionBySlug, collectionMetadata, parseCollectionQuery, CollectionListPage, types
├── server.ts                     # + fetchAuctionCollection, fetchCollectionFavorites, getCollectionSitemapEntries
├── collections.ts                # NEW registry: AUCTION_COLLECTIONS, collectionBySlug (client-safe)
├── collection-mappers.ts         # NEW pure: auctionKindOfType, mapCollectionItem, mapAuctionCollection, normalizeCollectionPricing, collectionCompanies
├── lib/collection-query.ts       # NEW pure: parseCollectionQuery, serializeCollectionQuery, collectionHref, filterCollectionItems
├── types.ts                      # + RawAuctionItem.type; + RawAuctionCollection, AuctionCollection, CollectionItem, CollectionCompany, CollectionBanner, CollectionQuery, AuctionCollectionConfig, CollectionSlug
├── constants.ts                  # + auctionCollectionTag(slug); + COLLECTION_COPY (filter title "Filtrar por empresa")
├── metadata.ts                   # + collectionMetadata(config)
├── sitemap.ts                    # + getCollectionSitemapEntries(now)
├── client.ts                     # + fetchAuctionCollection(slug) (server-only)
├── writes.ts                     # + fetchCollectionFavorites(slug) (server-only, Bearer)
├── actions.ts                    # + retryAuctionCollection(slug) (Server Action, updateTag)
├── mocks/
│   ├── collection-fixtures.ts    # NEW: seminuevos envelope from existing online/sealed/multiple fixtures + type
│   └── mock-backend.ts           # + mockAuctionCollection(slug), mockCollectionFavorites(slug, token)
├── hooks/use-collection-favorites.ts   # NEW: useQuery, session-gated
└── components/
    ├── list/filter-menu.tsx          # GENERALISE: FilterMenuOption gains optional href/active (used when present)
    ├── list/price-range.tsx          # GENERALISE: optional preserve?: Record<string,string> kept on price navigations
    └── collection/
        ├── collection-list-page.tsx  # server: section, ListPendingBoundary, filter bar (items only), heading, grid/empty/error
        ├── collection-filter-bar.tsx # server: "Filtrar por empresa", FilterMenu (company only), ClearFilterButton, PriceRange
        ├── collection-cards.tsx      # "use client": grid, per-item kind card settings, hearts via useCollectionFavorites
        └── collection-error.tsx      # server: list error copy + RetryButton(retryAuctionCollection)

e2e/vehiculos-seminuevos.spec.ts
.specify/memory/constitution.md   # AUCTIONS_API_MODE row wording + PATCH bump (DoD)
```

**Structure Decision**: same layering as 015–017 (app = routes and
cross-feature composition; `features/auctions` = domain, two entries;
per-user data through a Route Handler reading `core/auth`). Collections
get their own `collections.ts` registry, `collection-mappers.ts`,
`lib/collection-query.ts` and `components/collection/`, mirroring how 016
and 017 isolated `sealed`/`multiple` pieces. `AuctionKindConfig`,
`AUCTION_KINDS`, `ListQuery`, `AuctionListPage`, `FilterBar`,
`AuctionListClient`, `mapAuctionItem` and `retryAuctionList` are **not**
changed. No `update-agent-context.sh` exists (spec-kit 1.0.6); no agent
file is touched.

### Rendering per route

| Route | Mode | Server work | Client islands |
|---|---|---|---|
| `/vehiculos-seminuevos` | dynamic (searchParams) | collection read (Data Cache 60 s), URL filter applied in memory, home CTA | `CollectionCards`, `FilterMenu`, `PriceRange`, `ClearFilterButton`, `ListPendingBoundary`, `FavoriteButton`, `RelativeTimeBadge`, `HeroBanner` (≥ 2 banners only) |

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|---|---|---|
| Collections inside `features/auctions` (Principle II deviation, R1) | The legacy `vehicles-page` is an auctions list variant: every piece it renders is internal to `features/auctions` | A new `features/vehicle-collections` would import card/filter/mocks/mappers across `@features/auctions`' entry (not exported today) or force exporting ~10 internals; 019/020 would inherit that coupling |
| Two additive props on shipped 015 widgets (`FilterMenuOption.href/active`, `PriceRange.preserve`) | The widgets build `ListQuery` hrefs keyed by numeric ids; collection companies have only slugs and the filter lives under `?company=` | Copying `FilterMenu`/`PriceRange` (~190 lines) would fork production-parity UI; callbacks cannot cross the server→client boundary, so precomputed hrefs / preserved params are the only props that work from a Server Component |
| `CollectionItem = {kind, auction}` wrapper instead of a `kind` field on `AuctionItem` (R4) | Cards and links need the item's own kind | Adding a field to `AuctionItem` changes every `mapAuctionItem` `toEqual` in 015–017, home and layout tests |
| Home banner/CTA composed by the route | `features/home` already imports `@features/auctions`; the reverse import would create a cycle | A banner component inside `features/auctions` would need `@features/home` or a duplicate carousel |

## Risks and follow-up

- Production's `/seminuevos/` is empty (R1 of the map): populated behaviour
  is only verifiable with fixtures; the empty state is checked against
  production in default mode (quickstart §1 step 5, GET only).
- `type` semantics: `2` (sealed) inferred from the admin template, never
  observed in a collection (map R3); unknown values fall back to the
  online kind (spec).
- Collection-level empty/error states cannot be triggered in E2E mock mode
  without a test hook (the collection read takes no parameters); they are
  covered by unit/component tests and a manual default-mode check (R12).
- Banner parity: legacy renders a full-width carousel even for one banner;
  this page now always uses home's `HeroBanner` swiper (R7).
