# Contract: Route Handler, Server Action, query keys (019)

018 `contracts/route-handlers.md` applies verbatim, parametrised by slug:

- `GET /api/auctions/collections/siniestrados/favorites` -> same table
  (guest `{}`, authenticated `{uid: favoriteId}`, unknown slug 404,
  `private, no-store`). No new file: the existing `[slug]` handler serves it.
- `retryAuctionCollection("siniestrados")` -> `updateTag("auctions:collection:siniestrados")`.
- Client key `["auctions", "collections", "siniestrados", "favorites"]`.
