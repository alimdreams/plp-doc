# Contract: `VisitsService` (server-only)

> **Changed 2026-11-30** (owner): the mock implementation and the selector (`VISITS_API_MODE`, `select-visits-service.ts`) were removed. `createLiveVisitsService()` is used directly. The "Mock implementation" section below is kept as history.

**Source of truth for the wire format**: [`../reference/visits-api.md`](../reference/visits-api.md). Types: [data-model.md](../data-model.md) §1–2.

## Interface

File: `features/auction-visits/service/visits-service.ts` (`import "server-only"`).

| Method | Contract call | Success |
|---|---|---|
| `getMyVisit(ctx, target)` | `GET /subastas/{subastaId}/visits/me?companyId={companyId}` | `200 ScheduledVisit` |
| `getAvailability(ctx, target)` | `GET /subastas/{subastaId}/visits/availability?companyId={companyId}` | `200 Availability` |
| `scheduleVisit(ctx, target, body)` | `POST /subastas/{subastaId}/visits?companyId={companyId}` | `201 ScheduledVisit` |

- `ctx.token` goes only into `Authorization: Bearer <token>`. The user is never sent in the body.
- Every method resolves to `VisitsResult<T>`; none throws.
- Errors carry the contract body `{ error: { code, message, details? } }` as `error`.

## Selection

File: `features/auction-visits/service/select-visits-service.ts`.

| `process.env.VISITS_API_MODE` | Implementation |
|---|---|
| unset, `""`, `live`, any other value | live (`createLiveVisitsService()`) |
| `mock` | mock (`createMockVisitsService()`, dynamic import) |

Read at call time, server-only. An unknown non-empty value logs one `console.warn` and uses live.

## Live implementation

File: `features/auction-visits/service/live-visits-service.ts`.

> **Changed 2026-11-30** (owner): The live client follows `docs/api-visitas-subastas 2.md`. Paths are relative to `NEXT_PUBLIC_API_URL` (which ends in `/api`), with `encodeURIComponent(uid)`: `GET /auctions/{uid}/visits/me/?company_id=`, `GET /auctions/{uid}/visits/availability/?company_id=`, `POST /auctions/{uid}/visits/?company_id=`. `VisitsTarget` carries the `uid`. The wire is snake_case and is mapped to the internal types: `visitId` is `String(id)`, null display fields become `""`, and `dateLabel`, `timeLabel` and the availability labels are built in the front (`lib/visit-labels.ts`). Companions map `document_type` ↔ the profile's type id by name (`lib/document-type-ids.ts`); the profile list comes from `VisitsCallContext.documentTypes`, read on demand by `server.ts`. A companion id the profile does not list is left out of a visit view; a companion kind the profile does not list is refused before the call (`VALIDATION_ERROR`, `companions[i].documentType`). Body `companions` is sent only when non-empty.
>
> Errors: a 2xx body that fails `lib/contract-guards.ts` becomes `UNEXPECTED` with the status kept. A non-2xx body goes through `lib/visit-errors.ts`: 404 → `VISIT_NOT_FOUND` on the visit read, `SUBASTA_NOT_FOUND` otherwise; 401 → `UNAUTHORIZED`; 400 with `company_id` → `INVALID_COMPANY_ID`; with `time` → `SLOT_UNAVAILABLE`; with `detail` on create → `VISIT_ALREADY_EXISTS`; any other 400 → `VALIDATION_ERROR` with `details` (`date`, `companions` form-level or `companions[i].firstName|lastName|documentType|documentNumber`); anything else → `UNEXPECTED`. Network failure or timeout → `status: 0`, `UNEXPECTED`.

- `httpClient` (`@core/http-client`), `cache: "no-store"`, `AbortSignal.timeout(8000)`.

## Mock implementation (temporary, constitution 2.2.0)

Files: `features/auction-visits/service/mock/` (`mock-visits-service.ts`, `mock-store.ts`, `mock-calendar.ts`). Nothing outside `service/` imports from `service/mock/`.

`createMockVisitsService({ now?, resolveOwnDocument? })`.

### Behavior matrix

| # | Condition | Status | Code | `details` |
|---|---|---|---|---|
| M1 | `ctx.token` empty | 401 | `UNAUTHORIZED` | — |
| M2 | `companyId` not a positive integer | 400 | `INVALID_COMPANY_ID` | — |
| M3 | `subastaId` not a positive integer | 404 | `SUBASTA_NOT_FOUND` | — |
| M4 | API 1, user has a booking for `subastaId+companyId` | 200 | — | — |
| M5 | API 1, no booking | 404 | `VISIT_NOT_FOUND` | — |
| M6 | API 2 | 200 | — | only free slots; dates with none omitted |
| M7 | API 3, `date` missing or not `YYYY-MM-DD` | 422 | `VALIDATION_ERROR` | `date` / `required` or `invalid_format` |
| M8 | API 3, `time` missing or not `HH:mm` | 422 | `VALIDATION_ERROR` | `time` / `required` or `invalid_format` |
| M9 | API 3, `companions` not an array, or > 2 | 422 | `VALIDATION_ERROR` | `companions` / `invalid_value` or `max_2` |
| M10 | companion `firstName`/`lastName` missing or not 2–100 after trim | 422 | `VALIDATION_ERROR` | `companions[i].firstName` / `required` or `length` |
| M11 | companion `documentType` not one of `DNI`, `CE`, `PASSPORT` | 422 | `VALIDATION_ERROR` | `companions[i].documentType` / `invalid_value` |
| M12 | `documentNumber` fails the type's regex | 422 | `VALIDATION_ERROR` | `companions[i].documentNumber` / `invalid_format` |
| M13 | repeated `documentType+documentNumber` | 422 | `VALIDATION_ERROR` | later index, `documentNumber` / `duplicate` |
| M14 | equals the user's own document (when resolvable) | 422 | `VALIDATION_ERROR` | `companions[i].documentNumber` / `own_document` |
| M15 | user already has a visit for this auction | 409 | `VISIT_ALREADY_EXISTS` | — |
| M16 | date/time not offered, or slot taken | 409 | `SLOT_UNAVAILABLE` | `time` / `taken` |
| M17 | otherwise | 201 | — | body = API 1 shape, `companions` echoed |

Validation (M7–M14) collects all detail entries, then answers once. Order of checks: M1 → M2 → M3 → M7–M14 → M15 → M16 → M17.

### Calendar

- Dates: the next 4 days after "today" in `America/Lima` that are not Sundays.
- Slots per date: `11:00, 11:30, 12:00, 12:30, 13:00, 13:30`.
- Labels: date `"martes, 03 de noviembre"`; time `"11:00 am"`, `"12:30 pm"`, `"01:00 pm"`.
- Seed: on first access per `subastaId`, `12:00` of the first date is taken by user `"mock-seed"`.

### Fixed location (all mock bookings)

```json
{
  "location": "Cañete | CHILCA",
  "address": "Zona Industrial Pampas y Olladas-Calango Mz J Lote.1,2,3 y 4",
  "reference": "Altura del km. 66 Panamericana Sur.",
  "mapsUrl": "https://www.google.com/maps/@-12.5228845,-76.7221406,17z"
}
```

`visitId`: `"vis_mock_" + incrementing counter`.
