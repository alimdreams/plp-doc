# Implementation Plan: Subastas múltiples (multiple-lot auction preview)

**Branch**: `017-subastas-multiples` | **Date**: 2026-09-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/017-subastas-multiples/spec.md`

## Summary

Migrate Angular `front/auctions/pages/multiple` (`/subastas-multiples`,
`/subastas-multiples/:uid`) on top of the `features/auctions` foundation
delivered by 015 and generalised by 016, adding the `multiple` kind
instead of a new module. Per the source map's recommended split (§8) this
is almost entirely configuration:

- **List**: `AUCTION_KINDS.multiple` (`slug: "multiple"`, `/multiple/`,
  `/categories-filter/multiple/`, heading `Subastas Múltiple`,
  `timeWording: "start"`, `card: {showOfferStats: false, heart:
  "interactive"}`) makes 015's `AuctionListPage`, filter bar, infinite
  scroll and card work unchanged on a new dynamic route; list metadata
  **with** JSON-LD (production's `addMultipleAuctionsSchema()`, found
  verbatim in the legacy Angular source, R7).
- **Detail**: ISR 60 s like 015/016; `AuctionDetailShell` (015, split by
  016) hosts a new static `MultipleCard` — one layout for guests and
  logged-in visitors alike, no viewer-driven variant switch — with the
  `Inicia en:` countdown, the favorite heart (present here, unlike 016)
  and, once started, a `ParticipateButton` that hands guests to
  `/auth/login` (returning to this detail, 014's convention) and
  logged-in visitors to `/sala-subasta-multiple/{company.slug}` exactly
  once per press. No promotions carousel (a new `AuctionDetailShell`
  option, since production never shows one for this kind even with
  banner data), no pre-offer, no sealed form, no WebSocket (R3, R4).
- **Per-user favorite** through a new, minimal `multiple` viewer Route
  Handler (`{status, favoriteId}` only — no standing, no `hasOffer`: this
  kind has no sanction or offer state) and the list favorites Route
  Handler generalised to a `slug` param so a second kind besides `online`
  can have an interactive heart (R5).
- **Writes and Bearer reads simulated** unless `AUCTIONS_API_MODE=live`
  (015 R14); the mock adds `multiple` fixtures (29 items, matching
  production's 2026-09-24 count) and kind-aware dispatch in the existing
  mock adapter — no new mock store, no new Server Action (R8). Parity:
  list and detail vs production (GET only, R9).

## Technical Context

- **Language/Version**: TypeScript 5 strict, React 19.2, Next.js 16.3.6
  (App Router, Turbopack, `cacheComponents` **off**, as 015/016). Docs
  read: see research "Sources".
- **Primary Dependencies**: none new. `@tanstack/react-query` (`useQuery`
  for the multiple viewer, reusing every 015/016 mutation for favorites
  and visit), `@base-ui/react` (no new dialog — this kind has none),
  `sonner` (viewer-error toast, reused copy).
- **Storage**: none new. httpOnly `plp_session` read server-side; Next
  Data Cache for list/filters/detail/comments, as 015/016.
- **Testing**: Vitest + RTL (TDD, coverage ≥ 80 %, target 100 % for new
  multiple modules and every changed 015/016 file); Playwright
  `e2e/subastas-multiples.spec.ts` + regression of
  `e2e/subastas.spec.ts` and `e2e/subastas-sobre-cerrado.spec.ts`, mode
  `AUCTIONS_API_MODE=mock` on port 3100 (never 3000).
- **Target Platform**: modern browsers, 375–1440 px+; Node server
  (`next start`).
- **Project Type**: web app (single Next.js project).
- **Performance Goals**: detail served from ISR; list server render only
  hits the Data Cache; mobile Lighthouse for the list and one mock
  detail (SC-009), as 015/016.
- **Constraints**: zero browser requests to `*.pasalaposta.com` except S3
  media; no write outside `AUCTIONS_API_MODE=live`; the session token
  never reaches the browser; production is GET-only in every automated
  or parity step; the unmigrated room URL
  (`/sala-subasta-multiple/{slug}`) is linked verbatim, never stubbed or
  redirected (FR-014).
- **Scale/Scope**: 2 routes + 1 redirect, 2 new Route Handlers
  (`multiple/[uid]/viewer`, `multiple/[uid]/visit`), 1 generalised Route
  Handler (favorites, `[slug]` instead of hard-coded `online`), 0 new
  Server Actions (favorites and `retryAuctionList` already kind-generic),
  ~6 new modules in `features/auctions/components/multiple/` + 1 hook +
  1 fixtures file, ~8 small generalisations of shipped 015/016 modules
  (all defaults keep online/sealed output unchanged), 0 new
  dependencies, 0 new env variables.

## Constitution Check

*GATE: evaluated before Phase 0 and again after Phase 1.*

| Principle | Compliance | Status |
|---|---|---|
| I. Fixed stack | Every client fetch through TanStack Query (`useMultipleViewer` → `useQuery`, reused `useFavoriteToggle`/`useListFavorites` → `useMutation`/`useQuery`); no new UI primitive, no new dialog, no WebSocket, no form. | ✅ |
| II. Features | No new feature folder: multiple lives in `features/auctions` (one module per legacy Angular module — `front/auctions` covers all three kinds, as 015/016 recorded). **Inherited deviation**: `features/auctions` keeps 015's two entry points (`index.ts` + `server.ts`); 017 adds exports to both, never a third. Multiple-only components live in `components/multiple/` (mirrors `components/online/`, `components/sealed/`). | ⚠ inherited deviation (015 T028, pending user confirmation/amendment) |
| III. Server by default | Pages, list shell, detail shell, `MultipleDetailPage`, `CardSummary` markup: Server Components. Client islands only: `MultipleCard` (countdown + favorite target), `ParticipateButton` (session + double-press guard), plus 015's list/detail islands (`AuctionListClient`, `FavoriteButton`, `Countdown`, `VisitTracker`, `VisibilityRefresh`). | ✅ |
| IV. Explicit states, 403 | `SectionState<T>` for list/filters/comments (reused); a small `MultipleViewer` union (`{status:"guest"}` \| `{status:"authenticated", favoriteId}`) instead of booleans; `httpClient` never throws; a 401/403 on the Bearer viewer read → `clearSession()` + guest shape (same pattern as 015/016). | ✅ |
| V. httpOnly auth | Bearer only on the server (`readSession()`); the browser gets only `favoriteId`; no `localStorage`. | ✅ |
| VI. Next 16 | `params`/`searchParams` awaited; ISR via `generateStaticParams` + `revalidate`; tags `auctions:multiple:*`; `redirect()` for 404/non-UUID; viewer `force-dynamic` + `no-store`; no `"use cache"`; no `proxy.ts` change; no new third-party dependency to audit. | ✅ |
| VII. TDD ≥ 80 % | Tests first per module (tasks.md); coverage `include` += `app/(public)/subastas-multiples/**`; E2E for all 5 user stories; regression of 015's and 016's unit + E2E suites after every generalisation. | ✅ |
| VIII. Aliases, zero warnings | `@core`, `@shared`, `@features`, `@app`; `@/components/ui` kept per the shadcn convention (015 row VIII); `lint --max-warnings=0`. | ✅ |
| IX. SEO | Metadata (title, description, canonical, OG) on both routes; list JSON-LD (production's multiple schema, verbatim — unlike 016, which publishes none); sitemap entries. | ✅ |
| Env variables | No new variable. `AUCTIONS_API_MODE`'s row now also covers the multiple kind's Bearer viewer read; wording-only PATCH as a DoD task (as 016 did for its own writes). | ✅ (DoD task) |

**Post-design re-check** (after data-model and contracts): no new
violations and no new deviations. Both ⚠ rows are inherited from 015 and
unchanged in scope (017 adds no third entry point and no Radix/Base UI
mix — it adds no dialog at all).

## Project Structure

### Documentation (this feature)

```text
specs/017-subastas-multiples/
├── spec.md
├── plan.md                 # this file
├── research.md             # R1–R10
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── api.md              # upstream multiple endpoints + mock behaviour
│   ├── pages.md            # routes, metadata, redirects, copy
│   └── route-handlers.md   # multiple Route Handlers + query keys
├── checklists/requirements.md
└── tasks.md                # /speckit-tasks
```

### Source Code (repository root)

```text
app/(public)/subastas-multiples/
├── page.tsx                      # dynamic; auctionListMetadata("multiple"); parseListQuery(await searchParams); AuctionListPage kind="multiple" + MULTIPLE_AUCTIONS_JSON_LD + RegisterCta + BrandsSection
├── [uid]/page.tsx                # ISR: generateStaticParams → [], revalidate = 60, generateMetadata, redirect("/") on 404/non-UUID; MultipleDetailPage
├── [uid]/error.tsx                # re-export of app/(public)/subastas/[uid]/error.tsx (015/016 pattern)
└── __tests__/…, [uid]/__tests__/…

app/api/auctions/
├── [slug]/list/route.ts          # unchanged; "multiple" resolves via the kind config
├── multiple/[uid]/viewer/route.ts # GET per-user favorite (session, no-store) — new, minimal shape
├── multiple/[uid]/visit/route.ts  # POST fire-and-forget visit → /multiple/{uid}/visit/ — new
├── multiple/favorites/route.ts    # GET {uid: favoriteId} for a list page — new
└── online/favorites/route.ts      # unchanged; kept as its own concrete route, same convention as the per-kind viewer/visit routes (015/016 never generalised those to a `[slug]` segment either — only `[slug]/list` is dynamic)

app/sitemap.ts                    # + getAuctionSitemapEntries("multiple")
next.config.ts                    # + /subastas-multiples/:uid/:rest+ → /subastas-multiples (307)
vitest.config.ts                  # coverage += app/(public)/subastas-multiples/**; exclude += features/auctions/mocks/multiple-fixtures.ts

features/auctions/
├── index.ts                      # + MultipleDetailPage, multiple types
├── server.ts                     # + fetchMultipleViewer (server-only)
├── kinds.ts                      # + AUCTION_KINDS.multiple
├── constants.ts                  # + AUCTION_COPY.rightCard.participate ("Participar Ahora")
├── types.ts                      # + RawAuctionItem.end_hour (present, never surfaced); + MultipleViewer
├── json-ld.ts                    # + MULTIPLE_AUCTIONS_JSON_LD (verbatim legacy schema.service.ts#addMultipleAuctionsSchema)
├── metadata.ts                   # + LIST_COPY.multiple, DETAIL_TITLE_SUFFIX.multiple
├── writes.ts                     # + fetchMultipleViewer; generalise fetchListFavorites(query, page, kind); generalise postVisit's mock dispatch (3rd kind branch)
├── mocks/
│   ├── mock-backend.ts           # + "multiple" branch in mockAuctionList/mockFilterOptions/mockAuctionDetail; generalise mockListFavorites(kind)
│   └── multiple-fixtures.ts      # 29 multiple auctions (data-model §5) + reused 015 404/500 special uids
├── hooks/
│   ├── use-list-favorites.ts     # + slug param (default "online", unchanged for 015/016)
│   └── use-multiple-viewer.ts    # new: useQuery, session-gated, toast on error (015/016 pattern)
└── components/
    ├── list/auction-list-client.tsx  # PageCards passes config?.slug to useListFavorites
    ├── detail/auction-detail-shell.tsx # + showPromotions?: boolean (default true; multiple passes false)
    ├── detail/detail-header.tsx      # DetailStats + "multiple" layout (visits only)
    ├── online/right-card.tsx         # CardSummary.offerLabel becomes optional (omits the <p> when empty); + toMultipleCardAuction/MultipleCardAuction (adds company)
    └── multiple/
        ├── multiple-detail-page.tsx  # server: shell (showPromotions=false) + DetailStats layout="multiple" + MultipleCard
        ├── multiple-card.tsx         # "use client": countdown + favorite heart + ParticipateButton
        └── participate-button.tsx    # "use client": session-gated target + one-navigation guard

e2e/subastas-multiples.spec.ts
.specify/memory/constitution.md   # AUCTIONS_API_MODE row wording + PATCH bump
```

**Structure Decision**: same pattern as 016 (app = routes; one domain
module keyed by `AuctionKind`; per-user data through a Route Handler
reading `core/auth`). Multiple-only components live in
`components/multiple/` (mirrors `components/online/`,
`components/sealed/`); the multiple viewer is deliberately its own
minimal type rather than a case added to the online `AuctionViewer` or
the sealed `SealedViewer` unions, because this kind has no standing, no
offer and no sanction concept — reusing either shape would carry fields
that are always meaningless here (research R5). Every other shared 015
piece (list shell, card, countdown, favorites machinery, visit tracker,
metadata/sitemap helpers, `retryAuctionList`) is reused through its
existing kind/slug parameter with no behavioural change for `auctions`
or `sealed` (guarded by their own unit + E2E suites at the foundational
checkpoint).

No `.specify/scripts/bash/update-agent-context.sh` exists (spec-kit
1.0.6); no agent file is touched.

### Rendering per route

| Route | Mode | Server work | Client islands |
|---|---|---|---|
| `/subastas-multiples` | dynamic (searchParams) | filters, page 1, home CTA (Data Cache 60 s), JSON-LD | 015 list islands (`AuctionListClient`, `PriceRange`, `FilterMenu`, `RelativeTimeBadge`, `FavoriteButton`, `VisibilityRefresh`) |
| `/subastas-multiples/[uid]` | ISR 60 s, on-demand paths | detail + testimonials (sanitized), metadata; **no** promotions | `Gallery`, `VisitTracker`, `VisibilityRefresh`, `MultipleCard` (countdown, favorite, `ParticipateButton`) |

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|---|---|---|
| Two entry points of `features/auctions` (`index.ts` + `server.ts`), inherited from 015 (Principle II) | `index.ts` is imported by Client Components; any static path to `server-only` breaks the client bundle (015 T028) | A single entry would break `next build`; still pending the user's confirmation/amendment (015/016 open item) |
| A dedicated `MultipleViewer` type instead of reusing `AuctionViewer`/`SealedViewer` | Multiple has no standing, offer or sanction concept; forcing it into either union would carry always-unused fields and a misleading `sanctioned: false` | Reusing `SealedViewer`'s shape (closest fit) would still require a fake `standing` value on every response, contradicting "never trust unused fields" |
| `AuctionDetailShell` gains `showPromotions` instead of MultipleDetailPage rendering its own left/right columns | Production never shows promotions for this kind even when `banners` is non-empty (map §8); the shell already omits the block when `banners` is empty, which is not the same rule | Duplicating the shell for one boolean would drift the left column (gallery, header, panels, testimonials) from 015/016 fixes |

## Risks and follow-up

- Multiple detail keys are assumed identical to online's (map §6: `/multiple/{uid}/` "has identical keys" to `/products/{uid}/`); confirmed by the shared `RawAuctionDetail` type already being kind-agnostic — no sample beyond the source map was available.
- `company.slug` missing on a multiple auction (not observed in production but not excluded either) leaves `ParticipateButton` with no room URL; treated as an edge case (data-model §3), not a legacy defect to reproduce.
- The multiple JSON-LD's `hasPart` URLs point to `/subasta-peru/...` landing paths (legacy, still on production going by the schema source) that plp-fend does not publish, exactly as 015 flagged for the online schema's `/subastas-online/...` URLs; kept verbatim, not rewritten.
- Clock skew on visitor devices affects the countdown exactly as in 015/016.
