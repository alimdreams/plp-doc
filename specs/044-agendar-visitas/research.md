# Research: Schedule an Auction Visit (044)

> **Changed 2026-11-30** (owner): R4 (the temporary mock) is superseded. The mock, its selector and `VISITS_API_MODE` were removed; the live client is the only implementation. Kept as history.

**Date**: 2026-11-27 | **Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

Each item records the decision, why, and what else was considered. Codebase facts were read with CodeGraph (`codegraph_explore`) and confirmed with `rg`.

---

## R1. Where the flow lives in the page (revised 2026-11-27)

**Decision**: A new client island `VisitsTrigger` (feature `features/auction-visits`) replaces the default WhatsApp "Reservar visita" link in the detail header, in the same place (stats row, right side). `AuctionDetailPage` (`features/auctions/components/detail/auction-detail-page.tsx`) passes it through the existing `bookVisitSlot` prop that `AuctionDetailShell` forwards to `DetailHeader`:

```tsx
<AuctionDetailShell
  …
  bookVisitSlot={auction.company?.id ? <VisitsTrigger uid={auction.uid} /> : undefined}
  rightCard={<OnlineCard … />}   // unchanged
/>
```

`VisitsTrigger` renders the trigger button and owns a centered dialog (bottom sheet on mobile) with the whole flow (R11, R16). Without a company id the slot stays `undefined`, so `DetailHeader` keeps its WhatsApp fallback (no regression, spec Edge Cases). Sealed (`SealedDetailPage`, 016 `BookVisitButton`) and multiple (`MultipleDetailPage`, default WhatsApp link, verified in code) are not touched (FR-001). (Superseded 2026-11-27: multiple auctions now reuse this feature — spec User Story 6.)

**Rationale**:
- The right column is already ≈ 590 px tall and `min-[1200px]:sticky top-4` (`auction-detail-shell.tsx`). Any added height cuts the terms checkbox on 1366×768 laptops. The header slot already exists (016 uses it) and costs no layout change.
- `app/(public)/subastas/[uid]/page.tsx` is ISR (`revalidate = 60`, `generateStaticParams`). The trigger is a client component rendered in the server HTML with its default label; everything per visitor loads after hydration (FR-019).
- Replacing the WhatsApp link (rather than adding a second button) keeps one "visit" action in the header.

**Alternatives considered**:
- Mount below `OnlineCard` in the right column (the previous design): rejected for height (R16).
- A new shell slot or a shell change: not needed; `bookVisitSlot` already exists. The previously planned internal scroll of the sticky column (`max-h` + `overflow-y-auto`) is dropped with the right-column placement.

---

## R2. Server boundary: Route Handler for the read, Server Action for the write

**Decision**:
- **Reads**: `GET /api/auctions/online/[uid]/scheduled-visit` (API 1, on mount) and `GET /api/auctions/online/[uid]/visit-availability` (API 2 + own document, when the dialog opens with no visit). Both are Route Handlers called by TanStack Query from the island.
- **Write** (API 3): Server Action `scheduleVisit(uid, input)` in `features/auction-visits/actions.ts`.

Both run on the server, read the httpOnly session cookie, and call the visits service with the Bearer token. The browser never sees the token (FR-018, Principle V) and never calls the API host directly (its CORS allows only the production origin, same reason as `features/layout/actions.ts`).

**Rationale**:
- Repo precedent: 016's sealed visit reads use a Route Handler (`app/api/auctions/sealed/[uid]/schedules/route.ts`) + `useQuery`, and its write uses a Server Action (`reserveVisit` in `features/auctions/actions.ts`).
- Next 16 docs (`node_modules/next/dist/docs/01-app/01-getting-started/07-mutating-data.md`, `02-guides/server-actions.md`): Server Functions are designed for mutations, are dispatched one at a time per client, and every action is a public POST entry point that must re-validate input. Reads therefore go through a Route Handler. `GET` Route Handlers are not cached by default; the repo still declares `export const dynamic = "force-dynamic"` and `Cache-Control: private, no-store` on every session route (kept).
- `cookies()` can be read anywhere on the server but deleted only in a Server Function or Route Handler (`03-api-reference/04-functions/cookies.md`). Both boundaries can call `clearSession()` on a 401/403 (Principle IV).
- Two read endpoints (revised 2026-11-27): `scheduled-visit` (API 1) runs on page load because the trigger's label depends on it; `visit-availability` (API 2 + own document) runs only when the dialog opens and there is no visit. Loading availability on every page view only to label a button would waste a call per visitor.

