# Data Model: Schedule an Auction Visit (044)

**Date**: 2026-11-27 | **Spec**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

All types live in `features/auction-visits/types.ts` unless noted. Contract types mirror [`reference/visits-api.md`](./reference/visits-api.md) field by field.

---

## 1. Contract types (wire shapes)

### `CompanionDocumentType`

`"DNI" | "CE" | "PASSPORT"`

| Value | Label (UI) | `documentNumber` rule |
|---|---|---|
| `DNI` | DNI | `^\d{8}$` |
| `CE` | Carnet de extranjería | `^[A-Za-z0-9]{9,12}$` |
| `PASSPORT` | Pasaporte | `^[A-Za-z0-9]{6,12}$` |

### `Companion`

| Field | Type | Rule |
|---|---|---|
| `firstName` | string | required, 2–100 chars after trim |
| `lastName` | string | required, 2–100 chars after trim |
| `documentType` | `CompanionDocumentType` | required |
| `documentNumber` | string | required, regex by type (table above), trimmed, case kept |

Cross-field: `documentType + documentNumber` unique among companions; not equal to the visitor's own document when known.

### `ScheduleVisitBody` (API 3 body)

| Field | Type | Rule |
|---|---|---|
| `date` | string | required, `YYYY-MM-DD`, must be an offered free date |
| `time` | string | required, `HH:mm` (24 h), must be a free slot of `date` |
| `companions` | `Companion[]` | optional, 0–2 items; > 2 → `422`, `details:[{field:"companions", issue:"max_2"}]` |

The client always sends `companions` (possibly `[]`).

### `ScheduledVisit` (API 1 200 / API 3 201)

| Field | Type | Notes |
|---|---|---|
| `visitId` | string | e.g. `vis_01JD8X...` |
| `subastaId` | number | auction numeric id |
| `companyId` | number | auction company id |
| `location` | string | "Ubicación" |
| `address` | string | "Dirección" |
| `date` | string | `YYYY-MM-DD` |
| `dateLabel` | string | "Fecha" (shown as is) |
| `time` | string | `HH:mm` |
| `timeLabel` | string | "Hora" (shown as is) |
| `reference` | string | "Referencia" |
| `mapsUrl` | string | shown as "Ver en Google Maps" only when `https:` |
| `companions` | `Companion[]` \| absent | optional; shown only when present and non-empty |

### `AvailabilitySlot`, `AvailableDate`, `Availability` (API 2 200)

| Type | Fields |
|---|---|
| `AvailabilitySlot` | `time: string` (`HH:mm`), `label: string` |
| `AvailableDate` | `date: string` (`YYYY-MM-DD`), `label: string`, `slots: AvailabilitySlot[]` (non-empty) |
| `Availability` | `subastaId: number`, `companyId: number`, `dates: AvailableDate[]` |

### `VisitErrorCode`

`"INVALID_COMPANY_ID" | "UNAUTHORIZED" | "SUBASTA_NOT_FOUND" | "VISIT_NOT_FOUND" | "SLOT_UNAVAILABLE" | "VISIT_ALREADY_EXISTS" | "VALIDATION_ERROR"` plus the internal `"UNEXPECTED"` (never sent by the API; network failure, timeout, unknown body, unknown code).

### `VisitApiError`

| Field | Type |
|---|---|
| `code` | `VisitErrorCode` |
| `message` | string |
| `details` | `{ field: string; issue: string }[]` \| absent |

---

## 2. Service layer (server-only, `features/auction-visits/service/visits-service.ts`)

```ts
interface VisitsCallContext { token: string; userKey: string }   // userKey = session.user.code (mock only)
interface VisitsTarget { subastaId: number; companyId: number }

type VisitsResult<T> =
  | { ok: true; status: 200 | 201; data: T }
  | { ok: false; status: number; error: VisitApiError };          // status 0 = network/timeout

interface VisitsService {
  getMyVisit(ctx: VisitsCallContext, target: VisitsTarget): Promise<VisitsResult<ScheduledVisit>>;
  getAvailability(ctx: VisitsCallContext, target: VisitsTarget): Promise<VisitsResult<Availability>>;
  scheduleVisit(ctx: VisitsCallContext, target: VisitsTarget, body: ScheduleVisitBody): Promise<VisitsResult<ScheduledVisit>>;
}
```

Implementations never throw. Status ↔ code pairs are exactly the contract's error table.

### Mock state (`service/mock/mock-store.ts`)

