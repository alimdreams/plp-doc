# Contract: `VisitsTrigger` + visits dialog UI

Public entry: `VisitsTrigger` from `@features/auction-visits` (client component, `"use client"`). It renders the header trigger button and owns the visits dialog.

```ts
interface VisitsTriggerProps { uid: string }
```

Mounted by `AuctionDetailPage` through `DetailHeader`'s existing `bookVisitSlot` (stats row, right side), only when `auction.company?.id` is set. Without a company id the slot is left `undefined`, so the header keeps today's WhatsApp "Reservar visita" link. Nothing is added to the right column. Sealed (016) and multiple pages are unchanged. (Superseded 2026-11-27: multiple auctions now reuse this feature — spec User Story 6.) Layout, components and responsive rules: [research.md](../research.md) R11 and R16. States: [data-model.md](../data-model.md) §4.

---

## Trigger

| Trigger view | Renders |
|---|---|
| `default` (loading, guest, none, error, unavailable) | calendar icon + "Agenda tu visita", the same lime pill classes as `BOOK_VISIT_BUTTON` |
| `scheduled` | check icon + "Visita: {dateLabel} · {timeLabel}" (labels as the service gives them), distinct style (outlined success: border + light success background), text may wrap |

- A `<button type="button">` with `aria-haspopup="dialog"`, `data-testid="visits-trigger"`. It is never disabled and never replaced by a skeleton.
- It is in the server HTML with the default label (the session is unknown on the server), so the stats row does not move after hydration. Only its label may change once the visitor's visit is read.
- Pressing it opens the dialog. Closing the dialog returns focus to it.
- Closing without booking keeps the draft (date, time, companions) for the page's lifetime; reopening restores it, clearing a date/time the reloaded availability no longer offers (spec FR-022).

## Dialog frame

Built on `@/components/ui/dialog` (`Dialog`, `DialogContent` with `showCloseButton={false}`, `DialogTitle`, `DialogClose`), like 016's `VisitReservationDialog`.

| Area | Content |
|---|---|
| Header (fixed) | `DialogTitle` ("Agenda tu visita", or "Detalle de tu visita agendada" in the `scheduled` state; `tabIndex={-1}`), close X (`DialogClose`, `aria-label="Cerrar"`) |
| Body (scrolls) | the state's body, `@container`, `overflow-y-auto`, `min-h-0` |
| Footer (sticky) | the state's actions (form: summary + submit; detail: "Cerrar"; guest: log-in link; error: "Reintentar") |

- ≥ 768 px: centered, `w-[min(560px,calc(100vw-2rem))]`, `max-h-[min(720px,calc(100dvh-4rem))]`, flex column.
- < 768 px: bottom sheet: full width, anchored to the bottom, `max-h-[92dvh]`, top corners rounded, bottom padding includes `env(safe-area-inset-bottom)`.
- Body padding 16 px (< 768 px) / 24 px (≥ 768 px). The dialog content is ≈ 343 px wide on a 375 px phone and ≈ 512 px on desktop.

## States → what renders

| Dialog state | Title | Body | Footer |
|---|---|---|---|
| `loading` | "Agenda tu visita" | `VisitsDialogSkeleton` (`data-testid="visits-skeleton"`, `aria-busy="true"`, min height ≈ 320 px) | none |
| `guest` | "Agenda tu visita" | intro; when `expired`, the notice above | link "Inicia sesión para agendar tu visita" → `/auth/login?returnUrl=%2Fsubastas%2F{uid}%23visitas` |
| `unavailable` | "Agenda tu visita" | "Por ahora no hay horarios disponibles para visitar esta subasta." | none |
| `error` | "Agenda tu visita" | "No pudimos cargar las visitas" | "Reintentar" (refetches the failed read) |
| `empty` | "Agenda tu visita" | "Por ahora no hay horarios disponibles para visitar esta subasta." | none |
| `form` | "Agenda tu visita" | intro → ① Fecha → ② Hora → ③ Acompañantes | summary line (once date and time chosen) → form-level message → "Agenda tu visita" |
| `scheduled` | "Detalle de tu visita agendada" | success banner (only when `justBooked`) → definition list | "Cerrar" |

