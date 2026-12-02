# Implementation Plan: Subasta en vivo (single live-auction room)

**Branch**: `030-subasta-en-vivo` | **Date**: 2026-11-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/030-subasta-en-vivo/spec.md`

## Summary

Build the room behind `/en-vivo/{uid}` (today a not-found page, reached from
the online detail's "Ingresar a subasta en vivo") as a new feature
`features/live-auction/`, reproducing Angular `front/live` at `feature/live`
`9cffef03` (source map `specs/_source-maps/live-auction.md`) except for the
decisions recorded in the spec.

- **Route and entry**: `app/(standalone)/en-vivo/[uid]/page.tsx` (existing
  chrome-less group). The server checks uid → session (login with return) →
  standing (sanctioned → `/subastas/{uid}`) → reads the public ISR detail
  and hands a trimmed `LiveAuction` to the client root (constitution 2.1.0
  V and III). The client checks the balance through a new `allowed` handler
  **before** opening the channel (fail closed); without balance the "Saldo
  insuficiente" dialog re-checks at 60 s (balance → connect; else `/`).
- **Server layer**: three new Bearer Route Handlers under
  `app/api/auctions/online/[uid]/`: `live-channel` (fresh token per attempt →
  `…/ws/live/{id}/?token=`), `allowed`, `comment` (POST `{message}`); a
  fourth, `live-status`, only if gate C12 shows a missed close is not resent.
- **Realtime and state** (owner-approved improvement): one
  `ReconnectingSocket` per visit (029 policy: 6 attempts, 1–8 s backoff,
  "Reconectando…"/"Reintentar", no REST reload after reconnecting); a pure
  frame parser; a per-mount **Zustand v5 vanilla store** + context hooks fed
  by a **pure reducer that returns effects** (keyed timers, sounds, feed
  scroll), following `features/multiple-auction-room/store/room-store.ts`,
  `realtime/room-reducer.ts`, `realtime/room-timers.ts`. Server data stays in
  TanStack Query. Fixes: hammer clock resync/restart (CSS bar, no
  progressbar.js), lock released by ack/error/channel loss/**15 s**, presses
  without a known amount ignored, **10 s** first-message limit, Lima
  countdown recomputed every second with total hours.
- **UI**: one tree switching at 992 px through a shared `useMediaQuery`
  hook, CSS animations, native scroll, Base UI dialogs, the 028 terms dialog
  (`online` record family), the 029 result view extracted to
  `features/auctions` and parameterized (live heading, comment form, close
  → `/`), comment form on React Hook Form + Zod, Screen Wake Lock.
- **Gate LQ13**: the real `/ws/live/{id}/` contract is captured on QA with
  the owner's single logged-in session before any realtime task
  ([contracts/contract-capture.md](./contracts/contract-capture.md),
  C1–C14); **bids and the comment are placed only by the owner, by hand**.
- **E2E**: opt-in **live** Playwright spec on QA with the developer's
  exported session (029 decision), never in CI, never production, and a
  guard that fails any test that sends `bid.create`.

## Technical Context

- **Language/Version**: TypeScript 5 strict, React 19.2, Next.js 16.3.6 (App
  Router, Turbopack, `cacheComponents` off), Node v24. Next docs read for
  this plan: research "Sources read" (route handlers, route groups, dynamic
  routes, `redirect`/`notFound`, `generate-metadata` `robots`, `useRouter`,
  authentication guide).
- **Primary Dependencies**: existing only — `zustand@5` (`createStore` per
  visit), `@tanstack/react-query@5`, `@base-ui/react` (Dialog, AlertDialog),
  `react-hook-form` + `zod` + `@hookform/resolvers` (comment form), `sonner`
  (comment error), `next/image`. **No new dependency**: progressbar.js,
  perfect-scrollbar, moment and nosleep.js are replaced by CSS, native
  scroll, `Intl` (existing Lima helpers) and the Screen Wake Lock API.
- **Storage**: none new. Writes/reads the 028 terms record with the new
  `online` family (`pasalaposta-storage.online.{companySlug}`); httpOnly
  session cookie read server-side; no Data Cache for session/live data
  (`no-store`); the page reuses the detail's 60 s Data Cache.
- **Testing**: Vitest + RTL, strict TDD, coverage ≥ 80 % of the new module,
  handlers and page; Route Handlers and client helpers against
  `startLocalApi` (`LiveApiContext.apiBase` seam); socket only via
  `ReconnectingSocket`'s `WebSocketImpl` seam; reducer/timers with fake
  timers and gate fixtures; Lima-time cases in the `tz-*` projects.
  Playwright `e2e/en-vivo-live.spec.ts`: opt-in, env-gated, QA host guard,
  bid guard (research R16).
- **Target Platform**: modern browsers 375–1440 px+; Node server.
- **Project Type**: web app (single Next.js project).
- **Performance Goals**: hammer steps/bar within ±250 ms (SC-002); a
  counter frame never re-renders the feed (per-slice selectors); countdown
  error ≤ 1 s (SC-005).
- **Constraints**: the browser talks only to same-origin handlers, S3 media
  and the socket URL handed out by the server (FR-027); no session token in
  the browser; parity ≤ 4 px at 4 widths (SC-006); copy verbatim; Angular
  behaviour unless the spec says fixed/added; no automated bids.
- **Scale/Scope**: 1 route, 3 new Route Handlers (+1 conditional), 1 new
  feature folder (~35 source files incl. ~20 components), additive changes
  in `features/auctions` (detail flag, terms family, `AlertDialog` backdrop,
  shared result view), 2 shared helpers (`use-media-query`, `play-sound`),
  2 assets, 0 env variables, 0 runtime dependencies.

## Constitution Check

*GATE: evaluated before Phase 0 and again after Phase 1 (constitution 2.1.0).*

| Principle | Compliance | Status |
| --- | --- | --- |
| I. Fixed stack | Zustand store per visit for client state; TanStack Query for every client read and the comment mutation; native WebSocket through the project wrapper; Base UI dialogs (the project's dialog system, inherited) + `AlertDialog`; RHF + Zod for the comment form; `sonner` for its error. No new library (R10, R11, R18). | ✅ |
| II. Features | New `features/live-auction/` (one Angular module). `index.ts` (client-safe) + `server.ts` (server-only) as every feature with server reads (015 T028). Cross-feature use only via `@features/auctions`, `@shared`, `@core`; the 029 result view moves to `features/auctions` instead of being imported across features. | ⚠ inherited deviation (two entry points) |
| III. Server by default | The page is a Server Component: session, standing and the auction detail are read on the server (initial render), the room hydrates over the WebSocket — the rule written for `en-vivo`. Client islands only where needed (socket, store, `localStorage`, `window`). | ✅ |
| IV. Explicit states, 403 | Unions `LiveLoad`, `LiveConnection`, `BalanceCheck` (data-model §3); helpers never throw; upstream 401/403 → `clearSession()` in handlers / `/api/auth/expired` from the page + `useSessionExpired()` (FR-026); no mock backend: real local servers, captured frames are test-only data. | ✅ |
| V. httpOnly auth + room entry (2.1.0) | Session only in cookies; Bearer only server-side; the browser gets a per-auction socket URL. Entry: session (server) → sanctioned refused to the online detail (server) → terms of the day `online` family unless pre-offer (press time) → balance via the server layer before connecting, fail closed. | ✅ |
| VI. Next 16 | `params` awaited; `force-dynamic` + `private, no-store` on session handlers; no `"use cache"` on live/balance data; `redirect()`/`notFound()` outside `try`; no `proxy.ts` change; progressbar.js / perfect-scrollbar / nosleep.js not used (no Turbopack audit needed). | ✅ |
| VII. TDD ≥ 80 % | RED before GREEN per task; coverage `include` += the module, the three handlers, the page, the shared helpers; handlers tested for success/error/authorization; e2e for US1, US3 (press rules and terms dialog, no bid) and US4 (observed close) as opt-in live specs. | ✅ (see Complexity Tracking) |
| VIII. Aliases, zero warnings | `@core`, `@shared`, `@features`, `@app`; `next/image`; `lint --max-warnings=0`. | ✅ |
| IX. SEO | Not `(public)`; session page → `robots: {index:false, follow:false}` with Angular's title/description (FR-003). | ✅ |
| Env variables | None new. | ✅ |
| **Gate LQ13** (spec Assumptions) | Real contract capture before realtime tasks. | ⛔ open — blocks realtime slices only |

**Post-design re-check** (after data-model and contracts): no new
violations. The ⚠ row is the inherited two-entry pattern; LQ13 is the only
blocking item and is scheduled before the realtime chain.

## Project Structure

### Documentation (this feature)

```text
specs/030-subasta-en-vivo/
├── spec.md
├── plan.md                    # this file
├── research.md                # R1–R18 (+ R15-result after the gate)
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── api.md                 # upstream L1–L5 + WS (code-derived until the gate)
│   ├── route-handlers.md      # 3 new (+1 conditional) handlers, query keys
│   ├── realtime.md            # frames, client frame, lock, gate questions
│   ├── contract-capture.md    # gate LQ13 protocol (C1–C14), fixture derivation
│   └── pages.md               # route, states, components, copy, a11y
├── capture/README.md          # gate evidence index, owner-manual steps, sign-off
├── checklists/requirements.md
└── tasks.md                   # /speckit-tasks
```

### Source Code (repository root)

```text
app/(standalone)/en-vivo/[uid]/
├── page.tsx                   # uid → session → standing → detail → <LiveAuctionRoom> | <LiveLoadError>
└── __tests__/page.test.tsx

