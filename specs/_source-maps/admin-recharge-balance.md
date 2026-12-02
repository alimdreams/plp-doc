# Source map — legacy Angular "Recargar saldo" (`/admin/recargar-saldo`)

> Purpose: self-contained reference for writing speckit spec 023 (`023-admin-recargar-saldo`).
> Written 2026-09-26. Legacy repo: `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend` (paths relative to `src/`).
> Production survey: GET only. Guest GET of `https://www.pasalaposta.com/admin/recargar-saldo` (200, SPA shell) and a GET of the public Niubiz `checkout.js` (37 KB, obfuscated; read only to confirm the DOM hooks `start-js-btn modal-opener` and the posted fields `transactionToken` / `customerEmail`). Nothing was submitted, no login, no credentials, no payment. The authenticated pages and the real payloads of the three payment endpoints could not be observed: everything authenticated below comes from the legacy source and is flagged in §8.
> Path aliases in the legacy repo: `@app/*` = `src/app/main/core/*`, `@core/*` = `src/@core/*`.
> Companion maps: `admin-profile.md` (admin shell, guard, session handling: reused), `admin-status-account.md` (links here from its note and menu).

---

## 0. TL;DR

- One **4-step flow** owned by one lazy module (`up-balance/index.module.ts`), under `admin/recargar-saldo` with `AuthGuard`: **form** (`''`) → **checkout** (`checkout?id&session&total`) → **thank** (`gracias/:id`) or **error** (`error/:id`). All four belong to this feature; there are no aliases and no `**` child (an unknown child falls to the app-level wildcard).
- Form: a notice modal (fee surcharge image), then 12 fixed USD packages (single choice), "Total: USD n" + "Continuar" → confirm dialog → `POST /billing/payment/` `{amount}` → full-page redirect to checkout.
- Checkout: injects Niubiz (Visanet) `checkout.js` with the order's `sessiontoken`, `purchasenumber`, `amount`, into `<form id="formScript" action="{api}/billing/payment/{id}/process/" method="post">`, auto-clicks the SDK's button after 3.5 s. The card is typed in the gateway's own modal/iframe; the browser then **form-POSTs to the backend**, which authorises and redirects the browser to the thank or error page.
- Thank/error: standalone pages (no toolbar/footer): logo + "Visítanos" socials, and a card with the order data read from `GET /billing/payment/{id}/status/`.
- The **amounts include a 3.8 % bank fee** (the notice image says so): USD 100 → 104. The 12 packages are 52, 104, 208, 311, 415, 519, 623, 727, 830, 934, 1038, 2076 and the value sent is the amount the user pays.
- The legacy has **no pending state**, no server-side amount rule visible, no idempotency, no return-URL validation, and puts the gateway session token and total in the checkout URL. See §8 for the risks and the decisions taken in spec 023.

---

## 1. Routing, guard, SEO, shell

`admin/admin.module.ts`: `recargar-saldo` → lazy `up-balance/index.module`, `canActivate: [AuthGuard]`, `data.title = 'Recargar saldo | Pasa La Posta'`, `data.description = 'Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.'` (the site default; the title is also the one `recuperar-saldo` reuses, a legacy copy-paste).

`up-balance/index.module.ts` routes (all with the empty `UpBalanceService` resolver):

| Legacy path (under `/admin/recargar-saldo`) | Component | New route (plp-fend) |
|---|---|---|
| `` | `AdminUpBalanceComponent` (+ `AdminUpBalanceFormComponent`) | `/admin/recargar-saldo` in `app/(admin)/` |
| `checkout?id=&session=&total=` | `AdminUpBalanceCheckoutComponent` | `/admin/recargar-saldo/checkout?id=` in `app/(admin)/` (session/total not in the URL, see §8 R2) |
| `gracias/:id` | `UpBalanceThankComponent` | `/admin/recargar-saldo/gracias/[id]` in `app/(standalone)/` |
| `error/:id` | `UpBalanceErrorComponent` | `/admin/recargar-saldo/error/[id]` in `app/(standalone)/` |

