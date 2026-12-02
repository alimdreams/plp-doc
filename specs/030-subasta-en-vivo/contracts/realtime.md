# Contract: live channel (030)

> **Status: code-derived (map §3), unverified.** Gate LQ13
> ([contract-capture.md](./contract-capture.md)) replaces every row below
> with captured evidence or marks it **open**. No realtime task starts
> before the gate's sign-off (tasks.md Phase 3).

## 1. Connection

- URL from `GET /api/auctions/online/[uid]/live-channel`
  (route-handlers §1): `{NEXT_PUBLIC_SOCKET_URL}/live/{auction.id}/?token=…`.
- One socket per room visit, opened only after the balance check passes
  (FR-019); closed on `bid.close`, on unmount, and (conditional) on
  `auctionFinished`.
- Wrapper `core/realtime/reconnecting-socket.ts`: fresh credential per
  attempt, `maxAttempts 6`, backoff 1 → 8 s + ≤ 500 ms jitter, online/offline
  aware, `retry()` from `failed` (research R6).
- First-message limit: 10 s from the start of each connect attempt without
  any frame → `failed` (research R8).
- Settled = the first frame of any type (map §3.2 step 5).
- After an `open` that follows a drop: no REST reload (FR-008); the feed is
  kept; ranking, counters and next amount refresh from the next frames; the
  pending-offer lock was already released by the drop. Close recovery:
  research R7 (gate C12).

## 2. Server → client frames (code-derived, map §3.3)

Envelope `{"type": string, "message": unknown}`; parser rules data-model §4.

| `type` | `message` | Reducer (data-model §6) | Gate item |
| --- | --- | --- | --- |
| `bid.time` | number, seconds (idle since the last offer?) | clock re-sync (`> 14` → 0) | C5, C6 |
| `bid.amount` | number, next amount | `amount` (0 until the first frame) | C5–C8 |
| `bid.new` | `{alias, amount, avatar}` | feed item + sound + clock reset + lock release | C7, C8 |
| `bid.message` | string | reserve pill + sound | C10 |
| `bid.ranking` | `[{alias, number, …}]` | ranking rows | C5–C8 |
| `bid.error` | string | red tooltip 2.5 s + lock release | C9 |
| `bid.total` | number | "Ofertas totales" | C5–C8 |
| `bid.participants` | number | "Compradores" | C5–C8 |
| `bid.offers` | number | "Ofertas propias" | C8 |
| `bid.stop` | — | mask + clock stop | C11 |
| `bid.close` | `{ranking, amount, reservation_price}` (this visitor) | result modal + socket closed | C11, C12 |
| `extra.time`, `room.stats`, `bid.resumen`, unknown | — | ignored | C14 |

No ordering guarantees, no sequence ids, no snapshot request (map §3.3).

## 3. Client → server frame

`{"type":"bid.create","message":<amount>,"terms":true}` — sent only when
`selectCanSendBid` holds (data-model §8; `amount` is sent as it is, 0 before
the first `bid.amount`, Angular parity), the terms rule passed (research
R12) and `send()` returned `true`. Exactly one frame per accepted press
(SC-003). **Never sent by an agent, script or automated test**; bids on QA
are placed by the owner by hand.

## 4. Pending-offer lock

| Trigger | Effect |
| --- | --- |
| press sent (`send()` returned `true`) | `sending = true` + 15 s timeout (no sound) |
| any `bid.new` | release (anyone's offer, Angular parity) |
| `bid.error` | release + tooltip |
| connection ≠ `open` | release |
| 15 s without answer | release silently |

## 5. Questions the gate must answer

1. Envelope keys and types (`message` vs `data`; any `auction_id`).
2. Frames pushed right after connect, for a not-started and for a live
   auction; time to first frame (validates 10 s).
3. `bid.time`: meaning (idle seconds since the last offer, or remaining?),
   cadence (once on connect, every second, after each offer).
4. `bid.new` payload (alias, amount type, avatar URL or null); sent to
   everyone (feed) — confirm.
5. Frames the bidder receives after an own `bid.create` and their latency
   (owner-manual bid) — validates 15 s.
6. `bid.error` texts (outdated amount, no balance, closed auction).
7. `bid.message` text (reserve price passed).
8. `bid.stop` → `bid.close` order and delay; any frame after `bid.stop`
   (research R9 resume rule); is `bid.close` sent to visitors who never bid;
   does the server close the socket after it.
9. Closed auction on connect; reconnect after a close missed while offline:
   is the close (or state) resent? (R7 fallback decision)
10. Token: guest answer of `GET /products/{uid}/token/`; bad/expired token
    close code; reusable across reconnects?
11. Keep-alive / idle timeout; ignored types actually sent.
