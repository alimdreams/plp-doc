# Feature Specification: Site-wide Animations (Shared Module)

**Feature Branch**: `042-animaciones` (spec folder only; work stays on `main`)

**Created**: 2026-11-25

**Status**: Implemented

**Input**: Owner (2026-11-25): "Al momento de hacer click en el menú Subastas o Vehículos, que el submenú se anime para
que no sea tan tosco o brusco; utiliza animaciones fluidas."

## Context

The header mega-menu ("Subastas", "Vehículos") and the mobile menu used to switch instantly, or fade with a single
`transition-all duration-200` that felt abrupt. The owner asked for fluid motion.

The motion is not specific to the menu. Any part of the page may need the same behavior (an entrance, a staggered list,
a rotating indicator). So the classes and the timing rules live in one shared module, `shared/animations/`, and the
menu is its first consumer. The menu components hold no hand-written transition classes for the animated parts.

Decisions are in `research.md`. The public surface is in `contracts/animations-api.md`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Desktop mega-menu opens and closes smoothly (Priority: P1)

A visitor clicks "Subastas" or "Vehículos" in the desktop nav. The panel drops down and fades in over about 300ms with an
ease-out curve, from a slightly higher and squashed position. Closing is quicker (about 200ms, ease-in).

**Independent Test**: Click "Subastas" and sample the panel's computed opacity over time. Opacity rises from 0 to 1
over about 300ms. The panel's `data-state` changes from `closed` to `open`.

**Acceptance Scenarios**:

1. **Given** the nav is idle, **When** the visitor opens a mega-menu, **Then** the panel has `data-state="open"`, its
   opacity rises to 1 over about 300ms, and it slides from `-translate-y-3` and `scale-y-[0.97]` to rest.
2. **Given** a mega-menu is open, **When** the visitor closes it, **Then** the panel has `data-state="closed"`, stays
   mounted for about 200ms while it fades out, and then is inert and hidden.
3. **Given** a closed panel, **When** it is closed, **Then** it is `aria-hidden="true"` and `inert`, so it leaves the
   tab order and the accessibility tree.

### User Story 2 - Cards stagger in (Priority: P1)

When a mega-menu opens, its cards cascade in after the panel: each card rises 16px and fades in, one after the other,
120ms apart, and the first card starts 150ms after the panel opens. Closing has no stagger, so the cards leave together.

**Independent Test**: Open "Vehículos". The three cards have `transition-delay` 150ms, 270ms and 390ms.

**Acceptance Scenarios**:

1. **Given** an open panel, **When** it renders, **Then** card `i` has an inline `transitionDelay` of `150ms + i * 120ms`.
2. **Given** a closing panel, **When** it renders, **Then** every card has `transitionDelay` `0ms`.
3. **Given** the cards of an item, **When** the panel opens, **Then** each card starts at opacity 0 and translate-y 4
   and transitions to opacity 1 and translate-y 0 over 500ms.

### User Story 3 - Switching items while open crossfades (Priority: P1)

While a mega-menu is open, the visitor clicks the other item. The panel does not close and reopen. The new item's cards
are mounted and stagger in, and the old ones leave.

**Independent Test**: Open "Subastas", then click "Vehículos". The panel element is the same node, its `data-state`
stays `open`, and the "Vehículos" cards carry delays 0ms, 50ms and 100ms.

**Acceptance Scenarios**:

1. **Given** "Subastas" is open, **When** the visitor clicks "Vehículos", **Then** the panel is not unmounted or
   re-created, and the new cards stagger in.
2. **Given** the switch, **When** it completes, **Then** only the clicked item's chevron is rotated.

*Note*: The outgoing cards are removed at once rather than faded out. The crossfade is the staggered fade-in of the new
cards over the still-visible panel.

### User Story 4 - Chevron rotates with its item (Priority: P2)

The chevron of the open item turns 180 degrees over 300ms. The other items' chevrons stay unrotated.

**Independent Test**: After clicking "Vehículos", its `svg` has the class `rotate-180`, and "Subastas"'s does not.

