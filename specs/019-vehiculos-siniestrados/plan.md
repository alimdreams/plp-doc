# Implementation Plan: Vehículos siniestrados (curated collection page)

**Branch**: `019-vehiculos-siniestrados` | **Date**: 2026-09-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/019-vehiculos-siniestrados/spec.md`

## Summary

Second configuration of 018's curated-collection foundation (map §6.3,
research R1): register `siniestrados` (route `/vehiculos-siniestrados`,
upstream `/siniestrados/`, fixed heading `Vehículos siniestrados`, route
title/description), add its populated deterministic mock fixture, one route
file, one sitemap entry (driven by the registry) and its E2E. The banner is
always home's `HeroBanner` swiper (also for one banner; the mock exposes 3
banners). No new component, module, dependency or env variable. The foundation
must not change behaviour; where it hard-coded "one collection" (types,
mock map, 018 tests) it is generalised minimally (research R2, R8).

## Technical Context

- **Language/Version**: TypeScript 5 strict, React 19.2, Next.js 16.3.6 (App Router, `cacheComponents` off). Next docs re-read for `searchParams`/route conventions (`node_modules/next/dist/docs`); nothing new used.
- **Primary Dependencies**: none new (`swiper` via `HeroBanner`, TanStack Query via `useCollectionFavorites`).
- **Storage**: none new (Data Cache 60 s per-collection tag).
- **Testing**: Vitest + RTL (Strict TDD, coverage >= 80 %, target 100 % on touched files); Playwright `e2e/vehiculos-siniestrados.spec.ts` + regression of 015-018 specs, `AUCTIONS_API_MODE=mock` on port **3300** only.
- **Target Platform**: modern browsers 375-1440 px+; Node server.
- **Project Type**: single Next.js web app.
- **Performance Goals**: as 018 (filters applied in memory on the Data Cache read; < 1 s warm, SC-004).
- **Constraints**: no upstream query params; no browser call to `*.pasalaposta.com` except S3 media; no write outside `AUCTIONS_API_MODE=live`; production GET-only in every automated or parity step.
- **Scale/Scope**: 1 route file, 1 registry entry, 1 fixture, union-type widening, 0 new components, 0 new dependencies, 0 new env variables.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Fixed stack | Nothing new; client fetch only through TanStack Query (existing hook). | ok |
| II. Features | Same inherited deviation as 018 (collections inside `features/auctions`, 018 plan R1); not extended: no new module. Home pieces composed by the route only, never imported by `features/auctions`. | inherited |
| III. Server by default | Route + `CollectionListPage` are Server Components; islands unchanged. | ok |
| IV. Explicit states | `SectionState<AuctionCollection>` reused. | ok |
| V. httpOnly auth | Bearer only on the server (existing favorites read). | ok |
| VI. Next 16 | `searchParams` awaited; existing revalidate/tag; existing `force-dynamic` handler. | ok |
| VII. TDD >= 80 % | Tests first per task; coverage `include` += `app/\(public\)/vehiculos-siniestrados/**`. | ok |
| VIII. Aliases, zero warnings | `@features/*` only; lint `--max-warnings=0`. | ok |
| IX. SEO | Title, description, self-canonical, OG; sitemap; no JSON-LD. | ok |
| Env variables | No new variable; existing `AUCTIONS_API_MODE` wording already covers collection reads. | ok |

Post-design re-check: no new violations.

## Project Structure

### Documentation

```text
specs/019-vehiculos-siniestrados/
├── spec.md
├── plan.md            # this file
├── research.md       # R1-R9
├── data-model.md
├── quickstart.md
├── contracts/{api,pages,route-handlers}.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code

```text
app/(public)/vehiculos-siniestrados/
├── page.tsx                          # mirror of the seminuevos route with AUCTION_COLLECTIONS.siniestrados
└── __tests__/{page,metadata}.test.tsx
vitest.config.ts                      # coverage include += app/\(public\)/vehiculos-siniestrados/**
features/auctions/
├── types.ts                          # CollectionSlug/path/endpoint unions += siniestrados
├── collections.ts                    # + siniestrados entry
├── mocks/collection-fixtures.ts      # + MOCK_SINIESTRADOS_COLLECTION
├── mocks/mock-backend.ts             # COLLECTION_BODY_BY_SLUG += siniestrados
└── __tests__/{collections,collection-mock-backend,metadata,sitemap,client,writes,actions,entry-points}.test.ts  # extended
app/__tests__/sitemap.test.ts         # two collection entries
e2e/vehiculos-siniestrados.spec.ts
```

**Structure Decision**: registry + route only (018 Notes: "a registry
entry, the union members, fixtures, one route file"). The registry-driven
`getCollectionSitemapEntries`, `collectionMetadata`, `fetchAuctionCollection`,
`retryAuctionCollection`, `fetchCollectionFavorites` and the `[slug]`
favorites Route Handler need no code change (verified, research R2).

### Rendering per route

| Route | Mode | Server work | Client islands |
|---|---|---|---|
| `/vehiculos-siniestrados` | dynamic (searchParams) | collection read (Data Cache 60 s), URL filter in memory, home CTA | `CollectionCards`, `FilterMenu`, `PriceRange`, `ClearFilterButton`, `ListPendingBoundary`, `FavoriteButton`, `RelativeTimeBadge`, `HeroBanner` (arrows/dots only with >= 2 banners) |

## Complexity Tracking

No new deviation. Inherited: Principle II (018 R1). Test-only deviation:
018 unit tests that asserted a single-entry registry or used
`"siniestrados"` as the unknown slug are minimally updated (research R8).

## Risks and follow-up

- Production `/siniestrados/` is empty: populated behaviour is verifiable
  only with fixtures; the empty state is checked against production in default
  mode (GET only).
- Empty/error collection states cannot be triggered in E2E mock mode (no
  test hook); they are covered by 018's unit tests and a manual default-mode check.
- `type: 2` (sealed) is inferred, never observed (map R3).
