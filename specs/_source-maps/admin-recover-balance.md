# Source map — legacy Angular "Recuperar saldo" (`/admin/recuperar-saldo`)

> Purpose: self-contained reference for writing speckit spec 024 (`024-admin-recuperar-saldo`).
> Written 2026-09-26. Legacy repo: `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend` (paths relative to `src/`).
> Production survey: GET only. Guest GET of `https://www.pasalaposta.com/admin/recuperar-saldo` (200, SPA shell) and an unauthenticated GET of `https://api.pasalaposta.com/api/recover-balance/` (403 `{"detail":"Las credenciales de autenticación no se proveyeron."}`: the endpoint exists and needs a session). Nothing was submitted, no login, no credentials, no refund or withdrawal was requested. The authenticated page and the real payload of the endpoint could not be observed: everything authenticated below comes from the legacy source and is flagged in §9.
> Path aliases in the legacy repo: `@app/*` = `src/app/main/core/*`, `@core/*` = `src/@core/*`.
> Companion maps: `admin-profile.md` (admin shell, guard, session handling: reused), `admin-recharge-balance.md` (sister money flow, conventions), `admin-status-account.md`.

---

## 0. TL;DR

- One page, one form, no steps: `admin/recuperar-saldo` (lazy `recover-balance/index.module.ts`, `AuthGuard`). The user asks for a **refund of guarantee balance** ("devolución de garantía") to a bank account: account type, currency, bank, account number, CCI and the amount in USD.
- Shell: public toolbar + page + community banner + footer + mobile menu (same as the profile). No standalone chrome, no result page: feedback is a confirm dialog before and an alert dialog after (success) or a snackbar (error).
- Submit: `POST {api}/recover-balance/` with `{ account_type, currency, bank (name), account_number, cci, amount (digit string) }`. Nothing else: no resolver data, no GET.
- Validations: only `required` on all six fields. **No format, length, range, balance or ownership check in the client.** The legacy trusts the backend for everything (see §9).
- Legacy quirks that matter: the Soles radio exists only for BCP (bank id 1); the amount mask is USD whole dollars (10 digits max); the 401 status is used by the backend for business errors (its `message` is shown), 403 is the interceptor's logout; the title of the route is a copy-paste ("Recargar saldo | Pasa La Posta").
- The legacy has **no idempotency, no double-submit guard beyond a `loading` flag**, no balance pre-check, and the copy "Tu datos fueron enviados exitosamente" (sic).

---

## 1. Routing, guard, SEO, shell

`main/modules/admin/admin.module.ts`: path `recuperar-saldo` -> lazy `./recover-balance/index.module`, `canActivate: [AuthGuard]`, `data.title = 'Recargar saldo | Pasa La Posta'` (**copy-paste from `recargar-saldo`**, same as `admin-recharge-balance.md` §1), `data.description = 'Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.'`.

`recover-balance/index.module.ts`: a single route `''` -> `AdminRecoverBalanceComponent` with the empty `RecoveryBalanceService` resolver. No `**` child, no aliases, no redirects: an unknown child (`/admin/recuperar-saldo/x`) falls to the app-level wildcard (not a feature to migrate: plp-fend answers 404).

Guard: `AuthGuard` (same broken guest redirect as `admin-profile.md` §1; plp-fend sends guests to `/auth/login?returnUrl=`, `proxy.ts` already covers `/admin/:path*`). 403 -> logout by the HTTP interceptor (modelled in `core/auth`).

Shell (`index.component.html`): `<app-toolbar>` -> `section.section-balance` -> `<app-banner-cta type="community">` -> `<app-footer>` -> `<app-menu-mobile>`. plp-fend: `(admin)` layout (header, footer, WhatsApp widget) + `BannerCta variant="community"`.

