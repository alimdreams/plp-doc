---

description: "Task list for 041 Hide Subastas del día When Empty"

---

# Tasks: Hide "Subastas del día" When Empty

**Input**: Design documents from `specs/041-menu-subastas-del-dia/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/nav-menu.md, quickstart.md

**Tests**: Required (Strict TDD). The tests cover the pure filter, the emptiness check, both menus, the header and both layouts.

**Organization**: By user story. US1 (P1) hides the empty entry. US2 (P1) keeps the entry on a failed read. US3 (P2) keeps the layouts cached.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: parallelizable (different files, no dependency on an incomplete task)
- **[Story]**: US1–US3 from spec.md

Path aliases only (038), kebab-case files, English code and comments.

---

## Phase 1: Setup

- [x] T001 Read the layout components, their tests, `features/auctions/server.ts` and `fetchAuctionCollection`; map every consumer of `NavMenu`, `MobileMenu` and `SiteHeader` with `codegraph_explore`. Result: `SiteHeader` is the only renderer of both menus; both layouts render `SiteHeader`.

---

## Phase 2: Tests first (Strict TDD)

- [x] T002 [US1] Add `features/layout/__tests__/visible-nav-items.test.ts`: no hidden ids, a hidden entry removed, an emptied item dropped, items without a submenu kept, unknown ids ignored, input not mutated. Result: failed before the change (module missing).
- [x] T003 [US1] Add `features/auctions/__tests__/has-today-auctions.test.ts` for the three read outcomes and the `"today"` argument, with `server-only` and `@features/auctions/client` mocked. Result: failed before the change (module missing).
- [x] T004 [US1] In `features/layout/__tests__/nav-menu.test.tsx`, assert that with `hiddenSubmenuIds={["subastas-del-dia"]}` "Vehículos" opens without "Subastas del día" and with the other two, that without the prop all three show, and that "Subastas" is unchanged. Result: failed before the change.
- [x] T005 [US1] In `features/layout/__tests__/mobile-menu.test.tsx`, the same assertions on the mobile "Vehículos" submenu. Result: passes with the prop, fails before the change.
- [x] T006 [US1] In `features/layout/__tests__/site-header.test.tsx`, assert that the prop reaches the desktop nav. Result: failed before the change.
- [x] T007 [US1] In `app/__tests__/site-layouts.test.tsx`, mock `hasTodayAuctions` and assert that the public layout passes `["subastas-del-dia"]` when the collection is empty and `""` (no ids) when it has auctions. The admin layout test awaits the async layout. Result: failed before the change.

---

## Phase 3: Implementation

- [x] T008 [US1] Add `TODAY_AUCTIONS_SUBMENU_ID` to `features/layout/constants.ts` and use it for the submenu id. Result: done.
- [x] T009 [US1] Implement `visibleNavItems` in `features/layout/lib/visible-nav-items.ts`. Result: T002 passes.
- [x] T010 [US2] Implement `hasTodayAuctions` in `features/auctions/has-today-auctions.ts` and re-export it from `features/auctions/server.ts`. Only a successful empty read returns `false`. Result: T003 passes.
- [x] T011 [US1] Add the `hiddenSubmenuIds` prop to `NavMenu` and `MobileMenu`, filter with `visibleNavItems` (memoized, with a shared empty default to avoid the re-render loop seen in the first run). Result: T004–T006 pass.
- [x] T012 [US1] Add the `hiddenSubmenuIds` prop to `SiteHeader` and pass it to both menus. Result: T006 passes.
- [x] T013 [US3] Make `app/(public)/layout.tsx` and `app/(admin)/layout.tsx` async: `const hiddenSubmenuIds = (await hasTodayAuctions()) ? [] : [TODAY_AUCTIONS_SUBMENU_ID];` and pass it to `SiteHeader`. No cookies and no uncached reads. Result: T007 passes.

---

## Phase 4: Verification

- [x] T014 Run `npx vitest run features/layout/__tests__/visible-nav-items.test.ts features/auctions/__tests__/has-today-auctions.test.ts features/layout/__tests__/nav-menu.test.tsx features/layout/__tests__/mobile-menu.test.tsx features/layout/__tests__/site-header.test.tsx app/__tests__/site-layouts.test.tsx "app/(admin)/__tests__/layout.test.tsx"`. Result: 7 files and 39 tests pass.
- [x] T015 Run `npx vitest run features/layout features/auctions app`, `npx tsc --noEmit` and `npx eslint features/layout features/auctions app`. Result: 151 files and 1135 tests pass; `tsc` exit 0; ESLint exit 0 (the import-order warnings were fixed with `eslint --fix` on the three changed layout files).
- [x] T016 Run quickstart.md §2 with Playwright (Chrome channel) against the dev server. Result on 2026-11-25: `/subastas-del-dia` shows "No hay resultados" (empty collection). At 1440px and 375px, "Vehículos" lists only "Vehículos seminuevos" and "Vehículos siniestrados". The entry is hidden in both menus, which matches the collection state. The script is in the scratchpad (`menu-041-check.mjs`). The "with auctions" branch is covered by the unit tests only, because the live collection is empty.
- [x] T017 Add the dated notes: `specs/002-layout-compartido/spec.md` Change log, and `specs/020-subastas-del-dia/spec.md` (Assumptions note and Change log). Result: done.

---

## Dependencies & Execution Order

- T001 comes first.
- T002–T007 (tests) come before T008–T013.
- T009 and T010 are independent of each other; T011 depends on T008 and T009; T012 depends on T011; T013 depends on T010 and T012.
- T014–T017 run last.

## Implementation Strategy

One slice. The filter, the helper, the two menus and the two layouts ship together, because the flag is useless without
all of them.
