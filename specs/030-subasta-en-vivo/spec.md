# Feature Specification: Subasta en vivo (single live-auction room)

**Feature Branch**: `030-subasta-en-vivo`

**Created**: 2026-11-03

**Status**: Draft

**Input**: User description: "Port the legacy Angular single-auction live room
(`front/live`) to plp-fend at `/en-vivo/{uid}` as a full-screen standalone
page, behaving EXACTLY like Angular except for documented defects and
owner-approved improvements."

The live room is where a signed-in visitor follows one **online (single)
auction** in real time and improves their offer. `{uid}` is the auction uid
(the one the online auction detail page uses). Today the online
detail's "Ingresar a subasta en vivo" link, which plp-fend already renders up
to 60 seconds before the start, resolves to the site's not-found page; this
feature builds the room behind it.

Behaviour was taken from the Angular code at `feature/live` HEAD `9cffef03`
(see `specs/_source-maps/live-auction.md`, cited as "map §n"; its defects and
oddities as "LV1–LV26"; its open questions as "LQ1–LQ20"). No production
probe was made: every live-message shape comes **from code only** (map §0.1).

## Clarifications

### Inherited from 015/017/028/029 (final)

- Parity at 1440/1024/768/375; Spanish routes and copy, English identifiers;
  the browser never talks to the auction service directly for anything that
  needs the session (the live-channel credential included).
- Times are naive America/Lima and are read as Lima time whatever the
  visitor's time zone.
- A guest who must sign in goes to `/auth/login` and is returned to the page
  they came from afterwards (plp-fend login-return convention).
- The terms-acceptance record format is the one written by 028: per browser
  and company, valid for the current Lima calendar day. This room uses the
  `online` family of that record (map §5.4), not the `multiple` one.
- An authorization rejection invalidates the session centrally (014,
  constitution IV), never Angular's "log out + clear all browser storage + go
  home" (029 Q17 precedent).
- Product-owner rule: **the behaviour must be exactly the Angular app's,
  except for explicit decisions.** Every deliberate difference is listed
  below and in Assumptions, each marked **reproduced**, **fixed** or
  **added**.

### Resolved while writing this spec (informed defaults)

- No site header, footer or mobile menu: the room is a full-viewport page
  (map §1.4 — reproduced).
- One set of room state drives both layouts; the desktop/mobile switch at
  992 px never loses the progress bar, the feed or the counters, and the
  mobile height follows the viewport (LV9, LQ7 — fixed).
- The hammer clock's progress bar is correct for a late joiner and restarts if
  bidding resumes after a stop (LV3, LV4, LV8, LQ4 — fixed).
- The bid lock never sticks: the lock is released on channel loss and after a
  pending-offer timeout, and a press before the first `bid.amount` sends the
  Angular amount 0 (LV5, LQ5 — fixed; LV6 reverted to Angular parity by owner
  decision 2026-11-03; 029 FR-017/FR-018 precedent).
- No endless "Procesando datos...": a failed auction read or a silent live
  channel ends in a visible state (LV7, LQ6 — fixed, 029 FR-004 precedent).
  The mask after a stop message is kept (reproduced).
- The pre-start countdown is recomputed against Lima time on every tick, ends
  at zero or below, and shows total hours without wrapping at 24 (LV10, LQ9
  — fixed).
- The result modal is shared with the 029 room: one result view with the
  heading variant and the comment form of this room (LQ20 — reuse, see
  Assumptions).
- Accessibility is improved without changing visuals (LV18, LV19, LQ17 —
  added, 029 FR-030 precedent).

### Session 2026-11-03

- Q: What entry rules should the room enforce, given Angular has no guard
  (LQ1, LV1)? (FR-001) → A: A session is required: a guest goes to
  `/auth/login` and is returned to the room (029 precedent); a sanctioned
  visitor is refused and sent back to the auction's online detail page. This
  requires amending constitution Principle V (follow-up action:
  `/speckit-constitution`) before `/speckit-plan`.
- Q: What reconnection policy should the live channel follow (LQ3, LV11)?
  (FR-008) → A: The 029 policy: plp-fend's reconnecting wrapper with a fresh
  server-side credential per attempt, bounded attempts with backoff, and the
  visible "Reconectando…" / "No pudimos conectar con la subasta." /
  "Reintentar" state. Missed state is recovered from the server's next
  ranking and counter messages; no reload of the room data after
  reconnecting.
- Q: How should the balance requirement work (LQ2, LV2)? (FR-019) → A: The
  balance is checked before the live channel opens; a missing or failing
  check counts as no balance (fail closed, as 029); the "Saldo insuficiente"
  dialog then redirects to `/` automatically after 60 seconds so the copy is
  true, and "Aceptar" still redirects immediately.
- Q: What happens when the auction closes while the visitor's live channel is
  disconnected (the close message is missed)? (FR-008, FR-020) → A: The room
  relies on the server resending the close (or the current state) after the
  reconnection; this MUST be confirmed by the LQ13 QA capture. If the capture
  shows the server does not resend it, after every successful reconnection the
  room re-reads the auction's status through the site's server layer and, when
  the auction is closed, shows a "Subasta finalizada" state (no result modal,
  since the per-visitor result only arrives in the close message).
