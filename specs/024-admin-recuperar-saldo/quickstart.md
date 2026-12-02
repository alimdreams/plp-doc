# Quickstart: Recuperar saldo

Contracts: [pages](./contracts/pages.md), [api](./contracts/api.md), [actions](./contracts/actions.md); data: [data-model](./data-model.md).

## 1. Run and manual checks (mock, port 3900 only)

```bash
AUTH_API_MODE= RECOVER_API_MODE= npx next build && AUTH_API_MODE= RECOVER_API_MODE= npx next start -p 3900
```

1. Guest: `/admin/recuperar-saldo` -> `/auth/login?returnUrl=%2Fadmin%2Frecuperar-saldo`; log in with any credentials -> back on the form.
2. Choose BCP -> hint "Cuentas en dólares y soles" and both currencies; choose another bank -> "Solo cuentas en dólares", USD only.
3. Fill account `12345678901234`, CCI 20 digits, amount `1000` (shows `USD 1,000`), "Guardar cambios" -> dialog -> "Aceptar" -> "Tu datos fueron enviados exitosamente" -> empty form.
4. Amount above the balance (e.g. `5000`) -> toast "El monto solicitado supera tu saldo disponible."; a second `500` after a `1000` -> backend message "Saldo insuficiente para procesar la devolución.".
5. Account `1111111111` -> validation toast; `9999999999` -> "Error al procesar datos".

## 2. Tests and gates

```bash
npx vitest run
npx vitest run --coverage
npx tsc --noEmit
npm run lint -- --max-warnings=0
npx next build
PLAYWRIGHT_BASE_URL=http://localhost:3900 npx playwright test e2e/recuperar-saldo.spec.ts --repeat-each=3
```

Stop the server only by the PID listening on `:3900` (`lsof -ti tcp:3900`, then `kill <pid>`); never `pkill`.

## 3. Parity and Lighthouse

Legacy SCSS numbers of the map at 1440/1024/768/375 (Playwright script on the mock cookie); Lighthouse mobile on `/admin/recuperar-saldo` with the mock `plp_session` cookie.
