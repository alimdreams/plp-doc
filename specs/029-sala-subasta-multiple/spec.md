# Feature Specification: Sala de subasta múltiple (live multiple-auction room)

**Feature Branch**: `029-sala-subasta-multiple`

**Created**: 2026-11-02

**Status**: Draft

**Input**: User description: "Implementar el módulo legado Angular
`front/multiple-auction` (sala de subasta múltiple en vivo) en plp-fend, URL
pública `/sala-subasta-multiple/{slug}`. El comportamiento debe ser
EXACTAMENTE igual al de Angular salvo decisiones explícitas."

The live multiple-auction room is where a signed-in visitor, after passing
the entry flow of `028-multiple-terms-conditions`, watches every lot of one
company's multiple auction in real time and bids on the live ones. `{slug}`
is the **company** slug: one room holds every lot of that company. Today the
link that 017/028 already produce resolves to the site's not-found page; this
feature builds the room behind it.

Behaviour was taken from the Angular code at `feature/live` HEAD `9cffef03`
(2026-10-12) and from GET-only production probes of 2026-11-02 (see
`specs/_source-maps/multiple-auction-room.md`, cited as "map §n"; its risks
and observations as "MR1–MR24"; its open questions as "Q1–Q20"). The
session-bound room reads and the live channel answer 403 without a session,
so every live message shape comes **from code only** (MR1).

## Clarifications

### Inherited from 015/017/028 (final)

- Parity at 1440/1024/768/375; Spanish routes and copy, English identifiers;
  the browser never talks to the auction service directly for anything that
  needs the session (the live channel credential included).
- Times are naive America/Lima and are read as Lima time whatever the
  visitor's time zone (017 Clarifications, 015 MR7).
- A guest who must sign in goes to `/auth/login` and is returned to the page
  they came from afterwards (plp-fend login-return convention, 017 FR-015).
- The terms-acceptance record is the one written by 028 (FR-011): per browser
  and company, valid for the current Lima calendar day.
- Product-owner rule for this feature: **the behaviour must be exactly the
  Angular app's, except for explicit decisions.** Every deliberate difference
  is listed under "Resolved while writing this spec", "Session 2026-11-02"
  and in Assumptions, each
  marked **reproduced** or **fixed**.

### Resolved while writing this spec (informed defaults)

- No site header, footer or mobile menu: the room is a full-viewport page
  (map §1.3, Q18 — reproduced).
- Lot navigation in the side panel keeps Angular HEAD's behaviour (one lot at
  a time, fade transition, previous/next arrows hidden at the ends, keyboard
  arrows); the "swiper removed" variant mentioned in the request does not
  exist in the Angular repository (map §0.1, Q9, MR23 — reproduced).
- Browser history and back: every lot change writes the lot and panel
  position into the address, and **any** back navigation opens the exit
  confirmation, whose "Aceptar" always goes to `/subastas-multiples` (Q10,
  MR13 — reproduced).
- Returning to a tab that was hidden for 5 seconds or more reloads the room
  (Q11, MR22 — reproduced).
- The room is excluded from search-engine indexing because it is
  session-gated, while keeping Angular's title and description (Q18 — added).
- Accessibility is improved without changing visuals: keyboard access to
  every clickable element, Esc and focus handling in drawers, polite
  announcements for price, leader and lot-state changes (Q19 — added, 028
  precedent).

### Session 2026-11-02

- Q: Should the room enforce Angular HEAD's entry rules (session → this
  company's terms accepted today → balance) even though constitution
  Principle V / Decision Log #6 says the multiple-auctions guard "always
  admits"? (FR-001) → A: Amend the constitution and enforce Angular HEAD's
  rules: session → company terms accepted today → balance (`GET
  /multiple/{slug}/allowed/` `has_balance`), with Angular's redirects (no
  session → sign in and back; any other unmet rule → silent redirect to
  `/subastas-multiples`). Constitution Principle V and its Decision Log
  entry MUST be amended (follow-up action: `/speckit-constitution`) before
  `/speckit-plan`.
- Q: Should the three legacy realtime defects (next-amount update zeroing
  the shown price — MR5; the bid lock sticking forever — MR4; one lot's
  close freezing every countdown — MR6) be reproduced or fixed? (FR-018) →
  A: Fix all three: a next-amount update never resets the shown current
  price; presses without a known next amount are ignored; the bid lock is
  per lot and is also released on channel loss and after a timeout; a lot
  closing freezes only that lot's countdown.
