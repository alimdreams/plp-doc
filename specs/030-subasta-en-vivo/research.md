# Research: Subasta en vivo (single live-auction room)

Decisions for `plan.md`. Each: **Decision**, **Rationale**, **Alternatives**.
Source map: [`../_source-maps/live-auction.md`](../_source-maps/live-auction.md)
("map §n", "LV1–LV26", "LQ1–LQ20"). Spec clarifications: Sessions
2026-11-03. Reference feature: `specs/029-sala-subasta-multiple` ("029 Rn").

## Sources read

- Angular `feature/live` HEAD `9cffef03` through the source map (map §0–§13).
- Next.js 16.3.6 docs in `node_modules/next/dist/docs/01-app` (`AGENTS.md`):
  - `01-getting-started/15-route-handlers.md` (GET handlers are not cached by
    default; `POST` never cached; `dynamic` config);
  - `03-api-reference/03-file-conventions/route-groups.md` (groups never
    change the URL), `dynamic-routes.md` (`params` is a `Promise`);
  - `03-api-reference/04-functions/redirect.md` (call **outside** `try`;
    `replace` outside Server Actions), `not-found.md`,
    `generate-metadata.md` (`robots`), `use-router.md` (`push`, `refresh`);
  - `02-guides/authentication.md` (the page's own session check is the
    authoritative one; Proxy is optimistic only).
- plp-fend code (CodeGraph, HEAD `86d1a0c`): `core/realtime/reconnecting-socket.ts`;
  `features/multiple-auction-room/{store/room-store.ts, realtime/room-reducer.ts,
  realtime/room-timers.ts, realtime/room-channel.ts, hooks/use-room-channel.ts,
  hooks/use-is-desktop.ts, components/result-modal.tsx, lib/result-view.ts,
  lib/sound.ts, components/connection-notice.tsx}`;
  `app/(standalone)/sala-subasta-multiple/[slug]/page.tsx`;
  `app/api/auctions/online/[uid]/channel/route.ts`;
  `app/api/auctions/multiple-rooms/[slug]/allowed/route.ts`;
  `app/api/auth/expired/route.ts`; `core/auth/api.ts` (`fetchAccountStanding`);
  `features/auctions/{writes.ts, client.ts, mappers.ts, detail-mappers.ts,
  constants.ts, kinds.ts, server.ts, index.ts, lib/terms-acceptance.ts,
  lib/lima-time.ts, lib/money.ts, hooks/use-viewer.ts,
  realtime/preoffer-channel.ts, components/dialogs/alert-dialog.tsx,
  components/terms/company-terms-dialog.tsx}`;
  `shared/hooks/use-second-ticker.ts`; `core/__tests__/local-api.ts`;
  `vitest.config.ts`.
