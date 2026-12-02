# Source map — Angular "multiple auctions + terms and conditions" delta

Feeds `specs/028-multiple-terms-conditions`. Cited there as "map §n"; the
risks and observations below are cited as "MT1–MT12".

## 0. Baseline and method

- Source repo: `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend`,
  branch `feature/live`, HEAD `9cffef03` (2026-10-12). Working tree clean (no
  uncommitted work); everything below is committed code.
- Baseline = what `017-subastas-multiples` was written against: production
  checks of 2026-09-24 and the Angular merge `ec5987cf` (2026-09-24). Diff
  used: `git diff ec5987cf HEAD` restricted to the auctions, multiple-auction,
  core components, layout, services and utils paths (29 files, +799/−301),
  plus the commit-level diffs of the seven terms commits.
- Production reads on 2026-10-12 were **GET-only** (detail, list, filters,
  company). `GET /multiple/{slug}/allowed/` needs a session and was **not**
  called; its shape is taken from the Angular interface only.
- **Not verified**: whether production's deployed bundle already contains
  HEAD (the API data does carry the new `terms_pdf` fields, so the backend is
  ready). The Angular code at HEAD is the behavioural source of truth.

## 1. Commit timeline (multiple + terms related)

| Commit | Date | What it did (as relevant here) |
| ------ | ---- | ------------------------------ |
| `0baf048f` | 2026-09-30 | First terms acceptance: dialog opened from the **room** aside with a checkbox; `modal-term` gains `content`/`requireAcceptance`. Room only — superseded by `abf61d94`. |
| `eea8aa70` | 2026-10-06 | Terms for multiple auctions: `company/{id}/` endpoint constant, `CompanyTerms` interface, aside/service rework. |
| `d8d30c0e` | 2026-10-06 | Modal gets a `title`; the auction's `company` gains `id`. |
| `87c90a7b` | 2026-10-06 | Terms for the **online live** room (`/en-vivo`) — out of scope. |
| `2f3e993a` | 2026-10-07 | **PDF terms**: PDF viewer + worker asset, `TermsPdfService` (prefetch/cache), `CompanyHeaderComponent` wired into the online **and** multiple lists, global styles, sealed detail passes the PDF url. |
| `abf61d94` | 2026-10-08 | **Moves every entry check to the detail** ("Participar Ahora"): new `MultipleAccessService`, rewritten guard, terms removed from the room aside, loading state on the button. |
| `d74c630a`, `9cffef03` | 2026-10-09 / 10-12 | Small fixes to exactly the three files of the previous row (detail component, access service, guard). Final behaviour is the code in §3–§5. |

## 2. List `/subastas-multiples` (delta)

Files: `auctions/pages/multiple/list/index.component.{html,ts}`,
`auctions/components/company-header/*`, `auctions/pages/index.service.ts`,
`core/services/api/api.service.ts`, `src/@core/scss/base/_global.scss`.

### 2.1 What changed in the list itself

