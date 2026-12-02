# Research: Mi estado de cuenta

Format: Decision / Rationale / Alternatives.

## R1. Route and shell
- **Decision**: page at `app/(admin)/admin/estado-cuenta/listado/page.tsx` inside the existing `(admin)` group (layout with header, footer, WhatsApp widget from 021). `next.config.ts` redirects `/admin/estado-cuenta`, `/admin/estado-cuenta/<other>` and deeper paths to `/admin/estado-cuenta/listado` (Angular `'**' → listado`), following the `/auth` redirect pattern.
- **Rationale**: map §1. Redirects run before the proxy, so a guest is redirected first to the listing and then guarded.
- **Alternatives**: a `page.tsx` at `/admin/estado-cuenta` that calls `redirect()` (an extra dynamic route for nothing).

## R2. Guard and session
- **Decision**: unchanged 021 mechanics: the proxy matcher already covers `/admin/:path*`; the page re-reads the session with `readSession()`, and a 401/403 from either read goes to `/api/auth/expired?returnUrl=<path+query>`.
- **Rationale**: FR-002; no new auth code. The `returnUrl` includes the query (`?page=2&search=x`) so the visitor returns to the same list.

## R3. Data flow
- **Decision**: the page awaits `searchParams`, parses `{page, search}` (`parseStatementQuery`), and `loadStatementPage(token, query)` runs `Promise.all([fetchBalance, fetchOperations])`. Operations result: `unauthorized | error | out-of-range | success`; the loader turns `out-of-range` (backend 404 on page > 1) into a second read of page 1 (same search). Balance failing is `null` (chips show `--`), not an error. Result union: `unauthorized | success {balance, operations: SectionState<OperationsPage>, query}`.
- **Rationale**: spec Resolved defaults and clarifications; parallel reads, no waterfall. Balance and list fail independently.
- **Alternatives**: client fetching with TanStack Query (needs a Route Handler and a loading state for data required to paint); one combined endpoint (does not exist).

## R4. URL as state, navigation
- **Decision**: `StatementNavigationProvider` (client) wraps the toolbar and the view; it exposes `pending` and `navigate(query, "push" | "replace")` using `useTransition` + `router.push/replace(statementHref(query))`. Search uses `replace` (and drops `page`), the pager uses `push`. The search box debounces 500 ms with a timer, compares with the current URL value and ignores unchanged text.
- **Rationale**: clarifications Q1; `useTransition` keeps the old list visible with `aria-busy` while the server re-renders, and gives `pending` for the skeleton/spinner state.
- **Alternatives**: `<Link>` pager only (the pending state would be lost); `useSearchParams` (forces Suspense; the page is dynamic anyway, but the server already knows the query).

## R5. Table vs cards
- **Decision**: `OperationsView` renders both trees; the table wrapper is `hidden min-[992px]:block`, the cards wrapper `min-[992px]:hidden`. Tests assert both exist and the classes; e2e asserts visibility per viewport.
- **Rationale**: the legacy switches on a JS flag (`isDesktop`); CSS avoids a hydration mismatch and a layout jump. The 992px breakpoint is arbitrary on purpose (the same reason as `PageContainer`).
- **Alternatives**: `matchMedia` in an effect (flash of the wrong layout on SSR); render only one on the server by user-agent sniffing (fragile).