- Q: What exactly happens when the 60-second balance timer runs out? (FR-019)
  → A: At 60 seconds the balance is checked again through the site's server
  layer: if the visitor now has balance, the dialog closes and the live
  channel opens; otherwise (no balance, failure or no answer) the visitor is
  sent to `/`. "Aceptar" still sends the visitor to `/` immediately, without a
  re-check.
- Q: How is the first-place comment sent, and is it linked to the visitor and
  the auction? (FR-022) → A: Angular parity: `POST /comment/` with
  `{message}` only, through the site's server layer. The LQ13 QA capture MUST
  verify that the backend links the comment to the signed-in user and the
  auction; if it does not, stop and revisit before the comment slice merges.

- 2026-11-03 owner: strict Angular parity; LV6 fix reverted (amount starts at 0, Angular guards). Press guards are `sending`, `stop` and an open terms dialog; the amount is sent as it is.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Enter the room and follow the auction live (Priority: P1)

A signed-in visitor opens `/en-vivo/{uid}` (normally from the online detail's
"Ingresar a subasta en vivo") and sees the auction's image, name, fee line,
the ranking, the three counters and the feed. Before the start they see the
"Iniciaremos la subasta en:" countdown; once live, every new offer, reserve
message, ranking and counter update appears in real time.

**Why this priority**: without the room, the online-auction flow ends on a
not-found page; watching is the minimum viable room.

**Independent Test**: with a QA account that meets the entry rules and a QA
online auction, open the room before and after its start; check the
countdown, the start transition, then push each live message type (from the
QA auction or a recorded session) and check the visible change.

**Acceptance Scenarios**:

1. **Given** a visitor who meets the entry rules (FR-001), **When** the room
   loads, **Then** a white "Procesando datos..." mask with a blue spinner
   covers the room until the live channel delivers its first message (of any
   type).
2. **Given** the first message has arrived and the start time (Lima) is still
   in the future, **Then** the feed area shows "Iniciaremos" / "la subasta
   en:" and a lime clock chip counting down HH:MM:SS, and the bid button is
   disabled.
3. **Given** the pre-start countdown reaches zero, **Then** the start sound
   plays, the feed shows the lime "Comenzó la subasta" pill with a gavel icon,
   the hammer clock starts and the bid button becomes usable.
4. **Given** the room opens after the start time, **Then** it is live directly
   (feed with "Comenzó la subasta"), with no countdown.
5. **Given** a new-offer message, **Then** a feed item with the bidder's
   avatar (default avatar when none), alias and "Oferta USD {amount}" slides
   in, the "OTROS LANCES" sound plays, the feed scrolls to the bottom, and the
   hammer clock restarts.
6. **Given** a reserve-price message, **Then** a green pill with the server's
   text is added to the feed, the reserve-price sound plays and the feed
   scrolls to the bottom.
7. **Given** a ranking message, **Then** the ranking table shows "Puesto" /
   "Seudónimo" / "Nro de ofertas" rows (position, alias, number of offers; the
   first row carries the record icon); no amounts, no empty-state message
   (LV21, reproduced).
8. **Given** total, participants or own-offers messages, **Then** the counters
   "Ofertas totales", "Compradores" and "Ofertas propias" update.
9. **Given** the auction considers a reserve price, **Then** the header image
   carries the band "Subasta con precio mínimo" (desktop) / "Subasta con
   precio mínimo" on two lines (mobile).
10. **Given** a viewport ≥ 992 px, **Then** the room is a centered card (max
    800 px wide, 95 % of the viewport height) over a black 87 % veil, with the
    feed column on the left (170 px header image, feed, hammer bar 60 px) and
    a 408 px ranking column on the right (uppercase auction name, ranking
    table, bid button, "{fee name} del valor de adjudicación.", counters).
11. **Given** a viewport < 992 px, **Then** the room is a full-screen column:
    180 px header image with the counters overlaid, the auction name, the
    feed, the hammer bar (40 px), "{fee name} del valor de adjudicación.", a
    lime users button and the bid button; the users button slides in a
    full-screen "Ranking de usuarios" panel closed by its "X".
12. **Given** a guest, **When** they open the room address, **Then** they are
    sent to sign in and returned to the room afterwards; **given** a
    sanctioned visitor, **Then** they are sent to the auction's online detail
    page; in both cases no live channel is opened (FR-001).

---

### User Story 2 - The hammer clock ("a la 1... / a las 2... / a las 3...") (Priority: P1)

After each offer the room counts idle seconds; from 5 seconds a lime progress
bar fills over 9 seconds and a red band announces "a la 1...", "a las 2...",
"a las 3..." with the last offer's amount and a hammer icon; any new offer
resets it.

**Why this priority**: it is the room's sense of urgency and the visible cue
that the auction is about to close; bidders act on it.