Entry points already in plp-fend: header user menu "Recargar saldo" (`features/layout/constants.ts` `USER_MENU`, desktop and mobile), the balance tooltip "Recarga aquí." (`BALANCE_TOOLTIP`), the auctions no-credit dialog "Ir a recargar saldo." (`RECHARGE_PATH` in `features/auctions/constants.ts`), the account-statement note (`RECHARGE_PATH` in `features/account-statement/constants.ts`), the FAQ, the live-room notice. All point to `/admin/recargar-saldo` (verified by existing unit and e2e tests).

Guard: `AuthGuard` (same broken guest redirect as `admin-profile.md` §1; plp-fend sends guests to `/auth/login?returnUrl=`, `proxy.ts` already matches `/admin/:path*`). The thank/error pages are reached by a **top-level redirect from the API domain** after the gateway: the session cookie travels (`SameSite=Lax`), so the guard passes and the status call carries the Bearer token.

Shell: form and checkout = `<app-toolbar>` + (form only) `<app-banner-cta type="community">` + `<app-footer>` + `<app-menu-mobile>` (checkout has no banner). Thank and error have **no toolbar/footer**: their own `.billing-visa` chrome (logo and "Visítanos" + social icons on a 383px lime band). In plp-fend: `(admin)` layout for the first two, `(standalone)` group (`StandaloneHeader` + `SocialNetworks`) for the last two. Toolbar `getCredit()` (hides something on this route) is defined but **never used** in the template: dead code.

SEO: no route-level SEO beyond title/description. The pages are private: `noindex, nofollow`, no canonical, no Open Graph (constitution, 021).

---

## 2. Page 1 — form (`/admin/recargar-saldo`)

### 2.1 Notice modal (`AppAdsDialogComponent`, opened in `ngOnInit`)

- `MatDialog.open(AppAdsDialogComponent, { disableClose: true, width: '580px' })`: **Esc and backdrop do not close it**, only the round "X" (`.button-ads-close`: 40px circle, white 90 %, shadow `0 2px 8px rgba(0,0,0,.25)`, absolute right 8 / top 8, z 1; 32px below `lg`). Content: `<figure><img src="/assets/images/add.jpeg">` (1080×1350 JPEG, `width 100%`, `max-height 90vh`, `object-fit: contain`). Container padding 0 (global override). Shown on **every visit** (no storage).
- The image is a legal notice ("¡Aviso!"): 3.8 % surcharge on card payments via Niubiz, "esta información se comunica ... en cumplimiento del artículo 7 de la Ley 29571 (Indecopi)", the package table (USD 100 → 104 ... 2,000 → 2,070) and "Opciones de pago sin comisión" (BCP window/app/web, send the receipt by WhatsApp 969 606 368 | 986 692 302). Migrated as the same image with an accessible name.

### 2.2 Page (`section.section-balance`, `%section__wrapper`)

```
app-toolbar
section.section-balance         padding 32 top/bottom (45 from 992px), page container
└─ __wrapper                     max-width 888, margin-inline auto
   ├─ __header (text-align center)
   │   ├─ h1  "Recargar saldo"     headline-medium 28px/128.5%/-0.25px/500; from 992px display-medium 45px/52px/500
   │   └─ __info (padding-top 8)
   │       ├─ p  "Elige el monto de garantía que deseas recargar con tu tarjeta."   body-medium 14px/142% #545c75; body-large 14/150 from 992px
   │       └─ a.btn-primary-small.rounded-full  (margin-top 16, new tab)  href https://www.youtube.com/watch?v=G61ejOfDRhc
   │             play-circle icon 24 (white) + "Video de como recargar saldo" (sic)
   ├─ .horizontal-divider (1px #ecedf2) margin 24 top/bottom (48 from 992px)
   └─ __content → app-admin-up-balance-form
app-banner-cta type=community
```

### 2.3 Form (`app-admin-up-balance-form`)

