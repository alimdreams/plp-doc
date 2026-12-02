# Data Model: Subasta en vivo

Types live in `features/live-auction/types.ts` (shared result types in
`features/auctions/types.ts`). Raw payloads are parsed defensively
(`isRecord`, `toText`, `toNumber` from `@features/auctions` mappers); nothing
here throws on a missing field. **Status: code-derived (map §2.3, §3.3) —
unverified until gate LQ13** (research R15, [capture/](./capture/README.md)).

## 1. Live auction — `LiveAuction` (server props)

Built on the server by `toLiveAuction(detail: AuctionDetail)`
(`features/live-auction/mappers.ts`) from `fetchAuctionDetail(uid)` (L1,
ISR 60 s) and passed to the client root. Never stored in the room store.

| Field | Type | Source (`AuctionDetail`) | Rule |
| --- | --- | --- | --- |
| `uid` | `string` | `uid` | matches `AUCTION_UID_PATTERN` (URL) |
| `id` | `number` | `id` | socket path (built server-side only) |
| `name` | `string` | `name` | desktop uppercase header, mobile title (ellipsis) |
| `startsAt` | `number \| null` | `startsAt` (`parseLimaDateTime(date_hour)`) | `null` → live at once |
| `mainImage` | `string \| null` | `mainImage` | header image; placeholder when `null` |
| `feeName` | `string \| null` | `feeName` | "{feeName} del valor de adjudicación." (empty name → line omitted) |
| `considerReservationPrice` | `boolean` | **new** `considerReservationPrice` (`consider_reservation_price === true`) | "Subasta con precio mínimo" band |
| `companySlug` | `string \| null` | `company.slug` | terms record key (`online` family) |
| `termsPdfUrl` | `string \| null` | `company.termsPdfUrl` | terms dialog PDF |
| `termsHtml` | `string` | `termsHtml` (sanitized `purchase_condition`) | terms dialog text |

`AuctionDetail` gains `considerReservationPrice: boolean` in
`features/auctions/detail-mappers.ts` (missing or non-`true` → `false`).
Not read: `base_price`, `currency`, `warranty_price` (USD hard-coded, LV24).

## 2. Per-visitor reads (TanStack Query, never in the store)

| Data | Query key | Source | Options |
| --- | --- | --- | --- |
| viewer (`hasPreoffer`, `standing`) | `["auctions","online",uid,"viewer"]` (`viewerQueryKey`) | existing `/api/auctions/online/[uid]/viewer` | existing (`retry: false`) |
| balance | `["auctions","online",uid,"allowed"]` | new `/allowed` | `retry: false`, `staleTime: 0`, `gcTime: 0`; `refetch()` at 60 s |
| channel credential | `["auctions","online",uid,"live-channel"]` | new `/live-channel` | `fetchQuery`, `staleTime: 0`, `retry: false` |
| comment | mutation | new `POST /comment` | — |
| live status (conditional) | `["auctions","online",uid,"live-status"]` | conditional `/live-status` | `fetchQuery`, `staleTime: 0`, `retry: false` |

## 3. Page load and connection (constitution IV unions)

```ts
type LiveLoad = { status: "success"; auction: LiveAuction } | { status: "error" };
// not-found → notFound() (never a LiveLoad); guest/sanctioned → redirect (never rendered).

type LiveConnection =
  | { kind: "idle" }                              // before the balance check passes
  | { kind: "connecting" }                        // includes waiting for the first frame
  | { kind: "open" }
  | { kind: "reconnecting"; attempt: number }     // "Reconectando…"
  | { kind: "failed" };                           // "No pudimos conectar con la subasta." + "Reintentar"

type BalanceCheck = { status: "checking" } | { status: "ok" } | { status: "blocked" };
// hook-local view of the allowed query; the store does not hold it (owner decision 2026-11-03).
```

`failed` comes from the wrapper's `failed`, the first-message limit (10 s
from the start of a connect attempt), or a `sanctioned` credential answer.
An `unauthenticated` credential answer sends the visitor to sign in.

## 4. Frames — `LiveFrame` (parsed, `realtime/live-frame.ts`)

