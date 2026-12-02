# Contract: upstream collection endpoint and mock (020)

Identical to 018 `contracts/api.md`, with the collection `today`:

- `GET /today/`: `fetchAuctionCollection("today")`, no query
  string, `{next: {revalidate: 60, tags: ["auctions:collection:today"]}}`.
  Production 2026-09-25: 200, 13.8 KB, 6 items (3 online, 3 multiple),
  `pricing {min: 3200, max: 11250}`, one banner
  (`page/subastasdeldia/banner-pc-_SDD_03_JULIO.webp` + phone),
  `title: "Subasta del día"` (ignored, FR-004).
- Bearer read for favorites: `fetchCollectionFavorites("today")`,
  live mode only, `GET /today/` `cache: "no-store"`.
- Writes unchanged (`addFavorite` / `removeFavorite`).
- Mock (`AUCTIONS_API_MODE=mock`): `mockAuctionCollection("today")`
  and `mockCollectionFavorites("today", token)` (data-model §8).