- `.registration-form` `position: relative`; while `loading` a mask (`rgba(255,255,255,.8)`, radius 5, z 201, centered 50×50 spinner stroke `#2556f0`) covers the packages (not the action bar).
- `.card-list`: flex wrap; item padding 7.5; **1 column** (100 %), **2 columns** from 576px (`sm`), **3 columns** from 992px (`lg`) (33.33 %).
- Each package `div.card__visa` (`cursor: pointer`, click selects): `display flex; align-items center; background white; border 2px solid rgba(37,86,240,.25); radius 8; box-shadow 0 3px 6px #0000000f, 0 3px 6px #0000001a`. `.active` → border `#2556f0`. Left block 70×70, background `#2556f0`, radius `8 0 0 8`, a 5px lime (`#e1fe2f`) strip on its left edge (radius `8 0 0 8`), money-bag SVG (48.75×64 viewBox, rendered 30px wide, fill lime). Right: centered `USD {value}` **25px / 700**.
- Packages (`components/form/data.ts`): **52, 104, 208, 311, 415, 519, 623, 727, 830, 934, 1038, 2076** (ids 1..12). **Single selection**: `add(item)` clears every `status` then selects; there is no way to unselect.
- Note (`.registration-form__note`): centered, `#2556f0`, weight 500: `Los valores de recarga de garantía incluyen el 3.8% de` `<br>` `gastos bancarios por pago con tarjeta de crédito o débito.`
- Action bar (`.actions-buttons`, flex, align center, justify **flex-end**; padding none): `Total: USD {n | number}` (35px / 700, margin-right 15; 25px below 576px) + `button.btn-primary.rounded-full` (padding-inline **50px**) with a check icon (24, `#5f6368` fill but the global `.btn-primary path` sets white) and `Continuar`. `disabled` while `total <= 0` or `loading`. `n | number` = Angular default `1.0-3` with `es-PE`: `1,038` / `0`. **Below 576px the bar is `position: fixed; left/right 0; bottom -2px; z 201; padding 10px 5px; justify space-between; background #f6f7f9; box-shadow 0 -3px 6px #00000026`** and the button gets a 1px black border (none when disabled).
- `_valueInput` is always 0 (dead free-amount input, its `mat-form-field` styles remain): the total is exactly the selected package.

### 2.4 Confirm dialog and submit

`save()` (only when total > 0): `MatDialog.open(AppConfirmDialogComponent, { disableClose: true, width: '375px' })` with `description = "<strong>USD {total} </strong>  Es el monto a recargar. <br> ¿Estás seguro de continuar?"` (innerHTML). Dialog: padding 10; title "Mensaje" (headline-medium, `h1.title`), a 30×5 line `#3773fa` (mt 8, mb 16), description centered, secondary colour, `strong` 30px block mb 10; buttons full width: `Aceptar` (`btn-primary rounded-full`) and `Cancelar` (`btn-secondary rounded-full`), 16px apart. Cancelar (or falsy result) does nothing.

On Aceptar and `!loading`: `loading = true` → `POST /billing/payment/` `{ amount: total }` → `{ id, session, total }` → `window.location.href = /admin/recargar-saldo/checkout?id=..&session=..&total=..` (a **full page load**). Failure: `loading = false; alert('Error al procesar pago')`. The only anti-double-submit is the `loading` flag.

---

## 3. Page 2 — checkout (`/admin/recargar-saldo/checkout`)

- `ngAfterContentInit` reads the query. **Empty query → `window.location.href = '/admin/recargar-saldo'`**. Otherwise `urlPost = api + /billing/payment/{id}/process/`, then `loadScript`.
- `loadScript(id, session, amount)`: creates `<script src=environment.urlVisanet async charset=utf-8>` with attributes `data-merchantlogo="https://www.pasalaposta.com/assets/images/logo-visa.png"`, `data-sessiontoken={session}`, `data-channel="web"`, `data-merchantid={environment.merchantId}`, `data-purchasenumber={id}`, `data-amount={total}`, `data-expirationminutes="20"`, `data-timeouturl="/"`, appended into `<form id="formScript" method="post" [action]=urlPost>`. On `load`, after **3500 ms**, `document.querySelector('.start-js-btn.modal-opener')?.click()` opens the gateway modal.
- Environments: qa/dev `merchantId 456879853`, SDK `https://static-content-qas.vnforapps.com/v2/js/checkout.js?qa=true`; **prod `merchantId 650186432`, SDK `https://static-content.vnforapps.com/v2/js/checkout.js`**. (The merchant id is public: it ships in the browser bundle and in the `data-merchantid` attribute; it is not a secret. plp-fend `env.example` already lists `NEXT_PUBLIC_VISANET_MERCHANT_ID` / `NEXT_PUBLIC_VISANET_SCRIPT_URL` for it.)
- Page (`section.section-balance`, `%section__wrapper`, `min-height 80vh`, padding 40 (60 from 992px)):
  - `h1` "Completar proceso de recarga de saldo": centered, headline-large-m 32px/125%/500; display-medium 45/52 from 1200px (`xl`).
  - Content `padding-top: 50px`: `.terms` (flex center, mb 30): a **checked, disabled** checkbox + `He leído y acepto los` [`términos y condiciones` → `/terminos-y-condiciones`, underline, new tab] `.`
  - `form#formScript` (centered, mb 15) where the gateway button renders.
  - `.niubiz` (centered, padding 15 0): `strong` **`ACEPTAMOS TODAS LAS TARJETAS DE CRÉDITO`** (18px, block, `#f93232`, mb 15), `p` `Puedes pagar con total comodidad con las siguientes tarjetas de crédito/débito.` (mb 15), `img /assets/images/tarjetas-2.png` (514×150, width 350).