### User Story 5 - Mobile submenu slides in and back (Priority: P1)

On a phone, tapping "Subastas" slides the submenu in from the right (translate 100% → 0, opacity 0 → 1, about 300ms,
ease-out), and its cards stagger in. "Regresar" slides the main list back in from the left. The menu dialog itself
fades in when it opens.

**Independent Test**: At 375px, open the menu, tap "Subastas", and sample the submenu's `translate` over time. It goes
from 100% to 0%.

**Acceptance Scenarios**:

1. **Given** the mobile menu is open, **When** the visitor taps a submenu item, **Then** the submenu view has
   `data-state="open"` and slides in from the right.
2. **Given** the submenu is shown, **When** the visitor taps "Regresar", **Then** the main list slides in from the left.
3. **Given** the mobile menu is opened, **When** the dialog appears, **Then** it fades in over about 300ms.

### User Story 6 - Motion can be turned off (Priority: P1)

A visitor who prefers reduced motion sees the same states without any movement or fade time.

**Independent Test**: Every animated element carries `motion-reduce:transition-none` (and the translate/scale resets).

**Acceptance Scenarios**:

1. **Given** `prefers-reduced-motion: reduce`, **When** a menu opens or closes, **Then** the state changes instantly.
2. **Given** any preset, **When** it is applied, **Then** its base classes include `motion-reduce:transition-none`.

### User Story 7 - Reusable for other parts of the page (Priority: P2)

A developer adds an entrance animation to another component. They import the presets and the stagger helper from
`@shared/animations`, and do not write transition classes by hand.

**Independent Test**: `shared/animations/__tests__/` covers every preset and the stagger helper.

### Edge Cases

- **Starting style unsupported** (older browsers): the element appears in its final state with no transition. The menu
  still works; it only loses the motion.
- **Fast double click on the same item**: the panel toggles between open and closed; the transitions reverse from the
  current value.
- **Route change while open**: the menu closes as before (FR-010 of 002); the closing transition runs.
- **No animation on first page load**: the menus are closed on mount, so nothing animates until the visitor opens one.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The shared module MUST live in `shared/animations/` and be imported through `@shared/animations`. Its
  engine is Motion (`motion`, React API from `motion/react`), mounted once through `MotionProvider` in `AppProviders`.
- **FR-002**: `MotionProvider` MUST use `LazyMotion` with `domAnimation` and `strict`, and `MotionConfig` with
  `reducedMotion="user"`. Animated elements MUST be `m.*` (or `m.create(...)`), never `motion.*`.
- **FR-003**: Timing MUST come from the named springs and durations in `transitions.ts`: `SPRING_PANEL` and `SPRING_ITEM`
  (critically damped, no overshoot), `EXIT` (150ms ease-in), and `STAGGER` (70ms between cards, 80ms before the first).
- **FR-004**: The desktop mega-menu panel MUST mount with `AnimatePresence` and use the `dropdownPanel` variants. It MUST
  stay mounted while it leaves, and be removed only after its exit. While it leaves it MUST be `inert`, `aria-hidden`
  and `data-state="closed"`; while open, `data-state="open"`.
- **FR-005**: The card row MUST be keyed by item id inside `AnimatePresence mode="popLayout"`, so switching items
  removes the old cards with their exit and cascades the new ones (`cardRow` and `cascadeItem`).
- **FR-006**: The cards MUST follow the panel: the row's `animate` MUST follow the panel's presence, so closing fades the
  cards together with the panel.
- **FR-007**: The chevron of each trigger MUST use the `rotateOnOpen` variants (`open` 180 degrees, `closed` 0), with
  `data-state="open"|"closed"` on the rotating element.
- **FR-008**: The mobile dialog MUST use `AnimatePresence` with the `fadeIn` variants, so closing fades it out before it
  is removed.
- **FR-009**: The mobile views (main list and submenu) MUST use `AnimatePresence mode="wait"` with `slideView`, and
  pass the direction as `custom`: `1` when a submenu opens (enter from the right), `-1` for "Regresar" (main list
  enters from the left). The slide is 32px plus opacity, not a full-width slide.