| Key | Value |
|---|---|
| `bookingsByUser`: `"{subastaId}:{companyId}:{userKey}"` | `ScheduledVisit` |
| `takenSlots`: `"{subastaId}:{date}:{time}"` | `userKey` (unique: no double booking) |
| `seeded`: `"{subastaId}"` | `true` once the pre-taken slot is placed |

Held on `globalThis.__plpVisitsMock`; `resetMockStore()` for tests.

---

## 3. Server orchestration results (`features/auction-visits/server.ts`)

### `OwnDocument`

`{ documentType: CompanionDocumentType; documentNumber: string } | null`

### `VisitDetailView` (what the browser receives for a visit)

`ScheduledVisit` minus `subastaId`/`companyId`/`visitId`, with `mapsUrl: string | null` (`null` unless `https:`) and `companions: Companion[]` (`[]` when absent).

### `MyVisitPayload` (`scheduled-visit` 200 body)

```ts
type MyVisitPayload =
  | { kind: "scheduled"; visit: VisitDetailView }
  | { kind: "none" };                                   // 404 VISIT_NOT_FOUND
```

### `AvailabilityPayload` (`visit-availability` 200 body)

```ts
interface AvailabilityPayload { dates: AvailableDate[]; ownDocument: OwnDocument }   // dates may be []
```

### `LoadResult<T>` (internal → HTTP mapping, both read routes)

| Result | HTTP |
|---|---|
| `{ status: "ok", payload: T }` | 200 |
| `{ status: "unauthenticated" }` (no session, or service 401/403 → `clearSession()`) | 401 |
| `{ status: "not-found" }` (bad uid, auction missing, no company, `SUBASTA_NOT_FOUND`) | 404 |
| `{ status: "failed" }` (anything else) | 502 |

`loadMyVisit(uid): Promise<LoadResult<MyVisitPayload>>`, `loadVisitAvailability(uid): Promise<LoadResult<AvailabilityPayload>>`.

### `ScheduleVisitResult` (Server Action return)

```ts
type ScheduleVisitResult =
  | { status: "scheduled"; visit: VisitDetailView }
  | { status: "already-scheduled"; visit: VisitDetailView | null }     // 409 VISIT_ALREADY_EXISTS (+ API 1 re-read)
  | { status: "slot-taken" }                                            // 409 SLOT_UNAVAILABLE
  | { status: "invalid"; fieldErrors: VisitFieldError[] }               // 422, or server-side schema failure ([] = general)
  | { status: "unauthenticated" }                                       // no session / 401 / 403 (session cleared)
  | { status: "not-found" }                                             // auction/company missing, SUBASTA_NOT_FOUND
  | { status: "failed" };                                               // 400 INVALID_COMPANY_ID, 5xx, network, UNEXPECTED

type VisitFieldPath =
  | "date" | "time"
  | `companions.${0 | 1}.${"firstName" | "lastName" | "documentType" | "documentNumber"}`;

interface VisitFieldError { field: VisitFieldPath | null; issue: string }   // null → form-level
```

`details[].field` mapping: `date`, `time` as is; `companions[i].x` and `companions.i.x` → `companions.i.x`; `companions` (e.g. `max_2`) and anything unknown → `null`.

---

## 4. Client state (`features/auction-visits/hooks/`, `lib/dialog-state.ts`)

The visit flow lives in a dialog opened from the header trigger (2026-11-27 placement change). Two queries feed it; a pure function derives what the trigger and the dialog show.

### `MyVisitState` (from `useMyVisit(uid)`, runs on mount)

```ts
type MyVisitState =
  | { status: "loading" }                                   // session pending or query pending
  | { status: "guest" }                                     // no session; no request made
  | { status: "none" }                                      // logged in, no visit
  | { status: "scheduled"; visit: VisitDetailView }
  | { status: "unavailable" }                               // 404 from the route
  | { status: "error" };                                    // 502 / network / bad shape
```

A 401 calls `useSessionActions().reset()` and the hook's `onUnauthenticated` callback; the session then reads as guest. Query key `visitsQueryKey(uid)` = `["auction-visits", uid, "mine"]`.

### `AvailabilityState` (from `useVisitAvailability(uid, enabled)`)

`enabled` = dialog open ∧ `MyVisitState.status === "none"`.

```ts
type AvailabilityState =
  | { status: "idle" }                                      // not enabled yet
  | { status: "loading" }
  | { status: "ready"; dates: AvailableDate[]; ownDocument: OwnDocument }
  | { status: "unavailable" }                               // 404
  | { status: "error" };                                    // 502 / network / bad shape
```

