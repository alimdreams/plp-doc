# Contract: Server Actions / mutations

## `loadMoreFavorites({ page })`

Mirrors `features/billing-history/actions.ts`'s `loadMoreInvoices` exactly: re-reads the session from the httpOnly cookie (never trusts the client), validates `page` is an integer `>= 2` (else `{ok:false, kind:"unknown"}` without calling the API), fetches that page by number (never follows a `next` URL from a payload), and returns `{ok:true, items, hasNext}` on success or `{ok:false, kind:"unauthenticated"}` on a rejected session (clearing it via the shared `handleUnauthorized`).

## Favorite toggle

No new action: the heart reuses `features/auctions/actions.ts`'s existing `addFavorite`/`removeFavorite` unchanged, through the reused `FavoriteButton`/`useFavoriteToggle` (research R4).
