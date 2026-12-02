# Quickstart: Subastas a sobre cerrado (sealed-offer auctions)

Contracts: [pages](./contracts/pages.md), [api](./contracts/api.md),
[route handlers](./contracts/route-handlers.md). Data and fixtures:
[data-model](./data-model.md) §8–§9. Modes: 015 research R14 (unchanged).

## 1. Run

```bash
npm run dev                               # default: real reads, simulated sealed writes/Bearer reads
npm run dev        # auctions fixtures (online + sealed), no network to the auctions API
```
`AUCTIONS_API_MODE=live` only in production together with
`AUTH_API_MODE=live`. `AUTH_API_MODE` stays unset outside production.

Manual checks (mock mode):
1. `/subastas-sobre-cerrado` → heading "Subastas a sobre cerrado", 12
   cards with `¡Finaliza dentro de …!`, Visitas/Ofertas/Participantes, no
   heart, `S/.` on the PEN card; scroll → page 2 (2 cards) then stop;
   filters, slider and "Limpiar filtro" stay on `/subastas-sobre-cerrado`;
   `?date=1999-01-01` → "No hay resultados"; `?type=company&id=500` →
   error + "Reintentar"; no JSON-LD in the HTML.
2. Open `…-9000-000000000001` as a guest → gallery, `{n} visitas | {n}
   ofertas`, "Reservar visita" (alert for guests), `Finaliza en:`
   countdown, guest card → "Haz tu pre-oferta" → `/auth/login` → back on
   the detail.
3. Log in as `postor-demo@pasalaposta.test` → form; "Enviar oferta"
   disabled until an amount is typed; press without terms → alert; with
   terms → confirmation with `USD 3,200`-style amount; "Cancelar" keeps the
   values; "Aceptar" → "OFERTA ENVIADA"; reload → still sent.
4. Amount `13` → service message; amount `500` → "Error al procesar
   datos"; `…c1` → "Subasta cerrada"; `…c2` → winner block; `…a1` →
   "OFERTA ENVIADA"; `sancionado@pasalaposta.test` on `…0001` → "CUENTA
   SUSPENDIDA".
5. "Reservar visita" (logged in) → "AGENDA PARA LAS VISITAS" with 2 slots
   (the full one hidden) → requirements dialog → select a slot → confirm →
   "VISITA RESERVADA" + map; reopen → "Agendado"; `…e1` → "NO HAY DATOS PARA
   MOSTRAR"; `…e2` → error + "Reintentar"; `…e3`/`…e4` → messages and slot
   reload; `…e5` → thank-you without map.
6. `/subastas-sobre-cerrado/00000000-0000-4000-8000-000000000404` → `/`;
   `/subastas-sobre-cerrado/{uid}/x` → `/subastas-sobre-cerrado`.

## 2. Tests

```bash
npx vitest run features/auctions core/auth app shared features/home features/layout
npx vitest run --coverage        # features/auctions/**, app/api/auctions/**, app/(public)/subastas-sobre-cerrado/** ≥ 80 % (target 100 %)
npx tsc --noEmit
npm run lint -- --max-warnings=0
```

## 3. Build + E2E (port 3100, never 3000)

```bash
npx next build && npx next start -p 3100 &
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/subastas-sobre-cerrado.spec.ts e2e/subastas.spec.ts
```
Stop the server only by the PID listening on `:3100`
(`lsof -ti tcp:3100 | xargs kill`), never `pkill` by name (the user's own
`next dev` must survive).

`e2e/subastas-sobre-cerrado.spec.ts` covers:
- US1: first render with 12 sealed cards and exact card copy (badge ≥/<
  992px, no heart, PEN), each filter kind + URL + reload + back/forward
  staying on the route, slider, clear, infinite scroll to the end, empty,
  error + retry, banner + brands, no JSON-LD.
- US2: blocks and header copy, "Reservar visita" button, `Finaliza en:`
  countdown with `page.clock` 90 s before closing → closed state at 60 s
  under `timezoneId` `America/Lima`, `Asia/Tokyo`, `Europe/Madrid`; guest
  "Haz tu pre-oferta" → login → back; visit failure (`…b1`) never hides
  content; 404 → `/`; extra segment → list; promotions present/absent;
  detail 500 → generic error page.
- US3: form validation, terms alert, confirmation cancel/accept, double
  press = one action POST, "OFERTA ENVIADA" + reload, rejection and failure
  alerts with values kept, `…a1` sent, `…c1` closed, `…c2` winner,
  sanctioned, form → closed while typing, session expired → guest card.
- US4: guest alert, slot list/"Agendado"/hidden full slot, requirements,
  confirm + thank-you + map, empty, load error + retry, rejected/failed
  reservation with reload, no map.
- US5: logged-in heart preloaded/toggle/rollback on the sealed detail; no
  heart for guests or on sealed cards.
- US6: raw-HTML titles, descriptions, canonical, OG (list and detail),
  `/sitemap.xml` entries.
- SC-002: a listener fails the run on any browser request to
  `*.pasalaposta.com` and any WebSocket; mock mode makes no server-side
  auctions call (unit-tested adapters).

Each stateful test logs in as a distinct `postor-<suffix>@pasalaposta.test`
(data-model §8), so parallel workers and `--repeat-each` never share mock
store entries.

## 4. Parity (≤ 4 px, 1440/1024/768/375)

- List: `:3100` default mode vs `https://www.pasalaposta.com/subastas-sobre-cerrado`
  (empty today), GET only, every non-GET answered locally.
- Detail, right-card states, reservation dialog: production's Angular
  bundle with routed fixture GETs (`page.route` on
  `api.pasalaposta.com/api/sealed/{uid}/`, `/available-schedules/`,
  `/billing/balance/`), every non-GET fulfilled locally (never sent), 014's
  client-side fake session for logged-in variants; vs `:3100` `mock` mode
  with the same fixture (research R11).

## 5. Lighthouse (mobile)

```bash
npx lighthouse http://localhost:3100/subastas-sobre-cerrado --preset=perf --form-factor=mobile --output=json --output-path=./.lighthouse/subastas-sobre-cerrado.json
npx lighthouse http://localhost:3100/subastas-sobre-cerrado/00000000-0000-4000-9000-000000000001 --form-factor=mobile --output=json --output-path=./.lighthouse/subastas-sobre-cerrado-detail.json
```
Detail measured in `mock` mode (no sealed auction exists in production).
Record scores in `tasks.md` (SC-009).

## 6. Opt-in live checks (manual, QA only)

With a QA test account, `NEXT_PUBLIC_API_URL` pointing to QA and
`AUTH_API_MODE=live`: verify `GET /sealed/{uid}/`
keys (MR10), `POST /sealed/{uid}/envelope/` responses and messages,
`available-schedules` shape, the reservation endpoint (MR3) and repeat-offer
behaviour. Never against production.