Entry points in plp-fend (verified): only the header user menu item "Recuperar saldo" -> `/admin/recuperar-saldo` (`features/layout/constants.ts` `USER_MENU`, the account dropdown at every width: the legacy mobile menu has no account links; unit test `user-menu.test.tsx`, e2e in `e2e/recuperar-saldo.spec.ts`). The legacy statement page (`status-account`) has **no** link to this page; the FAQ (`main/modules/front/faq/data.ts`) only names the option in its text ("Recuperar Saldo" button inside the statement: text, not a link, and the button does not exist in the legacy statement). Nothing else in the legacy links here, so there is no other hand-off to redirect.

SEO: private page: `noindex, nofollow`, no canonical, no Open Graph (constitution, 021). Title: the legacy one is a copy-paste; plp-fend uses `Recuperar saldo | Pasa La Posta` (a deliberate correction, spec 024 Clarifications) with the site's default description.

---

## 2. Page structure and copy (Spanish, verbatim)

```
section.section-balance         %section__wrapper, padding 32 top/bottom (80 from 992px)
└─ __wrapper                     max-width 660, margin-inline auto
   ├─ __header (text-align center)
   │   ├─ h1  "Recupera tu saldo"     headline-medium 28px/128.5%/-0.25px/500; from 992px display-medium 45px/52px
   │   └─ p   "Consulta y restaura el saldo pendiente de manera rápida."   padding-top 8, body-medium 14px/142% #545c75; body-large from 992px
   ├─ .horizontal-divider (1px #ecedf2) margin 24 top/bottom (48 from 992px)
   └─ __content -> app-admin-recover-balance-form
```

Form (`components/form`), a `.steps-form` block (global styles: header padding-bottom 24; title `headline-small-m` 18px/133% 500, `headline-medium` 28px/128.5% from 992px; subtitle `body-small` 12px `#545c75` justified, `body-medium` 14px/142% from 992px):

- `h2` **"Registrar Operación"**
- subtitle: **"Para solicitar devolución de garantía, el titular de la cuenta de la entidad bancaria debe coincidir con el nombre o razón social del usuario inscrito en Pasa La Posta."**

Fields, in DOM order (Angular Material outline fields, same look as the profile fields already in `shared/components/fields`):

| Row | Left | Right |
|---|---|---|
| 1 (from 768px a flex row, gap 24, `align-items: center`; each mat-form-field `max-width: 50%`; stacked below) | **Tipo de cuenta** (`account_type`, select: `Ahorros`, `Cuenta Corriente`) | radio group `currency`: **USD (Dólares)** (value `Dólares`) and, only for BCP, **S/. (Soles)** (value `Soles`); group padding `16px 20px`, margin-bottom 24 (20 from 768px); with two options the second has `margin-left: 40` |
| 2 (single) | **Banco** (`bank`, select of 10 banks, hint under it) | — |
| 3 (2 columns from 768px, gap 16/24) | **Nro de cuenta del banco** (`account_number`, text) | **Nro de cuenta interbancaria (CCI)** (`cci`, text) |
| 4 (single) | **Importe en USD** (`amount`, text, USD currency mask, placeholder `USD`) | — |

Banks (`banks[]`, fixed in the component; `id` is only used for the hint and the Soles rule, the **name** is what is sent):
1 Banco de Crédito del Perú · 2 Banco Interamericano de Finanzas · 3 Banco Financiero · 4 BBVA Continental · 5 Interbank · 6 Mi Banco · 7 Scotiabank Perú · 8 Banco de la Nación · 9 Caja municipal de Arequipa · 10 Caja municipal de Huancayo.

Bank hint (`mat-hint.bank-hint`, left-aligned, colour `--txt-primary`, background `--bg-primary`): id 1 -> **"Cuentas en dólares y soles"**; no bank chosen -> empty; any other -> **"Solo cuentas en dólares"**.

