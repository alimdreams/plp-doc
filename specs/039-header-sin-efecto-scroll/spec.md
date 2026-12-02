# Feature Specification: Header Without Scroll Effects

**Feature Branch**: `039-header-sin-efecto-scroll` (spec folder only; work stays on `main`)

**Created**: 2026-11-25

**Status**: Implemented

**Input**: Owner (2026-11-25): "Crea un nuevo módulo en specs para trabajar el menú: necesito que al momento de hacer
scroll hacia abajo no se aplique ningún efecto como este data-pinned, también para mobile y desktop, quitar."

## Context

The site header (002-layout-compartido) ported Angular's `@HostListener('window:scroll')` behavior. Past 154px of
scroll it became `sticky` with a shadow, slid out of view (`-translate-y-full`) while the visitor scrolled down, and slid
back in on scroll up. While shown that way it carried `data-pinned` and published its height as `--site-header-height`.
That let the online auction detail's sticky right column (015) sit below it.

The owner wants none of that. The header is part of the page and scrolls away with it, on mobile and on desktop.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visitor scrolls a page (Priority: P1)

A visitor scrolls down and up any page that shows the site header (public and admin layouts). The header stays at the
top of the document and scrolls with the content. It never pins, hides, slides back in or gains a shadow.

**Independent Test**: On a long page, scroll down 600px, then up 200px, at 375px and at 1440px wide. The header is
out of view, has no `data-pinned`, is not `sticky` and has no transform.

**Acceptance Scenarios**:

1. **Given** any page with the site header, **When** the visitor scrolls down past 154px, **Then** the header scrolls
   out of view with the page. It does not slide or pin.
2. **Given** the visitor scrolled down and then scrolls up (not back to the top), **When** the header is still above
   the viewport, **Then** it stays there. It does not reappear pinned.
3. **Given** the header markup, **When** it is inspected at any scroll position, **Then** it has no `data-pinned`
   attribute and no `sticky`, `shadow-sm` or `translate-y-*` classes.

### User Story 2 - Online auction detail right column (Priority: P2)

On the online auction detail (at or above 1200px), the right column keeps its own `position: sticky` at 16px from the
top of the viewport. With no pinned header there is nothing to sit below, so the `data-pinned` offset rule goes away.

**Acceptance Scenarios**:

1. **Given** the online detail at 1440px, **When** the visitor scrolls down, **Then** the right card sticks 16px from
   the top of the viewport.

### Edge Cases

- The desktop mega-menu (dim overlay, 002 change of 2026-11-25) and the mobile menu are unaffected.
- `body { overflow-x: clip }` stays. It is still needed for the detail's sticky column.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The site header MUST NOT react to scroll on any viewport. Specifically:
  - no scroll listener;
  - no `sticky`/`fixed` positioning;
  - no hide/show translate;
  - no scroll-driven shadow.
- **FR-002**: The header MUST NOT set `data-pinned`, and it MUST NOT publish `--site-header-height`.
- **FR-003**: `app/globals.css` MUST drop the `body:has(header[data-pinned]) [data-sticky-right]` rule. The detail
  column keeps its `top-4` sticky offset.
- **FR-004**: The `useScrollHeader` hook and its test are removed, since nothing else uses them.

## Success Criteria *(mandatory)*

- **SC-001**: After scrolling, the header's position equals its position in normal document flow, on mobile and desktop.
- **SC-002**: The codebase has no `data-pinned`, `--site-header-height` or `useScrollHeader` references. The only
  exceptions are the dated history notes in specs and the test that asserts `data-pinned` is absent.
- **SC-003**: Type checking, lint and the full unit test suite pass.

## Assumptions

- This supersedes 002's assumption "the header stays fixed (`sticky`/`fixed`) on scroll", and the 2026-11-25 notes in
  002 and 015 that introduced `data-pinned` / `--site-header-height`.

## Change log

- **2026-11-25**: Spec created and implemented.
  - The scroll behavior (`useScrollHeader`, `data-pinned`, `--site-header-height`) and the pinned offset rule in
    `app/globals.css` were removed.
  - Files: `features/layout/components/site-header.tsx`, `features/layout/hooks/use-scroll-header.ts` (deleted) and
    its test, `app/globals.css`.
