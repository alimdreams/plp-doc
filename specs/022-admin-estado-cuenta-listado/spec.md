# Feature Specification: Mi estado de cuenta (private account statement page)

**Feature Branch**: `022-admin-estado-cuenta-listado` (no git branch is created; the directory name is the identifier)

**Created**: 2026-09-25

**Status**: Draft

**Input**: Migrate the private "Mi estado de cuenta" page (`/admin/estado-cuenta/listado`) of the legacy Angular app. A signed-in bidder sees their three balances, searches and browses their account operations (a paginated table on wide screens, a card list with "Ver más" on narrow ones) and reads how to recharge their balance; a sanctioned account sees a suspension bar. It reuses the admin shell, the guest guard and the session handling built by `021-admin-perfil`. Only this list page is in scope; the other `/admin/*` pages stay unmigrated. Behaviour, columns, copy, endpoints and formats were taken from the legacy code and from GET-only production checks of 2026-09-25 (see `specs/_source-maps/admin-status-account.md`, cited as "map §n").

## Clarifications

### Session 2026-09-25

No human was available; each question was answered with "faithful parity with the legacy behaviour" where the legacy is clear, and with the safest option otherwise.

- Q: Does typing in the search box add a browser-history entry per change, and does the pager? → A: Search updates the URL with `replace` (typing never fills the back stack); a page change uses `push` so the back button returns to the previous page. Safest: the legacy had no URL state at all. FR-007, FR-010.
- Q: What does the card layout show when the URL already says `?page=3`, and where does "Ver más" continue? → A: The cards start at the URL's page (a shared link opens where it was) and "Ver más" continues from the last loaded page; the previous pages are not back-filled. Legacy parity is impossible (no URL state); this is the smallest consistent behaviour. FR-011.
- Q: What if the backend rejects a page beyond the last (DRF answers 404 "Página inválida")? → A: A 404 on a page greater than 1 is treated as "page out of range" and the first page of the same search is shown; a 404 on page 1 is an error. Never an error screen for a stale link. FR-010, Edge Cases.
- Q: When is the suspension bar shown, `is_sanctioned` or `sanction_end`? → A: Exactly the legacy rule: whenever `sanction_end` is a non-empty string (text printed as received). `is_sanctioned` is not consulted; a stale end date is the backend's business. FR-005.
- Q: How are amounts with sign, thousands or string decimals shown? → A: Parsed with `Number()`, printed with the es-PE two-decimal pipe equivalent (`USD -1,234.50` keeps its minus sign, no `+` is added); unparsable values print `--` (`USD --` in the chips and `USD --` in an amount cell). FR-006, FR-012.

### Resolved while writing this spec (informed defaults)

- The legacy "modal" (`AdminStatusAccountDialogComponent`, a YouTube player dialog) is never opened by the page and the "He realizado un depósito..." refresh-balance form is commented out (map §2.7). Neither is migrated; the only live help affordance, the "Cómo recargar saldo" link to YouTube in a new tab, is kept.
- The table is shown from 992px, the card list below (legacy `isDesktop`, map §2.3); both trees are rendered and CSS shows one, so there is no hydration mismatch.
- The page number and the search text live in the URL (`?page=N&search=Q`) so the page is server-rendered, shareable and the back button works. A new search always returns to page 1 (the legacy left the paginator stuck, map §2.1).
- The mobile "Ver más" fetches the next page **by number** through a Server Action, never by following an absolute `next` URL taken from a payload (map §4).
- Errors are visible: an error message with "Reintentar" replaces the list (legacy: an endless spinner, map §3). A failed balance shows `USD --` in the chips.
- "No hay resultados" is shown for an empty list on both layouts (legacy: mobile only).
- The paginator copy is Spanish (`Elementos por página`, `1 – 30 de 120`, "Página anterior"/"Página siguiente"); the legacy showed Angular Material's English defaults by omission (map §2.4).
- Search is applied 500 ms after the last change and on `input` events (paste and autofill included), forwarding only non-blank text; the field gets an accessible name (legacy: `keyup` only, no label).
- Row descriptions arrive as backend HTML: they are sanitised with the site's allowlist, never injected raw (map §7.3).
- Guests and rejected sessions follow the 021 rules; `/admin/estado-cuenta` and unknown children redirect to `/admin/estado-cuenta/listado` (Angular `'**' → listado`).
- Mock reserved values (never a real account): any mock login sees a deterministic list of 75 operations (three pages); `saldo-cero@pasalaposta.test` sees an empty list and zero balances; `sancionado@pasalaposta.test` sees the suspension bar; `empresa@pasalaposta.test` sees a short list; searching `sin-resultados` gives an empty result and `error-servidor` gives a server error; an expired token is rejected (403).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See my balances and my operations (Priority: P1)

