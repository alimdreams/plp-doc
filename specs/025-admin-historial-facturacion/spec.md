# Feature Specification: Historial de facturación (private billing history page)

**Feature Branch**: `025-admin-historial-facturacion` (no git branch is created; the directory name is the identifier)

**Created**: 2026-09-26

**Status**: Draft

**Input**: Migrate the private "Historial de facturación" page (`/admin/historial-facturacion`) of the legacy Angular app. A signed-in bidder searches and browses the history of their invoices and receipts (a paginated table on wide screens, a card list with "Ver más" on narrow ones) and opens each document's link. It reuses the admin shell, the guest guard and the session handling built by `021-admin-perfil`, and the list mechanics of `022-admin-estado-cuenta-listado`. Only this page is in scope; the other `/admin/*` pages stay unmigrated. Behaviour, columns, copy, endpoint and formats were taken from the legacy code and from GET-only production checks of 2026-09-26 (see `specs/_source-maps/admin-billing-history.md`, cited as "map §n").

## Clarifications

### Session 2026-09-26

No human was available; each question was answered with "faithful parity with the legacy behaviour" where the legacy is clear, and with the safest option otherwise.

- Q: Which hosts may a document link point to, given the real invoice host was never observed? → A: `pasalaposta.com`, any of its subdomains, and `plp-statics.s3.amazonaws.com` (the hosts the site already trusts for media), `https` only, no embedded credentials; one constant to extend after a maintainer checks a real payload. Safest: an unknown host silently loses its link rather than exposing the visitor to an arbitrary destination. FR-012, Assumptions.
- Q: How does the mock serve documents if links must be `https` on an allowlisted host? → A: The mock returns same-origin relative paths under `/mock/billing/` (static PDF fixtures); the validator accepts exactly that prefix only when the mode is not `live`, so a live payload can never use it. No external call is ever made. FR-012, FR-014.
- Q: What does the link icon in the table announce, since the legacy icon has no text? → A: An accessible name "Descargar comprobante <number>" (visual unchanged: icon only in the table, icon + "Descargar" in the card). FR-012.
- Q: How is a negative amount printed (the legacy table's currency pipe gave `-USD 10.00`, its cards `USD -10.00`)? → A: One formatter for both layouts, `USD -10.00`, identical to the 022 sibling and to the legacy cards; the two legacy outputs disagree, and consistency beats reproducing an accident. FR-010.
- Q: Is the description HTML in the table as in the cards? → A: No: exact legacy parity, plain text in the table (React escapes it) and sanitised HTML in the card. Product may unify later; nothing is invented. FR-010.
- Q: The shared community banner uses an `h3`; how are heading levels kept in order without changing shared components? → A: A visually hidden `h2` ("Listado de facturas y comprobantes") precedes the list. Invisible, not in the legacy, keeps h1 -> h2 -> h3 (Lighthouse `heading-order`). FR-001.
- Q: Where does a search go when the URL has a page above 1 or the payload's `next` points to an unknown page (legacy mobile bug of reusing `next`)? → A: A new search is always page 1 of the list root; "Ver más" requests the next page number, never a payload URL. FR-005, FR-009.

## Resolved while writing this spec (informed defaults)

- The page has no balances, no sanction bar and no help note: header, search, list, community banner (map §2).
- The table is shown from 992px, the card list below (legacy `isDesktop`, map §2.2); both trees are rendered and CSS shows one, so there is no hydration mismatch.
- The page number and the search text live in the URL (`?page=N&search=Q`): server-rendered, shareable, back button works. A new search always returns to page 1 (map §2.1).
- The mobile "Ver más" fetches the next page **by number** through a Server Action, never by following an absolute `next` URL from a payload (map §4).
- Errors are visible (message + "Reintentar"); "No hay resultados" is shown for an empty list on both layouts (map §7).
- The paginator copy is Spanish (`Elementos por página`, `1 – 30 de 120`, "Página anterior"/"Página siguiente"); the legacy showed Angular Material's English defaults by omission (map §2.3).
- Search is applied 500 ms after the last change on `input` events, forwarding only non-blank text; the field gets an accessible name (legacy: `keyup` only, no label).
- Copy is verbatim, including the legacy inconsistencies: placeholder `Buscar`, table header "N° de cuenta" but card label "N° de comprobante", header "Importe USD$" (map §2.2, §8.4).
- Description is plain text in the table and sanitised HTML in the card, as the legacy (map §2.2, §2.4).
- Document links come only from the API, are validated on the server (https, no credentials, allowlisted host) and opened with `target="_blank"` and `rel="noopener noreferrer"`; a missing or rejected link shows no link at all (map §5).
- Guests and rejected sessions follow the 021 rules; `/admin/historial-facturacion/<anything>` redirects to `/admin/historial-facturacion` (Angular `'**' → ''`).
- The header menu item "Facturación" already points to `/admin/historial-facturacion` (verified, map §0); no other hand-off exists.
- Mock reserved values (never a real account): any mock login sees a deterministic list of 45 documents (two pages), most with a local fixture PDF, one without a link and two whose payload link is unsafe (`http:` and `javascript:`, both rejected); `saldo-cero@pasalaposta.test` sees an empty list; `empresa@pasalaposta.test` sees a short list; searching `sin-resultados` gives an empty result and `error-servidor` a server error; an expired token is rejected (403).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See my invoices and receipts (Priority: P1)

A signed-in visitor opens "Facturación" from the account menu. They see the title "Historial de facturación", the subtitle "Accede a un registro detallado de tus facturas y pagos anteriores." and the list of their documents with number, description, date, amount in USD and a link to the document when one exists.

**Why this priority**: it is the whole purpose of the page and the reason the menu link exists.

**Independent Test**: sign in with the mock backend, open `/admin/historial-facturacion`; the first page of 30 documents is listed with amounts as `USD 1,234.50`.

**Acceptance Scenarios**:

1. **Given** a signed-in visitor on a viewport of 992px or more, **When** the page loads, **Then** a table with the headers "N° de cuenta", "Descripción", "Fecha", "Importe USD$" and an unlabelled link column lists up to 30 documents.
2. **Given** a viewport below 992px, **When** the page loads, **Then** the documents are cards ("Fecha de movimiento", "N° de comprobante", "Importe", "Descripción de la operación", plus "Descargar" when there is a link), one column below 768px and two from 768px.
3. **Given** a row with a valid document link, **Then** the table shows a blue PDF icon link and the card a "Descargar" link, both opening the document in a new tab; a row without a link shows neither.
4. **Given** a card description with markup (bold, line breaks), **Then** it is shown formatted; scripts, styles and event handlers are never rendered. In the table the same description is shown as plain text.
5. **Given** no documents, **Then** "No hay resultados" is shown in place of the rows.

---

### User Story 2 - Guests are sent to the login and come back (Priority: P1)

A visitor without a session opening `/admin/historial-facturacion` is sent to `/auth/login` carrying the page they wanted and lands back on it after logging in (021 guard, unchanged).

**Why this priority**: the page is private; it cannot ship unguarded.

**Independent Test**: with no cookies open the page; the URL becomes `/auth/login?returnUrl=%2Fadmin%2Fhistorial-facturacion`; after login the page opens.

**Acceptance Scenarios**:

1. **Given** no session, **When** opening the page, **Then** the visitor is redirected to `/auth/login?returnUrl=<encoded path and query>` before any private data renders.
2. **Given** a session the API rejects (401/403), **When** the page loads, **Then** the session is cleared and the visitor goes to the login with the same `returnUrl`.
3. **Given** the page, **Then** it is `noindex, nofollow`, absent from the sitemap, with title `Historial de facturación | Pasa La Posta`.
4. **Given** `/admin/historial-facturacion/x` (any child), **Then** the visitor lands on `/admin/historial-facturacion`.
5. **Given** the header account menu, **Then** "Facturación" leads to this page.

---

### User Story 3 - Search my documents (Priority: P2)

The visitor types in the search box ("Buscar") and the list filters after a short pause; clearing the text shows everything again.

**Why this priority**: the way to find one document in a long history.

**Independent Test**: type a term the mock recognises; only matching rows remain, the URL carries `search`, and the pager restarts at page 1.

**Acceptance Scenarios**:

1. **Given** the list on page 2, **When** the visitor types a term, **Then** 500 ms after the last keystroke the list shows the first page of results and the URL has `search=<term>` without `page`.
2. **Given** a search, **When** it is cleared, **Then** the unfiltered first page returns and `search` leaves the URL.
3. **Given** a search with no results, **Then** "No hay resultados" is shown and the pager shows `0 de 0`.
4. **Given** a URL opened with `?search=abc`, **Then** the input is prefilled and the list filtered.
5. **Given** blank or whitespace-only text, **Then** no filter is sent.

---

### User Story 4 - Browse pages (table) and load more (cards) (Priority: P2)

On wide screens a pager under the table shows "Elementos por página: 30", the range "1 – 30 de N" and previous/next buttons; on narrow screens a "Ver más" link under the cards appends the next page.

**Why this priority**: histories are longer than one page.

**Independent Test**: with the 45-document mock, next goes to `?page=2` (rows 31-45); on a phone viewport "Ver más" appends rows 31-45 and disappears.

**Acceptance Scenarios**:

1. **Given** the table, **When** next is pressed, **Then** the URL becomes `?page=2`, rows 31-45 show and the range reads `31 – 45 de 45`; previous is disabled on page 1 and next on the last page.
2. **Given** the cards, **When** "Ver más" is pressed, **Then** a spinner replaces the link while the next page loads and its cards are appended; the link disappears when there is no next page.
3. **Given** a page number malformed or out of range in the URL, **Then** the first page is shown.
4. **Given** the visitor changes the search on the cards layout, **Then** the appended cards are discarded and the first page of the new search is shown.

---

### User Story 5 - Documents open safely (Priority: P1)

Whatever the API sends as a document link, the visitor is never sent somewhere unsafe: only secure links to trusted hosts become clickable, and they open in a new tab without access to the page.

**Why this priority**: the link comes from a payload; rendering it blindly is an injection and phishing surface (map §5).

**Acceptance Scenarios**:

1. **Given** a link with `javascript:`, `data:`, `http:`, embedded credentials, a relative path, garbage, or an untrusted host, **Then** no link is rendered for that row and the rest of the row is unaffected.
2. **Given** a valid link, **Then** it opens in a new tab with `rel="noopener noreferrer"`.
3. **Given** the mock backend, **Then** links point to local fixture files and the tests make no external call.

### Edge Cases

- The invoices call fails: a message with "Reintentar" replaces the list; header and search stay.
- Slow load: `loading.tsx` shows a skeleton of the page; while a page or search change loads, the list area shows a pending state (skeleton rows on the table, "Procesando" spinner on cards).
- Amounts arrive as numbers or decimal strings; missing or non-numeric values are shown as `USD --`.
- `date` and `number` are printed as received; `file` missing, null, empty or non-string means no link.
- Extra unknown keys are ignored; `results` missing is an error; `count` missing is derived from the rows.
- A double click on "Ver más" while loading is ignored.
- `?page=` with letters, zero, negative, decimal or huge numbers is page 1; a valid but out-of-range page (backend 404) shows page 1.
- A very long `search` is limited to 100 characters.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `/admin/historial-facturacion` MUST render for a signed-in visitor inside the shared admin shell followed by the community banner, with the structure of the source map (§2).
- **FR-002**: Guests MUST be redirected to `/auth/login?returnUrl=<encoded path and query>` and the page MUST re-check the session on the server; a 401/403 from the API MUST clear the session and redirect to login with the same `returnUrl` (reusing `/api/auth/expired`).
- **FR-003**: The page MUST be `noindex, nofollow`, absent from the sitemap, with title `Historial de facturación | Pasa La Posta` and the site's default description; children of the path MUST redirect to `/admin/historial-facturacion`.
- **FR-004**: The header MUST show the `h1` "Historial de facturación" and the subtitle "Accede a un registro detallado de tus facturas y pagos anteriores.".
- **FR-005**: A search input with placeholder "Buscar" and an accessible name MUST filter the documents: applied after 500 ms of inactivity, blank text not sent, trimmed and limited to 100 characters, and a new search MUST reset to page 1.
- **FR-006**: From 992px the documents MUST be a table with columns "N° de cuenta", "Descripción", "Fecha", "Importe USD$" and a link column (widths per map §2.2), no sorting, no row action.
- **FR-007**: Below 992px the documents MUST be cards per map §2.4 (one column, two from 768px).
- **FR-008**: Page size MUST be 30. The table layout MUST show a pager with the Spanish labels of the Resolved section, previous/next buttons and a range `a – b de N`; the current page MUST be `?page=N` (invalid means page 1; a page beyond the last shows page 1). A search change uses `replace`, a page change `push` on the browser history.
- **FR-009**: The card layout MUST start at the URL's page, show "Ver más" while more pages exist; pressing it MUST load the next page by number and append it (spinner while loading, double press ignored); it MUST reset when the page or search in the URL changes.
- **FR-010**: The amount MUST be printed as `USD 1,234.50` (two decimals, es-PE grouping) in both layouts; the card description as sanitised HTML, the table description as plain text, number and date as received.
- **FR-011**: An empty list MUST show "No hay resultados"; a failed load MUST show an error message with "Reintentar" without hiding header and search.
- **FR-012**: A document link MUST come only from the API's `file` value, be validated on the server before reaching any component (absolute `https:` URL, no credentials, hostname `pasalaposta.com`, a subdomain of it, or `plp-statics.s3.amazonaws.com`; the mock alone may use same-origin fixture paths under `/mock/billing/`), and be rendered with `target="_blank"` and `rel="noopener noreferrer"`. Any other value MUST render no link. The table link MUST have an accessible name.
- **FR-013**: All backend reads MUST go through the server with the session token from the httpOnly cookie (Server Component read, Server Action for "Ver más"); the browser MUST never see the token; every private call MUST skip the shared data cache.
- **FR-014**: A `BILLING_API_MODE` switch MUST decide between the real API (`live`, honoured only together with `AUTH_API_MODE=live`) and a deterministic mock for every other value, so no test or preview touches a real account; the mock's documents MUST be local fixture files and the mock MUST make no external call; the constitution's env table and `env.example` MUST document it.
- **FR-015**: The payload parsing MUST be lenient (map §8.1): numbers or decimal strings, missing keys, `next` null/absent, `count` missing.
- **FR-016**: Layout MUST follow the source map (content max 888px; section paddings 40/32 and 80/80 from 992px; search 312px from 992px; 48px rhythm between the list and the community banner), reusing the design tokens and shared components.
- **FR-017**: The Server Action MUST validate its input (page integer >= 2, search string), re-read the session and end the session on 401/403 like the 021 actions.
- **FR-018**: UI copy is Spanish and verbatim from the source map; identifiers, comments, tests and documentation are English.

### Key Entities

- **Invoice**: `{ number, description (raw text) , descriptionHtml (sanitised), date (as received), amount, documentUrl (validated or null) }` — one row/card.
- **InvoicesPage**: `{ invoices, count, page, hasNext }` — one server page (`page` 1-based).
- **InvoicesQuery**: `{ page, search }` — parsed from the URL, invalid values normalised.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A guest opening the page reaches the login in one redirect and, after logging in, the page in one navigation, in 100% of the E2E runs.
- **SC-002**: A signed-in visitor finds a specific document by searching in under 10 seconds and sees results without a full page reload.
- **SC-003**: With a 45-document history a visitor reaches every document using the pager (table) or "Ver más" (cards) with no duplicate or missing row.
- **SC-004**: The page carries zero indexable signals, never exposes the session token, never renders unsanitised markup, and 100% of unsafe document links from a payload are dropped.
- **SC-005**: At 1440, 1024, 768 and 375 px there is no horizontal scroll and the layout matches the legacy geometry within 2 px.
- **SC-006**: Every label and message listed in the source map appears verbatim; the documented decisions are the only differences.
- **SC-007**: All existing E2E suites keep passing; unit coverage of the new and changed files is at least 80%.

## Assumptions

- The authenticated payload of `GET /billing/invoices/` could not be observed (no credentials, and none may be used); it is modelled from the legacy code and read leniently. A maintainer must compare one real response, in particular the `file` value and its host, before enabling `BILLING_API_MODE=live`.
- The backend page size is 30 (the legacy client sends only `page`).
- The admin shell, guard, `/api/auth/expired`, session handling and the header menu link already exist (021) and are reused unchanged.
- The other admin pages are out of scope; their links stay as they are.
- Search matches whatever the backend's `search` parameter matches.
