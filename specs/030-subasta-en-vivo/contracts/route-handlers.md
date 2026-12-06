# Contract: internal Route Handlers (030)

Browser-facing, same-origin only. Conventions as 015/028/029
`contracts/route-handlers.md`: JSON bodies, session from
`core/auth/session.ts`, Bearer added server-side, upstream 401/403 →
`clearSession()`, the session token never in a response,
`AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)`. Every handler below exports
`dynamic = "force-dynamic"` and answers `Cache-Control: private, no-store`.
Segment `app/api/auctions/online/[uid]/` (the existing `uid` name: Next
rejects two names for one dynamic path). A `uid` failing
`AUCTION_UID_PATTERN` answers 404 `{"error":"not-found"}` with no upstream
call. Upstream shapes: [api.md](./api.md). Server reads:
`features/live-auction/server/live-reads.ts`, exported only from
`features/live-auction/server.ts`.

## 1. `GET /api/auctions/online/[uid]/live-channel`

Asked before **every** connect attempt (fresh credential, FR-008).

| Case | Response |
| --- | --- |
| uid fails the pattern | 404 `{"error":"not-found"}` (no upstream) |
| detail 404 | 404 `{"error":"not-found"}` |
| detail failure | 502 `{"error":"upstream"}` (logged) |
| no session / upstream 401/403 (standing or token) | 403 `{"error":"unauthenticated"}` (session cleared) |
| sanctioned standing | 403 `{"error":"sanctioned"}` (no token call) |
| token failure / token missing | 502 `{"error":"upstream"}` |
| `NEXT_PUBLIC_SOCKET_URL` unset | 502 `{"error":"upstream"}` (logged) |
| ok | 200 `{"mode":"live","url":"{SOCKET}/live/{id}/?token={encoded}"}` (base trailing slashes trimmed) |

Server steps: `fetchAuctionDetail(uid)` (Data Cache) → numeric `id` →
`fetchChannelToken(uid)` (standing → `GET /products/{uid}/token/`) → URL.
Client: 403 `unauthenticated` → `null` → login; 403 `sanctioned` → `null` →
`failed` (no retry); 404/502/network → one failed attempt.

## 2. `GET /api/auctions/online/[uid]/allowed`

| Case | Response |
| --- | --- |
| uid fails the pattern | 404 `{"error":"not-found"}` |
| no session / upstream 401/403 | 200 `{"status":"guest"}` (session cleared; 028 handler shape) |
| ok | 200 `{"status":"ok","hasBalance":<has_balance === true>}` |
| other failure / timeout | 502 `{"error":"upstream"}` |

Client (`useLiveBalance`): `ok` + `true` → channel; `ok` + `false`, 502,
network → "Saldo insuficiente" (fail closed); `guest` → login with return
URL; re-read once at 60 s (research R13).

## 3. `POST /api/auctions/online/[uid]/comment`

Body `{"message": string}`.

| Case | Response |
| --- | --- |
| uid fails the pattern | 404 `{"error":"not-found"}` |
| body not JSON / `message` not a string / trimmed length 0 or > 500 | 400 `{"error":"invalid"}` (no upstream) |
| no session / upstream 401/403 | 401 `{"error":"unauthenticated"}` (session cleared) |
| upstream 2xx | 200 `{"ok":true}` |
| other failure / timeout | 502 `{"error":"upstream"}` |

Upstream body is `{"message": <trimmed message>}` only (LV13 reproduced).
Client: `useMutation`; 200 → after 100 ms `router.push("/")`; 401 → login;
400/502/network → toast "Error al procesar datos" (10 s, top), modal stays.

## 4. `GET /api/auctions/online/[uid]/live-status` — CONDITIONAL

Built **only if** gate C12 shows the server does not resend the close after a
reconnection (research R7, slice S15). Otherwise this section is dropped.

| Case | Response |
| --- | --- |
| uid fails the pattern | 404 `{"error":"not-found"}` |
| no session / upstream 401/403 | 401 `{"error":"unauthenticated"}` (session cleared) |
| ok | 200 `{"closed": boolean}` from the field C12 identifies |
| other failure | 502 `{"error":"upstream"}` (client: no state change) |

## 5. Reused unchanged

- `GET /api/auctions/online/[uid]/viewer` (015) — `hasPreoffer`, `standing`
  through `useViewer(uid)`.
- **Changed 2026-12-04**: `GET …/viewer?terms=1` also returns `terms`
  (`companySlug`, `termsPdfUrl`, `termsHtml`, `hasVisibleTerms`) from the same
  Bearer detail; the live room reads it at entry and decides the terms dialog
  and alert with it, falling back to the server props only when the read
  fails. Without `terms=1` the payload is unchanged.
- `GET /api/auth/expired?returnUrl=` (021) — target of the page when the
  standing read answers 401/403.

## 6. Client helpers and query keys

`features/live-auction/api/live-api.ts` prefixes every path with `apiBase`
from `LiveApiContext` (default `""`; tests point it at a `startLocalApi`
server). Helpers never throw and return discriminated results:
`requestLiveChannel` → `ok {url} | unauthenticated | sanctioned | failed`;
`requestLiveAllowed` → `ok {hasBalance} | guest | failed`;
`postLiveComment` → `ok | unauthenticated | invalid | failed`;
(conditional) `requestLiveStatus` → `ok {closed} | unauthenticated | failed`.

| Key | Source | Options |
| --- | --- | --- |
| `["auctions","online",uid,"allowed"]` | §2 | `retry: false`, `staleTime: 0`, `gcTime: 0` |
| `["auctions","online",uid,"live-channel"]` | §1 | `fetchQuery`, `staleTime: 0`, `retry: false` |
| `["auctions","online",uid,"live-status"]` | §4 | `fetchQuery`, `staleTime: 0`, `retry: false` |
| `viewerQueryKey(uid)` | §5 | existing |
