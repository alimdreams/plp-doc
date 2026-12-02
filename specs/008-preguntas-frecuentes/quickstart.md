# Quickstart: validar "Preguntas frecuentes"

## Prerrequisitos

- `npm install`. El repo usa `package-lock.json`. La feature agrega
  `components/ui/accordion.tsx` con `npx shadcn@latest add accordion`
  (base-nova; `@base-ui/react` ya está instalado, sin dependencias nuevas).
- El puerto 3000 lo suele ocupar el `pnpm dev` del usuario, así que las
  validaciones de build usan el 3100.
- No hace falta `NEXT_PUBLIC_API_URL` para esta página (no usa la API).

## 1. Tests unitarios, cobertura y lint

```bash
npx vitest run
npx vitest run --coverage   # features/faq ≥ 80% (statements y branches); shared y core sin bajar
npm run lint                # cero warnings
npx tsc --noEmit -p .
```

## 2. Build y servidor de producción

```bash
npx next build              # /preguntas-frecuentes debe salir ○ (Static), sin revalidación
npx next start -p 3100
```

## 3. Contenido y SEO sin JavaScript

```bash
curl -s http://localhost:3100/preguntas-frecuentes | rg -o '<title>[^<]*</title>|rel="canonical"[^>]*|property="og:url"[^>]*|"@type":"FAQPage"|<h1[^>]*>'
curl -s http://localhost:3100/preguntas-frecuentes | rg -o '<h2[^>]*><button' | wc -l      # 27 (cada pregunta)
curl -s http://localhost:3100/preguntas-frecuentes | rg -o '"@type":"Question"' | wc -l  # 27
curl -s http://localhost:3100/preguntas-frecuentes | rg -c 'api\.pasalaposta\.com|id="S:0"'  # 0
curl -s http://localhost:3100/preguntas-frecuentes | rg -o 'Es un código de 6 dígitos'  # respuesta 5 presente
curl -s http://localhost:3100/sitemap.xml | rg preguntas-frecuentes
```

Esperado: título "Preguntas frecuentes | Pasa La Posta", canónica y `og:url`
`…/preguntas-frecuentes` (no el home), un único `<h1>`, JSON-LD `FAQPage`
con 27 preguntas y las 27 respuestas en el HTML (contract §2–§3).

## 4. Interacción (E2E)

```bash
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/preguntas-frecuentes.spec.ts
```

El E2E cubre:
- 27 preguntas en orden (primera "1. ¿Qué significa una subasta online?",
  última "27. ¿Cómo puedo donar…").
- Abrir la 1, abrir la 2 (la 1 se cierra), cerrar la 2 (ninguna abierta).
- Teclado: Tab hasta la 1, Enter abre, Espacio cierra; con la 8 abierta,
  Tab pasa por sus 3 enlaces antes de la 9.
- Enlaces de la respuesta 8: `mailto:` y `wa.me` con `target=_blank` y
  `rel="noopener noreferrer"`.
- Sin JavaScript: h1 y 27 preguntas visibles, 27 respuestas en el DOM, sin
  esqueleto.
- Ningún pedido del navegador a `api.pasalaposta.com` (`afterEach`).

## 5. Paridad contra producción

Medir contra `https://www.pasalaposta.com/preguntas-frecuentes` a 1440,
1024, 768 y 375px: todo cerrado, la 1 abierta, la 10 abierta, y
hover/foco de una pregunta. Posiciones relativas al inicio de la sección.
Abortar cualquier pedido no-GET a `api.pasalaposta.com`. Tolerancia: 4px o
menos por bloque (SC-002). Valores de referencia en research R10.

## 6. Regresión

```bash
npx vitest run shared core app features
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/quienes-somos.spec.ts e2e/como-participar.spec.ts e2e/apoyo-social.spec.ts
```

Esta feature no modifica `shared/` ni `core/`; cambia `app/sitemap.ts` y
agrega `components/ui/accordion.tsx`. Si durante la implementación se tocara
`RichText`, `BannerCta` o el limpiador, se repite la paridad rápida de las
páginas que los usan (FR-015, SC-008).

## 7. Lighthouse

Mobile y desktop contra el build (3100) y contra producción. CLS ≤ 0,1
(SC-007), accesibilidad sin errores (SC-004), SEO sin faltantes de
metadatos (SC-005).
