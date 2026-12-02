# Contract: room page, UI behaviour and copy (030)

Pixel values, colours and breakpoints come from map §6–§7 and are not
repeated here; this file fixes routes, states, component boundaries and the
exact copy. Copy is Spanish and verbatim (map §5.5, §6); new copy only in §7.

## 1. Route

| Path | Result |
| --- | --- |
| `/en-vivo/{uid}` | `app/(standalone)/en-vivo/[uid]/page.tsx` (dynamic; reads cookies) |
| `/en-vivo` | site not-found (FR-002) |
| `/en-vivo/{uid}/{more}` | site not-found |
| `uid` failing `AUCTION_UID_PATTERN` | `notFound()` |
| unknown auction (detail 404) | `notFound()` |

Metadata (`export const metadata`, `LIVE_METADATA`):

```ts
{
  title: { absolute: "Subasta en vivo | Pasa La Posta" },
  description: "Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.",
  robots: { index: false, follow: false },
}
```

No canonical/Open Graph (session page, not `(public)`; IX).

## 2. Entry sequence (FR-001, FR-019; research R2)

1. Server: no session → 307 to `/auth/login?returnUrl=/en-vivo/{uid}` (no
   room data read).
2. Server: standing 401/403 → `/api/auth/expired?returnUrl=/en-vivo/{uid}`;
   sanctioned → `/subastas/{uid}`; standing failure → continue.
3. Server: detail → not-found / `LiveLoadError` / client root with
   `LiveAuction`.
4. Client: "Procesando datos..." mask; balance check
   (`/allowed`) → no balance / failure → "Saldo insuficiente" dialog (channel
   never opened); 60 s → re-check → balance → dialog closes, channel opens;
   else `/`. "Aceptar" → `/`.
5. Client: channel opens (fresh credential); first frame → mask off.

## 3. Room states (FR-004)

| State | Render |
| --- | --- |
| detail read failed | `LiveLoadError`: "No pudimos cargar la subasta." + "Reintentar" (`router.refresh()`) in the room shell |
| balance checking / connecting / waiting for the first frame | white mask "Procesando datos..." + 40 px blue dash spinner over the room |
| balance blocked | mask + "Saldo insuficiente" dialog |
| reconnecting | room + status bar "Reconectando…" (`role="status"`) above the feed |
| failed (wrapper failed, 10 s without a first frame, sanctioned credential) | status bar "No pudimos conectar con la subasta." + "Reintentar"; if not settled, it replaces the mask |
| pre-start (settled, `!started`) | feed area: "Iniciaremos" / "la subasta en:" + lime clock chip `HH:MM:SS`; button disabled |
| live | "Comenzó la subasta" pill first, then the feed; hammer clock |
| stopped | mask "Procesando datos..." over everything; button `pointer-events: none` |
| result | result modal over the room (channel closed) |
| finished (conditional fallback, research R7) | "Subasta finalizada" in place of the feed; button hidden; channel closed |

## 4. Components (`features/live-auction/components/`)

| Component | Kind | Responsibility |
| --- | --- | --- |
| `LiveAuctionRoom` | client root | providers (`LiveApiContext`, `LiveStoreProvider`, `LiveSocketContext` seam), balance gate, channel, layout, dialogs |
| `LiveMask`, `LiveLoadError`, `LiveConnectionNotice` | client | §3 |
| `RoomLayout` (→ `DesktopLayout` ≥ 992 px / `MobileLayout`) | client | map §6.2 / §6.3 via `useMediaQuery("(min-width: 992px)")` |
| `LiveHeader` | client | image, "Subasta con precio mínimo" band; mobile counters overlay |
| `PreStartCountdown` | client | §9 data-model; dispatches `countdownEnded` once |
| `LiveFeed` | client | "Comenzó la subasta", bid items, reserve pills, slide-in, native scroll on `subscribeScroll` |
| `HammerBar` | client | red band ("USD {amount}", hammer, step message) + CSS progress bar (60/40 px) |
| `RankingTable` | client | desktop column and users panel table |
| `LiveCounters` | client | desktop strip / mobile overlay |
| `UsersPanel` | client | mobile full-screen "Ranking de usuarios" (Base UI Dialog, slide .35 s) |
| `BidButton` (+ `BidErrorTooltip`) | client | desktop and mobile variants; press → `useLiveOffer` |
| `LiveTerms` | client | `CompanyTermsDialog` (accept) + "No se pudieron cargar…" `AlertDialog` |
| `BalanceDialog` | client | FR-019 |
| `LiveResultModal` (+ `CommentForm`) | client | shared `ResultModal variant="live"` + comment |
| `LiveAnnouncer` | client | polite live region (FR-025) |
| `LiveFinished` | client | conditional "Subasta finalizada" |

The page (Server Component) renders only `<LiveAuctionRoom auction=… />` or
`<LiveLoadError />`.

