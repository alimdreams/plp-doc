# Research: Vehículos siniestrados (curated collection page)

**Feature**: `019-vehiculos-siniestrados`. Inherits 018's research R1-R13
(`specs/018-vehiculos-seminuevos/research.md`) unchanged; only the
decisions that differ or that this feature had to re-confirm are listed.

## R1 - Where it lives

- **Decision**: a second registry entry in `AUCTION_COLLECTIONS`
  (`siniestrados`) plus one route file. No new module, no new component.
- **Rationale**: 018 built the configuration-driven foundation (map §6.3);
  the source map rates 019 as "one more collection config on top of 018".
- **Alternative rejected**: merging 019 into 018 - already delivered
  separately; a separate spec keeps 018 minimal and traceable.

## R2 - Foundation gaps (verified in source before planning)

Checked `features/auctions` for anything hard-coded to seminuevos outside
the registry: only the `CollectionSlug`, `path` and `endpoint` literal
types in `types.ts` (widened to unions), the `COLLECTION_BODY_BY_SLUG`
mock map, and 018's own tests that assert "the only entry" or use
`"siniestrados"` as the *unknown* slug. Everything else (client read,
retry action, favorites read, route handler, sitemap, metadata, list page,
cards, filter bar, query lib) is driven by the config or the slug.

## R3 - Endpoint

`GET /siniestrados/` (map §2, §5). Same flat envelope as `/seminuevos/`;
empty on production on 2026-09-25 (map R1). Same mapper, same tolerance
for the legacy DRF-wrapped shape.

## R4 - Banner (018 update, superseding the old PageBanner approach)

The banner is **always** home's `HeroBanner` swiper, also with one banner
(HeroBanner hides arrows, dots, autoplay and loop for a single image). The
mock fixture exposes **3** banners through `banners[]`, so mock mode shows
the carousel. Production's single banner (map §2.4:
`banner-pc-_PACÍFICO_EXCLUSIVO_FINAL.webp`) renders through the same swiper.

## R5 - Mock fixture (populated, since production is empty)

A `siniestrados` envelope built from **existing** online / sealed /
multiple fixtures (so every card opens a working mock detail, SC-003),
7 items, chosen to differ from seminuevos while keeping the two liked
fixtures (favorites tests) and covering: an item without `type` (online
fallback), a PEN online and a PEN multiple item, four companies, an item
with missing optional data (online n=2 has no images). Exact table in
data-model §8.

## R6 - Menu

`features/layout/constants.ts` already links `Vehículos siniestrados` to
`/vehiculos-siniestrados` (018 research, map §3); verified, not changed.
The E2E asserts the menu reaches the working page (SC-005).

## R7 - Home category tab

The home "Siniestrados" tab is fed by `/menu-filter/` (home, unchanged).
No link change is required by this spec (020 handles its own tab fix).

## R8 - 018 tests that must change

SC-008 says 018 behaviour is unchanged; a few 018 unit tests encoded "the
registry has one entry" or used `siniestrados` as the unknown slug. They are
updated minimally (registry keys, unknown slug -> `"online"`/`"nope"`,
sitemap/app-sitemap expected entries). No assertion about seminuevos
behaviour changes. Recorded as a deviation in tasks.md.

## R9 - Constitution

No principle changes; the same Principle II deviation as 018 (collections
inside `features/auctions`) is inherited, not extended. No new env
variable; the `AUCTIONS_API_MODE` wording already covers "curated
collection reads" and "collection favorites Bearer read" generically.

## Hero to content gap (follow-up to 018 R7)

Measured 2026-09-25 (mock build, Playwright, hero bottom -> first visible h2/h4/button): 80px at 1440/1200/1024/992 (filter bar `py-8`) and 48px at 768/375 with a filter bar; 72px at 768/375 without one (heading `pt-6`). The shared collection shell was fixed collection-only (see 018 research R7); final gap is **48px at 1440, 1200, 1024, 992, 768 and 375**, asserted in `e2e/vehiculos-siniestrados.spec.ts`.
