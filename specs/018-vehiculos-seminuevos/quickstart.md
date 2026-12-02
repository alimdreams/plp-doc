# Quickstart: Vehículos seminuevos (curated collection page)

Contracts: [pages](./contracts/pages.md), [api](./contracts/api.md),
[route handlers](./contracts/route-handlers.md). Data and fixtures:
[data-model](./data-model.md) §8. Modes: 015 research R14 (unchanged).

## 1. Run

```bash
npm run dev                            # default: real collection read (empty on production), simulated favorites
npm run dev     # collection fixtures (8 items), no network to the auctions API
```

Manual checks (mock mode unless noted):
1. `/vehiculos-seminuevos` → one banner (no arrows), "Filtrar por empresa"
   with "Empresa" and price labels `Precio min: USD 2,500.00` / `Precio max:
   USD 92,500.00`, heading "Vehículos seminuevos", no intro paragraph, 8
   cards in fixture order; the sealed card reads "Finaliza" and has no
   heart; multiple cards show only visits; the PEN card shows `S/.`; the
   register banner and brands strip close the page.
2. Each card's image/"Participar" opens `/subastas/{uid}`,
   `/subastas-sobre-cerrado/{uid}` or `/subastas-multiples/{uid}` per its
   kind, and the detail loads.
3. "Empresa" → `RÍMAC SEGUROS (3)` → URL `?company=rimac-seguros`, 3 cards;
   release the price range → `&min=…&max=…` added, grid narrowed; a range
   excluding everything → "No hay resultados" with the filter bar still
   visible; reload, back/forward keep the state; "Limpiar filtro" → bare URL,
   8 cards.
4. Guest heart → `/auth/login` → back here. Log in as
   `postor-demo@pasalaposta.test`: the two liked fixtures load with filled
   hearts; toggling another heart fills it; a failing toggle rolls back with
   "No se pudo actualizar tus favoritos." (E2E rewrites the Server Action
   body to auction id 999, 015 convention).
5. Default mode (real reads, GET only): the page shows production's
   banner, the heading, "No hay resultados", no filter bar, then the
   register banner and brands strip.
6. Raw HTML (`curl -s localhost:3100/vehiculos-seminuevos?company=x`):
   title, description, canonical without params, OG tags, zero
   `application/ld+json` from this page; `/sitemap.xml` lists
   `/vehiculos-seminuevos`.

## 2. Tests

```bash
npx vitest run features/auctions app/\(public\)/vehiculos-seminuevos app/api/auctions app/__tests__
npx vitest run --coverage     # new collection files + generalised 015 files ≥ 80 % (target 100 %)
npx tsc --noEmit
npm run lint -- --max-warnings=0
```

## 3. Build + E2E (port 3100, never 3000)

```bash
npx next build && npx next start -p 3100 &
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/vehiculos-seminuevos.spec.ts e2e/subastas.spec.ts e2e/subastas-sobre-cerrado.spec.ts e2e/subastas-multiples.spec.ts
```
Stop the server only by the PID on `:3100` (`lsof -ti tcp:3100 | xargs
kill`), never `pkill` (the user's own `next dev` must survive).

`e2e/vehiculos-seminuevos.spec.ts` covers US1 (server-rendered grid, per-kind
card copy and links, home swiper banner, CTA + brands), US2
(company/price/combined/no-match/clear, reload + back/forward, legacy
`?type=company&id=` ignored), US3 (guest login round trip, preload,
toggle, rollback), US4 (raw-HTML metadata, sitemap), plus the SC-002
listener (no browser request to `*.pasalaposta.com`, no WebSocket). Each
stateful test logs in as its own `postor-<suffix>@pasalaposta.test`.
Collection-level empty/error states are unit-tested (research R12).

## 4. Parity (≤ 4 px, 1440/1024/768/375)

Default mode vs `https://www.pasalaposta.com/vehiculos-seminuevos` (empty
on 2026-09-25), GET only: banner, heading position, "No hay resultados".
Deliberate deltas (not failures): capitalised heading (Q2), register
banner + brands strip (Q3), banner is always the home swiper (research R7).

## 5. Lighthouse (mobile)

```bash
npx lighthouse http://localhost:3100/vehiculos-seminuevos --preset=perf --form-factor=mobile --output=json --output-path=./.lighthouse/vehiculos-seminuevos.json
```
Record the score in `tasks.md`, with production's for comparison.
