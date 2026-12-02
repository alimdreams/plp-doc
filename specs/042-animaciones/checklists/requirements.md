# Requirements Checklist: Site-wide Animations (Motion)

- [x] The engine is Motion (`motion` 14.14.0), approved by the owner on 2026-11-25.
- [x] `MotionProvider` is mounted once in `AppProviders` (covered by `app/__tests__/providers.test.tsx`).
- [x] `LazyMotion` is `strict` with `domAnimation`; the animated elements are `m.*` only.
- [x] `MotionConfig reducedMotion="user"`: transforms are disabled; opacity remains (checked in Chrome).
- [x] Named springs are critically damped (no overshoot); `EXIT` is 150ms.
- [x] Desktop panel animates in and out through `AnimatePresence`; leaving it is `inert` and `aria-hidden`.
- [x] Switching items: the old cards fade out, the new ones cascade in; the panel stays the same element.
- [x] Closing fades the cards with the panel.
- [x] Chevron: `rotateOnOpen`, `data-state` on the rotating element.
- [x] Mobile dialog fades in and out.
- [x] Mobile views slide with `slideView` and the `custom` direction; "Regresar" reverses the direction.
- [x] Mobile submenu cards cascade.
- [x] `aria-expanded`, route-change close, scroll lock, outside-click close unchanged (existing tests).
- [x] 041 hidden-item behavior unchanged (existing tests).
- [x] CSS presets and stagger helper removed, with their tests.
- [ ] Open decision: `layout` (row width) needs `domMax` (+15.3 KB gzip). Not implemented; owner to decide.
- [x] Docs updated: spec, research (R1 to R8), plan, data-model, contracts, quickstart, tasks (Phase 8), this checklist,
      and the 002 change log.
