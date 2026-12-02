# Source map — legacy "Historial de facturación" (`/admin/historial-facturacion`)

> Purpose: self-contained reference for writing speckit spec 025 (`025-admin-historial-facturacion`).
> Written 2026-09-26. Legacy repo: `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend` (paths relative to `src/`).
> Production survey: GET only (`curl`); nothing submitted, no login, no credentials, no document downloaded. The authenticated page and the real payload of `GET /billing/invoices/` could not be observed. Everything authenticated below comes from the legacy source and is flagged in §8.
> Path aliases in the legacy repo: `@app/*` = `src/app/main/core/*`, `@core/*` = `src/@core/*`.
> Companion maps: `admin-profile.md` (admin shell, guard, session handling: reused as is) and `admin-status-account.md` (the sibling list page: same table/cards/search/"Ver más" mechanics, most numbers below are shared).

---

## 0. TL;DR

- One page, no tabs: header ("Historial de facturación" + subtitle), a **search box**, a **paginated table** (desktop, >= 992px) or a **card list with "Ver más"** (below 992px) of the account's invoices/receipts, each with an optional **PDF link**, then the community banner and the footer. No balances, no sanction bar, no note.
- One endpoint, under `environment.api` with the Bearer token: `GET /billing/invoices/?page=N[&search=Q]` (DRF page-number pagination `{count, next, results}`, page size 30 assumed by the client). Verified without a token on 2026-09-26: `403 {"detail":"Las credenciales de autenticación no se proveyeron."}` (the endpoint exists; `allow: GET, HEAD, OPTIONS` on its sibling).
- Only filter: free-text `search` (debounced 500 ms). Pagination: desktop `mat-paginator` (30 per page); mobile append-only "Ver más" following the API's `next` URL.
- Documents: each row may carry `file` (a URL string). The table shows a blue PDF icon link, the card a "Descargar" link; both `target="_blank"`. No XML, no other format, no preview, no `download` attribute in the legacy. Nothing else is downloadable.
- Guard: `AuthGuard` on `historial-facturacion` (same broken guest redirect as the profile, see `admin-profile.md` §1). The module's child route `'**'` redirects to `''`. Title `Historial de facturación | Pasa La Posta`, description = the site default.
- Entry point: the user dropdown item "Facturación" (sic; the page title says "Historial de facturación") → `/admin/historial-facturacion`, already in plp-fend `features/layout/constants.ts` `USER_MENU` (desktop and mobile). Verified: the href matches the legacy route path exactly. No other hand-off to this page exists in the legacy (`rg billing` finds only the admin module, the `status-account` card reuse and API paths) nor in plp-fend (only the menu constant and its test; the auth-login e2e mentions the word "Facturación" as a menu item).

---

## 1. Routing, guard, SEO, shell

`app/main/modules/admin/admin.module.ts`: `historial-facturacion` → lazy `billing/index.module`, `canActivate: [AuthGuard]`, `data.title = 'Historial de facturación | Pasa La Posta'`, `data.description = 'Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.'`.

`billing/index.module.ts` routes: `''` → `AdminBillingComponent` (resolver `BillingService`, which resolves nothing) and `'**'` → `redirectTo: ''`. So `/admin/historial-facturacion/<anything>` lands on `/admin/historial-facturacion` (plp-fend: a `next.config` redirect `/admin/historial-facturacion/:rest+`).

Shell: `<app-toolbar>` → `<section class="section-billing">` → `<app-banner-cta type="community">` → `<app-footer>` → `<app-menu-mobile>`. Same as any admin page: plp-fend `(admin)` layout (SiteHeader/SiteFooter/WhatsappWidget) + `BannerCta variant="community"`. Guard, `/api/auth/expired`, `noindex` and `loading.tsx` conventions come from 021/022.

Production check (2026-09-26, GET): `https://www.pasalaposta.com/admin/historial-facturacion` answers 200 with the SPA shell; as recorded in `admin-profile.md`, a guest ends on the home page: legacy bug; plp-fend sends guests to `/auth/login?returnUrl=`.

---

## 2. Page structure and copy (Spanish, verbatim)

```
section.section-billing   %section__wrapper (width 100%, max 1440, side padding 16), padding-top 40 / bottom 32 (80/80 from 992px)
└─ __wrapper  max-width 888, margin-inline auto
   ├─ __header   padding-bottom 16 (32 from 992px)
   │   ├─ h1  "Historial de facturación"                                   headline-medium: 28px / 128.5% / -0.25px / weight 500
   │   └─ p   "Accede a un registro detallado de tus facturas y pagos anteriores."   body-medium 14px/142%, #545c75, padding-top 8
   └─ __content
       ├─ .search-table   (2.1)
       └─ table (>= 992px, .ngx-table)  OR  cards (< 992px, .ngx-cards)     (2.2 / 2.4)
```

