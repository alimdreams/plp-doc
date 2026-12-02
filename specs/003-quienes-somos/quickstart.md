# Quickstart: validar "Quiénes somos"

## Prerrequisitos

- `.env.local` con `NEXT_PUBLIC_API_URL=https://api.pasalaposta.com/api`.
- `NEXT_PUBLIC_SITE_URL` vacío o definido: el fallback debe dar
  `https://www.pasalaposta.com` (R8).
- `pnpm install` (incluye `sanitize-html`).

## 1. Tests unitarios y cobertura

```bash
pnpm vitest run features/about shared core
pnpm vitest run --coverage   # features/about y shared ≥ 80% statements/branches
```

## 2. Lint sin warnings

```bash
pnpm lint
```

## 3. Render real contra la API de producción

```bash
pnpm dev
```

- Abrir `http://localhost:3000/quienes-somos`.
- A 1440px debe verse:
  - el banner de escritorio;
  - la tarjeta neutra con el texto a la izquierda y la imagen a la derecha;
  - "Nuestro Propósito" con su foto;
  - el banner de WhatsApp;
  - el footer.
- A 375px debe verse el banner mobile y los bloques apilados.
- Los párrafos no deben verse a 24pt: se ignoran los estilos en línea.

## 4. SEO sin JavaScript

```bash
curl -s http://localhost:3000/quienes-somos | rg -o '<title>[^<]*</title>|rel="canonical"[^>]*|application/ld\+json'
curl -s http://localhost:3000/sitemap.xml | rg quienes-somos
```

- Se espera el título `Quienes somos | Pasa La Posta` y una canónica que
  termine en `/quienes-somos`.
- El JSON-LD debe estar presente.
- `¿Quiénes somos?` debe estar en el HTML inicial.

## 5. Estado de error y reintento sin CORS

- Apuntar temporalmente `NEXT_PUBLIC_API_URL` a un host inválido y
  reiniciar.
- Se espera el mensaje de error con el botón "Reintentar". El banner de
  WhatsApp y el layout deben seguir visibles.
- En DevTools > Network, al pulsar "Reintentar" no debe haber ninguna
  petición del navegador a `api.pasalaposta.com`, solo el refresh RSC a
  `localhost`.

## 6. Paridad contra producción

- Comparar lado a lado con `https://www.pasalaposta.com/quienes-somos` a
  1440px y 375px, midiendo con `getBoundingClientRect()`.
- Tolerancia: 4px o menos por bloque (SC-002).

## 7. Rendimiento (SC-003)

Medir sobre el build de producción; `pnpm dev` da números falsos.

```bash
pnpm build && pnpm start
npx lighthouse http://localhost:3000/quienes-somos --form-factor=mobile --only-categories=performance
```

- Se espera un LCP de 2,5 s o menos.
