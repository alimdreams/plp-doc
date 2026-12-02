# Quickstart: validar "Cómo participar"

## Prerrequisitos

- `.env.local` con `NEXT_PUBLIC_API_URL=https://api.pasalaposta.com/api`.
- `npm install`. El repo usa `package-lock.json`.
- El puerto 3000 lo suele ocupar el `pnpm dev` del usuario, así que las
  validaciones de build usan el 3100.

## 1. Tests unitarios, cobertura y lint

```bash
npx vitest run
npx vitest run --coverage   # features/participate, features/about y shared ≥ 80%
npm run lint                # cero warnings
npx tsc --noEmit -p .
```

## 2. Build y servidor de producción

```bash
npx next build              # /como-participar debe salir ○ (Static) con revalidación de 1h
npx next start -p 3100
```

## 3. Contenido y SEO sin JavaScript

```bash
curl -s http://localhost:3100/como-participar | rg -o '<title>[^<]*</title>|rel="canonical"[^>]*|role="tab"|youtube.com/embed/[A-Za-z0-9_-]{11}'
curl -s http://localhost:3100/sitemap.xml | rg como-participar
```

- Se espera el título y la canónica.
- Deben aparecer 3 `role="tab"` y el embed del video principal.
- El texto del primer paso debe estar en el HTML inicial.

## 4. Interacción (E2E)

```bash
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/como-participar.spec.ts
```

El E2E cubre:
- Cambiar de pestaña cambia el texto sin hacer pedidos de red.
- Pulsar una tarjeta abre el modal con el iframe.
- Escape cierra el modal y el iframe desaparece.
- No hay pedidos del navegador a `api.pasalaposta.com`.

## 5. Paridad contra producción

Medir contra `https://www.pasalaposta.com/como-participar` a 1440, 1024 y
375px, en tamaños y posiciones verticales relativas al banner. Tolerancia:
4px o menos por bloque (SC-002).

## 6. Regresión de 003

```bash
npx vitest run features/about shared core
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/quienes-somos.spec.ts
```

`/quienes-somos` debe seguir idéntica, porque se movieron sus componentes a
`shared/` y `core/` (research R3).
