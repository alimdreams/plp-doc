# Implementation Plan: Compact Auction Card

**Branch**: `040-tarjeta-subasta-compacta` (spec folder only; work on `main`) | **Date**: 2026-11-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/040-tarjeta-subasta-compacta/spec.md`

## Summary

Make the shared `AuctionCard` more compact with three presentational changes:

1. The tag ("del {year} - {state}") moves from the body into an overlay at the bottom-left of the image.
2. "Precio base" and the amount share one centered line, and the footer padding drops from `py-3` to `py-2.5`.
3. The visits count ("{n} Visitas") moves from the body stats row into an overlay at the bottom-right of the image
   (2026-11-25 owner request). Offers and participants stay in the body stats row.

No prop, data, route or link changes.

## Technical Context

**Language/Version**: TypeScript 5, React 19.

**Primary Dependencies**: Next.js 16 App Router (Server Component card, `next/image`), Tailwind CSS v4.

**Storage**: N/A.

**Testing**: Vitest + Testing Library (jsdom); Playwright (Chrome channel) screenshots at 375px and 1440px.

**Target Platform**: Web, all viewports.

**Project Type**: Web application (single Next.js app).

**Performance Goals**: No change. The card stays a Server Component with no new client code.

**Constraints**:
- Imports through path aliases only (038).
- The card's links, heart, relative badge, stats, date, warranty and company are unchanged.

**Scale/Scope**: One component, one test file, plus the spec module.

## Constitution Check

- **Feature-first structure**: changes stay inside `features/auctions/components` and its test. ✅
- **Path aliases only** (038): the component and test import through `@…`. ✅
- **Strict TDD**: the test asserts the overlay placement and the one-line price first, and was seen to fail before the
  change. ✅
- **No new dependencies**. ✅

## Project Structure

### Documentation (this feature)

```text
specs/040-tarjeta-subasta-compacta/
├── spec.md
├── plan.md               # this file
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── auction-card.md
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
features/auctions/
├── components/auction-card.tsx          # tag and visits overlays, one-line price, py-2.5 footer
└── __tests__/auction-card.test.tsx      # placement, one-line price and visits assertions
specs/015-subastas/spec.md               # dated Change log entry
```

## Key Design Decisions (details in research.md)

1. **Overlay inside the existing `relative` wrapper.** The tag is absolutely positioned in the same `div.relative` that
   holds the image link, so it shares the image's box (R1).
2. **`pointer-events-none` on the tag.** A click on the tag falls through to the image link (R1).
3. **One `<p>` for the price line.** The label and the amount are two spans in one flex line, so they never wrap apart
   (R2).
4. **`py-2.5`, not a new layout.** Only the footer padding changes; the button stays as it was (R3).
5. **Visits as a second overlay, bottom-right.** The visits pill reuses the tag's pill style and sits in the same
   wrapper at `bottom-2 right-2`, with `pointer-events-none` (R5).

## Risks

- **Long tags over a small photo.** A long state name can cover part of the photo. Mitigated by `text-xs`, `px-2 py-1`
  and a 90% opaque background.
- **Two pills on one narrow photo.** A long tag and the visits pill can crowd the bottom edge at 375px. Mitigated by
  `text-xs` on both, the 8px insets, and a browser check of the gap (R5).
- **Long amounts at 375px.** A large amount with a long currency label could crowd the line. The amount is
  `text-lg` (down from `text-xl`) and the line wraps as a flex row, which was checked at 375px.

## Complexity Tracking

None: the change is one tag move and one line restructure.
