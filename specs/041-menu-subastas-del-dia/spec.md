# Feature Specification: Hide "Subastas del día" When Empty

**Feature Branch**: `041-menu-subastas-del-dia` (spec folder only; work stays on `main`)

**Created**: 2026-11-25

**Status**: Implemented

**Input**: Owner (2026-11-25): "Si no existen subastas del día en /subastas-del-dia, en el menú Vehículos no se debe
mostrar el menú."

## Context

The "Vehículos" menu lists three entries: "Vehículos seminuevos", "Vehículos siniestrados" and "Subastas del día"
(`/subastas-del-dia`). The "today" collection is a backend-chosen list that changes daily and is sometimes empty. When
it is empty, production shows the "Subasta del día" page with "No hay resultados", and the menu still links to it.

The owner wants the menu entry hidden while there is nothing to show. The page itself stays as it is.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - No empty entry in the menu (Priority: P1)

A visitor opens "Vehículos" on a day with no "today" auctions and sees only the entries that lead to something.

**Independent Test**: With the "today" collection empty, open "Vehículos" on desktop and on mobile. "Subastas del día" is not
listed, and the other two entries are.

**Acceptance Scenarios**:

1. **Given** the "today" collection has no auctions, **When** the visitor opens the desktop "Vehículos" mega-menu,
   **Then** it lists "Vehículos seminuevos" and "Vehículos siniestrados" and not "Subastas del día".
2. **Given** the "today" collection has no auctions, **When** the visitor opens "Vehículos" in the mobile menu,
   **Then** the submenu lists the same two entries and not "Subastas del día".
3. **Given** the "today" collection has at least one auction, **When** the visitor opens "Vehículos" on either menu,
   **Then** all three entries are listed, as before.

### User Story 2 - A failed read keeps the entry (Priority: P1)

A transient backend error must not make the menu entry disappear.

**Acceptance Scenarios**:

1. **Given** the "today" read fails, **When** the layout renders, **Then** "Subastas del día" stays in the menu.
2. **Given** "Vehículos" would have no entries left, **When** the menu renders, **Then** the "Vehículos" item itself is
   removed. (Not reachable with today's data, but the rule holds.)

### User Story 3 - No cost to the page's caching (Priority: P2)

The check must not make the public and admin layouts dynamic, and it must reuse the cached read of `/subastas-del-dia`.

**Acceptance Scenarios**:

1. **Given** the layout check, **When** it runs, **Then** it uses the same cached collection read and cache tag as
   `/subastas-del-dia` and reads no cookies.

### Edge Cases

- An empty collection and a failed read look different to the visitor: empty hides the entry; a failure keeps it.
- Only the "Subastas del día" entry depends on the check. "Subastas" and the other "Vehículos" entries never do.
- The hidden state is decided on the server per render, so a new day with auctions shows the entry again when the cache
  entry is revalidated (the same tag as the page).
- The check runs in both layouts (`(public)` and `(admin)`), because both mount the header.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The "Subastas del día" submenu entry MUST NOT render in the desktop mega-menu when the "today" collection
  has no auctions.
- **FR-002**: The same entry MUST NOT render in the mobile menu's "Vehículos" submenu under the same condition.
- **FR-003**: The check MUST return "no auctions" only when the read succeeded and the collection has zero items. A read
  that failed, or any other state, MUST keep the entry.
- **FR-004**: The check MUST reuse `fetchAuctionCollection("today")`, so it shares the page's Data Cache entry and its
  tag (`auctions:collection:today`), and it MUST NOT read cookies.
- **FR-005**: The public and admin layouts MUST pass the hidden submenu ids to `SiteHeader`, which passes them to both
  menus. The filter MUST be data-driven: a list of submenu ids, not a boolean for one entry.
- **FR-006**: A submenu item whose submenu is empty after filtering MUST be removed from the menu.
- **FR-007**: The filter MUST NOT mutate `NAV_ITEMS`.
- **FR-008**: Nothing else changes: the `/subastas-del-dia` page, its data, its routes and the other menu entries.

## Success Criteria *(mandatory)*

- **SC-001**: With the "today" collection empty, the entry is absent from both menus at 1440px and 375px, and the page
  shows "No hay resultados" (checked in a browser).
- **SC-002**: The unit tests cover the filter, the three read outcomes, both menus with and without the prop, and both
  layouts. Type checking and lint pass.
- **SC-003**: No layout becomes dynamic because of the check: the read uses the existing cached fetch and no cookies.

## Assumptions

- The "today" collection is public and changes daily. Its emptiness is a normal state, not an error.
- The list of hidden ids is computed per layout render from the cached read. The menu never shows an entry that leads
  to an empty page for longer than the cache window.
- The same condition may later apply to other curated collections. Only "today" is in scope now.

## Change log

- **2026-11-25**: Spec created and implemented.
  - "Subastas del día" is hidden from the "Vehículos" menu (desktop and mobile) while the "today" collection is empty.
  - A failed read keeps the entry. The check reuses the cached `fetchAuctionCollection("today")`.
  - Files: `features/auctions/has-today-auctions.ts`, `features/auctions/server.ts`,
    `features/layout/lib/visible-nav-items.ts`, `features/layout/constants.ts`,
    `features/layout/components/site-header.tsx`, `features/layout/components/nav-menu.tsx`,
    `features/layout/components/mobile-menu.tsx`, `app/(public)/layout.tsx`, `app/(admin)/layout.tsx`, and their tests.
