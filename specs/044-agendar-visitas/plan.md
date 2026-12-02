# Implementation Plan: Schedule an Auction Visit

> **Changed 2026-11-30** (owner): the mock and `VISITS_API_MODE` described below were removed (constitution 2.3.0). Only the live client remains (`docs/api-visitas-subastas 2.md`). The rest of this plan is kept as history.

**Branch**: `044-agendar-visitas` (spec folder only; work stays on `main`) | **Date**: 2026-11-27 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/044-agendar-visitas/spec.md`; owner API contract [`reference/visits-api.md`](./reference/visits-api.md).

## Summary

On the online auction detail (`/subastas/{uid}`), replace the header's WhatsApp "Reservar visita" link with an "Agenda tu visita" button that opens a visits dialog. Logged-in visitors pick a free date and a time chip, optionally add up to two companions, and book. The dialog then shows the booked visit's detail, including the exact location, and the button reads "Visita: {fecha} · {hora}". Guests get a log-in prompt that returns them to `/subastas/{uid}#visitas`, which reopens the dialog. Nothing is added to the sticky right column (owner decision 2026-11-27).

Technical approach:

1. **New feature `features/auction-visits/`** with a client island `VisitsTrigger` (button + dialog), passed by `AuctionDetailPage` through the existing `bookVisitSlot` of `AuctionDetailShell`/`DetailHeader`, only when the auction has a company. The ISR page HTML contains only the button with its default label, never visit data (FR-019).
2. **Server boundary**: `GET /api/auctions/online/[uid]/scheduled-visit` (API 1, on mount, labels the button), `GET /api/auctions/online/[uid]/visit-availability` (API 2 + own document, when the dialog opens with no visit) and a `scheduleVisit` Server Action (API 3). All read the httpOnly session, derive `subastaId`/`companyId` from the cached auction detail, and never expose the token or ids (FR-018).
3. **One `VisitsService` interface** with a live contract client (default) and a temporary in-memory mock selected only by server-only `VISITS_API_MODE=mock` (constitution 2.2.0 exception). The mock implements every contract behavior; deleting it touches no UI (FR-016, FR-017, SC-006).
4. **UI/UX** (US5, owner's priority): header pill trigger with a stable position; centered dialog on `@/components/ui/dialog` (bottom sheet < 768 px) with fixed header, scrolling `@container` body and sticky footer; date select + time chips (native radio group); compact companion sub-cards whose type/number share a row when the body is ≥ 328 px; two-column detail grid ≥ 480 px; `#visitas` deep link; Motion from `@shared/animations`; explicit accessibility rules. Details in [research.md](./research.md) R11/R16 and [contracts/visits-dialog-ui.md](./contracts/visits-dialog-ui.md).

## Technical Context

**Language/Version**: TypeScript 5 (`strict`), React 19.2.8, Next.js 16.3.6 App Router.

**Primary Dependencies**: `@tanstack/react-query` 5 (visit and availability reads), `react-hook-form` 7.88 + `zod` 4 + `@hookform/resolvers` 5 (form), `motion` 14 via `@shared/animations` (`m.*`, `LazyMotion` strict, `domAnimation`), `@/components/ui/dialog`, `@/components/ui/select` (base-ui) and `@/components/ui/skeleton`, `lucide-react` icons. No new dependencies.

**Storage**: None in the browser. Session in the existing httpOnly cookies (`@core/auth/session`). Mock bookings in server memory (`globalThis`), mock mode only.

**Testing**: Vitest + React Testing Library (jsdom) for units/components/route/action; Playwright + `@axe-core/playwright` for E2E and accessibility. Strict TDD (tests first, red).

**Target Platform**: Web; viewports 375 / 768 / 1440 px validated.

**Project Type**: Web application (single Next.js app).

**Performance Goals**: One small request on page load (`scheduled-visit`) for logged-in visitors only; availability and profile read in parallel and only when the dialog opens with no visit; the auction lookup is a Data Cache hit. The trigger is in the server HTML, so the stats row has no layout shift (SC-004).

**Constraints**:
- `@` alias imports only, including `vi.mock` paths (Principle VIII).
- Session token never reaches the browser; every visit request runs on the server (Principle V, FR-018).
- `VISITS_API_MODE` server-only, default `live`; mock isolated under `service/mock/` (Principle IV exception).
- Explicit state unions, no loose boolean flags for data states (Principle IV).
- No `"use cache"` on visit data; route `force-dynamic` + `private, no-store` (Principle VI).
- 016 sealed reservation, sealed and multiple pages unchanged; right column and `auction-detail-shell.tsx` unchanged (FR-001, FR-020). (Superseded 2026-11-27: multiple auctions now reuse this feature — spec User Story 6.)
- Spanish UI copy as in the spec; artifacts in English.

**Scale/Scope**: 1 new feature folder (~15 components, 4 hooks, 1 schema, 1 service interface + 2 implementations, server orchestration, 1 action), 2 new Route Handlers, 1 small edit outside the feature (`auction-detail-page.tsx` passes `bookVisitSlot`; JSDoc touch in `detail-header.tsx`), 1 re-export in `features/profile/server.ts`, 1 E2E spec.

## Constitution Check

*GATE: checked before Phase 0 and re-checked after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Fixed stack | RHF + Zod, TanStack Query, shadcn/base-ui select, Tailwind, Motion (already adopted in 042); no new libraries | ✅ |
| II. Feature structure | New `features/auction-visits/` with `index.ts` (client-safe entry) and `server.ts` (server-only entry for `app/`), the same two-entry precedent as `features/auctions`; kebab-case files, `use*` hooks | ✅ (two entries, as existing precedent) |
| III. Server by default | Page stays a Server Component; `"use client"` only on the trigger island and its interactive children | ✅ |
| IV. Explicit states / typed client / no silent 403 / no mocks | `MyVisitState`, `AvailabilityState`, `VisitDialogState`, `SubmitState` unions; `httpClient` for live; 401/403 → `clearSession()`; mock allowed **only** by the 2.2.0 exception, isolated in `service/mock/`, selected by server-only `VISITS_API_MODE` (default `live`), no simulated data outside this feature | ✅ (exception applies) |
| V. Auth in httpOnly cookies | Token read on the server only; Route Handlers + Server Action revalidate the session on every call; guest prompt via `loginHref` | ✅ |
| VI. Next 16 mechanics | `await params`; no `"use cache"` on per-user data; route `force-dynamic`; Next docs read (server actions, route handlers, cookies) | ✅ |
| VII. Testing | Strict TDD; unit tests for schema, guards, mock, live client, server orchestration, routes, action, hooks, dialog-state mapping, components; Playwright E2E + axe; ≥ 80 % coverage | ✅ |
| VIII. Aliases + zero warnings | All imports `@…`; `pnpm lint` zero warnings | ✅ |
| IX. SEO | No new public route; `/subastas/{uid}` metadata and description/ficha content unchanged (tabs rejected, research R16) | ✅ |
| Env table | `VISITS_API_MODE` row already present (2.2.0); no `.env.example` exists in the repo (research R14) | ✅ |

**Post-design re-check**: unchanged, all ✅. The design adds no exception beyond the one the constitution already grants.

## Project Structure

### Documentation (this feature)

```text
specs/044-agendar-visitas/
├── spec.md
├── reference/visits-api.md     # owner contract
├── plan.md                     # this file
├── research.md                 # R1–R16 decisions (R11 = UI/UX layout, R16 = placement alternatives)
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── visits-service.md       # VisitsService interface, live client, mock behavior matrix
│   ├── bff.md                  # Route Handlers + Server Action
│   └── visits-dialog-ui.md     # trigger, dialog states, form rules, copy, a11y, test ids
├── checklists/requirements.md
└── tasks.md                    # /speckit-tasks output
```

### Source Code (repository root)

```text
app/api/auctions/online/[uid]/scheduled-visit/
├── route.ts                                  # GET → loadMyVisit(uid)
└── __tests__/route.test.ts
app/api/auctions/online/[uid]/visit-availability/
├── route.ts                                  # GET → loadVisitAvailability(uid)
└── __tests__/route.test.ts

features/auction-visits/
├── index.ts                                  # client-safe entry: VisitsTrigger, public types
├── server.ts                                 # server-only entry: loadMyVisit, loadVisitAvailability, scheduleVisitFor, fetchOwnDocument
├── actions.ts                                # "use server": scheduleVisit(uid, input)
├── constants.ts                              # VISITS_COPY (Spanish), limits, query keys, hash, mode values
├── types.ts                                  # contract types + views + unions (data-model)
├── lib/
│   ├── contract-guards.ts                    # isScheduledVisit, isAvailability, isVisitApiError
│   ├── visit-request-schema.ts               # zod schema factory (client + action)
│   ├── field-errors.ts                       # details[] / zod issues → VisitFieldError[]
│   ├── visit-view.ts                         # ScheduledVisit → VisitDetailView (https-only maps URL)
│   ├── own-document.ts                       # profile → OwnDocument
│   ├── dialog-state.ts                       # toDialogState, toTriggerView (pure)
│   └── summary.ts                            # summary line text
├── service/
│   ├── visits-service.ts                     # interface + VisitsResult
│   ├── live-visits-service.ts                # real contract client
│   ├── select-visits-service.ts              # VISITS_API_MODE switch
│   └── mock/                                 # TEMPORARY (constitution 2.2.0) — delete with the exception
│       ├── mock-visits-service.ts
│       ├── mock-store.ts
│       └── mock-calendar.ts
├── hooks/
│   ├── use-my-visit.ts                       # session + query → MyVisitState (on mount)
│   ├── use-visit-availability.ts             # query → AvailabilityState (dialog open, no visit)
│   ├── use-schedule-visit.ts                 # action wrapper → SubmitState
│   └── use-visit-hash.ts                     # #visitas open / replaceState on close
├── components/
│   ├── visits-trigger.tsx                    # root island: button + dialog
│   ├── visits-trigger-button.tsx
│   ├── visits-dialog.tsx                     # Dialog frame: header, @container body, sticky footer
│   ├── visits-dialog-skeleton.tsx
│   ├── visits-guest.tsx
│   ├── visits-message.tsx
│   ├── visit-form.tsx
│   ├── date-time-fields.tsx
│   ├── time-slot-chips.tsx
│   ├── companions-fieldset.tsx
│   ├── companion-block.tsx
│   ├── visit-summary-line.tsx
│   ├── visit-detail.tsx
│   └── visit-field.tsx                       # VisitField, VisitSelect
└── __tests__/                                # colocated Vitest suites (one per module above)

features/auctions/components/detail/auction-detail-page.tsx    # passes bookVisitSlot={<VisitsTrigger/>} (edit)
features/auctions/components/detail/detail-header.tsx          # JSDoc only: online passes the visits trigger (edit)
features/profile/server.ts                                     # re-export fetchProfile (edit)
e2e/agendar-visitas.spec.ts                                    # Playwright + axe
```

`features/auctions/components/detail/auction-detail-shell.tsx` is **not** edited (the sticky-column scroll planned earlier is dropped).

**Structure Decision**: A dedicated feature folder keeps the temporary mock and all visit logic out of `features/auctions` (already large) and makes the later mock removal a one-folder deletion. `features/auctions` only gains the one-prop mount. Server-only code is reached by `app/` through `@features/auction-visits/server`, never through `index.ts`.

## Key Design Decisions (details in research.md)

- **R1** `VisitsTrigger` passed as `bookVisitSlot` by `AuctionDetailPage` (replaces the WhatsApp link in the stats row), only with a company id; client island over ISR HTML; right column untouched.
- **R2** Reads via two Route Handlers (visit on mount; availability on dialog open), write via Server Action; precedent 016; Next docs say actions are for mutations and are serialized.
- **R3** `subastaId`/`companyId` derived server-side from `fetchAuctionDetail(uid)`; the client sends only `uid`.
- **R4–R6** `VisitsService` interface; live default; mock behind `VISITS_API_MODE=mock`, `globalThis` store, deterministic calendar with a pre-taken slot.
- **R7–R8** 401/403 clears the session; guest link uses `loginHref` (explicit `returnUrl`).
- **R9** Own document from the profile, mapped to `DNI|CE|PASSPORT`, best-effort.
- **R10** Compact feature-local fields; visits-specific CE rule (alphanumeric), not the shared digits-only rule.
- **R11** Trigger + dialog layout, component tree, container-query breakpoints (328 px companion row, 480 px detail grid), bottom sheet < 768 px, chips, `#visitas`, motion, accessibility.
- **R16** Rejected placements: right-column card (height), tabs (discoverability, SEO), side drawer (new component).

## Component Tree

```text
AuctionDetailPage (server)
└── AuctionDetailShell (server, unchanged)
    ├── DetailHeader
    │   ├── LiveStats (statsSlot, unchanged)
    │   └── bookVisitSlot → VisitsTrigger (client island, uid)          [only with company id; else WhatsApp link]
    │       ├── VisitsTriggerButton (default | scheduled)
    │       └── VisitsDialog (Dialog, centered | bottom sheet)
    │           ├── header: DialogTitle · DialogClose
    │           ├── body (@container, scroll)
    │           │   ├── VisitsDialogSkeleton       [loading]
    │           │   ├── VisitsGuest                [guest]
    │           │   ├── VisitsMessage              [empty | unavailable | error]
    │           │   ├── VisitForm                  [form]
    │           │   │   ├── DateTimeFields (VisitSelect, TimeSlotChips)
    │           │   │   └── CompanionsFieldset → CompanionBlock ×0..2
    │           │   └── VisitDetail                [scheduled]
    │           └── footer (sticky): VisitSummaryLine + submit | Cerrar | log-in link | Reintentar
    └── rightCard → OnlineCard (unchanged)
```

Data flow: `VisitsTrigger` → `useMyVisit(uid)` (`GET …/scheduled-visit` → `loadMyVisit`) and, when open with no visit, `useVisitAvailability(uid)` (`GET …/visit-availability` → `loadVisitAvailability`) → `toDialogState` / `toTriggerView`; `VisitForm` → `useScheduleVisit(uid)` → `scheduleVisit` action → `scheduleVisitFor` → `VisitsService`.

## Risks

| Risk | Mitigation |
|---|---|
| Live path prefix or `details[].field` format differ from assumptions | Isolated in `live-visits-service.ts` and `field-errors.ts`; both forms of field path accepted; open question to the owner |
| Long scheduled label on the trigger | Labels wrap inside the pill; below 768 px the header row stacks, so the button has the full width |
| Dialog taller than small viewports | Body scrolls; header and footer stay visible; `max-h` on desktop, `92dvh` bottom sheet on mobile |
| `#visitas` opened while the session is still unknown | The dialog opens on the loading body and resolves to guest / form / detail |
| Mock store split across module instances | `globalThis` singleton (research R5) |
| Extra `/profile/` call | Only when the dialog opens with no visit; parallel with availability; failure ignored |
| Labels from the service are long on narrow widths | Wrapping text, no fixed widths, tested at 375 px |

## Open Questions for the Owner

1. Final API path prefix and the `details[].field` format for companions (R6).
2. Proposed Spanish copy not fixed by the spec (intro, success banner, scheduled trigger label, validation messages) — [contracts/visits-dialog-ui.md](./contracts/visits-dialog-ui.md) §Copy.
3. Should a 201 always echo `companions`? The contract example omits them; the UI shows them only when present.
4. An online auction without a company id keeps the WhatsApp "Reservar visita" link (chosen to avoid a regression, since visits cannot be booked without it). Confirm, or hide the action entirely.
5. `SUBASTA_NOT_FOUND` after the button is already rendered: the dialog shows the "no availability" message rather than removing the button (no layout shift). Confirm.

Resolved (owner, 2026-11-27): closing the dialog keeps the draft until booking (spec FR-022).

## Complexity Tracking

No constitution violations. The mock is the exception the constitution already grants (2.2.0, Principle IV), scoped as required.
