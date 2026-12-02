# Quickstart: Sala de subasta múltiple

Contracts: [pages](./contracts/pages.md), [route handlers](./contracts/route-handlers.md),
[api](./contracts/api.md), [realtime](./contracts/realtime.md),
[capture gate](./contracts/contract-capture.md). Data: [data-model](./data-model.md).
Decisions: [research](./research.md).

## 0. Gate G1 — before any realtime task

Run the protocol in `contracts/contract-capture.md` with the owner's
**single logged-in session** (local app `http://localhost:3000` against
the QA backend, Decision 2026-11-02 — no new QA accounts) and a live QA
room. Bids on QA only with the owner's explicit permission given at
capture time. Pass = R15-result written in research.md (with the items
left open by a single session, e.g. `bid.new` reach), contracts/data-model
updated, sanitized frames committed under
`features/multiple-auction-room/__tests__/fixtures/`, owner sign-off.
Until then only the non-realtime slices (plan "PR slicing" PR1–PR3, PR6
static parts, PR10–PR12) and the parser tests with code-derived frames
(marked for re-verification) may be implemented.

## 1. Tests (no network beyond 127.0.0.1)

```bash
npx vitest run --project unit features/multiple-auction-room app/api/auctions/multiple-rooms 'app/api/auctions/multiple/[uid]/lot' 'app/(standalone)/sala-subasta-multiple' shared/hooks
npx vitest run --project tz-lima --project tz-tokyo --project tz-new-york   # Lima-time cases (countdown, pulse)
npx vitest run --coverage                                                     # module ≥ 80 %
npx tsc --noEmit
npm run lint -- --max-warnings=0
```

Expected: reducer tests replay captured frames (one test per data-model §6
row); Route Handler tests run against `startLocalApi`; socket tests use the
wrapper's `WebSocketImpl` seam; nothing mocks `fetch` or `core/http-client`.

## 2. E2E — opt-in live specs on QA (Decision 2026-11-02)

No local replay backend and no `ws` dependency: the room e2e is
`e2e/sala-subasta-multiple-live.spec.ts`, skipped unless opted in (same
pattern as `e2e/auth-login-live.spec.ts`). It reuses the developer's
existing logged-in session and runs against a **live QA multiple room**.
Never against production; never unattended in CI.

### 2.1 Export the logged-in session as a `storageState` (once per session)

The file holds the QA session cookie (it carries the Bearer token): keep it
**outside the repository** (or under the git-ignored `e2e/.auth/`), never
commit or share it, `chmod 600` it.

