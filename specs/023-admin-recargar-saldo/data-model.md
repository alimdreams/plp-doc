# Data model: Recargar saldo

## Package
`{ id: 1..12, amount: 52 | 104 | 208 | 311 | 415 | 519 | 623 | 727 | 830 | 934 | 1038 | 2076 }` (USD, fee included). Constant list; UI cards and the amount schema share it.

## RechargeOrder (API `POST /billing/payment/` response, mapped)
`{ id: string, session: string, total: number }`. `id` matches `^[A-Za-z0-9-]{1,64}$`; `session` matches `^[\w.~+/=-]{8,512}$`; `total` is a finite number equal (to 0.005) to the requested amount. Stored as the order cookie payload `{ ...RechargeOrder, exp: epochSeconds }`; only `id` is public.

## PaymentStatus (API `GET /billing/payment/{id}/status/`, mapped leniently)
`{ outcome: "success" | "failed" | "pending", orderNumber: string | null, date: string | null, email: string | null, amount: string | null, card: string | null, currency: string | null, reason: string | null }`. Values are printed as received (`--` when null); `card` is masked defensively.

## GatewayConfig (server-only)
`{ merchantId: string, scriptUrl: string, logoUrl: string }` or `null` (unavailable). `merchantId` `^\d{6,12}$`; `scriptUrl` is `https` on `vnforapps.com` or a subdomain; `logoUrl` = `SITE_URL + /images/recharge/logo-visa.png`.

> **Changed 2026-11-25** (owner): `logoUrl` is the path `GATEWAY_LOGO_PATH` (`/assets/images/logo-visa.png`, the app's own public file); the gateway loader resolves it against the current page origin. No hard-coded domain. See Change log.

## Results
- `CreateOrderResult = { ok: true, orderId } | { ok: false, kind: "unauthenticated" | "invalid" | "unknown" }`.
- `CheckoutLoadResult = { status: "ready", order, gateway: GatewayView } | { status: "no-order" } | { status: "unauthorized" } | { status: "gateway-unavailable" }`, `GatewayView = { mode: "mock" } | { mode: "live", merchantId, scriptUrl, logoUrl, action }`.
- `PaymentLoadResult = { status: "success", payment } | { status: "not-found" } | { status: "unauthorized" } | { status: "error" }`.

## Mock order (per session token)
`{ id, amount, session, state: "created" | "success" | "declined" | "error" | "pending", createdAt }`; scenarios `approved | declined | error | pending` map to those states; ids are `1000 + n` per token.

## State transitions (mock)
created -> success | declined | error | pending; pending -> (re-completed by another gateway POST) any; a terminal state never changes except by pending.
