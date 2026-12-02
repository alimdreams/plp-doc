# Contract: dialog behavior checks (regression lock, FR-003, FR-013, SC-003)

Every dialog in research R8 (D-table) gets one Vitest + React Testing Library test file that pins its
Angular contract. Tests render the real component (Base UI `Dialog` / `AlertDialog` over jsdom); no HTTP
client, `fetch` or server data layer is mocked (constitution VII, IV). Where a dialog's content comes from
a server read, the test passes the already-shaped props the parent would pass (as existing dialog tests
do, e.g. `features/recharge-balance/__tests__/confirm-dialog.test.tsx`).

## Per-dialog assertions

| # | Assertion | How |
| --- | --- | --- |
| B1 | Title copy verbatim (Spanish, from Angular template file:line) | `getByRole("dialog"\|"alertdialog", { name })` |
| B2 | Body copy verbatim (static parts only) | `getByText` with exact string |
| B3 | Buttons: labels verbatim and DOM order equal to Angular | `getAllByRole("button")` names in order |
| B4 | `disableClose: true` in Angular → Escape and outside press keep it open | `user.keyboard("{Escape}")`; `user.click(backdrop)`; `onOpenChange` not called with `false` |
| B5 | `disableClose` absent/false → Escape and outside press close it | same, expects close |
| B6 | Close (×) button present iff Angular template has one; accessible name in Spanish | `queryByRole("button", { name: "Cerrar" })` |
| B7 | Action closes as Angular does (accept, cancel, timeout) and calls the continuation | fake timers only for the dialog's own timeout (`vi.useFakeTimers`), never for HTTP |
| B8 | Width: popup carries the width/max-width equivalent to Angular config | inline style or class token asserted (jsdom does no layout; pixel width is checked by the capture) |
| B9 | Backdrop variant equals Angular `backdropClass` (blur vs default scrim) | `data-slot`/class or style on the backdrop |
| B10 | Focus: first focus target and focus return (approved accessibility deviation if it differs) | `toHaveFocus()` |

A test is written **before** the fix (TDD, constitution VII): it fails on the current code for the
finding it locks, then passes. Assertions that already pass are still added so the dialog cannot drift.

## Shared primitive checks

`components/ui/dialog.tsx` and `features/auctions/components/dialogs/alert-dialog.tsx` get their own tests
for any project prop added or changed (`dismissible`, `backdrop`, `overlayClassName`, width), so feature
dialogs rely on a tested switch instead of re-implementing dismiss rules.

## Visual checks: which become regression tests

| Check | Kind | Runs |
| --- | --- | --- |
| Dismiss rules, copy, button order, presence of ×, backdrop variant, width token | Vitest (B1–B10) | always (`npm test`) |
| Presence/absence of elements per width (mobile menu, hidden columns, stacked layouts) | Vitest with `useMediaQuery`-driven branches where the component switches in JS; otherwise the capture | always / opt-in |
| 375 px no horizontal scroll (SC-004) | Opt-in parity spec asserts `scrollWidth <= innerWidth` on every route capture | opt-in |
| Pixel parity ≤1% | Opt-in parity suite (contract capture-harness); re-runnable on demand, not in CI | opt-in |

Pixel baselines are **not** committed as `toHaveScreenshot` snapshots: QA data changes, so a Next-only
baseline would rot; the Angular capture taken in the same run is the baseline (research R1).