**Path choice**: `/api/auctions/online/[uid]/visit` already exists (the view counter, `VisitTracker`). The new routes are `scheduled-visit` and `visit-availability` to avoid a collision.

**Alternatives considered**:
- Server Actions for the reads too (as the header search does): actions are POST, serialized per client, and not meant for data fetching. Rejected.
- A Route Handler `POST` for the write: no CSRF/origin protection out of the box and no precedent; Server Actions get Next's origin check. Rejected.

---

## R3. Where the auction id and company id come from

**Decision**: The client sends only the auction `uid`. The Route Handler and the Server Action resolve `subastaId = auction.id` and `companyId = auction.company.id` on the server with `fetchAuctionDetail(uid)` from `@features/auctions/server` (Data Cache, tagged, 60 s), exactly as `app/api/auctions/online/[uid]/channel/route.ts` derives the numeric id.

**Rationale**: Server Action arguments are untrusted (Next docs). Deriving the ids server-side means a caller cannot point a booking at another company's auction. The detail read is a cache hit in the normal case. `AuctionDetail.company.id` is the field `toMultipleCardAuction` already uses.

**Failure handling**: `fetchAuctionDetail` throws on upstream failure → `failed`; `kind: "not-found"` or a missing `company.id` → `not-found` (the dialog shows the "no availability" message; the page already omits the trigger without a company id).

---

## R4. The service boundary and the temporary mock (Principle IV exception)

**Decision**: One server-only interface `VisitsService` with three methods mirroring the contract (`getMyVisit`, `getAvailability`, `scheduleVisit`). Two implementations:

| Implementation | File | Selected when |
|---|---|---|
| Live (real contract client) | `features/auction-visits/service/live-visits-service.ts` | default, and `VISITS_API_MODE` is anything other than `mock` |
| Mock (in-memory simulation) | `features/auction-visits/service/mock/mock-visits-service.ts` | `VISITS_API_MODE=mock` |

`getVisitsService()` in `features/auction-visits/service/select-visits-service.ts` reads `process.env.VISITS_API_MODE` at call time (server-only, never `NEXT_PUBLIC_`). The mock is loaded with a dynamic `import()` only in mock mode.

Both implementations return the **contract's** shapes and status codes as a typed result (`VisitsResult<T>`, see data-model §2). Everything above the interface (server orchestration, Route Handler, Server Action, hooks, UI) only sees `VisitsResult`, so it cannot tell which implementation answered (FR-016, SC-006).

**Removal later** (constitution follow-up): delete `service/mock/`, the `mock` branch in `select-visits-service.ts`, the env var row, and the 2.2.0 exception. No UI file imports anything under `service/`.

**Rationale**: This is the narrowest shape the 2.2.0 exception allows: isolated, behind the same interface as the real client, server-only switch, default live, no simulated data reaching other features.

**Alternatives considered**: An HTTP mock Route Handler (`app/api/mocks/...`) that the live client would call: the constitution removed exactly that pattern in 1.1.17. Rejected.

---

## R5. Mock behavior and state

**Decision**: The mock implements every contract behavior (FR-017):

