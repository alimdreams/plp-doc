# Quickstart: Vehículos siniestrados (curated collection page)

Contracts: [pages](./contracts/pages.md), [api](./contracts/api.md),
[route handlers](./contracts/route-handlers.md); data:
[data-model](./data-model.md) §8. Everything else as 018's quickstart.

## 1. Run and manual checks

```bash
npm run dev     # siniestrados fixtures (7 items)
```

1. `/vehiculos-siniestrados` -> the home swiper with 3 banners (arrows,
   dots), "Filtrar por empresa", heading "Vehículos siniestrados", 7 cards
   in fixture order (sealed card "Finaliza" without heart; multiple cards
   visits only; two PEN cards `S/.`), register banner + brands strip.
2. Each card opens its kind's detail (`/subastas/`, `/subastas-sobre-cerrado/`,
   `/subastas-multiples/`).
3. Company menu: `PASA LA POSTA (3)`, `PACÍFICO SEGUROS (2)`,
   `RÍMAC SEGUROS (1)`, `MAPFRE SEGUROS (1)`; price range; no-match; clear.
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
npx next build && npx next start -p 3300 &
PLAYWRIGHT_BASE_URL=http://localhost:3300 npx playwright test e2e/vehiculos-siniestrados.spec.ts e2e/vehiculos-seminuevos.spec.ts e2e/subastas.spec.ts e2e/subastas-sobre-cerrado.spec.ts e2e/subastas-multiples.spec.ts
```

Stop the server only by the PID listening on `:3300`
(`lsof -ti tcp:3300 | xargs kill`); never `pkill`.

## 3. Parity and Lighthouse

Default mode vs `https://www.pasalaposta.com/vehiculos-siniestrados` (empty
on 2026-09-25), GET only, at 1440/1024/768/375: banner, heading, empty
state. Deliberate deltas as 018. Lighthouse (mobile):
`npx lighthouse http://localhost:3300/vehiculos-siniestrados --preset=perf --form-factor=mobile --output=json --output-path=./.lighthouse/vehiculos-siniestrados.json`.