Envelope (code-derived): JSON text `{"type": string, "message": unknown}`;
no `auction_id` (one socket per auction). Bad JSON, non-object, missing
`type`, payload of the wrong kind → `null` (FR-007).

| `type` | `message` (code-derived) | Parsed |
| --- | --- | --- |
| `bid.time` | number (seconds) | `{kind:"time", seconds}` (non-finite → `null`) |
| `bid.amount` | number | `{kind:"amount", amount}` |
| `bid.new` | `{alias, amount, avatar}` | `{kind:"new", alias, amount, avatar: string \| null}` (`amount` number or numeric string) |
| `bid.message` | string | `{kind:"message", text}` |
| `bid.ranking` | `[{alias, number, …}]` | `{kind:"ranking", rows: LiveRankingRow[]}` (rows without `alias` dropped; non-array → `[]`) |
| `bid.error` | string | `{kind:"error", text}` |
| `bid.total` | number | `{kind:"total", value}` |
| `bid.participants` | number | `{kind:"participants", value}` |
| `bid.offers` | number | `{kind:"offers", value}` |
| `bid.stop` | any / none | `{kind:"stop"}` |
| `bid.close` | `{ranking, amount, reservation_price}` | `{kind:"close", result: AuctionResult}` (empty/missing → place 0, amount 0, no reserve) |
| `extra.time`, `room.stats`, `bid.resumen`, unknown | — | `null` (ignored, LV23) |

Client → server (one frame): `{"type":"bid.create","message":<amount>,"terms":true}`.

## 5. Room state — `LiveState` (store, per mount)

| Field | Type | Initial | Notes |
| --- | --- | --- | --- |
| `connection` | `LiveConnection` | `{kind:"idle"}` | |
| `initSocket` | `boolean` | `false` | first frame of any type (map §3.2 step 5) |
| `activeLiveAuction` | `boolean` | `startsAt === null \|\| startsAt <= now` at creation | set by `closeTimerEvent` (LV25: client clock decides) |
| `stop` | `boolean` | `false` | `bid.stop`; cleared by a later `bid.new` (research R9) |
| `finished` | `boolean` | `false` | conditional fallback "Subasta finalizada" (R7) |
| `amount` | `number` | `0` | button shows `amount` ("USD 0" until the first `bid.amount`, reproduced; Angular ts:71) |
| `offers` | `FeedItem[]` | `[]` | never trimmed (LV26) |
| `ranking` | `LiveRankingRow[]` | `[]` | as received |
| `counters` | `{participants; totalOffer; ownOffers}` | zeros | Angular `participants`, `totalOffer`, `ownOffers` |
| `clock` | `{running: boolean; t: number}` | `{false, 0}` | idle seconds since the last offer |
| `attempts` | `{active, amount, message, hammer, text}` (Angular ts:79-85) | `{false, 0, null, false, false}` | hammer band, hammer icon and message |
| `delayStep` | `1 \| 2 \| null` | `null` | which step clear (2 s) is armed; step 1 repeats (LV17) |
| `sending` | `boolean` | `false` | pending-offer lock (Angular `sending`) |
| `error` | `string \| null` | `null` | red tooltip text, 2.5 s (Angular `error`) |
| `dialogModalTerm` | `boolean` | `false` | company terms dialog open (Angular `dialogModalTerm`) |
| `termsMissing` | `boolean` | `false` | "No se pudieron cargar…" alert |
| `result` | `AuctionResult \| null` | `null` | result modal open when non-null |
| `openUsers` | `boolean` | `false` | mobile ranking panel (Angular ts:96) |
| `nextFeedId` | `number` | `1` | stable React keys for feed items |

```ts
type FeedItem =
  | { id: number; kind: "new"; alias: string; amount: number; avatar: string | null }
  | { id: number; kind: "reserve"; text: string };
interface LiveRankingRow { alias: string; number: number }      // raw `number` (Angular `item.number`)
interface AuctionResult { place: number; amount: number; hasReserve: boolean } // features/auctions
```

`AuctionResult` (shared): `place` from `ranking` (integer, else `0`),
`amount` from `amount` (number, default `0`), `hasReserve` from
`reservation_price` (truthy → `true`). 029's `LotResult` is an alias.

