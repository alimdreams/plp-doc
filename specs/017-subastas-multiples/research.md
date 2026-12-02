# Research: Subastas múltiples (multiple-lot auction preview)

**Feature**: `017-subastas-multiples` | **Date**: 2026-09-25

Builds on everything `015-subastas` and `016-subastas-cerradas` decided
(their research is binding here and cited as "015 R*n*" / "016 R*n*"):
`features/auctions` as the single domain module with a client-safe
`index.ts` and a server-only `server.ts` (015 T028 deviation),
`AUCTIONS_API_MODE` (015 R14), Lima time helpers, `useCountdown` with the
60 s early flip, the card and list shell, the detail shell pieces
(extracted into `AuctionDetailShell` by 016 R2), favorites machinery, the
visit tracker, the viewer Route Handler pattern (015 R8, generalised by
016 R7), metadata + sitemap mechanism (015 R13, 016 R9), E2E and builds on
port 3100 only. 015/016 learned decisions reused verbatim: badge
breakpoint **992px**, base prices `USD 3,200` (`formatPrice`), a first
render whose upstream read fails answers the static 500 page from
`app/global-error.tsx`, list page 1 always from the server's
`initialData`, per-test mock tokens `postor-<suffix>@pasalaposta.test`,
never `pkill` by name (only the `:3100` PID), `vitest.config.ts`'s
`coverage.include` needs escaped parens for `app/(public)/...` globs.
Only what is new or different is recorded here.

**Sources**:
- Spec `specs/017-subastas-multiples/spec.md` (FR-001–FR-016, SC-001–SC-009).
- `specs/_source-maps/auctions.md` §1, §2.1, §2.4, §4, §5, §6.3, §7, §8
  (cited as "map §n").
- Legacy Angular: `pages/multiple/single/index.component.{ts,html}`,
  `pages/multiple/list/index.component.ts`,
  `@core/services/schema.service.ts#addMultipleAuctionsSchema`.
- Code read: `features/auctions/{index,server,kinds,constants,types,client,
  writes,actions,mode,metadata,sitemap,json-ld}.ts`,
  `features/auctions/components/{auction-card,list/*,detail/*,online/*}.tsx`,
  `features/auctions/hooks/{use-viewer,use-favorite-toggle,use-list-favorites,
  use-countdown}.ts`, `features/auctions/mocks/{mock-backend,mock-list,
  sealed-fixtures}.ts`, `app/(public)/subastas*/**`, `app/api/auctions/**`,
  `app/sitemap.ts`, `next.config.ts`, `vitest.config.ts`.
- Next docs read (`node_modules/next/dist/docs/01-app/`): the same set
  015/016 already read for ISR, redirects, `generateMetadata`,
  `generateStaticParams` and the Data Cache — nothing new is exercised
  here (no forms, no Server Actions beyond the existing generic ones, no
  new caching primitive).

---

## R1. What is reused, what is generalised, what is new

