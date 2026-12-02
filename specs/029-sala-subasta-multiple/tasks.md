---

description: "Task list for 029-sala-subasta-multiple"
---

# Tasks: Sala de subasta múltiple (live multiple-auction room)

**Input**: Design documents in `specs/029-sala-subasta-multiple/`

**Prerequisites**: plan.md, spec.md (US1–US6, FR-001–FR-032, SC-001–SC-009),
research.md (R1–R17), data-model.md, contracts/api.md,
contracts/route-handlers.md, contracts/realtime.md,
contracts/contract-capture.md, contracts/pages.md, quickstart.md, source map
`specs/_source-maps/multiple-auction-room.md` ("map §n", "MR1–MR24"),
constitution 2.0.0; the shipped 014/015/017/028 foundation
(`core/auth`, `core/realtime/reconnecting-socket.ts`, `features/auctions`,
`app/api/auctions/multiple-rooms/[slug]/allowed`).

**Tests**: MANDATORY (constitution VII, Strict TDD). Every story lists its
**RED** tasks (tests written first, run, and failing for the right reason)
before its **GREEN** tasks (minimum code to pass, then refactor). Coverage
≥ 80 % of `features/multiple-auction-room/**`, the new Route Handlers and
the new page. Nothing mocks `fetch`, `core/http-client` or the data layer:
Route Handlers run against `startLocalApi` (`core/__tests__/local-api.ts`)
with the cookie jar; client reads against a `startLocalApi` server through
`RoomApiContext.apiBase`; the socket through the wrapper's `WebSocketImpl`
seam (a transport test seam, not a backend mock).

