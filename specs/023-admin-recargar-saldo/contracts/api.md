# Contract: upstream API (server only)

Base `NEXT_PUBLIC_API_URL`; private calls carry `Authorization: Bearer <token>` and `cache: "no-store"` (`core/auth/upstream`).

| Call | Request | Response used | Notes |
|---|---|---|---|
| `POST /billing/payment/` | `{ amount: number }` | `{ id, session, total }` | 401/403 -> unauthorized; 400/5xx/unparsable/total mismatch -> failure |
| `POST {API}/billing/payment/{id}/process/` | browser form post from the gateway SDK (`transactionToken`, `customerEmail`, ...) | redirect to `gracias/{id}` or `error/{id}` | not called by this app; the form `action` only. Backend-owned (authorisation, redirect host) |
| `GET /billing/payment/{id}/status/` | - | see data-model `PaymentStatus` (two legacy shapes) | 404 -> not-found; 401/403 -> unauthorized |

Mock mode (default): the same calls are answered in memory by `mocks/mock-backend.ts` (403 for unknown tokens; reserved login `recarga-error@pasalaposta.test` -> creation answers 500). Live only with `RECHARGE_API_MODE=live` and `AUTH_API_MODE=live`.

Gateway (live only, browser): script `VISANET_SCRIPT_URL` with `data-merchantlogo`, `data-sessiontoken`, `data-channel=web`, `data-merchantid`, `data-purchasenumber`, `data-amount`, `data-expirationminutes=20`, `data-timeouturl=/` (map §3).

> **Changed 2026-11-25** (owner): `data-merchantlogo` is this app's own `public/assets/images/logo-visa.png`: the server sends the path `GATEWAY_LOGO_PATH` (`/assets/images/logo-visa.png`) and the gateway loader resolves it against the current page origin (`new URL(path, window.location.origin)`), with no hard-coded domain. Not `/images/recharge/logo-visa.png`. See Change log.