- Q: What reconnection policy should the live channel follow? (FR-006) → A:
  Use plp-fend's existing reconnecting wrapper (the
  `core/realtime/reconnecting-socket.ts` pattern): a fresh credential per
  attempt, bounded attempts with backoff, and a visible "connection lost /
  retry" state with new Spanish copy (not from Angular).
- Q: Must the real live-message contract be captured before planning, or can
  planning proceed on the code-derived contract? (Q20, MR1) → A: Planning
  proceeds now on the code-derived contract of the source map (map §3.3);
  capturing the **real** live-message contract (QA account that passes the
  entry rules + a live QA multiple room) is a **blocking task before
  implementing the realtime parts** (FR-005–FR-007, FR-012, FR-015–FR-018,
  FR-020). `/speckit-plan` and `/speckit-tasks` MUST carry it as a gate.
- Q: How does the room catch up on messages missed while the live channel
  was down? (FR-006) → A: After every successful reconnection the room
  reloads the lot list (`GET /multiple/{slug}/room/`) and re-applies it; a
  brief "Cargando..." overlay during that reload is acceptable.
- Q: What happens when the live channel connects but the server never sends
  a message? (MR2, FR-004) → A: Fixed: if no server message arrives within a
  first-message time limit (value decided in planning), the "Cargando..."
  overlay gives way to the FR-006 "No pudimos conectar con la subasta." /
  "Reintentar" state.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Enter the room and watch every lot live (Priority: P1)

A signed-in visitor who accepted the company's terms today and has balance
opens `/sala-subasta-multiple/{slug}` and sees every lot of that company as a
card grid plus a side panel for the selected lot: live state, current price,
leaders, ranking, reserve-price message, room summary counters and a
countdown to the lot's end, all updated in real time.

**Why this priority**: without a working, correctly gated room the whole
multiple-auction flow ends on a not-found page; watching is the minimum
viable room.

**Independent Test**: with a QA account that meets the entry rules and a
company with lots in every state, open the room, check the grid, the side
panel and the counters, then push each live message type from the QA room
(or a recorded session) and check the visible change.

**Acceptance Scenarios**:

1. **Given** a guest, **When** they open the room address, **Then** they are
   sent to sign in and returned to the room afterwards; no room data is
   requested.
2. **Given** a signed-in visitor without today's terms acceptance for this
   company, or without balance, or whose entry check fails, **When** they
   open the room address, **Then** they are silently redirected to
   `/subastas-multiples` (no message, MR16) — see FR-001.
3. **Given** a visitor who meets the rules, **When** the room loads, **Then**
   a centered loading spinner shows, then the grid of lot cards appears with
   a "Cargando..." overlay on every card and on the side panel until the live
   channel has delivered its first messages and been quiet for 1 second.
4. **Given** the company has no lots (or the lot list cannot be loaded),
   **Then** the empty screen shows the "no auctions" illustration and "No hay
   subastas disponibles en este momento."
5. **Given** the room is live, **Then** each card shows: image, "Lote: N"
   chip, ribbon "En vivo" (live) or "Cerrado" (finished) or none
   (upcoming/in progress), description/gallery/ranking icons with the ranking
   count "(n)", the lot name, "Garantía: USD {warranty}", the fee name,
   "Precio base:" "USD {base price}", a leaders ticker ("1er postor:" alias /
   "2do postor:" alias, alternating when both exist; otherwise "Sin ofertas"
   when live, "Subasta cerrada" when finished, nothing otherwise) and, when
   live and a current price is known, "USD {current price}".
6. **Given** the side panel for the selected lot, **Then** it shows the
   summary bar "Resumen de las subastas" with "Compr.", "Ofertas" and "Cant.
   Lotes" (zeros until the first summary), the "Cierra en:" bar with an
   hours/minutes/seconds countdown labelled "Hrs", "Min", "Seg." (hidden for
   finished lots), the company logo, "Lote: N" and the lot name, the ranking
   table ("Puesto", "Seudónimo", "Nro Ofertas", "Oferta(USD)", trophy on the
   first row, "No hay datos para mostrar" when empty) and the footer action.
7. **Given** a ranking update for a lot, **Then** its ranking table, ranking
   count, leaders ticker and current price update; the current price is the
   top offer, or the lot's base price when there are no offers.
8. **Given** a "next bid amount" update for a live lot, **Then** the amount
   shown above the panel action becomes that amount and the lot's current
   price stays as it was (fixed, MR5; FR-018).
