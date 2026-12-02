# Data Model: Favoritos

## 1. Wire shape (upstream, lenient)

`GET /favorites/?page=N` (Bearer) → the standard DRF envelope (map §4, research R6):

| Wire field | Notes |
|---|---|
| `count` | rows overall; `0` when empty |
| `next` | non-empty string → another page exists; never followed directly (research R6, fetched by page number instead) |
| `results` | array (missing or not an array → error) |
| `results[].id` | the favorite's own id; else the row is dropped (no stable key, no removal target) |
| `results[].type` | `1`/absent → online, `2` → sealed, `3` → multiple (checked here first, then `results[].auction.type`, research R2) |
| `results[].auction` | the same `Auction` wire shape as every other auction endpoint (`auctions.md` §2.3/§2.4); mapped by the existing `mapAuctionItem` unchanged (research R3), including its own `liked` → `favoriteId` |

Errors: 401/403 → unauthenticated (session cleared, `/api/auth/expired`); any other status, network failure, unreadable body, or a page beyond the last → `error` (FR-009). Unlike billing-history, a 404 on `page > 1` is not specially handled as "out of range": the "Ver más" button simply stops appearing once `next` is absent, so a stale further request should not normally happen.

## 2. Domain types (`features/favorites/types.ts`)

- `FavoriteItem` `{ id: number, kind: AuctionKind (from features/auctions), auction: AuctionItem (from features/auctions, unchanged) }`
- `FavoritesPage` `{ items: FavoriteItem[], count: number, hasNext: boolean }`
- `FavoritesResult` = `{ status: "success"; page: FavoritesPage } | { status: "unauthenticated" } | { status: "error" }`
- `MoreFavoritesResult` = `{ ok: true; items: FavoriteItem[]; hasNext: boolean } | { ok: false; kind: "unauthenticated" | "unknown" }`

## 3. Mapper (`lib/mappers.ts`)

`mapFavoriteItem(row)`: `id = finiteNumber(row.id)`, drop the row if `null`; `auction = mapAuctionItem(row.auction ?? row)`, drop the row if `null` (mirrors `mapAuctionItems`' own drop-invalid convention, features/auctions/mappers.ts); `type = row.type ?? (isRecord(row.auction) ? row.auction.type : undefined)`; `kind = auctionKindOfType(type)` (imported from `features/auctions`, unchanged). `mapFavoritesPage(body)`: `results` missing/not array → `{items: [], count: 0, hasNext: false}` is never returned as success (the caller reports `error` instead, per §1); otherwise `items = results.map(mapFavoriteItem).filter(non-null)`, `count = toNumber(body.count) ?? items.length`, `hasNext = typeof body.next === "string" && body.next.length > 0`.

## 4. Query key and removal (client)

`favoritesQueryKey(id)` reuses the same `FavoriteTarget = {kind: "list", uid: <string(auction.uid)>, queryKey}` shape `useFavoriteToggle` already expects (`features/auctions/hooks/use-favorite-toggle.ts`); this page's own list-level query key (distinct from the public lists') scopes the optimistic cache per card. The grid drops an item from its own local array once that item's cached `favoriteId` becomes `null` (research R5) — no bespoke "remove" event.

## 5. States

| Surface | States |
|---|---|
| Grid | loading (skeleton) · success (cards, 1/2/3/4-col grid) · empty (styled "No hay resultados") · error (message + "Reintentar") |
| "Ver más" | visible (`hasNext`) · loading (pending) · hidden (`!hasNext`) |
| Card heart | filled (favorited, every kind here) · pending (`aria-busy`, from the reused component) — never "guest" or "outline" on this page, since every visitor here is authenticated and every card starts favorited |
| Card removal | present → removed (on a successful DELETE) · present, heart reverted (on a failed DELETE) |