- **Auth**: empty token → `401 UNAUTHORIZED`. The user key is `session.user.code` (stable across logins), passed in the call context. The live client ignores it.
- **Query**: `companyId` not a positive integer → `400 INVALID_COMPANY_ID`. `subastaId` not a positive integer → `404 SUBASTA_NOT_FOUND`.
- **API 1**: the user's booking for that auction → `200`, else `404 VISIT_NOT_FOUND`.
- **API 2**: only free slots; a date without free slots is omitted.
- **API 3** (checked in this order, first failure wins): body shape and every validation → `422 VALIDATION_ERROR` with `details`; user already booked this auction → `409 VISIT_ALREADY_EXISTS`; date/time not offered or taken → `409 SLOT_UNAVAILABLE` with `details: [{field:"time", issue:"taken"}]`; else store and `201` with the API 1 body.
- **Validations**: `date` `^\d{4}-\d{2}-\d{2}$`, `time` `^\d{2}:\d{2}$`; `companions` optional array, more than 2 → `details:[{field:"companions", issue:"max_2"}]`; `firstName`/`lastName` 2–100 chars after trim; `documentType` ∈ `DNI|CE|PASSPORT`; `documentNumber` `^\d{8}$` (DNI), `^[A-Za-z0-9]{9,12}$` (CE), `^[A-Za-z0-9]{6,12}$` (PASSPORT); no repeated `documentType+documentNumber` among companions; none equal to the user's own document.
- **Own document**: resolved through an injected `resolveOwnDocument(token)`; the default reads the profile (R9). Unknown → the rule is skipped.
- **Detail field paths** (mock): `date`, `time`, `companions`, `companions[0].firstName`, … with issues `required`, `length`, `invalid_format`, `invalid_value`, `duplicate`, `own_document`, `max_2`, `taken`.
- **Calendar**: the next 4 days that are not Sundays, starting tomorrow in `America/Lima`; slots `11:00, 11:30, 12:00, 12:30, 13:00, 13:30`. Labels: `"martes, 03 de noviembre"` (`Intl.DateTimeFormat("es-PE", {weekday:"long", day:"2-digit", month:"long", timeZone:"America/Lima"})`) and `"11:00 am"` / `"01:00 pm"` (12-hour, zero-padded, lowercase `am`/`pm`).
- **Pre-taken slot**: on the first access to an auction, the mock books `12:00` on the first date for a seed user, so at least one slot is always taken.
- **Location**: the contract example (`"Cañete | CHILCA"`, its address, reference and `https` maps URL), echoing `subastaId`/`companyId`.
- **Companions in the response**: echoed back in `companions` (the contract example omits them; spec US2-8 shows them only when returned). The live client maps them only when present.
- **State**: a `Map` held on `globalThis` (`__plpVisitsMock`), so the Route Handler and Server Action module graphs and dev hot reloads share one store. Lost on restart (accepted by spec). A `reset()` and an injectable `now()` exist for tests only.

**Rationale**: A deterministic mock with an injectable clock makes every branch unit-testable; the global store avoids the classic "two module instances" problem between route and action bundles.

---

## R6. Live client details

**Decision**: `createLiveVisitsService()` uses `httpClient` from `@core/http-client` with `Authorization: Bearer <token>`, `cache: "no-store"` and `AbortSignal.timeout(8000)` (the auctions `UPSTREAM_TIMEOUT_MS`). Paths are relative to `NEXT_PUBLIC_API_URL`, which already ends in `/api` (`core/__tests__/local-api.ts`; 014 contract `https://api.pasalaposta.com/api`):

- `GET /subastas/{subastaId}/visits/me?companyId={companyId}`
- `GET /subastas/{subastaId}/visits/availability?companyId={companyId}`
- `POST /subastas/{subastaId}/visits?companyId={companyId}`

Response bodies are checked with runtime guards (`lib/contract-guards.ts`). A 2xx body that fails the guard, a non-contract error body, a network failure or a timeout becomes `{ ok: false, status: 0 | n, error: { code: "UNEXPECTED" } }`, which the UI treats as a generic failure.

**Open question for the owner**: confirm the final path prefix when the backend publishes (`/api/subastas/...` relative to the API host vs. under the existing `/api` base) and the exact `details[].field` format for companion fields. The mapper accepts both `companions[0].documentNumber` and `companions.0.documentNumber`.

---

