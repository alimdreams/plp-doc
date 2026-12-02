# Feature Specification: Favoritos (my favorited auctions)

**Feature Branch**: `027-admin-favoritos` (no git branch is created; the directory name is the identifier)

**Created**: 2026-09-26

**Status**: Draft

**Input**: Migrate the private "Favoritos" page of the legacy Angular app: `/admin/favoritos`. A signed-in bidder sees every auction they have favorited as a card grid, using the same card look as the public auction lists (015-020), with a working heart to remove a favorite. It reuses the admin shell, the guest guard and the session handling built by `021-admin-perfil`, and the kind-aware card/favorite infrastructure already built for the public auction lists (`features/auctions`). Only this page is in scope; `026-admin-mis-subastas` is a separate page. Behaviour, copy, endpoint and quirks were taken from the legacy code and GET-only production checks of 2026-09-26 (see `specs/_source-maps/admin-favoritos.md`, cited as "map §n"); nothing was submitted, no credentials were used and no favorite was toggled.

## Clarifications

### Session 2026-09-26

Decisions taken while writing the spec (no human was available: the legacy has one severe correctness bug this migration must not carry forward — a wrong navigation target — plus two real usability gaps; every other page in this project has fixed comparable legacy bugs rather than reproduce them).

- **Card-type bug is fixed, not reproduced (map §0, §9.1).** The legacy renders every favorite as if it were an online auction (no `type` override on the shared card), so a favorited closed or multiple auction links to the wrong detail route (most likely a 404). This migration renders each favorite with its **actual kind** using the same kind-aware `AuctionCard`/`AUCTION_KINDS` infrastructure already built for the public lists (015-020) and the curated collections (018-020), reusing `auctionKindOfType`/`mapCollectionItem`'s exact `type` 1/online, `2`/sealed, `3`/multiple convention (any other or missing value → online, the same safe default already used elsewhere in this codebase). See Assumptions for what happens if the real payload turns out to carry no `type` at all.
- **Every card gets an interactive heart, regardless of kind (map §9.2).** The public sealed cards hide the heart everywhere else in the site (`AUCTION_KINDS.sealed.card.heart === "none"`), because a guest browsing the sealed list has no session yet. On this page every visitor is signed in and every card is, by definition, already a favorite — removing it is the whole point of the page — so the heart is interactive here regardless of the auction's kind, overriding that default for this page only.
- **Un-favoriting removes the card from the grid (map §3.2, §9.4).** The legacy only flips the heart in place, leaving a stale, no-longer-favorited card on screen until reload. Since every card here starts as a favorite, any card whose favorite state turns falsy after a successful removal is taken out of the grid immediately (no confirmation step, no animation beyond the existing fade already used for list removals elsewhere).
- **Real pagination replaces the legacy's silent first-page-only truncation (map §0, §3.1, §9.3).** The endpoint returns the standard `{count, next, previous, results}` envelope (same shape as the public auction lists); the legacy destructures `next` and never uses it. This page loads the first page on the server and offers a "Ver más" action for the rest, the same convention already used by `022-admin-estado-cuenta-listado`'s and `025-admin-historial-facturacion`'s mobile cards.
- **Grid layout aligns with the already-built collection grid, not the legacy's fluid one (map §9.6).** `CollectionCards`' fixed Tailwind breakpoints (1/2/3/4 columns at 0/768/992/1200px) are reused verbatim instead of the legacy's breakpoint-free `auto-fill, minmax(290px,1fr)`, for visual consistency with every other auction grid already migrated.
- **No separate favorites-lookup call is needed.** Every item on this page is already known to be a favorite (that is the query itself), so each card's initial heart state is seeded directly from the list response's own favorite id — unlike the public list pages, which need a separate `useListFavorites` read because most of their items are *not* favorited.

## Resolved while writing this spec (informed defaults)

- **Scope** (map §0, §1): one page, one grid, no form, no tabs, no filters, no search; feedback is inline (skeleton, grid, "Ver más", empty state, error state). The module's `'**'` child redirects to `''`, so plp-fend needs no extra route (`next.config` treats an unknown `/admin/favoritos/*` as not-found, same convention as 025/026).
- **Shell** (map §1): `(admin)` layout (header, footer, WhatsApp widget) + community banner after the grid, same as every admin page since 021.
- **Hand-off** (map §1): the only entry point is the header user menu item "Mis favoritos" (`features/layout/constants.ts` `USER_MENU`), already pointing to `/admin/favoritos` — no change needed there.
- **Cards** (map §2): the exact same `AuctionCard` used by the public lists and the curated collections, one per favorite, each kind rendered with its own kind's stats/badge/time-wording settings (`AUCTION_KINDS`) except the heart, which is always interactive here (Clarifications).
- **Loading/empty/error**: a skeleton grid (site convention) replacing the legacy's fixed 4 skeletons, a styled empty state "No hay resultados" when there are zero favorites, and a real error state with retry (fixing the legacy's infinite skeleton on a failed fetch).
- **Mock**: outside production a deterministic mock returns two pages of favorites (to exercise "Ver más") mixing all three kinds, including at least one sealed favorite (heart still interactive here per Clarifications) and one multiple favorite, so every card variant and the pagination path are exercised without a real account.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See my favorited auctions (Priority: P1)

