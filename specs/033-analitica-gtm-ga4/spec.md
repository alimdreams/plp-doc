# Feature Specification: Site analytics (GTM, GA4, Meta Pixel)

**Feature Branch**: `033-analitica-gtm-ga4` (spec folder only; no branch was created, work stays on the current branch)

**Created**: 2026-11-11

**Status**: Draft (clarified 2026-11-11)

**Input**: User description: "Port the Angular site's analytics to plp-fend with strict Angular parity,
per specs/_source-maps/analytics.md: Google Tag Manager container GTM-NRCGKLM (configured in Angular but
never loaded), Google Analytics page views on load and on every in-app navigation (Angular sends them to
the dead UA-110672766-1; constitution decision #8 migrates to GA4), the Meta Pixel 694757912429140 base
code with PageView and its noscript beacon, the facebook-domain-verification meta tag, and the Meta Pixel
`user-registration` event on /registrarse/gracias/:type. Owner decisions left open: pixel in code vs
inside GTM; GA4 measurement id; production values / non-production behaviour."

The Angular site measures its visitors with three third-party tools: Google Analytics (page views),
the Meta (Facebook) Pixel (page views plus a "user registered" conversion), and a Google Tag Manager
container. It also proves domain ownership to Facebook with a verification tag. plp-fend has none of
this: `env.example` only declares the ids (`NEXT_PUBLIC_GTM_ID`, an empty
`NEXT_PUBLIC_GA4_MEASUREMENT_ID`) and no page reads them. Cutting over without it would lose all
marketing attribution and the registration conversion from day one. The constitution makes GTM and GA4
part of the fixed stack (`.specify/memory/constitution.md:154`) and migrates Universal Analytics to GA4
(decision log #8, `constitution.md:423`).

After clarification (Session 2026-11-11) the delivery model is: the site loads **only** the owner's
Google Tag Manager container, and **only in production**. The GA4 tag and the Meta Pixel (init +
`PageView`) are configured by the owner inside that container. The site's own job is to load the
container, tell it about every in-app navigation, and announce the registration conversion through the
container's data layer.

Behaviour was taken from the Angular code at `feature/live` HEAD `9cffef03` and from the installed
library code (see `specs/_source-maps/analytics.md`, cited as "map §n"; its legacy defects as
"AN1–AN9"; its open questions as "AQ1–AQ4"). The loading pattern follows the owner's reference
implementation in the `new-web-aviva` repository (cited as "reference"). Nothing was observed in a
browser or in the Google/Meta consoles.

## Clarifications

### Session 2026-11-11

- Q: Should the Meta Pixel stay in the site's own code (as Angular) or live inside the GTM container,
  and should GA4 page views be sent by the site or by a GA4 tag inside GTM? Which GA4 measurement id?
  (AQ1, AQ2, AQ3) → A: The owner has already configured container `GTM-NRCGKLM` themselves: the GA4
  tag and the Meta Pixel (init + `PageView`) live inside GTM. The site only loads GTM with the id from
  `NEXT_PUBLIC_GTM_ID`. No GA4 `gtag.js` and no `fbq` base code ship in the site's code; the GA4
  measurement id is not the site's concern.
- Q: How must the GTM container be loaded and fed? → A: Follow the owner's reference implementation
  (`new-web-aviva`: `src/pages/_document.tsx`, `src/@core/hooks/useGtm.ts`, `src/@core/lib/gtm.ts`,
  `src/services/analytics/index.ts`): the official GTM snippet is shipped inert and activated on the
  visitor's first real interaction (the first `mousemove` and any `keyup`/`mouseover`/`mouseout` do not
  count), or after a 3.5 s fallback, or immediately if the tab starts hidden; GTM's no-script iframe
  sits at the start of the body; every client-side route change pushes `{event: 'pageview', page: url}`
  to the data layer; custom events are pushed as `{event: 'custom', eventName, ...params}`. The
  reference is Pages Router (Next 13.5) and plp-fend is App Router, so the requirement is behavioural
  (what is pushed and when), not the `_document`/`router.events` mechanics. This is an owner-approved
  deviation from Angular, which configured GTM but never loaded it (AN1).
- Q: How is the GTM loader implemented, and does it keep the reference's iOS fix? → A: Port the owner's
  loader from the reference `_document.tsx` as it is: the inert official snippet
  (`<script type="avivalazyloadscript">`), the `GTMLoader` class (including the iOS touch-to-click fix and
  the `pageshow`/`pagehide` bookkeeping), and the no-script iframe. Only the loading mechanism is taken from
  that project. Its `useGtm` hook, `gtm.ts` pageview helper, `services/analytics` (UTM/localStorage), HubSpot,
  Emotion, site verification and `getInitialProps` are not ported; pageview and `user-registration` pushes
  stay exactly as defined above. Production-only gating and the `^GTM-[A-Z0-9]+$` check stay in front of the
  id interpolation.
- Q: How is the `user-registration` conversion delivered now that the pixel lives in GTM? → A: The site
  does not call `fbq`. On each arrival on `/registrarse/gracias/{type}` it pushes one custom data-layer
  event named `user-registration` (`{event: 'custom', eventName: 'user-registration'}`) carrying exactly
  the parameters Angular sent, which are none (`register/thank/index.component.ts:41`:
  `fbq('track', 'user-registration')`). The owner maps that data-layer event to the Meta Pixel inside
  GTM.
- Q: Does the `facebook-domain-verification` meta tag move into GTM too? → A: No. It is not a script;
  it stays in the site's own server-rendered head (root metadata), as already specified (FR-010).
- Q: Which deployments send analytics — production only, or also QA/preview/local? (AQ4) → A:
  Production only. QA, preview and local builds MUST NOT load GTM and MUST NOT push anything to the
  data layer.

### Inherited from earlier specs and the constitution (final)

- Monitoring uses GTM and GA4 (constitution Principle I, `constitution.md:154`); Universal Analytics is
  not carried over (decision #8, `constitution.md:423`). GA4 is satisfied by the GA4 tag the owner
  configured inside the GTM container.
- Every new environment variable goes into the constitution's variable table as part of the Definition
  of Done (`constitution.md` "Variables de entorno"). `NEXT_PUBLIC_GTM_ID` is already listed there
  (`constitution.md:352`); this feature introduces no new variable.
- Real ids are never hard-coded into the code base beyond what Angular already publishes in its public
  HTML; values come from the environment (constitution, variable table note).
- `013-registrarse` deferred the `user-registration` event to "global analytics"
  (`specs/013-registrarse/spec.md:97-101,276-277`): this spec owns it.
- Spanish routes, English identifiers; artifacts in English.

### Resolved while writing this spec (informed defaults)

- **Where the container runs**: on every page of the site, including standalone pages (login and
  password pages, every "gracias"/error page, `/en-vivo/{uid}`, `/sala-subasta-multiple/{slug}`),
  because Angular loads its trackers from the single shared document (map §4.1).
- **Meta `PageView` cadence**: Angular sends one per full page load and none on in-app navigations
  (map §4.1, AN2). The pixel now lives in the owner's container, so this cadence is a property of the
  container's configuration, not of the site; the site sends no `PageView` of its own.
- **Page-view cadence**: the first page of a document is counted by the container itself when it
  loads; every later completed in-app navigation is announced with one `pageview` data-layer push whose
  page includes the query string — Angular's router behaviour (map §3) delivered through GTM.
- **`user-registration` name**: kept exactly as Angular sends it (same name, no parameters), so existing
  Meta custom conversions keep matching once the owner maps the data-layer event to the pixel (map §4.2,
  AN5 kept as is).
- **Registration event timing**: fires once when the thank-you page is reached, for both person types,
  also on a direct visit or reload of that URL (map §4.2; this corrects the reading in 013's spec).

### Legacy defects fixed by this spec (approved deviations)

- **DV1** (owner-approved 2026-11-11) The Google Tag Manager container is actually loaded on every page
  in production (AN1), using the owner's deferred-loading pattern (DV5). Angular configures it but never
  injects it; the constitution requires GTM.
- **DV2** Page views go to a GA4 property (through the GA4 tag inside the container) instead of the
  dead Universal Analytics property (AN3).
- **DV3** `user-registration` fires once per arrival on the thank-you page and never again on later
  navigations (AN4: Angular's subscription leaks and re-fires on every later in-app navigation).
- **DV4** Each in-app page view is announced only once the new page's title is in place, so the page
  view reports the title of the page it counts (AN9: Angular sends none and relies on whatever the
  document title is at that moment).
- **DV5** (owner-approved 2026-11-11) The Meta Pixel and GA4 are no longer in the site's code; they run
  as tags inside the GTM container. The site loads GTM after first interaction / 3.5 s / hidden tab
  instead of immediately, and the registration conversion is a data-layer event instead of an `fbq`
  call. Consequence: the pixel's own no-script image beacon is no longer in the site's HTML; only GTM's
  no-script fallback is.
- **DV6** (owner-approved 2026-11-11) Analytics run only in production (AN6: Angular sends QA and dev
  traffic to the production ids and hard-codes the pixel id for every environment).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Marketing sees every visit in Google Analytics (Priority: P1)

The marketing team opens the GA4 property and sees page views for every page visitors open, both the
first page of a visit and every page they move to inside the site, with the page path and title.

**Why this priority**: Without page views the business loses all traffic and acquisition reporting at
cutover; the constitution makes GA4 mandatory.

**Independent Test**: On a production build, with GTM Preview / the GA4 debug view open, load the home
page, interact, then click to `/subastas`, then to an auction detail and to `/contacto`; check one page
view per page, with the right path (including any query string) and title, and one `pageview`
data-layer push per in-app navigation.

**Acceptance Scenarios**:

1. **Given** a visitor opens any page directly, **When** the container loads, **Then** the container
   counts that page; the site pushes no `pageview` of its own for the first page.
2. **Given** a visitor is on a page, **When** they move to another page inside the site, **Then**
   exactly one `{event: 'pageview', page: <new path>}` is pushed to the data layer, after the new page's
   title is in place.
3. **Given** a page reached with a query string (e.g. `/subastas-sobre-cerrado?type=company&id=3`),
   **When** the `pageview` is pushed, **Then** its `page` includes that query string.
4. **Given** a visitor moves back and forward in the browser history, **When** each page shows, **Then**
   each pushes one `pageview`, as Angular counted every completed navigation.
5. **Given** a navigation that only redirects (e.g. `/auth` → `/auth/login`), **When** it completes,
   **Then** only the final path is pushed.
6. **Given** a visitor navigates inside the site before the container has been activated, **When** the
   container later activates, **Then** the earlier `pageview` pushes are still in the data layer for
   the container to process (none are lost or duplicated).

---

### User Story 2 - Meta Pixel and the registration conversion (Priority: P1)

Meta Ads keeps receiving the site's page views and the "user-registration" conversion, so campaigns that
optimise on registrations keep working after cutover.

**Why this priority**: Paid campaigns are optimised on this conversion; losing it costs money from day
one.

**Independent Test**: On a production build, with GTM Preview and the Meta Pixel Helper (or Events
Manager test events) open, register a natural person and a company and check one
`{event: 'custom', eventName: 'user-registration'}` data-layer push on each arrival at
`/registrarse/gracias/1` and `/registrarse/gracias/2`, then navigate away (no further push). Inspect the
site's code and HTML: no `fbq` and no pixel base code.

**Acceptance Scenarios**:

1. **Given** any page, **When** its HTML and scripts are inspected, **Then** neither the Meta Pixel base
   code (`fbq`, `fbevents.js`) nor its no-script image beacon is part of the site; the pixel runs only
   from the GTM container.
2. **Given** a successful registration, **When** the visitor lands on `/registrarse/gracias/{type}`,
   **Then** exactly one `{event: 'custom', eventName: 'user-registration'}` is pushed to the data layer,
   with no further parameters, for any `{type}`.
3. **Given** a visitor opens or reloads `/registrarse/gracias/{type}` directly, **When** it loads,
   **Then** one `user-registration` push is made (Angular parity: the page has no guard).
4. **Given** a visitor has reached the thank-you page, **When** they then navigate to other pages,
   **Then** no further `user-registration` push is made (DV3).
5. **Given** the owner's container maps the `user-registration` data-layer event to the pixel, **When**
   the push happens, **Then** Meta receives the `user-registration` event (verified in Events Manager;
   container configuration is the owner's).

---

### User Story 3 - Facebook domain verification stays valid (Priority: P1)

Facebook Business Manager keeps the `pasalaposta.com` domain verified after cutover, so the business can
keep configuring pixel events and ads for it.

**Why this priority**: A lost verification blocks ad and event configuration for the domain.

**Independent Test**: Fetch the home page HTML without running scripts and check the verification meta
tag is present with the expected value.

**Acceptance Scenarios**:

1. **Given** any page's server-rendered HTML, **When** it is fetched, **Then** its head contains a
   `facebook-domain-verification` meta tag with content `oxipbauyn910btstiimoge79n5ck40`.

---

### User Story 4 - Google Tag Manager container available (Priority: P1)

The marketing team manages GA4, the Meta Pixel and the registration conversion through the GTM container
`GTM-NRCGKLM` (or the configured id), as the constitution requires.

**Why this priority**: The container is now the only delivery channel for GA4 and the Meta Pixel; if it
does not load, all analytics are lost.

**Independent Test**: On a production build, load any page with GTM Preview connected; check the
container is not requested before interaction, loads once on the first real interaction (or after
3.5 s without one), and receives a `pageview` push on each in-app navigation.

**Acceptance Scenarios**:

1. **Given** a production deployment with a GTM id configured, **When** any page loads, **Then** the
   official GTM snippet is present but inert, and the container loads once for the whole visit (not
   again on in-app navigations).
2. **Given** the inert snippet, **When** the visitor first interacts for real (click, key press, touch,
   wheel, input, or a second mouse movement), **Then** the container is activated; the first mouse
   movement and any `keyup`, `mouseover` or `mouseout` alone do not activate it.
3. **Given** no qualifying interaction, **When** 3.5 s have passed since the page started, **Then** the
   container is activated anyway.
4. **Given** the page starts in a hidden tab, **When** it loads, **Then** the container is activated
   immediately.
5. **Given** a visitor without JavaScript, **When** a page loads, **Then** GTM's standard no-script
   iframe is present at the start of the body.
6. **Given** no GTM id is configured, **When** a page loads, **Then** no snippet, no no-script iframe
   and no data-layer push is emitted, and nothing breaks.
7. **Given** a QA, preview or local build, **When** any page loads or the visitor navigates or
   registers, **Then** GTM is not loaded and nothing is pushed to the data layer (DV6).

### Edge Cases

- The GTM id is empty or missing in the environment: analytics are skipped silently; the page renders
  and works normally.
- An ad blocker or network error blocks GTM: the site keeps working, no error is shown to the visitor,
  and data-layer pushes made before or without the container do not throw.
- The visitor leaves before the container activates (under 3.5 s with no qualifying interaction, tab
  visible): that visit is not counted. Accepted consequence of the owner's deferred-loading pattern.
- The register form succeeds but the visitor closes the tab before the thank-you page shows: no
  conversion is sent (same as Angular).
- The visitor reaches the thank-you page before the container has activated: the `user-registration`
  push stays queued in the data layer and is processed when the container activates.
- The same visitor registers twice in one visit (e.g. after logging out): each arrival on the thank-you
  page pushes one event.
- Pages that redirect immediately (e.g. `/quiero-vender` → `/quiero-vender/paso/1`, guarded `/admin/*`
  → `/auth/login`): only the final page is counted.
- The live room and the multiple room stay open for hours: the container must not reload and no
  `pageview` is re-pushed while the visitor stays on the same page.
- Double counting (AQ2): the site ships no GA4 or pixel code of its own, so the container is the single
  source of GA4 hits and pixel events; avoiding duplicates inside the container is the owner's
  configuration.
- A production build run locally or a QA deployment that accidentally carries the production GTM id:
  the production-only gate (FR-014) still prevents loading (see Assumptions for how production is
  identified).

## Requirements *(mandatory)*

### Functional Requirements

**Google Analytics (GA4)**

- **FR-001**: GA4 page views MUST be delivered by the GA4 tag the owner configured inside the GTM
  container. The site MUST NOT load GA4 `gtag.js` or any GA library itself and does not need a GA4
  measurement id (`NEXT_PUBLIC_GA4_MEASUREMENT_ID` is not read by this feature).
- **FR-002**: The site MUST push exactly one `{event: 'pageview', page: <path>}` to the data layer on
  every completed in-app (client-side) navigation, using the final path after redirects, including the
  query string. It MUST NOT push one for the first page of a document; the container counts that page
  when it loads (map §3; reference `useGtm`/`gtm.ts`).
- **FR-003**: Each `pageview` push MUST happen after the new page's title is in place, so the GA4 tag
  reports the title of the page it counts (DV4).
- **FR-004**: No Universal Analytics (`UA-…`) id MUST be loaded or contacted (DV2; `env.example:20-23`).

**Meta Pixel**

- **FR-005**: The Meta Pixel (init with `694757912429140` and `PageView`) MUST run only from the GTM
  container as configured by the owner. The site MUST NOT include the pixel base code (`fbq`,
  `fbevents.js`) or the pixel's no-script image beacon (DV5).
- **FR-006**: The site MUST NOT send `PageView` events of its own on any navigation; the `PageView`
  cadence is the container's configuration (Angular parity is one per full load, AN2).
- **FR-007**: Arriving on `/registrarse/gracias/{type}` MUST push exactly one
  `{event: 'custom', eventName: 'user-registration'}` to the data layer, with no further parameters
  (Angular sent none, `register/thank/index.component.ts:41`), for any `{type}`, including direct
  visits and reloads (map §4.2).
- **FR-008**: Leaving the thank-you page MUST NOT push further `user-registration` events (DV3).
- **FR-009**: The site MUST NOT call `fbq` for the registration conversion; mapping the
  `user-registration` data-layer event to the Meta Pixel is done by the owner inside the GTM container.
  Custom events MUST use the shape `{event: 'custom', eventName, ...params}` (reference
  `services/analytics`).

**Domain verification**

- **FR-010**: Every page's server-rendered head MUST include
  `<meta name="facebook-domain-verification" content="oxipbauyn910btstiimoge79n5ck40">`
  (`index.html:27-29`), delivered by the site itself (root metadata), not by GTM.

**Google Tag Manager**

- **FR-011**: When analytics are enabled (FR-014) and `NEXT_PUBLIC_GTM_ID` is set, every page MUST
  include the official GTM snippet for that id in an inert (non-executing) form, plus GTM's standard
  no-script iframe at the start of the body. The container MUST load at most once per document (DV1).
- **FR-012**: The inert snippet MUST be activated on the first of: the visitor's first real interaction
  (`keydown`, `mousedown`, `mouseup`, `mousemove` after the first one, touch events, `wheel`, `click`,
  `dblclick`, `input`, or a visibility change; the first `mousemove` and any `keyup`, `mouseover` or
  `mouseout` do not count), a 3.5 s fallback timer, or the page starting in a hidden tab. Once
  activated, all interaction listeners and the fallback timer MUST be removed (reference
  `_document.tsx` GTMLoader).
- **FR-012a**: The data layer MUST exist from the start of the page, so `pageview` and custom pushes
  made before activation are queued and processed by the container when it activates.

**Configuration and environments**

- **FR-013**: The only analytics id the site reads is `NEXT_PUBLIC_GTM_ID` (already in the
  constitution's variable table). A missing or empty id MUST disable analytics without errors. No new
  environment variable is introduced for the pixel or GA4.
- **FR-014**: Analytics MUST load only in production. QA, preview and local builds MUST NOT include the
  GTM snippet or no-script iframe and MUST NOT push anything to the data layer (DV6). Production is
  identified as described in Assumptions.

**Robustness**

- **FR-015**: A blocked or failing GTM container MUST NOT break rendering, navigation, forms, the
  live or multiple rooms, or show errors to visitors.
- **FR-016**: The container MUST NOT be loaded more than once per document, and MUST NOT delay the first
  render of the page's own content.
- **FR-017**: No data-layer push MUST carry personal data (email, names, document numbers, user
  code/alias) — Angular sends none (map §3, §4.2). Pushes carry only the fields listed in FR-002 and
  FR-007.

### Key Entities

- **Tracker configuration**: GTM container id (`NEXT_PUBLIC_GTM_ID`, set only in production) and the
  Facebook domain verification token. GA4 measurement id and Meta Pixel id live inside the container.
- **Page view**: the `pageview` data-layer push (page path with query string) on each in-app
  navigation; the first page of a document is counted by the container on load.
- **Registration conversion**: the custom data-layer event `user-registration`, no parameters, pushed
  once per arrival on `/registrarse/gracias/{type}`; mapped to the Meta Pixel inside GTM.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a scripted walk of 10 pages on a production build (3 direct loads, 7 in-app
  navigations), the data layer receives exactly 7 `pageview` pushes with the correct paths, the
  container loads exactly 3 times (once per document), and with the owner's container configuration
  the GA4 property shows 10 page views with correct paths and titles.
- **SC-002**: Registering once as a natural person and once as a company produces exactly 2
  `user-registration` pushes; 5 further navigations after each produce 0 more.
- **SC-003**: 100 % of public routes listed in the sitemap, plus the standalone pages, carry the
  domain-verification tag in their server-rendered HTML.
- **SC-004**: With all third-party hosts blocked, every user flow covered by the existing end-to-end
  tests still passes and no error is shown to the visitor.
- **SC-005**: The time until the page's main content is visible does not get worse by more than 10 %
  compared with the same pages before this feature.
- **SC-006**: After cutover, Facebook Business Manager still shows the domain as verified and Events
  Manager shows `PageView` and `user-registration` arriving within 24 hours.
- **SC-007**: On a QA, preview and local build, loading pages, navigating and registering produces 0
  requests to `googletagmanager.com` and 0 data-layer pushes.
- **SC-008**: The site's code and served HTML contain 0 occurrences of `fbq`, `fbevents.js`,
  `gtag/js` or a `UA-` id.

## Assumptions

- The Meta Pixel id `694757912429140` and the verification token are public (they are in Angular's
  served HTML) and still belong to the business's Meta account.
- `GTM-NRCGKLM` is the business's container and the owner has configured it (GA4 tag, Meta Pixel init +
  `PageView`, and the mapping of the `user-registration` data-layer event) before go-live. Container
  configuration is out of scope for the site.
- **How production is identified**: the repository has no variable that tells production apart from QA
  or preview. `NODE_ENV === "production"` (used in `core/auth/session.ts:33` and cookie options) is true
  for every `next build`, QA included, so it only excludes `next dev`; `core/site-config.ts` only
  resolves `NEXT_PUBLIC_SITE_URL` (defaulting to the production URL). This spec therefore relies on the
  existing per-environment configuration: `NEXT_PUBLIC_GTM_ID` is set only in the production
  deployment and left empty in QA, preview and local, and analytics are additionally never loaded when
  `NODE_ENV !== "production"`. `env.example` currently ships `NEXT_PUBLIC_GTM_ID=GTM-NRCGKLM` and points
  at QA, so it must ship the id empty. If the owner prefers an explicit environment flag, it is a new
  variable for the constitution's table and is decided at planning.
- `NEXT_PUBLIC_GA4_MEASUREMENT_ID` stays in `env.example` and the constitution's table but is unused by
  this feature (GA4 lives in the container); removing it is a separate housekeeping decision.
- No cookie-consent banner is in scope: Angular has none (map §5). Adding consent would be a separate
  owner decision.
- Analytics are sent from the visitor's browser; nothing goes through the site's server or the backend
  API.
- The owner's reference (`new-web-aviva`) is Pages Router on Next 13.5; plp-fend is App Router. Only the
  behaviour (what is pushed and when, and when GTM activates) is required; the mechanics are chosen at
  planning. Parts of the reference outside the loader are not required: its HubSpot and Google
  site-verification tags, and its custom-event UTM enrichment from `localStorage` (which would add
  parameters Angular never sent). Its iOS touch-to-click fix is ported with the loader (see the
  clarification of 2026-11-11).
- Depends on `002-layout-compartido` (shared document/layout) and `013-registrarse` (thank-you page);
  `013`'s note that Angular fired the event only on the *next* navigation is superseded by map §4.2.
- Out of scope: new analytics events Angular does not send (bids, logins, recharges, contact forms),
  e-commerce tracking, server-side tagging, and any change to the GTM container's own configuration.
