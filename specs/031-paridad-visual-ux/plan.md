# Implementation Plan: Visual and UX parity with the Angular app

**Branch**: `031-paridad-visual-ux` | **Date**: 2026-11-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/031-paridad-visual-ux/spec.md`

## Summary

A review-and-fix pass over every ported route, dialog and shared component so the Next app looks and
behaves like the Angular app. No new pages or business behavior.

- **Inventory first**: [`specs/_source-maps/ui-parity.md`](../_source-maps/ui-parity.md) maps 39 routes,
  38 dialogs/overlays — 35 dialog entries D01–D36 without D14 (which belongs to the unported
  `/sustentabilidad`): 33 with a Next dialog, D35 a toast, D36 not migrated; plus 3 custom overlays
  D37–D39 (Angular open call + config ↔ Next component + dismiss rules + width) — and 22
  shared components, plus global styles and volatile regions, with `file:line` on both sides.
- **Capture harness** (opt-in, never CI): Playwright 1.63 captures the same scenario in Angular QA
  (`https://qa.pasalaposta.com`, confirmed by the owner 2026-11-03) and in the local **production build** (`next start`
  on :3100) wired to the QA API, at 1440/1024/768/375, DPR 1, fonts loaded, animations disabled, volatile
  regions masked. Authenticated screens use **storageState files the owner produces by logging in by
  hand**; the agent never types a password. Fail-closed guards abort any bid, payment, recharge, comment,
  favorite, reservation or logout; typing without submitting is allowed in any scenario (owner decision
  2026-11-03); forms are submitted only for owner-listed kinds, using QA's disabled captcha with a
  placeholder that comes from harness config only (research R5).
- **Comparison**: pixelmatch 7.2.0 on the PNG pair, match at ≤1% differing pixels after masks; a
  calibration on 3 routes measures noise first, with a documented escalation (research R6).
- **Record**: `parity/<area>.md` per slice + `calibration.md` + captures; every finding classed
  visual/behavior/copy/responsive and closed as fixed or approved deviation.
- **Fixes**: primitive-first (the `AlertDialog` defaults/layout and the `DialogOverlay` backdrop drive
  most dialog suspects, research R8), then per-component; every fix locked by a Vitest + RTL test written
  first ([contracts/dialog-behavior.md](./contracts/dialog-behavior.md)).

## Technical Context

- **Language/Version**: TypeScript 5 strict, React 19.2.8, Next.js 16.3.6 (App Router, Turbopack), Node
  v24.21. Next docs read: research "Sources read" (devIndicators, fonts).
- **Primary Dependencies**: existing — `@base-ui/react` (Dialog, AlertDialog), Tailwind v4, `sonner`,
  `next/font`. **New dev dependencies** (research R1): `pixelmatch@7.2.0`, `pngjs@7.0.0`,
  `@types/pngjs@6.0.5`, pinned exactly. No runtime dependency added.
- **Storage**: files only — Markdown/JSON/PNG under `specs/031-paridad-visual-ux/parity/`; private
  captures in git-ignored `e2e/.parity-private/`; owner storageState outside the repo.
- **Testing**: Vitest 5 + RTL (dialog/component locks; new `parity-harness` Vitest project for harness
  pure modules); Playwright 1.63 opt-in parity suite (`playwright.parity.config.ts`). No mocks of the HTTP
  client, `fetch` or server data layer; the only stub is Google's reCAPTCHA script in `submit` scenarios
  (research R5).
- **Target Platform**: desktop and mobile browsers; captures in bundled Chromium.
- **Project Type**: web application (Next.js frontend over an external REST/WS API).
- **Performance Goals**: N/A (review feature). Capture run per area should finish in minutes; full run
  ≈ 39 routes × 4 widths + (33 dialogs + 3 overlays) × 4 + components.
- **Constraints**: pair matches at ≤1% (FR-014); never production, never CI; no bids, payments,
  recharges, comments, favorites, reservations, logout (FR-011); approved deviations stay (FR-009); no
  business-behavior change (FR-010).
- **Scale/Scope**: 39 routes, 38 dialog items (33 Next dialogs + D35 toast + D36 not migrated + 3
  overlays D37–D39), 22 shared components, 4 widths.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.* Constitution v2.1.0.

