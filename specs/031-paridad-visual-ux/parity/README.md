# Parity record — 031 visual and UX parity with Angular

Owner-facing record of the comparison between the Angular QA app and the Next app (spec US4, FR-012).
Format: [contracts/parity-record.md](../contracts/parity-record.md). Inventory:
[specs/_source-maps/ui-parity.md](../../_source-maps/ui-parity.md).

## How to read an area file

- Each item (`D<nn>`, `C-<slug>`, `R-<slug>`) has its Angular and Next `file:line`, routes and masks.
- The ratio table shows, per scenario and width, the share of pixels that differ (`0.42% ✓`).
  `✓` means at most 1% differs. `1.90% ✗→0.51% ✓` is a fixed pair: before and after the fix.
- The findings table lists every difference with its class (`visual`, `behavior`, `copy`, `responsive`),
  its status and the check file that locks it.

## Status legend

| Status | Meaning |
| --- | --- |
| `fixed` | The fix landed; its check file fails on the pre-fix code and passes now. |
| `approved-deviation (<basis>)` | Kept on purpose. The basis is `accessibility`, `earlier-spec`, `angular-breakage`, `standalone-layout` or `owner-decision`, with its reference. |
| `raised-to-owner` | Needs an owner decision; recorded with its evidence. |
| `open` | Not yet classified. Never present at slice close. |

## Area totals

| Area | File | Items | Pairs | Match | Fixed | Deviations | Raised | Open |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Calibration | [calibration.md](./calibration.md) | 3 routes | 12 | gate `threshold-ok` (12/12) | — | — | — | — |
| Dialogs | [dialogs.md](./dialogs.md) | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| Shared components | [shared.md](./shared.md) | 2 | 0 | 0 | 0 | 0 | 0 | 2 |
| Public pages | [public.md](./public.md) | 2 | 8 | 6 | 0 | 0 | 0 | 1 |
| Standalone pages | [standalone.md](./standalone.md) | 1 | 4 | 4 | 0 | 0 | 0 | 0 |
| Admin pages | [admin.md](./admin.md) | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Auction rooms | [rooms.md](./rooms.md) | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

## Captures

PNG triples and `metrics.json` live under [captures/](./captures/). Private captures (authenticated
screens with personal data) are never committed; only their metrics and masked copies are. Full-page
pairs that match keep their metrics only (research R7).

## Owner sign-off (SC-006)

- [ ] Routes: at least 10 routes opened side by side (Angular QA and the local build).
- [ ] Dialogs: every dialog in the inventory opened side by side.
- [ ] Each area file shows `0 open`.
- [ ] Owner records "signed off" or the new findings in the area files.

## Harness validation

Results of the opt-in suite checks (quickstart §2 Q1–Q5). Filled by T029.

| Check | Expected | Result |
| --- | --- | --- |
| Q1 — no `E2E_PARITY` | every parity test skipped | pass: 16 of 16 skipped |
| Q2 — production host as `PARITY_ANGULAR_URL` | run refuses to start | pass: load-time error, exit 1 |
| Q3 — `owner` scenario without state files | skipped, no login | pass: skipped (temporary spec, removed) |
| Q5 — `submit` kind not in `PARITY_ALLOW_SUBMIT` | skipped | pass: skipped (temporary spec, removed) |
