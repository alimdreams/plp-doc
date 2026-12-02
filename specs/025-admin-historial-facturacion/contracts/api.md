# Contract: upstream API (server side only)

Base `NEXT_PUBLIC_API_URL` through `core/http-client`; private calls send `Authorization: Bearer <token>` with `cache: "no-store"`. In mock mode the same shapes come from `features/billing-history/mocks`.

| Call | Request | Success | Failure mapping |
|---|---|---|---|
| Invoices | `GET /billing/invoices/?page=N[&search=Q]` (`search` only when non-blank) | `{count, next, results}` | 401/403 -> `unauthorized`; 404 with `page > 1` -> `out-of-range` (loader re-reads page 1); non-array `results`, other status, network -> `error` |

Observed 2026-09-26 without a token (GET): `403 {"detail":"Las credenciales de autenticación no se proveyeron."}`. The authenticated payload is unobserved (modelled from the legacy templates; lenient parsing). A maintainer checks one real response, including the `file` host, before `BILLING_API_MODE=live`.

Documents: `results[].file` is the only source of a document link; it is validated by the mapper (data-model §3). No call is made to it by the app.

Mode: `BILLING_API_MODE=live` honoured only with `AUTH_API_MODE=live`; otherwise the mock answers.