app/api/auctions/online/[uid]/
├── live-channel/route.ts      # new — L1 id + L2 token → {mode, url}
├── allowed/route.ts           # new — L4
├── comment/route.ts           # new — L5 POST
└── live-status/route.ts       # CONDITIONAL (gate C12)

features/live-auction/
├── index.ts / server.ts       # client-safe entry / server-only entry
├── constants.ts               # LIVE_COPY, timings (data-model §8), LIVE_ASSETS, LIVE_METADATA
├── types.ts
├── mappers.ts                 # toLiveAuction
├── server/live-reads.ts       # fetchLiveChannel, fetchLiveAllowed, postLiveComment (+ fetchLiveStatus)
├── api/live-api.ts            # LiveApiContext + client helpers
├── realtime/
│   ├── live-frame.ts          # parseLiveFrame (never throws)
│   ├── live-reducer.ts        # pure reducer → {state, effects}
│   ├── live-timers.ts         # keyed scheduler + applyEffects
│   └── live-channel.ts        # ReconnectingSocket + credential per attempt
├── store/
│   ├── live-store.ts          # createLiveStore (vanilla zustand) + provider + useLive
│   └── live-selectors.ts
├── hooks/
│   ├── use-live-balance.ts    # allowed query + 60 s re-check
│   ├── use-live-channel.ts    # connection, first-message limit, close, (conditional) status re-read
│   ├── use-live-offer.ts      # press rules, terms of the day, lock
│   ├── use-live-comment.ts    # mutation + navigation
│   └── use-wake-lock.ts
├── lib/countdown.ts           # formatHms (tz projects)
├── components/                # contracts/pages.md §4 (+ icons.tsx, live-animations.module.css)
└── __tests__/ (+ fixtures/ from the gate, support/fake-web-socket.ts)

