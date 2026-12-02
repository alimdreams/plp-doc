# Contract: Server Actions / mutations

This feature introduces **no new Server Action**. Its only mutation (the favorite toggle) is the existing `features/auctions/actions.ts` `addFavorite`/`removeFavorite`, called through the reused `FavoriteButton`/`useFavoriteToggle` (research.md R1). The list itself is a read (Server Component fetch), not an action.
