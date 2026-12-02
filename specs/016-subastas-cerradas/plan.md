# Implementation Plan: Subastas a sobre cerrado (sealed-offer auctions)

**Branch**: `016-subastas-cerradas` | **Date**: 2026-09-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/016-subastas-cerradas/spec.md`

## Summary

Migrate Angular `front/auctions/pages/closed` (`/subastas-sobre-cerrado`,
`/subastas-sobre-cerrado/:uid`) on top of the `features/auctions`
foundation delivered by 015, adding the `sealed` kind instead of a new
module.

- **List**: `AUCTION_KINDS.sealed` (`slug: "sealed"`, `/sealed/`,
  `/categories-filter/sealed/`, heading, `timeWording: "end"`, `heart:
  "none"`) makes 015's `AuctionListPage`, filter bar, infinite scroll
  (`/api/auctions/[slug]/list`) and card work unchanged on a new dynamic
  route; list metadata without JSON-LD (R1, R2, R9).
- **Detail**: ISR 60 s like 015; 015's online `AuctionDetailPage` is split
  into a reusable `AuctionDetailShell` (gallery, header, panels,
  testimonials, promotions, visit tracker, visibility refresh) plus a
  `SealedDetailPage` with a sealed header (`visitas | ofertas`,
  "Reservar visita" button) and a `SealedCard` client island whose footer
  is derived by a pure `sealedCardState()` (guest / loading / form / sent /
  suspended / closed + winner block), counting down with `Finaliza en:`
  and closing 60 s early (R3).
- **Sealed offer**: RHF + Zod + `react-imask` currency input, production's
  terms alert, a new confirmation dialog, one `submitSealedOffer` Server
  Action per confirmation (Bearer from the cookie, `POST
  /sealed/{uid}/envelope/`), first-message/`Error al procesar datos`
  alerts, session-expiry fallback to the guest card (R4, R5).
- **Visit reservation**: dialog over 015's dialogs; slots from `GET
  /api/auctions/sealed/[uid]/schedules` (TanStack `useQuery`, reloaded on
  every open), `reserveVisit` Server Action posting to production's
  `/products/{uid}/visit-reservation/`, thank-you view with 015's
  `LocationMap`, requirements dialog (R6).
- **Per-user data** through a sealed viewer Route Handler (favorite,
  offer on record, standing tolerant of a failed lookup) (R7, R8).
- **Writes/Bearer reads simulated** unless `AUCTIONS_API_MODE=live`
  (015 R14); the sealed mock adds fixtures for every state and a
  process-local store so offers/reservations persist across reloads
  (R10). Parity: list vs production (GET only), detail/dialog vs
  production's own Angular bundle fed with routed fixture GETs (R11).

## Technical Context

- **Language/Version**: TypeScript 5 strict, React 19.2.8, Next.js 16.3.6
  (App Router, Turbopack, `cacheComponents` **off** → segment
  `revalidate`, `generateStaticParams`, `fetch` `next.revalidate/tags`
  apply, as 015). Docs read: research "Sources".
- **Primary Dependencies**: none new. `react-hook-form` 7.88 + `zod` 4.6 +
  `@hookform/resolvers` 5.9 (offer form), `react-imask` 7.6 (amount mask),
  `@base-ui/react` (dialogs, alert dialog, checkbox), `@tanstack/react-query`
  (`useQuery`, `useMutation`), `swiper@14` (reused gallery/promotions),
  `sanitize-html` (reused), `sonner`.
- **Storage**: none new. httpOnly `plp_session` read server-side; Next
  Data Cache for list/filters/detail/comments; mock-only process-local
  `Map` for simulated offers/reservations (never in `live`).
- **Testing**: Vitest + RTL (TDD, coverage ≥ 80 %, target 100 % for new
  sealed modules and every changed shared file); Playwright
  `e2e/subastas-sobre-cerrado.spec.ts` + regression `e2e/subastas.spec.ts`
  with `AUCTIONS_API_MODE=mock` on port 3100 (never 3000).
- **Target Platform**: modern browsers, 375–1440 px+; Node server
  (`next start`).
- **Project Type**: web app (single Next.js project).
- **Performance Goals**: detail served from ISR; list server render only
  hits the Data Cache; LCP image eager + high priority (015 gallery); CLS
  ≤ 0.1 (countdown placeholder, card state mask); mobile Lighthouse for
  the list and one mock detail (SC-009).
- **Constraints**: zero browser requests to `*.pasalaposta.com` except S3
  media; no write outside `AUCTIONS_API_MODE=live`; never cache viewer,
  standing or schedules (constitution VI); parity ≤ 4 px; the session
  token never reaches the browser; production is GET-only in every
  automated or parity step.
- **Scale/Scope**: 2 routes + 1 redirect, 3 new Route Handlers
  (`sealed/[uid]/{viewer,schedules,visit}`), 2 new Server Actions
  (`submitSealedOffer`, `reserveVisit`) + 1 generalised
  (`retryAuctionList(slug)`), ~20 new modules in `features/auctions`,
  ~12 generalised 015 modules (defaults keep 015 behaviour), 1 auth-mock
  extension, 0 new dependencies, 0 new env variables.

## Constitution Check

*GATE: evaluated before Phase 0 and again after Phase 1.*

| Principle | Compliance | Status |
|---|---|---|
| I. Fixed stack | Offer form with **React Hook Form + Zod** and **`react-imask`** (all mandated, all installed); every client fetch through TanStack Query (`useSealedViewer`, `useVisitInfo` `useQuery`; offer/reservation/visit `useMutation`); `sonner` toasts; dialogs via Base UI (`components/ui/dialog.tsx`, `@base-ui/react/alert-dialog`) — the inherited Base UI-for-Radix deviation recorded in 015 (Complexity Tracking); no WebSocket in 016. | ⚠ inherited deviation (Base UI) |
| II. Features | No new feature folder: sealed lives in `features/auctions` (one module per legacy Angular module — `front/auctions` covers all three kinds). **Inherited deviation**: `features/auctions` keeps 015's two entries — `index.ts` (client-safe, used by `app/`, home, layout) and `server.ts` (`import "server-only"`, imported **only** from `app/`); 016 adds exports to both, never a third entry. `features/auctions` still never imports `features/home`/`layout`; `shared/`/`core/` never import features. kebab-case files, `use*` hooks. | ⚠ inherited deviation (015 T028, pending user confirmation/amendment) |
| III. Server by default | Pages, list shell, detail shell, header, panels, sealed card summary markup: Server Components. Client islands only: `SealedCard` (session/viewer/countdown/form), `SealedOfferForm`, `BookVisitButton` + `VisitReservationDialog`, plus 015's islands. | ✅ |
| IV. Explicit states, 403 | `SectionState<T>` for list/filters/comments; unions `SealedCardState`, `SealedViewer`, `SealedOfferResult`, `ReservationResult`, offer request and dialog machines (data-model §4–§7); `httpClient` never throws; 401/403 on any Bearer call → `clearSession()` in the handler/action + client `reset()` of `SESSION_QUERY_KEY`. No boolean loading/error flags. | ✅ |
| V. httpOnly auth | Bearer only on the server (`readSession()` in Route Handlers/Server Actions); the browser receives mapped view models only; no `localStorage` (legacy `visits` flag not ported). | ✅ |
| VI. Next 16 | `params`/`searchParams` awaited; ISR via `generateStaticParams` + `revalidate`; tags `auctions:sealed:*`, `auction:sealed:{uid}` + `updateTag` in the generalised retry; `redirect()` for 404/non-UUID; viewer/schedules `force-dynamic` + `no-store`; no `"use cache"`; no `proxy.ts` change; no new third-party dependency to audit (`react-imask` already used by 005/013). | ✅ |
| VII. TDD ≥ 80 % | Tests first per module (tasks.md); coverage `include` += `app/(public)/subastas-sobre-cerrado/**`; E2E for all 6 user stories; mock hermetic for auctions data; regression of 015's unit + E2E suites after every generalisation. | ✅ |
| VIII. Aliases, zero warnings | `@core`, `@shared`, `@features`, `@app` (the sealed `[uid]/error.tsx` re-exports 015's via `@app/...`); `@/components/ui` kept per the shadcn convention (015 row VIII); `lint --max-warnings=0`. | ✅ |
| IX. SEO | Metadata (title, description, canonical, OG) on both routes; no list JSON-LD (production publishes none, FR-003); sitemap entries. | ✅ |
| Env variables | No new variable. `AUCTIONS_API_MODE`'s row now also governs sealed offers and visit reservations: its description is extended (PATCH 1.1.5 → 1.1.6, wording only) as a DoD task. | ✅ (DoD task) |

**Post-design re-check** (after data-model and contracts): no new
violations. Both ⚠ rows are inherited from 015 and unchanged in scope
(016 adds no third entry point and no Radix/Base UI mix). The
process-local mock store is test infrastructure behind the mock adapter
(never reachable in `live`), not client storage, so Principle V is
unaffected.

## Project Structure

### Documentation (this feature)

```text
specs/016-subastas-cerradas/
├── spec.md
├── plan.md                 # this file
├── research.md             # R1–R12
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── api.md              # upstream sealed endpoints + mock behaviour
│   ├── pages.md            # routes, metadata, redirects, copy
│   └── route-handlers.md   # sealed Route Handlers + Server Actions + query keys
├── checklists/requirements.md
└── tasks.md                # /speckit-tasks
```

### Source Code (repository root)

```text
app/(public)/subastas-sobre-cerrado/
├── page.tsx                      # dynamic; auctionListMetadata("sealed"); parseListQuery(await searchParams); AuctionListPage kind="sealed" + RegisterCta + BrandsSection
├── [uid]/page.tsx                # ISR: generateStaticParams → [], revalidate = 60, generateMetadata, redirect("/") on 404/non-UUID; SealedDetailPage
├── [uid]/error.tsx               # re-export of app/(public)/subastas/[uid]/error.tsx
└── __tests__/…, [uid]/__tests__/…

app/(public)/subastas/page.tsx, [uid]/page.tsx   # metadata via the extracted helpers (output unchanged)

app/api/auctions/
├── [slug]/list/route.ts          # unchanged; "sealed" resolves via the kind config
├── sealed/[uid]/viewer/route.ts  # GET per-user sealed view (session, no-store)
├── sealed/[uid]/schedules/route.ts # GET visit information (session, no-store)
├── sealed/[uid]/visit/route.ts   # POST fire-and-forget visit → /sealed/{uid}/visit/
└── **/__tests__/…