A signed-in bidder opens "Mis favoritos" from the account menu and sees every auction they have favorited as a grid of cards, each looking exactly like it does on the public lists, with its own badge, stats and time wording for its real kind.

**Why this priority**: it is the whole page.

**Independent Test**: with the mock backend, sign in, open `/admin/favoritos`, see the grid populated with online, sealed and multiple favorites, each linking to its own correct detail route.

**Acceptance Scenarios**:

1. **Given** a signed-in visitor, **When** the page opens, **Then** it shows the `h1` "Mis favoritos", the subtitle "Encuentra aquí todos los artículos que has marcado como favoritos para acceder a ellos fácilmente.", a loading skeleton, then a responsive card grid (1 column, 2 from 768px, 3 from 992px, 4 from 1200px), and the community banner.
2. **Given** a card for a sealed or multiple favorite, **Then** it shows that kind's own badge, time wording and stats rule (map §2, `AUCTION_KINDS`) and its image/name link to the auction's real detail route (`/subastas-sobre-cerrado/{uid}` or `/subastas-multiples/{uid}`, never `/subastas/{uid}`).
3. **Given** the grid, **When** there are no favorites, **Then** a single styled empty-state card reads "No hay resultados" in place of the grid.
4. **Given** more favorites exist than the first page, **When** the visitor presses "Ver más", **Then** the next page's cards are appended without losing the ones already shown, and the button disappears once there is no further page.

---

### User Story 2 - Remove a favorite from here (Priority: P1)

From a card, the visitor can un-favorite the auction, and it disappears from this page immediately.

**Why this priority**: managing favorites is the second half of this page's purpose (the first being seeing them); it must not require a reload to reflect a change made here.

**Independent Test**: with the mock, click a card's heart; the card is removed from the grid without a page reload; reload the page and confirm it stays gone.

**Acceptance Scenarios**:

1. **Given** a card, **When** the visitor clicks the filled heart, **Then** it calls the same favorite Server Action used by the public cards (`DELETE /favorites/{id}/`), and on success the card is removed from the grid (no confirmation step).
2. **Given** the removal request fails, **Then** the card's heart reverts to filled and the card stays in the grid (no silent data loss).
3. **Given** a card for a sealed favorite, **Then** its heart is interactive here even though the public sealed cards never show one (Clarifications).

---

### User Story 3 - Guests and expired sessions (Priority: P1)

A visitor without a session opening the page is sent to `/auth/login` carrying the page they wanted and returns to it after logging in; a session the API rejects is cleared and follows the same route. This reuses the 021 guard unchanged.

**Why this priority**: the page is private.

**Independent Test**: with no cookies open `/admin/favoritos`; the URL becomes `/auth/login?returnUrl=%2Fadmin%2Ffavoritos`.

**Acceptance Scenarios**:

1. **Given** no session, **When** opening the page, **Then** the visitor is redirected to `/auth/login?returnUrl=<encoded path>` before any private content renders.
2. **Given** a session the API rejects (403) when fetching the list, **Then** the session is cleared and the visitor goes to the login with the same `returnUrl` (through `/api/auth/expired`).
3. **Given** the page, **Then** it is `noindex, nofollow`, absent from the sitemap, titled `Favoritos | Pasa La Posta` with the site's default description.

---

### User Story 4 - Resilient list (Priority: P1)

A failed fetch, a malformed row, or an unknown auction kind never breaks the page.

**Why this priority**: the legacy has no error handling at all (infinite skeleton on failure); the migration must not inherit it, and a bad or missing `type` on one row must not crash the whole grid.

**Independent Test**: with the mock forced to fail, open the page and see an error state with a retry action, not an endless skeleton; with a row carrying no recognisable `type`, see it render as an online-styled card rather than throwing.

**Acceptance Scenarios**:

1. **Given** the list request fails (network, 5xx, unreadable body), **Then** the skeleton is replaced by an error state with a retry action, never left spinning.
2. **Given** a row with no `type` field or an unrecognised one, **Then** it renders with the online kind's look (safe default, Clarifications) instead of throwing.
3. **Given** live mode is not fully enabled (`FAVORITES_API_MODE=live` together with `AUTH_API_MODE=live`), **Then** the mock answers and no external call is made.

### Edge Cases

