# Contract: Compact Auction Card

**Component**: `AuctionCard` (`features/auctions/components/auction-card.tsx`), rendered by the home sections, the
auction lists, the collections and the favorites.

## Props

Unchanged. `kind`, `auction`, `renderedAt`, `timeWording`, `showOfferStats`, `heart`, `heartSlot`.

## Rendering contract

| Aspect | Contract |
|---|---|
| Root | One `<li>` with the same border, radius and shadow as before. |
| Image wrapper | `div.relative` holding the image link, the relative badge, the heart or heart slot, and the tag. |
| Tag | `<span data-slot="card-tag">` inside the image wrapper. Classes: `pointer-events-none absolute bottom-2 left-2 rounded-md border border-border bg-background/90 px-2 py-1 text-xs text-foreground`. Rendered only when the tag text is not `null`. |
| Visits overlay | `<span data-slot="card-visits">` inside the image wrapper, rendered only when `visits` is not null. Classes: `pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md border border-border bg-background/90 px-2 py-1 text-xs text-foreground`. Child 1: `Eye` icon (`size-3.5`, `aria-hidden="true"`). Child 2: `<span>` with `${visits} ${copy.visits}`. |
| Body | Starts with the title (`h3`). The body never renders the tag or the visits. |
| Stats row | One `<p class="flex flex-wrap items-center gap-x-3 gap-y-1">` with offers and participants (only when `showOfferStats`). Omitted when it has no items. |
| Price line | One `<p class="flex items-baseline justify-center gap-2">`. Child 1: label span (`text-xs text-muted-foreground`, `copy.basePrice`). Child 2 (only when `basePrice` is not null): amount span (`text-lg font-bold text-foreground`). |
| Footer | `border-t border-border px-4 py-2.5`, with the "Participar" link below the price line, unchanged. |

## Unchanged

- Relative badge (top-left) and its wording rules.
- Heart: decorative (`data-testid="card-heart"`, top-right) or the interactive slot.
- Date, warranty, company and every link (image, "Participar") and their `href`.