The form's body and footer are inside one `<form>`, so the footer's submit is a native submit.

## Form rules

| Rule | Behavior |
|---|---|
| ① Fecha | `VisitSelect`, label "Fecha", options = `dates[].label` (value `date`), placeholder "Seleccionar Fecha" |
| ② Hora | `fieldset` with legend "Hora". Before a date: hint "Elige una fecha primero", no chips. After: one chip per `slots[].label` of the chosen date (value `time`), wrapping in rows |
| Chips | native `<input type="radio" name="time">` visually hidden inside a `<label>` chip (≥ 44 px tall). One tab stop; arrow keys move and select (native radio group). Checked chip: primary fill |
| Date change | time cleared when the new date does not offer it |
| ③ Acompañantes | legend "Acompañantes (opcional · máx. 2)"; 0–2 blocks; "Agregar acompañante" (plus icon) hidden at 2; remove keeps the others' data and renumbers |
| Companion block | sub-card "Acompañante {n}", remove X top right; Nombres, Apellidos stacked; Tipo de documento + Número de documento on one row when the dialog content is ≥ 328 px wide (`@min-[328px]:`), stacked below |
| Summary | footer, one line: "{dateLabel} · {timeLabel}[ · 1 acompañante | · 2 acompañantes]" |
| Submit enabled | date and time chosen, not submitting |
| Submit layout | full width < 768 px; right-aligned, auto width ≥ 768 px; 48 px tall |
| Submitting | button disabled + `aria-busy`, label "Agendando…", one request only |
| Success | dialog → `scheduled(justBooked)`; focus on the title "Detalle de tu visita agendada"; trigger label → scheduled |
| `slot-taken` | message "Ese horario ya fue tomado. Elige otro."; availability refetched; time cleared; date cleared if no longer offered; companions kept |
| `already-scheduled` | dialog → that visit's detail (no banner) |
| `invalid` | errors on their fields; unmapped → "Revisa los datos e inténtalo de nuevo." in the footer above the button |
| `unauthenticated` | header session reset → `guest(expired)`; trigger back to default |
| `not-found` | dialog → `unavailable` |
| `failed` | "No pudimos agendar tu visita" + "Reintentar" in the footer (resubmits the kept values) |

## Detail

- A `dl` grid: one column, two columns when the dialog content is ≥ 480 px (`@min-[480px]:grid-cols-2`).
- Order: Fecha, Hora, Ubicación, Dirección, Referencia (spans both columns, with "Ver en Google Maps" when `mapsUrl` is non-null: `https` only, new tab), Acompañantes (spans both columns, only when returned).
- Each item: label above, value below, `break-words`. The raw maps URL is never printed.

## Hash `#visitas`

- On mount, and on `hashchange`, `location.hash === "#visitas"` opens the dialog (used by the log-in return URL).
- Opening from the trigger does not add the hash.
- Closing the dialog removes the hash with `history.replaceState` (no new history entry; path and query kept).

## Data loading

- On mount (authenticated only): the visitor's visit (`GET …/scheduled-visit`), to label the trigger.
- When the dialog opens and the visitor has no visit: availability (`GET …/visit-availability`). Not before.
- Guests never trigger a visits request.

## Companion field rules (inline errors, Spanish)

