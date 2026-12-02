# Contract: upstream API consumed by `features/auctions` (015)

> **Superseded 2026-11-24** (owner, spec 036 follow-up): an unknown/ended auction or malformed uid answers HTTP 404 via `notFound()`, no redirect to `/`.

Base: `NEXT_PUBLIC_API_URL` (prod `https://api.pasalaposta.com/api`).
Every call is **server-side** through `core/http-client.ts`
(`HttpResult`, never throws). Source: map §2, prod survey 2026-09-24.
"Bearer" = `Authorization: Bearer <plp_session token>` read by
`core/auth/session.ts#readSession` (never forwarded to the browser).

Mode column: **L** = only sent when `AUCTIONS_API_MODE=live` (itself
honoured only with `AUTH_API_MODE=live`), mock adapter otherwise; **R** =
sent in `live` and default modes, replaced by fixtures in `mock`. Every
**Bearer** read is **L**, even on an **R** endpoint.

## 1. `GET /products/` — list (R)

Query: `category|subcategory|company` (one), `min`, `max`, `date`,
`page` (≥ 2 only). Cache: `next: { revalidate: 60, tags: ["auctions:online:list"] }`
(no Bearer). With Bearer (favorites handler, `fetchListFavorites`) →
`cache: "no-store"`, **L** only: in default and `mock` modes the
favorites list comes from the mock adapter (§8).

```json
{"count":3,"next":null,"previous":null,"results":[{
 "uid":"34a5…","id":4573,"name":"TOYOTA YARIS…","warranty_price":200,"year":null,
 "operation_state":{"name":"Salvamento"},"date_hour":"2026-09-25 14:00:00","end_hour":null,
 "base_price":3200,"auction_media":{"video_url":null,"data_sheet":"https://…pdf","main_image":"https://…webp","images":[{"image":"…"}]},
 "participants":0,"total_offers":0,"category":{"name":"…","description":"…"},
 "subcategory":{"name":"…","description":"…"},"brand":null,"model":null,"color":null,
 "fee":{"name":"Comisión del 6%"},"company":{"name":"…","slug":"…","logo":"https://…","description":"…","menu_type":"online","order":89},
 "liked":false,"visits":842,"currency":"USD","visibility":1,"type":1,"auction_state":2,"streaming_url":null,"lot_number":1}]}
```
Errors: `404 {"detail":"Página inválida."}` for an out-of-range page →
`{items: [], nextPage: null}`; other failure → `SectionState` error.

## 2. `GET /categories-filter/` — filter options (R)

Cache 60 s, tag `auctions:online:filters`.
```json
{"pricing":{"min":3200.0,"max":8000.0},
 "categories":[{"id":6,"name":"Vehículos livianos","qty":2,"subcategories":[{"id":21,"name":"Siniestrados","qty":2}]}],
 "companies":[{"id":297,"name":"287° SUBASTA PACIFICO   SEGUROS","slug":"280-subasta-pacifico-seguros","qty":3,"description":"…","logo":"https://…","menu_type":"online"}]}
```
`pricing.max` may be `null` (sealed). Failure → filter bar shows the
title, disabled dropdowns and no slider; the list still renders.

## 3. `GET /products/{uid}/` — detail (R)

Page fetch: cache 60 s, tag `auction:online:{uid}`, no Bearer.
Viewer fetch: Bearer, `no-store` (only `liked`, `warranty` are read),
**L** only: default and `mock` modes use the mock adapter (§8). The
channel handler reads the numeric `id` from the cached page fetch.
Shape: list item + `date "2026-09-25"`, `hour "14:00:00"`, `details`
(HTML), `purchase_condition` (HTML), `warranty` (bool),
`consider_reservation_price` (bool, unused), `banners[{image}]`,
`winner` (null|string); `warranty_price` is a **string** `"200.00"`;
`date_hour` uses `T`. `404` → page `redirect("/")`.

## 4. `GET /products/comments/` — testimonials (R)

Cache 3600 s, tag `auctions:comments`.
`[{"name":"ravino","message":"<p>…</p>","created_at":"2024-02-23T14:52:53.034584"}]`.
Failure → block omitted.

## 5. `GET /home/1/` — register CTA + brand logos (R, owned by `features/home`)

