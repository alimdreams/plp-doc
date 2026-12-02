# Contract: Route Handler, Server Action, query keys (018)

## 1. `GET /api/auctions/collections/[slug]/favorites`

`app/api/auctions/collections/[slug]/favorites/route.ts`,
`dynamic = "force-dynamic"`.

| Case | Status | Body | Headers |
|---|---|---|---|
| `slug` not in `AUCTION_COLLECTIONS` | 404 | `{"error":"not-found"}` | `private, no-store` |
| guest (no session) | 200 | `{}` | `private, no-store` |
| authenticated | 200 | `{"<uid>": <favoriteId>, …}` (only positive integers) | `private, no-store` |
| Bearer 401/403 (session already cleared by `fetchCollectionFavorites`) | 200 | `{}` | `private, no-store` |
| other upstream failure / rejection | 200 | `{}` (logged with `console.error`) | `private, no-store` |

Never carries the session token. Simulated (mock) unless
`AUCTIONS_API_MODE=live` (contracts/api.md §4).

## 2. Server Action `retryAuctionCollection(slug)`

`features/auctions/actions.ts` (`"use server"`): a registered slug →
`updateTag("auctions:collection:{slug}")`; anything else (unknown string,
non-string) → no-op. Bound in `CollectionError` to `RetryButton`, which
then `router.refresh()`es. `retryAuctionList` is unchanged.

## 3. Client query keys

| Key | Source | Options |
|---|---|---|
| `["auctions", "collections", slug, "favorites"]` | §1 via `useCollectionFavorites(slug, enabled)` | enabled only when the header session is authenticated and at least one card has an interactive heart; `retry: false`; `refetchOnWindowFocus: false`; failures → `{}` |

Favorite toggles: existing `useFavoriteToggle` with target `{kind: "list",
uid, queryKey: <key above>}` — optimistic write into this query, rollback
+ "No se pudo actualizar tus favoritos." on failure, `unauthenticated` →
header session reset (015 FR-026).