## R7. Session expiry and 403

**Decision**: Server side, a `401`/`403` from the service calls `clearSession()` (Principle IV, as `callWithSession` in `features/auctions/writes.ts`) and answers `unauthenticated` (Route Handler: HTTP 401; action: `{ status: "unauthenticated" }`). The island then calls `useSessionActions().reset()` (as 016's `useVisitInfo`), the header session becomes guest, the trigger returns to its default label, and the dialog renders the guest state with the notice "Tu sesión expiró. Inicia sesión para agendar tu visita." (US3-4).

---

## R8. Login with return URL (guests)

**Decision**: The guest action is a `Link` to `loginHref(`/subastas/${uid}#visitas`)` from `@core/auth/return-url` → `/auth/login?returnUrl=%2Fsubastas%2F{uid}%23visitas`. The login already follows a safe `returnUrl` first (`resolveLoginTarget`, 021 FR-003); `safeReturnUrl` accepts a same-origin path with a hash, and `router.push` keeps it. On return, `#visitas` opens the dialog automatically (R11).

**Rationale**: `GuestCard` relies on the previous-URL tracker only (no `returnUrl`), which works for in-app navigation but not for a deep link. FR-013 requires coming back to the same auction, so the explicit `returnUrl` is safer and already supported.

---

## R9. The visitor's own document

**Decision**: When there is no visit yet, the `visit-availability` Route Handler reads the profile (`fetchProfile(token)` from `features/profile/client.ts`, exposed through `@features/profile/server`) in parallel with API 2, and maps it to `{ documentType, documentNumber } | null`:

- the profile's `documentTypeId` is looked up in its own `documentTypes` list;
- the name is classified with `documentKindOf` (`@shared/lib/document-rules`): `dni → DNI`, `foreignerCard → CE`, `passport → PASSPORT`, `other` → `null`.

Any profile failure → `null` and the rule is left to the service (spec Edge Cases). The value goes to the browser only for the visitor's own dialog (`private, no-store`). The mock's `resolveOwnDocument` uses the same helper.

**Alternatives considered**: Asking the profile from the client: one more round trip and another route. Rejected.

---

## R10. Form, validation and field primitives

**Decision**:
- React Hook Form + Zod (Principle I) with one schema factory `visitRequestSchema(ownDocument)` in `lib/visit-request-schema.ts`, shared by the client form and the Server Action (re-validation of the untrusted entry, without own document).
- The **visits** CE rule is `^[A-Za-z0-9]{9,12}$`. The shared `@shared/lib/document-rules` uses digits only for CE, so it is **not** reused for numbers; it is only used for the profile kind mapping (R9).
- Strings are trimmed before checking and sending; CE/passport case is kept as typed.
- Changing a companion's document type re-runs validation of its number when it was touched or after a submit (same pattern as `contact-step.tsx`'s `onDocumentTypeChange`).
- Duplicates and own-document errors are set on the **later** repeated `documentNumber`.
- `mode: "onTouched"` (errors on blur, then live), plus full validation on submit.

**Field primitives**: Feature-local compact fields (`components/visit-field.tsx`): visible label above the control, 44 px controls with 16 px text (no iOS zoom), error text under the control with `id` + `aria-describedby` + `aria-invalid`, and `role="alert"` only for the form-level message. Selects use `@/components/ui/select` (base-ui), the same primitive behind `OutlinedSelect`.

**Rationale**: The shared `OutlinedInput`/`OutlinedSelect` (Material outlined, floating label, 57 px + 22 px subscript) make each companion block roughly twice as tall and their floating labels ("Número de documento") do not fit a ~130 px type control in a 328–512 px dialog body. The dialog needs the compact layout of US5. `OutlinedSelect` also only supports numeric option ids.

---

## R11. UI/UX layout (User Story 5, owner's top priority; rewritten 2026-11-27)

The flow is a header trigger plus a dialog. Nothing is added to the right column; `auction-detail-shell.tsx` is not edited.

### Trigger (stats row, right side)