Nothing between the section and the community banner; no `min-height` (unlike the statement page), no flex on the section. The page is short when the list is empty.

### 2.1 Search (`.search-table`, global component style, same as the statement page)

- Width 100% below 992px, 312px from 992px; magnifier SVG 22×23 (`#69738E`) at `left: 15px`; `input[type=text].input`, background `#f6f7f9`, no border, radius 60px, padding `15px 15px 15px 48px`, 14px/142%.
- **Placeholder `Buscar`** (no dots; the statement page uses `Buscar...`). No label element (plp-fend adds an `aria-label`).
- Behaviour: `keyup` → value → `debounceTime(500)` → `distinctUntilChanged()` → `FILTERS.search = text; list(0)`. Blank text is not sent (`if (parm.search)`). The desktop paginator is **not reset** on a new search (legacy bug). On mobile, `getUrl` returns the stored `next` URL when it is set, so a search typed after the first "Ver más" would re-request the previous `next` URL instead of the list root (legacy bug). Neither is reproduced (a new search always restarts at page 1 of the list root).

### 2.2 Table (desktop, `isDesktop` = viewport >= 992px, `CustomResponsiveService` `lg`)

`<mat-table>` inside `.ngx-table` with `.ngx-table__content { padding: 32px 0 40px }` (page SCSS; plus the shared header/row styles documented in `admin-status-account.md` §2.3: blue `#2556f0` header row min-height 40 radius 8 margin-bottom 8, white 12px/133% header text weight 400; body rows striped `#f6f7f9` / white starting neutral, first `8 8 0 0`, last `0 0 8 8`, cells 12px/133%, `text-align: justify`, padding `0 16px` (24 at the outer edges), MDC min-height 48).

| Column def | Header (verbatim) | Cell | Width (page SCSS) |
|---|---|---|---|
| `number` | `N° de cuenta` (sic: the cards say "N° de comprobante") | `element.number` | flex (the SCSS rule targets `.mat-column-id`, which does not exist) |
| `description` | `Descripción` | `{{ element.description }}` (**interpolation: plain text**, unlike the cards) | min 400, max 400 |
| `date` | `Fecha` | `element.date` (printed as received) | max 110 |
| `amount` | `Importe USD$` | `{{ element.amount | currency:'USD':'symbol':'1.2-2' }}` | flex (the SCSS rule targets `.mat-column-import`, which does not exist) |
| `buttons` | (empty header) | PDF link when `element.file`, right-aligned (`.links-table flex items-center justify-end w-100`) | max 80 |