- Constitution 2.1.0 (Principle V amended for this feature, Decision Log #11).
- Legacy assets (checksums compared, R17).

## R1 — Route and shell

**Decision**: `app/(standalone)/en-vivo/[uid]/page.tsx`, a dynamic Server
Component in the existing chrome-less `(standalone)` group (no header, footer
or WhatsApp widget; same as 029 R1). No `app/(standalone)/en-vivo/page.tsx`:
`/en-vivo` and `/en-vivo/x/y` fall to the site's not-found page (FR-002). A
`uid` failing `AUCTION_UID_PATTERN` → `notFound()` before any read.
Metadata: `title: {absolute: "Subasta en vivo | Pasa La Posta"}`,
`description: "Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc."`,
`robots: {index: false, follow: false}` (FR-003, LQ15).

**Rationale**: the group already hosts the 029 room; route groups only
partition (route-groups.md). `liveAuctionPath(uid)` and the online detail's
eligible footer already link here (map §1.2).

**Alternatives**: a new `(room)` group (duplicate purpose); a second root
layout (full reload between layouts).

## R2 — Entry rules and where each runs (FR-001, FR-019, constitution 2.1.0 V)

**Decision**: split by where the data lives, in the amended order:

1. **Server (page)**: `await params`; uid pattern → `notFound()`;
   `readSession()`; no session → `redirect(loginHref("/en-vivo/{uid}"))`
   (no room data read). Then `fetchAccountStanding(session.token)`:
   `unauthorized` → `redirect("/api/auth/expired?returnUrl=/en-vivo/{uid}")`
   (a page cannot delete cookies; 021 R2 precedent); `sanctioned` →
   `redirect(auctionDetailUrl("auctions", uid))` (`/subastas/{uid}`, no
   channel); a failed standing read admits the visitor (the channel handler
   re-checks the standing through `fetchChannelToken` and refuses a
   sanctioned account, so no channel opens either way). Then
   `fetchAuctionDetail(uid)` (Data Cache 60 s, public): `not-found` →
   `notFound()`; a thrown failure → the visible load-error state (R3).
   Every `redirect()`/`notFound()` is called outside `try`.
2. **Client, before the channel** (`useLiveBalance`): `GET
   /api/auctions/online/[uid]/allowed` (new, R4). `ok` + `hasBalance` →
   channel enabled; `ok` without balance, 502, network failure → "Saldo
   insuficiente" (fail closed); `guest` → `useSessionExpired()`.
3. **Client, at press time** (`useLiveOffer`, R12): pre-offer
   (`useViewer(uid).viewer.hasPreoffer`) or today's `online` terms record,
   else the terms dialog.

**Rationale**: the session and standing are server data (httpOnly cookie,
Bearer server-side); the terms record is browser-only by design (028 R4,
cross-app contract). The balance is read on the client so the page renders
from the ISR detail without a per-request Bearer read for the room body and
so the 60 s re-check (R13) can reuse the same query. `proxy.ts` is untouched
(constitution VI scopes its matcher; docs: Proxy is optimistic only).

**Alternatives**: standing through the client `useViewer` only (a sanctioned
visitor would see the room before being bounced, and the redirect would be
client-side); balance on the server (re-check at 60 s would need a client
read anyway; one more Bearer call per render).

## R3 — Initial data and load failure (FR-004, constitution III, IV)

**Decision**: the page reads the public detail on the server
(`fetchAuctionDetail`, ISR Data Cache 60 s, as the online detail page) and
passes a trimmed `LiveAuction` (data-model §1) to the client root; nothing
else is server-rendered. The page models `LiveLoad = {status:"success";
auction} | {status:"error"}`; `error` renders `LiveLoadError` (the room
mask's place, message "No pudimos cargar la subasta." from
`AUCTION_COPY.detail.error` + "Reintentar" → `router.refresh()`), never an
endless mask (LV7 fixed).

**Rationale**: constitution III ("en-vivo": initial data on the server,
hydrated by WebSocket); the detail is public, so the RSC payload carries
nothing per user (`hasPreoffer` comes from the viewer route, map §2.3).
`AUCTION_COPY.detail.error` is the site's existing copy for the same failure
(017), so no new wording.

**Alternatives**: client read of the detail (violates III, adds a spinner);
throwing to an `error.tsx` (loses the room shell and the "Reintentar"
placement of FR-004).

## R4 — Server layer (map §2.2, FR-027)

**Decision**: three new Route Handlers under the existing
`app/api/auctions/online/[uid]/` segment (Next rejects two names for one
dynamic path, so the segment stays `uid`):

| Handler | Upstream | Notes |
| --- | --- | --- |
| `GET …/live-channel` | L1 detail (Data Cache) → numeric `id`; L2 `GET /products/{uid}/token/` via `fetchChannelToken` (standing first) | `{mode:"live", url:"{SOCKET}/live/{id}/?token=…"}`; fresh token per call |
| `GET …/allowed` | L4 `GET /products/{uid}/allowed/` (Bearer) | `{status:"ok", hasBalance}` (only `has_balance === true`) |
| `POST …/comment` | L5 `POST /comment/` `{message}` (Bearer) | body validated (trimmed, 1–500 chars); `{ok:true}` |

Server reads live in `features/live-auction/server/live-reads.ts`
(`fetchLiveChannel`, `fetchLiveAllowed`, `postLiveComment`), exported only
from `features/live-auction/server.ts`; Bearer through the same
`callWithSession` pattern as `features/auctions/writes.ts` (401/403 →
`clearSession()` → guest). All three: `dynamic = "force-dynamic"`,
`Cache-Control: private, no-store`, `UPSTREAM_TIMEOUT_MS`.

A fourth handler `GET …/live-status` is **conditional** (R7): built only if
gate C12 shows the close is not resent after a reconnection.

**Rationale**: same shape as the pre-offer `channel` handler (015) and the
029 handlers; the browser never sees the session token or talks to the API
for session-bound calls (FR-027). The comment route is placed under the
auction segment to validate the uid and keep the per-auction surface
together even though L5 carries no id (LV13 reproduced).

**Alternatives**: extend the pre-offer `channel` handler with `?mode=live`
(one handler with two socket paths; the client would choose the path);
call `POST /comment/` from a Server Action (the project keeps writes the
client triggers in Route Handlers + `useMutation`, 015–029).

## R5 — Per-visitor data (pre-offer, standing)

**Decision**: reuse `useViewer(uid)` (`viewerQueryKey(uid)` →
`/api/auctions/online/[uid]/viewer`, `{hasPreoffer, standing}`) unchanged.
While the viewer is loading or failed, `hasPreoffer` counts as `false` (the
terms check then applies: the safe side of LV20).

**Rationale**: the per-user `warranty` must not come from the ISR detail
(public, cached without Bearer, map §2.3); the viewer route already exists
and is cached in TanStack Query.

## R6 — Live channel and reconnection (FR-006–FR-008, LQ3)

**Decision**: `createLiveChannel` (copy of the 029 `createRoomChannel`
shape): `ReconnectingSocket` with **wrapper defaults** (6 attempts, 1→8 s
backoff, 500 ms jitter, online/offline aware) and `getUrl` = a fresh
credential per attempt through TanStack Query `fetchQuery`
(`["auctions","online",uid,"live-channel"]`, `staleTime: 0`, `retry:
false`; the socket owns retries). Credential answers: 403
`unauthenticated` → `null` + `onUnauthorized` (login); 403 `sanctioned` →
`null` + `onRefused` (the room shows `failed`, spec edge case "sanction
applied after entry"); 404/502/network → a thrown error = one failed
attempt. `useLiveChannel` maps `SocketStatus` to `LiveConnection`
("Reconectando…" / "No pudimos conectar con la subasta." + "Reintentar",
copy from `AUCTION_COPY.channel`/`AUCTION_COPY.retry`). On `bid.close` the
hook disposes the socket (Angular `liveService.close()`). Unmount disposes.
After a reconnection **nothing is re-read** (FR-008): the feed is kept and
ranking/counters/next amount refresh from the server's next frames.

**Rationale**: the 029 policy chosen by the owner (Session 2026-11-03);
one transport, one credential rule for every room.

**Alternatives**: Angular's 5 s forever with the same token and "3 errors →
`/`" (LV11, rejected by the spec).

## R7 — Close missed while disconnected (FR-008, Session 2026-11-03)

**Decision**: primary path — the server is expected to resend `bid.close`
(or its state frames) on the new connection; the reducer handles a
`bid.close` arriving at any time (also right after a reconnection). Gate
**C12** checks it (DevTools offline before the close, back online after).
**Fallback (conditional, slice S15)**, only if C12 shows no resend: after
every `open` that follows a drop, `useLiveChannel` reads `GET
/api/auctions/online/[uid]/live-status` (Bearer `GET /products/{uid}/`,
`no-store`, mapped to `{closed: boolean}` from the status field C12
identifies — candidates `auction_state` / `winner`) and, when closed,
dispatches `auctionFinished`: the socket is disposed and the room shows the
"Subasta finalizada" state. The read never reloads room data (only one
boolean).

**Rationale**: the owner's decision; the per-visitor result exists only in
the close frame, so the fallback cannot show the result modal.

**Alternatives**: always re-read (an extra Bearer call per reconnection when
the server already resends); reuse the ISR detail (60 s stale).

## R8 — Time limits (FR-004, FR-016, FR-022)

**Decision**:
- `FIRST_MESSAGE_TIMEOUT_MS = 10_000`, armed at the start of **each**
  connect attempt (the wrapper has no open timeout), cleared by the first
  frame of that connection; expiry → socket disposed, `failed` (029 R7;
  verified against C5/C6 time to first frame).
- `OFFER_TIMEOUT_MS = 15_000` pending-offer timeout, silent release (029 R8,
  015 `PREOFFER_TIMEOUT_MS`; re-checked against C8 ack latency).
- `COMMENT_ERROR_TOAST_MS = 10_000`: "Error al procesar datos" as a `sonner`
  error toast at the top (`position: "top-center"`) for 10 s. Angular's
  snackbar lasted 100 s with an action labelled "Error"; 10 s keeps the
  message readable without covering the top for minutes, and the modal stays
  open so the visitor can retry (FR-022; constitution I: sonner).

**Rationale**: planning values named by the spec; 029 precedents.

## R9 — Room state: Zustand store + pure reducer + keyed timers (FR-023)

**Decision** (owner-approved improvement, map §10):
- `realtime/live-frame.ts`: `parseLiveFrame(text) → LiveFrame | null`
  (envelope `{type, message}`; never throws; unknown/ignored types and
  wrong payloads → `null`, FR-007).
- `realtime/live-reducer.ts`: pure `liveReducer(state, event) → {state,
  effects}`; effects: `schedule`/`cancel` (keyed timers), `sound` (src) and
  `scrollFeed` (data-model §6–§7).
- `realtime/live-timers.ts`: keyed scheduler (copy of 029 `room-timers.ts`)
  with keys `clock`, `step`, `bidError`, `offer`; `applyEffects` runs timer
  effects and hands `sound`/`scrollFeed` to the store's sink.
- `store/live-store.ts`: `createLiveStore({sink?})` → vanilla
  `createStore<LiveStore>()` **per mount** (`LiveStoreProvider` with
  `useState(createLiveStore)`, `dispose` on unmount, optional injected store
  for tests), `useLiveStoreApi()`, `useLive(selector)` on `useStore`;
  `subscribeScroll(listener)` for the feed. No `persist` (nothing survives a
  reload; the terms record keeps its own `localStorage` format).
- Server data stays in TanStack Query (detail via props, viewer, allowed,
  credential, comment mutation) and is never copied into the store; the
  store only holds `balanceBlocked` derived from the allowed answer.

**Resume after stop (FR-013 interpretation)**: `bid.stop` sets `stopped`
(mask + blocked button, reproduced) and halts the clock. A later `bid.new`
proves bidding resumed: it clears `stopped` and restarts the clock. A later
`bid.time` restarts the clock but does **not** lift the mask (the server may
keep sending clock frames while it processes). Gate C11 records whether any
frame follows `bid.stop`; if the server never resumes, the rule is inert.

**Rationale**: 029 R9 (fixes the module-singleton leak); a pure reducer makes
every timing rule testable with fake timers and fixtures; per-slice
selectors keep a counter frame from re-rendering the feed.

**Alternatives**: `useReducer` in the root (whole tree re-renders per
frame); module-level `create()` store (029 MR15 leak).

## R10 — Hammer clock and progress bar without progressbar.js (FR-012, FR-013, LQ4, LQ18)

**Decision**: the clock is the store's `clock: {running, t}` advanced by a
self-re-arming 1 s `clockTick` timer; `t` thresholds 5/7/10/13 (map §4.2):
`t === 7` → step 1 ("a la 1...", visible, amount = last bid amount in the
feed else 0, `stepCleared` in 2 s, re-armed every 2 s while step 1 stays,
LV17 reproduced, each clear emits `scrollFeed`); `t === 10` → step 2
(cleared after 2 s); `t === 13` → step 3 (`scrollFeed`, never cleared).
`bid.new` resets `t = 0`, clears the step and re-arms the tick (phase aligned
to the offer). `bid.time N` → `t = N > 14 ? 0 : N`, step cleared, clock
running when started (fixes LV3/LV4: no throw, no frozen bar). The bar is a
**derived** value `barProgress(t) = t ≤ 5 ? 0 : min(1, (t − 5) / 9)`
rendered as a CSS width with `transition: width 1s linear` (none when the
value drops), lime `#e1fe2f` on `#808080`, 60 px desktop / 40 px mobile.

**Rationale**: no third-party library (constitution VI audit avoided);
one source of truth survives the 992 px switch (LV9); ±250 ms (SC-002) holds
because each tick lands on whole seconds from the offer and the CSS
transition interpolates linearly between them.

**Alternatives**: progressbar.js (CommonJS, needs a Turbopack audit, LV3
root cause); `requestAnimationFrame` (more code, same visible result).

## R11 — Layout, breakpoint and scrolling (FR-005, LQ7, LQ18)

**Decision**: one client tree; the parts that differ by layout (ranking
column vs users panel, counters under the button vs over the header image,
bar height) switch on `useMediaQuery("(min-width: 992px)")`, a new shared
`useSyncExternalStore` hook (`shared/hooks/use-media-query.ts`, server
snapshot `false`). Every value lives in the store, so re-mounting a layout
subtree loses nothing (LV9 fixed). Mobile height is `h-dvh` (follows the
viewport, LQ7). Scrolling is native (`overflow-y: auto`, `scrollTo({top:
scrollHeight, behavior: "smooth"})` on `scrollFeed`); no perfect-scrollbar.
The mask covers the room until the first frame, so the server snapshot's
mobile-first paint is never visible as a layout jump.

**Rationale**: rendering both trees with CSS only would duplicate the feed
(two scroll containers, double announcements); a media hook keeps one tree.
029's `use-is-desktop.ts` is 768 px and feature-local; the shared hook is
generic and leaves 029 untouched.

**Alternatives**: two CSS-hidden trees (duplicate DOM and live regions);
Angular's JS switch with separate state (LV9).

## R12 — Bidding, terms of the day, lock (FR-015–FR-018, LV5, LV6, LV20)

**Decision**: `useLiveOffer` (pattern of 029 `use-offer.ts`):
- press acts only when `started && !stopped && request === "idle" &&
  nextAmount !== null && connection.kind === "open" && termsDialog ===
  "closed" && result === null` (else no-op, no lock, LV5/LV6 fixed);
- terms: `hasPreoffer || hasAcceptedToday(slug, now, "online")` → send;
  else when `!slug || (!pdfUrl && visibleText(termsHtml) === "")` → the
  375 px "Mensaje" alert "No se pudieron cargar los términos y condiciones."
  (not dismissible by outside press); else `CompanyTermsDialog` (`mode:
  "accept"`, title "Términos y condiciones"); accept →
  `recordAcceptance(slug, now, "online")` then, if still `idle` and not
  stopped, send the **latest** `nextAmount` read from the store (LV20
  reproduced); close → nothing;
- send: `send({type: "bid.create", message: amount, terms: true})` (the
  channel's `send` returns `false` unless open); `true` → `offerSent` (lock +
  15 s timeout); no sound on press (map §5.4);
- release: any `bid.new`, `bid.error`, a non-`open` connection, the timeout.
- `terms-acceptance.ts` gains a `family: "multiple" | "online"` parameter
  (default `"multiple"`: 028/029 callers unchanged); key
  `pasalaposta-storage.{family}.{slug}`, value the JSON Lima date, byte for
  byte (SC-007, LQ10).

**Rationale**: Angular parity for the press and the terms skip; the lock
fixes are the 029 decisions named by the spec.

**Alternatives**: a 029-style duplicate-amount guard (not in the spec's
press rules; `bid.new` here is a broadcast feed event, so the guard would
add a hidden rule).

## R13 — Balance dialog and the 60 s re-check (FR-019, LQ2, LQ19)

**Decision**: `useLiveBalance(uid)`: TanStack Query
`["auctions","online",uid,"allowed"]`, `retry: false`, `gcTime: 0`,
`staleTime: 0`. The result dispatches `balanceChecked(hasBalance)`; the
channel is enabled only after `hasBalance === true`. Without balance the
`BalanceDialog` opens (AlertDialog width 500, `dismissible={false}`, new
`backdrop="blur"` variant = `rgba(0,0,0,.25)` + `backdrop-filter:
blur(25px)`, title "Saldo insuficiente", description with the underlined
`next/link` "Admin / Recargar Saldo" → `/admin/recargar-saldo`, only
"Aceptar"). A 60 s timer started when the dialog opens calls `refetch()`:
`ok` + `hasBalance` → `balanceChecked(true)` (dialog closes, channel opens);
anything else → `router.push("/")`. "Aceptar" → `router.push("/")` at once
(no re-check). The timer is cleared on unmount.

**Rationale**: Session 2026-11-03 decision; the live copy and 500 px blurred
layout differ from the 015 `NoCreditDialog` (LQ19, not unified).

## R14 — Result modal reuse and the comment (FR-020–FR-022, LQ8, LQ20)

**Decision**: extract the 029 result view into `features/auctions`:
`lib/result-view.ts` (`resultView(result, variant)`), and
`components/result/result-modal.tsx` (`ResultModal({open, result, variant,
onClose, footer?})`), exported from `@features/auctions` with
`AuctionResult = {place, amount, hasReserve}`, `RESULT_COPY` and
`RESULT_ASSETS` (same public paths
`/images/multiple-auction-room/result/*`). Variant `"live"` changes only the
first-place-without-reserve heading to "Enhorabuena eres el mejor postor, tu
oferta ha sido enviada a consulta" (LV16). The 029 files
`components/result-modal.tsx` and `lib/result-view.ts` become thin wrappers
with `variant="multiple"` (their tests stay green untouched); 029's
`LotResult` becomes an alias of `AuctionResult`.
Live result: `LiveResultModal` renders `ResultModal variant="live"` with
`onClose = router.push("/")` (LV12) and, for place 1, the `CommentForm`
footer: React Hook Form + Zod (`z.string().trim().min(1).max(500)`),
textarea "Comentario" / placeholder "Deja tu comentario" / 3 rows /
`maxLength 500`, "Enviar" disabled while invalid or pending; `useMutation`
→ `POST /api/auctions/online/[uid]/comment`; pending → white 80 % mask with
spinner; success → after 100 ms `router.push("/")`; failure → R8 toast,
modal stays; 401 → `useSessionExpired()`.

**Rationale**: one parameterized view, not a copy (LQ20); constitution I
(RHF + Zod for forms, TanStack for mutations, sonner for notifications).

**Alternatives**: import the 029 component across features (breaks the
feature boundary, constitution II); duplicate the modal (LQ20 rejected).

## R15 — GATE LQ13: real live-channel contract capture

**Decision**: before any realtime task, capture the real `/ws/live/{id}/`
contract on QA with the owner's **single logged-in session** (local app
`http://localhost:3000` wired to the QA backend, 029 Decision 2026-11-02) and
a QA online auction going live during the session. Protocol and items C1–C14
in [contracts/contract-capture.md](./contracts/contract-capture.md);
evidence in [capture/README.md](./capture/README.md). **Bids are placed only
by the owner, by hand** (Angular QA front or, later, the plp-fend room);
no agent, script or test ever sends `bid.create` (029 T029: the automated bid
was blocked, and the owner's rule for 030). Exit: R15-result appended here,
contracts/data-model updated, fixtures derived, owner sign-off.

**Questions the gate answers**: frame envelope; `bid.time` meaning (idle
seconds since the last offer?) and cadence; `bid.new` payload and reach;
frames after an own bid and ack latency; `bid.error` texts; `bid.message`
text; `bid.stop`/`bid.close` payloads and order, whether frames follow a
stop, whether visitors who never bid get a close; closed and not-started
auctions on connect; close/state resent after a reconnection (C12, R7);
guest token answer; bad-token close code; whether `POST /comment/` links the
user and the auction (C13); idle keep-alive.

## R16 — Tests (constitution VII, commit 506588b)

**Decision**: strict TDD per task (RED fails for the right reason before
GREEN). No mocks of `fetch`, `core/http-client` or the data layer:
- Route Handlers against `startLocalApi` (`core/__tests__/local-api.ts`)
  with the cookie jar (029 precedent);
- client helpers (`api/live-api.ts`) and hooks against a `startLocalApi`
  server through `LiveApiContext.apiBase`;
- the socket only through `ReconnectingSocket`'s `WebSocketImpl` seam
  (`LiveSocketContext`, a local `FakeWebSocket` test double);
- reducer/timers with `vi.useFakeTimers()` and fixtures derived from the
  gate (`__tests__/fixtures/live-frames.ts`; before the gate only the parser
  may use code-derived frames marked `// code-derived, re-verify after G1`);
- Lima-time logic (`lib/countdown.ts`) also in the `tz-lima`, `tz-tokyo`,
  `tz-new-york` projects;
- `useViewer` is exercised through its real route against `startLocalApi`
  where a test needs `hasPreoffer`; `localStorage` is jsdom's real one.
E2E: opt-in **live** Playwright spec `e2e/en-vivo-live.spec.ts` (pattern of
`e2e/sala-subasta-multiple-live.spec.ts`), developer's exported
`storageState`, QA host guard, skipped in CI, never production; it **fails
the test if any `bid.create` frame is sent** (bids are owner-manual).

## R17 — Assets and sounds (map §8, LQ12)

**Decision** (checksums against `pasalaposta-frontend/src/assets`):
- reuse `public/audio/otros-lances.mp3` (= `OTROS LANCES.mp3`, sha1
  `96f7e7de…`), `public/audio/se-levanta-precio-de-reserva.mp3` (sha1
  `104433fb…`), `public/images/avatars/6.png`, result images under
  `public/images/multiple-auction-room/result/`;
- copy **`INICIO-AUCTION.mp3` → `public/audio/inicio-auction.mp3`** (sha1
  `45d0171b…`; the existing `start-auction-live.mp3` is a different file,
  sha1 `cdec56d8…`, used by the 015 detail countdown);
- copy **`images/rec.png` → `public/images/live-auction/rec.png`** (4.8 kB);
- inline SVG paths (clock, gavel, hammer, group, close, mail) from
  `lv/index.component.html` in `components/icons.tsx`.
`playSound` is promoted to `shared/lib/play-sound.ts` (blocked playback
swallowed, LV14); 029's `lib/sound.ts` re-exports it.

## R18 — Wake lock and accessibility (FR-025, FR-028, LQ16, LQ17)

**Decision**: `useWakeLock()` requests `navigator.wakeLock.request("screen")`
on mount, again on `visibilitychange` → visible, releases on unmount;
unsupported or rejected → ignored (no dependency, nosleep.js avoided).
Accessibility without visual change: real `<button>`s for the users button,
panel close, bid button and modal close; the users panel is a Base UI
`Dialog` (focus trap, Esc, focus return) with the 0.35 s slide; one polite
live region (`LiveAnnouncer`) announces next-amount changes, new offers,
step messages and offer errors, never clock ticks or countdown seconds; the
bid error tooltip keeps Angular's look.

## Unknowns closed

| Spec item | Resolution |
| --- | --- |
| First-message time limit | 10 s (R8) |
| Pending-offer timeout | 15 s (R8) |
| Comment-error display | sonner toast, top-center, 10 s (R8) |
| Store shape and side effects | R9, data-model §5–§7 |
| Bar without a library | R10 |
| 992 px switch, one state | R11 |
| Balance 60 s re-check | R13 |
| Result view reuse | R14 |
| Close missed while disconnected | R7 (gate C12 decides the fallback) |
| Comment linking | gate C13 (owner-manual) |
| Real frame shapes | gate LQ13 (R15) |