## 6. Events and reducer rules (`liveReducer`)

Every `frame` event also sets `initSocket = true`. Timer keys: `clock`, `delayStep`,
`bidError`, `offer`. Constants in §8.

| Event | Effect on state | Effects returned |
| --- | --- | --- |
| `frame time(N)` | `clock.t = N > 14 ? 0 : N`; `attempts.amount = 0`, `attempts.message = null` (band and step timer keep running); if `activeLiveAuction`: `clock.running = true` (does not clear `stop`) | schedule `clock` 1 s only when the clock was idle (P-07) |
| `frame amount(n)` | `amount = n` | — |
| `frame new(o)` | push `{kind:"new", …o}`; `clock.t = 0`; `attempts.active = false`, `amount = 0`, `message = null`; `sending = false`; `clock.running` if running or (activeLiveAuction and stop) (LV8); `stop` kept (P-05) | sound `otros-lances.mp3`; `scrollFeed`; cancel `offer`; schedule `clock` 1 s only when the clock was idle |
| `frame message(text)` | push `{kind:"reserve", text}` | sound `se-levanta-precio-de-reserva.mp3`; `scrollFeed` |
| `frame ranking(rows)` | `ranking = rows` | — |
| `frame error(text)` | `error = text`; `sending = false` | cancel `offer`; schedule `bidError` 2.5 s → `bidErrorHidden` |
| `frame total/participants/offers(v)` | the matching counter | — |
| `frame stop` | `stop = true`; `clock.running = false` | cancel `clock` |
| `frame close(result)` | `result = result`; `clock.running = false`; `sending = false` | cancel `clock`, `delayStep`, `offer` (the hook disposes the socket) |
| `clockTick` | ignored unless `running`; `t += 1`; `t === 7` → `attempts = {active, lastBidAmount, "a la 1...", hammer, text}`, `delayStep = 1`; `t === 10` → same with "a las 2...", `delayStep = 2`; `t === 13` → "a las 3...", `delayStep = null` | schedule `clock` 1 s; step 1/2 → schedule `delayStep` 2 s (replaces any armed clear); step 3 → cancel `delayStep`, `scrollFeed` |
| `delayStepEnded` | `hammer = text = false`, `message = null` (band stays raised) | `scrollFeed`; if `delayStep === 1`: schedule `delayStep` 2 s (LV17) |
| `bidErrorHidden` | `error = null` | — |
| `closeTimerEvent` | once: `activeLiveAuction = true`; `clock = {running: true, t: 0}` | sound `inicio-auction.mp3`; schedule `clock` 1 s |
| `bidSubmitted` | `sending = true` | schedule `offer` 15 s → `offerTimedOut` |
| `offerTimedOut` | `sending = false` | — |
| `connection(status)` | `connection = status`; non-`open` → `sending = false` | non-`open`: cancel `offer` |
| `termsOpened` / `termsClosed` | `dialogModalTerm` | — |
| `termsMissing(shown)` | `termsMissing` | — |
| `usersPanel(open)` | `openUsers` | — |
| `auctionFinished` (conditional) | `finished = true`; `clock.running = false` | cancel `clock`, `delayStep`, `offer` |

`lastBidAmount` = amount of the last `new` item in `offers`, else `0` (map §4.2).

## 7. Side effects

```ts
type LiveEffect =
  | { type: "schedule"; key: TimerKey; delayMs: number; event: LiveEvent }
  | { type: "cancel"; key: TimerKey }
  | { type: "sound"; src: string }
  | { type: "scrollFeed" };
```

`applyEffects(timers, sink, effects)`: timers for `schedule`/`cancel`;
`sink.playSound(src)` (default `playSound` from `shared/lib/play-sound.ts`,
swallowed failures) and `sink.scrollFeed()` (the store notifies
`subscribeScroll` listeners). `send` is **not** a reducer effect: the offer
hook calls the channel's `send` and dispatches `bidSubmitted` only when it
returned `true` (029 `RoomSendContext` pattern).

## 8. Selectors and constants

