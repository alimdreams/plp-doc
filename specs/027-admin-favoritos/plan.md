# Implementation Plan: Favoritos (`/admin/favoritos`)

**Branch**: `027-admin-favoritos` (no git branch is created) | **Date**: 2026-09-26 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/027-admin-favoritos/spec.md`; source map `specs/_source-maps/admin-favoritos.md`.

## Summary

Migrate the legacy "Favoritos" page: a private, server-guarded, `noindex` page with a header and a paginated grid of the visitor's favorited auctions, each rendered with the same kind-aware card used by the public auction lists — fixing the legacy's card-type bug (every favorite rendered as online, linking to the wrong detail route for closed/multiple auctions) and its silent one-page-only truncation. It reuses the `(admin)` route group, the `proxy.ts` guard, `/api/auth/expired` and the session handling of 021, and — like 026 — reuses existing pieces from `features/auctions` wholesale (`AuctionCard`, `AUCTION_KINDS`, `auctionKindOfType`, `mapAuctionItem`, `FavoriteButton`/`useFavoriteToggle`) rather than re-implementing a favorites-specific card. The first page is read on the server; a "Ver más" Server Action (mirroring 025's) appends further pages; removing a favorite here takes the card out of the grid immediately. Everything sits behind a `FAVORITES_API_MODE` switch with a deterministic mock (the heart's own add/remove calls stay under the existing `AUCTIONS_API_MODE`).

## Technical Context

**Language/Version**: TypeScript strict, Next.js 16.3 (App Router, `proxy.ts`), React 19.2

**Primary Dependencies**: `@tanstack/react-query` (via the reused `useFavoriteToggle`), existing UI kit (`components/ui/skeleton`, `button`); no new dependency

**Storage**: none; session in the httpOnly `plp_session` cookie; the mock is stateful only for the favorite id per row (in-memory per session token, same convention `useFavoriteToggle`'s mock support already expects)

**Testing**: vitest + Testing Library, Playwright (`e2e/favoritos.spec.ts`, against `next start -p 4200` with mock env), Lighthouse mobile

**Target Platform**: web (desktop + mobile), Node server runtime

**Project Type**: web application (single Next.js app)

**Performance Goals**: one server read per navigation for the first page; "Ver más" fetches by page number, no client waterfall beyond that explicit action

**Constraints**: browser never talks to the API and never sees the token; only `:4200` for servers in this delivery; production accounts never touched

**Scale/Scope**: 1 page, ~6 new components (skeleton, error, empty state, grid, "Ver más" wiring, a thin favorites-card wrapper around the reused `AuctionCard`+`FavoriteButton`), 1 new Server Action (`loadMoreFavorites`; the heart itself reuses existing actions), 1 redirect rule, mock backend with 2 fixture pages, env row

No NEEDS CLARIFICATION remain (see [research.md](./research.md)).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status |
|---|---|
| I. Fixed stack | Pass: no new library; reuses `@tanstack/react-query` already in the stack via `features/auctions`. |
| II. Feature folder with one public entry | Pass: `features/favorites/index.ts` (client-safe) + `server.ts` (server-only, only `app/` imports it). It imports `AuctionCard`, `AUCTION_KINDS`, `auctionKindOfType`, `mapAuctionItem`, `FavoriteButton`, `useFavoriteToggle` from `features/auctions`'s public entry — the same documented cross-feature reuse pattern established by 026 (`features/my-auctions`) for the same domain, not a reach into another feature's internals. |
| III. Server Components by default | Pass: page, header and the first page's server-rendered cards are server components; `"use client"` only on the favorite heart (already client, unchanged), the "Ver más" button, and the retry button. |
| IV. Explicit states, typed client, centralized 403 | Pass: `FavoritesResult`/`MoreFavoritesResult` discriminated unions (data-model §2), `handleUnauthorized`/`/api/auth/expired` reused from 021/025. |
| V. httpOnly cookies, guard in `proxy.ts` for `/admin/*` | Pass: 021 design, no changes. |
| VI. Next 16 mechanics | Pass: no `searchParams` read by the page itself (pagination is client-driven via the Server Action, not a URL param, since there is no shareable filter state here); no `"use cache"` on private data; the private fetch is `no-store`. |
| Env table | Amendment: `FAVORITES_API_MODE` row (constitution 1.1.14 → 1.1.15) and `env.example`, appended after 026's entry. |

Re-check after design: no violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/027-admin-favoritos/
├── plan.md  research.md  data-model.md  quickstart.md  tasks.md
├── contracts/ pages.md  api.md  actions.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
app/(admin)/admin/favoritos/
├── page.tsx                      # guard + load + <FavoritesPage>, noindex metadata
├── loading.tsx                   # <FavoritesSkeleton>
└── __tests__/page.test.tsx  loading.test.tsx
next.config.ts                    # + redirect /admin/favoritos/:rest+
features/favorites/
├── index.ts  server.ts  actions.ts  constants.ts  types.ts  mode.ts  metadata.ts
├── lib/ client.ts  mappers.ts
├── mocks/ fixtures.ts  mock-backend.ts
├── components/
│   ├── favorites-page.tsx  favorites-skeleton.tsx  favorites-error.tsx  favorites-empty.tsx
│   ├── favorites-grid.tsx  favorite-card.tsx  load-more.tsx
└── __tests__/
e2e/favoritos.spec.ts
.lighthouse/favoritos.json
vitest.config.ts                  # coverage include: + features/favorites (additive)
.specify/memory/constitution.md   # FAVORITES_API_MODE row (additive)
env.example                       # FAVORITES_API_MODE (additive)
```

**Structure Decision**: the `features/<name>/` layout of 013-026 and the existing `(admin)` group; `features/favorites` imports the public entry of `features/auctions` for the card/favorite/kind pieces instead of duplicating them (research R1-R4), the same pattern 026 already established.

## Complexity Tracking

*No violations to justify — table intentionally empty.*