9. **Given** a reserve-price message for a lot, **Then** a green banner with
   the server's text appears above that lot's ranking and the reserve-price
   sound plays.
10. **Given** a "stop" message for a live lot, **Then** that lot's card and
    panel show the "Esperando" overlay with a spinner.
11. **Given** an extra-time message carrying a new end time, **Then** the
    lot's countdown restarts toward the new end, a timer animation overlays
    the lot for 6 seconds and any "Esperando" overlay is removed 3 seconds
    later.
12. **Given** a room-summary message, **Then** the three summary counters
    update on every lot's panel.
13. **Given** a 1440 px viewport, **Then** the grid shows 4 card columns next
    to a 350 px panel; at 1024 px 2 columns; at 768 px 1 column; at 375 px
    the list uses the full width and the panel is a full-screen drawer opened
    by the chevron button or by clicking a card and closed by its "X".

---

### User Story 2 - Improve the offer on a live lot (Priority: P1)

The visitor selects a live lot and presses "Mejorar oferta"; the room sends
the server-provided next amount for that lot, plays the own-offer sound and
blocks further presses on that lot until the server acknowledges or rejects
the offer, the live channel is lost, or a timeout passes.

**Why this priority**: bidding is the room's reason to exist; the reported
"intermittent Mejorar oferta click" defect lives here (MR4).

**Independent Test**: on the QA room, select a live lot, press "Mejorar
oferta", check the outgoing offer carries the displayed next amount and the
terms flag, the button disables, and re-enables on the acknowledgement; then
trigger a rejection and check the alert.

**Acceptance Scenarios**:

1. **Given** a live lot with a known next amount, **When** "Mejorar oferta"
   is pressed, **Then** one offer for exactly that amount is sent for that
   lot with the terms flag set, the own-offer sound plays immediately, and
   the button becomes disabled (grey) — with no confirmation dialog, no
   amount input and no client-side validation.
2. **Given** an offer is pending on a lot, **Then** that lot's "Mejorar
   oferta" button is disabled until the server acknowledges the offer or
   reports an error, the live channel is lost, or the pending-offer timeout
   passes; other lots' buttons stay usable (per-lot lock, fixed, MR4; see
   FR-017).
3. **Given** an offer is rejected, **Then** 1 second later an alert titled
   "Mensaje" shows the server's text with a single "Aceptar" button, cannot
   be dismissed by clicking outside, and the buttons are usable again.
4. **Given** a lot in state upcoming/in progress, **Then** the panel button is
   shown without icon or label and pressing it does nothing (MR10,
   reproduced).
5. **Given** the next amount for the lot has not yet been received, or the
   live channel is not connected, **When** the visitor presses the button,
   **Then** nothing is sent, no sound plays and no lock is set (fixed, MR4;
   Angular set the lock and never released it until reload).
6. **Given** an offer is pending, **When** the live channel is lost or the
   server does not answer within the pending-offer timeout, **Then** the
   lock is released and the button is usable again (fixed, MR4; FR-018).

---

### User Story 3 - Lot closing and personal result (Priority: P2)

When a live lot closes, the room shows a closing animation, moves the lot to
finished, and the visitor can open "Ver resultados" to see their own result.

**Why this priority**: it completes the bidding loop and tells winners and
second bidders what happens next; the room is still useful without it.

**Independent Test**: on the QA room, bid on a lot and let it close; check
the overlays and timings, the state change, the button change and the result
modal copy for first, second and other places.

**Acceptance Scenarios**:

1. **Given** a live lot, **When** its close message arrives with this
   visitor's result, **Then** the result is stored, a hammer animation with
   "Cerrando lote" overlays the card and the panel for 8 seconds, any
   "Esperando" overlay is removed after 3 seconds, and after the 8 seconds
   the lot becomes finished: ribbon "Cerrado", countdown bar hidden,
   ticker "Subasta cerrada" when there are no leaders.
2. **Given** a finished lot, **Then** the panel button is red with a search
   icon and the label "Ver resultados"; pressing it opens the result modal.
3. **Given** the result says first place and a reserve price exists, **Then**
   the modal shows image 1 and "¡Felicitaciones! Pasaste la posta y quedaste
   como PRIMER MEJOR POSTOR de la subasta."; first place without reserve
   price → check image and "¡Enhorabuena! eres el mejor postor"; second place
   → image 2 and "Quedaste como SEGUNDO MEJOR POSTOR"; anything else → image
   3 and "Lo sentimos no pasaste la posta, tu oferta fue superada."