app/sitemap.ts                    # + getAuctionSitemapEntries("sealed")
next.config.ts                    # + /subastas-sobre-cerrado/:uid/:rest+ → /subastas-sobre-cerrado (307)
vitest.config.ts                  # coverage += app/(public)/subastas-sobre-cerrado/**; exclude += features/auctions/mocks/sealed-fixtures.ts

core/auth/mock-backend.ts         # + postor-<suffix>@pasalaposta.test → mock-token-u-<suffix> (standing like mock-token)

features/auctions/
├── index.ts                      # + SealedDetailPage, metadata helpers, sealed types
├── server.ts                     # + fetchSealedViewer, fetchVisitInfo (server-only)
├── kinds.ts                      # + AUCTION_KINDS.sealed
├── constants.ts                  # + SEALED_COPY (contracts/pages.md §5), OFFER_COMMENT_MAX = 1000
├── types.ts                      # + SealedViewer, SealedCardState, SealedOfferInput/Result, VisitSlot, VisitInfo, ReservationResult
├── client.ts                     # mock branch kind-aware (fetchAuctionPage/FilterOptions/Detail)
├── writes.ts                     # postVisit(uid, kind = "auctions")
├── sealed-writes.ts              # server-only: fetchSealedViewer, submitSealedOfferUpstream, fetchVisitInfo, reserveVisitUpstream
├── actions.ts                    # + submitSealedOffer, reserveVisit; retryAuctionList(slug)
├── metadata.ts                   # auctionListMetadata(kind), auctionDetailMetadata(kind, auction)
├── sitemap.ts                    # getAuctionSitemapEntries(kind = "auctions")
├── lib/
│   ├── lima-time.ts              # + formatSlotDate, formatSlotTime
│   ├── sealed-offer-schema.ts    # sealedOfferSchema (Zod), amount mask options
│   ├── sealed-card-state.ts      # sealedCardState() (pure)
│   └── visit-info.ts             # mapVisitInfo, visibleSlots (pure)
├── mocks/
│   ├── mock-backend.ts           # reads dispatch by kind
│   ├── sealed-fixtures.ts        # data-model §9
│   ├── sealed-mock-backend.ts    # reads + Bearer reads + writes + store (contracts/api.md §7)
│   └── mock-store.ts             # globalThis Map keyed by token:uid (mock only)
├── hooks/
│   ├── use-viewer.ts             # viewerQueryKey(uid, slug = "online")
│   ├── use-favorite-toggle.ts    # viewer target + slug
│   ├── use-sealed-viewer.ts
│   ├── use-sealed-offer.ts       # useMutation + ref guard + result → dialogs/state
│   └── use-visit-info.ts         # useQuery (enabled while open) + reservation useMutation
├── components/
│   ├── detail/
│   │   ├── auction-detail-shell.tsx  # extracted from auction-detail-page.tsx (slots)
│   │   ├── auction-detail-page.tsx   # online: shell + OnlineCard + LiveStats (output unchanged)
│   │   ├── detail-header.tsx         # + bookVisitSlot; DetailStats layout "online" | "sealed"
│   │   └── visit-tracker.tsx         # + slug
│   ├── list/list-states.tsx          # ListError {slug}
│   ├── online/guest-card.tsx         # + countdownTitle prop
│   ├── favorite-button.tsx           # viewer target slug passthrough
│   └── sealed/
│       ├── sealed-detail-page.tsx    # server: shell + sealed header + SealedCard
│       ├── sealed-card.tsx           # "use client": state switch, countdown, heart, winner
│       ├── sealed-offer-form.tsx     # "use client": RHF + Zod + IMaskInput + terms + confirm
│       ├── sealed-footers.tsx        # OfferSent, AuctionClosed, AccountSuspended, WinnerBlock
│       ├── book-visit-button.tsx     # "use client": guest alert | dialog
│       ├── visit-reservation-dialog.tsx # "use client": list/empty/error/confirm/thanks
│       └── visit-slot-item.tsx
└── __tests__/…