- **FR-010**: The mobile submenu cards MUST cascade through `cardRow` and `cascadeItem`.
- **FR-011**: Under `prefers-reduced-motion` the transforms MUST be disabled (`MotionConfig`); opacity fades MAY remain.
- **FR-012**: `aria-expanded`, the route-change close, the scroll lock, the outside-click close and the dim overlays keep
  their existing behavior. The header dim overlays keep their own 300ms CSS fade (not part of this change).
- **FR-013**: The CSS presets (`presets.ts`) and the stagger helper (`stagger.ts`) MUST NOT exist; nothing else used them.

## Success Criteria *(mandatory)*

- **SC-001**: In Chrome at 1440px, the panel's computed opacity reaches about 0.5 at 130ms after a click on "Subastas",
  and 1 by about 380ms (sampled every frame, see `tasks.md` Phase 8).
- **SC-002**: The cards cascade after the panel: card 1 reaches 0.5 at about 220ms, card 2 about 70ms later.
- **SC-003**: Closing removes the panel after about 270ms, with the cards fading out at the same time.
- **SC-004**: At 375px, the submenu enters with a 32px slide and fades in while "Regresar" brings the list back.
- **SC-005**: With `reducedMotion: reduce`, the transforms stay `none` and only opacity changes.
- **SC-006**: Unit tests for the transitions, the variants, the provider, the app provider and both menus pass;
  `tsc --noEmit` and `eslint` pass; the browser shows no console or page errors.

## Conventions for new animations

1. Add a named spring, duration or variant to `shared/animations/transitions.ts` or `variants.ts`. Use the three labels
   `hidden`, `visible` and `exit` so a parent's label reaches its children.
2. Animate with `m.*` inside `AnimatePresence` for anything that leaves the page. Never use `motion.*`.
3. Springs MUST stay critically damped (damping ratio at or above 1) unless the owner asks for a bounce.
4. Export it from `shared/animations/index.ts`, add a unit test in `shared/animations/__tests__/`, and document it in
   `contracts/animations-api.md`.

## Assumptions

- `motion` 14.14.0 (new runtime dependency, approved by the owner on 2026-11-25). Tailwind is used only for layout
  and colors, not for motion classes.
- Chrome channel for the browser checks. jsdom has no layout or animation: component tests check behavior, not pixels.
- `layout` animations (the card row's width) need the `domMax` feature set (+15.3 KB gzip). Not used; open decision
  for the owner (see `research.md` R2).

## Change log

- **2026-11-25** (042, Motion): Owner feedback: the CSS version still felt rough. The engine is now Motion
  (`motion` 14.14.0): `MotionProvider` (LazyMotion strict, domAnimation; MotionConfig reducedMotion="user") in
  `AppProviders`; springs and durations in `transitions.ts`; variants in `variants.ts`. The desktop panel and mobile
  dialog exit through AnimatePresence, so closing animates out. The CSS presets and the stagger helper were removed.
  The user stories above keep their behavior targets, but their CSS details (class names, 300ms/200ms CSS values,
  `transitionDelay`) are superseded by the FRs and SCs here. See `research.md` R1 to R8 and `tasks.md` Phase 8.

- **2026-11-25** (042): Created the shared module `shared/animations/` (presets, stagger helper, barrel and unit tests).
  The desktop mega-menu panel, its cards and the chevron, and the mobile dialog, submenu and main list now use it. Spec
  created and implemented. See `research.md`.
- **2026-11-25** (042, cascade): Owner feedback: the cards appeared together with the panel and looked rough. The 50ms
  stagger was too small to see, since the cards finished inside the panel's own 300ms fade. Added the `cascadeItem`
  preset (500ms, 16px rise, scale 98%→100%), the `offset` option of `staggerDelay` and the `CASCADE` timing
  (150ms offset, 120ms step). The mega-menu cards and the mobile submenu cards use them. See `research.md` R3.
