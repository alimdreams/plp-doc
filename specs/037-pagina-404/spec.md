# Feature Specification: Branded "Page Not Found" Page

**Feature Branch**: `037-pagina-404` (spec folder only; no branch was created, work stays on the current branch)

**Created**: 2026-11-24

**Status**: Draft

**Input**: User description: "Branded 'page not found' page. Today no such page exists and Angular never had
one (its catch-all route redirected to home). Since the spec 036 follow-up, auction detail pages answer 'not
found' when the backend no longer has the auction (ended or removed) or the identifier is malformed, and
unknown addresses anywhere also answer 'not found'. Follow the owner's reference layout: a large centered
illustration on a light grey area, a big bold heading, a grey subtitle and a single plain link back home. The
illustration must be auction-themed, not the reference's character. Copy: '¡Ups... 404!', 'La página que
buscas no existe o ya no está disponible.', 'Volver al inicio'."

## Context

Auction detail pages exist only while the auction exists in the backend. Once an auction ends and the backend
removes it, its address must stop existing (owner, 2026-11-24): the site answers "not found" instead of
redirecting to the home page, so search engines drop the address cleanly instead of treating it as a soft
error. The same answer applies to any address the site does not have.

Today the site has no page for that answer, so visitors would see the framework's bare default screen: no
header, no footer, no brand, no way back. This feature gives that answer a branded page that keeps the visitor
on the site.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visitor reaches an ended auction (Priority: P1)

A visitor follows an old link (search result, shared message, bookmark) to an auction that has ended and been
removed. Instead of a bare error screen, they see an auction-themed "404"
illustration, a friendly message explaining the page no longer exists, and a link back to the home page.

**Why this priority**: Ended auctions are the most frequent source of missing pages on this site; every
auction address eventually stops existing.

**Independent Test**: Open the address of an auction the backend no longer has; the response is "not found"
and the page shows the illustration, heading, subtitle and home link, with no site header or footer.

**Acceptance Scenarios**:

1. **Given** an auction the backend no longer has, **When** a visitor opens its detail address (online, sealed
   offer or multiple), **Then** the site answers with the "not found" status and shows the branded page.
2. **Given** a detail address with a malformed auction identifier, **When** a visitor opens it, **Then** the
   site answers "not found" with the same page.
3. **Given** the branded page is shown, **When** the visitor activates "Volver al inicio", **Then** they land
   on the home page.

---

### User Story 2 - Visitor types or follows an unknown address (Priority: P2)

A visitor opens an address the site does not have (typo, old Angular-only address, broken link). They see the
same branded page, full screen, with no site header or footer.

**Why this priority**: Less frequent than ended auctions, but today these visitors get the bare default screen.

**Independent Test**: Open an address that matches no page; the response is "not found" and the branded page
is shown, with no site header or footer.

**Acceptance Scenarios**:

1. **Given** an address that matches no page, **When** a visitor opens it, **Then** the site answers "not found"
   and shows the branded page without a site header or footer.

---

### User Story 3 - Search engines drop missing pages (Priority: P2)

Search engines that request a missing address receive the "not found" status and an instruction not to index
the page, so ended auctions disappear from search results and the branded page itself is never indexed.

**Why this priority**: The SEO reason behind the owner's decision to stop redirecting missing auctions home.

**Independent Test**: Request a missing address as a crawler; the status is "not found", the page carries a
title and a do-not-index instruction, and it has no canonical address pointing elsewhere.

**Acceptance Scenarios**:

1. **Given** any missing address, **When** it is requested, **Then** the status is "not found" (never a
   redirect, never a success status), the page title is "Página no encontrada | Pasa La Posta" and the page asks not to be
   indexed.

### Edge Cases

- A visitor on a phone (320 px wide): the illustration scales down to the screen width without horizontal
  scrolling; heading, subtitle and link stay readable.
- A visitor using a screen reader: the illustration is decorative and not announced; the heading is the page's
  single top-level heading; the link has a clear name.
- Images disabled or the illustration fails to load: the heading, subtitle and link are still shown and usable.
- An auction detail fails because the backend is down (not because the auction is gone): this page is NOT shown;
  the existing error behavior (last good page, or the error screen with retry) stays.