| Piece (015/016) | 017 action |
|---|---|
| `AUCTION_KINDS` | **add** `multiple`: `slug: "multiple"`, `listPath: "/subastas-multiples"`, `apiPrefix: "/multiple"`, `filtersPath: "/categories-filter/multiple/"`, `heading: "Subastas Múltiple"`, `timeWording: "start"`, `countdownTitle: "Inicia en:"`, `card: {showOfferStats: false, heart: "interactive"}`. Every field type already anticipated the three kinds (`types.ts` unions already list `"/subastas-multiples"`, `"/multiple"`, `"/categories-filter/multiple/"`) — no type change needed here. |
| `fetchAuctionPage`, `fetchFilterOptions`, `fetchAuctionDetail`, `fetchTestimonials` (`client.ts`) | **reuse unchanged**: every one is already `kind`-parametrised through `AuctionKindConfig`; only the mock branch needs a `multiple` case (below). No edit to `client.ts` itself. |
| `AuctionListPage`, `FilterBar`, `AuctionListClient`, `AuctionCard`, `ListError`, `retryAuctionList(slug)` | **reuse unchanged**: heading, `timeWording`, `showOfferStats`, `heart`, list/filter tags are all read from the kind config already. |
| `AuctionDetailShell` | **generalise**: gains `showPromotions?: boolean` (default `true`); `MultipleDetailPage` passes `false` so the block never renders even when `auction.banners` is non-empty (production parity, map §6.3: "No promotions swiper"). 015/016 keep the default and are unaffected. |
| `DetailHeader`, `DetailStats` | **generalise**: `DetailStats` gains `layout: "online" \| "sealed" \| "multiple"`; `"multiple"` renders only `{visits} visitas` (no separator, no `ofertas`/`inscritos`, even if the auction carries `participants`/`total_offers`). `bookVisitSlot` keeps its default (WhatsApp link) — multiple's "Reservar visita" is the same WhatsApp link as online (map §8), so no override is needed. |
| `CardSummary` (`components/online/right-card.tsx`) | **generalise (one prop, no currency logic touched)**: `offerLabel` becomes optional; the `<p>{offerLabel}</p>` line is omitted when it is empty/absent, so multiple's card can show `USD {base_price}` with **no** preceding label (map §6.3: "the 'Oferta actual' line is commented out"), matching production's hard-coded no-label rendering (spec Assumptions). `titleAside`, the fee tag and the guarantee line are reused unchanged. The "always USD, never the real currency" part of that same requirement needs no change to `CardSummary` at all: `toMultipleCardAuction` (data-model §4) simply forces `currency: "USD"` on the object it hands to `CardSummary`, which still calls the unmodified `formatPrice(offerAmount, auction.currency)` — it just never sees anything but `"USD"` for this kind. |
| `RightCard`, `CountdownPlaceholder`, `Countdown`, `useCountdown` | **reuse unchanged**: `footer` already accepts `null` (no footer before the start, map §6.3: "Footer (only when started)"); `header` already accepts `null` (countdown disappears at the flip, the `OnlineCard`/`eligible` branch already does `header={started ? null : countdown}`); the start sound (`sound` defaults to `true`) already matches production's `Audio.audioStart()` on the multiple flip. |
| `FavoriteButton`, `useFavoriteToggle`, `viewerQueryKey(uid, slug)`, `addFavorite`/`removeFavorite` | **reuse unchanged**: `FavoriteTarget`'s `{kind: "viewer", uid, slug}` variant already generalised by 016; multiple passes `slug: "multiple"`. `FavoriteButton` itself already renders the guest login link vs. the logged-in toggle from `useSession()`, so the card never needs its own guest/logged-in branch for the heart. |
| `useListFavorites` / `listFavoritesQueryKey` (`hooks/use-list-favorites.ts`) | **generalise**: both gain a `slug` parameter (default `"online"`, unchanged for 015); the fetch URL becomes `/api/auctions/{slug}/favorites`. `PageCards` (`auction-list-client.tsx`) passes `config?.slug`. This is the list-side counterpart of 016's viewer-side `slug` generalisation — 017 is the **second** kind whose list card is `heart: "interactive"` (016's `sealed` card has none), so this path was never exercised for a non-`online` slug before. |
| `fetchListFavorites` (`writes.ts`, server-only) | **generalise**: gains a `kind` parameter (default `"auctions"`); builds the upstream path from `config.apiPrefix` instead of the hard-coded `/products/`, and dispatches the mock per kind (below). |
| `postVisit(uid, kind)` (`writes.ts`) | **generalise the mock dispatch**: today it is a two-way `kind === "sealed" ? mockSealedVisit(uid) : mockVisit(uid)`; gains a third branch for `"multiple"` → a new `mockMultipleVisit(uid)`. The live path already builds `${config.apiPrefix}/${uid}/visit/` generically, so it needs no change. |
| `mockAuctionList`, `mockFilterOptions`, `mockAuctionDetail` (`mocks/mock-backend.ts`) | **generalise**: each already dispatches by `kind` (`"sealed"` since 016, `kind !== "auctions" → NOT_FOUND` otherwise); add the `"multiple"` branch to the multiple fixtures module (below). |
| `mockListFavorites` (`mocks/mock-backend.ts`) | **generalise**: today hard-coded to the online fixture list (`onlineList`); gains a `kind` parameter and dispatches to the multiple fixtures for `"multiple"` (reusing `mocks/mock-list.ts#listPage`, exactly as the sealed list already does). |
| `auctionListMetadata(kind)`, `auctionDetailMetadata(kind, auction)` (`metadata.ts`) | **generalise**: add a `multiple` row to `LIST_COPY` and `DETAIL_TITLE_SUFFIX` (contracts/pages.md §3). No structural change. |
| `getAuctionSitemapEntries(kind)` | **reuse unchanged**: already generic; `app/sitemap.ts` gains a third parallel read. |
| `ONLINE_AUCTIONS_JSON_LD` pattern (`json-ld.ts`) | **add** `MULTIPLE_AUCTIONS_JSON_LD`, production's `addMultipleAuctionsSchema()` copied verbatim from the legacy Angular source (R7) — the same "found in code, not sampled live" method 015 used for the online schema. |