Footer: one pill button `btn-primary rounded-full`; label **"Guardar cambios"**, **"Procesando..."** while sending. It is **never disabled** by validity (the form is invalid -> the submit handler returns silently and `ngxScrollToFirstInvalid` scrolls to the first invalid field, which Material marks red once touched). Footer padding-top 0 (16 from 992px); below 992px the button is pushed right (`margin-left: auto`).

While `loading` a mask covers the fields: `.mask-loader` (white 80 %, spinner, text **"Procesando..."**).

Dead / unused: `info`, `hideSoles` initial value semantics (see §3), `alertDialogRef` typing, `unsubscribeAll`, the dialog width `375px` (kept: dialog width).

---

## 3. Behaviour

### 3.1 Defaults and reactions

- Form defaults: `account_type ''`, `currency 'Dólares'`, `bank ''`, `account_number ''`, `cci ''`, `amount ''`.
- `hideSoles` starts `false`, but the first `bank` change sets it: **bank id 1 -> Soles radio visible; any other or empty -> hidden and `currency` forced to `'Dólares'`**. Before any bank is chosen the Soles radio is visible (legacy quirk; plp-fend hides it until BCP is chosen: safest, see spec Clarifications).
- The amount label is always **USD**, even when the account currency is Soles (the legacy never converts): the amount is USD by contract, the currency radio describes the destination account.

### 3.2 Amount mask (`CurrencyMaskDirective`, `[formControlName][appCurrencyMask]`)

On every model change: keep digits only, thousands separators `,` (`1,234` ... `1,234,567,890`), truncated to **10 digits**, view value `'USD ' + digits`. Whole dollars only: **no decimals, no cents** (a `.` is stripped). Backspace with <= 6 digits drops one digit itself (quirk).

`AppUtils.toNumber(v)` (used on submit): keeps the characters for which `!isNaN(c)` (digits and the space), joins and trims -> a **digit string**, e.g. `"USD 1,234"` -> `"1234"`. Sent as a **string**. `USD 0` -> `"0"` (passes `required`).

### 3.3 Submit (`handleFormSubmit`)