- Private area (`/admin/**`) and standalone pages (live rooms, thank-you pages): out of scope here; they keep
  whatever their own area shows.
- A visitor who arrives with the profile-required modal or WhatsApp widget active elsewhere on the site: the
  404 page does not need them (see Assumptions).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The site MUST show one branded "page not found" page whenever a public page reports that its
  content does not exist (including auction details whose auction is gone or whose identifier is malformed) and
  whenever an address matches no page.
- **FR-002**: The page MUST be served with the "not found" status (404), never a redirect and never a success
  status.
- **FR-003**: The page MUST NOT show the site header, menu or footer (owner decision 2026-11-24). It is a clean
  full-screen page: only the illustration, heading, subtitle and home link, centered on the background.
- **FR-004**: The page MUST follow the owner's reference layout, top to bottom and horizontally centered, on a
  light grey content area (#F5F6F8):
  1. a large auction-themed "404" illustration (up to about 760 px wide on desktop, scaling down to the
     available width on small screens);
  2. a large bold heading: "¡Ups... 404!";
  3. a grey subtitle: "La página que buscas no existe o ya no está disponible.";
  4. a single plain text link, with extra space above it: "Volver al inicio", leading to the home page.
- **FR-005**: The illustration MUST be auction-themed and MUST NOT use the reference's character. Approved draft
  (see `illustration-draft.png`): the digits "4 0 4" in the site's primary blue, the "0" drawn as a dark
  bidding paddle, a "CERRADA" tag hanging from the first "4", and an auction gavel striking a sound block. The
  owner may request visual adjustments before sign-off.
- **FR-006**: The illustration MUST be decorative for assistive technology (not announced); the heading MUST be
  the page's only top-level heading; colors MUST meet WCAG AA contrast for the heading, subtitle and link.
- **FR-007**: The page MUST have the title "Página no encontrada | Pasa La Posta" and MUST instruct search engines not to index
  it (links may be followed).
- **FR-008**: The page MUST be usable without the illustration (text and link always render).
- **FR-009**: Backend failures other than "the content does not exist" MUST NOT show this page; existing error
  handling stays unchanged.
- **FR-010**: The page MUST be covered by automated tests: content, link destination, decorative image,
  metadata (title, do-not-index), and an end-to-end check that a missing auction address and an unknown address
  both answer 404 with the branded page.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of missing addresses tested (ended auction of each of the 3 kinds, malformed identifier,
  unknown address) answer with the "not found" status and the branded page.
- **SC-002**: A visitor on the 404 page can reach the home page in one action.
- **SC-003**: The page displays without horizontal scrolling at 320, 768, 992 and 1440 px widths.
- **SC-004**: Zero 404 pages appear as indexable in a crawl of the site (all carry the do-not-index
  instruction).
- **SC-005**: Automated accessibility checks report no violations on the page.

## Assumptions

- Copy is in Spanish like the rest of the site UI; the reference image's English text was only a layout guide.
- The profile-required modal and the WhatsApp widget, present on other public pages, are not required on the
  404 page. The header and footer are not shown either (owner decision 2026-11-24).
  Dated note (2026-11-24): on `(public)` paths Next renders the not-found inside the public layout, so the
  chrome is hidden with a CSS rule (`data-site-chrome` / `data-not-found`, owner-approved). Dated note
  (2026-11-24, reinstated): `app/(public)/not-found.tsx` is the route-level boundary inside the public `<main>`
  (no `<main>` of its own); `app/not-found.tsx` keeps the one `<main>` for unmatched URLs. Auction 404s
  now also return the 404 title and noindex, because `generateMetadata` calls `notFound()` for a malformed
  uid or an upstream 404 (no longer returns `{}`).
- The illustration is a static asset owned by the site (no third-party artwork); the draft at
  `public/images/not-found/not-found-auction.svg` is the starting point.
- The auction detail pages already answer "not found" (spec 036 follow-up, owner 2026-11-24); this feature only
  provides what is shown.
- Angular parity does not apply: Angular had no 404 page (its catch-all redirected home); the owner chose the
  404 behavior for SEO.