**Product-owner rule**: behaviour is **exactly Angular's**
(`feature/live` `9cffef03`) except the decisions marked **fixed**/**added**
in spec.md. Copy is verbatim (contracts/pages.md §6). If a task needs a
behavioural decision not in the spec/contracts, stop and ask.

**Decision 2026-11-02 (e2e and capture)**: no local replay HTTP + WS
backend and no `ws` dependency. E2E are **opt-in live** specs
(`e2e/sala-subasta-multiple-live.spec.ts`, pattern of
`e2e/auth-login-live.spec.ts`) using the developer's exported
`storageState` against a live QA room; never in CI, never production.
Gate G1 uses the owner's single logged-in session; bids on QA need the
owner's explicit permission at capture/run time. Frames used by unit tests
come from G1; before G1 only parser tests with code-derived frames marked
`// code-derived, re-verify after G1`.

**Inherited conventions**: Spanish copy / English identifiers; cross-feature
imports only through `@features/auctions` (client-safe), `@shared/*`,
`@core/*`; the new feature has `index.ts` (client-safe) and `server.ts`
(`server-only`, imported only from `app/`); `vi.mock("server-only", () =>
({}))` where needed; `params` awaited; `redirect()`/`notFound()` outside
`try`; Tailwind `min-[768|1024|1200px]:` variants; `next/image` only
(`unoptimized` for gifs); zero ESLint warnings; builds on port 3100 only and
stopped by PID (`lsof -ti tcp:3100 | xargs kill`), never by name;
`vitest.config.ts` globs with escaped parens. Read the relevant guides under
`node_modules/next/dist/docs/` before writing Route Handlers or the page
(`AGENTS.md`). One commit per task (conventional commits, no AI
attribution).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[US#]**: user story from spec.md (US1–US6)
- **⛔G1**: gated by Gate G1 (cannot start before T032 sign-off)
- **Slice** headers name the PR slice and its branch (see "PR slices and parallel execution plan")

---

## Phase 1: Setup

**Purpose**: baseline, coverage scope, ignore rule for the exported session, assets.

### Slice S01 `029-s01-foundation` (part 1)

- [X] T001 Baseline before any change: `npx vitest run`, `npx tsc --noEmit`, `npm run lint -- --max-warnings=0`; record file/test counts and any pre-existing failure as a note under this task in `specs/029-sala-subasta-multiple/tasks.md` and in the S01 PR notes (report, do not fix).
  - Baseline (clean tree, branch `029-s01-foundation`, before any change): `npx vitest run` → 306 files, 2039 tests, all passing. `npx tsc --noEmit` → exit 0. `npm run lint -- --max-warnings=0` → exit 1, 0 errors and 1 pre-existing warning: `import/order` in `features/auctions/__tests__/right-card.test.tsx:4` (not fixed here, out of S01 scope).
- [X] T002 [P] Edit `vitest.config.ts`: `coverage.include` += `features/multiple-auction-room/**/*.{ts,tsx}`, `app/\(standalone\)/sala-subasta-multiple/**/*.{ts,tsx}`, `app/api/auctions/multiple-rooms/**/*.ts`, `app/api/auctions/multiple/\[uid\]/lot/**/*.ts`, `shared/hooks/use-second-ticker.ts`; `coverage.exclude` += `features/multiple-auction-room/__tests__/**`; the `tz-lima`/`tz-tokyo`/`tz-new-york` projects' `include` += `features/multiple-auction-room/lib/__tests__/{countdown,pulse}.test.ts` (escaped-paren pattern of 016 T049).
- [X] T003 [P] Edit `.gitignore`: add `e2e/.auth/` (the exported `storageState` holds the QA session cookie and is never committed, quickstart §2.1).
- [X] T004 [P] Copy legacy assets per research R17 from `pasalaposta-frontend/src/assets` into `public/images/multiple-auction-room/{404-auction.svg,icon-user.svg,video-play.svg,hammer.gif,timer-2.gif}`, `public/images/multiple-auction-room/result/{1,2,3,check}.png`, `public/audio/otros-lances.mp3`, `public/audio/se-levanta-precio-de-reserva.mp3`; verify each file's size against the source (byte-identical copies).

---

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: shared ticker, feature skeleton, pure helpers, shared UI
primitives and the two Route Handlers that the room and Gate G1 need
(`room`, `channel`).

**⚠️ CRITICAL**: no user story work begins before T010; G1 needs T026.

### Slice S01 `029-s01-foundation` (part 2)

- [X] T005 [P] RED `shared/hooks/__tests__/use-second-ticker.test.ts`: one shared 1 s interval for any number of subscribers (`useSyncExternalStore`), interval cleared when the last subscriber leaves, server snapshot stable, no domain logic.
- [X] T006 GREEN `shared/hooks/use-second-ticker.ts` (promoted from `features/auctions/hooks/use-countdown.ts`) and refactor `features/auctions/hooks/use-countdown.ts` to use it — behaviour unchanged: the existing `features/auctions` countdown tests must pass untouched.
- [X] T007 [P] RED `features/multiple-auction-room/__tests__/constants.test.ts` (copy of contracts/pages.md §6 verbatim, incl. "2do postor:" without trailing space, "Galería de imagenes", "Usuarios <br/> Conectados"; timing values of data-model §10 exactly: `SETTLE_IDLE_MS` 1000, `FIRST_MESSAGE_TIMEOUT_MS` 10000, `OFFER_TIMEOUT_MS` 15000, `OFFER_ERROR_DELAY_MS` 1000, `STOP_CLEAR_DELAY_MS` 3000, `EXTRA_TIME_MS` 6000, `CLOSE_MS` 8000, `ONLINE_POLL_MS` 20000, `HIDDEN_RELOAD_MS` 5000, `LAST_HOUR_MS` 3600000, `PULSE_EVERY_MS` 30000, `PULSE_ON_MS` 4000, `LIVE_TOOLTIP_MS` 2500; slug pattern `/^[a-z0-9][a-z0-9-]{0,99}$/`) and `features/multiple-auction-room/__tests__/entry-points.test.ts` (`index.ts` never imports a `server-only` module).
- [X] T008 GREEN feature skeleton: `features/multiple-auction-room/constants.ts` (`ROOM_COPY`, timings, asset paths, `ROOM_SLUG_PATTERN`, `ROOM_METADATA` per contracts/pages.md §1), `features/multiple-auction-room/types.ts` (every type of data-model §2–§9: `RoomLot`, `LotLive` incl. `lastSentAmount`, `RankingEntry`, `LotResult`, `RoomState`, `GateState`, `RoomLoad`, `ConnectionState`, `RoomEvent`, `LotDetail`, `ConnectedUser`, popup state), `features/multiple-auction-room/index.ts` (client-safe, constants/types only for now), `features/multiple-auction-room/server.ts` (`import "server-only"`, no exports yet). After this task `constants.ts` and `types.ts` are **frozen**: later slices may only add to them in the slice that owns the change (see parallel plan).
- [X] T009 [P] RED `features/multiple-auction-room/lib/__tests__/countdown.test.ts` (also run by the tz projects): `splitUntil(endAt, now)` → `{hours, minutes, seconds}` zero-padded, hours unbounded (e.g. "50"), `≤ 0` → `00/00/00`; `endAtFor(endDate, endHour)` via `parseLimaDateTime("{date part of date_hour} {end_hour}")`, never `new Date(naive)` (MR8); `null` parts → `null`; an `extra.time` `HH:mm:ss` recomputes with the same date part.
- [X] T010 GREEN `features/multiple-auction-room/lib/countdown.ts`; add `parseLimaDateTime`, `hasAcceptedToday` and `AlertDialog` to the public entry `features/auctions/index.ts` (exports only, no behaviour change).

### Slice S02 `029-s02-shared-ui`

- [X] T011 [P] RED `features/auctions/components/dialogs/__tests__/alert-dialog.test.tsx` (extend): `width?: number` default 400 (existing callers unchanged), 375/300 applied; `hideTitle?: boolean` keeps the accessible name through a visually hidden title; `dismissible?: boolean` (default `true`) — `false` ignores the `escape-key` and `outside-press` reasons (Angular `disableClose`).
- [X] T012 GREEN `features/auctions/components/dialogs/alert-dialog.tsx` (additive props, defaults unchanged; existing auctions suites stay green).
- [X] T013 [P] RED `features/multiple-auction-room/components/__tests__/icons.test.tsx`: `CloseIcon`, `SearchIcon`, `AddIcon`, `ChevronLeftIcon`, `SwiperArrowLeftIcon`, `SwiperArrowRightIcon`, `GroupIcon` and the card service icons render an `svg` with the exact path data of `assets/icons/google-fonts.svg` (map §6.2, §10) and `aria-hidden="true"`.
- [X] T014 GREEN `features/multiple-auction-room/components/icons.tsx`.
- [X] T015 [P] `features/multiple-auction-room/components/room-animations.module.css`: keyframes and classes of research R11 with Angular's timings (flip 0.5 s `cubic-bezier(0.45, 0, 0.55, 1)` with per-unit delay, card select `::before` .3 s, red `pulse` 1.5 s infinite 4 px `#f93232`, ticker `moveUp` 6 s linear infinite, ranking row fade-in 1 s, panel fade 300 ms, drawer slide .25 s, mobile panel slide 500 ms, live tooltip blink 2.5 s); `@media (prefers-reduced-motion: reduce)` stops ticker, pulse and flip. (CSS only; asserted by the component tests that use the classes.)
- [X] T016 [P] RED `features/multiple-auction-room/lib/__tests__/lot-view.test.ts`: ribbon (`live` → "En vivo", `finished` → "Cerrado", else none); ticker (leaders → "1er postor:"/"2do postor:" alternating when both; else "Sin ofertas" if live, "Subasta cerrada" if finished, nothing otherwise); card price shown when `live && currentPrice` is truthy; panel next-amount line when `live && currentPrice` truthy **and** `nextAmount !== null`; button variant (live → offer, finished → results, upcoming/in-progress → empty inert, MR10); overlays only when `state === "live"`.
- [X] T017 GREEN `features/multiple-auction-room/lib/lot-view.ts`.
- [X] T018 [P] RED `features/multiple-auction-room/lib/__tests__/sound.test.ts`: `playSound(src)` calls `new Audio(src).play()`; a rejected `play()` and a throwing `Audio` constructor are swallowed silently.
- [X] T019 GREEN `features/multiple-auction-room/lib/sound.ts`.

### Slice S03 `029-s03-room-handlers`

- [X] T020 [P] RED `features/multiple-auction-room/__tests__/mappers.test.ts` — `mapRoomLots(raw)` (data-model §2): "non-array → `[]`; items without a positive integer `id` are dropped; order kept"; `auction_state` 1/2/3/4 → `upcoming`/`in-progress`/`live`/`finished`, "anything else → `"upcoming"`"; `endAt` via `parseLimaDateTime` (date part of `date_hour` + `end_hour`), `null` when missing; `endDate` kept; `warranty` "**raw** text (MR19, reproduced)"; `imageUrl`/`companyLogoUrl` "https only"; `feeName` from `fee.name` or `null`; `streamingUrl` or `null`; `currency`, `visits`, `participants`, `total_offers`, `category`, `brand` not read.
- [X] T021 GREEN `features/multiple-auction-room/mappers.ts` (`mapRoomLots`).
- [X] T022 [P] RED `app/api/auctions/multiple-rooms/[slug]/room/__tests__/route.test.ts` against `startLocalApi` + cookie jar (precedent `app/api/auctions/multiple/[uid]/visit/__tests__/route.test.ts`), contract route-handlers §1: no session 401 `{"error":"unauthenticated"}`; upstream 401/403 → session cleared + 401; ok → 200 `{"lots": RoomLot[]}` (non-array → `[]`); other failure / timeout → 502 `{"error":"upstream"}`; slug failing `/^[a-z0-9][a-z0-9-]{0,99}$/` (`UPPER`, `a/b`, empty, 101 chars) → 404 `{"error":"not-found"}` with no upstream call; `Cache-Control: private, no-store`; token never in the body.
- [X] T023 [P] RED `app/api/auctions/multiple-rooms/[slug]/channel/__tests__/route.test.ts`, contract route-handlers §2: no session / upstream 401/403 on either call → 403 `{"error":"unauthenticated"}` (session cleared when needed); empty room list → 404 `{"error":"empty"}`; E2 or E3 failure, token missing → 502; `NEXT_PUBLIC_SOCKET_URL` unset → 502 (logged); ok → 200 `{"mode":"live","url":"{SOCKET}/multiple/{slug}/?token={encoded}"}` with the base's trailing slashes trimmed; E3 called with the **first** lot's uid; two requests → two E3 calls (fresh token per attempt, FR-006); `private, no-store`.
- [X] T024 GREEN `features/multiple-auction-room/server/room-reads.ts` (`fetchRoomLots`, `fetchRoomChannel`; Bearer through the existing `callWithSession` pattern, `cache: "no-store"`, `UPSTREAM_TIMEOUT_MS`) and export them from `features/multiple-auction-room/server.ts`.
- [X] T025 GREEN `app/api/auctions/multiple-rooms/[slug]/room/route.ts` (`dynamic = "force-dynamic"`).
- [X] T026 GREEN `app/api/auctions/multiple-rooms/[slug]/channel/route.ts` (`dynamic = "force-dynamic"`).

**Checkpoint**: `npx vitest run shared/hooks features/multiple-auction-room app/api/auctions/multiple-rooms` green; auctions suites unchanged; the `channel` handler answers on the owner's local app (`:3000` → QA), which G1 needs.

---

## Phase 3: Gate G1 — real realtime contract capture (BLOCKING for realtime)

**Purpose**: replace the code-derived contract with captured evidence
(spec Q20, research R15, contracts/contract-capture.md).

**Gates (cannot start before T032)**: T055, T056–T080, T083, T084, T087,
T088, T091, T094–T097, T148, T149, T151.
**Does not gate**: T001–T026, T033–T054, T081, T082, T085, T086, T089,
T090, T092, T093, T098–T147, T150.

### Slice G1 `029-g1-contract-capture` (docs + captured frames, no application code)

- [X] T027 Preconditions recorded in `specs/029-sala-subasta-multiple/capture/README.md`: the owner's **single** logged-in session on `http://localhost:3000` (QA backend) passes the entry rules (balance > 0, terms accepted today via 028); live QA multiple room identified (≥ 3 lots: one live closing during the session, one upcoming, one finished; one with a reserve price, one with `streaming_url`) — slug as a placeholder; T026 running locally (or the Angular QA front signed in with the same account); **explicit owner permission to place bids on QA, given at capture time, with its date — or "no permission" (C7, C8, C10 then stay code-derived)**. No new QA accounts.
- [X] T028 Capture without bids — C1 (session's `allowed`), C2, C3, C4, C5, C6 (3 connects, time to first frame, burst), C9, C11, C12 — via Chrome DevTools (Network, WS → Messages, HAR) in the logged-in browser on the URL from `/api/auctions/multiple-rooms/{slug}/channel`; raw HAR stays outside the repo; sanitized excerpts to `specs/029-sala-subasta-multiple/capture/C{n}.md` (tokens → `"<token>"`, aliases → `postor-a`/`postor-b`/`postor-c`, personal data removed; amounts, ids, timings, types, key names verbatim).
- [X] T029 (**not performed — blocked; accepted open by owner**, 2026-11-02: permission granted, the automated `bid.create` was blocked by Claude Code's safety classifier; C7, C8, C10 recorded as open) Capture with bids **only if T027 records permission** — C7 (frames the session receives after its `bid.create`, ack latency, whether `bid.amount`/`bid.ranking` follow an accepted bid), C8 (outdated amount → `bid.error` text), C10 (`bid.stop`, `extra.time` format, the session's own `bid.close`) → `specs/029-sala-subasta-multiple/capture/C{7,8,10}.md`. Mark **open**: C1 no-balance, C7 second visitor and `bid.new` reach (own-only vs broadcast — not decidable with one session), C8 no-balance text, C10 other places.
- [X] T030 (`room-frames.ts` done; `room-lots.json`, `online.json`, `lot-detail.json` **skipped** — no raw E2/E4/E5 body captured, C2/C4 open) Derive unit-test data (test-only, never imported by app code, never served): `features/multiple-auction-room/__tests__/fixtures/room-frames.ts` (`export const FRAMES = {…}`, each entry the verbatim sanitized frame text with a comment citing `capture/Cn.md` and timestamp; frames not observed keep a hand-written value marked `// code-derived, not observed (map §3.3)`), `…/fixtures/room-lots.json` (E2), `…/fixtures/online.json` (E5), `…/fixtures/lot-detail.json` (E4).
- [X] T031 Exit docs: append **R15-result** to `specs/029-sala-subasta-multiple/research.md` (table "map §3.3 expected vs captured" for every row of contracts/realtime.md §2 and every question of §5, open items listed); update `contracts/realtime.md`, `contracts/api.md`, `data-model.md` to the captured shapes (status line "verified on QA, {date}"); re-check R7 (10 s) against C6, R8 (15 s and the duplicate-amount guard) against C7, R4 token derivation against C3/C5. If a captured shape changes a functional requirement → STOP and run `/speckit-clarify` before any gated task.
- [X] T032 Owner sign-off recorded under this task in `specs/029-sala-subasta-multiple/tasks.md` and in `specs/029-sala-subasta-multiple/capture/README.md` (date, open items accepted). Gate opens for the tasks listed above.
  - **Sign-off 2026-11-02** (owner, verbatim): "termina de implementar primero, al final yo hago las pruebas" — proceed with bid/close frames code-derived and marked open; the owner validates bidding manually at the end. Bid permission granted 2026-11-02; the automated bid was blocked by the safety classifier.
  - **Open items accepted**: C1 no-balance account; C2 raw E2 body (and the `bid.time` vs `endAt` discrepancy of lot 4379); C4 E4/E5 bodies; C5 another lot's token; C7 own-bid frames, ack latency, second visitor, `bid.new` reach; C8 `bid.error` texts; C9 `bid.message`; C10 `bid.stop`, `extra.time` format, `bid.close` (all places); C12 idle (pending re-run); possible single connection per user; second visitor/profile.
  - **Next-slice impact** (research R15-result): T055 must accept `auction_id: null` for the room-level `bid.resumen`/`room.stats`; S08 applies `bid.resumen` to the room, not to a lot.

**Checkpoint**: G1 signed off; realtime slices S08, S09, S11–S13 may start; S07 may merge after T055.

---

## Phase 4: User Story 1 — Enter the room and watch every lot live (Priority: P1) 🎯 MVP

**Goal**: gated entry, lot grid + side panel, live updates from the channel,
bounded reconnection, visible connection states.

**Independent Test**: unit/route suites green; with the opt-in live spec
(`E2E_LIVE_ROOM=1`, quickstart §2) E1, E2, E4, E6 (observed frames) and E13
pass on a live QA room.

### Slice S05 `029-s05-room-entry` (not gated)

- [X] T033 [P] [US1] RED `features/auctions/__tests__/multiple-entry.test.ts`: `requestMultipleEntry(slug, apiBase?)` against `startLocalApi` answering `/api/auctions/multiple-rooms/{slug}/allowed` → `{status:"ok", hasBalance}` / `{status:"guest"}` / `{status:"failed"}` (502, network error); never throws; `features/auctions/hooks/__tests__/use-participation*` stay green.
- [X] T034 [US1] GREEN `features/auctions/lib/multiple-entry.ts` (moved out of `features/auctions/hooks/use-participation.ts`, which now imports it) and export `requestMultipleEntry` from `features/auctions/index.ts`.
- [X] T035 [P] [US1] RED `features/multiple-auction-room/api/__tests__/room-api.test.ts`: `fetchRoomLots`, `fetchRoomChannel`, `fetchRoomOnline`, `fetchLotDetail` prefix paths with `apiBase` from `RoomApiContext` (default `""`); against `startLocalApi`: 200 parsed, 401/403 → discriminated `unauthenticated`, other non-200 / network → `failed`; never throw.
- [X] T036 [US1] GREEN `features/multiple-auction-room/api/room-api.ts` (`RoomApiContext` + the four helpers).
- [X] T037 [P] [US1] RED `features/multiple-auction-room/hooks/__tests__/use-room-gate.test.tsx` (FR-001, research R2, order session → terms → balance): `hasAcceptedToday(slug)` false → `router.replace("/subastas-multiples")` and the local server saw **no** request; `ok` + `hasBalance` → `admitted`; `ok` without balance, 502, network failure → `replace("/subastas-multiples")`; `guest` → `useSessionExpired()`; no room request (`/room`, `/channel`) before `admitted` (SC-001); query key `["multiple-room", slug, "entry"]`, `retry: false`, `gcTime: 0`.
- [X] T038 [US1] GREEN `features/multiple-auction-room/hooks/use-room-gate.ts` and `features/multiple-auction-room/components/room-gate.tsx` (centered 30×30 spinner, padding 80 px 0, no message on redirect, MR16).
- [X] T039 [P] [US1] RED `app/(standalone)/sala-subasta-multiple/[slug]/__tests__/page.test.tsx`: slug failing the pattern → `notFound()`; no session → `redirect(loginHref("/sala-subasta-multiple/{slug}{?query}"))`; session → renders `<MultipleAuctionRoom slug>` only (no room read on the server); `metadata` exactly `{title:{absolute:"Sala de subasta Online - Múltiple | Pasalaposta"}, description:"Bienvenido a Pasa La Posta! La Mejor plataforma de subastas online de carros, camiones, chatarra, maquinaria pesada, etc.", robots:{index:false, follow:false}}`; `/sala-subasta-multiple` and `/sala-subasta-multiple/x/y` resolve to not-found (no extra route files).
- [X] T040 [US1] GREEN `app/(standalone)/sala-subasta-multiple/[slug]/page.tsx` and `features/multiple-auction-room/components/multiple-auction-room.tsx` (client root: `RoomApiContext` provider, `RoomGate` → admitted children); export `MultipleAuctionRoom` and `ROOM_METADATA` from `features/multiple-auction-room/index.ts`.

### Slice S06 `029-s06-room-load` (not gated)

- [X] T041 [P] [US1] RED `features/multiple-auction-room/hooks/__tests__/use-room-lots.test.tsx`: `RoomLoad` `loading` → `success` with lots; 200 empty or 502 → `empty` (MR17, reproduced); 401 → `useSessionExpired()`; key `["multiple-room", slug, "lots"]`, `staleTime: 0`, `retry: false`; `refetch()` exposed for resync.
- [X] T042 [US1] GREEN `features/multiple-auction-room/hooks/use-room-lots.ts`.
- [X] T043 [P] [US1] RED `features/multiple-auction-room/components/__tests__/room-states.test.tsx`: loading → centered spinner; empty → `404-auction.svg` + h1 "No hay subastas disponibles en este momento."
- [X] T044 [US1] GREEN `features/multiple-auction-room/components/room-states.tsx` and wire it in `features/multiple-auction-room/components/multiple-auction-room.tsx` (admitted → `useRoomLots` → states; success renders a placeholder slot later replaced by T079).
- [X] T045 [P] [US1] Live e2e harness `e2e/support/room-live.ts`: `liveRoomEnabled()` (requires `E2E_LIVE_ROOM=1`, `E2E_ROOM_SLUG`, `E2E_ROOM_STORAGE_STATE` absolute path; `bidAllowed()` requires `E2E_ROOM_ALLOW_BID=1`); `storageState` loader (never writes the file); `guardQaChannel(page)` — `page.on("websocket")` aborts the test if a socket host is not `qa-api.pasalaposta.com`; `skipUnlessLot(page, state)` skips (not fails) when the live room has no lot in the needed state; `outgoingFrames(page)` collects `framesent`. No backend, no fixtures.
- [X] T046 [US1] `e2e/sala-subasta-multiple-live.spec.ts` (opt-in, `test.skip(!liveRoomEnabled(), …)`, header comment like `e2e/auth-login-live.spec.ts`): E1 guest (empty `storageState`) → `/auth/login?returnUrl=…`, the browser made no `/api/auctions/multiple-rooms/**/room|channel` request; E2 session with the terms record removed via `addInitScript` → `/subastas-multiples`, no room request. E3 is unit-proven (T037) unless the account has no balance.

### Slice S10 `029-s10-lot-grid` (presentational, not gated)

- [X] T047 [P] [US1] RED `features/multiple-auction-room/components/__tests__/lot-overlays.test.tsx`: "Cargando..." when not settled; "Esperando" + spinner when `waiting` and live; hammer gif + "Cerrando lote" when `closing` and live; `timer-2.gif` only when `extraTime` and live (rendered lazily); overlays stack; nothing for non-live lots (spec edge case).
- [X] T048 [P] [US1] RED `features/multiple-auction-room/components/__tests__/lot-card.test.tsx` (US1-5, map §6.2): image (`alt` = lot name), "Lote: N" chip, ribbon, description/gallery/ranking icon buttons with accessible names and "(n)" count, lot name, "Garantía: USD {warranty}", fee name, "Precio base:" "USD {base}", leaders ticker, "USD {current price}" only when live with a price; card `role="button"` `tabIndex=0` selects on click/Enter/Space; icon buttons call their callbacks and do **not** select (stopPropagation); `selected` and `pulsing` props map to the animation classes; long names wrap.
- [X] T049 [P] [US1] RED `features/multiple-auction-room/components/__tests__/lot-grid.test.tsx`: cards in REST order, grid `repeat(auto-fill, minmax(230px, 1fr))`, "Volver" button calls `onBack`.
- [X] T050 [US1] GREEN `features/multiple-auction-room/components/lot-overlays.tsx`.
- [X] T051 [US1] GREEN `features/multiple-auction-room/components/lot-card.tsx` (presentational; props `lot: RoomLot & LotLive`, `settled`, `selected`, `pulsing`, `onSelect`, `onOpenDrawer(kind)`).
- [X] T052 [US1] GREEN `features/multiple-auction-room/components/lot-grid.tsx` (renders `LotCard` per id through a `renderCard` prop so the container decides the store wiring).

### Slice S07 `029-s07-frame-parser` (tests allowed before G1; merge after T055)

- [X] T053 [P] [US1] RED `features/multiple-auction-room/realtime/__tests__/room-frame.test.ts` with **code-derived** frames inline, each marked `// code-derived, re-verify after G1`: every type of contracts/realtime.md §2 → its parsed kind; `auction_id` as string digits accepted; bad JSON, non-object, missing `type`, non positive-integer `auction_id`, payload of the wrong kind → `null`; unknown/ignored types (`room.stats`, `bid.time`, `bid.total`, `bid.participants`, `bid.offers`) → `null` or ignored kind; never throws (FR-007).
- [X] T054 [US1] GREEN `features/multiple-auction-room/realtime/room-frame.ts` (`parseRoomFrame(text) → RoomFrame | null`).
- [X] T055 [US1] ⛔G1 Re-verify: replace every inline code-derived frame in `realtime/__tests__/room-frame.test.ts` with `FRAMES` from `__tests__/fixtures/room-frames.ts` (T030); adapt `room-frame.ts` to the captured envelope (R15-result). S07 merges only after this task.