A 401 behaves as in `useMyVisit`. Query key `availabilityQueryKey(uid)` = `["auction-visits", uid, "availability"]`; `staleTime: 0`, so every open with no visit reloads it.

### `VisitDialogState` (`toDialogState(mine, availability, ui)`)

```ts
type VisitDialogState =
  | { status: "loading" }
  | { status: "guest"; expired: boolean }
  | { status: "unavailable" }
  | { status: "error"; retry: "mine" | "availability" }
  | { status: "empty" }                                     // ready with dates = []
  | { status: "form"; dates: AvailableDate[]; ownDocument: OwnDocument }
  | { status: "scheduled"; visit: VisitDetailView; justBooked: boolean };
```

| `MyVisitState` | `AvailabilityState` | Dialog |
|---|---|---|
| loading | — | loading |
| guest | — | guest(expired = ui.expired) |
| unavailable | — | unavailable |
| error | — | error(retry: "mine") |
| scheduled | — | scheduled(justBooked = ui.justBooked) |
| none | idle / loading | loading |
| none | ready, dates > 0 | form |
| none | ready, dates = [] | empty |
| none | unavailable | unavailable |
| none | error | error(retry: "availability") |

### `TriggerView` (`toTriggerView(mine)`)

```ts
type TriggerView = { kind: "default" } | { kind: "scheduled"; dateLabel: string; timeLabel: string };
```

`scheduled` only when `MyVisitState.status === "scheduled"`; every other state (including `loading`, so the server HTML and the first client render match) is `default`.

Transitions (dialog):

```
loading ──session guest──────────────────▶ guest
loading ──mine scheduled─────────────────▶ scheduled(justBooked=false)
loading ──mine none + availability ready─▶ form | empty
loading ──401──▶ guest(expired)    loading ──404──▶ unavailable    loading ──502/net──▶ error
error ──Reintentar──▶ loading
form ──submit ok──────────────▶ scheduled(justBooked=true)   (mine query data set; trigger → scheduled)
form ──already-scheduled──────▶ scheduled(justBooked=false)
form ──slot-taken─────────────▶ form (availability refetched; time cleared; date cleared if gone)
form ──unauthenticated────────▶ guest(expired)
form ──not-found──────────────▶ unavailable
form ──invalid / failed───────▶ form (+ SubmitState error)
```

### `SubmitState` (from `useScheduleVisit`)

```ts
type SubmitState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "error"; kind: "slot-taken" | "invalid" | "failed" };
```

### `VisitFormValues` (React Hook Form)

| Field | Type | Default |
|---|---|---|
| `date` | string | `""` |
| `time` | string | `""` (one chip of the radio group) |
| `companions` | `CompanionFormValue[]` (0–2) | `[]` |

`CompanionFormValue` = `{ firstName: string; lastName: string; documentType: CompanionDocumentType | ""; documentNumber: string }`, new block default `{ "", "", "DNI", "" }`.

Derived:
- `timeOptions` = slots of the selected date (`[]` when none → hint "Elige una fecha primero" instead of chips).
- Submit enabled ⇔ `date !== "" && time !== "" && submit.status !== "submitting"`.
- Summary shown ⇔ `date` and `time` both chosen; text `"{dateLabel} · {timeLabel}"` + `" · 1 acompañante"` / `" · 2 acompañantes"` when companions > 0.

### UI-only state (`VisitsTrigger`)

| State | Notes |
|---|---|
| `open: boolean` | dialog open; set by the trigger or by `#visitas` (`useVisitHash`); closing removes the hash with `history.replaceState` |
| `justBooked: boolean` | true only right after this tab booked; reset when the dialog closes |
| `expired: boolean` | true after any visits request answered 401 in this page view |

| `draft: VisitDraft \| null` | the form's last values (date, time, companions), kept by the trigger while the page is open |

**Draft (owner, 2026-11-27)**: the form unmounts when the dialog closes, but its values survive as `draft` in `VisitsTrigger` (`onDraftChange` from a `watch` subscription). Reopening the dialog seeds the form with `draft` as `defaultValues`. When fresh availability no longer offers the draft's date, the date and time are cleared; when it no longer offers the draft's time on that date, only the time is cleared. Companions are always kept. `draft` is cleared after a successful booking. It is never persisted beyond the page (no storage), because it holds third parties' documents.
