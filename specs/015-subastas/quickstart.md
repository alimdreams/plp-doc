# Quickstart: Subastas (online) and the shared auctions foundation

Contracts: [pages](./contracts/pages.md), [api](./contracts/api.md),
[route handlers](./contracts/route-handlers.md),
[realtime](./contracts/realtime.md). Modes: research R14.

## 1. Run

```bash
npm run dev                               # default: real reads, simulated writes + mock channel
npm run dev        # auctions fixtures, no network to the auctions API (home/layout reads stay real)
```
Production only: `AUCTIONS_API_MODE=live` together with
`AUTH_API_MODE=live` (real writes, Bearer reads, real WebSocket); `live`
without `AUTH_API_MODE=live` falls back to default with a warning.
`AUTH_API_MODE` stays unset outside production (014 mock login).

Manual checks (mock mode):
1. `/subastas` → 12 cards, filter bar, register banner, brands strip;
   scroll → pages 2 and 3 load, then stop.
2. Pick a company → URL `?type=company&id=…`, reload → same list and
   label; release the slider → `&min=&max=`; "Limpiar filtro" →
   `/subastas`. `?date=1999-01-01` → "No hay resultados";
   `?type=company&id=500` → error + "Reintentar".
3. Open a card → `/subastas/{uid}`: gallery, panels, testimonials (no
   script runs), WhatsApp link, guest card with countdown.
4. `/subastas/00000000-0000-4000-8000-000000000404` → `/`;
   `/subastas/{uid}/x` → `/subastas`.
5. Log in (`/auth/login`, any identifier) → back on the detail: pre-offer
   card, heart, terms checkbox; press without terms → alert; accept and
   press → current offer + counters update, checkbox locked; another
   bidder appears ~3 s after open.
6. Log in as `saldo-cero@pasalaposta.test` (014) → "Saldo insuficiente";
   `sancionado@pasalaposta.test` → no countdown, base price + "CUENTA
   SUSPENDIDA" (also after the start time);
   `desconexion@pasalaposta.test` → "Reconectando…", then resumes with no
   reload.

## 2. Tests

```bash
npx vitest run features/auctions core/realtime core/auth core/__tests__ features/home features/layout shared app
npx vitest run --coverage        # features/auctions/**, core/realtime/**, app/api/auctions/**, app/(public)/subastas/** ≥ 80 % (target 100 %)
npm run lint -- --max-warnings=0
```

## 3. Build + E2E (port 3100, never 3000)

```bash
npx next build && npx next start -p 3100 &
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/subastas.spec.ts
```

`e2e/subastas.spec.ts` covers:
- US1: skeleton-free first render with 12 cards and exact card copy;
  each filter kind + URL + reload + back/forward; slider → URL; clear;
  infinite scroll to the end; empty; error + retry; banner + brands.
- US2: gallery sync, panels and links, sanitized rich text (no
  `onerror`/`javascript:` in the DOM), WhatsApp link, 404 → `/`, extra
  segment → `/subastas`, visit failure (fixture `…-0000000000b1`) never
  hides content; detail 500 (`…-000000000500`) → error boundary; guest
  "Haz tu pre-oferta" → login → back on `/subastas/{uid}`.
- US3: `page.clock` 90 s before start → flip at 60 s; already started at
  load; same countdown and dates under `timezoneId` `America/Lima`,
  `Asia/Tokyo`, `Europe/Madrid`; guest keeps "Haz tu pre-oferta" → login.
- US4: eligible pre-offer, terms alert, double press = one frame,
  pre-held pre-offer (`…-0000000000a1`), insufficient balance, other
  error, sanctioned (no countdown, never flips), drop → reconnect without
  reload (asserts no `load` event after the first) and live updates
  resume ≤ 10 s after the channel is reachable again (SC-005).
- US5: guest heart (card and detail) → login → back on the originating
  page; toggle on/off; rollback toast
  (auctionId 999); hearts preloaded (`…-0000000000f1`).
- US6: titles, descriptions, canonical, OG, JSON-LD, `/sitemap.xml`
  entries — read from the raw HTML (`request.get`), no JS.
- SC-002: a request listener fails the run on any browser request to
  `*.pasalaposta.com` or any WebSocket not created by the mock; mock mode
  makes zero server-side upstream calls from the auctions module
  (unit-tested in `mode.ts` adapters; home/layout reads stay real).

## 4. Parity (≤ 4 px, 1440/1024/768/375)

Default mode (real reads, simulated writes) on `:3100` vs
`https://www.pasalaposta.com/subastas` and one current detail, GET only,
every non-GET aborted (research R18). Logged-in variants: 014's
client-side fake session on production + `page.routeWebSocket` stub;
locally, the mock login. Measure filter bar, cards, gallery, panels,
right card (guest / eligible / sanctioned / started), testimonials; record
the badge wording breakpoint and gallery orientation (open items).

## 5. Lighthouse (mobile)

```bash
npx lighthouse http://localhost:3100/subastas --preset=perf --form-factor=mobile --output=json --output-path=./.lighthouse/subastas.json
npx lighthouse http://localhost:3100/subastas/<uid> --form-factor=mobile --output=json --output-path=./.lighthouse/subastas-detail.json
```
Record scores in `tasks.md` (SC-009).

## 6. Opt-in live checks (manual, QA only)

With a QA test account and `NEXT_PUBLIC_API_URL`/`NEXT_PUBLIC_SOCKET_URL`
pointing to QA, `AUTH_API_MODE=live`: verify the
WebSocket payloads, token TTL, favorites and visit responses (map MR2/MR4).
Never against production.