| Field | Rule | Message (proposed) |
|---|---|---|
| Nombres | required | "Ingresa los nombres." |
| Nombres | 2–100 after trim | "Los nombres deben tener entre 2 y 100 caracteres." |
| Apellidos | required | "Ingresa los apellidos." |
| Apellidos | 2–100 after trim | "Los apellidos deben tener entre 2 y 100 caracteres." |
| Tipo de documento | required | "Elige el tipo de documento." |
| Número de documento | required | "Ingresa el número de documento." |
| Número (DNI) | `^\d{8}$` | "El DNI debe tener 8 dígitos." |
| Número (CE) | `^[A-Za-z0-9]{9,12}$` | "El carnet de extranjería debe tener entre 9 y 12 letras o números." |
| Número (Pasaporte) | `^[A-Za-z0-9]{6,12}$` | "El pasaporte debe tener entre 6 y 12 letras o números." |
| Número | repeated among companions | "Este documento ya está registrado en otro acompañante." |
| Número | equals the visitor's own | "Este es tu documento. Ingresa el de tu acompañante." |

Input attributes: DNI `inputMode="numeric"`, `maxLength=8`; CE and Pasaporte `maxLength=12`. No keystroke filtering (case kept, trimmed on check and send).

## Copy

**Fixed by the spec (verbatim)**: "Agenda tu visita", "Detalle de tu visita agendada", "Seleccionar Fecha", "Fecha", "Hora", "Elige una fecha primero", "Acompañantes (opcional · máx. 2)", "Agregar acompañante", "Acompañante 1", "Acompañante 2", "Nombres", "Apellidos", "Tipo de documento", "Número de documento", "DNI", "Carnet de extranjería", "Pasaporte", "Ubicación", "Dirección", "Referencia", "Acompañantes", "Ver en Google Maps", "Cerrar", "Ese horario ya fue tomado. Elige otro.", "No pudimos cargar las visitas", "No pudimos agendar tu visita", "Reintentar", "Por ahora no hay horarios disponibles para visitar esta subasta.", "Inicia sesión para agendar tu visita".

**Proposed (owner may change in `features/auction-visits/constants.ts`)**:

| Key | Text |
|---|---|
| triggerScheduled | "Visita: {dateLabel} · {timeLabel}" |
| intro | "Agenda una visita para ver el vehículo en persona antes de ofertar. Te mostraremos la ubicación exacta al confirmar." |
| submitting | "Agendando…" |
| success | "¡Listo! Tu visita quedó agendada." |
| expired | "Tu sesión expiró. Inicia sesión para agendar tu visita." |
| removeCompanion (aria) | "Quitar acompañante {n}" |
| close (aria) | "Cerrar" |
| summaryOne / summaryMany | "1 acompañante" / "{n} acompañantes" |
| invalidGeneral | "Revisa los datos e inténtalo de nuevo." |
| companion document line | "{Tipo} {número}" e.g. "DNI 45678912" |

## Accessibility checklist (FR-015)

- Dialog: focus trapped while open (base-ui); `Escape` and the X close it; focus returns to the trigger on close.
- After a successful booking, focus moves to the title "Detalle de tu visita agendada" (`tabIndex={-1}`).
- Every control has a visible `<label>`; groups are `fieldset`/`legend` (Hora, Acompañantes, each "Acompañante {n}").
- Chips: native radio group: one tab stop, arrow keys move and select, the checked state is announced.
- Field errors: `aria-invalid`, `aria-describedby` → error `id`; the form-level message is `role="alert"`.
- Busy state: `aria-busy` on the submit and a polite live region "Agendando…".
- Focus: first invalid field after a failed submit.
- "Ver en Google Maps": `target="_blank" rel="noopener noreferrer"`, accessible name includes "(se abre en una pestaña nueva)" via visually hidden text.
- Touch targets ≥ 44 px (chips, inputs, select, add/remove, close); submit 48 px.
- Contrast: WCAG 2.1 AA, checked by axe in E2E.

## Test ids

`visits-trigger`, `visits-dialog`, `visits-body`, `visits-footer`, `visits-skeleton`, `visits-guest`, `visits-empty`, `visits-error`, `visit-form`, `visit-date`, `visit-time`, `visit-time-hint`, `visit-companion-{n}`, `visit-add-companion`, `visit-summary`, `visit-submit`, `visit-detail`.