features/auctions/              # additive changes
├── detail-mappers.ts, types.ts # + considerReservationPrice, AuctionResult
├── lib/terms-acceptance.ts     # + family "multiple" | "online"
├── lib/result-view.ts          # moved from 029, + variant
├── components/result/result-modal.tsx  # moved from 029, + variant, footer, onClose
├── components/dialogs/alert-dialog.tsx # + backdrop "blur"
├── constants.ts                # + RESULT_COPY, RESULT_ASSETS
└── index.ts                    # + exports

features/multiple-auction-room/ # wrappers only (behaviour unchanged)
├── components/result-modal.tsx, lib/result-view.ts  # re-export shared, variant "multiple"
├── types.ts                    # LotResult = AuctionResult
└── lib/sound.ts                # re-exports shared playSound

shared/hooks/use-media-query.ts, shared/lib/play-sound.ts
public/audio/inicio-auction.mp3, public/images/live-auction/rec.png
e2e/en-vivo-live.spec.ts, e2e/support/live-auction.ts   # opt-in live, bid guard
vitest.config.ts               # coverage include; tz project include += live countdown test
```

**Structure Decision**: a new feature folder (constitution II, map §13)
because the room is its own Angular module with its own state machine. It
consumes `features/auctions` only through its public entries; every auctions
change is additive with defaults, and the 029 room keeps its behaviour behind
thin wrappers (its suites guard it). Pure logic (`realtime/`, `lib/`, store
selectors) is framework-free so most rules are tested without React or
network.

No `.specify/scripts/bash/update-agent-context.sh` exists in this spec-kit
version; no agent file is touched.

### Rendering per surface

| Surface | Mode | Server work | Client |
| --- | --- | --- | --- |
| `/en-vivo/[uid]` | dynamic (cookies) | uid, session, standing, ISR detail, metadata | balance, channel, store, UI |
| `online/[uid]/{live-channel,allowed,comment,live-status}` | dynamic, `private, no-store` | Bearer reads/write | — |

## Gate LQ13 — realtime contract capture (blocking)

- **Blocks**: every task for FR-006–FR-008, FR-010–FR-020 wiring: parser
  merge (re-verify), reducer, timers, store, channel hook, room wiring,
  hammer-clock flow, offer hook and wiring, close/result wiring, conditional
  fallback. Exception (029 precedent): `parseLiveFrame` tests may be written
  before the gate on code-derived frames marked `// code-derived, re-verify
  after G1`; that slice merges only after its re-verification task.
- **Does not block**: assets, shared helpers, detail flag, terms family,
  `AlertDialog` backdrop, result extraction, handlers, page + entry rules,
  balance flow, presentational components (layout, header, ranking, counters,
  users panel, feed, hammer bar, countdown, bid button, comment form).
- **Protocol**: [contracts/contract-capture.md](./contracts/contract-capture.md)
  — the owner's single logged-in session on `localhost:3000` → QA, a QA
  online auction followed to its close, C1–C14 via DevTools on the URL from
  the S04 `live-channel` handler (or the Angular QA room), sanitized, frames
  derived, R15-result, contracts updated, owner sign-off.
- **Owner-manual items**: C8 (own bid), C9 (rejected bid), C10 (if the
  owner bids past the reserve), C11 own place, C13 (comment on 1st place).
  Agents only observe; they never click the bid button, never send a socket
  frame, never post a comment.
- **Decisions at exit**: C12 → the R7 fallback slice S15 is dropped (close
  resent) or enabled (not resent, status field named); C13 → comment linked /
  not linked (stop) / open; re-check 10 s, 15 s, `bid.time` meaning, resume
  rule.

## Review-size forecast and PR slicing

Forecast: **≈ 5 200 changed lines** (≈ 45 % tests), 16 slices + the gate,
each ≤ ~400 lines and green on its own. `tasks.md` gives the slice table,
branches `030-sNN-<name>`, waves of disjoint files for parallel worktrees
under `../plp-fend-worktrees/<slice>`, and the merge chain. Realtime slices
(S06 merge, S07, S08, S12–S15) wait for the gate; S15 exists only if C12
says the close is not resent.

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
| --- | --- | --- |
| Two entry points of the new feature (Principle II) | `server.ts` holds `server-only` reads for the handlers; a static path from the client-safe `index.ts` would break `next build` (015 T028) | A single entry point is the project-wide open item already recorded for every feature with server reads |
| Shared result view moved into `features/auctions` (touches 029) | LQ20: one parameterized view, not a copy; a direct import from `features/multiple-auction-room` would cross feature boundaries | Duplicating the modal (spec rejects); importing across features (constitution II) |
| Standing checked on the server page **and** again by the channel handler | FR-001 refuses sanctioned visitors before anything renders; the channel handler must still refuse a sanction applied after entry (spec edge case) | Client-only check through `useViewer` (room flashes before the redirect) |
| E2E are opt-in live specs that never bid | Bids are placed only by the owner, by hand (owner rule, 029 T029); the login needs a human reCAPTCHA; no local replay backend (commit 506588b) | A replay backend (rejected by the owner in 029); automated bids on QA (forbidden) |

**SC-009 impact (recorded, wording not changed)**: e2e flows exist for
US1 (entry, room, viewports, reconnection), US3 (press rules and the terms
dialog without sending an offer) and US4 (an observed close); no automated
test calls production; none bids. Scenarios that need a server misbehaving
on demand or a bid (sanctioned, no balance, `bid.error`, silent server,
result copy per place, the 60 s re-check, an accepted offer) are proven by
the deterministic unit suites; the owner's manual QA smoke covers a real
bid. If the owner wants unattended e2e in CI, that is a spec change.

**SC-008 note**: the automated accessibility check is the RTL role/name and
keyboard sweep of T113 (028 R11 precedent: no `@axe-core/playwright`, no new
dependency); "zero critical violations" is read as "every interactive element
named, focusable and keyboard operable, dialogs trapping focus". Adding axe
would be a dependency decision for the owner.

**FR-023 note**: the auction detail is server data held in Next's Data Cache
and passed as props (constitution III), not copied into the store; only
values derived at creation (`started` from `startsAt`) live there.

## Risks and follow-up

- **Gate not available** (no QA online auction during the owner's session):
  realtime slices stay blocked; non-realtime slices continue. Owner action
  required.
- **Contract drift**: if captured frames change a functional rule (e.g.
  `bid.time` is "remaining" rather than "idle" seconds), run
  `/speckit-clarify` before S07.
- **Comment not linked** (C13): the comment slice does not merge until the
  owner decides (spec FR-022).
- **Resume after stop** (research R9): an interpretation of FR-013; inert if
  the server never sends frames after `bid.stop` (C11).
- **`bid.new` releases any visitor's lock** (Angular parity): a press between
  someone else's `bid.new` and the next `bid.amount` may send a stale amount
  that the server rejects with `bid.error` (shown, lock released).
- **Wake Lock** unsupported in some browsers: silently ignored (SHOULD).