e2e/subastas-sobre-cerrado.spec.ts
.specify/memory/constitution.md   # AUCTIONS_API_MODE row wording + PATCH 1.1.6
```

**Structure Decision**: same pattern as 015 (app = routes; one domain
module keyed by `AuctionKind`; per-user data through Route Handlers and
Server Actions reading `core/auth`). Sealed-only components live in
`components/sealed/` (mirroring 015's `components/online/`), sealed
server calls in `sealed-writes.ts` beside 015's `writes.ts`. Shared 015
pieces are generalised with defaults that keep the online output
byte-for-byte (verified by 015's suites) instead of being copied.

No `.specify/scripts/bash/update-agent-context.sh` exists (spec-kit
1.0.6); no agent file is touched.

### Rendering per route

| Route | Mode | Server work | Client islands |
|---|---|---|---|
| `/subastas-sobre-cerrado` | dynamic (searchParams) | filters, page 1, home CTA (Data Cache 60 s) | 015 list islands (`AuctionListClient`, `PriceRange`, `FilterMenu`, `RelativeTimeBadge`, `VisibilityRefresh`); no `FavoriteButton` |
| `/subastas-sobre-cerrado/[uid]` | ISR 60 s, on-demand paths | detail + testimonials (sanitized), metadata | `Gallery`, `PromotionsCarousel`, `VisitTracker`, `VisibilityRefresh`, `SealedCard` (countdown, viewer, form, heart), `BookVisitButton` (dialog) |

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|---|---|---|
| Two entry points of `features/auctions` (`index.ts` + `server.ts`), inherited from 015 (Principle II) | `index.ts` is imported by Client Components; any static path to `server-only` breaks the client bundle (015 T028) | A single entry would break `next build`; still pending the user's confirmation/amendment (015 open item) |
| Base UI primitives where the constitution names Radix (Principle I), inherited | every `components/ui/*` primitive is Base UI since 002; 015 dialogs are reused as-is | Radix for 016 only would duplicate the dialog system |
| Process-local mock store for offers/reservations | US3/US4 Independent Tests require "persists on reload" without any real write | A stateless mock cannot show "OFERTA ENVIADA"/"Agendado" after a reload; a file/db store would add I/O to the test path |
| Per-user mock tokens (`postor-<suffix>@…`) | isolates the store between parallel E2E workers and `--repeat-each` | a single shared `mock-token` makes stateful tests order-dependent |
| Splitting 015's `AuctionDetailPage` into a shell + per-kind pages | 016 needs the same left column with a different right card/header; 017 will too | Copying the page would duplicate ~60 lines per kind and drift from parity fixes |

## Risks and follow-up

- No sealed auction on production or QA (MR10): detail keys, envelope and
  schedules payloads are inferred from code; verified on QA only
  (quickstart §6).
- Reservation posts to `/products/{uid}/visit-reservation/` (production
  parity, MR3); backend to confirm.
- Offer comment capped at 1000 characters (not in production); confirm
  the backend limit.
- Confirmation dialog copy is new; business to confirm.
- Generalising 015 modules (detail shell split, `DetailStats`, viewer key,
  `postVisit`, retry action, sitemap, mock dispatch) touches shipped
  code: guarded by the 015 unit suite and `e2e/subastas.spec.ts` at the
  foundational checkpoint and again in Polish.
- Sanction end date printed as received (015).
