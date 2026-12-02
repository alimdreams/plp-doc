# Contract: upstream API consumed for multiple auctions (017)

> **Superseded 2026-11-24** (owner, spec 036 follow-up): an unknown/ended auction or malformed uid answers HTTP 404 via `notFound()`, no redirect to `/`.

Base, transport and mode columns exactly as
`specs/015-subastas/contracts/api.md` (server-side only through
`core/http-client.ts`; **L** = sent only when `AUCTIONS_API_MODE=live`,
itself honoured only with `AUTH_API_MODE=live`, mock adapter otherwise;
**R** = sent in `live` and default modes, fixtures in `mock`; every Bearer
read is **L**). Source: map §2.1, §2.4, §6.3; production survey
2026-09-24 (GET only: `/multiple/` returned 29 items, slider range USD
2,206.00–432,684.00).

## 1. `GET /multiple/` — list (R)

Same envelope, item shape, query params and errors as 015 §1 (`count/
next/previous/results`, `?company|category|subcategory`, `min`, `max`,
`date`, `page ≥ 2`, 404 `Página inválida.` → empty last page). Cache
`next: {revalidate: 60, tags: ["auctions:multiple:list"]}`. Items carry a
non-null `end_hour`, never read (data-model §2).

## 2. `GET /categories-filter/multiple/` — filter options (R)

Cache 60 s, tag `auctions:multiple:filters`. Production (2026-09-24): 4
categories with subcategories, several companies (map §6), pricing
`{min: 2206, max: 432684}` (approximate, from the observed slider range).

## 3. `GET /multiple/{uid}/` — detail (R)

Page fetch: cache 60 s, tag `auction:multiple:{uid}`, no Bearer. Shape
assumed identical to `/products/{uid}/` (map §6: "has identical keys" —
same `RawAuctionDetail`, unverified for every optional field, research
R10). `404` → `redirect("/")`; other failure → throw (ISR / static 500
page).

Viewer fetch: Bearer, `no-store`, **L** only; only `liked` is read (no
`warranty`, no standing — this kind has neither an offer flag nor a
sanction concept, data-model §3).

## 4. `GET /products/comments/` — testimonials (R)

Reused from 015 §4 unchanged (the same global testimonials feed every
kind).

## 5. Writes and per-user reads (multiple)

| Call | Mode | Auth | Body → Response | Used by |
|---|---|---|---|---|
| `POST /multiple/{uid}/visit/` | L | Bearer if session | `{}` → ignored | multiple visit handler (`postVisit(uid, "multiple")`) |
| `GET /multiple/{uid}/` (Bearer) | L | Bearer | detail → `liked` only | multiple viewer handler (`fetchMultipleViewer`) |
| `GET /multiple/` (Bearer, list favorites) | L | Bearer | list envelope → `liked` per item | multiple favorites handler (`fetchListFavorites(query, page, "multiple")`) |
| `POST /favorites/`, `DELETE /favorites/{id}/` | L | Bearer | as 015 §6 | `addFavorite` / `removeFavorite` (unchanged, same endpoint for every kind) |

Any **401/403** on a Bearer call → `clearSession()` and the handler
answers the guest shape. Timeouts: `AbortSignal.timeout(8000)` (visit:
5000), as 015/016.

## 6. Mock behaviour (`features/auctions/mocks/multiple-fixtures.ts`)

Deterministic, no network, no timers. Public reads only in `mock` mode;
Bearer reads and writes in default **and** `mock` modes, as every kind.

### Reads (`mock` mode)

- 29 multiple auctions (page size 12 → 3 pages), fixtures and special
  uids in data-model §6; filters `pricing {min: 2206, max: 432684}`, 4
  categories with subcategories, several companies; `?type=company&id=500`
  → 500; `?date=1999-01-01` → empty; `page = 4` → 404 `Página inválida.`;
  detail 404/500 for 015's shared `…-8000-000000000404` /
  `…-8000-000000000500`.

### Bearer reads, writes (default and `mock` modes)

| Call | Mock answer |
|---|---|
| visit | `{}`; `…-a000-0000000000b1` → 500 (page unaffected) |
| viewer detail (Bearer) | public detail (or `{uid}` outside the fixtures, as every kind's mock viewer) with `liked` = the stored favorite id (`…a1` pre-liked) or `false` |
| list favorites (Bearer) | the public list filtered the same way, with `liked` per item from the same favorite-id rule |
| expired mock token (`mock-token-expired`) | 403 on every Bearer call |