**New** (multiple only): the kind config and its one new copy string
(`"Participar Ahora"`), multiple fixtures, a minimal `MultipleViewer`
type + `fetchMultipleViewer` + its Route Handler + `useMultipleViewer`,
`MultipleCard`, `ParticipateButton`, `MultipleDetailPage`, the two routes
and the redirect, a new favorites Route Handler under the `multiple`
segment (mirroring `online/favorites/route.ts` exactly, parametrised by
the now-generic `fetchListFavorites`).

Every generalisation keeps 015's and 016's public behaviour and tests
green (defaults preserve the online/sealed values); a regression
checkpoint runs both existing unit suites and both existing E2E specs
(spec Assumptions: "Any gap found in those pieces is fixed in the shared
foundation so 015/016 keep passing").

## R2. Rendering and caching

Identical to 015 R1 / 016 R2, with the `multiple` slug substituted:

| Route | Strategy |
|---|---|
| `/subastas-multiples` | dynamic server render (awaits `searchParams`), Data Cache reads tagged `auctions:multiple:list` / `auctions:multiple:filters` (60 s) |
| `/subastas-multiples/[uid]` | ISR: `generateStaticParams() → []`, `revalidate = 60`, detail tagged `auction:multiple:{uid}`; non-UUID or upstream 404 → `redirect("/")`; other failure throws → static 500 page from `app/global-error.tsx` on a first render, last good page on a revalidation |
| `/subastas-multiples/{uid}/{rest…}` | `next.config.ts` redirect → `/subastas-multiples` (307) |
| `app/api/auctions/multiple/{[uid]/viewer, [uid]/visit, favorites}` | `dynamic = "force-dynamic"`, `private, no-store` |

`[uid]/error.tsx` re-exports 015's detail error UI, as 016 did. Nothing
time-relative renders `Date.now()` on the server.

## R3. Multiple right card: one layout, no derived state machine

Unlike 016's `sealedCardState()` (six states derived from session,
viewer, countdown and offer confirmation), the multiple card needs **no**
pure state-derivation function: the spec is explicit that "the multiple
detail card is identical for guests and logged-in users… no separate
guest/eligible/sanctioned variants exist for this auction kind" (spec
Clarifications). The only two things that change are:

1. **The favorite heart's fill state** — sourced from `useMultipleViewer`
   (R5), but `FavoriteButton` already renders the guest-vs-logged-in
   split internally, so `MultipleCard` never branches on session itself
   for the heart.
2. **The footer** — `header={started ? null : <Countdown .../>}`,
   `footer={started ? <ParticipateButton .../> : null}` (`RightCard`'s
   `footer` prop already accepts `null`; the online `eligible` branch
   already proves `header={started ? null : countdown}` renders
   correctly). Before the start there is **no footer at all** (map §6.3:
   "Footer (only when started)"), unlike every online/sealed variant,
   which always shows a button.

