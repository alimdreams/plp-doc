# Source map — legacy Angular "multiple auction room" (`/sala-subasta-multiple/{slug}`)

Feeds `specs/029-sala-subasta-multiple` (proposed). Cite it there as "map §n".
The risks and observations in §13 are numbered **MR1–MR24**. The open questions
for `/speckit-clarify` are in §14 (**Q1–Q20**).

> Legacy repo: `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend`.
> Paths below are relative to `src/`. Module root
> `app/main/modules/front/multiple-auction/` is abbreviated **`ma/`**.
> Path aliases: `@app/*` = `src/app/main/core/*`, `@core/*` = `src/@core/*`.
> Written 2026-11-02.

---

## 0. Baseline, method and TL;DR

### 0.1 Baseline

- Branch `feature/live`, HEAD `9cffef03` (2026-10-12 "Update fixes"). `git status`
  is **clean**: no uncommitted work, no stash. `origin/main` (`0d0902b6`) and
  `origin/develop` (`3c5e0bb3`) are merges of this same HEAD. No branch has
  commits after 2026-10-12. Everything below is committed code.
- Commits that touch the module after the 017 baseline (`ec5987cf`,
  2026-09-24): `0baf048f` (terms checkbox in the room aside, later removed),
  `eea8aa70`, `d8d30c0e`, `2f3e993a`, `abf61d94` (entry checks moved to the
  detail + guard rewrite + new `MultipleAccessService`), `d74c630a`,
  `9cffef03`. `git diff ec5987cf HEAD -- ma/` = 8 files, +207/−255.
