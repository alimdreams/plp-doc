# Gate LQ13 — capture evidence (030)

Protocol: [../contracts/contract-capture.md](../contracts/contract-capture.md).
Result table: [../research.md](../research.md) § R15-result (written at gate
exit). **Status: not started.**

## Session

| Item | Value |
| --- | --- |
| Date | _pending_ |
| Who / where | The owner's **single** logged-in session in their own browser; local app `http://localhost:3000` against the QA backend (`<qa-host>`). No new QA accounts unless the owner provides one. |
| Auction (live during the session) | `<uid>` / `<id>` — start `<date_hour>`; reserve price: _yes/no_ |
| Auction (already closed) | `<uid-closed>` |
| Channel | Local S04 handler `/api/auctions/online/<uid>/live-channel` → `wss://<qa-host>/ws/live/<id>/?token=<token>` (or the Angular QA room) |
| Tools | Chrome DevTools (Network, WS → Messages, HAR); console `WebSocket` that only listens |
| Raw data | Stays outside the repository. Only sanitized excerpts below. |

## Preconditions (T027)

| Precondition | Status |
| --- | --- |
| Session not sanctioned, `has_balance: true` (C3) | _pending_ |
| S04 `live-channel` handler running locally (or Angular QA room) | _pending_ |
| QA online auction followed from before start to close | _pending_ |
| Auction with reserve price that will be passed (C10) | _pending_ |
| An already-closed QA online auction (C12b) | _pending_ |
| Owner available to bid **by hand** (C8, C9, C11 own place) | _pending_ |
| Owner able to check comment linking in the QA backoffice (C13) | _pending_ |

## What the owner does by hand (never automated)

1. Open the room (Angular QA front `/en-vivo/<uid>`, or plp-fend once S13 is
   merged) with DevTools → Network → WS recording.
2. **C8** — press "Mejorar tu oferta" once; note the time of the press.
3. **C9** — try to provoke a rejection (e.g. a second tab pressing an amount
   already outbid); note the text shown.
4. **C10** — if the reserve has not been passed by others, keep bidding by
   hand until "SE LEVANTA PRECIO DE RESERVA" sounds (only if the owner wants
   to; otherwise C10 stays open).
5. **C11** — stay connected until the result modal; note the place shown.
6. **C13** — only if the result is 1st place: type a short comment and press
   "Enviar"; then check in the QA backoffice/admin that the comment appears
   linked to the account and to `<uid>`.
7. Export "Save all as HAR with content" and keep it outside the repository.

An agent may run the read-only items (C1–C7, C11 watching, C12, C14) in the
owner's logged-in browser, but **never clicks the bid button, never sends a
socket frame and never posts a comment**.

## Items

| # | File | Status |
| --- | --- | --- |
| C1 | C1.md | _pending_ (detail body, status field) |
| C2 | C2.md | _pending_ (credential, guest answer); sanctioned **open** unless an account exists |
| C3 | C3.md | _pending_ (balance); no-balance **open** |
| C4 | C4.md | _pending_ (handshake, bad token, token reuse) |
| C5 | C5.md | _pending_ (not-started auction burst) |
| C6 | C6.md | _pending_ (live late joiner, `bid.time` semantics) |
| C7 | C7.md | _pending_ (others' bids); **open** without other bidders |
| C8 | C8.md | _pending_ — **owner manual bid** |
| C9 | C9.md | _pending_ — **owner manual bid**; no-balance text **open** |
| C10 | C10.md | _pending_ (reserve message) |
| C11 | C11.md | _pending_ (stop/close; own place needs owner bids; other places **open**) |
| C12 | C12.md | _pending_ (close resent after reconnect? closed auction on connect) |
| C13 | C13.md | _pending_ — **owner manual comment**, only on 1st place |
| C14 | C14.md | _pending_ (idle, ignored types) |

## Decisions recorded at exit (T031)

- **Fallback (C12)**: _pending_ — "close resent" → S15 dropped; "not
  resent" → S15 enabled with status field `<field>`.
- **Comment linking (C13)**: _pending_ — "linked" / "not linked" (stop for an
  owner decision before S14 merges) / "open" (owner accepts).
- **Planning values**: first-message limit 10 s (C5/C6), offer timeout 15 s
  (C8), `bid.time` meaning (C6), resume rule (C11): _pending_.

## Owner sign-off (T032)

- Date: _pending_
- Open items accepted: _pending_