`MultipleCard`'s props are `RightCardAuction & Pick<AuctionDetail,
"company">` (`toMultipleCardAuction`, data-model §3) — the company slug
is the only extra field the card needs, for `ParticipateButton`'s target.

No loading mask: because there is no per-user variant switch, there is
nothing to mask while the viewer loads (the heart simply starts empty
and fills once the query resolves, exactly like the list's
`useListFavorites` already does — spec FR-010 only requires hearts to
"load filled", not to block rendering).

## R4. "Participar Ahora" hand-off, exactly once

`ParticipateButton` (`"use client"`) reads `useSession()` directly — not
a viewer — because the navigation decision only needs the session status,
never the favorite id:

- `session.isPending` → a fixed-height placeholder (`aria-hidden`,
  matching `OnlineCard`'s loading footer skeleton), so a flip that lands
  before the session resolves never shows a wrong target.
- `guest` → `<Link href="/auth/login">`; 014's previous-URL tracker
  returns the visitor to this same detail afterwards (spec Resolved
  Clarification: **not** production's own `?returnUrl=
  /sala-subasta-multiple/{slug}`, which plp-fend's login does not read).
  A `<Link>`'s own client-side navigation is idempotent against a double
  click (Next dedupes in-flight pushes), so no extra guard is needed on
  this branch.
- `authenticated` → a plain `<a href="/sala-subasta-multiple/{slug}">`
  (no `<Link>` prefetch of a route that does not exist yet, 015 R15's
  convention for every unmigrated hand-off) with a synchronous `useRef`
  guard: the first click sets the ref and lets the browser navigate; any
  click before unload calls `preventDefault()` and is dropped. This is
  the same "ref set before anything async" shape 016 used for the offer
  confirmation and the reservation (research R4/R6 there), applied here
  to a plain anchor instead of a mutation, to satisfy FR-008/SC-005
  ("exactly one navigation… regardless of repeated presses") without a
  server round-trip (there is nothing to send).
- `company.slug` missing (not observed in production, not excluded
  either) → the anchor is rendered `aria-disabled` with no `href`
  (edge case, data-model §3); this is a defensive default, not a ported
  legacy behaviour — production's own `handleRooms()` has no such guard,
  but building a link to `/sala-subasta-multiple/undefined` is not
  something 017 chooses to reproduce (spec FR-016 lists deliberately
  ported/not-ported items; an unobserved gap defaults to "fail safe",
  consistent with 015/016's "mappers never crash" philosophy).

The countdown flip itself is unchanged from 015 R5 (60 s early, days
floored, Lima time, ticks every second, `live` only when the flip
happens after mount, which drives the shared start sound).

## R5. Favorites: the list heart and a new minimal viewer

Two generalisations, both additive:

1. **List card heart** (FR-002, US4): `AUCTION_KINDS.multiple.card.heart
   = "interactive"` already makes `PageCards` render a `FavoriteButton`
   (the `heart === "interactive"` branch in `auction-card.tsx` and
   `auction-list-client.tsx` already exists — 015 built it for
   `online`). The only gap is that `useListFavorites`'s fetch URL and
   query key are hard-coded to `online`; generalising them with a `slug`
   parameter (default `"online"`) is the only change needed, plus the
   new `multiple/favorites` Route Handler (contracts/route-handlers.md
   §2) built by copying `online/favorites/route.ts` verbatim with the
   slug baked in, calling the now-generalised `fetchListFavorites(query,
   page, "multiple")`.
2. **Detail heart** (FR-006, FR-010, US4): a new, deliberately minimal
   `MultipleViewer = {status: "guest"} | {status: "authenticated",
   favoriteId: number | null}` (data-model §3) — not a case added to
   `AuctionViewer` or `SealedViewer`, because this kind carries no
   standing, no offer flag and no sanction (research R1/plan Complexity
   Tracking). `fetchMultipleViewer(uid)` (new, `writes.ts`) reads the
   Bearer detail (`GET /multiple/{uid}/`, **L** only) for `liked` alone —
   no parallel standing call, unlike online/sealed. `useMultipleViewer`
   mirrors `useSealedViewer`'s hook shape (session-gated, `retry: false`,
   toast on error, guest answer resets the header session) but returns
   only `favoriteId`.

Both paths write into the same optimistic-toggle machinery
(`useFavoriteToggle`, `writeFavorite`) unchanged: the `ViewerWithFavorite`
type it already accepts (`{status} | {status, favoriteId}`) is a
structural supertype of `MultipleViewer`, so no cast or branch is needed
there.

## R6. Visit counter

Unchanged mechanism (015 R10, generalised by 016 to take a `slug`):
`VisitTracker({uid, slug: "multiple"})` posts to
`/api/auctions/multiple/{uid}/visit`, which calls `postVisit(uid,
"multiple")` → live `POST /multiple/{uid}/visit/`, mock otherwise (R1).
Never blocks the render (FR-004, SC-003), identically to 015/016.

## R7. SEO

- `/subastas-multiples`: static `metadata` via `auctionListMetadata
  ("multiple")` — title `Subastas Online - Múltiples | Pasa La Posta`,
  description `Subasta online en Perú de carros, camiones, chatarra,
  maquinaria pesada, etc.` (map §1, verbatim), canonical
  `${SITE_URL}/subastas-multiples` (never with params), OG `website`.
  **JSON-LD**: `MULTIPLE_AUCTIONS_JSON_LD`, production's
  `addMultipleAuctionsSchema()` found verbatim in
  `@core/services/schema.service.ts` (legacy repo) — unlike 016, which
  publishes none, 017 restores the second JSON-LD block 015 established
  the pattern for. Its `hasPart` URLs point to
  `https://www.pasalaposta.com/subasta-peru/...` landing paths that
  plp-fend does not host, exactly as 015 flagged for the online schema's
  `/subastas-online/...` URLs; kept verbatim, not rewritten (plan Risks).
- `/subastas-multiples/[uid]`: `generateMetadata` via
  `auctionDetailMetadata("multiple", auction)` — title `{name} | Subasta
  Online - Múltiple` (spec User Story 5 AS2), description `{name}.
  Subastado por {company}.` (company sentence omitted when missing, as
  015/016), canonical, OG image from `mainImage`.
