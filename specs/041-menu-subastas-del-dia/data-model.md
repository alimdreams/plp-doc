# Data Model: Hide "Subastas del día" When Empty

**Date**: 2026-11-25

This feature adds no persisted data and no API field. It adds one derived boolean and one list of ids, both computed per
render.

## Values used (unchanged)

| Source | Field | Used for |
|---|---|---|
| `AuctionCollection` (`features/auctions/types.ts`) | `items` | `hasTodayAuctions`: `items.length > 0` |
| `NavItem` / `SubmenuCategory` (`features/layout/types.ts`) | `id`, `submenu` | `visibleNavItems`: filter by submenu `id` |

## New values

| Name | Type | Where | Meaning |
|---|---|---|---|
| `TODAY_AUCTIONS_SUBMENU_ID` | `"subastas-del-dia"` | `features/layout/constants.ts` | The submenu id of "Subastas del día" |
| `hasTodayAuctions()` | `Promise<boolean>` | `features/auctions/has-today-auctions.ts` | `false` only for a successful read with zero items |
| `hiddenSubmenuIds` | `readonly string[]` | `SiteHeader`, `NavMenu`, `MobileMenu` props | Submenu ids to leave out; default is the shared empty list |
| `visibleNavItems(items, hiddenIds)` | `NavItem[]` | `features/layout/lib/visible-nav-items.ts` | `items` with the hidden submenu entries removed; emptied items dropped |

## Rules

- Hidden ids come from the layout, one per render: `[]` when the collection has auctions or the read fails, otherwise
  `["subastas-del-dia"]`.
- An item with `submenu: null` is never removed.
- An item whose `submenu` becomes empty is removed from the menu. The input array is never mutated.
