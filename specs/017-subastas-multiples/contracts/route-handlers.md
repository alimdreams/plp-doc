# Contract: internal Route Handlers (017)

Browser-facing, same-origin only; conventions as
`specs/015-subastas/contracts/route-handlers.md` (JSON, `Cache-Control:
private, no-store` unless stated, session from `core/auth/session.ts`,
401/403 upstream → `clearSession()` + guest shape, mode per
[api.md](./api.md)). Non-UUID `uid` (`AUCTION_UID_PATTERN`) → 404 without
upstream (visit: 204). No Server Action is added: favorites
(`addFavorite`/`removeFavorite`) and `retryAuctionList(slug)` are already
kind/slug-generic (015/016) and need no change for `multiple`.

## 1. `GET /api/auctions/[slug]/list` (015, now also `multiple`)

Unchanged handler. `slug = "multiple"` resolves once
`AUCTION_KINDS.multiple` exists; unknown slugs still → 404. Data Cache tag
`auctions:multiple:list`.

## 2. `GET /api/auctions/multiple/[uid]/viewer`

`app/api/auctions/multiple/[uid]/viewer/route.ts`, `dynamic =
"force-dynamic"`.

| Case | Response |
|---|---|
| no session | 200 `{"status":"guest"}` |
| session | 200 `{"status":"authenticated","favoriteId":number\|null}` |
| Bearer detail 401/403 | `clearSession()`, 200 `{"status":"guest"}` |
| Bearer detail other failure | 502 `{"error":"upstream"}` (client: heart stays empty + toast, per `useMultipleViewer`) |

Never carries the session token. Deliberately smaller than 015's/016's
viewer response: no `standing`, no offer/pre-offer flag (data-model §3).

## 3. `POST /api/auctions/multiple/[uid]/visit`

`app/api/auctions/multiple/[uid]/visit/route.ts`: same contract as 015 §5
through `postVisit(uid, "multiple")` → upstream `POST
/multiple/{uid}/visit/` (live only). Always 204.

## 4. `GET /api/auctions/multiple/favorites`

`app/api/auctions/multiple/favorites/route.ts` (new; mirrors
`online/favorites/route.ts` with the slug baked in): `?{list query}&page=n`
→ `{[uid]: favoriteId}` for the cards of one list page, via the now
kind-generic `fetchListFavorites(query, page, "multiple")`. Guests,
upstream failures and a 401/403 (already cleared inside
`fetchListFavorites`) all answer `{}`.

## 5. Client query keys (TanStack Query)

| Key | Source | Options |
|---|---|---|
| `["auctions", "multiple", "list", serializedQuery]` | §1 (page 1 from server `initialData`) | `staleTime: 60_000` (015) |
| `["auctions", "multiple", uid, "viewer"]` | §2 (via the existing `viewerQueryKey(uid, slug)`) | enabled when session authenticated; `retry: false`; favorite toggle writes `favoriteId` here |
| `["auctions", "multiple", "favorites", serializedQuery, page]` | §4 (via the now-generic `listFavoritesQueryKey(serialized, page, slug)`) | enabled when the card's heart is interactive and the session is authenticated |
| `["auctions", "multiple", uid, "visit"]` (mutation key) | §3 | 015 `VisitTracker` with `slug="multiple"` |
| `SESSION_QUERY_KEY` (014) | `/api/auth/session` | reset on the viewer's guest answer |