- **Work that the request describes but that is NOT in the Angular repo.** I
  checked for three items: "swiper removal from the multiple auction-aside
  panel", an "intermittent *Mejorar oferta* click fix", and "terms on
  bid/improve offer in /en-vivo".
  - At HEAD the aside **still uses `<swiper-container>`**
    (`ma/auction-aside/index.component.html:11-169`).
  - No commit changes the "Mejorar oferta" click logic after `abf61d94`.
  - Terms-per-bid exist only in the **online live** module `live/`
    (`87c90a7b`, `live/index.component.ts:492-515`, `live/index.service.ts:46-50`).
  - Whatever was meant may live in plp-fend (`d0630d3` "Fix subastas
    multiples" touched `right-card.tsx` / `participate-button.tsx`) or in
    someone's local copy. This map documents **Angular HEAD**. The swiper
    decision and the stuck-button cause (§5.2, MR4) are raised as **Q9**
    and **Q6**.
- Production probe 2026-11-02, **GET only, no session**:
  - `GET /multiple/` gave the company slugs `1-subasta-maquimas`,
    `18-subasta-concyssa`, `19-subasta-concyssa` and `transportes-maria`.
  - `GET /multiple/{slug}/room/`, `GET /multiple/{slug}/online/` and
    `GET /multiple/{uid}/token/` all answer **403** `{"detail": "Las
    credenciales de autenticación no se proveyeron."}`.
  - Every room payload shape below therefore comes **from code only**. It
    is not observed data (MR1).

### 0.2 TL;DR

- One route, `/sala-subasta-multiple/:slug`. `slug` is the **company slug**,
  so one room holds every lot of that company's multiple auction. The route
  is lazy-loaded and has a functional guard. It has **no site header or
  footer**: the room is full-screen.
- Guard: session → terms accepted today (localStorage, per slug, Lima day) →
  `GET /multiple/{slug}/allowed/` `has_balance`. A missing session sends the
  visitor to `/auth/login?returnUrl=…`. Anything else falsy or failing sends
  them to `/subastas-multiples`.
- Data:
  1. `GET /multiple/{slug}/room/` gives the lot list (Bearer).
  2. `GET /multiple/{firstLot.uid}/token/` gives `{token}`.
  3. A **native WebSocket** opens at
     `wss://api.pasalaposta.com/ws/multiple/{slug}/?token={token}`. It goes
     through a hand-rolled `ReconnectingWebSocket` (fixed 5 s retry, no
     limit, same token).
  4. Side drawers fetch `GET /multiple/{uid}/` on demand.
  5. The "connected users" popup polls `GET /multiple/{slug}/online/`
     every 20 s.
- Realtime: one socket for the whole room. Frames are
  `{type, auction_id, message}`. The room handles 10 server event types
  (§3.3). There is one client frame: `{type:'bid.create', auction_id,
  message: amount, terms: true}`.
- Lot states come from REST `auction_state`: 1 upcoming, 2 in progress,
  3 live, 4 finished. The socket only ever moves a lot from 3 to 4. Transient
  overlay flags sit on top of the state: `stop` ("Esperando"), `extraTime`
  (timer gif for 6 s) and `close` (hammer "Cerrando lote" for 8 s, then
  state 4).
- One action: **"Mejorar oferta"** sends the server-provided next amount.
  There is no amount input, no confirmation and no client validation. There
  is one global `isSubmitting` lock for all lots. Errors arrive as
  `bid.error` and show a modal alert after 1 s with the server's text.
  After close, the button becomes **"Ver resultados"**, which opens the
  per-user result modal.
- Nothing in plp-fend implements the room yet. The entry flow that leads to
  the room (028) and the realtime base (`core/realtime/reconnecting-socket.ts`,
  the pre-offer channel route pattern) already exist and are reusable (§12).

---

## 1. Route, guard, shell, title/meta

### 1.1 Route

- `app/app-routing.module.ts:225-236`:
  - `path: 'sala-subasta-multiple'`;
  - `data.title = 'Sala de subasta Online - Múltiple | Pasalaposta'`;
  - `data.description = 'Bienvenido a Pasa La Posta! La Mejor plataforma de subastas online de carros, camiones, chatarra, maquinaria pesada, etc.'`;
  - `loadChildren` imports `ma/index.module.ts`.
- `ma/index.module.ts:40-49`: the only child is `':slug'`, with
  `component: IndexComponent`, `canActivate: [MultipleAuctionsGuard]` and
  `resolve: {data: MultipleService}`.
  - There is no `''` route and no `'**'` redirect, so
    `/sala-subasta-multiple` with no slug matches nothing. The app's
    wildcard decides what happens.
  - The resolver (`ma/index.service.ts:29-40`) only stores `route.params` in
    `routeParams`. It resolves nothing.
- Title and meta: `app/app.component.ts:95-127` reads the deepest route's
  `data.title/description` on each `NavigationEnd` and calls
  `metaService._init`. The room has no OG/canonical of its own.
- Query and fragment owned by the room: `?tabId={lotId}#{slideIndex}` (§7.4).

### 1.2 Guard (`ma/multiple-auctions.guard.ts:13-37`, functional `CanActivateFn`, async)

```
slug = route.params.slug
if (!commonService.getUser())                      -> /auth/login?returnUrl={state.url}
if (!slug || !accessService.hasAcceptedTerms(slug)) -> /subastas-multiples
try { {has_balance} = GET multiple/{slug}/allowed/ ; has_balance ? enter : /subastas-multiples }
catch                                                -> /subastas-multiples
```

- `getUser()` is localStorage `user` (`app/main/core/services/common.service.ts:66-68`).
- `hasAcceptedTerms(slug)` (`ma/multiple-access.service.ts:43-48`) holds when
  the stored value equals today's Lima date.
  - Key: `pasalaposta-storage.multiple.{slug}`.
  - Value: the JSON string `"YYYY-MM-DD"`, through ngx-webstorage.
  - Same contract as 028 data-model §4. plp-fend already implements it in
    `features/auctions/lib/terms-acceptance.ts`.
- `getAllowed` (`ma/multiple-access.service.ts:27-33`) →
  `GET {api}/multiple/{slug}/allowed/` → `{allowed, terms_enabled?,
  has_balance?}` (`ma/index.interface.ts:176-180`). Only `has_balance` is
  read. A missing value counts as false (fail closed).
- There are **no dialogs** in the guard. The only path that shows a
  message is the detail's "Participar Ahora" (028). A visitor who types the
  URL without meeting the rules is silently redirected (MR16).
- The comment at `ma/multiple-auctions.guard.ts:8-12` says the guard
  "repeats [the detail checks] so the room can't be opened by typing its
  URL".
- **Conflict with plp-fend's constitution.** Principle V and Bitácora #6
  say `MultipleAuctionsGuard` is preserved as "always returns `true`". That
  described the pre-`abf61d94` guard and is now stale → **Q1**.

### 1.3 Shell

- The room template (`ma/index.component.html`) does **not** render
  `<app-toolbar>`, `<app-footer>` or `<app-menu-mobile>`.
- `app.component.html` is a bare `<router-outlet>`, and every other page
  renders the layout itself. So the room is a full-viewport app: `:host`
  is `height: 100vh` (`ma/index.component.scss:3-7`).
- App-wide side effects that also apply here:
  - NoSleep wake lock enabled on app start (`app/app.component.ts:59-79`);
  - the Bearer interceptor (§2.1).

---

## 2. HTTP data

### 2.1 Transport and auth

- `HttpTokenInterceptor` (`app/main/core/interceptors/http.token.interceptor.ts:24-43`)
  adds `Authorization: Bearer {localStorage token}` whenever a token exists.
- On **any 403** it calls `commonService.failedRequestCode()`
  (`common.service.ts:76-85`):
  1. `GET /auth/logout/`;
  2. then `storage.clear()`, which also wipes the terms acceptance records;
  3. then `window.location.href = '/'` after 300 ms.
- Base URLs (`environments/environment*.ts`):

  | Environment | `api` | `socket` |
  | --- | --- | --- |
  | prod | `https://api.pasalaposta.com/api` | `wss://api.pasalaposta.com/ws` |
  | QA / dev | `https://qa-api.pasalaposta.com/api` | `wss://qa-api.pasalaposta.com/ws` |

  plp-fend: `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SOCKET_URL` (constitution
  env table).

### 2.2 Endpoints (`app/main/core/services/api/api.service.ts:143-157`)

| # | Method + path | Auth | Caller | Request | Fields actually read | Errors |
|---|---|---|---|---|---|---|
| E1 | `GET /multiple/{slug}/allowed/` | Bearer | guard (`multiple-auctions.guard.ts:31`) | — | `has_balance` | any throw → `/subastas-multiples` |
| E2 | `GET /multiple/{slug}/room/` | Bearer (prod 403 without) | `MultipleService.getAuctions` (`ma/index.service.ts:80-92`) | — | array of lots; see §2.3 | caught in `getAuctions` (`ma/index.component.ts:220-224`): `console.error`, loader off, **empty state** shown (MR17) |
| E3 | `GET /multiple/{uid}/token/` | Bearer (prod 403 without) | `MultipleService.token` (`ma/index.service.ts:133-137`) with **`auctions[0].uid`** (`ma/index.component.ts:216`) | — | `token` | same catch as E2: lots render, but `loadingSocket` stays false, so "Cargando..." stays on every card and on the aside forever (MR17) |
| E4 | `GET /multiple/{uid}/` | public (017 detail endpoint) | `MultipleService.byId` (`ma/index.service.ts:139-148`) for the three side drawers | — | `name`, `lot_number`, `details` (HTML), `auction_media.data_sheet`, `auction_media.video_url`, `auction_media.images[].image` | `.catch` → `handleError()`: loader closed + alert `"Error al procesar los datos"` (`ma/index.component.ts:359-362`) |
| E5 | `GET /multiple/{slug}/online/` | Bearer (prod 403 without) | `MultipleService.getParticipants` (`ma/index.service.ts:98-110`) | — | `[{user, online, bids}]` (`online` unused) | first load: `console.warn` only, so "Cargando..." stays forever (MR14); poll errors become `[]` |
| — | `wss://…/ws/multiple/{slug}/?token={token}` | token in query | `MultipleService.init` (`ma/index.service.ts:42-61`) | — | §3 | §3.4 |

Unused but defined: `sala` (`/multiple/{slug}/company/`), `canParticipate`
(`/multiple/{slug}/can-participate/`), `comment.uri` through
`MultipleService.addComment` (`ma/index.service.ts:127-131`), `getRoomSlug`.
None of them is ported.

### 2.3 Room lot shape (`ma/index.interface.ts:3-70`; read sites cited)

`buildAuctionList` (`ma/index.service.ts:112-125`) keeps every field and then:

- **replaces `auction_media` with `{main_image}` only**;
- sets `ranking: []` and `stop: false`;
- sets `formattedDateHour = "{date part of date_hour} {end_hour}"`
  (`ma/auction-utils.ts:5-14`), for example `"2026-11-02 15:30:00"`.

| Field | Used for |
|---|---|
| `id` (number) | the key for every socket event `auction_id`, `data-id`, `tabId` |
| `uid` | E3 (first lot only), E4 |
| `name` | card `h3`, aside `h1`, drawer title (from E4) |
| `lot_number` | "Lote: N" (card, aside, drawers from E4) |
| `auction_state` | 1/2/3/4 (`ma/index.interface.ts:136-141`) |
| `date_hour`, `end_hour` | `formattedDateHour` → aside countdown and the red pulse (§4.4) |
| `base_price` | card "Precio base" and the `prices.base` fallback in `setRanking` |
| `warranty_price` | card "Garantía: USD {raw}" (no pipe) |
| `fee.name` | card fee line |
| `auction_media.main_image` | card image (lazy) |
| `company.logo` | aside logo |
| `streaming_url` | aside video button and the streaming modal |
| `currency`, `visits`, `participants`, `total_offers`, `category`, `brand`… | **not read** (USD is hard-coded, MR19) |

Client-only fields added later: `prices{increment, base}`, `ranking`,
`rankingTop`, `reservePriceMessage`, `auctionResult`, `stop`, `close`,
`extraTime`.

### 2.4 Polling / caching

- There is no REST polling of lots: lot state changes **only** through the
  socket.
- E5 polls every **20 000 ms** while the participants popup is open
  (`ma/participants-modal/index.component.ts:47-67`), through `switchMap`.
- No caching anywhere. E4 is re-fetched on every drawer open.
- **Visibility reload** (`ma/index.component.ts:527-538, 557-562`): if the
  tab was hidden for **≥ 5000 ms**, coming back runs
  `location.reload()` (once per component instance). That is how the room
  "resyncs" after sleep.

---

## 3. Realtime

### 3.1 Transport

- **Native browser `WebSocket`**, wrapped twice:
  - `ma/websocket.service.ts:1-54` (`WebSocketService`, provided by the
    room module and also imported by `live/`);
  - `app/main/core/services/reconnecting-websocket.ts:1-115`.
- `ReconnectingWebSocket` behaviour:
  - Open timeout **3000 ms**: the socket is closed if it has not opened.
  - After any non-forced close it reconnects every **5000 ms forever**,
    with the **same URL**, so the **same token**. There is no backoff and
    no jitter.
  - `send()` **throws** `INVALID_STATE_ERR : Pausing to reconnect
    websocket` while `ws` is null (`reconnecting-websocket.ts:96-103`).
- `WebSocketService.connect(url, maxReconnectFailures = 0)`: the room passes
  no limit (`ma/index.service.ts:44-46`), so the "reconnect limit" callback
  never fires.
- `onMessage` uses `JSON.parse(response.data)` (`ma/websocket.service.ts:35-39`).
  It is not wrapped in try/catch, so a malformed frame throws.
- `onError` **replaces** the service's own `onerror` handler and only does
  `onErrorSocket.next(true)` (`ma/index.service.ts:56-58`). Nobody subscribes
  to `MultipleService.onErrorSocket`, so **errors and disconnects are
  invisible to the user** (MR3).
- `close()` on destroy (`ma/index.component.ts:524`).

### 3.2 Connection sequence (`ma/index.component.ts:182-225, 227-309`)

1. `loadingAuctions$ = true` → full-page spinner (§6.1).
2. E2. If the list is empty, the store keeps `auctions: []` and the empty
   state shows.
3. `setAuctions` puts the list in the store.
   - `activeAuctionId` = `?tabId` when it matches a lot id, else the first
     lot.
   - The URL is rewritten to `?tabId={id}#{fragment}`.
4. The red-pulse timer is armed with the **first** lot's
   `formattedDateHour` (§4.4).
5. E3 runs with the first lot's uid, then `initSocket(token, fragmentIndex)`.
6. `loadingAuctions$ = false` (finally).
7. Every incoming frame emits `dataReceived$`. After **1000 ms without
   frames** (debounce) the room:
   - sets `loadingSocket$ = true` (removes the "Cargando..." overlays and
     mounts the aside swiper);
   - calls `scrtollToSlide(fragmentIndex)`. It only acts when the
     fragment index differs from the last applied one. After 100 ms it
     emits `setIndexSlideChange({id: activeAuctionId, index})`.
   - **The UI unlocks only after the server has pushed at least one frame**
     (MR2).

### 3.3 Events (envelope `{type, auction_id, message}` → `{type, auction_id, data}`; `@core/interfaces/index.ts:79-94`)

| Event | Payload (`data`) | Handler | Mutation |
|---|---|---|---|
| `bid.amount` | number = **next bid amount** | `ma/index.component.ts:240-245` → `updatePriceIncrement` (`ma/multiple-auctions.service.ts:101-127`) | `prices = {increment: total, base: 0}` — **resets `base` to 0** (MR5) |
| `bid.ranking` | `Ranking[]` = `{alias, amount, number, created_at}` (number = count of that bidder's bids) | `:256-259` → `setRanking` (`:129-164`) | `ranking`; `prices.base = ranking[0]?.amount ?? base_price`; `prices.increment` kept (or 0); `rankingTop = {first, second}` (alias/amount or nulls) |
| `bid.new` | — | `:253-255` | `isSubmitting = false` (global) |
| `bid.error` | string (server text) | `:246-252` | after **1000 ms**: alert(data) (§5.3) + `isSubmitting = false` |
| `bid.stop` | — | `:260-265` → `setStop(true)` (`:221-254`) | `stop = true` immediately |
| `extra.time` | string = new **end hour** (`HH:mm:ss`) | `:266-277` | `updateAllFormattedDateHour` (`end_hour`, `formattedDateHour`; if that lot is state 3 it re-arms the red pulse target); `setExtraTime(true)` → `extraTime = true`, back to false after **6000 ms**; `setStop(false)` → `stop = false` after **3000 ms** |
| `bid.close` | `AuctionResult` = `{amount, ranking, reservation_price, auction_id?}` — **this user's** result | `:278-281` → `closeAuction` (`:327-340`) | `setStop(false)` (3 s delay); `setResult` (`auctionResult`); `setClose` → `close = true` now, then after **8000 ms** `auction_state = 4` and `close = false`; **plus `countdownControlService.pauseCountdown()`** (global, MR6) |
| `room.stats` | `Stats` = `{buyers, offers, lots, user_participated?: number[]}` | `:282-285` → `setStats` | `stats$`; the aside merges `user_participated` into a set that is **never rendered** (dead) |
| `bid.resumen` | `Stats` = `{buyers, offers, lots}` | `:286-289` → `setResumen` | `resumen$` → aside toolbar counters |
| `bid.message` | string (reserve-price message) | `:290-296` | sound `audioReservePrice` + `reservePriceMessage` on that lot |

- Not handled, silently ignored: `bid.time`, `bid.total`,
  `bid.participants`, `bid.offers`, and any unknown type.
- An unknown `auction_id` gives `console.warn` and no change.
- **Ordering**: no sequence numbers or timestamps, and no snapshot request.
  Lots are keyed by `auction_id`. `setStop(false)` and `setClose` capture
  the **array index** and write it later; safe because the list never
  reorders.
- Client → server (`ma/index.service.ts:63-78`):
  `{"type":"bid.create","auction_id":<id>,"message":<amount>,"terms":true}`.
  `terms` is the constant `true` (`ma/auction-aside/index.component.ts:142-146`):
  terms were accepted before entry.

### 3.4 Reconnection, errors, server clock

- Reconnection: §3.1, unlimited, 5 s, same token.
  - There is no UI state for "disconnected" and no resync of missed events.
  - The only resync is the ≥ 5 s hidden-tab reload (§2.4).
  - `loadingSocket$` never goes back to false (the `error:` branch of
    `init().subscribe` can never fire, `ma/index.component.ts:299-301`).
- **No server-clock sync.** The countdown uses `moment()` (the client clock)
  against `formattedDateHour` read as **America/Lima**
  (`@core/utils/date-tz.ts:5-12`).
  - The red-pulse timer instead uses `new Date("YYYY-MM-DD HH:mm:ss")`,
    which is the **browser's zone** (`ma/index.component.ts:212-213`, MR8).

---

## 4. State machines

### 4.1 Room

```
guard ─ok─▶ loadingAuctions (full spinner)
          ├─ E2 error/empty ─▶ EMPTY ("No hay subastas disponibles en este momento.")
          └─ lots ─▶ ROOM(socketPending: "Cargando..." overlays, no aside swiper)
                       └─ first frames + 1 s idle ─▶ ROOM(live)
ROOM ─ popstate ─▶ confirm dialog ─Aceptar─▶ /subastas-multiples ; ─Cancelar─▶ ROOM
ROOM ─ tab hidden ≥5 s then visible ─▶ full reload
```

There is **no "room ended" state**. When every lot reaches state 4, the room
just shows every card "Cerrado" and every button "Ver resultados".

### 4.2 Lot (`auction_state` + flags)

```
state 1/2 (upcoming/in progress): no ribbon, no price line, aside button EMPTY (no icon, no label;
          click → console.warn), countdown runs to end time (MR10)
state 3 LIVE: ribbon "En vivo", button "Mejorar oferta"
   ├─ bid.stop       → stop=true  → overlay "Esperando" (spinner)
   ├─ extra.time     → new end hour; overlay timer gif 6 s; stop=false after 3 s
   ├─ bid.close      → result stored; close=true → overlay hammer "Cerrando lote" (8 s); stop=false after 3 s
   │                   └─ +8 s → state 4
state 4 FINISHED: ribbon "Cerrado", aside countdown bar hidden, button red "Ver resultados" (search icon)
```

- Overlays render only while `auction_state === 3`, both on the card and on
  the aside slide.
- They are independent `position:absolute` layers, so "Esperando" and the
  hammer can stack for up to 3 s (MR11).
- A lot that is already 4 when the page loads has no `auctionResult`, so
  "Ver resultados" opens the modal with empty data (MR9).

### 4.3 Countdown (`ma/countdown/index.component.ts`, `ma/countdown/index.service.ts`)

- Input `eventDate` = `formattedDateHour` (end of the lot).
- It is shown **only in the aside**, only when `auction_state !== 4`, under
  "Cierra en:".
- The math:
  - `diff = moment(AppDateTz.getDate(eventDate)).diff(moment(), 'seconds')`
    (`:133-136`);
  - it splits into hours/minutes/seconds, with **hours unbounded** (no
    days: "50" hours is possible) and zero-padded (`:138-152`).
- `diff <= 0` at start, or `< 0` on a tick, gives `00/00/00` and stops
  (`:85-88, 106-108`).
- Ticks every 1000 ms (`interval`).
- Each changed unit animates with **gsap**, in sequence seconds → minutes →
  hours (each awaited, `:110-124`):
  - current digit `translateY 0 → 100%`;
  - next digit `-100% → 0`;
  - 0.5 s, `power2.inOut` (`:154-210`).
- When `eventDate` changes (`extra.time`), the countdown resets and restarts
  (`:61-67`).
- **Pause**: `CountdownControlService` is `providedIn: 'root'` with
  `pause$` / `resume$`.
  - **Any** `bid.close` calls `pauseCountdown()`, which sets
    `_paused = true` on **every** countdown instance. All slides are
    mounted, so that is every lot.
  - A paused countdown keeps returning the stale `diff`, so it freezes.
  - `resumeCountdown()` is **never called** (MR6).
  - The `console.log('Countdown paused'|'resumed')` calls are leftovers.

### 4.4 Last-hour red pulse (`ma/timer-utils.ts:1-72`, `ma/index.component.ts:158-180, 212-214`)

- Target = the **first lot's** end (`new Date(formattedDateHour)`, local
  zone). It is updated when `extra.time` hits a lot whose state is 3
  (`ma/multiple-auctions.service.ts:267-275, 388-396`).
- Every 1 s the difference is computed. On entering the last hour (≤ 3 600
  000 ms) **once**, it starts `timer(0, 30 000)` (the constant is named
  `SIXTY_SECONDS_IN_MS` but holds **30 s**). Each emission sets
  `cardRedBorder = true` for **4000 ms**.
- The timer stops at the original remaining time. Extensions do not restart
  it, because `isInLastHour` stays true (MR8).
- `cardRedBorder` applies the `animate` class to **every card whose state
  is 3** (`ma/auction-card/index.component.html:3-5`): a 4 px red border
  pulsing (§6.3).

---

## 5. User actions

### 5.1 Inventory

| Action | Where | Effect |
|---|---|---|
| Click a card (anywhere) | `ma/auction-card/index.component.html:6` → `handleClick` (`.ts:31-36`) | `setIndexSlideChange({id, index})`. The room sets `activeAuctionId`, smooth-scrolls the card into view (`block:'nearest'`), **opens the aside drawer** (mobile) and pushes `?tabId=…#index`. The aside does `swiper.slideTo(index)`. |
| Swipe / arrow / keyboard in aside | swiper `slideChange` (`ma/auction-aside/index.component.ts:208-235`) | same `setIndexSlideChange` as above |
| Description / Gallery / Ranking icons on card | `ma/auction-card/index.component.html:64-163` (`stopPropagation`) | §8.1 drawers (E4 + global loader) |
| "Mejorar oferta" | aside footer | §5.2 |
| "Ver resultados" | aside footer, state 4 | result modal (§8.2) |
| Video icon (when `streaming_url`) | aside date bar | streaming popup (§8.4) |
| "Usuarios Conectados" | fixed bottom-left | participants popup (§8.3) |
| Chevron (mobile only) | fixed top-right | opens aside drawer |
| Close "X" in aside toolbar (mobile only) | aside | closes aside drawer |
| "Volver" | top of list | `location.back()` → popstate → exit confirm (§5.4) |
| Browser back | — | exit confirm (§5.4) |

### 5.2 "Mejorar oferta" (`ma/auction-aside/index.component.ts:109-155`)

```
if (!auction || isSubmitting) return            // global lock (all lots)
switch auction_state:
  4 → open result modal with {...auction.auctionResult}
  3 → setSubmitting(true)
      bid({amount: auction.prices.increment, auction_id: auction.id, terms: true})
      Audio.audioOtherOffer()                    // plays on press, not on ack
      mark user_participated (never rendered)
  else → console.warn
```

- There is no confirmation dialog, no amount input and no client-side
  validation (the amount is whatever `bid.amount` pushed). Balance and terms
  are not re-checked: both happen before entry.
- The button is disabled while `isSubmitting`
  (`[disabled]`, `[attr.data-status]`, `.btn-primary-yellow:disabled` →
  bg `#d6d8e1`, pointer-events none).
- The lock is released only by `bid.new` (any) or `bid.error` (after 1 s).
- **Stuck-forever paths (MR4)**:
  1. `prices` undefined (no `bid.amount`/`bid.ranking` received yet for that
     lot): `auction.prices.increment` throws `TypeError` **after**
     `setSubmitting(true)`.
  2. Socket reconnecting: `send` throws after the lock is set.
  3. The server never answers.

  All three leave every lot's button disabled until reload. A disabled
  button that looks broken at random matches the "intermittent click"
  report.
- `prices.increment` may be `0` (`setRanking` defaults it), which sends
  amount 0.
- The price shown above the button, `USD {{prices.increment | number}}`,
  shows only when `state === 3 && prices.base` is truthy
  (`ma/auction-aside/index.component.html:122-128`). See MR5.
- Button classes (`:130-143`):
  - static `btn-primary-yellow w-100`;
  - `[class.btn-primary-yellow]` = state 3 (removes the yellow when not
    live);
  - `[class.btn-danger]` = state 4 **or** `auctionResult.ranking === 1`.
  - During the 8 s close window of a winning lot both classes apply, and
    yellow wins in source order: white text on lime (MR12).
- Icon: `add` (state 3) or `search` (state 4) through `mat-icon`. Label:
  "Mejorar oferta" / "Ver resultados".

### 5.3 Messages (exact copy)

| Trigger | Component / options | Copy |
|---|---|---|
| `bid.error` | `AppAlertDialogComponent`, width **375px**, `disableClose`, title default **"Mensaje"**, `hide=true` (only "Aceptar") (`ma/index.component.ts:461-471`) | the server string (unknown set; MR1) |
| Drawer fetch failure | same alert (`:359-362`) | `Error al procesar los datos` |
| Back/popstate | alert width **300px**, `disableClose`, `hideTitle=true`, "Aceptar" + "Cancelar" (`:141-156`) | `Estás a punto de salir de la sala de subastas. ¿Estás seguro?` |
| Drawer loading | `LoadingService.show()`: dialog 160×160, `disableClose`, panel `custom-modal custom-modal__confirm`, SVG ring spinner + title (`@core/components/loading/*`) | `Procesando...` |

There are no toasts or snackbars in the room (`MatSnackBarModule` is
imported but unused). `AppAlertDialogComponent` (`@core/components/alert-dialog/*`):

- `h1.title` (headline-medium 28px/500, Rubik) + 30×5 px `#3773fa` line;
- description as `innerHTML`, body-medium 14px, `#545c75`, centered;
- buttons "Aceptar" (`btn-primary rounded-full w-100`, `#2556f0`/white) and
  "Cancelar" (`btn-secondary`);
- "Aceptar" closes `true`, "Cancelar" closes `false`.

### 5.4 Exit guard (`ma/index.component.ts:116-139`)

- On **any popstate** `NavigationStart`, the room re-navigates to the
  current URL ("Little trick to force maintain the same url") and opens the
  confirm dialog.
- "Aceptar" navigates to `previousUrl`, **hard-coded `/subastas-multiples`**
  (`:54`, never updated). "Cancelar" stays.
- Note: every lot change already pushed a history entry with `location.go`
  (`:540-555`), so "back" never just steps to the previous lot. It always
  prompts (MR13).
- Leaving via any in-app link or a typed URL is **not** guarded. There is no
  `beforeunload`.

---

## 6. Components (template, copy, styles)

Tokens (`@core/scss/base/_vars.scss:8-118`):

| Token | Value | Token | Value |
|---|---|---|---|
| `--primary` / `--bg-primary` | `#e1fe2f` | `--secondary` / `--bg-brand1` | `#2556f0` |
| `--bg-brand2` | `#3773fa` | `--bg-error` | `#f93232` |
| `--bg-disable` | `#d6d8e1` | `--black` | `#212121` |
| `--white` | `white` | `--green` | `#42ae32` |
| `--txt-primary` | `#23252e` | `--txt-secondary` | `#545c75` |
| `--txt-secondary-brand` | `#2556f0` | `--gray-light` | `#e8e8e8` |
| `--gray-dark-six` | `#999999` | | |

Weights: medium 500, semi-bold 600, bold 700. Font `Rubik`. Root font size is
14px, so `rem(n)` = n/14 rem (`_mixins.scss:2-4`, `_reset.scss:116`).

Breakpoints (`@core/scss/base/_mixins.scss:166-230`):

| Name | `up` | `down` |
|---|---|---|
| sm | ≥576 | ≤575.98 |
| md | ≥768 | ≤767.98 |
| lg | ≥992 | ≤991.98 |
| xl | ≥1200 | ≤1199.98 |

### 6.1 Root (`ma/index.component.{html,scss}`)

- **Loading**: centered `three-quarter-spinner`, padding 80px 0
  (`.html:2-8`, `.scss:127-131`). The global spinner is 30×30 with a
  3.5px `#2556f0` ring (2px transparent top) spinning 0.5 s linear
  (`_global.scss:1937-1953`).
- **Empty**: `<img src="assets/images/auction-multiple/404-auction.svg">` +
  `<h1>No hay subastas disponibles en este momento.</h1>` (`.html:105-110`).
  - Padding 24 (40 24 from md). Image max-width 400 (500 from xl), centered.
  - h1 margin-top 30, title-large (18px/500/133%); from lg display-small-m
    (36px) weight 500 (`.scss:133-162`).
- `:host`: background `rgb(37 86 240 / 15%)` (light blue), width 100%,
  height 100vh.
- `.auctions-multiples`: flex row, gap 5px, 100% height.
- **List column** `.auctions-multiple__lists`:
  - width 100%, `overflow:auto`, padding 6 6 0; `flex:1` from md;
  - scrollbar hidden below md.
  - It is the lazy-image `scrollTarget`.
- "Volver" (`.html:19-24`):
  - `btn-primary-small rounded-full` → `#2556f0` bg, white, Rubik 500;
    overridden to 12px, padding 4px 12px (6px 12px from lg), gap 6,
    margin-bottom 10;
  - `chevron-left` icon 20×20 (sprite `assets/icons/google-fonts.svg:23-26`).
- **Grid** `ul.auction-multiple__grid`: `repeat(auto-fill, minmax(230px,1fr))`,
  gap 6 (3 from md). Each `li#auctionCard[data-id]` wraps `app-auction-card`
  with `[class.active]` when `activeAuctionId === id`.
- **Aside column** `.auctions-multiple__aside`:
  - from md: 350px fixed width;
  - below md: `position:fixed; inset:0 0 0 auto; width/height 100%;
    z-index 15; background white; transform translateX(100%); transition
    500ms all`, and `.active` sets translateX(0) (`.scss:34-54`).
- **Mobile switch** `.auctions-multiple__switch.summary`:
  - fixed top 10 right 0, z 5, bg `#e1fe2f`, padding 2, no border;
  - `chevron-left` 28×28 `#000`; hidden from md;
  - click → open aside (`.html:57-63`).
- **"Usuarios Conectados"** `.auctions-multiple__switch.participants`:
  - fixed bottom 24 left 0, column, padding 4, radius 0 10 10 0, bg lime;
  - text "Usuarios <br/> Conectados" 10px + `group` icon 24×24 `#000`
    (sprite `:73-77`);
  - visible at every width (`.html:64-74`, `.scss:74-84`).
- Three `app-auction-modal` drawers (DESCRIPTION, GALLERY, RANKING) with
  `[title]=auction.name`, `[lote]=auction.lot_number` from the last E4 fetch
  (`.html:77-102`).

### 6.2 `app-auction-card` (`ma/auction-card/*`)

Inputs: `auction`, `loadingSocket`, `cardRedBorder`, `index`, `scrollTarget`.
Output: `handleEventModal{key,id}` (`modalOpened` is declared and unused).

Structure (`.html`):

1. `article.auction-card` (click → slide change), with `[class.animate]`.
2. Overlays (`.box-loading`, absolute inset 0, z 10, `rgb(255 255 255 /
   60%)`; wrapper flex column centered; `p` margin-top 5, white bg,
   `_global.scss:1977-1999`):
   - `!loadingSocket` → spinner + "Cargando...";
   - `stop && state 3` → spinner + "Esperando";
   - `close && state 3` → `<app-auction-hammer>` (`<img
     src="assets/images/hammer.gif" width="80">`) + "Cerrando lote";
   - `extraTime && state 3` → `<img src="/assets/images/timer-2.gif"
     width="80">`.
3. Ribbon:
   - "En vivo" (state 3, bg `#3773fa`) or "Cerrado" (state 4, bg
     `#f93232`);
   - white, 65×22, line-height 22, 10px/500, centered;
   - absolute top 5 left 5, z 2, radius 10 0 16 0 (top-left 10,
     bottom-right 16).
4. `figure` image:
   - `lazyLoad=main_image`, default image = tiny base64 JPEG
     (`@core/utils/index.ts:159-161`);
   - 100%×**150px**, cover, center, top radii 8; margin-bottom 5.
5. "Lote: N" chip `.lote-card` at absolute left 4 top 28, z 1:
   - inline-flex, radius 6, 12px/500, text `#2556f0`;
   - 1px `#e1fe2f` border, bg `#edfba2`, padding 4 6 (`_global.scss:1966-1975`).
6. Service icons, a column at absolute right 2 top 3, gap 1. Each is a white
   pill: padding 3, radius 15, 1px `#3773fa` border.
   - Description: clipboard SVG 12×15 `#3773FA` (`.html:71-97`).
   - Gallery: image SVG 14×14 (`:109-130`).
   - Ranking: user SVG 10×15 (`:142-158`) + `({{ranking.length}})` (8px/500
     `#2556f0`, margin-left 5).
   - All are `div role="button"` with no keyboard handler.
7. `h3` name: 12.5px/500; container min-height 30, margin-bottom 5.
8. Divider: 1px `rgb(37 86 240 / 35%)`, margin 3 0.
9. Options row (flex space-between):
   - "Garantía: USD {{warranty_price}}" with a 24→17px Material bag SVG
     `#333` (`:183-191`);
   - "{{fee.name}}" with a piggy-bank SVG (`:200-209`); strong 10px,
     margin-left 5;
   - right: "Precio base:" (9px/500, block) + "USD {{base_price | number}}"
     (16px/600 `#23252e`, margin-left 3).
10. Divider.
11. Offer ticker, centered:
    - `assets/images/auction-multiple/icon-user.svg` 17×17 +
      14px-high clip box, white bg, padding 3 7;
    - with `rankingTop`: "1er postor: <span>{alias}</span>" and
      "2do postor:<span>{alias}</span>" (12px/500). Note: no space after
      "2do postor:", reproduce as is;
    - when both exist, `.active` animates `moveUp` 6 s linear infinite
      (0–35 % y 0, 50–85 % y −14px, 100 % 0);
    - without `rankingTop`: "Subasta cerrada" (state 4) / "Sin ofertas"
      (state 3) / nothing (1/2).
12. Footer, state 3 and `prices.base` only: `USD {{prices.base | number}}`
    as a 16px/600 centered lime-bg inline span with padding 0 5 (the
    `.finished` red variant can never apply because it sits inside a
    state-3 `p`). Footer padding-bottom 5.

Card frame (`.scss:15-99`):

- border 1px `rgb(225 254 47 / 25%)`, radius 16, white, pointer cursor;
- inner wrapper padding 5, column space-between, shadow `0 3px 6px
  rgba(0,0,0,.06), 0 3px 6px rgba(0,0,0,.1)`, radius 16, overflow hidden;
- `::before` 4.5px `#2556f0` border, opacity 0 scale .9, transitions .3 s.
  - Host `.active` (selected card) → opacity 1 scale 1.
  - `.animate` → 4px `#f93232` border, opacity 1, `pulse` 1.5 s infinite
    (scale 1 → .995 → 1, opacity 1 → .9 → 1).
- `@property --bg-angle`, `spin` and `move` keyframes are unused.

### 6.3 `app-auction-aside` (`ma/auction-aside/*`)

Inputs: `auctions`, `loadingSocket`. Outputs: `indexChangeSwiperEvent`
(declared but never emitted) and `closeAsideEvent(false)`.

- `!loadingSocket` → full overlay "Cargando...".
- Otherwise `<swiper-container init="false">` with **one slide per lot**,
  initialised in `ngOnChanges` when `loadingSocket` becomes true:
  - config `multipleSwiperConfig` (`@core/config/config-swiper.ts:144-164`):
    slidesPerView 1, `effect:'fade'` + crossFade, no loop, a11y on,
    keyboard (`onlyInViewport`), navigation
    `.auction-live-swiper-button-next/prev`;
  - all modules come from `swiper/element/bundle` registered in
    `app/app.module.ts:26`.
- Arrows: absolute top 50%, left/right 2px, z 1, `swiper-arrow-left/right`
  40×40 (sprite `:31-72`, lime circle + black arrow). They are hidden at the
  ends (`.swiper-button-disabled {display:none}`, `_global.scss:2025-2028`).
- Each slide holds:
  1. The same `stop` / `close` / `extraTime` overlays as the card
     (`.html:19-47`).
  2. **Toolbar** (always, from `resumen$`, initial zeros):
     - black bg, margin-bottom 5;
     - title "Resumen de las subastas" (13px/500 white centered, padding
       5 0, bottom border 1px lime);
     - close "X" (`close` icon `#000`, lime bg) shown below md only;
     - three columns "Compr." / "Ofertas" / "Cant. Lotes" with values
       `buyers/offers/lots` (labels 10px, values 12px, white, separators
       `rgb(145 138 138 / 70%)`).
  3. **Date bar** (state ≠ 4):
     - black bg, white, flex space-between;
     - "Cierra en:" (11px), padding 5;
     - `<app-auction-multiple-countdown>`;
     - when `streaming_url`: a 42px-high video button
       (`assets/images/video-play.svg`, 24px).
     - The `isLive$` toggle every **2500 ms** adds `is-live`, which
       fades/scales in (0.5 s) and shows a tooltip "En vivo"
       (`data-tooltip`, placement left: lime bg, `#212121` text, 13px,
       padding 5, radius 5, 6px arrow; `.scss:40-116`).
  4. Company logo, centered, max-width 168px, padding 4.
  5. Title: chip `.lote` "Lote: N" (12px/500 `#2556f0`, 1px `#90bdff`,
     bg `#eff5ff`, radius 6, padding 4 5) + `h1` name (global h1 =
     14px; margin-top 5). Padding 8.
  6. Content (`flex:1`, overflow auto, padding 8): `app-auction-users-list`
     (§6.5) with `ranking` and `reservePriceMessage`.
  7. Footer:
     - price line `USD {{prices.increment | number}}` (18px/500
       centered, state 3 and `prices.base` truthy);
     - full-width button (§5.2): `.btn` = Rubik 14px/500, padding 11 15,
       gap 12, inline-flex centered; yellow = lime bg `#e1fe2f`; danger =
       `#f93232`/white; disabled = `#d6d8e1`.
- Host: white, 100%×100%, the same double shadow, 1px `rgb(37 86 240 /
  35%)` border, `position:relative`.

### 6.4 `app-auction-multiple-countdown` (`ma/countdown/*`)

- Three items, flex gap 10. Each item is a lime `#e1fe2f` box (padding 2,
  radius 5, overflow hidden) around a 30×30 flip card with a perspective of
  1000px.
- Each digit: 16px, line-height 30, white on `#2556f0`, radius 5.
- Labels below (10px, centered): **"Hrs"**, **"Min"**, **"Seg."**.

### 6.5 `app-auction-users-list` (`ma/auction-users-list/*`) and `app-auction-users`

- Header (black, white, radius 10 10 0 0): **"Puesto" | "Seudónimo" | "Nro
  Ofertas" | "Oferta(USD)"**. Each cell is `width:33.33%` but there are 4
  of them, so flex shrinks them to 25% each.
- `reservePriceMessage` → green `#42ae32` banner, white, 12px/500 centered,
  padding 5 0.
- Rows:
  - `{idx+1}` (+ a trophy SVG on row 1, `.html:20-31`), `alias`, `number`,
    `amount | number`;
  - zebra `#f0f0f0` / white; fade-in 1 s;
  - cells padding 10, 11px, centered, ellipsis, nowrap;
  - `matTooltip` = `created_at | date:'HH:mm:ss'` (browser zone).
- Empty: **"No hay datos para mostrar"** (12px, padding 20 0).
- `app-auction-users` (ranking drawer) = `h3` **"Participantes"** (margin-bottom
  16) + the same list.

### 6.6 Other sub-components

- `app-auction-description`:
  - `h3` **"Descripción"**;
  - `innerHTML` of `auction.details` (p margin-bottom 12; ul disc,
    margin-left 10);
  - link **"Descargar ficha técnica"** → `auction_media.data_sheet`,
    `target="_blank"` (no `rel`);
  - the link is `#2556f0`, white, radius 8, padding 12 16, label 16px/600
    with a plus-circle SVG (`.html:10-20`).
- `app-auction-gallery`:
  - `h3` **"Galería de imagenes"** (sic);
  - `app-player` (YouTube, `height="180px"`) from `video_url`. Note:
    `getUrlVideo(null)` returns '', and the player then gets an empty id;
  - a 3-column grid, gap 16, of `<img>`. **Any** thumbnail opens the
    swiper modal at **slide 0** (`.ts:32-35`).
- `app-auction-swiper-modal`:
  - dialog width **781px**, panel `auction-swiper-modal` (container
    padding 0);
  - while open: `html.no-scroll` (`overflow:hidden`);
  - close: a 32px round `buttonface` button (`close` 16px);
  - swiper `multipleSwiperGalleryConfig` (`config-swiper.ts:244-258`):
    slide, speed 500, no loop, spaceBetween 26, navigation
    `.auction-live-modal-button-*`;
  - arrows 40px with a shadow, hidden at the ends; images 100%.
- `app-auction-hammer`: `<img src="assets/images/hammer.gif" width="80">`.
  - Its gsap timeline targets `.hammer`, which does not exist in the
    template: dead code.
  - The SCSS `draw/stand` keyframes are also unused.
- `app-participants` / `app-participants-modal`: §8.3.
- `app-streaming-modal`: §8.4.
- `app-live-dialog` (result): §8.2.

---

## 7. Responsive behaviour

### 7.1 Widths

Cards are computed from `minmax(230px,1fr)`:

| Viewport | Layout | List width (approx.) | Card columns | Aside |
|---|---|---|---|---|
| 1440 | 2 columns (md+) | 1440−350−5 (gap)−12 (pad)−6 (section pad) ≈ 1067 (−15 scrollbar) | **4** | 350px, always visible |
| 1024 | same | ≈ 651 | **2** | 350px |
| 768 | same (md starts at 768) | ≈ 395 | **1** | 350px |
| 375 | list only, full width ≈ 357 | 357 | **1** | full-screen drawer, hidden (translateX 100%), opened by chevron / card click |

### 7.2 Below md (≤ 767.98)

- The list scrollbar is hidden.
- The toolbar "X" and the chevron switch are visible.
- Grid gap is 6. "Volver" padding is 4 12.

### 7.3 Result modal and terms-style panels

- `modal-live-full-width` (`_components.scss:1270-1291`): below xl (≤
  1199.98) the result modal is full screen (100% w/h, container padding
  10). At 1440 it is 604px wide.
- The result message stacks in a column below xl.

### 7.4 URL sync

- `location.go('{path}?tabId={id}#{index}')` on load and on every slide
  change, only when the URL differs (`ma/index.component.ts:540-555`).
- `tabId` drives the highlighted card on load. The fragment drives the
  aside slide (applied after the socket settles, §3.2).
- They can disagree (an old fragment plus another `tabId`).

### 7.5 Aside after load

- **Initial slide**: the aside starts at slide 0. It moves to the
  fragment's slide only after the socket idle.
- The root singleton `indexSlideChange$` replays its last value on the next
  visit (MR15).

---

## 8. Drawers, popups and modals

### 8.1 Side drawers (`@core/components/auction-modal/*` + `AuctionModalService`)

- `section.auction-modal`: fixed, top/bottom 0, **right 0**, width
  **478px**, max-width 100%, white, 1px border, z 99.
  - Hidden: `translateX(100%)`. Shown: `translateX(0)`. Transition .25 s.
- Wrapper padding 35, `overflow-y:auto`, `max-height:100vh`.
- Close button: 32px round, `close` icon 27px.
- Content: chip "Lote: N" (`.lote`, margin-bottom 12) + `h1` title (18px,
  margin-bottom 16) + the projected content.
- Backdrop: a `div.bg-modal` appended to `body` (fixed, `rgba(0,0,0,.7)`,
  z 5); clicking it closes (`_general.scss:258-267`).
- There is no Esc handling and no focus management (MR20).
- Opening sequence (`ma/index.component.ts:364-408`):
  1. `LoadingService.show()` (§5.3);
  2. E4;
  3. on success, store the fetched auction and open DESCRIPTION / GALLERY /
     RANKING;
  4. on error, show the alert "Error al procesar los datos".
- The ranking drawer content is a **snapshot** from the store at open time
  (`rankingSelected`). It does not update live while open.

### 8.2 Result modal (`ma/result-modal-live/*`, opened from the aside, `.ts:161-171`)

- Dialog options: `disableClose`, width **604px**, panel
  `modal-live-full-width`, `data = {...auctionResult}`. When it is empty
  (lodash `isEmpty`): ranking 0, amount 0.
- Close: a 32px round `#e8e8e8` button with a 9.2px "X" SVG (`.html:1-17`).
- Image (centered, margin-bottom 20):
  - ranking 1 + `reservation_price` → `/assets/images/subasta/1.png`;
  - ranking 1 without it → `/assets/images/subasta/check.png`;
  - ranking 2 → `2.png`;
  - any other value → `3.png`.
- `h2` (24px/700):
  - 1 + reserve: **"¡Felicitaciones! Pasaste la posta y quedaste como
    PRIMER MEJOR POSTOR de la subasta."**;
  - 1 without: **"¡Enhorabuena! eres el mejor postor"**;
  - 2: **"Quedaste como SEGUNDO MEJOR POSTOR"**;
  - else: **"Lo sentimos no pasaste la posta, tu oferta fue superada."**
- Subtitle **"Tu mayor oferta fue de"** (16px `#797b7a`, margin-bottom 21).
- Price **"USD {amount | number}"** (44px/700 `#212121`, margin-bottom 16).
- Message (16px `#999999`, margin-left 10; mail SVG on ranking 1; column
  below xl; margin-bottom 35):
  - 1: **"Su oferta será evaluada por el vendedor y nos comunicaremos en
    breve con usted para informarle los pasos a seguir."**;
  - 2: **"Su oferta se mantendrá en espera y su garantía quedará retenida
    mientras se valida al primer mejor postor."**
- Host padding 10.

### 8.3 Participants popup (`ma/participants-modal/*`, `ma/participants/*`)

- Dialog options (`ma/index.component.ts:410-418`): width **350px**,
  `maxHeight 350px`, `hasBackdrop:false` (the page stays interactive), panel
  `modal-streaming` (container margin 0, padding 10, cursor move).
- Draggable: `cdkDrag` with root `.cdk-overlay-pane`.
- Every click opens **another** instance (MR14).
- Header: `h3` **"Usuarios en la sala"** (body-small-m 12px/500, body-large-m
  14px from md, `#23252e`, margin-bottom 12) + a 24px circled-X SVG
  (`.html:4-16`).
- Table:
  - **"N°" | "Seudónimo" | "N° Ofertas"**, first column 14%;
  - rows `{i+1}`, `user`, `bids`; zebra; cells padding 10 6, 11px;
  - "Cargando..." while loading; **"No hay usuarios conectados"** when
    empty;
  - `app-participants` max-height 216.

### 8.4 Streaming popup (`ma/streaming-modal/*`, opened from the aside `.ts:173-185`)

- Dialog options: width 350, `hasBackdrop:false`, `modal-streaming`,
  draggable.
- Content: the circled-X close + `app-player` 100%×200px **autoplay**
  (YouTube iframe API script appended to `body` on every player init,
  `@core/components/player/index.component.ts:32-41`).

---

## 9. Sounds, animations, accessibility, analytics

### 9.1 Sounds (`@core/common/audio.ts`)

Each sound creates an `<audio>` element and calls `play()` without a catch
(rejections are logged):

- `audioOtherOffer()` → `/assets/audio/OTROS LANCES.mp3` on **every own
  "Mejorar oferta" press**, before any ack;
- `audioReservePrice()` → `/assets/audio/SE LEVANTA PRECIO DE RESERVA.mp3`
  on `bid.message`.

No sound plays on close, win or other people's bids. plp-fend
`public/audio/` only has `start-auction-live.mp3`, so both files must be
copied.

### 9.2 Animations

- gsap flip countdown (§4.3; gsap is **not** a plp-fend dependency → Q15).
- Card pulse and select (`::before`), ticker `moveUp`, row `fadeInOut`.
- Aside: fade swiper, live tooltip blink (2.5 s).
- Drawer slide (.25 s); mobile aside slide (500 ms).
- Gifs `hammer.gif` and `timer-2.gif`.

### 9.3 Accessibility gaps (not to reproduce as gaps; flag for the spec)

- Clickable `div role="button"` without a tabindex or key handler:
  - card service icons;
  - the video button;
  - the participants and streaming close icons;
  - the clickable `article`.
- Images with `alt=""`, including the card main image and the company logo.
- No `aria-live` for prices, ranking, countdown or overlays.
- Drawers have no Esc and no focus trap.
- Overlay text has no status role.
- Swiper a11y and keyboard are enabled in the aside. Material dialogs trap
  focus.

### 9.4 Analytics

None in the module (no dataLayer pushes). GTM is global. The NoSleep wake
lock is app-wide.

---

## 10. External imports used by the module (what is used from each)

| Import | Used for |
|---|---|
| `@app/services/api/api.service.ts:143-157` | `auctionMultiple.{room,participants,ws,token,allowed,params}`, `company.params` (028 flow) |
| `@app/services/reconnecting-websocket.ts` | socket wrapper (§3.1) |
| `@app/services/common.service.ts` | `getUser` (guard), 403 logout |
| `@app/interceptors/http.token.interceptor.ts` | Bearer + 403 logout |
| `@core/interfaces/index.ts:79-94` | `SocketEventType` |
| `@core/common/audio.ts` | 2 sounds |
| `@core/config/config-swiper.ts:144-164, 244-258` | aside and gallery swiper configs |
| `@core/utils/date-tz.ts` | Lima → local for the countdown |
| `@core/utils/index.ts` | `defaultImage`, `isEmpty` (lodash), `objectKeys`, `getYoutubeID` |
| `@core/components/alert-dialog/*` | every alert/confirm |
| `@core/components/auction-modal/*` | the 3 side drawers |
| `@core/components/loading/*` | the "Procesando..." blocking loader |
| `@core/components/player/*` | YouTube player (gallery, streaming) |
| `ngx-zustand` (`MultipleAuctionsService`, root) | lot store + RxJS subjects |
| `ng-lazyload-image` (ScrollHooks) | card images |
| `@angular/cdk/drag-drop` | draggable popups |
| `gsap`, `moment`, `moment-timezone` | countdown |
| `auctions/components/modal-term` | only through `MultipleAccessService.requestTermsAcceptance` (detail flow, 028) — **not** used inside the room |
| Global SCSS | `_global.scss:1937-2047` (spinner, `.lote`, `.lote-card`, `.box-loading*`, `.modal-streaming`, swiper-disabled arrows, `.sw-socket`), `_general.scss:1-3,251-267` (`html.no-scroll`, `.auction-swiper-modal`, `.bg-modal`), `_components.scss:1270-1291,1348-1355`, `_material.scss:404-408`, `components/_button.scss:1-152` |
| Assets | `assets/icons/google-fonts.svg` ids `close`(:7) `search`(:15) `add`(:20) `chevron-left`(:23) `swiper-arrow-left`(:31) `swiper-arrow-right`(:50) `group`(:73); `assets/images/auction-multiple/{404-auction,icon-user}.svg`; `assets/images/{video-play.svg,hammer.gif,timer-2.gif}`; `assets/images/subasta/{1,2,3,check}.png`; the two mp3 files. **None exist in plp-fend `public/`.** |

Dead code in the module, not ported:

- `HOUR_END`, `ModalCategory.PARTICIPANTS`, `beta()`;
- `user_participated` / `hasUserParticipated`, `stats$` consumers;
- `ParticipantsModalDialog` form leftovers, `ResultLiveDialog.createForm`;
- `indexChangeSwiperEvent`, `modalOpened`, `onErrorSocket`;
- `resumeCountdown`, the gsap hammer, unused keyframes;
- `order-by-amount.pipe` (imports `Ranking` but is not used in the room).

---

## 11. Edge cases and quirks (decide: reproduce vs. fix)

Labels: **[R]** reproduce as legacy, **[B]** legacy bug (proposal: fix, needs
confirmation), **[?]** needs clarify.

1. [R] Lot shown with no price lines until the first `bid.ranking` (no
   `prices`).
2. [B?] MR5: a `bid.amount` after a `bid.ranking` zeroes `base`, which hides
   the card footer price and the aside next-bid line until the next
   ranking.
3. [B?] MR4: the global submit lock can stick forever (3 paths) → Q6.
4. [B?] MR6: one lot closing freezes every countdown → Q4.
5. [?] MR9: "Ver resultados" without a result (lot already closed on load,
   or a visitor who never bid) shows "Lo sentimos no pasaste la posta…" and
   "USD 0" → Q7.
6. [?] MR10: an empty, inert button for states 1/2 → Q8.
7. [R] MR11: overlays can stack (stop + hammer) for 3 s.
8. [B] MR12: a winning lot's button shows white on lime during the 8 s close
   window.
9. [?] MR13: history spam plus a forced confirm on back → Q10.
10. [B] MR14: participants popup — infinite "Cargando..." on a first-load
    error, and multiple instances.
11. [B] MR15: root-singleton state survives navigation (last slide index,
    stats, resumen).
12. [R] The "2do postor:" missing space; "Galería de imagenes" without an
    accent.
13. [R] `bid.error` alert is delayed 1 s.
14. [R] The hidden-tab reload threshold is 5 s.
15. [B] MR8: red-pulse target parsed in the browser zone; not re-armed on
    extension.
16. [R] Guard redirects silently (MR16).
17. [B] MR17: room/token load failures show the empty state or an endless
    "Cargando...", with no retry.

---

## 12. Reuse map in plp-fend (HEAD `d0630d3`, CodeGraph)

| Angular piece | plp-fend today | Gap |
|---|---|---|
| Entry flow ("Participar Ahora", 028) | `features/auctions/hooks/use-participation.ts:137-250` navigates with `router.push('/sala-subasta-multiple/{companySlug}')` (`:151, 185, 210`) — **no `tabId`/fragment** | none: this is the room's entry URL. The route itself does not exist (404 today) |
| `MultipleAccessService.hasAcceptedTerms` | `features/auctions/lib/terms-acceptance.ts:35-45` (`hasAcceptedToday`, same key/value) | reuse as is in the client-side guard step |
| `getAllowed` | `fetchMultipleAllowed` (`features/auctions/writes.ts:229-236`) + `app/api/auctions/multiple-rooms/[slug]/allowed/route.ts` | reuse server-side in the room page/guard |
| Session check / returnUrl | `core/auth/session.ts` `readSession`, `core/auth/return-url.ts:45` `loginHref` | `proxy.ts` matcher has no room path; decide where the guard lives (Q2) |
| `ReconnectingWebSocket` + `WebSocketService` | `core/realtime/reconnecting-socket.ts` (`getUrl` per connect, exponential 1–8 s + 500 ms jitter, **max 6 attempts → `failed`**, online/offline aware, status listeners) | policy differs from Angular's 5 s forever (Q3) |
| Token + WS URL | pattern: `app/api/auctions/online/[uid]/channel/route.ts` (server reads the session cookie, calls `/products/{uid}/token/`, returns `{mode:'live', url}` with `NEXT_PUBLIC_SOCKET_URL/preoffer/{id}/?token=`) + `features/auctions/realtime/preoffer-channel.ts` (`fetchChannelCredential`, `staleTime 0`) | new handler, e.g. `app/api/auctions/multiple-rooms/[slug]/channel` → room list (first lot uid) → `/multiple/{uid}/token/` → `{url: …/multiple/{slug}/?token=}` |
| Pure event reducer | `features/auctions/realtime/preoffer-reducer.ts` (parse `{type,message}` → typed message; unknown ignored) | new `room-reducer` for the 10 events (§3.3) incl. delayed flags (3/6/8 s) |
| `use-preoffer-channel.ts` (socket lifecycle + TanStack cache) | template for a `use-room-channel` hook; has `PREOFFER_TIMEOUT_MS` submit timeout | room has none (Q6) |
| ngx-zustand store | zustand 5 available (constitution I) | new room store |
| Countdown | `features/auctions/hooks/use-countdown.ts` (shared 1 s ticker via `useSyncExternalStore`) + `lib/countdown.ts` (60 s early "started" threshold, days) | ticker reusable; **math differs** (to the end time, hours unbounded, no threshold, pause) → new pure fn |
| `AppDateTz` | `features/auctions/lib/lima-time.ts` `parseLimaDateTime` (naive Lima → epoch) | reuse for `formattedDateHour` |
| `number` pipe | `features/auctions/lib/money.ts` `formatPrice`/`NUMBER_PIPE` (en-US grouping, 0–3 decimals, measured in 015 T075) | reuse; the room hard-codes "USD" |
| Alert dialog | `features/auctions/components/dialogs/alert-dialog.tsx` (Base UI, "Mensaje", Aceptar/Cancelar, fixed 400px) | needs width variants (375/300/500) and `hideTitle` |
| Description HTML | `detail-mappers.ts:30` `detailsHtml` (sanitized) + `shared/components/rich-text.tsx` | reuse with E4 |
| YouTube | `core/youtube.ts` `extractYoutubeId`, `shared/components/youtube-embed.tsx` | reuse for gallery/streaming |
| Swiper | `swiper@14` already used (`features/auctions/components/detail/gallery.tsx`) | gallery modal; aside depends on Q9 |
| `right-card.tsx`, `multiple-icons.tsx` (`CalendarIcon`, `OfferIcon`, `PlusIcon`) | detail-page pieces (017/028) | **not** room UI; the room icons come from the Angular sprite (§10) |
| Terms dialog (`company-terms-dialog.tsx`) | 028 | not used in the room (terms are pre-entry; bid sends `terms:true`) |
| Specs | 015 `contracts/realtime.md` (pre-offer), 017 (detail; room out of scope), 028 (entry flow, acceptance contract §4, room guard rule map §6.1) | 029 is the first realtime-room spec |
| `/en-vivo` | only `liveAuctionPath` (`features/auctions/constants.ts:198`); no live room built | nothing to share yet |

Missing entirely:

- the route `app/.../sala-subasta-multiple/[slug]`, outside the `(public)`
  layout because the room has no header/footer;
- the room/token/online/channel route handlers;
- the room store and reducer;
- every room component;
- the assets (§10);
- the constitution amendment (Q1).

---

## 13. Risks and observations

- **MR1** — The WebSocket payloads, the `bid.error` texts, the room list
  and the participants shape come only from code. Production rejects them
  without a session. A QA session capture is needed before the plan.
- **MR2** — The UI unlocks only after server frames followed by 1 s of
  silence. A server that sends nothing on connect leaves the room on
  "Cargando..." forever.
- **MR3** — Disconnects are invisible. `onErrorSocket` has no subscriber,
  and there is no status UI and no event resync.
- **MR4** — The global `isSubmitting` lock (all lots) has three
  stuck-forever paths (§5.2). This is the most likely cause of the
  intermittent "Mejorar oferta" report.
- **MR5** — `bid.amount` resets `prices.base` to 0. Correct display depends
  on the server sending `amount` before `ranking`.
- **MR6** — The global countdown pause on any `bid.close`, never resumed.
- **MR7** — The token is fetched once, with the **first lot's** uid. A
  reconnect reuses it. If the token expires, reconnects fail forever.
- **MR8** — The red pulse uses the local-zone parse, a 30 s interval (the
  name says 60) and the first lot only; extensions do not re-arm it.
- **MR9** — "Ver resultados" without data shows the losing copy with USD 0.
- **MR10** — An empty button for lots in state 1/2.
- **MR11** — Stacked overlays.
- **MR12** — Class collision on the winning lot.
- **MR13** — `location.go` pushes a history entry per lot change. Back is
  hijacked through popstate. Previous URL hard-coded.
- **MR14** — Participants popup: stuck loader on error, unlimited
  instances, 20 s polling per instance.
- **MR15** — Root-singleton store/subjects leak across visits.
- **MR16** — The guard redirects silently. On a direct visit without terms
  the user lands on the list with no explanation.
- **MR17** — Load failures look like "no auctions" or an endless loader.
- **MR18** — Any 403 (for example a stale token on E2/E5) logs the user out
  and clears the acceptance records (`storage.clear()`).
- **MR19** — "USD" is hard-coded everywhere. `warranty_price` is printed
  raw.
- **MR20** — Accessibility gaps (§9.3).
- **MR21** — Constitution Principle V / Bitácora #6 contradict the current
  guard.
- **MR22** — A full `location.reload()` after ≥ 5 s hidden. In Next, this
  re-runs the server guard (balance call) on every return.
- **MR23** — The swiper status is ambiguous (the request says it was
  removed; Angular HEAD still has it).
- **MR24** — gsap, moment, ngx-zustand, ng-lazyload and cdk-drag have no
  plp-fend equivalent. Constitution VI requires a Turbopack audit for any
  new library.

---

## 14. Open questions for `/speckit-clarify`

1. **Q1** — Amend constitution Principle V / Bitácora #6
   (`MultipleAuctionsGuard` "always true") to the current
   session → terms-today → `has_balance` rule?
2. **Q2** — Where does the guard live?
   - The session and `has_balance` checks can run server-side (page or
     `proxy.ts`).
   - The terms record is in localStorage, so it is client-only. Accept a
     client redirect after hydration, or move the acceptance record to a
     cookie (breaks the 028 cross-app contract)?
3. **Q3** — Reconnection policy: reproduce Angular (every 5 s forever, same
   token, no UI)? Or use plp-fend's `ReconnectingSocket` (backoff, 6
   attempts, fresh token per connect, `failed` state with a retry UI)? If
   so, what copy?