`fetchHomeCta()` → `{register: SectionState<RegisterCtaContent>, companies: SectionState<BrandLogo[]>}`,
same tag `home-listings`, revalidate 60 (see `specs/001-pagina-inicio/contracts/home-api.md`).

## 6. Writes and per-user reads

| Call | Mode | Auth | Body → Response | Used by |
|---|---|---|---|---|
| `POST /products/{uid}/visit/` | L | Bearer if session | `{}` → unknown (ignored) | visit handler |
| `POST /favorites/` | L | Bearer | `{"auction": <id>}` → `{"id": <favoriteId>}` | `addFavorite` |
| `DELETE /favorites/{favoriteId}/` | L | Bearer | — → 204/200 | `removeFavorite` |
| `GET /products/{uid}/token/` | L | Bearer | → `{"token": "<channel token>"}`; guest 403 `{"detail":"Las credenciales de autenticación no se proveyeron."}` | channel handler |
| `GET /billing/balance/` | per `AUTH_API_MODE` (014) | Bearer | → `{"available", "is_sanctioned", "sanction_end", …}` | viewer handler (`fetchAccountStanding`) |

Any **401/403** on a Bearer call → `clearSession()` and the handler/action
answers the guest shape. Timeouts: `AbortSignal.timeout(8000)` on every
upstream call from Route Handlers/actions.

## 7. WebSocket

`{NEXT_PUBLIC_SOCKET_URL}/preoffer/{auction.id}/?token={token}` (L).
Protocol in [realtime.md](./realtime.md).

## 8. Mock behaviour (`features/auctions/mocks/mock-backend.ts`)

Deterministic, no network, no timers on the server. Public reads only in
`mock` mode; Bearer reads, writes and token in default **and** `mock`
modes. `mock` is hermetic for auctions data only: home/layout reads
(`/home/1/`, header search) stay real. Fixture media URLs are local
`/images/…` or `https://plp-statics.s3.amazonaws.com/…`, never
`*.pasalaposta.com`.

### Reads (`mock` mode)

- 30 online auctions, page size 12 (pages 1, 2, 3 → `next` set on 1–2).
  Fixed absolute Lima times in 2030 so ISR caching can't skew tests; E2E
  pins the browser clock (`page.clock`). Fixture variety: null
  brand/model/year/fee/company/category, `warranty_price` as number and
  string, both date spellings, a `PEN` item, one with no images, one with
  no banners, one with 2+ images and banners, one with video.
- Filters: `pricing {min: 1000, max: 50000}`, 2 categories (one with a
  repeated subcategory name), 3 companies; each filter narrows the
  fixture set; `min/max/date` filter too.

| Trigger | Result |
|---|---|
| `uid = 00000000-0000-4000-8000-000000000404` | detail 404 → redirect `/` |
| `uid = 00000000-0000-4000-8000-000000000500` | detail 500 → `error.tsx` |
| `?type=company&id=500` | list 500 → error state + retry |
| `?date=1999-01-01` | empty → "No hay resultados" |
| `page = 4` | 404 `Página inválida.` |
| filters with `?type=category&id=404` | filter options still served |
| comments | 3 testimonials incl. one with `<script>` and `onerror` (sanitization check) |
| a detail `details` field | Word-like table + `<img onerror>` + `javascript:` link |

### Bearer reads, writes, token (default and `mock` modes)

| Call | Mock answer |
|---|---|
| visit | `{}` (fixture uid `…-0000000000b1`: detail OK, visit → 500; must not affect the page) |
| `POST /favorites/` | `{id: 900000 + auctionId}`; auctionId `999` → 500 (rollback test) |
| `DELETE /favorites/{id}/` | 204 |
| token | `{token: "mock-channel-<scenario>"}` → handler answers `{mode:"mock", scenario}` |
| viewer detail (Bearer) | `liked`/`warranty` false, except fixture uid `…-0000000000f1` (liked 900001) and `…-0000000000a1` (`warranty: true`) |
| favorites list (Bearer, any query/page) | `{}`, except when fixture uid `00000000-0000-4000-8000-0000000000f1` is on that page → `{"00000000-0000-4000-8000-0000000000f1": 900001}` |
| balance / standing | per data-model §13 |