- No banner-cta; toolbar + footer + mobile menu.
- After the gateway modal the SDK posts the form (fields observed in the SDK bundle: `transactionToken`, `customerEmail`, plus the SDK's own) to `urlPost`; the response is a redirect to `/admin/recargar-saldo/gracias/{id}` or `/error/{id}` (the backend's choice; not visible from this repo).

---

## 4. Pages 3 and 4 — thank and error (`gracias/:id`, `error/:id`)

Shared chrome (`.billing-visa`, `_components.scss:927-1051`): full width; a 383px lime (`#e1fe2f`) band (`:before`, z 1); header (flex, space-between, padding `16px 16px 0`, `70px` inline from 992px): logo (`custom:plp-primary-logo`, 74px; 110px from 992px) linking `/`, and "Visítanos" + social icons (secondary colour). Content `padding 16`: `.box` white, radius 8, `box-shadow 0 3px 12px rgba(0,0,0,.05)`, `margin 15px auto`, width 100 % (572px from 768px), z 101; `.box__content` padding 24 (34 84 from 768px):

- `.title` h2 (31px / 500 / `#212322`, mb 15): **"Transacción exitosa"** / **"Transacción fallida"**.
- `.subtitle` p (line-height 22, mb 15): success `¡Enhorabuena! Ya puedes verificar tu saldo y participar en nuestras subastas.`; error `No hemos podido procesar tu pago por las siguientes razones:`.
- Rows `.item` (margin 10 0) → `.item-main` (padding 10 15, radius 5, `1px dashed #b4b5b5`), `p` 16px with `strong` (UPPERCASE, `#212121`) label:
  `Número del pedido:` / `Fecha:` / `Email:` / `Monto:` / `Tarjeta:` / `Moneda:` and, **error only**, `Motivo:`.
- `.link` centered: `a.btn-primary-yellow.rounded-full` "Regresar" → `/admin/recargar-saldo`.
- While loading: skeletons (title 266×40 r10; 3 lines 10px; 6 bars 35px r5). A failed status call is never handled (the skeleton stays forever).

Data (`GET /billing/payment/{id}/status/`, **different shapes read by the two components**):

| Field | Success (`thank`) | Error (`error`) |
|---|---|---|
| Order number | `operation.id` | `id` |
| Date | `created_at` (printed as received) | `created_at` |
| Email | `email` | `email` |
| Amount | `operation.amount` (as received) | `amount` (as received) |
| Card | `transactional.dataMap.CARD` | `transactional.data.CARD` |
| Currency | `transactional.order.currency` | literal `USD` |
| Reason | — | `error` |

`getDate()` (`moment(d, 'dd/mm/yyyy')`) exists in both and is **never used**. Nothing decides which of the two pages a given `:id` belongs to: the URL chosen by the backend redirect is trusted as is.

---

## 5. Data layer

Base `environment.api` (prod `https://api.pasalaposta.com/api`). Bearer token by interceptor (403 → logout, modelled in `core/auth`).

