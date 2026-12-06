# Contract: upstream endpoints (030)

Base `NEXT_PUBLIC_API_URL` (prod `https://api.pasalaposta.com/api`, QA
`https://qa-api.pasalaposta.com/api`). Called **only** from the server (page
and Route Handlers). **Status: code-derived (map §2.2–§2.3), unverified until
gate LQ13** ([contract-capture.md](./contract-capture.md)). Production is
GET-only in every automated or parity step; no automated test calls
production (SC-009); no automated step ever sends a bid.

| # | Method + path | Auth | Fields read | Caller | Status |
| --- | --- | --- | --- | --- | --- |
| L1 | `GET /products/{uid}/` | public (Data Cache 60 s) | `uid, id, name, date_hour, auction_media.main_image, consider_reservation_price, fee.name, company.{slug, terms_pdf}, purchase_condition` | page (`fetchAuctionDetail`), `live-channel` handler (numeric `id`) | 015 detail; **`consider_reservation_price` new** — C1 |
| L1b | `GET /products/{uid}/` | Bearer, `no-store` | the closed-status field identified by C12 | conditional `live-status` handler (research R7) | **conditional** — C12 |
| L2 | `GET /products/{uid}/token/` | Bearer (standing read first, `fetchAccountStanding`) | `token` | `live-channel` handler via `fetchChannelToken` | 015 pre-offer token; same endpoint for the live socket — C2 |
| L3 | `wss://…/ws/live/{id}/?token={token}` | token in query | [realtime.md](./realtime.md) | browser (URL from `live-channel`) | **code-derived** — C4–C12 |
| L4 | `GET /products/{uid}/allowed/` | Bearer | `has_balance` (only `true` counts; missing → false) | `allowed` handler | **new** — C3 |
| L5 | `POST /comment/` | Bearer | — (body `{message}` only, LV13) | `comment` handler | **new**, write on QA only by the owner — C13 |
| — | `GET /billing/balance/` (standing) | Bearer | sanction flag | page + `fetchChannelToken` (`fetchAccountStanding`) | 015, unchanged |

> **2026-12-04 (owner):** the live room page now reads L1 with the visitor's Bearer and `cache: "no-store"` (no Data Cache), as Angular's `liveService.byId()`. The public Data Cache 60 s read of L1 stays for the `live-channel` handler and the public detail pages.

Unused and not ported: `getComments`, pre-offer endpoints, `refreshBalance`
(map §2.2).

## Error handling per endpoint

| # | 401/403 | Other failure |
| --- | --- | --- |
| L1 (page) | n/a (public) | 404 → not-found; other → `LiveLoadError` + "Reintentar" |
| L1 (`live-channel`) | n/a | 404 → handler 404; other → 502 (attempt failure) |
| Standing (page) | → `/api/auth/expired?returnUrl=/en-vivo/{uid}` | admitted; the channel handler re-checks |
| L2 | session cleared → 403 `unauthenticated` → login | 502 → attempt failure; sanctioned → 403 `sanctioned` → `failed` |
| L4 | session cleared → `guest` → login | 502 → counts as no balance (fail closed) |
| L5 | session cleared → 401 → login | 502 → "Error al procesar datos", modal stays |

The legacy 403 behaviour (logout + `storage.clear()` + go home, LV22) is
**not** reproduced: terms records survive.
