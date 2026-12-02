# Contract: Route Handler, Server Action, query keys (020)

018 `contracts/route-handlers.md` applies verbatim, parametrised by slug:

- `GET /api/auctions/collections/today/favorites` -> same table
  (guest `{}`, authenticated `{uid: favoriteId}`, unknown slug 404,
  `private, no-store`). No new file: the existing `[slug]` handler serves it.
- `retryAuctionCollection("today")` -> `updateTag("auctions:collection:today")`.
- Client key `["auctions", "collections", "today", "favorites"]`.