4. **Given** the result modal, **Then** it shows "Tu mayor oferta fue de",
   "USD {amount}", and for first place "Su oferta será evaluada por el
   vendedor y nos comunicaremos en breve con usted para informarle los pasos
   a seguir." (with a mail icon) or for second place "Su oferta se mantendrá
   en espera y su garantía quedará retenida mientras se valida al primer
   mejor postor."; it closes only with its "X"; it is 604 px wide at 1440 px
   and full screen below 1200 px.
5. **Given** a lot that was already finished when the room loaded (no result
   received), **When** "Ver resultados" is pressed, **Then** the modal shows
   the losing copy with "USD 0" (MR9, reproduced).
6. **Given** a lot closes, **Then** only that lot's countdown freezes; the
   countdowns of the other lots keep running (fixed, MR6; Angular froze
   every countdown).

---

### User Story 4 - Lot information on demand (Priority: P2)

From a card, the visitor opens a side drawer with the lot's description and
technical sheet, its gallery and video, or its participants ranking.

**Why this priority**: bidders need the lot details to decide, but the room
works without them.

**Independent Test**: from a card, open each of the three drawers; check the
blocking "Procesando..." loader, the content, closing by "X", backdrop and
Esc, and the error alert when the lot detail cannot be read.

**Acceptance Scenarios**:

1. **Given** a card, **When** its description, gallery or ranking icon is
   pressed, **Then** the card is not selected, a blocking "Procesando..."
   loader shows while the lot detail is read, and a 478 px drawer slides in
   from the right over a dark backdrop with "Lote: N" and the lot name.
2. **Given** the description drawer, **Then** it shows "Descripción", the
   lot's sanitized rich description and, when a technical sheet exists, a
   "Descargar ficha técnica" link that opens it in a new tab.
3. **Given** the gallery drawer, **Then** it shows "Galería de imagenes"
   (sic), the lot video when one exists, and a three-column grid of images;
   pressing **any** image opens a 781 px image carousel starting at the first
   image (reproduced), with arrows hidden at the ends and page scrolling
   locked while it is open.
4. **Given** the ranking drawer, **Then** it shows "Participantes" and the
   lot's ranking table as it was when the drawer opened (snapshot, not live —
   reproduced).
5. **Given** the lot detail cannot be read, **Then** the loader closes and an
   alert shows "Error al procesar los datos".
6. **Given** an open drawer, **Then** it closes with its "X", by clicking the
   backdrop, or with Esc, and focus returns to the icon that opened it.

---

### User Story 5 - Room companions: connected users and streaming (Priority: P3)

The visitor opens a floating, draggable list of the users in the room and,
when the lot has a stream, a floating video player.

**Why this priority**: social context and video are secondary to bidding.

**Independent Test**: press "Usuarios Conectados", check the list, wait 20
seconds for a refresh, drag the popup and keep interacting with the room;
open the video from a lot with a stream.

**Acceptance Scenarios**:

1. **Given** the room, **Then** a fixed "Usuarios Conectados" tab is visible
   at the bottom-left at every width.
2. **When** it is pressed, **Then** a 350 px popup titled "Usuarios en la
   sala" opens without a backdrop (the room stays usable), can be dragged,
   shows "Cargando..." then a table "N°", "Seudónimo", "N° Ofertas", or "No
   hay usuarios conectados" when empty, and refreshes every 20 seconds while
   open.
3. **Given** each press opens another popup instance (reproduced), **Then**
   each instance closes with its own circled "X" and stops refreshing.
4. **Given** the list cannot be read, **Then** the popup shows "No hay
   usuarios conectados" and keeps refreshing every 20 seconds (fixed: Angular
   kept "Cargando..." forever on a first failure, MR14).
5. **Given** a lot with a stream, **Then** its panel's countdown bar shows a
   video button that pulses an "En vivo" tooltip every 2.5 seconds; pressing
   it opens a 350 px draggable, backdrop-less popup that plays the stream
   automatically, closed by its circled "X".

---

### User Story 6 - Navigation and attention cues (Priority: P3)

The visitor moves between lots from the grid or the panel, keeps the
selected lot in the address, is asked before leaving with the back button,
and is alerted visually during the last hour.

**Why this priority**: it polishes orientation and attention; the room works
without it.

**Independent Test**: click cards and use the panel arrows/keyboard; check
the highlighted card, the address and the back confirmation; reload with a
lot in the address; simulate a first lot entering its last hour.

