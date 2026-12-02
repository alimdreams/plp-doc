# Implementation Plan: Hide "Subastas del día" When Empty

**Branch**: `041-menu-subastas-del-dia` (spec folder only; work on `main`) | **Date**: 2026-11-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/041-menu-subastas-del-dia/spec.md`

## Summary

Hide the "Subastas del día" entry under "Vehículos" in both menus while the "today" collection has no auctions:

1. A server helper, `hasTodayAuctions()`, reads the same cached `fetchAuctionCollection("today")` as the page. It returns
   `false` only for a successful read with zero items.
2. Both root layouts await it and pass the hidden submenu ids to `SiteHeader`, which passes them to `NavMenu` and
   `MobileMenu`.
3. A pure function, `visibleNavItems`, removes the hidden submenu entries and drops an item whose submenu ends up empty.

No route, data, cache or page change.

## Technical Context

**Language/Version**: TypeScript 5, React 19.

**Primary Dependencies**: Next.js 16 App Router (server layouts, client menus), Tailwind CSS v4.

**Storage**: N/A.

**Testing**: Vitest + Testing Library (jsdom); Playwright (Chrome channel) at 1440px and 375px.

**Target Platform**: Web, all viewports.

**Project Type**: Web application (single Next.js app).

**Performance Goals**: The layouts read one cached collection per render. The Data Cache entry is shared with the page, so
no extra upstream request is expected in steady state.

**Constraints**:
- Layouts must not become dynamic or uncached: no cookies, no uncached fetch.
- Alias imports only (`@features`, `@shared`, `@core`, `@app`, `@/`), including in `vi.mock`.

**Scale/Scope**: One helper, one pure function, three components, two layouts, and their tests, plus the spec module.

## Constitution Check

- **Feature-first structure**: the helper lives in `features/auctions`, the menu logic in `features/layout`. ✅
- **Path aliases only**: every import and `vi.mock` path uses an alias. ✅
- **Strict TDD**: the tests were written first and seen to fail (missing modules, and the entry still rendering). ✅
- **No new dependencies**. ✅

## Project Structure

### Documentation (this feature)

```text
specs/041-menu-subastas-del-dia/
├── spec.md
├── plan.md               # this file
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── nav-menu.md
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
features/auctions/
├── has-today-auctions.ts                       # hasTodayAuctions(): cached "today" read → boolean
├── server.ts                                   # re-exports hasTodayAuctions
└── __tests__/has-today-auctions.test.ts

features/layout/
├── constants.ts                                # TODAY_AUCTIONS_SUBMENU_ID
├── lib/visible-nav-items.ts                    # visibleNavItems(items, hiddenIds)
├── components/site-header.tsx                  # hiddenSubmenuIds prop → NavMenu, MobileMenu
├── components/nav-menu.tsx                     # hiddenSubmenuIds prop
├── components/mobile-menu.tsx                  # hiddenSubmenuIds prop
└── __tests__/{visible-nav-items,nav-menu,mobile-menu,site-header}.test.tsx

app/(public)/layout.tsx                         # async; awaits hasTodayAuctions
app/(admin)/layout.tsx                          # async; awaits hasTodayAuctions
app/__tests__/site-layouts.test.tsx             # both layouts pass the flag
app/(admin)/__tests__/layout.test.tsx           # admin shell still renders
specs/020-subastas-del-dia/spec.md              # dated note and Change log entry
specs/002-layout-compartido/spec.md             # dated Change log entry
```

## Key Design Decisions (details in research.md)

1. **Flag from the server, filter in the client.** The layouts decide the flag on the server and pass a list of hidden
   submenu ids to the client header. No zustand store and no effect, so the first paint already has the right menu.
2. **Data-driven list of ids.** `hiddenSubmenuIds` names submenu entries, so the filter works for any future entry.
3. **Same read as the page.** `hasTodayAuctions` calls `fetchAuctionCollection("today")`, sharing its Data Cache entry
   and tag (`auctions:collection:today`).
4. **Failure keeps the entry.** Only a successful, empty read hides it.
5. **Stable memoization in the menus.** The filtered list is memoized on the ids, and the default is one shared empty
   array, so the derived-state pattern in `NavMenu` stays stable.

## Risks

- **Layout latency.** The layouts now await one cached read. A cache hit is cheap; a cold miss adds one upstream call to
  the first render after a revalidation. Accepted: the same call already happens on `/subastas-del-dia`.
- **Stale hidden state.** The entry reappears only after the "today" tag is revalidated, the same as the page's
  content. Accepted: the menu and the page follow the same cache.

## Complexity Tracking

None. One helper, one pure function, and one optional prop per component.
