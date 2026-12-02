# Specs: sin modo mock

**Vigente desde esta versión: la aplicación no tiene modo mock.**

- Todas las llamadas a la API van a `NEXT_PUBLIC_API_URL`. El valor por defecto documentado es `https://qa-api.pasalaposta.com/api`. Para cambiar de ambiente se cambia solo esa variable.
- Se eliminaron los backends mock (`mocks/`, `mock-backend`, `mode.ts`), los fixtures, la pasarela de pago simulada, el canal de preoferta simulado y los scripts y PDF de mock de `public/mock/`.
- Se eliminaron las variables `AUTH_API_MODE`, `AUCTIONS_API_MODE`, `PROFILE_API_MODE`, `ACCOUNT_STATEMENT_API_MODE`, `RECHARGE_API_MODE`, `RECOVER_API_MODE`, `BILLING_API_MODE`, `MY_AUCTIONS_API_MODE`, `FAVORITES_API_MODE` y los `*_SUBMIT_MODE` de register, contact, complaints-book y want-to-sell.

## Cómo leer los documentos por feature

Las carpetas `specs/NNN-*` son el registro histórico de cada decisión. Donde describen modos mock, `*_API_MODE=live`, "mock backend", "fixtures" o "modo simulado", esa parte **queda superada** por lo anterior. Lo que sigue vigente es el contrato de la API (endpoints, payloads, estados, validaciones) y el comportamiento de la UI.

## Pendiente

- Los E2E de `e2e/` siguen escritos contra datos mock (ids de fixtures, cuentas de prueba, tokens `mock-token-…`). Hay que reescribirlos contra QA con cuentas y datos de prueba de ese ambiente.
- Las referencias a mock dentro de los documentos por feature se dejan como registro; no se reescriben una por una.
