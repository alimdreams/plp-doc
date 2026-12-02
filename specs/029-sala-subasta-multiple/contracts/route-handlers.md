# Contract: internal Route Handlers (029)

Browser-facing, same-origin only. Conventions as 015/017/028
`contracts/route-handlers.md`: JSON bodies, session from
`core/auth/session.ts`, Bearer added server-side, upstream 401/403 →
`clearSession()`, the session token never in a response, `AbortSignal`
timeout `UPSTREAM_TIMEOUT_MS`. Every handler below except §4 exports
`dynamic = "force-dynamic"` and answers `Cache-Control: private, no-store`.
Slug pattern `/^[a-z0-9][a-z0-9-]{0,99}$/`; a failing slug answers 404
`{"error":"not-found"}` with no upstream call. Upstream shapes:
[api.md](./api.md).

## 1. `GET /api/auctions/multiple-rooms/[slug]/room`

| Case | Response |
| --- | --- |
| no session | 401 `{"error":"unauthenticated"}` |
| upstream 401/403 | `clearSession()`, 401 `{"error":"unauthenticated"}` |
| upstream ok | 200 `{"lots": RoomLot[]}` (data-model §2; non-array → `[]`) |
| other failure / timeout | 502 `{"error":"upstream"}` |

Client: `RoomLoad` — 200 empty or 502 → `empty` (MR17, reproduced); 401 →
`useSessionExpired()`.

## 2. `GET /api/auctions/multiple-rooms/[slug]/channel`

Asked before **every** connect attempt (fresh credential, FR-006).

| Case | Response |
| --- | --- |
| no session / upstream 401/403 (either call) | `clearSession()` when needed, 403 `{"error":"unauthenticated"}` |
| room list empty | 404 `{"error":"empty"}` |
| E2 or E3 failure, token missing | 502 `{"error":"upstream"}` |
| `NEXT_PUBLIC_SOCKET_URL` unset | 502 `{"error":"upstream"}` (logged) |
| ok | 200 `{"mode":"live","url":"{SOCKET}/multiple/{slug}/?token={encoded}"}` |

Server steps: E2 → first lot's `uid` → E3 `GET /multiple/{uid}/token/` →
build URL (trailing slashes of the base trimmed). Client: 403 → credential
`null` → login; 404/502 → attempt failure (counts toward the 6 attempts).

## 3. `GET /api/auctions/multiple-rooms/[slug]/online`

| Case | Response |
| --- | --- |
| no session / upstream 401/403 | 401 `{"error":"unauthenticated"}` (session cleared on 401/403) |
| ok | 200 `{"users":[{"alias":"…","offers":3}]}` |
| other failure | 502 `{"error":"upstream"}` |

Client: any non-200 except 401 → the popup shows "No hay usuarios
conectados" and keeps polling (MR14 fixed); 401 → login.

## 4. `GET /api/auctions/multiple/[uid]/lot`

Public (E4), sits next to the existing `multiple/[uid]/viewer` and `visit`
(same segment name `uid`). Not `force-dynamic`.

| Case | Response |
| --- | --- |
| `uid` fails `AUCTION_UID_PATTERN` | 404 `{"error":"not-found"}` (no upstream) |
| upstream 404 | 404 `{"error":"not-found"}` |
| ok | 200 `LotDetail` (data-model §8), `Cache-Control: public, s-maxage=60, stale-while-revalidate=60` |
| other failure | 502 `{"error":"upstream"}`, `no-store` |

Implementation reuses `fetchAuctionDetail(uid, "multiple")` (Data Cache 60 s,
tag `auction:multiple:{uid}`) and maps it to `LotDetail`.

## 5. Reused: `GET /api/auctions/multiple-rooms/[slug]/allowed` (028)

Unchanged. Used by `RoomGate` after the terms check (research R2): `ok` +
`hasBalance: true` → admitted; `ok` + false, 502, network error → silent
`router.replace("/subastas-multiples")`; `guest` → login with `returnUrl`.

## 6. Client query keys (TanStack Query)

| Key | Source | Options |
| --- | --- | --- |
| `["multiple-room", slug, "entry"]` | §5 | `retry: false`, `gcTime: 0` |
| `["multiple-room", slug, "lots"]` | §1 | `staleTime: 0`, `retry: false`; `refetch()` after each successful reconnection |
| `["multiple-room", slug, "channel"]` | §2 | `fetchQuery`, `staleTime: 0`, `retry: false` (the socket owns retries) |
| `["multiple-room", slug, "online", instanceId]` | §3 | `refetchInterval: 20_000` while the instance is open; errors → `[]` |
| `["multiple-room", "lot", uid]` | §4 | `staleTime: 0` (re-read on every drawer open), `retry: false` |

All client helpers prefix the path with `apiBase` from `RoomApiContext`
(default `""`), the seam the tests use to reach a real local server.