**Acceptance Scenarios**:

1. **Given** the room, **When** a card is clicked, **Then** it becomes the
   highlighted card (blue border), scrolls into view, the panel shows that
   lot (on mobile the panel drawer opens) and the address records the lot
   and its panel position.
2. **Given** the panel, **When** the visitor uses its arrows or keyboard
   arrows, **Then** the selected lot changes the same way (highlight,
   address).
3. **Given** an address naming a lot, **When** the room loads, **Then** that
   lot is highlighted and, once the live channel settles, the panel moves to
   the recorded position; an unknown lot falls back to the first lot.
4. **Given** the room, **When** the visitor uses the browser back button,
   **Then** they stay in the room and a confirmation "Estás a punto de salir
   de la sala de subastas. ¿Estás seguro?" asks with "Aceptar" (goes to
   `/subastas-multiples`) and "Cancelar" (stays). "Volver" at the top of the
   list triggers the same confirmation. Leaving by a typed address or an
   in-app link is not confirmed.
5. **Given** the first lot's end is one hour away or less, **Then** every live
   card pulses a red border for 4 seconds every 30 seconds until the first
   lot's original end time (map §4.4; extensions do not re-arm it —
   reproduced; Lima-time parsing — fixed, MR8).
6. **Given** the tab was hidden for 5 seconds or more, **When** it becomes
   visible again, **Then** the room reloads (re-running the entry checks).

---

### Edge Cases

- A lot shows no current price and no next amount until its first ranking or
  amount update arrives (map §11.1, reproduced).
- The live channel connects but the server sends no message within the
  first-message time limit → the "Cargando..." overlay gives way to "No
  pudimos conectar con la subasta." / "Reintentar" (MR2, fixed; FR-004,
  FR-006).
- A message for an unknown lot, an unknown message type, or the ignored types
  (time, total, participants, offers) → no visible change.
- A malformed live message → ignored; the room keeps working (fixed: Angular
  threw inside the handler).
- "Esperando" and the closing hammer overlap for up to 3 seconds (MR11,
  reproduced).
- A winning lot's button shows white text on lime during the 8-second closing
  window (MR12, reproduced cosmetic quirk).
- A stop or close for a lot that is not live → the flags are set but no
  overlay shows (overlays only render for live lots).
- Every lot finished → no special "room ended" screen; every card "Cerrado",
  every button "Ver resultados".
- Countdown hours are unbounded (e.g. "50" hours); a past end time shows
  00/00/00 and stops.
- Copy quirks kept verbatim: "2do postor:" without a following space,
  "Galería de imagenes" without accent, "Usuarios Conectados" on two lines.
- A lot without a video → the gallery drawer shows only images (fixed:
  Angular rendered an empty player).
- The "Descargar ficha técnica" link opens in a new tab without giving the
  opened page access to the room (fixed security gap).
- An expired session on any room read → the session is invalidated as in
  014 and the visitor goes to sign in (Assumptions, Q17).
- Two tabs on the same room → each holds its own channel and locks.
- The live channel drops → the room shows the "Reconectando…" state while
  bounded reconnection attempts run (each with a fresh credential); pending
  offer locks are released; after the last attempt fails the room shows "No
  pudimos conectar con la subasta." with a "Reintentar" button that starts
  the attempts over (FR-006; new copy). After a successful reconnection the
  room reloads the lot list behind a brief "Cargando..." overlay to catch up
  on missed messages (FR-006).
- Sound playback blocked by the browser → silently ignored.
- A very long lot or company name wraps inside its card/panel without
  overflowing.

## Requirements *(mandatory)*

### Functional Requirements

**Entry and shell**

- **FR-001**: The room at `/sala-subasta-multiple/{slug}` MUST admit a
  visitor only when, in order: they are signed in (otherwise → sign in,
  returning to the room); they accepted this company's terms on the current
  Lima day in this browser (028 FR-011); and the entry check reports balance
  (missing or failing → no balance). Any unmet rule after sign-in MUST
  redirect silently to `/subastas-multiples`. This enforces Angular HEAD's
  rules, as constitution 2.0.0 Principle V / Decision Log #6 now require
  (amended from "`MultipleAuctionsGuard` always returns true";
  Clarifications, Session 2026-11-02).
- **FR-002**: The room address without a slug MUST resolve to the site's
  not-found page.
