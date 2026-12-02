# Implementation Plan: Header Without Scroll Effects

**Branch**: `039-header-sin-efecto-scroll` (spec folder only; work on `main`) | **Date**: 2026-11-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/039-header-sin-efecto-scroll/spec.md`

## Summary

Remove every scroll-driven behavior from the site header. The header stops pinning, hiding, reappearing and casting a
shadow, so it scrolls away with the page on mobile and desktop.

Everything that existed only to support the pinned header goes too:
- the `useScrollHeader` hook;
- the `data-pinned` attribute;
- the `--site-header-height` custom property;
- the `body:has(header[data-pinned])` offset rule.

The online detail's sticky right column keeps its own `top-4` offset.

## Technical Context

**Language/Version**: TypeScript 5, React 19.

**Primary Dependencies**: Next.js 16.3.6 App Router, Tailwind CSS v4, zustand (menu state, unchanged).

**Storage**: N/A.

**Testing**: Vitest + Testing Library (jsdom); a manual browser check at 375px and 1440px.

**Target Platform**: Web, all viewports.

**Project Type**: Web application (single Next.js app).

**Performance Goals**: One less passive `scroll` listener and `ResizeObserver` on every page. No re-render on scroll.

**Constraints**:
- The desktop mega-menu dim (002, 2026-11-25) and the mobile menu must keep working.
- `body { overflow-x: clip }` stays.

**Scale/Scope**: One component, one hook (deleted), one CSS rule, tests.

## Constitution Check

- **Feature-first structure**: changes stay inside `features/layout` plus one global CSS rule. ✅
- **Path aliases only** (038): every import uses `@…`. ✅
- **Strict TDD**: the scroll behavior test is written against `SiteHeader` and asserts the absence of pinned state. ✅
- **No new dependencies**. ✅

## Project Structure

### Documentation (this feature)

```text
specs/039-header-sin-efecto-scroll/
├── spec.md
├── plan.md               # this file
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── site-header.md
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
features/layout/
├── components/site-header.tsx            # scroll state, data-pinned and height publishing removed
├── hooks/use-scroll-header.ts            # deleted
└── __tests__/
    ├── site-header.test.tsx              # scroll test added; useScrollHeader mock removed
    └── use-scroll-header.test.ts         # deleted
app/globals.css                           # data-pinned offset rule removed
```

## Key Design Decisions (details in research.md)

1. **Delete the hook, don't disable it.** Nothing else uses `useScrollHeader` (R1).
2. **No `--site-header-height`.** Its only reader was the pinned offset rule (R2).
3. **The detail column keeps `top-4`.** With no pinned header, 16px from the viewport top is the correct offset (R3).
4. **`MobileMenu` stays a sibling of `<header>`.** It no longer has to, because there is no transform any more. Moving it
   would change nothing visible, so its position stays and only the comment is corrected (R4).

## Risks

- **A visitor deep in a long page has to scroll back up to reach the menu.** This is the owner's explicit choice.
- **Hidden dependents on `data-pinned` or `--site-header-height`.** Mitigated by a repository-wide search (SC-002).

## Complexity Tracking

None: the change only removes code.
