# Implementation Plan: Subastas (online individual auctions) and the shared auctions foundation

**Branch**: `015-subastas` | **Date**: 2026-09-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/015-subastas/spec.md`

## Summary

Migrate Angular `front/auctions/pages/online` (`/subastas`,
`/subastas/:uid`) and build `features/auctions` as the foundation reused
by 016 (sobre cerrado) and 017 (múltiples).

- **List** (`/subastas`): dynamic Server Component that parses the URL
  filters (legacy `?type=&id=`, `?date=`, plus `min`/`max`), renders the
  filter bar, first page, register CTA and brands strip on the server
  (Data Cache 60 s, tags); a client island continues with TanStack
  `useInfiniteQuery` through `GET /api/auctions/{slug}/list` (`online`
  in 015) (R1–R4).
- **Detail** (`/subastas/[uid]`): ISR (`generateStaticParams → []`,
  `revalidate = 60`, tag per uid), 404 → `/`, extra segment → `/subastas`.
  Server: gallery, panels (sanitized tables), testimonials, promotions,
  metadata. Client islands: countdown (Lima time, 60 s early flip),
  visit tracker, viewer (favorite, pre-offer placed, sanction), pre-offer
  card over a project-owned reconnecting WebSocket (R5–R12).
- **Writes, Bearer reads and live channel** go to a simulated backend
  unless `AUCTIONS_API_MODE=live` (honoured only with
  `AUTH_API_MODE=live`); `AUCTIONS_API_MODE=mock` also serves deterministic
  fixtures for the auctions reads in E2E — hermetic for auctions data only,
  home/layout reads (register CTA, brands, header) stay real (R14). The session token never reaches
  the browser: per-user data, the channel credential and favorites run
  through Route Handlers / Server Actions reading `core/auth` (R6, R8, R9).
- **Parity** ≤ 4 px vs production at 1440/1024/768/375 (R18); SEO with
  metadata, list JSON-LD and sitemap entries (R13).

## Technical Context

- **Language/Version**: TypeScript 5 strict, React 19.2, Next.js 16.3.6
  (App Router, Turbopack, `cacheComponents` **off** → route segment
  `revalidate`/`dynamicParams` and `fetch` `next.revalidate/tags` apply).
  Docs read: see research "Sources".
- **Primary Dependencies**: none new. `@base-ui/react` (slider, menu,
  dialog, alert-dialog, checkbox), `@tanstack/react-query`
  (`useInfiniteQuery`, `useQuery`, `useMutation`), `swiper@14`
  (Thumbs/Navigation/Autoplay), `sanitize-html`, `sonner`, `zustand` (not
  needed by this module), native `WebSocket`.
- **Storage**: none new. httpOnly `plp_session` (014) read server-side;
  Next Data Cache for list/filters/detail/comments/home CTA.
- **Testing**: Vitest + RTL (TDD, coverage ≥ 80 %, target 100 % for
  `features/auctions/**`, `core/realtime/**` and changed shared files);
  Playwright `e2e/subastas.spec.ts` with `AUCTIONS_API_MODE=mock` on port
  3100 (never 3000).
- **Target Platform**: modern browsers, 375–1440 px+; Node server
  (`next start`).
- **Project Type**: web app (single Next.js project).
- **Performance Goals**: detail served from ISR; list server render hits
  only the Data Cache; LCP image eager + high priority; CLS ≤ 0.1
  (countdown/badges render fixed-width placeholders on the server);
  mobile Lighthouse recorded for `/subastas` and one detail (SC-009).
- **Constraints**: zero browser requests to `*.pasalaposta.com` except
  the live WebSocket in `live` mode and S3 media; no write outside
  `AUCTIONS_API_MODE=live`; never cache balance/session/live state
  (constitution VI); parity ≤ 4 px; no page reloads (FR-025, FR-030).
- **Scale/Scope**: 2 routes + 1 redirect, 5 Route Handlers, 2 Server
  Actions (+1 retry action), ~35 new modules in `features/auctions`, 1
  module in `core/realtime`, 1 new UI primitive (`components/ui/slider.tsx`),
  7 moved symbols (6 → `features/auctions`: `AuctionCard`,
  `auctionDetailUrl`, `mapAuctionItem`, `RawAuctionItem`, `AuctionItem`,
  `AuctionKind`; 1 → `shared/hooks`: `useRevalidateOnVisible`), 3 copied
  assets.

## Constitution Check

*GATE: evaluated before Phase 0 and again after Phase 1.*

| Principle | Compliance | Status |
|---|---|---|
| I. Fixed stack | Base UI (shadcn base-nova, the stack of `components/ui` since 002) slider/menu/dialogs instead of the constitution's Radix; TanStack Query for every client fetch — list continuation `useInfiniteQuery`, viewer/favorites `useQuery`, favorites and visit tracker `useMutation` (visit `mutationFn` = `fetch` POST `keepalive: true`, once per mount), channel credential `queryClient.fetchQuery(["auctions","online",uid,"channel"], staleTime 0, retry false)` inside `getUrl`; `sonner`, native WebSocket wrapped by `core/realtime/reconnecting-socket.ts`; no new dependency. RHF not needed (no form in 015; the terms checkbox is a single controlled input). | ⚠ inherited deviation (Base UI since 002, shadcn-supported primitives) |
| II. Features | `features/auctions/` with one `index.ts`; features import other features only through their `index.ts`, never in a cycle (`features/auctions` never imports `features/home` or `features/layout`; home/layout import `@features/auctions`); `shared/` and `core/` never import features; websocket base in `core/realtime`; `AuctionCard` & co. move from `features/home` (single owner); `useRevalidateOnVisible` promoted to `shared/hooks`; `app/` composes (list page joins `@features/auctions` + `@features/home` CTA). kebab-case files, `use*` hooks. | ✅ |
| III. Server by default | Pages, filter bar shell, grid first page, detail panels, gallery markup, testimonials: Server Components. Client islands only: list continuation, slider, dropdown menus, relative badge, favorite button, gallery/promotions Swiper, countdown, visit tracker, right card (pre-offer), dialogs. | ✅ |
| IV. Explicit states, 403 | `SectionState<T>` for list/filters/comments/home CTA; unions for viewer, pre-offer (`PreofferStatus`), connection (`ChannelStatus`), countdown; `httpClient` never throws; 401/403 on any Bearer call → `clearSession()` in the handler/action + client resets `SESSION_QUERY_KEY`. | ✅ |
| V. httpOnly auth | Bearer only on the server (`readSession()`); browser gets only the per-auction channel token; guests never request it; no `localStorage` for session (legacy `visits` flag not ported). | ✅ |
| VI. Next 16 | `params`/`searchParams` awaited; ISR via `generateStaticParams`+`revalidate`; tags + `updateTag` for retry; `redirect()` for 404; no `"use cache"`/caching on viewer, balance, channel (`no-store`, `force-dynamic`); no `proxy.ts` change; Turbopack-safe deps only (Swiper already audited). | ✅ |
| VII. TDD ≥ 80 % | Tests first per module (research R17); coverage list extended (incl. `app/api/auctions/**`, `app/(public)/subastas/**`); E2E for all 6 user stories, mock mode hermetic for auctions data (home/layout reads stay real). | ✅ |
| VIII. Aliases, zero warnings | `@core`, `@shared`, `@features`; touched imports normalised to them (e.g. layout's `@/features/home` → `@features/auctions`). `@/components/ui` uses the root `@/*` alias: the existing shadcn convention (`components.json`), not one of the constitution's four module aliases, kept for consistency with every current `components/ui` import. `lint --max-warnings=0`. | ✅ |
| IX. SEO | Metadata (title, description, canonical, OG) on both routes, list JSON-LD, sitemap entries. | ✅ |
| Env variables | `AUCTIONS_API_MODE` added to the constitution table (PATCH 1.1.5); `NEXT_PUBLIC_SOCKET_URL` already listed (read server-side only). | ✅ (DoD task) |

**Post-design re-check** (after data-model and contracts): no new
violations; the Base UI deviation of row I is inherited (see Complexity
Tracking). The dynamic list render is an explicit, documented choice
(R1), not a violation: Principle III asks for server-side initial data,
which it has.

## Project Structure

### Documentation (this feature)

```text
specs/015-subastas/
├── spec.md
├── plan.md                 # this file
├── research.md             # R1–R18
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── api.md              # upstream endpoints + mock behaviour
│   ├── pages.md            # routes, params, metadata, redirects
│   ├── realtime.md         # pre-offer channel protocol + lifecycle
│   └── route-handlers.md   # internal /api/auctions/** + Server Actions
├── checklists/requirements.md
└── tasks.md                # /speckit-tasks
```

### Source Code (repository root)

```text
app/(public)/subastas/
├── page.tsx                      # dynamic; metadata; JSON-LD; parseListQuery(await searchParams); AuctionListPage + RegisterCta + BrandsSection
├── [uid]/page.tsx                # ISR: generateStaticParams → [], revalidate = 60, generateMetadata, redirect("/") on 404
├── [uid]/error.tsx               # "use client": first-render failure + reset()
└── __tests__/…, [uid]/__tests__/…

app/api/auctions/
├── [slug]/list/route.ts          # GET next pages (public, Data Cache); slug = AuctionKindConfig.slug ("online" in 015)
├── online/favorites/route.ts     # GET {uid: favoriteId} for a list page (session)
├── online/[uid]/viewer/route.ts  # GET per-user detail view (session, no-store)
├── online/[uid]/channel/route.ts # GET live-channel credential (session, no-store; numeric id from fetchAuctionDetail(uid))
├── online/[uid]/visit/route.ts   # POST fire-and-forget visit
└── **/__tests__/…

