# Research: Hide "Subastas del día" When Empty

**Date**: 2026-11-25

**Context**: The "Vehículos" menu links to `/subastas-del-dia` even when the "today" collection is empty, and the page then
shows "No hay resultados". The owner wants the entry hidden in that case.

## R1 — Where the emptiness check lives

`fetchAuctionCollection("today")` (`features/auctions/client.ts`) already reads the collection through the Data Cache
with `revalidate: LIST_REVALIDATE_SECONDS` and tag `auctions:collection:today` (`auctionCollectionTag`). The page reads
it too. Calling the same function from the layouts shares that cache entry and that tag, so the check needs no new
endpoint and no new cache rule. The Revalidation catalog already maps `today` to `/subastas-del-dia`
(`features/revalidation/catalog.ts`), so a revalidation of that tag refreshes the menu too.

`features/auctions/server.ts` is the server-only entry point, and only `app/` imports it. The layouts live in `app/`, so
they may import from it.

**Decision**: `hasTodayAuctions()` in `features/auctions/has-today-auctions.ts`, re-exported from `server.ts`.

**Alternatives considered**:
- A new layout-side loader in `features/layout/server.ts`. Rejected: the file does not exist, and the logic belongs
  with the collection.
- A client-side fetch from the menu. Rejected: it adds a request on every visit, shows the entry on first paint, and
  needs a client-side cache.

## R2 — What counts as "no auctions"

| Read outcome | Result | Why |
|---|---|---|
| Success, `items.length === 0` | `false` (hide) | The page would show "No hay resultados". |
| Success, `items.length > 0` | `true` (show) | There is something to show. |
| Error (network, 5xx, bad shape) | `true` (show) | A transient failure must not hide navigation. |

**Decision**: Only the first row hides the entry.

## R3 — How the flag reaches the menus

The layouts are server components. `SiteHeader` is a client component that renders `NavMenu` (desktop) and `MobileMenu`
(mobile). Passing a serialisable prop is the smallest change.

**Decision**: `hiddenSubmenuIds: readonly string[]`, computed in each layout as
`(await hasTodayAuctions()) ? [] : [TODAY_AUCTIONS_SUBMENU_ID]`, passed to `SiteHeader`, which passes it to both menus.

**Alternatives considered**:
- A boolean `showTodayAuctions`. Rejected: the owner asked for a data-driven filter, and a list of ids serves any
  future entry without a new prop.
- A zustand store set from the layout. Rejected: it needs an effect to hydrate and a flash of the wrong menu on first
  paint.

## R4 — Filtering

`visibleNavItems(items, hiddenIds)` is a pure function in `features/layout/lib/visible-nav-items.ts`. It returns
`[...items]` when nothing is hidden. Otherwise it filters each `submenu` and drops an item whose submenu becomes empty.
Items without a submenu are kept. The input is not mutated.

**Decision**: pure function, unit-tested in isolation.

## R5 — Keeping the desktop menu stable

`NavMenu` keeps the last-opened item in state and compares the current item by identity during render
(`activeItem !== previousActiveItem`). A filter that built a new object on every render would make that comparison fail
on every render and loop ("Too many re-renders"). Two changes avoid it: the filtered list is memoized on
`hiddenSubmenuIds`, and the default for the prop is one shared empty array (`NO_HIDDEN_IDS`), so the default keeps the
same identity.

## R6 — Testing approach

- `visibleNavItems`: unit tests for no hidden ids, a hidden entry, an emptied item, items without a submenu, unknown ids,
  and no mutation.
- `hasTodayAuctions`: a mocked `fetchAuctionCollection` for the three outcomes, and a check that it reads `"today"`.
- `NavMenu`, `MobileMenu`, `SiteHeader`: rendered with and without the prop.
- Layouts: `site-layouts.test.tsx` mocks `hasTodayAuctions` and checks the prop reaching `SiteHeader`, for both states.
  The admin shell test awaits the async layout.
- The live check runs in a browser (quickstart §2).
