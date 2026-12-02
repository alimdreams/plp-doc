# Contract: internal Route Handlers and Server Actions (016)

Browser-facing, same-origin only; conventions as
`specs/015-subastas/contracts/route-handlers.md` (JSON, `Cache-Control:
private, no-store` unless stated, session from `core/auth/session.ts`,
401/403 upstream → `clearSession()` + guest shape, mode per
[api.md](./api.md)). Non-UUID `uid` (`AUCTION_UID_PATTERN`) → 404 without
upstream (visit: 204).

## 1. `GET /api/auctions/[slug]/list` (015, now also `sealed`)

Unchanged handler. `slug = "sealed"` resolves once `AUCTION_KINDS.sealed`
exists; unknown slugs → 404. Data Cache tag `auctions:sealed:list`.

## 2. `GET /api/auctions/sealed/[uid]/viewer`

`app/api/auctions/sealed/[uid]/viewer/route.ts`, `dynamic =
"force-dynamic"`.

| Case | Response |
|---|---|
| no session | 200 `{"status":"guest"}` |
| session | 200 `{"status":"authenticated","favoriteId":number\|null,"hasOffer":boolean,"standing":{"sanctioned","sanctionEnd","available"}\|null}` |
| Bearer detail or standing 401/403 | `clearSession()`, 200 `{"status":"guest"}` |
| standing other failure | 200 with `"standing": null` |
| Bearer detail other failure | 502 `{"error":"upstream"}` (client: guest-like card + toast) |

Never carries the session token.

## 3. `GET /api/auctions/sealed/[uid]/schedules`

`app/api/auctions/sealed/[uid]/schedules/route.ts`, `force-dynamic`.

| Case | Response |
|---|---|
| no session | 401 `{"error":"unauthenticated"}` |
| upstream 401/403 | `clearSession()`, 401 `{"error":"unauthenticated"}` |
| success | 200 `VisitInfo` (data-model §6, mapped server-side) |
| other failure | 502 `{"error":"upstream"}` (dialog error state + retry) |

## 4. `POST /api/auctions/sealed/[uid]/visit`

`app/api/auctions/sealed/[uid]/visit/route.ts`: same contract as 015 §5
through `postVisit(uid, "sealed")` → upstream `POST /sealed/{uid}/visit/`
(live only). Always 204.

## 5. Server Actions (`features/auctions/actions.ts`, `"use server"`)

```ts
submitSealedOffer(uid: string, input: SealedOfferInput): Promise<SealedOfferResult>
reserveVisit(uid: string, scheduleId: number): Promise<ReservationResult>
retryAuctionList(slug: AuctionSlug): Promise<void>   // generalised from 015; unknown slug → no-op
```

- Inputs validated (UUID, `sealedOfferSchema`, positive int, known slug)
  before any session read or upstream call; invalid → `{ok: false,
  reason: "failed"}` (retry: no-op).
- No session → `unauthenticated`; upstream 401/403 → `clearSession()` +
  `unauthenticated` (the cookie mutation re-renders the route; the client
  also resets `SESSION_QUERY_KEY`).
- 400 → `rejected` with `firstErrorMessage(body)`; other → `failed`.
- Neither offer nor reservation calls `updateTag`/`refresh`.
- `writes`/`sealed-writes` are loaded with dynamic `import()` (015 T063
  note: keeps `server-only` out of the browser-safe barrel's static graph).

## 6. Client query keys (TanStack Query)

| Key | Source | Options |
|---|---|---|
| `["auctions", "sealed", "list", serializedQuery]` | §1 (page 1 from server `initialData`) | `staleTime: 60_000` (015) |
| `["auctions", "sealed", uid, "viewer"]` | §2 | enabled when session authenticated; `retry: false`; set `hasOffer: true` on offer success, then invalidated; favorite toggle writes `favoriteId` here |
| `["auctions", "sealed", uid, "schedules"]` | §3 | enabled only while the dialog is open; `staleTime: 0`, `gcTime: 0`, `retry: false`; `refetch()` after a failed reservation and on "Regresar" |
| `["auctions", "sealed", uid, "visit"]` (mutation key) | §4 | 015 `VisitTracker` with `slug="sealed"` |
| `["auctions", "sealed", uid, "offer"]` (mutation key) | `submitSealedOffer` | `useMutation`, `retry: false`; guarded by a ref (one call per confirmation) |
| `["auctions", "sealed", uid, "reservation"]` (mutation key) | `reserveVisit` | `useMutation`, `retry: false` |
| `SESSION_QUERY_KEY` (014) | `/api/auth/session` | reset on `unauthenticated` |
