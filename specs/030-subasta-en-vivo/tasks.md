---

description: "Task list for 030-subasta-en-vivo"
---

# Tasks: Subasta en vivo (single live-auction room)

**Input**: Design documents in `specs/030-subasta-en-vivo/`

**Prerequisites**: plan.md, spec.md (US1–US5, FR-001–FR-028, SC-001–SC-009),
research.md (R1–R18), data-model.md, contracts/api.md,
contracts/route-handlers.md, contracts/realtime.md,
contracts/contract-capture.md, contracts/pages.md, quickstart.md,
capture/README.md, source map `specs/_source-maps/live-auction.md` ("map §n",
"LV1–LV26", "LQ1–LQ20"), constitution 2.1.0; the shipped 014/015/028/029
foundation (`core/auth`, `core/realtime/reconnecting-socket.ts`,
`features/auctions`, `features/multiple-auction-room`).

**Tests**: MANDATORY (constitution VII, Strict TDD). Every story lists its
**RED** tasks (tests written first, run, and failing for the right reason)
before its **GREEN** tasks (minimum code to pass, then refactor). Coverage
≥ 80 % of `features/live-auction/**`, the new Route Handlers and the new page.
Nothing mocks `fetch`, `core/http-client` or the data layer: Route Handlers
run against `startLocalApi` (`core/__tests__/local-api.ts`) with the cookie
jar; client helpers and hooks against a `startLocalApi` server through
`LiveApiContext.apiBase`; the socket only through `ReconnectingSocket`'s
`WebSocketImpl` seam (`LiveSocketContext` + the local test double
`features/live-auction/__tests__/support/fake-web-socket.ts`). Lima-time
logic also runs in the `tz-lima`, `tz-tokyo`, `tz-new-york` projects.

