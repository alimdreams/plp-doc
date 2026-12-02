# Implementation Plan: Site-wide Animations (Shared Module)

**Branch**: `042-animaciones` (spec folder only; work on `main`) | **Date**: 2026-11-25 (engine changed to Motion the same
day) | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/042-animaciones/spec.md`

## Summary

`shared/animations/` is the one place for site-wide motion. Since 2026-11-25 it is built on Motion (`motion` 14.14.0):
a `MotionProvider` (`LazyMotion` strict with `domAnimation`, `MotionConfig reducedMotion="user"`), named springs and
timings, and reusable variants. The header mega-menu (panel, card row, chevron) and the mobile menu (dialog, list,
submenu) consume it. The menus keep their behavior; only the motion engine changed.

## Technical Context

**Language/Version**: TypeScript 5, React 19.2.

**Primary Dependencies**: Next.js 16.3 App Router, `motion` 14.14.0 (new dependency; `framer-motion` is its
dependency and is not imported directly).

**Storage**: N/A.

**Testing**: Vitest + Testing Library (jsdom). The menus are tested inside `MotionProvider`. Browser checks with
Playwright (Chrome channel) at 1440px and 375px.

**Target Platform**: Web, all viewports; transforms disabled under `prefers-reduced-motion` (opacity still fades).

**Project Type**: Web application (single Next.js app).

**Performance Goals**: Motion adds about 33.0 KB gzip (LazyMotion + `domAnimation`), measured with rolldown; the
heavier `domMax` would be about 48.3 KB. Only `opacity`, `x`, `y`, `scale` and `rotate` are animated.

**Constraints**:
- Path aliases only (`@shared/...`, `@features/...`). No relative imports.
- `LazyMotion strict`: animated elements use `m.*` (or `m.create`), never `motion.*`.
- The menus' links, routes, `aria-expanded`, scroll lock, outside-click and route-change close are unchanged.
- The 041 hidden-item behavior (`hiddenSubmenuIds`, `visibleNavItems`) is unchanged.

## Constitution Check

- **Shared code in `shared/`**: the springs, variants and provider are not feature-specific, so they live in
  `shared/animations/`. ✅
- **Path aliases only**: all imports use `@shared/animations`, `@features/...` or `motion/react`. ✅
- **Strict TDD**: the tests were written first and run red (20 failing of 116 in the scope), then the implementation made
  them green. ✅
- **Reviewable dependency**: one new dependency (`motion`), approved by the owner on 2026-11-25. Its size is recorded in
  `research.md` R1 and R2. ✅

## Project Structure

### Documentation (this feature)

```text
specs/042-animaciones/
├── spec.md
├── plan.md               # this file
├── research.md           # R1 (Motion decision) to R8, with the CSS history
├── data-model.md
├── quickstart.md
├── contracts/
│   └── animations-api.md
├── checklists/
│   └── requirements.md
└── tasks.md              # Phase 8: the Motion migration, with results
```

### Source Code (repository root)

```text
shared/animations/
├── motion-provider.tsx              # "use client": LazyMotion strict + domAnimation, MotionConfig user
├── transitions.ts                   # SPRING_PANEL, SPRING_ITEM, EXIT, STAGGER
├── variants.ts                      # dropdownPanel, cardRow, cascadeItem, slideView, fadeIn, rotateOnOpen
├── index.ts                         # barrel (@shared/animations)
└── __tests__/
    ├── motion-provider.test.tsx
    ├── transitions.test.ts
    └── variants.test.ts
app/providers.tsx                    # mounts MotionProvider once, around the other providers
app/__tests__/providers.test.tsx     # AppProviders mounts the Motion provider
features/layout/components/
├── nav-menu.tsx                     # AnimatePresence panel, keyed card row, m.create(Link) cards, chevron
└── mobile-menu.tsx                  # AnimatePresence dialog, mode="wait" views with slideView, cascading list
features/layout/__tests__/
├── nav-menu.test.tsx                # panel mount and exit, switching, chevron, aria, scroll lock, 041 hidden items
└── mobile-menu.test.tsx             # dialog exit, slide views, Regresar, cascade, 041 hidden items
specs/002-layout-compartido/spec.md  # dated Change log entry pointing here
```

Removed: `shared/animations/presets.ts`, `shared/animations/stagger.ts`, and their tests (nothing else used them).

## Key Design Decisions (details in research.md)

1. **Motion with `LazyMotion` strict.** Only the `domAnimation` features are bundled; `m.*` is the only element form.
2. **Exits through `AnimatePresence`.** The panel and the dialog stay mounted while they leave. `useIsPresent()` makes
   a leaving panel `inert` and `aria-hidden`.
3. **Variant labels propagate.** The panel's `hidden`/`visible`/`exit` reach the card row and the cards. The row's
   `animate` follows the presence, so the cards leave with the panel.
4. **Keyed switching.** The desktop row is keyed by item id in `AnimatePresence mode="popLayout"`; the mobile views are
   keyed by item id in `mode="wait"`, with the direction passed as `custom`.
5. **Reduced motion through `MotionConfig`.** Transforms are removed; opacity still fades.
6. **`layout` is not used.** It needs `domMax` (see research R2). Left as an open owner decision.

## Risks

- **Row width jump when switching** (2 to 3 cards): no width animation under `domAnimation`. Open decision (R2).
- **Mobile first open**: the main list slides 32px from the left as the dialog fades in. Verified in the browser; it reads
  as one motion.
- **`motion` is a new runtime dependency** of the layout. Its `framer-motion` dependency is pinned by `motion`; updates go
  through `pnpm up motion`.

## Complexity Tracking

One new dependency, one provider, one transitions module and one variants module. Each replaces hand-written CSS or
the keep-alive state that the CSS version needed.
