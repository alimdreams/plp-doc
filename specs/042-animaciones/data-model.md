# Data Model: Motion state

No persisted data. The motion state is derived from the existing menu store (`features/layout/stores/use-layout-menu-store.ts`):

| State | Source | Drives |
|---|---|---|
| Open desktop item | `activeDropdownId` | whether `NavPanel` is mounted; which card row is keyed |
| Presence of the panel | `useIsPresent()` inside `NavPanel` | `animate` of the card row (`visible` / `exit`); `inert`, `aria-hidden`, `data-state` |
| Chevron state | `activeDropdownId === item.id` | the chevron's `data-state` and the `rotateOnOpen` target |
| Mobile dialog | `isMenuOpen` | whether the dialog is mounted (`fadeIn` in and out) |
| Mobile view | `activeMobileSubmenuId` | which view is mounted (`main` or the item id), and the direction (`1` or `-1`) |

No new store fields were added. `renderedItem` (the CSS keep-alive state) was removed; `AnimatePresence` keeps the
leaving panel mounted instead.