```
 👤 120 visitas | 👤 8 inscritos | 💲 14 ofertas          ( 📅 Agenda tu visita )
 👤 120 visitas | 👤 8 inscritos | 💲 14 ofertas   ( ✔ Visita: martes, 03 de noviembre · 12:00 pm )
```

- Default: the lime pill of `BOOK_VISIT_BUTTON` (`rounded-full bg-accent px-5 py-2.5 text-sm font-medium`), calendar icon. Server HTML and first client render use this label, so the stats row never jumps; only the text changes once the visit is read.
- Scheduled: check icon, outlined success style (`border border-success bg-success/10 text-foreground`; `emerald-*` if no success token), labels as the service gives them, wrapping allowed (`text-left`, `max-w-full`). Below 768 px the header row stacks (`flex-col`), so the long label has the full width.

### Dialog anatomy (desktop ≥ 768 px: centered, 560 px wide)

```
┌──────────────────────────────────────────────────┐
│ Agenda tu visita                             ✕   │  header (fixed)
├──────────────────────────────────────────────────┤
│ Intro (2 lines, text-sm, secondary)              │  body (scrolls)
│                                                  │
│ ① Fecha                                          │
│ [ Seleccionar Fecha                        ▾ ]   │  44 px, full width
│ ② Hora                                           │
│ (11:00 am) (11:30 am) (12:30 pm) (01:00 pm)      │  chips, radio group, wrap
│ (01:30 pm)                                       │  before a date: "Elige una fecha primero"
│ ③ Acompañantes (opcional · máx. 2)               │
│ ┌ Acompañante 1 ─────────────────────── [✕] ┐    │  sub-card, remove top right
│ │ Nombres   [                             ] │    │
│ │ Apellidos [                             ] │    │
│ │ Tipo [DNI ▾]   | Número [               ] │    │  one row when body ≥ 328 px
│ └───────────────────────────────────────────┘    │
│ [ + Agregar acompañante ]                        │  hidden at 2
├──────────────────────────────────────────────────┤
│ 📅 martes, 03 de noviembre · 12:00 pm · 1 acompañante │  footer (sticky)
│ (form-level error, role="alert")                 │
│                            [ Agenda tu visita ]  │  right-aligned ≥ 768 px
└──────────────────────────────────────────────────┘
```

Mobile (< 768 px): the same structure as a near-full-height bottom sheet (`max-h-[92dvh]`, full width, rounded top), submit full width, footer padding includes the safe area.

Detail (`scheduled`): title "Detalle de tu visita agendada"; success banner the first time after booking; a `dl` grid, two columns when the body is ≥ 480 px: Fecha | Hora, Ubicación | Dirección, Referencia + "Ver en Google Maps" (full row), Acompañantes (full row, when returned). Footer: "Cerrar".

### Component breakdown (all under `features/auction-visits/components/`)

| Component | Kind | Responsibility |
|---|---|---|
| `VisitsTrigger` | client, root island | `useMyVisit`, `useVisitAvailability` (enabled when open + no visit), `useVisitHash`; `open`, `justBooked`, `expired`; derives `VisitDialogState` and `TriggerView` (`lib/dialog-state.ts`); renders the button and the dialog |
| `VisitsTriggerButton` | presentational | default / scheduled pill, `aria-haspopup="dialog"`, forwards its ref for focus return |
| `VisitsDialog` | presentational | `Dialog` + `DialogContent` (`showCloseButton={false}`), centered / bottom-sheet classes, header (title, close X), body (`@container`, scroll), footer slot |
| `VisitsDialogSkeleton` | presentational | body placeholder (intro + select + chips + add action ≈ 320 px), `aria-busy` |
| `VisitsGuest` | presentational | intro (+ expired notice) and the footer log-in link (`#visitas` return) |
| `VisitsMessage` | presentational | empty/unavailable text, or load error + "Reintentar" |
| `VisitForm` | client container | RHF form spanning body + footer, submit orchestration via `useScheduleVisit`, slot-taken handling |
| `DateTimeFields` | presentational | ① Fecha select, ② Hora fieldset with hint or `TimeSlotChips`, clears time on date change |
| `TimeSlotChips` | presentational | native radio inputs styled as wrapping chips |
| `CompanionsFieldset` | presentational | ③ legend, `useFieldArray` blocks, add action (hidden at 2) |
| `CompanionBlock` | presentational | sub-card "Acompañante N", remove button, 4 fields, row/stack by container width |
| `VisitSummaryLine` | presentational | `"{dateLabel} · {timeLabel}[ · N acompañante(s)]"` |
| `VisitDetail` | presentational | success banner, `dl` grid, "Ver en Google Maps" |
| `VisitField`, `VisitSelect` | presentational | compact label/control/error primitives (R10) |

