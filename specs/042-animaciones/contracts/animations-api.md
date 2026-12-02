# Contract: `@shared/animations` (Motion)

Import every symbol from `@shared/animations` (the barrel in `shared/animations/index.ts`). Client components only:
the barrel includes the `"use client"` provider.

## Provider

```tsx
export function MotionProvider({ children }: { children: ReactNode }): JSX.Element;
```

`LazyMotion features={domAnimation} strict` plus `MotionConfig reducedMotion="user"`. Mount it once, in `AppProviders`
(`app/providers.tsx`). Inside it, animated elements MUST be `m.*` (or `m.create(Component)`); `motion.*` throws in
development.

## Transitions (`transitions.ts`)

| Export | Value | Use |
|---|---|---|
| `SPRING_PANEL` | `{ type: "spring", stiffness: 380, damping: 36, mass: 0.8 }` | panels, views, chevron |
| `SPRING_ITEM` | `{ type: "spring", stiffness: 320, damping: 36, mass: 0.9 }` | single items |
| `EXIT` | `{ duration: 0.15, ease: "easeIn" }` | leaving the page |
| `STAGGER` | `{ staggerChildren: 0.07, delayChildren: 0.08 }` | the children of a list or row |

Both springs have a damping ratio of at least 1 (no overshoot). Keep it that way unless the owner asks for a bounce.

## Variants (`variants.ts`)

Each variant set uses the labels `hidden` (mount), `visible` (open) and `exit` (unmount), except `rotateOnOpen`
(`closed` / `open`). Pass the set as `variants={...}` and set `initial`, `animate` and `exit` labels on the element.

| Export | States | Notes |
|---|---|---|
| `dropdownPanel` | `hidden` opacity 0, y -8, scaleY 0.98; `visible` 1, 0, 1 (SPRING_PANEL); `exit` opacity 0, y -6 (EXIT) | desktop panel |
| `cardRow` | `hidden` {}; `visible` `transition: STAGGER`; `exit` {} | the row whose children cascade |
| `cascadeItem` | `hidden` opacity 0, y 12, scale 0.98; `visible` (SPRING_ITEM); `exit` opacity 0, 120ms | one card or list item |
| `slideView` | `hidden(d)` x `32*d`, opacity 0; `visible` x 0 (SPRING_PANEL); `exit(d)` x `-32*d`, opacity 0 (EXIT) | mobile views; `d` is the `custom` direction |
| `fadeIn` | `hidden` opacity 0; `visible` opacity 1 (200ms easeOut); `exit` opacity 0 (EXIT) | mobile dialog |
| `rotateOnOpen` | `closed` rotate 0; `open` rotate 180 (SPRING_PANEL) | chevron |

`slideView` resolves its direction from `custom`. Set `custom={direction}` on the `AnimatePresence` and on each view:
`1` when a submenu opens (enter from the right), `-1` for "Regresar".

## Usage pattern (desktop panel)

```tsx
<AnimatePresence>
  {open ? <NavPanel key="nav-panel" /> : null}   // NavPanel: m.div, initial="hidden", animate="visible", exit="exit"
</AnimatePresence>
```

Inside the panel, the card row is keyed by item id in `AnimatePresence mode="popLayout"`; its `animate` is
`isPresent ? "visible" : "exit"` (from `useIsPresent()`), so the cards leave with the panel.

## Adding a new animation

1. Add a spring, duration or variant set in `transitions.ts` or `variants.ts`, with the `hidden` / `visible` / `exit`
   labels.
2. Export it from `index.ts`.
3. Add a unit test in `shared/animations/__tests__/` (keys exist; durations and damping are sane).
4. Use it with `m.*` inside `AnimatePresence` for anything that leaves the page.