| Selector | Rule |
| --- | --- |
| `selectMask` | `(!initSocket && connection.kind !== "failed") \|\| stop` → "Procesando datos..." |
| `selectCanSendBid` | `!sending && !stop && !dialogModalTerm` (Angular `sendBid` guard, ts:457-459) |
| `selectCanSubmitAfterTerms` | `!sending && !stop` (Angular ts:528) |
| `selectButtonDisabled` | `!activeLiveAuction \|\| sending` (parity); `stop` → pointer-events none |
| `selectBarProgress` | tick target: `t < 5 ? 0 : min(1, (t − 4) / 9)` (P-04: one second ahead of the 1 s CSS transition) |
| `selectBarResync` | `barResync`: set by `bid.time` in 6..14 s, `{seq, from: (t−5)/9, durationMs: (11−(t−5))·1000}` (Angular `time()`, 030 B); the bar jumps to `from` and fills to full over `durationMs`; cleared by a new offer |
| `selectCallMessage` | `{1: "a la 1...", 2: "a las 2...", 3: "a las 3..."}[step]` when `visible` |
| `selectButtonAmount` | `amount` |

| Name | Value | Source |
| --- | --- | --- |
| `CLOCK_TICK_MS` | 1 000 | map §4.2 |
| `PROGRESSBAR_TIMINGS` (`showProgress` / `step1` / `step2` / `step3`) and `CLOCK_MAX_S` | 5 / 7 / 10 / 13 and 14 | Angular `PROGRESSBAR_TIMINGS` (index.component.ts:34-39), map §4.2 |
| `PROGRESSBAR_DURATION_MS` | 9 000 | Angular `PROGRESSBAR_DURATION` |
| `SocketEventType` | the 14 Angular member values (`bid.time`, `bid.new`, …) | Angular `@core/interfaces` `SocketEventType` |
| `DELAY_STEP_MS` | 2 000 | map §4.2 |
| `TOOLTIP_DELAY_MS` | 2 500 | map §3.3 (Angular `TOOLTIP_DELAY`) |
| `FIRST_MESSAGE_TIMEOUT_MS` | 10 000 | research R8 (re-check after gate) |
| `OFFER_TIMEOUT_MS` | 15 000 | research R8 (re-check after gate) |
| `BALANCE_REDIRECT_TIME_MS` | 60 000 | FR-019 (Angular `BALANCE_REDIRECT_TIME_MS`) |
| `COMMENT_MAX_LENGTH` | 500 | map §6.7 |
| `COMMENT_NAVIGATE_DELAY_MS` | 100 | map §6.7 |
| `COMMENT_ERROR_TOAST_MS` | 10 000 | research R8 |
| `DESKTOP_QUERY` | `(min-width: 992px)` | map §1.4 |
| socket | `maxAttempts 6`, `baseDelayMs 1000`, `maxDelayMs 8000`, `jitterMs 500` | wrapper defaults |

## 9. Pre-start countdown (`lib/countdown.ts`)

`formatHms(remainingMs)` → `"HH:MM:SS"`: total hours (no 24 h wrap, at least
two digits), minutes and seconds zero-padded; `≤ 0` → `"00:00:00"`.
`remainingMs = startsAt − now`, recomputed on every shared 1 s tick
(`useSecondTicker`); the first tick with `remainingMs ≤ 0` dispatches
`closeTimerEvent` once (LV10 fixed). Rendered only after the first frame and
while `!activeLiveAuction`.

## 10. Terms acceptance record (`online` family)

`localStorage` key `pasalaposta-storage.online.{companySlug}`, value the JSON
string of the America/Lima date (`"YYYY-MM-DD"`), written by
`recordAcceptance(slug, now, "online")` and read by
`hasAcceptedToday(slug, now, "online")` (028 helper, new `family` parameter,
default `"multiple"`). Never cleared by the room (LV22 fixed).

## 11. Comment

`{message: string}` — trimmed length 1–500 (client: Zod; handler: same rule,
400 `{"error":"invalid"}` otherwise). Upstream body `{message}` only (LV13
reproduced); linking to user and auction verified by gate C13.