- **Option A — from the browser you are already logged in with**: Chrome
  DevTools on `http://localhost:3000` → Application → Cookies → copy the
  values of `plp_session` and `plp_signed_in`; Application → Local Storage
  → copy `pasalaposta-storage.multiple.{slug}` (today's terms record, 028).
  Write them into:

  ```json
  {
    "cookies": [
      { "name": "plp_session", "value": "<copied>", "domain": "localhost", "path": "/", "expires": -1, "httpOnly": true, "secure": false, "sameSite": "Lax" },
      { "name": "plp_signed_in", "value": "<copied>", "domain": "localhost", "path": "/", "expires": -1, "httpOnly": false, "secure": false, "sameSite": "Lax" }
    ],
    "origins": [
      { "origin": "http://localhost:3000", "localStorage": [ { "name": "pasalaposta-storage.multiple.<slug>", "value": "\"<YYYY-MM-DD Lima>\"" } ] }
    ]
  }
  ```

  (For a `:3100` run add the same `localStorage` entry under the origin
  `http://localhost:3100`; cookies are not port-scoped.)
- **Option B — a fresh login in a Playwright window**:
  `npx playwright codegen --save-storage="$HOME/.config/plp-fend/room-state.json" http://localhost:3000/auth/login`,
  sign in (solve the reCAPTCHA by hand), accept the company terms through
  the 028 flow, close the window.

The terms record is valid for the current Lima day only: re-export (or
re-accept) on another day.

### 2.2 Run

```bash
# the local app must be wired to QA (NEXT_PUBLIC_API_URL / NEXT_PUBLIC_SOCKET_URL → QA)
# default: the dev server you are already logged in to on :3000
E2E_LIVE_ROOM=1 E2E_ROOM_SLUG=<qa-company-slug> \
E2E_ROOM_STORAGE_STATE="$HOME/.config/plp-fend/room-state.json" \
  npx playwright test e2e/sala-subasta-multiple-live.spec.ts --headed
# bidding scenarios (E7) also need, per run, the owner's explicit permission:
#   E2E_ROOM_ALLOW_BID=1
# alternative: a :3100 build with the same QA NEXT_PUBLIC_* values and
#   PLAYWRIGHT_BASE_URL=http://localhost:3100 (stop it by PID: lsof -ti tcp:3100 | xargs kill)
```

Guards in the spec: skip unless the env vars are set; abort if a channel
URL host is not `qa-api.pasalaposta.com`; skip (not fail) when the room
has no lot in the state a scenario needs.

Scenarios (spec → expected). "Unit" = proven by the deterministic unit
suites, because a live room cannot be forced to misbehave on demand:

| # | Scenario | Live e2e | Expected |
| --- | --- | --- | --- |
| E1 | guest (empty `storageState`) opens `/sala-subasta-multiple/{slug}` | yes | login with `returnUrl`; the browser made no room request |
| E2 | session, terms record removed (`addInitScript`) | yes | `/subastas-multiples`, no room request |
| E3 | session + terms, no balance / entry 5xx | unit (`RoomGate`, `startLocalApi`); live only if the account has no balance | `/subastas-multiples` |
| E4 | admitted | yes | spinner → grid + "Cargando..." → settled after the burst + 1 s |
| E5 | server sends no frame | unit (channel hook, fake timers) | "No pudimos conectar con la subasta." after 10 s; "Reintentar" reconnects |
| E6 | frame types | observed only (frames the live room happens to send); full matrix unit | visible change per US1 3–12 within 1 s; 3/6/8 s timings ±250 ms (SC-002, unit) |
| E7 | "Mejorar oferta" double-click (`E2E_ROOM_ALLOW_BID=1`) | yes, with permission | one `bid.create` (seen via `page.on("websocket")` `framesent`) with the displayed amount and `terms:true`; button disabled; re-enabled on ack; other lots usable |
| E8 | press while offline (`context.setOffline(true)`) | yes | nothing sent |
| E9 | `bid.error` | unit (+ live if an outdated press happens to be rejected) | "Mensaje" alert after 1 s, not closable by outside click |
| E10 | server silent after `bid.create` | unit (fake timers) | button usable again after 15 s |
| E11 | connection lost (`context.setOffline(true)` then back) | yes | "Reconectando…"; locks released; after reconnect the lot list is re-read |
| E12 | `bid.close` | observed close only (any place); 1st/2nd/other copy unit | hammer 8 s → "Cerrado", "Ver resultados" → result modal; other countdowns keep running |
| E13 | 375 / 768 / 1024 / 1440 | yes | columns 1/1/2/4; mobile drawer via chevron and card click |
| E14 | keyboard only | yes (bid step only with `E2E_ROOM_ALLOW_BID=1`) | select a lot, open a drawer (Esc returns focus), bid |

## 3. Manual parity (SC-006) and QA smoke

- Side by side with the Angular QA room at 1440/1024/768/375: card, panel,
  drawers, popups, result modal, alerts, empty screen (≤ 4 px).
- With the owner's logged-in session on the local app wired to QA:
  enter from `/subastas-multiples/{uid}` → "Participar Ahora" → room; bid
  once; watch a lot close; open "Usuarios Conectados" (refresh 20 s, drag,
  two instances), the streaming popup and the three drawers; browser back →
  confirmation; hide the tab 6 s → reload.
- Device clock in Lima, Tokyo and New York zones: the countdown matches the
  Angular room within 1 s (SC-005).