## 5. Layout (SC-006)

- ≥ 992 px: black 87 % veil; centered card max 800 px wide, 95vh high, bg
  `#eaeaea`, radius 5; left column (170 px header image, feed, hammer bar
  60 px), right column 408 px (uppercase 23 px name, ranking table, bid
  button, "{fee} del valor <br/> de adjudicación.", counters strip 60 px
  `#313131`).
- < 992 px: full-screen column `h-dvh`: 180 px header with the reserve band
  and the three counters overlaid, 14 px ellipsized name, feed, hammer bar
  40 px, "{fee} del valor de adjudicación." 11.5 px, row with the 50×50 lime
  users button and the bid button ("USD {n}" 25 px + "Mejorar <br/> tu
  oferta"); users panel slides in from the right.
- Result modal: 604 px from 1200 px, full screen below. Terms dialog: 900 px,
  full screen below 576 px. Alerts: 375 px ("Mensaje"), 500 px ("Saldo
  insuficiente").

## 6. Copy (verbatim)

| Where | Copy |
| --- | --- |
| mask | "Procesando datos..." |
| pre-start | "Iniciaremos", "la subasta en:" |
| feed | "Comenzó la subasta"; bid item "Oferta USD {amount}" (number pipe grouping); reserve pill = server text |
| header | "Subasta con precio mínimo" (desktop), "Subasta con <br/> precio mínimo" (mobile) |
| hammer | "USD {amount}"; "a la 1...", "a las 2...", "a las 3..." |
| ranking | "Puesto", "Seudónimo", "Nro de ofertas"; panel title "Ranking de usuarios" |
| counters | "Compradores", "Ofertas totales", "Ofertas propias" |
| fee | "{fee.name} del valor <br/> de adjudicación." (desktop), "{fee.name} del valor de adjudicación." (mobile) |
| button | "Mejorar tu oferta" + "USD {n}" (desktop); "USD {n}" + "Mejorar <br/> tu oferta" (mobile) |
| bid error | server text (red tooltip, 2.5 s) |
| terms | dialog title "Términos y condiciones"; "Acepto los términos y condiciones"; "Aceptar" (028) |
| terms missing | alert title "Mensaje", "No se pudieron cargar los términos y condiciones.", "Aceptar" |
| balance | title "Saldo insuficiente"; "Necesitas un saldo mínimo para participar en esta subasta. Por favor, recarga tu cuenta en " + link "Admin / Recargar Saldo" (`/admin/recargar-saldo`, underlined) + " para poder participar. Pasado 1 minuto, serás redirigido fuera de la sala si no has recargado tu saldo."; "Aceptar" |
| result | headings: "¡Felicitaciones! Pasaste la posta y quedaste como PRIMER MEJOR POSTOR de la subasta." / "Enhorabuena eres el mejor postor, tu oferta ha sido enviada a consulta" / "Quedaste como SEGUNDO MEJOR POSTOR" / "Lo sentimos no pasaste la posta, tu oferta fue superada."; "Tu mayor oferta fue de"; "USD {amount}"; 1st note (mail icon) "Su oferta será evaluada por el vendedor y nos comunicaremos en breve con usted para informarle los pasos a seguir."; 2nd note "Su oferta se mantendrá en espera y su garantía quedará retenida mientras se valida al primer mejor postor." |
| comment | label "Comentario", placeholder "Deja tu comentario", button "Enviar"; error "Error al procesar datos" |

## 7. New copy (not Angular)

- Connection (reused from `AUCTION_COPY`): "Reconectando…", "No pudimos
  conectar con la subasta.", "Reintentar".
- Detail read failure (reused `AUCTION_COPY.detail.error`): "No pudimos
  cargar la subasta." + "Reintentar".
- Conditional fallback (Session 2026-11-03): "Subasta finalizada".

## 8. Accessibility additions (FR-025, no visual change)

- Users button, panel close, bid button and modal close are real `<button>`s
  with accessible names; images get `alt` (auction name; avatars `alt=""`).
- Users panel and modals: Base UI focus trap, Esc where dismissible (users
  panel yes; result, terms-accept, alerts no), focus return to the opener.
- One polite live region announces the next amount, new offers ("Oferta USD
  {n}, {alias}"), step messages and offer errors; never clock ticks or the
  countdown.
- `prefers-reduced-motion`: slide-in, band and hammer transitions off.

## 9. Assets

`public/audio/inicio-auction.mp3` (new copy), `public/audio/otros-lances.mp3`,
`public/audio/se-levanta-precio-de-reserva.mp3`,
`public/images/live-auction/rec.png` (new copy), `public/images/avatars/6.png`,
`public/images/multiple-auction-room/result/{1,2,3,check}.png` (research
R17). Inline SVG icons in `components/icons.tsx`.
