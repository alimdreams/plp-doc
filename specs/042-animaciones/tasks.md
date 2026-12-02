---

description: "Task list for 042 Site-wide Animations"

---

# Tasks: Site-wide Animations

**Input**: Design documents from `specs/042-animaciones/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/animations-api.md, quickstart.md

**Tests**: Required (Strict TDD). Presets and stagger helper in `shared/animations/__tests__/`; menu behavior in the layout tests.

**Organization**: By user story. US1–US2 (desktop panel and stagger), US3 (switching), US4 (chevron), US5 (mobile), US6 (reduced motion), US7 (shared module).

## Format: `[ID] [P?] [Story] Description`

Path aliases only (`@shared/...`, `@features/...`), kebab-case files, English code and comments.

---

## Phase 1: Setup

- [x] T001 Read spec 040 and 041 docs and the current `nav-menu.tsx`, `mobile-menu.tsx` and their tests. Confirm Tailwind 4.3.3 ships the `starting:` variant (`@starting-style`).

---

## Phase 2: Shared module (US7)

### Tests

- [x] T002 Write `shared/animations/__tests__/presets.test.ts` (timings, `motionClasses`, reduced-motion base in every preset, `dropdownPanel` open/closed and `starting:` classes, `fadeIn`, `fadeRise`, `slideInRight`, `slideInLeft`, `rotateOnOpen`).
- [x] T003 Write `shared/animations/__tests__/stagger.test.ts` (default 50ms step, custom step, zero delay when closing).

### Implementation

- [x] T004 Create `shared/animations/presets.ts` with `DURATION`, `EASE_OUT`, `REDUCED_MOTION`, `MotionPreset`, `motionClasses` and the presets.
- [x] T005 Create `shared/animations/stagger.ts` with `STAGGER_STEP_MS` and `staggerDelay`.
- [x] T006 Create `shared/animations/index.ts` (barrel).
- Result: `npx vitest run shared/animations` passes, 20 tests (including the `fadeIn` case added while wiring the mobile dialog).

---

## Phase 3: Desktop mega-menu (US1–US4)

### Tests

- [x] T007 In `features/layout/__tests__/nav-menu.test.tsx`, add the `open/close animation (spec 042)` block: `data-state` and `aria-hidden`/`inert`, card delays on open and close, chevron rotation, the same panel node when switching, `starting:` classes, reduced-motion classes.

### Implementation

- [x] T008 `nav-menu.tsx`: the panel uses `motionClasses(dropdownPanel, isOpen)`, `data-state`, `inert`; the cards container is keyed by `renderedItem.id`; each card uses `fadeRise` and `staggerDelay`; the chevron uses `rotateOnOpen`.

---

## Phase 4: Mobile menu (US5, US6)

### Tests

- [x] T009 In `features/layout/__tests__/mobile-menu.test.tsx`, add the `open/submenu animation (spec 042)` block: submenu `data-state`, Regresar returns to the main list, card delays, slide classes for both views, dialog fade, reduced-motion classes.

### Implementation

- [x] T010 `mobile-menu.tsx`: the dialog uses `fadeIn`; the submenu view (keyed by item id, `data-state="open"`) uses `slideInRight`; its cards use `fadeRise` and `staggerDelay`; the main list (`data-state="open"`) uses `slideInLeft`.

---

## Phase 5: Docs and changelog

- [x] T011 Write `specs/042-animaciones/` (spec, plan, research, data-model, contracts/animations-api.md, quickstart, checklists/requirements, tasks).
- [x] T012 Add the dated `**2026-11-25** (042)` Change log entry to `specs/002-layout-compartido/spec.md`.

---

## Phase 6: Verification

- [x] T013 `npx vitest run features/layout app`: 90 files, 534 tests pass. With `shared/animations`: 554 tests across the three.
- [x] T014 `npx tsc --noEmit`: exit 0.
- [x] T015 `npx eslint features/layout shared/animations`: exit 0.
- [x] T016 Browser check at 1440px and 375px with Playwright (Chrome channel). Script in the scratchpad (`animation-check.mjs`), results in `result.json`, screenshots `desk-open-120ms.png`, `desk-open-400ms.png`, `desk-switch-120ms.png`, `desk-switch-450ms.png`, `desk-closed-500ms.png`, `mob-submenu-mid.png`, `mob-submenu-end.png`, `mob-back-mid.png`, `mob-menu-open.png`.
  - Desktop open ("Subastas"), sampled panel opacity: 0 at 73ms, 0.44 at 98ms, 0.81 at 148ms, 0.94 at 198ms, 1 at ~350ms. Panel `scale-y` 0.97 → 1 and `translate-y` -12px → 0 over the same window.
  - Cards: the first card reaches 0.33 at 98ms, the second is still 0 then (50ms stagger). Second card reaches 1 at ~450ms.
  - Switch to "Vehículos" while open: the panel stays `open` at opacity 1; the new cards start at 0 (44ms) and reach 1 at ~400ms with 50ms offsets.
  - Chevron: "Vehículos" `rotate-180`, "Subastas" `rotate-0`, `aria-expanded` true/false accordingly.
  - Close: panel opacity 1 at 9ms, 0.84 at 110ms, 0.25 at 210ms, 0 at 260ms; `data-state` becomes `closed` at 59ms.
  - Mobile (375px): submenu translate 100% → 0% and opacity 0 → 1 from 35ms to 0px and 1 by ~300ms (at 619ms and 652ms: 0px, 1); the cards are 0ms and 50ms delayed.
  - Mobile "Regresar": the main list translate -100% → 0% and opacity 0 → 1 from 37ms, reaching 0px and 1 by ~300ms (at 620ms and 653ms: 0px, 1). The list slides in from the left.
  - No page errors.
  - Not sampled mid-frame: the mobile dialog fade (its `starting:opacity-0` class is present and it was fully opaque at 450ms) and the chevron's computed `rotate` at intermediate frames.
- Reduced motion is verified by the class assertions in the tests (`motion-reduce:transition-none` on every preset and element), not by a browser emulation run.

---

## Phase 7: Cascade of the menu cards (2026-11-25, owner feedback)

Owner: the two mega-menu cards appear together with the panel. Fix: the cards cascade after the panel (see `research.md` R3).

### Tests (written first, red before implementation)

- [x] T017 `shared/animations/__tests__/presets.test.ts`: `cascadeItem` opens in 500ms from `translate-y-4`, `scale-[0.98]`, `starting:` classes, closes in 150ms with no movement; included in the reduced-motion check. Red: `cascadeItem` undefined.
- [x] T018 `shared/animations/__tests__/stagger.test.ts`: `offset` + `step` math (150ms, 270ms, 390ms), `0ms` when closed even with an offset, default offset 0, `CASCADE` = `{ offset: 150, step: 120 }`. Red: `CASCADE` undefined, offset ignored.
- [x] T019 `features/layout/__tests__/nav-menu.test.tsx`: card delays 150ms/270ms (Subastas) and 150ms/270ms/390ms (Vehículos), the cascade classes on the cards; the "switch while open" test expects the new delays. Red: 0ms/50ms/100ms still rendered.
- [x] T020 `features/layout/__tests__/mobile-menu.test.tsx`: submenu card delays 150ms/270ms/390ms and the `cascadeItem` classes. Red: same cause.
- Red run (`npx vitest run features/layout shared/animations`): 4 files failed, 12 tests failed, 91 passed (103).

### Implementation

- [x] T021 `shared/animations/presets.ts`: `cascadeItem` preset with literal class strings.
- [x] T022 `shared/animations/stagger.ts`: `staggerDelay` takes `offset` (default 0); `CASCADE = { offset: 150, step: 120 } as const`. Barrel `index.ts` exports `cascadeItem` and `CASCADE`.
- [x] T023 `features/layout/components/nav-menu.tsx`: cards use `cascadeItem` and `staggerDelay(index, { ...CASCADE, open: isOpen })`. `hover:border-primary` is kept; `border-color` is not in the transition list, so hover stays instant (as before).
- [x] T024 `features/layout/components/mobile-menu.tsx`: submenu cards use `cascadeItem` and `staggerDelay(index, { ...CASCADE, open: true })`.

### Verification

- [x] T025 `npx vitest run features/layout shared/animations app`: 92 files, 565 tests pass.
- [x] T026 `npx tsc --noEmit`: exit 0.
- [x] T027 `npx eslint features/layout shared/animations`: exit 0.
- [x] T028 Browser check at 1440px (`cascade-check.mjs` in the scratchpad, results in `cascade-result.json`). Click "Subastas", per-frame sampling for 900ms:

| Element | Opacity 0.5 | Opacity 1 |
|---|---|---|
| Panel | 158ms | 358ms |
| Card 1 ("Subastas Online - Individual") | 325ms | 658ms |
| Card 2 ("Subastas Online - Múltiple") | 458ms | 792ms |

  Card 1 starts after the panel and card 2 follows card 1, about 130ms apart.
  Screenshots: `cascade-200.png`, `cascade-350.png`, `cascade-900.png` (taken at 201ms, 352ms and 902ms).

## Phase 8: Motion migration (2026-11-25, owner approved the switch from CSS)

Owner: the CSS menu still feels rough. Switch the engine to Motion. See `research.md` R1 to R8.

### Tests (written first, red before implementation)

- [x] T029 `shared/animations/__tests__/transitions.test.ts`: springs do not overshoot (damping ratio >= 1), `EXIT` 150ms easeIn, `STAGGER` 60-80ms with a delay.
- [x] T030 `shared/animations/__tests__/variants.test.ts`: hidden / visible / exit keys for every set; `slideView` direction through `custom`; `cardRow` stagger.
- [x] T031 `shared/animations/__tests__/motion-provider.test.tsx`: children render; `MotionConfig` reducedMotion is "user".
- [x] T032 `app/__tests__/providers.test.tsx`: `AppProviders` mounts the provider (reducedMotion "user" below it).
- [x] T033 `features/layout/__tests__/nav-menu.test.tsx`: open and close through AnimatePresence (`waitFor` the removal), exit state (`inert`, `aria-hidden`, `data-state="closed"`), keyed switch, chevron `data-state`, outside click, and the 041 / scroll-lock tests (kept).
- [x] T034 `features/layout/__tests__/mobile-menu.test.tsx`: "Regresar" removes the submenu after its exit, the dialog is removed after closing, the cascade, and the 041 tests (kept).
- Red run: `npx vitest run features/layout shared/animations app/__tests__/providers.test.tsx`: 5 files failed, 20 tests failed, 96 passed (116).

### Implementation

- [x] T035 `shared/animations/motion-provider.tsx`: `LazyMotion` strict + `domAnimation`, `MotionConfig` reducedMotion "user"; mounted in `app/providers.tsx`.
- [x] T036 `shared/animations/transitions.ts` and `variants.ts`; barrel `index.ts` re-exports them.
- [x] T037 `features/layout/components/nav-menu.tsx`: `NavPanel` (AnimatePresence child, `useIsPresent`), keyed card row in `AnimatePresence mode="popLayout"`, cards via `m.create(Link)`, chevron via `m.span`. The `renderedItem` keep-alive state is removed.
- [x] T038 `features/layout/components/mobile-menu.tsx`: dialog in AnimatePresence (`fadeIn`), views in `mode="wait"` with `slideView` and `custom={direction}`, cards cascade through `cardRow`.
- [x] T039 Removed `shared/animations/presets.ts`, `stagger.ts` and their tests (no other consumers).
- [x] T040 `motion` 14.14.0 added with `pnpm add motion`.
- Fix found in the browser: while the panel left, the cards stayed at opacity 1 (the row had its own `animate`). Fixed by driving the row's `animate` from `isPresent`. Regression test: none in jsdom (the card's inline style is not written there); verified in the browser.

### Verification

- [x] T041 `npx vitest run features/layout shared app`: 122 files, 728 tests pass.
- [x] T042 `npx tsc --noEmit`: exit 0.
- [x] T043 `npx eslint features/layout shared app`: exit 0 (no warnings).
- [x] T044 Browser, Chrome 1440px (`motion-check.mjs` in the scratchpad; every-frame samples, approximate):

| Moment | Panel | Card 1 | Card 2 |
|---|---|---|---|
| Open, ~130ms | 0.5 | ~0.03 | 0 |
| Open, ~200ms | 0.83 | 0.38 | 0.00 |
| Open, ~265ms | 0.94 | 0.71 | 0.36 |
| Open, ~380ms | 0.99 | 0.93 | 0.84 |
| Close, 62ms / 121ms / 171ms / 221ms | 0.98 / 0.75 / 0.35 / 0 | 1 / 0.64 / 0.07 / 0 | same |
| Panel removed | ~270ms | | |

  Switch Subastas to Vehículos: the old Subastas cards fade from 1 to 0 over ~190ms; the new first card goes from 0 to 0.65 between ~55ms and ~250ms, and its siblings follow about 70ms behind.

  Screenshots: `motion-open-150.png`, `motion-open-400.png`, `motion-switch-150.png`.
- [x] T045 Browser, 375px: open, tap "Subastas", `Regresar`, `Cerrar`. Mid-transition `motion-mobile-mid.png`, settled `motion-mobile-submenu.png`, `motion-mobile-back-mid.png`. "Regresar" is gone after the return (0 matches); the dialog is removed after closing (0 matches).
- [x] T046 Console: 0 errors, 0 warnings, 0 page errors (desktop and mobile).
- [x] T047 Reduced motion (Chrome, `reducedMotion: reduce`): transforms stay `none`; the opacity fade reaches 1 by ~500ms; no errors (`reduced-motion-check.mjs`).
- [x] T048 Bundle (rolldown, minified, gzip, React excluded): `domAnimation` set ~33.0 KB; `domMax` set ~48.3 KB. Not a `next build` figure.
- [ ] T049 Open decision for the owner: `layout` (the row's width when switching 2 to 3 cards) needs `domMax` (+15.3 KB gzip on every page). Not implemented.
