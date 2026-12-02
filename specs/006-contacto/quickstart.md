# Quickstart: validar "Contacto"

## Prerrequisitos

- `.env.local`:
  - `NEXT_PUBLIC_API_URL=https://api.pasalaposta.com/api`;
  - `CONTACT_SUBMIT_MODE=` **vacía** (o `mock`), así nunca se envían
    mensajes reales; lo mismo para `WANT_TO_SELL_SUBMIT_MODE`;
  - `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` opcional, con la clave de producción
    como default.
- `npm install` (sin dependencias nuevas).
- Las validaciones del build van en el puerto 3100, porque el 3000 lo usa el
  `pnpm dev` del usuario.

## 1. Tests, lint y typecheck

```bash
npx vitest run --coverage     # ≥80% en features/contact/**; shared/** y want-to-sell siguen ≥80%
npm run lint                  # cero warnings
npx tsc --noEmit -p .
```

## 2. Regresión de "Quiero vender" (refactor a `shared/`)

```bash
npx vitest run features/want-to-sell shared
```

Y, con el build del paso 3 levantado:

```bash
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/quiero-vender.spec.ts --workers=1
```

Todo debe quedar en verde, sin tocar las aserciones de `005` (SC-007).

## 3. Build y HTML servido, sin navegador

```bash
npx next build && npx next start -p 3100
```

- `/contacto` y `/contacto/gracias` deben salir estáticas con ISR (1 h).

```bash
curl -s http://localhost:3100/contacto | rg -o '<title>[^<]*</title>|rel="canonical"[^>]*|property="og:url"[^>]*'
#   → Contacto | Pasa La Posta · https://www.pasalaposta.com/contacto (canónica y og:url)
curl -s http://localhost:3100/contacto | rg -o 'Nombres|Apellidos completos|Enviar datos|Imagen-45' | sort -u
curl -s http://localhost:3100/contacto/gracias | rg -o 'noindex|¡GRACIAS!|REGRESAR A INICIO' | sort -u
curl -s http://localhost:3100/sitemap.xml | rg -o '<loc>[^<]*contacto[^<]*</loc>'
#   → solo /contacto (no /contacto/gracias)
curl -s http://localhost:3100/contacto/gracias | rg -c '<header|<footer' # → sin coincidencias (sin chrome)
curl -s http://localhost:3100/contacto          | rg -c '<header|<footer' # → ≥ 1
```

## 4. Flujo completo (E2E con el backend simulado)

```bash
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/contacto.spec.ts --workers=1
```

El E2E cubre:
- **Envío válido**: completa los 7 campos, elige "DNI", resuelve el
  reCAPTCHA simulado, envía y llega a `/contacto/gracias` con "¡GRACIAS!".
- **Envío vacío**: los 8 mensajes exactos de `contracts/contact-api.md` §4 y
  foco en "Nombres"; ningún envío.
- **Formatos**: correo inválido, documento y teléfono no numéricos; correo
  en mayúsculas queda en minúsculas; contador "N / 500 caracteres max.".
- **Rechazo** (`rechazo@pasalaposta.test`): toast con el mensaje del
  simulado, datos intactos.
- **Error general** (`error@pasalaposta.test`): toast "Error al procesar
  datos", datos intactos.
- **Gracias directa**: `/contacto/gracias` abre sin haber enviado, sin
  header, footer ni widget.
- **Seguridad**: el navegador nunca pide `api.pasalaposta.com` ni
  `/contacts/`.

El reCAPTCHA se simula interceptando `api.js` (mismo stub que
`e2e/quiero-vender.spec.ts`).

## 5. Paridad contra producción

Medir `https://www.pasalaposta.com/contacto` y `/contacto/gracias` contra
`http://localhost:3100` a 1440, 1024, 768 y 375px: estado inicial, errores
tras enviar vacío y select abierto. **Nunca enviar en producción**: antes de
pulsar "Enviar datos" (para ver los errores), abortar cualquier POST:

```js
await page.route("**/api/contacts/**", (route) =>
  route.request().method() === "GET" ? route.continue() : route.abort(),
);
```

El envío vacío no llega a hacer el POST (el formulario es inválido), pero la
ruta abortada es la garantía. Tolerancia: 4px o menos por bloque (SC-005).

## Notas para el PR

- **Producción necesita `CONTACT_SUBMIT_MODE=live`**. Sin definir (o con
  cualquier otro valor) el envío usa el backend simulado y **no crea
  mensajes reales**. En preview/staging debe quedar sin definir
  (`.env.local` la trae vacía).
- Nunca se llamó a `POST https://api.pasalaposta.com/api/contacts/`: los
  unitarios mockean `httpClient.post` (el modo `live` solo se prueba con ese
  mock, vía `vi.stubEnv`); el E2E corre contra el build con el modo sin
  definir (el simulado acepta `test-token`, que el backend real rechazaría,
  y responde el mensaje fijo de `rechazo@pasalaposta.test`) y un `afterEach`
  falla si el navegador pide `api.pasalaposta.com` o `/contacts/`; la
  paridad contra producción aborta todo POST a `/contacts/` y solo pulsa
  "Enviar datos" con el formulario vacío (registro de POSTs: vacío).
- **Refactor a `shared/` que toca "Quiero vender"**: `OutlinedField`,
  `OutlinedSelect`, `Option`, `focusFirstInvalid`, `firstErrorMessage`, los
  mensajes/patrones de Angular y `Thanks` se movieron a `shared/`. Con la
  paridad de contacto aparecieron dos detalles de Material que también
  corrigen "Quiero vender" (medidos contra producción): el espacio inicial
  de cada mensaje de error (+3.3px, como `<mat-error> (*) … </mat-error>`)
  y el color de la flecha del select (gris, índigo con foco o abierto, rojo
  con error). Fuera de eso, `/quiero-vender` queda igual que antes del
  refactor (medido) y su E2E y unitarios siguen en verde.
- **Follow-up de constitución**: la Bitácora #7 dice "reCAPTCHA v2 vía
  `react-google-recaptcha`", pero contacto reutiliza el wrapper propio
  `shared/components/recaptcha.tsx` de `005` (plan.md, Complexity
  Tracking). Queda pendiente una enmienda PATCH que registre ese wrapper;
  no se hace en este PR.