4. **Q4** — Reproduce the global countdown freeze on any lot close (MR6), or
   pause only the closed lot?
5. **Q5** — Reproduce `bid.amount` zeroing `prices.base` (MR5), or keep
   `base`?
6. **Q6** — The submit lock: keep it global across lots? Add a timeout or
   release on socket loss (MR4)? Guard against missing `prices` instead of
   throwing?
7. **Q7** — Result modal with no `auctionResult` (MR9): reproduce the
   "Lo sentimos… USD 0" copy, or hide/disable "Ver resultados"?
8. **Q8** — Button for states 1/2 (MR10): reproduce the empty inert button?
9. **Q9** — Aside per-lot panel: keep the fade swiper with arrows/keyboard
   (Angular HEAD), or the "swiper removed" variant mentioned in the
   request? If removed, what replaces lot navigation (card click only)?
10. **Q10** — History/back behaviour (MR13): reproduce the `?tabId=#index`
    push-per-change plus the forced confirm that always goes to
    `/subastas-multiples`? Or use `replaceState` and confirm only on
    leaving?
11. **Q11** — Keep the ≥ 5 s hidden-tab full reload (MR22), or resync via
    refetch + reconnect?
12. **Q12** — Participants popup: allow multiple instances and drag
    (`hasBackdrop:false`)? Fix the stuck loader (MR14)?