### Slice S08 `029-s08-room-reducer` (⛔G1)

- [X] T056 [P] [US1] ⛔G1 RED `features/multiple-auction-room/realtime/__tests__/room-reducer.test.ts` — one test per data-model §6 row, frames from `fixtures/room-frames.ts`: `lotsLoaded` (order, empty `LotLive`, `?tabId` match else first lot); `lotsReloaded` (merge REST fields, keep `LotLive`, add new ids, drop vanished ids); `bid.amount` sets `nextAmount` and **never** touches `currentPrice` (MR5 fixed); `bid.ranking` sets ranking, leaders, `currentPrice = ranking[0].amount ?? basePrice` and clears `lastSentAmount`; `bid.new` clears that lot's `pendingSince` (whoever bid); `bid.error` schedules `offerErrorShown` (1 s); `offerErrorShown` sets `offerError` and releases the lot; `bid.stop` → `waiting`; `extra.time` recomputes `endAt` from `endDate`, `extraTime` (+6 s), `stopCleared` (+3 s); `bid.close` → `result`, `closing`, `frozenRemainingMs` for **that lot only** (MR6 fixed), `stopCleared` (+3 s), `closeFinished` (+8 s) → `finished`; `bid.resumen` → `summary`; `bid.message` → `reserveMessage`; ignored types and unknown lot ids → state unchanged; `offerSent(id, now, amount)` sets lock + `lastSentAmount`; `offerTimedOut` releases both; `connection` ≠ `open` clears **all** locks and guards; `settled`; `select`; `pulseArmed` once.
- [X] T057 [P] [US1] ⛔G1 RED `features/multiple-auction-room/realtime/__tests__/room-timers.test.ts` (`vi.useFakeTimers()`): keyed scheduler `${lotId}:${kind}` dispatches `stopCleared` 3 s, `extraTimeEnded` 6 s, `closeFinished` 8 s, `offerErrorShown` 1 s, `offerTimedOut` 15 s at the exact time; re-scheduling a key replaces it; `cancel(key)`; `dispose()` clears all.
- [X] T058 [US1] ⛔G1 GREEN `features/multiple-auction-room/realtime/room-reducer.ts` (pure `roomReducer(state, event)` returning state + effects to schedule).
- [X] T059 [P] [US1] ⛔G1 GREEN `features/multiple-auction-room/realtime/room-timers.ts`.

