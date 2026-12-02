# Research: Compact Auction Card

**Date**: 2026-11-25

**Context**: The owner wants `AuctionCard` more compact. Tag and base price are the two blocks that take the most space
for the least information.

## R1 — Where the tag goes

The image already sits inside a `relative` wrapper (`div.relative`) that also holds the relative badge (top-left) and
the heart (top-right). An absolutely positioned tag in that wrapper, at `bottom-2 left-2`, sits on the photo's
bottom-left corner.

- `bg-background/90` keeps the text readable over any photo, the same treatment as the heart's background.
- `pointer-events-none` lets a click on the tag reach the image link underneath. The tag is informational.
- The border stays (`border-border`), since it matches the heart's and the old pill's look.

**Decision**: Overlay the tag inside the existing image wrapper.

**Alternatives considered**:
- Put the tag above the image in the body (today). Rejected: it is the space the owner wants back.
- Put the tag on the image as a link. Rejected: the tag is not a destination, and the owner asked for an overlay only.

## R2 — One line for the base price

Today the label and the amount are two `<p>` blocks stacked in the footer. A single `<p>` with
`flex items-baseline justify-center gap-2` puts them side by side. `items-baseline` keeps the label and the larger
amount on the same text baseline.

The amount drops from `text-xl` to `text-lg`. At `text-xl` the line is tall enough that the saving is lost, and
`text-lg` still reads as the price.

**Decision**: One flex line; label `text-xs text-muted-foreground`, amount `text-lg font-bold text-foreground`.

**Alternatives considered**:
- Keep two lines and only reduce spacing. Rejected: the owner asked for one line.
- Show the label inside the amount's element. Rejected: the label needs its own muted style.

## R3 — Footer padding

The footer padding goes from `py-3` to `py-2.5`. This is the only spacing change. The "Participar" button keeps its
`mt-2`, `py-2` and border, because the owner asked that the button not change.

**Decision**: `py-2.5` on the footer.

## R4 — Testing approach

jsdom does no layout, so the test asserts structure:
- the tag has `data-slot="card-tag"`, sits in the same `div.relative` as the image, is outside the title, and has
  `pointer-events-none`;
- the "Precio base" label and the amount share one parent `<p>`;
- the visits text has `data-slot="card-visits"`, sits in the same `div.relative`, is absent from the body stats
  `<p>`, and is not rendered when `visits` is null.

Placement and the one-line look are checked in a browser at 375px and 1440px (quickstart §2).

## R5 — Visits over the image (2026-11-25)

The owner asked for the visits count ("459 Visitas") on the photo, at the bottom-right. It reuses R1's approach: an
absolute pill in the same `div.relative`, at `bottom-2 right-2`, with the tag's pill style (`bg-background/90`,
`rounded-md`, border, `px-2 py-1`, `text-xs`) and `pointer-events-none`. The `Eye` icon moves with it.

- The body stats row keeps offers and participants. Without visits and with `showOfferStats` false, the row is empty
  and stays omitted (the existing rule).
- Kinds `multiple` (`showOfferStats` false) still show visits, now on the photo rather than in the body.

**Decision**: Overlay the visits pill bottom-right, in the same wrapper.

**Alternatives considered**:
- Keep visits in the body stats row. Rejected: the owner asked to move it onto the image.
- Put visits at the top-right, next to the heart. Rejected: the owner asked for the bottom-right, and the heart keeps
  that corner.

**Browser check (2026-11-25)**: At 375px the tag spans x 25–109 and the visits pill x 254–350 (image x 17–358); the
pills do not overlap, and the visits pill's right edge is 8px from the image's right edge. At 1440px the gap between
the pills is about 118px.
