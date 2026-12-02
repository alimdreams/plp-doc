# Contract: pages, UI behaviour and copy (028)

Routes, metadata, redirects, sitemap and JSON-LD of `/subastas-multiples`
and `/subastas-multiples/[uid]` are **unchanged** (017 contracts/pages.md).
This document fixes what changes on those two pages and the shared dialog.
Behaviour reference: source map §2–§6; visual reference: Angular app at
1440/1024/768/375.

## 1. List `/subastas-multiples?type=company&id={id}`

| State | Heading block |
| ----- | ------------- |
| no filter, category, subcategory, price, date | 017 unchanged: `<h2>Subastas Múltiple</h2>` + intro paragraph |
| company filter, company unresolved (not in options, read pending/failed/404) | 017 default block |
| company filter, company resolved (options or read) | **Company card** |

Company card (`CompanyHeader`, one card):
- Mobile: stacked. From 768 px: row, logo cell left with a 1 px right
  divider, info right.
- Logo (omitted when absent or on load error): `object-contain`, max
  220×96 (260×120 from 992 px), never cropped.
- `<h2>` company name; `<p>` description when present.
- Terms button (see §4), label = terms title or "Ver términos y
  condiciones"; visible while loading or when the company has terms;
  while `pending` it is disabled, `aria-busy="true"`, 16 px spinner.
- Pressing → `read` dialog (§2) when terms exist; while loading → pending
  until the data arrives; on error → pending cleared, nothing opens.
- Skeleton/transition: `ListPendingBoundary` keeps its fallback header
  (the default block) while a filter navigation is pending.

## 2. Terms dialog (`CompanyTermsDialog`)

| | `read` (header) | `accept` (Participar Ahora) |
| --- | --- | --- |
| Title | `termsTitle` or "Términos y condiciones" | same |
| Width | ≤ 900 px, `max-w-[95vw]` | same |
| Close "X" | yes → closes | yes → "not accepted" |
| Esc / outside click | closes | **ignored** (`escape-key`, `outside-press` reasons) |
| Footer | none | checkbox + "Aceptar" |

Body:
- **PDF** (`pdfUrl` and not failed): reading area ~65 vh, neutral
  background, own scroll; centered `role="status"` spinner labelled
  "Cargando documento" until ready; all pages, fit to width, no horizontal
  scroll; dialog body itself does not scroll.
- **Text** (no PDF, or PDF failed with visible text): sanitised rich text in
  a scrollable body (`max-h` ≈ 65 vh).
- **Failed** (PDF failed, no visible text): the reading area shows
  "No se pudo cargar el documento." (centered, `role="alert"`); only "X"
  usable; acceptance impossible (owner decision; Angular shows an empty
  area, MT1). Includes a CORS refusal by the PDF host.

Accept footer (column, gap 12): checkbox "Acepto los términos y
condiciones" (label 14 px; disabled until the end of the document was
reached; short documents enable at once), button "Aceptar" (centered,
disabled until ticked). Ticking requires `reachedEnd`; unticking disables
"Aceptar" again. Focus moves into the dialog on open and returns to the
trigger on close.

## 3. Detail `/subastas-multiples/[uid]` — "Participar Ahora"

Visible exactly when 017 shows it (countdown flipped/started). Right card
and everything else are unchanged.

| Visitor | Control | Behaviour |
| ------- | ------- | --------- |
| session pending | placeholder (017) | — |
| guest | `<Link href="/auth/login">` | 017 unchanged |
| signed in, company without slug | inactive `aria-disabled` span | 017 unchanged |
| signed in | `<button type="button">` | flow of data-model §5.1 |

Busy state: icon slot shows a 32×32 spinner (brand primary stroke),
`aria-busy="true"`, `pointer-events: none`, `cursor: progress`; label
"Participar Ahora" unchanged; additional presses ignored.

Dialogs (all via the existing Base UI `AlertDialog`):

| Case | Title | Body | Buttons |
| ---- | ----- | ---- | ------- |
| no balance / unknown | Saldo insuficiente | No cuentas con saldo para participar en esta subasta. Por favor, recarga tu cuenta en **Admin / Recargar Saldo** para poder participar en los lotes. (bold part = `<a href="/admin/recargar-saldo">`, plain anchor) | Aceptar |
| entry check or flow failed | Mensaje | No se pudo validar tu participación. Inténtalo nuevamente. | Aceptar |
| no terms at all | Advertencia | No se pudieron cargar los términos y condiciones. | Aceptar, Cancelar |

On accepted terms: record (data-model §4) then `router.push(
"/sala-subasta-multiple/{company.slug}")` once → site not-found page (room
out of scope, 017 FR-014).

Prefetch: `MultipleCard` mount → `prefetchTermsPdf(termsPdfUrl)` (silent).

## 4. Copy (Spanish, verbatim from Angular — map §4–§6)

```ts
TERMS_COPY = {
  dialogTitle: "Términos y condiciones",
  listButton: "Ver términos y condiciones",
  accept: "Acepto los términos y condiciones",
  submit: "Aceptar",
  loadingPdf: "Cargando documento",
  pdfFailed: "No se pudo cargar el documento.",   // new, not production copy
  close: "Cerrar",                       // accessible name of the "X"
  noBalance: { title: "Saldo insuficiente", before: "No cuentas con saldo para participar en esta subasta. Por favor, recarga tu cuenta en ", link: "Admin / Recargar Saldo", after: " para poder participar en los lotes." },
  failed: "No se pudo validar tu participación. Inténtalo nuevamente.",
  unavailable: { title: "Advertencia", body: "No se pudieron cargar los términos y condiciones." },
}
```
Existing `AUCTION_COPY.rightCard.participate` ("Participar Ahora") and
`AUCTION_COPY.dialogs.{title,accept,cancel,noCredit}` are reused;
`RECHARGE_PATH` and `LOGIN_PATH` stay in `constants.ts`.

## 5. Non-goals on these pages

No change to title, description, canonical, Open Graph, JSON-LD, sitemap,
filters, infinite scroll, counters, register banner, brands strip, gallery,
panels, testimonials, favorites or the visit counter.
