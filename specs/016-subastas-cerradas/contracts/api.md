# Contract: upstream API consumed for sealed auctions (016)

> **Superseded 2026-11-24** (owner, spec 036 follow-up): an unknown/ended auction or malformed uid answers HTTP 404 via `notFound()`, no redirect to `/`.

Base, transport and mode columns exactly as
`specs/015-subastas/contracts/api.md` (server-side only through
`core/http-client.ts`; **L** = sent only when `AUCTIONS_API_MODE=live`,
itself honoured only with `AUTH_API_MODE=live`, mock adapter otherwise;
**R** = sent in `live` and default modes, fixtures in `mock`; every
Bearer read is **L**). Source: map §2.1, §2.4, §6.2, §6.4; production
survey 2026-09-24 (GET only: `/sealed/` and `/categories-filter/sealed/`
answered `count: 0` and `{"pricing":{"min":0,"max":null},"categories":[],"companies":[]}`).

## 1. `GET /sealed/` — list (R)

Same envelope, item shape, query params and errors as 015 §1 (`count/
next/previous/results`, `?company|category|subcategory`, `min`, `max`,
`date`, `page ≥ 2`, 404 `Página inválida.` → empty last page). Cache
`next: {revalidate: 60, tags: ["auctions:sealed:list"]}`. `date_hour` is
the **closing** time.

## 2. `GET /categories-filter/sealed/` — filter options (R)

Cache 60 s, tag `auctions:sealed:filters`. Production today:
`{"pricing":{"min":0,"max":null},"categories":[],"companies":[]}` →
slider disabled showing `USD 0.00`, empty dropdowns (015 R4).

## 3. `GET /sealed/{uid}/` — detail (R)

Page fetch: cache 60 s, tag `auction:sealed:{uid}`, no Bearer. Shape
assumed equal to 015 §3 (no sealed sample exists, MR10): list item +
`details`, `purchase_condition`, `warranty` (bool: the current user holds
an envelope — Bearer reads only), `banners`, `winner` (null | alias).
`404` → `redirect("/")`; other failure → throw (ISR / static 500 page).

Viewer fetch: Bearer, `no-store`, **L** only; only `liked` and `warranty`
are read.

## 4. `GET /products/comments/` — testimonials (R)

Reused from 015 §4 (production's closed page calls it without a type).

## 5. `GET /billing/balance/` — standing

`fetchAccountStanding` (014/015), per `AUTH_API_MODE`. Only
`is_sanctioned` / `sanction_end` are used here.

## 6. Writes and per-user reads (sealed)

| Call | Mode | Auth | Body → Response | Used by |
|---|---|---|---|---|
| `POST /sealed/{uid}/visit/` | L | Bearer if session | `{}` → ignored | sealed visit handler (`postVisit(uid, "sealed")`) |
| `GET /sealed/{uid}/` (Bearer) | L | Bearer | detail → `liked`, `warranty` | sealed viewer handler |
| `POST /sealed/{uid}/envelope/` | L | Bearer | `{"amount": <int>, "comment": "<string>"}` → 2xx (body ignored); 400 `{field: [msg]}` | `submitSealedOffer` |
| `GET /sealed/{uid}/available-schedules/` | L | Bearer (guest 403) | → visit information (data-model §6) | schedules handler |
| `POST /products/{uid}/visit-reservation/` | L | Bearer | `{"schedule": <id>}` → 2xx (body ignored); 400 `{field: [msg]}` | `reserveVisit` (production parity: `/products/`, not `/sealed/`; MR3) |
| `POST /favorites/`, `DELETE /favorites/{id}/` | L | Bearer | as 015 §6 | `addFavorite` / `removeFavorite` (unchanged) |

Any **401/403** on a Bearer call → `clearSession()` and the handler/action
answers the guest / `unauthenticated` shape. Timeouts:
`AbortSignal.timeout(8000)` (visit: 5000). A 400 body is reduced with
`shared/lib/submit-errors.ts#firstErrorMessage` (port of
`AppUtils.showErrors`: first field, first message); a 400 without a
readable message counts as a generic failure.

## 7. Mock behaviour (`features/auctions/mocks/sealed-mock-backend.ts`)

Deterministic, no network, no timers. Public reads only in `mock` mode;
Bearer reads, writes and schedules in default **and** `mock` modes. The
offer/reservation store is process-local (`globalThis` `Map` keyed by
`{token}:{uid}`), empty after a restart.

### Reads (`mock` mode)

- 14 sealed auctions (page size 12 → `next` set on page 1), fixtures and
  special uids in data-model §9; filters `pricing {min: 1000, max:
  30000}`; `?type=company&id=500` → 500; `?date=1999-01-01` → empty;
  `page = 3` → 404 `Página inválida.`; detail 404/500 for 015's
  `…-8000-000000000404` / `…-8000-000000000500`.

### Bearer reads, writes (default and `mock` modes)

| Call | Mock answer |
|---|---|
| visit | `{}`; `…-9000-0000000000b1` → 500 (page unaffected) |
| viewer detail (Bearer) | public detail (or `{uid}` outside the fixtures, as 015 T075) with `liked: false` and `warranty` = `uid === …a1` **or** the store holds an offer for token+uid |
| envelope | `amount 13` → 400 `{"amount":["El monto ofertado no es válido."]}`; `amount 500` → 500; repeat for token+uid → 400 `{"non_field_errors":["Ya registraste una oferta para esta subasta."]}`; else 201 `{}` + store |
| schedules | default slots/requirements (data-model §9) with `scheduled: true` for the slot stored for token+uid; `…e1` → `schedules: []`; `…e2` → 500; `…e5` → `map_url: null` |
| reservation | `…e3` → 400 `{"schedule":["El horario ya no tiene cupos disponibles."]}`; `…e4` → 500; unknown schedule id → 400 `{"schedule":["Horario no válido."]}`; else 201 `{}` + store (one booking per token+auction; a new one replaces it) |
| expired mock token (`mock-token-expired`) | 403 on every Bearer call |