- **FR-003**: The room MUST render full-viewport with a light-blue
  background and without the site header, footer or mobile menu; its title
  MUST be "Sala de subasta Online - Múltiple | Pasalaposta" and its
  description "Bienvenido a Pasa La Posta! La Mejor plataforma de subastas
  online de carros, camiones, chatarra, maquinaria pesada, etc."; it MUST be
  excluded from indexing.
- **FR-004**: The room MUST show, in order: a loading spinner while the lot
  list loads; the empty screen ("No hay subastas disponibles en este
  momento.") when the list is empty or cannot be loaded (map §4.1,
  reproduced); otherwise the room with "Cargando..." overlays until the live
  channel has delivered messages and been quiet for 1 second. If the channel
  connects but no server message arrives within the first-message time limit
  (value set in planning), the overlays MUST give way to the FR-006 "No
  pudimos conectar con la subasta." / "Reintentar" state (fixed, MR2).

**Live channel**

- **FR-005**: The room MUST open one live channel per room (company), using a
  credential obtained server-side for the room, and MUST apply the ten
  message types of map §3.3 to the lot named by each message: next amount,
  ranking, new offer, offer error, stop, extra time, close, room stats,
  summary, reserve-price message.
- **FR-006**: The live channel MUST reconnect with the site's existing
  reconnection pattern: a fresh server-side credential before every attempt,
  a bounded number of attempts with growing delays, and a visible state —
  "Reconectando…" while attempts run, then "No pudimos conectar con la
  subasta." with a "Reintentar" button that starts the attempts over (fixed,
  MR3/MR7; Angular retried every 5 seconds forever with the same credential
  and showed nothing). This copy is **new** (not from Angular) and reuses
  the auctions feature's existing channel wording. After every successful
  reconnection the room MUST reload the lot list (`GET
  /multiple/{slug}/room/`) and re-apply it to catch up on missed messages; a
  brief "Cargando..." overlay MAY show during that reload.
- **FR-007**: Unknown message types, unknown lots and malformed messages MUST
  be ignored without breaking the room.
- **FR-008**: Each room visit MUST start from a clean state (no selection,
  counters or panel position carried over from a previous visit — fixed,
  MR15).

**Lots, cards and panel**

- **FR-009**: Lot state MUST follow the server's value (upcoming, in
  progress, live, finished); the live channel MUST only move a lot from live
  to finished, 8 seconds after its close message.
- **FR-010**: Cards and panel MUST show the content, copy and overlays listed
  in User Story 1 scenarios 5–6 and User Story 3 scenario 1; overlays
  ("Esperando", timer animation, "Cerrando lote") MUST render only for live
  lots and MAY stack.
- **FR-011**: Ranking updates MUST set the lot's ranking, ranking count,
  leaders (first and second alias) and current price (top offer, or base
  price when empty); the ranking table MUST show position (trophy on first),
  alias, number of offers, amount, and the offer time on hover.
- **FR-012**: Extra time MUST update the lot's end time and restart its
  countdown, show the timer animation for 6 seconds and clear "Esperando" 3
  seconds later.
- **FR-013**: The countdown MUST count down to the lot's end time read as
  Lima time against the device clock, in hours (unbounded), minutes and
  seconds, ticking every second with a flip animation of each changed digit,
  and stop at 00/00/00; it MUST be hidden for finished lots.
- **FR-014**: Amounts MUST be prefixed "USD" and grouped like the rest of the
  auctions feature; the warranty MUST be shown as received (MR19,
  reproduced).

**Bidding**

- **FR-015**: "Mejorar oferta" on a live lot with a known next amount and a
  connected live channel MUST send one offer for the lot's current next
  amount with the terms flag set, play the own-offer sound on press, and
  disable that lot's button, with no confirmation or amount input; a press
  without a known next amount or while the channel is not connected MUST do
  nothing (FR-018).
- **FR-016**: An offer error MUST, after 1 second, show the server's text in
  a 375 px alert titled "Mensaje" with only "Aceptar", not dismissible by
  outside click, and release the lock; a new-offer acknowledgement MUST
  release the lock immediately.
- **FR-017**: The pending-offer lock MUST be per lot (fixed, MR4; Angular
  locked every lot): it disables only the lot the offer was sent for and is
  released by that lot's acknowledgement or error (FR-016), by loss of the
  live channel, or when the pending-offer timeout passes. The timeout value
  is a planning detail (the source map gives none; the auctions feature's
  pre-offer channel uses 15 seconds as precedent).