A signed-in visitor opens "Mis estado de cuenta" from the account menu. They see the title "Mi estado de cuenta", the subtitle "Resumen claro de tus movimientos y saldo actual.", their three balances (Saldo Contable, Saldo Disponible, Saldo Garantía) and the list of their operations with the comprobante number, description, date and amount in USD, newest first as the backend returns them.

**Why this priority**: it is the whole purpose of the page and the reason the menu link exists.

**Independent Test**: sign in with the mock backend, open `/admin/estado-cuenta/listado`; the three chips show `USD` amounts with two decimals and the first page of 30 operations is listed.

**Acceptance Scenarios**:

1. **Given** a signed-in visitor on a viewport of 992px or more, **When** the page loads, **Then** a table with the headers "N° de comprobante", "Descripción", "Fecha" and "Importe USD" lists up to 30 operations, amounts printed as `USD 1,234.50`.
2. **Given** a viewport below 992px, **When** the page loads, **Then** the operations are cards ("Fecha de movimiento", "N° de comprobante", "Importe", "Descripción de la operación"), one column below 768px and two from 768px.
3. **Given** the balances, **Then** the chips read "Saldo Contable" (dark), "Saldo Disponible" (lime) and "Saldo Garantía" (white with border), each `USD` with two decimals and thousands separators.
4. **Given** a sanctioned account, **When** the page loads, **Then** a red bar "Cuenta suspendida hasta el: <date as received>" appears above the header; otherwise no bar.
5. **Given** an operation description with markup (bold, line breaks), **Then** it is shown formatted; scripts, styles and event handlers are never rendered.
6. **Given** no operations, **Then** "No hay resultados" is shown in place of the rows (the table header/cards area stays).

---

### User Story 2 - Guests are sent to the login and come back (Priority: P1)

A visitor without a session opening `/admin/estado-cuenta/listado` (or `/admin/estado-cuenta`) is sent to `/auth/login` carrying the page they wanted and lands back on it after logging in. This reuses the 021 guard and login behaviour unchanged.

**Why this priority**: the page is private; it cannot ship unguarded.

**Independent Test**: with no cookies open the page; the URL becomes `/auth/login?returnUrl=%2Fadmin%2Festado-cuenta%2Flistado`; after login the page opens.

**Acceptance Scenarios**:

1. **Given** no session, **When** opening the page, **Then** the visitor is redirected to `/auth/login?returnUrl=<encoded path and query>` before any private data renders.
2. **Given** a session the API rejects (401/403), **When** the page loads, **Then** the session is cleared and the visitor goes to the login with the same `returnUrl`.
3. **Given** the page, **Then** it is `noindex, nofollow`, absent from the sitemap and `/admin` stays disallowed in robots; the title is `Estado de cuenta | Pasa La Posta`.
4. **Given** `/admin/estado-cuenta` or an unknown child such as `/admin/estado-cuenta/x`, **Then** the visitor lands on `/admin/estado-cuenta/listado`.

---

### User Story 3 - Search my operations (Priority: P2)

The visitor types in the search box ("Buscar...") and the list filters to matching operations after a short pause; clearing the text shows everything again.

**Why this priority**: the main way to find one operation in a long history.

**Independent Test**: type a term the mock recognises; only matching rows remain, the URL carries `search`, and the pager restarts at page 1.

**Acceptance Scenarios**:

1. **Given** the list on page 3, **When** the visitor types a term, **Then** 500 ms after the last keystroke the list shows the first page of results and the URL has `search=<term>` without `page`.
2. **Given** a search, **When** it is cleared, **Then** the unfiltered first page returns and `search` leaves the URL.
3. **Given** a search with no results, **Then** "No hay resultados" is shown and the pager shows `0 de 0`.
4. **Given** a URL opened with `?search=abc`, **Then** the input is prefilled and the list is filtered.
5. **Given** blank or whitespace-only text, **Then** no filter is sent.

---

### User Story 4 - Browse pages (table) and load more (cards) (Priority: P2)

On wide screens a pager under the table shows "Elementos por página: 30", the range "1 – 30 de N" and previous/next buttons; on narrow screens a "Ver más" link under the cards appends the next page.

