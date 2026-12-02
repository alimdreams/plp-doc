# Implementation Plan: Sala de subasta múltiple (live multiple-auction room)

**Branch**: `029-sala-subasta-multiple` | **Date**: 2026-11-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/029-sala-subasta-multiple/spec.md`

## Summary

Build the live room behind `/sala-subasta-multiple/{slug}` (today a
not-found page) as a new feature `features/multiple-auction-room/`,
reproducing Angular `front/multiple-auction` at `feature/live` `9cffef03`
(source map `specs/_source-maps/multiple-auction-room.md`) except for the
decisions recorded in the spec.

- **Route and entry**: `app/(standalone)/sala-subasta-multiple/[slug]/page.tsx`
  (existing chrome-less group). The server checks the session; a client
  `RoomGate` then checks the 028 terms record (`localStorage`) and the
  balance through the existing 028 `allowed` handler, in Angular's order,
  redirecting silently to `/subastas-multiples` (constitution 2.0.0 V,
  FR-001). No room data is requested before every rule passes.
- **Server layer**: three new Bearer Route Handlers under
  `multiple-rooms/[slug]/` (`room`, `channel`, `online`) and one public
  `multiple/[uid]/lot`; the channel handler mints a fresh token per attempt
  from the first lot's uid (like Angular) and builds the socket URL.
- **Realtime**: one `ReconnectingSocket` per room (wrapper defaults: 6
  attempts, 1–8 s backoff + 500 ms jitter), a pure frame parser + reducer,
  a keyed timer scheduler for the 1/3/6/8 s effects, and a per-mount
  Zustand store. Fixes: per-lot offer lock released by ack, error, channel
  loss or **15 s**; next amount never resets the price; a close freezes
  only its lot; **10 s** first-message limit; visible
  "Reconectando…"/"Reintentar"; lot list re-read after each reconnection.
- **UI**: grid, cards, single-lot side panel (custom, CSS fade, keyboard),
  CSS-only flip countdown (no gsap), drawers/modals on Base UI, Swiper only
  for the gallery carousel, draggable popups on a Pointer Events hook (no
  library), legacy gifs/images/sounds copied to `public/`.
- **Gate G1**: the real live-message contract is captured on QA with the
  owner's **single logged-in session** (local app `http://localhost:3000`
  against the QA backend, Decision 2026-11-02) and a live QA multiple room
  before any realtime task; unit-test frames are derived from it
  ([contracts/contract-capture.md](./contracts/contract-capture.md)).
- **E2E** (Decision 2026-11-02): opt-in **live** Playwright specs against a
  live QA room, reusing the developer's logged-in session (`storageState`
  exported locally, never committed). No local replay backend, no `ws`
  dependency.

## Technical Context

- **Language/Version**: TypeScript 5 strict, React 19.2.8, Next.js 16.3.6
  (App Router, Turbopack, `cacheComponents` **off**), Node v24. Next docs
  read for this plan: research "Sources read" (route groups, route handlers,
  proxy, authentication, redirect, cookies, metadata `robots`,
  `useSearchParams`, `pushState` integration, preserving UI state).
- **Primary Dependencies**: existing only at runtime — `zustand@5`
  (`createStore` per room), `@tanstack/react-query@5`, `@base-ui/react`
  (Dialog, AlertDialog), `swiper@14` (gallery carousel), `next/image`,
  `sanitize-html` (through `fetchAuctionDetail`). **No new dependency**
  (runtime or dev): the `ws` devDependency proposed for a local e2e backend
  was dropped by Decision 2026-11-02 (research R16).
- **Storage**: none new. Reads the 028 `localStorage` record; httpOnly
  session cookie read server-side; no Data Cache for session/live data
  (`no-store`); E4 lot detail reuses the 60 s Data Cache of the detail page.
