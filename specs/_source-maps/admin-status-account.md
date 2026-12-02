# Source map — legacy Angular "Mi estado de cuenta" (`/admin/estado-cuenta/listado`)

> Purpose: self-contained reference for writing speckit spec 022 (`022-admin-estado-cuenta-listado`).
> Written 2026-09-25. Legacy repo: `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend` (paths relative to `src/`).
> Production survey: GET only (`curl` against the API and one guest GET of the page); nothing submitted, no login, no credentials. The authenticated page and the real payloads of `GET /billing/operations/` and `GET /billing/balance/` (beyond the `available` field 014/015 already consume) could not be observed. Everything authenticated below comes from the legacy source and is flagged in §7.
> Path aliases in the legacy repo: `@app/*` = `src/app/main/core/*`, `@core/*` = `src/@core/*`.
> Companion maps: `admin-profile.md` (the admin shell, guard, session handling: reused as is), `auctions.md`, `vehicles-and-daily.md`.

---

## 0. TL;DR

- One page, no tabs: header ("Mi estado de cuenta" + subtitle), a toolbar with a **search box** and three **balance chips** (Saldo Contable / Disponible / Garantía), a **paginated table** (desktop, >= 992px) or a **card list with "Ver más"** (below 992px) of the account's operations, a "¿No tienes saldo disponible?" note with recharge instructions and a "Cómo recargar saldo" button, then the community banner and the footer. A red "Cuenta suspendida hasta el: ..." bar sits above the header when the account is sanctioned.
- Two endpoints, both under `environment.api` with the Bearer token: `GET /billing/balance/` and `GET /billing/operations/?page=N[&search=Q]` (DRF page-number pagination: `{count, next, results}`, page size 30 assumed by the client).
- **The "modal" of the task brief is dead code**: `list/components/modal` (`AdminStatusAccountDialogComponent`, a YouTube player dialog "Subastas" with the video `pp1m3fIf51s`) is declared in the module but is **never opened** by the list component. The only live "how to" affordance is the `<a target="_blank">` "Cómo recargar saldo" to a YouTube URL. There is also a commented-out "He realizado un depósito y mi saldo no se actualiza" form (`POST /refresh-balance/`), and `onSubmit`/`alert()` that only serve it: unreachable, not migrated.
- No sorting. Only filter: free-text `search` (debounced 500 ms). Pagination: desktop `mat-paginator` (30 per page); mobile append-only "Ver más" that follows the API's `next` URL.
- Guard: `AuthGuard` on `estado-cuenta` (same broken guest redirect as the profile, see `admin-profile.md` §1). Route: `admin/estado-cuenta` → child `listado`; child `**` → redirect `listado`. Title `Estado de cuenta | Pasa La Posta`, description = the site default.

---

## 1. Routing, guard, SEO, shell

`app/main/modules/admin/admin.module.ts`: `estado-cuenta` → lazy `status-account/index.module`, `canActivate: [AuthGuard]`, `data.title = 'Estado de cuenta | Pasa La Posta'`, `data.description = 'Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.'`.

`status-account/index.module.ts` routes: `listado` → `AdminStatusAccountListComponent` (resolver `AccountService`, which resolves nothing) and `'**'` → `redirectTo: 'listado'`. So `/admin/estado-cuenta` and any unknown child land on `/admin/estado-cuenta/listado`.

Entry point: the user dropdown item "Mis estado de cuenta" (sic) → `/admin/estado-cuenta/listado`, already in plp-fend `features/layout/constants.ts` `USER_MENU` (desktop and mobile). Other links from this page: `/admin/recargar-saldo` (unmigrated: link only), `https://www.viabcp.com/` and `https://www.youtube.com/watch?v=G61ejOfDRhc` (external, `target="_blank"`).

Shell: `<app-toolbar>` → (sanction bar) → `<section class="status-account">` → `<app-banner-cta type="community">` → `<app-footer>` → `<app-menu-mobile>`. Same as any admin page: plp-fend `(admin)` layout (SiteHeader/SiteFooter/WhatsappWidget) + `BannerCta variant="community"`. Guard, `/api/auth/expired`, `noindex` and `loading.tsx` conventions come from 021.

Production check (2026-09-25, GET): `https://www.pasalaposta.com/admin/estado-cuenta/listado` answers 200 with the SPA shell; as recorded in `admin-profile.md`, a guest ends on the home page (`/?return=...`): legacy bug, plp-fend sends guests to `/auth/login?returnUrl=`.

