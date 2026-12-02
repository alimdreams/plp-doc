# Research: Mis subastas (`/admin/mis-subastas`)

No `NEEDS CLARIFICATION` remain in the Technical Context; this file records the reuse/new-code decisions found by reading the existing codebase before design.

## R1 — Favorite heart: reuse as-is

**Decision**: reuse `FavoriteButton` and `useFavoriteToggle` unchanged from `features/auctions` (`components/favorite-button.tsx`, `hooks/use-favorite-toggle.ts`). Supply `target: { kind: "list", uid: <auction id as string>, queryKey: myAuctionsQueryKey() }`.

**Rationale**: the component already handles guest → `/auth/login` link, optimistic toggle, in-flight `aria-busy`, and its own failure toast (`sonner`) with no extra wiring. Building a second favorite implementation for one more list would duplicate ~120 lines and a second set of tests for no behavioural difference (map §3.3, §9.7 — heart mechanics are identical to the public cards).

**Alternatives considered**: a page-local favorite hook — rejected, pure duplication; extending `AUCTION_KINDS`' card config to add a "my-auctions" variant — rejected, this page has no `AuctionCard`/kind-registry item today (`auctionKindBySlug` resolves list-page slugs, not this admin page).

## R2 — Gallery modal: wrap the existing `Gallery` in `Dialog`

**Decision**: reuse `features/auctions/components/detail/gallery.tsx` (Swiper-based, already returns `null` when `images.length === 0`) inside the existing `components/ui/dialog` (`Dialog`/`DialogContent`), opened from a card's cover image only when `images.length > 0`.

**Rationale**: `Gallery` already implements navigation, thumbnails and the "nothing renders without images" rule the spec requires (FR-007); no new Swiper wiring. `Dialog` is the same primitive already used for confirm/alert dialogs in 023/024, so `disableClose`-style behaviour (Esc/backdrop close it, matching the legacy §2.3) is free.

**Alternatives considered**: a bespoke modal — rejected, redundant with an existing, already-tested primitive.

## R3 — Money format: reuse `formatUsd` (fixed 2 decimals)

**Decision**: `formatUsd` from `features/auctions/lib/money.ts` for both "Última oferta recibida" and the outcome pill amount (spec Clarifications: fixed 2-decimal, replacing the legacy's bare `number` pipe).

**Rationale**: this is exactly the "Guarantees / price slider" convention (`USD 200.00`) already used elsewhere in `features/auctions`; importing it keeps one money-formatting source of truth for the auctions domain instead of a third `lib/money.ts` copy (billing-history and recover-balance each have their own only because they format PEN/mixed-currency amounts differently; this page is USD-only, same as the auctions domain).

## R4 — Kind badge: small local config, not a shared-feature change

**Decision**: a local `features/my-auctions/badge.ts` maps `type` (`1`/`2`/`3`) to `{ label, background, foreground }` per map §2.1 (`Online` `#e1fe2f`/`#23252e`, `Sobre cerrado` `#353845`/`#e1fe2f`, `Múltiple` `#2556f0`/`#ffffff`), independent from `AUCTION_KINDS` (a route/data-source registry for the public list pages, not a visual badge palette).

**Rationale**: `AUCTION_KINDS` describes list routes, API prefixes and per-kind card behaviour flags for the *public* collection pages; it has no colour tokens and adding them there would leak an admin-only visual concern into a shared cross-feature registry for one consumer. A three-entry local map is simpler and keeps `features/auctions` untouched (Principle II: one entry point per feature, no reaching into another feature's internals).

## R5 — Data fetch: one server read, React Query for client mutations only

**Decision**: the list itself is read once per navigation on the server (Server Component, `no-store`, mirrors 022/025's read-then-render), passed to a client `MyAuctionsGrid` that owns only the favorite-toggle's optimistic cache (via `useFavoriteToggle`'s `queryKey`). No client-side refetch/pagination logic — the endpoint returns everything in one array (map §0, §4) and the spec keeps it flat (Clarifications).

**Rationale**: matches constitution Principle III (Server Components by default) and every prior admin list page; avoids inventing a client data-fetch layer for an endpoint that has no query parameters to drive one.

## R6 — API mode switch

**Decision**: `MY_AUCTIONS_API_MODE`, same two-state contract as `PROFILE_API_MODE`/`RECOVER_API_MODE`/`BILLING_API_MODE` (`live` only together with `AUTH_API_MODE=live`; anything else → deterministic mock, no external call).

**Mock fixture set** (FR-012): 6 rows covering — one Online with `total_offers`, one Sobre cerrado (no offers stat), one Múltiple (no offers stat), one won (`is_winner: true`), one lost, one with an empty `auction_media.images` array (no gallery affordance), and one row missing `fee`/`auction_media` entirely (defensive-mapper case, FR-011).

## R7 — Error/loading/empty states

**Decision**: reuse the exact pattern already shipped in `features/account-statement` (`StatementError`, `Reintentar` → `router.refresh()`) for the failed-load state, a `Skeleton`-based grid for loading, and a small styled empty-state component (not a bare unstyled `<li>`) for zero results — all new, small, page-local components; no shared "list state" abstraction is introduced across features (Principle II), matching how 022/025 each keep their own error/skeleton components despite the visual similarity.