**Independent Test**: with controlled time, deliver a new-offer message and
advance time second by second; check the bar fill, each step's message,
amount and hide timing; deliver a clock-sync message mid-cycle (late joiner)
and a new offer mid-cycle (reset).

**Acceptance Scenarios**:

1. **Given** the room is live and the clock runs, **When** 5 seconds pass with
   no new offer, **Then** the progress bar starts filling linearly in lime on
   grey and reaches full 9 seconds later.
2. **Given** 7 idle seconds, **Then** the red band rises showing "USD {last
   offer amount}" (0 when there is no offer yet), the hammer icon swings in
   and "a la 1..." slides in; 2 seconds later the message hides.
3. **Given** 10 idle seconds, **Then** "a las 2..." shows and hides 2 seconds
   later; **given** 13 idle seconds, "a las 3..." shows and stays until the
   next offer, stop or close.
4. **Given** any step is showing, **When** a new-offer message arrives,
   **Then** the band drops, the message clears, the bar empties and the idle
   count restarts from 0.
5. **Given** a clock-sync message with N seconds (a late joiner or a resync),
   **Then** the idle count becomes N, the band amount shows 0 and the message
   clears (the band stays raised, as Angular BID_TIME), and when N
   is between 6 and 14 the bar shows (N − 5)/9 filled and keeps filling to
   full at 14 seconds (fixed, LV3/LV4: Angular froze the bar until the next
   offer); a value above 14 counts as 0.
6. **Given** a stop message, **Then** the clock stops; **given** bidding
   resumes afterwards with a new offer or clock-sync message, **Then** the
   clock restarts (fixed, LV8).

---

### User Story 3 - Improve the offer (Priority: P1)

The visitor presses "Mejorar tu oferta USD {next}"; the room sends the
server-provided next amount, disables the button until the server answers,
and shows any rejection next to the button. The first press of the Lima day
for that company asks to accept the company's terms, unless the visitor
already holds a pre-offer for this auction.

**Why this priority**: bidding is the room's reason to exist.

**Independent Test**: on the QA auction, press the button with and without
today's terms record and with and without a pre-offer; check the terms
dialog, the outgoing offer (amount and terms flag), the lock, the release on
acknowledgement, the rejection display, and the lock release on channel loss
and timeout.

**Acceptance Scenarios**:

1. **Given** the room is live, the next amount is known, the channel is
   connected and the visitor holds a pre-offer or accepted this company's
   terms today, **When** the button is pressed, **Then** exactly one offer
   for the displayed next amount is sent with the terms flag set and the
   button becomes disabled (grey) — no confirmation, no amount input, no
   client validation, no sound on press.
