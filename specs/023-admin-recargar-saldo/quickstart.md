# Quickstart: Recargar saldo

Contracts: [pages](./contracts/pages.md), [api](./contracts/api.md), [actions](./contracts/actions.md); data: [data-model](./data-model.md).

## 1. Run and manual checks (mock, port 3800 only)

```bash
AUTH_API_MODE= RECHARGE_API_MODE= npx next build && AUTH_API_MODE= RECHARGE_API_MODE= npx next start -p 3800
```

1. Guest: open `/admin/recargar-saldo` -> `/auth/login?returnUrl=%2Fadmin%2Frecargar-saldo`; log in with any credentials -> back on the form.
2. The notice modal opens; only its close button dismisses it. Twelve cards, "Total: USD 0", "Continuar" disabled.
3. Choose USD 104 -> `Total: USD 104`; "Continuar" -> dialog; "Aceptar" -> `/admin/recargar-saldo/checkout?id=1001`.
4. The simulated payment window opens; choose Aprobado -> `/admin/recargar-saldo/gracias/1001` ("Transacción exitosa"); repeat with Rechazado/Error -> `/error/<id>`; Pendiente -> "Pago en proceso".
5. `recarga-error@pasalaposta.test`: "Aceptar" shows "Error al procesar pago" inline.
6. Opening `/admin/recargar-saldo/checkout?id=999` directly -> back to the form; `/gracias/<failed id>` -> redirected to `/error/<id>`.

## 2. Tests and gates

```bash
npx vitest run
npx vitest run --coverage
npx tsc --noEmit
npm run lint -- --max-warnings=0
npx next build
PLAYWRIGHT_BASE_URL=http://localhost:3800 npx playwright test e2e/recargar-saldo.spec.ts --repeat-each=3
```

Stop the server only by the PID listening on `:3800` (`lsof -ti tcp:3800`, then `kill <pid>`); never `pkill`.

## 3. Parity and Lighthouse

Production (GET only): guest redirect and shell at 1440/1024/768/375; the authenticated pages against the legacy SCSS numbers of the source map. Lighthouse mobile on `/admin/recargar-saldo` with the mock `plp_session` cookie.
