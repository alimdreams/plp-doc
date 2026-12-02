# Quickstart: validar "Términos y condiciones"

## Prerrequisitos

- `npm install` (el repo usa `package-lock.json`). La feature no agrega
  dependencias.
- `NEXT_PUBLIC_API_URL=https://api.pasalaposta.com/api` (ya en `.env.local`,
  como `003`): el servidor pide `GET /terms/`.
- El puerto 3000 lo ocupa el servidor de desarrollo del usuario; las
  validaciones de build usan el 3100.

## 1. Tests unitarios, cobertura y lint

```bash
npx vitest run
npx vitest run --coverage   # features/terms-conditions ≥ 80%
npm run lint -- --max-warnings=0
npx tsc --noEmit -p .
```

## 2. Build y servidor de producción

```bash
npx next build              # /terminos-y-condiciones: ○ con Revalidate 1h
npx next start -p 3100
```

## 3. Contenido y SEO sin JavaScript

```bash
URL=http://localhost:3100/terminos-y-condiciones
curl -s $URL | rg -o '<title>[^<]*</title>|rel="canonical"[^>]*|property="og:url"[^>]*|"@type":"WebPage"|<h1[^>]*>[^<]*'
curl -s $URL | rg -o '<h2>[^<]*</h2>' | wc -l                     # 14 (texto actual; el payload RSC repite el HTML con otro escape)
curl -s $URL | rg -o 'href="mailto:info@pasalaposta.com"' | wc -l  # 2
curl -s $URL | rg -o 'api\.pasalaposta\.com|id="S:0"|aria-busy|style="' | wc -l   # 0
curl -s $URL | rg -o '15\. DATOS PERSONALES'
curl -s http://localhost:3100/sitemap.xml | rg terminos-y-condiciones
```

Esperado: título "Términos y condiciones | Pasa La Posta", canónica y
`og:url` `…/terminos-y-condiciones` (no el home), un único `<h1>`
"¡Términos y condiciones!", los títulos `h2`, los dos `mailto:`, JSON-LD
`WebPage` con la URL canónica y el texto completo en el HTML (contract
§2–§4).

## 4. E2E

```bash
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/terminos-y-condiciones.spec.ts
```

Cubre: un `h1`, primer título `h2`, orden h1 → h2… → h3, enlaces `mailto:`,
banner de comunidad antes del footer, enlace "Términos y condiciones" del
footer (desde `/preguntas-frecuentes`), sin desplazamiento lateral a 375 y
320px, sin JavaScript (todo visible, sin esqueleto) y ningún pedido del
navegador a `api.pasalaposta.com` (`afterEach`). El estado de error se
prueba a nivel unitario (research R10).

## 5. Paridad contra producción

Medir contra `https://www.pasalaposta.com/terminos-y-condiciones` a 1440,
1024, 768 y 375px con el harness de `009` adaptado (scratchpad
`terminos/`). Producción se renderiza en el cliente: esperar el contenido.
Abortar cualquier pedido no-GET a `api.pasalaposta.com`. Tolerancia: 4px o
menos por bloque y mismos cortes de línea (SC-002); texto idéntico
(SC-001, research R5). Incluye estilos de enlace (color, subrayado, hover).

## 6. Regresión

```bash
npx vitest run shared core app features
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test   # todas las specs
```

Esta feature no modifica `shared/` ni `core/`; cambia `app/sitemap.ts` y
`vitest.config.ts`.

## 7. Lighthouse

Mobile y desktop contra el build (3100) y contra producción. CLS ≤ 0,1
(SC-006), accesibilidad sin errores propios, incluido `heading-order`
(SC-003), SEO sin faltantes de metadatos (SC-004).
