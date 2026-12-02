---

description: "Task list for 039 Header Without Scroll Effects"
---

# Tasks: Header Without Scroll Effects

**Input**: Design documents from `specs/039-header-sin-efecto-scroll/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/site-header.md, quickstart.md

**Tests**: Required (Strict TDD). The scroll behavior test is written against `SiteHeader`.

**Organization**: By user story. US1 (P1) removes the header scroll effects. US2 (P2) removes the detail column offset
that depended on them.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: parallelizable (different files, no dependency on an incomplete task)
- **[Story]**: US1–US2 from spec.md

Path aliases only (038), kebab-case files, English code and comments.

---

## Phase 1: Setup

- [x] T001 Search the repository for `useScrollHeader`, `data-pinned` and `--site-header-height` to list every dependent (research.md R1, R2).

---

## Phase 2: User Story 1 - Visitor scrolls a page (Priority: P1) 🎯 MVP

**Goal**: The header scrolls with the page on mobile and desktop, with no pinning, hiding or shadow.

**Independent Test**: quickstart.md §2 steps 1–4 at 375px and 1440px.

### Tests for User Story 1

- [x] T002 [US1] In `features/layout/__tests__/site-header.test.tsx`, add a test that fires `scroll` at `scrollY` 600 then 400 and asserts the `banner` has no `data-pinned` and no `sticky`, `shadow-sm`, `translate-y-0` or `-translate-y-full`.
- [x] T003 [US1] Remove the `useScrollHeader` `vi.mock` from `features/layout/__tests__/site-header.test.tsx`.

### Implementation for User Story 1

- [x] T004 [US1] In `features/layout/components/site-header.tsx`, remove `useScrollHeader`, `data-pinned`, the `sticky`/`shadow-sm`/`translate-y-*`/`transition-transform` classes and the `ResizeObserver` that published `--site-header-height`. The header is `relative z-30 w-full bg-background`.
- [x] T005 [US1] Correct the `MobileMenu` sibling comment in `site-header.tsx` (no transform any more, research.md R4). Keep both mega-menu dim layers unchanged.
- [x] T006 [P] [US1] Delete `features/layout/hooks/use-scroll-header.ts` and `features/layout/__tests__/use-scroll-header.test.ts`.

---

## Phase 3: User Story 2 - Online auction detail right column (Priority: P2)

**Goal**: The detail right column sticks at `top-4` with no pinned-header offset.

**Independent Test**: quickstart.md §2 step 6.

- [x] T007 [US2] Remove the `@media (min-width: 1200px) { body:has(header[data-pinned]) [data-sticky-right] { … } }` rule and its comment from `app/globals.css`. Keep `body { overflow-x: clip }`.

---

## Phase 4: Polish & Cross-Cutting Concerns

- [x] T008 [P] In `specs/002-layout-compartido/spec.md`, add a "Changed 2026-11-25 (owner, 039)" note that the fixed-header assumption is superseded, plus a Change log entry.
- [x] T009 [P] Add a 2026-11-25 (039) Change log entry to `specs/015-subastas/spec.md`: the column no longer offsets below a pinned header.
- [x] T010 Run quickstart.md §1. Result: 148 files and 1108 tests pass, `tsc` exits 0 and `eslint` exits 0. The only `data-pinned` match outside specs is T002's negative assertion.
- [x] T011 Run quickstart.md §2 in Chrome at 375px and 1440px. After scrolling to 600 and then 400, the header `top` is -600 and -400, `position` is `relative`, `transform` is `none`, there is no `data-pinned`, and `--site-header-height` is empty. At 0 it is back at `top` 0.

---

## Dependencies & Execution Order

- T001 comes before everything else.
- T002–T003 (tests) come before T004–T006.
- T007 depends on T004, since the `data-pinned` attribute must be gone first.
- T008–T009 are independent.
- T010–T011 run last.

## Implementation Strategy

This is a single-slice removal. US1 delivers the owner's request on its own, and US2 is the cleanup that follows from it.