app/sitemap.ts                    # async; + getAuctionSitemapEntries()
next.config.ts                    # + /subastas/:uid/:rest+ → /subastas (307)
vitest.config.ts                  # coverage += features/auctions/**, app/api/auctions/**, app/(public)/subastas/**, components/ui/slider.tsx (core/realtime via core/**)

core/
├── realtime/reconnecting-socket.ts (+ __tests__)   # native WS + backoff + status events
├── sanitize-rich-text.ts         # + sanitizeDocumentHtml (tables)
├── http-client.ts                # + httpClient.delete
└── auth/
    ├── api.ts                    # + fetchAccountStanding(token); fetchBalance re-implemented on top of it
    ├── mock-backend.ts           # + sanctioned / drop identifiers, standing fields (insufficient = 014's saldo-cero)
    └── types.ts                  # + AccountStanding, StandingResult

features/auctions/
├── index.ts
├── constants.ts                  # copy, paths, tags, revalidate, page size (mock), WhatsApp URL, thresholds
├── kinds.ts                      # AUCTION_KINDS config: slug, endpoints, list path, heading, wording, card variant, JSON-LD
├── types.ts                      # Raw* wire types + view models (data-model.md)
├── mode.ts                       # auctionsApiMode(): "live" (needs AUTH_API_MODE=live) | "default" | "mock"
├── client.ts                     # server-only reads: fetchAuctionPage, fetchFilterOptions, fetchAuctionDetail, fetchTestimonials
├── writes.ts                     # server-only: postVisit, addFavoriteUpstream, removeFavoriteUpstream, fetchChannelToken, fetchViewer, fetchListFavorites
├── actions.ts                    # "use server": addFavorite, removeFavorite, retryAuctionList
├── mappers.ts                    # raw → view models (tolerant)
├── json-ld.ts                    # ONLINE_AUCTIONS_JSON_LD (verbatim legacy)
├── sitemap.ts                    # getAuctionSitemapEntries
├── mocks/
│   ├── fixtures.ts               # 30 online auctions, filters, comments, special uids
│   └── mock-backend.ts           # reads + writes per contracts/api.md §8
├── lib/
│   ├── list-query.ts             # parseListQuery, serializeListQuery, toApiParams, clampPrice
│   ├── lima-time.ts              # parseLimaDateTime, formatCardDate, formatDetailDate
│   ├── time-ago.ts               # formatTimeAgo (ngx-timeago es + legacy overrides)
│   ├── countdown.ts              # splitRemaining, isStarted
│   ├── money.ts                  # formatUsd / formatPrice(currency)
│   └── next-page.ts              # pageFromNextUrl
├── hooks/
│   ├── use-countdown.ts
│   ├── use-viewer.ts             # TanStack Query, session-gated
│   ├── use-list-favorites.ts
│   ├── use-favorite-toggle.ts    # useMutation + optimistic + rollback
│   └── use-preoffer-channel.ts   # socket/mock channel + reducer + status
├── realtime/
│   ├── preoffer-reducer.ts       # pure
│   ├── preoffer-channel.ts       # PreofferChannel interface + live implementation over core/realtime
│   └── mock-preoffer-channel.ts  # dynamic import only in simulated modes
├── components/
│   ├── auction-card.tsx          # moved from features/home (+ variants)
│   ├── auction-card-skeleton.tsx
│   ├── relative-time-badge.tsx   # "use client"
│   ├── favorite-button.tsx       # "use client"
│   ├── list/
│   │   ├── auction-list-page.tsx     # server shell: heading, intro, filter bar, grid
│   │   ├── filter-bar.tsx            # server: title, dropdowns, clear link, slider island
│   │   ├── filter-menu.tsx           # "use client": Base UI menu of links
│   │   ├── price-range.tsx           # "use client": slider → router.push
│   │   ├── auction-list-client.tsx   # "use client": useInfiniteQuery + sentinel + states
│   │   ├── list-pending-boundary.tsx # "use client": useTransition context; AuctionListSkeleton while isPending
│   │   ├── auction-list-skeleton.tsx # 12 card skeletons + filter-bar skeletons
│   │   └── list-states.tsx           # empty / error (RetryButton)
│   ├── detail/
│   │   ├── auction-detail-page.tsx   # server shell (left/right columns)
│   │   ├── gallery.tsx               # "use client": Swiper thumbs
│   │   ├── detail-header.tsx         # logo, stats line (island for live counts), Reservar visita
│   │   ├── detail-panel.tsx          # "Descripción" / "Ficha técnica" + links
│   │   ├── technical-sheet.tsx
│   │   ├── testimonials.tsx
│   │   ├── promotions-carousel.tsx   # "use client": autoplay 2.5 s
│   │   ├── countdown-placeholder.tsx # server: fixed-width "-- d : -- h : -- m : -- s"
│   │   ├── countdown.tsx             # "use client"
│   │   ├── visit-tracker.tsx         # "use client"
│   │   └── visibility-refresh.tsx    # "use client": useRevalidateOnVisible
│   ├── online/
│   │   ├── online-card.tsx           # "use client": guest / eligible / sanctioned switch
│   │   ├── guest-card.tsx
│   │   ├── preoffer-card.tsx
│   │   ├── preoffer-footer.tsx
│   │   └── live-stats.tsx            # inscritos / ofertas from channel
│   └── dialogs/
│       ├── alert-dialog.tsx  terms-dialog.tsx  no-credit-dialog.tsx
│       ├── requirements-dialog.tsx  location-map.tsx   # for 016
└── __tests__/…

