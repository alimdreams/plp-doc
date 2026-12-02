# Quickstart: Validate the Header Without Scroll Effects

## Prerequisites

- Dependencies installed (`npm install`).
- A dev server on `http://localhost:3000` (`npm run dev`) for the manual check.

## 1. Static checks and tests

```bash
npx vitest run features/layout features/auctions app
npx tsc --noEmit
npx eslint features/layout app
rg -n "data-pinned|site-header-height|useScrollHeader" --glob '!specs'   # expect only the negative assertion in site-header.test.tsx
```

## 2. Browser check

For each viewport, 375×812 (mobile) and 1440×900 (desktop):

1. Open `/` and scroll down 600px. The header has scrolled out of view, and nothing slides in.
2. Scroll up 200px. The header is still out of view; it does not reappear pinned.
3. Scroll back to the top. The header is in its normal place, with no shadow.
4. In devtools, the `<header>` has no `data-pinned`, and `<html>` has no `--site-header-height` inline style.

Desktop only:

5. Open "Subastas". The page dims and the panel shows, exactly as before (002, 2026-11-25).
6. Open an online auction detail (`/subastas/{uid}`) and scroll. The right card sticks 16px from the top of the window.
