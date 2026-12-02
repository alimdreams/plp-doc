---

description: "Task list for 017-subastas-multiples"
---

# Tasks: Subastas múltiples (multiple-lot auction preview)

**Input**: Design documents in `specs/017-subastas-multiples/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R10), data-model.md,
contracts/api.md, contracts/pages.md, contracts/route-handlers.md,
quickstart.md; the shipped 015/016 foundation (`features/auctions`,
`app/(public)/subastas/**`, `app/(public)/subastas-sobre-cerrado/**`,
`app/api/auctions/**`, `app/global-error.tsx`).

**Tests**: MANDATORY (Principle VII, Strict TDD). In every task the tests
are written first and must FAIL for the right reason before implementing.
Coverage ≥ 80 % (target 100 %) for every new multiple module, every
changed 015/016 module, `app/api/auctions/multiple/**` and
`app/(public)/subastas-multiples/**`.

**Inherited conventions**: everything in 015/016 tasks.md "Inherited
conventions" (parity vs production, the browser never calls
`api.pasalaposta.com`, Spanish routes / English identifiers,
`min-[768|992|1200px]:` variants only, `vi.mock("server-only", () => ({}))`
where needed, no `loading.tsx`, feature imports only through the entry
points, `params`/`searchParams` awaited, builds and E2E on port 3100
only). 015/016 learned decisions: badge breakpoint **992px**; base prices
`USD 3,200` (`formatPrice`), guarantees `USD 200.00` (`formatUsd`); a
first render whose upstream fails answers the **static 500 page from
`app/global-error.tsx`** in a production build (not `[uid]/error.tsx`);
`features/auctions` has two entries — `@features/auctions` (client-safe)
and `@features/auctions/server` (`server-only`, imported **only** from
`app/`); `vitest.config.ts`'s `coverage.include` needs escaped parens for
`app/(public)/...` globs. Stop a server only by the PID listening on
`:3100` (`lsof -ti tcp:3100 | xargs kill`); **never `pkill` by name** (the
user's own `next dev` must keep running). Legacy repo
`/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src`.

**⚠️ Data safety**: multiple visits, favorites and every Bearer read go to
the simulated backend unless `AUCTIONS_API_MODE=live` (production only,
only with `AUTH_API_MODE=live`). No automated test writes to production
(FR-012, SC-002). Parity is GET-only on production: every non-GET is
fulfilled locally and never sent, logged-in variants via 014's
client-side fake session; never a real account, favorite or visit.
`/sala-subasta-multiple/{slug}` is never navigated to against production
in any automated test (it is an unmigrated, out-of-scope module — tests
assert the local not-found resolution only).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[US#]**: user story from spec.md (US1–US5)

---

## Phase 1: Setup

**Purpose**: coverage scope, environment documentation, baseline.

- [X] T001 [P] `vitest.config.ts`: add `app/\(public\)/subastas-multiples/**/*.{ts,tsx}` to `coverage.include` (escaped parens, per the 016 T049 fix; `features/auctions/**` and `app/api/auctions/**` are already included) and `features/auctions/mocks/multiple-fixtures.ts` to `coverage.exclude`; keep the `unit` + `tz-lima`/`tz-tokyo`/`tz-new-york` projects unchanged (no new Lima-time formatter is added).
- [X] T002 [P] Constitution env table in `.specify/memory/constitution.md`: extend the `AUCTIONS_API_MODE` row wording so the simulated set also names the multiple kind's Bearer viewer read (`017-subastas-multiples`), no new variable; PATCH 1.1.6 → 1.1.7 + Sync Impact Report entry + footer "Versión"/"Última Enmienda" (wording-only amendment, Principles untouched, current version confirmed 1.1.6 as of T001's baseline read).
- [X] T003 Baseline: `npx vitest run` green (record file/test counts), `npx tsc --noEmit` clean, `npm run lint -- --max-warnings=0` clean before touching `features/auctions`, `app/`.

---

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: the `multiple` kind, its types/copy, the multiple mock
fixtures, and the small generalisations of 015/016 pieces that were
online/sealed-only (research R1). 015 and 016 stay green throughout
(defaults keep their output unchanged).

**⚠️ CRITICAL**: no user story work begins until T017 passes.

### Kind, types and JSON-LD

- [X] T004 Tests first `features/auctions/__tests__/kinds.test.ts` + `constants.test.ts` + `mappers.test.ts` additions: `AUCTION_KINDS.multiple` deep-equals data-model §1 (`slug: "multiple"`, `listPath: "/subastas-multiples"`, `apiPrefix: "/multiple"`, `filtersPath: "/categories-filter/multiple/"`, `heading: "Subastas Múltiple"`, `timeWording: "start"`, `countdownTitle: "Inicia en:"`, `card: {showOfferStats: false, heart: "interactive"}`); `auctionKindBySlug("multiple")` → that config; `auctionDetailUrl("multiple", uid)` → `/subastas-multiples/{uid}` (already implemented via `DETAIL_ROUTE_BY_KIND`, assert it, do not re-implement); `AUCTION_COPY.rightCard.participate === "Participar Ahora"`; in `mappers.test.ts`, a raw item carrying `end_hour` (data-model §2: `RawAuctionItem.end_hour?: string | number | null`, "never read by any mapper, view model or component") maps via `mapAuctionItem`/`mapAuctionDetail` to output identical to the same fixture without `end_hour`; implement in `features/auctions/kinds.ts`, `features/auctions/constants.ts`, `features/auctions/types.ts` (add the `end_hour` field only — no view-model change, no mapper change expected).
- [X] T005 [P] Tests first `features/auctions/__tests__/json-ld.test.ts` additions: `MULTIPLE_AUCTIONS_JSON_LD` deep-equals the legacy `@core/services/schema.service.ts#addMultipleAuctionsSchema()` object verbatim (`@type: "WebPage"`, `name: "Subastas Online Múltiple | Subasta Peru | Pasa la Posta"`, `url: "https://www.pasalaposta.com/subasta-peru"`, the `description` string, and the three `hasPart` entries — Repuestos/Motores, Venta de Inmuebles/Venta de Terreno, Mobiliario de Oficina/Muebles de Oficina — with their exact names and URLs); implement in `features/auctions/json-ld.ts`.
- [X] T006 [P] Tests first `features/auctions/__tests__/metadata.test.ts` additions: `auctionListMetadata("multiple")` equals contracts/pages.md §3 (title `Subastas Online - Múltiples | Pasa La Posta`, description `Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.`, canonical `${SITE_URL}/subastas-multiples`, OG `website`); `auctionDetailMetadata("multiple", auction)` → title `{name} | Subasta Online - Múltiple`, description `{name}. Subastado por {company.name}.` (sentence omitted without company), canonical `${SITE_URL}/subastas-multiples/{uid}`; 015/016 cases unchanged; implement the `multiple` rows of `LIST_COPY`/`DETAIL_TITLE_SUFFIX` in `features/auctions/metadata.ts`.

### Mocks and server calls

- [X] T007 Tests first `features/auctions/__tests__/multiple-mock-backend.test.ts` + `mock-backend.test.ts` additions: reads dispatch by kind — `mockAuctionList("multiple", …)`, `mockFilterOptions("multiple")`, `mockAuctionDetail("multiple", uid)` serve `multiple-fixtures.ts` (29 items, page size 12 → pages of 12/12/5, page 4 → 404 `Página inválida.`; filters `pricing {min: 2206, max: 432684}`, 4 categories with subcategories, several companies; `?type=company&id=500` → 500; `?date=1999-01-01` → empty; 015's shared `…-8000-000000000404`/`…500` → 404/500); 015/`sealed` cases unchanged; every fixture uid matches `AUCTION_UID_PATTERN`, no fixture string contains `pasalaposta.com`; every fixture's raw item carries a non-null `end_hour`; `…0005` has no brand/model/color/year/fee/company/category/subcategory; `…0001` has 2+ images and non-empty `banners`; `…0002` has no images; `…a1` viewer detail (Bearer) → `liked` set; `…b1` visit → 500 via a dedicated `mockMultipleVisit`; expired mock token → 403 on every Bearer call; implement `features/auctions/mocks/multiple-fixtures.ts` and the `"multiple"` branch of `features/auctions/mocks/mock-backend.ts` (reusing `mocks/mock-list.ts#listPage`/`detailBody`, as the sealed fixtures do).
- [X] T008 [P] Tests first `features/auctions/__tests__/writes.test.ts` additions: `postVisit(uid, "multiple")` → live `POST /multiple/{uid}/visit/`, mock via the new `mockMultipleVisit` otherwise (015/`sealed` cases unchanged, now three branches); `fetchMultipleViewer(uid)` — no session → `{status: "guest"}`; session → Bearer `GET /multiple/{uid}/` (**L** only) reading only `liked` (`favoriteId`: positive int else `null`, no `warranty`, no standing lookup at all); 401/403 → `clearSession()` + guest; other failure → `{status: "failed"}`; mock unless `AUCTIONS_API_MODE=live`; implement `fetchMultipleViewer` and the third `postVisit` mock branch in `features/auctions/writes.ts`.
- [X] T009 [P] Tests first `features/auctions/__tests__/use-list-favorites.test.tsx` additions: `listFavoritesQueryKey(serializedQuery, page, slug = "online")` → `["auctions", slug, "favorites", serializedQuery, page]` (online key unchanged); `useListFavorites` fetches `/api/auctions/{slug}/favorites?…` for the given `slug`; online cases green; implement the `slug` parameter in `features/auctions/hooks/use-list-favorites.ts`.
- [X] T010 [US1 prep] Tests first `features/auctions/__tests__/writes.test.ts` + `mock-backend.test.ts` additions: `fetchListFavorites(query, page, kind = "auctions")` builds the upstream path from `config.apiPrefix` (not the hard-coded `/products/`) and dispatches the mock per `kind`; `mockListFavorites(params, page, token, kind = "auctions")` gains the `kind` parameter and serves the multiple fixtures for `"multiple"` (reusing `mocks/mock-list.ts#listPage`, as the sealed reads already do); `auctions`/online cases unchanged; implement in `features/auctions/writes.ts` and `features/auctions/mocks/mock-backend.ts`.

### Generalised 015/016 pieces

- [X] T011 [P] Tests first `features/auctions/__tests__/auction-detail-shell.test.tsx` updates: `AuctionDetailShell` gains `showPromotions?: boolean` (default `true`); with `showPromotions={false}` the `<PromotionsCarousel>` never renders even when `auction.banners` is non-empty; the default (omitted prop) keeps 015's and 016's existing tests green (promotions still shown/hidden purely by `banners` emptiness, as before); implement in `features/auctions/components/detail/auction-detail-shell.tsx`.
- [X] T012 [P] Tests first `features/auctions/__tests__/detail-header.test.tsx` updates: `DetailStats` gains `layout: "online" | "sealed" | "multiple"`; `layout="multiple"` renders only `{n} visitas` (no separator, `participants`/`totalOffers` ignored even when non-null, per data-model §2); `online`/`sealed` cases unchanged; implement in `features/auctions/components/detail/detail-header.tsx`.
- [X] T013 [P] Tests first `features/auctions/__tests__/right-card.test.tsx` updates: `CardSummary`'s `offerLabel` prop becomes optional; when omitted/empty the `<p>{offerLabel}</p>` line does not render at all (not merely empty text) while the amount, fee tag, guarantee and `titleAside` still render; `toMultipleCardAuction(auction)` returns `toRightCardAuction(auction)` plus `company`, with `currency` forced to the literal `"USD"` regardless of `auction.currency` (data-model §4 — this is what makes the amount always render `USD {amount}` via the unmodified `formatPrice(offerAmount, "USD")` call, e.g. assert this against a fixture whose real `currency` is `"PEN"`); online/sealed `CardSummary` usages (which always pass a non-empty `offerLabel` and the real `currency`) unchanged; implement `MultipleCardAuction`/`toMultipleCardAuction` and the optional `offerLabel` in `features/auctions/components/online/right-card.tsx`.
- [X] T014 [P] Tests first `features/auctions/__tests__/auction-list-client.test.tsx` updates: `PageCards` passes `config?.slug` (not the literal `"online"`) into `useListFavorites`, so a `kind="multiple"` list with `heart: "interactive"` fetches `/api/auctions/multiple/favorites` and keys its query by the `multiple` slug; `kind="auctions"` behaviour and query key unchanged; implement in `features/auctions/components/list/auction-list-client.tsx`.
- [X] T015 [US2/US4 prep] Tests first `features/auctions/__tests__/use-multiple-viewer.test.tsx`: `useMultipleViewer(uid)` — key `["auctions", "multiple", uid, "viewer"]` (via `viewerQueryKey(uid, "multiple")`), enabled only when the header session is authenticated (guest: zero requests), `retry: false`, `refetchOnWindowFocus: false`; returns `{favoriteId}` (`null` while guest/loading/on error); guest answer while the header session is authenticated → `useSessionActions().reset()`; query error → toast `AUCTION_COPY.viewerError` and `favoriteId: null`; implement `features/auctions/hooks/use-multiple-viewer.ts`.
- [X] T016 [P] Entry points and audits: `features/auctions/index.ts` exports (client-safe) `MultipleDetailPage` (added in a later task), `MULTIPLE_AUCTIONS_JSON_LD`; `features/auctions/server.ts` exports `fetchMultipleViewer`; audits: `rg "@/?features/auctions/(?!server)" app features --pcre2` → no deep import; `rg "@features/auctions/server" features shared core` → nothing; `rg "features/(home|layout|auctions)" core shared` → nothing; `rg "usePreofferChannel|reconnecting-socket|sealedOfferSchema|SealedOfferForm" features/auctions/components/multiple features/auctions/hooks/use-multiple-viewer.ts` → nothing (FR-009/FR-016: no pre-offer, WebSocket, terms checkbox or sealed-form code path is built for this kind at all, not merely hidden); a Vitest import test asserts `@features/auctions` still loads without `server-only` in its static graph.
- [X] T017 Regression checkpoint: `npx vitest run core shared components features app` green (015/016 suites unchanged), `npx tsc --noEmit`, `npm run lint -- --max-warnings=0`, `npx next build` green (`/subastas` ƒ, `/subastas/[uid]` ●, `/subastas-sobre-cerrado` ƒ, `/subastas-sobre-cerrado/[uid]` ●), and `e2e/subastas.spec.ts` + `e2e/subastas-sobre-cerrado.spec.ts` green on `:3100` (`next start -p 3100`; stop it by the `:3100` PID only).

**Checkpoint**: multiple foundation ready; `/subastas` and
`/subastas-sobre-cerrado` render exactly as before.

---

## Phase 3: User Story 1 — Browse and filter multiple auctions (Priority: P1) 🎯 MVP

**Goal**: `/subastas-multiples` renders 015's list experience with
multiple data, wording, JSON-LD and the card's visits-only variant.

**Independent Test**: in `mock` mode open `/subastas-multiples` → 12
multiple cards (`¡Empieza dentro de …!`, favorite heart, only
`{n} Visitas`, `S/.` on the PEN card); each filter/slider/clear stays on
the route and survives reload/back/forward; scroll → page 2 → page 3
(29 total) then stop; `?date=1999-01-01` → "No hay resultados";
`?type=company&id=500` → error + "Reintentar"; one JSON-LD script
matching `MULTIPLE_AUCTIONS_JSON_LD`.

- [X] T018 [P] [US1] Tests first `app/api/auctions/[slug]/list/__tests__/route.test.ts` update: `multiple` → 200 `{items, nextPage}` via `fetchAuctionPage("multiple", …)` with `Cache-Control: public, s-maxage=60, stale-while-revalidate=60`; unknown slugs still → 404; `online`/`sealed` cases unchanged (no handler change expected; fix only if a test fails).
- [X] T019 [P] [US1] Tests first `features/auctions/__tests__/auction-card.test.tsx` additions: `kind="multiple"` card → `¡Empieza dentro de 22 horas!` (≥ 992px) / `¡Empieza en 22 horas!` (< 992px), past → `¡Ya inició hace …!`, `{n} Visitas` only (no `Ofertas`/`Participantes` even when the fixture carries `total_offers`/`participants`), favorite heart slot rendered (`heart: "interactive"`), `Precio base S/. …` for `PEN` and `USD …` otherwise, image and `Participar` link to `/subastas-multiples/{uid}`; fix `features/auctions/components/auction-card.tsx` only where a test fails (no change expected: props already generic).
- [X] T020 [US1] Tests first `app/(public)/subastas-multiples/__tests__/page.test.tsx`: awaits `searchParams`; `parseListQuery` + `clampPrice` with the multiple pricing; renders one `<script type="application/ld+json">` with `MULTIPLE_AUCTIONS_JSON_LD` on every list state (success/empty/error); `AuctionListPage kind="multiple"` (heading `Subastas Múltiple`, 015 intro verbatim, filter links/clear to `/subastas-multiples`) then home's `RegisterCta` and `BrandsSection` from `fetchHomeCta()`; empty multiple filters → slider disabled with the available bound and no request with an empty bound; implement `app/(public)/subastas-multiples/page.tsx` (metadata added in US5) with `export const metadata` deferred to US5's task.
- [X] T021 [US1] Checkpoint: `npx vitest run features/auctions app/(public)/subastas-multiples app/api/auctions`, `tsc`, lint; smoke on `:3100` (`next start`) for quickstart §1 step 1; record results here.

---

## Phase 4: User Story 2 — View a multiple auction's static preview detail (Priority: P1) 🎯 MVP

**Goal**: `/subastas-multiples/[uid]` (ISR 60 s) renders the 015 detail
shell — without promotions — with the multiple header (`{n} visitas`
only) and the static `MultipleCard` (one layout for guests and logged-in
visitors), counting down to the start with no bidding action of any kind.

**Independent Test**: in `mock` mode open `…-a000-000000000001` as a
guest and again logged in: identical card content both times except the
heart's fill state; gallery, `{n} visitas` only, "Reservar visita"
(WhatsApp), `Inicia en:` countdown, name + heart, `Subasta: …`,
`USD {base_price}` with no label, fee tag, `Garantía USD …`; no
promotions carousel even though this fixture has `banners`; visit
failure (`…b1`) never hides content; 404 → `/`; extra segment → list;
`…500` → static 500 page; zero writes leave the mock beyond the counted
visit.

- [X] T022 [P] [US2] Tests first `app/api/auctions/multiple/[uid]/viewer/__tests__/route.test.ts` + `features/auctions/__tests__/use-multiple-viewer.test.tsx` (route rows only, the hook itself was T015): handler rows of contracts/route-handlers.md §2 (non-UUID → 404; guest; authenticated shape `{status, favoriteId}`; Bearer 401/403 → guest; Bearer other failure → 502 `{error: "upstream"}`; `private, no-store`; `dynamic = "force-dynamic"`; the session token never in the body); implement `app/api/auctions/multiple/[uid]/viewer/route.ts` over `fetchMultipleViewer`.
- [X] T023 [US2] Tests first `features/auctions/__tests__/multiple-card.test.tsx` (static content and the countdown-running state only; the flip and the participate button land in US3, stubbed here with `data-testid="participate-slot"`): passes a fixture with `currency: "PEN"` into `MultipleCard` and asserts the amount renders `USD {base_price}` unlabelled anyway (T013's `toMultipleCardAuction` currency-forcing, exercised end to end here) with **no** `offerLabel` line above it; fee tag `{fee} del precio adjudicado`; `Garantía USD 200.00` (always USD); `Subasta: 25 de septiembre / 2:00 PM`; countdown title `Inicia en:` with `{d} d : {h} h : {m} m : {s} s` (days floored) and the fixed-width placeholder on the server; heart via `FavoriteButton` (`target: {kind: "viewer", uid, slug: "multiple"}`, `favoriteId` from `useMultipleViewer`) rendered identically for a guest session (shows the login link, per `FavoriteButton`'s own guest branch) and an authenticated one (shows the toggle) — no other difference in the card between the two; no winner block, no form, no confirmation dialog anywhere in the tree; implement `features/auctions/components/multiple/multiple-card.tsx` (`"use client"`).
- [X] T024 [US2] Tests first `features/auctions/__tests__/multiple-detail-page.test.tsx`: `MultipleDetailPage {auction, testimonials}` (server) = `AuctionDetailShell` with `slug="multiple"`, `showPromotions={false}` (asserted: no `<PromotionsCarousel>` in the tree even when `auction.banners` is non-empty), `statsSlot` = `DetailStats layout="multiple"` (visits only), `rightCard` = `MultipleCard`, no `bookVisitSlot` override (falls back to the default WhatsApp link, exactly as online); blocks omitted per data (no images → no gallery, 015); `VisitTracker slug="multiple"` and `VisibilityRefresh` present; implement `features/auctions/components/multiple/multiple-detail-page.tsx` and export `MultipleDetailPage` from `features/auctions/index.ts` (T016's placeholder).
- [X] T025 [US2] Tests first `app/(public)/subastas-multiples/[uid]/__tests__/page.test.tsx` + `app/__tests__/next-config.test.ts` additions: `generateStaticParams()` → `[]`, `revalidate === 60`, awaits `params`, non-UUID → `redirect("/")` without upstream, upstream 404 → `redirect("/")`, other failure throws, one `cache()`d `fetchAuctionDetail(uid, "multiple")` read + `fetchTestimonials()`; `[uid]/error.tsx` re-exports `@app/(public)/subastas/[uid]/error` (same component); `next.config.ts` `redirects()` gains `/subastas-multiples/:uid/:rest+` → `/subastas-multiples`, `permanent: false` (307), `/subastas-multiples/{uid}` and the list not redirected; implement `app/(public)/subastas-multiples/[uid]/page.tsx`, `app/(public)/subastas-multiples/[uid]/error.tsx`, `next.config.ts`.
- [X] T026 [US2] Checkpoint: `npx vitest run features/auctions app/(public)/subastas-multiples app/api/auctions app/__tests__`, `tsc`, lint; `next build` shows `/subastas-multiples` ƒ and `/subastas-multiples/[uid]` ● (no prebuilt paths); smoke on `:3100` for quickstart §1 steps 2, 6, 7; record results here.

---

## Phase 5: User Story 3 — Countdown flip and hand-off to the live room (Priority: P1)

**Goal**: at 60 s or less before the start (or immediately if already
past at load), the countdown disappears and "Participar Ahora" appears;
a guest press goes to login and back, a logged-in press goes to the
unmigrated room exactly once per press regardless of repeats.

**Independent Test**: with `…-a000-0000000000f1` pinned 90 s before its
start, watch the card flip at 60 s regardless of `timezoneId`, then press
"Participar Ahora" as a guest and as a logged-in visitor; verify the
double-press guard with two rapid clicks; verify `…f2` (already started)
shows no flip animation and `…f3` (no company) disables the button.

- [X] T027 [P] [US3] Tests first `features/auctions/__tests__/multiple-card.test.tsx` additions (the flip): with `useCountdown`/fake timers, `remaining > 60s` → countdown ticks, no "Participar Ahora" anywhere in the tree; `remaining ≤ 60s` (at mount or reached while watching) → the countdown (`header`) becomes `null` and the footer renders `ParticipateButton`; an auction whose start already passed at load → started state immediately, no negative countdown, no flip sound; a flip reached while watching plays the start sound once (`Countdown`'s existing `sound` default, asserted via the same `Audio` mock 015 uses) — no new code needed in `Countdown` itself, only the assertion that `MultipleCard` does not pass `sound={false}`; implement the `header={started ? null : <Countdown .../>}` / `footer={started ? <ParticipateButton .../> : null}` wiring in `features/auctions/components/multiple/multiple-card.tsx`.
- [X] T028 [US3] Tests first `features/auctions/__tests__/participate-button.test.tsx`: `session.isPending` → a fixed-height `aria-hidden` placeholder, no link; guest → `<Link href="/auth/login">Participar Ahora</Link>` (014's previous-URL tracker returns to this detail, no `?returnUrl=`, per FR-015); authenticated + `companySlug` present → `<a href="/sala-subasta-multiple/{slug}">Participar Ahora</a>`; two synchronous clicks on the authenticated anchor result in exactly one navigation proceeding (the second call's default is prevented — assert via a `click` event with `preventDefault` spied, not via `jsdom` navigation); authenticated + `companySlug` null/empty → `aria-disabled="true"`, no `href`; implement `features/auctions/components/multiple/participate-button.tsx` (`"use client"`).
- [X] T029 [US3] Tests first `features/auctions/__tests__/multiple-card.test.tsx` additions (wiring `ParticipateButton`'s slug): `MultipleCard` passes `auction.company?.slug ?? null` from its `MultipleCardAuction` prop (`toMultipleCardAuction`, data-model §4) into `ParticipateButton`; implement the prop plumbing in `features/auctions/components/multiple/multiple-card.tsx`.
- [X] T030 [US3] Checkpoint: `npx vitest run features/auctions`, `tsc`, lint; Playwright smoke on `:3100` (`mock`) for quickstart §1 steps 4–5 (clock pinned 90 s before `…f1`'s start, guest and logged-in presses, double-click = one navigation, `…f2`/`…f3` edge cases); record results here.

---

## Phase 6: User Story 4 — Favorites on multiple cards and detail (Priority: P2)

**Goal**: the favorite heart on multiple cards (list) and on the detail
behaves as 015 FR-026 — guest → login, logged-in optimistic toggle with
rollback — and loads pre-filled for auctions already favorited.

**Independent Test**: in `mock` mode as a guest: card and detail hearts
link to login; logged in: toggle on a card and on the detail, an aborted
toggle rolls back with `No se pudo actualizar tus favoritos.`; hearts on
`…a1` load pre-filled.

- [X] T031 [P] [US4] Tests first `app/api/auctions/multiple/favorites/__tests__/route.test.ts`: `GET ?…&page=n` → `{[uid]: favoriteId}` via `fetchListFavorites(query, page, "multiple")`; guest, upstream failure and 401/403 → `{}`; `private, no-store`; implement `app/api/auctions/multiple/favorites/route.ts` (mirrors `online/favorites/route.ts`, contracts/route-handlers.md §4).
- [X] T032 [US4] Tests first `features/auctions/__tests__/auction-list-client.test.tsx` additions: `AuctionListClient kind="multiple"` requests `/api/auctions/multiple/favorites` (not `/online/favorites`) for its interactive hearts, keyed `["auctions", "multiple", "favorites", serializedQuery, page]`; `…a1`'s card (when present on the loaded page) shows a pre-filled heart when the session is authenticated; no request when the session is a guest; `kind="auctions"` behaviour unchanged (T014 already generalised the plumbing — this task only adds the multiple-specific assertions and fixes the component if a test fails).
- [X] T033 [US4] Tests first `features/auctions/__tests__/multiple-card.test.tsx` additions: the detail heart toggles optimistically and rolls back with the toast on a simulated failure (reusing `useFavoriteToggle` unchanged, target `{kind: "viewer", uid, slug: "multiple"}`); `…a1`'s detail heart loads pre-filled from `useMultipleViewer`; no code change expected beyond what T023 already wired — this task only adds the toggle/rollback/preload assertions.
- [X] T034 [US4] Checkpoint: `npx vitest run features/auctions app/api/auctions`, `tsc`, lint; manual on `:3100` (`mock`): guest → login on both hearts; logged in → toggle + rollback on both, `…a1` preloaded filled; record results here.

---

## Phase 7: User Story 5 — Search engines and shared links (Priority: P3)

**Goal**: server-rendered metadata on both multiple routes (with
JSON-LD on the list, unlike 016) and multiple sitemap entries.

**Independent Test**: `request.get` the raw HTML of `/subastas-multiples`
(also with filters) and a multiple detail on `:3100`: titles,
descriptions, canonical, OG, one JSON-LD script matching
`MULTIPLE_AUCTIONS_JSON_LD`; `/sitemap.xml` lists `/subastas-multiples`
and the multiple fixtures.

- [X] T035 [P] [US5] Tests first `app/(public)/subastas-multiples/__tests__/metadata.test.ts`: exported `metadata` equals `auctionListMetadata("multiple")` (contracts/pages.md §3), canonical never with params, exactly one `application/ld+json` script equal to `serializeJsonLd(MULTIPLE_AUCTIONS_JSON_LD)` on every list state (success/empty/error, T020's rendering); implement `export const metadata` in `app/(public)/subastas-multiples/page.tsx` (the JSON-LD script itself was already added in T020).
- [X] T036 [P] [US5] Tests first `app/(public)/subastas-multiples/[uid]/__tests__/metadata.test.ts`: `generateMetadata` awaits `params`, uses `auctionDetailMetadata("multiple", auction)` (title `{name} | Subasta Online - Múltiple`, description, canonical `${SITE_URL}/subastas-multiples/{uid}`, OG `website` with the absolute main image), non-UUID/unknown uid → `{}`, same `cache()`d read as the page, upstream 5xx propagates; implement in `app/(public)/subastas-multiples/[uid]/page.tsx`.
- [X] T037 [US5] Tests first `app/__tests__/sitemap.test.ts` additions: `app/sitemap.ts` appends `getAuctionSitemapEntries("multiple")` after the online and sealed entries (all three awaited in parallel), multiple failure keeps `/subastas-multiples`, `revalidate = 3600` kept; implement in `app/sitemap.ts`.
- [X] T038 [US5] Checkpoint: `npx vitest run features/auctions app`, `tsc`, lint; `next build`; raw HTML on `:3100`: list/detail metadata, JSON-LD ×1 on `/subastas-multiples` (matching `MULTIPLE_AUCTIONS_JSON_LD`), ×0 on `/subastas-sobre-cerrado`, ×1 (still) on `/subastas`; `/sitemap.xml` counts recorded here.

---

## Phase 8: Polish & verification

- [X] T039 E2E `e2e/subastas-multiples.spec.ts` (quickstart §3) against `npx next build && npx next start -p 3100`, `PLAYWRIGHT_BASE_URL=http://localhost:3100`: one `describe` per story US1–US5 exactly as quickstart §3 lists; every stateful test logs in as its own `postor-<suffix>@pasalaposta.test`; US3 flip with `page.clock` 90 s before `…f1`'s start under `timezoneId` `America/Lima`, `Asia/Tokyo`, `Europe/Madrid` (identical dates/countdown, flip within 1 s of the 60 s mark — SC-004); SC-005 double press on "Participar Ahora" = exactly one navigation (a navigation-count listener, since there is no Server Action POST to count here, unlike 016); SC-002 listener fails on any browser request to `*.pasalaposta.com` and any WebSocket; never runs against production or navigates all the way into `/sala-subasta-multiple/{slug}` on a live origin (same-origin not-found page only).
- [X] T040 Gates: `npx vitest run` all green (record counts vs T003); `npx vitest run --coverage` ≥ 80 % (target 100 %, SC-008) for `features/auctions/**` (new multiple files and every changed 015/016 file), `app/api/auctions/multiple/**`, `app/(public)/subastas-multiples/**`; `npx tsc --noEmit`; `npm run lint -- --max-warnings=0`; `next build` route kinds as planned (`/subastas-multiples` ƒ, `/subastas-multiples/[uid]` ● revalidate 60 with no prebuilt paths, `/api/auctions/multiple/**` ƒ, `/sitemap.xml` ○ 1h, 015/016 routes unchanged); confirm (SC-007) that every sampled multiple fixture's `detailsHtml`/`termsHtml` still goes through the unchanged `sanitizeDocumentHtml` pipeline (015's existing sanitisation suite, no new surface introduced by this feature) — no new assertion needed beyond re-running that suite, recorded here for traceability.
- [X] T041 Visual parity (research R9, SC-001, ≤ 4 px at 1440/1024/768/375): (a) list — `:3100` default mode vs `https://www.pasalaposta.com/subastas-multiples` (populated, 29 cards on 2026-09-24), GET only, non-GETs fulfilled locally; empty state (`?date=1999-01-01`) compared against 016's already-verified empty-list layout; (b) detail, both card states (countdown running, started) — `:3100` `mock` mode's fixed-clock fixture vs production's own detail for a real multiple auction present on 2026-09-24, GET only, logged-in via 014's client-side fake session; record every delta > 4 px here, distinguishing 017-caused deltas (fix if cheap) from deltas already recorded and accepted in 015/016 (list card fee tag, slider labels, "No hay resultados" alignment, dialog close button — inherited, not re-litigated here).
- [X] T042 Lighthouse (mobile) on `:3100/subastas-multiples` (default mode) and a multiple detail (`mock` mode) per quickstart §5 (`.lighthouse/subastas-multiples*.json`); record scores and production's list score for comparison here (SC-009), alongside 015's and 016's previously recorded scores.
- [X] T043 015/016 regression: `npx vitest run features/auctions app/(public)/subastas app/(public)/subastas-sobre-cerrado app/api/auctions/online app/api/auctions/sealed` green; `e2e/subastas.spec.ts` and `e2e/subastas-sobre-cerrado.spec.ts` green on `:3100` (`mock`) incl. `--repeat-each=3`; re-check both routes' raw HTML metadata and detail markup snapshots unchanged after every generalisation (T011–T014).
- [X] T044 Full E2E suite on `:3100` (`AUCTIONS_API_MODE=mock`); only known failures allowed: `home-account-activation` ×2 (pre-existing, unrelated to auctions) and any parallel `page.goto` timeouts (confirm they pass with `--workers=1`); record results here.
- [X] T045 Cleanup: stop the `:3100` server by its PID only (`lsof -ti tcp:3100 | xargs kill`; never `pkill`, the user's `next dev` keeps running), remove scratch scripts and storage states, keep only the two `.lighthouse/subastas-multiples*.json` reports, restore `test-results/`.

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (T001–T003)**: none.
- **Foundational (T004–T017)**: after Setup; blocks every story. Inside: T004 → T005/T006 (copy/JSON-LD depend on nothing else); T007 (fixtures) can start once T004's raw-type addition lands; T008 depends on T007 (mock dispatch) for its mock-mode assertions; T009 → T010 (favorites slug plumbing needs the query-key generalisation first) → T014; T011/T012/T013 are independent generalisations; T015 depends on T004 (viewer type) and reuses T009's `viewerQueryKey`; T016 depends on T007/T008/T015 (things to export); T017 last.
- **US1 (T018–T021)**: after Foundational.
- **US2 (T022–T026)**: after Foundational; T022 → T023 → T024 → T025; independent of US1 (card link target only).
- **US3 (T027–T030)**: after US2 (`MultipleCard` exists); T027/T028 parallel → T029 → T030.
- **US4 (T031–T034)**: after US2 (`MultipleCard`, `useMultipleViewer`) and T010/T014 (list favorites plumbing); independent of US3.
- **US5 (T035–T038)**: after US1 (T035) and US2 (T036); T037 needs only the Foundational kind config.
- **Polish (T039–T045)**: after all stories; T039 before T040; T045 last.

### Within each story

Tests first and failing → implementation → story checkpoint. Pure/config
modules before hooks, hooks before components, components before pages.

## Parallel Examples

```bash
# Foundational
T005 JSON-LD | T006 metadata copy | T011 showPromotions | T012 DetailStats multiple | T013 CardSummary optional label

# US1
T018 list handler (multiple) | T019 card (multiple)

# US3
T027 flip wiring | T028 ParticipateButton

# US5
T035 list metadata | T036 detail metadata
```

## Implementation Strategy

### MVP first

1. Setup (T001–T003) → Foundational (T004–T017): 015/016 still green.
2. US1 (T018–T021): `/subastas-multiples` browsable and filterable.
3. US2 (T022–T026): multiple detail renders for guests and logged-in
   visitors alike. **STOP and VALIDATE** US1 + US2 (quickstart §1 steps
   1, 2, 6, 7) — MVP = Setup + Foundational + US1 + US2.

### Incremental delivery

4. US3 → the countdown flip and the "Participar Ahora" hand-off.
5. US4 → favorites on cards and the detail.
6. US5 → SEO + sitemap.
7. Polish (T039–T045): E2E, gates, parity, Lighthouse, 015/016
   regression, full suite, cleanup.

## Notes

- 017 is the last of the three auction-list kinds: after this feature,
  every `features/auctions` extension point (`AUCTION_KINDS`, kind-aware
  mock dispatch, `getAuctionSitemapEntries`/`auctionListMetadata`/
  `auctionDetailMetadata`, `retryAuctionList`, `VisitTracker`/`postVisit`
  by slug/kind, the viewer `slug` parameter, the list-favorites `slug`
  parameter) has three real consumers instead of one or two, which is
  the strongest signal available that these generalisations are shaped
  correctly rather than over-fitted to `online`.
- Live-mode checks (detail keys vs. `/products/`, `company.slug`
  presence, MR/research R10) are manual on QA only (quickstart §6), never
  production.

## Analyze log (2026-09-25)

`/speckit-analyze` over spec.md, plan.md, research.md, data-model.md,
contracts/*.md, quickstart.md and tasks.md reported **6 findings (0
CRITICAL, 2 HIGH, 2 MEDIUM, 2 LOW)**. Coverage: 16/16 FR and 9/9 SC have
at least one task (100 %); no unmapped task. All HIGH and MEDIUM items
were remediated in these docs before this log was written (no source
code, `vitest.config.ts` or constitution change); task IDs stayed stable
(T001–T045).

- **H1 (Inconsistency)**: plan.md's source tree listed
  `app/api/auctions/online/favorites/route.ts` as "unchanged; see
  route-handlers.md §1 note", but §1 of that contract does not discuss
  favorites routing at all (it only covers `[slug]/list`) — a dangling
  cross-reference. **Fixed**: reworded to state the actual reason
  (favorites stays a concrete per-kind route, the same convention
  015/016 already used for the viewer/visit routes; only `[slug]/list`
  is a dynamic segment).
- **H2 (Underspecification, would have broken FR-006/spec Assumptions)**:
  the first draft of `toMultipleCardAuction` only added `company` to
  `RightCardAuction`, leaving `CardSummary`'s existing
  `formatPrice(offerAmount, auction.currency)` call to render `S/.` for
  a `PEN` multiple auction's detail — but the spec requires the detail
  card to always show `USD {base_price}` unlabelled, regardless of the
  auction's real currency (unlike the list card, which stays
  currency-aware). **Fixed**: `toMultipleCardAuction` now forces
  `currency: "USD"` on the object it hands to the unmodified
  `CardSummary` (data-model §4, research R1/R3, tasks T013/T023); no
  change to `CardSummary`'s currency logic itself, so 015/016 are
  unaffected.
- **M1 (Coverage gap)**: FR-016's "the dead pre-offer/WebSocket code
  paths… none of these are built at all here, not merely hidden" had no
  task that actually checks their absence. **Fixed**: T016 gained an
  `rg` audit for `usePreofferChannel`/`reconnecting-socket`/
  `sealedOfferSchema`/`SealedOfferForm` under `components/multiple` and
  the new viewer hook.
- **M2 (Coverage gap)**: SC-007 (rich-text sanitisation, zero executable
  content) had no explicit trace to a task, since 017 introduces no new
  sanitisation surface. **Fixed**: T040 now records that the existing
  `sanitizeDocumentHtml` suite (015) is re-run and traced to SC-007
  rather than silently assumed.
- **L1**: T004 referenced a non-existent `types.test.ts` file for the
  `end_hour`-is-ignored mapper assertion; the correct file is the
  existing `mappers.test.ts`. **Fixed**.
- **L2**: two task descriptions carried a leftover drafting artifact
  ("→ wait, no:") from an earlier revision. **Fixed** during self-review
  before this log was written.

No constitution violations beyond the two rows already inherited and
flagged from 015 (Principle II's two entry points, Principle I's Base UI
instead of Radix) — 017 introduces no new deviation of either kind.