### Responsive rules

- The dialog body is a CSS container (`@container`). Two breakpoints inside it:
  - companion type/number row when the body is **≥ 328 px** wide (`@min-[328px]:flex-row`, type `w-2/5`, number `min-w-0 flex-1`), stacked below;
  - detail `dl` two columns when the body is **≥ 480 px** (`@min-[480px]:grid-cols-2`).
- Body widths: 375 px phone → 343 px (row, one column detail); 768 px and 1440 px → 512 px (row, two-column detail). A 320 px phone → 288 px (stacked).
- Viewport breakpoint 768 px only switches bottom sheet ↔ centered dialog and the submit width.
- Everything else is single column, `w-full`, `min-w-0`, `break-words`; the maps URL is never printed → no horizontal overflow at 375/768/1440 (FR-014, SC-004).
- Height: body scrolls inside `max-h-[min(720px,calc(100dvh-4rem))]` (desktop) / `92dvh` (mobile); header and footer stay visible, so the submit is always reachable, including on 1366×768.
- Touch targets ≥ 44 px (select, chips, inputs, add/remove, close); submit 48 px.

### Motion (shared `@shared/animations`, `m.*` only, `LazyMotion` strict + `reducedMotion="user"`)

- Dialog open/close: the existing `dialog.tsx` classes (fade + zoom); on mobile `data-open:slide-in-from-bottom` / `data-closed:slide-out-to-bottom` instead of zoom.
- Companion add/remove: `AnimatePresence` + `fadeIn`/height on each block, `EXIT` on removal. No `layout` prop (requires `domMax`, not loaded).
- Detail success banner: `fadeIn`.

### Hash `#visitas`

`useVisitHash()` reads `location.hash` on mount and on `hashchange`; `#visitas` sets `open = true`. Closing calls `history.replaceState(null, "", pathname + search)`. Opening from the trigger does not write the hash (no history noise; Back does not reopen it).

### Accessibility (FR-015)

- Dialog: base-ui focus trap, `Escape`/X close, focus returns to the trigger (controlled `open` + `finalFocus` → trigger ref).
- Title is `DialogTitle` (`aria-labelledby`); after a booking, focus moves to it ("Detalle de tu visita agendada", `tabIndex={-1}`).
- Fieldsets with `<legend>` for Hora, Acompañantes and each "Acompañante N"; the step numbers ①②③ are `aria-hidden`.
- Chips: native radios → one tab stop, arrow keys move and select, checked state announced; visible focus ring on the chip.
- Remove button: `aria-label="Quitar acompañante N"`; after removal focus goes to the add action or the previous block's first field.
- Errors: `aria-invalid` + `aria-describedby`; on a failed submit focus goes to the first invalid field (`@shared/lib/focus-first-invalid` if it fits, else RHF `setFocus`).
- Busy: submit `aria-busy`, `disabled`, label "Agendando…", plus a polite `aria-live` region.
- Contrast: existing tokens (`text-foreground`, `text-text-secondary`); verified with axe in E2E (SC-005).

---

## R12. Client data flow and states

