# Research: Historial de facturación

Format: Decision / Rationale / Alternatives.

## R1. Route and shell
- **Decision**: `app/(admin)/admin/historial-facturacion/page.tsx` in the existing group; `next.config.ts` redirect `/admin/historial-facturacion/:rest+` -> `/admin/historial-facturacion` (Angular child `'**' -> ''`).
- **Rationale**: map §1. The header menu href was verified equal to the legacy path; no other hand-off exists (map §0).

## R2. Guard and session
- **Decision**: unchanged 021/022 mechanics (proxy matcher, `readSession()`, `/api/auth/expired?returnUrl=<path+query>`).

## R3. Data flow
- **Decision**: `loadBillingPage(token, query)` reads `GET /billing/invoices/?page=N[&search=Q]`. Result union `unauthorized | success {query, invoices: SectionState<InvoicesPage>}`; a 404 with `page > 1` is `out-of-range` and re-reads page 1 of the same search.
- **Rationale**: spec Clarifications; single read, fails as a whole (no balance here).

## R4. URL as state
- **Decision**: as 022 R4: `BillingNavigationProvider` with `useTransition`; search `replace` (drops page), pager `push`; 500 ms debounce on `input`.

## R5. Table vs cards
- **Decision**: both trees rendered, CSS shows one (`hidden min-[992px]:block` / `min-[992px]:hidden`), as 022 R5.

## R6. "Ver más"
- **Decision**: Server Action `loadMoreInvoices({page, search})`, next page BY NUMBER, remount by `key`, double press ignored (022 R6). Never follows a payload URL.

## R7. Description
- **Decision**: the mapper keeps `description` (raw text, for the table, escaped by React) and `descriptionHtml` (`sanitizeRichText`, for the card). Legacy parity (map §2.2/§2.4).

## R8. Money
- **Decision**: `formatUsd` = `USD ` + `Intl.NumberFormat("es-PE", 2 decimals)`, `USD --` when not numeric; same output for table and cards (Clarifications). Verified against Angular's es-PE data: separators `.`/`,`, pattern `¤ #,##0.00`, USD printed as the code.

## R9. Document links (security)
- **Decision**: `resolveDocumentUrl(raw, { allowFixtures })` in `lib/document-url.ts`, called only by the server mapper: string, trimmed, <= 2048 chars; parsed with `new URL`; `protocol === "https:"`, no username/password, no explicit port other than default, hostname (lower-case) equal to or a subdomain of `pasalaposta.com`, or equal to `plp-statics.s3.amazonaws.com`; returns the normalised `href` or `null`. When `allowFixtures` (mode not live) a path matching `^/mock/billing/[a-z0-9-]+\.pdf$` is accepted as is. Components receive `documentUrl: string | null` and never a raw payload value; `DocumentLink` renders `<a target="_blank" rel="noopener noreferrer">`.
- **Rationale**: spec FR-012, map §5; suffix matching uses `endsWith("." + host)` to avoid `evilpasalaposta.com`.
- **Alternatives**: proxying downloads through a route handler (more surface; legacy opened the URL directly); trusting any https (phishing surface).

## R10. Mock backend and fixtures
- **Decision**: deterministic and stateless (read-only). 45 invoices for default/per-user tokens: numbers `F001-00045`..`F001-00001`; descriptions alternate plain text and text with markup (`<b>`/`<br>` to exercise both renderings); dates `DD/MM/2026`; amounts alternate numbers/decimal strings and signs; `file`: `/mock/billing/factura-demo.pdf` or `/mock/billing/boleta-demo.pdf` for most; invoice 7 has no `file`, invoice 8 `file: "http://evil.example/x.pdf"` and invoice 9 `javascript:alert(1)` (both must render no link). `mock-token-zero-balance`: empty; `mock-token-company`: 4; expired/unknown: 403; search over number/description/date; `error-servidor` -> 500; page beyond the last -> 404. Fixture PDFs are two tiny static files in `public/mock/billing/`.
- **Rationale**: `allowFixtures` is `!isLiveBillingApi()`, so a live payload can never use the fixture prefix; zero external calls.

## R11. Mode and env row
- **Decision**: `BILLING_API_MODE` (`live` only with `AUTH_API_MODE=live`, else mock, one warning). Constitution 1.1.12 -> 1.1.13 and `env.example`, appended after 024's rows.

## R12. Metadata
`{ title: "Historial de facturación | Pasa La Posta", description: <site default>, robots: noindex, nofollow }`.

## R13. Layout numbers
From map §2: section pt 40 / pb 32 (80/80 from 992), no min-height; wrapper max 888; header pb 16 (32 from 992); title 28px/128.5%/-0.25px/500; subtitle 14px/142% `#545c75` pt 8; search as 022; table content padding `32 0 40`; header row 40px `#2556f0` radius 8 mb 8; body rows min 48, striped, cells 12px justified; columns: number and amount flex, description exactly 400, date max 110, link max 80 right-aligned; PDF icon 16.8x20.6 `#2556f0`; card as 022 plus the "Descargar" link (icon 13.3x16.3 `#212121`, text 12px `#2556f0` underlined, ml 8); community banner 48/24 (shared).

## R14. Risks
1. Real payload and document host unobserved: lenient mapper, host allowlist is one constant, maintainer checks one real response before `live`.
2. Backend page size assumed 30.
3. Legacy header inconsistency ("N° de cuenta" vs "N° de comprobante") kept verbatim.
4. Parity screenshots limited to shell/guest redirect on production; the authenticated page is compared with the SCSS numbers.