**Product-owner rule**: behaviour is **exactly Angular's**
(`feature/live` `9cffef03`) except the decisions marked **fixed**/**added**
in spec.md. Copy is verbatim (contracts/pages.md §6). If a task needs a
behavioural decision not in the spec/contracts, stop and ask.

**Bids are owner-manual**: no task, agent, script, test or e2e spec ever
sends `bid.create` or `POST /comment/` to QA or production. Bids on QA are
placed by the owner by hand (gate C8–C11, C13; T029, T118). The e2e support
installs a guard that fails any test that sends `bid.create`.

**Inherited conventions**: Spanish copy / English identifiers; cross-feature
imports only through `@features/auctions` (client-safe), `@shared/*`,
`@core/*`; the new feature has `index.ts` (client-safe) and `server.ts`
(`server-only`, imported only from `app/`); `vi.mock("server-only", () =>
({}))` where needed; `params` awaited; `redirect()`/`notFound()` outside
`try`; Tailwind `min-[992px]:` / `min-[1200px]:` variants; `next/image` only;
zero ESLint warnings; builds on port 3100 only and stopped by PID (`lsof -ti
tcp:3100 | xargs kill`), never by name; `vitest.config.ts` globs with
escaped parens. Read the relevant guides under `node_modules/next/dist/docs/`
before writing Route Handlers or the page (`AGENTS.md`). One commit per task
(conventional commits, no AI attribution).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[US#]**: user story from spec.md (US1–US5)
- **⛔G1**: gated by Gate LQ13 (cannot start before T032 sign-off)
- **OWNER**: performed by the product owner by hand (never automated)
- **Slice** headers name the PR slice and its branch (see "PR slices and parallel execution plan")

---

## Phase 1: Setup

**Purpose**: baseline, coverage scope, assets.

### Slice S01 `030-s01-foundation` (part 1)

- [X] T001 Baseline before any change: `npx vitest run`, `npx tsc --noEmit`, `npm run lint -- --max-warnings=0`; record file/test counts and any pre-existing failure as a note under this task in `specs/030-subasta-en-vivo/tasks.md` and in the S01 PR notes (report, do not fix).
  - Baseline before S01 (report only, nothing fixed): `vitest run` 370 files / 2614 tests passed; `tsc --noEmit` exit 0; `npm run lint -- --max-warnings=0` exit 1 with one pre-existing warning (`features/auctions/__tests__/right-card.test.tsx` import/order, outside S01). After S01: vitest 378 files / 2656 tests passed; tsc exit 0; eslint clean on every touched file.
- [X] T002 [P] Edit `vitest.config.ts`: `coverage.include` += `features/live-auction/**/*.{ts,tsx}`, `app/\(standalone\)/en-vivo/**/*.{ts,tsx}`, `app/api/auctions/online/\[uid\]/{live-channel,allowed,comment,live-status}/**/*.ts`, `shared/hooks/use-media-query.ts`, `shared/lib/play-sound.ts`, `features/auctions/components/result/**/*.tsx`, `features/auctions/lib/result-view.ts`; `coverage.exclude` += `features/live-auction/__tests__/**`; the `tz-lima`/`tz-tokyo`/`tz-new-york` projects' `include` += `features/live-auction/lib/__tests__/countdown.test.ts` (escaped-paren pattern of 029 T002).
- [X] T003 [P] Copy legacy assets per research R17 from `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/assets`: `audio/INICIO-AUCTION.mp3` → `public/audio/inicio-auction.mp3` (sha1 `45d0171b360a10fb74120a0c3ad97a0f1e42dc6e`), `images/rec.png` → `public/images/live-auction/rec.png`; verify both checksums against the source (byte-identical copies). Do not touch `public/audio/start-auction-live.mp3` (a different file, used by 015).

---

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: feature skeleton, shared helpers, the additive `features/auctions`
changes, the shared result view, and the three Route Handlers (the gate needs
`live-channel`).

**⚠️ CRITICAL**: no user story work begins before T009; the gate needs T024.

### Slice S01 `030-s01-foundation` (part 2)

- [X] T004 [P] RED `features/live-auction/__tests__/constants.test.ts` (copy of contracts/pages.md §6 verbatim incl. "Procesando datos...", "Iniciaremos", "la subasta en:", "Comenzó la subasta", "a la 1...", "a las 2...", "a las 3...", "Puesto", "Seudónimo", "Nro de ofertas", "Ranking de usuarios", "Compradores", "Ofertas totales", "Ofertas propias", "Mejorar tu oferta", "Subasta con precio mínimo", "del valor de adjudicación.", "No se pudieron cargar los términos y condiciones.", the full "Saldo insuficiente" text parts, "Comentario", "Deja tu comentario", "Enviar", "Error al procesar datos", "Subasta finalizada"; timing values of data-model §8 exactly: `CLOCK_TICK_MS` 1000, `PROGRESS_START_S` 5, `STEP_1_S` 7, `STEP_2_S` 10, `STEP_3_S` 13, `CLOCK_MAX_S` 14, `PROGRESS_SECONDS` 9, `STEP_CLEAR_MS` 2000, `BID_ERROR_MS` 2500, `FIRST_MESSAGE_TIMEOUT_MS` 10000, `OFFER_TIMEOUT_MS` 15000, `BALANCE_RECHECK_MS` 60000, `COMMENT_MAX_LENGTH` 500, `COMMENT_NAVIGATE_DELAY_MS` 100, `COMMENT_ERROR_TOAST_MS` 10000, `DESKTOP_QUERY` `"(min-width: 992px)"`; `LIVE_METADATA` per contracts/pages.md §1; `LIVE_ASSETS` paths of pages.md §9) and `features/live-auction/__tests__/entry-points.test.ts` (`index.ts` never imports a `server-only` module).
- [X] T005 GREEN feature skeleton: `features/live-auction/constants.ts` (`LIVE_COPY`, timings, `LIVE_ASSETS`, `LIVE_METADATA`), `features/live-auction/types.ts` (every type of data-model §1, §3–§7: `LiveAuction`, `LiveLoad`, `LiveConnection`, `BalanceCheck`, `LiveFrame`, `FeedItem`, `LiveRankingRow`, `LiveCounters`, `LiveState`, `LiveEvent`, `LiveEffect`, `TimerKey`, `ClientBidFrame`), `features/live-auction/index.ts` (client-safe, constants/types only for now), `features/live-auction/server.ts` (`import "server-only"`, no exports yet). After this task `constants.ts` and `types.ts` are **frozen**: later slices only add to them in the slice that owns the change (see parallel plan).
- [X] T006 [P] RED `features/live-auction/lib/__tests__/countdown.test.ts` (also run by the tz projects): `formatHms(ms)` → `"HH:MM:SS"` with total hours unbounded (`90061000` → `"25:01:01"`, LV10 fixed), zero-padded, `≤ 0` → `"00:00:00"`; `remainingMs(startsAt, now)` uses epoch values from `parseLimaDateTime` (`"2026-11-03 20:00:00"` is 20:00 America/Lima whatever `TZ`), never `new Date(naive)`.
- [X] T007 GREEN `features/live-auction/lib/countdown.ts`.
- [X] T008 [P] RED `shared/lib/__tests__/play-sound.test.ts` (`playSound(src)` calls `new Audio(src).play()`; a rejected `play()` and a throwing `Audio` constructor are swallowed, LV14) and `shared/hooks/__tests__/use-media-query.test.tsx` (`useMediaQuery(query)` on `useSyncExternalStore`: follows `matchMedia` `change`, server snapshot `false`, no `matchMedia` → `false`, listener removed on unmount).
- [X] T009 GREEN `shared/lib/play-sound.ts` and `shared/hooks/use-media-query.ts`; make `features/multiple-auction-room/lib/sound.ts` re-export `playSound` from `@shared/lib/play-sound` (029 suites must pass untouched).

### Slice S02 `030-s02-auctions-shared`

- [X] T010 [P] RED extend `features/auctions/__tests__/mappers.test.ts`: `mapAuctionDetail` exposes `considerReservationPrice` — `true` only for `consider_reservation_price === true`; `false`, missing, `"true"`, `1` → `false`; every other field unchanged.
- [X] T011 GREEN `features/auctions/detail-mappers.ts` + `features/auctions/types.ts` (`AuctionDetail.considerReservationPrice: boolean`, `RawAuctionDetail.consider_reservation_price?: unknown`); existing auctions suites stay green.
- [X] T012 [P] RED extend `features/auctions/__tests__/terms-acceptance.test.ts` (FR-018, SC-007, LQ10): `recordAcceptance(slug, now, "online")` writes key `pasalaposta-storage.online.{slug}` with value `"\"YYYY-MM-DD\""` (Lima date, byte for byte with the Angular ngx-webstorage format); `hasAcceptedToday(slug, now, "online")` true only for today's Lima date; the `multiple` default keeps the 028 key; the two families never read each other's record; an empty slug → `false` / no write; a throwing `localStorage` → `false` / ignored.
- [X] T013 GREEN `features/auctions/lib/terms-acceptance.ts` (`TermsFamily = "multiple" | "online"`, third parameter `family = "multiple"`; 028/029 callers unchanged) and export `recordAcceptance`, `limaDate`, `visibleText` (from `lib/terms.ts`) and `type TermsFamily` from `features/auctions/index.ts`.
- [X] T014 [P] RED extend `features/auctions/__tests__/alert-dialog.test.tsx`: `backdrop?: "default" | "blur"` (default `"default"`, existing callers unchanged); `"blur"` renders the backdrop with `rgba(0,0,0,.25)` and `backdrop-filter: blur(25px)` (map §5.5 `overlay-blur`); width 500 applied.
- [X] T015 GREEN `features/auctions/components/dialogs/alert-dialog.tsx` (additive prop; existing auctions and 029 suites stay green).

### Slice S03 `030-s03-result-shared`

- [X] T016 [P] RED `features/auctions/lib/__tests__/result-view.test.ts` (FR-021, LQ20, LV16): `resultView(result, variant)` — `null` → losing copy + `USD 0`; `place 1 && hasReserve` → `1.png` + "¡Felicitaciones! Pasaste la posta y quedaste como PRIMER MEJOR POSTOR de la subasta." (both variants); `place 1` without reserve → `check.png` + "¡Enhorabuena! eres el mejor postor" for `"multiple"` and "Enhorabuena eres el mejor postor, tu oferta ha sido enviada a consulta" for `"live"` (verbatim, no "¡!", no period); `place 2` → `2.png` + "Quedaste como SEGUNDO MEJOR POSTOR" + 2nd note; else `3.png` + "Lo sentimos no pasaste la posta, tu oferta fue superada."; amount with the number-pipe grouping (`USD 16,200`); first note + mail icon.
- [X] T017 [P] RED `features/auctions/components/result/__tests__/result-modal.test.tsx`: `ResultModal({open, result, variant, onClose, footer})` — heading/image/amount/notes per `resultView`; closes **only** through its "X" (`aria-label="Cerrar"`, calls `onClose`; Esc and outside press ignored); `footer` rendered under the note when given; 604 px from 1200 px, full screen below.
- [X] T018 GREEN `features/auctions/lib/result-view.ts` (moved from `features/multiple-auction-room/lib/result-view.ts`, + `variant`), `RESULT_COPY` and `RESULT_ASSETS` (same public paths `/images/multiple-auction-room/result/{1,2,3,check}.png`) in `features/auctions/constants.ts`, `AuctionResult` in `features/auctions/types.ts`.
- [X] T019 GREEN `features/auctions/components/result/result-modal.tsx` (moved from `features/multiple-auction-room/components/result-modal.tsx`, + `variant`, `footer`) and export `ResultModal`, `resultView`, `RESULT_COPY`, `type AuctionResult` from `features/auctions/index.ts`; turn `features/multiple-auction-room/components/result-modal.tsx` and `features/multiple-auction-room/lib/result-view.ts` into thin wrappers fixing `variant="multiple"`, make `LotResult` in `features/multiple-auction-room/types.ts` an alias of `AuctionResult`, keep `ROOM_COPY.result` values equal to `RESULT_COPY`; every 029 suite (`result-view.test.ts`, `result-modal.test.tsx`, `lot-panel.test.tsx`, `constants.test.ts`) passes untouched.

### Slice S04 `030-s04-live-handlers`

- [X] T020 [P] RED `app/api/auctions/online/[uid]/live-channel/__tests__/route.test.ts` against `startLocalApi` + cookie jar (precedent `app/api/auctions/multiple-rooms/[slug]/channel/__tests__/route.test.ts`), contracts/route-handlers.md §1: uid failing `AUCTION_UID_PATTERN` → 404 no upstream; detail 404 → 404; detail failure → 502; no session / standing 401 / token 401/403 → 403 `{"error":"unauthenticated"}` (session cleared); sanctioned → 403 `{"error":"sanctioned"}` and **no** token call; token missing → 502; `NEXT_PUBLIC_SOCKET_URL` unset → 502; ok → 200 `{"mode":"live","url":"{SOCKET}/live/{id}/?token={encoded}"}` with trailing slashes of the base trimmed and the **numeric** id; two requests → two token calls (fresh per attempt); `private, no-store`; the session token never in the body.
- [X] T021 [P] RED `app/api/auctions/online/[uid]/allowed/__tests__/route.test.ts` (§2): bad uid → 404; no session / upstream 401/403 → 200 `{"status":"guest"}` (cleared); `has_balance: true` → `{"status":"ok","hasBalance":true}`; `false`, missing, `"true"` → `hasBalance: false`; other failure / timeout → 502; upstream path `GET /products/{uid}/allowed/` with Bearer; `private, no-store`.
- [X] T022 [P] RED `app/api/auctions/online/[uid]/comment/__tests__/route.test.ts` (§3): bad uid → 404; non-JSON, non-string, whitespace-only, 501 chars → 400 `{"error":"invalid"}` with no upstream call; no session / upstream 401/403 → 401 (cleared); upstream 2xx → 200 `{"ok":true}` and the local server received `POST /comment/` with body exactly `{"message":"<trimmed>"}` and Bearer; other failure → 502; `private, no-store`.
- [X] T023 GREEN `features/live-auction/server/live-reads.ts` (`fetchLiveChannel(uid)` via `fetchAuctionDetail` + `fetchChannelToken`, `fetchLiveAllowed(uid)`, `postLiveComment(message)`; Bearer through the `callWithSession` pattern of `features/auctions/writes.ts`, `cache: "no-store"`, `UPSTREAM_TIMEOUT_MS`) and export them from `features/live-auction/server.ts`.
- [X] T024 GREEN `app/api/auctions/online/[uid]/live-channel/route.ts` (`dynamic = "force-dynamic"`).
- [X] T025 GREEN `app/api/auctions/online/[uid]/allowed/route.ts` (`dynamic = "force-dynamic"`).
- [X] T026 GREEN `app/api/auctions/online/[uid]/comment/route.ts` (`POST`, `dynamic = "force-dynamic"`).

**Checkpoint**: `npx vitest run features/live-auction features/auctions features/multiple-auction-room shared 'app/api/auctions/online'` green; 029 and auctions suites unchanged; the `live-channel` handler answers on the owner's local app (`:3000` → QA), which the gate needs.

---

## Phase 3: Gate LQ13 — real live-channel contract capture (BLOCKING for realtime)

**Purpose**: replace the code-derived contract with captured evidence (spec
Assumptions, research R15, contracts/contract-capture.md).

**Gates (cannot start before T032)**: T064–T085, T088, T091–T093, T100, T101, T107–T112, T114.
**Does not gate**: T001–T026, T033–T063, T086, T087, T089, T090, T094–T099, T102–T106, T113, T115–T120.

### Slice G1 `030-g1-contract-capture` (docs + captured frames, no application code)

- [ ] T027 OWNER Preconditions recorded in `specs/030-subasta-en-vivo/capture/README.md` (§ Preconditions): the owner's **single** logged-in session on `http://localhost:3000` (QA backend) is not sanctioned and has balance; a QA online auction the owner can follow from ≥ 2 min before its start to its close (uid/id as placeholders), ideally with `consider_reservation_price: true`; an already-closed QA online auction; T024 running locally (or the Angular QA room signed in with the same account); the owner's availability to bid **by hand** (C8–C11) and to check comment linking in the QA backoffice (C13). No new QA accounts unless the owner provides one.
- [ ] T028 Read-only captures — C1, C2, C3, C4, C5, C6, C7 (passive), C11 (watching), C12, C14 — in the owner's logged-in browser via Chrome DevTools (Network, WS → Messages, HAR) on the URL from `/api/auctions/online/{uid}/live-channel` (a console `WebSocket` that only listens) or the Angular QA room; raw HAR stays outside the repo; sanitized excerpts to `specs/030-subasta-en-vivo/capture/C{n}.md` (tokens → `"<token>"`, aliases → `postor-a`…, avatar URLs → `"<avatar-url>"`, personal data and comment text removed; amounts, ids, timings, types, key names verbatim). The capturer **never** clicks the bid button, sends a socket frame or posts a comment.
- [ ] T029 OWNER Manual captures — the owner, by hand, in the room with DevTools recording: C8 (one own bid: sent frame, received frames, ack latency, `bid.offers`), C9 (provoke a rejection → `bid.error` text), C10 (reserve passed → `bid.message`, only if the owner chooses to bid past it), C11 own place (`bid.close` payload for the owner's result), C13 (only on 1st place: send a comment, capture `POST /comment/`, verify in the QA backoffice that it is linked to the account and the auction) → `specs/030-subasta-en-vivo/capture/C{8,9,10,11,13}.md` (sanitized by whoever writes the excerpt). Items the owner skips stay **open** and code-derived.
- [X] T030 Derive unit-test data (test-only, never imported by app code, never served): `features/live-auction/__tests__/fixtures/live-frames.ts` (`export const FRAMES = {…}`, each entry the verbatim sanitized frame text with a comment citing `capture/Cn.md` and timestamp; frames not observed keep a hand-written value marked `// code-derived, not observed (map §3.3)`). **Done (code-derived; capture pending).**
- [ ] T031 Exit docs: append **R15-result** to `specs/030-subasta-en-vivo/research.md` (table "map §3.3 expected vs captured" for every row of contracts/realtime.md §2 and every question of §5, open items listed); update `contracts/realtime.md`, `contracts/api.md`, `data-model.md` to the captured shapes (status line "verified on QA, {date}"); re-check R8 (10 s against C5/C6, 15 s against C8), R10 (`bid.time` meaning against C6), R9 (resume rule against C11); record in `capture/README.md` the **fallback decision** (C12: close resent → S15 dropped and T107–T110 marked N/A; not resent → S15 enabled with the status field named) and the **comment decision** (C13: linked / not linked → stop before S14 merges / open). If a captured shape changes a functional requirement → STOP and run `/speckit-clarify` before any gated task.
- [ ] T032 OWNER Sign-off recorded under this task in `specs/030-subasta-en-vivo/tasks.md` and in `specs/030-subasta-en-vivo/capture/README.md` (date, open items accepted). Gate opens for the tasks listed above.

**Checkpoint**: gate signed off; realtime slices S07, S08, S12–S15 may start; S06 may merge after T064.

---

## Phase 4: User Story 1 — Enter the room and follow the auction live (Priority: P1) 🎯 MVP

**Goal**: entry rules, room shell and both layouts, pre-start countdown, live
feed, ranking and counters fed by the channel, bounded reconnection.

**Independent Test**: unit/route suites green; with the opt-in live spec
(`E2E_LIVE_AUCTION=1`, quickstart §2) E1–E5 and E9 pass on a QA online auction.

### Slice S05 `030-s05-entry` (not gated)

- [X] T033 [P] [US1] RED `features/live-auction/__tests__/mappers.test.ts`: `toLiveAuction(detail)` (data-model §1) picks `uid`, `id`, `name`, `startsAt`, `mainImage`, `feeName`, `considerReservationPrice`, `companySlug` (`company.slug` or `null`), `termsPdfUrl`, `termsHtml`; nothing per user (no `hasPreoffer`, no `favoriteId`).
- [X] T034 [US1] GREEN `features/live-auction/mappers.ts`.
- [X] T035 [P] [US1] RED `features/live-auction/api/__tests__/live-api.test.ts`: `requestLiveChannel`, `requestLiveAllowed`, `postLiveComment` prefix paths with `apiBase` (default `""`); against `startLocalApi`: 200 parsed; 403 `unauthenticated` / `sanctioned` and 401 → their discriminated results; 400 → `invalid`; other non-200 / network / bad shape → `failed`; never throw (contracts/route-handlers.md §6).
- [X] T036 [US1] GREEN `features/live-auction/api/live-api.ts` (`LiveApiContext`, `useLiveApiBase`, the three helpers).
- [X] T037 [P] [US1] RED `app/(standalone)/en-vivo/[uid]/__tests__/page.test.tsx` (FR-001–FR-003, research R2–R3; upstream through `startLocalApi`, precedent `app/(standalone)/sala-subasta-multiple/[slug]/__tests__/page.test.tsx`): uid failing the pattern → `notFound()` with no upstream call; no session → `redirect(loginHref("/en-vivo/{uid}"))` and the local server saw **no** detail/standing request; standing 401 → `redirect("/api/auth/expired?returnUrl=%2Fen-vivo%2F{uid}")`; sanctioned → `redirect("/subastas/{uid}")`; standing failure → admitted; detail 404 → `notFound()`; detail 500 → renders `LiveLoadError`; ok → renders `<LiveAuctionRoom auction>` with `toLiveAuction` output; `metadata` equals `LIVE_METADATA`; `/en-vivo` and `/en-vivo/x/y` resolve to not-found (no extra route files).
- [X] T038 [P] [US1] RED `features/live-auction/components/__tests__/live-mask.test.tsx` ("Procesando datos..." + 40 px spinner, white 95 %, z above the room, `role="status"`) and `features/live-auction/components/__tests__/live-load-error.test.tsx` ("No pudimos cargar la subasta." + "Reintentar" calling `router.refresh()`).
- [X] T039 [US1] GREEN `features/live-auction/components/live-mask.tsx` and `features/live-auction/components/live-load-error.tsx`.
- [X] T040 [US1] GREEN `app/(standalone)/en-vivo/[uid]/page.tsx` and `features/live-auction/components/live-auction-room.tsx` (client root skeleton: `LiveApiContext` provider, `LiveMask` until later slices wire the store); export `LiveAuctionRoom`, `LiveLoadError`, `LIVE_METADATA`, `toLiveAuction` (server-safe pure mapper) from `features/live-auction/index.ts`.
- [X] T041 [P] [US1] Live e2e harness `e2e/support/live-auction.ts`: `liveAuctionEnabled()` (requires `E2E_LIVE_AUCTION=1`, `E2E_LIVE_UID`, `E2E_LIVE_STORAGE_STATE` absolute path); `storageState` loader (never writes the file); `guardQaChannel(page)` reused from `e2e/support/room-live.ts`; **`forbidBids(page)`** — `page.on("websocket")` + `framesent`: any frame containing `"bid.create"` fails the test immediately; `skipUnlessState(page, "pre-start" | "live" | "closed")`. No backend, no fixtures.
- [X] T042 [US1] `e2e/en-vivo-live.spec.ts` (opt-in, `test.skip(!liveAuctionEnabled(), …)`, header comment like `e2e/auth-login-live.spec.ts`, `forbidBids` in `beforeEach`): E1 guest (empty `storageState`) → `/auth/login?returnUrl=/en-vivo/{uid}`, no `/live-channel` or `/allowed` request; E2 malformed uid and `/en-vivo` → not-found.

### Slice S10 `030-s10-room-layout` (presentational, not gated)

- [X] T043 [P] [US1] RED `features/live-auction/components/__tests__/icons.test.tsx`: `ClockIcon` (29×29), `GavelIcon` (18.162×18.372), `HammerIcon` (14.751×15.848), `GroupIcon` (24), `CloseIcon` (9.2), `MailIcon` render an `svg` with the exact path data of `lv/index.component.html` (map §6, §8) and `aria-hidden="true"`.
- [X] T044 [US1] GREEN `features/live-auction/components/icons.tsx`.
- [X] T045 [P] [US1] RED `features/live-auction/components/__tests__/live-header.test.tsx` (US1-9, map §6.2–§6.3): image cover (`alt` = auction name; placeholder when `null`), 170 px desktop / 180 px mobile; `considerReservationPrice` → band "Subasta con precio mínimo" (desktop one line, mobile "Subasta con <br/> precio mínimo"); mobile overlay with the three counters; hidden until `settled` (map §3.2).
- [X] T046 [P] [US1] RED `features/live-auction/components/__tests__/ranking-table.test.tsx` (US1-7, FR-014, LV21): header "Puesto" / "Seudónimo" / "Nro de ofertas"; rows position (1-based), alias, offers; `rec.png` (20 px) on row 1 only; even rows `#fefefe`; no amount column; nothing rendered for an empty ranking (no empty-state text); keyed by alias.
- [X] T047 [P] [US1] RED `features/live-auction/components/__tests__/live-counters.test.tsx` (US1-8): "Compradores", "Ofertas totales", "Ofertas propias" with values (0 until set); desktop strip variant and mobile overlay variant.
- [X] T048 [P] [US1] RED `features/live-auction/components/__tests__/users-panel.test.tsx` (US1-11, FR-025): opens from a real `<button>` (accessible name), full-screen white panel "Ranking de usuarios" with `RankingTable`, close "X" `<button>`, Esc closes, focus returns to the opener, slide class `translateX(100%)` → 0 over .35 s.
- [X] T049 [P] [US1] RED `features/live-auction/components/__tests__/room-layout.test.tsx` (FR-005, US1-10/11, LV9): with `matchMedia` ≥ 992 px → desktop card (max-width 800, `95vh`, veil `rgb(0 0 0 / 87%)`, ranking column 408 px, uppercase 23 px name, "{fee} del valor <br/> de adjudicación.", counters strip); < 992 px → mobile column (`h-dvh`, ellipsized 14 px name, 11.5 px fee line, users button + bid slot); slots `feed`, `bar`, `button` render once in either layout; switching the media query keeps the slot children's state (no remount of store-driven values); a long name wraps on desktop and ellipsizes on mobile.
- [X] T050 [P] [US1] GREEN `features/live-auction/components/live-header.tsx`.
- [X] T051 [P] [US1] GREEN `features/live-auction/components/ranking-table.tsx`.
- [X] T052 [P] [US1] GREEN `features/live-auction/components/live-counters.tsx`.
- [X] T053 [US1] GREEN `features/live-auction/components/users-panel.tsx` (Base UI Dialog).
- [X] T054 [US1] GREEN `features/live-auction/components/room-layout.tsx`, `features/live-auction/components/desktop-layout.tsx`, `features/live-auction/components/mobile-layout.tsx` (uses `useMediaQuery(DESKTOP_QUERY)`).

### Slice S11 `030-s11-feed-clock` (presentational, not gated)

- [X] T055 [P] [US1] `features/live-auction/components/live-animations.module.css`: feed item enter (from `opacity 0; translateX(-550px); background pink` over .5 s ease, map §5.3), red band rise (height 0 + `translateY(67px)` → 55 px, .35 s), hammer swing (`left:-20px; rotate(-180deg)` → `left:7px; rotate(0) scale(1.15)`, .35 s), message slide (`translateX(-100%)` → 0, .45 s), progress fill `transition: width 1s linear`; `@media (prefers-reduced-motion: reduce)` disables them. (CSS only; asserted by the component tests that use the classes.)
- [X] T056 [P] [US1] RED `features/live-auction/components/__tests__/pre-start-countdown.test.tsx` (US1-2/3, FR-010, fake timers): "Iniciaremos" / "la subasta en:" + lime chip with `ClockIcon` and `formatHms`; recomputed from `startsAt − now` on each shared tick (no drift); total hours (e.g. `25:01:01`); `onEnded` called **once** at the first tick with remaining ≤ 0 (also when a tick skips 0).
- [X] T057 [P] [US1] RED `features/live-auction/components/__tests__/live-feed.test.tsx` (US1-4/5/6, FR-011, LV15, LV26): lime "Comenzó la subasta" pill with `GavelIcon` first when `started`; `bid` items with avatar 20 px (default `/images/avatars/6.png` when `null`), alias `#797b7a`, "Oferta USD {amount}" with the number-pipe grouping; `reserve` items as green pills with the server text; enter class from T055 on new items only; a `subscribeScroll` notification scrolls the container to the bottom (`scrollTo({top: scrollHeight, behavior: "smooth"})`); never trimmed; no "Se lo lleva por USD" or counter pills.
- [X] T058 [P] [US1] RED `features/live-auction/components/__tests__/hammer-bar.test.tsx` (US2-1/2/3, FR-012): progress width = `barProgress` × 100 %, lime `#e1fe2f` on `#808080`, 60 px desktop / 40 px mobile; a drop in progress renders without the transition; band `active` when `call.visible` with "USD {call.amount}", hammer and the step message ("a la 1...", "a las 2...", "a las 3...").
- [X] T059 [US1] GREEN `features/live-auction/components/pre-start-countdown.tsx` (uses `useSecondTicker` + `formatHms`).
- [X] T060 [US1] GREEN `features/live-auction/components/live-feed.tsx`.
- [X] T061 [US1] GREEN `features/live-auction/components/hammer-bar.tsx`.

### Slice S06 `030-s06-frame-parser` (tests allowed before G1; merge after T064)

- [X] T062 [P] [US1] RED `features/live-auction/realtime/__tests__/live-frame.test.ts` with **code-derived** frames inline, each marked `// code-derived, re-verify after G1`: every type of data-model §4 → its parsed kind (`bid.new` amount as number or numeric string, avatar `null` kept; `bid.ranking` rows without alias dropped, non-array → `[]`; `bid.close` empty → place 0 / amount 0 / no reserve); bad JSON, non-object, missing `type`, payload of the wrong kind → `null`; `extra.time`, `room.stats`, `bid.resumen`, unknown → `null`; never throws (FR-007).
- [X] T063 [US1] GREEN `features/live-auction/realtime/live-frame.ts` (`parseLiveFrame(text) → LiveFrame | null`).
- [X] T064 [US1] ⛔G1 Re-verify: replace every inline code-derived frame in `realtime/__tests__/live-frame.test.ts` with `FRAMES` from `__tests__/fixtures/live-frames.ts` (T030); adapt `live-frame.ts` to the captured envelope (R15-result). S06 merges only after this task. **Done on the code-derived contract; re-verify against the capture (T031) still open.**

### Slice S07 `030-s07-live-reducer` (⛔G1)

- [X] T065 [P] [US1] ⛔G1 RED `features/live-auction/realtime/__tests__/live-reducer.test.ts` — one test per data-model §6 row, frames from `fixtures/live-frames.ts`: any frame → `settled`; `clock(N)` (`> 14` → 0, call cleared, running only when started, `stopped` kept); `nextAmount`; `offer` (feed push with stable ids, sound `otros-lances.mp3`, `scrollFeed`, `t = 0`, call reset, lock released, `stopped` cleared, clock re-armed); `reserve` (pill, reserve sound, scroll); `ranking`; `offerError` (text, lock released, `bidError` timer 2.5 s); counters; `stop` (mask, clock halted); `close` (result, clock/step/offer cancelled); `clockTick` steps at 7/10/13 with `lastBidAmount` (0 without offers); `stepCleared` re-arms only for step 1 (LV17) and scrolls; `countdownEnded` once (start sound `inicio-auction.mp3`, clock running); `offerSent`/`offerTimedOut`; `connection` non-open releases the lock; `termsOpened`/`termsClosed`/`termsMissing`; `balanceChecked`; `usersPanel`; `auctionFinished`; ignored/unknown → state unchanged (same reference).
- [X] T066 [P] [US1] ⛔G1 RED `features/live-auction/realtime/__tests__/live-timers.test.ts` (`vi.useFakeTimers()`): keyed scheduler dispatches at the exact delay; re-scheduling a key replaces it; `cancel`; `dispose` clears all; `applyEffects` hands `sound` and `scrollFeed` to the sink in order.
- [X] T067 [P] [US1] ⛔G1 RED `features/live-auction/store/__tests__/live-selectors.test.ts`: `selectMask`, `selectCanPress`, `selectButtonDisabled`, `selectBarProgress` (`t` 5 → 0, 6 → 1/9, 14 → 1, 20 → 1), `selectCallMessage`, `selectButtonAmount` (data-model §8).
- [X] T068 [US1] ⛔G1 GREEN `features/live-auction/realtime/live-reducer.ts` (pure `liveReducer(state, event)` + `createInitialLiveState(auction, now)`; any `types.ts` addition required by R15-result is made here, documented in a header comment as in 029 S08).
- [X] T069 [P] [US1] ⛔G1 GREEN `features/live-auction/realtime/live-timers.ts`.
- [X] T070 [P] [US1] ⛔G1 GREEN `features/live-auction/store/live-selectors.ts`.

### Slice S08 `030-s08-live-channel` (⛔G1)

- [X] T071 [P] [US1] ⛔G1 RED `features/live-auction/store/__tests__/live-store.test.tsx`: `createLiveStore()` per provider mount (two providers independent; a remount starts clean, FR-009); `dispatch` runs the reducer and applies its effects (timers, sink `playSound`, `subscribeScroll` listeners); `dispose` on unmount clears timers; a `totalOffers` frame does not re-render a `useLive((s) => s.feed)` subscriber (render counter); an injected store is used as is.
- [X] T072 [P] [US1] ⛔G1 RED `features/live-auction/realtime/__tests__/live-channel.test.ts` with `features/live-auction/__tests__/support/fake-web-socket.ts` as `WebSocketImpl` (pattern of `core/realtime/__tests__/reconnecting-socket.test.ts`) and `startLocalApi` for `/live-channel`: credential fetched through `queryClient.fetchQuery` before **every** attempt (key `["auctions","online",uid,"live-channel"]`, `staleTime 0`, `retry false`); 403 `unauthenticated` → `onUnauthorized`; 403 `sanctioned` → `onRefused`; 404/502 → attempt failure; wrapper defaults (6, 1000, 8000, 500); captured frames delivered parsed; malformed frames never reach `onFrame`; `send()` returns `false` unless open and serializes `{"type":"bid.create","message":n,"terms":true}`.
- [X] T073 [P] [US1] ⛔G1 RED `features/live-auction/hooks/__tests__/use-live-channel.test.tsx` (fake timers, FR-004, FR-008): no socket while `enabled` is `false`; status mapping to `LiveConnection`; first-message limit 10 s armed at the start of **each** attempt (also when the socket never opens) → `failed`; `sanctioned` → `failed` without retries; `unauthenticated` → `useSessionExpired()`; a captured `bid.close` disposes the socket; after `reconnecting` → `open` the local server receives **no** REST request (no room reload) and the feed is kept; `retry()` from `failed` restarts at attempt 1; unmount disposes.
- [X] T074 [P] [US1] ⛔G1 RED `features/live-auction/components/__tests__/live-connection-notice.test.tsx`: `reconnecting` → "Reconectando…" `role="status"`; `failed` → "No pudimos conectar con la subasta." + "Reintentar" calling `onRetry` (copy from `AUCTION_COPY.channel`/`AUCTION_COPY.retry`).
- [X] T075 [US1] ⛔G1 GREEN `features/live-auction/store/live-store.ts` (`createLiveStore`, `LiveStoreProvider`, `useLiveStoreApi`, `useLive`, `subscribeScroll`).
- [X] T076 [US1] ⛔G1 GREEN `features/live-auction/realtime/live-channel.ts` (`createLiveChannel`, `LiveSocketContext`, `LiveSendContext`).
- [X] T077 [US1] ⛔G1 GREEN `features/live-auction/hooks/use-live-channel.ts`.
- [X] T078 [P] [US1] ⛔G1 GREEN `features/live-auction/components/live-connection-notice.tsx`.

### Slice S12 `030-s12-room-wiring` (⛔G1)

- [X] T079 [US1] ⛔G1 RED `features/live-auction/components/__tests__/live-auction-room.test.tsx` (integration: `startLocalApi` for `/allowed`, `/live-channel`, `/viewer`; `FakeWebSocket`; captured frames): mask until the first frame (US1-1); pre-start → countdown, then `countdownEnded` → start sound, "Comenzó la subasta", button enabled (US1-2/3); opened after start → live at once (US1-4); offers, reserve, ranking, counters update (US1-5–8, SC-001); crossing 992 px keeps feed, counters, clock and bar (LV9); `failed` before settle replaces the mask with the failure notice; each visit starts clean (FR-009).
- [X] T080 [US1] ⛔G1 GREEN wire `features/live-auction/components/live-auction-room.tsx`: `LiveStoreProvider` (initial state from `auction` and `Date.now()`), balance-gated `useLiveChannel` (`enabled` from T106), `RoomLayout` with `LiveHeader`, `PreStartCountdown`/`LiveFeed`, `HammerBar`, `RankingTable`, `LiveCounters`, `UsersPanel`, `LiveConnectionNotice`, `LiveMask` via selectors (per-slice `useLive`).
- [X] T081 [P] [US1] ⛔G1 RED `features/live-auction/hooks/__tests__/use-wake-lock.test.tsx` (FR-028): with a `navigator.wakeLock` test double → `request("screen")` on mount, again on `visibilitychange` → visible, `release()` on unmount; missing API or rejected request → no error.
- [X] T082 [US1] ⛔G1 GREEN `features/live-auction/hooks/use-wake-lock.ts` and mount it in `live-auction-room.tsx`.
- [ ] T083 [US1] ⛔G1 Live e2e in `e2e/en-vivo-live.spec.ts`: E3 admitted → mask → room after the first frame; E4 frame types the QA auction happens to send (observed only; the full matrix is T065/T079); E5 viewports 375/768/1024/1440 (mobile column vs desktop card, users panel open/close); E9 `context.setOffline(true)` → "Reconectando…", back online → room again with the feed kept.

**Checkpoint**: US1 complete — MVP (watching).

---

## Phase 5: User Story 2 — The hammer clock (Priority: P1)

**Goal**: 5/7/10/13 s steps, bar fill, resync for late joiners, restart after stop.

**Independent Test**: T084 green with fake timers and captured frames.

### Slice S12 `030-s12-room-wiring` (continued, ⛔G1)

- [X] T084 [US2] ⛔G1 RED `features/live-auction/components/__tests__/hammer-clock-flow.test.tsx` (store + fake timers + captured `bid.new`/`bid.time`/`bid.stop`; SC-002): bar starts at 5 s and is full at 14 s; "a la 1..." at 7 s hidden at 9 s, "a las 2..." at 10 s hidden at 12 s, "a las 3..." at 13 s kept; each within ±250 ms; amount = last offer (0 without offers); a `bid.new` mid-cycle drops the band, clears the message, empties the bar and restarts from 0; a late joiner's `bid.time 9` shows 4/9 filled and reaches full at 14 s (LV3/LV4 fixed); `bid.time 20` counts as 0; `bid.stop` halts the clock; a later `bid.new` restarts it and lifts the mask, a later `bid.time` restarts the clock without lifting the mask (research R9).
- [X] T085 [US2] ⛔G1 GREEN fix `features/live-auction/realtime/live-reducer.ts` / `components/hammer-bar.tsx` / `live-auction-room.tsx` until T084 passes (no new files).

---

## Phase 6: User Story 3 — Improve the offer (Priority: P1)

**Goal**: one offer per accepted press, terms of the day (`online`), all lock
release paths, error tooltip.

**Independent Test**: T088 green; live E6 passes (no bid is ever sent); the
owner's manual bid in T118.

### Slice S13 `030-s13-bid` (⛔G1 for hook and wiring)

- [X] T086 [P] [US3] RED `features/live-auction/components/__tests__/bid-button.test.tsx` (not gated, presentational; map §6.2–§6.3): desktop "Mejorar tu oferta" + "USD {n}" (30 px), mobile "USD {n}" + "Mejorar <br/> tu oferta" with the white separator; `nextAmount === null` → "USD 0" (reproduced); `disabled` → grey `#686464` / `#c9c5c5`, `not-allowed`; `stopped` → `pointer-events: none` with no visual change; real `<button>` with an accessible name; no sound on press.
- [X] T087 [P] [US3] RED `features/live-auction/components/__tests__/bid-error-tooltip.test.tsx` (not gated; FR-017): renders the server text in a red `#f93232` tooltip above the button with the 7 px arrow while `bidError !== null`; nothing otherwise.
- [X] T088 [P] [US3] ⛔G1 RED `features/live-auction/hooks/__tests__/use-live-offer.test.tsx` (FR-015–FR-018, SC-003, SC-007; real `localStorage`, `startLocalApi` for `/viewer`, `FakeWebSocket`): a press acts only when `selectCanPress` holds and `send()` returned `true`; with a pre-offer (`hasPreoffer: true` from the viewer route) or today's `online` record → exactly one frame `{"type":"bid.create","message":<nextAmount>,"terms":true}` and `request = "sending"`; a double press sends one frame; without both → `CompanyTermsDialog` opens (title "Términos y condiciones"), nothing sent; accept → record `pasalaposta-storage.online.{slug}` = `"\"{Lima date}\""` and send the **latest** `nextAmount` (a `bid.amount` arriving while the dialog is open wins, LV20), unless the lock is pending or the auction stopped; close → nothing; no PDF and no visible terms text (or no slug) → "No se pudieron cargar los términos y condiciones." alert (width 375, title "Mensaje", only "Aceptar", not dismissible by outside press), nothing sent; viewer loading/failed → treated as no pre-offer; pre-start, stopped, terms open, `nextAmount === null`, connection not open → nothing sent, no lock (LV5/LV6 fixed); release on any captured `bid.new`, on `bid.error` (tooltip 2.5 s), on connection loss, and silently after 15 s.
- [X] T089 [P] [US3] GREEN `features/live-auction/components/bid-button.tsx`.
- [X] T090 [P] [US3] GREEN `features/live-auction/components/bid-error-tooltip.tsx`.
- [X] T091 [US3] ⛔G1 GREEN `features/live-auction/hooks/use-live-offer.ts` and `features/live-auction/components/live-terms.tsx` (`CompanyTermsDialog` in `accept` mode + the terms-missing `AlertDialog`).
- [X] T092 [US3] ⛔G1 Wire `BidButton` + `BidErrorTooltip` into `desktop-layout.tsx` / `mobile-layout.tsx` slots and `LiveTerms` into `live-auction-room.tsx` (`LiveSendContext` from the channel); extend `components/__tests__/live-auction-room.test.tsx` (button disabled in pre-start, usable after `countdownEnded`, grey while sending, usable again on `bid.new`).
- [X] T093 [US3] ⛔G1 Live e2e in `e2e/en-vivo-live.spec.ts` (`forbidBids` active): E6 press during pre-start → nothing sent; press while `context.setOffline(true)` → nothing sent; with `pasalaposta-storage.online.{slug}` removed via `addInitScript` and an account without a pre-offer (skip otherwise) → press opens "Términos y condiciones" and its "X" closes it with nothing sent. The spec never accepts the terms dialog (accepting would send an offer).
  - S13 notes (G1, code-derived contract): the viewer is read through `requestLiveViewer` (`features/live-auction/api/live-api.ts`, apiBase-aware, research R5) because `useViewer` fetches a relative URL and toasts on failure; the terms rules live in `hooks/use-live-offer.ts`; the e2e cases E6a–E6c are opt-in (`E2E_LIVE_AUCTION=1`) and were typechecked and linted, not run against QA. Nothing sent to QA.

---

## Phase 7: User Story 4 — Closing and personal result (Priority: P2)

**Goal**: stop mask, result modal per place, first-place comment, navigation home.

**Independent Test**: T094–T100 green; live E7 when the auction closes during
the run; the owner's comment check in T029/T118.

### Slice S14 `030-s14-result-comment` (⛔G1 for wiring)

- [X] T094 [P] [US4] RED `features/live-auction/hooks/__tests__/use-live-comment.test.tsx` (not gated; FR-022; `startLocalApi` for `POST /comment`): `mutate(message)` posts the trimmed message; 200 → `router.push("/")` after 100 ms; 401 → `useSessionExpired()`; 400/502/network → `toast.error("Error al procesar datos", {position: "top-center", duration: 10000})` and no navigation.
- [X] T095 [P] [US4] RED `features/live-auction/components/__tests__/comment-form.test.tsx` (not gated; US4-5/6, LV13): React Hook Form + Zod; textarea label "Comentario", placeholder "Deja tu comentario", 3 rows, `maxLength` 500, required; "Enviar" disabled while empty, whitespace-only or pending; pending → white 80 % mask with spinner; submit calls `onSubmit(trimmed)`.
- [X] T096 [P] [US4] RED `features/live-auction/components/__tests__/live-result-modal.test.tsx` (not gated; US4-2/3/4/7): shared `ResultModal` with `variant="live"`; first place without reserve → "Enhorabuena eres el mejor postor, tu oferta ha sido enviada a consulta"; `CommentForm` footer only for place 1; "X" → `router.push("/")` (LV12); result without data → ranking 0 / "USD 0" losing copy.
- [X] T097 [US4] GREEN `features/live-auction/hooks/use-live-comment.ts`.
- [X] T098 [US4] GREEN `features/live-auction/components/comment-form.tsx`.
- [X] T099 [US4] GREEN `features/live-auction/components/live-result-modal.tsx`.
- [X] T100 [US4] ⛔G1 RED then GREEN `features/live-auction/components/__tests__/close-flow.test.tsx` + wiring in `live-auction-room.tsx` (store + `FakeWebSocket` + captured `bid.stop`/`bid.close`): stop → "Procesando datos..." mask, clock halted, button blocked (US4-1); close → socket disposed, `LiveResultModal` with the stored result (US4-2), not dismissible by outside press; a `bid.close` delivered right after a reconnection also opens the modal (US4-8 primary path).
- [X] T101 [US4] ⛔G1 Live e2e in `e2e/en-vivo-live.spec.ts`: E7 observed close only (skip when the auction does not end within the run window) → mask after stop, result modal, "X" → `/`. Never types or sends a comment.

---

## Phase 8: User Story 5 — Balance requirement (Priority: P2)

**Goal**: balance checked before connecting, fail closed, dialog, 60 s re-check.

**Independent Test**: T102–T106 green (no live e2e: needs an account without balance).

### Slice S09 `030-s09-balance` (not gated; merges before S08)

- [X] T102 [P] [US5] RED `features/live-auction/hooks/__tests__/use-live-balance.test.tsx` (FR-019, US5-1–4; fake timers; `startLocalApi` for `/allowed`): key `["auctions","online",uid,"allowed"]`, `retry: false`, `gcTime: 0`; `ok` + `true` → `ok` (channel may open); `ok` + `false`, 502, network error → `blocked`; `guest` → `useSessionExpired()`; while `blocked`, at 60 s the local server receives a second `/allowed` request: `ok` + `true` → `ok`; `ok` + `false` / 502 / network → `router.push("/")`; `accept()` → `router.push("/")` at once with **no** second request; the 60 s timer is cleared on unmount.
- [X] T103 [P] [US5] RED `features/live-auction/components/__tests__/balance-dialog.test.tsx` (US5-1, LQ19): `AlertDialog` width 500, `backdrop="blur"`, `dismissible={false}`, title "Saldo insuficiente", text "Necesitas un saldo mínimo para participar en esta subasta. Por favor, recarga tu cuenta en " + underlined link "Admin / Recargar Saldo" (`href="/admin/recargar-saldo"`) + " para poder participar. Pasado 1 minuto, serás redirigido fuera de la sala si no has recargado tu saldo."; only "Aceptar" (calls `onAccept`).
- [X] T104 [US5] GREEN `features/live-auction/hooks/use-live-balance.ts`.
- [X] T105 [US5] GREEN `features/live-auction/components/balance-dialog.tsx`.
- [X] T106 [US5] Wire `useLiveBalance` + `BalanceDialog` into `features/live-auction/components/live-auction-room.tsx`, exposing `channelEnabled` (`ok` only) for T080; extend `features/live-auction/components/__tests__/live-auction-room.test.tsx` (no balance → dialog over the mask and no `/live-channel` request; balance → no dialog).

---

## Phase 9: Conditional — close missed while disconnected (FR-008 fallback)

**Enabled only if T031 records "close not resent" (gate C12).** Otherwise mark
T107–T110 `N/A (C12: close resent)` and drop slice S15.

### Slice S15 `030-s15-close-fallback` (⛔G1, conditional)

- [X] T107 [US4] ⛔G1 RED `app/api/auctions/online/[uid]/live-status/__tests__/route.test.ts` (contracts/route-handlers.md §4, `startLocalApi`): bad uid → 404; no session / 401/403 → 401 (cleared); ok → 200 `{"closed": <from the C12 field>}`; other failure → 502; Bearer `GET /products/{uid}/` with `cache: "no-store"`; `private, no-store`.
- [X] T108 [US4] ⛔G1 GREEN `fetchLiveStatus` in `features/live-auction/server/live-reads.ts` (exported from `server.ts`), `requestLiveStatus` in `features/live-auction/api/live-api.ts`, and `app/api/auctions/online/[uid]/live-status/route.ts`.
- [X] T109 [US4] ⛔G1 RED extend `features/live-auction/hooks/__tests__/use-live-channel.test.tsx` and add `features/live-auction/components/__tests__/live-finished.test.tsx`: after an `open` that follows a drop the hook reads `/live-status` once; `closed: true` → `auctionFinished`, socket disposed, the room shows "Subasta finalizada" in place of the feed and hides the bid button; `closed: false` / failure → no change; the first connect never reads it.
- [X] T110 [US4] ⛔G1 GREEN extend `features/live-auction/hooks/use-live-channel.ts`, add `features/live-auction/components/live-finished.tsx`, wire it in `live-auction-room.tsx`.

---

## Phase 10: Polish & Cross-Cutting Concerns

### Slice S16 `030-s16-polish`

- [X] T111 ⛔G1 RED `features/live-auction/components/__tests__/live-announcer.test.tsx` (FR-025, LV18): one polite live region announces next-amount changes, new offers ("Oferta USD {n}, {alias}"), step messages and offer errors; never clock ticks or countdown seconds; driven by captured frames through the store.
  - S16 result (2026-11-03, code-derived frames, G1): T111 RED failed on 5 assertions (no speech yet, `""` vs expected text); GREEN 8/8 in `live-announcer.test.tsx`. The announcer speaks offer errors, new offers ("Oferta USD {n}, {alias}"), step messages and the next amount ("USD {n}", existing copy); clock ticks and countdown never reach it.
- [X] T112 ⛔G1 GREEN `features/live-auction/components/live-announcer.tsx` and mount it in `live-auction-room.tsx`.
- [X] T113 [P] Keyboard and role pass (SC-008): RTL assertions in `features/live-auction/components/__tests__/live-auction-room.test.tsx` that every clickable element (users button, panel close, bid button, modal close) is a named, focusable `<button>`; Esc closes the users panel; `prefers-reduced-motion` disables the T055 animations (class check). No `@axe-core/playwright` (028 R11).
  - S16 result T113: 4 RTL tests in `live-auction-room.test.tsx` pass (they assert existing behaviour, so no RED step). The reduced-motion check reads `live-animations.module.css` as text and asserts its `prefers-reduced-motion` block covers the five T055 classes; jsdom cannot compute media queries.
- [X] T114 ⛔G1 Live e2e addition in `e2e/en-vivo-live.spec.ts`: E8 keyboard only (Tab to the users button, open and Esc-close the panel, focus the bid button without pressing it).
  - S16 result T114: E8 added to `e2e/en-vivo-live.spec.ts` (Playwright lists it, 11 tests in the file). It is opt-in (`E2E_LIVE_AUCTION=1`) and was not run against QA in this slice.
- [X] T115 Coverage top-up: `npx vitest run --coverage` ≥ 80 % for `features/live-auction/**`, the new handlers and the page; add tests (never mocks of the data layer) for any gap.
  - S16 result T115 (`vitest run --coverage`, lcov scoped to `features/live-auction/**`, the en-vivo page and the four online handlers; 49 files): lines 98.78 %, branches 96.40 %, functions 98.12 %. No gap test was needed. The repository-wide threshold (80 %) still reports 64.7 % statements over the whole `coverage.include` list (admin, billing and other features outside 030); this slice does not change those files.
- [X] T116 Full regression: `npx vitest run` (all projects incl. `tz-lima`, `tz-tokyo`, `tz-new-york`), `npx tsc --noEmit`, `npm run lint -- --max-warnings=0`, `npx next build` (port 3100 only if started; stop by PID).
  - S16 result T116 (2026-11-03): `vitest run --coverage` (all projects): 420 files, 3108 tests passed. `tsc --noEmit` clean. `npm run lint -- --max-warnings=0` clean (one pre-existing import-order warning in `features/auctions/__tests__/right-card.test.tsx` fixed). `next build` succeeded; no port started.
- [ ] T117 OWNER Manual visual parity (SC-006) side by side with the Angular QA room at 1440/1024/768/375 per quickstart §3 (desktop card, mobile column, users panel, pre-start countdown, feed, hammer band, terms dialog, "Mensaje" alert, "Saldo insuficiente" dialog, result modal, ≤ 4 px); deviations are reported as fix tasks in the owning `features/live-auction/components/*.tsx` file.
  Owner — pending manual validation (2026-11-03)
- [ ] T118 OWNER Manual QA smoke with the owner's session per quickstart §3: enter from the online detail's "Ingresar a subasta en vivo"; watch the countdown end; **the owner bids by hand** on QA (terms dialog on the first press of the day unless a pre-offer exists; lock and release; error tooltip if rejected); watch the hammer steps and the close; on 1st place send a comment and check it in the QA backoffice; device clock in Lima, Tokyo and New York (SC-005).
  Owner — pending manual validation (2026-11-03)
- [X] T119 Docs: tick `specs/030-subasta-en-vivo/checklists/requirements.md`, update checkboxes here, note in `research.md` R15-result any value changed after implementation.

---

## Open items (post-gate, not blocking the MVP)

- [ ] T120 OWNER Second-account captures still open after T029 (C2 sanctioned answer, C3 no balance, C7 other bidders, C9 no-balance text, C11 other places), only if the owner provides a second account: record them in `capture/C{n}.md`, replace the matching `// code-derived, not observed` entries in `features/live-auction/__tests__/fixtures/live-frames.ts` and re-run the reducer, offer and result suites.
  Owner — pending manual validation (2026-11-03)

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (T001–T003)** → **Foundational (T004–T026)** → everything else.
- **Gate LQ13 (T027–T032)** needs T024 (live-channel handler on the owner's local app) and the owner; docs + test data only.
- **US1**: S05 needs S02 + S04; S10 and S11 need S01 only; S06 T062–T063 need S01 (merge after T064); S07 needs the gate + S06; S08 needs S07 + S05; S12 needs S08, S09, S10, S11.
- **US2 (T084–T085)** belongs to S12 (needs S07, S11).
- **US3 (S13)**: T086, T087, T089, T090 need S01; T088, T091–T093 need S12.
- **US4 (S14)**: T094–T099 need S03 + S05; T100–T101 need S13. **S15** (conditional) needs S14 and the C12 decision.
- **US5 (S09)**: needs S05 (root, api helpers) + S02 (`AlertDialog` backdrop); merges before S08.
- **Polish (S16)** after S14 (and S15 when enabled). T120 after the gate and a second account.

### Within each story

RED before GREEN, always; a GREEN task starts only when its RED test fails for the right reason. Pure helpers → reducer/store → hooks → presentational components → container wiring → live e2e.

### G1-gated task IDs

T064–T085, T088, T091, T092, T093, T100, T101, T107–T112, T114.

---

## PR slices and parallel execution plan

Every slice is a branch off `030-subasta-en-vivo` in its own worktree
`../plp-fend-worktrees/<slice>` (each worktree with its own `.codegraph/`
index and `npm ci`; never `/tmp`), created only when the slices it depends on
are merged into `030-subasta-en-vivo`; each PR targets `030-subasta-en-vivo`,
stays ≤ ~400 changed lines (assets and captured data excluded) and is green
on its own (lint, types, unit, coverage of its files). Merge order is the
chain below; parallel slices rebase on the integration branch before merge.

```bash
git worktree add ../plp-fend-worktrees/030-s02-auctions-shared -b 030-s02-auctions-shared 030-subasta-en-vivo
```

| Slice | Branch | Tasks | ~Lines | Gate | Depends on (merged) |
| --- | --- | --- | --- | --- | --- |
| S01 | `030-s01-foundation` | T001–T009 | 350 | — | — |
| S02 | `030-s02-auctions-shared` | T010–T015 | 220 | — | S01 |
| S03 | `030-s03-result-shared` | T016–T019 | 330 | — | S02 (`features/auctions/index.ts`) |
| S04 | `030-s04-live-handlers` | T020–T026 | 400 | — | S01 |
| G1 | `030-g1-contract-capture` | T027–T032 | docs + ~150 data | **gate** (OWNER) | S04 (running locally) |
| S05 | `030-s05-entry` | T033–T042 | 400 | — | S02, S04 |
| S06 | `030-s06-frame-parser` | T062–T064 | 250 | merge after G1 | S01 (+G1 for T064) |
| S07 | `030-s07-live-reducer` | T065–T070 | 400 | ⛔G1 | S06, G1 |
| S08 | `030-s08-live-channel` | T071–T078 | 400 | ⛔G1 | S07, S05 |
| S09 | `030-s09-balance` | T102–T106 | 300 | — | S05, S02 |
| S10 | `030-s10-room-layout` | T043–T054 | 400 | — | S01 |
| S11 | `030-s11-feed-clock` | T055–T061 | 380 | — | S01 |
| S12 | `030-s12-room-wiring` | T079–T085 | 380 | ⛔G1 | S08, S09, S10, S11 |
| S13 | `030-s13-bid` | T086–T093 | 400 | ⛔G1 (hook, wiring) | S12 |
| S14 | `030-s14-result-comment` | T094–T101 | 380 | ⛔G1 (wiring); C13 decision | S13, S03 |
| S15 | `030-s15-close-fallback` | T107–T110 | 250 | ⛔G1, **only if C12 = not resent** | S14 |
| S16 | `030-s16-polish` | T111–T120 | 250 | partly ⛔G1 | S14 (S15 if enabled) |

**Merge chain**: S01 → S02 → S04 → S10 → S11 → S03 → S05 → S09 → (G1) →
S06 → S07 → S08 → S12 → S13 → S14 → S15 (if enabled) → S16 (G1 docs merge as
soon as signed off).

### Waves that can run concurrently (disjoint files)

| Wave | Starts when merged | Concurrent slices (worktrees) |
| --- | --- | --- |
| W0 | — | S01 alone (frozen `constants.ts`/`types.ts`, `vitest.config.ts`, shared helpers, 029 `lib/sound.ts` re-export) |
| W1 | S01 | S02 ∥ S04 ∥ S10 ∥ S11 ∥ S06 (T062–T063 only) |
| W2 | S02, S04 | S03 ∥ S05 ∥ G1 (owner, once T024 runs locally) |
| W3 | S05 | S09 (also S14 T094–T099 once S03 is merged) |
| W4 | G1 signed off | S06 T064 → S07 |
| W5 | S07, S05 | S08 |
| W6 | S08, S09, S10, S11 | S12 → S13 → S14 → S15 (sequential: `live-auction-room.tsx`, `desktop-layout.tsx`, `mobile-layout.tsx`) |
| W7 | S14 (S15) | S16 |

### Shared core — always sequential (never edited by two open worktrees)

- `features/live-auction/constants.ts`, `types.ts` — written in S01; a later change (after R15-result) goes only through S07 (`types.ts`, T068) and is rebased before any other slice touches them.
- `features/live-auction/components/live-auction-room.tsx` (root) — S05 → S09 → S12 → S13 → S14 → S15 → S16.
- `features/live-auction/components/{desktop,mobile}-layout.tsx` — S10 → S12 → S13.
- `features/live-auction/realtime/*`, `store/*` — S06 → S07 → S08.
- `features/live-auction/hooks/use-live-channel.ts` — S08 → S15.
- `features/live-auction/server/live-reads.ts`, `server.ts`, `api/live-api.ts` — S04 → S05 → S15.
- `features/live-auction/index.ts` — S01 → S05.
- `features/auctions/index.ts` — S02 → S03.
- `features/multiple-auction-room/**` (wrappers only) — S01 (`lib/sound.ts`) → S03 (`result-modal.tsx`, `lib/result-view.ts`, `types.ts`).
- `e2e/en-vivo-live.spec.ts` — S05 → S12 → S13 → S14 → S16.
- `vitest.config.ts` — S01 only.

---

## Parallel examples

```bash
# W1 (after S01): five worktrees
Task: "T010 RED considerReservationPrice"          # S02
Task: "T020 RED live-channel route"                 # S04
Task: "T043 RED icons"                              # S10
Task: "T056 RED pre-start countdown"                # S11
Task: "T062 RED parseLiveFrame (code-derived)"      # S06
# Inside S10: T043, T045–T049 RED together, then T050–T052 GREEN together, then T053, T054
# Inside S07 (after G1): T065–T067 RED together, then T068, then T069 ∥ T070
```

---

## Implementation Strategy

### MVP first (User Story 1)

1. Setup + Foundational (S01–S04).
2. In parallel: entry (S05), layout (S10), feed/clock components (S11), balance (S09) and Gate LQ13 with the owner.
3. After the gate: S06 (T064) → S07 → S08 → S12.
4. **STOP and VALIDATE**: unit suites + live E1–E5, E9.

### Incremental delivery

US1 (MVP) → US2 hammer clock (S12 T084–T085) → US3 offer (S13) → US4
close/result (S14, S15 if enabled) → Polish (S16). US5 (S09) ships with the
MVP because the channel opens only after the balance check. Each story ships
behind a green slice; the gate delays only the realtime chain.

### If the gate is not available

S01–S05, S09–S11, S06 T062–T063, S13 T086/T087/T089/T090 and S14 T094–T099
proceed; the realtime chain (S07, S08, S12–S15 wiring) stays blocked; report
to the owner.

---

## Notes

- Opt-in live e2e never runs in CI and never against production; it never
  bids (`forbidBids`), never accepts the terms dialog and never sends a
  comment. SC-009 impact is recorded in plan.md Complexity Tracking.
- The exported `storageState` contains the QA session token: outside the
  repo or under the git-ignored `e2e/.auth/`; never committed or shared.
- Captured frames are unit-test data only (never app code, never served).
- Commit per task; stop at any checkpoint to validate.