- The static title block (`<h2>Subastas Múltiple</h2>` + paragraph "Lleva tu
  negocio más lejos con nuestras subastas online. Conecta con más compradores
  y amplía tus oportunidades de venta.") is now **content projected into
  `<app-company-header>`**; it still renders unchanged whenever no company is
  selected.
- New list state `companyId`: `type === 'company' ? id : null` for any query
  string with data; `null` when there is no query string. Category,
  subcategory and date links therefore clear it. (The `?date=` branch reads
  `companyId` before it branches, so `?type=company&id=7&date=…` keeps the
  company.)
- Everything else is untouched: filter bar, infinite scroll, skeletons
  (12 + 3), "No hay resultados", 60 s visibility reload, schema, register
  banner, brands strip. The `console.log` calls in `fetchMoreItems` are
  leftovers, not behaviour (not ported).

### 2.2 Company header behaviour (`CompanyHeaderComponent`)

Inputs: `companyId`, `companies` (the filter options list).

1. **Resolve company.** On `companyId` change: if empty → no company,
   `termsLoading=false`, default title shows. Otherwise `company` is taken
   **immediately** from the filters list (`id` compared as strings; a copy),
   `termsLoading=true`, and `GET company/{id}/` is requested. If the filters
   list arrives later and the company is still unresolved, it is resolved
   from it then.
2. **When the company API answers** (and `companyId` is still the same):
   `company` is replaced by the API object, `termsLoading=false`, the terms
   PDF (if any) is prefetched (§6.3), and if the visitor already pressed the
   button (`termsPending`) the terms modal opens now.
3. **When it fails** (same guard): `termsLoading=false`, `termsPending=false`;
   if the filters list has no entry either, `company=null` (default title).
   No message is shown (MT2).
4. **Layout** (when `company` is set; otherwise the projected default title):
   - logo (only if `company.logo` and it has not failed to load — a load error
     hides it; alt = company name);
   - `<h2>` company name; `<p>` description only if present;
   - terms button, shown when `termsLoading || company.terms ||
     company.terms_pdf`; label = `company.terms_title` or "Ver términos y
     condiciones"; while the user waited (`termsPending`) it is disabled,
     `aria-busy`, and shows a 16 px spinner.
5. **Opening**: if still loading → set pending and wait (step 2). Otherwise
   open the **read-only** terms modal (§5) if the company has `terms` or
   `terms_pdf`; else nothing happens. Width 900, auto-focus on the dialog,
   closable, `data = {content: terms, pdfUrl: terms_pdf || null,
   title: terms_title || 'Términos y condiciones'}`.
6. The same component is also wired into the **online** list (`/subastas`,
   heading "Subastas online"). Out of scope here (MT10).

## 3. Detail `/subastas-multiples/[uid]` (delta)

File: `auctions/pages/multiple/single/index.component.{html,ts}`.

### 3.1 What did NOT change

Gallery, header (logo, `{visits} visitas`, "Reservar visita" → WhatsApp),
"Descripción" and "Ficha técnica" panels, comments, countdown card (name,
heart, `Subasta: dd 'de' MMMM / h:mm a`, `USD {base_price | number}`,
`{fee.name} del precio adjudicado`, `Garantía USD {warranty_price}`),
60 s visibility reload, 404 → `/`. The dead pre-offer code (`initPreoffer`,
`offert`, `offerSancioned`, `checkbox`) still exists but is unreachable from
the template (not ported — 017 FR-016).

### 3.2 What changed

- On load, after the auction arrives: `TermsPdfService.prefetch(auction.
  company?.terms_pdf)` (§6.3).
- The old `modalTerm()` (read-only modal of `purchase_condition`) is removed;
  nothing in the detail opens terms by itself any more.
- **"Participar Ahora" now runs `handleRooms()`** (visible once the
  countdown ends — unchanged condition):

  ```
  if (entering) return                       // double-press guard
  slug = auction.company.slug
  returnUrl = /sala-subasta-multiple/{slug}
  if (no session) -> /auth/login?returnUrl=returnUrl ; return
  entering = true
  try
    { has_balance } = GET multiple/{slug}/allowed/
    if (!has_balance) -> "Saldo insuficiente" dialog ; return
    if (!acceptedToday(slug))
      accepted = open terms modal (acceptance mode)   // spinner stops when the modal opens
      if (!accepted) return
    navigate to returnUrl
  catch -> alert "No se pudo validar tu participación. Inténtalo nuevamente."
  finally entering = false
  ```

  Order is **session → balance → terms** (the code comment says the same).
  The balance call happens on **every** press, even when terms were already
  accepted today.
- **Button UI while `entering`**: the plus icon is replaced by a 32×32
  spinner (stroke = brand primary), the button gets `is-loading`
  (`pointer-events:none; cursor:progress`) and `aria-busy`. The label
  "Participar Ahora" stays. Once the terms modal is up `entering` is reset so
  the button is usable again behind the (blocking) modal.

## 4. Access rules service (`MultipleAccessService`)

File: `multiple-auction/multiple-access.service.ts` (shared by the detail
button and the room guard).

- `getAllowed(slug)` → `GET {api}/multiple/{slug}/allowed/` →
  `{allowed: boolean, terms_enabled?: boolean, has_balance?: boolean}`. The
  detail flow reads **only `has_balance`**; `allowed` and `terms_enabled`
  are ignored (MT4). A missing `has_balance` counts as "no balance" (MT3).
- `getCompanyTerms(companyId)` → `GET {api}/company/{id}/` →
  `{terms?, terms_title?, terms_pdf?}` (+ name, slug, logo, description,
  menu_type, order).
- **Acceptance record**: browser local storage through `ngx-webstorage`
  configured with prefix `pasalaposta-storage` and separator `.`
  (`core.module.ts`), so the stored key is `pasalaposta-storage.multiple.{slug}`
  and the value is the JSON string of the current **Lima calendar date**,
  e.g. `"2026-10-12"`. `hasAcceptedTerms`
  = stored value equals today's Lima date. So: per browser, per company
  **slug**, valid until Lima midnight. It is **not** scoped to the signed-in
  user and not cleared on logout (MT6).
- **Insufficient-balance dialog**: alert dialog, width 500, closable, panel
  class `sw-socket`, title "Saldo insuficiente", only the "Aceptar" button
  (`hide=true`), body (HTML): "No cuentas con saldo para participar en esta
  subasta. Por favor, recarga tu cuenta en **Admin / Recargar Saldo** para
  poder participar en los lotes." where the bold text is a plain link to
  `/admin/recargar-saldo` (full page navigation, MT5).
- **`requestTermsAcceptance({slug, companyId, pdfUrl, content, onOpen})`**:
  1. start with the auction's `purchase_condition` (`content`) and
     `company.terms_pdf` (`pdfUrl`);
  2. if `companyId` is known, `GET company/{id}/`; on success prefer
     `company.terms`, `company.terms_title`, `company.terms_pdf` over the
     fallbacks; on failure silently keep the fallbacks;
  3. "visible text" = terms with tags stripped, `&nbsp;`/`&#160;` → space,
     trimmed. If there is **no PDF and no visible text** → "Advertencia"
     alert (width 400, closable; `hide` is not set, so it shows **both**
     "Aceptar" and "Cancelar") "No se pudieron cargar los términos y
     condiciones." and resolve **false** (entry blocked);
  4. call `onOpen` (stops the button spinner) and open the modal (§5):
     width 900, `disableClose`, auto-focus on dialog, panel class
     `social-support-modal`, `requireAcceptance=true`,
     `alreadyAccepted=false`, title = `terms_title || 'Términos y
     condiciones'`;
  5. resolve **true** only if the modal closes with `true`; then store the
     acceptance record (§4). Anything else resolves false and stores nothing.

## 5. Terms modal (`AuctionsModalTermDialogComponent`) — two modes

Same component for both entry points; data is an object
`{content, pdfUrl, title, requireAcceptance, alreadyAccepted}` (a plain string
is still accepted as legacy read-only HTML content — used by the online and
sealed details).

| | Read-only (list header, sealed/online details) | Acceptance (multiple "Participar Ahora") |
| --- | --- | --- |
| Closable by backdrop/Esc | yes | no (`disableClose`) |
| Close "X" (top right) | closes | closes → "not accepted" |
| Footer | none | checkbox + button |

Common structure: title `<h1>` = `title`; "X" close icon (24 px); scrollable
content area; width 900.

- **PDF mode** (`pdfUrl` set and not failed): a loading spinner (status
  role, aria-label "Cargando documento") over a 65 vh viewer area; viewer
  shows **all pages**, scaled to the container width, **no text layer**; the
  document bytes come from `TermsPdfService` (§6.3). The viewer scrolls
  inside its own container (the dialog body does not scroll). Load error →
  `pdfFailed=true` and the modal **falls back to the HTML terms**.
- **Text mode** (no PDF, or PDF failed): `content` as sanitized HTML.
- **Acceptance footer** (only when `requireAcceptance`):
  - checkbox "Acepto los términos y condiciones", **disabled until the
    visitor has scrolled to the very bottom** of what is being read
    (`scrollTop + clientHeight ≥ scrollHeight − 1`); scroll position is
    checked after the view is ready, on every scroll, and (PDF) once pages
    are initialized — a document that fits without scrolling enables it at
    once;
  - button "Aceptar", disabled until the checkbox is checked; closes with
    `true` only if checked;
  - the "already accepted" variant (checkbox hidden, button "Cerrar") exists
    in the component but **no caller uses it** (MT8).
- Scroll gating for text mode is skipped when the text has no visible
  characters (so `canAccept` can never become true) — see MT1.
- Footer layout: column; checkbox left-aligned, label 14 px, brand-colored
  tick; button centered.

## 6. Other pieces

### 6.1 Room guard (`MultipleAuctionsGuard`) and room aside — out of scope, but fixes the contract

The room route now repeats the entry rules so typing the URL cannot bypass
them: no session → `/auth/login?returnUrl={url}`; no slug or **no acceptance
for today** → `/subastas-multiples`; `allowed` request fails or
`has_balance` falsy → `/subastas-multiples`. The room aside no longer shows
a terms checkbox or loader. (`canParticipate`/`getAllowed` were removed from
the room service.)

**Acceptance-record format (contract with the room module, 028 data-model §4).**
Store: `window.localStorage` (per browser, not per account). Key:
`pasalaposta-storage.multiple.{companySlug}`. Value: the JSON string of the
Lima date, e.g. `"2026-10-12"`. Valid when it equals today's date in
`America/Lima` (through Lima midnight). Reads are tolerant (JSON string or bare
`YYYY-MM-DD`; anything else or an exception → not accepted); writes happen only
on acceptance and swallow exceptions. It holds a date only (no user id, token
or PII). Implementation: `features/auctions/lib/terms-acceptance.ts`.

### 6.2 Styles worth matching (global stylesheet)

- Company card: column on mobile, row from the `md` breakpoint; white,
  1 px border (disabled-bg token), radius 16, soft shadow
  `0 2px 12px rgba(35,37,46,.06)`, padding 20 (24/32 from `md`), gap 20 (32
  from `md`).
- Logo cell: min width 120, no radius/crop (`object-fit: contain`), image max
  220×96 (260×120 from `lg`); from `md` it has a right padding of 32 and a 1 px
  right divider.
- Info column: gap 8; `h2` = headline-medium / primary text; `p` = body-large
  / secondary text, left aligned.
- Terms button: body-medium, weight 600, margin-top 8, padding 10×20, no
  border, radius 8, primary background / primary text, darker on hover;
  disabled = 0.8 opacity + progress cursor; inline-flex with a gap of 8.
- Participate button loading: spinner 32×32 in the icon slot; `is-loading`
  disables pointer events with the progress cursor.
- Modal: PDF area `min-height/height 65vh`, neutral background; loading
  spinner centered over it; page container never shows a horizontal
  scrollbar; footer column with gap 12.

### 6.3 `TermsPdfService`

In-memory cache keyed by url (the API sends no cache headers): `prefetch(url)`
starts a download and ignores errors; `getData(url)` awaits the cached bytes
and hands every caller its **own copy** (the viewer worker takes ownership of
the buffer); a non-2xx response throws and the entry is **evicted** so the
next call retries. Prefetch points: detail load (`auction.company.terms_pdf`)
and company-header resolution. The viewer worker is served as a static asset
from the site itself.

## 7. API contracts and production data (GET-only, 2026-10-12)

| Endpoint | Auth | Used for | Observed |
| -------- | ---- | -------- | -------- |
| `GET /multiple/` | no | list | 26 results, `next=null`; each has `company.slug`, `currency`, `date_hour`, `visits`… |
| `GET /multiple/{uid}/` | no | detail | adds `purchase_condition` (HTML), `company{id,name,slug,logo,description,menu_type,terms_pdf,order}`; **also a top-level `terms_pdf`** key (unused by Angular) |
| `GET /categories-filter/multiple/` | no | filters | `companies[]` = `{id,name,slug,logo,description,menu_type,qty}` (**no terms fields**), 7 companies, price bounds 3300–45200, 3 categories |
| `GET /company/{id}/` | no | terms + header | keys `description, logo, menu_type, name, order, slug, terms, terms_pdf, terms_title` (**no `id`**). BBVA (id 315): `terms_title="BASES ADMINISTRATIVAS"`, `terms_pdf` set, HTML terms 39,683 characters. The other six sampled companies: no PDF, no title, HTML terms of the **same** length (looks like a shared default text) |
| `GET /multiple/{slug}/allowed/` | session | entry check | **not called**; `{allowed, terms_enabled?, has_balance?}` per interface |

The example detail from the request, `6cfd67f5-d229-4d34-a5c5-fe6740bd35a7`,
is "GEELY EMGRAND X7 SPORT DEL 2020 PLACA BSU517", company **BBVA** (id 315,
slug `bbva`), starts 2026-10-12 15:00, USD 4,400 base, guarantee USD 1,000.00,
"Comisión del 8%", 4,810 visits — the one sampled company that has a PDF.

## 8. Gap against plp-fend at HEAD `c1063b8`

| Area | plp-fend today | Needed |
| ---- | -------------- | ------ |
| Company data | `AuctionCompany` has no id/terms; no `company/{id}` read | company id, terms text/title/PDF; company read |
| Multiple list heading | fixed heading only | company header when filtered by one company (§2.2) |
| Terms dialog | read-only HTML only (`TermsDialog`, online/sealed) | PDF + text modes, read-only and acceptance variants (§5) |
| "Participar Ahora" | plain anchor to the room (guest → login) | session → balance → terms → room flow with loading state (§3.2) |
| Entry check | none (`allowed` unknown to the feature) | `allowed` read, insufficient-balance dialog (§4) |
| Acceptance record | none | per-day record (§4; scope = Q1 of the spec) |
| Simulated backend | no company, no allowed, no PDF fixtures | fixtures for all of them (spec FR) |
| 017 spec | FR-008/FR-009 say direct hand-off and no terms/balance | amended by 028 |

## 9. Risks and observations

- **MT1** *(Angular quirk, reproduced)* — PDF terms with **no** HTML terms:
  if the PDF fails to load the modal falls back to empty text, `canAccept`
  never becomes true and the visitor can only close. 028 keeps this exactly.
- **MT2** *(parity gap)* — company header: if the user pressed the terms
  button while the company read was in flight and it fails, the spinner just
  stops; nothing opens and nothing is said.
- **MT3** — a missing/undefined `has_balance` is treated as **no balance**
  (fail closed). Kept.
- **MT4** — `allowed` and `terms_enabled` from the entry check are ignored;
  terms are required for every visitor, every day, per company. Kept.
- **MT5** — the balance dialog body is injected HTML with a plain anchor
  (full-page navigation). 028 reproduces wording, link and behaviour.
- **MT6** *(decided: parity)* — acceptance is per browser + company slug +
  Lima day, **not** per account: a second account on the same browser the same
  day inherits it, and logging out does not clear it. Legally significant →
  spec Q1.
- **MT7** — the balance read happens on every press, so a visitor who accepted
  today still sees the balance dialog if their balance dropped.
- **MT8** — the "already accepted" modal variant is dead code. Not built.
- **MT9** — the acceptance key uses the company **slug** from the auction,
  while the terms are fetched by company **id**; both come from the same
  `company` object, so they cannot diverge for one auction.
- **MT10** — the same header also appears on the online list (015); this
  feature builds it reusable but does not change `/subastas` (see spec
  Assumptions).
- **MT11** — the detail's `company` object in the API response also carries
  `terms_pdf`; if the company read fails the PDF from the detail is still
  usable, but the detail has **no** `terms_title` (modal title falls back to
  "Términos y condiciones").
- **MT12** — Esc/backdrop are disabled in acceptance mode; the only exits are
  the "X" and a completed acceptance. Keyboard users must be able to reach
  both (focus moves into the dialog on open).