## R6. "Ver más"
- **Decision**: `OperationsCards` (client) keeps `extra: Operation[]`, `nextPage`, `hasNext`, `loading`; the container renders it with `key={page + "|" + search}` so any URL change resets it. Pressing it calls the Server Action `loadMoreOperations({page, search})`; `unauthenticated` → `useSessionExpired`; `validation`/`unknown` → toast "Error al procesar datos" and the link stays. A `loadingRef` ignores a double press.
- **Rationale**: clarification Q2 (starts at the URL's page), FR-011/FR-019; never follows an API-provided absolute `next` URL (SSRF/open-fetch risk, map §4).
- **Alternatives**: a Route Handler with `fetch` from the client (more surface, same result).

## R7. Description HTML
- **Decision**: the server mapper applies `sanitizeRichText` (existing allowlist: inline text tags, lists, links) to `description`; the components use `dangerouslySetInnerHTML` only with that sanitised string and a comment stating it. A blank description stays empty (the legacy prints nothing).
- **Rationale**: map §7.3; Angular's `DomSanitizer` drops scripts/styles. `sanitize-html` is server-only, so sanitising in the mapper (server) keeps it out of the client bundle.
- **Alternatives**: sanitise in the browser (bundle weight, XSS on a hydration bug); strip all tags (loses `<b>`/`<br>`).

## R8. Money and numbers
- **Decision**: `formatUsd(value)`: `Number()` for numbers and numeric strings; `Intl.NumberFormat("es-PE", {min/max 2})` → `USD 1,234.50`; `null`/`NaN` → `USD --`. `toAmount` lives in the mapper (numbers or decimal strings, else `null`).
- **Rationale**: Angular `number:'1.2-2'` with `es-PE` (map §2.2); clarification Q5.
- **Alternatives**: `toFixed` (no grouping).

## R9. Pagination model
- **Decision**: `PAGE_SIZE = 30`; `OperationsPage {operations, count, page, hasNext}`; `count` from the response, else derived (`(page-1)*30 + rows` when `hasNext` is false, else `page*30 + 1`). Range: `start = (page-1)*30+1`, `end = start + rows - 1`, empty → `0 de 0`. Previous disabled on page 1; next disabled when `!hasNext`. `hasNext` = `next` is a non-empty string.
- **Rationale**: map §5 and §7.2; lenient when `count` is missing.

## R10. Mock backend and mode
- **Decision**: `ACCOUNT_STATEMENT_API_MODE` (`mode.ts`): `live` only with `AUTH_API_MODE=live`, otherwise the mock, one warning like `PROFILE_API_MODE`. Deterministic fixtures (75 operations for the default and per-user tokens; empty list and zero balances for `mock-token-zero-balance`; the suspension end for `mock-token-sanctioned`; 4 operations for `mock-token-company`; unknown/expired tokens 403), search on number/description/date (case-insensitive), `error-servidor` → 500, page beyond the last → 404 `{detail: "Página inválida."}`.
- **Rationale**: same as 014/016/021; nothing touches a real account. Known-token detection reuses `mockBalance`.

## R11. Env row
`ACCOUNT_STATEMENT_API_MODE`: `live` only in production and only with `AUTH_API_MODE=live`; otherwise the mock answers the balance summary and the operations list (deterministic, no network). Constitution 1.1.9 → 1.1.10 and `env.example`.

## R12. noindex and metadata
`metadata = { title: "Estado de cuenta | Pasa La Posta", description: <site default>, robots: { index: false, follow: false } }`; no canonical/Open Graph; robots.ts already disallows `/admin`; the sitemap has no admin entries (021 tests already assert it).

## R13. Layout numbers
From map §2: sanction section padding-top 40, bar `bg #f93232`, px 25/py 12, radius 8; section `min-h-[70vh]`, py 40/32, 80/80 from 992; wrapper max 888; header title 28px/128.5%/-0.25px/500 (mb 8), subtitle 14px/142% `#545c75`; content pt 16 (32 from 992); toolbar column-reverse gap 16 / row space-between end from 992; search 100% / 312px from 992, `#f6f7f9`, radius 60, padding `15 15 15 48`; chips flex column gap 8 / row gap 12 from 576, `flex-1` below 992, 100% below 576; table header 40px radius 8 mb 8 `#2556f0`, white 12px; rows min 48, odd white/even `#f6f7f9`, first/last radius 8, cells 12px justified; column widths 150/auto/110/180; table content padding `32 0 40`; note pt 40 from 992, title 16px/500 mb 16, list 12px `#545c75` justified, button `#2556f0` pill min 240 from 992; community banner 48/24 (shared).

## R14. Risks
1. Real payloads unobserved: lenient mapper unit-tested with variants (numbers/strings, missing keys, no `count`); live enabling needs a maintainer check.
2. Backend page size assumed 30; a different size still paginates correctly on full pages (count based).
3. Search semantics unknown (forwarded as is).
4. Parity screenshots limited to shell/guest redirect on production; the authenticated page is compared against the SCSS numbers of the map.
5. Both layouts in the DOM duplicate the row markup (30 rows × 2); acceptable, noindex page.