- Sitemap: `getAuctionSitemapEntries("multiple")` → the list (`daily`,
  0.8) plus one entry per current multiple auction (`daily`, 0.6);
  failure keeps only the list entry. `app/sitemap.ts` reads all three
  kinds' entries in parallel (already the 016 pattern, extended to
  three).

## R8. Mock mode for multiple (FR-012)

- `mockAuctionList`, `mockFilterOptions`, `mockAuctionDetail` gain a
  `"multiple"` branch dispatching to `mocks/multiple-fixtures.ts`
  (reusing `mocks/mock-list.ts#listPage`/`detailBody`, exactly as the
  sealed fixtures do).
- **29 multiple auctions** (page size 12 → 3 pages: 12 + 12 + 5),
  matching production's own count on 2026-09-24 (spec Assumptions) —
  the largest fixture set of the three kinds, deliberately exercising a
  third page the other two kinds' mocks never reach. Fixed Lima start
  times: most ≥ 2030 (more than 60 s from "now" under any reasonable test
  clock), one pinned close enough that E2E can pin the browser clock 90 s
  before it (FR/edge-case "hidden tab ≥ 60 s and double presses",
  exactly the 016 R9/M1 method — no separate "closing soon" fixture is
  needed, clock pinning is enough), PEN + USD variety, both date
  spellings, one item missing brand/model/color/year (the same "bare"
  shape 015's and 016's fixtures already use for their own n === 5 item),
  one item with 2+ images and non-empty `banners` (to prove the
  promotions carousel still never renders for this kind, R1), one item
  with no images (gallery omitted, as 015). Every fixture's raw shape
  also carries a non-null `end_hour` (present in the wire data per Key
  Entities, never read by any mapper or component — a unit test asserts
  it is silently ignored, not that it is typed away).
- 015's shared 404/500 special uids (`…-8000-000000000404` /
  `…-8000-000000000500`) are reused for the multiple detail route too
  (the same "shared specials across kinds" convention 016's data-model
  §9 already used).
- No new mock store: multiple has no writes beyond visit and favorites,
  both already backed by the existing stateless (visit) and session-keyed
  (favorites, via the online mock helpers already used for every kind)
  mock functions. `mockMultipleVisit(uid)` is a small, dedicated function
  (mirroring `mockSealedVisit`) rather than a shared helper, since each
  kind's visit-failure fixture uid differs.
- Filters (`mockFilterOptions("multiple")`): non-null `pricing` bounds so
  the slider is exercised (map §4.1: "`/subastas-multiples`: 29 cards,
  slider USD 2,206.00 to 432,684.00" — the fixture bounds are chosen to
  match this observed range for parity), at least the 4 categories and
  several companies the source map's production survey observed for
  `/categories-filter/multiple/` (map §6: "4 categories… and several
  companies").

## R9. Visual parity method (SC-001)

Production has live multiple inventory (unlike 016's empty sealed list),
so the method is the simpler 015/018-style direct comparison used for
"populated" states, not 016's routed-fixture technique:

1. **List** (populated and empty): `:3100` in default mode (real reads,
   simulated writes) vs production `/subastas-multiples` directly, GET
   only, at 1440/1024/768/375; empty state triggered with a mock-only
   `?date=1999-01-01` query, compared against 016's already-verified
   empty-list layout (same shared components).
2. **Detail, both card states** (countdown running, started +
   "Participar Ahora"): `:3100` `mock` mode's fixed-clock fixture vs
   production's own detail for a real multiple auction present on
   2026-09-24 (GET only; every non-GET — the visit POST — fulfilled
   locally as 015/016 do for their own parity captures); logged-in
   variant via 014's client-side fake session technique, never a real
   account.
No request with a method other than GET reaches production in any step.

## R10. Open questions (do not block planning)

1. **`company.slug` absence on a multiple auction**: not observed in the
   2026-09-24 production sample (29/29 items carried a company); the
   `aria-disabled` fallback (R4) is a defensive default pending a real
   sample. Confirm on QA whether the backend ever omits it.
2. **Multiple detail keys vs. online's**: map §6 states `/multiple/{uid}/`
   "has identical keys" to `/products/{uid}/`, inferred from the shared
   Angular `Auction` model rather than a captured multiple detail sample
   with every optional field populated; verified manually on QA only
   (quickstart §6), never production.
3. **JSON-LD `hasPart` URLs**: point to `/subasta-peru/...` paths
   plp-fend does not publish (same class of flag as 015's online schema);
   SEO owner to confirm whether either schema should be rewritten in a
   later pass.