- `mat-column-*` widths: Material sets `flex: 1` on cells, and the max-width caps apply per the SCSS above (`description` is locked to 400px; `date` 110; `buttons` 80; `number` and `amount` share the rest).
- Currency pipe: `LOCALE_ID = 'es-PE'` with `registerLocaleData(es-PE)` (`app.module.ts:2,28,52`; verified in `@angular/common/locales/es-PE.mjs`: decimal `.`, group `,`, currency pattern `¤ #,##0.00`, USD has no wide symbol so it prints the ISO code): result `USD 1,234.50` (the pattern's space is a NBSP), negative `-USD 10.00`. Cards print the literal `USD ` + `number:'1.2-2'` = `USD 1,234.50`. Both are visually identical and identical to the statement page's format; a null/invalid amount prints nothing in the pipe (plp-fend: `USD --`).
- PDF link (`a[href=element.file][target=_blank]`, **no `rel`**): inline SVG 16.809 × 20.646, fill `#2556F0`, **no text and no accessible name** (plp-fend adds an `aria-label`). Rendered only when `element.file` is truthy.
- Rows carry class `pointer` but have no click action; no sorting, selection, or row link.
- Below the table: while `FETCHING && dataSource.length == 0` a skeleton of 6 bars (`height 46px`, `margin-top 4px`, `margin-bottom 0`, full width), else the paginator. Empty result: only the header row and the paginator (no message on desktop; plp-fend shows "No hay resultados").
- `.horizontal-divider`: empty, no styles.

### 2.3 Paginator (desktop)

`<mat-paginator [length]="resultsLength" [pageSize]="30" (page)="paginationChange($event)">`: Angular Material MDC defaults with English labels (no `MatPaginatorIntl`): `Items per page: 30`, `1 – 30 of 120`, "Previous page" / "Next page". Height 56, 12px text, right-aligned. `resultsLength` initial 30, then `count`. The plp-fend paginator of 022 (`Elementos por página: 30`, `1 – 30 de 120`, Spanish button names) is reused as a design, with the same geometry.

### 2.4 Cards (below 992px)

`.ngx-cards__content { padding 16px 0 }`; `.card-list`: grid 1 column, gap 16; 2 columns from 768px.

- While `LOADING.TABLE.FETCHING`: a centred spinner (SVG stroke `#2556f0`) with `Procesando` replaces the list.
- Each item = `app-billing-card [invoice]="true"` (`core/components/billing-card`): border `1px solid var(--brd-primary-on)` (`#ecedf2`), radius 8, padding 16.
  - Header (flex, space-between, padding-bottom 8, bottom border `1px solid var(--gray-light)` (`#e8e8e8`)): left `Fecha de movimiento: <b>{item.date}</b>` (12px/133%, `#545c75`; bold weight 500); right, only when `item.file && invoice`: `<a target="_blank" [href]="item.file">` = PDF icon (13.277 × 16.308, fill `#212121`) + `<span>Descargar</span>` (body-small 12px, margin-left 8, colour `var(--bg-brand1)` = `#2556f0`, underline). No `rel`.
  - Content (padding-top 14): row 1 (margin-bottom 14, two 50% columns, wrap): `N° de comprobante` / `{item.number}` and `Importe` / `USD {item.amount | number:'1.2-2'}`; row 2: `Descripción de la operación` / `[innerHTML]="item.description"` (**HTML rendered, sanitised by Angular**). Titles 12px/133% `#545c75` (mb 4); values 12px weight 500. Below 576px the 50% columns are full width.
- Empty list: `<span>No hay resultados</span>` (unstyled).
- "Ver más": `.b-more` (margin-top 24; width 100%, centered, underline, padding 10) shown when the last response had a `next` URL: link `Ver más` (`href="javascript:void(0)"`), or the spinner while `LOADING.TABLE.MORE`. It calls `GET {next}` (absolute URL from the API) + `search`, appends `results`, stores the new `next`.
- The desktop/mobile switch re-runs `resetTable()` + `list()`: crossing 992px reloads from page 1.

### 2.5 Dead / leftover code (not migrated)

`data.ts` `DATA` (18 identical fake rows with `id/date/description/import/link` keys that the template never reads: the template reads `number/description/date/amount/file`; `link: '/assets/images/dummy.pdf'`), `resultsLength = 30`, `@ViewChild(MatPaginator)`, `getCards` params juggling, `AppCountdownModule`, and the SCSS rules for `.mat-column-id` / `.mat-column-import` (no such columns).

---

## 3. Data layer

Base `environment.api` (`https://api.pasalaposta.com/api`); `ApiService.billing.uri()` = `${url}/billing/`. Bearer token by interceptor; interceptor 403 → logout (014 R10, modelled in `core/auth`).

| Call | Verb / URL | Query | Response (legacy usage) |
|---|---|---|---|
| `BillingService.getTable(url, page, filters)` | `GET /billing/invoices/` | `page = pageIndex + 1`, `search` only when non-empty | `{count, next, results}`; only those three keys are read |
| `BillingService.getCards(url, filters)` | `GET {next}` | `search` only when non-empty (the `page` is inside `next`) | `{results, next}` |

There is **no** separate filters endpoint, no invoice detail endpoint and no download endpoint: the document is whatever URL the row's `file` carries.

Row shape (from the templates): `{ number, description, date, amount, file }`. Types unknown: `number` string/number; `description` a string (plain text in the table, HTML in the card); `date` a string printed as received; `amount` a number or decimal string, possibly negative; `file` a URL string, absent/null/empty when there is no document. The host and shape of `file` (absolute S3 URL vs `api.pasalaposta.com/media/...` vs relative) are **unobserved**.

Errors of `getTable`/`getCards`: the promise rejects and is not caught: the loading indicator stays forever. plp-fend: error state with retry (as 022).

Local persistence: none.

---

## 4. Migration mapping (existing plp-fend pieces)

| Legacy | plp-fend |
|---|---|
| toolbar / footer / mobile menu | `features/layout`, mounted by `app/(admin)/layout.tsx` (021) |
| `app-banner-cta type="community"` | `shared/components/banner-cta` `variant="community"` |
| `AuthGuard` + `localStorage token` | `proxy.ts` `/admin/:path*` guard (021) + authoritative check in the page; `/api/auth/expired` on 401/403 |
| `mat-table` / `mat-paginator` | the flex "table" and `Pager` design of `features/account-statement` (no new dependency); a new `features/billing-history` feature (does not import another feature's internals; the small shared bits are copied by design, constitution II) |
| `ngx-skeleton-loader` | `components/ui/skeleton` |
| `[innerHTML]` (cards) | `core/sanitize-rich-text` (server-only `sanitizeRichText`) applied in the mapper |
| `currency`/`number` es-PE | `Intl.NumberFormat("es-PE", {min/max 2})` with the literal `USD ` prefix |
| `BillingService` | `features/billing-history/client.ts` (server only) + `BILLING_API_MODE` mock (honoured only with `AUTH_API_MODE=live`) |
| desktop paginator | `?page=N&search=Q` in the URL (server-rendered page, shareable, back button works) |
| mobile "Ver más" following `next` | a Server Action that fetches page N+1 by number (never follows an absolute URL from a payload) |
| `<a [href]="file" target="_blank">` | a link rendered only when the API's `file` passes the document-URL rules (§5) |

---

## 5. Document links (download/preview) — rules

The legacy renders `file` as-is in an `href` (an XSS/open-redirect surface: `javascript:` or arbitrary hosts would be rendered). plp-fend must:

1. Take the link only from the API payload (`file`), never build one from ids.
2. Validate it **on the server, in the mapper**, before it reaches any component: absolute URL, `https:` scheme, no credentials (`user:pass@`), hostname in an allowlist (`pasalaposta.com`, any `*.pasalaposta.com`, `plp-statics.s3.amazonaws.com` — the hosts `next.config.ts` already trusts for the site's media; the real invoice host is unobserved, see §8). Anything else (relative, `http:`, `javascript:`, `data:`, other hosts, garbage) means "no document": the link is not rendered and the row is otherwise unaffected.
3. Render with `target="_blank"` and `rel="noopener noreferrer"`; no `download` attribute (legacy parity; the browser decides).
4. The mock (any mode but `live`) serves same-origin **local fixture files** (`/mock/billing/...pdf` from `public/`) that pass validation only outside `live` mode; it makes no external call, and the e2e never opens a real document.
5. An unlinked row (no `file`, or a rejected one) shows no icon (table) / no "Descargar" (card), exactly like the legacy for a missing `file`.

---

## 6. Formats

- Money: `USD ` + `1,234.50` (es-PE two decimals) in the table and the cards. Negative keeps its sign (`USD -10.00` in plp-fend, as the statement page prints; Angular's currency pipe printed `-USD 10.00`: decision recorded in the spec).
- Dates: printed exactly as received (no parsing in the legacy).
- Page size: 30 (paginator `pageSize`; the request sends only `page`).

---

## 7. States (legacy vs spec decision)

| State | Legacy | Spec 025 |
|---|---|---|
| loading (first) | skeleton 6 bars (desktop) / spinner "Procesando" (mobile) | `loading.tsx` skeleton of the whole page; on search/page change a pending state over the list |
| empty | desktop: header only; mobile: "No hay resultados" | "No hay resultados" in both |
| error | infinite loading (uncaught) | message + "Reintentar" (keeps header and search) |
| session rejected (401/403) | interceptor logout | `/api/auth/expired?returnUrl=` (021) |
| row without `file` | no link | no link |
| row with an unsafe `file` | link rendered as is | no link |

---

## 8. Unknowns, risks, legacy bugs

1. **The authenticated payload of `GET /billing/invoices/` was not observed** (no credentials, none must be used). It is modelled from the legacy templates and parsed leniently (numbers or decimal strings, missing keys, `results` missing, `next` null/absent, `count` missing → derived). Before enabling `BILLING_API_MODE=live` a maintainer must compare one real response, in particular the `file` value.
2. **The host/shape of `file` is unknown.** The allowlist is a best guess (site hosts + the S3 host the site already trusts). If real links point elsewhere they would be silently dropped: the allowlist is one constant and the mapper is unit-tested; a maintainer must confirm it.
3. `description` is plain text in the table and HTML in the card: kept as is (text in the table, sanitised HTML in the card).
4. The header of the first column is "N° de cuenta" in the table and "N° de comprobante" in the card: kept verbatim (legacy inconsistency, product to confirm).
5. Legacy bugs not reproduced: infinite spinner on error, paginator not reset on search, mobile search after "Ver más" reusing the `next` URL, `keyup`-only search, English paginator labels, no desktop empty message, unlabelled icon link, no `rel` on `target=_blank`, unvalidated `href`, the guest redirect to home.
6. The backend page size is assumed to be 30 (client sends only `page`); the mapper derives page counts from `count` and the rows seen.
7. Search semantics (which columns the backend searches) are unknown; the client only forwards the text.
8. The desktop/mobile switch is a JS `isDesktop` flag in the legacy; here it is CSS (`>= 992px` table, `< 992px` cards), both trees in the DOM, one visible.
9. Other admin pages (mis subastas, favoritos, recargar/recuperar saldo, estado de cuenta) are separate modules; this page links to none of them. The sibling pages' menu links keep working as they are.
10. Parity against production at 1440/1024/768/375 is possible only for the guest redirect and the shell; the authenticated page is checked against the legacy SCSS numbers above.
