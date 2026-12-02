# Feature Specification: On-Demand Content Revalidation

**Feature Branch**: `036-revalidacion-contenido` (spec folder only; no branch was created, work stays on the current branch)

**Created**: 2026-11-24

**Status**: Draft (clarified 2026-11-24)

**Input**: User description: "Implement a content revalidation module using SpecKit. Behavior reference:
sandro-fend-nextjs `src/app/api/revalidate/route.ts`, adapted to this project's framework version, route
structure and cache strategy. Some pages change roughly once a month, so they must keep a periodic
refresh. When the backend publishes or updates content it must call a secure frontend endpoint to
invalidate only the affected pages or data. Include: (1) an authenticated endpoint with strict input
validation; (2) targeted invalidation matching how data is fetched and shared; (3) responses and logs that
distinguish 'cache invalidated' from 'page already regenerated', and an evaluation of warming routes;
(4) a way to update visitors who already have the page open, if it applies; (5) backend integration,
environment variables, error cases and full-flow tests."

## Context

The public site renders its content pages (about, terms, participate, social support, contact, register,
want-to-sell, complaints book, blog partner logos, home listings, auction lists and details, company
listings) on the server and keeps the result cached. Each cached read already carries a named content
label and a time window (60 s for listings and auction details, 300 s for company listings, 1 h for
content pages and the sitemap). Today the only way new backend content reaches visitors is waiting for that
window to expire. Content editors who publish a change cannot make it visible immediately, and lengthening
the windows (which would cut backend load for pages that change about once a month) would make that delay
worse.

The production site runs as one server instance with no CDN in front (owner, 2026-11-24), so invalidating
the site's own cache is enough for every new request to see fresh content.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Backend invalidates updated content on publish (Priority: P1)

