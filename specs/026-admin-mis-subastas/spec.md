# Feature Specification: Mis subastas (my auctions bidding history)

**Feature Branch**: `026-admin-mis-subastas` (no git branch is created; the directory name is the identifier)

**Created**: 2026-09-26

**Status**: Draft

**Input**: Migrate the private "Mis subastas" page of the legacy Angular app: `/admin/mis-subastas`. A signed-in bidder sees every auction they have bid on as a grid of cards (kind badge, image gallery, favorite heart, visit/offer/participant counts, their last offer, and a won/lost outcome pill), fetched from one unpaginated endpoint. It reuses the admin shell, the guest guard and the session handling built by `021-admin-perfil`, and the favorite-toggle mechanics already built for the public auction cards (`015`-`020`). Only this page is in scope; `027-admin-favoritos` is a separate page. Behaviour, copy, endpoint and quirks were taken from the legacy code and GET-only production checks of 2026-09-26 (see `specs/_source-maps/admin-mis-subastas.md`, cited as "map §n"); nothing was submitted, no credentials were used and no favorite was toggled.

## Clarifications

### Session 2026-09-26

Decisions taken while writing the spec (no human was available: faithful parity with the legacy where it is clear, the safest/most consistent-with-the-rest-of-the-site option where the legacy is ambiguous, buggy or silent).

- **No tabs, no filters, no pagination (map §0, §9.2, §9.3).** The legacy has no `mat-tab`, no status field and no date field anywhere in this module; the always-rendered won/lost pill on every card is the only signal, and it suggests the endpoint already returns a finished bidding history rather than a live tracker. Nothing confirms a richer server shape exists. This page ships as a **single flat, unpaginated grid**, matching the legacy exactly; adding tabs or pagination is deferred (see Assumptions) until a real payload can be inspected.
- **Detail link stays out of scope (map §9.5).** The legacy never links a card to the auction's own detail page (`/subastas/...`, `/subastas-sobre-cerrado/...`, `/subastas-multiples/...`); only the image (gallery) and the heart are clickable. This migration keeps that: adding a detail link is a real improvement but a separate decision, not silently bundled here.
- **Legacy bugs are fixed, not reproduced (map §9.6):** the "no `.catch` → infinite spinner on error" bug becomes a real error state; the empty-state `<li>` gets the correct card styling (the legacy's mismatched CSS class is not migrated); the gallery's hover "expand" affordance is shown only when `auction_media.images.length > 0` (the legacy shows it unconditionally and swallows the click on an empty gallery); and every dereference (`auction_media`, `fee`, `type`) is null-safe (the legacy would throw on a missing field).
- **Money format**: use the site's fixed 2-decimal USD convention (`USD 1,234.00`), consistent with the sibling admin pages, not the legacy's bare `number` pipe (3 decimals, no fixed places) — a formatting fix, not a behaviour change.
- **Fallback cover image**: reuse the existing public auction-card placeholder asset already shipped in plp-fend rather than adding a new one for a single, rarely-hit case (map §9.4); this is a visual-only default with no data impact.

Clarify pass (two questions, self-answered — no human available):

- Q: What should the failed-load state say and do, since the legacy has no error handling at all? → A: Reuse the site's existing convention exactly (`features/account-statement`'s `StatementError`): the message "No pudimos cargar tus subastas en este momento." and a "Reintentar" button that calls `router.refresh()`. Consistent with every other list page instead of inventing new copy. FR-010.
- Q: Should the favorite heart get its own error-toast copy for this page? → A: No — reuse the existing `FavoriteButton`/`useFavoriteToggle` component pair unchanged (`features/auctions`), which already toggles optimistically and shows its own toast on failure; this page only supplies a `{kind: "list", uid, queryKey}` target, no new copy or component. FR-008.

## Resolved while writing this spec (informed defaults)

