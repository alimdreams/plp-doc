# Contract: upstream API (`features/recover-balance/client.ts`)

Base `NEXT_PUBLIC_API_URL` (server-side only), Bearer token, `cache: "no-store"`.

| Call | Request | Response handling |
|---|---|---|
| `POST /recover-balance/` | JSON `{account_type, currency, bank, account_number, cci, amount}` (bank = name, amount = digit string) | any 2xx = success (body ignored); 401 with string `message` and no `detail` = business message; 400 `{field:[msg]}` = first message; other 401 / 403 = unauthorized; else error |
| `GET /billing/balance/` | (through `core/auth/api` `fetchBalance`) | `available` for the pre-check |

Unverified against the authenticated API (map §9 R1); parsed leniently. Production probe (GET, unauthenticated): 403 `detail`.

Mock (`RECOVER_API_MODE` not `live`, or `AUTH_API_MODE` not `live`): `mocks/mock-backend.ts`, see research R10. No external request.
