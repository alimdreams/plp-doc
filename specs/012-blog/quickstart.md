# Quickstart: validate "Blog"

## Prerequisites

- `.env.local` with `NEXT_PUBLIC_API_URL` (production API, read-only use).
- Port 3000 belongs to the user's dev server: never kill or use it for
  tests. Use a production build on port 3100.

## 1. Unit and component tests

```bash
npx vitest run features/blog "app/(public)/blog" app/__tests__/sitemap.test.ts
npx vitest run --coverage   # features/blog/** ≥ 80% (target 100%)
```

Expected: all green; the data test proves 62 posts, 2 categories, unique
slugs, 58 "subastas" posts, 4 without date/category, every image present
under `public/images/blog/`.

## 2. Static gates

```bash
npx tsc --noEmit -p .
npm run lint -- --max-warnings=0
npm run build   # /blog static (ISR 1h), /blog/[slug] 62 SSG pages
```

## 3. Run the build

```bash
PORT=3100 npm run start   # background; stop only this process when done
```

Manual checks on `http://localhost:3100`:
1. `/blog`: featured article, "Categoría" chips, 9 cards; "Ver más
   contenido" ×6 → 62 cards and the button disappears.
2. Click "Subastas" → `?categoria=subastas`, chip active, 9 cards; `?categoria=video`
   → "No hay resultados".
3. Open a card → article; badge → filtered list; "Artículo siguiente" →
   next article (≥768px); carousel drags.
4. `/blog/no-existe` → 404.
5. View source: title, canonical, OG, JSON-LD (`Blog` / `BlogPosting`),
   the first 9 cards and the full article body are in the HTML.
6. DevTools network: no request from the browser to `api.pasalaposta.com`.
7. `/sitemap.xml` lists `/blog` and 62 articles.

## 4. E2E

```bash
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/blog.spec.ts
```

## 5. Parity

Run the survey script (`<scratchpad>/survey.mjs`) against production and
against `http://localhost:3100` at 1440/1024/768/375 and diff the boxes
relative to `main` (target ≤1px; intended differences in research R11).

## 6. Clean up

Stop the 3100 server; remove temporary scripts; `git checkout --
test-results` if Playwright changed it.