- **Scope** (map §0, §1): one page, one grid, no steps, no result page; feedback is inline (spinner, grid, empty state, error state). The module's `'**'` child redirects to `''`, so plp-fend needs no extra route (`next.config` already treats unknown `/admin/mis-subastas/*` as not-found, same convention as 025).
- **Shell** (map §1): `(admin)` layout (header, footer, WhatsApp widget) + community banner after the grid, same as every admin page since 021.
- **Hand-off** (map §1): the only entry point is the header user menu item "Mis subastas" (`features/layout/constants.ts` `USER_MENU`), already pointing to `/admin/mis-subastas` — verified against the legacy toolbar exactly, no changes needed there.
- **Cards** (map §2.1): kind badge (Online/Sobre cerrado/Múltiple, reusing the existing `AUCTION_KINDS`-style colours already documented in `specs/_source-maps/auctions.md`), cover image opening a gallery modal, a favorite heart reusing the existing `useFavoriteToggle`/favorite Server Action, "Lote: {id}" tag, 2-line clamped name, a summary row (visits always, ofertas only for `type === 1`, participantes always), "Última oferta recibida" amount, fee tag copy, and an always-rendered won (green) / lost (red) outcome pill with the last offer amount.
- **Gallery** (map §2.3): a Swiper-based modal reusing the same gallery mechanics already built for the public auction detail pages (015-020), opened only when the auction has at least one image.
- **Loading/empty/error**: a skeleton grid while loading (site convention, replacing the legacy's plain spinner), a styled empty state "No hay resultados" when the list is empty, and a real error state with a retry affordance when the request fails (fixing the legacy's infinite spinner).
- **Mock**: outside production a deterministic mock returns a fixed set of auctions across all three kinds, including at least one won, one lost, one with an empty gallery, and one with no favorite, so every card branch is exercised without a real account.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See my bidding history (Priority: P1)

A signed-in bidder opens "Mis subastas" from the account menu and sees every auction they have bid on as a grid of cards: the auction's kind, image, name, visit/offer/participant counts, their last offer, and whether they won or lost.

**Why this priority**: it is the whole page.

**Independent Test**: with the mock backend, sign in, open `/admin/mis-subastas`, see the grid populated with cards covering all three auction kinds and both outcomes.

**Acceptance Scenarios**:

1. **Given** a signed-in visitor, **When** the page opens, **Then** it shows the `h1` "Mis subastas", the subtitle "Administra y sigue el estado de tus subastas en un solo lugar. ¡Haz tu mejor oferta y gana!", a loading skeleton, then a CSS grid of cards (one per auction), and the community banner.
2. **Given** a card, **Then** it shows the correct kind badge ("Online" / "Sobre cerrado" / "Múltiple") with the colours of map §2.1, the cover image (or the fallback when there is none), "Lote: {id}", the 2-line clamped name, "{visits} visitas", "{total_offers} ofertas" only when the kind is Online, "{participants} participantes", "Última oferta recibida" with the formatted USD amount, the fee copy "{fee.name} del precio adjudicado", and an outcome pill reading "Ganaste la subasta" (green) when the visitor won or "Perdiste la subasta" (red) otherwise, each with the formatted last-offer amount.
3. **Given** the grid, **When** there are no auctions, **Then** a single styled empty-state card reads "No hay resultados" in place of the grid.

---

### User Story 2 - Browse images and manage favorites (Priority: P2)

From a card, the visitor can open the auction's photo gallery and toggle it as a favorite, exactly as on the public auction cards.

**Why this priority**: secondary interactions on an already-loaded list; the page delivers its core value (US1) without them.

**Independent Test**: with the mock, click a card's image to open the gallery (when it has photos) and click the heart to toggle a favorite; reload and see the favorite state persisted by the mock.

**Acceptance Scenarios**:

1. **Given** a card whose auction has at least one photo, **When** the visitor clicks the image, **Then** a modal gallery opens with navigation between photos and a close control; **given** an auction with no photos, **Then** the image shows no click affordance and nothing opens.
2. **Given** a card, **When** the visitor clicks the favorite heart, **Then** it toggles filled/outline immediately and calls the same favorite Server Action used by the public cards (POST to add, DELETE to remove); a failure restores the previous state and shows a brief error.
3. **Given** a guest session expires between page load and the click, **When** the heart is clicked, **Then** the visitor is redirected to `/auth/login?returnUrl=%2Fadmin%2Fmis-subastas` (same as any other private action).

---

