# Research: Site-wide Animations (Shared Module)

**Date**: 2026-11-25 (updated the same day: the engine is now Motion)

**Context**: The owner wants the menus to animate fluidly, and the motion should be reusable, so it lives in
`shared/animations/`. The first version used CSS transitions. The owner found it still "tosca" (rough) and approved
switching to Motion (the Framer Motion successor, npm `motion`, React API from `motion/react`).

## R1: CSS transitions, or Motion? (decision: Motion)

**Decision**: Motion (`motion` 14.14.0) with `LazyMotion` and `domAnimation`, mounted once in `AppProviders`.

**Why CSS was not enough**:
- Exit animations. A CSS `transition` cannot animate an element that is removed from the DOM. The first version kept the
  panel mounted and hid it with classes, and needed `inert`/`aria-hidden` and a keep-alive state to fake an exit.
- Springs and interruption. CSS curves are fixed. A spring keeps its velocity when a click interrupts it, so a fast
  double click or a fast switch reads as one continuous motion instead of a jump.
- Coordinated stagger and exit. `staggerChildren`/`delayChildren` and variant labels propagate the open and close state
  to the cards, so the cards leave with the panel. In CSS this needed a computed inline `transitionDelay` per card.
- Layout. The `layout` prop animates a box whose size changes (not used, see R2).

**Bundle cost** (measured 2026-11-25, see R2 for the method): `LazyMotion` + `domAnimation` + `m` + `AnimatePresence` +
`MotionConfig` is about **33.0 KB gzip** (minified, React excluded). With `strict`, only `m.*` components can be used,
so the rest of the bundle is not pulled in.

**Alternatives considered**:
- Keep CSS and add more classes. Rejected: it cannot do exits, springs or variant propagation, which were the gaps.
- `domMax` (adds drag and layout). Rejected for now, see R2.
- Hand-written `requestAnimationFrame` code. Rejected: it duplicates what Motion already does correctly.

## R2: Which feature set (decision: `domAnimation`; no `layout` prop)

The owner's plan named `domAnimation`. The `layout` prop is only in `domMax`. Checked in
`node_modules/framer-motion/dist/framer-motion.dev.js`: `domMax = { ...domAnimation, drag, layout }`. Under `strict` the
`layout` prop is not rejected; it silently does nothing. So the panel does not animate its width.

**Effect**: when the card row changes from 2 cards ("Subastas", about 540px) to 3 cards ("Vehículos", about 780px), the
row's width jumps at the start of the switch. The cards themselves still crossfade and cascade (`popLayout`).

**Cost of `domMax`**: measured about **48.3 KB gzip**, about **15.3 KB more** on every page, because `AppProviders` is
global. For a width change on one menu, this was judged too expensive.

**Open decision for the owner**: keep `domAnimation` (no width animation), or switch to `domMax` (+15.3 KB gzip) to
animate the row width. The change is one import in `shared/animations/motion-provider.tsx` and one `layout` prop on the
card row in `features/layout/components/nav-menu.tsx`.

**Measurement method**: rolldown 1.2.10 (already in `node_modules` as a Vite dependency) bundled the `motion/react` ES
entry with minify, one entry per feature set, and gzip. Excludes React. This is a proxy for the real first-load JS, not
a `next build` figure. A `next build` was not run, because it would overwrite the `.next` output the running dev server
uses.

## R3: Entrances and replays

Entrances use `initial`. A panel or card mounted inside an `AnimatePresence` starts from its `hidden` variant and animates
to `visible`. Each open mounts the panel again, so each open replays. The first version used `@starting-style` through the
`starting:` variant; that is no longer needed.

The closed menus render nothing (`AnimatePresence` with no child), so the server render and the first client render match.
The chevron uses `initial={false}`, so its closed state is rendered without animating.

## R4: Exits

The panel is an `AnimatePresence` child. When the item closes, the panel stays mounted and runs its `exit` variant
(opacity 0, y -6, 150ms ease-in), then unmounts. While it is leaving, `useIsPresent()` gives `false`, and the panel is
`inert` and `aria-hidden` with `data-state="closed"`, so it cannot be clicked during the exit.