### Slice S09 `029-s09-room-channel` (⛔G1)

- [X] T060 [P] [US1] ⛔G1 RED `features/multiple-auction-room/store/__tests__/room-store.test.tsx`: `createRoomStore()` per provider mount (two providers independent; a remount starts clean, FR-008/MR15); `dispatch` runs the reducer and schedules its effects through `room-timers`; per-lot selector re-renders only the changed lot's subscriber (render counter, SC-003 with 50 lots).
- [X] T061 [P] [US1] ⛔G1 RED `features/multiple-auction-room/realtime/__tests__/room-channel.test.ts` using a local test double `features/multiple-auction-room/__tests__/support/fake-web-socket.ts` passed as `WebSocketImpl` (pattern of `core/realtime/__tests__/reconnecting-socket.test.ts`) and `startLocalApi` for `/channel`: credential fetched before **every** attempt; 403 → `getUrl` `null` → `onUnauthorized`; 404/502 → attempt failure; wrapper defaults `maxAttempts 6`, `baseDelayMs 1000`, `maxDelayMs 8000`, `jitterMs 500`; frames from `fixtures/room-frames.ts` delivered parsed; `send()` returns `false` unless open.
- [X] T062 [P] [US1] ⛔G1 RED `features/multiple-auction-room/hooks/__tests__/use-room-channel.test.tsx` (fake timers): status mapping to `ConnectionState`; first-message limit 10 s armed at the start of **each** connect attempt (also when the socket never opens) → `failed`; settle after ≥ 1 frame and 1 s idle; an `open` following `reconnecting`/`failed` → `refetch()` lots → `lotsReloaded` behind the resync overlay; `bid.message` plays `se-levanta-precio-de-reserva.mp3`; `retry()` from `failed` restarts at attempt 1; unmount closes the socket and disposes timers.
- [X] T063 [P] [US1] ⛔G1 RED `features/multiple-auction-room/components/__tests__/connection-notice.test.tsx`: `reconnecting` → "Reconectando…" `role="status"`; `failed` → "No pudimos conectar con la subasta." + "Reintentar" button calling `onRetry` (copy from `AUCTION_COPY.channel`/`AUCTION_COPY.retry`).
- [X] T064 [US1] ⛔G1 GREEN `features/multiple-auction-room/store/room-store.ts` (vanilla `createStore` + `RoomStoreProvider` + selectors).
- [X] T065 [US1] ⛔G1 GREEN `features/multiple-auction-room/realtime/room-channel.ts` (`ReconnectingSocket` + credential per attempt, like `createPreofferChannel`).
- [X] T066 [US1] ⛔G1 GREEN `features/multiple-auction-room/hooks/use-room-channel.ts`.
- [X] T067 [P] [US1] ⛔G1 GREEN `features/multiple-auction-room/components/connection-notice.tsx`.
- [X] T068 [US1] ⛔G1 Wire in `features/multiple-auction-room/components/multiple-auction-room.tsx`: `RoomStoreProvider`, `lotsLoaded`, channel opened after the lot list loads, `ConnectionNotice` at the top of the list column, "Cargando..." overlays replaced by the failed message + "Reintentar" on the panel when not yet settled (contracts/pages.md §3); extend `__tests__/multiple-auction-room.test.tsx`.

