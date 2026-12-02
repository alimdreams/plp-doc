# Gate G1 — real realtime contract capture (protocol)

**Blocking.** No task implementing FR-005–FR-007, FR-012, FR-015–FR-018
or FR-020 (parser, reducer, channel hook, bidding, close) may start until
this gate's exit criteria are met (spec Clarifications Q4; research R15).
Non-realtime slices (assets, route, entry gate, server handlers for E2/E4/E5,
static UI fed by the REST list) may proceed in parallel.

## 1. Preconditions (owner)

> **Decision 2026-11-02** (replaces "two QA accounts `A`, `B`"): the
> capture uses the owner's **single** existing logged-in session in their
> own browser — the local app `http://localhost:3000` running against the
> QA backend (real session cookie). No new QA accounts are created. Items
> that need a second participant are marked **open** below and stay
> code-derived until a second browser profile (ideally another account) is
> provided.

- The single session passes the entry rules on QA: balance > 0 and terms
  accepted today for the QA company (028 flow in the same browser).
- The PR2 handlers are merged locally (`/api/auctions/multiple-rooms/{slug}/channel`
  hands out the channel URL used for the WS capture), or the owner is also
  signed in to the Angular QA front with the same account.
- One QA company with a **live multiple room** on
  `https://qa-api.pasalaposta.com` / `wss://qa-api.pasalaposta.com/ws`:
  ≥ 3 lots — one live that will close during the session, one upcoming, one
  already finished; at least one lot with a reserve price that will be
  passed, one with `streaming_url`.
- **Explicit owner permission, given at capture time**, before any bid is
  placed on QA (C7, C8, C10); recorded with its date in the gate task.
  Without it those items stay code-derived. Writes on QA only; production
  stays GET-only.

## 2. What to capture

| # | Item | Tool |
| --- | --- | --- |
| C1 | E1 `allowed` for the session (balance); account without balance → **open** (needs a second account) | DevTools (Network) |
| C2 | E2 `room` full body | DevTools (Network) / Angular QA front |
| C3 | E3 `token` body; call twice → same/different token; token age when the WS rejects it | DevTools + WS reconnect |
| C4 | E4 detail for one lot; E5 `online` body | DevTools (Network) |
| C5 | WS handshake: URL accepted with the first lot's token; with another lot's token; with a bad token (close code/reason) | DevTools WS / `websocat` |
| C6 | Frames in the first 15 s after connect, with timestamps (time to first frame, burst length) — 3 connects | DevTools WS (HAR) |
| C7 | (permission) the session bids (`bid.create`): frames it receives (`bid.new`, `bid.amount`, `bid.ranking`, `bid.resumen`) and their latency; frames a second visitor sees → **open**; whether `bid.new` reaches everyone or only the bidder → **open** (not decidable with one session) | DevTools |
| C8 | (permission) the session bids an outdated amount → `bid.error` text; "without balance" text → **open** | DevTools |
| C9 | Reserve price passed → `bid.message` | DevTools |
| C10 | `bid.stop`, `extra.time` (format), `bid.close` as received by the session (its own place); payloads for the other places → **open** (code-derived) | DevTools |
| C11 | Any other frame types observed (`room.stats`, `bid.time`, …) | DevTools |
| C12 | Idle 5 min: keep-alive frames or server close | DevTools |

Capture in the owner's logged-in browser: Chrome DevTools → Network → WS
→ Messages on the socket opened with the URL from the local `channel`
handler (a DevTools-console `WebSocket` on that URL is enough before the
room UI exists), or on the Angular QA front signed in with the same
account; then "Save all as HAR with content". REST bodies from the same
DevTools session. Nothing is captured from production.

## 3. Sanitization and storage

- Raw HAR/curl output stays **outside the repository** (owner's machine).
- Committed evidence: `specs/029-sala-subasta-multiple/capture/` — one
  Markdown file per item C1–C12 with sanitized excerpts, timestamps and the
  QA room/company identifiers replaced by placeholders.
- Replace: tokens → `"<token>"`; aliases → `postor-a`, `postor-b`,
  `postor-c`; emails, names, document numbers → removed; amounts, ids,
  timings, types and key names **kept verbatim**.

## 4. Fixture derivation

- `features/multiple-auction-room/__tests__/fixtures/room-frames.ts`:
  `export const FRAMES = { connectBurst: string[], bidNewOwn: string, … }` —
  each entry the **verbatim sanitized frame text** (not re-serialized), with a
  comment citing `capture/Cn.md` and the capture timestamp.
- `…/fixtures/room-lots.json` (E2), `online.json` (E5), `lot-detail.json`
  (E4): sanitized bodies.
- Captured frames are **test-only data for unit tests**: imported only from
  `__tests__/`; never from app code, never served by the app, never
  replayed by an e2e backend (Decision 2026-11-02: e2e are opt-in live
  specs on QA, no local replay backend), no `*_API_MODE` switch
  (constitution IV).
- Before G1 only `parseRoomFrame` may have tests; their frames are
  code-derived and marked `// code-derived, re-verify after G1`. G1
  replaces or confirms each one.
- Every reducer rule in data-model §6 gets at least one test driven by a
  captured frame; frames not observed in the capture keep a hand-written
  fixture marked `// code-derived, not observed (map §3.3)`.

## 5. Exit criteria

1. research.md gets **R15-result**: a table "map §3.3 (expected) vs
   captured" for every row of contracts/realtime.md §2 and every question of
   §5 there.
2. contracts/realtime.md, contracts/api.md and data-model.md updated to the
   captured shapes (status line changed to "verified on QA, {date}").
3. Planning values re-checked: first-message limit (R7) against C6;
   pending-offer timeout (R8) against C7 ack latency; channel handler's
   token derivation (R4) against C3/C5.
4. Owner sign-off recorded in the gate task, with the list of items left
   **open** (single session: C1 no-balance, C7 second visitor + `bid.new`
   reach, C8 no-balance text, C10 other places) and the date of the bid
   permission.

If any shape differs in a way that changes a functional requirement, stop
and run `/speckit-clarify` before the realtime tasks.