- A favorite whose nested auction is missing required fields (image, name) renders with the same fallbacks `AuctionCard` already applies elsewhere (it is not re-validated here).
- Removing the last favorite on a page leaves the grid showing only the remaining pages already loaded (or the empty state, if none remain anywhere).
- Pressing "Ver más" while a removal on an earlier page is in flight does not lose or duplicate rows.
- A page beyond the last one is never requested (the button disappears once `next` is absent).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `/admin/favoritos` MUST render for a signed-in visitor inside the shared admin shell (header, footer, WhatsApp widget), with the header copy and layout of map §2, followed by the favorites grid and the community banner.
- **FR-002**: Guests MUST be redirected to `/auth/login?returnUrl=<encoded path>` (the `/admin/*` guard), the page MUST re-check the session on the server, and a session the API rejects MUST be cleared and sent to the login with the same `returnUrl` (reusing `/api/auth/expired`).
- **FR-003**: The page MUST be `noindex, nofollow`, absent from the sitemap, titled `Favoritos | Pasa La Posta` with the site's default description, and MUST show a loading skeleton while the first page is being fetched.
- **FR-004**: The page MUST fetch the first page of favorites on the server (`GET /favorites/?page=1`), render one `AuctionCard` per favorite in the reused `CollectionCards`-style responsive grid (1/2/3/4 columns at 0/768/992/1200px), and MUST offer a "Ver más" action that fetches and appends the next page while `next` is present, using the same Server Action pattern as 022/025's mobile "Ver más".
- **FR-005**: Each favorite row's kind MUST be derived from its `type` field using the existing `1`→online/`2`→sealed/`3`→multiple convention (any other or missing value → online); the card MUST render with that kind's own badge, time wording and stats settings (`AUCTION_KINDS`) and link to that kind's real detail route.
- **FR-006**: Every card on this page MUST render with an interactive heart regardless of its kind's default (overriding the sealed kind's site-wide "no heart" convention for this page only), seeded with the favorite id already present in the list response (no separate favorites-lookup read is needed).
- **FR-007**: The favorite heart MUST reuse the existing `FavoriteButton`/`useFavoriteToggle` component pair unchanged (`features/auctions`), scoped to this page's own query key; on a successful removal the corresponding card MUST be removed from the grid without a reload; on a failed removal the card MUST stay with its heart reverted to filled.
- **FR-008**: When the list is empty, the grid MUST be replaced by a single styled "No hay resultados" state.
- **FR-009**: When the list request fails, the page MUST show an error state with a retry action instead of leaving the skeleton visible indefinitely.
- **FR-010**: The mapper from a wire row to a favorite item MUST be defensive: a missing or unrecognised `type`, or a nested auction missing non-critical fields, MUST fall back to a safe default (online kind, `AuctionCard`'s own existing fallbacks) rather than throw or drop the row silently from the count.
- **FR-011**: A `FAVORITES_API_MODE` switch MUST decide between the real API (`live`, honoured only together with `AUTH_API_MODE=live`) and a deterministic mock for every other value; the mock MUST return at least two pages covering all three kinds, with no external call. The constitution's env table and `env.example` MUST document it.
- **FR-012**: Layout MUST reuse the shared design tokens and components (`PageContainer`, `BannerCta`, `Skeleton`, `AuctionCard`, `FavoriteButton`) rather than rebuilding them.
- **FR-013**: UI copy is Spanish and verbatim from the map; identifiers, comments, tests and documentation are English.
- **FR-014**: The existing hand-off (`USER_MENU` item "Mis favoritos") MUST keep landing on `/admin/favoritos` and this MUST be covered by tests; no other page is migrated by this feature.

### Key Entities

- **FavoriteItem**: one row of the list — the favorite's own `id` (used for removal and as the card's initial `favoriteId`), its `kind` (online/sealed/multiple, derived per FR-005), and the nested auction rendered through the existing `AuctionItem` shape/mapper.
- **FavoritesPage**: `{items: FavoriteItem[], count, hasNext}`, the paginated read.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A guest opening the page reaches the login in one redirect and, after logging in, the page, in 100% of the E2E runs.
- **SC-002**: With the mock, a visitor sees a populated grid covering all three kinds, in under 5 seconds from navigation, and "Ver más" reveals the second page without losing the first.
- **SC-003**: Every card links to its kind's real detail route; no favorited sealed or multiple auction ever links to `/subastas/{uid}`.
- **SC-004**: Removing a favorite takes it out of the grid within the same interaction, with no full-page reload, in 100% of the E2E runs.
- **SC-005**: A forced fetch failure never leaves the skeleton visible for more than the mock's response window; an error state with retry appears instead.
- **SC-006**: At 1440, 1024, 768 and 375 px there is no horizontal scroll and the grid reflows without breaking a card's internal layout.
- **SC-007**: All existing E2E suites keep passing; unit coverage of the new and changed files is at least 80%.

## Assumptions

- The authenticated payload of `GET /favorites/` could not be observed (no credentials, and none may be used): the envelope (`{count, next, previous, results}`) is assumed to match every other paginated auction endpoint already documented (`specs/_source-maps/auctions.md`), and each row's `type` field is assumed to exist (directly or nested in the auction object) following the same convention already used by the curated-collection endpoints (`auctionKindOfType`). If the real payload carries no discriminator at all, every favorite renders with the online kind's look (the same safe default already decided) until a maintainer confirms the real shape and this assumption is revisited — this is strictly safer than the legacy (which never had a fallback path at all, only a hard-coded wrong default).
- The admin shell, guard, `/api/auth/expired`, session handling, and the favorite-toggle Server Action already exist (021, 015-020) and are reused unchanged.
- The other admin pages (perfil, estado de cuenta, recargar/recuperar saldo, facturación, mis subastas) are out of scope; `026-admin-mis-subastas` is a separate feature.
