# Quickstart: Validate the Branded 404 Page

The expected results are listed in [contracts/not-found-page.md](./contracts/not-found-page.md).

## Prerequisites

- `pnpm install` done.
- For the missing-auction scenarios: `NEXT_PUBLIC_API_URL` points to a reachable backend. If it is
  missing, those scenarios skip and say why.
- The parallel task's `notFound()` calls are present in the three auction detail pages.

## 1. Unit and component tests

```bash
pnpm test -- features/not-found app/__tests__/not-found.test.tsx "app/(public)/__tests__/not-found.test.tsx"
pnpm test:coverage   # features/not-found and both not-found.tsx files must reach ≥ 80%
pnpm lint            # zero warnings
```

## 2. Production-mode end to end

```bash
pnpm test:e2e:not-found            # builds, starts on :3101, runs e2e/not-found
NOT_FOUND_E2E_PORT=3200 pnpm test:e2e:not-found   # if :3101 is busy
```

Do not run this suite at the same time as `pnpm test:e2e:revalidation`. Both build into `.next`.

Expected:

| Scenario | Expected |
|---|---|
| `/ruta-que-no-existe` | 404, branded page, no site header or footer, title `Página no encontrada | Pasa La Posta`, robots `noindex`, no canonical |
| `/subastas/not-a-uid` | 404, branded page |
| `/subastas/00000000-0000-4000-8000-000000000000` | 404, branded page (skipped if backend unreachable) |
| `/subastas-sobre-cerrado/00000000-0000-4000-8000-000000000000` | same |
| `/subastas-multiples/00000000-0000-4000-8000-000000000000` | same |
| 320 / 768 / 992 / 1440 px | no horizontal scroll |

## 3. Manual spot check

```bash
pnpm build && pnpm exec next start -p 3101
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3101/ruta-que-no-existe   # 404
curl -s http://127.0.0.1:3101/ruta-que-no-existe | rg -o '<title>[^<]*</title>|<meta name="robots"[^>]*>'
```

In a browser:
- Compare with `specs/037-pagina-404/illustration-draft.png`. The paddle's hole must blend into the
  surface, with no visible ellipse.
- Turn on VoiceOver. The illustration is not announced, and the heading reads "¡Ups... 404!".
- Block images in DevTools. The heading, subtitle and link remain.
- Click "Volver al inicio". You land on `/`.
