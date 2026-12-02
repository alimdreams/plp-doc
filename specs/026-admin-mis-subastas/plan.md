# Implementation Plan: Mis subastas (`/admin/mis-subastas`)

**Branch**: `026-admin-mis-subastas` (no git branch is created) | **Date**: 2026-09-26 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/026-admin-mis-subastas/spec.md`; source map `specs/_source-maps/admin-mis-subastas.md`.

## Summary

Migrate the legacy "Mis subastas" page: a private, server-guarded, `noindex` page with a header and a single unpaginated CSS grid of the visitor's own auction cards (kind badge, cover image + gallery modal, favorite heart, visit/offer/participant counts, last offer, won/lost outcome pill). It reuses the `(admin)` route group, the `proxy.ts` guard, `/api/auth/expired` and the session handling of 021, and — unlike every other admin module so far — reuses existing pieces from `features/auctions` wholesale (`FavoriteButton`/`useFavoriteToggle`, `Gallery`, `formatUsd`) instead of re-implementing them, because this page's cards are a subset of the same domain. Data is read once per navigation on the server (one endpoint, no query params); the favorite toggle is the only client mutation, unchanged from the public cards. Everything sits behind a `MY_AUCTIONS_API_MODE` switch with a deterministic mock.

## Technical Context

**Language/Version**: TypeScript strict, Next.js 16.3 (App Router, `proxy.ts`), React 19.2

**Primary Dependencies**: `swiper` (via the reused `Gallery`), `@tanstack/react-query` (via the reused `useFavoriteToggle`), `sonner`, existing UI kit (`components/ui/skeleton`, `dialog`, `button`); no new dependency

**Storage**: none; session in the httpOnly `plp_session` cookie; the mock is stateful only for the favorite id (in-memory per session token, same convention as `useFavoriteToggle`'s existing mock support)

**Testing**: vitest + Testing Library, Playwright (`e2e/mis-subastas.spec.ts`, against `next start -p 4100` with mock env), Lighthouse mobile

**Target Platform**: web (desktop + mobile), Node server runtime

**Project Type**: web application (single Next.js app)

**Performance Goals**: one server read per navigation, no client waterfall (the endpoint has no pagination to page through)

**Constraints**: browser never talks to the API and never sees the token; only `:4100` for servers in this delivery; production accounts never touched

**Scale/Scope**: 1 page, ~8 new components (skeleton, error, empty state, grid, card, badge, outcome pill, gallery-dialog wrapper), 0 new Server Actions (favorite reuses `features/auctions/actions.ts`), 1 redirect rule, mock backend with 6 fixture rows, env row

No NEEDS CLARIFICATION remain (see [research.md](./research.md)).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status |
|---|---|
| I. Fixed stack | Pass: no new library; reuses `swiper`/`@tanstack/react-query` already in the stack via `features/auctions`. |
| II. Feature folder with one public entry | Pass: `features/my-auctions/index.ts` (client-safe) + `server.ts` (server-only, only `app/` imports it). It imports `FavoriteButton`, `useFavoriteToggle`, `Gallery` and `formatUsd` from `features/auctions`'s public entry (`features/auctions/index.ts`) — a documented cross-feature reuse of the same domain (auctions), not a reach into another feature's internals, and the same pattern already used by 018-020 reusing `features/auctions` components. |
| III. Server Components by default | Pass: page, header and the grid's server-rendered card markup are server components; `"use client"` only on the favorite heart (already client, unchanged), the gallery-dialog trigger, and the retry button. |
| IV. Explicit states, typed client, centralized 403 | Pass: `MyAuctionsResult` discriminated union (data-model §2), `handleUnauthorized`/`/api/auth/expired` reused from 021. |
| V. httpOnly cookies, guard in `proxy.ts` for `/admin/*` | Pass: 021 design, no changes. |
| VI. Next 16 mechanics | Pass: no `searchParams` (the endpoint takes none); no `"use cache"` on private data; the private fetch is `no-store`. |
| Env table | Amendment: `MY_AUCTIONS_API_MODE` row (constitution 1.1.13 → 1.1.14) and `env.example`, appended after 025's entry. |

Re-check after design: no violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/026-admin-mis-subastas/
├── plan.md  research.md  data-model.md  quickstart.md  tasks.md
├── contracts/ pages.md  api.md  actions.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
app/(admin)/admin/mis-subastas/
├── page.tsx                      # guard + load + <MyAuctionsPage>, noindex metadata
├── loading.tsx                   # <MyAuctionsSkeleton>
└── __tests__/page.test.tsx  loading.test.tsx
next.config.ts                    # + redirect /admin/mis-subastas/:rest+
features/my-auctions/
├── index.ts  server.ts  constants.ts  types.ts  mode.ts  metadata.ts  badge.ts
├── lib/ mappers.ts
├── mocks/ fixtures.ts  mock-backend.ts
├── components/
│   ├── my-auctions-page.tsx  my-auctions-skeleton.tsx  my-auctions-error.tsx  my-auctions-empty.tsx
│   ├── my-auctions-grid.tsx  my-auction-card.tsx  kind-badge.tsx  outcome-pill.tsx  gallery-trigger.tsx
└── __tests__/
e2e/mis-subastas.spec.ts
.lighthouse/mis-subastas.json
vitest.config.ts                  # coverage include: + features/my-auctions (additive)
.specify/memory/constitution.md   # MY_AUCTIONS_API_MODE row (additive)
env.example                       # MY_AUCTIONS_API_MODE (additive)
```

**Structure Decision**: the `features/<name>/` layout of 013-025 and the existing `(admin)` group; `features/my-auctions` imports the public entry of `features/auctions` for the favorite/gallery/money pieces instead of duplicating them (research.md R1-R3).

## Complexity Tracking

*No violations to justify — table intentionally empty.*
