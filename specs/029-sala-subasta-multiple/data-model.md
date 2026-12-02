# Data Model: Sala de subasta múltiple

Types live in `features/multiple-auction-room/types.ts`. Raw (`Raw*`) types
mirror the service and are parsed defensively (`isRecord`, `toText`,
`toNumber` from `@features/auctions` mappers or local equivalents); nothing
here throws on a missing field. **Status: verified on QA, 2026-11-02
(bid/close frames code-derived, open)** — research R15-result,
[capture/](./capture/README.md). Raw REST field names stay code-derived
(map §2.3): only the mapped handler output was captured.

## 1. Room identity

| Field | Rule |
| --- | --- |
| `slug` | company slug from the URL; `/^[a-z0-9][a-z0-9-]{0,99}$/` (028 pattern); otherwise not-found, no upstream call |

## 2. Lot (REST part) — `RoomLot`

From E2 `GET /multiple/{slug}/room/` (array). Mapper `mapRoomLots(raw)`:
non-array → `[]`; items without a positive integer `id` are dropped; order
kept (the list never reorders, map §3.3).

| Field | Type | Raw | Rule |
| --- | --- | --- | --- |
| `id` | `number` | `id` | key for every frame `auction_id` |
| `uid` | `string` | `uid` | E3 (first lot) and E4 |
| `name` | `string` | `name` | text |
| `lotNumber` | `string` | `lot_number` | printed as received ("Lote: N") |
| `state` | `"upcoming" \| "in-progress" \| "live" \| "finished"` | `auction_state` 1/2/3/4 | anything else → `"upcoming"` |
| `endAt` | `number \| null` | `date_hour` (date part) + `end_hour` | `parseLimaDateTime`; `null` → countdown 00/00/00, no pulse. Drives the countdown; the `bid.time` frame is ignored (R15-result Q-time: on QA it disagreed with `endAt` for one lot — **open**) |
| `endDate` | `string \| null` | date part of `date_hour` | kept to recompute `endAt` on `extra.time` |
| `basePrice` | `number \| null` | `base_price` | |
| `warranty` | `string` | `warranty_price` | **raw** text (MR19, reproduced) |
| `feeName` | `string \| null` | `fee.name` | |
| `imageUrl` | `string \| null` | `auction_media.main_image` | https only |
| `companyLogoUrl` | `string \| null` | `company.logo` | https only |
| `streamingUrl` | `string \| null` | `streaming_url` | YouTube id extracted at render |

Not read: `currency`, `visits`, `participants`, `total_offers`, `category`,
`brand` (USD is hard-coded, MR19).

## 3. Lot (live part) — `LotLive`

Client-only, keyed by `id`, created empty for every `RoomLot`.

