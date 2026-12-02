# Contract: parity record and UI source map

The owner-facing record (spec US4, FR-012) and the inventory (FR-001). Entities:
[data-model.md](../data-model.md).

## Locations

```text
specs/_source-maps/ui-parity.md                  # inventory: every route, dialog, shared component
specs/031-paridad-visual-ux/parity/
├── README.md                                    # how to read the record, status legend, totals per area
├── calibration.md                               # CalibrationResult table + decision (research R6)
├── dialogs.md                                   # one file per area (= one slice)
├── shared.md
├── public.md
├── standalone.md
├── admin.md
├── rooms.md
└── captures/<area>/                             # PNG triples + metrics.json (contract capture-harness)
```

## `specs/_source-maps/ui-parity.md`

Follows the existing source maps (`specs/_source-maps/*.md`). Sections:

1. **Routes** — one row per in-scope route: `id | route | Angular routing file:line | Angular component
   file | Next page file | Next feature component | porting spec | module source map`.
2. **Dialogs** — the D-table of research R8 (Angular open call file:line, config, Next component file:line,
   dismiss rules, width), kept current when a fix lands.
3. **Shared components** — `id | component | Angular ts/html/scss | Next file | states to capture`.
4. **Global styles** — fonts, palette, breakpoints, dialog/backdrop rules: Angular file:line ↔ Next
   file:line.
5. **Volatile regions** — selector per app and why it is masked.

Rules: every `file:line` is verified at writing time; Angular paths are relative to the Angular repo
root; existing module source maps are linked, not copied.

## `parity/<area>.md`

```markdown
# Parity — <Area>

Status: <n> items · <m> pairs · <x> match · <y> fixed · <z> deviations · <r> raised · 0 open
Captured: <date> · Next <short sha> · Angular QA <origin>

## <ParityItem id> — <name>

- Angular: `src/app/...:line` · Next: `features/...:line`
- Routes: `/...`
- Masks: angular `<selector>` (countdown) · next `<selector>` (countdown)

| Scenario | 1440 | 1024 | 768 | 375 |
| --- | --- | --- | --- | --- |
| D03.open | 0.42% ✓ | 0.38% ✓ | 1.90% ✗→0.51% ✓ | 0.60% ✓ |

| Finding | Class | Description | Angular evidence | Status | Fix / approval | Check |
| --- | --- | --- | --- | --- | --- | --- |
| D03-F1 | behavior | Escape closes; Angular `disableClose: true` | `…component.ts:88` | fixed | `fix(dialogs): …` | `features/…/__tests__/….test.tsx` |
| D03-F2 | responsive | 375 px overflow in Angular | `…scss:40` | approved-deviation (angular-breakage) | measured 1.9% | — |
```

Cells show the diff ratio and ✓/✗; a fixed pair shows `before→after`. Captures are linked from the
scenario id. Spanish UI copy is quoted verbatim in descriptions.

## Status legend

`fixed` · `approved-deviation (<basis>)` · `raised-to-owner` · `open` (never at slice close).