2. **Given** an offer is pending, **When** any new-offer message arrives
   (anyone's) or an offer-error message arrives, **Then** the button is
   usable again.
3. **Given** an offer-error message, **Then** the server's text shows in a red
   tooltip above the button for 2.5 seconds and is also announced to
   assistive technology (added, LV18).
4. **Given** the visitor has no pre-offer and no terms record for this
   company dated today (Lima), **When** the button is pressed, **Then** the
   company terms dialog opens (title "Términos y condiciones", PDF or HTML,
   checkbox "Acepto los términos y condiciones" enabled only after scrolling
   to the end, "Aceptar" enabled only when checked); accepting records today's
   date for this company and sends the offer with the **latest** next amount
   (LV20, reproduced) unless an offer is pending or the auction stopped;
   closing it sends nothing.
5. **Given** the company has neither a terms PDF nor any visible terms text,
   **When** the terms dialog would open, **Then** a 375 px alert titled
   "Mensaje" shows "No se pudieron cargar los términos y condiciones." with
   only "Aceptar", not dismissible by outside click; nothing is sent.
6. **Given** the next amount has not been received yet, **Then** the button
   reads "USD 0" (reproduced, Angular `amount = 0`) and pressing it sends one
   `bid.create` with message 0 and takes the lock once the frame is sent
   (LV6 reverted to Angular parity, owner decision 2026-11-03).
7. **Given** an offer is pending, **When** the live channel is lost or the
   pending-offer timeout passes without an answer, **Then** the lock is
   released (fixed, LV5).
8. **Given** the auction is stopped, a send is pending, or the terms dialog is
   open, **Then** pressing the button sends nothing. Before the start the
   button is disabled (Angular `[disabled]`), so a press cannot send.

---

### User Story 4 - Closing and personal result (Priority: P2)

When the auction stops, the room is masked while the server processes; when
it closes, the visitor sees their personal result, and the winner can leave a
comment.

**Why this priority**: it closes the loop and tells the visitor what happens
next; the room is still useful without it.

**Independent Test**: on the QA auction, bid and let it close; check the stop
mask, the result modal for first (with and without reserve price), second
and other places, the comment submission and its failure, and the navigation
home.

**Acceptance Scenarios**:

1. **Given** a stop message, **Then** the "Procesando datos..." mask covers
   the room, the hammer clock stops and the bid button cannot be used
   (reproduced).
2. **Given** a close message with this visitor's result, **Then** the live
   channel closes and the result modal opens (604 px at 1440 px, full screen
   below 1200 px, not dismissible by outside click).
3. **Given** first place with reserve price, **Then** the modal shows image 1
   and "¡Felicitaciones! Pasaste la posta y quedaste como PRIMER MEJOR POSTOR
   de la subasta."; first place without reserve price → check image and
   "Enhorabuena eres el mejor postor, tu oferta ha sido enviada a consulta"
   (verbatim, LV16 reproduced); second place → image 2 and "Quedaste como
   SEGUNDO MEJOR POSTOR"; anything else → image 3 and "Lo sentimos no pasaste
   la posta, tu oferta fue superada."
4. **Given** the modal, **Then** it shows "Tu mayor oferta fue de" and "USD
   {amount}", plus for first place "Su oferta será evaluada por el vendedor y
   nos comunicaremos en breve con usted para informarle los pasos a seguir."
   (mail icon) or for second place "Su oferta se mantendrá en espera y su
   garantía quedará retenida mientras se valida al primer mejor postor."; a
   result without data shows ranking 0 / "USD 0" (losing copy).
5. **Given** first place, **Then** the modal shows a "Comentario" field
   (placeholder "Deja tu comentario", 3 rows, at most 500 characters,
   required) and "Enviar", disabled while empty, whitespace-only (fixed,
   LV13) or sending; sending shows a loading mask, then the visitor goes to
   `/`.
6. **Given** the comment cannot be sent, **Then** "Error al procesar datos"
   is shown at the top of the screen and the visitor stays on the modal.
7. **Given** the modal's "X", **Then** it closes and the visitor goes to `/`
   (LV12, reproduced).
8. **Given** the auction closed while the live channel was disconnected,
   **When** the channel reconnects, **Then** the result modal opens from the
   close message the server sends again; **if** the LQ13 capture shows the
   server does not resend it, the room re-reads the auction's status and,
   when it is closed, replaces the room with a "Subasta finalizada" state
   (Clarifications, Session 2026-11-03).

---

### User Story 5 - Balance requirement (Priority: P2)

A visitor without the minimum balance is told so and sent out of the room.

**Why this priority**: it protects the auction from offers that cannot be
backed; the room works for funded visitors without it.

**Independent Test**: with a QA account without balance, open the room and
check the dialog, its link and the exit; repeat with a failing balance
check.

**Acceptance Scenarios**:

1. **Given** the balance check reports no balance, **Then** a 500 px dialog
   over a blurred backdrop, not dismissible by outside click, shows the title
   "Saldo insuficiente" and "Necesitas un saldo mínimo para participar en esta
   subasta. Por favor, recarga tu cuenta en Admin / Recargar Saldo para poder
   participar. Pasado 1 minuto, serás redirigido fuera de la sala si no has
   recargado tu saldo." where "Admin / Recargar Saldo" is an underlined link
   to `/admin/recargar-saldo`, with only "Aceptar".
2. **Given** that dialog, **When** "Aceptar" is pressed, **Then** the visitor
   goes to `/` immediately; **when** 60 seconds pass without pressing it,
   **Then** the balance is checked again: with balance now, the dialog closes
   and the live channel opens; otherwise (no balance, failure or no answer)
   the visitor goes to `/` automatically (fixed, LV2; Clarifications,
   Session 2026-11-03).
3. **Given** the balance check fails or gives no answer, **Then** it counts
   as no balance and the same dialog shows (fail closed, fixed).
4. **Given** the visitor has no balance, **Then** the live channel is never
   opened (the check runs before connecting; fixed).

---

### Edge Cases

- `/en-vivo` without a uid, or a uid that does not match the auction-uid
  pattern, or an unknown auction → the site's not-found page.
- The auction read fails for another reason → a visible error state with
  "Reintentar" instead of an endless mask (fixed, LV7).
- The live channel connects but no server message arrives within the
  first-message time limit → the mask gives way to "No pudimos conectar con la
  subasta." / "Reintentar" (fixed, LV7; 029 copy).
- An auction whose server never starts (late start) still shows live with the
  button usable once the client-side Lima countdown ends (LV25, reproduced);
  offers are then answered by the server.
- An auction already closed when the room opens → whatever the server sends
  (expected: a close message → result modal); confirmed by the contract
  capture (Assumptions).
- The auction closes while the live channel is disconnected → after the
  reconnection the server is expected to send the close again (result
  modal); if the LQ13 capture shows it does not, the room re-reads the
  auction's status after every successful reconnection and shows
  "Subasta finalizada" when it is closed (FR-008).
- Unknown message types, the ignored types (extra time, room stats, summary)
  and malformed messages → no visible change; the room keeps working (fixed:
  Angular's parser could throw).
- Every offer (own included) plays "OTROS LANCES"; the feed is never trimmed
  (LV26, reproduced).
- Dead Angular feed items ("Se lo lleva por USD …", counter pills) are never
  shown (LV15, reproduced).
- Counters show 0 until their first update.
- Crossing 992 px while live keeps the feed, counters, clock and bar intact
  (fixed, LV9).
- Sound playback blocked by the browser → silently ignored (LV14).
- An authorization rejection on any room read or write → central session
  invalidation and sign-in with return to the room; terms records survive
  (fixed, LV22).
- Two tabs on the same auction → each holds its own channel and lock.
- The live channel drops → "Reconectando…" while bounded attempts run (each
  with a fresh credential); a pending-offer lock is released; after the last
  attempt fails, "No pudimos conectar con la subasta." with "Reintentar".
  After reconnecting, the feed is kept and ranking, counters and next amount
  refresh as the server's next messages arrive; offers made while
  disconnected are not back-filled into the feed (FR-008).
- The credential cannot be obtained (including a sanction applied after
  entry) → the same "No pudimos conectar con la subasta." / "Reintentar"
  state.
- A very long auction name ellipsizes on mobile and wraps on desktop without
  overflowing the card.

## Requirements *(mandatory)*

### Functional Requirements

**Entry and shell**

- **FR-001**: The room at `/en-vivo/{uid}` MUST admit a visitor only when,
  in order: they are signed in (otherwise → `/auth/login`, returning to the
  room; no room data is requested); and they are not sanctioned (otherwise →
  the auction's online detail page, no live channel opened). This adds a
  guard Angular lacks (fixed, LV1; Clarifications, Session 2026-11-03);
  constitution Principle V was amended for it in 2.1.0 (Decision Log #11).
  Not-started and closed auctions are admitted; the room then behaves as the
  server dictates (Edge Cases).
- **FR-002**: `/en-vivo` without a uid, a malformed uid or an unknown auction
  MUST resolve to the site's not-found page.
- **FR-003**: The room MUST render full-viewport without the site header,
  footer or mobile menu; its title MUST be "Subasta en vivo | Pasa La Posta"
  and its description "Subasta online en Perú de carros, camiones, chatarra,
  maquinaria pesada, etc."; it MUST be excluded from indexing (added).
- **FR-004**: The room MUST show the "Procesando datos..." mask while loading
  and until the first live message, and again after a stop message until the
  result. A failed auction read MUST show an error state with "Reintentar";
  a channel that delivers no message within the first-message time limit
  MUST show "No pudimos conectar con la subasta." / "Reintentar" (fixed,
  LV7).
- **FR-005**: The layout MUST be the desktop card from 992 px and the mobile
  column below, driven by one room state so that crossing the breakpoint
  loses nothing (fixed, LV9), with the content of User Story 1 scenarios
  9–11.

**Live channel**

- **FR-006**: The room MUST open one live channel per auction, using a
  credential obtained through the site's server layer, and MUST apply the
  eleven message types of map §3.3: clock sync, next amount, new offer,
  reserve message, ranking, offer error, total offers, participants, own
  offers, stop, close.
- **FR-007**: Unknown message types, the ignored types and malformed messages
  MUST be ignored without breaking the room.
- **FR-008**: The live channel MUST reconnect with the site's existing
  reconnection pattern (029 FR-006): a fresh server-side credential before
  every attempt, a bounded number of attempts with growing delays, and a
  visible state — "Reconectando…" while attempts run, then "No pudimos
  conectar con la subasta." with a "Reintentar" button that starts the
  attempts over (fixed, LV11; Angular retried every 5 seconds with the same
  credential and sent the visitor to `/` after 3 errors with no message).
  Channel loss MUST release a pending-offer lock (FR-016). After a
  reconnection the room MUST keep its feed and recover ranking, counters and
  next amount from the server's next messages; it MUST NOT reload the room
  data (Clarifications, Session 2026-11-03). A close missed while
  disconnected MUST be recovered from the close message the server sends
  after the reconnection; only if the LQ13 capture shows the server does not
  resend it, the room MUST re-read the auction's status (not the room data)
  through the site's server layer after every successful reconnection and,
  when the auction is closed, close the live channel and show a
  "Subasta finalizada" state (Clarifications, Session 2026-11-03).
- **FR-009**: Each room visit MUST start from a clean state: no feed,
  counters, clock, lock or result carried over from a previous visit.

**Pre-start and feed**

- **FR-010**: Before the start time (Lima), after the first live message, the
  room MUST show the "Iniciaremos" / "la subasta en:" countdown in HH:MM:SS
  with total hours (no 24-hour wrap), recomputed against Lima time every
  second and ending at zero or below (fixed, LV10). Its end MUST play the
  start sound, add "Comenzó la subasta", start the hammer clock and enable
  the button. Whether the room is live is decided by the client clock against
  the start time (LV25, reproduced).
- **FR-011**: The feed MUST show "Comenzó la subasta" first when live, then
  offer items and reserve pills in arrival order with Angular's slide-in
  animation, scrolling to the bottom on every addition, with the sounds of
  User Story 1 scenarios 5–6.

**Hammer clock**

- **FR-012**: The hammer clock MUST count idle seconds from the last offer
  (1-second ticks), start filling the bar at 5 seconds over 9 seconds, and
  show "a la 1..." at 7, "a las 2..." at 10 and "a las 3..." at 13 seconds
  with the last offer's amount, hiding steps 1 and 2 after 2 seconds (step 1
  re-clears and re-scrolls the feed every 2 seconds until step 2, LV17
  reproduced) and keeping step 3; a new offer MUST reset it.
- **FR-013**: A clock-sync message MUST set the idle count and the bar to the
  matching position and keep the cycle running from there (fixed, LV3/LV4);
  a stop MUST halt the clock and later bidding MUST restart it (fixed, LV8).

**Ranking and counters**

- **FR-014**: The ranking MUST show position, alias and number of offers as
  received (record icon on the first row, no amounts, no empty state —
  reproduced); the counters MUST show buyers, total offers and own offers as
  received.

**Bidding**

- **FR-015**: "Mejorar tu oferta" MUST send one offer for the current amount
  with the terms flag set when the room is started, not stopped, no offer is
  pending and no terms dialog is open (Angular `sendBid` guard, ts:457-459).
  The button is disabled before the start and while sending. The amount is
  sent as it is, 0 before the first `bid.amount` (LV6 reverted to Angular
  parity, owner decision 2026-11-03). A send that does not leave the socket
  takes no lock (fixed, LV5). The amount MUST be labelled "USD" and grouped
  like the rest of the auctions feature (currency ignored, LV24 reproduced).
- **FR-016**: The pending-offer lock MUST be released by any new-offer
  message, an offer-error message, loss of the live channel, or the
  pending-offer timeout (fixed, LV5; value set in planning, 029 precedent).
- **FR-017**: An offer error MUST show the server's text in a red tooltip
  above the button for 2.5 seconds and announce it to assistive technology.
- **FR-018**: Before sending, a visitor without a pre-offer for this auction
  MUST have accepted this company's terms on the current Lima day in this
  browser; otherwise the company terms dialog (028) MUST open, and on accept
  record the acceptance in the cross-app `online` format (map §5.4,
  byte-for-byte) and send the latest next amount; with no terms available the
  "No se pudieron cargar los términos y condiciones." alert MUST show.

  > **Changed 2026-12-04** (owner): the terms decision and dialog content use the auction detail read with the visitor's Bearer token and no cache (the `/viewer?terms=1` read, as Angular's `liveService.byId()`), falling back to the server props only when that read fails. QA showed the terms-missing alert where Angular opened the terms dialog; the server props come from the anonymous detail in the 60 s Data Cache.

**Balance**

- **FR-019**: The balance MUST be checked through the site's server layer
  before the live channel opens; a missing or failing check MUST count as no
  balance (fail closed, 029 precedent; Angular checked after connecting and
  failed open — fixed, LV2). Without balance the live channel MUST NOT open
  and the "Saldo insuficiente" dialog MUST show. 60 seconds after it opens the
  balance MUST be checked again: with balance, the dialog closes and the live
  channel opens; otherwise (no balance, failure or no answer) the visitor MUST
  be sent to `/` (fixed: Angular's copy promised it but never did;
  Clarifications, Session 2026-11-03). "Aceptar" MUST send the visitor to `/`
  immediately, without a re-check. The dialog copy and layout
  MUST be those of User Story 5 (live copy, not the site's other no-credit
  dialog).

**Closing and result**

- **FR-020**: A stop message MUST bring back the mask and block the button;
  a close message MUST close the live channel and open the result modal of
  User Story 4.
- **FR-021**: The result modal MUST be the same result view as the 029 room,
  extended with this room's first-place-without-reserve heading, the
  first-place comment form, and navigation to `/` on "X" or after a
  successful "Enviar".
- **FR-022**: The comment MUST be sent through the site's server layer as
  Angular does (`POST /comment/` with the message only); whitespace-only text
  MUST be rejected; failure MUST show "Error al procesar datos" and keep the
  modal open. The LQ13 capture MUST confirm that the backend links the
  comment to the signed-in user and the auction (Clarifications, Session
  2026-11-03).

**Room state**

- **FR-023**: The room's client-side state (connection, settled/started/
  stopped, next amount, feed, ranking, counters, clock and steps, request
  lock, error, dialogs, result, users panel) MUST live in a state container
  created per room visit and discarded when the visitor leaves, changed only
  through a pure transition from (state, event) to (new state, side effects).
  Server-fetched data (auction detail, per-visitor pre-offer and standing,
  balance, channel credential, comment submission) MUST stay in the
  data-fetching cache and MUST NOT be copied into that container (added,
  owner-approved improvement).

**Sounds, accessibility, session, device**

- **FR-024**: Sounds MUST play on: every new offer ("OTROS LANCES"), reserve
  message, and countdown end (start sound); no other event; playback failures
  are ignored.
- **FR-025**: Every clickable element (users button, panel close, bid button,
  modal close) MUST be keyboard operable; the users panel and modals MUST
  handle Esc (where dismissible) and focus; next amount, new offers, step
  messages and offer errors MUST be announced politely without announcing
  every tick; visuals MUST NOT change (added).
- **FR-026**: An authorization rejection on any room read or write MUST
  invalidate the session centrally and send the visitor to sign in, returning
  to the room (fixed, LV22).
- **FR-027**: All reads and writes that need the session, and the
  live-channel credential, MUST go through the site's own server layer.
- **FR-028**: While the room is open, the screen SHOULD be kept awake where
  the browser supports it (parity with Angular's app-wide wake lock, LQ16).

### Key Entities

- **Live auction**: uid, numeric id (channel), name, start date-time (Lima),
  main image, fee name, reserve-price flag, company (slug, terms PDF), terms
  text.
- **Viewer status (per visitor)**: holds a pre-offer for this auction,
  standing (sanctioned or not).
- **Room state (per visit)**: connection status, settled, started, stopped,
  amount, feed, ranking, counters, hammer clock (idle seconds, attempts,
  last offer amount), request lock, offer error, terms/terms-missing
  dialogs, result, users panel (`openUsers`). The balance check is held by
  the balance hook, not the store (owner decision 2026-11-03).
- **Feed item**: offer (alias, amount, avatar) or reserve message (text).
- **Ranking row**: position, alias, number of offers.
- **Result (per visitor)**: place, highest amount, reserve-price flag.
- **Terms acceptance record**: company + Lima date, per browser, `online`
  family (028 format).
- **Comment**: free text (≤ 500 characters) from the first-place visitor.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Each of the eleven live message types produces its specified
  visible change in 100 % of automated runs.
- **SC-002**: The hammer clock's steps, bar fill and hides happen at 5/7/9/10/
  12/13/14 seconds after the last offer within ±250 ms, and a late joiner's
  bar matches the cycle position within one second, in 100 % of automated
  runs.
- **SC-003**: Pressing "Mejorar tu oferta" sends exactly one offer for the
  displayed (or, after terms acceptance, latest) next amount in 100 % of
  runs; double presses never send two; the button never stays disabled longer
  than the pending-offer timeout after channel loss or server silence.
- **SC-004**: No path leaves the visitor on an endless "Procesando datos..."
  outside a stop: every load, channel or read failure reaches a visible state
  within the first-message time limit.
- **SC-005**: The pre-start countdown differs from the true Lima time
  remaining by at most 1 second, verified with browsers in at least three
  time zones.
- **SC-006**: The desktop card, mobile column, users panel, terms dialog,
  alerts, balance dialog and result modal match the Angular app within 4 px
  at 1440/1024/768/375.
- **SC-007**: The terms record written by the room is byte-identical to the
  one the Angular app writes for the same company and Lima day.
- **SC-008**: Automated accessibility checks report zero critical
  violations, and the room can be followed and bid on with the keyboard
  alone.
- **SC-009**: Unit coverage ≥ 80 % of the new module; end-to-end flows exist
  for User Stories 1, 3 and 4; no automated test calls production, and no
  test replaces the data-access layer with a fake (a real local server and a
  substitutable live channel only).

## Assumptions

- **Source of truth**: Angular `feature/live` HEAD `9cffef03`; live-message
  shapes, server error texts, the meaning of the clock-sync value and the
  behaviour for not-started/closed auctions are unverified (map §0.1).
  Planning proceeds on the code-derived contract (map §3.3).
- **Blocking dependency (LQ13)**: capture the **real** `/ws/live/{id}/`
  contract (payloads of clock sync, new offer, close, offer-error texts,
  behaviour for closed and not-started auctions, guest credential answer,
  whether the close or the current state is resent after a reconnection, and
  whether `POST /comment/` is linked to the user and the auction)
  with a QA account and a live QA online auction. This capture is a **gate
  before implementing any realtime part** (FR-006–FR-008, FR-010–FR-020), as
  in 029; `/speckit-plan` and `/speckit-tasks` MUST carry it as a blocking
  task. Owner may revise in /speckit-clarify (who provides the account and
  auction).
- **Dependencies**: 014 (session, login return, invalidation), 015/017
  (auction detail, Lima time, amount format, viewer status, channel
  credential pattern, the entry link), 028 (terms dialog and acceptance
  record), 029 (standalone shell, room-state pattern, reconnecting wrapper,
  result view, sounds, connection copy).
- **Reuse**: existing plp-fend capabilities are reused rather than rebuilt:
  auction detail and viewer status reads, channel credential retrieval, the
  028 terms dialog and acceptance helper (extended to the `online` family),
  the alert dialog, the 029 result view, sound helper, Lima-time and money
  helpers. The auction detail mapping gains the reserve-price flag.
- **Defect decisions** (map §11; owner may revise in /speckit-clarify):
  - LV1 → session + sanction guard **fixed/added** (FR-001; owner decision,
    Session 2026-11-03); the endless mask part is **fixed** (FR-004).
  - LV2 → balance checked before connecting, fail closed, 60 s redirect
    **fixed** (FR-019; owner decision).
  - LV3, LV4, LV8 (hammer clock resync/restart) → **fixed** (FR-013).
  - LV5 (lock) → **fixed** (FR-015, FR-016). LV6 (unknown amount) →
    **reverted** to Angular parity (owner decision 2026-11-03): the amount
    starts at 0 and the press guards are Angular's; "USD 0" is **reproduced**.
  - LV7 (one mask for everything) → **fixed** for loading failures and silent
    channel; stop mask **reproduced** (FR-004).
  - LV9 (two JS layouts) → **fixed** (FR-005).
  - LV10 (countdown drift, dropped days) → **fixed** (FR-010).
  - LV11 → 029 reconnection policy **fixed**, no REST resync (FR-008; owner
    decision).
- **Constitution dependency**: FR-001 adds a guard to `/en-vivo/{uid}` that
  constitution Principle V did not list; Principle V and its Decision Log
  were amended via `/speckit-constitution` (2.0.0 → 2.1.0, 2026-11-03)
  before `/speckit-plan`, as 029 did.
  - LV12 (modal only leads home) → **reproduced**.
  - LV13 (comment sends message only) → **reproduced**; whitespace-only text
    **fixed**; error copy reproduced, display duration a planning detail.
  - LV14 (unhandled audio rejections) → **fixed** silently.
  - LV15 (dead feed templates) → not ported.
  - LV16 (first-place heading variant) → **reproduced**.
  - LV17 (step-1 clear repeats every 2 s) → **reproduced**.
  - LV18, LV19 (accessibility) → **added** (FR-017, FR-025).
  - LV20 (pre-offer skips terms; amount at accept time) → **reproduced**.
  - LV21 (no amounts/empty state in ranking) → **reproduced**.
  - LV22 (403 clears all storage) → **fixed** (FR-026).
  - LV23 (ignored types) → **reproduced**; unguarded parsing **fixed**.
  - LV24 (hard-coded "USD") → **reproduced**.
  - LV25 (live decided by client clock) → **reproduced**.
  - LV26 (unbounded feed, sound on own offers) → **reproduced**.
- **Other open questions** (informed defaults; owner may revise in
  /speckit-clarify):
  - LQ4 hammer clock → fixed; LQ5 lock → fixed; LQ6 mask → fixed with a
    first-message time limit; LQ7 one state, 992 px breakpoint kept; LQ8
    close → home and comment form kept; LQ9 total hours, no days; LQ10 terms
    record byte-for-byte; LQ11 pre-offer skip and accept-time amount
    reproduced; LQ12 start sound copied, sound on own offers kept; LQ14
    central session invalidation; LQ15 Angular title/description + no-index;
    LQ16 screen kept awake where supported; LQ17 accessibility added; LQ18
    bar and scrolling keep Angular's look without adding new third-party
    libraries unless they pass the constitution's audit; LQ19 live
    "Saldo insuficiente" copy and 500 px blurred layout reproduced, not
    unified with the other no-credit dialog; LQ20 result view shared with
    029 (one parameterized view, not a copy).
- **Planning-time values**: the first-message time limit (FR-004), the
  pending-offer timeout (FR-016; 029 precedent), the comment-error display
  duration (FR-022).
- **Testing rule**: no mocks of the HTTP client, `fetch` or the server data
  layer; route handlers and reads are exercised against a real local HTTP
  server, and the live channel through an injectable socket seam (029
  precedent).
- **Out of scope**: the dead Angular code of map §9, the multiple detail's
  unbound live entry, the "Green Auction" ad, changes to 017/028/029 screens
  beyond extracting the shared result view and the terms-record family.
- **Copy** is Spanish, verbatim from Angular (map §5.5, §6); the only new
  copy is the error/connection states (FR-004, FR-008: "Reconectando…", "No
  pudimos conectar con la subasta.", "Reintentar"), reused from the 029 room,
  the auction-read failure "No pudimos cargar la subasta." (reused from the
  online detail's error state), and "Subasta finalizada" (FR-008 fallback, only if the LQ13 capture shows
  the close is not resent).

## Change log

- **2026-12-04** (owner): live room terms read from the Bearer viewer detail (`?terms=1`), server props as fallback. Files: features/auctions/writes.ts, features/auctions/types.ts, app/api/auctions/online/[uid]/viewer/route.ts, features/live-auction/api/live-api.ts, features/live-auction/hooks/use-live-offer.ts, features/live-auction/components/live-terms.tsx, features/live-auction/components/live-auction-room.tsx.
- **2026-12-04** (owner): feed bid rows restored to Angular's layout (gray #eaeaea rounded card, padding 5px 15px, flex centered) so the amount sits next to the alias instead of below it; client QA report. File: features/live-auction/components/live-feed.tsx.
- **2026-12-04** (owner): the live room page reads the auction detail with the visitor's Bearer token and `cache: "no-store"` (no Data Cache), as Angular's `liveService.byId()`; public detail pages keep ISR. Files: features/auctions/client.ts, app/(standalone)/en-vivo/[uid]/page.tsx.