A content editor publishes or updates content in the backend (for example the Terms and Conditions text, the
"About us" page, or an auction's details). The backend immediately notifies the site, naming what changed.
The site discards only the cached data and pages that depend on that content. The next visitor who opens an
affected page sees the new content; pages that did not depend on it keep their cache.

**Why this priority**: This is the core value: published content becomes visible within seconds instead of
up to an hour, without flushing unrelated pages.

**Independent Test**: Send an authenticated notification naming one content item, then request a page that
depends on it and a page that does not; the first shows the new backend content, the second is still
served from its existing cache.

**Acceptance Scenarios**:

1. **Given** the Terms page is cached with old text and the backend has new text, **When** the backend
   notifies the site that "terms" changed, **Then** the response reports "terms" as invalidated and the next
   request to the Terms page returns the new text.
2. **Given** an auction detail page is cached, **When** the backend notifies the site that this specific
   auction changed, **Then** only that auction's detail data is invalidated and other auctions' detail pages
   keep their cache.
3. **Given** the backend names several content items in one notification, **When** the site processes it,
   **Then** each item is reported individually with its own outcome.
4. **Given** one item in a notification fails to invalidate, **When** the site processes it, **Then** the
   remaining items are still processed and the response signals a partial success, listing which item
   failed and why.

---

### User Story 2 - Only the trusted backend can trigger invalidation (Priority: P1)

The endpoint is reachable from the internet, so only the backend holding a shared secret may use it. Any
other caller, malformed request or unknown content name is rejected without touching the cache.

**Why this priority**: An open invalidation endpoint lets anyone force the site to regenerate pages on
every request, pushing load onto the backend (a denial-of-service vector). Security ships together with
Story 1.

**Independent Test**: Send requests with no credential, a wrong credential, an unknown content name, an
oversized list and unexpected fields; every one is rejected with the matching error and no cache entry
changes.

**Acceptance Scenarios**:

1. **Given** a request without a credential or with a wrong one, **When** it reaches the endpoint, **Then**
   it is rejected as unauthorized and nothing is invalidated.
2. **Given** the site has no secret configured, **When** any request arrives, **Then** the endpoint refuses
   to operate (fails closed), reports a server configuration error and nothing is invalidated.
3. **Given** a request naming a content item or page outside the published catalog, **When** it is
   validated, **Then** the whole request is rejected as invalid input, naming the offending entry, and
   nothing is invalidated.
4. **Given** a request with more entries than the allowed maximum, unknown fields, or a body that is not
   valid structured data, **When** it is validated, **Then** it is rejected as invalid input.
5. **Given** a request uses a method other than the notification method, **When** it arrives, **Then** it
   is refused as not allowed.

---

### User Story 3 - Operators can tell "invalidated" from "regenerated" (Priority: P2)

After a notification, an operator (or the backend's logs) can tell, for each affected page, whether its
cache was only marked stale (it will be rebuilt by the next visitor) or whether the site already rebuilt it
(warmed) so the next visitor gets it instantly. Warming is requested per notification and is bounded so it
cannot overload the backend.

**Why this priority**: Without this distinction, a "success" response is misleading: the content is not
actually ready until a visitor rebuilds the page. Warming removes the slow first visit after a publish.

**Independent Test**: Send a notification with warming requested; the response lists each affected page as
"regenerated" with its result, or "invalidated only" when warming was not requested, failed or was skipped;
the server log contains one entry per item with the same outcome.

**Acceptance Scenarios**:

1. **Given** warming is not requested, **When** the notification is processed, **Then** every item is
   reported as "invalidated" and no page is regenerated.
2. **Given** warming is requested, **When** the notification is processed, **Then** each affected public
   page is rebuilt once and reported as "regenerated" when the rebuild succeeded.
3. **Given** warming is requested and rebuilding one page fails or times out, **When** the notification is
   processed, **Then** that page is reported as "invalidated, regeneration failed" with the reason, the
   invalidation still stands, and the overall response is not reported as a failure of the invalidation.
4. **Given** a content item affects pages that are not a fixed address (for example "all auction detail
   pages"), **When** warming is requested, **Then** those pages are not regenerated and are reported as
   "invalidated, not warmable".

---

### User Story 4 - Visitors with the page already open see the new content (Priority: P3)

A visitor who already has an affected page open does not keep reading stale content indefinitely after the
site's cache is invalidated.

**Why this priority**: Invalidating the server cache does not change a page already loaded in a browser.
For content that changes about once a month this matters less than Stories 1–3, but some pages (auction
details, home listings) stay open for long periods.

**Independent Test**: Open an affected page, invalidate its content, then trigger the refresh condition
defined in FR-018; the page shows the new content without a full reload and without losing the visitor's
scroll position or in-progress input.

**Acceptance Scenarios**:

1. **Given** a visitor has an affected page open, **When** its content is invalidated and the refresh
   condition is met, **Then** the page shows the new content without a full browser reload.
2. **Given** a visitor is filling in a form on the page, **When** a refresh happens, **Then** the visitor's
   input is not lost.

---

### Edge Cases

- A notification names the same item twice: it is processed once and reported once.
- A notification names a page with a trailing slash, query string, fragment, `..` segment, encoded
  characters or an absolute URL: pages are compared in a single normalized form; anything that is not a
  plain site path inside the catalog is rejected.
- A notification names a private page (`/admin/...`) or an API address: rejected, those are never cached
  for everyone and must not be targeted.
- A notification names a live room (`/en-vivo/...`, `/sala-subasta-multiple/...`) or an admin page (any
  case, trailing slash or percent-encoded form): rejected with 400 naming the entry. Live rooms and `/admin`
  are excluded from feature 036 by owner decision (2026-11-24); no catalog entry lists them.
- A notification has an empty list of items: rejected as invalid input.
- A notification arrives with a very large body: rejected before it is processed.
- The backend retries the same notification (network timeout): repeating it is safe and produces the same
  outcome (idempotent).
- Warming a page whose backend source is down: the page is reported as "regeneration failed"; the stale
  cache was already discarded, so the next visitor triggers another rebuild attempt.
- A notification arrives while a time-based refresh of the same page is in progress: both are safe; the
  page ends up with the newest content.
- The backend never notifies (outage, missed publish): pages still refresh on their periodic window
  (FR-012).
- Many notifications in a short burst: each is processed; warming is bounded per notification (FR-010) so a
  burst cannot run unbounded rebuilds concurrently.

## Requirements *(mandatory)*

### Functional Requirements

**Endpoint and authentication**

- **FR-001**: The site MUST expose one notification endpoint that the backend calls to report changed
  content. It MUST accept only the notification method and refuse any other method.
- **FR-002**: The endpoint MUST authenticate the caller with a shared secret sent in a request header (never
  in the body or the address), compared in a way that does not leak timing information.
- **FR-003**: When the shared secret is not configured on the site, the endpoint MUST refuse every request
  with a configuration error and invalidate nothing (fail closed).
- **FR-004**: Authentication MUST be checked before the body is parsed or validated; an unauthenticated
  request MUST NOT learn anything about the catalog from the error.

**Input validation**

- **FR-005**: A notification MUST name content through a published catalog of content identifiers, and MAY
  additionally name individual public pages. Identifiers that need a parameter (a specific auction, auction
  family or company) MUST carry it, and the parameter MUST be checked for format (for example an auction
  uid is a UUID, an auction family is one of the known families, a company id is a positive integer).
- **FR-006**: Validation MUST be strict: unknown fields, unknown identifiers, pages outside the catalog,
  private or API pages, malformed parameters, empty lists, duplicate-free lists above the maximum
  (50 entries per notification) and bodies above the size limit (16 KB) MUST reject the whole notification
  before anything is invalidated, naming the offending entry.

**Invalidation**

- **FR-007**: For each content identifier, the site MUST invalidate exactly the cached data labelled with
  that content, so every page that reads it (including pages that share it, such as the home listings and
  the auction lists) rebuilds with fresh data, and pages that do not read it keep their cache.
- **FR-008**: For each named page, the site MUST invalidate that page's cached result.
- **FR-009**: Each entry MUST be processed independently: a failure in one entry MUST NOT stop the others.
  The response MUST report the overall result as full success, partial success, or failure, and list each
  entry with its own outcome.

**Warming and outcome reporting**

- **FR-010**: The caller MAY request warming. When requested, after invalidating, the site MUST rebuild each
  affected fixed public page once, with a bounded number of concurrent rebuilds (at most 3), a per-page time
  limit (10 s) and an overall time limit for the notification (25 s). Warming MUST NOT change the
  invalidation outcome.
- **FR-011**: Each entry's outcome MUST be one of: `invalidated` (cache marked stale, rebuilt on next visit),
  `regenerated` (invalidated and already rebuilt), `regeneration_failed` (invalidated, rebuild failed or
  timed out, with reason), `not_warmable` (invalidated, affects pages without a fixed address), or `failed`
  (could not be invalidated, with reason). The response MUST include a request id and timestamp, and the
  site MUST write one structured log line per entry with the same request id and outcome, without logging
  the secret.

**Periodic refresh safety net**

- **FR-012**: Every cached read MUST keep a periodic time-based refresh window so content still refreshes if
  a notification is missed. Content pages that change about once a month MAY lengthen their window, but MUST
  NOT exceed 24 hours. Listings, auction details and company listings MUST keep their current windows
  (60 s / 300 s), because they reflect auction state, not editorial content.
- **FR-013**: Content that is per visitor or changes in real time (session, balance, live auction state)
  MUST NOT become a target of this endpoint and MUST NOT be cached for everyone as a side effect of this
  feature.

**Backend integration**

- **FR-014**: The catalog (identifiers, their parameters, the data they cover and the pages they affect) MUST
  be documented as a contract the backend team can implement against, with request and response examples
  for every outcome and status.
- **FR-015**: The contract MUST specify the backend's calling rules: call after the change is committed,
  short timeout, limited retries with backoff only on network errors and server errors (not on
  authorization or validation errors), and that a failed notification is not fatal because the periodic
  refresh (FR-012) eventually catches up.
- **FR-016**: New environment variables MUST be documented in the constitution's environment table, with
  the secret marked server-only and never exposed to the browser or committed to the repository.

**Open pages**

- **FR-017**: Invalidation MUST NOT break pages already open; an open page keeps working with the content it
  has until it refreshes.
- **FR-018**: Pages already open MUST pick up invalidated content on the visitor's next navigation, or when
  the visitor returns to the tab after it was hidden for more than 60 seconds; this existing in-place
  refresh MUST cover every public page that reads catalog content. No periodic polling and no push channel
  is added (owner, 2026-11-24: content changes about once a month, so return-to-tab freshness is enough).

**Testing**

- **FR-019**: The feature MUST be covered by automated tests for authentication (missing, wrong, unset
  secret), every validation rejection, per-entry invalidation, partial failure, warming outcomes (success,
  failure, timeout, not warmable), and an end-to-end flow on a running site: notify → the affected page
  serves new content while an unaffected page keeps its cache.

### Key Entities

- **Revalidation notification**: what the backend sends: the list of changed content identifiers and/or
  pages, and whether to warm. Has a request id assigned by the site.
- **Content identifier**: a name from the catalog (for example `terms`, `about`, `home-listings`,
  `auction-detail`), with an optional required parameter (auction family, auction uid, company id).
- **Catalog entry**: maps one content identifier to the cached data it covers and the public pages it
  affects (fixed pages that can be warmed, or page families that cannot).
- **Entry outcome**: one of `invalidated`, `regenerated`, `regeneration_failed`, `not_warmable`, `failed`,
  with an optional reason and duration.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After the backend publishes a content change, the next visitor to an affected page sees the
  new content within 5 seconds of the notification, instead of up to 1 hour today.
- **SC-002**: With warming requested, the first visitor after a publish gets the affected fixed page as fast
  as any other cached visit (no slow first rebuild) in at least 95% of notifications.
- **SC-003**: A notification invalidates 0 pages that do not depend on the named content (verified by the
  end-to-end test).
- **SC-004**: 100% of requests without a valid credential, and 100% of invalid inputs, are rejected without
  invalidating anything.
- **SC-005**: If the backend stops notifying entirely, no content page stays stale for longer than its
  periodic window (at most 24 hours).
- **SC-006**: An operator can determine, for every entry of any notification, whether it was only
  invalidated or already regenerated, from the response alone or from the server log alone.

## Assumptions

- Production runs one site instance with no CDN or shared cache in front (owner, 2026-11-24). If that
  changes (multiple instances or a CDN), invalidation must be extended to reach every instance and to purge
  the CDN; this is out of scope here and the design must keep that extension point isolated.
- The backend team can add an outbound call on publish/update and store a shared secret; the backend is the
  only caller.
- The catalog starts with the content labels that already exist in the site; adding a new content type later
  means adding a catalog entry, not changing the endpoint.
- The behavior reference is the sandro-fend-nextjs revalidation endpoint: kept — one notification method,
  per-entry results, partial success reported as such, processing continues after a failed entry; changed —
  secret moved from body to header with timing-safe comparison, strict catalog-based validation instead of
  any path, content identifiers as the primary target instead of pages only, and outcome reporting that
  separates invalidation from regeneration.
- Private (`/admin/*`) pages and per-visitor data are never cached for everyone and are out of scope.
- The multiple auction room is not affected by revalidation: its lot read has its own Data Cache entry and tag (owner, 2026-11-24).
- No user-facing UI is added; the only visitor-visible effect is fresher content.