### User Story 3 - Guests and expired sessions (Priority: P1)

A visitor without a session opening the page is sent to `/auth/login` carrying the page they wanted and returns to it after logging in; a session the API rejects is cleared and follows the same route. This reuses the 021 guard unchanged.

**Why this priority**: the page is private.

**Independent Test**: with no cookies open `/admin/mis-subastas`; the URL becomes `/auth/login?returnUrl=%2Fadmin%2Fmis-subastas`.

**Acceptance Scenarios**:

1. **Given** no session, **When** opening the page, **Then** the visitor is redirected to `/auth/login?returnUrl=<encoded path>` before any private content renders.
2. **Given** a session the API rejects (403) when fetching the list, **Then** the session is cleared and the visitor goes to the login with the same `returnUrl` (through `/api/auth/expired`).
3. **Given** the page, **Then** it is `noindex, nofollow`, absent from the sitemap, titled `Mis subastas | Pasa La Posta` with the site's default description.

---

### User Story 4 - Resilient list (Priority: P1)

A failed fetch, a malformed row, or an empty gallery never breaks the page.

**Why this priority**: the legacy has no error handling at all (infinite spinner on failure, crash on a missing field); the migration must not inherit either.

**Independent Test**: with the mock forced to fail, open the page and see an error state with a retry action, not an endless skeleton; with a row missing `auction_media` or `fee`, see the card render with sensible fallbacks instead of crashing.

**Acceptance Scenarios**:

1. **Given** the list request fails (network, 5xx, unreadable body), **Then** the skeleton is replaced by an error state with a retry action, never left spinning.
2. **Given** a row missing `auction_media`, `fee`, or an unrecognised `type`, **Then** the card renders with a fallback image/fee copy/default badge instead of throwing.
3. **Given** live mode is not fully enabled (`MY_AUCTIONS_API_MODE=live` together with `AUTH_API_MODE=live`), **Then** the mock answers and no external call is made.

### Edge Cases

