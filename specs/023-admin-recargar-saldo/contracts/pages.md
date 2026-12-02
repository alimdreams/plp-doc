# Contract: pages

| Route | Group | Reads | Behaviour |
|---|---|---|---|
| `/admin/recargar-saldo` | `(admin)` | session | guest -> `loginHref`; renders `RechargePage`; `noindex`; `loading.tsx` skeleton |
| `/admin/recargar-saldo/checkout?id=` | `(admin)` | session, order cookie, gateway env | guest -> login; invalid/missing/expired/mismatched id -> `redirect("/admin/recargar-saldo")`; live without valid gateway config -> `GatewayError` (no charge); renders `CheckoutPage`. No API call, so no 401/403 here |
| `/admin/recargar-saldo/gracias/[id]` | `(standalone)` | session, `GET /billing/payment/{id}/status/` | invalid id -> `notFound()`; 401/403 -> `/api/auth/expired?returnUrl=`; 404 -> `notFound()`; other failure -> error card with "Reintentar"; `failed` -> `redirect(error)`; `success`/`pending` render |
| `/admin/recargar-saldo/error/[id]` | `(standalone)` | same | `success` -> `redirect(gracias)`; `failed`/`pending` render |
| `POST /api/recharge/mock-gateway/[id]` | route handler | session, form `scenario` | mock mode only (else 404); 401 without session; 400 invalid id/scenario; 303 to the result page |

All pages export `metadata` with `robots: { index: false, follow: false }`, title `Recargar saldo | Pasa La Posta`. All are dynamic (cookies). The result pages take `socials={<SocialNetworks />}` from `@features/layout` in `app/`.
