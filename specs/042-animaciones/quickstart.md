# Quickstart: Validate the Motion animations

## Prerequisites

- Dependencies installed (`pnpm install`; `motion` is in `package.json`).
- A dev server on `http://localhost:3000` (`pnpm dev`). It picked up the new dependency without a restart.

## 1. Static checks and tests

```bash
npx vitest run features/layout shared app
npx tsc --noEmit
npx eslint features/layout shared app
```

## 2. Browser check (Playwright, Chrome channel)

Use the cached Playwright package and `chromium.launch({ channel: "chrome" })`. Sample `opacity` and `transform` of the
panel and of the first two cards every ~50ms with a `requestAnimationFrame` recorder in the page.

1. At 1440×900 on `/`, click "Subastas". Expect the panel near 0.5 opacity at about 130ms and 1 by about 380ms; card 1
   near 0.5 at about 220ms; card 2 about 70ms behind card 1.
2. Click "Vehículos" while open. Expect the old cards to fade out and the new three to cascade in; the panel stays.
3. Click "Vehículos" again. Expect the panel to fade to 0 over about 200ms, the cards with it, and to be removed by
   about 270ms.
4. At 375×812, open "Abrir menú", tap "Subastas": the submenu slides in from the right and fades in. Tap "Regresar": the
   list slides in from the left. Tap "Cerrar": the dialog fades out and is removed.
5. Check the console and page errors (both should be none).

The reference run is in `tasks.md`, Phase 8.

## 3. Reduced motion

Emulate `reducedMotion: "reduce"`, open a menu: the transforms stay `none`; opacity still fades.

## Known limit

The row width does not animate when switching between 2 and 3 cards (no `layout` under `domAnimation`). See `research.md`
R2 for the open decision.
