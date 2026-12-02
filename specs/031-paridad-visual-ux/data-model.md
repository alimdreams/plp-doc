# Data Model: Visual and UX parity with the Angular app

This feature adds no business data. Its entities are the review's own records: what is compared, how,
and what was found. They live as Markdown and JSON files under `specs/031-paridad-visual-ux/` and as
TypeScript types of the capture harness under `e2e/parity/` (contract:
[contracts/capture-harness.md](./contracts/capture-harness.md)). Record layout:
[contracts/parity-record.md](./contracts/parity-record.md).

## ParityItem

A route, dialog or shared component under review (spec Key Entities).

| Field | Type | Rule |
| --- | --- | --- |
| `id` | string | Stable: `R-<slug>` (route), `D<nn>` (dialog, as in research R8), `C-<slug>` (shared component). Unique across the record. |
| `kind` | `route` \| `dialog` \| `component` | |
| `area` | `dialogs` \| `shared` \| `public` \| `standalone` \| `admin` \| `rooms` | One slice per area (FR-016, plan "Slices"). |
| `angularSource` | `file:line[]` | At least one; path relative to the Angular repo root (`src/app/...`). FR-007. |
| `nextSource` | `file:line[]` | At least one; repo-relative. |
| `routes` | string[] | Routes where the item appears (a dialog shared by several routes lists all; edge case "fixed once, re-checked everywhere"). |
| `scenarios` | `CaptureScenario.id[]` | At least one per width in `WIDTHS` unless `componentRender` (below) applies. |
| `componentRender` | boolean | `true` when the state cannot be reached live on QA (edge case "needs a session, balance or live auction") — i.e. it needs a network write, a server error or a data state QA does not have. States reachable by typing without submitting (filled inputs, search results, validation errors, a confirmation dialog opened before any write) are captured live, not component-rendered. When `true`, the Angular template + SCSS is the reference and the Vitest test is the evidence. |
| `findings` | `Finding[]` | May be empty only when every pair matches. |

## CaptureScenario

One reproducible state of a ParityItem, captured identically in both apps.

| Field | Type | Rule |
| --- | --- | --- |
| `id` | string | `<itemId>.<state>`, e.g. `D03.open`, `R-contacto.error`. |
| `path` | `{ angular: string; next: string }` | Same route in both apps; differs only where the route was renamed (source map). |
| `auth` | `guest` \| `owner` | `owner` requires both storageState files (research R4). |
| `steps` | `Step[]` | Declarative only: `goto`, `click`, `fill`, `press`, `waitFor`, `hover`, `focus`, `scroll`. No free code. `fill` (typing) is allowed in **any** scenario (owner decision 2026-11-03): search boxes, filled inputs, validation errors, a form button that only opens a confirmation dialog (D18). `click` never targets a control whose purpose is a forbidden write (bid, pay, recharge, reserve, favorite, comment, logout, the accept of a confirmation) unless the scenario's `submit` kind is allowed. Whatever a step triggers, network writes are aborted by the fail-closed guards (contract "Guards") and fail the test. |
| `submit` | `SubmitKind` \| `null` | Non-null only for the allowlisted form flows (research R5) — the only scenarios that may send a form to the QA API; every other scenario may type but sends no write. |
| `masks` | `{ angular: string[]; next: string[] }` | CSS selectors, one entry per volatile region in each app; each listed in the record (FR-014). |
| `widths` | subset of `[1440, 1024, 768, 375]` | Default all four (FR-002). |
| `fullPage` | boolean | `true` for pages, `false` for dialogs/components (clip to the element). |
| `clip` | `{ angular: string; next: string }` \| `null` | Element selector to clip to (dialog panel, header, footer…). |
| `freezeClock` | boolean | `true` → `page.clock.setFixedTime` with the same instant in both apps (countdowns/dates rendered instead of masked). |
| `private` | boolean | `true` when the capture shows personal data; PNGs stay in the git-ignored `e2e/.parity-private/` (contract "Outputs"). |
| `privateMasks` | `{ angular: string[]; next: string[] }` \| `null` | Required (non-empty in both apps) when `private`; `null` otherwise. Selectors of the personal-data regions (name, DNI, email, balance). Used only for the committed masked copy (contract "Outputs"), never for the comparison. |