---

## 2. Page structure and copy (Spanish, verbatim)

```
(optional) section.notification-status   %section__wrapper; wrapper padding-top 40, flex center
└─ bar: bg #f93232, padding 12px 25px, radius 8, white, letter-spacing 1.1px, weight 500, inline-flex, icon(24) + p (margin-left 10)
     "Cuenta suspendida hasta el: {sanction_end}"          (only when balance.sanction_end is truthy)
section.status-account   %section__wrapper, min-height 70vh, display flex, padding 40 top / 32 bottom (80/80 from 992px)
└─ __wrapper  max-width 888, width 100%, margin-inline auto
   ├─ __header
   │   ├─ h1  "Mi estado de cuenta"        headline-medium: 28px / 128.5% / -0.25px / weight 500 (mb 8)
   │   └─ p   "Resumen claro de tus movimientos y saldo actual."   body-medium 14px/142%, #545c75
   └─ __content   padding-top 16 (32 from 992px)
       ├─ __header   flex column-reverse gap 16; from 992px row, space-between, align flex-end
       │   ├─ .search-table   (search input, see 2.1)
       │   └─ ul.summary      (3 chips, see 2.2)
       ├─ table (>= 992px)  OR  cards (< 992px)     (2.3 / 2.4)
       ├─ .horizontal-divider  (empty; display none below 992px; no styles: no visual effect)
       └─ .note   (2.5)
```

The section content is followed (outside the section) by the community banner (`BannerCta variant="community"`, 48px vertical padding from 992px, 24px below) and the footer.

### 2.1 Search (`.search-table`, global `_components.scss:631-676`)

- Width 100% below 992px, 312px from 992px; `position: relative; display: flex; align-items: center`.
- Magnifier SVG (22×23, stroke `#69738E`) absolutely positioned at `left: 15px`, z-index 1.
- `input[type=text].input`, placeholder `Buscar...` (colour `#767877`), 14px/142% Rubik, background `#f6f7f9`, no border, radius 60px, padding `15px 15px 15px 48px`, no outline.
- No label element (accessibility gap in the legacy: plp-fend adds an `aria-label`).
- Behaviour: `keyup` → value → `debounceTime(500)` → `distinctUntilChanged()` → `FILTERS.search = text; list()` (page 0 → API page 1). The **paginator is not reset** (its own `pageIndex` stays), so on desktop the range label and the loaded page can disagree after a search: legacy bug (spec decision: a new search always goes back to page 1). Blank text is not sent (`if (parm.search)`).
- `keyup` only: paste by mouse or a browser autofill without a key event does nothing (the spec uses `input` events).

### 2.2 Balance chips (`ul.status-account__content__header__summary`)

- Layout: `display flex; align-items center; flex-direction column; gap 8` (< 576px); row and gap 12 from 576px (`sm`). Each `li`: 100% width below 576px; `flex: 1 1 0` below 992px.
- Chip `div`: padding `8px 12px`, radius 8, text centered. `span` (label) 12px/133.33%, weight 400, white, padding-bottom 2. `strong` (value) 18px/133.33%, weight 600, white.
  1. **Saldo Contable** — background `#353845` (`--bg-black`), white text. Value `USD {balance.countable | number:'1.2-2'}`.
  2. **Saldo Disponible** — background `#e1fe2f` (`--bg-primary`), text `#23252e`. Value `USD {balance.available}`.
  3. **Saldo Garantía** — background white, `1px solid #d6d8e1`, text `#23252e`. Value `USD {balance.in_warranty}`.
- While the balance loads: a skeleton (`height 20px`, full width, margin-bottom 0) replaces each value. Initial `BALANCE` = `{available:0, countable:0, in_warranty:0, sanction_end:null}`.
- **A failed balance call is never handled** (`.then` only, no `.catch`): the skeleton stays forever. Spec decision: show `USD --`.
- Money format: Angular `number:'1.2-2'` with `LOCALE_ID = 'es-PE'` (`app.module.ts:52`, `registerLocaleData(es-PE)`): 2 decimals, `,` thousands, `.` decimal (`1,234.50`; verified `Intl.NumberFormat('es-PE')`). Currency shown as the literal prefix `USD ` (no symbol).

### 2.3 Table (desktop, `isDesktop` = viewport >= 992px, `CustomResponsiveService` `lg`)

