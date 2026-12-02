---

description: "Task list for 040 Compact Auction Card"

---

# Tasks: Compact Auction Card

**Input**: Design documents from `specs/040-tarjeta-subasta-compacta/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/auction-card.md, quickstart.md

**Tests**: Required (Strict TDD). The tests assert the tag placement and the one-line price on `AuctionCard`.

**Organization**: By user story. US1 (P1) moves the tag onto the image. US2 (P1) puts the base price on one line.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: parallelizable (different files, no dependency on an incomplete task)
- **[Story]**: US1–US2 from spec.md

Path aliases only (038), kebab-case files, English code and comments.

---

## Phase 1: Setup

- [x] T001 Read `features/auctions/components/auction-card.tsx` and its test; list every consumer of `AuctionCard` (home, auction lists, collections, favorites) with `codegraph_explore`.

---

## Phase 2: User Story 1 - Tag over the image (Priority: P1)

**Goal**: The tag sits at the bottom-left of the image, outside the body.

**Independent Test**: quickstart.md §1 (card test) and §2 steps 1–3, 6.

### Tests for User Story 1

- [x] T002 [US1] In `features/auctions/__tests__/auction-card.test.tsx`, add a test that the tag has `data-slot="card-tag"`, sits in the same `div.relative` as the image, is not inside the title, and has `pointer-events-none`. Seen to fail before the change.

### Implementation for User Story 1

- [x] T003 [US1] In `features/auctions/components/auction-card.tsx`, move the tag into the image wrapper as `span[data-slot="card-tag"]` with `pointer-events-none absolute bottom-2 left-2 rounded-md border border-border bg-background/90 px-2 py-1 text-xs text-foreground`, and remove it from the body.

---

## Phase 3: User Story 2 - Base price on one line (Priority: P1)

**Goal**: "Precio base" and the amount share one centered line.

**Independent Test**: quickstart.md §2 steps 4–5.

### Tests for User Story 2

- [x] T004 [US2] In the same test file, assert that the "Precio base" label's parent is one `<p>` that contains the formatted amount. Assert that the label still renders when `basePrice` is null. Seen to fail before the change.

### Implementation for User Story 2

- [x] T005 [US2] In `auction-card.tsx`, render the label and the amount as two spans in one `<p class="flex items-baseline justify-center gap-2">`. Label `text-xs text-muted-foreground`; amount `text-lg font-bold text-foreground`, rendered only when `basePrice` is not null. Change the footer padding from `py-3` to `py-2.5`. The "Participar" link is unchanged.

---

## Phase 4: Polish & Cross-Cutting Concerns

- [x] T006 [P] Add a 2026-11-25 (040) Change log entry to `specs/015-subastas/spec.md`.
- [x] T007 Run `npx vitest run features/auctions/__tests__/auction-card.test.tsx`. Result: 24 tests pass.
- [x] T008 Run `npx vitest run features/auctions features/home features/favorites`. Result: 77 files and 781 tests pass.
- [x] T009 Run `npx tsc --noEmit`. Result: exit 0.
- [x] T010 Run `npx eslint features/auctions`. Result: exit 0.
- [x] T011 Run quickstart.md §2 with Playwright (Chrome channel) on `/` at 375px and 1440px. Result: on the first tagged card, the tag's bottom-left corner sits 8px from the image's bottom-left corner at both widths, and the label and the amount share one line at both widths. Screenshots are in the scratchpad (`card-375.png`, `home-375.png`, `card-1440.png`, `home-1440.png`).

---

## Phase 5: User Story 3 - Visits over the image (2026-11-25, owner request)

**Goal**: The visits count sits at the bottom-right of the image, out of the body stats row.

**Independent Test**: quickstart.md §1 (card test) and §2 steps 7–9.

### Tests for User Story 3

- [x] T012 [US3] In `features/auctions/__tests__/auction-card.test.tsx`, add tests that the visits text has `data-slot="card-visits"`, `bottom-2 right-2`, `pointer-events-none`, sits in the same `div.relative` as the image, and is absent from the body stats row. Add a test that no overlay renders when `visits` is null. Seen to fail before the change (the overlay test; the null test guards the new code).

### Implementation for User Story 3

- [x] T013 [US3] In `auction-card.tsx`, remove the `Eye` entry from the `stats` array. Add `span[data-slot="card-visits"]` inside the image wrapper: `pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md border border-border bg-background/90 px-2 py-1 text-xs text-foreground`, with the `Eye` icon (`size-3.5`, aria-hidden) and `${visits} ${copy.visits}`. The stats row stays conditional.

### Verification for User Story 3

- [x] T014 Run `npx vitest run features/auctions features/home features/favorites`. Result: 77 files and 783 tests pass.
- [x] T015 Run `npx tsc --noEmit` and `npx eslint features/auctions`. Result: both exit 0.
- [x] T016 Run the browser check (quickstart.md §2 steps 7–9) with Playwright (Chrome channel) on `/` at 375px and 1440px. Result: on the first card with both pills, the tag and visits pill do not overlap. At 375px the tag box is x 25–109 and the visits box x 254–350 (image x 17–358), with the visits pill 8px from the image's right edge. At 1440px the horizontal gap is about 118px. Screenshots: `card-visits-375.png` and `card-visits-1440.png` in the scratchpad.

---

## Dependencies & Execution Order

- T001 comes before everything else.
- T002 and T004 (tests) come before T003 and T005.
- T006 is independent.
- T007–T011 run last.
- Phase 5 (T012–T016) was added after the first slice shipped; T012 comes before T013.

## Implementation Strategy

This is a single-slice change to one component. US1 and US2 touch the same file and ship together.
