# Quickstart: Multiple auctions — company terms and conditions

Contracts: [pages](./contracts/pages.md), [api](./contracts/api.md),
[route handlers](./contracts/route-handlers.md). Data and fixtures:
[data-model](./data-model.md) §6. Modes: 015 research R14 (unchanged, no new
variable). Fixture uid prefix `P = 00000000-0000-4000-a000-0000000000`.

## 0. Gate (T001) — before any PDF UI

```bash
npm i pdfjs-dist@6.4.299
# throwaway page renders public/mock/terms/bases-administrativas.pdf in a canvas
npx next build && npx next start -p 3100
```
Pass = build succeeds, the worker loads (no console error), page 1 paints,
and the viewer reports scroll-end. Fail → fallbacks in research R2; if all
fail, stop and report. Remove the throwaway page afterwards.

## 1. Run

```bash
npm run dev                               # real public reads; simulated Bearer reads (entry check) and writes
npm run dev        # fixtures for auctions + companies + PDFs, no network
```
`AUCTIONS_API_MODE=live` only in production with `AUTH_API_MODE=live`.
Log in as `postor-demo@pasalaposta.test` (any password in mock auth).

## 2. Manual checks (mock mode)

**Detail — Participar Ahora** (open `/subastas-multiples/{P}c1`, etc.):
1. Guest, `c1` → "Participar Ahora" → `/auth/login`, no request to
   `/api/auctions/multiple-rooms/…`, no spinner.
2. Signed in, `c1` (text terms): press → spinner on the button → dialog
   "Términos y condiciones"; checkbox disabled; scroll to the bottom →
   checkbox enabled; tick → "Aceptar" enabled; accept → not-found page at
   `/sala-subasta-multiple/pasa-la-posta` (room out of scope). DevTools →
   Local Storage has `pasalaposta-storage.multiple.pasa-la-posta` =
   `"YYYY-MM-DD"` (today, Lima).
3. Go back, press again → no dialog (balance still checked: Network shows
   the `allowed` call), navigation happens.
4. Edit the stored date to yesterday → press → dialog again.
5. `c2` (company 63, PDF): title "BASES ADMINISTRATIVAS", spinner
   "Cargando documento", 6 pages fit the width, no horizontal scrollbar;
   checkbox enabled only at the last page; Esc and outside click do nothing;
   "X" closes and records nothing.
6. `c4` (broken PDF + text): dialog falls back to the text. `c5` (broken
   PDF, no text): message "No se pudo cargar el documento.", only "X" works.
7. `c3` (no terms, empty `purchase_condition`): "Advertencia" with
   "Aceptar" **and** "Cancelar"; nothing recorded.
8. `c6` (short terms): checkbox enabled immediately.
9. `c7` → "Saldo insuficiente" (only "Aceptar"; link →
   `/admin/recargar-saldo`); no terms dialog. `c8` → same dialog. `c9` →
   "Mensaje: No se pudo validar tu participación. Inténtalo nuevamente.";
   the button works again.
10. Double-click quickly on `c1` → one `allowed` request, one dialog, one
    navigation.
11. Keyboard only: Tab reaches "X", checkbox, "Aceptar"; focus returns to
    the button after closing.

**List — company header**:
12. `/subastas-multiples?type=company&id=63` → card with logo, name,
    description and button "BASES ADMINISTRATIVAS"; the grid is unchanged.
    `id=62` → button "Ver términos y condiciones". `id=64` → name only, no
    button, no broken image. `id=60..` similar to 62.
13. Button → read-only dialog (no checkbox/"Aceptar"; Esc and outside click
    close it). PDF company opens with the PDF.
14. `…?type=company&id=71` (800 ms company read) → button visible at once;
    press → disabled with spinner; dialog opens when the answer arrives.
15. `…?type=company&id=9001` → card from the filter data, no button after the
    failed read; pressing before it fails clears the spinner and opens
    nothing.
16. `…?type=category&id=…`, no filter, `?date=…` → default "Subastas
    Múltiple" heading and intro.
17. 375/768/1024/1440 px against the Angular app: card layout (stacked →
    row with divider), logo size, dialog width, footer controls.

## 3. Tests

```bash
npx vitest run features/auctions core/auth app shared
npx vitest run --coverage     # new/changed files ≥ 80 % (target 100 %)
npx tsc --noEmit
npm run lint -- --max-warnings=0
```
`pdfjs-dist` is mocked in unit tests; real rendering only in e2e.

## 4. Build + E2E (port 3100, never 3000)

```bash
npx next build && npx next start -p 3100 &
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/subastas-multiples.spec.ts e2e/subastas.spec.ts e2e/subastas-sobre-cerrado.spec.ts
```
Stop the server only by the PID on `:3100` (`lsof -ti tcp:3100 | xargs
kill`), never by name.

`e2e/subastas-multiples.spec.ts` adds: US1 (guest redirect, full accept
flow with text and PDF, record, skip on second press, next-day re-ask with a
mocked clock, double press, "X" without recording), US2 (the four failure
dialogs), US3 (PDF load, fallback, end-of-document gating, 375 px layout,
keyboard), US4/US5 (header states, pending, failure, default heading),
US6 (prefetch request observed once, retry after a failed prefetch), and a
zero-production-requests assertion (SC-006).

## 5. Pre-release checks against real services (read-only)

- With a real session in a non-production build pointed at the real API
  (`AUCTIONS_API_MODE=live` + `AUTH_API_MODE=live` only in a sandbox the
  owner provides): confirm `GET /multiple/{slug}/allowed/` returns
  `has_balance` for a funded and an unfunded account (spec Assumption;
  research R6). Not part of the automated suite.
- Open a company with a real PDF (BBVA) on `www.pasalaposta.com` or after the
  backend lifts the CORS restriction: the real file must render; on any other
  origin expect the failure message (known limitation, research R1).
- Compare the example detail `6cfd67f5-d229-4d34-a5c5-fe6740bd35a7` (BBVA)
  and `/subastas-multiples?type=company&id=315` with the Angular app side by
  side.