`<mat-table>` inside `.ngx-table` (global `_components.scss:679-724`) with `.ngx-table__content { padding: 32px 0 40px }`.

| Column def | Header (verbatim) | Cell | Width |
|---|---|---|---|
| `number` | `N° de comprobante` | `element.number` | max 150px |
| `description` | `Descripción` | `[innerHTML]="element.description"` (HTML from the backend, sanitised by Angular) | flex (remaining) |
| `date` | `Fecha` | `element.date` (printed as received) | max 110px |
| `amount` | `Importe USD` | `USD {element.amount | number:'1.2-2'}` | max 180px |

- Header row: `min-height 40px`, radius 8, `margin-bottom 8px`, background `#2556f0`, overflow hidden; header cells white, 12px/133% Rubik, weight 400.
- Body rows: MDC row min-height 48, no border; background `#f6f7f9` (even) / white (odd, `:nth-child(odd)` counting the header row as child 1, so the first body row (child 2) is the neutral one); first body row radius `8 8 0 0`, last `0 0 8 8`; cells 12px/133% Rubik, `text-align: justify`, MDC padding `0 16px` (24px at the row's outer edges). Rows carry class `pointer` (cursor) but have **no click action**.
- No sorting (`matSort` absent), no selection, no row link, no PDF link (`invoice=false`).
- Below the table: the paginator, or while `FETCHING && dataSource.length === 0` a skeleton of 6 bars (`height 46px`, `margin-top 4px`, `margin-bottom 0`, full width).
- Empty result: the table shows only its header and the paginator; **no "no results" message** on desktop (legacy). Spec decision: show "No hay resultados".

### 2.4 Paginator (desktop)

`<mat-paginator [length]="resultsLength" [pageSize]="30" (page)="paginationChange($event)">`: Angular Material MDC defaults with **English** labels because no `MatPaginatorIntl` is provided: `Items per page: 30`, `1 – 30 of 120`, buttons "Previous page" / "Next page" (first/last hidden). Height 56, 12px text, right-aligned. `resultsLength` initial 30, then the response's `count`. Changing the page calls `list(pageIndex)` (API page = pageIndex + 1).

- Spec decision: Spanish copy for a Spanish site (`Elementos por página: 30`, `1 – 30 de 120`, "Página anterior", "Página siguiente"); same geometry.

### 2.5 Cards (below 992px)

`.ngx-cards__content { padding 16px 0 }`; `.card-list`: grid 1 column, gap 16; 2 columns from 768px (`md`).

- While `LOADING.TABLE.FETCHING`: a centred spinner (SVG 40px, stroke `#2556f0`) with `Procesando` (`.cards-loading` column, gap 8) replaces the list (a "Ver más" uses its own flag, `LOADING.TABLE.MORE`, see below).
- Each item = `app-billing-card [invoice]="false"` (`core/components/billing-card`): border `1px solid #ecedf2`, radius 8, padding 16.
  - Header (flex, space-between, padding-bottom 8, bottom border `1px solid #e8e8e8`): `Fecha de movimiento: <b>{item.date}</b>` (12px/133%, `#545c75`; bold = weight 500). The download link (`item.file && invoice`) never shows here.
  - Content (padding-top 14): row 1 (margin-bottom 14, two 50% columns, wrap): `N° de comprobante` / `{item.number}` and `Importe` / `USD {item.amount | number:'1.2-2'}`; row 2: `Descripción de la operación` / `[innerHTML]="item.description"`. Titles 12px/133% `#545c75` (mb 4); values 12px, weight 500. Below 576px the 50% columns are full width (`.f-50`: max-width 100%, `flex 1 1 100%`, from `_components.scss:537`).
- Empty list: `<span>No hay resultados</span>` (12px default text, no styling).
- "Ver más": `.b-more` (margin-top 24 from the page SCSS; width 100%, centered, underline, padding 10) shown when the last response had a `next` URL: a link `Ver más` (`href="javascript:void(0)"`), or the spinner while `LOADING.TABLE.MORE`. Clicking calls `GET {next}` (absolute URL from the API) with the same `search`, appends `results` to the list and stores the new `next`.
- The desktop/mobile switch (`isDesktop$`) re-runs `resetTable()` + `list()`: crossing 992px reloads from page 1.

### 2.6 Note "¿No tienes saldo disponible?" (`.note`)

- `.note { padding-top: 40px }` from 992px (none below). `.note__body`: from 992px flex row, align center, gap 32; below: block.
- Title `h1` (body-large-m: 14px/150%/weight 500, `_body.scss`) `¿No tienes saldo disponible?`, margin-bottom 16.
- Description (padding-bottom 16; p, a, li 12px/133%, `#545c75`, justified; links underlined, colour `#2556f0`; `ul` decimal, margin-left 16):
  - `No te preocupes, recargar tu saldo es muy fácil. Puedes hacerlo a través de las siguientes opciones:`
  - 1. `Ingresa a` [`www.viabcp.com` → `https://www.viabcp.com/`, new tab] ` busca la opción “pago de servicios”, y el nombre de Pasa La Posta. Coloca tu código de usuario e importe a recargar.`
  - 2. `Dirígete a alguna ventanilla del BCP y deposita en la cuenta recaudadora de Pasa La Posta indicando tu código de usuario.`
  - 3. `¡Recarga fácil y rápido con tarjeta de crédito o débito en nuestra plataforma! Accede a` [`Recargar saldo` → `/admin/recargar-saldo`]
- Button (`a.btn-primary.rounded-full`, `href https://www.youtube.com/watch?v=G61ejOfDRhc`, `target _blank`): play-in-rounded-square SVG icon (23×22, white) + `Cómo recargar saldo`. Width 100% below 992px; from 992px `min-width 240px; width auto`. Below 992px: 14px font, gap 8, padding 11, line-height 114%. `.btn-primary`: 14px/150%/weight 500 (body-large-m), white on `#2556f0`, `inline-flex`, gap 12, padding `11px 15px`, 1px transparent border (45px high; 40px below 992px with the 114% line-height), radius 9999.

### 2.7 Dead / commented code (not migrated)

1. `list/components/modal/*` (`AdminStatusAccountDialogComponent`): title "Subastas", close icon, `<app-player [sourceId]="'pp1m3fIf51s'">`. Never opened.
2. HTML comment `status-card`: title "He realizado un depósito y mi saldo no se actualiza", text about a 1-3 hour update window (9:00-17:00), a form with `operation` ("Escribe el número de transacción") posting to `/refresh-balance/` (`AccountService.addRefreshBalance`), button `Enviar`/`PROCESANDO...`, success dialog `Tu número de operación ha sido enviada.` / `MENSAJE`, failure snackbar `Error al procesar datos`. Commented out: the feature is off in production.
3. `DATA` in `list/data.ts` (18 identical fake rows), `resultsLength = 30`, `@ViewChild(MatPaginator)`, `getCards` `params` juggling: leftovers.

---

## 3. Data layer

Base `environment.api` (`https://api.pasalaposta.com/api`); `ApiService.billing.uri()` = `/billing/`. Bearer token by interceptor; interceptor 403 → logout (014 R10, modelled in `core/auth`).

| Call | Verb / URL | Query | Response (legacy usage) |
|---|---|---|---|
| `AccountService.balance()` | `GET /billing/balance/` | — | object: `available`, `countable`, `in_warranty` (numbers or DRF decimal strings; `number` pipe accepts both), `sanction_end` (string printed as is, format unverified; 015 already reads `is_sanctioned` and `sanction_end` from the same call) |
| `getTable(url, page, filters)` | `GET /billing/operations/` | `page = pageIndex + 1`, `search` only when non-empty | `{count, next, results}`; only those three keys are read |
| `getCards(url, filters)` | `GET {next}` (or `/billing/operations/` on the first call) | `search` only when non-empty (the `page` is inside `next`) | `{results, next}` |

Row shape (from the template): `{ number, description, date, amount }` plus `file` (invoices only, ignored here). Types unknown: `number` string/number; `description` an HTML string (`innerHTML`), possibly with tags such as `<b>`/`<br>`; `date` a string printed as received (likely `DD/MM/YYYY`; **the legacy never parses it**); `amount` a number or a decimal string, possibly negative (the dead `DATA` used `import: '+10.00'`; the real key is `amount`).

Without a token, verified GET on 2026-09-25: `GET /billing/operations/?page=1` and `GET /billing/balance/` → `403 {"detail":"Las credenciales de autenticación no se proveyeron."}`, `allow: GET, HEAD, OPTIONS` (read-only endpoints).

Errors of `getTable`/`getCards`: the promise rejects and is **not caught** by the component: the loading indicator stays forever (`FETCHING` never goes back to false). Spec decision: an error state with retry.

Local persistence: none.

---

## 4. Migration mapping (existing plp-fend pieces)

| Legacy | plp-fend |
|---|---|
| toolbar / footer / mobile menu | `features/layout`, mounted by `app/(admin)/layout.tsx` (021) |
| `app-banner-cta type="community"` | `shared/components/banner-cta` `variant="community"` |
| `AuthGuard` + `localStorage token` | `proxy.ts` `/admin/:path*` guard (021) + authoritative check in the page; `/api/auth/expired` on 401/403 |
| `mat-table` / `mat-paginator` | a semantic `<table>` styled with the legacy numbers + a small paginator; no new dependency |
| `ngx-skeleton-loader` | `components/ui/skeleton` |
| `[innerHTML]` (Angular `DomSanitizer`) | `core/sanitize-rich-text` (server-only `sanitizeRichText`) applied in the mapper |
| `number:'1.2-2'` `es-PE` | `Intl.NumberFormat("es-PE", {min/max 2})` in the feature |
| `AccountService` | `features/account-statement/client.ts` (server only) + `<X>_API_MODE` mock (`ACCOUNT_STATEMENT_API_MODE`, honoured only with `AUTH_API_MODE=live`, as `PROFILE_API_MODE`) |
| desktop paginator (page index in component state) | `?page=N&search=Q` in the URL (server-rendered page, shareable, back button works) |
| mobile "Ver más" following the API's `next` URL | a Server Action that fetches page N+1 by number (never follows an arbitrary absolute URL from a payload) and appends |

---

## 5. Formats

- Money: `USD ` + `1,234.50` (es-PE `number:'1.2-2'`). Applied to the three balances, the table amount and the card amount. Negative values keep their sign as `Intl` prints it (`-10.00`); legacy printed the same via the pipe.
- Dates: printed exactly as received (no parsing in the legacy). Sanction end: same.
- Page size: 30 (paginator `pageSize`; the request sends only `page`, so the backend page size must be 30 — the count/page arithmetic relies on it).

---

## 6. States (legacy vs spec decision)

| State | Legacy | Spec 022 |
|---|---|---|
| loading (first) | skeleton 6 bars (desktop) / spinner "Procesando" (mobile); chips skeleton | `loading.tsx` skeleton of the whole page; on client navigation (search/page) a pending state over the list |
| empty | desktop: header only; mobile: "No hay resultados" | "No hay resultados" in both |
| error | infinite loading (uncaught) | message + "Reintentar" (keeps header and toolbar) |
| session rejected (401/403) | interceptor logout | `/api/auth/expired?returnUrl=` (021) |
| balance error | skeleton forever | chips show `USD --` |
| sanctioned | red bar above the section | same bar |

---

## 7. Unknowns, risks, legacy bugs

1. **Authenticated payloads were not observed** (no credentials, none must be used). `GET /billing/operations/` and the three balance fields are modelled from the legacy code and parsed leniently (numbers or decimal strings, missing keys, `results` missing, `next` null/absent, `count` missing → derived). Before enabling `ACCOUNT_STATEMENT_API_MODE=live` a maintainer must compare one real response.
2. The backend page size is assumed to be 30 (client sends only `page`). If it is not, the pager's page count would be wrong; the mapper computes total pages from `count` and the number of rows on page 1, so a different size still works when page 1 is full.
3. The row `description` is HTML rendered with `innerHTML`: it must be sanitised (allowlist), never injected raw.
4. `date` and `sanction_end` formats are unknown; they are printed as received.
5. Legacy bugs not reproduced: infinite spinner on error, paginator not reset on search, `keyup`-only search, English paginator labels, no desktop empty message, dead modal/form, the guest redirect to home.
6. Search semantics (which columns the backend searches) are unknown; the client only forwards the text.
7. The desktop/mobile switch is a JS `isDesktop` flag in the legacy; here it is CSS (`>= 992px` table, `< 992px` cards) with both trees in the DOM but only one visible; "Ver más" state lives in the client and resets when the URL query changes.
8. `/admin/estado-cuenta` and unknown children redirect to `/admin/estado-cuenta/listado` (Angular `'**' → listado`), as the profile decision for auth children.
9. Other admin pages (recargar saldo, recuperar saldo, facturación, mis subastas, favoritos) stay unmigrated: the note's "Recargar saldo" link keeps pointing to `/admin/recargar-saldo` (404 today).
10. Parity against production at 1440/1024/768/375 is possible only for the guest redirect and the shell; the authenticated page is checked against the legacy SCSS numbers above.
