# Quickstart: Subastas múltiples (multiple-lot auction preview)

Contracts: [pages](./contracts/pages.md), [api](./contracts/api.md),
[route handlers](./contracts/route-handlers.md). Data and fixtures:
[data-model](./data-model.md) §6. Modes: 015 research R14 (unchanged).

## 1. Run

```bash
npm run dev                               # default: real reads, simulated multiple writes/Bearer reads
npm run dev        # auctions fixtures (online + sealed + multiple), no network to the auctions API
```
`AUCTIONS_API_MODE=live` only in production together with
`AUTH_API_MODE=live`. `AUTH_API_MODE` stays unset outside production.

Manual checks (mock mode):
1. `/subastas-multiples` → heading "Subastas Múltiple", 12 cards with
   `¡Empieza dentro de …!`, only `{n} Visitas` (no `Ofertas`/
   `Participantes`), favorite heart on every card, `S/.` on the PEN card;
   scroll → page 2 (12) → page 3 (5) then stop; filters, slider and
   "Limpiar filtro" stay on `/subastas-multiples`; `?date=1999-01-01` →
   "No hay resultados"; `?type=company&id=500` → error + "Reintentar";
   one `application/ld+json` script (multiple schema) in the HTML.
2. Open `…-a000-000000000001` as a guest → gallery, `{n} visitas` only,
   "Reservar visita" (WhatsApp, new tab), `Inicia en:` countdown, name +
   heart → login, `Subasta: …`, `USD {base_price}` with no label, fee tag,
   `Garantía USD …`; no promotions carousel even though this fixture has
   `banners`; no form, no confirmation dialog, no reservation button.
3. Log in as `postor-demo@pasalaposta.test`, reopen the same uid → heart
   toggles (optimistic, reverts + toast on a simulated failure); open
   `…-a000-0000000000a1` → heart loads pre-filled.
4. `…-a000-0000000000f1` with the clock 90 s before its start → countdown
   disappears at 60 s, start sound plays once, "Participar Ahora" appears
   in its place; press as a guest → `/auth/login` → back on this detail;
   press as `postor-demo@pasalaposta.test` → `/sala-subasta-multiple/{slug}`
   (resolves to the site's not-found page — the room is out of scope);
   double-click → exactly one navigation.
5. `…-a000-0000000000f2` (start already past) → started state immediately,
   no negative countdown, no flip animation. `…-a000-0000000000f3`
   (no company) → once started, "Participar Ahora" renders `aria-disabled`
   with no navigation for a logged-in visitor.
6. `…-a000-0000000000b1` → visit counter 500, detail still renders fully.
7. `/subastas-multiples/00000000-0000-4000-8000-000000000404` → `/`;
   `/subastas-multiples/{uid}/x` → `/subastas-multiples`;
   `…-8000-000000000500` → static 500 page.

## 2. Tests

```bash
npx vitest run features/auctions core/auth app shared features/home features/layout
npx vitest run --coverage        # features/auctions/**, app/api/auctions/**, app/(public)/subastas-multiples/** ≥ 80 % (target 100 %)
npx tsc --noEmit
npm run lint -- --max-warnings=0
```

## 3. Build + E2E (port 3100, never 3000)

```bash
npx next build && npx next start -p 3100 &
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/subastas-multiples.spec.ts e2e/subastas.spec.ts e2e/subastas-sobre-cerrado.spec.ts
```
Stop the server only by the PID listening on `:3100`
(`lsof -ti tcp:3100 | xargs kill`), never `pkill` by name (the user's own
`next dev` must survive).

`e2e/subastas-multiples.spec.ts` covers:
- US1: first render with 12 cards and exact card copy (badge ≥/< 992px,
  favorite heart, visits-only stats, PEN), each filter kind + URL +
  reload + back/forward staying on the route, slider, clear, infinite
  scroll across all 3 pages, empty, error + retry, banner + brands, one
  JSON-LD script matching `MULTIPLE_AUCTIONS_JSON_LD`.
- US2: blocks and header copy (`{n} visitas` only), "Reservar visita"
  WhatsApp link, `Inicia en:` countdown, guest heart → login → back, no
  promotions even with `banners` present, visit failure (`…b1`) never
  hides content, 404 → `/`, extra segment → list, detail 500 → generic
  error page.
- US3: countdown ticks with no button before 60 s; `page.clock` 90 s
  before `…f1`'s start → started state at 60 s under `timezoneId`
  `America/Lima`, `Asia/Tokyo`, `Europe/Madrid` (identical dates/countdown,
  flip within 1 s of the 60 s mark); guest press → login → back, no room
  navigation; logged-in press → exactly one navigation to
  `/sala-subasta-multiple/{slug}` (double-click asserted via a navigation
  counter); `…f2` (already started) → no flip animation, no negative
  countdown; `…f3` (no company) → disabled button, no navigation.
- US4: guest heart → login on card and detail; logged-in heart
  toggle/rollback on both; hearts preloaded filled from the viewer/list
  favorites endpoint (`…a1`).
- US5: raw-HTML titles, descriptions, canonical, OG (list and detail),
  JSON-LD content match, `/sitemap.xml` entries.
- SC-002: a listener fails the run on any browser request to
  `*.pasalaposta.com` and any WebSocket; mock mode makes no server-side
  auctions call (unit-tested adapters).

Each stateful test logs in as its own `postor-<suffix>@pasalaposta.test`
(015/016 convention), so parallel workers and `--repeat-each` never share
state (multiple has no mock store, but favorites are still session-keyed).

## 4. Parity (≤ 4 px, 1440/1024/768/375)

- List: `:3100` default mode vs `https://www.pasalaposta.com/subastas-multiples`
  (populated: 29 cards on 2026-09-24), GET only, every non-GET answered
  locally; empty state via `?date=1999-01-01` vs 016's already-verified
  empty-list layout (shared components, research R9).
- Detail, both card states: `:3100` `mock` mode's fixed-clock fixture vs
  production's own detail for a real multiple auction present on
  2026-09-24, GET only, logged-in variant via 014's client-side fake
  session, never a real account.

## 5. Lighthouse (mobile)

```bash
npx lighthouse http://localhost:3100/subastas-multiples --preset=perf --form-factor=mobile --output=json --output-path=./.lighthouse/subastas-multiples.json
npx lighthouse http://localhost:3100/subastas-multiples/00000000-0000-4000-a000-000000000001 --form-factor=mobile --output=json --output-path=./.lighthouse/subastas-multiples-detail.json
```
Record scores in `tasks.md` (SC-009).

## 6. Opt-in live checks (manual, QA only)

With a QA test account, `NEXT_PUBLIC_API_URL` pointing to QA and
`AUTH_API_MODE=live`: verify `GET /multiple/{uid}/`
keys against `/products/{uid}/` (research R10, map §6 "identical keys")
and whether `company.slug` is ever absent (research R10). Never against
production.