| Principle | Status | Notes |
| --- | --- | --- |
| I. Fixed stack | ✅ | Fixes stay on Tailwind + Base UI dialogs + `sonner`. New deps are dev-only test tooling, not UI/state stack. |
| II. Feature structure | ✅ | Fixes live in the existing `features/*`, `shared/`, `components/ui`; harness in `e2e/parity/` (test code, like `e2e/support/`). kebab-case files. |
| III. Server Components default | ✅ | Visual fixes do not move `"use client"` boundaries; any new interactive piece goes in the leaf file. |
| IV. Typed HTTP client, no mocks | ✅ | No HTTP/fetch/server-data mocks; captures hit the real QA API; reCAPTCHA stub replaces a third-party browser widget only, real payload still sent to QA (research R5). |
| V. Auth in httpOnly cookies | ✅ | Owner storageState is a test artifact outside the repo; app auth untouched; harness never logs in or out. |
| VI. Next 16 mechanics | ✅ | Captures against `next build` + `next start` (devIndicators doc); no config change; no new CJS/global-script library in app code. |
| VII. Testing mandatory, TDD | ✅ | Every fix gets a failing test first (FR-013); harness pure modules unit-tested; coverage thresholds unchanged; parity suite is the E2E for this feature (opt-in, as 029/030 live specs). |
| VIII. `@` imports, zero warnings | ✅ | Harness imports app constants via `@features/*`/`@shared/*` (Playwright resolves `tsconfig` paths), not `../../`. `npm run lint` zero warnings per slice. |
| IX. SEO | ✅ | No route or metadata change; visual fixes must not drop existing metadata. |
| Env vars table | ✅ | `PARITY_*`/`E2E_PARITY` are test-only, like `E2E_LIVE_*` (029/030), not app env; no app env var added. |
| Decision Log | ✅ | #2 (sonner + dialogs) kept; D35 toast stays (013). |

**Result: PASS, no violations.** Post-design re-check (after data-model, contracts, quickstart): PASS —
the design adds no app dependency, no mock, no new app env var, and keeps fixes inside existing modules.

## Project Structure

### Documentation (this feature)

```text
specs/031-paridad-visual-ux/
├── plan.md                 # this file
├── research.md             # Phase 0 (R1–R10)
├── data-model.md           # Phase 1: ParityItem, CaptureScenario, CapturePair, Finding, ApprovedDeviation, CalibrationResult
├── quickstart.md           # Phase 1: owner setup, runs, per-slice close, sign-off
├── contracts/
│   ├── capture-harness.md  # harness files, env, capture settings, guards, outputs
│   ├── parity-record.md    # record + source-map format
│   └── dialog-behavior.md  # B1–B10 dialog checks, which visual checks become tests
├── parity/                 # created in slice 0 (README, calibration, <area>.md, captures/)
└── tasks.md                # /speckit-tasks (not created here)
specs/_source-maps/ui-parity.md   # inventory (initial version written by this plan)
```

### Source Code (repository root)

```text
playwright.config.ts                    # + testIgnore "**/parity/**"
playwright.parity.config.ts             # NEW: opt-in parity suite, next start :3100, workers 1
vitest.config.ts                        # + project "parity-harness" (e2e/parity/support/__tests__, node)
package.json                            # + devDependencies pixelmatch, pngjs, @types/pngjs (exact)
.gitignore                              # + e2e/.parity-private/
e2e/parity/
├── support/{settings,capture,compare,guards,recaptcha-stub}.ts
├── support/__tests__/*.test.ts
├── scenarios/{dialogs,shared,public,standalone,admin,rooms}.ts
├── calibration.parity.spec.ts
└── <area>.parity.spec.ts
components/ui/dialog.tsx                # S-3 backdrop default, S-4 "Cerrar"
features/auctions/components/dialogs/alert-dialog.tsx   # S-1 defaults, S-2 layout
features/**/components/**               # per-finding fixes (dialogs, cards, forms, pages)
shared/components/**                    # shared component fixes
features/layout/components/**           # header, footer, menus
app/globals.css, app/layout.tsx         # only if a global token/font finding requires it
```

**Structure Decision**: single Next.js app (existing layout). Fixes edit existing files in place; the only
new code is the opt-in harness under `e2e/parity/` and its config.

## Slices (one branch `031-paridad-visual-ux`, FR-016)

