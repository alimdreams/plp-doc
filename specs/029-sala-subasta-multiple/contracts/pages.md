# Contract: room page, UI behaviour and copy (029)

Pixel values, colours and breakpoints come from map §6–§8 and are not
repeated here; this file fixes routes, states, component boundaries and the
exact copy. Copy is Spanish and verbatim (map §5.3, §6, §8); the only new
copy is §7 "connection".

## 1. Route

| Path | Result |
| --- | --- |
| `/sala-subasta-multiple/{slug}` | `app/(standalone)/sala-subasta-multiple/[slug]/page.tsx` (dynamic; reads cookies) |
| `/sala-subasta-multiple` | site not-found (FR-002) |
| `/sala-subasta-multiple/{slug}/{more}` | site not-found |
| invalid slug (pattern) | `notFound()` |

Metadata (`export const metadata`):

```ts
{
  title: { absolute: "Sala de subasta Online - Múltiple | Pasalaposta" },
  description: "Bienvenido a Pasa La Posta! La Mejor plataforma de subastas online de carros, camiones, chatarra, maquinaria pesada, etc.",
  robots: { index: false, follow: false },
}
```

No canonical/Open Graph (session-gated, not a public `(public)` route; IX).

## 2. Entry sequence (FR-001, research R2)

1. Server: no session → 307 to `/auth/login?returnUrl=/sala-subasta-multiple/{slug}{?query}`.
2. Client `RoomGate` (centered spinner): terms not accepted today →
   `router.replace("/subastas-multiples")`; entry check `guest` → login
   with `returnUrl`; no balance / failure → `router.replace("/subastas-multiples")`;
   otherwise the room mounts. No message is shown on any redirect (MR16).

## 3. Room states (FR-004)

| State | Render |
| --- | --- |
| gate checking / lots loading | centered 30×30 spinner, padding 80 px 0 |
| empty (no lots, or E2 failure) | `404-auction.svg` + h1 "No hay subastas disponibles en este momento." |
| lots, channel not settled | grid + panel, "Cargando..." overlay on every card and on the panel |
| settled | live room |
| reconnecting | room + status bar "Reconectando…" (`role="status"`) at the top of the list column |
| failed (wrapper failed, credential error, or 10 s without a first frame) | status bar "No pudimos conectar con la subasta." + "Reintentar"; if not yet settled, the "Cargando..." overlays are replaced by the same message and button on the panel |
| resync after reconnect | brief "Cargando..." overlays until the reload and 1 s settle |

## 4. Components (feature `components/`)

| Component | Kind | Responsibility |
| --- | --- | --- |
| `MultipleAuctionRoom` | client root | providers (store, `RoomApiContext`), gate, load, channel, layout |
| `RoomGate` | client | §2 |
| `LotGrid` / `LotCard` | client | map §6.2; card click selects (US6-1); icons open drawers (stopPropagation) |
| `LotPanel` | client | map §6.3 for the selected lot only; arrows + keyboard; mobile drawer below 768 px |
| `SummaryBar`, `CloseCountdown` (flip), `RankingTable`, `ReserveBanner` | client | map §6.3–§6.5 |
| `OfferButton` | client | FR-015–FR-019, button variants of map §5.2 incl. MR10/MR12 quirks |
| `LotOverlays` | client | "Cargando...", "Esperando", hammer "Cerrando lote", timer gif |
| `LotDrawer` (+ `DescriptionContent`, `GalleryContent`, `ParticipantsContent`), `GalleryCarousel`, `ProcessingLoader` | client | US4 |
| `ResultModal` | client | US3 |
| `ConnectedUsersTab`, `ConnectedUsersPopup`, `StreamingPopup`, `useDraggable` | client | US5 |
| `ExitConfirm`, URL sync, visibility reload, red pulse | client hooks | US6 |
| `ConnectionNotice` | client | §3 reconnecting/failed |

The page (Server Component) renders only `<MultipleAuctionRoom slug=… />`.

## 5. Layout (SC-006)

1440: 4 card columns + 350 px panel; 1024: 2 columns; 768: 1 column + panel;
375: list full width, panel as a full-screen drawer (chevron button top-right,
card click opens it, "X" in the summary bar closes it). Grid
`repeat(auto-fill, minmax(230px, 1fr))`. Background `rgb(37 86 240 / 15%)`,
`h-dvh` full viewport. "Usuarios Conectados" tab fixed bottom-left at every
width.

## 6. Copy (verbatim)

| Where | Copy |
| --- | --- |
| list top | "Volver" |
| empty | "No hay subastas disponibles en este momento." |
| overlays | "Cargando...", "Esperando", "Cerrando lote" |
| ribbons | "En vivo", "Cerrado" |
| card | "Lote: {n}", "Garantía: USD {warranty}", "Precio base:", "USD {base}", "1er postor:", "2do postor:" (no space), "Sin ofertas", "Subasta cerrada", "({rankingCount})" |
| summary | "Resumen de las subastas", "Compr.", "Ofertas", "Cant. Lotes" |
| countdown | "Cierra en:", "Hrs", "Min", "Seg." ; video tooltip "En vivo" |
| ranking | "Puesto", "Seudónimo", "Nro Ofertas", "Oferta(USD)", "No hay datos para mostrar"; drawer title "Participantes" |
| button | "Mejorar oferta" (state live, `add` icon), "Ver resultados" (finished, `search` icon), empty for upcoming/in progress |
| offer error | alert title "Mensaje", body = server text, "Aceptar" |
| result | headings: "¡Felicitaciones! Pasaste la posta y quedaste como PRIMER MEJOR POSTOR de la subasta." / "¡Enhorabuena! eres el mejor postor" / "Quedaste como SEGUNDO MEJOR POSTOR" / "Lo sentimos no pasaste la posta, tu oferta fue superada."; "Tu mayor oferta fue de"; "USD {amount}"; 1st: "Su oferta será evaluada por el vendedor y nos comunicaremos en breve con usted para informarle los pasos a seguir." (mail icon); 2nd: "Su oferta se mantendrá en espera y su garantía quedará retenida mientras se valida al primer mejor postor." |
| drawers | "Descripción", "Descargar ficha técnica", "Galería de imagenes" (sic), "Procesando...", error "Error al procesar los datos" |
| users | tab "Usuarios <br/> Conectados"; popup "Usuarios en la sala", "N°", "Seudónimo", "N° Ofertas", "Cargando...", "No hay usuarios conectados" |
| exit | "Estás a punto de salir de la sala de subastas. ¿Estás seguro?", "Aceptar", "Cancelar" |

## 7. New copy (connection, FR-006) — reused from `AUCTION_COPY`

`channel.reconnecting` "Reconectando…", `channel.failed` "No pudimos
conectar con la subasta.", `retry` "Reintentar".

## 8. Accessibility additions (FR-030, no visual change)

- Cards are `button`-like (`role="button"`, `tabIndex=0`, Enter/Space);
  card icons, video button and popup closes are real `<button>`s with
  accessible names; images get `alt` (lot name, company name).
- Drawers and modals: Base UI focus trap, Esc, focus return to the opener.
- One polite live region per room announces: price/leader changes of the
  selected lot, overlay changes ("Esperando", "Cerrando lote"), state
  changes (live → finished); never countdown ticks.
- `prefers-reduced-motion` stops the decorative loops (research R11).

## 9. Assets

`public/images/multiple-auction-room/…` and `public/audio/…` per research
R17. Inline SVG components for the seven sprite icons and the card service
icons (map §6.2, §10).