- **Testing**: Vitest + RTL, strict TDD, coverage ≥ 80 % of the new module
  and new handlers; Route Handlers against `startLocalApi`; client reads
  against a local real server through `RoomApiContext.apiBase`; socket via
  the wrapper's `WebSocketImpl` seam; reducer driven by captured fixtures;
  Lima-time cases in the `tz-*` projects. Playwright
  `e2e/sala-subasta-multiple-live.spec.ts`: **opt-in, env-gated** (pattern
  of `e2e/auth-login-live.spec.ts`), runs against the local app wired to the
  QA backend with the developer's exported `storageState` and a live QA
  room; skipped in CI; aborts if the channel host is not QA. Never
  production (SC-009; impact in Complexity Tracking).
- **Target Platform**: modern browsers 375–1440 px+; Node server
  (`next start`).
- **Project Type**: web app (single Next.js project).
- **Performance Goals**: a frame visible on card and panel ≤ 1 s for 95 %
  with 50 lots (SC-003) — per-lot store selectors, only the selected lot's
  panel mounted; countdown error ≤ 1 s (SC-005).
- **Constraints**: the browser talks only to same-origin handlers, S3 media
  and the channel URL handed out by the server (FR-032); no session token
  in the browser; parity ≤ 4 px at 4 widths (SC-006); copy verbatim; Angular
  behaviour unless the spec says "fixed"/"added".
- **Scale/Scope**: 1 route, 4 new Route Handlers (+1 reused), 1 new feature
  folder (~45 source files incl. ~30 components), 1 shared hook promoted
  (`use-second-ticker`), ~4 small exports/props added to
  `features/auctions` (`parseLimaDateTime`, `hasAcceptedToday`,
  `requestMultipleEntry`, `AlertDialog` width/hideTitle/dismissible), 11
  assets + 2 sounds, 0 env variables, 0 runtime dependencies.

## Constitution Check

*GATE: evaluated before Phase 0 and again after Phase 1.*

