# Contract: upstream API (server side only)

Base `NEXT_PUBLIC_API_URL` through `core/http-client`; private calls send `Authorization: Bearer <token>` with `cache: "no-store"`. In mock mode the same shapes come from `features/account-statement/mocks`.

| Call | Request | Success | Failure mapping |
|---|---|---|---|
| Balance | `GET /billing/balance/` | object (data-model §1) | 401/403 → `unauthorized`; other → `null` balance (chips `--`) |
| Operations | `GET /billing/operations/?page=N[&search=Q]` (`search` only when non-blank) | `{count, next, results}` | 401/403 → `unauthorized`; 404 with `page > 1` → `out-of-range` (loader re-reads page 1); non-array `results`, other status, network → `error` |

Observed 2026-09-25 without a token (GET): both answer `403 {"detail":"Las credenciales de autenticación no se proveyeron."}`, `allow: GET, HEAD, OPTIONS`. Authenticated payloads are unobserved (modelled from the legacy code; lenient parsing; a maintainer checks one real response before `ACCOUNT_STATEMENT_API_MODE=live`).

Mode: `ACCOUNT_STATEMENT_API_MODE=live` honoured only with `AUTH_API_MODE=live`; otherwise the mock answers.
