# Gate LQ13 — real live-channel contract capture (protocol)

**Blocking.** No task implementing FR-006–FR-008, FR-010–FR-020 wiring
(frame parser merge, reducer, timers, channel hook, feed/clock wiring,
bidding, close/result wiring) may start until this gate's exit criteria are
met (spec Assumptions "Blocking dependency (LQ13)"; research R15). Slices
that do not depend on frames (assets, mapper flag, terms family, dialogs,
result extraction, route + entry rules, Route Handlers, balance flow,
presentational components) proceed in parallel.

## 1. Preconditions (owner)

- The owner's **single** existing logged-in session in their own browser:
  local app `http://localhost:3000` running against the QA backend (real
  session cookie), the same decision as 029 (Decision 2026-11-02). No new QA
  accounts unless the owner offers one (a second account turns some **open**
  items into captured ones).
- The S04 handlers running locally (`/api/auctions/online/{uid}/live-channel`
  hands out the socket URL), or the owner signed in to the Angular QA front
  with the same account (its room opens the same socket).
- One QA **online** auction that the owner can follow from before its start
  until its close during the session; ideally one with
  `consider_reservation_price: true` and a reserve the bids will pass (C10).
  A second QA online auction already closed (C12b).
- The account passes the entry rules: not sanctioned, `has_balance: true`
  (C3).
- **Bids are placed only by the owner, by hand** (C8, C9, C10, C11 own place,
  C13). No agent, script, DevTools snippet or test sends `bid.create` or
  `POST /comment/`. Without the owner's manual bids those items stay
  **open** and code-derived. Writes happen on QA only; production stays
  GET-only.

## 2. What to capture

| # | Item | Who / how |
| --- | --- | --- |
| C1 | L1 `GET /products/{uid}/` raw body (public) before start, while live and after close: `consider_reservation_price`, `date_hour`, any status field (`auction_state`, `winner`, …) | agent or owner — DevTools Network or a public GET (no session) |
| C2 | L2 credential: `live-channel` called twice (same/different token, length); our handler without session (403 body); raw `GET /products/{uid}/token/` without Bearer (status/body); sanctioned answer → **open** unless an account exists | agent or owner — DevTools / local handler |
| C3 | L4 `GET /products/{uid}/allowed/` through the local `allowed` handler (`hasBalance: true`); account without balance → **open** | agent or owner |
| C4 | WS handshake: URL from `live-channel` opens; a bad token (close code, reason, time to close); the first token reused after a drop (accepted?) | agent or owner — DevTools console `WebSocket` (receive only, never `send`) |
| C5 | **Not-started** auction: connect ≥ 2 min before `date_hour`; frames in the first 15 s with timestamps (time to first frame, types, values); what arrives at the start time | agent or owner — DevTools WS → Messages (HAR) |
| C6 | **Live** auction, late joiner: 3 connects; burst after connect; `bid.time` value vs the time since the last `bid.new`; `bid.time` cadence over 60 s | agent or owner |
| C7 | Other visitors' bids (passive watching): `bid.new` payload (alias, amount type, avatar), following frames and order; needs other bidders — a second account bidding by hand, or real QA activity; else **open** | owner (watching); any second-account bid by hand |
| C8 | **Own bid — OWNER MANUAL**: the owner presses "Mejorar tu oferta" in the Angular QA room (or the plp-fend room once S13 exists) with DevTools recording: the sent frame, frames received, ack latency, `bid.offers` change | **owner only, by hand** |
| C9 | **Rejected bid — OWNER MANUAL**: the owner provokes a rejection (e.g. presses in a second tab with the same, already-outbid amount) → `bid.error` text(s); no-balance text → **open** | **owner only, by hand** |
| C10 | Reserve passed → `bid.message` text (passive if others bid past the reserve; otherwise owner-manual bids) | owner |
| C11 | End of auction: `bid.stop` payload, delay to `bid.close`, the session's `bid.close` payload (its own place), any frame after `bid.stop`, whether the server closes the socket, whether a session that never bid gets a close; other places → **open** | agent or owner (watching); own place requires the owner's manual bids |
| C12 | Close missed while offline: (a) DevTools "Offline" before the end, "Online" after the close → frames on the new connection (close resent? state frames?); (b) open the room of an already closed auction in a fresh tab → frames; (c) C1 body after close (status field for the R7 fallback) | agent or owner |
| C13 | **Comment — OWNER MANUAL**, only if the owner ends in 1st place: the owner submits a comment in the Angular QA result modal; capture `POST /comment/` request/response; the owner checks in the QA backoffice/admin that the comment is linked to the user and the auction; else **open** | **owner only, by hand** |
| C14 | Idle 5 min after the burst: keep-alive frames or server close; ignored types actually sent (`extra.time`, `room.stats`, `bid.resumen`) | agent or owner |

Capture in the owner's logged-in browser: Chrome DevTools → Network → WS →
Messages on the socket opened with the URL from the local `live-channel`
handler (a DevTools-console `WebSocket` on that URL is enough before the room
UI exists; it only listens), or on the Angular QA front signed in with the
same account; then "Save all as HAR with content". REST bodies from the same
DevTools session. Nothing is captured from production.

## 3. Sanitization and storage

- Raw HAR/curl output stays **outside the repository** (owner's machine).
- Committed evidence: `specs/030-subasta-en-vivo/capture/` — one Markdown
  file per item C1–C14 with sanitized excerpts and timestamps; the QA
  auction uid/id replaced by `<uid>` / `<id>`.
- Replace: tokens → `"<token>"`; aliases → `postor-a`, `postor-b`, …;
  avatar URLs → `"<avatar-url>"` (keep `null` as `null`); emails, names,
  document numbers, comment text → removed; amounts, ids, timings, types and
  key names **kept verbatim**.

## 4. Fixture derivation

- `features/live-auction/__tests__/fixtures/live-frames.ts`:
  `export const FRAMES = { connectBurstLive: string[], bidTime: string,
  bidNew: string, … }` — each entry the **verbatim sanitized frame text**,
  with a comment citing `capture/Cn.md` and the capture timestamp; frames not
  observed keep a hand-written value marked `// code-derived, not observed
  (map §3.3)`.
- Test-only data: imported only from `__tests__/`; never from app code,
  never served, never replayed by an e2e backend, no `*_API_MODE` switch
  (constitution IV).
- Before the gate only `parseLiveFrame` may have tests; their frames are
  marked `// code-derived, re-verify after G1`.
- Every reducer rule in data-model §6 gets at least one test driven by a
  captured frame where one exists.

## 5. Exit criteria

1. research.md gets **R15-result**: a table "map §3.3 (expected) vs captured"
   for every row of realtime.md §2 and every question of realtime.md §5, with
   the open items listed.
2. realtime.md, api.md and data-model.md updated to the captured shapes
   (status line "verified on QA, {date}").
3. Planning values re-checked: first-message limit (R8) against C5/C6;
   pending-offer timeout (R8) against C8; `bid.time` semantics (R10) against
   C6; resume rule (R9) against C11.
4. **Fallback decision recorded**: C12 → "close resent" (slice S15 dropped)
   or "not resent" (slice S15 enabled, status field named).
5. **Comment decision recorded**: C13 → "linked" (S14 merges as planned),
   "not linked" (stop, owner decision before S14 merges) or "open".
6. Owner sign-off recorded in the gate task and `capture/README.md`, with
   the open items accepted.

If any shape differs in a way that changes a functional requirement, stop
and run `/speckit-clarify` before the realtime tasks.