- **FR-018**: The legacy realtime defects MUST be fixed: a next-amount
  update MUST NOT reset the shown current price (MR5); presses without a
  known next amount MUST be ignored and the lock MUST NOT stick (MR4,
  FR-015/FR-017); a lot's close MUST freeze only that lot's countdown
  (MR6).
- **FR-019**: For upcoming/in-progress lots the panel button MUST render
  without icon or label and do nothing (MR10, reproduced).

**Closing and result**

- **FR-020**: A close message MUST store the visitor's result for that lot,
  show the closing overlay for 8 seconds, then mark the lot finished; the
  button MUST become red "Ver resultados" with a search icon.
- **FR-021**: "Ver resultados" MUST open the result modal with the image,
  heading, subtitle, amount and message of User Story 3 scenarios 3–4; with
  no stored result it MUST show the losing copy and "USD 0" (MR9,
  reproduced).

**Drawers and popups**

- **FR-022**: The description, gallery and ranking drawers MUST read the lot
  detail on every open behind a blocking "Procesando..." loader, show
  "Error al procesar los datos" on failure, and present the content of User
  Story 4; the ranking drawer is a snapshot.
- **FR-023**: The connected-users popup MUST behave as User Story 5
  scenarios 1–4 (multiple instances, draggable, no backdrop, 20-second
  refresh per open instance, failure shown as empty).
- **FR-024**: The streaming popup MUST play the lot's stream automatically in
  a draggable, backdrop-less 350 px popup.

**Navigation and cues**

- **FR-025**: Selecting a lot (card click or panel navigation) MUST
  highlight its card, scroll it into view, show it in the panel (opening the
  panel drawer on mobile) and record the lot and panel position in the
  address as a new history entry; the address MUST select the lot on load.
- **FR-026**: Any back navigation and "Volver" MUST keep the visitor in the
  room and open the 300 px exit confirmation (no title, "Aceptar" →
  `/subastas-multiples`, "Cancelar" → stay).
- **FR-027**: Returning to a tab hidden for 5 seconds or more MUST reload
  the room.
- **FR-028**: The last-hour red pulse MUST behave as User Story 6 scenario 5.

**Sounds, accessibility, session**

- **FR-029**: The own-offer and reserve-price sounds MUST play on the events
  of FR-015 and US1 scenario 9; no other event plays a sound; playback
  failures are ignored.
- **FR-030**: Every clickable element MUST be keyboard reachable and
  operable; drawers MUST close on Esc and return focus; price, leader,
  overlay and lot-state changes MUST be announced politely to assistive
  technology without announcing every countdown tick; visuals MUST NOT
  change.
- **FR-031**: An authorization rejection on any room read MUST invalidate
  the session centrally as in 014 (constitution IV) and send the visitor to
  sign in.
- **FR-032**: All room reads that need the session, and the live-channel
  credential, MUST go through the site's own server layer.

### Key Entities

- **Room**: one company's multiple auction, identified by the company slug;
  holds its lots, summary counters (buyers, offers, lots) and the live
  channel.
- **Lot**: id, uid, name, lot number, state (upcoming, in progress, live,
  finished), end date and time (Lima), base price, warranty, fee name, main
  image, company logo, optional stream; plus live-only values: next amount,
  current price, ranking, leaders, reserve-price message, transient flags
  (waiting, extra time, closing) and the visitor's result.
- **Ranking entry**: alias, amount, number of offers by that bidder, time.
- **Lot result (per visitor)**: amount, place, reserve price, lot.
- **Lot detail (on demand)**: name, lot number, rich description, technical
  sheet, video, images.
- **Connected user**: alias, number of offers.
- **Terms acceptance record**: from 028 (company + Lima day, per browser).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 100 % of automated runs, a visitor who does not meet every
  entry rule never sees room data, and one who meets them sees the lot grid.
- **SC-002**: Each of the ten live message types produces its specified
  visible change (including the 1/3/6/8-second delays, within ±250 ms) in
  100 % of automated runs.
- **SC-003**: A live update is visible on the card and the panel within 1
  second of its arrival in 95 % of cases with 50 lots in the room.
- **SC-004**: Pressing "Mejorar oferta" sends exactly one offer for the
  displayed next amount in 100 % of runs, and double presses never send two.
- **SC-005**: The countdown differs from the true Lima time remaining by at
  most 1 second, verified with browsers set to at least three time zones.
- **SC-006**: Grid, card, panel, drawers, popups, result modal, alerts and
  empty screen match the Angular app within 4 px at 1440/1024/768/375.