| # | Slice | Depends on | Content | Owner needed |
| --- | --- | --- | --- | --- |
| S0 | Harness + calibration + inventory | — | deps, configs, harness modules (TDD), guards, `parity/README.md`, calibration run on `/preguntas-frecuentes`, `/quienes-somos`, `/auth/login` + D01 capture; `ui-parity.md` verified | confirm Angular QA URL/branch; produce 2 storageState files; give captcha placeholder; list allowed submit kinds |
| S1 | Dialogs (P1, US1) | S0 | primitives first (S-1…S-6), then B1–B10 Vitest locks for every dialog D01–D34 (room dialogs D20–D30 included); captures at 4 widths of D01–D19 and D31–D34 (room dialog captures are in S6); D35/D36 recorded | owner session for D07, D09–D11, D15–D19, D31, D32, D34; raise D36 |
| S2 | Shared components (P1, US2) | S0 (S1 for dialog-based ones) | header/footer/menus, buttons, fields, select, checkbox, error line, cards, tables, tabs, pagination, toasts, tooltips, loaders, skeletons; fonts (Axiforma, Rubik source), breakpoints | owner session for signed-in header states |
| S3 | Public pages (US3) | S2 | 22 public route entries (`ui-parity.md` §1) at 4 widths; SC-004 at 375; form submit scenarios | allowed submit kinds |
| S4 | Standalone pages | S2 | auth pages, "gracias" pages, recharge result pages | reset link / addresses if success states wanted |
| S5 | Admin pages | S2 | 7 admin routes + checkout | owner session (required) |
| S6 | Auction rooms | S1, S2 | `/sala-subasta-multiple/{slug}`, `/en-vivo/{uid}` and their dialogs/overlays D20–D30, D37, D38: states reachable live; component-level renders for result/balance otherwise | owner session; a QA room/auction in the needed state |
| S7 | Record close + sign-off (US4) | S1–S6 | `parity/README.md` totals, `0 open` everywhere, full lint/test/coverage | owner side-by-side sign-off (SC-006) |

Each slice closes per [quickstart.md §4](./quickstart.md). Order rationale: primitives and shared
components repeat on every page, so pages are compared only after they settle (avoids re-capturing).

## Review-size forecast

S0 ≈ 600–800 lines (harness + tests + docs); S1 ≈ 600–900 (two primitives + ~25 call sites + tests);
S2–S6 vary by findings. Commit per slice-part as work units (tests with code); the record files are docs.

## Complexity Tracking

No constitution violations to justify.

## Risks and owner actions

| ID | Risk / action | Mitigation |
| --- | --- | --- |
| K1 | Angular QA may run a different commit than the local checkout (`feature/live` @ `9cffef03`) | Owner confirms QA branch (R3); the running QA app is the visual reference; source `file:line` re-checked when they disagree |
| K2 | Font rasterization noise > 1% | Calibration first, escalation R6; never silently raise the threshold |
| K3 | QA data differs between two captures taken seconds apart (lists, counters) | Capture Angular and Next back-to-back per pair; mask live data; same-data rule per pair |
| K4 | Owner sessions expire mid-run | `owner` scenarios skip, never log in; owner re-exports (quickstart §1) |
| K5 | Submissions create QA records (contact, complaint, want-to-sell) and registration would create an account | Only owner-listed kinds; `PARIDAD-031 QA` marker; `register` allowed on QA with generated test data (owner 2026-11-03), still opt-in per run |
| K6 | Room states (live, result, balance) not reachable on demand | Component-level renders with the same copy and sizes (spec edge case); live captures when a QA auction is available |
| K7 | Changing `AlertDialog`/`DialogOverlay` defaults touches many screens | Tests B1–B10 on every user first; D01 capture confirms target before the default changes; re-check every route using the dialog |
| K8 | D36 `ProfileRequiredModal` not migrated | Raised to owner as business gap (FR-010); not fixed here |
| O1 | Owner: URL `https://qa.pasalaposta.com` confirmed 2026-11-03; deployed branch still to confirm | before S0 calibration |
| O2 | Owner: produce `angular-qa-state.json` and `next-qa-state.json` | before S1 authenticated captures |
| O3 | Owner: provide `PARITY_CAPTCHA_PLACEHOLDER` and the allowed submit kinds per run. `register` is decided: allowed on QA with generated test data (`PARIDAD-031 QA`), opt-in per run via `PARITY_ALLOW_SUBMIT` (owner 2026-11-03) | before S3/S4 submit scenarios |
| O4 | Owner: sign-off on ≥10 routes and all dialogs | S7 |
