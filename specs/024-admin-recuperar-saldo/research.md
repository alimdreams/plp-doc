# Research: Recuperar saldo

Decisions with rationale. Unknown payloads are modelled from the legacy code (map §9).

## R1 Route and shell
Decision: `app/(admin)/admin/recuperar-saldo/{page,loading}.tsx`, guard in `proxy.ts` (already matches `/admin/:path*`) plus `readSession()` in the page (`redirect(loginHref(path))`). No redirects in `next.config.ts`: the legacy has no aliases and no `**` child (map §1). Alternatives: a standalone group (rejected: the legacy has toolbar and footer).

## R2 Validation, one schema for the form and the action
Decision: `schemas.ts` exports `createRecoverSchema()` (zod, one `superRefine`): `accountTypeId` in {1,2}, `currency` in {Dólares, Soles} (Soles only when `bankId === 1`), `bankId` one of the ten ids, `accountNumber` digits after removing spaces/hyphens, 6-20, `cci` digits 20, `amount` digit string 1..9,999,999,999. Messages: empty -> `(*) Campo requerido.`; malformed -> `(*) Formato no válido.`. The action parses its input with the same schema; the form maps the same issues to fields. Alternatives: client-only validation (rejected: a Server Action is a public endpoint); bank name from the client (rejected: an arbitrary string would reach the API).

## R3 Wire body
Decision: `{ account_type, currency, bank, account_number, cci, amount }` exactly as the legacy: names from the server-side lists, the cleaned digits, `amount` as a digit string (`"1234"`) like `AppUtils.toNumber`. Alternatives: numeric amount (rejected: the legacy sent a string; DRF accepts both but parity is safer).

## R4 Failure classification (map §3.3, §9 R2)
Decision: any 2xx = success; a 401 whose body has a string `message` and no `detail` = business message; a 400 with `{field: [msg]}` -> first message (`firstErrorMessage`); other 401 and every 403 = rejected session; others (5xx, 0, unreadable) = generic "Error al procesar datos". Messages are trimmed and capped to 200 characters, rendered as text. Alternatives: treat every 401 as a session end (rejected: it would hide the legacy business branch and log users out on "insufficient balance").

## R5 Balance pre-check
Decision: the action calls `fetchBalance(token)` (`core/auth/api`, honours `AUTH_API_MODE`); if `available` is known and lower than the amount -> `{kind:"message", message:"El monto solicitado supera tu saldo disponible."}` and the API is not called; unreadable balance -> continue (backend authority); a rejected balance token -> `unauthenticated`. Alternatives: block when unreadable (rejected: a balance outage would disable a legitimate refund).

## R6 Anti double-submit and idempotency
Decision: client `busy` ref + disabled button + mask + confirm; server `runOnce(key)` sharing concurrent identical requests; a 30 s success window keyed by `sha256(token|fields)` answering success without an API call. In-memory per instance (documented limitation). Alternatives: an Idempotency-Key header (rejected: unknown backend contract), a cookie (rejected: state and sensitive data in the browser).

## R7 Sensitive data
Decision: no `console.*` anywhere in the feature (a test asserts it); the key of the dedupe is a hash; the confirm dialog shows only the last four digits (`account-mask.ts`); the mock never echoes numbers; no storage, cookie or URL.

## R8 Session hand-over
Decision: like 023: the action answers `unauthenticated` without clearing cookies; the client navigates to `/api/auth/expired?returnUrl=<path>`; a call that throws is checked against `/api/auth/session` (guest -> same hand-over, else the generic toast). `lib/session-handoff.ts` (client-safe) holds `expiryHref()` and `sessionEnded()`.

## R9 `RECOVER_API_MODE`
Decision: `mode.ts` `isLiveRecoverApi()`: `live` only with `AUTH_API_MODE=live` (one warning otherwise), same as profile/recharge. Constitution env table row, `env.example` comment.

## R10 Mock backend
Decision: `mockRecoverBalance(token, body)`: unknown token 403; account number `1111111111` -> 400 `{account_number: ["El número de cuenta no es válido."]}`; `9999999999` -> 500; amount above the remaining balance (`floor(mockBalance(token).available)` minus the accepted total of that token) -> 401 `{message: "Saldo insuficiente para procesar la devolución."}`; otherwise records the request (amount only, never the numbers) and answers 200. State on `globalThis`, per token, `resetMockRecoveries()`.

## R11 Field UI
Decision: reuse `OutlinedInput`/`OutlinedSelect`/`OutlinedField` (Material look); extend `OutlinedField` with `hintClassName` and `OutlinedSelect` with `hint`/`hintClassName` for the left-aligned bank hint (`#212322` on white) — additive, existing callers unchanged. Currency radios: own `CurrencyRadios` (native radios in a `radiogroup`, 16px 20px padding, 40px gap when two). Amount: controlled masked text input (`USD 1,234`, `inputMode="numeric"`, placeholder `USD`). Toasts: `sonner`; success/confirm: `Dialog` with `disablePointerDismissal` (as the 023 confirm dialog). Focus of the first invalid field: `shared/lib/focus-first-invalid`.

## R12 Layout numbers (legacy SCSS, map §2)
Section padding 32 (80 from 992px); wrapper max 660; h1 28/128.5% (45/52 from 992px); subtitle 14/142% (150% from 992px); divider 24 (48) margins; steps-form title 18/133% (28/128.5% from 992px), subtitle 12/133% justified (14/142%); two columns from 768px (gap 16, 24 from 992px); radio row from 768px `flex gap-6 items-center`, select max 50%; button right-aligned below 992px, top padding 0 (16 from 992px).