The card row's `animate` follows the presence (`isPresent ? "visible" : "exit"`), so the cards fade with the panel. A
row that is removed on a switch uses its own `exit`.

Measured in Chrome (1440px): the panel is at opacity 0.98 at 62ms, 0.35 at 171ms and removed at about 270ms. Both cards
fade from 1 to 0 between 62ms and 221ms.

## R5: Switching items while open

The card row is keyed by item id inside an `AnimatePresence mode="popLayout"`. The old row fades out where it is, and the
new row starts from `hidden` and cascades in. The panel stays the same element (its `data-state` stays `open`).

`mode="wait"` was considered and rejected for the desktop: it leaves the panel empty for a moment between the two rows.
The mobile menu uses `mode="wait"`, as the plan asked; the list and the submenu are different screens there.

## R6: Springs and the cascade

- Panel: `SPRING_PANEL` `{ stiffness: 380, damping: 36, mass: 0.8 }`, damping ratio about 1.03.
- Items: `SPRING_ITEM` `{ stiffness: 320, damping: 36, mass: 0.9 }`, damping ratio about 1.06.
- Damping ratio at or above 1 means no overshoot. Text does not bounce. A test checks this for both springs.
- Exit: `EXIT` 150ms `easeIn`.
- Cascade: `STAGGER` `{ staggerChildren: 0.07, delayChildren: 0.08 }`. The first card starts 80ms after the panel
  begins, and each next card 70ms after the one before.

**Measured** (Chrome, 1440px, opacity from the first frame): the panel is at 0.64 at 148ms and 0.97 at 315ms; card 1 is at
0.38 at 198ms and 0.84 at 315ms; card 2 is at 0.00 at 198ms and 0.36 at 265ms.

**Change from the CSS version**: the CSS version used a 150ms offset and 120ms steps (see the history below). The Motion
springs start faster, so the cascade was shortened to match the owner's 60 to 80ms stagger guideline.

## R7: Reduced motion

`MotionConfig reducedMotion="user"` in `MotionProvider` removes transforms (translate, scale, rotate) for users who ask
for reduced motion. Opacity still changes.

**Measured** (Chrome, `reducedMotion: reduce`, 1440px): the panel and the card reach opacity 1 over about 500ms, and the
transform stays `none` for the whole open. The owner asked that opacity-only fades remain acceptable. They do: the fade
is short and carries no movement.

## R8: Testing

- jsdom does no layout, so the tests check the observable contract: the panel mounts on open and is removed after its
  exit (`waitFor`), `data-state`, `aria-hidden`, `inert`, the chevron's `data-state`, the keyed switch (the panel element
  stays the same while its cards change), the mobile submenu and "Regresar", and the 041 hidden-item tests.
- The tests render the components inside `MotionProvider`, as the app does. Motion is never mocked.
- The jsdom run does not expose a card's own inline style during its exit, so the card fade is checked in the browser
  only (see R4).
- Variant and transition shapes are unit-tested (keys exist, durations are sane, springs do not overshoot).
- The real motion is checked in Chrome with Playwright, sampling every frame (see `tasks.md`, Phase 8).

## History (CSS version, superseded)

- **2026-11-25, first version**: CSS presets (`dropdownPanel`, `cascadeItem`, `fadeIn`, `slideInLeft`/`slideInRight`,
  `rotateOnOpen`) with `starting:` for entrances, `staggerDelay` as an inline `transitionDelay`. The panel faded over 300ms
  (enter) and 200ms (exit). Replaced by R1 to R7 above.
- **2026-11-25, cascade change**: the 50ms stagger was imperceptible, because the cards finished inside the panel's own
  300ms fade. The CSS version moved the cards to a 500ms `cascadeItem` with a 150ms offset and 120ms steps. The Motion
  version keeps the idea (cards follow the panel) with spring timing (R6).