13. **Q13** — Currency: keep "USD" hard-coded and the raw `warranty_price`
    (MR19)?
14. **Q14** — Red pulse (MR8): keep "first lot, 30 s cadence, 4 s on, last
    hour", but parse in Lima?
15. **Q15** — Animations: is gsap allowed (Turbopack audit), or should the
    flip countdown and the drawers be CSS-only with the same timings?
    Keep the gifs as is?
16. **Q16** — Sounds: copy both mp3 files. Is a play failure on a blocked
    autoplay acceptable to ignore silently?
17. **Q17** — 403 on room endpoints: reproduce the global logout + redirect
    to `/` (MR18), or follow plp-fend's session invalidation (clear the
    cookie, go to login with `returnUrl`)?
18. **Q18** — Shell: confirm full-screen with no header/footer (new route
    group). SEO: confirm the title "Sala de subasta Online - Múltiple |
    Pasalaposta" + the description. Add `robots: noindex` (session-gated
    page, constitution IX)?
19. **Q19** — Accessibility: may the port add keyboard access, Esc/focus
    handling for the drawers and `aria-live` for prices/ranking (an
    improvement over parity)?
20. **Q20** — A WS/REST contract capture on QA with a test account (MR1)
    before `/speckit-plan`: who provides the account and a live room?

