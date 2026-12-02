# Research: Subastas del día (curated collection page)

**Feature**: `020-subastas-del-dia`. Inherits 018's research R1-R13 and 019's
R1-R9 unchanged; only the decisions that differ or that this feature had to
re-confirm are listed.

## R1 - Where it lives

- **Decision**: a third registry entry in `AUCTION_COLLECTIONS` (`today`)
  plus one route file. No new module, no new component.
- **Rationale**: the foundation is configuration-driven (map §6.3, §6.4:
  "config entry + route, plus the mixed-kind specifics"); the mixed-kind
  specifics (per-item kind link and card presentation) already live in the
  foundation (`mapCollectionItem`, `CollectionCards`, 018 FR-005).
- **Alternative rejected**: making it an `AuctionKind`: it spans two kinds.

## R2 - Foundation gaps (verified in source before planning)

Only `CollectionSlug`, `path`/`endpoint` literal unions in `types.ts`, the
`COLLECTION_BODY_BY_SLUG` mock map, and tests that enumerate the registry.
Client read, retry action, favorites read, `[slug]` Route Handler, sitemap,
metadata, list page, cards, filter bar and query lib are config/slug driven.

## R3 - Endpoint

`GET /today/` (map §2, §5): flat envelope, populated (13.8 KB, 6 items), with
`pricing {min, max}` present and companies with `{name, slug}` only. Query
parameters are ignored by the service, so none are sent.

## R4 - Banner

Always home's `HeroBanner` in the `mx-auto w-full max-w-[1344px] px-4 pt-8
pb-12` wrapper, as 018/019. Production's banner (`page/subastasdeldia/...SDD_03_JULIO.webp`)
is stale CMS art (map R9), not a defect. Mock: 3 banners.

## R5 - Mock fixture (mixed kinds)

Built from **existing** online / sealed / multiple fixtures so every card
opens a working mock detail (SC-003): 7 items covering the three kinds
(production shows online + multiple; sealed added because `type: 2` is
supported by the foundation, map R3), one PEN item, three companies and the
two liked fixtures (favorites). Exact table in data-model §8.

## R6 - Menu

`features/layout/constants.ts` already links `Subastas del día` to
`/subastas-del-dia` (verified, id `subastas-del-dia`, map §1). Not changed.

## R7 - Home tab bug (map Q6)

Out of scope: the home tab (`features/home/components/category-tabs.tsx`)
renders every `today` item with `kind="auctions"`; fixing it needs a home
mapper/type change and home tests (001). Recorded as a follow-up; the
collection page itself links each card by kind.

## R8 - Tests that must change

Tests that asserted the two-entry registry keys, the sitemap/app-sitemap
expected entries, or used `"today"` as the *unknown* slug are minimally
updated (unknown -> `"nope"`). No assertion about seminuevos or siniestrados
behaviour changes.

## R9 - Constitution

No principle changes; the Principle II deviation of 018 is inherited. No new
env variable.

## R10 - 018 e2e selector (test-only)

`e2e/vehiculos-seminuevos.spec.ts` "closing sections keep the /subastas 48px
rhythm" located the CTA with `a[href="/registrarse"]`, which only matches the
header link because the CTA link is production's absolute URL. Use
`section[aria-label="Registro"]` as 019 does. No product code changes.

## R11 - "Today" freshness (map R10)

Keep the shared 60 s Data Cache window and tag; no midnight logic. The
service defines "today".

## Hero to content gap (follow-up to 018 R7)

Measured 2026-09-25 (mock build, Playwright, hero bottom -> first visible h2/h4/button): 80px at 1440/1200/1024/992 (filter bar `py-8`) and 48px at 768/375 with a filter bar; 72px at 768/375 without one (heading `pt-6`). The shared collection shell was fixed collection-only (see 018 research R7); final gap is **48px at 1440, 1200, 1024, 992, 768 and 375**, asserted in `e2e/subastas-del-dia.spec.ts`.
