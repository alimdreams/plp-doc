# Data Model: Compact Auction Card

**Date**: 2026-11-25

This feature has **no data change**. It does not add, rename or remove fields in `AuctionItem`, the API mappers, the
database or any request. It only changes where existing values render.

## Values used (unchanged)

| Field | Used for | Change |
|---|---|---|
| `year` | Tag ("del {year}") | none; now rendered over the image |
| `operationStateName` | Tag (state) | none; now rendered over the image |
| `visits` | Visits overlay (`{visits} Visitas`) | none; moved from the body stats row to the image's bottom-right |
| `basePrice` | Price line amount | none; now on the same line as the label |
| `currency` | Price line amount format | none |

## Derived values (unchanged rules)

`tagOf(auction)` still returns `del {year} - {state}`, with either piece omitted when unknown, or `null` when both are
missing. The tag is rendered only when it is not `null`.

The visits overlay renders only when `visits` is not `null`. `offers` and `participants` still feed the body stats row,
gated by `showOfferStats`.