- **SC-007**: Lot descriptions from every sampled lot render with zero
  executable content.
- **SC-008**: Automated accessibility checks report zero critical
  violations, and a lot can be selected, inspected and bid on with the
  keyboard alone.
- **SC-009**: Unit coverage ≥ 80 % of the new module; end-to-end flows exist
  for User Stories 1, 2 and 3; no automated test calls production.

## Assumptions

- **Source of truth**: Angular `feature/live` HEAD `9cffef03`; the live
  message shapes and server error texts are unverified (MR1). Planning
  proceeds on the code-derived contract (map §3.3).
- **Blocking dependency (Q20)**: capture the **real** live-message contract
  using a QA account that passes the entry rules and a live QA multiple
  room. This capture is a **gate before implementing any realtime part**
  (FR-005–FR-007, FR-012, FR-015–FR-018, FR-020); `/speckit-plan` and
  `/speckit-tasks` MUST record it as a blocking task, and any difference
  from the code-derived contract updates the plan before realtime work
  starts.
- **Dependencies**: 014 (session, login return, invalidation), 015/017
  (auction foundation, Lima time, amount format, sanitized rich text, video
  embed), 028 (entry flow and terms-acceptance record).
- **Where the entry checks run** (server, edge, or after hydration for the
  browser-only acceptance record) is a planning decision (Q2 of the map);
  the observable behaviour is FR-001.
- Decisions on the remaining open questions (map §14):
  - Q1 entry rules → Angular HEAD's rules enforced; constitution Principle
    V / Decision Log #6 amended in constitution 2.0.0 (Clarifications,
    Session 2026-11-02).
  - Q3 reconnection → site's reconnection pattern, **fixed** (FR-006).
  - Q4/Q5/Q6 → all three **fixed** (FR-017, FR-018).
  - Q7 result without data → **reproduced** (losing copy, USD 0).
  - Q8 empty inert button for states 1/2 → **reproduced**.
  - Q9 panel lot navigation with arrows/keyboard/fade → **reproduced**.
  - Q10 history entry per lot change + forced back confirmation →
    **reproduced**.
  - Q11 reload after ≥ 5 s hidden → **reproduced**.
  - Q12 connected-users popup: multiple instances and drag **reproduced**;
    endless "Cargando..." on failure **fixed** (shown as empty; constitution
    IV explicit states).
  - Q13 hard-coded "USD" and raw warranty → **reproduced**.
  - Q14 red pulse (first lot, last hour, 30 s cadence, 4 s on, no re-arm)
    **reproduced**; browser-zone parsing **fixed** to Lima time.
  - Q15 animations and gifs keep Angular's look and timings; the technique
    is a planning decision subject to the constitution's library audit.
  - Q16 both sounds copied; blocked playback ignored silently.
  - Q17 authorization rejection → plp-fend's central session invalidation
    (014), not Angular's logout + clear-all-storage + go home; acceptance
    records survive (fixed, constitution IV/V).
  - Q18 full-screen shell and Angular title/description **reproduced**;
    no-index **added**.
  - Q19 keyboard, Esc/focus, polite announcements **added** (FR-030).
  - Q20 contract capture → planning on the code-derived contract; real
    capture is a blocking gate before realtime implementation.
  - MR2 endless loader → **fixed** with a first-message time limit (FR-004).
  - Resync after reconnection → lot list reloaded (**added**, FR-006).
- Room load failure shows the empty screen (MR17, reproduced); a credential
  or connection failure, or no server message within the first-message time
  limit, ends in the visible "No pudimos conectar con la subasta." /
  "Reintentar" state instead of a never-ending "Cargando..." (FR-004,
  FR-006).
- Planning-time values: the first-message time limit (FR-004) and the
  pending-offer timeout (FR-017).
- Out of scope: the dead Angular code listed in map §10, the online live
  room (`/en-vivo`), comments, `can-participate`, and changes to 017/028
  screens.
- Copy is Spanish, verbatim from Angular (map §5.3, §6, §8); the only new
  copy is the connection state of FR-006 ("Reconectando…", "No pudimos
  conectar con la subasta.", "Reintentar"), reused from the auctions
  feature's existing channel copy.

## Change log

- **2026-11-25** (owner): Modern Web Guidance legacy-scan refactor, no behaviour change: the close countdown unit list uses toReversed() instead of an in-place reverse. Commit 49b3878. Files: features/multiple-auction-room/components/close-countdown.tsx.
