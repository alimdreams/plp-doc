# Feature Specification: Retire "Sustentabilidad" (`/sustentabilidad` → `/apoyo-social`)

**Feature Branch**: `035-sustentabilidad` (spec folder only; no branch was created, work stays on the current branch)

**Created**: 2026-11-11

**Status**: Draft (clarified 2026-11-11)

**Input**: User description: "Port Angular's /sustentabilidad (app-routing.module.ts:112-121 →
front/sustainability) to plp-fend with strict Angular parity, per specs/_source-maps/sustainability.md:
same GET /social-support/1/ data as Apoyo Social (spec 007) but its own layout — hero, yellow post block
with 'Ver subastas', slider1 carousel 'Nuestra labor social en Pasa La Posta' opening a photo dialog,
slider2 grid 'Quizás te interese' opening the video dialog, community banner. Owner decision: keep as
its own page vs redirect to /apoyo-social."

The Angular site has a "Sustentabilidad" page at `/sustentabilidad` that shows the same content source
as "Apoyo social" (`/apoyo-social`, spec 007) with a different layout. Nothing in the site links to it;
it is reached only from the production sitemap and search engines (map SU9). plp-fend does not have it,
so the URL would return a 404 after cutover.

**Owner decision (2026-11-11)**: only Apoyo Social must exist. `/sustentabilidad` is retired and only
redirects to `/apoyo-social`. The analysis of the Angular page (`specs/_source-maps/sustainability.md`
§0–§7) is kept as historical context only and is out of scope.

## Clarifications

### Session 2026-11-11

- Q: Keep `/sustentabilidad` as its own page, or permanently redirect it to `/apoyo-social`, which shows
  the same content source? (FR-001, map UQ1) → A: Only Apoyo Social must exist; `/sustentabilidad` only
  redirects to `/apoyo-social`. No page, components, content request or change to 007 is built.

### Decisions derived from the answer

- **Redirect type — permanent (308)**: the page is retired, so search engines must transfer the URL to
  `/apoyo-social`. This differs on purpose from the site's existing temporary (307) redirects, which
  mirror Angular's in-app wildcard redirects (child `**` routes), not retired pages.
- **Approved deviation from Angular (DV1)**: Angular served a full page at `/sustentabilidad`; plp-fend
  answers with a permanent redirect instead (owner-approved, rationale above).
- **Sitemap**: plp-fend generates its sitemap (`/sitemap.xml`); `/sustentabilidad` MUST NOT be listed
  there (it is not today). This resolves map UQ2: Search Console traffic no longer decides anything.
- **Dropped requirements**: no hero, yellow block, carousel, grid, dialogs, states or visual parity; 007's
  content client is not changed (the earlier need for `slider*[].photo` is gone).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Old link lands on Apoyo Social (Priority: P1)

A visitor or a search engine requests `/sustentabilidad` (from an old sitemap, a search result or a
bookmark) and ends on `/apoyo-social` instead of a 404.

**Why this priority**: It is the whole feature; it keeps an indexed URL useful and moves its ranking to
the page that holds the same content.

**Independent Test**: Request `/sustentabilidad` without following redirects and check the status and
`Location`; then follow it and check `/apoyo-social` renders.

**Acceptance Scenarios**:

1. **Given** the site, **When** `GET /sustentabilidad` is requested, **Then** the answer is `308` with
   `Location: /apoyo-social`.
2. **Given** a query string, **When** `GET /sustentabilidad?utm_source=x` is requested, **Then** the
   answer is `308` and the query string is kept (`Location: /apoyo-social?utm_source=x`), the site's
   default redirect behaviour.
3. **Given** a trailing slash, **When** `GET /sustentabilidad/` is requested, **Then** following the
   redirects ends on `/apoyo-social` with only permanent (308) hops (the site's default trailing-slash
   normalisation, then this redirect).
4. **Given** the sitemap, **When** `/sitemap.xml` is read, **Then** it lists `/apoyo-social` and does not
   list `/sustentabilidad`.

### Edge Cases

- `/sustentabilidad/anything`: not covered (Angular has no child route; its root wildcard sent it home).
  It follows the site's general unknown-URL behaviour (audit open question Q3), not this spec.
- Case variants (`/Sustentabilidad`) follow the site's default path matching; no extra rule.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The site MUST answer `/sustentabilidad` with a permanent redirect (308) to `/apoyo-social`;
  it MUST NOT serve a page at that path.
- **FR-002**: The redirect MUST keep the request's query string and MUST also apply when the path has a
  trailing slash (via the site's default trailing-slash normalisation).
- **FR-003**: The redirect MUST be declared alongside the site's other legacy-path redirects in the
  framework's redirect configuration, with a comment stating why it is permanent (retired page) unlike
  the temporary wildcard redirects.
- **FR-004**: The redirect configuration tests MUST cover this rule (source, destination, permanent) and
  that `/sustentabilidad` matches it while `/sustentabilidad/x` does not.
- **FR-005**: The sitemap MUST NOT list `/sustentabilidad`.
- **FR-006**: No page, component, content request, structured data or change to spec 007's content
  client is added for this path.

### Key Entities

- None (no data is read or shown).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `GET /sustentabilidad` returns `308` with `Location: /apoyo-social` in 100 % of requests
  (never 404, never 307).
- **SC-002**: `GET /sustentabilidad?<query>` keeps the query string in the `Location`.
- **SC-003**: `/sitemap.xml` contains zero entries for `/sustentabilidad`.
- **SC-004**: The change touches only the redirect configuration and its test; no new route exists under
  `/sustentabilidad`.

## Assumptions

- `/apoyo-social` (007) is live and listed in the sitemap.
- The site keeps the framework's default trailing-slash handling (no trailing slashes) and default query
  forwarding on redirects.
- Out of scope: the Angular page layout and behaviour (map §0–§7, historical), links to the page in menus
  or footer (Angular has none), and the site-wide unknown-URL behaviour.
