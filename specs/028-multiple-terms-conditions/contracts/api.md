# Contract: upstream API (028)

Base URL: `NEXT_PUBLIC_API_URL` via the typed `httpClient` (server only).
Evidence column: **V** = observed 2026-10-12 with GET/HEAD; **A** = taken
from the Angular code only. Mode rules: `features/auctions/mode.ts`
(unchanged).

## 1. `GET /company/{id}/` — public

| Aspect | Value |
| ------ | ----- |
| Auth | none |
| Mode | real; fixtures when `AUCTIONS_API_MODE=mock` (public read) |
| Cache | Data Cache `revalidate: 300`, tag `auctions:company:{id}` |
| Timeout | `UPSTREAM_TIMEOUT_MS` (8 s) |
| Evidence | V |

Response keys (V, company 315 "1° SUBASTA BBVA"): `description`, `logo`,
`menu_type`, `name`, `order`, `slug`, `terms`, `terms_pdf`, `terms_title`.
No `id`. `terms` is HTML (39,683 characters for BBVA; the six other sampled
companies return text of the same length — a shared default). Only BBVA had
`terms_pdf` / `terms_title` (`"BASES ADMINISTRATIVAS"`).

Mapping → `CompanyTerms` (data-model §1). 404 → `status: "empty"` (header
keeps the filter data); other failure → `status: "error"`.

## 2. `GET /multiple/{slug}/allowed/` — session (Bearer)

| Aspect | Value |
| ------ | ----- |
| Auth | `Authorization: Bearer {session token}` (server-side only) |
| Mode | `live` only (needs `AUTH_API_MODE=live`); otherwise `mockMultipleAllowed` |
| Cache | none (`cache: "no-store"`) — balance data, constitution VI |
| Timeout | 8 s |
| Evidence | **A (not called)** |

Response (Angular `Allowed`): `{ allowed: boolean, terms_enabled?: boolean,
has_balance?: boolean }`. Consumed: `has_balance === true`. 401/403 →
`clearSession()` + guest. Parsed defensively; any other shape →
`hasBalance: false`.

Note: `{slug}` is the **company slug** (`auction.company.slug`), not an
auction uid.

## 3. `GET {terms_pdf}` — S3 media, direct from the browser

| Aspect | Value |
| ------ | ----- |
| Host (V) | `plp-statics.s3.amazonaws.com`, path `/auction/terms/*.pdf` (BBVA: 531,110 bytes) |
| CORS (V) | `Access-Control-Allow-Origin` only for `https://www.pasalaposta.com`; none for `http://localhost:3000`, `https://qa.pasalaposta.com` |
| Cache (V) | upstream sends `Cache-Control: max-age=2592000` |
| Reached | **directly by the browser** (owner decision, as Angular); a CORS refusal = failed load (pages §2). Owner to ask the backend team to allow the other origins |

## 4. Already-used endpoints that now carry more fields

| Endpoint | New fields read | Evidence |
| -------- | --------------- | -------- |
| `GET /categories-filter/multiple/` | `companies[].logo`, `companies[].description` | V |
| `GET /multiple/{uid}/` | `company.id`, `company.terms_pdf` | V (BBVA example uid `6cfd67f5-d229-4d34-a5c5-fe6740bd35a7`) |

## 5. Mock behaviour (default and `mock` modes)

- `mockCompany(id)` — fixtures of data-model §6; id `9001` → HTTP 500;
  id `71` → answers after 800 ms (pending-state e2e); unknown id → 404.
- `mockMultipleAllowed(slug, token)` — by company slug (data-model §6);
  requires a mock session token like the other Bearer mocks, otherwise guest.
- Fixture PDFs: `public/mock/terms/*.pdf` served by Next as static files.
- No call to production in any automated test (SC-006).
