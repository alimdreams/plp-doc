# Gate G1 — capture evidence (029)

Protocol: [../contracts/contract-capture.md](../contracts/contract-capture.md).
Result table: [../research.md](../research.md) § R15-result.

## Session

| Item | Value |
| --- | --- |
| Date | 2026-11-02 |
| Who / where | The owner's **single** logged-in session in their own browser; local app `http://localhost:3000` running against the QA backend (`<qa-host>`). No new QA accounts. |
| Room | `<company-slug>` (live QA multiple room) |
| Lots | 4377, 4378, 4379 — all `live` (mapped state) during the session |
| Channel | Local T026 handler `/api/auctions/multiple-rooms/<company-slug>/channel` → `wss://<qa-host>/ws/multiple/<company-slug>/?token=<token>` |
| Tools | Browser DevTools / console `WebSocket` on the channel URL; local Route Handlers for REST |
| Raw data | Stays outside the repository (owner's machine / session scratchpad). Only sanitized excerpts below. |

## Preconditions (T027)

| Precondition | Status |
| --- | --- |
| Session passes the entry rules (balance > 0, terms accepted today) | Met — `allowed` → `hasBalance: true`; terms key for the room present with `"2026-11-02"` (C1) |
| T026 `channel` handler running locally | Met (C3) |
| Live QA multiple room with ≥ 3 lots | Met — 3 live lots |
| One lot closing during the session | **Not met** — no lot closed during the session (closings at 22:30Z and 04:30Z) |
| One upcoming lot, one finished lot | **Not met** — all three lots live |
| One lot with a reserve price | **Not met** (C9 open) |
| One lot with `streaming_url` | **Not met** (streaming open) |
| Owner permission to bid on QA | **Granted by the owner on 2026-11-02.** The automated `bid.create` was then **blocked** by Claude Code's safety classifier as a real-world transaction, so no bid was placed. C7, C8, C10 stay code-derived and open. |

## Items

| # | File | Status |
| --- | --- | --- |
| C1 | [C1.md](./C1.md) | captured (balance); no-balance **open** |
| C2 | [C2.md](./C2.md) | mapped `RoomLot[]` captured; raw upstream body **open** |
| C3 | [C3.md](./C3.md) | captured (fresh token per call) |
| C4 | [C4.md](./C4.md) | **open** |
| C5 | [C5.md](./C5.md) | first-lot token and bad token captured; other lot's token **open** |
| C6 | [C6.md](./C6.md) | captured |
| C7 | [C7.md](./C7.md) | **open** (bid blocked) |
| C8 | [C8.md](./C8.md) | **open** (bid blocked) |
| C9 | [C9.md](./C9.md) | **open** (no reserve price in the room) |
| C10 | [C10.md](./C10.md) | **open** (bid blocked, no closing lot) |
| C11 | [C11.md](./C11.md) | captured |
| C12 | [C12.md](./C12.md) | **pending re-run** |

## Owner sign-off (T032)

- **Date**: 2026-11-02.
- **Owner decision (verbatim)**: "termina de implementar primero, al final yo
  hago las pruebas" — the owner accepts proceeding with the bid/close frames
  code-derived and marked open, and will validate bidding manually at the end.
- **Bid permission**: granted by the owner on 2026-11-02; the automated bid
  was blocked by the safety classifier (see Preconditions).
- **Open items accepted**:
  - C1 — account without balance (single session).
  - C2 — raw upstream E2 body (only the mapped handler output was captured).
  - C4 — E4 detail body and E5 `online` body.
  - C5 — handshake with another lot's token.
  - C7 — frames after an own bid, ack latency, second visitor, `bid.new` reach (own-only vs broadcast).
  - C8 — `bid.error` texts (outdated amount, no balance).
  - C9 — `bid.message` (reserve price passed).
  - C10 — `bid.stop`, `extra.time` format, `bid.close` (own place and other places).
  - C12 — idle / keep-alive (pending re-run).
  - Second visitor / second profile for every item above that needs one.
  - `bid.time` vs REST `endAt` discrepancy for lot 4379 (R15-result).
- **Gate**: opens for the realtime tasks listed in tasks.md Phase 3, with
  the frames above taken as captured and the rest as code-derived fixtures
  marked `// code-derived, not observed (map §3.3)`.
