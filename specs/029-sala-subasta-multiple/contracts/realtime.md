# Contract: live channel (029)

> **Status: verified on QA, 2026-11-02 (bid/close frames code-derived,
> open).** Evidence in [../capture/](../capture/README.md); diff table in
> research R15-result. Rows marked **open** keep the code-derived shape
> (map §3.3) until the owner's manual bid test.

## 1. Connection

- URL from `GET /api/auctions/multiple-rooms/[slug]/channel`
  (route-handlers §2): `{NEXT_PUBLIC_SOCKET_URL}/multiple/{slug}/?token=…`.
- One socket per room (company), opened after the lot list loads.
- Wrapper: `core/realtime/reconnecting-socket.ts`, fresh credential per
  attempt, `maxAttempts 6`, backoff 1 → 8 s + ≤ 500 ms jitter,
  online/offline aware, `retry()` from `failed` (research R6).
- Token: fresh per `channel` call (56 chars, opaque, not a JWT). A bad
  token never opens the socket: close **1006**, empty reason, ~5 s (C3, C5)
  — indistinguishable from a network failure, handled as an attempt
  failure. A second concurrent connection of the same user received no
  frames and closed 1006 (~10 s): possible single connection per user
  (open).
- First-message limit: 10 s from the start of each connect attempt
  without any frame → `failed` (research R7; captured `open` ~0.65 s,
  first frame ~0.7 s).
- On connect the server pushes a burst of 2 + 6 × lots frames within
  ~1.2 s, then silence (C6): `room.stats`, `bid.resumen`, then per lot
  `bid.amount`, `bid.ranking`, `bid.total`, `bid.participants`,
  `bid.time`, `bid.offers` (lot order may differ from the REST order).
- Settle: the room leaves "Cargando..." after ≥ 1 frame and 1 s without
  frames (map §3.2).
- Idle / keep-alive: none in the 15 s after the burst; 5 min idle pending
  re-run (C12, open).
- After an `open` that follows `reconnecting`/`failed`: lot list re-read
  and merged (FR-006), all pending-offer locks already released.

## 2. Server → client frames

Envelope (captured): JSON text `{"type": string, "auction_id": number |
null, "message": unknown}`, separators `", "` / `": "`. `auction_id` is a
JSON number for lot frames and **`null` for the room-level frames**
`room.stats` and `bid.resumen`. Parser: bad JSON, non-object, missing
`type`, a payload of the wrong kind → frame ignored (FR-007). Lot types
need a positive-integer `auction_id` (string digits accepted); room-level
types need `auction_id: null` (a room-level type with a lot id is accepted
too and treated as room-level).

| `type` | Scope | `message` (captured unless **open**) | Parsed as | Reducer effect (data-model §6) |
| --- | --- | --- | --- | --- |
| `bid.amount` | lot | integer: **next** bid amount = price + increment (e.g. 16100 for base 16000) | `{kind:"amount", value}` | `nextAmount` (never `currentPrice`) |
| `bid.ranking` | lot | `[]` without offers; rows `[{alias, amount, number, created_at}]` **open** | `{kind:"ranking", rows}` | ranking, leaders, `currentPrice` |
| `bid.new` | lot | **open** (any / none) | `{kind:"accepted"}` | release that lot's lock |
| `bid.error` | lot | **open** (string, server text) | `{kind:"rejected", text}` | alert after 1 s + release |
| `bid.stop` | lot | **open** (any / none) | `{kind:"stop"}` | `waiting = true` |
| `extra.time` | lot | **open** (string `HH:mm:ss`, new end hour) | `{kind:"extraTime", endHour}` | new `endAt`, timer 6 s, stop cleared 3 s |
| `bid.close` | lot | **open** (`{amount, ranking, reservation_price, auction_id?}`, this visitor's result) | `{kind:"close", result}` | result, closing 8 s → finished, stop cleared 3 s, freeze this countdown |
| `room.stats` | room (`auction_id: null`) | `{buyers, offers, lots, user_participated: []}` | ignored | — |
| `bid.resumen` | room (`auction_id: null`) | `{buyers, offers, lots}` integers | `{kind:"summary", …}` (no lot id) | summary counters (room-level) |
| `bid.message` | lot | **open** (string, reserve-price message) | `{kind:"reserve", text}` | banner + reserve sound |
| `bid.time` | lot | integer seconds remaining (same value for every lot on QA, see R15-result Q-time) | ignored | — (countdown uses REST `endAt`) |
| `bid.total`, `bid.participants`, `bid.offers` | lot | integers (`0` without offers) | ignored | — |
| unknown | — | — | ignored | — |

## 3. Client → server frame

`{"type":"bid.create","auction_id":<lot id>,"message":<nextAmount>,"terms":true}`
— sent only when the lot is live, `nextAmount` is known, the socket is
`open`, the lot has no pending offer and `send()` returns `true`
(FR-015/FR-018). Exactly one frame per accepted press (SC-004).

## 4. Pending-offer lock (per lot)

| Trigger | Effect |
| --- | --- |
| accepted press | lock + own-offer sound + frame |
| `bid.new` (that lot) | release now |
| `bid.error` (that lot) | release after 1 s with the "Mensaje" alert |
| socket status ≠ `open` | release all locks |
| 15 s without answer | release silently |
| press while `nextAmount` equals the last amount sent on that lot and no `bid.amount`/`bid.ranking` arrived since | no-op (duplicate-amount guard, Decision 2026-11-02, research R8) |

## 5. Questions the capture had to answer

Answers in research R15-result (1, 2, 8 answered; 9, 10 partly; 3–7
**open** — no bid could be placed, owner validates manually).

1. Exact envelope keys and types (`auction_id` number vs string; `message`
   vs `data`).
2. Frames pushed right after connect: which types, for which lots, in which
   order; time to first frame (p50/p95) — validates the 10 s limit.
3. Is `bid.new` sent only to the bidder or broadcast for every bid?
   **Open item** (Decision 2026-11-02): not decidable with the single
   capture session; verified later with a second browser profile. The
   reducer is correct under either answer (§4 guard).
4. `bid.error` texts observed (insufficient balance, outbid race, closed lot…).
5. `bid.close`: per-user payload for 1st, 2nd and other places; is
   `auction_id` repeated inside; is it sent to visitors who never bid?
6. `extra.time` format (`HH:mm:ss` only, or full date-time).
7. `bid.ranking.created_at` format and zone.
8. `bid.resumen` vs `room.stats` cadence and content.
9. Token: does the lot uid matter? Lifetime? Is it reusable across
   reconnects? Close code/reason for an invalid or expired token.
10. Server keep-alive / idle timeout; close codes on server restart.
