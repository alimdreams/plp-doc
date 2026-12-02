# Contract: Site Header Scroll Behavior

**Component**: `SiteHeader` (`features/layout/components/site-header.tsx`), rendered by the `(public)` and `(admin)`
layouts.

## Rendering contract

| Aspect | Contract |
|---|---|
| Element | One `<header>` (`role="banner"`) with `relative z-30 w-full bg-background`. |
| Positioning | Normal document flow, at every scroll position and viewport width. |
| Scroll listeners | None registered by the header. |
| `data-pinned` | Never present. |
| Classes never present | `sticky`, `fixed`, `shadow-sm`, `translate-y-0`, `-translate-y-full`, `transition-transform`. |
| `--site-header-height` | Never written to `document.documentElement`. |

## Unchanged

- Mega-menu dim layers:
  - `data-slot="nav-menu-header-overlay"` inside the header;
  - `data-slot="nav-menu-overlay"` as a sibling.
- `MobileMenu` stays a sibling of `<header>`.
- Upper row (logo, search, social icons, session), the lower mobile row and the desktop nav bar.

## Global CSS

`app/globals.css` contains no selector that depends on `header[data-pinned]`.
