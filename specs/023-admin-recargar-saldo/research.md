# Research: Recargar saldo

Format: Decision / Rationale / Alternatives.

## R1. Routes, groups and aliases
- **Decision**: form and checkout in `app/(admin)/admin/recargar-saldo/`; `gracias/[id]` and `error/[id]` in `app/(standalone)/admin/recargar-saldo/`. No `next.config` redirects: the legacy module has no `''` redirect and no `**` child (map §1).
- **Rationale**: the result pages have no toolbar/footer in the legacy; the `(standalone)` group is the existing way to get that. Route groups do not change URLs; leaf paths do not collide.

## R2. Guard and session
- **Decision**: unchanged 021 mechanics. Each page re-reads the session; a guest goes to `loginHref(here)`; a 401/403 goes to `/api/auth/expired?returnUrl=<path+query>`. The Server Action answers `unauthenticated` WITHOUT clearing cookies and the client navigates to `/api/auth/expired?returnUrl=` (clearing inside an action makes Next re-render the guarded page in the action's response; a client push to the login would bounce off the guest-only guard while the cookies remain). A call that fails outright is checked against `/api/auth/session`.
- **Rationale**: spec FR-002. The gateway's redirect back is a top-level GET from the API domain; the `SameSite=Lax` session cookie is sent, so the guard passes.

## R3. Amount authority
- **Decision**: `PACKAGES` = 52, 104, 208, 311, 415, 519, 623, 727, 830, 934, 1038, 2076 (constants, shared by the UI and the schema). `orderAmountSchema` = integer and member of the list. The Server Action validates with it before any call; the mapper refuses a response whose `total` is not numerically equal to the amount.
- **Rationale**: the legacy had only the UI list; the value is money. Min 52, max 2076 fall out of the list.
- **Alternatives**: a numeric range check (would accept amounts the UI never offers); trusting the backend's `total` (legacy).

## R4. Order hand-off and cookie
- **Decision**: after a valid creation the action writes cookie `plp_recharge_order` = base64url JSON `{id, session, total, exp}` (httpOnly, `SameSite=Lax`, `Secure` in production, path `/admin/recargar-saldo`, `maxAge` 1200 s) and returns `{ok:true, orderId}`. The client navigates to `/admin/recargar-saldo/checkout?id=<orderId>` with `router.push` (a client transition is enough; the checkout page is dynamic).
- **Rationale**: map §8 R1/R2 (no session token or total in the URL, nothing trusted from the URL). 1200 s = the gateway expiry attribute.
- **Alternatives**: URL query like the legacy (leaks the gateway session in history/Referer and trusts `total`); server-side store keyed by id (needs infra).

## R5. Idempotency and double submit
- **Decision**: `runOnce(key, fn)` keeps a `Map<string, Promise>` keyed by session token + amount for the lifetime of the in-flight call; concurrent identical requests share it. The client also disables the button and ignores presses while `loading`. No idempotency header (unknown contract).
- **Rationale**: spec clarification; sufficient for double clicks and two tabs within one server instance; single-use gateway sessions bound the residual risk (map §8 R4, R11).

## R6. Checkout page (server) and gateway loader (client)
- **Decision**: the server page validates `id` with `orderIdSchema`, reads the cookie, requires `cookie.id === id` and `exp` in the future, otherwise `redirect(RECHARGE_PATH)`. In live mode it also needs a valid `GatewayConfig` (else it renders `GatewayUnavailable`). It passes `{orderId, session, total, gateway:{merchantId, scriptUrl, logoUrl}, action}` to the client `GatewayLoader`, which appends the script with the legacy attributes inside `<form id="formScript" method="post" action=...>` in `useEffect`, clicks `.start-js-btn.modal-opener` 3500 ms after `load`, shows an error on `error`, and cleans up on unmount.
- **Rationale**: map §3; the merchant id and script URL come from server-only env (`VISANET_*`, falling back to the `NEXT_PUBLIC_VISANET_*` names the repo already documents), allow-listed to `https` and `*.vnforapps.com`.
- **Alternatives**: `next/script` (the SDK needs its attributes on the element and a specific parent form; manual injection is the legacy behaviour and easier to test).

## R7. Mock gateway
- **Decision**: in mock mode the page renders `MockGatewayWindow` (client): a `.start-js-btn.modal-opener`-like button that opens a dialog with a radio group (Aprobado, Rechazado, Error, Pendiente) and a "Pagar" submit inside `<form method="post" action="/api/recharge/mock-gateway/<id>">`. No card fields. The Route Handler (mock mode only, else 404) requires the session, validates the id, applies the scenario to the per-token mock order and answers `303` to `gracias/<id>` (approved, pending) or `error/<id>` (refused, error).
- **Rationale**: FR-012 (complete simulation, no network); the real flow is also a top-level form POST followed by a redirect, so the same navigation path is exercised.

## R8. Status mapping and route matching
- **Decision**: `mapPaymentStatus(body)` (lenient): `error` non-empty string -> `failed`; a `status/state/estado` string matching `/pend|proces/i` -> `pending`; `operation.id` present -> `success` (card from `transactional.dataMap.CARD`, currency from `transactional.order.currency`); `transactional.data` present without `operation` -> `failed` (card from `transactional.data.CARD`, currency `USD`); anything else -> `null` (error state). The pages compare the outcome with the route: success on `error` -> `redirect(gracias)`, failed on `gracias` -> `redirect(error)`, pending stays.
- **Rationale**: map §4 (two legacy shapes), map §8 R6, R9. Displayed values stay as received; `--` for missing; `maskCard` masks anything that has 13+ digits to its last four.

## R9. Env and mode
- **Decision**: `RECHARGE_API_MODE=live` is honoured only with `AUTH_API_MODE=live` (same helper shape as `isLiveStatementApi`). `getGatewayConfig()` reads `VISANET_MERCHANT_ID` / `VISANET_SCRIPT_URL` (server-only) then the `NEXT_PUBLIC_` names; the process URL base is `NEXT_PUBLIC_API_URL`.
- **Rationale**: FR-017; the constitution table gets three rows.

## R10. Notice and confirm dialogs
- **Decision**: both use `components/ui/dialog` (Base UI). `disablePointerDismissal` and an `onOpenChange` that ignores `escape-key`/`outside-press` reproduce Material's `disableClose`; the notice has only its own round close button (`showCloseButton={false}`), the confirm dialog only "Aceptar"/"Cancelar".
- **Rationale**: FR-005/007 and map §2.1/§2.4. Widths: notice 580px (max 80vw as Material), confirm 375px.

## R11. Layout numbers
- **Decision**: taken from the legacy SCSS (map §2-§4): breakpoints 576/768/992/1200 arbitrary (`min-[...]`), tokens `--primary` (#2556f0), `--accent` (#e1fe2f), `text-secondary`, `neutral`, `line`; the fixed bottom bar below 576px gets bottom padding on the page so it never covers the last card.

## R12. Server-side logging
- **Decision**: no `console.*` in the feature except the mode warning (a fixed string); errors are mapped to result kinds and dropped, never logged with bodies, tokens or sessions.
