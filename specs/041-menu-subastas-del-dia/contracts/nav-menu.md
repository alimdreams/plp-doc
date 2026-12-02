# Contract: Nav Menu Hidden Submenu Entries

**Components**: `SiteHeader` (`features/layout/components/site-header.tsx`), `NavMenu`
(`features/layout/components/nav-menu.tsx`), `MobileMenu` (`features/layout/components/mobile-menu.tsx`).

**Server helper**: `hasTodayAuctions()` (`features/auctions/has-today-auctions.ts`, re-exported from
`features/auctions/server.ts`).

## Props

| Component | Prop | Type | Default |
|---|---|---|---|
| `SiteHeader` | `hiddenSubmenuIds` | `readonly string[]` | none (no entries hidden) |
| `NavMenu` | `hiddenSubmenuIds` | `readonly string[]` | shared empty list |
| `MobileMenu` | `hiddenSubmenuIds` | `readonly string[]` | shared empty list |

Each id names a submenu entry (`SubmenuCategory.id`). The only id used today is `subastas-del-dia`.

## Layout contract

Both `app/(public)/layout.tsx` and `app/(admin)/layout.tsx`:

```tsx
const hiddenSubmenuIds = (await hasTodayAuctions()) ? [] : [TODAY_AUCTIONS_SUBMENU_ID];
<SiteHeader hiddenSubmenuIds={hiddenSubmenuIds} />
```

## Helper contract

| Read outcome | Returns |
|---|---|
| `fetchAuctionCollection("today")` → `success`, `items.length > 0` | `true` |
| `success`, `items.length === 0` | `false` |
| `error` (or any other status) | `true` |

The helper reads no cookies and uses only the cached `fetchAuctionCollection` (tag `auctions:collection:today`).

## Filter contract

`visibleNavItems(items, hiddenSubmenuIds)`:

- returns the items unchanged when `hiddenSubmenuIds` is empty;
- removes each submenu entry whose `id` is listed;
- removes an item whose submenu is empty after that;
- keeps items with `submenu: null`;
- never mutates its input.

## Rendering contract

| Condition | Desktop "Vehículos" | Mobile "Vehículos" |
|---|---|---|
| No prop, or `[]` | Seminuevos, Siniestrados, Subastas del día | Same |
| `["subastas-del-dia"]` | Seminuevos, Siniestrados | Same |
| Every entry hidden | "Vehículos" item not rendered | Same |

"Subastas" and the top-level links are never affected.
