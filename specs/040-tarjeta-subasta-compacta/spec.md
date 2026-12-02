# Feature Specification: Compact Auction Card

**Feature Branch**: `040-tarjeta-subasta-compacta` (spec folder only; work stays on `main`)

**Created**: 2026-11-25

**Status**: Implemented

**Input**: Owner (2026-11-25): "El componente AuctionCard necesitamos compactar la información, por ejemplo: usado que
vaya debajo (bottom de la imagen), precio base y el monto en una sola línea." Owner (2026-11-25, later): "la cantidad
de: 459 Visitas también colocar en la imagen inferior derecha".

## Context

`AuctionCard` (015-subastas) is shared by the home sections, the auction lists, the collections and the favorites. Its
body stacked four blocks before the title and the footer: the tag pill ("del 2014 - Salvamento"), the title, the stats,
the date, the warranty and the company. The footer then split "Precio base" (small, centered) from the amount (large,
centered) across two lines.

The owner wants the card more compact. The tag moves onto the photo, the visits count moves onto the photo too
(bottom-right), and the base price fits on one line.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tag over the image (Priority: P1)

A visitor sees the auction's tag ("Usado", "del 2014 - Salvamento") as an overlay on the bottom-left corner of the
photo, not as a pill in the body.

**Independent Test**: Render `AuctionCard` with a year and an operation state. The tag is inside the same container as
the image, and the title is not.

**Acceptance Scenarios**:

1. **Given** an auction with a year and a state, **When** the card renders, **Then** the tag sits over the image at its
   bottom-left corner (`bottom-2 left-2`), on a readable background.
2. **Given** the tag overlay, **When** the visitor clicks where it sits, **Then** the click reaches the image link
   (`pointer-events-none`).
3. **Given** the card body, **When** it renders, **Then** it starts with the title. The tag is not in the body.

### User Story 2 - Base price on one line (Priority: P1)

The visitor reads "Precio base" and the amount on a single centered line, label first.

**Independent Test**: The "Precio base" label and the formatted amount share one parent element.

**Acceptance Scenarios**:

1. **Given** a base price, **When** the card renders, **Then** the label and the amount are in the same line, the label
   first, the amount bold.
2. **Given** no base price, **When** the card renders, **Then** the label still renders and no amount is shown (as
   before).
3. **Given** the footer, **When** it renders, **Then** "Participar" stays below the price line, unchanged.

### User Story 3 - Visits over the image (Priority: P1)

A visitor sees the auction's visits count ("459 Visitas") as an overlay on the bottom-right corner of the photo, not in
the body's stats row. Offers and participants stay in the body.

**Independent Test**: Render `AuctionCard` with visits, offers and participants. The visits text is inside the image
container, in an element with `data-slot="card-visits"`, and the offers and participants are still in the body.

**Acceptance Scenarios**:

1. **Given** an auction with a visits count, **When** the card renders, **Then** the count sits over the image at its
   bottom-right corner (`bottom-2 right-2`), on the same pill style as the tag, with the eye icon before the text.
2. **Given** the visits overlay, **When** the visitor clicks where it sits, **Then** the click reaches the image link
   (`pointer-events-none`).
3. **Given** `showOfferStats`, **When** the card renders, **Then** the body stats row shows offers and participants,
   and no visits. **Given** no offers, participants or visits, **Then** the stats row is omitted.
4. **Given** a null visits count, **When** the card renders, **Then** there is no visits overlay.

### Edge Cases

- An auction with no year and no state has no tag, so there is no overlay.
- A long tag on a narrow card may wrap inside its pill; the overlay stays at the image's bottom-left.
- Tag and visits overlays share the image's bottom edge. At 375px the two pills must not overlap; the gap is checked in
  a browser (SC-003).
- The heart and the relative badge keep their corners (top-right and top-left).
- Kinds `auctions`, `sealed` and `multiple` share the same card, so the change applies to all of them.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The tag MUST render inside the image container (`div.relative`), absolute at `bottom-2 left-2`, with
  `pointer-events-none`, a `bg-background/90` background, `rounded-md`, `px-2 py-1`, `text-xs` and `text-foreground`.
  It MUST carry `data-slot="card-tag"`.
- **FR-002**: The card body MUST NOT render the tag.
- **FR-003**: "Precio base" and the amount MUST be in one `<p>` with `flex items-baseline justify-center gap-2`. The
  label keeps `text-xs text-muted-foreground`. The amount is `text-lg font-bold text-foreground`.
- **FR-004**: When `basePrice` is null, the label MUST render and no amount MUST render.
- **FR-005**: The footer padding MUST be `py-2.5` (was `py-3`). The "Participar" link MUST NOT change.
- **FR-006**: Nothing else in the card changes: heart, relative badge (top-left), date, warranty, company and links.
- **FR-007**: The visits count MUST render inside the image container (`div.relative`), absolute at `bottom-2 right-2`,
  with `pointer-events-none`, `inline-flex items-center gap-1`, `bg-background/90`, `rounded-md`, a border, `px-2 py-1`,
  `text-xs` and `text-foreground`. It MUST carry `data-slot="card-visits"`, an `Eye` icon (`size-3.5`, `aria-hidden`)
  and the text `${visits} ${copy.visits}`. It MUST NOT render when `visits` is null.
- **FR-008**: The body stats row MUST NOT render visits. It keeps offers and participants (only when `showOfferStats`)
  and is omitted when it has no items.

## Success Criteria *(mandatory)*

- **SC-001**: In a browser at 375px and 1440px, the tag's bottom-left corner sits 8px from the image's bottom-left
  corner, and the label and amount share one line.
- **SC-002**: Type checking, lint and the consumer test suites (`features/auctions`, `features/home`,
  `features/favorites`) pass.
- **SC-003**: In a browser at 375px and 1440px, the visits pill's bottom-right corner sits 8px from the image's
  bottom-right corner, and the tag and visits pills do not overlap.

## Assumptions

- The tag keeps its text and its rule (`del {year} - {state}`, either piece omitted when unknown). Only its placement
  changes.
- The owner's phrase "usado" is an example of the tag's content (the value comes from `operationStateName` and `year`).
  The card does not hard-code the word "Usado".

## Change log

- **2026-11-25**: Spec created and implemented.
  - The tag moved from the body to an overlay on the image's bottom-left corner.
  - "Precio base" and the amount share one line; the footer padding went from `py-3` to `py-2.5`.
  - Files: `features/auctions/components/auction-card.tsx`, `features/auctions/__tests__/auction-card.test.tsx`.
- **2026-11-25** (visits): Owner request "la cantidad de: 459 Visitas también colocar en la imagen inferior derecha".
  - The visits count moved from the body stats row to an overlay on the image's bottom-right corner
    (`data-slot="card-visits"`, same pill style as the tag, `Eye` icon). Offers and participants stay in the body.
  - Added User Story 3, FR-007, FR-008 and SC-003.
  - Files: `features/auctions/components/auction-card.tsx`, `features/auctions/__tests__/auction-card.test.tsx`.