components/ui/slider.tsx          # Base UI Slider wrapper (shadcn convention)
shared/hooks/use-revalidate-on-visible.ts   # promoted from features/home (features/home/hooks/ deleted)
features/home/                    # AuctionCard/auctionDetailUrl/mapAuctionItem/Raw types removed → import @features/auctions; + fetchHomeCta()
features/layout/client.ts, components/header-search.tsx   # import from @features/auctions
public/audio/start-auction-live.mp3
public/images/auctions/dollar.png
public/images/avatars/avatar.png
e2e/subastas.spec.ts
.specify/memory/constitution.md   # env table + AUCTIONS_API_MODE (PATCH 1.1.5)
```

**Structure Decision**: same pattern as 012/014 (app = routes, one
feature entry point, server pages without `loading.tsx`, per-user data
through Route Handlers reading `core/auth`). `features/auctions` is keyed
by `AuctionKind` (`"auctions" | "sealed" | "multiple"`, kept from home) so
016/017 add a kind config + their right card only. Each config carries a
URL/tag `slug` (`"online" | "sealed" | "multiple"`) used by cache tags
and Route Handler segments. Route Handlers other than `[slug]/list` are
`online/…` in 015; 016/017 add their own segments
(the upstream prefixes differ: `/sealed/`, `/multiple/`).

No `.specify/scripts/bash/update-agent-context.sh` exists (spec-kit
1.0.6); no agent file is touched.

### Rendering per route

| Route | Mode | Server work | Client islands |
|---|---|---|---|
| `/subastas` | dynamic (searchParams) | filters, page 1, home CTA (Data Cache 60 s), JSON-LD | `AuctionListClient`, `PriceRange`, `FilterMenu`, `RelativeTimeBadge`, `FavoriteButton`, `VisibilityRefresh` |
| `/subastas/[uid]` | ISR 60 s, on-demand paths | detail + testimonials (sanitized), metadata | `Gallery`, `PromotionsCarousel`, `Countdown`, `VisitTracker`, `OnlineCard` (viewer + channel), `LiveStats`, `FavoriteButton`, dialogs, `VisibilityRefresh` |

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|---|---|---|
| Three-valued `AUCTIONS_API_MODE` (`live` / default / `mock`) | Parity needs real reads with safe writes; E2E needs fully deterministic data | Two values (014 style) would force either real reads in E2E (flaky, prod data changes) or fixture reads during parity |
| Viewer Route Handler re-fetching detail with Bearer | Detail HTML is ISR-shared; `liked`/`warranty` are per user | Dynamic detail render would read cookies and lose ISR for everyone |
| Base UI primitives (slider, menu, dialog, alert-dialog, checkbox) where the constitution names Radix (Principle I) | Every existing `components/ui/*` primitive is shadcn base-nova over `@base-ui/react` since 002 and each prior plan accepted it; 015 must look and behave like those components | Mixing Radix for 015 only would duplicate primitives and styling conventions; amending the constitution itself is out of scope for this feature and is proposed to the user separately (constitution untouched here) |
| Own reconnecting socket in `core/realtime` | Constitution I mandates a project-owned wrapper; legacy reloads the page on error | A library (reconnecting-websocket) is outside the fixed stack |

## Risks and follow-up

- WebSocket payloads beyond map §6.1, token TTL and close codes are
  unverified (R4): the reducer ignores unknowns, the socket refetches the
  credential on every reconnect. Verify on QA with a test account.
- `sanction_end` format unknown: printed as received.
- Mobile/desktop breakpoint for the badge wording and gallery orientation
  to be confirmed in parity.
- Legacy list JSON-LD references `/subastas-online/...` URLs (copied
  verbatim); SEO owner to confirm.
- Moving `AuctionCard` changes the home badge text from day-granular to
  production's timeago (closer to prod); home tests/parity must be
  re-run.
- Clock skew on visitor devices affects the countdown exactly as in
  production.
