# Contract: Server Action (`features/recover-balance/actions.ts`)

| Action | Input | Success | Failures |
|---|---|---|---|
| `requestBalanceRecovery(input)` | `RecoverFormInput` (unknown at the boundary) with `amount` as digits | `{ ok: true }` | `unauthenticated` (no session, balance/recover 403 or a 401 that is not a business message; cookies NOT touched), `invalid` (schema failure; the API is not called), `message` (pre-check "El monto solicitado supera tu saldo disponible." or the backend's business/validation message, text only, <= 200 chars), `unknown` (5xx, network, unreadable) |

Order of work: read session -> parse with the shared schema -> build the payload (bank id -> name on the server) -> pre-check balance -> duplicate window -> `runOnce` -> `POST` -> classify. Never logs the token, the account number, the CCI or the body.

Client behaviour: `unauthenticated` -> `router.push("/api/auth/expired?returnUrl=<pathname+search>")` (a call that throws is checked against `/api/auth/session`: guest -> the same hand-over, else the generic toast); `message` / `unknown` -> `toast.error(message | "Error al procesar datos")`, mask off, data kept; `invalid` -> generic toast; success -> success dialog, then `reset()` and label "Guardar cambios".
