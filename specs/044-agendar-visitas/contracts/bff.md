# Contract: Site server boundary (Route Handlers + Server Action)

The browser talks only to these three entry points. None ever returns the session token, the auction numeric id or the company id. Types: [data-model.md](../data-model.md) §3.

The read is split in two (2026-11-27 placement change): the visitor's visit is read on page load to label the header trigger, and availability is read only when the dialog opens and there is no visit.

Common to both Route Handlers:
- `export const dynamic = "force-dynamic"`; every response has `Cache-Control: private, no-store`.
- `params` is awaited (Principle VI).
- No query string is read.
- Shared steps (`resolveVisitTarget(uid)` in `features/auction-visits/server.ts`):
  1. `uid` fails `AUCTION_UID_PATTERN` → 404.
  2. `readSession()`; none → 401.
  3. `fetchAuctionDetail(uid)` (Data Cache). Throws → 502. `not-found` or no `company.id` → 404. Target = `{ subastaId: auction.id, companyId: auction.company.id }`.

| Status | Body |
|---|---|
| 200 | the route's payload |
| 401 | `{ "error": "unauthenticated" }` |
| 404 | `{ "error": "not-found" }` |
| 502 | `{ "error": "upstream" }` |

---

## 1a. `GET /api/auctions/online/[uid]/scheduled-visit`

File: `app/api/auctions/online/[uid]/scheduled-visit/route.ts`. Delegates to `loadMyVisit(uid)` in `@features/auction-visits/server`.

After the shared steps, `service.getMyVisit` →
- 200 → `{ kind: "scheduled", visit }`.
- 404 `VISIT_NOT_FOUND` → `{ kind: "none" }`.
- 404 `SUBASTA_NOT_FOUND` → 404.
- 401/403 → `clearSession()` → 401.
- else → 502.

Payload: `MyVisitPayload`. The `visit` is a `VisitDetailView`: `mapsUrl` is `null` unless it parses as an `https:` URL; `companions` is `[]` when absent.

## 1b. `GET /api/auctions/online/[uid]/visit-availability`

File: `app/api/auctions/online/[uid]/visit-availability/route.ts`. Delegates to `loadVisitAvailability(uid)` in `@features/auction-visits/server`. (`/api/auctions/online/[uid]/visit` is the existing view counter; both new names avoid it.)

After the shared steps, in parallel: `service.getAvailability` and `fetchOwnDocument(token)` (profile; failure → `null`).
- availability 200 → `{ dates, ownDocument }` (`dates` may be `[]`).
- 401/403 → `clearSession()` → 401; `SUBASTA_NOT_FOUND` → 404; else → 502.

Payload: `AvailabilityPayload`.

---

## 2. Server Action `scheduleVisit(uid, input)`

File: `features/auction-visits/actions.ts` (`"use server"`). Delegates to `scheduleVisitFor(uid, body)` in `features/auction-visits/server.ts` (loaded with a dynamic `import()` as `features/auctions/actions.ts` does, so `server-only` stays out of the client graph).

### Input (untrusted)

```ts
input: { date: string; time: string; companions: Array<{ firstName; lastName; documentType; documentNumber }> }
```

1. `uid` fails `AUCTION_UID_PATTERN` → `{ status: "failed" }`.
2. `visitRequestSchema(null).safeParse(input)` (trims) fails → `{ status: "invalid", fieldErrors: [...] }` (mapped from Zod issues, before any session read).
3. No session → `{ status: "unauthenticated" }`.
4. Auction lookup as in the shared step 3 (throw → `failed`; missing → `not-found`).
5. `service.scheduleVisit(ctx, target, parsed)`:

| Service answer | Action result |
|---|---|
| 201 | `{ status: "scheduled", visit }` |
| 409 `SLOT_UNAVAILABLE` | `{ status: "slot-taken" }` |
| 409 `VISIT_ALREADY_EXISTS` | `getMyVisit` → `{ status: "already-scheduled", visit }` (`visit: null` if that read fails) |
| 422 `VALIDATION_ERROR` | `{ status: "invalid", fieldErrors }` (details mapped, unknown → `field: null`) |
| 401 / 403 | `clearSession()` → `{ status: "unauthenticated" }` |
| 404 `SUBASTA_NOT_FOUND` | `{ status: "not-found" }` |
| anything else (400, 5xx, 0, `UNEXPECTED`) | `{ status: "failed" }` |

The action never throws: an unexpected exception is logged and returns `{ status: "failed" }`. No cache tag is expired (the visit is per user, not part of the cached page).

---

## 3. Profile helper

`fetchOwnDocument(token): Promise<OwnDocument>` in `features/auction-visits/server.ts`:
- `fetchProfile(token)` from `@features/profile/server` (re-export added there).
- `success` → find `documentTypeId` in `documentTypes`, classify `documentKindOf(name)`: `dni → DNI`, `foreignerCard → CE`, `passport → PASSPORT`; trimmed number non-empty → `{ documentType, documentNumber }`.
- anything else → `null`.

## 4. Multiple auctions (User Story 6)

Same contract as the online routes in §1a and §1b above. Only the path segment and the auction kind differ.

| Route | Kind | Online equivalent |
| --- | --- | --- |
| `GET /api/auctions/multiple/[uid]/scheduled-visit` | `multiple` | `GET /api/auctions/online/[uid]/scheduled-visit` |
| `GET /api/auctions/multiple/[uid]/visit-availability` | `multiple` | `GET /api/auctions/online/[uid]/visit-availability` |

The Server Action `scheduleVisit(uid, input, kind)` is shared: the client passes `kind: "multiple"` for multiple auctions. The contract is in the online spec's `contracts/bff.md` §2.

## Shared behavior

- Each route file is a thin wrapper around `features/auction-visits/route-responses.ts` (`myVisitResponse`, `visitAvailabilityResponse`), passing the literal kind `multiple`.
- `export const dynamic = "force-dynamic"`; every response has `Cache-Control: private, no-store`.
- `params` is awaited.
- Shared steps: `resolveVisitTarget(uid, kind)` in `features/auction-visits/server.ts` reads the auction with `fetchAuctionDetail(uid, "multiple")`, so the upstream detail is the multiple auction's detail.

## Responses

| Status | Body | When |
| --- | --- | --- |
| 200 | Payload (`{ kind: "scheduled", visit }` or `{ kind: "none" }` for the visit read; `{ dates, ownDocument }` for availability) | Success |
| 401 | `{ "error": "unauthenticated" }` | No session, or the upstream rejected the token |
| 404 | `{ "error": "not-found" }` | Bad uid, auction missing, or no company identifier |
| 502 | `{ "error": "upstream" }` | Upstream failure |

Responses never carry the token, the subasta id or the company id.
