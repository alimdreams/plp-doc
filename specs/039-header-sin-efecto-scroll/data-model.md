# Data Model: Header Without Scroll Effects

**Date**: 2026-11-25

This feature stores and fetches no data. It only removes client UI state.

## Removed client state

| Name | Where | Was | Now |
|---|---|---|---|
| `isSticky` | `useScrollHeader` (React state) | `scrollY > 154` | removed |
| `isHidden` | `useScrollHeader` (React state) | past 154px and scrolling down | removed |
| `lastScrollTop` | `useScrollHeader` (ref) | previous `scrollY` | removed |
| `STICKY_THRESHOLD` | `use-scroll-header.ts` | `154` | removed |

## Removed DOM contract

| Name | Kind | Was | Now |
|---|---|---|---|
| `data-pinned` | attribute on `<header>` | present while sticky and shown | never set |
| `--site-header-height` | CSS custom property on `<html>` | header `offsetHeight` in px | never set |

## Unchanged state

`useLayoutMenuStore` (`isMenuOpen`, `activeDropdownId`, `activeMobileSubmenuId`) is not affected.
