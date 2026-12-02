---

description: "Task list for 044 Schedule an Auction Visit"

---

# Tasks: Schedule an Auction Visit

**Input**: Design documents from `specs/044-agendar-visitas/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ (`visits-service.md`, `bff.md`, `visits-dialog-ui.md`), quickstart.md, reference/visits-api.md

**Tests**: Required (Strict TDD, constitution VII). Every test task is written first and must fail (red) before its implementation task. Vitest + RTL, colocated `__tests__/`; Playwright + axe for E2E. All imports and `vi.mock` paths use `@` aliases (`@features/*`, `@shared/*`, `@core/*`, `@app/*`, `@/*`), never relative.

**Organization**: By user story. US1 (P1) book date + time (MVP). US2 (P1) companions. US3 (P2) error feedback. US4 (P2) guests. US5 (P2) compact responsive trigger + dialog (owner's priority). Placement per owner decision 2026-11-27: header trigger replacing the online page's WhatsApp link + centered dialog / mobile bottom sheet; nothing in the right column, `auction-detail-shell.tsx` untouched. The service, mock and server boundary are foundational because every story reads through them.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US5 from spec.md

---

## Phase 1: Setup

**Purpose**: Docs, folder, shared constants and types.

- [x] T001 Read the Next 16 docs this feature relies on: `node_modules/next/dist/docs/01-app/02-guides/server-actions.md`, `.../01-getting-started/07-mutating-data.md`, `.../01-getting-started/15-route-handlers.md`, `.../03-api-reference/03-file-conventions/route.md`, `.../03-api-reference/04-functions/cookies.md`, `.../03-api-reference/01-directives/use-server.md`. Confirm research.md R2 (actions are serialized mutations and untrusted POST entries; `GET` handlers uncached; cookies deletable only in actions/handlers). Record any deviation in research.md.
- [x] T002 Create `features/auction-visits/` with `index.ts` (empty client-safe barrel with a JSDoc header naming it the single client entry), `server.ts` (`import "server-only"` + JSDoc), and `__tests__/`; create `features/auction-visits/service/mock/` with a `README`-style JSDoc header in the first file only (no `.md` files).
- [x] T003 [P] Create `features/auction-visits/constants.ts`: `VISITS_COPY` with every spec-verbatim string and every "proposed" string from `contracts/visits-dialog-ui.md` §Copy and §Companion field rules (Spanish, exact text); `MAX_COMPANIONS = 2`; `NAME_MIN = 2`, `NAME_MAX = 100`; `DOCUMENT_PATTERNS = { DNI: /^\d{8}$/, CE: /^[A-Za-z0-9]{9,12}$/, PASSPORT: /^[A-Za-z0-9]{6,12}$/ }`; `DOCUMENT_MAX_LENGTH = { DNI: 8, CE: 12, PASSPORT: 12 }`; `DOCUMENT_TYPE_LABELS = { DNI: "DNI", CE: "Carnet de extranjería", PASSPORT: "Pasaporte" }`; `visitsQueryKey = (uid) => ["auction-visits", uid, "mine"] as const`; `availabilityQueryKey = (uid) => ["auction-visits", uid, "availability"] as const`; `VISITS_HASH = "#visitas"`; `VISITS_UPSTREAM_TIMEOUT_MS = 8000`; `VISITS_API_MODES = ["live", "mock"] as const`.
- [x] T004 [P] Create `features/auction-visits/types.ts` with every type in data-model.md §1, §3 and §4 (`CompanionDocumentType`, `Companion`, `ScheduleVisitBody`, `ScheduledVisit` with optional `companions`, `AvailabilitySlot`, `AvailableDate`, `Availability`, `VisitErrorCode` incl. internal `"UNEXPECTED"`, `VisitApiError`, `OwnDocument`, `VisitDetailView`, `MyVisitPayload`, `AvailabilityPayload`, `LoadResult<T>`, `ScheduleVisitResult`, `VisitFieldPath`, `VisitFieldError`, `MyVisitState`, `AvailabilityState`, `VisitDialogState`, `TriggerView`, `SubmitState`, `VisitFormValues`, `CompanionFormValue`).
- [x] T005 [P] Verify the `VISITS_API_MODE` row in `.specify/memory/constitution.md` "Variables de Entorno" (`mock | live`, default `live`, server-only). Confirm the repo has no `.env.example` (`git ls-files | rg env`) — the constitution table is the env documentation (research R14); do not create env files.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Contract guards, schema, `VisitsService` (live + mock), server orchestration, two Route Handlers and the Server Action. Every story depends on these.

**⚠️ CRITICAL**: No user story work can begin until this phase is green.

### Tests first (red)

- [x] T006 [P] Write `features/auction-visits/__tests__/contract-guards.test.ts`: `isScheduledVisit` accepts the contract API 1 example (with and without `companions`) and rejects missing/mistyped fields; `isAvailability` accepts the API 2 example and rejects a date without `slots` array or a slot without `time`/`label`; `isVisitApiError` accepts `{ error: { code, message, details? } }` for each of the 7 contract codes and rejects unknown codes and non-objects.
- [x] T007 [P] Write `features/auction-visits/__tests__/visit-view.test.ts`: `toVisitDetailView(visit)` drops `visitId`/`subastaId`/`companyId`; keeps labels as received; `mapsUrl` is kept only when it parses as `https:` (`http:`, `javascript:`, malformed → `null`); `companions` absent → `[]`.
- [x] T008 [P] Write `features/auction-visits/__tests__/field-errors.test.ts`: `fromApiDetails(details)` maps `date`→`date`, `time`→`time`, `companions[1].documentNumber` and `companions.1.documentNumber` → `companions.1.documentNumber`, `companions` (`max_2`), unknown fields and out-of-range indexes → `field: null`; `fromZodIssues(issues)` maps schema paths the same way.
- [x] T009 [P] Write `features/auction-visits/__tests__/visit-request-schema.test.ts` for `visitRequestSchema(ownDocument)`: `date` required `YYYY-MM-DD`; `time` required `HH:mm`; `companions` 0, 1, 2 ok and 3 → error at `companions`; `firstName`/`lastName` "required, 2–100 chars after trimming" (`" A "` fails, 100 ok, 101 fails); `documentType` one of `DNI|CE|PASSPORT`; `documentNumber` "exactly 8 digits for DNI (`^\d{8}$`), 9–12 letters or digits for CE (`^[A-Za-z0-9]{9,12}$`), 6–12 letters or digits for Pasaporte (`^[A-Za-z0-9]{6,12}$`)", lowercase accepted; output values are trimmed; same type+number twice → error on the **later** companion's `documentNumber` with the duplicate message; equal to `ownDocument` → error with the own-document message; `ownDocument = null` skips that rule; every message equals `VISITS_COPY`.
- [x] T010 [P] Write `features/auction-visits/__tests__/own-document.test.ts`: `toOwnDocument(profile)` maps a profile whose `documentTypeId` names "DNI" → `{ documentType: "DNI" }`, "Carnet de extranjería" → `CE`, "Pasaporte" → `PASSPORT` (via `documentKindOf` from `@shared/lib/document-rules`); other names, missing id, id not in `documentTypes`, empty number → `null`; number trimmed.
- [x] T011 [P] Write `features/auction-visits/__tests__/mock-calendar.test.ts` with an injected clock: 4 dates starting the day after "today" in `America/Lima`, Sundays skipped; a UTC instant late on a Lima day still counts as that Lima day; slots exactly `11:00, 11:30, 12:00, 12:30, 13:00, 13:30`; date label `"martes, 03 de noviembre"` format; time labels `"11:00 am"`, `"12:30 pm"`, `"01:00 pm"`, `"01:30 pm"`.
- [x] T012 [P] Write `features/auction-visits/__tests__/mock-visits-service.test.ts` covering every row M1–M17 of `contracts/visits-service.md` (status, code and `details` exact), plus: availability never lists a taken slot and omits a fully taken date; `12:00` of the first date is pre-taken; one booking per user per auction across two calls; two users cannot book the same date/time; 201 body equals the later API 1 body and echoes `companions`; `resolveOwnDocument` stub drives M14 and `null` skips it; `resetMockStore()` isolates tests (call in `beforeEach`); store lives on `globalThis.__plpVisitsMock`.
- [x] T013 [P] Write `features/auction-visits/__tests__/live-visits-service.test.ts` with a stubbed `fetch` (`vi.stubGlobal`) and `NEXT_PUBLIC_API_URL` set: exact URLs `/subastas/{id}/visits/me?companyId=`, `/subastas/{id}/visits/availability?companyId=`, `POST /subastas/{id}/visits?companyId=` relative to the base; `Authorization: Bearer <token>`, `cache: "no-store"`, a timeout signal; body sent as JSON without any user field; 200/201 valid → `{ ok: true, status, data }`; contract error bodies → `{ ok: false, status, error }` for each code; 2xx with a bad shape, unknown error body, network error and timeout → `UNEXPECTED` (status kept, or `0`).
- [x] T014 [P] Write `features/auction-visits/__tests__/select-visits-service.test.ts`: unset, `""`, `"live"` → live; `"mock"` → mock; unknown value → live plus one `console.warn`; reads the env at call time (`vi.stubEnv`).
- [x] T015 Write `features/auction-visits/__tests__/server.test.ts` (mock `@core/auth/session`, `@features/auctions/server`, `@features/profile/server`, `@features/auction-visits/service/select-visits-service` with alias paths). Shared steps of `contracts/bff.md` for both loaders (bad uid → not-found without upstream calls; no session → unauthenticated; detail throws → failed; no company → not-found). `loadMyVisit` per §1a: API 1 200 → `{ kind: "scheduled" }` view; `VISIT_NOT_FOUND` → `{ kind: "none" }` without calling availability or the profile; `SUBASTA_NOT_FOUND` → not-found; 401/403 → `clearSession` once + unauthenticated; other → failed. `loadVisitAvailability` per §1b: availability + own document in parallel → `{ dates, ownDocument }`; profile failure → `ownDocument: null`; 401/403 → `clearSession` + unauthenticated; `SUBASTA_NOT_FOUND` → not-found; other → failed. `scheduleVisitFor` per §2 row by row incl. `VISIT_ALREADY_EXISTS` re-reading API 1 (and `visit: null` when that read fails). The service receives `{ subastaId: auction.id, companyId: auction.company.id }` and `{ token, userKey: session.user.code }`.
- [x] T016 [P] Write `app/api/auctions/online/[uid]/scheduled-visit/__tests__/route.test.ts` (mock `@features/auction-visits/server`): 200 `MyVisitPayload` (scheduled and none), 401 `{error:"unauthenticated"}`, 404 `{error:"not-found"}`, 502 `{error:"upstream"}`; every response has `Cache-Control: private, no-store`; `dynamic === "force-dynamic"`; awaited `params` passed to `loadMyVisit`; the body never contains `token`, `subastaId` or `companyId`.
- [x] T017 [P] Write `app/api/auctions/online/[uid]/visit-availability/__tests__/route.test.ts`: same matrix as T016 for `loadVisitAvailability` and `AvailabilityPayload` (incl. `dates: []`).
- [x] T018 [P] Write `features/auction-visits/__tests__/actions.test.ts` (mock `@features/auction-visits/server`): bad uid → `failed` without delegation; schema failure → `invalid` with mapped field errors and no delegation; valid input is trimmed before delegation; delegates and returns `scheduleVisitFor`'s result; an unexpected throw → `failed`.

### Implementation

- [x] T019 [P] Implement `features/auction-visits/lib/contract-guards.ts` (T006 green).
- [x] T020 [P] Implement `features/auction-visits/lib/visit-view.ts` `toVisitDetailView` (T007 green).
- [x] T021 [P] Implement `features/auction-visits/lib/field-errors.ts` `fromApiDetails`, `fromZodIssues` (T008 green).
- [x] T022 [P] Implement `features/auction-visits/lib/visit-request-schema.ts` with Zod 4: trims every string, rules and messages from `constants.ts`, `superRefine` for duplicates (later index) and own document (T009 green). Export `VisitRequestInput`/`VisitRequestOutput` types.
- [x] T023 [P] Implement `features/auction-visits/lib/own-document.ts` `toOwnDocument(profile)` (T010 green).
- [x] T024 Implement `features/auction-visits/service/visits-service.ts` (`import "server-only"`): `VisitsCallContext`, `VisitsTarget`, `VisitsResult<T>`, `VisitsService` exactly as data-model.md §2.
- [x] T025 [P] Implement `features/auction-visits/service/mock/mock-calendar.ts` and `features/auction-visits/service/mock/mock-store.ts` (`globalThis.__plpVisitsMock`, `resetMockStore()`); header JSDoc: "TEMPORARY — constitution 2.2.0 Principle IV exception; delete with `VISITS_API_MODE`" (T011 green).
- [x] T026 Implement `features/auction-visits/service/mock/mock-visits-service.ts` `createMockVisitsService({ now?, resolveOwnDocument? })` per the behavior matrix, check order M1 → M2 → M3 → M7–M14 → M15 → M16 → M17, fixed location from `contracts/visits-service.md` (T012 green).
- [x] T027 [P] Implement `features/auction-visits/service/live-visits-service.ts` `createLiveVisitsService()` with `httpClient` from `@core/http-client`, Bearer + `no-store` + `AbortSignal.timeout(VISITS_UPSTREAM_TIMEOUT_MS)`, guards on every body (T013 green).
- [x] T028 Implement `features/auction-visits/service/select-visits-service.ts` `getVisitsService()` (`import "server-only"`, reads `process.env.VISITS_API_MODE` per call, dynamic `import()` of the mock only in mock mode, JSDoc pointing to the constitution env row) (T014 green).
- [x] T029 [P] Re-export `fetchProfile` and `ProfileReadResult` from `features/profile/server.ts` (one line; no behavior change). Run `pnpm test -- features/profile` to confirm no regression.
- [x] T030 Implement `features/auction-visits/server.ts`: `resolveVisitTarget(uid)` (shared steps), `fetchOwnDocument(token)`, `loadMyVisit(uid)`, `loadVisitAvailability(uid)`, `scheduleVisitFor(uid, body)` per `contracts/bff.md`; uses `readSession`/`clearSession` (`@core/auth/session`), `fetchAuctionDetail` (`@features/auctions/server`), `AUCTION_UID_PATTERN` (`@features/auctions`), `getVisitsService()`; mock's `resolveOwnDocument` defaults to `fetchOwnDocument` (T015 green).
- [x] T031 [P] Implement `app/api/auctions/online/[uid]/scheduled-visit/route.ts` (`dynamic = "force-dynamic"`, `PRIVATE` headers, awaited `params`, delegates to `loadMyVisit`) (T016 green).
- [x] T032 [P] Implement `app/api/auctions/online/[uid]/visit-availability/route.ts` (same shape, delegates to `loadVisitAvailability`) (T017 green).
- [x] T033 Implement `features/auction-visits/actions.ts` (`"use server"`): `scheduleVisit(uid, input)` validates uid and input before any session read, then `await import("@features/auction-visits/server")` and returns `scheduleVisitFor`'s result; try/catch → `failed` (T018 green).

**Checkpoint**: `pnpm test -- features/auction-visits app/api/auctions/online` green. The server boundary answers every contract code in mock and live.

---

## Phase 3: User Story 1 - Book a visit with date and time (Priority: P1) 🎯 MVP

**Goal**: A logged-in visitor presses the header trigger, picks a free date and a time chip, books, and sees the visit detail in the dialog; the trigger then shows the visit. A visitor with a visit sees the scheduled label and opens the detail directly.

**Independent Test**: quickstart Q2–Q5: with `VISITS_API_MODE=mock`, log in, open the dialog, choose a date and a time chip, submit → "Detalle de tu visita agendada" with all fields and the trigger relabelled; reload → scheduled label, detail on open.

### Tests for User Story 1 (red first)

- [x] T034 [P] [US1] Write `features/auction-visits/__tests__/use-my-visit.test.tsx` (QueryClient wrapper; mock `@core/auth/use-session`; stub `fetch`): session pending → `loading`; guest → `guest` without fetching; authenticated → `GET /api/auctions/online/{uid}/scheduled-visit` with `credentials: "same-origin"`, `cache: "no-store"`, key `visitsQueryKey(uid)`; 200 scheduled → `scheduled`; 200 none → `none`; 401 → `reset()` once + `onUnauthenticated`; 404 → `unavailable`; 502/network/bad shape → `error`; `retry: false`; returns `refetch`.
- [x] T035 [P] [US1] Write `features/auction-visits/__tests__/use-visit-availability.test.tsx`: `enabled: false` → `idle` and no request; enabled → `GET /api/auctions/online/{uid}/visit-availability`, key `availabilityQueryKey(uid)`; 200 → `ready` (dates, ownDocument), incl. `dates: []`; 401 → `reset()` + `onUnauthenticated`; 404 → `unavailable`; 502/network/bad shape → `error`; re-enabling refetches (`staleTime: 0`).
- [x] T036 [P] [US1] Write `features/auction-visits/__tests__/dialog-state.test.ts`: `toDialogState(mine, availability, { expired, justBooked })` matches every row of data-model.md §4 `VisitDialogState` table; `toTriggerView(mine)` is `scheduled` with `dateLabel`/`timeLabel` only for `scheduled`, `default` for every other state including `loading`.
- [x] T037 [P] [US1] Write `features/auction-visits/__tests__/use-schedule-visit.test.tsx` (mock `@features/auction-visits/actions`): `submit(values)` → `submitting` then the mapped outcome; a second call while in flight is ignored (action called once); a result arriving after unmount is dropped; on `scheduled` it writes `{ kind: "scheduled", visit }` to `visitsQueryKey(uid)` and calls `onScheduled(visit)`; `already-scheduled` with a visit writes the same without the success flag, with `visit: null` it invalidates `visitsQueryKey(uid)`; action rejection → `error(kind:"failed")`.
- [x] T038 [P] [US1] Write `features/auction-visits/__tests__/time-slot-chips.test.tsx`: a `fieldset` with legend "Hora"; one `radio` per slot labelled by `slots[].label`; only one checked; one tab stop; ArrowRight/ArrowLeft move and select (`user.keyboard`); `onChange(time)` called; a `value` not in the slots renders nothing checked.
- [x] T039 [P] [US1] Write `features/auction-visits/__tests__/date-time-fields.test.tsx`: "Fecha" label with the select placeholder "Seleccionar Fecha" listing only `dates[].label`; before a date, `visit-time-hint` "Elige una fecha primero" and no radios; after choosing a date, chips for that date's slots only (e.g. "11:00 am"); changing to a date that does not offer the chosen time clears it; to one that offers it keeps it; step markers ①② are `aria-hidden`.
- [x] T040 [P] [US1] Write `features/auction-visits/__tests__/visit-detail.test.tsx`: a `dl` with items in order Fecha, Hora, Ubicación, Dirección, Referencia, values = `dateLabel`, `timeLabel`, `location`, `address`, `reference`; "Ver en Google Maps" with `target="_blank"`, `rel="noopener noreferrer"` and visually hidden "(se abre en una pestaña nueva)" only when `mapsUrl` is non-null, the raw URL never printed; "Acompañantes" with "{Nombres} {Apellidos}" and "{Tipo} {número}" only when companions exist; success banner only when `justBooked`.
- [x] T041 [P] [US1] Write `features/auction-visits/__tests__/summary.test.ts` and `features/auction-visits/__tests__/visit-summary-line.test.tsx`: `"{dateLabel} · {timeLabel}"`, `" · 1 acompañante"`, `" · 2 acompañantes"`; the line renders only when date and time are chosen.
- [x] T042 [P] [US1] Write `features/auction-visits/__tests__/visits-trigger-button.test.tsx`: `default` → `<button type="button">` "Agenda tu visita", calendar icon `aria-hidden`, classes equal to `BOOK_VISIT_BUTTON`'s list, `aria-haspopup="dialog"`, `data-testid="visits-trigger"`; `scheduled` → "Visita: martes, 03 de noviembre · 12:00 pm" with a check icon and the distinct (success) classes; never disabled; forwards its ref.
- [x] T043 [US1] Write `features/auction-visits/__tests__/visit-form.test.tsx` (US1 block; mock `@features/auction-visits/hooks/use-schedule-visit`): body order intro → Fecha → Hora → companions group; footer holds the summary and "Agenda tu visita" (`visit-submit`, `type="submit"`, inside the same `<form>`); disabled until date and time; pressing it calls `submit` once with `{ date, time, companions: [] }`; while `submitting` the button is disabled, `aria-busy`, labelled "Agendando…", and a polite live region announces it; a double press sends once; with `defaultValues` from a draft the fields start filled, and every change calls `onDraftChange` with the current values.
- [x] T044 [US1] Write `features/auction-visits/__tests__/visits-trigger.test.tsx` (US1 block; mock `@features/auction-visits/hooks/use-my-visit` and `use-visit-availability`): the first render (mine `loading`) shows the default trigger and no dialog; `scheduled` → scheduled label; pressing the trigger opens `visits-dialog` titled "Agenda tu visita"; availability is enabled only while open and mine is `none`; `form` renders `VisitForm`; mine `scheduled` → title "Detalle de tu visita agendada", `VisitDetail`, footer "Cerrar"; after a successful submit the dialog shows the detail with the banner, focus is on the title and the trigger shows the scheduled label; closing (X, "Cerrar", Escape) returns focus to the trigger; closing and reopening without booking restores the draft (date, time, companions); a draft time missing from the reloaded availability is cleared while companions stay; after a successful booking the draft is cleared.
- [x] T045 [US1] Extend `features/auctions/__tests__/auction-detail-page.test.tsx` (mock `@features/auction-visits` with alias path): with `auction.company.id` the header renders `VisitsTrigger` with `uid` in the stats row and no WhatsApp "Reservar visita" link; with `auction.company` `null` the WhatsApp link stays and no trigger renders; `detail-right-content` contains only the online card (no visits test id) and the existing sticky classes and order still hold. Confirm `sealed-detail-page.test.tsx`, `multiple-detail-page.test.tsx` and `detail-header.test.tsx` need no change (multiple keeps the WhatsApp link) (FR-001).

### Implementation for User Story 1

- [x] T046 [P] [US1] Implement `features/auction-visits/lib/summary.ts` (T041 lib part green).
- [x] T047 [P] [US1] Implement `features/auction-visits/lib/dialog-state.ts` `toDialogState`, `toTriggerView` (T036 green).
- [x] T048 [P] [US1] Implement `features/auction-visits/components/visit-field.tsx`: `VisitField` (visible `<label>` above, 44 px input, `text-base`, error `<p id="{id}-error">`, `aria-invalid`, `aria-describedby`) and `VisitSelect` on `@/components/ui/select` (placeholder, string values, disabled state, label association) per research R10.
- [x] T049 [P] [US1] Implement `features/auction-visits/components/time-slot-chips.tsx` (native visually hidden radios inside `<label>` chips, `name="time"`, `fieldset`/legend) (T038 green).
- [x] T050 [US1] Implement `features/auction-visits/components/date-time-fields.tsx` (① Fecha `VisitSelect`, ② Hora hint or `TimeSlotChips`, clears an unavailable time on date change) (T039 green).
- [x] T051 [P] [US1] Implement `features/auction-visits/components/visit-summary-line.tsx` (calendar icon `aria-hidden`, wraps) (T041 green).
- [x] T052 [P] [US1] Implement `features/auction-visits/components/visit-detail.tsx` (`dl` label/value pairs in the contract order, maps link, companions list, success banner) (T040 green).
- [x] T053 [P] [US1] Implement `features/auction-visits/components/visits-trigger-button.tsx` (`forwardRef` not needed in React 19 — `ref` prop; local class constant mirroring `BOOK_VISIT_BUTTON` with a comment naming it; scheduled variant) (T042 green).
- [x] T054 [US1] Implement `features/auction-visits/hooks/use-my-visit.ts` (`"use client"`; `useSession`, `useSessionActions().reset` kept in a ref as 016's `useVisitInfo`; `useQuery` keyed by `visitsQueryKey(uid)`, `enabled` only when authenticated, `retry:false`, `refetchOnWindowFocus:false`, `staleTime:0`; payload shape checked; returns `{ state, refetch }`) (T034 green).
- [x] T055 [US1] Implement `features/auction-visits/hooks/use-visit-availability.ts` (`"use client"`; `useQuery` keyed by `availabilityQueryKey(uid)`, `enabled` param, same options; returns `{ state, refetch }`) (T035 green).
- [x] T056 [US1] Implement `features/auction-visits/hooks/use-schedule-visit.ts` (`"use client"`; in-flight ref, mounted ref, `SubmitState` union, `setQueryData` on success, callbacks `onScheduled`, `onSlotTaken`, `onInvalid`, `onUnauthenticated`, `onNotFound`) (T037 green).
- [x] T057 [US1] Implement `features/auction-visits/components/visit-form.tsx` (`"use client"`; RHF with `zodResolver(visitRequestSchema(ownDocument))`, `mode: "onTouched"`; `defaultValues` from the draft prop, `onDraftChange` via `watch` subscription; one `<form>` rendering the scrollable body (intro, `DateTimeFields`, a placeholder slot for companions) and the sticky footer (`VisitSummaryLine`, submit 48 px)) (T043 green).
- [x] T058 [US1] Implement `features/auction-visits/components/visits-dialog.tsx` (`Dialog` + `DialogContent showCloseButton={false}`, header with `DialogTitle` (`tabIndex={-1}`, ref for focus) and `DialogClose` X `aria-label="Cerrar"`, body `data-testid="visits-body"` with `@container overflow-y-auto min-h-0`, footer slot `data-testid="visits-footer"`; `finalFocus` → trigger ref) and `features/auction-visits/components/visits-dialog-skeleton.tsx` (`Skeleton` blocks, `aria-busy`, min height ≈ 320 px). Responsive classes come in US5.
- [x] T059 [US1] Implement `features/auction-visits/components/visits-trigger.tsx` (`"use client"`; `useMyVisit`, `useVisitAvailability(uid, open && mine === "none")`, local `open`, `justBooked`, `expired`; `toDialogState`/`toTriggerView`; picks skeleton / form / detail body and footer; focus handoff to the title after booking; resets `justBooked` on close; holds `draft`, reconciles it with fresh availability, clears it after booking) (T044 green).
- [x] T060 [US1] Export `VisitsTrigger` (and `VisitsTriggerProps`) from `features/auction-visits/index.ts`; add `features/auction-visits/__tests__/entry-points.test.ts`: `index.ts` does not import `server-only` modules and `server.ts` imports `server-only`.
- [x] T061 [US1] Mount the trigger in `features/auctions/components/detail/auction-detail-page.tsx`: `bookVisitSlot={auction.company?.id ? <VisitsTrigger uid={auction.uid} /> : undefined}`, import from `@features/auction-visits`; `rightCard` unchanged. Update the JSDoc of `DetailHeader`/`bookVisitSlot` in `features/auctions/components/detail/detail-header.tsx` (online passes the visits trigger; multiple keeps the WhatsApp link). Do not edit `auction-detail-shell.tsx` (T045 green).

**Checkpoint**: US1 works end to end in mock mode (quickstart Q2–Q5).

---

## Phase 4: User Story 2 - Bring up to two companions (Priority: P1)

**Goal**: Add, edit and remove up to two companions with inline validation; the detail lists them.

**Independent Test**: quickstart Q6–Q8.

### Tests for User Story 2 (red first)

- [x] T062 [P] [US2] Write `features/auction-visits/__tests__/companion-block.test.tsx`: fieldset legend "Acompañante {n}"; remove button `aria-label="Quitar acompañante {n}"` at the top right; fields "Nombres", "Apellidos", "Tipo de documento" (options "DNI", "Carnet de extranjería", "Pasaporte"; default DNI), "Número de documento"; DNI → `inputMode="numeric"`, `maxLength=8`; CE/Pasaporte → `maxLength=12`, no `inputMode`; switching type re-validates a touched number (e.g. "ABC123456" valid CE → invalid after switching to DNI).
- [x] T063 [P] [US2] Write `features/auction-visits/__tests__/companions-fieldset.test.tsx`: legend "Acompañantes (opcional · máx. 2)" (step ③ `aria-hidden`); "Agregar acompañante" (plus icon) adds a block; hidden once there are 2; removing block 1 of 2 keeps block 2's values and renumbers it "Acompañante 1"; focus after removal goes to the add action (or the remaining block's first field).
- [x] T064 [US2] Extend `features/auction-visits/__tests__/visit-form.test.tsx` (US2 block): each rule of FR-007 shows its inline Spanish message under the field on blur and on submit, and `submit` is not called; "the number is not exactly 8 digits" for DNI; "9–12 letters or digits" for CE; "6–12 letters or digits" for Pasaporte; names "shorter than 2 or longer than 100 characters"; duplicate documents → error on the second companion's number; own document (from `ownDocument` prop) → error on that number; values are trimmed in the submitted body; footer summary ends with " · 2 acompañantes"; after a failed submit focus moves to the first invalid field (scrolled into view in the dialog body); a server `invalid` result with `fieldErrors` sets each error on its field (e.g. `companions.0.documentNumber`).

### Implementation for User Story 2

- [x] T065 [P] [US2] Implement `features/auction-visits/components/companion-block.tsx` (compact sub-card with border and 12 px padding; names stacked; type + number wrapper; remove icon button ≥ 40×40) (T062 green).
- [x] T066 [US2] Implement `features/auction-visits/components/companions-fieldset.tsx` with `useFieldArray` (max `MAX_COMPANIONS`; new block `{ firstName:"", lastName:"", documentType:"DNI", documentNumber:"" }`) (T063 green).
- [x] T067 [US2] Integrate companions into `features/auction-visits/components/visit-form.tsx`: replace the placeholder slot with `CompanionsFieldset`, pass `ownDocument` to the resolver, re-trigger number validation on type change, map `invalid.fieldErrors` with `setError`, focus the first invalid field (`@shared/lib/focus-first-invalid` or RHF `setFocus`) (T064 green).

**Checkpoint**: US1 + US2 complete (both P1). Quickstart Q6–Q8 pass.

---

## Phase 5: User Story 3 - Clear feedback when something goes wrong (Priority: P2)

**Goal**: Every non-success outcome leads to a defined, visible dialog state (SC-003).

**Independent Test**: quickstart Q9–Q12 and the unit tests below.

### Tests for User Story 3 (red first)

- [x] T068 [US3] Extend `features/auction-visits/__tests__/visit-form.test.tsx` (US3 block): `slot-taken` → "Ese horario ya fue tomado. Elige otro." in the footer above the button, availability `refetch` called, time cleared, date kept when still offered and cleared when not, companions kept; `failed` → "No pudimos agendar tu visita" + "Reintentar", which resubmits the same values; `invalid` with only form-level errors → "Revisa los datos e inténtalo de nuevo."; no state leaves the button stuck busy.
- [x] T069 [US3] Extend `features/auction-visits/__tests__/visits-trigger.test.tsx` (US3 block): `already-scheduled` → detail without the success banner and the trigger relabelled; `unauthenticated` from the action or either read → header session `reset()`, dialog guest state with the expired notice, trigger back to default; mine `error` → "No pudimos cargar las visitas" + "Reintentar" calling the mine `refetch`; availability `error` → same message calling the availability `refetch`; `empty` → "Por ahora no hay horarios disponibles para visitar esta subasta." and no fields; `unavailable` (either read, or `not-found` from the action) → the same message, trigger still rendered.
- [x] T070 [P] [US3] Write `features/auction-visits/__tests__/visits-message.test.tsx`: empty variant text; error variant text + "Reintentar" button calling `onRetry`; `role="alert"` on the error variant only.

### Implementation for User Story 3

- [x] T071 [P] [US3] Implement `features/auction-visits/components/visits-message.tsx` (T070 green).
- [x] T072 [US3] Implement the outcome handling in `features/auction-visits/components/visit-form.tsx` and `features/auction-visits/components/visits-trigger.tsx` per `contracts/visits-dialog-ui.md` §Form rules (slot-taken refetch/clear, already-scheduled, invalid, unauthenticated → `reset()` + `expired`, not-found → `unavailable`, failed + retry, retry targets per `VisitDialogState.error.retry`) (T068, T069 green).

**Checkpoint**: SC-003 covered: every contract code maps to a visible dialog state.

---

## Phase 6: User Story 4 - Guests are invited to log in (Priority: P2)

**Goal**: Guests open the dialog, see the intro and a log-in action that returns them to the auction with the dialog open (`#visitas`).

**Independent Test**: quickstart Q1 and Q14.

- [x] T073 [P] [US4] Write `features/auction-visits/__tests__/visits-guest.test.tsx`: intro text; footer link "Inicia sesión para agendar tu visita" with `href = loginHref("/subastas/{uid}#visitas")` (`/auth/login?returnUrl=%2Fsubastas%2F{uid}%23visitas`); expired notice only when `expired`; no date/time fields.
- [x] T074 [P] [US4] Write `features/auction-visits/__tests__/use-visit-hash.test.ts`: `#visitas` at mount → `open` true; a later `hashchange` to `#visitas` opens; other hashes ignored; `close()` sets `open` false and calls `history.replaceState` with `pathname + search` (no `pushState`, hash removed only when it was `#visitas`); opening via `setOpen(true)` does not write the hash.
- [x] T075 [US4] Implement `features/auction-visits/components/visits-guest.tsx` (`next/link`, `loginHref` from `@core/auth/return-url`, full-width (mobile) / right-aligned (desktop) 48 px button-styled link in the footer) and render it from `visits-trigger.tsx` for `guest` (T073 green; T044/T069 still green).
- [x] T076 [US4] Implement `features/auction-visits/hooks/use-visit-hash.ts` and wire it into `visits-trigger.tsx` as the `open` state; extend `visits-trigger.test.tsx`: mounting at `#visitas` opens the dialog (guest, form or detail per state) and closing removes the hash (T074 green).
- [x] T077 [US4] Write `e2e/agendar-visitas.spec.ts` guest block (always runs, empty storage state): on `/subastas/{uid}` (uid from `E2E_VISITS_UID` or the first online auction on `/subastas`) the stats row has the `visits-trigger` button "Agenda tu visita" and no WhatsApp link; pressing it opens `visits-dialog` with the log-in link and its `returnUrl` (`%23visitas`), no date field; Escape closes it and focus is on the trigger; visiting `/subastas/{uid}#visitas` opens the dialog and closing removes the hash; `detail-right-content` contains no `visits-*` test id; the initial HTML (`page.request.get`) contains "Agenda tu visita" and no visit location text (FR-019).

**Checkpoint**: US4 complete; guests never trigger a visits request.

---

## Phase 7: User Story 5 - Compact, readable dialog on every screen (Priority: P2)

**Goal**: The layout of research.md R11: stable trigger, centered dialog / mobile bottom sheet, fixed header, scrolling `@container` body, sticky footer, chip and companion rows, detail grid, motion, no overflow at 375/768/1440, right column unchanged at 1366×768, accessible.

**Independent Test**: quickstart Q14–Q15 and the E2E viewport + axe checks.

### Tests for User Story 5 (red first)

- [x] T078 [P] [US5] Write `features/auction-visits/__tests__/visits-dialog.test.tsx`: header holds the title and the "Cerrar" X; body has `@container`, `overflow-y-auto`, `min-h-0`; footer is outside the scrolling body; content has the centered classes (`min-[768px]:w-[min(560px,calc(100vw-2rem))]`, `min-[768px]:max-h-[min(720px,calc(100dvh-4rem))]`) and the bottom-sheet classes below 768 px (`max-[767px]:bottom-0`, `max-[767px]:top-auto`, `max-[767px]:max-h-[92dvh]`, full width, rounded top, safe-area padding).
- [x] T079 [P] [US5] Extend `features/auction-visits/__tests__/companion-block.test.tsx`: the type/number wrapper has `flex-col` and `@min-[328px]:flex-row`, the type control `@min-[328px]:w-2/5`, number `min-w-0 flex-1`; remove button hit area ≥ 40 px classes.
- [x] T080 [P] [US5] Extend `features/auction-visits/__tests__/visit-detail.test.tsx`: the `dl` has `grid-cols-1` and `@min-[480px]:grid-cols-2`; Referencia and Acompañantes items `@min-[480px]:col-span-2`; values `break-words`.
- [x] T081 [P] [US5] Extend `features/auction-visits/__tests__/time-slot-chips.test.tsx` and `visit-form.test.tsx`: chips container `flex flex-wrap`, chips ≥ 44 px (`min-h-11`), visible focus ring class on the chip when its radio is focused (`has-[:focus-visible]:ring-*`); submit `w-full min-[768px]:w-auto` and right-aligned footer row.
- [x] T082 [US5] Extend `features/auction-visits/__tests__/visits-trigger.test.tsx` (US5 block): the dialog skeleton has `aria-busy` and the min-height class; the trigger is the same element before and after the visit loads (no remount, only its label changes); the scheduled label wraps (`text-left`, `max-w-full`).

### Implementation for User Story 5

- [x] T083 [US5] Apply the centered / bottom-sheet rules to `features/auction-visits/components/visits-dialog.tsx` (classes above; mobile `data-open:slide-in-from-bottom` / `data-closed:slide-out-to-bottom` instead of zoom; body padding 16 / 24 px) (T078 green).
- [x] T084 [US5] Apply the container-query and responsive rules of research R11 in `companion-block.tsx`, `visit-detail.tsx`, `time-slot-chips.tsx`, `visit-form.tsx` footer and `visits-trigger-button.tsx`: `min-w-0`/`break-words` on values and labels, ≥ 44 px controls, 48 px submit (T079–T082 green).
- [x] T085 [US5] Add motion: `AnimatePresence` around `CompanionBlock`s (`fadeIn` + height, `EXIT` on removal) in `companions-fieldset.tsx`; success banner `fadeIn` in `visit-detail.tsx`. Use `m.*` only (LazyMotion strict), no `layout` prop.
- [x] T086 [US5] Add the opt-in logged-in block to `e2e/agendar-visitas.spec.ts` (skipped unless `E2E_VISITS=1`, `E2E_VISITS_UID`, absolute `E2E_VISITS_STORAGE_STATE`; dev server with `VISITS_API_MODE=mock`): open the dialog, choose a date, a time chip with the keyboard (arrow keys), add two companions, book → detail with both and the trigger relabelled; at 375, 768 and 1440 px in the dialog states loading, form (0 and 2 companions), error (route intercepted with 502), detail: `document.documentElement.scrollWidth <= clientWidth`, the dialog body's `scrollWidth <= clientWidth`, the footer submit is in the viewport; the trigger's bounding box `y` is equal before and after the visit label loads; at 1366×768 `detail-right-content` has no `visits-*` element and its terms checkbox is within the viewport; `@axe-core/playwright` on `[data-testid="visits-dialog"]` in every state and on the trigger reports no `serious`/`critical` violations (SC-004, SC-005).

**Checkpoint**: All five stories complete.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [x] T087 Run `pnpm test:coverage -- features/auction-visits` and raise coverage to ≥ 80 % statements and branches for `features/auction-visits` (constitution VII); add missing branch tests in the existing suites only.
- [x] T088 [P] Run `pnpm lint` (zero warnings) and `pnpm exec tsc --noEmit`; fix every finding. Confirm no relative imports across top-level folders (`rg -n "from \"\.\./\.\./" features/auction-visits app/api/auctions/online`).
- [x] T089 [P] Verify mock isolation: `rg -n "service/mock" --glob '!features/auction-visits/service/**' --glob '!features/auction-visits/__tests__/**' .` finds nothing outside `select-visits-service.ts`; `rg -n "NEXT_PUBLIC_VISITS|VISITS_API_MODE" features app components shared core` only hits `select-visits-service.ts`; no component imports from `@features/auction-visits/service/*` (SC-006). Confirm `git diff --stat features/auctions/components/detail/auction-detail-shell.tsx` is empty.
- [x] T090 Run the full `pnpm test` suite; fix any regression in `features/auctions`, `features/profile` and route tests.
- [ ] T091 Walk quickstart.md Q1–Q16 with `VISITS_API_MODE=mock pnpm dev` at 375/768/1440 px and 1366×768; record results (pass/fail + notes) in a dated entry of the spec.md Change log.
- [x] T092 Add a dated entry to the "Change log" of `specs/044-agendar-visitas/spec.md` summarizing the implementation (files, test counts, coverage, open questions still pending from plan.md).

---

## Phase 9: User Story 6 - Schedule a visit on a multiple auction (Priority: P2)

- [x] M001 Add `VisitAuctionKind` (`Extract<AuctionKind, "auctions" | "multiple">`) and an optional `kind` on `VisitsTarget` in `features/auction-visits/types.ts`.
- [x] M002 Add the kind to `visitsQueryKey` and `availabilityQueryKey`, the `visitsApiPath` helper, and `isVisitAuctionKind` in `features/auction-visits/constants.ts`.
- [x] M003 [TDD] Thread the kind through `features/auction-visits/server.ts`: `resolveVisitTarget(uid, kind)` calls `fetchAuctionDetail(uid, kind)`; `loadMyVisit`, `loadVisitAvailability` and `scheduleVisitFor` take `kind` (default `auctions`); the target carries the kind. Server tests extended.
- [x] M004 [TDD] `scheduleVisit(uid, input, kind)` in `features/auction-visits/actions.ts` answers `failed` for any kind other than `auctions` or `multiple`, without delegating. Action tests cover untrusted values (`sealed`, `Multiple`, empty, `undefined`, `null`, a number).
- [x] M005 [TDD] Client hooks `useMyVisit`, `useVisitAvailability` and `useScheduleVisit` accept `kind` (in their options). URLs and query keys follow the kind. `VisitsTrigger`, `VisitForm` pass the kind through.
- [x] M006 [TDD] Shared route response helper `features/auction-visits/route-responses.ts` (`myVisitResponse`, `visitAvailabilityResponse`). The online route files become thin wrappers with kind `auctions`.
- [x] M007 [TDD] New Route Handlers `app/api/auctions/multiple/[uid]/scheduled-visit/route.ts` and `app/api/auctions/multiple/[uid]/visit-availability/route.ts`, with route tests covering the same cases as the online routes.
- [x] M008 [TDD] Mock visits service: store keys (bookings, taken slots, seed) include the kind, so an online and a multiple auction with the same numeric id never share state. Mock test added.
- [x] M009 [TDD] `MultipleDetailPage` passes `bookVisitSlot={auction.company?.id ? <VisitsTrigger uid={auction.uid} kind="multiple" /> : undefined}`, mirroring `AuctionDetailPage`. JSDoc updated. Tests: trigger with kind `multiple` when the company exists; WhatsApp default and no trigger without a company.
- [x] M010 Verify: targeted suites green; full `vitest run` green; `tsc --noEmit` clean; `eslint .` clean.
- [x] M011 Document: User Story 6 and FR-023–FR-032 in spec.md, `contracts/bff.md` §4.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none.
- **Foundational (Phase 2)**: needs Setup. Blocks every story.
- **US1 (Phase 3)**: needs Foundational. MVP.
- **US2 (Phase 4)**: needs US1's `visit-form.tsx` and `visit-field.tsx` (T048, T057).
- **US3 (Phase 5)**: needs US1 (form + trigger) and US2 for the "companions kept" assertions.
- **US4 (Phase 6)**: needs US1's `visits-trigger.tsx` (T059); otherwise independent of US2/US3.
- **US5 (Phase 7)**: needs US1 (dialog frame, chips, detail, trigger button) and US2 (`companion-block.tsx`).
- **Polish (Phase 8)**: after all stories.

### Within each phase

- Test tasks first, run red, then the matching implementation task makes them green.
- Guards/schema/view libs → service interface → mock/live → selector → server orchestration → routes/action.
- Hooks + pure state mapping → presentational components → container (`visit-form`) → dialog frame → root (`visits-trigger`) → page mount.

### Parallel Opportunities

- Phase 1: T003, T004, T005.
- Phase 2 tests: T006–T014, T016–T018 in parallel; T015 after T004. Implementation: T019–T023, T025, T027, T029 in parallel; T026 after T025; T028 after T026/T027; T030 after T028–T029; T031/T032 after T030 (in parallel); T033 after T030.
- US1 tests T034–T042 in parallel; implementation T046–T049, T051–T053 in parallel.
- US2 tests T062, T063 in parallel.
- US4 (T073–T077) can run in parallel with US2/US3 once T059 exists.
- US5 tests T078–T081 in parallel.

---

## Parallel Example: User Story 1

```bash
# Tests (red) together:
T034 use-my-visit.test.tsx   T035 use-visit-availability.test.tsx   T036 dialog-state.test.ts
T037 use-schedule-visit.test.tsx   T038 time-slot-chips.test.tsx   T039 date-time-fields.test.tsx
T040 visit-detail.test.tsx   T041 summary tests   T042 visits-trigger-button.test.tsx

# Then pure logic and presentational pieces together:
T046 lib/summary.ts   T047 lib/dialog-state.ts   T048 visit-field.tsx   T049 time-slot-chips.tsx
T051 visit-summary-line.tsx   T052 visit-detail.tsx   T053 visits-trigger-button.tsx
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1 + Phase 2 (server boundary and mock fully tested).
2. Phase 3 (US1) → validate quickstart Q2–Q5 in mock mode. Stop and demo.

### Incremental Delivery

1. US2 (the owner's improvement, also P1) → Q6–Q8.
2. US3 → Q9–Q12. US4 → Q1, Q14.
3. US5 (owner's top UI/UX priority) → Q15 + E2E viewports and axe.
4. Polish: coverage, lint, full suite, quickstart walk, change log.

### Mock removal (later, not in this feature)

Delete `features/auction-visits/service/mock/`, the mock branch in `select-visits-service.ts`, the mock tests (T011, T012), the env row and the constitution exception. No UI task is affected (SC-006).

---

## Notes

- [P] = different files, no dependency on an incomplete task.
- Never commit as part of these tasks unless the owner asks; record changes in the spec Change log first (project convention).
- UI copy only from `features/auction-visits/constants.ts`.
- 016 files under `features/auctions/components/sealed/` and `features/auctions/hooks/use-visit-info.ts` are read-only references; `components/ui/dialog.tsx` is reused as is (no edits).
- `features/auctions/components/detail/auction-detail-shell.tsx` is not edited by this feature (the earlier sticky-column scroll task was removed on 2026-11-27).