---

## 15. Suggested user stories and feature folder

- Spec folder: **`specs/029-sala-subasta-multiple`** (next free number after
  028).
- Feature folder: `features/multiple-auction-room/` (one per Angular
  module, constitution II). Its public entry point is `index.ts`.
- Route: `app/(room)/sala-subasta-multiple/[slug]/page.tsx` (a group
  without the site layout).
- Route handlers: `app/api/auctions/multiple-rooms/[slug]/{room,channel,online}`.

| Priority | Story | Covers |
|---|---|---|
| **P1 (MVP)** | US1 — Enter the room and watch every lot live | guard (§1.2), room load + empty/error (§2, §4.1), card grid (§6.2), aside per lot with countdown, ranking table, reserve message, summary counters (§6.3–6.5), socket + all 10 events + overlays (§3, §4.2), responsive drawer (§7) |
| **P1 (MVP)** | US2 — Improve the offer on a live lot | "Mejorar oferta" (§5.2), lock, `bid.error` alert, `bid.new`, sound, next-amount line |
| P2 | US3 — Lot closing and personal result | hammer/timer overlays, state 1→3→4 transition, "Ver resultados" + result modal copy and images (§8.2) |
| P2 | US4 — Lot information on demand | description / gallery (+ swiper modal) / ranking drawers with E4 + loader + error alert (§8.1, §6.6) |
| P3 | US5 — Room companions | participants popup with 20 s polling (§8.3), streaming popup (§8.4) |
| P3 | US6 — Navigation and attention cues | `?tabId=#index` sync, card ↔ aside selection, exit confirmation, hidden-tab reload, last-hour red pulse (§4.4, §5.4, §7.4) |