| Principle | Compliance | Status |
|---|---|---|
| I. Fixed stack | Zustand store per room; TanStack Query for every client read; native WebSocket through the project wrapper; Base UI dialogs (project's dialog system) + existing `AlertDialog`; no form, no toast needed. No new runtime library (gsap, drag libs and moment replaced, research R11–R12). | ✅ |
| II. Features | New `features/multiple-auction-room/` (one per Angular module). Two entry points `index.ts` (client-safe) + `server.ts` (server-only), as `auctions`/`profile`/`favorites`/… (015 T028 boundary). Cross-feature use only via `@features/auctions`, `@shared`, `@core`. | ⚠ inherited deviation (two entry points) |
| III. Server by default | Page is a Server Component (session + redirect); everything below is a client island by necessity (WebSocket, Zustand, `localStorage`, `window` events). **Deviation**: the initial lot list is read on the client after the client-only terms gate, not server-rendered. | ⚠ justified (Complexity Tracking) |
| IV. Explicit states, 403 | Unions `GateState`, `RoomLoad`, `ConnectionState`, popup state (data-model §5, §8); `httpClient` never throws; upstream 401/403 → `clearSession()` in the handler + client `useSessionExpired()` (FR-031). No mock backend, no `*_API_MODE`: tests use real local servers; captured frames are test-only data. | ✅ (test data note) |
| V. httpOnly auth | Session only in cookies; Bearer only server-side; the browser gets a per-room channel URL (as the 015 pre-offer channel), never the session token. Entry rules per amended V: session (server) → terms today (028 record) → balance via server layer (028 handler), silent redirects. | ✅ |
| VI. Next 16 | `params` awaited; `force-dynamic` + `private, no-store` on session handlers; no `"use cache"`; `redirect()`/`notFound()` outside `try`; no `proxy.ts` change (docs: Proxy is optimistic only); Swiper already audited; no new dependency (Decision 2026-11-02). | ✅ |
| VII. TDD ≥ 80 % | Tests first per slice; coverage `include` += `features/multiple-auction-room/**`, `app/(standalone)/sala-subasta-multiple/**`; handlers tested for success/error/authorization; e2e for US1–US3 (+US4–US6 scenarios) as opt-in live specs (Decision 2026-11-02, not unattended in CI). | ✅ (see Complexity Tracking) |
| VIII. Aliases, zero warnings | `@core`, `@shared`, `@features`, `@app`; images via `next/image` (`unoptimized` for gifs); `lint --max-warnings=0`. | ✅ |
| IX. SEO | Not a `(public)` route; session-gated → `robots: {index:false, follow:false}` with Angular's title/description (FR-003). | ✅ |
| Env variables | None new (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL` exist). | ✅ |
| Decision #6 (amended 2.0.0) | Implemented as written (R2). | ✅ |
| **Gate G1** (spec Q4) | Real contract capture before realtime tasks. | ⛔ open — blocks realtime slices only |

**Post-design re-check** (after data-model and contracts): no new
violations. The two ⚠ rows are the inherited two-entry pattern and the
justified client-side initial read; G1 remains the only blocking item and
is scheduled as the first task of the realtime chain.

## Project Structure

### Documentation (this feature)

```text
specs/029-sala-subasta-multiple/
├── spec.md
├── plan.md                    # this file
├── research.md                # R1–R17 (+ R15-result after G1)
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── api.md                 # upstream E1–E5 + WS (unverified until G1)
│   ├── route-handlers.md      # 4 new + 1 reused handler, query keys
│   ├── realtime.md            # frames, client frame, lock, capture questions
│   ├── contract-capture.md    # gate G1 protocol + fixture derivation
│   └── pages.md               # route, states, components, copy, a11y
├── capture/                   # created by G1 (sanitized evidence)
├── checklists/requirements.md
└── tasks.md                   # /speckit-tasks
```

### Source Code (repository root)

```text
app/(standalone)/sala-subasta-multiple/[slug]/
├── page.tsx                   # server: slug check, readSession → redirect(loginHref), <MultipleAuctionRoom slug>
└── __tests__/page.test.tsx

app/api/auctions/
├── multiple-rooms/[slug]/room/route.ts      # new — E2 (Bearer, no-store)
├── multiple-rooms/[slug]/channel/route.ts   # new — E2 + E3 → {mode, url}
├── multiple-rooms/[slug]/online/route.ts    # new — E5
├── multiple-rooms/[slug]/allowed/route.ts   # reused (028)
└── multiple/[uid]/lot/route.ts              # new — E4 → LotDetail (public, s-maxage 60)

features/multiple-auction-room/
├── index.ts / server.ts       # client-safe entry / server-only entry
├── constants.ts               # ROOM_COPY, timings (data-model §10), asset paths
├── types.ts
├── mappers.ts                 # mapRoomLots, mapRankingRows, mapLotResult, mapConnectedUsers, mapLotDetail
├── server/room-reads.ts       # fetchRoomLots, fetchRoomChannel, fetchRoomOnline, fetchLotDetail (server-only)
├── api/room-api.ts            # client fetch helpers + RoomApiContext (apiBase)
├── realtime/
│   ├── room-frame.ts          # parseRoomFrame (never throws)
│   ├── room-reducer.ts        # pure reducer (data-model §6)
│   ├── room-timers.ts         # keyed delayed follow-ups
│   └── room-channel.ts        # ReconnectingSocket + credential per attempt
├── store/room-store.ts        # createRoomStore (vanilla zustand) + provider + selectors
├── hooks/
│   ├── use-room-gate.ts       # terms → allowed → admitted/redirect
│   ├── use-room-lots.ts       # RoomLoad, refetch on reconnect
│   ├── use-room-channel.ts    # connection, first-message limit, settle, resync, sounds
│   ├── use-offer.ts           # press rules, lock, timeout
│   ├── use-url-sync.ts / use-exit-confirm.ts / use-hidden-reload.ts
│   ├── use-red-pulse.ts / use-draggable.ts
│   └── use-connected-users.ts
├── lib/
│   ├── countdown.ts           # splitUntil, endAtFor(endDate, endHour)
│   ├── pulse.ts               # pulseOn
│   ├── lot-view.ts            # ribbon, ticker, price lines, button variant
│   ├── result-view.ts         # result modal copy/image
│   └── sound.ts               # playSound (blocked playback ignored)
├── components/                # contracts/pages.md §4 (+ icons.tsx, room-animations.module.css)
└── __tests__/ (+ fixtures/ from gate G1)

features/auctions/              # small additive changes
├── index.ts                    # + parseLimaDateTime, hasAcceptedToday, requestMultipleEntry, AlertDialog
├── lib/multiple-entry.ts       # requestMultipleEntry (moved out of use-participation, reused by both)
├── hooks/use-countdown.ts      # uses shared ticker (behaviour unchanged)
└── components/dialogs/alert-dialog.tsx  # + width, hideTitle, dismissible (defaults unchanged)

shared/hooks/use-second-ticker.ts  # promoted shared 1 s ticker
public/images/multiple-auction-room/**, public/audio/{otros-lances,se-levanta-precio-de-reserva}.mp3
e2e/sala-subasta-multiple-live.spec.ts, e2e/support/room-live.ts   # opt-in live (Decision 2026-11-02)
vitest.config.ts               # coverage include; tz project include += room countdown/pulse tests
.gitignore                     # + e2e/.auth/ (exported storageState never committed)
```

**Structure Decision**: a new feature folder (constitution II, map §15)
because the room is its own Angular module with its own state machine; it
consumes `features/auctions` only through its public entry and never
modifies auctions behaviour (every auctions change is additive with
defaults; the auctions suites guard it). Pure logic (`realtime/`, `lib/`)
is framework-free so most rules are tested without React or network.

No `.specify/scripts/bash/update-agent-context.sh` exists in this spec-kit
version; no agent file is touched.

### Rendering per surface

| Surface | Mode | Server work | Client |
|---|---|---|---|
| `/sala-subasta-multiple/[slug]` | dynamic (cookies) | slug check, session → login redirect, metadata | whole room (gate, lots, channel, UI) |
| `multiple-rooms/[slug]/{room,channel,online}` | dynamic, `private, no-store` | Bearer reads | — |
| `multiple/[uid]/lot` | public, `s-maxage=60` | Data Cache 60 s detail | — |

## Gate G1 — realtime contract capture (blocking)

- **Blocks**: every task for FR-005–FR-007, FR-012, FR-015–FR-018, FR-020
  (parser, reducer, timers, channel hook, bidding, close/result wiring).
  Exception (Decision 2026-11-02): `parseRoomFrame` tests may be written
  before G1 on code-derived frames marked `// code-derived, re-verify after
  G1`; that slice merges only after its post-G1 re-verification task.
- **Does not block**: assets, shared ticker, route + entry gate, the four
  handlers, lot mapper, static grid/panel fed by the REST list, drawers,
  popups' REST parts.
- **Protocol**: [contracts/contract-capture.md](./contracts/contract-capture.md)
  (Decision 2026-11-02: the owner's **single** logged-in session in their
  browser, local app on `localhost:3000` → QA backend, no new QA accounts,
  plus a live QA multiple room; capture C1–C12 via DevTools (HAR) on the
  channel URL handed out by the PR2 `channel` handler, or the Angular QA
  front with the same account; sanitize; derive verbatim frames; R15-result
  diff; contracts updated; owner sign-off).
- **Precondition**: placing bids on QA during the capture (C7, C8, C10)
  needs the owner's **explicit permission at capture time**, recorded in
  the gate task; without it those items stay code-derived.
- **Re-checks after capture**: first-message limit (10 s), offer timeout
  (15 s), token derivation in the channel handler.
- **Open item (not decidable with one session)**: whether `bid.new` reaches
  every connected user or only the bidder. Verified later with a second
  browser profile if the owner provides one; the reducer is designed to be
  correct under either case (research R8, duplicate-amount guard).

## Review-size forecast and PR slicing

Forecast: **≈ 5 000 changed lines** (≈ 45 % tests), 13 chained PRs, each
≤ ~400 lines, each green on its own (lint, types, unit, coverage of its
files). Order follows priority P1 → P3; G1 sits before PR4.

| PR | Scope | Story | Gate | ~Lines |
|---|---|---|---|---|
| PR1 | assets + sounds copy; `shared/hooks/use-second-ticker` (auctions refactor, no behaviour change); feature skeleton (`index`/`server`/`constants`/`types`); `mapRoomLots` + `lib/countdown` + `lib/lot-view` with tests | US1 | — | 380 |
| PR2 | server reads + handlers `room`, `channel`, `online`, `lot` with `startLocalApi` tests | US1/US4/US5 | — | 400 |
| PR3 | route page + metadata; `requestMultipleEntry` extraction; `RoomGate`; `use-room-lots`; spinner/empty states; opt-in live e2e harness (`e2e/support/room-live.ts`: env gate, `storageState`, QA-host guard) + E1–E3 | US1 | — | 400 |
| G1 | contract capture (single session, needs PR2 `channel`), sanitized evidence, captured frames, R15-result, contract updates | — | **gate** | docs + ~150 frames |
| PR4 | `parseRoomFrame`, `roomReducer`, `room-timers` driven by fixtures | US1–US3 | after G1 | 400 |
| PR5 | `room-store`, `room-channel`, `use-room-channel` (connection states, 10 s limit, settle, resync), `ConnectionNotice` | US1 | after G1 | 380 |
| PR6 | `LotGrid`, `LotCard`, `LotOverlays`, icons, animations module | US1 | static parts before G1 | 400 |
| PR7 | `LotPanel`, `SummaryBar`, `CloseCountdown` (CSS flip), `RankingTable`, `ReserveBanner`, mobile drawer, panel navigation; live e2e E4, E6 (observed frames), E13 | US1 | after G1 | 400 |
| PR8 | `OfferButton`, `use-offer` (per-lot lock, 15 s, duplicate-amount guard), `AlertDialog` props, sounds; live e2e E7, E8, E11 (E7 only with `E2E_ROOM_ALLOW_BID=1`) | US2 | after G1 | 350 |
| PR9 | close flow wiring, `ResultModal`, `result-view`; live e2e E12 (observed close only) | US3 | after G1 | 300 |
| PR10 | `LotDrawer` ×3, `ProcessingLoader`, `GalleryCarousel` (Swiper) | US4 | — | 400 |
| PR11 | `ConnectedUsersTab/Popup` (multi-instance, 20 s), `StreamingPopup`, `useDraggable` | US5 | — | 350 |
| PR12 | URL sync, exit confirm, hidden-tab reload, red pulse | US6 | — | 350 |
| PR13 | live-region announcements, keyboard pass, parity fixes, coverage top-up, e2e E14 | all | — | 250 |

PR10–PR12 do not depend on G1 and can be reviewed while the gate is open,
but merge after PR7 (they mount inside the panel/grid).

`tasks.md` refines this table into 17 slices + G1 (each ≤ ~400 lines,
branch `029-sNN-<name>` off `029-sala-subasta-multiple`) and gives the
parallel worktree plan; the PR column above maps onto them there.

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|---|---|---|
| Initial lot list read on the client (Principle III) | SC-001: no room data before the client-only terms check (028 record in `localStorage`); the list must be re-read on the client after every reconnection anyway; lots stay under "Cargando..." until the channel settles, so SSR shows nothing earlier | Server render would leak room data to visitors without terms (RSC payload) or require a cookie mirror of the terms record that breaks the 028/Angular storage contract |
| Two entry points of the new feature (Principle II) | `server.ts` holds `server-only` reads for the handlers; a static path from the client-safe `index.ts` would break `next build` (015 T028) | A single entry point is the project-wide open item already recorded for every feature with server reads |
| Channel handler re-reads the room list per attempt | Fresh token per attempt from the first lot's uid, chosen server-side (FR-006, MR7) | Client-supplied `?lot=` lets the browser choose which lot's token is minted; caching the uid across attempts adds state for a ≤ 6-attempt path |
| E2E are opt-in live specs, not unattended CI runs (Decision 2026-11-02) | The owner is already logged in to the local app against QA; a local replay HTTP + WS backend would reintroduce the fixture-backed testing removed by commit 506588b and need a `ws` devDependency. The specs reuse an exported `storageState` (the login needs a human reCAPTCHA) and a live QA room | Local replay backend (rejected by the owner); live login inside the spec (reCAPTCHA needs a human) |

**SC-009 impact (recorded, wording not changed)**: SC-009 as written still
holds — e2e flows exist for US1–US3 and no automated test calls
production (the live specs abort unless the channel host is QA). What
changes: the e2e flows run only when a developer opts in (env vars + local
`storageState` + a live QA room), never unattended in CI; scenarios that
need a server misbehaving on demand (E5 no first frame, E9 `bid.error`,
E10 silent server, E12 close for 1st/2nd/other places) cannot be forced on
a live room and are proven by unit tests (reducer, timers, channel hook via
the `WebSocketImpl` seam, captured frames). SC-001/SC-002 "100 % of
automated runs" are therefore carried by the deterministic unit and Route
Handler suites, not by e2e. If the owner wants unattended e2e in CI, that
is a spec change (`/speckit-clarify`), not a silent reinterpretation.
| Custom single-lot panel instead of Swiper for the side panel | One mounted lot (vs 50 slides with overlays/countdowns) for SC-003, same observable behaviour (fade, arrows hidden at the ends, keyboard) | Swiper fade with all slides mounted is what made a close freeze every countdown in Angular (MR6) and multiplies per-frame renders |

## Risks and follow-up

- **G1 not available** (no live QA room, or the single session cannot
  enter it): realtime slices PR4–PR9 stay blocked; non-realtime slices
  continue. Owner action required.
- **Contract drift**: if captured frames change a functional rule, run
  `/speckit-clarify` before PR4.
- **`bid.new` broadcast**: if every bid emits it to everyone, another
  visitor's bid can release this visitor's lock early (Angular did the same,
  globally); kept unless the capture shows a distinguishing field.
- **Decision 2026-11-02 (replaces "E2E test backend vs constitution IV")**:
  the owner rejected a local replay backend for e2e (aligned with commit
  506588b). E2E are opt-in live specs on QA with the owner's session; unit
  tests keep `startLocalApi` and the socket `WebSocketImpl` seam (a
  transport test seam, not a backend mock). Before G1 only parser tests
  with code-derived frames may exist, each marked for re-verification
  after G1.
- **`bid.new` reach** unknown until a second session is available (see
  Gate G1); single-session capture cannot tell own-only from broadcast.
- **Live e2e flakiness**: depends on a live QA room's schedule; the specs
  skip (not fail) when the room has no live lot.
- **Next router and `popstate`**: back from the first pushed `?tabId` entry
  stays on the same pathname; an entry URL that already carries the same
  `?tabId#index` (a reload) pushes nothing, so back leaves the room — same
  quirk as Angular (`location.go` only when the URL differs).
- **Socket open hang**: the wrapper has no open timeout (Angular: 3 s);
  the 10 s first-message limit is armed at the start of each connect attempt,
  so a socket that never opens also ends in "Reintentar" (research R7).
- **Wake lock** (Angular's app-wide NoSleep) is not part of the spec; not
  ported.
