# Contract: internal Route Handlers and Server Actions (015)

Browser-facing, same-origin only. Every handler returns JSON with
`Cache-Control: private, no-store` unless stated. Session is read with
`core/auth/session.ts#readSession`; a 401/403 from upstream calls
`clearSession()` and answers the guest shape (constitution IV). Mode per
[api.md](./api.md) (`AUCTIONS_API_MODE`).

## 1. `GET /api/auctions/[slug]/list`

`app/api/auctions/[slug]/list/route.ts` — next pages for infinite scroll.

- `slug` = `AuctionKindConfig.slug` resolved by `auctionKindBySlug`:
  `online` (015; `sealed`/`multiple` enabled by 016/017), else 404.
- Query: `type`, `id`, `min`, `max`, `date` (parsed by `parseListQuery`,
  invalid ignored), `page` (int ≥ 2, else 400).
- 200 `{ "items": AuctionItem[], "nextPage": number | null }`;
  upstream "Página inválida" → `{items: [], nextPage: null}`; other
  failure → 502 `{ "error": "upstream" }`.
- Public data: `Cache-Control: public, s-maxage=60, stale-while-revalidate=60`;
  upstream fetch uses the Data Cache (60 s, tag `auctions:online:list`).

## 2. `GET /api/auctions/online/favorites`

Same query as §1 plus `page` (default 1). Guest → 200 `{}`.
Authenticated → 200 `{ "<uid>": <favoriteId> }` for the items of that
page. The Bearer read is Live-only: `live` → upstream list with Bearer,
`no-store`; default and `mock` → mock adapter (`{}` except fixture
`…-0000000000f1` → `900001`, api.md §8). Upstream failure → 200 `{}`
(hearts stay empty, never block the list); 401/403 → `clearSession()` +
`{}`. `dynamic = "force-dynamic"`.

## 3. `GET /api/auctions/online/[uid]/viewer`

`dynamic = "force-dynamic"`. Non-UUID uid → 404.

- No session → `{ "status": "guest" }`.
- Session → in parallel: detail with Bearer (`liked`, `warranty`; `live`
  → upstream `no-store`, default/`mock` → mock adapter, api.md §8) and
  `fetchAccountStanding(token)` (per `AUTH_API_MODE`).
  → `{ "status": "authenticated", "favoriteId": number | null, "hasPreoffer": boolean,
       "standing": { "sanctioned": boolean, "sanctionEnd": string | null, "available": number | null } }`
- Either upstream 401/403 → clear session, `{ "status": "guest" }`.
- Other failures → 502 `{ "error": "upstream" }` (client: guest-like
  card + toast, no channel).

## 4. `GET /api/auctions/online/[uid]/channel`

`dynamic = "force-dynamic"`. No query params. Non-UUID uid → 404. The
socket path needs the auction's numeric `id`: the handler derives it
server-side from `fetchAuctionDetail(uid)` (Data Cache hit, same fetch as
the page); detail `not-found` → 404. The client never sends the id.

| Case | Response |
|---|---|
| no session | 403 `{ "error": "unauthenticated" }` |
| standing sanctioned | 403 `{ "error": "sanctioned" }` |
| `live` mode | 200 `{ "mode": "live", "url": "<NEXT_PUBLIC_SOCKET_URL>/preoffer/<id>/?token=<token>" }` |
| default / `mock` mode | 200 `{ "mode": "mock", "scenario": "default" \| "insufficient-balance" \| "drop" \| "error-other" }` (from mock token / fixture uid) |
| upstream 401/403 | clear session, 403 `{ "error": "unauthenticated" }` |
| other failure | 502 `{ "error": "upstream" }` (socket counts it as a failed attempt) |

Only the per-auction channel token is ever returned (FR-020).

## 5. `POST /api/auctions/online/[uid]/visit`

Body ignored. Always **204** (errors swallowed and logged server-side),
non-UUID → 204 without upstream call. Live: upstream `POST
/products/{uid}/visit/` with Bearer when a session exists,
`AbortSignal.timeout(5000)`. Default/mock: mock adapter. The client
sends it once per page mount through a TanStack `useMutation`
(`mutationFn` = `fetch` with `keepalive: true`) and never awaits it for
rendering (FR-011).

## 6. Server Actions (`features/auctions/actions.ts`, `"use server"`)

```ts
type FavoriteResult =
  | { ok: true; favoriteId: number | null }   // add → id, remove → null
  | { ok: false; reason: "unauthenticated" | "failed" };

addFavorite(auctionId: number): Promise<FavoriteResult>
removeFavorite(favoriteId: number): Promise<FavoriteResult>
retryAuctionList(): Promise<void>   // updateTag("auctions:online:list"), updateTag("auctions:online:filters")
```
Inputs validated (positive ints) before any upstream call; no session →
`unauthenticated`; upstream 401/403 → `clearSession()` +
`unauthenticated` (client resets `SESSION_QUERY_KEY`, heart → login).

## 7. Client query keys (TanStack Query)

| Key | Source | Options |
|---|---|---|
| `["auctions", slug, "list", serializedQuery]` | §1 (page 1 from server `initialData`) | `staleTime: 60_000` |
| `["auctions", "online", "favorites", serializedQuery, page]` | §2 | enabled when session authenticated |
| `["auctions", "online", uid, "viewer"]` | §3 | enabled when session authenticated; `retry: false`; invalidated after `preoffer.created`/`preoffer.error` |
| `["auctions", "online", uid, "channel"]` | §4 | `queryClient.fetchQuery` inside the socket's `getUrl`, before every (re)connect; `staleTime: 0`, `retry: false` (the socket owns retries) |
| `["auctions", "online", uid, "visit"]` (mutation key) | §5 | `useMutation`, `mutate()` once per mount, `retry: false`, errors ignored |
| `SESSION_QUERY_KEY` (014) | `/api/auth/session` | invalidated with the viewer (header balance) |
