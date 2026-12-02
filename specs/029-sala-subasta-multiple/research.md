# Research: Sala de subasta múltiple (live multiple-auction room)

Decisions for `plan.md`. Each: **Decision**, **Rationale**, **Alternatives**.
Source map: [`../_source-maps/multiple-auction-room.md`](../_source-maps/multiple-auction-room.md)
("map §n", "MR1–MR24", "Q1–Q20"). Spec clarifications: Session 2026-11-02.

## Sources read

- Angular `feature/live` HEAD `9cffef03` through the source map (map §0–§15).
- Next.js 16.3.6 docs in `node_modules/next/dist/docs/01-app` (`AGENTS.md`):
  - `01-getting-started/03-layouts-and-pages.md`, `05-server-and-client-components.md`,
    `14-metadata-and-og-images.md`, `15-route-handlers.md` (GET handlers are
    not cached by default), `16-proxy.md` ("Proxy … should not be used as a
    full session management or authorization solution"),
    `04-linking-and-navigating.md` (native `window.history.pushState` /
    `replaceState` integrate with the router);
  - `02-guides/authentication.md` (optimistic vs secure checks),
    `02-guides/preserving-ui-state.md` (Activity only with `cacheComponents`,
    which is **off** in this repo → a room visit always mounts fresh);
  - `03-api-reference/03-file-conventions/route-groups.md`;
    `03-api-reference/04-functions/redirect.md` (call outside `try`),
    `cookies.md` (`delete` only in Route Handlers / Server Functions, never
    while a Server Component renders), `generate-metadata.md` (`robots`),
    `use-search-params.md` (Suspense when prerendered), `not-found.md`.
- plp-fend code (CodeGraph): `core/realtime/reconnecting-socket.ts`,
  `app/api/auctions/online/[uid]/channel/route.ts`,
  `features/auctions/realtime/{preoffer-channel,preoffer-reducer}.ts`,
  `features/auctions/hooks/{use-preoffer-channel,use-participation,use-countdown}.ts`,
  `features/auctions/lib/{terms-acceptance,lima-time,money}.ts`,
  `features/auctions/{writes,client,constants}.ts`,
  `app/api/auctions/multiple-rooms/[slug]/allowed/route.ts`,
  `core/auth/{session,session-cookie,return-url,unauthorized,constants}.ts`,
  `app/api/auth/expired/route.ts`, `shared/hooks/use-session-expired.ts`,
  `features/auctions/components/dialogs/alert-dialog.tsx`,
  `features/auctions/components/detail/gallery.tsx`, `shared/components/{rich-text,youtube-embed}.tsx`,
  `core/__tests__/local-api.ts`, `core/auth/__tests__/cookie-jar`,
  `app/api/auctions/multiple/[uid]/visit/__tests__/route.test.ts`,
  `proxy.ts`, `next.config.ts`, `vitest.config.ts`, `playwright.config.ts`.
- Constitution 2.0.0 (I–IX, Decision Log #6 amended for this feature).
- Legacy assets (presence and size checked, map §10).

## R1 — Route and shell

**Decision**: `app/(standalone)/sala-subasta-multiple/[slug]/page.tsx`. The
`(standalone)` group already exists and has **no layout**: its pages render
under the root layout only (document shell + providers), without the site
header, footer or WhatsApp widget — exactly the room's full-viewport shell
(FR-003, map §1.3). No `/sala-subasta-multiple/page.tsx` → the bare address
falls to the site's not-found page (FR-002). An extra segment
(`/sala-subasta-multiple/x/y`) also resolves to not-found (Angular has no
wildcard of its own).

**Rationale**: the source map proposed a new `(room)` group; reusing the
existing chrome-less group avoids a second root-less group with the same
purpose (route-groups.md: groups only partition, they never change the URL).

**Alternatives**: `app/(room)/…` (duplicate group, no gain); a second root
layout (full-page reload between layouts, route-groups.md "multiple root
layouts").

## R2 — Where each entry check runs (map Q2)

**Decision**: split by where the data lives, keeping Angular's order
(session → terms → balance, constitution V / FR-001):

1. **Server (page)**: `await params`; slug must match
   `/^[a-z0-9][a-z0-9-]{0,99}$/` (the 028 pattern) else `notFound()`;
   `readSession()`; no session → `redirect(loginHref(path + search))` (014
   return convention). The page renders only the client root; it never
   reads room data.
2. **Client gate (`RoomGate`)**, after hydration, behind the same centered
   spinner the room shows while loading:
   - `hasAcceptedToday(slug)` (028 record, `localStorage`) — false →
     `router.replace("/subastas-multiples")`;
   - entry check through the **existing** 028 Route Handler
     `GET /api/auctions/multiple-rooms/[slug]/allowed` — `ok` + `hasBalance`
     → mount the room; `ok` without balance, 502 or network failure →
     `router.replace("/subastas-multiples")`; `guest` (session expired,
     already cleared server-side) → `useSessionExpired()` (login with
     `returnUrl`, FR-031).
3. Only then does the room request its lot list (R4).

**Rationale**: the terms record is browser-only by design (028 R4, cross-app
contract with Angular until cutover); moving it to a cookie would break that
contract and still be client-forgeable. Running the balance read on the
client after the terms check reproduces Angular's order and reuses the 028
handler and its 401/403 handling unchanged. `proxy.ts` is not touched: the
docs reserve Proxy for optimistic checks and constitution VI scopes its
matcher; the page's own session check is the authoritative one.

**Observable behaviour**: identical to FR-001 — silent `replace` to
`/subastas-multiples` (no history entry for the room, like Angular's guard,
which never activated the route); guests never reach the client (server
redirect); no room data is requested before every rule passes (SC-001).

**Alternatives**: everything on the server with a cookie mirror of the
terms record (breaks the 028/Angular contract; a visitor who accepted in
Angular today would be bounced); balance on the server before the client
terms check (one wasted Bearer read for visitors without terms and inverted
order); a `proxy.ts` matcher entry (constitution VI scope, docs advise
against full auth in Proxy).

## R3 — Feature folder and entry points

**Decision**: new `features/multiple-auction-room/` (one folder per Angular
module, constitution II, map §15) with `index.ts` (client-safe: the room
root, metadata, types, constants) and `server.ts` (server-only: upstream
reads used by the Route Handlers). Cross-feature reuse goes only through
`@features/auctions` (public entry, new exports listed in plan) and
`@shared/*` / `@core/*`.

**Rationale**: the two-entry split is the established project pattern
(`features/auctions`, `profile`, `favorites`, `billing-history`, …: a
static path from a client graph to `server-only` breaks `next build`, 015
T028). Recorded as the inherited Principle II deviation.

## R4 — Room data path (map §2, E2/E3/E4/E5)

**Decision**: four Route Handlers, all `force-dynamic`, `private, no-store`
(constitution VI: no cache for session/live data), Bearer via the existing
`callWithSession` pattern (401/403 → `clearSession()`):

| Handler | Upstream | Notes |
| --- | --- | --- |
| `GET /api/auctions/multiple-rooms/[slug]/room` | E2 `GET /multiple/{slug}/room/` | mapped `RoomLot[]` (data-model §2) |
| `GET /api/auctions/multiple-rooms/[slug]/channel` | E2 then E3 `GET /multiple/{firstLot.uid}/token/` | `{mode:"live", url}`; URL built server-side from `NEXT_PUBLIC_SOCKET_URL` |
| `GET /api/auctions/multiple-rooms/[slug]/online` | E5 `GET /multiple/{slug}/online/` | `{users:[{alias, offers}]}` |
| `GET /api/auctions/multiple/[uid]/lot` | E4 `GET /multiple/{uid}/` (public) | reuses `fetchAuctionDetail(uid, "multiple")` (Data Cache 60 s, as the detail page) |

The browser reads them through TanStack Query (constitution I): room list
`staleTime: 0`, refetched after every successful reconnection (FR-006);
lot detail `staleTime: 0` (re-requested on every drawer open, FR-022);
online list `refetchInterval: 20_000` per popup instance (FR-023).

**Why the channel handler re-reads the room list**: Angular takes the token
with the **first lot's** uid (map §2.2 E3, MR7). Deriving it on the server
keeps the client from choosing which lot's token is minted and gives a
fresh token per attempt (FR-006). Cost: two upstream GETs per (re)connect,
bounded by the 6 attempts of R6. The capture gate (R15) checks whether the
token really depends on the lot and how long it lives.

**Why not render the room list on the server (constitution III)**: the
list must not exist before the client-only terms check (SC-001) and must be
re-fetched on the client after reconnects anyway; the lots stay under
"Cargando..." until the channel settles, so a server-rendered list would not
be visible earlier. Recorded in Complexity Tracking.

**Alternatives**: client passes `?lot={uid}` to the channel handler (one
upstream call less, but the client picks the token's lot); Server Actions
for reads (the project keeps reads in Route Handlers, 015–028).

## R5 — Lot-detail drawers and content

**Decision**: E4 through `/api/auctions/multiple/[uid]/lot` returning a
`LotDetail` (name, lot number, sanitized `detailsHtml`, `dataSheetUrl`,
`videoId`, `images`), reusing `fetchAuctionDetail(uid, "multiple")` and its
mapper (`sanitizeDocumentHtml` already applied, SC-007). `Cache-Control:
public, s-maxage=60` (public data, same freshness as the detail page). The
gallery's video uses `extractYoutubeId` + `YoutubeEmbed`; no video id → no
player (spec edge case, fixed). "Descargar ficha técnica" uses
`target="_blank" rel="noopener noreferrer"` (fixed security gap).

## R6 — Live channel and reconnection (FR-005–FR-007, Q3)

**Decision**: one `RoomChannel` per room built like
`createPreofferChannel`: `ReconnectingSocket` with `getUrl` = fresh
credential per attempt from the channel handler (first attempt seeded),
**wrapper defaults kept**: `maxAttempts 6`, `baseDelayMs 1000`,
`maxDelayMs 8000`, `jitterMs 500` (≈ 1+2+4+8+8 s + jitter ≈ 23–25 s before
`failed`), online/offline aware. Visible state from `SocketStatus`:
`reconnecting` → "Reconectando…", `failed` → "No pudimos conectar con la
subasta." + "Reintentar" (`retry()` starts over at attempt 1). Copy reused
verbatim from `AUCTION_COPY.channel` / `AUCTION_COPY.retry` (spec: no new
wording). A credential 401 → `getUrl` answers `null` → room sends the
visitor to the login (FR-031).

After every **successful reconnection** (an `open` that follows a
`reconnecting`/`failed`), the room re-fetches the lot list and merges it
(data-model §6, `lotsReloaded`) behind a brief "Cargando..." overlay
(FR-006). The 1 s settle debounce (map §3.2) is reused to drop that overlay.

**Alternatives**: Angular's 5 s forever with the same token (MR3/MR7,
rejected by the spec).

## R7 — First-message time limit (FR-004, MR2, Q6 of the session)

**Decision**: `FIRST_MESSAGE_TIMEOUT_MS = 10_000`, armed when **every**
connect attempt starts (`connecting`, so a socket that never opens is also
covered — the wrapper has no open timeout, Angular had 3 s) and cleared by
the first frame of that connection. On expiry the socket is treated as
failed: the room shows the `failed` state ("No pudimos conectar
con la subasta." / "Reintentar"); "Reintentar" restarts the channel.

**Rationale**: Angular's open timeout is 3 s and its settle debounce 1 s;
the legacy server pushes per-lot `bid.amount`/`bid.ranking` frames right
after connect (map §3.2 relies on it). 10 s tolerates slow mobile networks
and a cold server with a large room (50 lots, SC-003) while ending the
endless "Cargando..." well before a visitor gives up. **Verified at the
capture gate** (R15 item 4): if the measured time to first frame on QA
exceeds 3 s at p95, the value is revisited before realtime tasks.

**Alternatives**: 5 s (too close to a cold start); no limit (MR2).

## R8 — Pending-offer lock and timeout (FR-015–FR-018, MR4)

**Decision**: per-lot lock `pendingOffers: Record<lotId, sentAt>` in the
room store. Press rules (all must hold, else no-op, no sound, no lock):
lot live, `nextAmount !== null`, channel `open`, lot not pending,
`send()` returned `true`. Then: lock set, own-offer sound, frame
`{"type":"bid.create","auction_id":id,"message":nextAmount,"terms":true}`.
Release: `bid.new` for that lot (immediate), `bid.error` for that lot
(after the 1 s alert delay, together with the alert), any channel status
other than `open` (all locks), or `OFFER_TIMEOUT_MS = 15_000` per lot
(precedent `PREOFFER_TIMEOUT_MS`). The timeout releases **silently**: the
spec adds no copy beyond the connection state.

**Open point**: whether `bid.new` is sent only to the bidder or broadcast
to the room for any bid. **Decision 2026-11-02**: G1 runs with a single
session, which cannot decide this; it stays an open item verified later
(a second browser profile, if the owner provides one — ideally another
account, since two connections of the same account only distinguish
"per connection" from "per user or room-wide"). The reducer is designed to
be **correct under either case**:

- `bid.new` for a lot releases that lot's lock whoever bid (as planned).
- **Duplicate-amount guard**: the lock record keeps the amount sent
  (`pendingOffers[lotId] = {sentAt, amount}` / `lastSentAmount`); a press
  is a no-op while the lot's `nextAmount` still equals the last amount this
  tab sent on that lot and no `bid.amount` or `bid.ranking` for that lot has
  arrived since. The guard is cleared by `bid.amount`, `bid.ranking`,
  `bid.error`, the 15 s timeout and any channel status other than `open`.
- Own-only `bid.new`: the guard is invisible (the server always follows an
  accepted bid with new amount/ranking frames). Broadcast `bid.new`: an
  early release can never re-send the same amount (SC-004); a press after a
  fresh `bid.amount` is a legitimate new, higher offer.
- G1 C7 confirms that `bid.amount`/`bid.ranking` follow an accepted bid; if
  they do not, the guard is revisited before PR8.

## R9 — Room state: Zustand store + pure reducer + timers

**Decision**:
- `realtime/room-frame.ts`: `parseRoomFrame(text) → RoomFrame | null`
  (envelope `{type, auction_id, message}`; unknown type, unknown shape or
  bad JSON → `null`, FR-007; never throws).
- `realtime/room-reducer.ts`: pure `roomReducer(state, event)` over the
  events of data-model §6 (frames + local events + delayed follow-ups).
- `realtime/room-timers.ts`: a keyed scheduler (`${lotId}:${kind}`) that
  dispatches the delayed follow-ups (`stopCleared` 3 s, `extraTimeEnded`
  6 s, `closeFinished` 8 s, `offerErrorShown` 1 s, `offerTimedOut` 15 s);
  cleared on unmount. Replaces Angular's index-captured timeouts (map §3.3).
- `store/room-store.ts`: a **vanilla Zustand store created per room
  mount** (`createStore` + React context provider), never a module
  singleton → every visit starts clean (FR-008, fixes MR15). Components
  subscribe with selectors per lot id (SC-003, 50 lots).

**Rationale**: constitution I mandates Zustand for global client state; a
pure reducer keeps every message rule unit-testable from captured frames;
per-lot selectors avoid re-rendering the whole grid on each frame.

**Alternatives**: `useReducer` in the root (whole-tree re-render per frame);
a module-level store (MR15).

## R10 — Countdown, Lima time and the last-hour pulse

**Decision**:
- End time: `parseLimaDateTime("{date part of date_hour} {end_hour}")`
  (map §2.3, `formattedDateHour`); `extra.time` (`HH:mm:ss`) recomputes with
  the same date part. Never `new Date(naive)` (fixes MR8).
- Ticker: the shared 1 s `useSyncExternalStore` ticker of
  `features/auctions/hooks/use-countdown.ts` is **promoted** to
  `shared/hooks/use-second-ticker.ts` (no domain logic) and used by both
  features; auctions' behaviour unchanged (its tests guard it).
- Math: new pure `splitUntil(endAt, now) → {hours, minutes, seconds}`,
  hours unbounded, zero-padded, `≤ 0` → `00/00/00` and stopped (FR-013).
- Freeze: a lot's countdown freezes at the remaining value captured when
  its `bid.close` arrives (`frozenRemainingMs`), only for that lot (FR-018,
  MR6); state 4 hides it 8 s later anyway.
- Pulse: pure `pulseOn(now, {armedAt, originalEnd})` — armed once when the
  first lot's remaining time first drops to ≤ 3 600 000 ms; on for 4 000 ms
  at every 30 000 ms step from `armedAt`; off from the **original** end
  (extensions do not re-arm, reproduced) (FR-028, map §4.4).

## R11 — Animations without gsap (Q15, MR24)

**Decision**: CSS only, in a feature CSS Module
(`components/room-animations.module.css`), with Angular's timings:
- flip digit: current `translateY(0 → 100%)`, next `(-100% → 0)`, 0.5 s,
  `cubic-bezier(0.45, 0, 0.55, 1)` (≈ gsap `power2.inOut`); Angular awaits
  seconds → minutes → hours, so each changed unit gets
  `animation-delay = 0.5 s × (number of changed lower units)`;
- card select (`::before` opacity/scale .3 s), red pulse (`pulse` 1.5 s
  infinite, 4 px `#f93232`), ticker `moveUp` 6 s linear infinite, ranking row
  fade-in 1 s, panel lot fade, drawer slide .25 s, mobile panel slide 500 ms,
  live tooltip blink every 2.5 s;
- `prefers-reduced-motion: reduce` disables the decorative loops (ticker,
  pulse, flip) without hiding information (FR-030 "visuals must not change"
  applies to the default rendering).
- `hammer.gif` / `timer-2.gif` kept as images (`next/image`, `unoptimized`).

**Audit**: gsap is not added (constitution VI audit avoided; a CSS keyframe
reproduces a two-property tween exactly). `moment`/`moment-timezone` →
`parseLimaDateTime`; `lodash.isEmpty` → explicit checks; `ng-lazyload-image`
→ `next/image` `loading="lazy"`.

## R12 — Draggable popups and lot navigation (Q9, Q12)

**Decision (drag)**: no library. A `useDraggable` hook on Pointer Events
(`pointerdown` on the popup → `setPointerCapture`, `pointermove` →
`translate3d`, clamped to the viewport; `pointerup` releases), cursor `move`
as Angular's `.modal-streaming`. Popups are non-modal (`role="dialog"`,
`aria-modal="false"`, no backdrop, no focus trap) rendered in a portal; the
participants popup can have many instances (array of ids in local state,
reproduced).

**Decision (panel navigation)**: a custom single-lot panel, **not**
Swiper: only the selected lot is mounted, with a 300 ms CSS cross-fade,
previous/next 40×40 arrows hidden at the ends, and `ArrowLeft/ArrowRight`
handled on `window` while the panel is visible and focus is not in an
editable element (Swiper's `keyboard.onlyInViewport`).

**Rationale**: `@dnd-kit` / `react-draggable` would need a Turbopack audit
for ~40 lines of pointer code. Mounting 50 Swiper slides (each with overlays
and a countdown) to show one is what made MR6 global; one mounted lot keeps
SC-003 cheap and the observable behaviour (one lot, fade, arrows, keys) is
the same.

**Gallery carousel**: `swiper@14` (already audited and used by 015's
gallery) with `Navigation`, speed 500, `spaceBetween 26`, no loop, opening
at slide 0 for any thumbnail (reproduced), arrows hidden at the ends,
`document.documentElement` scroll locked while open (Base UI Dialog).

## R13 — Dialogs, drawers and alerts

**Decision**:
- Alerts ("Mensaje" 375 px, exit confirm 300 px without title, "Error al
  procesar los datos"): extend the existing auctions `AlertDialog` with
  `width?: number` (default 400, unchanged callers), `hideTitle?: boolean`
  and `dismissible?: boolean` (false ignores `escape-key` / `outside-press`
  reasons, Angular `disableClose`); exported from `@features/auctions`.
  Accessible name kept with a visually hidden title when `hideTitle`.
- Side drawers (478 px, right, `rgba(0,0,0,.7)` backdrop, .25 s): Base UI
  `Dialog` (focus trap, Esc, backdrop click, focus return — FR-030).
- Blocking "Procesando..." loader: Base UI `AlertDialog`, 160×160, no
  dismissal, `role="status"`.
- Result modal: Base UI `Dialog`, 604 px from 1200 px, full screen below,
  closable only by its "X".
- Sprite icons (`close`, `search`, `add`, `chevron-left`,
  `swiper-arrow-left/right`, `group`): ported as inline SVG components from
  `assets/icons/google-fonts.svg` (exact paths, SC-006); card service icons
  inline as in Angular.

## R14 — URL sync, back confirmation, hidden-tab reload (Q10, Q11)

**Decision**:
- On load and on every lot change, when the address differs, write
  `?tabId={id}#{index}` with `window.history.pushState` (integrates with the
  Next router, linking-and-navigating.md); the lot is read from the store,
  not from `useSearchParams`, so the router's popstate handling cannot
  reset selection.
- `popstate` listener: re-push the current room URL and open the exit
  confirmation ("Aceptar" → `router.push("/subastas-multiples")`, "Cancelar"
  stays). Since the first load always pushes `?tabId=…` when the entry URL
  has none (the 017/028 links have none), the first back lands on the same
  pathname and stays inside the room. "Volver" calls `history.back()` → same
  path. No `beforeunload` (reproduced: typed addresses and links leave freely).
- Hidden tab: `visibilitychange` records the hide time; visible after
  ≥ 5 000 ms → `window.location.reload()` (re-runs R2 checks; MR22 accepted).

## R15 — GATE G1: real realtime contract capture (Q20, MR1)

**Decision**: a blocking task before any realtime implementation task
(FR-005–FR-007, FR-012, FR-015–FR-018, FR-020). Protocol in
[contracts/contract-capture.md](./contracts/contract-capture.md). Summary:

- **Who/where** (**Decision 2026-11-02**, replaces "two QA accounts"):
  the owner's **single** logged-in session in their own browser — the local
  app `http://localhost:3000` running against the QA backend — and a live
  QA multiple room (≥ 3 lots: one live closing during the session, one
  upcoming, one finished; at least one with a reserve price and one with
  `streaming_url`) on `qa-api.pasalaposta.com` /
  `wss://qa-api.pasalaposta.com/ws`. No new QA accounts. Production stays
  GET-only. **Precondition**: bids on QA (C7, C8, C10) only with the
  owner's explicit permission given at capture time.
- **What**: E1/E2/E3/E4/E5 payloads, WS handshake and close codes, first
  frames after connect and time-to-first-frame, every one of the ten event
  types plus the ignored ones, `bid.create` acknowledgement semantics
  (own vs broadcast `bid.new`), `bid.error` texts, `bid.close` per-user
  payloads (1st/2nd/other), `extra.time` format, token lifetime/reuse.
- **How**: Chrome DevTools (Network → WS → Messages; HAR export) in the
  logged-in browser, on the channel URL handed out by the PR2 `channel`
  handler (or the Angular QA front with the same account, if the owner is
  signed in there); REST bodies from the same DevTools session. Items that
  need a second participant (what another visitor sees after a bid, `bid.close`
  for 2nd/other places, `bid.new` reach, an account without balance) stay
  **code-derived** and marked as open until a second profile exists.
- **Frames for unit tests**: sanitized verbatim frames →
  `features/multiple-auction-room/__tests__/fixtures/room-frames.ts`
  (test-only data for unit tests, never imported by app code, never served,
  never replayed by an e2e backend). Before G1 only the parser may have
  tests, with code-derived frames marked `// code-derived, re-verify after
  G1`; G1 replaces or confirms each one.
- **Exit**: a diff table "code-derived (map §3.3) vs captured" appended to
  this file as R15-result; contracts/realtime.md and data-model updated;
  then realtime tasks may start. If the QA room cannot be provided, the
  realtime slices stay blocked (non-realtime slices proceed).

### R15-result — captured on QA, 2026-11-02

Evidence: [capture/](./capture/README.md) (C1–C12). Single session, local
app → QA, room with 3 live lots (4377, 4378, 4379), no closing lot, no
reserve price, no stream. **Bids not placed**: owner permission granted on
2026-11-02, the automated `bid.create` was blocked by Claude Code's safety
classifier; owner decision (verbatim) "termina de implementar primero, al
final yo hago las pruebas" — bid/close frames stay code-derived and open,
validated manually by the owner at the end.

**Envelope**: `{"type": string, "auction_id": number | null, "message": …}`
— key names confirmed (`message`, not `data`); `auction_id` a JSON number
for lot frames and **`null` for room-level frames** (`room.stats`,
`bid.resumen`). The server separates with `", "` / `": "`.

#### Frames (contracts/realtime.md §2)

| `type` | Expected (map §3.3) | Captured | Status / change |
| --- | --- | --- | --- |
| `bid.amount` | number, next bid amount | integer = base price + increment (16000 → 16100, 400 → 500, 15000 → 15100) | **confirmed**; it is the next amount, never the current price (MR5 fix holds) |
| `bid.ranking` | `[{alias, amount, number, created_at}]` | `[]` per lot on connect (no offers) | empty shape confirmed; row shape and `created_at` format **open** |
| `bid.new` | any / none | not observed | **open** (C7) |
| `bid.error` | string | not observed | **open** (C8) |
| `bid.stop` | any / none | not observed | **open** (C10) |
| `extra.time` | `HH:mm:ss` | not observed | **open** (C10) |
| `bid.close` | `{amount, ranking, reservation_price, auction_id?}` | not observed | **open** (C10) |
| `room.stats` | `{buyers, offers, lots, user_participated?}`, per lot | `auction_id: null`; `{buyers, offers, lots, user_participated: []}` | **changed**: room-level; `user_participated` always present (array). Still ignored |
| `bid.resumen` | `{buyers, offers, lots}`, per lot | `auction_id: null`; `{buyers, offers, lots}` integers | **changed**: room-level (`auction_id: null`). Parser must accept it (see below) |
| `bid.message` | string | not observed | **open** (C9) |
| `bid.time` | ignored | integer seconds remaining (16077), **same for the three lots** | new detail; stays ignored (see Q-time) |
| `bid.total`, `bid.participants`, `bid.offers` | ignored | integers per lot on connect (all `0`) | confirmed ignorable; stay ignored (Angular ignores them; no FR uses them) |
| unknown | ignored | none observed | — |

#### Questions (contracts/realtime.md §5)

| # | Question | Answer |
| --- | --- | --- |
| 1 | Envelope keys and types | `type`, `auction_id`, `message`. `auction_id` number for lots, `null` for room-level frames. No string ids observed (string digits still accepted) |
| 2 | Frames after connect; time to first frame | Burst of 2 + 6 × lots frames: `room.stats`, `bid.resumen`, then per lot `bid.amount`, `bid.ranking`, `bid.total`, `bid.participants`, `bid.time`, `bid.offers` (lot order 4377, 4378, 4379 ≠ REST order). `open` ~630–671 ms, first frame ~678–713 ms, burst ~1.2 s (2 connects), then silence |
| 3 | `bid.new` reach | **open** (single session, no bid) — reducer correct either way (R8) |
| 4 | `bid.error` texts | **open** |
| 5 | `bid.close` payloads | **open** |
| 6 | `extra.time` format | **open** |
| 7 | `bid.ranking.created_at` format | **open** (no rows observed) |
| 8 | `bid.resumen` vs `room.stats` | Both room-level (`auction_id: null`), once per connect, same counters; `room.stats` adds `user_participated` (array, likely lot ids the user bid on). Cadence after bids **open** |
| 9 | Token | Fresh, different token per `channel` call; 56 chars, not a JWT. Bad token → socket never opens, close 1006, empty reason, ~5 s. Lot-uid dependence, lifetime, reuse **open** |
| 10 | Keep-alive / idle | No frame in the 15 s after the burst. Idle 5 min **pending re-run** (C12). A concurrent second connection of the same user got 0 frames and 1006 after ~10 s — possible single connection per user, **open** |

#### Q-time — `bid.time` vs REST `endAt`

`bid.time` was 16077 s (≈ 4 h 28 min) for all three lots, while the
REST-mapped `endAt` is 2026-11-02T22:30:00Z for 4379 and
2026-11-03T04:30:00Z for 4377/4378. Either the E2 mapping of 4379's
`date_hour`/`end_hour` is wrong, or `bid.time` is room-wide / computed
differently. **Open**: compare the raw E2 `date_hour`/`end_hour` of 4379
(raw body not captured, C2). **Decision**: the countdown keeps the REST
`endAt` (spec, data-model §2; `extra.time` updates it); `bid.time` stays
ignored. The discrepancy is re-checked with the raw E2 body.

#### Planning values re-checked (contract-capture §5.3)

| Value | Evidence | Result |
| --- | --- | --- |
| R7 first-message limit 10 s | first frame ~0.7 s; bad token → 1006 at ~5 s without `open` | **kept** (ample margin; also covers a socket that never opens) |
| Settle debounce 1 s | burst ~1.2 s with ≤ ~45 ms gaps | **kept** (settles ~1 s after the last frame) |
| R8 pending-offer timeout 15 s + duplicate-amount guard | no ack latency observed (C7 open) | **kept as planning value**; re-check in the owner's manual bid test |
| R4 token per attempt (first lot's uid, server-side) | C3: fresh token per call; C5: first-lot token accepted, bad token → 1006 | **kept**; lot-uid dependence open |

#### Changes for the next slices

- **S07 T055** (`parseRoomFrame`): accept `auction_id: null` for room-level
  types (`bid.resumen` → `summary`; `room.stats` → still ignored). The
  parsed result of a room-level frame carries no lot id (e.g. `id: null` or
  a separate `{scope: "room"}` variant); per-lot types still require a
  positive integer id. Replace inline frames with `FRAMES`.
- **S08** (reducer): `bid.resumen` updates `summary` regardless of lot id
  (room-level, not subject to the unknown-lot rule of FR-007); `bid.amount`
  only sets `nextAmount`; `bid.ranking` `[]` → empty ranking, no leaders,
  `currentPrice = basePrice`.
- **FR impact**: FR-005 says each message is applied "to the lot named by
  each message" and FR-007 drops unknown lots; the summary frames name no
  lot. This is a wording clarification of FR-005/FR-007 (the summary is
  room-level), not a behaviour change — flagged for `/speckit-clarify` at
  the owner's discretion.

#### Open items

C1 no-balance; C2 raw E2 body (and Q-time); C4 E4/E5 bodies; C5 another
lot's token; C7 own-bid frames, ack latency, second visitor, `bid.new`
reach; C8 `bid.error` texts; C9 `bid.message`; C10 `bid.stop`,
`extra.time`, `bid.close` (all places); C12 idle; single connection per
user. Fixtures for every unobserved frame are hand-written and marked
`// code-derived, not observed (map §3.3)`
(`features/multiple-auction-room/__tests__/fixtures/room-frames.ts`). No
`room-lots.json`, `online.json`, `lot-detail.json`: no raw body captured.

#### S17 implementation check (2026-11-02)

No planning value changed during S17. The timings (`CLOSE_MS`, `STOP_CLEAR_DELAY_MS`,
`HIDDEN_RELOAD_MS`, `PULSE_*`, `LIVE_TOOLTIP_MS`), `FIRST_MESSAGE_TIMEOUT_MS` and
`OFFER_TIMEOUT_MS` keep their values. S17 adds only the polite live region copy
(`ROOM_ANNOUNCEMENTS`, FR-030), which is new copy with no Angular source. The `bid.ranking`,
`bid.stop` and `bid.close` frames used by its tests are still code-derived (T149 open).

## R16 — Tests (constitution VII, commit 506588b)

**Decision**:
- **Pure** (most of the logic): frame parser and reducer driven by the
  captured fixtures; timers with `vi.useFakeTimers()`; `splitUntil`,
  `pulseOn`, result-copy selector, lot mapper, URL helpers; Lima-time cases
  also in the `tz-*` projects (extend the include list).
- **Route Handlers**: real local HTTP server (`startLocalApi`) as
  `NEXT_PUBLIC_API_URL` + cookie jar for `next/headers` (precedent:
  `multiple/[uid]/visit` test); success, 401/403 (session cleared), 404,
  502, slug validation, `NEXT_PUBLIC_SOCKET_URL` missing.
- **Client reads**: the room's fetch helpers take an `apiBase` from a
  `RoomApiContext` (default `""`); component/hook tests point it at a
  `startLocalApi` server answering `/api/auctions/multiple-rooms/...` — real
  `fetch`, nothing mocked.
- **Socket**: the wrapper's `WebSocketImpl` seam with the existing
  `FakeWebSocket` pattern (`core/realtime/__tests__`), feeding captured
  frames — a transport **test seam**, not a backend mock; the data layer
  is never replaced. Frames come from G1 once available.
- **E2E — Decision 2026-11-02** (replaces the local replay backend and the
  `ws` devDependency proposed here): `e2e/sala-subasta-multiple-live.spec.ts`
  is an **opt-in live** spec, same pattern as `e2e/auth-login-live.spec.ts`:
  skipped unless `E2E_LIVE_ROOM=1`, `E2E_ROOM_SLUG` and
  `E2E_ROOM_STORAGE_STATE` (absolute path to a Playwright `storageState`
  exported from the developer's logged-in local browser, kept outside the
  repository or under the git-ignored `e2e/.auth/`) are set. It runs
  against the local app wired to the QA backend (dev server on `:3000`, or
  a `:3100` build with the same QA `NEXT_PUBLIC_*`), aborts if the channel
  URL host is not `qa-api.pasalaposta.com`, and skips (not fails) when the
  room has no live lot. Bidding scenarios also need
  `E2E_ROOM_ALLOW_BID=1` (explicit owner permission per run). Not run in
  CI; SC-009 impact recorded in plan Complexity Tracking. How to produce
  the `storageState`: quickstart §2.
- Accessibility: keyboard-only e2e + RTL role queries; no axe dependency
  (028 R11 precedent).

**Alternatives**: local test-only HTTP + WS backend replaying captured
frames with a `ws` devDependency (the earlier proposal; rejected by the
owner on 2026-11-02, it would bring back fixture-backed e2e removed by
commit 506588b); a hand-written RFC 6455 server (same objection); a live
login inside the spec (the reCAPTCHA needs a human).

## R17 — Assets and sounds (Q16, map §10)

**Decision**: copy from `pasalaposta-frontend/src/assets` (all present):

| Source | Destination (`public/`) |
| --- | --- |
| `images/auction-multiple/404-auction.svg` (29 KB) | `images/multiple-auction-room/404-auction.svg` |
| `images/auction-multiple/icon-user.svg` | `images/multiple-auction-room/icon-user.svg` |
| `images/video-play.svg` | `images/multiple-auction-room/video-play.svg` |
| `images/hammer.gif` (44 KB) | `images/multiple-auction-room/hammer.gif` |
| `images/timer-2.gif` (492 KB) | `images/multiple-auction-room/timer-2.gif` |
| `images/subasta/{1,2,3,check}.png` | `images/multiple-auction-room/result/{1,2,3,check}.png` |
| `audio/OTROS LANCES.mp3` (54 KB) | `audio/otros-lances.mp3` |
| `audio/SE LEVANTA PRECIO DE RESERVA.mp3` (58 KB) | `audio/se-levanta-precio-de-reserva.mp3` |

Sound: `new Audio(src).play().catch(() => {})` (blocked playback ignored).
`timer-2.gif` is loaded only when an extra-time overlay first renders.

## Unknowns closed

| Technical-context item | Result |
| --- | --- |
| Route / shell | R1 |
| Entry checks location | R2 |
| Folder / entry points | R3 |
| Data path, caching | R4, R5 |
| Reconnection bounds | R6 (6 attempts, 1–8 s + 500 ms) |
| First-message limit | R7 (10 s) |
| Pending-offer timeout | R8 (15 s, silent) |
| State management | R9 |
| Countdown / pulse | R10 |
| gsap replacement | R11 (CSS Module) |
| Drag / panel navigation | R12 (Pointer Events hook; custom panel; Swiper only for gallery) |
| Dialogs | R13 |
| History / visibility | R14 |
| Real contract | R15-result (verified on QA 2026-11-02; bid/close frames code-derived, open) |
| `bid.new` reach | open item (second session); reducer correct either way (R8) |
| Test strategy | R16 (e2e opt-in live, Decision 2026-11-02) |
| Assets | R17 |
