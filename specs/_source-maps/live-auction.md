# Source map — legacy Angular "live auction" room (`/en-vivo/{uid}`)

Feeds the next spec folder (proposed `specs/030-subasta-en-vivo`). Cite it as
"map §n". Defects and oddities are numbered **LV1–LV26** (§11). Open
questions for `/speckit-clarify` are **LQ1–LQ20** (§12). The proposed Zustand
store (owner decision, not a parity item) is §10.

> Legacy repo: `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend`.
> Paths below are relative to `src/`. Module root
> `app/main/modules/front/live/` is abbreviated **`lv/`**.
> Path aliases: `@app/*` = `src/app/main/core/*`, `@core/*` = `src/@core/*`.
> Written 2026-11-02.

---

## 0. Baseline, method and TL;DR

### 0.1 Baseline

- Same Angular HEAD as the 029 map: branch `feature/live`, `9cffef03`, clean.
- Module files (11, 2 739 lines): `index.module.ts` (56), `index.service.ts`
  (92), `index.component.{ts,html,scss}` (591 / 543 / 1022),
  `components/countdown/*` (80 / 25 / 35), `components/modal/*` (76 / 113 / 106).
- Commits touching `lv/` after 2024: `d4ef5a90` (2026-09-11, balance check),
  `7feedca3` (shared `WebSocketService`), `457f6f15`, `91a73d8d` (balance
  logic), `23dd153e` (bid validation removed), `87c90a7b` (2026-10-06, "Add
  terms live": per-bid terms modal), `2f3e993a` (2026-10-07, terms PDF).
- No production probe was made: every socket payload below comes **from
  code only** (LV-gate, LQ13).
- plp-fend reference: HEAD `86d1a0c` (029 merged). CodeGraph index used for
  every plp-fend claim.

### 0.2 TL;DR

- One route: **`/en-vivo/:id`**, where `:id` is the **auction `uid`** of an
  **online (single) auction** (`/products/{uid}/`). Lazy module, **no guard**,
  a no-op resolver that only stores `route.params`. No site header/footer: a
  full-viewport room (desktop: a centered 800 px card over a black 87 % veil;
  mobile < 992 px: a full-screen column).
- Only entry point: the online detail's "Ingresar a subasta en vivo" button
  (`auctions/pages/online/single/index.component.ts:423-429`). plp-fend
  already links there: `liveAuctionPath(uid)` in
  `features/auctions/constants.ts:198`, used by
  `features/auctions/components/online/preoffer-footer.tsx:51-56` (a plain
  `<a>`, today a 404).
- Data:
  1. `GET /products/{uid}/` (Bearer if logged) → the auction.
  2. `GET /products/{uid}/token/` → `{token}`.
  3. Native WebSocket `wss://api.pasalaposta.com/ws/live/{auction.id}/?token={token}`
     (numeric id in the path), wrapped by the shared `ReconnectingWebSocket`
     (5 s retry) plus a **3-error limit** that sends the browser to `/`.
  4. `GET /products/{uid}/allowed/` → `has_balance`; false → blocking
     "Saldo insuficiente" dialog, closing it sends the browser to `/`.
  5. `POST /comment/` `{message}` from the winner's result modal.
- Realtime: one socket per auction. Frames `{type, message}` (no
  `auction_id`). 11 handled types (§3.3). One client frame:
  `{type:'bid.create', message: amount, terms: true}`.
- UI: pre-start countdown "Iniciaremos la subasta en:" → live feed of bids
  ("Comenzó la subasta", "Oferta USD …", green reserve messages) + a
  **"going once / twice / thrice" hammer clock**: 5 s idle, then a lime
  progress bar fills over 9 s with "a la 1...", "a las 2...", "a las 3..."
  steps; any new bid resets it. Ranking table (Puesto / Seudónimo / Nro de
  ofertas), three counters, and one button **"Mejorar tu oferta USD {next}"**.
- Bidding: a terms-of-the-day check per company (`pasalaposta-storage.online.{companySlug}`,
  Lima date) unless the user already has a pre-offer (`auction.warranty === true`);
  a 900 px terms modal (HTML or PDF, scroll-to-accept) otherwise.
- End: `bid.stop` masks the room ("Procesando datos..."); `bid.close` opens
  the per-user result modal (same images/copy family as the multiple room,
  with one different heading) and closes the socket. Closing the modal goes
  to `/`.
- Nothing of the room exists in plp-fend. Reusable: the online detail's
  channel route pattern and token call, the viewer route (`hasPreoffer`,
  `standing`), the terms dialog with PDF, the alert/no-credit dialogs, the
  029 room's result modal, sound helper, `ReconnectingSocket`, Lima time and
  money helpers, the `(standalone)` route group, and the 029 Zustand store
  pattern (§9, §10).

---

## 1. Route, guard, shell, title/meta

### 1.1 Route

- `app/app-routing.module.ts:203-212`:
  - `path: 'en-vivo'`;
  - `data.title = 'Subasta en vivo | Pasa La Posta'`;
  - `data.description = 'Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.'`;
  - `loadChildren` → `lv/index.module.ts`.
- `lv/index.module.ts:22-30`: one child `':id'`, `component: IndexComponent`,
  `resolve: {data: LiveService}`. **No `canActivate`**. No `''` and no `'**'`
  child, so `/en-vivo` alone falls to the app wildcard.
- Resolver `lv/index.service.ts:20-30`: stores `route.params` in
  `routeParams` and resolves `Promise.all([])` (nothing).
- `:id` is used as the **uid** (`lv/index.service.ts:53-63` →
  `apiService.auction.params(id)` = `{api}/products/{id}/`). The socket path
  uses the numeric `auction.id` from that response (`lv/index.component.ts:318`).
- No query params, no fragment, no `location.go`.
- Title/meta: `app/app.component.ts:95-127` (same mechanism as the 029 map
  §1.1). No OG/canonical of its own.
- App-wide side effects on this route:
  - `app/app.component.ts:46-54`: a `/en-vivo` URL closes the "Green Auction"
    ad (`gaAdService.isOpen = false`). plp-fend has no such ad (nothing to port).
  - NoSleep wake lock enabled app-wide (`app/app.component.ts:59-79`). Not in
    plp-fend (LQ16).
  - Bearer interceptor + 403 logout (§2.1).

### 1.2 Entry

- `auctions/pages/online/single/index.component.ts:423-429` `offert()`:
  `if (user && this.startLiveAuction) router.navigate(['/en-vivo/{uid}'])`.
  `startLiveAuction` becomes true when the detail's countdown is ≤ 60 s from
  `date_hour` (`:198-201`) or reaches 0 (`:472-473`). Button copy
  "Ingresar a subasta en vivo" (`online/single/index.component.html:281, 306`).
- The multiple detail's `offert()` (`auctions/pages/multiple/single/index.component.ts:375-381`)
  also targets `/en-vivo/{uid}` but is **not bound** in its template (dead).
- plp-fend: `isStarted` flips 60 s early (`features/auctions/lib/countdown.ts:30-33`,
  `COUNTDOWN_THRESHOLD_SECONDS`); the eligible footer then renders
  `<a href="/en-vivo/{uid}">` with `copy.enterLive`. So a visitor can arrive
  up to 60 s before the start and sees the pre-start countdown (§5.2).

### 1.3 Guard (none)

There is no entry check. What happens instead:

| Visitor | Angular behaviour |
|---|---|
| Guest (no token) | `/products/{uid}/` answers (public), then `GET /products/{uid}/token/` without Bearer. A 403 triggers the global logout (`GET /auth/logout/`, `storage.clear()`, `location.href='/'` after 300 ms). A 401 or other error is an unhandled rejection: the room stays on "Procesando datos..." forever (LV1). |
| Sanctioned | Nothing in the room checks it; the token endpoint decides (unknown, LQ1). |
| No balance | Enters, socket opens, then the "Saldo insuficiente" dialog (§6.6). |
| Auction not started | Pre-start countdown (§5.2). |
| Auction already closed | Unknown: depends on what the server sends (LQ13). |
| Unknown uid | `byId` rejects, no catch → mask forever (LV7). |

### 1.4 Shell

- The template renders no `<app-toolbar>`/`<app-footer>` (LayoutModule is
  imported but unused): a standalone page. plp-fend equivalent: the
  `app/(standalone)/` route group (already hosts
  `sala-subasta-multiple/[slug]/page.tsx`).
- `:host`: `display:block; width:100%; height:100vh; overflow:hidden`
  (`lv/index.component.scss:3-7`). On mobile the host height is set once to
  `window.innerHeight px` after content init (`lv/index.component.ts:264-270`),
  never on resize.
- **Two DOM trees** chosen in JS: `<section class="live-desktop" *ngIf="isDesktop">`
  and `<section class="live-mobile" *ngIf="!isDesktop">`
  (`lv/index.component.html:3, 252`). `isDesktop` comes from
  `CustomResponsiveService.layout$` (`@core/services/responsive.service.ts:25-60`):
  **true from 992 px (lg)**. See LV9.

---

## 2. HTTP data

### 2.1 Transport and auth

- Same as the 029 map §2.1: `HttpTokenInterceptor`
  (`app/main/core/interceptors/http.token.interceptor.ts:20-45`) adds
  `Authorization: Bearer {token}` when logged in; **any 403** → logout,
  `storage.clear()` (this also wipes the terms records, LV22), redirect `/`.
- Base URLs: prod `api = https://api.pasalaposta.com/api`,
  `socket = wss://api.pasalaposta.com/ws`; QA `qa-api.pasalaposta.com`.
  plp-fend: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL`.

### 2.2 Endpoints (`app/main/core/services/api/api.service.ts`)

| # | Method + path | Auth | Caller | Request | Fields read | Errors |
|---|---|---|---|---|---|---|
| L1 | `GET /products/{uid}/` (`:138-141`) | Bearer when logged (per-user `warranty`) | `LiveService.byId` (`lv/index.service.ts:53-63`) from `ngOnInit` (`lv/index.component.ts:297-313`) | — | §2.3 | no catch: mask forever (LV7) |
| L2 | `GET /products/{uid}/token/` (`tokenAuction`, `:242-244`) | Bearer | `LiveService.token` (`:73-81`) in `_startLive` (`lv/index.component.ts:316-317`) | — | `token` | no catch (LV1) |
| L3 | `wss://…/ws/live/{auction.id}/?token={token}` (`live.params`, `:233-234`) | token in query | `LiveService.init` (`:31-45`) | — | §3 | §3.4 |
| L4 | `GET /products/{uid}/allowed/` (`live.allowed`, `:235`) | Bearer | `LiveService.getAllowed` (`:83-87`) via `getAllowed()` (`lv/index.component.ts:392-403`), called **after** the socket subscription is set up | — | `has_balance` (type `Allowed` from `multiple-auction/index.interface.ts:176-180`: `{allowed, terms_enabled?, has_balance?}`) | `.catch` → `console.error('Error validating live auction balance:', …)` only: **fail open** |
| L5 | `POST /comment/` (`comment.uri`, `:202-204`) | Bearer | `LiveService.addComment` (`:64-72`) from the result modal (`lv/components/modal/index.component.ts:46-65`) | `{message}` **only** (no auction id, LV13) | — | snackbar "Error al procesar datos" (§6.7) |
| — | `TermsPdfService.prefetch(company.terms_pdf)` | none (plain `fetch`) | `lv/index.component.ts:299` | — | PDF bytes | swallowed |

Unused here: `LiveService.onErrorSocket` is used (§3.4); `getComments`,
preoffer endpoints, `refreshBalance` are not.

### 2.3 Auction fields actually read (from L1)

| Field | Used for |
|---|---|
| `uid` | L2, L4 |
| `id` (number) | socket path (L3) |
| `name` | desktop ranking header (uppercase), mobile title |
| `date_hour` (`YYYY-MM-DD HH:mm:ss`, Lima) | start check (`AppDateTz.diffSeconds`, `lv/index.component.ts:300-303`) and pre-start countdown |
| `auction_media.main_image` | header image |
| `consider_reservation_price` (bool) | "Subasta con precio mínimo" band |
| `fee.name` | "{fee.name} del valor de adjudicación." |
| `warranty` (bool, per user) | `=== true` skips the terms modal (`:462`) |
| `purchase_condition` (HTML) | terms modal content |
| `company.slug` | terms storage key |
| `company.terms_pdf` | terms modal PDF + prefetch |
| `base_price`, `currency`, `warranty_price`, … | **not read** ("USD" hard-coded) |

plp-fend: `mapAuctionDetail` (`features/auctions/detail-mappers.ts:20-37`) +
`mapAuctionItem` (`features/auctions/mappers.ts:69-117`) already map `uid`,
`id`, `name`, `dateHour`/`startsAt`, `mainImage`, `feeName`,
`company.{slug, termsPdfUrl}`, `termsHtml` (sanitized `purchase_condition`),
`hasPreoffer` (`warranty === true`). **Missing**: `consider_reservation_price`
(must be added to the mapper). The per-user `warranty` comes from the
viewer route (`/api/auctions/online/[uid]/viewer` → `hasPreoffer`), since the
public detail is ISR-cached without Bearer.

### 2.4 Polling / caching

- No REST polling. Everything after load arrives over the socket.
- No visibility reload (unlike the multiple room).

---

## 3. Realtime

### 3.1 Transport

- `WebSocketService` (`multiple-auction/websocket.service.ts:1-54`, provided
  by `lv/index.module.ts:54`) over `ReconnectingWebSocket`
  (`app/main/core/services/reconnecting-websocket.ts:1-136`):
  - open timeout 3000 ms; reconnect every 5000 ms after any non-forced close,
    **same URL/token**; `send()` throws `INVALID_STATE_ERR : Pausing to
    reconnect websocket` while `ws` is null (`:96-103`).
- The live room calls `connect(url, 3)` (`lv/index.service.ts:34`): **3
  consecutive `onerror` events** (counter reset on `onopen`,
  `websocket.service.ts:15-28`) → `connection.close()` + the reconnect-limit
  callback → `onErrorSocket.next(true)` (`lv/index.service.ts:41-43`) → the
  component's `reconnected()` subscription does
  **`window.location.href = '/'`** (`lv/index.component.ts:283-292`), with no
  message (LV11).
- `onMessage` → `JSON.parse(response.data)` without try/catch
  (`websocket.service.ts:35-39`), mapped to `{type, data: message}`
  (`lv/index.service.ts:35-40`).

### 3.2 Connection sequence (`lv/index.component.ts:294-390`)

1. `reconnected()` subscribes to `onErrorSocket`.
2. L1. On success: store `auction`, prefetch the terms PDF, `diff =
   AppDateTz.diffSeconds(date_hour)`; `diff < 0` → `activeLiveAuction = true`.
3. `_startLive()`: L2 → `init(auction.id, token)` → subscribe to frames; then
   L4 (balance) runs in parallel.
4. `setTimeout(0)` → `_progressbar()` creates the progressbar.js bar on
   `#progressbar` (§6.4). `setTimeout(500)` → `initializeScroll()` (finds the
   perfect-scrollbar directives by element id).
5. **First frame of any type**: `initSocket = true; loading = true`
   (`:321-324`). `loading` (misnamed) hides the "Procesando datos..." mask
   and renders the header figure and the countdown (`*ngIf="loading"`).

### 3.3 Server frames (`{type, message}` → `{type, data}`; enum `@core/interfaces/index.ts:79-94`)

| Event | `data` | Handler (`lv/index.component.ts`) | Effect |
|---|---|---|---|
| `bid.time` | number (seconds, meaning unconfirmed: elapsed since last bid?) | `:327-331` → `time()` `:539-564` | `attempts.amount = 0; attempts.message = null`; `t = data` (`> 14` → 0); if `5 < t ≤ 14` and `t - 5 ≠ 0`: `bar.set((t-5)/9)` **then `.toPrecision(2)` on `undefined` → TypeError** (LV3), so `bar.animate(1, (11-(t-5))·1000 ms)` and the `initProgressBar()` check below never run for that frame; else if `activeLiveAuction && !progressbar$` → `initProgressBar()`. Three `console.log` leftovers. |
| `bid.amount` | number = next bid amount | `:333-335` | `amount = data` (button value) |
| `bid.new` | `{alias, amount, avatar}` (inferred from template `:89-95`) | `:337-345` | push feed item `{type:'new', data}` + sound "OTROS LANCES" + scroll to bottom; `attempts.active=false, amount=0, message=null`; `bar.set(0)`; `t = 0`; `sending = false` |
| `bid.message` | string (reserve-price message) | `:347-349` | push feed item `{type:'reserve', data}` + sound "SE LEVANTA PRECIO DE RESERVA" + scroll |
| `bid.ranking` | `[{alias, number, …}]` (only alias/number shown) | `:351-353` | `ranking = data` |
| `bid.error` | string (server text) | `:355-362` | `error = data`; tooltip shown next tick, hidden after **2500 ms**; `sending = false` |
| `bid.total` | number | `:364-366` | `totalOffer` ("Ofertas totales") |
| `bid.participants` | number | `:368-370` | `participants` ("Compradores") |
| `bid.offers` | number | `:372-374` | `Ownoffers` ("Ofertas propias") |
| `bid.stop` | — | `:376-380` | `stop = true; completed = true` (mask back on, LV7) + `stopProgressBar()` (LV8) |
| `bid.close` | `{ranking, amount, reservation_price}` (this user's result, inferred from `lv/components/modal/index.component.ts:32-37`) | `:382-385` | open result modal (§6.7) + `liveService.close()` (forced close) |

- Ignored: `extra.time`, `room.stats`, `bid.resumen`, unknown types.
- No ordering guarantees, no snapshot request, no sequence ids.
- **Client → server** (`lv/index.service.ts:46-52`):
  `{"type":"bid.create","message":<amount>,"terms":true}` (no `auction_id`;
  the socket is per auction). `terms` is always `true` from
  `submitBid()` (`lv/index.component.ts:470-474`).

### 3.4 Reconnection, errors, clocks

- Reconnect: §3.1 (5 s, same token; 3 errors → `/`). No status UI, no resync
  of missed frames (the server's `bid.*` counters/ranking frames re-seed
  state when they next arrive).
- `ngOnDestroy` → `close()` (`:566-570`).
- **No server clock.** Pre-start countdown: `AppDateTz.diffSeconds(date_hour)`
  (`@core/utils/date-tz.ts:14-22`: parse as America/Lima, diff vs client
  `moment()`), computed **once** then decremented every 1000 ms (drift, LV10).
- The hammer clock (`t`) is a local 1 s interval re-synced by `bid.time`
  frames (§5.3).

---

## 4. State machine

### 4.1 Room

```
L1 pending ─────────────▶ MASK "Procesando datos..." (no header image)
L1 error ───────────────▶ MASK forever (LV7)
L1 ok, socket silent ───▶ MASK until the first frame (any type)
first frame:
  ├─ date_hour in future ─▶ PRE-START: "Iniciaremos / la subasta en:" + HH:MM:SS
  │        └─ countdown hits 0 ─▶ LIVE (sound INICIO-AUCTION, hammer clock starts)
  └─ date_hour past ──────▶ LIVE (hammer clock starts on the first bid.time frame)
LIVE ─ bid.stop ─▶ STOPPED: mask "Procesando datos..." over everything, button pointer-events none
any ─ bid.close ─▶ RESULT modal (socket closed) ─ X / Enviar ─▶ navigate "/"
any ─ 3 socket errors ─▶ window.location "/"
any ─ has_balance false ─▶ "Saldo insuficiente" dialog ─ Aceptar ─▶ socket closed, window.location "/"
```

- `activeLiveAuction` is set from the load-time diff or the countdown, never
  from the socket. A server that starts late still shows "LIVE".
- In PRE-START the button is disabled (`!activeLiveAuction`).

### 4.2 Hammer clock (`t`, `attempts`, progress bar)

Constants (`lv/index.component.ts:32-42`): `PROGRESSBAR_TIMINGS = {showProgress: 5,
step1: 7, step2: 10, step3: 13}`, `PROGRESSBAR_DURATION = 9000`,
`TOOLTIP_DELAY = 2500`. Unused: `DELAY_AFTER_OFFER = 1000`,
`BALANCE_REDIRECT_TIME_MS = 60000` (LV2), `TERMS_TIMEZONE` is used.

`initProgressBar()` (`:165-190`), started once (`progressbar$` guard) by the
countdown end or the first `bid.time` while live: `interval(1000)` →
`t++` and:

| `t` | Effect |
|---|---|
| 5 | `bar.animate(1.0, 9000 ms)` (lime fill to 100 % by t ≈ 14) |
| 7 | `attempts.active = true; setStep(1)` |
| 10 | `attempts.active = true; setStep(2)` |
| 13 | `attempts.active = true; setStep(3)` |

`setStep(n)` (`:125-163`): `attempts.amount = takeAmount` (amount of the last
`new` feed item, else 0, `:116-123`); `destroy$.next()` (kills the previous
step's timer); then:

- 1: message **"a la 1..."**, `hammer = text = true`; `timer(2000, 2000)`
  (repeats every 2 s until the next step, LV17) → `hammer = text = false,
  message = null`, `scrollBottom(100)`.
- 2: message **"a las 2..."**, same flags; `timer(2000)` once → cleared.
- 3: `scrollBottom(100)`, message **"a las 3..."**, flags true, never cleared
  locally (the server is expected to `bid.stop`/`bid.close`).

`bid.new` resets: `attempts.active=false`, `bar.set(0)`, `t=0` (the interval
keeps running, so the cycle restarts). `bid.stop` completes the interval but
leaves `progressbar$` set, so it can never restart (LV8).

### 4.3 Bid request

```
idle ─ press ─▶ guards (sending | stop | terms dialog open → ignore)
   ├─ warranty === true or terms accepted today ─▶ SENDING (button disabled) ─ send frame
   └─ else ─▶ terms modal ─ accepted ─▶ store date; if !sending && !stop → SENDING
                         └─ closed ──▶ idle
SENDING ─ bid.new (anyone's) ─▶ idle
SENDING ─ bid.error ─▶ idle + red tooltip 2.5 s
SENDING ─ send throws (reconnecting) / server silent ─▶ stuck forever (LV5)
```

---

## 5. User actions and behaviour

### 5.1 Inventory

| Action | Where | Effect |
|---|---|---|
| "Mejorar tu oferta" | desktop ranking footer (`lv/index.component.html:214-222`); mobile footer (`:470-481`) | `sendBid()` (§5.4) |
| Users icon (mobile) | `lv/index.component.html:438-469` (`div.user-button`, no keyboard) | `openUsers = true` → ranking panel slides in |
| Close "X" (mobile panel) | `:488-502` (`div.close`) | `openUsers = false` |
| Terms modal checkbox / "Aceptar" / X | `auctions/components/modal-term/*` | §6.5 |
| Balance dialog "Aceptar" (or the "Admin / Recargar Saldo" link) | §6.6 | socket closed + `location.href='/'` (the link navigates to `/admin/recargar-saldo`) |
| Result modal X | §6.7 | close + `router.navigate(['/'])` |
| Result modal "Enviar" (1st place) | §6.7 | L5 then `/` |

No back-button interception, no exit confirm, no `beforeunload`.

### 5.2 Pre-start countdown (`lv/components/countdown/*`)

- `app-countdown-live` input `eventDate = auction.date_hour`, output
  `closeTimerEvent`.
- `ngOnInit` (`index.component.ts:42-61`): `diff = AppDateTz.diffSeconds(eventDate)`;
  then every 1000 ms `diff = diff - 1` → `_secondsToRemaining`.
- `_secondsToRemaining` (`:67-79`): `moment.duration(seconds)`; **`hours()`
  is 0–23** (days are computed into `days` but never rendered, LV10); each
  unit zero-padded when `≤ 9`. When `seconds === 0` exactly: stop the
  interval and emit `closeTimerEvent(true)`.
- Parent `closeTimerEvent` (`lv/index.component.ts:447-455`):
  `activeLiveAuction = true`, sound **INICIO-AUCTION.mp3**, start the hammer
  clock if not running.
- Rendered only while `!activeLiveAuction` and after the first frame.

### 5.3 Feed (`offers`)

- First item (when live): lime pill with a gavel icon + **"Comenzó la subasta"**.
- `new` item: avatar (`AppUtils.avatar(img)` → img or
  `/assets/images/avatars/6.png`, `@core/utils/index.ts:93-98`) 20 px +
  alias (`#797b7a`), then **"Oferta USD {amount | number}"** (medium, black,
  margin-left 36).
- `reserve` item: green pill with the server text.
- Dead templates, never produced (LV15): `take` → yellow pill
  **"Se lo lleva por USD {data | number}"**; `counter` → red pill with the text.
- Enter animation `fadeOut` (`@core/animations/animations.ts:13-25`): from
  `opacity 0; translateX(-550px); background pink` over 0.5 s ease.
- Auto-scroll to bottom on every push (`scrollBottom`, `:200-222`): desktop
  via perfect-scrollbar `scrollToBottom(0, 400)`; mobile
  `scrollTo({top: scrollHeight, behavior:'smooth'})` after 400 ms. The
  feed is never trimmed.

### 5.4 "Mejorar tu oferta" (`lv/index.component.ts:457-533`)

```
sendBid():
  if (sending || stop || dialogModalTermRef) return
  if (auction.warranty === true || hasAcceptedTerms()) submitBid()
  else openTermsModal()

submitBid(): sending = true; timeCounter = t (unused); bid(amount, true)

hasAcceptedTerms(): key = 'online.' + auction.company.slug
                    storage.retrieve(key) === moment().tz('America/Lima').format('YYYY-MM-DD')

openTermsModal():
  visibleTerms = purchase_condition stripped of tags and &nbsp;, trimmed
  pdfUrl = company.terms_pdf || null
  if (!key || (!pdfUrl && !visibleTerms)) alert 'No se pudieron cargar los términos y condiciones.'
  else open modal; on result === true: storage.store(key, limaDate); if (!sending && !stop) submitBid()
```

- Storage: ngx-webstorage with `prefix 'pasalaposta-storage'`, `separator '.'`,
  `caseSensitive: true` (`app/main/core/core.module.ts:20-24`) → real
  localStorage key **`pasalaposta-storage.online.{companySlug}`**, value the
  JSON string `"YYYY-MM-DD"`. Same shape as 028's
  `pasalaposta-storage.multiple.{slug}` (plp-fend
  `features/auctions/lib/terms-acceptance.ts`, hard-coded `multiple.` prefix).
- The amount sent is `amount` at the time of `submitBid`, so after a terms
  modal it is the **latest** `bid.amount`, not the one seen at press time.
- `amount` starts at `0.0` and is only set by `bid.amount` (LV6).
- Button state: `[disabled]="!activeLiveAuction || sending"`,
  `[class.p-e-none-disabled]="stop"` (pointer-events none, no visual change).
- No confirmation, no amount input, no client validation, no balance re-check.

### 5.5 Messages (exact copy)

| Trigger | Component / options | Copy |
|---|---|---|
| `bid.error` | `matTooltip` on an empty anchor div above the button, position `above`, class `auction-live-tooltip` (red `#f93232` surface, centered text, 7 px red arrow below, `@core/scss/base/_material.scss:409-424`); shown next tick, hidden after 2500 ms | the server string |
| Terms unavailable | `AppAlertDialogComponent`, width 375, `disableClose`, title "Mensaje", only "Aceptar" (`:423-434`) | `No se pudieron cargar los términos y condiciones.` |
| No balance | `AppAlertDialogComponent`, width **500**, `disableClose`, panel `sw-socket` (title + line centered, `_global.scss:2041-2048`), backdrop `overlay-blur` (`rgba(0,0,0,.25)` + `backdrop-filter: blur(25px)`, `_general.scss:324-328`), only "Aceptar" (`:405-421`) | title **`Saldo insuficiente`**; description (HTML): **`Necesitas un saldo mínimo para participar en esta subasta. Por favor, recarga tu cuenta en <a class="underline" href="/admin/recargar-saldo">Admin / Recargar Saldo</a> para poder participar. Pasado 1 minuto, serás redirigido fuera de la sala si no has recargado tu saldo.`** |
| Comment failure | `AlertService.show` → `MatSnackBar.open(msg, 'Error', {duration: 100000, verticalPosition:'top'})` (`app/main/core/services/alert.service.ts:9-15`) | `Error al procesar datos` (action label `Error`) |
| Loading / stopped | full mask | `Procesando datos...` |

`AppAlertDialogComponent` (`@core/components/alert-dialog/*`): see 029 map
§5.3 (title default "Mensaje", 30×5 px `#3773fa` line, description as
innerHTML, "Aceptar" `btn-primary`, "Cancelar" hidden when `hide=true`).

---

## 6. Components (template, copy, styles)

Tokens, font (Rubik), `rem` base and breakpoints: identical to the 029 map
§6. Extra tokens used here: `--gray-dark-seven` (timer subtitle),
`--gray-light` `#e8e8e8`, `--green` `#42ae32`, `--bg-error` `#f93232`,
`--bg-brand1` `#2556f0`, `--primary` `#e1fe2f`, `--black` `#212121`.

### 6.1 Root / veil / mask (`lv/index.component.scss:3-42`)

- `.bg`: absolute inset 0, z 1, `rgb(0 0 0 / 87%)` (behind the desktop card).
- `.mask`: absolute inset 0, z 201, `rgba(255,255,255,.95)`, radius 5,
  centered; SVG spinner `.spinner` (40×40, rotate 2 s linear, stroke
  `#2556f0` round, dash 1.5 s, `_global.scss:180-238`, `stroke-width="4"`);
  `p` **"Procesando datos..."** 16 px black. Shown when `completed || !loading`.

### 6.2 Desktop (≥ 992 px, `lv/index.component.html:3-250`, `.scss:44-496`)

- `section.live-desktop`: fixed, centered (`top/left 50%`, `translate(-50%,-50%)`),
  width 100 %, **max-width 800 px**, **height/max-height 95vh**, bg `#eaeaea`,
  radius 5, z 2.
- `.live-desktop__content.x-container` (max-width 1200, padding 0 15 from
  `.x-container`; overridden padding 10): flex row, overflow hidden, height 100 %.
- **Left `.offers`** (flex 1, column):
  - Header figure (after first frame): width 100 %, **height 170 px**, image
    cover/center, radius `8px 0 0 8px`; when `consider_reservation_price`:
    a top band (absolute, black 67 %, padding 6 0, centered white)
    **"Subasta con precio mínimo"**. Header margin-bottom 16.
  - Content `#live-auction-list` (perfect-scrollbar): padding 0 8, bg
    `#fefefe`, flex 1, `.center` (flex centered) while pre-start.
    - Pre-start `.timer`: "Iniciaremos" (20 px bold, 28 px from xl) /
      "la subasta en:" (18 px, 28 px from xl, `--gray-dark-seven`); content
      padding-top 30; `.time` lime inline-flex, padding 10 22, radius 8, clock
      SVG 29×29 `#212121` + countdown (margin-left 10).
    - Feed `ul > li` padding 5 0; each `li > div`: flex centered, bg
      `#eaeaea`, radius 8, padding 5 15; `.type span` margin-left 16, medium,
      white; `.yellow` lime/black text; `.red` red with white icon; `.green`
      `#42ae32`. `.action` ("Comenzó la subasta"): lime, padding 6.5 0, radius 8,
      span medium margin-left 16. Gavel SVG 18.162×18.372.
  - Footer (padding-top 10, relative):
    - `.updown`: red bg; height 0 + `translateY(67px)`; `.active` → height
      55 px, no transform, padding 6 0; transition height .35 s.
      - `.amount` **"USD {attempts.amount | number}"** 16 px white centered,
        margin-bottom 5.
      - `.attempts`: hammer SVG 14.751×15.848 white, absolute bottom 8,
        `left:-20px; rotate(-180deg)` → `.active` `left:7px; rotate(0) scale(1.15)`,
        0.35 s; message `.items` white centered, `translateX(-100%)` →
        `.active` 0 (0.45 s).
    - `#progressbar`: width 100 %, **60 px**, bg grey, z 2 (the bar is drawn
      inside, §6.4).
- **Right `.ranking`** (width **408 px**, padding-left 16, column):
  - Header: auction name, **uppercase 23 px bold**, margin-bottom 10.
  - Table header: black, radius `0 8px 0 0`, padding 7 19, white 12 px:
    **"Puesto" | "Seudónimo" | "Nro de ofertas"** (each `flex 1 1 33%`).
  - Rows `#ranking-list` (perfect-scrollbar): padding 11 19, even rows
    `#fefefe`, transition transform 600 ms; cells `{i+1}` (+
    `/assets/images/rec.png` 20 px, margin-left 5, on row 1), alias, number.
    `trackBy alias`. No amount column. No empty state.
  - Footer:
    - tooltip anchor (empty div);
    - `button.button-off` width 100 %, padding 9 24, radius 20, bg `#2556f0`,
      1 px transparent border; title **"Mejorar tu oferta"** white 16 px
      medium, mb 5; value **"USD {amount | number}"** white 30 px bold;
      `:disabled` bg `#686464`, color `#c9c5c5`, `not-allowed`.
    - `.commission` centered padding 5 0: **"{fee.name} del valor <br/> de
      adjudicación."**
    - counters `ul` height 60, bg `#313131`, three `flex 1 1 33%` white
      centered items: **"{participants}" / "Compradores"**,
      **"{totalOffer}" / "Ofertas totales"**, **"{Ownoffers}" / "Ofertas propias"**.

### 6.3 Mobile (< 992 px, `lv/index.component.html:252-543`, `.scss:498-962`)

- `section.live-mobile`: fixed, width/height 100 %, bg `#eaeaea`, column,
  z 101. (The `.bg` veil sits behind it.)
- Header figure (after first frame): height **180 px**, image cover; top
  overlay band (absolute, `rgba(0,0,0,.67)`, padding 6 10, flex
  space-between; `data-center="false"` → centered):
  - when `consider_reservation_price`: **"Subasta con <br/> precio mínimo"**
    white 12 px;
  - three counters (`min-width 90`, padding 0 6, white separators): value /
    **"Compradores"**, **"Ofertas totales"**, **"Ofertas propias"** (12 px white).
- Title: name, 14 px medium, ellipsis, centered, padding 5 8.
- Content: padding 0 8, bg `#fefefe`, the same pre-start timer or feed (feed
  `ul` scrolls natively, `-webkit-overflow-scrolling: touch`).
- Footer:
  - `.updown` (same as desktop);
  - `#progressbar` **40 px**;
  - `.feed` **"{fee.name} del valor de adjudicación."** 11.5 px, centered,
    padding 2;
  - row: `.user-button` 50×50 lime with the Material "group" SVG 24 px →
    users panel; `button.button-off` (flex 1, no radius, bg `#2556f0`):
    value **"USD {amount | number}"** 25 px bold (flex 1) + title
    **"Mejorar <br/> tu oferta"** 14 px/18 px medium, 100×50, with a
    1.5×30 px white separator on its left. Disabled colours as desktop.
    Wrapper `u-s-none` (no text selection).
- Users panel `.section-users`: fixed inset 0, z 102, white, column,
  `translateX(100%)` → `.active` 0, transition .35 s.
  - Header padding 15: **"Ranking de usuarios"** (25 px bold) + close
    (absolute right 15, 32 px `#e8e8e8` circle, 9.2 px "X").
  - Table (padding 10): header radius `8px 8px 0 0`, same columns and rows as
    desktop (`rec.png` on row 1).

### 6.4 Progress bar (progressbar.js 1.1.1, `lv/index.component.ts:272-281`)

- `new ProgressBar.Line('#progressbar', {strokeWidth: 15, easing:'linear',
  color:'#e1fe2f', trailColor:'#808080', trailWidth: 60 | 40,
  svgStyle:{width:'100%', height: '60px' | '40px'}})` (desktop | mobile).
- `animate(1.0, {duration})`, `set(0)` on each new bid. `Shape.prototype.set`
  returns `undefined` (`node_modules/progressbar.js/src/shape.js:179-185`),
  hence LV3.
- Unused SCSS `.progress`/`.progress-bar` and `.amount ul li` blocks
  (`.scss:312-351, 750-789`), `.info`/`.list` in the desktop header.

### 6.5 Terms modal (`auctions/components/modal-term/*`, shared)

- `matDialog.open(AuctionsModalTermDialogComponent, {disableClose, autoFocus:'dialog',
  width:'900px', panelClass:'social-support-modal', data:{content: purchase_condition,
  pdfUrl, title:'Términos y condiciones', requireAcceptance:true, alreadyAccepted:false}})`
  (`lv/index.component.ts:508-523`). `social-support-modal`: full screen
  below sm (`_components.scss:1315-1326`).
- Content: header `h1` title + 24 px circled-X close; body = PDF viewer
  (`ng2-pdf-viewer`, bytes from `TermsPdfService`, loading spinner
  "Cargando documento") or the HTML; footer checkbox **"Acepto los términos
  y condiciones"** (enabled only after scrolling to the bottom) + button
  **"Aceptar"** (disabled until checked). Close → `false`.
- plp-fend already implements this exact dialog: `CompanyTermsDialog` /
  `CompanyTermsContent` (`features/auctions/components/terms/company-terms-dialog.tsx`,
  028), props `{mode:'accept', title, termsHtml, pdfUrl, onResolve}`.

### 6.6 Balance dialog

§5.5. Shown once when L4 says `!has_balance`. `afterClosed` →
`liveService.close()` + `window.location.href = '/'`. No timer although the
copy promises one (LV2).

### 6.7 Result modal (`lv/components/modal/*`, `app-live-dialog`)

- Options: `disableClose`, panel `modal-live-full-width` (full screen below
  xl, container padding 10, `_components.scss:1270-1291`), width **604 px**,
  `data` = the `bid.close` payload.
- Data: when not `AppUtils.isEmpty(data)`, `ranking`, `amount`,
  `reservation_price`; defaults ranking 0, amount 0.
- Loading mask (white 80 %, spinner stroke-width 3) while posting.
- Close: 32 px `#e8e8e8` circle, 9.223 px "X" → `close(true)` +
  `router.navigate(['/'])`.
- Image (margin-bottom 20, centered): ranking 1 → `/assets/images/subasta/1.png`
  if `reservation_price` else `check.png`; 2 → `2.png`; else `3.png`.
- `h2` (24 px bold, margin 0; wrapper mb 5):
  - 1 + reserve: **"¡Felicitaciones! Pasaste la posta y quedaste como PRIMER MEJOR POSTOR de la subasta."**
  - 1 without: **"Enhorabuena eres el mejor postor, tu oferta ha sido enviada a consulta"**
    (differs from the multiple room's "¡Enhorabuena! eres el mejor postor", LV16)
  - 2: **"Quedaste como SEGUNDO MEJOR POSTOR"**
  - else: **"Lo sentimos no pasaste la posta, tu oferta fue superada."**
- **"Tu mayor oferta fue de"** (16 px `#797b7a`, mb 21);
  **"USD {amount | number}"** (44 px bold black, mb 16).
- Message (16 px `#999`, margin-left 10; column below xl; mb 35; mail SVG
  18.912×17.082 `#999` on ranking 1):
  - 1: **"Su oferta será evaluada por el vendedor y nos comunicaremos en breve con usted para informarle los pasos a seguir."**
  - 2: **"Su oferta se mantendrá en espera y su garantía quedará retenida mientras se valida al primer mejor postor."**
- Ranking 1 only: form with an outlined `textarea` (label **"Comentario"**,
  placeholder **"Deja tu comentario"**, rows 3, maxlength 500, required) and
  actions: **"Enviar"** (`btn-primary-yellow rounded-full`, min-width 140,
  disabled while invalid or loading) → L5 `{message}` → after 100 ms close
  + navigate `/`; error → snackbar §5.5.
- plp-fend: `features/multiple-auction-room/components/result-modal.tsx` +
  `lib/result-view.ts` render the same layout and images
  (`public/images/multiple-auction-room/result/{1,2,3,check}.png` already
  exist). Differences to add: the first-place-without-reserve heading, the
  comment form, the navigation to `/` on close.

---

## 7. Responsive behaviour

| Viewport | Tree | Layout |
|---|---|---|
| 1440 / 1024 | desktop | centered 800 px × 95vh card over black veil; left feed column (≈ 800 − 20 − 408 = 372 px), right ranking 408 px |
| 991 / 768 / 375 | mobile | full screen column: 180 px header with counters, title, feed, footer with 40 px bar + users button + bid button; ranking in a slide-in panel |

- The switch is JS (`BreakpointObserver`, 992 px), so resizing across 992
  re-creates the trees: the feed, `attempts` and counters survive (component
  state), but the progress bar instance stays bound to the destroyed
  `#progressbar` element (LV9).
- Result modal: full screen below 1200 px; terms modal full screen below 576 px.

---

## 8. Assets and sounds

| Asset (Angular `src/assets/…`) | Use | plp-fend `public/` |
|---|---|---|
| `images/rec.png` | first ranking row | **missing** |
| `images/avatars/6.png` | default bidder avatar | exists (`images/avatars/6.png`) |
| `images/subasta/{1,2,3,check}.png` | result modal | exist as `images/multiple-auction-room/result/*` (same files per 029) |
| `audio/OTROS LANCES.mp3` | every `bid.new` | exists as `audio/otros-lances.mp3` |
| `audio/SE LEVANTA PRECIO DE RESERVA.mp3` | `bid.message` | exists as `audio/se-levanta-precio-de-reserva.mp3` |
| `audio/INICIO-AUCTION.mp3` | countdown end (`Audio.audioLiveStart`) | **missing** |
| `pdf/pdf.worker.min.js` | terms PDF | handled by the 028 dialog |
| Inline SVGs | clock 29 px, gavel 18 px, hammer 14.7 px, group 24 px, close 9.2 px, mail 18.9 px | copy paths from `lv/index.component.html` (§6) |

Sounds (`@core/common/audio.ts:19-44`): `new <audio src>` + `play().then(console.log)`,
rejections unhandled (LV14). Unused here: `audioMyOffer`, `audioFinish`,
`audioWin`, `startAuction`, `audioStart`. plp-fend helper:
`features/multiple-auction-room/lib/sound.ts` `playSound(src)` (swallows
rejections).

---

## 9. Shared pieces and plp-fend reuse map (HEAD `86d1a0c`, CodeGraph)

| Angular piece | plp-fend today | Gap / note |
|---|---|---|
| Route `/en-vivo/:id` | only `liveAuctionPath` (`features/auctions/constants.ts:198`) and the eligible footer link (`features/auctions/components/online/preoffer-footer.tsx:51-56`) | new `app/(standalone)/en-vivo/[uid]/page.tsx`; validate with `AUCTION_UID_PATTERN`; session check like `app/(standalone)/sala-subasta-multiple/[slug]/page.tsx` (`readSession` + `loginHref`) if LQ1 says so |
| `LiveService.byId` (L1) | `fetchAuctionDetail(uid)` (`features/auctions/client.ts:106-118`, ISR, public) + `mapAuctionDetail` | add `consider_reservation_price` to the mapper; per-user `warranty` from the viewer |
| per-user `warranty`, sanction | `useViewer(uid)` (`features/auctions/hooks/use-viewer.ts`) → `/api/auctions/online/[uid]/viewer` → `{hasPreoffer, standing.sanctioned}` | reuse as is (TanStack Query) |
| Token (L2) | `fetchChannelToken(uid)` (`features/auctions/writes.ts:96-114`): session → standing (sanctioned → refused) → `GET /products/{uid}/token/` | same upstream endpoint as the live socket; reuse |
| WS URL (L3) | pattern `app/api/auctions/online/[uid]/channel/route.ts` (detail → numeric id → token → `{mode:'live', url: …/preoffer/{id}/?token=}`) | new handler (e.g. `app/api/auctions/online/[uid]/live-channel/route.ts`) building `…/live/{id}/?token=` |
| Credential fetch | `fetchChannelCredential` / `credentialUrl` / `socketChannel` (`features/auctions/realtime/preoffer-channel.ts`) | generalize or copy with a live query key |
| `ReconnectingWebSocket` + `WebSocketService(…, 3)` | `core/realtime/reconnecting-socket.ts` (fresh URL per connect, backoff 1–8 s, 6 attempts → `failed`, online/offline) | policy differs (LQ3) |
| Frame parsing | `features/auctions/realtime/preoffer-reducer.ts` `parsePreofferMessage` (try/catch JSON, typed, unknown → null); `features/multiple-auction-room/realtime/room-frame.ts` | new `live-frame.ts` for the 11 types |
| Store | `features/multiple-auction-room/store/room-store.ts` (vanilla store per mount + context + `useRoom(selector)`), `realtime/room-reducer.ts` (pure, returns effects), `realtime/room-timers.ts` (keyed timers) | §10 |
| `getAllowed` (L4) | `fetchMultipleAllowed` (`features/auctions/writes.ts:229-236`) + `app/api/auctions/multiple-rooms/[slug]/allowed/route.ts` | new `fetchLiveAllowed(uid)` → `GET /products/{uid}/allowed/` + `app/api/auctions/online/[uid]/allowed/route.ts` |
| Terms of the day (`online.{slug}`) | `features/auctions/lib/terms-acceptance.ts` (`hasAcceptedToday`, `recordAcceptance`, `limaDate`; prefix fixed to `multiple.`) | parameterize the prefix (`multiple` / `online`), keep the byte-for-byte value format |
| Terms modal | `CompanyTermsDialog` (`features/auctions/components/terms/company-terms-dialog.tsx`, 028, PDF + scroll-to-accept) | reuse with `termsHtml = auction.termsHtml`, `pdfUrl = company.termsPdfUrl` |
| Alert dialog | `features/auctions/components/dialogs/alert-dialog.tsx` (title, width, `hideTitle`, `dismissible`) | reuse for "No se pudieron cargar…" (375) and "Saldo insuficiente" (500 + blurred backdrop: needs a backdrop variant) |
| `NoCreditDialog` | `features/auctions/components/dialogs/no-credit-dialog.tsx` | **different** copy/layout from the live "Saldo insuficiente" dialog; do not reuse blindly |
| Result modal | `features/multiple-auction-room/components/result-modal.tsx` + `lib/result-view.ts` + `ROOM_COPY.result` + `ROOM_ASSETS.result` | extract to a shared place or parameterize: heading variant, comment form, close → `/` |
| Comment (L5) | no comment write exists (only `GET …/comments/` testimonials) | new route handler (POST, session) + `useMutation` |
| `AppDateTz.diffSeconds` | `features/auctions/lib/lima-time.ts` `parseLimaDateTime` | reuse for `date_hour` |
| Countdown ticker | `features/auctions/hooks/use-countdown.ts` (shared 1 s ticker) + `lib/countdown.ts` `splitRemaining` (days split) | display is `HH:MM:SS` without days (LV10, LQ9) |
| `number` pipe | `features/auctions/lib/money.ts` `formatPrice` / `NUMBER_PIPE` | "USD" hard-coded |
| Sounds | `features/multiple-auction-room/lib/sound.ts` + `public/audio/*` | add `INICIO-AUCTION.mp3` |
| Desktop breakpoint | `features/multiple-auction-room/hooks/use-is-desktop.ts` (768 px) | live uses **992 px** |
| Spinners, "Procesando..." loader | `features/multiple-auction-room/components/processing-loader.tsx`, `room-states.tsx` | style differs (SVG dash spinner 40 px) |
| Connection notice | `features/multiple-auction-room/components/connection-notice.tsx` (029 copy) | reuse if LQ3 = plp-fend policy |
| Tests | rule from commit `506588b`: no mocks of the HTTP client / `fetch` / server data layer; route handlers and data reads are tested against `core/__tests__/local-api.ts` `startLocalApi(routes)`; sockets through the injectable `WebSocketImpl` seam (`RoomSocketContext` precedent) | — |

Dead or unused Angular code not to port: `AnimatedPositionDirective`,
`AppCountdownModule`, `AppThankModule`, `NgxSkeletonLoaderModule`,
`MatSelectModule`, `scroll()`, `scrollTop()` (looks for a non-existent
`users-list` id), `timeCounter`, `DELAY_AFTER_OFFER`, `take`/`counter` feed
items, `.progress`/`.amount ul` SCSS, `days` in the countdown,
`LiveService.onErrorSocket` beyond the redirect.

---

## 10. Proposed Zustand store (owner decision — improvement over Angular)

Client state of the live room moves into **one Zustand vanilla store created
per mount** and exposed through context, following
`features/multiple-auction-room/store/room-store.ts`: `createLiveStore()` →
`createStore<LiveStore>()`, a `LiveStoreProvider` (`useState(createLiveStore)`,
`dispose` on unmount, optional injected store for tests),
`useLiveStoreApi()`, and `useLive(selector)` built on `useStore`. Events go
through a **pure `liveReducer(state, event) → {state, effects}`**; timer
effects run on a keyed scheduler (copy of `room-timers.ts`). No `persist`
middleware: nothing here must survive a reload (the terms record keeps its
cross-app localStorage format through `terms-acceptance.ts`, not through
Zustand). Global `create()` stores (`use-layout-menu-store.ts`) are not used:
a per-mount store avoids the module-singleton leak seen in 029 (MR15).

### 10.1 What moves where

| Angular state | Today | Goes to |
|---|---|---|
| `auction` (L1 body) | component field | **TanStack Query / server props** (ISR detail passed from the page) — not Zustand |
| `auction.warranty`, sanction | field of L1 | **TanStack Query** `viewerQueryKey(uid)` (`hasPreoffer`, `standing`) |
| `has_balance` (L4) | promise in component | **TanStack Query** (`["auctions","online",uid,"allowed"]`); the store only holds `balanceBlocked` derived on success |
| socket token / URL | promise | **TanStack Query `fetchQuery`** (`staleTime 0`, no retry), never stored |
| comment POST | promise in dialog | **`useMutation`** |
| terms PDF bytes | `TermsPdfService` cache | existing 028 dialog/query |
| `onErrorSocket` / socket status | BehaviorSubject | store `connection: SocketStatus` |
| `loading` / `initSocket` | fields | store `settled: boolean` (first frame received) |
| `activeLiveAuction` | field | store `started: boolean` (seeded from `startsAt <= now`, set by the countdown end) |
| `stop`, `completed` | fields | store `stopped: boolean` |
| `amount` | field | store `nextAmount: number \| null` |
| `offers` | array | store `feed: FeedItem[]` (`{id, kind:'bid', alias, amount, avatar}` \| `{id, kind:'reserve', text}`) |
| `ranking` | array | store `ranking: {alias, bids}[]` |
| `participants`, `totalOffer`, `Ownoffers` | fields | store `counters: {buyers, totalOffers, ownOffers}` |
| `t`, `progressbar$`, `stopProgressbar$` | interval + field | store `clock: {running: boolean, t: number}` driven by a 1 s `clockTick` timer effect; `bid.time` re-syncs `t` |
| `attempts` (`active, amount, message, hammer, text`), `destroy$`, step timers | object + RxJS timers | store `call: {active, amount, step: 1\|2\|3\|null, visible}`; step-clear timers as keyed effects (`step:clear` 2 s, repeating for step 1 per LV17 if reproduced) |
| bar progress (progressbar.js) | imperative | **derived selector** `selectBarProgress(t)` = `clamp((t-5)/9, 0, 1)` rendered with CSS (no library) |
| `sending`, `timeCounter` | fields | store `request: 'idle' \| 'sending'` (+ `offerTimedOut` effect if LQ5) |
| `error` + tooltip timers | field + `setTimeout` | store `bidError: string \| null`, cleared by an `errorHidden` effect after 2500 ms |
| `dialogModalTermRef` | dialog ref | store `termsDialog: 'closed' \| 'open'` and `termsMissing: boolean` |
| balance dialog | dialog ref | store `balanceBlocked: boolean` |
| result dialog `data` | dialog data | store `result: LiveResult \| null` (`{place, amount, hasReserve}`) |
| `openUsers` | field | store `usersPanelOpen: boolean` |
| `isDesktop` | responsive service | **not stored**: CSS breakpoint (or `useSyncExternalStore` media hook) |

### 10.2 Shape and actions (proposal)

```ts
interface LiveState {
  connection: SocketStatus;          // core/realtime/reconnecting-socket.ts
  settled: boolean;
  started: boolean;
  stopped: boolean;
  nextAmount: number | null;
  feed: FeedItem[];
  ranking: LiveRankingRow[];
  counters: { buyers: number; totalOffers: number; ownOffers: number };
  clock: { running: boolean; t: number };
  call: { active: boolean; amount: number; step: 1 | 2 | 3 | null; visible: boolean };
  request: "idle" | "sending";
  bidError: string | null;
  termsDialog: "closed" | "open";
  termsMissing: boolean;
  balanceBlocked: boolean;
  result: LiveResult | null;
  usersPanelOpen: boolean;
}
type LiveEvent =
  | { type: "frame"; frame: LiveFrame }            // parsed bid.* frames (§3.3)
  | { type: "connection"; status: SocketStatus }
  | { type: "countdownEnded" }                      // → started, clock running, start sound effect
  | { type: "clockTick" } | { type: "stepCleared" } | { type: "errorHidden" }
  | { type: "press"; termsOk: boolean }             // → sending (effect: send) or termsDialog open / termsMissing
  | { type: "termsResolved"; accepted: boolean }
  | { type: "balanceChecked"; hasBalance: boolean }
  | { type: "usersPanel"; open: boolean } | { type: "dismissTermsMissing" };
interface LiveStore { live: LiveState; dispatch(e: LiveEvent): void; dispose(): void }
```

Effects returned by the reducer: `schedule/cancel` timers (`clockTick` 1 s,
`stepCleared` 2 s, `errorHidden` 2.5 s, optional `offerTimedOut`), `send`
(handed to the channel hook, as 029's `RoomSendContext`), `playSound`
(`bid.new`, `bid.message`, countdown end), `scrollFeed`.

### 10.3 Selectors

- `selectMask = s => !s.settled || s.stopped` ("Procesando datos...").
- `selectCanBid = s => s.started && !s.stopped && s.request === "idle" && s.connection.kind === "open" && s.nextAmount !== null` (the last two only if LQ5 = fix).
- `selectButtonDisabled = s => !s.started || s.request === "sending"` (Angular parity).
- `selectBarProgress = s => s.clock.t <= 5 ? 0 : Math.min(1, (s.clock.t - 5) / 9)`.
- `selectCallMessage = s => ({1:"a la 1...",2:"a las 2...",3:"a las 3..."})[s.call.step]`.
- Per-slice hooks (`useLive(s => s.counters)`, `useLive(s => s.feed)`) so a
  `bid.total` frame does not re-render the feed.

---

## 11. Defects and oddities (decide: reproduce vs fix)

Labels: **[R]** reproduce, **[B]** legacy bug (proposal: fix, needs
confirmation), **[?]** needs clarify.

- **LV1 [?]** No entry guard: guests reach the room; the token call then
  either triggers the global 403 logout or leaves an endless mask. No
  sanction / started / closed checks either (§1.3).
- **LV2 [B]** The balance dialog says "Pasado 1 minuto, serás redirigido…"
  but `BALANCE_REDIRECT_TIME_MS = 60000` is unused: there is no timer; the
  redirect happens only on "Aceptar". The check runs after the socket is
  live and **fails open** on errors.
- **LV3 [B]** `this.bar.set(...).toPrecision(2)` throws (`set` returns
  `undefined`) for every `bid.time` with `t` in 6–14: the bar is set but
  never animated and `initProgressBar()` is skipped for that frame. A late
  joiner sees a frozen bar until the next `bid.new`.
- **LV4 [B]** Even without LV3, the resync duration `(11 − (t−5))·1000` is
  2 s longer than the remaining `(14 − t)` s of the normal cycle.
- **LV5 [B]** The `sending` lock sticks forever when `send()` throws while
  reconnecting (the lock is set first) or when the server never answers;
  no timeout.
- **LV6 [?]** `amount` is 0 until the first `bid.amount`: the button shows
  "USD 0" and pressing sends `message: 0`.
- **LV7 [B]** One mask for three situations: loading, socket silent, and
  after `bid.stop` (never removed until the result). An L1 failure or a
  silent server leaves "Procesando datos..." forever, with no error/retry.
- **LV8 [B]** `bid.stop` completes the clock interval but keeps
  `progressbar$`, so the clock can never restart if bidding resumes.
- **LV9 [B]** Desktop/mobile are separate trees switched in JS at 992 px;
  the progressbar.js instance is created once, so crossing the breakpoint
  loses the bar; mobile height is set once.
- **LV10 [B]** Pre-start countdown drops days (`duration.hours()`), drifts
  (decrement instead of recomputing) and only ends on an exact 0.
- **LV11 [?]** Three socket errors → `window.location.href = '/'` with no
  message; reconnections reuse the first token.
- **LV12 [?]** The result modal can only be closed toward `/` (X and
  "Enviar" both navigate home); the user cannot stay on the page.
- **LV13 [?]** `POST /comment/` sends `{message}` only: no auction or user
  id in the body (the backend must infer it). Whitespace-only text passes
  `Validators.required`. Error snackbar lasts 100 s.
- **LV14 [R]** Audio `play()` rejections are unhandled (console noise).
- **LV15 [R]** `take` ("Se lo lleva por USD …") and `counter` feed templates
  are dead (never pushed).
- **LV16 [R]** First-place-without-reserve heading differs from the multiple
  room: "Enhorabuena eres el mejor postor, tu oferta ha sido enviada a
  consulta" (no "¡!", no final period).
- **LV17 [R]** The "a la 1..." clear timer repeats every 2 s until the next
  step, re-clearing and scrolling the feed.
- **LV18 [B]** The bid error is a 2.5 s tooltip on an empty div: invisible to
  assistive tech, easy to miss.
- **LV19 [B]** Accessibility: users button and panel close are `div`s with
  click only; no `aria-live` on price/feed; no focus management.
- **LV20 [?]** Terms are skipped when the user has a pre-offer
  (`warranty === true`); after accepting, the bid sends the amount current
  at accept time, not at press time.
- **LV21 [R]** Ranking shows no amounts; no empty state.
- **LV22 [?]** Any 403 (e.g. stale token on L2/L4) logs out and clears all
  localStorage, including terms records.
- **LV23 [R]** Ignored frames: `extra.time`, `room.stats`, `bid.resumen`.
  `JSON.parse` is unguarded.
- **LV24 [R]** "USD" is hard-coded; `currency` is ignored.
- **LV25 [?]** `activeLiveAuction` comes from the client clock vs
  `date_hour`, not from the server; a late server start still shows "LIVE"
  with the button enabled.
- **LV26 [R]** The feed grows without bound; every bid plays a sound (own
  bids included).

---

## 12. Open questions for `/speckit-clarify`

1. **LQ1** — Entry rules: add a server-side session check (guest →
   `/auth/login?returnUrl=/en-vivo/{uid}`) like the 029 page? Refuse
   sanctioned users (the token helper already refuses them)? What does a
   guest/sanctioned/closed-auction visitor see?
2. **LQ2** — Balance (LV2): keep "dialog + redirect on Aceptar only", or
   implement the 60 s redirect the copy promises? Keep fail-open on errors?
   Check balance before connecting instead of after?
3. **LQ3** — Reconnection (LV11): reproduce "3 errors → home" or use the
   plp-fend `ReconnectingSocket` (fresh token per attempt, backoff, visible
   "connection lost / Reintentar" state) as decided for 029?
4. **LQ4** — Hammer clock resync (LV3, LV4, LV8): fix so a late joiner and a
   resumed auction see the correct bar, or reproduce?
5. **LQ5** — Bid lock (LV5, LV6): release on channel loss and after a
   timeout, and ignore presses without a known next amount (029 decision),
   or reproduce?
6. **LQ6** — Mask (LV7): keep "Procesando datos..." for loading and after
   `bid.stop`? What error/empty state for a failed detail or a silent
   socket (029 used a first-message time limit + retry)?
7. **LQ7** — Layout switch (LV9): keep two layouts at **992 px** but render
   them with CSS (one state), or keep a JS switch?
8. **LQ8** — Result modal (LV12, LV13): keep "close → home"? Keep the
   comment form for 1st place with `POST /comment/ {message}`? Confirm the
   backend links the comment to the user/auction. Snackbar copy/duration?
9. **LQ9** — Pre-start countdown (LV10): add days or keep `HH:MM:SS`
   wrapping at 24 h? (The detail flips 60 s early, so normally < 1 min.)
10. **LQ10** — Terms storage: confirm the cross-app key
    `pasalaposta-storage.online.{companySlug}` and Lima-date value must be
    reproduced byte for byte (shared with the Angular app during the
    migration).
11. **LQ11** — Terms skip (LV20): keep "pre-offer holders never see the
    terms"? Send the amount at press time or at accept time?
12. **LQ12** — Sounds: copy `INICIO-AUCTION.mp3`; play on own bids too
    (LV26)?
13. **LQ13** — A QA capture of the `/ws/live/{id}/` contract (payloads of
    `bid.time`, `bid.new`, `bid.close`, `bid.error` texts, behaviour for a
    closed or not-started auction, guest token answer) is needed: a blocking
    gate before the realtime slices, as in 029? Who provides the account and
    a live QA auction?
14. **LQ14** — 403 handling (LV22): plp-fend session invalidation (clear
    cookie, login with returnUrl) instead of the global logout?
15. **LQ15** — SEO: title "Subasta en vivo | Pasa La Posta" + description;
    add `robots: noindex` (session page)?
16. **LQ16** — Wake lock: Angular keeps the screen awake app-wide (NoSleep).
    Add a Screen Wake Lock to the live page?
17. **LQ17** — Accessibility (LV18, LV19): may the port add keyboard access,
    an `aria-live` region for price/feed/errors and show the bid error in a
    visible status instead of a 2.5 s tooltip?
18. **LQ18** — Progress bar: re-implement with CSS (same 60/40 px, lime on
    `#808080`, linear 9 s) instead of adding progressbar.js (constitution VI
    library audit)? Same for perfect-scrollbar (native scroll).
19. **LQ19** — Balance dialog vs plp-fend `NoCreditDialog`: reproduce the
    live copy/link (500 px, blurred backdrop) or unify?
20. **LQ20** — Result modal reuse: move the 029 result modal to a shared
    module (e.g. `features/auctions/components/result/`) and parameterize
    the heading and actions, or duplicate it in the live feature?

---

## 13. Proposed slicing (work units ≤ ~400 changed lines)

Feature folder `features/live-auction/` (public `index.ts`, `server.ts`),
route `app/(standalone)/en-vivo/[uid]/page.tsx`, handlers under
`app/api/auctions/online/[uid]/`.

| # | Slice | Content | Tests |
|---|---|---|---|
| S1 | Route + shell | page (uid validation, metadata, session rule per LQ1), standalone layout, desktop/mobile CSS skeleton, mask, header (image + "Subasta con precio mínimo"), mapper field `considerReservationPrice`, assets (`rec.png`, `INICIO-AUCTION.mp3`) | page test, mapper test |
| S2 | Route handlers | `live-channel` (detail → id → token → `…/live/{id}/?token=`), `allowed` (`/products/{uid}/allowed/`), `comment` POST | `startLocalApi` route tests |
| S3 | Frames + reducer + store | `live-frame.ts` parser, `live-reducer.ts` (frames, clock, steps, request, error, result), keyed timers, `live-store.ts` provider/hooks | pure reducer + store tests |
| S4 | Channel hook | `use-live-channel` (credential query, `ReconnectingSocket`, status → store, send seam), connection notice per LQ3 | fake `WebSocketImpl` tests |
| S5 | Feed + pre-start | "Comenzó la subasta", bid/reserve items, enter animation, auto-scroll, sounds, pre-start countdown + start sound | component tests |
| S6 | Hammer clock | `.updown` bar with steps, CSS progress bar (60/40 px), timings | fake-timer tests |
| S7 | Ranking + counters | desktop ranking column, counters, commission line, mobile users panel | component tests |
| S8 | Bid flow | button (desktop/mobile variants), lock, terms-of-the-day (`online.` prefix in `terms-acceptance.ts`), `CompanyTermsDialog`, "No se pudieron cargar…" alert, bid error tooltip/status | flow tests |
| S9 | Balance | allowed query, "Saldo insuficiente" dialog, redirect rule per LQ2 | tests |
| S10 | Result | result modal reuse/extraction, live heading, comment form + mutation, navigation to `/` | tests |
| S11 | Polish | a11y (LQ17), wake lock (LQ16), responsive QA at 1440/1024/768/375 | — |

Gate: S3–S10 realtime behaviour depends on the LQ13 capture.
