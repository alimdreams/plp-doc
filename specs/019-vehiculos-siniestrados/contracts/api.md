# Contract: upstream collection endpoint and mock (019)

Identical to 018 `contracts/api.md`, with the collection `siniestrados`:

- `GET /siniestrados/`: `fetchAuctionCollection("siniestrados")`, no query
  string, `{next: {revalidate: 60, tags: ["auctions:collection:siniestrados"]}}`.
  Production 2026-09-25: 200, 423 B, `items: []`, one banner
  (`page/siniestrados/banner-pc-_PACÍFICO_EXCLUSIVO_FINAL.webp` + phone),
  `title: "vehículos siniestrados"` (ignored, FR-004).
- Bearer read for favorites: `fetchCollectionFavorites("siniestrados")`,
  live mode only, `GET /siniestrados/` `cache: "no-store"`.
- Writes unchanged (`addFavorite` / `removeFavorite`).
- Mock (`AUCTIONS_API_MODE=mock`): `mockAuctionCollection("siniestrados")`
  and `mockCollectionFavorites("siniestrados", token)` (data-model §8).
