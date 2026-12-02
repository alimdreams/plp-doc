# Quickstart: Mi estado de cuenta

Contracts: [pages](./contracts/pages.md), [api](./contracts/api.md), [actions](./contracts/actions.md); data: [data-model](./data-model.md).

## 1. Run and manual checks (mock, port 3700 only)

```bash
AUTH_API_MODE= ACCOUNT_STATEMENT_API_MODE= npx next build && AUTH_API_MODE= ACCOUNT_STATEMENT_API_MODE= npx next start -p 3700
```

1. Guest: open `http://localhost:3700/admin/estado-cuenta/listado` -> `/auth/login?returnUrl=%2Fadmin%2Festado-cuenta%2Flistado`; log in with any credentials -> back on the page.
2. Desktop (>= 992px): three chips (`USD 1,500.50`, `USD 1,234.50`, `USD 300.00`), table with 30 rows, pager `1 – 30 de 75`; next -> `?page=2`.
3. Type `Garantía` in the search: after ~0.5 s the list filters and the URL has `search=`; `sin-resultados` -> "No hay resultados"; `error-servidor` -> error with "Reintentar".
4. Mobile (< 992px): cards, "Ver más" appends 30 more, disappears at the end.
5. `sancionado@pasalaposta.test`: red bar "Cuenta suspendida hasta el: 31/12/2026". `saldo-cero@pasalaposta.test`: zero chips, "No hay resultados". `empresa@pasalaposta.test`: 4 rows.
6. `/admin/estado-cuenta` and `/admin/estado-cuenta/x` land on `/listado`; raw HTML has `<meta name="robots" content="noindex, nofollow">`.

## 2. Tests and gates

```bash
npx vitest run
npx vitest run --coverage
npx tsc --noEmit
npm run lint -- --max-warnings=0
npx next build
PLAYWRIGHT_BASE_URL=http://localhost:3700 npx playwright test e2e/estado-cuenta.spec.ts --repeat-each=3
```

Stop the server only by the PID listening on `:3700` (`lsof -ti tcp:3700`, then `kill <pid>`); never `pkill`.

## 3. Parity and Lighthouse

Production (GET only): guest redirect and shell at 1440/1024/768/375; the authenticated page against the legacy SCSS numbers of the source map (§2). Lighthouse mobile on `/admin/estado-cuenta/listado` with the mock `plp_session` cookie.