| Call | Verb / URL | Body / response (legacy usage) |
|---|---|---|
| `UpBalanceService.createOrder(data)` | `POST /billing/payment/` | body `{ amount: number }`; response `{ id, session, total }` (`id` = purchase number, `session` = Niubiz session token, `total` = the amount the gateway charges) |
| `urlForm(id)` | `POST /billing/payment/{id}/process/` | **not called by the SPA**: it is the `action` of the browser form the gateway SDK submits (no Bearer header possible on a form post; the backend must authorise by `id` + `transactionToken`). Response: a redirect to the thank/error page |
| `status(id)` | `GET /billing/payment/{id}/status/` | see §4 |

Public, unauthenticated GETs of 2026-09-26: only the page shell (SPA). The three endpoints are authenticated; not probed.

Local persistence: none. The order data travels in the checkout URL query (`id`, `session`, `total`).

---

## 6. Formats and copy

- Currency: literal `USD ` prefix, never a symbol. `n | number` (es-PE): `1,038` (thousands `,`); the package cards print the raw integer (`USD 1038`, no separator: `{{ item.value }}`), the total uses the pipe (`USD 1,038`).
- Thank/error `Monto` and `Fecha` are printed exactly as received; `Tarjeta` is the gateway's masked card.
- Every string in §2-§4 is Spanish and verbatim (including "Video de como recargar saldo" without accent, "Regresar", the confirm text with its double space).

---

## 7. States

| State | Legacy | Notes |
|---|---|---|
| No selection | "Continuar" disabled, `Total: USD 0` | |
| Selected | one card highlighted, total updates | |
| Confirm open | dialog | `disableClose` |
| Creating order | mask + spinner, button disabled | |
| Order failed | `alert('Error al procesar pago')` | native alert |
| Checkout without query | full redirect to the form | |
| Gateway loading / open / closed by the user / timed out (`timeouturl "/"`) | SDK-owned | closing the modal leaves the visitor on the checkout page with the SDK's button |
| Paid | thank page | |
| Refused / errored | error page with `Motivo` | |
| Pending (the gateway answered "in process") | **not modelled** | unknown |
| Status call failed | skeleton forever | |

---

## 8. Unknowns and risks (flagged for the spec)

1. **Payload shapes unverified.** The three payment endpoints are authenticated and could not be observed; shapes come from the legacy TypeScript. The migration parses leniently and shows `--` for missing fields.
2. **R1 — gateway session token and total in the URL.** The legacy redirect puts `session` and `total` in the checkout query (history, logs, Referer). plp-fend keeps `id` only in the URL and hands `session`/`total` to the checkout through a short-lived (20 min = the SDK expiry) httpOnly cookie set by the Server Action that created the order.
3. **R2 — query parameters are not trusted.** The legacy trusts `id`, `session` and `total` from the URL: a visitor can alter the amount shown to the gateway. plp-fend validates the id shape, matches it against the cookie the server wrote and refuses anything else.
4. **R3 — amount authority.** No client or server rule beyond the UI list in the legacy. plp-fend validates the amount server-side against the 12 packages (integer, USD, min 52, max 2076) and refuses an order whose returned `total` differs from the confirmed amount (never charge a different amount than the one the user confirmed). If the real backend legitimately adds fees to `total`, this check will reject: to be observed in live; documented decision.
5. **R4 — double submit.** Only the `loading` flag. plp-fend adds a disabled button, a server-side in-flight lock per session token and the confirm step; gateway sessions are single-use, so a repeated checkout cannot charge twice.
6. **R5 — the process form posts cross-site to the API.** The backend endpoint is the only thing standing between a form post and an order; its authorisation and its redirect targets are backend concerns and not visible here. The redirect target host must be the new site's origin after cut-over (backend configuration; **blocker-level dependency** for live).
7. **R6 — return pages trust the URL.** plp-fend validates `:id`, asks the API for the real status, and redirects to the page that matches the outcome (a "success" URL for a failed payment shows the error page and vice versa); an unreadable status shows an error state, never a success.
8. **R7 — card data.** The card is typed only inside the gateway's modal/iframe; plp-fend never renders card inputs, never posts card data and never logs tokens or cards. The masked `CARD` is shown; a value that looks like a full PAN is masked defensively.
9. **R8 — gateway script.** `checkout.js` is a third-party script executed in the page; the SDK URL and merchant id come from server-only configuration (allow-listed to `https` + `*.vnforapps.com`), never from the URL. No CSP is configured in the app today.
10. **R9 — pending outcome.** The legacy has none; the mock simulates one. plp-fend shows a neutral "processing" card (no credit claim) with a refresh action.
11. **R10 — legacy asset URL.** `data-merchantlogo` points to `www.pasalaposta.com/assets/images/logo-visa.png`, which will not exist after the cut-over: plp-fend serves its own copy (`/images/recharge/logo-visa.png`, absolute through `SITE_URL`).
12. **R11 — revisiting the checkout.** Within 20 minutes of creating an order the checkout can be reopened (cookie); the gateway rejects a reused session. Not solvable from the front without a status endpoint contract for unpaid orders.
13. **Toolbar/`getCredit`**, the `_valueInput`/free-amount input and its SCSS, `getDate`, `TRANSACTION_DATE`, `unsubscribeAll` in the four components: dead code, not migrated.

