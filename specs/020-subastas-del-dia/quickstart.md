# Quickstart: Subastas del día (curated collection page)

Contracts: [pages](./contracts/pages.md), [api](./contracts/api.md),
[route handlers](./contracts/route-handlers.md); data:
[data-model](./data-model.md) §8. Everything else as 018's quickstart.

## 1. Run and manual checks

```bash
npm run dev     # today fixtures (7 items)
```

1. `/subastas-del-dia` -> the home swiper with 3 banners (arrows,
   dots), "Filtrar por empresa", heading "Subastas del día", 7 cards
   in fixture order (sealed card "Finaliza" without heart; multiple cards
   hide offers/participants, online cards show them; one PEN card `S/.`), register banner + brands strip.
2. Each card opens its kind's detail (`/subastas/`, `/subastas-sobre-cerrado/`,
   `/subastas-multiples/`).
3. Company menu `RÍMAC SEGUROS (3)`, `PASA LA POSTA (2)`, `PACÍFICO SEGUROS (2)`; price range; no-match; clear.
4. Favorites as 018 (liked fixtures load filled).
5. Default mode (real read, GET only): banner, heading, "No hay resultados".
6. Raw HTML: title, description, canonical without params, OG; `/sitemap.xml`
   lists both collection pages.

## 2. Tests and gates

```bash
npx vitest run
npx vitest run --coverage
npx tsc --noEmit
npm run lint -- --max-warnings=0
npx next build && npx next start -p 3400 &
PLAYWRIGHT_BASE_URL=http://localhost:3400 npx playwright test e2e/subastas-del-dia.spec.ts e2e/vehiculos-seminuevos.spec.ts e2e/subastas.spec.ts e2e/subastas-sobre-cerrado.spec.ts e2e/subastas-multiples.spec.ts
```

Stop the server only by the PID listening on `:3400`
(`lsof -ti tcp:3400 | xargs kill`); never `pkill`.

## 3. Parity and Lighthouse

Default mode vs `https://www.pasalaposta.com/subastas-del-dia` (populated
on 2026-09-25: 6 items), GET only, at 1440/1024/768/375: banner, filter bar, heading, cards (dynamic data: compare structure and geometry, not item content). Deliberate deltas as 018. Lighthouse (mobile):
`npx lighthouse http://localhost:3400/subastas-del-dia --preset=perf --form-factor=mobile --output=json --output-path=./.lighthouse/subastas-del-dia.json`.