- An auction with an empty gallery (`images.length === 0`) shows no hover/click affordance on its image.
- `total_offers` is hidden for Sobre cerrado and Múltiple auctions (kept from the legacy: the field is meaningless outside Online auctions), never shown as `0` or blank in its place.
- A `null`/`undefined` amount renders as `USD 0.00`, never a bare "USD" with nothing after it (fixing the legacy's blank output).
- Favorite toggle failures never remove or duplicate a card; only the heart state may revert.
- The list is unbounded (no pagination in the legacy); a very large result set still renders without pagination in this version (see Assumptions for the future improvement).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `/admin/mis-subastas` MUST render for a signed-in visitor inside the shared admin shell (header, footer, WhatsApp widget), with the header copy and layout of map §2, followed by the auction grid and the community banner.
- **FR-002**: Guests MUST be redirected to `/auth/login?returnUrl=<encoded path>` (the `/admin/*` guard), the page MUST re-check the session on the server, and a session the API rejects MUST be cleared and sent to the login with the same `returnUrl` (reusing `/api/auth/expired`).
- **FR-003**: The page MUST be `noindex, nofollow`, absent from the sitemap, titled `Mis subastas | Pasa La Posta` with the site's default description, and MUST show a loading skeleton while the list is being fetched.
- **FR-004**: The page MUST fetch the visitor's auctions from one call with no query parameters, treat the response as a flat list (no pagination), and render one card per item in a responsive CSS grid (`minmax(290px,1fr)`, gap per map §2).
- **FR-005**: Each card MUST show: the kind badge (Online/Sobre cerrado/Múltiple, map §2.1 colours), the cover image or a fallback placeholder, "Lote: {id}", the 2-line clamped auction name, "{visits} visitas" (always), "{total_offers} ofertas" (Online only), "{participants} participantes" (always), "Última oferta recibida" with the formatted amount, the fee copy "{fee.name} del precio adjudicado", and an outcome pill ("Ganaste la subasta" green / "Perdiste la subasta" red) with the formatted last-offer amount.
- **FR-006**: Money amounts on this page MUST use the site's fixed 2-decimal USD format (`USD 1,234.00`), applied to both "Última oferta recibida" and the outcome pill's amount.
- **FR-007**: A card's cover image MUST open a photo gallery modal (Swiper-based, reusing the existing gallery component) only when the auction has at least one image; with an empty gallery the image MUST show no click/hover affordance.
- **FR-008**: The favorite heart on each card MUST reuse the existing `FavoriteButton`/`useFavoriteToggle` component pair unchanged (`features/auctions`), supplying a `{kind: "list", uid, queryKey}` target scoped to this page's list; no new component, copy or error toast is introduced.
- **FR-009**: When the list is empty, the grid MUST be replaced by a single styled "No hay resultados" state (not an unstyled list item as in the legacy).
- **FR-010**: When the list request fails, the page MUST show the message "No pudimos cargar tus subastas en este momento." and a "Reintentar" button that reloads the list (same convention as `features/account-statement`'s `StatementError`), instead of leaving the skeleton visible indefinitely.
- **FR-011**: The mapper from the API row to the card MUST be defensive: a missing `auction_media`, `fee`, or an unrecognised `type` MUST fall back to a safe default (placeholder image, empty fee copy, a default badge) rather than throw.
- **FR-012**: A `MY_AUCTIONS_API_MODE` switch MUST decide between the real API (`live`, honoured only together with `AUTH_API_MODE=live`) and a deterministic mock for every other value; the mock MUST return a fixed set covering all three kinds, at least one won and one lost outcome, one auction with an empty gallery, and mixed favorite states, with no external call. The constitution's env table and `env.example` MUST document it.
- **FR-013**: Layout MUST reuse the shared design tokens and components (`PageContainer`, `BannerCta`, `Skeleton`, the existing gallery/favorite components) rather than rebuilding them.
- **FR-014**: UI copy is Spanish and verbatim from the map; identifiers, comments, tests and documentation are English.
- **FR-015**: The existing hand-off (`USER_MENU` item "Mis subastas") MUST keep landing on `/admin/mis-subastas` and this MUST be covered by tests; no other page is migrated by this feature.

### Key Entities

- **MyAuctionCard**: one row of the list — `id`, `name`, `type` (online/sealed/multiple), cover image and gallery images, `visits`, `total_offers` (Online only), `participants`, the visitor's last offer, the fee label, `liked` state, and the win/lose outcome.
- **FavoriteToggle**: the existing shared entity (already modelled for the public cards) reused unchanged for the heart on this page.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A guest opening the page reaches the login in one redirect and, after logging in, the page, in 100% of the E2E runs.
- **SC-002**: With the mock, a visitor sees a populated grid covering all three auction kinds and both outcomes, in under 5 seconds from navigation.
- **SC-003**: A forced fetch failure never leaves the skeleton visible for more than the mock's response window; an error state with retry appears instead, in 100% of the E2E runs.
- **SC-004**: Every label and copy string listed in the map appears verbatim; the documented decisions (fixed bugs, money format) are the only differences.
- **SC-005**: At 1440, 1024, 768 and 375 px there is no horizontal scroll and the grid reflows without breaking a card's internal layout.
- **SC-006**: All existing E2E suites keep passing; unit coverage of the new and changed files is at least 80%.

## Assumptions

- The authenticated payload of `GET /my-auctions/` could not be observed (no credentials, and none may be used): the row shape is modelled from the legacy template bindings and read leniently. A maintainer must compare one real response before enabling `MY_AUCTIONS_API_MODE=live`, in particular to confirm whether `is_winner`/`last_offer` distinguish a finished auction from one still in progress.
- The list stays a flat, unpaginated grid for this iteration, matching the legacy exactly (see Clarifications); adding tabs, filters or pagination is a follow-up once a real payload confirms the fields needed to support them.
- Adding a link from a card to the auction's own detail page is a real improvement but out of scope for this migration (legacy parity, see Clarifications); it can be proposed separately.
- The admin shell, guard, `/api/auth/expired`, session handling and the favorite-toggle Server Action already exist (021, 015-020) and are reused unchanged.
- The other admin pages (perfil, estado de cuenta, recargar/recuperar saldo, facturación, favoritos) are out of scope; `027-admin-favoritos` is a separate feature.
