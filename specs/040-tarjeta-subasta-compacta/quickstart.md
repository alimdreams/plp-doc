# Quickstart: Validate the Compact Auction Card

## Prerequisites

- Dependencies installed (`npm install`).
- A dev server on `http://localhost:3000` (`npm run dev`) for the manual check.

## 1. Static checks and tests

```bash
npx vitest run features/auctions/__tests__/auction-card.test.tsx
npx vitest run features/auctions features/home features/favorites
npx tsc --noEmit
npx eslint features/auctions
```

## 2. Browser check

For each viewport, 375×812 (mobile) and 1440×900 (desktop), on `/`:

1. The first card with a tag shows the tag over the photo, at its bottom-left corner.
2. The tag does not cover the relative badge (top-left) or the heart (top-right).
3. The card body starts with the title.
4. "Precio base" and the amount are on one centered line, the label first.
5. "Participar" sits below the price line, unchanged.
6. Clicking the tag opens the auction, because the tag does not intercept clicks.
7. The visits count ("n Visitas") shows over the photo at its bottom-right corner, and the body stats row shows only
   offers and participants.
8. At 375px the tag and the visits pill do not overlap. Each pill's outer corner sits 8px from the image's corner.
9. Clicking the visits pill opens the auction, because it does not intercept clicks.

A scripted version of steps 7–8 (bounding boxes and a screenshot of the first card with both pills) is in the
scratchpad of the 2026-11-25 session, `card-visits-check.mjs`.