---

## 9. Parity measurements (plp-fend, mock, 2026-09-26)

The authenticated legacy pages could not be seen (no credentials, no payment), so the migration was measured against the legacy SCSS numbers of §2-§4 with a Playwright script (mock session cookie, viewports 1440/1024/768/375). The production guest shell of `/admin/recargar-saldo` is the SPA shell that ends on the home page (legacy guard bug, `admin-profile.md` §1): nothing to compare there.

| Item (legacy SCSS) | 1440 | 1024 | 768 | 375 |
|---|---|---|---|---|
| Form wrapper width (max 888, page container 48/48/24/16 padding) | 888 | 888 | 720 | 343 |
| `h1` size / line-height (28/128.5% below 992, 45/52 from 992) | 45/52 | 45/52 | 28/35.84 | 28/35.84 |
| Package columns (1 / 2 from 576 / 3 from 992) and card width (item padding 7.5) | 3 x 281 | 3 x 281 | 2 x 345 | 1 x 328 |
| Package card height (70px block + 2 x 2px border) | 74 | 74 | 74 | 74 |
| Total bar | static, right-aligned, 35px | same | same | `position: fixed`, `#f6f7f9`, 25px, bottom -2px |
| Checkout `h1` (32/40 below 1200, 45/52 from 1200) | 45/52 | 32/40 | 32/40 | 32/40 |
| Accepted-cards image (350px) | 350 | 350 | 350 | 343 (container width; the legacy overflows) |
| Result lime band (383px) and box (572px from 768) | 383 / 572 | 383 / 572 | 383 / 572 | 383 / 343 |
| Result `h2` (31px / 500 / `#212322`), row height (16px text + 2 x 10 padding + border) | ok / 44 | ok / 44 | ok / 44 | ok / 44 |
| Horizontal scroll | none | none | none | none |

Differences that remain by design: the packages are `radio` buttons (the legacy were clickable divs); the order failure is inline text instead of `alert()`; the pending state exists; the checkout URL carries only `id`; the standalone header is the shared `StandaloneHeader` (15px / 1200px paddings of 002-013 instead of the legacy 16px / 992px).

Lighthouse mobile (authenticated mock cookie, `.lighthouse/recargar-saldo.json`): performance 80 (the lab LCP of 5.4 s is the notice image under simulated throttling; this sandbox reports the same inflated lab LCP for `/admin/perfil` and the statement, with an observed LCP of a few hundred ms), accessibility 100, best practices 100, SEO 58 (only `is-crawlable`, by design: `noindex`, and `link-text` of the shared community banner's "Click aquí").

## 10. What could not be observed (declared limits)

- Authenticated payloads of the three payment endpoints, the process endpoint's redirect target and its authorisation; the real gateway modal; whether `total` equals the requested amount in the real API. All modelled from the legacy code and read leniently (spec Assumptions).
- The hand-offs (`USER_MENU`, balance tooltip, no-credit dialog, statement note, FAQ) were verified by their existing unit tests plus the new e2e (menu item and tooltip link land on the form).