1. `form.invalid` -> return (nothing shown but Material's red state).
2. Confirm dialog: `MatDialog.open(AppConfirmDialogComponent, { disableClose: true, width: '375px' })`, `description = '¿Está seguro de enviar la información?'` (title **"Mensaje"**, 30x5 line `#3773fa`, buttons **"Aceptar"** primary / **"Cancelar"** secondary, both `w-100`, `disableClose`: Esc and backdrop do nothing). `Cancelar` -> nothing.
3. On Aceptar, if valid and `!loading`: `loading = true`, button "Procesando...", `data = form.getRawValue()`, `data.amount = toNumber(data.amount)`, `POST /recover-balance/` with `{ ...data, bank: data.bank.name }` -> body:

```json
{ "account_type": "Ahorros", "currency": "Dólares", "bank": "Interbank",
  "account_number": "…", "cci": "…", "amount": "1234" }
```

4. Success (any 2xx): `loading = false`; `AppAlertDialogComponent` (`disableClose`, width 375, title **"Mensaje"**, only "Aceptar" because `hide = true`) with **"Tu datos fueron enviados exitosamente"** (sic). When closed: `form.reset()` (all fields empty; `currency` ends `'Dólares'` because the `bank` reset re-triggers the bank rule) and the button text stays **"Procesando..."** (legacy bug: it is only restored on error; plp-fend restores "Guardar cambios").
5. Error: `err.status === 401` -> snackbar with `AppUtils.showError(err.error)` = `err.error.message` (a business message from the backend, e.g. insufficient balance; `undefined` when absent); **any other status** -> snackbar **"Error al procesar datos"**. The snackbar (`AlertService.show(message, title = 'Error')`): top, 100000 ms, action button **"Error"**. Then `loading = false`, button "Guardar cambios". The 401/403 session ending is the interceptor's (403 -> logout).

### 3.4 What is not in the legacy

No pre-check of the available balance, no minimum or maximum, no format rule for account numbers or CCI, no confirmation of the bank data, no pending-request list, no email or reference shown after success, no protection against a second identical request after the first one finished.

---

## 4. Data layer

Base `environment.api` (prod `https://api.pasalaposta.com/api`), Bearer token by interceptor.

| Call | Verb / URL | Body / response |
|---|---|---|
| `RecoveryBalanceService.add(data)` | `POST /recover-balance/` | body §3.3; response ignored (any 2xx = success). Errors: 401 with `{message}` (business), 403 (token rejected: logout), other -> generic |
| `resolve()` | none | `Promise.all([])`: nothing is loaded |

Production probe (GET, unauthenticated): `403 {"detail":"Las credenciales de autenticación no se proveyeron."}`. Whether a GET listing exists for an authenticated user is unknown and not needed.

Local persistence: none.

---

## 5. Formats and copy

- Amount: `USD 1,234` in the field (thousands `,`), whole dollars, 10 digits max; sent as `"1234"`.
- Account type strings sent exactly as displayed (`Ahorros`, `Cuenta Corriente`); currency `Dólares` / `Soles`; bank sent as the **name**.
- All strings in §2-§3 are Spanish and verbatim (including "Tu datos fueron enviados exitosamente" and "Error al procesar datos").

---

## 6. States

| State | Legacy |
|---|---|
| Pristine | all empty, currency USD, hint empty, Soles radio visible (quirk) |
| Bank BCP | hint "Cuentas en dólares y soles", both radios |
| Other bank | hint "Solo cuentas en dólares", only USD, currency forced |
| Invalid submit | nothing happens; scroll to the first invalid field; fields red once touched |
| Confirm open | dialog, `disableClose` |
| Sending | mask + "Procesando..." |
| Success | alert dialog, then reset |
| Business error (401 `message`) | snackbar with the message |
| Other error | snackbar "Error al procesar datos" |
| Session rejected (403) | logout by the interceptor |

---

## 7. What wraps it

Toolbar with the user menu (already migrated), community banner, footer, mobile menu. No sidebar, no breadcrumb, no countdown.

---

## 8. Parity measurements (plp-fend, mock, 2026-09-26)

The authenticated legacy page could not be seen (no credentials, nothing may be submitted), so the migration was measured against the legacy SCSS numbers of §2 with a Playwright script (mock session cookie, viewports 1440/1024/768/375, `next start -p 3900`). The production guest shell of `/admin/recuperar-saldo` is the SPA shell that ends on the home page (legacy guard bug, `admin-profile.md` §1): nothing to compare there.

| Item (legacy SCSS) | 1440 | 1024 | 768 | 375 |
|---|---|---|---|---|
| Section padding (32, 80 from 992px) | 80 | 80 | 32 | 32 |
| Wrapper width (max 660, container padding 48/48/24/16) | 660 | 660 | 660 | 343 |
| `h1` size / line-height (28/128.5% below 992, 45/52 from 992) | 45/52 | 45/52 | 28/35.84 | 28/35.84 |
| Subtitle (14px, 142% below 992, 150% from 992) | 14/21 | 14/21 | 14/19.88 | 14/19.88 |
| Divider margins (24, 48 from 992px) | 48 | 48 | 24 | 24 |
| Form `h2` (18/133%, 28/128.5% from 992) | 28/35.84 | 28/35.84 | 18/23.94 | 18/23.94 |
| Type select (50 % of the row from 768, gap 24, radios on the same row) | 330, same row | 330, same row | 330, same row | 343, stacked |
| Radio group padding (16 20) | ok | ok | ok | ok |
| Account number / CCI (2 columns from 768, gap 16, 24 from 992) | 318 x 2 | 318 x 2 | 322 x 2 | 343, stacked |
| Button (45px, left from 992, right-aligned below) | left, 45 | left, 45 | right, 45 | right, 45 |
| Bank hint (left-aligned) | "Solo cuentas en dólares" | same | same | same |
| Horizontal scroll | none | none | none | none |

Lighthouse mobile (authenticated mock cookie, `.lighthouse/recuperar-saldo.json`): performance 83 (lab LCP 4.6 s under simulated throttling, CLS 0, TBT 90 ms), accessibility 100, best practices 100, SEO 58 (only `is-crawlable`, by design: `noindex`, and `link-text` of the shared community banner's "Click aquí").

---

## 9. Unknowns and risks (flagged for the spec; "safest option" decisions in spec 024 Clarifications)

1. **Payload unverified.** The endpoint is authenticated; the request body comes from the legacy TypeScript and the response and error shapes are modelled: any 2xx is success; a 4xx carries either `{message}` (business) or DRF `{field: [msg]}` (validation). Parsed leniently; unknown shapes -> the generic message.
2. **R1 — no server-side rules visible.** The legacy validates nothing but `required`. plp-fend validates on the server (the Server Action is a public POST endpoint): account type in the two values, currency in the two values (Soles only for BCP), bank one of the ten (the client sends the **id**; the server maps it to the name, so an arbitrary bank string never reaches the API), account number and CCI digits only (spaces and hyphens tolerated and removed) with length bounds (account 6-20, CCI exactly 20: Peruvian CCIs have 20 digits), amount an integer of USD from 1 to 9 999 999 999 (the mask's 10 digits). A value the real bank rules reject is the backend's business (error message shown).
3. **R2 — insufficient balance / limits.** The legacy has no pre-check; the backend answers a business error (assumed 401 `{message}`, the legacy's `err.status === 401` branch). plp-fend adds a **server-side pre-check against the available balance** when it can be read (never blocks when it cannot: the backend stays the authority) and shows the backend `message` for a 401 that carries a string `message` and no `detail`; any other 401/403 is a rejected session. Ambiguity: a real 401 for an expired token with a `message` field would be shown as text and the session kept until the next call; the risk is accepted (the next request or the header check ends it).
3b. **R3 — double refund.** Only `loading` in the legacy. plp-fend: disabled button + `busy` ref + confirm step, a server-side in-flight lock per session and payload, and a 30-second **duplicate window**: an identical request (same account, amount and currency for the same session) that succeeded in the last 30 s answers success without calling the API again. Limitation: in-memory per server instance (best effort, documented), the backend remains the authority.
4. **R4 — sensitive data.** Account numbers, CCIs and tokens are never logged, never put in URLs, never stored (no `localStorage`, no cookie); the confirm dialog shows only the last four digits of the account; the mock never echoes account numbers. Errors returned by the API are shown as text only (length-capped), never as HTML (the legacy snackbar was Material text too).
5. **R5 — titular check.** The copy says the account holder must match the registered name; nothing in the form collects the holder or verifies it. It is a backend/back-office control (the request is a request, not a payout). Not solvable from the front.
6. **R6 — currency semantics.** The amount is always USD, the currency radio only says the destination account currency (Soles for BCP). The conversion (if any) is a backend matter; the copy is kept.
7. **R7 — legacy quirks fixed.** The mask strips a typed `.` so `12.50` was sent as `1250` (x100): plp-fend keeps the point visible (`USD 12.`) and ignores the cents. Button text stuck on "Procesando..." after success; Soles visible before a bank is chosen; a `0` amount passes `required`; `undefined` snackbar when a 401 has no `message`; route title copy-paste. Each is corrected in the safest direction and recorded in the spec Clarifications.
8. **R8 — snackbar 100 s.** The legacy error snackbar stays 100 s with an "Error" button; plp-fend uses the existing toast (dismissible) with the same text.
9. **R9 — 401 vs 403.** See R2; the mock reproduces both.
10. **Dead code**: `info`, unused imports/providers (`MatPaginator`, `MatTable`, `AppCountdown`, `MatRadio` only for the currency), `unsubscribeAll`. Not migrated.
