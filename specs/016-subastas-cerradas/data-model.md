# Data Model: Subastas a sobre cerrado (sealed-offer auctions)

**Feature**: `016-subastas-cerradas` — wire shapes in
[contracts/api.md](./contracts/api.md). Extends
`specs/015-subastas/data-model.md` (cited as "015 §n"); everything there
applies unchanged. Mappers stay pure, never throw, and turn any
missing/invalid nested value into `null`.

## 1. Sealed kind config (extends 015 §1)

```ts
AUCTION_KINDS.sealed = {
  kind: "sealed",
  slug: "sealed",
  listPath: "/subastas-sobre-cerrado",
  apiPrefix: "/sealed",
  filtersPath: "/categories-filter/sealed/",
  heading: "Subastas a sobre cerrado",
  timeWording: "end",              // badge "¡Finaliza dentro de …!" / "¡Finaliza en …!" below 992px
  countdownTitle: "Finaliza en:",
  card: { showOfferStats: true, heart: "none" },
};
```

## 2. Sealed auction (summary and detail)

Same view models as 015 §2 (`AuctionItem`) and §3 (`AuctionDetail`), no
new fields:

| Concept | Field | Rule |
|---|---|---|
| closing time | `startsAt` | for sealed, `date_hour` is the **closing** time (map §6.2); the UI reads it as `closesAt` |
| currency | `currency` | `"PEN"` → `S/.`; else `USD` (base price and amount input); guarantee always `USD` |
| offers (header) | `participants` | header prints `{participants} ofertas` (production's `totalOffer = participants`) |
| winner | `winnerAlias` | non-empty string or `null` (015 mapper; empty string → `null`) |
| offer on record | `hasPreoffer` | **not trusted from the public detail**; the sealed viewer's `hasOffer` is the source |

## 3. Sealed viewer (per-user, client)

```ts
type SealedViewer =
  | { status: "guest" }
  | {
      status: "authenticated";
      favoriteId: number | null;          // Bearer detail `liked` (positive int) else null
      hasOffer: boolean;                  // Bearer detail `warranty === true`
      standing: AccountStanding | null;   // null = lookup failed (not 401/403) → treated as not sanctioned
    };
```
Source: `GET /api/auctions/sealed/[uid]/viewer`
(contracts/route-handlers.md §2). Query key `["auctions", "sealed", uid,
"viewer"]`.

## 4. Sealed card state (pure derivation, research R3)

```ts
type SealedCardState = "loading" | "guest" | "form" | "sent" | "suspended" | "closed";

interface SealedCardInput {
  session: "pending" | "guest" | "authenticated";
  viewer: { kind: "loading" } | { kind: "error" } | { kind: "ready"; value: SealedViewer };
  closed: boolean;          // useCountdown(closesAt).kind === "started"
  offerConfirmed: boolean;  // offer accepted by the service in this page session
}
```

Rules, first match wins:

| # | Condition | State |
|---|---|---|
| 1 | `session === "pending"`, or authenticated and `viewer.kind === "loading"` | `loading` |
| 2 | `session === "guest"`, `viewer.kind === "error"` (toast), or viewer `guest` | `guest` |
| 3 | `offerConfirmed` or `hasOffer` | `sent` |
| 4 | `closed` | `closed` |
| 5 | `standing?.sanctioned === true` | `suspended` |
| 6 | otherwise | `form` |

Winner block: rendered when state ∈ {`form`, `sent`, `closed`,
`suspended`} and `winnerAlias` is non-empty (FR-010; independent of
`closed`). Countdown strip (`Finaliza en:`): rendered while `!closed` in
every state, `loading` included (as 015's loading card); the server HTML
carries the fixed-width placeholder.

```text
guest ─login─▶ loading ─viewer─▶ form | sent | suspended | closed
form ─countdown ≤ 60 s─▶ closed          (typing lost; nothing sent)
form ─offer ok─▶ sent                    (also after the flip)
suspended ─countdown ≤ 60 s─▶ closed
any authenticated ─session expired─▶ guest
```

## 5. Sealed offer

```ts
interface SealedOfferInput {
  amount: number;   // z.number().int().positive() — whole, > 0, auction currency; no client minimum (MR2)
  comment: string;  // z.string().trim().max(1000) — optional, "" allowed
}

type SealedOfferResult =
  | { ok: true }
  | { ok: false; reason: "unauthenticated" }
  | { ok: false; reason: "rejected"; message: string }   // 400 → firstErrorMessage(body)
  | { ok: false; reason: "failed" };                     // anything else, invalid input, timeout
```

Form model (RHF): `{ amount: number | null; comment: string }` +
controlled `termsAccepted: boolean` (outside the schema). Amount field
error copy: `(*) Campo requerido.` (shown once touched).

### Offer request state machine

```text
idle ──press & terms unchecked──▶ idle (+ alert "Antes de realizar una preoferta debes aceptar los términos y condiciones.")
idle ──press & invalid amount──▶ idle (button disabled; "(*) Campo requerido." once touched)
idle ──press & valid & terms──▶ confirming (dialog "¿Deseas enviar tu oferta de {amount}?")
confirming ──Cancelar──▶ idle (values kept, nothing sent)
confirming ──Aceptar──▶ sending (fieldset disabled, spinner; exactly one action call)
sending ──ok──▶ done → card state `sent`
sending ──rejected──▶ idle (+ alert with the service message; values kept)
sending ──failed──▶ idle (+ alert "Error al procesar datos"; values kept)
sending ──unauthenticated──▶ session reset → card `guest`
sending ──press──▶ sending (ignored)
```

## 6. Visit information

Wire (map §6.4, inferred from code; **L** only in `live`):

```json
{"schedules":[{"id":1,"date":"2030-03-10","start_hour":"09:00:00","end_hour":"12:00:00","scheduled":false,"limit":5}],
 "requirements":[{"name":"DNI vigente"}],
 "map_url":"https://www.google.com/maps/embed?pb=…","address":"Av. …","reference":"…",
 "contact_name":"…","contact_phone":"…"}
```

View model (`mapVisitInfo`, tolerant):

```ts
interface VisitSlot {
  id: number;               // required positive int; slot dropped otherwise
  date: string;             // "YYYY-MM-DD" raw (Lima)
  startsAt: number | null;  // parseLimaDateTime(`${date} ${start_hour}`)
  endsAt: number | null;    // parseLimaDateTime(`${date} ${end_hour}`)
  bookedByMe: boolean;      // `scheduled === true`
  remaining: number | null; // `limit` (places left); null when absent
}

interface VisitInfo {
  slots: VisitSlot[];       // all mapped slots, API order
  requirements: string[];   // non-empty `name`s
  mapUrl: string | null;    // https URL only; anything else → null (iframe omitted)
  address: string | null;
  reference: string | null;
  contactName: string | null;
  contactPhone: string | null;
}
```

Derived: `visibleSlots = slots.filter(s => s.bookedByMe || s.remaining !== 0)`
(full and not mine → hidden; unknown `remaining` stays visible). Empty →
"NO HAY DATOS PARA MOSTRAR". Formats: `Fecha: dd/MM/yyyy`
(`formatSlotDate`), `Desde: h:mm AM - h:mm PM` (`formatSlotTime`), both
Lima time.

## 7. Visit reservation

```ts
type ReservationResult =
  | { ok: true }
  | { ok: false; reason: "unauthenticated" }
  | { ok: false; reason: "rejected"; message: string }   // 400 → firstErrorMessage
  | { ok: false; reason: "failed" };                     // "Error al procesar los datos."
```
Input: `uid` (UUID) + `scheduleId` (positive int), validated before any
upstream call.

### Reservation dialog state machine

```text
closed ─press (guest)─▶ closed (+ alert "Para ver los horarios disponibles…")
closed ─press (authenticated)─▶ loading ─ok─▶ list | empty
                                  └─fail─▶ error ─Reintentar─▶ loading
list ─select unbooked─▶ confirming ─Cancelar─▶ list
confirming ─Aceptar─▶ reserving ─ok─▶ thanks(slot)
reserving ─rejected|failed─▶ list (+ alert) and slots reload
list ─select booked─▶ thanks(slot)
thanks ─Regresar─▶ loading
any ─close X─▶ closed (in-flight results dropped silently; next open reloads)
reserving ─unauthenticated─▶ closed + session reset
```

## 8. Mock identifiers (auth mock, extends 015 §13)

| Login identifier | Token | Standing | Use |
|---|---|---|---|
| `postor-<suffix>@pasalaposta.test` (`[a-z0-9]{1,16}`) | `mock-token-u-<suffix>` | available 1234.5, not sanctioned | isolated per-test store partition (research R10) |
| `sancionado@pasalaposta.test` (015) | `mock-token-sanctioned` | sanctioned, `31/12/2026` | `suspended` |
| `sesion-expirada@pasalaposta.test` (014) | `mock-token-expired` | 403 | viewer/actions → guest |
| any other (015) | `mock-token` | 1234.5 | default |

## 9. Sealed fixtures (`features/auctions/mocks/sealed-fixtures.ts`)

All uids match `AUCTION_UID_PATTERN`; media local `/images/…` or
`https://plp-statics.s3.amazonaws.com/mock/…`, never `*.pasalaposta.com`.
Closing times are fixed Lima times (open: 2030; closed: 2020).

| uid | Purpose |
|---|---|
| `00000000-0000-4000-9000-000000000001` … `…000000000014` | 14 list items (2 pages of 12): open, USD, company/category variety, `…0003` PEN, `…0005` null brand/model/year/fee/company, `…0007` detail with `T` date spelling, `…0001` 2+ images + banners, `…0002` no images/no banners |
| `…-9000-0000000000a1` | open; viewer `warranty: true` (offer on record) |
| `…-9000-0000000000c1` | closed (2020), no winner |
| `…-9000-0000000000c2` | closed, winner `postor-7` |
| `…-9000-0000000000d1` | open, winner `postor-9` (winner while open) |
| `…-9000-0000000000e1` | slots: empty list |
| `…-9000-0000000000e2` | slots: 500 |
| `…-9000-0000000000e3` | reservation: 400 `{"schedule":["El horario ya no tiene cupos disponibles."]}` |
| `…-9000-0000000000e4` | reservation: 500 |
| `…-9000-0000000000e5` | visit info without `map_url` |
| `…-9000-0000000000b1` | visit counter 500 (page still renders) |
| 015 `…-8000-000000000404` / `…-8000-000000000500` | detail 404 / 500 for the sealed route too |

"Closing within 90 s" (FR-022) is not a separate fixture: fixed closing
times cannot stay 90 s away, so tests pin the browser clock
(`page.clock` / Vitest fake timers) to `…0001`'s closing time − 90 s,
exactly as 015 did for the start flip.

Default slots (every other sealed uid): slot 1 `2030-03-10 09:00–12:00`
available (`limit 5`), slot 2 `2030-03-11 14:00–17:00` full (`limit 0`,
hidden), slot 3 `2030-03-12 09:00–11:00` available (`limit 2`); a slot
reserved through the mock becomes `scheduled: true` for that
token+auction. Requirements: `DNI vigente`, `Equipo de protección
personal`, `Constancia de pago de garantía`. Address/reference/contact
fixed strings; `map_url` `https://www.google.com/maps/embed?pb=mock`.

Envelope triggers (any sealed uid): `amount === 13` → 400
`{"amount":["El monto ofertado no es válido."]}`; `amount === 500` → 500;
second offer for the same token+auction → 400
`{"non_field_errors":["Ya registraste una oferta para esta subasta."]}`;
otherwise 201 `{}` and the store records the offer (viewer `warranty`
becomes `true`).

Filters (`mockFilterOptions("sealed")`): `pricing {min: 1000, max: 30000}`,
1 category with 2 subcategories, 2 companies; `?type=company&id=500` → 500
and `?date=1999-01-01` → empty, as 015.
