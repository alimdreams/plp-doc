# Quickstart: validar "Quiero vender"

## Prerrequisitos

- `.env.local`:
  - `NEXT_PUBLIC_API_URL=https://api.pasalaposta.com/api`;
  - `WANT_TO_SELL_SUBMIT_MODE` **sin definir** (o `mock`), así nunca se
    envían solicitudes reales;
  - `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` opcional, con la clave de producción
    como default.
- `npm install` (agrega `react-hook-form`, `zod`, `@hookform/resolvers` y
  `react-imask`).
- Las validaciones del build van en el puerto 3100, porque el 3000 lo usa el
  `pnpm dev` del usuario.

## 1. Tests, lint y typecheck

```bash
npx vitest run --coverage
npm run lint
npx tsc --noEmit -p .
```

## 2. Build

```bash
npx next build && npx next start -p 3100
```

- `/quiero-vender/paso/[step]` debe ser dinámica, porque depende de la
  cookie vía `proxy`.

## 3. Guard de pasos, sin navegador

```bash
curl -sI http://localhost:3100/quiero-vender            | rg -i location   # → /quiero-vender/paso/1
curl -sI http://localhost:3100/quiero-vender/paso/3     | rg -i location   # → /quiero-vender/paso/1
curl -sI -b "wts_progress=1" http://localhost:3100/quiero-vender/paso/3 | rg -i location  # → /paso/2
curl -sI http://localhost:3100/quiero-vender/paso/abc   | rg -i location   # → /paso/1
curl -sI http://localhost:3100/quiero-vender/paso/9     | rg -i location   # → /paso/1
curl -sI -b "wts_progress=2" http://localhost:3100/quiero-vender/paso/3 | rg -i '^HTTP'  # → 200
# Placeholder de persona jurídica en el HTML del servidor (4 skeletons más):
curl -s -b "wts_progress=2; wts_person=2" http://localhost:3100/quiero-vender/paso/3 | rg -o 'data-slot="skeleton"' | wc -l
curl -s  http://localhost:3100/quiero-vender/paso/1 | rg -o '<title>[^<]*</title>|rel="canonical"[^>]*'
curl -s  -b "wts_progress=2" http://localhost:3100/quiero-vender/paso/3 | rg -o 'noindex'
```

## 4. Flujo completo (E2E con el backend simulado)

```bash
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/quiero-vender.spec.ts --workers=1
```

El E2E cubre:
- **Persona natural**: pasos 1 → 2 → 3, envío, llegada a `/gracias/1` y
  borrador limpio.
- **Persona jurídica**: exige los campos de empresa y llega a `/gracias/2`.
- **Recarga y "Anterior"**: conservan los datos.
- **Envío rechazado** (`rechazo@pasalaposta.test`): toast con el mensaje,
  datos intactos.
- **Error general** (`error@pasalaposta.test`): toast "Error al procesar
  datos".
- **Guard por URL**: `/paso/3` sin avance y `/paso/9` → `/paso/1`.

En todos los casos, el reCAPTCHA se simula interceptando `api.js`.

## 5. Paridad contra producción

Medir `/quiero-vender/paso/1`, `/2` y `/3` (natural y jurídica) contra
`https://www.pasalaposta.com` a 1440 y 375px. En producción, para llegar a
los pasos 2 y 3 hay que completar los anteriores, **sin enviar nunca** el
paso 3. Tolerancia: 4px o menos por bloque (SC-005).

## Notas para el PR

- **Producción necesita `WANT_TO_SELL_SUBMIT_MODE=live`**. Con la variable
  sin definir (o cualquier otro valor) el envío usa el backend simulado y
  **no crea solicitudes reales**. En preview/staging debe quedar sin definir.
- **Cookies nuevas** (ambas `httpOnly`, `sameSite=lax`,
  `path=/quiero-vender`, `secure` en producción, 30 días):
  - `wts_progress` (`0`–`2`): último paso completado; la lee `proxy.ts` para
    el guard de pasos.
  - `wts_person` (`1` | `2`): tipo de persona elegido en el paso 1; solo
    dimensiona el placeholder del paso 3 en el servidor (sin CLS).
  - Ambas se borran tras un envío aceptado.
- Durante los tests nunca se llamó a `POST /api/want_to_sell/`: los
  unitarios mockean `httpClient.post` (el modo `live` solo se prueba con ese
  mock) y el E2E corre con el modo sin definir; el backend simulado se
  reconoce porque acepta el token falso `test-token` y responde el mensaje
  fijo de `rechazo@pasalaposta.test`.
