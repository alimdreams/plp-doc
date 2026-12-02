# Contract: Server Action (`features/recharge-balance/actions.ts`)

| Action | Input | Success | Failures |
|---|---|---|---|
| `createRechargeOrder(amount)` | `amount` integer in the twelve packages | `{ ok: true, orderId }` and the order cookie is written | `unauthenticated` (no session or 401/403; the cookies are NOT touched, the client hands over to `/api/auth/expired`), `invalid` (amount outside the list, non-number), `unknown` (API error, malformed response, total mismatch, network) |

Re-validates its input (a Server Action is a public POST endpoint), reads the token from the httpOnly cookie, shares concurrent identical calls (`runOnce`), never logs the token, the gateway session or the body.

Client behaviour: `unauthenticated` -> `router.push("/api/auth/expired?returnUrl=<pathname+search>")` (a call that itself throws is checked against `/api/auth/session`: guest -> the same hand-over, otherwise the inline error); `invalid`/`unknown` -> inline `role="alert"` "Error al procesar pago" and the form is re-enabled; success -> `router.push("/admin/recargar-saldo/checkout?id=<orderId>")` (the mask stays until navigation).
