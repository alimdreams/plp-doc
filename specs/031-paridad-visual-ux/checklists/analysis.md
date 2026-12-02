# Specification Analysis Report — 031-paridad-visual-ux

Run: 2026-11-03 · `/speckit-analyze` over spec.md, plan.md, tasks.md (T001–T153), research.md (R1–R10), data-model.md, contracts/{capture-harness,dialog-behavior,parity-record}.md, quickstart.md and specs/_source-maps/ui-parity.md, against constitution v2.1.0. No `.specify/extensions.yml`, so no hooks.

Owner decisions taken as given (not findings): spec Clarifications (2026-11-03); spec Assumptions (register allowed on QA with generated data, opt-in per run); owner default decision of 2026-11-03 that typing (`fill`) without submitting is allowed in any scenario, while network writes stay blocked by the fail-closed guards.

## Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | HIGH | data-model.md:100; research.md:158; tasks T032 | Calibration escalate rule says self-noise > 0.005; R6 and T032 use ≤ 0.001 | Align to R6: escalate when self-noise > 0.001 or cross ratio > 0.01 |
| I2 | Inconsistency | HIGH | contracts/capture-harness.md:12; tasks T005; package.json `start`=`next start` | webServer `npm run build && npm run start` binds :3000, not :3100 | `npm run build && npx next start -p 3100`; drop the T005 note |
| I3 | Inconsistency | HIGH | data-model.md:34; tasks T010, T075, T078, T089, T107, T128 | `fill` only allowed in submit scenarios; D18, filled inputs and search results pushed to component renders, against the owner decision | `fill` allowed anywhere; capture D18, filled inputs and search results live |
| I4 | Inconsistency | HIGH | quickstart §2 terminal 2, §3; tasks Conventions; T006 | settings.ts requires `NEXT_PUBLIC_API_URL` in the runner env, but the run commands don't export it, so every run refuses to start | Export it in the runner commands; contract says it is checked in the runner env |
| I5 | Inconsistency | MEDIUM | plan.md:156 (O3); quickstart.md:43-45 | Registration shown as undecided/off; spec Assumptions and R5 record it as decided | Record it as decided: allowed on QA, opt-in per run via `PARITY_ALLOW_SUBMIT` |
| I6 | Inconsistency | MEDIUM | plan.md:46,50; research.md:191 | "34 live dialogs" does not match ui-parity.md: 35 entries (D01–D36 without D14: 33 Next dialogs, D35 toast, D36 not migrated) + 3 overlays = 38 | Use the ui-parity count |
| I7 | Inconsistency | MEDIUM | plan.md:122,127; tasks T075, T137–T140 | Plan S1 lists owner sessions for room dialogs D20–D30; tasks capture them in S6 | S1: Vitest locks D01–D34, captures D01–D19 + D31–D34; S6: D20–D30, D37, D38 captures |
| I8 | Underspecification | MEDIUM | capture-harness "Outputs"; research R4; tasks T130 | "Masked copy" of private captures promised; no field or task defines it | Add `privateMasks`; T010 validates it; T019 writes the masked copy |
| I9 | Inconsistency | MEDIUM | data-model.md:50; research R7; tasks T016, T019 | Capture paths ignore the private directory; R7 retention is in no task | data-model paths cover both; T019 applies R7 |
| I10 | Coverage gap | MEDIUM | spec SC-004; tasks T138 | Rooms spec has no 375 px horizontal-scroll assertion | Add it to T138 |
| I11 | Underspecification | MEDIUM | tasks T105; capture-harness env table | `PARITY_REGISTER_EMAIL_DOMAIN` is not in the contract | Add it (optional, default example.com) |
| I12 | Underspecification | MEDIUM | tasks T012–T013; capture-harness Guards 2–3 | With typing allowed everywhere, read-only non-GET calls (e.g. search) would be aborted and fail scenarios | Read-only allowlist with a source `file:line` per entry; everything else stays aborted |
| L1 | Inconsistency | LOW | tasks T005 | The `:3000` note goes stale after I2 | Remove it |
| L2 | Ambiguity | LOW | quickstart §2, §3 | `<angular-qa-origin>` placeholder although the URL is confirmed | Use https://qa.pasalaposta.com |
| L3 | Inconsistency | LOW | spec SC-001 vs edge case; T147 | SC-001 wants four-width captures; component renders cover unreachable states (edge case + T147) | No change |
| L4 | Coverage | LOW | tasks T088 | C-mobile-menu only at 375/768 vs FR-002 four widths | Record 1440/1024 as N/A in parity/shared.md |
| L5 | Task state | LOW | tasks T023 | T023 is this alignment | Mark [X] |

## Coverage Summary

FR-001 T022, T074–T075, T088–T089, T107–T108, T118, T128, T137, T147 · FR-002 T006, T077, T091, T111, T121, T130, T139 · FR-003 T037–T071, T079–T084 · FR-004 T088–T103 · FR-005 T107–T145 · FR-006 T043, B1–B3, T113 · FR-007 T079, T092, T113, T123, T131, T141 · FR-008 T084, T103, T116, T126, T134, T144, T148 · FR-009 T072, T123, T141 · FR-010 T072–T073, T115 · FR-011 T012–T013, T019, T029, T150 · FR-012 T021, T146–T149 · FR-013 all RED tasks · FR-014 T008–T009, T018–T019, T028 · FR-015 T084, T113, T148 · FR-016 tasks Organization, C01–C14 · SC-001 T147 · SC-002 T148 · SC-003 T037–T071 · SC-004 T110, T120, T129, T138 · SC-005 T148 · SC-006 T152 · SC-007 T151.

**Constitution alignment:** no issues. IV (no HTTP mocks; only the reCAPTCHA widget is stubbed), V, VI, VII, VIII and the env-var table (`PARITY_*` are test-only) all hold.
**Unmapped tasks:** only setup and checkpoint tasks (T001–T005, T020, T036, T087, T104, T117, T127, T135, T145).
**Metrics:** 23 requirements · 153 tasks · 100% coverage · 1 ambiguity · 0 duplications · 0 CRITICAL (4 HIGH, 8 MEDIUM, 5 LOW).

## Next Actions

There are no CRITICAL issues. The HIGH and MEDIUM items are fixed by the T023 remediation below. Owner items still open: T024 (blocks T030), T025, T026, T073, T136.

## Remediation applied (2026-11-03, T023)

I1 → data-model, research R6 · I2/L1 → capture-harness, tasks T005 · I3 → data-model, tasks T010/T075/T078/T088/T089/T107/T128, conventions · I4/L2 → quickstart §2/§3, tasks conventions, capture-harness env · I5 → plan O3, quickstart §1.3, capture-harness env · I6 → plan Summary/Performance Goals/Scale, research R8 · I7 → plan S1/S6 · I8 → data-model `privateMasks`, capture-harness Outputs, tasks T010/T019 · I9 → data-model CapturePair, tasks T019 · I10 → tasks T138 · I11 → capture-harness env · I12 → capture-harness Guard 2, tasks T013 · L5 → T023 [X]. L3/L4: no change. Spec untouched.