### Slice S11 `029-s11-lot-panel` (⛔G1)

- [X] T069 [P] [US1] ⛔G1 RED `features/multiple-auction-room/components/__tests__/close-countdown.test.tsx`: "Cierra en:" bar with "Hrs", "Min", "Seg."; flip classes with `animation-delay = 0.5 s × changed lower units`; frozen at `frozenRemainingMs` for a closing lot only; hidden for finished lots; a `videoSlot` render prop (filled by T125).
- [X] T070 [P] [US1] ⛔G1 RED `features/multiple-auction-room/components/__tests__/summary-bar.test.tsx`: "Resumen de las subastas", "Compr.", "Ofertas", "Cant. Lotes" zeros until `bid.resumen`, mobile "X" calls `onClose`.
- [X] T071 [P] [US1] ⛔G1 RED `features/multiple-auction-room/components/__tests__/ranking-table.test.tsx`: "Puesto", "Seudónimo", "Nro Ofertas", "Oferta(USD)", trophy on the first row, "No hay datos para mostrar" when empty, `created_at` tooltip `HH:mm:ss` per R15-result.
- [X] T072 [P] [US1] ⛔G1 RED `features/multiple-auction-room/components/__tests__/reserve-banner.test.tsx`: green banner with the server text above the ranking; nothing when `reserveMessage` is `null`.
- [X] T073 [P] [US1] ⛔G1 RED `features/multiple-auction-room/components/__tests__/lot-panel.test.tsx`: only the selected lot mounted; company logo (`alt` company name), "Lote: N", lot name; previous/next 40×40 arrows hidden at the ends; `ArrowLeft`/`ArrowRight` on `window` change the lot unless focus is in an editable element; 300 ms fade class; below 768 px a full-screen drawer opened by the chevron and by a card click, closed by the summary-bar "X".
- [X] T074 [P] [US1] ⛔G1 GREEN `features/multiple-auction-room/components/close-countdown.tsx` (uses `useSecondTicker` + `splitUntil`).
- [X] T075 [P] [US1] ⛔G1 GREEN `features/multiple-auction-room/components/summary-bar.tsx`.
- [X] T076 [P] [US1] ⛔G1 GREEN `features/multiple-auction-room/components/ranking-table.tsx`.
- [X] T077 [P] [US1] ⛔G1 GREEN `features/multiple-auction-room/components/reserve-banner.tsx`.
- [X] T078 [US1] ⛔G1 GREEN `features/multiple-auction-room/components/lot-panel.tsx` (composes T074–T077; footer action slot for T087).
- [X] T079 [US1] ⛔G1 GREEN `features/multiple-auction-room/components/room-layout.tsx` + wire in `multiple-auction-room.tsx`: `LotGrid` with per-lot store selectors + `LotPanel`; 1440 → 4 columns + 350 px panel, 1024 → 2, 768 → 1 + panel, 375 → full-width list + panel drawer; background `rgb(37 86 240 / 15%)`, `h-dvh`; `drawer`/`select` callbacks exposed for T110, T125, T138. Test in `components/__tests__/room-layout.test.tsx` written first.
- [X] T080 [US1] ⛔G1 Live e2e in `e2e/sala-subasta-multiple-live.spec.ts`: E4 admitted → spinner → grid + "Cargando..." → settled; E6 for the frame types the live room happens to send (observed only; the full matrix is T056/T062); E13 viewports 375/768/1024/1440 → columns 1/1/2/4 and the mobile drawer.

**Checkpoint**: US1 complete — MVP.

---

## Phase 5: User Story 2 — Improve the offer on a live lot (Priority: P1)

**Goal**: one offer per accepted press, per-lot lock with all release paths, error alert.

**Independent Test**: T083–T085 green; live E8 and E11 pass; E7 with `E2E_ROOM_ALLOW_BID=1` (owner permission).

### Slice S12 `029-s12-offer` (⛔G1)

- [X] T081 [P] [US2] RED `features/multiple-auction-room/components/__tests__/offer-button.test.tsx` (not gated, presentational): live → "Mejorar oferta" + `add` icon, disabled grey while pending; finished → red "Ver resultados" + `search` icon; upcoming/in-progress → empty inert button (MR10, reproduced); white text on lime during the 8 s closing window of a winning lot (MR12, reproduced); next-amount line per T016 rules.
- [X] T082 [P] [US2] RED `features/multiple-auction-room/components/__tests__/offer-error-alert.test.tsx` (not gated): `AlertDialog` width 375, title "Mensaje", body = server text, single "Aceptar"; `dismissible={false}` (no outside press, no Esc).
- [X] T083 [P] [US2] ⛔G1 RED `features/multiple-auction-room/hooks/__tests__/use-offer.test.tsx` (FR-015–FR-018, SC-004): a press acts only when lot live, `nextAmount !== null`, connection `open`, lot not pending, `nextAmount !== lastSentAmount` (duplicate-amount guard) and `send()` returned `true`; then exactly one frame `{"type":"bid.create","auction_id":<id>,"message":<nextAmount>,"terms":true}`, own-offer sound `otros-lances.mp3`, lock set; a double press sends one frame; other lots stay usable; release on `bid.new` (captured frame), on `bid.error` after 1 s with the alert, on connection ≠ `open`, and silently after 15 s; failed rules → nothing sent, no sound, no lock (MR4 fixed).
- [X] T084 [US2] ⛔G1 GREEN `features/multiple-auction-room/hooks/use-offer.ts`.
- [X] T085 [P] [US2] GREEN `features/multiple-auction-room/components/offer-button.tsx`.
- [X] T086 [P] [US2] GREEN `features/multiple-auction-room/components/offer-error-alert.tsx`.
- [X] T087 [US2] ⛔G1 Wire `OfferButton` into `features/multiple-auction-room/components/lot-panel.tsx` footer and `OfferErrorAlert` (store `offerError`) into `features/multiple-auction-room/components/multiple-auction-room.tsx`; extend `lot-panel.test.tsx`.
- [X] T088 [US2] ⛔G1 Live e2e in `e2e/sala-subasta-multiple-live.spec.ts`: E7 (only with `bidAllowed()`) double-click → one `bid.create` in `outgoingFrames` with the displayed amount and `terms:true`, button disabled then re-enabled; E8 press while `context.setOffline(true)` → nothing sent; E11 offline → "Reconectando…", locks released, back online → lot list re-read (request observed).

---

## Phase 6: User Story 3 — Lot closing and personal result (Priority: P2)

**Goal**: closing animation, finished state, result modal per place.

**Independent Test**: T091 green with captured `bid.close`; live E12 when a lot closes during the run.

### Slice S13 `029-s13-close-result`