## CapturePair

The result of one scenario at one width.

| Field | Type | Rule |
| --- | --- | --- |
| `scenarioId`, `width` | | Key. |
| `angularPng`, `nextPng`, `diffPng` | path \| null | Under `specs/031-paridad-visual-ux/parity/captures/<area>/`, or under the git-ignored `e2e/.parity-private/<area>/` when the scenario is `private` (plus a committed masked copy, contract "Outputs"). `null` when not retained: research R7 keeps full-page PNGs only for pairs that differ or are fixed (matching full-page pairs keep metrics only). |
| `sizeMismatch` | `{ angular: [w,h]; next: [w,h] }` \| `null` | Different heights are a finding by themselves (layout); compared on the common top area and reported. |
| `diffPixels` | integer | pixelmatch count after masking. |
| `diffRatio` | number | `diffPixels / (w*h)` of the common area, 4 decimals. |
| `verdict` | `match` \| `differs` | `match` iff `diffRatio <= 0.01` (FR-014) and `sizeMismatch` is null. |
| `capturedAt`, `angularCommitNote`, `nextCommit` | string | Provenance; `nextCommit` is `git rev-parse --short HEAD`. |

## Finding

| Field | Type | Rule |
| --- | --- | --- |
| `id` | string | `<itemId>-F<n>`. |
| `class` | `visual` \| `behavior` \| `copy` \| `responsive` | Exactly one (FR-007). |
| `description` | string | What differs, with Angular copy quoted verbatim in Spanish. |
| `evidence` | `{ angular: file:line; pairs: CapturePair key[] }` | Angular location mandatory. |
| `status` | `open` \| `fixed` \| `approved-deviation` \| `raised-to-owner` | See transitions. |
| `fix` | `{ commitScope: string; check: test file path }` \| null | Required when `status = fixed` (FR-013). |
| `deviation` | `ApprovedDeviation` \| null | Required when `status = approved-deviation`. |
| `measuredRatio` | number \| null | Required for a deviation that keeps a pair above 1% (FR-015). |

### State transitions

```text
open ──fix + automated check green + pair re-captured ≤1%──▶ fixed
open ──matches an ApprovedDeviation basis─────────────────▶ approved-deviation
open ──business-behavior gap (FR-010)─────────────────────▶ raised-to-owner ──owner decides──▶ fixed | approved-deviation
```

`open` is not a terminal state: the slice cannot close with an `open` finding (FR-008, SC-002).
`raised-to-owner` is terminal for the slice only if the owner's answer is pending at sign-off and is listed
in the plan's owner actions.

## ApprovedDeviation

| Field | Type | Rule |
| --- | --- | --- |
| `basis` | `accessibility` \| `earlier-spec` \| `angular-breakage` \| `standalone-layout` \| `owner-decision` | FR-009, FR-015, spec edge cases. |
| `reference` | string | `specs/0NN-*/spec.md#…` or `file:line`, or the owner decision date. Never empty (US4 scenario 2). |
| `note` | string | One line. |

## CalibrationResult

Measured once before the slices start (research R6); stored in `parity/calibration.md`.

| Field | Type | Rule |
| --- | --- | --- |
| `route`, `width` | | 2–3 routes × 4 widths. |
| `selfNoiseAngular` | number | Ratio between two consecutive Angular captures of the same state. |
| `selfNoiseNext` | number | Same for Next. |
| `crossRatio` | number | Angular vs Next. |
| `decision` | `threshold-ok` \| `escalate` | `threshold-ok` when both self-noise ratios ≤ 0.001 and the cross ratio ≤ 0.01; `escalate` when either self-noise > 0.001 or the cross ratio > 0.01 (research R6 pass rule and escalation; tasks T032). |