| Field | Type | Initial | Set by |
| --- | --- | --- | --- |
| `nextAmount` | `number \| null` | `null` | `bid.amount` = price + increment (captured: 16100 for base 16000); never touches `currentPrice` (MR5 fixed) |
| `currentPrice` | `number \| null` | `null` | `bid.ranking`: `ranking[0].amount ?? basePrice` (captured `[]` without offers → `basePrice`) |
| `ranking` | `RankingEntry[]` | `[]` | `bid.ranking` |
| `leaders` | `{first: string \| null; second: string \| null}` | both `null` | `bid.ranking` (aliases of rows 0/1) |
| `reserveMessage` | `string \| null` | `null` | `bid.message` |
| `waiting` | `boolean` | `false` | `bid.stop` → true; `stopCleared` (3 s after `extra.time` / `bid.close`) → false |
| `extraTime` | `boolean` | `false` | `extra.time` → true; `extraTimeEnded` (6 s) → false |
| `closing` | `boolean` | `false` | `bid.close` → true; `closeFinished` (8 s) → false + `state = "finished"` |
| `frozenRemainingMs` | `number \| null` | `null` | `bid.close` (this lot's countdown only, MR6 fixed) |
| `result` | `LotResult \| null` | `null` | `bid.close` |
| `pendingSince` | `number \| null` | `null` | own `bid.create`; cleared per §6 |
| `lastSentAmount` | `number \| null` | `null` | own `bid.create` (the amount sent); cleared by `bid.amount`, `bid.ranking`, `bid.error` (shown), `offerTimedOut`, any non-`open` connection. A press is a no-op while `nextAmount === lastSentAmount` (duplicate-amount guard, research R8, Decision 2026-11-02: correct whether `bid.new` is own-only or broadcast) |

Derived (pure, `lib/lot-view.ts`): ribbon (`live` → "En vivo", `finished` →
"Cerrado", else none); ticker (`leaders` present → "1er postor:" /
"2do postor:" alternating when both; else "Sin ofertas" if live, "Subasta
cerrada" if finished, nothing otherwise); card price shown when `live &&
currentPrice` is truthy; panel next-amount line shown when `live &&
currentPrice` truthy **and** `nextAmount !== null`; overlays render only when
`state === "live"` and may stack.

### `RankingEntry`

| Field | Raw | Rule |
| --- | --- | --- |
| `alias` | `alias` | text |
| `amount` | `amount` | number (string numbers accepted) |
| `offers` | `number` | count of that bidder's offers |
| `createdAt` | `created_at` | tooltip `HH:mm:ss`; printed in Lima time when the value carries a zone, as received otherwise (format **open**: no rows observed on QA) |

### `LotResult` (per visitor)

| Field | Raw | Rule |
| --- | --- | --- |
| `amount` | `amount` | number, default `0` |
| `place` | `ranking` | integer; anything else → `0` |
| `hasReserve` | `reservation_price` | truthy → `true` |

Result copy selector `resultView(result | null)`: `null` → losing copy +
`USD 0` (MR9, reproduced); `place 1 && hasReserve` → image `1.png` +
"¡Felicitaciones! …"; `place 1` → `check.png` + "¡Enhorabuena! eres el mejor
postor"; `place 2` → `2.png` + "Quedaste como SEGUNDO MEJOR POSTOR"; else
`3.png` + "Lo sentimos no pasaste la posta, tu oferta fue superada."
Messages for 1st/2nd per contracts/pages.md §6.

## 4. Room-level state — `RoomState`

| Field | Type | Notes |
| --- | --- | --- |
| `order` | `number[]` | lot ids in REST order |
| `lots` | `Record<number, RoomLot & LotLive>` | |
| `summary` | `{buyers; offers; lots}` | zeros until `bid.resumen` (room-level frame, `auction_id: null`) |
| `selectedId` | `number \| null` | `?tabId` match, else first lot |
| `panelIndex` | `number` | from `#index`, applied after settle |
| `settled` | `boolean` | first frames + 1 s idle (FR-004) |
| `connection` | `ConnectionState` | §5 |
| `resyncing` | `boolean` | lot list reload after a reconnection (FR-006) |
| `offerError` | `{lotId; message} \| null` | shown 1 s after `bid.error` |
| `pulse` | `{armedAt: number \| null; originalEnd: number \| null}` | first lot only (map §4.4) |

`room.stats` (room-level, `auction_id: null`, `{buyers, offers, lots,
user_participated: []}`) is parsed and ignored (its only consumer in
Angular is dead code, map §3.3).

## 5. Load and connection states (constitution IV unions)

```ts
type GateState = { kind: "checking" } | { kind: "redirecting" } | { kind: "admitted" };
type RoomLoad = { status: "loading" } | { status: "empty" } | { status: "success"; lots: RoomLot[] };
// E2 failure → "empty" (MR17, reproduced); 401 → login redirect.
type ConnectionState =
  | { kind: "connecting" }                       // includes waiting for the first frame
  | { kind: "open" }
  | { kind: "reconnecting"; attempt: number }    // "Reconectando…"
  | { kind: "failed" };                          // "No pudimos conectar…" + "Reintentar"
```

`failed` is reached from the socket wrapper's `failed`, from a credential
error, or from the first-message limit (10 s without a frame from the
start of a connect attempt, research R7). A credential `null` (401) leaves the room for the login.

## 6. Events (reducer input)

| Event | Source | Effect |
| --- | --- | --- |
| `lotsLoaded(lots)` | first E2 | build `order`/`lots`, select from `?tabId` |
| `lotsReloaded(lots)` | E2 after reconnect | merge REST fields into existing lots (state, end, prices, media); keep `LotLive`; add new ids; drop vanished ids |
| `frame(bid.amount, id, n)` | WS | `nextAmount = n` |
| `frame(bid.ranking, id, rows)` | WS | ranking, leaders, `currentPrice` |
| `frame(bid.new, id)` | WS | `pendingSince = null` for that lot |
| `frame(bid.error, id, text)` | WS | schedules `offerErrorShown` (1 s) |
| `offerErrorShown(id, text)` | timer | `offerError = {…}`; `pendingSince = null` |
| `frame(bid.stop, id)` | WS | `waiting = true` |
| `frame(extra.time, id, "HH:mm:ss")` | WS | `endAt` recomputed; `extraTime = true` (+ `extraTimeEnded` 6 s); `stopCleared` 3 s |
| `frame(bid.close, id, result)` | WS | `result`; `closing = true`; `frozenRemainingMs`; `stopCleared` 3 s; `closeFinished` 8 s |
| `closeFinished(id)` | timer | `state = "finished"`, `closing = false` |
| `frame(bid.resumen, stats)` | WS (room-level, `auction_id: null`) | `summary` — no lot id, not subject to the unknown-lot rule |
| `frame(bid.message, id, text)` | WS | `reserveMessage` (+ sound, side effect in the hook) |
| `frame(room.stats \| bid.time \| bid.total \| bid.participants \| bid.offers \| unknown)` | WS | no change |
| `offerSent(id, now, amount)` / `offerTimedOut(id)` | press / timer (15 s) | lock + `lastSentAmount` set / both released |
| `connection(status)` | wrapper | `connection`; any non-`open` clears **all** `pendingSince` |
| `settled()` | 1 s idle debounce | `settled = true` |
| `select(id, index)` | card click / panel nav / URL | `selectedId`, `panelIndex` |
| `pulseArmed(now)` | ticker | `pulse.armedAt` (once) |

Lot frames naming an unknown lot id, or without a lot id, are ignored
(FR-007); room-level frames (`bid.resumen`, `room.stats`) carry
`auction_id: null` and apply to the room. Stop/close on a non-live lot set
flags but render nothing (spec edge case). Rows `bid.new`, `bid.error`,
`bid.stop`, `extra.time`, `bid.close`, `bid.message` are code-derived
(**open**, R15-result).

## 7. Client → server frame

```json
{"type":"bid.create","auction_id":123,"message":2500,"terms":true}
```

`message` = the lot's `nextAmount` at press time; `terms` is the constant
`true` (terms accepted before entry).

## 8. On-demand reads

- **`LotDetail`** (E4 via `/api/auctions/multiple/[uid]/lot`): `name`,
  `lotNumber`, `detailsHtml` (sanitized server-side), `dataSheetUrl`,
  `videoId` (`extractYoutubeId(video_url)` or `null`), `images: string[]`.
- **`ConnectedUser`** (E5): `{alias: user, offers: bids}`; `online` ignored;
  non-array → `[]`.
- **Popup state** (per instance): `{status: "loading"} | {status:
  "success"; users}`; a failed read → `success` with `[]` ("No hay usuarios
  conectados", MR14 fixed).

## 9. URL state

- Query `tabId` = selected lot id; fragment `#{panelIndex}`.
- Written with `history.pushState` only when the address differs (map
  §7.4); read once on load (`tabId` → `selectedId`, unknown → first lot;
  fragment → `panelIndex`, applied after `settled`).

## 10. Timing constants (`constants.ts`)

| Name | Value | Source |
| --- | --- | --- |
| `SETTLE_IDLE_MS` | 1 000 | map §3.2 |
| `FIRST_MESSAGE_TIMEOUT_MS` | 10 000 | research R7; kept after G1 (first frame ~0.7 s on QA) |
| `OFFER_TIMEOUT_MS` | 15 000 | research R8 (planning value; ack latency open, C7) |
| `OFFER_ERROR_DELAY_MS` | 1 000 | map §3.3 |
| `STOP_CLEAR_DELAY_MS` | 3 000 | map §3.3 |
| `EXTRA_TIME_MS` | 6 000 | map §3.3 |
| `CLOSE_MS` | 8 000 | map §3.3 |
| `ONLINE_POLL_MS` | 20 000 | map §2.4 |
| `HIDDEN_RELOAD_MS` | 5 000 | map §2.4 |
| `LAST_HOUR_MS` / `PULSE_EVERY_MS` / `PULSE_ON_MS` | 3 600 000 / 30 000 / 4 000 | map §4.4 |
| `LIVE_TOOLTIP_MS` | 2 500 | map §6.3 |
| socket | `maxAttempts 6`, `baseDelayMs 1000`, `maxDelayMs 8000`, `jitterMs 500` | wrapper defaults (research R6) |

## 11. Terms acceptance record

Read-only here: `hasAcceptedToday(slug)` from 028 (`localStorage`
`pasalaposta-storage.multiple.{slug}` = JSON Lima date). The room never
writes it and never clears storage on a 401/403 (Q17, fixed).
