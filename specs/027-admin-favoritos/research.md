# Research: Favoritos (`/admin/favoritos`)

No `NEEDS CLARIFICATION` remain; this file records the reuse/new-code decisions found by reading the existing codebase before design.

## R1 — Card rendering: reuse `AuctionCard` + `AUCTION_KINDS` wholesale

**Decision**: render each favorite with the exact `AuctionCard` component and `AUCTION_KINDS` config already used by `CollectionCards` (`features/auctions/components/collection/collection-cards.tsx`, built for 018-020's curated collections — a mixed-kind grid is exactly this page's shape too).

**Rationale**: `AuctionCard` takes `kind`, `auction`, `renderedAt`, `timeWording`, `showOfferStats`, `heart`, `heartSlot` as plain props (`features/auctions/components/auction-card.tsx`); nothing here needs a favorites-specific card. This directly fixes the legacy's card-type bug (map §9.1: every favorite rendered/linked as online) for free, since `auctionDetailUrl(kind, uid)` already picks the right route per kind.

## R2 — Kind discrimination: reuse `auctionKindOfType`

**Decision**: reuse `auctionKindOfType(type)` from `features/auctions/collection-mappers.ts` verbatim (`2`→sealed, `3`→multiple, anything else→online) to turn each favorite row's `type` into an `AuctionKind`.

**Rationale**: this is the same discriminator convention already built and tested for the curated-collection endpoints (018-020), which are the closest existing analog to "one endpoint, mixed kinds, discriminated by a `type` field". The favorites payload's exact `type` location is unverified (map §9.5/§9.1) — the mapper (data-model §2) checks the row's own `type` first, then a nested `auction.type`, defaulting to online either way (never throws, never drops the row).

## R3 — Auction fields: reuse `mapAuctionItem`

**Decision**: the nested auction object is mapped with the existing `mapAuctionItem` (`features/auctions/mappers.ts`), unchanged — it already reads a `liked` field into `favoriteId` (line ~80), which is exactly the seed value FR-006 needs for each card's heart. No new auction-field mapper is written.

**Rationale**: the wire shape of an `Auction` nested inside a favorite record is documented (map §4) as the same `Auction` shape used everywhere else in this domain (`auctions.md` §2.3/§2.4); reusing the mapper keeps one source of truth for that shape instead of a second, favorites-only copy.

## R4 — Heart: reuse `FavoriteButton`/`useFavoriteToggle`, always interactive

**Decision**: every card passes `heart="interactive"` and a `heartSlot` of `<FavoriteButton auctionId={...} favoriteId={...} target={{kind:"list", uid, queryKey: favoritesQueryKey()}} />`, regardless of `AUCTION_KINDS[kind].card.heart` (which is `"none"` for sealed elsewhere in the site) — a page-local override, not a change to `AUCTION_KINDS` itself.

**Rationale**: `AUCTION_KINDS.sealed.card.heart === "none"` exists because a guest browsing the public sealed list has no session to favorite with; here every visitor is signed in and every card already is a favorite, so the constraint that motivated hiding the heart elsewhere does not apply. Changing `AUCTION_KINDS` itself would incorrectly turn sealed hearts on everywhere else too.

## R5 — Live removal: filter by `favoriteId`, not a bespoke "remove" event

**Decision**: the client grid keeps its own list of favorite items in state (seeded from the server), each one's card reading its current `favoriteId` from the shared React Query cache key used by `useFavoriteToggle` (same mechanism `CollectionCards` already relies on for heart state); when an item's `favoriteId` becomes `null` after a successful removal, the grid filters it out.

**Rationale**: every item on this page starts favorited by definition, so "became un-favorited" and "should be removed from this page" are the same event — no new "remove" callback plumbing is needed beyond reading the toggle's own resulting state (research R7 of the source map's own suggestion).

## R6 — Pagination: server first page + a "Ver más" Server Action, mirroring 025

**Decision**: `GET /favorites/?page=1` on the server for the initial render; a `loadMoreFavorites({page})` Server Action (mirrors `features/billing-history/actions.ts`'s `loadMoreInvoices` exactly: re-reads the session, validates `page` is an integer >= 2, fetches by page number — never follows the payload's `next` URL directly) appends further pages client-side.

**Rationale**: the endpoint returns the standard DRF `{count, next, previous, results}` envelope (map §4, R3); the legacy simply never reads past page 1. This is the same shape and fix already applied by 022/025 for their own lists.

## R7 — Grid layout: reuse `CollectionCards`' Tailwind breakpoints

**Decision**: `grid-cols-1 min-[768px]:grid-cols-2 min-[992px]:grid-cols-3 min-[1200px]:grid-cols-4`, copied from `CollectionCards`, instead of the legacy's fluid `auto-fill, minmax(290px,1fr)`.

**Rationale**: visual consistency with every other auction grid already migrated (018-020); the legacy's fluid grid is unique to this one page for no evident reason (map §9.6, an open recommendation).

## R8 — API mode switch

**Decision**: `FAVORITES_API_MODE`, same two-state contract as the sibling admin switches (`live` only together with `AUTH_API_MODE=live`; anything else → deterministic mock). This governs only the **list read** (`GET /favorites/`); the heart's add/remove calls already live under the existing `AUCTIONS_API_MODE` switch (`features/auctions/mode.ts`) and are not duplicated here.

**Mock fixture set** (FR-011): two pages (to exercise "Ver más"), mixing all three kinds across both pages, including at least one sealed and one multiple favorite (to prove R1/R4's interactive-heart-on-every-kind fix) and one row with a missing/unrecognised `type` (to prove the online-default fallback, FR-010).
