# Research: Header Without Scroll Effects

**Date**: 2026-11-25

**Context**: 002-layout-compartido ported Angular's toolbar scroll listener. The owner now wants the header free of scroll
effects on every viewport.

## R1 — What drove the scroll behavior

`features/layout/hooks/use-scroll-header.ts` listened to `window` `scroll` (passive) and exposed two flags:
- `isSticky` (`scrollY > 154`);
- `isHidden` (past 154px and scrolling down).

`SiteHeader` mapped them to these classes:
- `sticky top-0 shadow-sm`;
- `-translate-y-full` / `translate-y-0` with `transition-transform`;
- `data-pinned` while sticky and shown.

A repository search (`useScrollHeader`) found `SiteHeader` as its only consumer, outside its own test.

**Decision**: Delete the hook and its test, and remove the state and classes from `SiteHeader`.

**Alternatives considered**:
- Keep the hook behind a flag. Rejected: it is dead code the owner asked to remove.
- Use plain CSS `position: sticky` without hiding. Rejected: the owner wants no effect at all.

## R2 — `--site-header-height` and `data-pinned`

`SiteHeader` published its height with a `ResizeObserver` on `<html>` as `--site-header-height`. A search shows one
reader: `app/globals.css` (`@media (min-width: 1200px) { body:has(header[data-pinned]) [data-sticky-right] { top: … } }`).
It was added on 2026-11-25 (commit 7cf8ae1) so the online detail column sat below the pinned header.

**Decision**: Remove the observer, the property and the CSS rule.

## R3 — The online detail's sticky right column (015)

`features/auctions/components/detail/auction-detail-shell.tsx` gives the right column `min-[1200px]:sticky
min-[1200px]:top-4`. Without the override it sticks 16px from the viewport top. The header is no longer pinned there, so
that is the right place. `body { overflow-x: clip }` (not `hidden`) is still required, or `position: sticky` breaks
again.

**Decision**: Leave the column and the body rule as they are.

## R4 — Header transform and fixed descendants

The header always carried a `translate-y-*` class. A transform makes the header the containing block for
`position: fixed` descendants. That is why `MobileMenu` and the mega-menu page dim are rendered as siblings of
`<header>`. Without the transform the constraint is gone, but moving them gives no benefit.

**Decision**: Keep them as siblings and correct the comment so it no longer describes a transform. The header dim layer
(absolute, inside the header) is unaffected.

## R5 — Testing approach

jsdom does no layout, so a test can't measure the header position. It can assert the contract instead: after scroll
events at 600px and 400px, the `banner` has no `data-pinned` and none of `sticky`, `shadow-sm`, `translate-y-0` or
`-translate-y-full`. The real flow is verified in a browser (quickstart §2).