**Decision**:
- `useMyVisit(uid)` = `useSession()` + `useQuery({ queryKey: ["auction-visits", uid, "mine"], enabled: authenticated, retry: false, refetchOnWindowFocus: false, staleTime: 0 })` → `MyVisitState` (data-model §4). Runs on mount to label the trigger.
- `useVisitAvailability(uid, enabled)` = `useQuery({ queryKey: ["auction-visits", uid, "availability"], enabled, retry: false, staleTime: 0 })` → `AvailabilityState`. `enabled` = dialog open and no visit.
- `toDialogState` / `toTriggerView` (pure, `lib/dialog-state.ts`) derive the dialog body and the trigger label. No boolean flags for data states (Principle IV).
- `useScheduleVisit(uid)` wraps the Server Action with a single-flight ref (double press sends once), a mounted ref (results after unmount are dropped), and returns a `SubmitState` union.
- Success: `queryClient.setQueryData(["auction-visits", uid, "mine"], { kind: "scheduled", visit })` (the trigger relabels) and local `justBooked = true` (banner once).
- `slot-taken`: refetch availability, `setValue("time", "")`, clear the date when the new list no longer has it; companions untouched; the message shows in the footer.
- `already-scheduled`: set the mine query data to the returned visit (no banner); `visit: null` → refetch mine.
- `invalid`: `setError` on each mapped field; unmapped → form-level message.
- `failed`: form-level "No pudimos agendar tu visita" + "Reintentar" (resubmits the same values).
- `unauthenticated` (any read or the action): `reset()`, `expired = true` → dialog `guest(expired)`.

---

## R13. Tests and tooling

**Decision**:
- Vitest + RTL in `features/auction-visits/__tests__/`, `app/api/auctions/online/[uid]/scheduled-visit/__tests__/` and `app/api/auctions/online/[uid]/visit-availability/__tests__/`; `vi.mock` paths always with `@` aliases.
- The mock service is tested as a contract implementation (every status/code). The live client is tested against a stubbed `fetch` (no real network), asserting paths, query, headers and result mapping.
- Playwright: `e2e/agendar-visitas.spec.ts` — guest case always runs (public page: trigger, dialog, `#visitas`). Logged-in cases are opt-in (`E2E_VISITS=1`, `E2E_VISITS_UID`, absolute `E2E_VISITS_STORAGE_STATE`, dev server with `VISITS_API_MODE=mock`), like 030's opt-in live spec. Includes viewport checks (375/768/1440 and 1366×768, `scrollWidth <= clientWidth`) and `@axe-core/playwright` per dialog state.
- Coverage ≥ 80 % for `features/auction-visits` (Principle VII).

---

## R14. Environment documentation

**Decision**: The repository has no `.env.example`; the authoritative env documentation is the constitution's "Variables de Entorno" table, which already has the `VISITS_API_MODE` row (2.2.0). No new file. The quickstart documents how to set it locally. A task verifies the row and adds a JSDoc pointer in `select-visits-service.ts`.

---

## R15. Copy (Spanish)

Copy that the spec fixes verbatim is used as is. Copy the spec does not fix is proposed in [contracts/visits-dialog-ui.md](./contracts/visits-dialog-ui.md) §Copy and marked "proposed"; the owner can change it without code changes beyond `constants.ts`.

---

## R16. Placement alternatives (owner decision 2026-11-27)

**Decision**: Header trigger (replacing the online page's WhatsApp "Reservar visita" link) + centered dialog reusing `components/ui/dialog.tsx`, bottom sheet below 768 px (R1, R11).

**Rejected**:
- **Card in the right column below `OnlineCard`** (the first design): the column is ≈ 590 px tall and sticky at ≥ 1200 px; adding height cuts the terms checkbox on 1366×768 laptops, and the internal-scroll workaround on `auction-detail-shell.tsx` would hide part of the bidding card behind a nested scroll.
- **Tabs splitting Descripción / Ficha / Visitas**: hides the visit action behind a tab (discoverability) and moves description/ficha content out of the default view, which costs SEO for the public ISR page.
- **Side drawer**: needs a new component and motion; a centered dialog already exists and 016's sealed flow uses it, so users get one consistent pattern.
