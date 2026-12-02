# Quickstart: Historial de facturación

Contracts: [pages](./contracts/pages.md), [api](./contracts/api.md), [actions](./contracts/actions.md); data: [data-model](./data-model.md).

## 1. Run and manual checks (mock, port 4000 only)

```bash
AUTH_API_MODE= BILLING_API_MODE= npx next build && AUTH_API_MODE= BILLING_API_MODE= npx next start -p 4000
```

1. Guest: open `/admin/historial-facturacion` -> `/auth/login?returnUrl=%2Fadmin%2Fhistorial-facturacion`; log in with any credentials -> back on the page.
2. Desktop: table with 30 rows, PDF icon links on most rows (none on rows 7-9 of the fixture, which lack or have unsafe links), pager `1 – 30 de 45`.
3. Search `F001-00045`: one row; `sin-resultados`: "No hay resultados"; `error-servidor`: error with "Reintentar".
4. Mobile: cards with "Descargar", "Ver más" appends the rest and disappears.
5. `saldo-cero@pasalaposta.test`: empty; `empresa@pasalaposta.test`: 4 rows.
6. `/admin/historial-facturacion/x` lands on the page; raw HTML has `noindex, nofollow`.

## 2. Gates

```bash
npx vitest run && npx vitest run --coverage && npx tsc --noEmit && npm run lint -- --max-warnings=0 && npx next build
PLAYWRIGHT_BASE_URL=http://localhost:4000 npx playwright test e2e/historial-facturacion.spec.ts --repeat-each=3
```

Stop the server only by the PID listening on `:4000` (`lsof -ti tcp:4000`, then `kill <pid>`); never `pkill`.

## 3. Parity and Lighthouse

Production (GET only): guest redirect and shell at 1440/1024/768/375; the authenticated page against the SCSS numbers of the source map (§2). Lighthouse mobile on the page with the mock `plp_session` cookie.