**Why this priority**: histories are longer than one page.

**Independent Test**: with the 75-operation mock, next goes to `?page=2` (rows 31-60); on a phone viewport "Ver más" appends rows 31-60 below the first 30 and disappears after the last page.

**Acceptance Scenarios**:

1. **Given** the table, **When** the next button is pressed, **Then** the URL becomes `?page=2`, rows 31-60 show and the range reads `31 – 60 de 75`; previous is disabled on page 1 and next on the last page.
2. **Given** the cards, **When** "Ver más" is pressed, **Then** a spinner replaces the link while the next page loads and its cards are appended; the link disappears when there is no next page.
3. **Given** a page number out of range or malformed in the URL, **Then** the first page is shown (out of range: the last valid page is not guessed; page 1).
4. **Given** the visitor changes the search on the cards layout, **Then** the appended cards are discarded and the first page of the new search is shown.

---

### User Story 5 - Learn how to recharge my balance (Priority: P3)

Under the list a note "¿No tienes saldo disponible?" explains three ways to recharge (BCP web, BCP counter, the site's "Recargar saldo") and a button "Cómo recargar saldo" opens the help video in a new tab.

**Why this priority**: helpful copy and links, no data.

**Acceptance Scenarios**:

1. **Given** the note, **Then** it shows the intro, the three numbered options with `www.viabcp.com` (new tab) and "Recargar saldo" (`/admin/recargar-saldo`), and the button linking to the video in a new tab with `rel="noopener noreferrer"`.
2. **Given** the viewport widths 1440, 1024, 768 and 375, **Then** the page matches the legacy geometry recorded in the source map (content 888px max, chips row/column, search 312px from 992px, note row from 992px, full-width button below 992px).

### Edge Cases

- The operations call fails: an error message with "Reintentar" replaces the list; header, search and balances stay. A balance failure alone shows `USD --` in the chips and does not hide the list.
- Slow load: `loading.tsx` shows a skeleton of the whole page; while a page or search change loads, the list area shows a pending state (skeleton rows on the table, "Procesando" spinner on cards).
- Amounts and balances arrive as numbers or decimal strings; missing or non-numeric values are shown as `--` instead of `NaN`.
- `date` and `sanction_end` are printed as received (formats unknown).
- Extra unknown keys in the payload are ignored; `results` missing is treated as an error; `count` missing is derived from the rows.
- A double click on "Ver más" while loading is ignored.
- Crossing 992px only changes which tree is visible; nothing reloads.
- `?page=` with letters, zero, negative, decimal or huge numbers is treated as page 1; a valid but out-of-range page (backend 404) shows page 1.
- A very long `search` value is limited to 100 characters.
- An unmigrated link (`/admin/recargar-saldo`) still shows the site's not-found page for a signed-in visitor.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `/admin/estado-cuenta/listado` MUST render for a signed-in visitor inside the shared admin shell (header, footer, WhatsApp widget) followed by the community banner, with the structure of the source map (§2).
- **FR-002**: Guests MUST be redirected to `/auth/login?returnUrl=<encoded path and query>` (the existing `/admin/*` guard), and the page MUST re-check the session on the server; a 401/403 from the API MUST clear the session and redirect to login with the same `returnUrl` (reusing `/api/auth/expired`).
- **FR-003**: The page MUST be `noindex, nofollow`, absent from the sitemap, with title `Estado de cuenta | Pasa La Posta` and the site's default description; `/admin/estado-cuenta` and unknown children MUST redirect to `/admin/estado-cuenta/listado`.
- **FR-004**: The header MUST show the `h1` "Mi estado de cuenta" and the subtitle "Resumen claro de tus movimientos y saldo actual.".
- **FR-005**: When the balance reports a suspension end, a red bar "Cuenta suspendida hasta el: <value as received>" MUST appear above the header section.
- **FR-006**: Three chips MUST show Saldo Contable, Saldo Disponible and Saldo Garantía with `USD` + two decimals, thousands separated by commas (Peruvian locale), with the legacy colours; a failed or non-numeric value MUST show `USD --`.
- **FR-007**: A search input with placeholder "Buscar..." and an accessible name MUST filter the operations: the text is applied after 500 ms of inactivity, blank text is not sent, the value is trimmed and limited to 100 characters, and a new search MUST reset to page 1.
- **FR-008**: From 992px the operations MUST be a table with columns "N° de comprobante", "Descripción", "Fecha", "Importe USD" (widths and colours per map §2.3), no sorting, no row action.
- **FR-009**: Below 992px the operations MUST be cards per map §2.5 (one column, two from 768px).
- **FR-010**: Page size MUST be 30. The table layout MUST show a pager with the Spanish labels of the Resolved section, previous/next buttons and a range `a – b de N`; the current page MUST be `?page=N` in the URL (invalid values mean page 1; a page beyond the last, answered 404 by the backend, shows page 1). A search change uses `replace`, a page change `push` on the browser history.
- **FR-011**: The card layout MUST start at the URL's page, show "Ver más" while more pages exist; pressing it MUST load the next page by number and append it (spinner while loading, double press ignored); it MUST reset when the page or search in the URL changes.
- **FR-012**: The amount MUST be printed as `USD 1,234.50` (two decimals, es-PE grouping), the description as sanitised HTML, the number and date as received.
- **FR-013**: An empty list MUST show "No hay resultados"; a failed load MUST show an error message with "Reintentar" without hiding header, search and chips.
- **FR-014**: The note "¿No tienes saldo disponible?" MUST show the copy, links and button of map §2.6; external links MUST open in a new tab with `rel="noopener noreferrer"`; "Recargar saldo" points to `/admin/recargar-saldo`.
- **FR-015**: All backend reads MUST go through the server with the session token from the httpOnly cookie (Server Component read, Server Action for "Ver más"); the browser MUST never see the token; every private call MUST skip the shared data cache.
- **FR-016**: An `ACCOUNT_STATEMENT_API_MODE` switch MUST decide between the real API (`live`, honoured only together with `AUTH_API_MODE=live`) and a deterministic mock for every other value, so no test or preview ever touches a real account; the constitution's env table and `env.example` MUST document it.
- **FR-017**: The payload parsing MUST be lenient (map §7.1): numbers or decimal strings, missing keys, `next` null/absent, `count` missing.
- **FR-018**: Layout MUST follow the source map (content max 888px; section paddings 40/32 and 80/80 from 992px; chips row from 576px; search 312px from 992px; 48px rhythm between the list, the note and the community banner), reusing the design tokens and shared components.
- **FR-019**: The Server Action MUST validate its input (page integer >= 2, search string), re-read the session and end the session on 401/403 like the 021 actions.
- **FR-020**: UI copy is Spanish and verbatim from the source map; identifiers, comments, tests and documentation are English.

### Key Entities

- **Operation**: `{ number, description (sanitised HTML), date (as received), amount }` — one row/card of the account statement.
- **OperationsPage**: `{ operations, count, page, pageSize, hasNext }` — one server page (`page` 1-based).
- **BalanceSummary**: `{ countable, available, inWarranty, sanctionEnd }` — the three chip values and the optional suspension end.
- **StatementQuery**: `{ page, search }` — parsed from the URL, invalid values normalised.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A guest opening the page reaches the login in one redirect and, after logging in, the page in one navigation, in 100% of the E2E runs.
- **SC-002**: A signed-in visitor finds a specific operation by searching in under 10 seconds and sees results without a full page reload.
- **SC-003**: With a 75-operation history a visitor reaches every operation using the pager (table) or "Ver más" (cards) with no duplicate or missing row.
- **SC-004**: The page carries zero indexable signals, never exposes the session token, and never renders unsanitised markup from the backend.
- **SC-005**: At 1440, 1024, 768 and 375 px there is no horizontal scroll and the layout matches the legacy geometry (content width, chip layout, search width, table column widths, paddings) within 2 px.
- **SC-006**: Every label and message listed in the source map appears verbatim; the documented decisions are the only differences.
- **SC-007**: All existing E2E suites keep passing; unit coverage of the new and changed files is at least 80%.

## Assumptions

- The authenticated payloads of `GET /billing/operations/` and `GET /billing/balance/` (beyond `available`, `is_sanctioned`, `sanction_end` already consumed by earlier features) could not be observed (no credentials, and none may be used); they are modelled from the legacy code and read leniently. A maintainer must compare one real response before enabling `ACCOUNT_STATEMENT_API_MODE=live`.
- The backend page size is 30 (the legacy client sends only `page`).
- The admin shell, guard, `/api/auth/expired`, session handling and the header menu link already exist (021) and are reused unchanged.
- The other admin pages are out of scope; their links stay as they are.
- Search matches whatever the backend's `search` parameter matches; the client only forwards the text.