- [X] T089 [P] [US3] RED `features/multiple-auction-room/lib/__tests__/result-view.test.ts` (not gated): `resultView(result | null)` — `null` → losing copy + `USD 0` (MR9, reproduced); `place 1 && hasReserve` → `1.png` + "¡Felicitaciones! Pasaste la posta y quedaste como PRIMER MEJOR POSTOR de la subasta."; `place 1` → `check.png` + "¡Enhorabuena! eres el mejor postor"; `place 2` → `2.png` + "Quedaste como SEGUNDO MEJOR POSTOR"; else `3.png` + "Lo sentimos no pasaste la posta, tu oferta fue superada."; `LotResult.place` "integer; anything else → `0`", `amount` "number, default `0`".
- [X] T090 [P] [US3] RED `features/multiple-auction-room/components/__tests__/result-modal.test.tsx` (not gated): image + heading, "Tu mayor oferta fue de", "USD {amount}", 1st message with mail icon, 2nd message; closes **only** with its "X" (no Esc, no outside press); 604 px from 1200 px, full screen below.
- [X] T091 [P] [US3] ⛔G1 RED `features/multiple-auction-room/components/__tests__/lot-close-flow.test.tsx` (store + fake timers + captured `bid.close`): hammer "Cerrando lote" for 8 s, "Esperando" removed after 3 s, then ribbon "Cerrado", countdown bar hidden, ticker "Subasta cerrada" without leaders; another live lot's countdown keeps running (MR6 fixed); "Ver resultados" opens the modal with the stored result.
- [X] T092 [US3] GREEN `features/multiple-auction-room/lib/result-view.ts`.
- [X] T093 [US3] GREEN `features/multiple-auction-room/components/result-modal.tsx` (Base UI `Dialog`).
- [X] T094 [US3] ⛔G1 Wire "Ver resultados" → `ResultModal` in `features/multiple-auction-room/components/lot-panel.tsx` (selected lot's `result`).
- [X] T095 [US3] ⛔G1 Live e2e in `e2e/sala-subasta-multiple-live.spec.ts`: E12 observed close (any place) → hammer, "Cerrado", "Ver resultados" opens the modal; skip when no lot closes within the run window.

- [X] T096 [US3] ⛔G1 Extend `features/multiple-auction-room/components/__tests__/close-countdown.test.tsx` with the captured `bid.close` frame: only the closing lot freezes; fix `close-countdown.tsx` if RED.
- [X] T097 [US3] ⛔G1 Extend `features/multiple-auction-room/components/__tests__/lot-card.test.tsx` with the captured close sequence (hammer then "Cerrado" ribbon) through the store; fix `lot-card.tsx` if RED.

---

## Phase 7: User Story 4 — Lot information on demand (Priority: P2)

**Goal**: description, gallery and ranking drawers fed by the public lot detail.

**Independent Test**: T098–T110 green; live drawer scenario in T150.

### Slice S04 `029-s04-companion-handlers` (US4 part)

- [X] T098 [P] [US4] RED `app/api/auctions/multiple/[uid]/lot/__tests__/route.test.ts` (contract route-handlers §4, `startLocalApi`): `uid` failing `AUCTION_UID_PATTERN` → 404 no upstream; upstream 404 → 404; ok → 200 `LotDetail` with `Cache-Control: public, s-maxage=60, stale-while-revalidate=60`; other failure → 502 `no-store`; `detailsHtml` carries zero executable content (SC-007); no `video_url` → `videoId: null`.
- [X] T099 [P] [US4] RED `features/multiple-auction-room/__tests__/mappers.test.ts` (extend): `mapLotDetail` → `name`, `lotNumber`, `detailsHtml` (sanitized), `dataSheetUrl`, `videoId` (`extractYoutubeId(video_url)` or `null`), `images: string[]`.
- [X] T100 [US4] GREEN `mapLotDetail` in `features/multiple-auction-room/mappers.ts` and `fetchLotDetail` (reuses `fetchAuctionDetail(uid, "multiple")`, Data Cache 60 s) in `features/multiple-auction-room/server/room-reads.ts`, exported from `features/multiple-auction-room/server.ts`.
- [X] T101 [US4] GREEN `app/api/auctions/multiple/[uid]/lot/route.ts` (not `force-dynamic`).

### Slice S14 `029-s14-lot-drawers` (not gated; mount after S11)

- [X] T102 [P] [US4] RED `features/multiple-auction-room/hooks/__tests__/use-lot-detail.test.tsx`: key `["multiple-room", "lot", uid]`, `staleTime: 0` (re-read on every open), `retry: false`, via `fetchLotDetail` + `startLocalApi`.
- [X] T103 [P] [US4] RED `features/multiple-auction-room/components/__tests__/processing-loader.test.tsx`: Base UI `AlertDialog` 160×160 "Procesando...", `role="status"`, not dismissible.
- [X] T104 [P] [US4] RED `features/multiple-auction-room/components/__tests__/gallery-carousel.test.tsx`: 781 px, opens at slide 0 for **any** thumbnail (reproduced), arrows hidden at the ends, `document.documentElement` scroll locked while open, Swiper `Navigation` speed 500, `spaceBetween 26`, no loop.
- [X] T105 [P] [US4] RED `features/multiple-auction-room/components/__tests__/lot-drawer.test.tsx`: loader while reading; 478 px right drawer over `rgba(0,0,0,.7)` backdrop with "Lote: N" + name; "Descripción" + sanitized rich text + "Descargar ficha técnica" with `target="_blank" rel="noopener noreferrer"` only when a sheet exists; "Galería de imagenes" + video only when `videoId` + 3-column image grid; "Participantes" + ranking **snapshot** taken at open (not live); read failure → loader closes + alert "Error al procesar los datos"; closes with "X", backdrop, Esc; focus returns to the opener icon.
- [X] T106 [P] [US4] GREEN `features/multiple-auction-room/hooks/use-lot-detail.ts`.
- [X] T107 [P] [US4] GREEN `features/multiple-auction-room/components/processing-loader.tsx`.
- [X] T108 [P] [US4] GREEN `features/multiple-auction-room/components/gallery-carousel.tsx` (`swiper@14`).
- [X] T109 [US4] GREEN `features/multiple-auction-room/components/lot-drawer.tsx` + `description-content.tsx`, `gallery-content.tsx`, `participants-content.tsx` in the same folder.
- [X] T110 [US4] Mount (sequential, after S11 is merged): card icon callbacks of `features/multiple-auction-room/components/room-layout.tsx` open `LotDrawer` with the matching kind; extend `components/__tests__/room-layout.test.tsx` (card not selected, focus return).

---

## Phase 8: User Story 5 — Room companions: connected users and streaming (Priority: P3)

**Goal**: draggable, multi-instance connected-users popup polling every 20 s; streaming popup.

**Independent Test**: T111–T125 green; live popup scenario in T150.

### Slice S04 `029-s04-companion-handlers` (US5 part)

- [X] T111 [P] [US5] RED `app/api/auctions/multiple-rooms/[slug]/online/__tests__/route.test.ts` (route-handlers §3): no session / upstream 401/403 → 401 (session cleared); ok → 200 `{"users":[{"alias","offers"}]}`; other failure → 502; invalid slug → 404 no upstream; `private, no-store`.
- [X] T112 [US5] RED `features/multiple-auction-room/__tests__/mappers.test.ts` (extend): `mapConnectedUsers` → `{alias: user, offers: bids}`, `online` ignored, "non-array → `[]`".
- [X] T113 [US5] GREEN `mapConnectedUsers` in `features/multiple-auction-room/mappers.ts` and `fetchRoomOnline` in `features/multiple-auction-room/server/room-reads.ts`, exported from `server.ts`.
- [X] T114 [US5] GREEN `app/api/auctions/multiple-rooms/[slug]/online/route.ts` (`force-dynamic`).

### Slice S15 `029-s15-companions` (not gated; mount after T110)

- [X] T115 [P] [US5] RED `features/multiple-auction-room/hooks/__tests__/use-draggable.test.tsx`: `pointerdown` → `setPointerCapture`; `pointermove` → `translate3d`, clamped to the viewport; `pointerup` releases; cursor `move`.
- [X] T116 [P] [US5] RED `features/multiple-auction-room/hooks/__tests__/use-connected-users.test.tsx`: key `["multiple-room", slug, "online", instanceId]`, `refetchInterval: 20_000` while open; non-200 except 401 → `success` with `[]` and polling continues (MR14 fixed); 401 → `useSessionExpired()`.
- [X] T117 [P] [US5] RED `features/multiple-auction-room/components/__tests__/connected-users-popup.test.tsx`: 350 px, "Usuarios en la sala", "Cargando..." then "N°", "Seudónimo", "N° Ofertas" table or "No hay usuarios conectados"; non-modal (`role="dialog"`, `aria-modal="false"`, no backdrop, room stays usable); circled "X" closes that instance and stops its polling.
- [X] T118 [P] [US5] RED `features/multiple-auction-room/components/__tests__/connected-users-tab.test.tsx`: fixed bottom-left tab "Usuarios / Conectados" (two lines) at every width; each press adds another popup instance (reproduced).
- [X] T119 [P] [US5] RED `features/multiple-auction-room/components/__tests__/streaming-popup.test.tsx` and `…/__tests__/video-button.test.tsx`: video button visible only with `streamingUrl`, "En vivo" tooltip pulsing every 2.5 s; popup 350 px, draggable, backdrop-less, autoplays the YouTube stream (`extractYoutubeId` + `YoutubeEmbed`), circled "X" closes.
- [X] T120 [P] [US5] GREEN `features/multiple-auction-room/hooks/use-draggable.ts`.
- [X] T121 [P] [US5] GREEN `features/multiple-auction-room/hooks/use-connected-users.ts`.
- [X] T122 [P] [US5] GREEN `features/multiple-auction-room/components/connected-users-tab.tsx`.
- [X] T123 [US5] GREEN `features/multiple-auction-room/components/connected-users-popup.tsx` (portal, uses T120/T121).
- [X] T124 [US5] GREEN `features/multiple-auction-room/components/streaming-popup.tsx` and `features/multiple-auction-room/components/video-button.tsx`.
- [X] T125 [US5] Mount (sequential, after T110): tab + popup instance array in `features/multiple-auction-room/components/multiple-auction-room.tsx`; `VideoButton` into the `videoSlot` of `close-countdown.tsx` via `lot-panel.tsx`; extend `multiple-auction-room.test.tsx`.

---

## Phase 9: User Story 6 — Navigation and attention cues (Priority: P3)

**Goal**: URL sync, back confirmation, hidden-tab reload, last-hour red pulse.

**Independent Test**: T126–T138 green; live navigation scenario in T150.

### Slice S16 `029-s16-navigation` (not gated; mount after T125)

- [X] T126 [P] [US6] RED `features/multiple-auction-room/lib/__tests__/pulse.test.ts` (tz projects too): `pulseOn(now, {armedAt, originalEnd})` — armed once when the first lot's remaining time first drops to ≤ 3 600 000 ms; on for 4 000 ms at every 30 000 ms step from `armedAt`; off from the **original** end (extensions do not re-arm, reproduced); `endAt` `null` → never.
- [X] T127 [P] [US6] RED `features/multiple-auction-room/hooks/__tests__/use-url-sync.test.tsx`: `?tabId={id}#{index}` written with `window.history.pushState` only when the address differs; read once on load (`tabId` → selection, unknown → first lot; fragment → `panelIndex` applied after `settled`).
- [X] T128 [P] [US6] RED `features/multiple-auction-room/hooks/__tests__/use-exit-confirm.test.tsx`: `popstate` → re-push the room URL + open the confirmation; "Aceptar" → `router.push("/subastas-multiples")`; "Cancelar" stays; "Volver" → `history.back()` → same confirmation; no `beforeunload`.
- [X] T129 [P] [US6] RED `features/multiple-auction-room/hooks/__tests__/use-hidden-reload.test.tsx`: hidden ≥ 5 000 ms then visible → `window.location.reload()`; < 5 000 ms → nothing.
- [X] T130 [P] [US6] RED `features/multiple-auction-room/hooks/__tests__/use-red-pulse.test.tsx`: arms from the first lot through `pulseArmed`; returns `pulsing` for live cards only.
- [X] T131 [P] [US6] RED `features/multiple-auction-room/components/__tests__/exit-confirm.test.tsx`: `AlertDialog` width 300, `hideTitle`, "Estás a punto de salir de la sala de subastas. ¿Estás seguro?", "Aceptar", "Cancelar".
- [X] T132 [P] [US6] GREEN `features/multiple-auction-room/lib/pulse.ts`.
- [X] T133 [P] [US6] GREEN `features/multiple-auction-room/hooks/use-url-sync.ts`.
- [X] T134 [P] [US6] GREEN `features/multiple-auction-room/hooks/use-exit-confirm.ts`.
- [X] T135 [P] [US6] GREEN `features/multiple-auction-room/hooks/use-hidden-reload.ts`.
- [X] T136 [US6] GREEN `features/multiple-auction-room/hooks/use-red-pulse.ts` (after T132).
- [X] T137 [P] [US6] GREEN `features/multiple-auction-room/components/exit-confirm.tsx`.
- [X] T138 [US6] Mount (sequential, after T125): in `features/multiple-auction-room/components/room-layout.tsx` and `multiple-auction-room.tsx` — card click selects, highlights, `scrollIntoView`, opens the mobile panel drawer, writes the URL; panel arrows/keys write the URL; exit confirmation, hidden reload, `pulsing` prop on live cards; extend `room-layout.test.tsx`.
  - Note (gap fixes, no task of their own): FR-025 scroll-into-view is wired in `lot-list.tsx` (`scrollIntoView({behavior:"smooth", block:"nearest"})` on a selection the visitor makes, as the legacy card click did; the first selection on load does not scroll). FR-006 "Reintentar" already calls the channel `retry()` end to end (`LiveRoom` → `ConnectionNotice`), covered by the existing "Reintentar starts the channel again" integration test.

---

## Phase 10: Polish & Cross-Cutting Concerns

### Slice S17 `029-s17-polish`

- [X] T139 [P] RED `features/multiple-auction-room/components/__tests__/room-announcer.test.tsx` (FR-030): one polite live region announces the selected lot's price/leader changes, "Esperando"/"Cerrando lote", live → finished; never countdown ticks.
  - Note: the RED run failed on the missing `../room-announcer` module, before GREEN.
- [X] T140 GREEN `features/multiple-auction-room/components/room-announcer.tsx` and mount it in `multiple-auction-room.tsx`.
  - Note: the region is `<p aria-live="polite">` without `role="status"`, because the connection notice owns that role. The copy is `ROOM_ANNOUNCEMENTS` (`constants.ts`); the text rule is `announcementFor` (`lib/lot-view.ts`).
- [X] T141 [P] Keyboard and role pass (SC-008): RTL assertions across `components/__tests__/*.test.tsx` that every clickable element is reachable and named; `prefers-reduced-motion` stops decorative loops (class check). No `@axe-core/playwright` (028 R11).
  - Note: the sweep lives in `features/multiple-auction-room/__tests__/multiple-auction-room.test.tsx` (full room, real local API). It found one unnamed control, the empty offer spacer, now `aria-hidden` in `offer-button.tsx`.
- [X] T142 Live e2e additions in `e2e/sala-subasta-multiple-live.spec.ts`: E14 keyboard only (select a lot, open a drawer, Esc returns focus; bid step only with `bidAllowed()`).
  - Note: written, not run (opt-in spec: needs `E2E_LIVE_ROOM=1`, the owner's session and, for the bid step, `E2E_ROOM_ALLOW_BID=1`).
- [X] T143 Coverage top-up: `npx vitest run --coverage` ≥ 80 % for `features/multiple-auction-room/**`, the four new handlers and the page; add tests (never mocks of the data layer) for any gap.
  - Note: aggregate statements/branches/functions/lines: room feature 96.5/92.1/96.6/98.4; the four handlers 100 each; the page 93.8/87.5/100/100.
- [X] T144 Full regression: `npx vitest run` (all projects incl. `tz-lima`, `tz-tokyo`, `tz-new-york`), `npx tsc --noEmit`, `npm run lint -- --max-warnings=0`, `npx next build` (port 3100 only if started; stop by PID).
  - Note: 370 files / 2614 tests green; tz projects 9 files / 108 tests green; tsc clean; lint only the allowed `right-card.test.tsx` warning; `next build` passed with no env vars set.
- [ ] T145 Manual parity (SC-006) side by side with the Angular QA room at 1440/1024/768/375 per quickstart §3 (card, panel, drawers, popups, result modal, alerts, empty screen, ≤ 4 px); fix deviations in the owning `features/multiple-auction-room/components/*.tsx` file.
  - Owner — pending manual validation (2026-11-02).
- [ ] T146 Manual QA smoke with the owner's session per quickstart §3 (enter from `/subastas-multiples/{uid}` → "Participar Ahora"; bid once only with permission; watch a close; users popup ×2 + drag; streaming popup; three drawers; back confirmation; hide tab 6 s); device clock in Lima, Tokyo, New York (SC-005).
- [X] T147 Docs: tick `specs/029-sala-subasta-multiple/checklists/requirements.md`, update checkboxes here, note in `research.md` R15-result any value changed after implementation.
  - Note: `checklists/requirements.md` has no open items (all were ticked at spec time), so it is unchanged. No planning value changed in S17 (see `research.md` R15-result).

---

## Open items (post-G1, not blocking the MVP)

- [ ] T148 ⛔G1 `bid.new` reach: when the owner provides a second browser profile (ideally another account), repeat C7 from both sessions; record own-only vs broadcast in `research.md` R15-result and `contracts/realtime.md` §5 Q3; if broadcast and a distinguishing field exists, add a reducer test in `realtime/__tests__/room-reducer.test.ts` and narrow the release in `realtime/room-reducer.ts`; otherwise keep the duplicate-amount guard (R8).
  - Owner — pending manual validation (2026-11-02).
- [ ] T149 ⛔G1 Second-profile captures still open after T029 (C1 no-balance, C8 no-balance text, C10 2nd/other places): replace the matching `// code-derived, not observed` entries in `__tests__/fixtures/room-frames.ts` and re-run the reducer/result suites.
  - Owner — pending manual validation (2026-11-02).
- [X] T150 Live US4–US6 scenarios in `e2e/sala-subasta-multiple-live.spec.ts` (drawers, users popup ×2, back confirmation, hidden reload) once S14–S16 are merged.
  - Note: written, not run (opt-in live spec: needs `E2E_LIVE_ROOM=1` and the owner's session).
- [X] T151 ⛔G1 Announcer frames: extend `room-announcer.test.tsx` with captured `bid.ranking`/`bid.stop`/`bid.close` frames through the store.
  - Note: driven by the code-derived frames of `room-frames.ts` (`bid.ranking` with rows, `bid.stop`, `bid.close`), not by captured frames. Replace them with captured ones under T149 (G1, owner).

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (T001–T004)** → **Foundational (T005–T026)** → everything else.
- **Gate G1 (T027–T032)** needs T026 (channel handler on the owner's local app) and the owner; it is docs + test data only.
- **US1**: entry/load (S05, S06) and grid (S10) need Foundational only; parser S07 needs T010 (RED/GREEN allowed before G1, merge after T055); S08 needs G1 + S07; S09 needs S08 + S06; S11 needs S09 + S10.
- **US2 (S12)** needs S11. **US3 (S13)**: T089, T090, T092, T093 need only Foundational; T091, T094–T097 need S12.
- **US4**: S04 (T098–T101) needs S03; S14 components need S05 (`room-api`, unit tests use `startLocalApi`, not the S04 handler); T110 needs S11.
- **US5**: S04 (T111–T114) after T101 (same files); S15 components need S05; T125 needs T110.
- **US6 (S16)** components need S02; T138 needs T125 and S09.
- **Polish (S17)** after S13–S16. T148–T151 after G1 (T148/T149 also need the second profile).

### Within each story

RED before GREEN, always; a GREEN task starts only when its RED test fails for the right reason. Pure helpers → hooks → presentational components → container wiring → live e2e.

### G1-gated task IDs

T055, T056, T057, T058, T059, T060–T068, T069–T080, T083, T084, T087, T088, T091, T094, T095, T096, T097, T148, T149, T151.

---

## PR slices and parallel execution plan

Every slice is a branch off `029-sala-subasta-multiple` in its own worktree
`../plp-fend-worktrees/<slice>` (each worktree with its own `.codegraph/`
index and `npm ci`), created only when the slices it depends on are merged
into `029-sala-subasta-multiple`; each PR targets `029-sala-subasta-multiple`,
stays ≤ ~400 changed lines (assets and captured data excluded) and is green
on its own (lint, types, unit, coverage of its files). Merge order is the
chain below; parallel slices rebase on the integration branch before merge.

```bash
git worktree add ../plp-fend-worktrees/s02-shared-ui -b 029-s02-shared-ui 029-sala-subasta-multiple
```

| Slice | Branch | Tasks | Plan PR | ~Lines | Gate | Depends on (merged) |
| --- | --- | --- | --- | --- | --- | --- |
| S01 | `029-s01-foundation` | T001–T010 | PR1 | 380 | — | — |
| S02 | `029-s02-shared-ui` | T011–T019 | PR1/PR6/PR8 parts | 370 | — | S01 |
| S03 | `029-s03-room-handlers` | T020–T026 | PR2 | 400 | — | S01 |
| S04 | `029-s04-companion-handlers` | T098–T101, T111–T114 | PR2 | 330 | — | S03 |
| G1 | `029-g1-contract-capture` | T027–T032 | G1 | docs + ~150 data | **gate** | S03 (running locally) |
| S05 | `029-s05-room-entry` | T033–T040 | PR3 | 400 | — | S02 |
| S06 | `029-s06-room-load` | T041–T046 | PR3 | 330 | — | S05 |
| S07 | `029-s07-frame-parser` | T053–T055 | PR4 | 250 | merge after G1 | S01 (+G1 for T055) |
| S08 | `029-s08-room-reducer` | T056–T059 | PR4 | 400 | ⛔G1 | S07, G1 |
| S09 | `029-s09-room-channel` | T060–T068 | PR5 | 400 | ⛔G1 | S08, S06 |
| S10 | `029-s10-lot-grid` | T047–T052 | PR6 | 380 | — | S02 |
| S11 | `029-s11-lot-panel` | T069–T080 | PR7 | 400 | ⛔G1 | S09, S10 |
| S12 | `029-s12-offer` | T081–T088 | PR8 | 350 | ⛔G1 | S11 |
| S13 | `029-s13-close-result` | T089–T097 | PR9 | 320 | ⛔G1 (wiring) | S12 |
| S14 | `029-s14-lot-drawers` | T102–T110 | PR10 | 400 | — | S05; T110 after S11 |
| S15 | `029-s15-companions` | T115–T125 | PR11 | 380 | — | S05; T125 after T110 |
| S16 | `029-s16-navigation` | T126–T138 | PR12 | 380 | — | S02; T138 after T125 |
| S17 | `029-s17-polish` | T139–T151 | PR13 | 250 | partly ⛔G1 | S13, S16 |

**Merge chain**: S01 → S02 → S03 → S05 → S04 → S06 → S10 → S07 → (G1) →
S08 → S09 → S11 → S12 → S13 → S14 → S15 → S16 → S17 (G1 docs merge as soon
as signed off).

### Waves that can run concurrently (disjoint files)

| Wave | Starts when merged | Concurrent slices (worktrees) |
| --- | --- | --- |
| W0 | — | S01 alone (creates the frozen `constants.ts`/`types.ts`, `vitest.config.ts`, `features/auctions/index.ts` exports) |
| W1 | S01 | S02 ∥ S03 ∥ S07 (T053–T054 only) |
| W2 | S02, S03 | S05 ∥ S04 ∥ S10 ∥ S16 (T126–T137 only) ∥ G1 (owner, once T026 runs locally) |
| W3 | S05 | S06 ∥ S14 (T102–T109) ∥ S15 (T115–T124) |
| W4 | G1 signed off | S07 T055 → S08 |
| W5 | S08, S06 | S09 |
| W6 | S09, S10 | S11 → S12 → S13 (sequential: `lot-panel.tsx`, `offer-button.tsx`, `multiple-auction-room.tsx`) |
| W7 | S11 | mount tasks T110 → T125 → T138 (sequential: `room-layout.tsx`, `multiple-auction-room.tsx`, `lot-panel.tsx`) |
| W8 | all | S17 |

### Shared core — always sequential (never edited by two open worktrees)

- `features/multiple-auction-room/constants.ts`, `types.ts` — written in S01;
  a later change (e.g. after R15-result) goes only through S08 (`types.ts`)
  and is rebased before any other slice touches them.
- `features/multiple-auction-room/components/multiple-auction-room.tsx` (root) — S05 → S06 → S09 → S11 → S12 → T125 → T138 → T140.
- `features/multiple-auction-room/components/room-layout.tsx`, `lot-panel.tsx` — S11 → S12 → S13 → T110 → T125 → T138.
- `features/multiple-auction-room/store/room-store.ts`, `realtime/*` — S07 → S08 → S09.
- `features/multiple-auction-room/mappers.ts`, `server/room-reads.ts`, `server.ts`, `__tests__/mappers.test.ts` — S03 → S04.
- `features/auctions/index.ts` — S01 (T010) → S05 (T034).
- `features/multiple-auction-room/index.ts` — S01 → S05.
- `e2e/sala-subasta-multiple-live.spec.ts` — S06 → S11 → S12 → S13 → S17.
- `vitest.config.ts`, `.gitignore` — S01 only.

---

## Parallel examples

```bash
# W1 (after S01): three worktrees
Task: "T011 RED alert-dialog props"        # S02
Task: "T020 RED mapRoomLots"               # S03
Task: "T053 RED parseRoomFrame (code-derived frames)"  # S07
# Inside S02: T011, T013, T016, T018 RED together; T015 CSS anytime
# Inside S11 (after G1): T069–T073 RED together, then T074–T077 GREEN together, then T078
```

---

## Implementation Strategy

### MVP first (User Story 1)

1. Setup + Foundational (S01–S03).
2. In parallel: entry/load/grid (S05, S06, S10) and Gate G1 with the owner.
3. After G1: S07 (T055) → S08 → S09 → S11.
4. **STOP and VALIDATE**: unit suites + live E1, E2, E4, E6, E13.

### Incremental delivery

US1 (MVP) → US2 offer (S12) → US3 close/result (S13) → US4 drawers (S04,
S14) → US5 companions (S15) → US6 navigation (S16) → Polish (S17). Each
story ships behind a green slice; G1 delays only the realtime chain.

### If G1 is not available

S01–S06, S10, S14–S16 component tasks and S07 T053–T054 proceed; the realtime
chain (S08, S09, S11–S13 wiring) stays blocked; report to the owner.

---

## Notes

- Opt-in live e2e never runs in CI and never against production; bidding
  steps need `E2E_ROOM_ALLOW_BID=1` per run (owner permission). SC-009
  impact is recorded in plan.md Complexity Tracking.
- The exported `storageState` contains the QA session token: outside the
  repo or under the git-ignored `e2e/.auth/`; never committed or shared.
- Captured frames are unit-test data only (never app code, never served).
- Commit per task; stop at any checkpoint to validate.
