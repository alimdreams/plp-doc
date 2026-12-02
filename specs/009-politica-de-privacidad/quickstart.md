# Quickstart: validar "Política de privacidad"

## Prerrequisitos

- `npm install` (el repo usa `package-lock.json`). La feature no agrega
  dependencias.
- El puerto 3000 lo suele ocupar el `pnpm dev` del usuario, así que las
  validaciones de build usan el 3100.
- No hace falta `NEXT_PUBLIC_API_URL` para esta página (no usa la API).

## 1. Tests unitarios, cobertura y lint

```bash
npx vitest run
npx vitest run --coverage   # features/privacy-policies ≥ 80%; shared y core sin bajar
npm run lint                # cero warnings
npx tsc --noEmit -p .
```

## 2. Build y servidor de producción

```bash
npx next build              # /politica-de-privacidad debe salir ○ (Static), sin revalidación
npx next start -p 3100
```

## 3. Contenido y SEO sin JavaScript

```bash
URL=http://localhost:3100/politica-de-privacidad
curl -s $URL | rg -o '<title>[^<]*</title>|rel="canonical"[^>]*|property="og:url"[^>]*|"@type":"WebPage"|<h1[^>]*>'
curl -s $URL | rg -o '<h2[^>]*>' | wc -l                          # 15
curl -s $URL | rg -c 'api\.pasalaposta\.com|id="S:0"|aria-busy'   # 0
curl -s $URL | rg -o '15\. CONTACTO|nos puede contactar mediante el link'
curl -s http://localhost:3100/sitemap.xml | rg politica-de-privacidad
```

Esperado: título "Política de privacidad | Pasa La Posta", canónica y
`og:url` `…/politica-de-privacidad` (no el home), un único `<h1>`, 15 `<h2>`,
JSON-LD `WebPage` con la URL canónica y el texto completo en el HTML
(contract §2–§4).

## 4. E2E

```bash
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/politica-de-privacidad.spec.ts
```

Cubre: un `h1`, 15 `h2` en orden, orden de encabezados h1 → h2 → h3, último
párrafo, banner de comunidad antes del footer, enlace "Políticas de
privacidad" del footer (desde `/preguntas-frecuentes`), sin desplazamiento
lateral a 375 y 320px, sin JavaScript
(todo visible, sin esqueleto) y ningún pedido del navegador a
`api.pasalaposta.com` (`afterEach`).

## 5. Paridad contra producción

Medir contra `https://www.pasalaposta.com/politica-de-privacidad` a 1440,
1024, 768 y 375px (harness base: `capture.cjs` del scratchpad
`privacidad/`). Posiciones relativas al inicio de la sección. Abortar
cualquier pedido no-GET a `api.pasalaposta.com`. Tolerancia: 4px o menos
por bloque (SC-002). Bloques y valores de referencia en research R8,
incluidos los estilos computados de `h1`, `p` y títulos de sección.

## 6. Regresión

```bash
npx vitest run shared core app features
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/quienes-somos.spec.ts e2e/como-participar.spec.ts e2e/apoyo-social.spec.ts e2e/preguntas-frecuentes.spec.ts
```

Esta feature agrega `shared/components/legal-document.tsx` (nuevo, sin
consumidores previos) y cambia `app/sitemap.ts` y `vitest.config.ts`; no
modifica ningún archivo existente de `shared/` ni `core/`.

## 7. Lighthouse

Mobile y desktop contra el build (3100) y contra producción. CLS ≤ 0,1
(SC-006), accesibilidad sin errores propios de la página, incluido
`heading-order` (SC-003), SEO sin faltantes de metadatos (SC-004).
