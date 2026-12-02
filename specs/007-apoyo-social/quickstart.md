# Quickstart: validar "Apoyo social"

## Prerrequisitos

- `.env.local` con `NEXT_PUBLIC_API_URL=https://api.pasalaposta.com/api`.
- `npm install`. El repo usa `package-lock.json`; esta feature no agrega
  dependencias.
- El puerto 3000 lo suele ocupar el `pnpm dev` del usuario, así que las
  validaciones de build usan el 3100.

## 1. Tests unitarios, cobertura y lint

```bash
npx vitest run
npx vitest run --coverage   # features/social-support ≥ 80%; shared, core, participate y about sin bajar de 80%
npm run lint                # cero warnings
npx tsc --noEmit -p .
```

## 2. Build y servidor de producción

```bash
npx next build              # /apoyo-social debe salir ○ (Static) con revalidación de 1h
npx next start -p 3100
```

## 3. Contenido y SEO sin JavaScript

```bash
curl -s http://localhost:3100/apoyo-social | rg -o '<title>[^<]*</title>|rel="canonical"[^>]*|property="og:url"[^>]*|application/ld\+json|<h1[^>]*>|UNA MARCA CON PROP'
curl -s http://localhost:3100/apoyo-social | rg -c '<h3'   # 24
curl -s http://localhost:3100/sitemap.xml | rg apoyo-social
```

- Título "Apoyo Social | Pasa La Posta", canónica y `og:url`
  `…/apoyo-social` (no el home), un único `<h1>` y el JSON-LD.
- El texto de "Apoyo social" y los 24 títulos están en el HTML inicial.

## 4. Interacción (E2E)

```bash
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/apoyo-social.spec.ts
```

El E2E cubre:
- Orden y cantidad de tarjetas (primera "Pasa La Posta y Pachamama Raymi").
- Abrir un video: `role="dialog"` con título e iframe `embed/`; Escape lo
  cierra, el iframe desaparece y el foco vuelve a la tarjeta.
- Abrir un artículo con teclado (Enter): diálogo sin iframe, con la
  descripción; cierre con el botón "Cerrar".
- A 375px el diálogo ocupa la pantalla completa.
- No hay pedidos del navegador a `api.pasalaposta.com`.

## 5. Paridad contra producción

Medir contra `https://www.pasalaposta.com/apoyo-social` a 1440, 1024, 768 y
375px (página completa y modal abierto: un video y un artículo), en
tamaños y posiciones relativas al banner. Abortar cualquier pedido no-GET a
`api.pasalaposta.com`. Tolerancia: 4px o menos por bloque (SC-002). Valores
de referencia en research R12.

## 6. Regresión de 003 y 004

```bash
npx vitest run features/about features/participate shared core
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/quienes-somos.spec.ts e2e/como-participar.spec.ts
```

`/quienes-somos` y `/como-participar` deben seguir idénticas: se movieron
`VideoCard`, `formatPublicationDate` y `serializeJsonLd`, y `PageBanner` ganó
una prop opcional (research R4, R5).
