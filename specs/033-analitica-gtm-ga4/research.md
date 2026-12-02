# Research: Site analytics (GTM)

No `NEEDS CLARIFICATION` remained after the 2026-11-11 clarifications. Reference = `new-web-aviva`
(`src/pages/_document.tsx`, `src/@core/hooks/useGtm.ts`, `src/@core/lib/gtm.ts`,
`src/services/analytics/index.ts`). Map = `specs/_source-maps/analytics.md`.

## R1 — Loading mechanism in App Router

- **Decision**: one inline `next/script` with `id="gtm-loader"` and `strategy="beforeInteractive"` placed in
  the root layout (`app/layout.tsx`) via `GtmScript`, as two `beforeInteractive` inline scripts in order:
  (a) the official GTM snippet inert as `<script type="avivalazyloadscript" id="gtm-snippet">`
  (`buildGtmSnippet(gtmId)`), (b) the reference `GTMLoader` class (`buildGtmLoaderScript(gtmId)`), which
  sets `window.dataLayer = window.dataLayer || []` at once (FR-012a), arms the activation rules of R3 and
  runs the inert snippet at most once (type swapped to `text/javascript`, `eval`, or `data-gtm-src`), after
  yielding to the main thread (`requestAnimationFrame`, or `setTimeout` when hidden), as the reference.
- **Rationale**: `script.md` (16.3.6): `beforeInteractive` scripts must be in the root layout, are injected
  into `<head>` from the server in placement order, and "run once per document load. A client-side
  navigation does not run them again" — exactly FR-011/FR-016 (container at most once per document). Inline
  scripts are supported with an `id`. The inert snippet keeps the reference's element and the loader's
  `querySelector` lookup unchanged; both live in `<head>`, so the snippet exists before a hidden-tab
  activation runs.
- **Alternatives considered**: `@next/third-parties` `GoogleTagManager` — rejected: the guide marks it
  **experimental**, it loads "after hydration" (no first-interaction deferral), and it is a new
  dependency. Raw `<script>` in `<head>` of the layout — rejected: React warns about script tags
  rendered by components and `next/script` is the documented root-layout path. `afterInteractive` /
  `lazyOnload` — rejected: they would not create `dataLayer` before page code can push.

## R2 — Production-only gate and id validation

- **Decision**: `getGtmId(env = process.env)` in `core/analytics/config.ts` returns the trimmed
  `NEXT_PUBLIC_GTM_ID` only when `env.NODE_ENV === "production"` **and** it matches `^GTM-[A-Z0-9]+$`;
  otherwise `null`. The root layout renders `GtmNoScript`, `GtmScript` and `GtmPageView` only for a
  non-null id. `env.example` and `env.local.example` ship `NEXT_PUBLIC_GTM_ID=` (empty) with a comment
  "set only in the production build".
- **Rationale**: spec Assumptions (no prod/QA flag exists; `NODE_ENV` excludes only `next dev`; the id is
  set only in production). The pattern check prevents script injection, since the id is interpolated into
  inline JS and an iframe URL. Note: `NEXT_PUBLIC_*` values are inlined at build time, so the production
  image must be built with the id and QA images without it (plan K1).
- **Alternatives considered**: a new `NEXT_PUBLIC_ANALYTICS_ENABLED` flag — not needed now (spec says only
  if the owner prefers it; would require a constitution table entry). Host-based check
  (`location.host === "pasalaposta.com"`) — rejected, hard-codes the domain and breaks staging tests.

## R3 — Activation rules (FR-012)

- **Decision**: port the reference `GTMLoader`: trigger events `keydown, keyup, mousedown, mouseup,
  mousemove, mouseover, mouseout, touchmove, touchstart, touchend, touchcancel, wheel, click, dblclick,
  input` on `window` (passive) and `visibilitychange` on `document`; ignore the first `mousemove` and every
  `keyup`/`mouseover`/`mouseout`; fallback `setTimeout(3500)` armed before listeners; `document.hidden` at
  start → trigger immediately; on trigger: set `loaded`, clear the timer, remove all listeners, yield,
  run `loadGtm()` inside `try/catch` (errors swallowed silently, FR-015).
- **Ported with the loader** (owner decision 2026-11-11): the iOS touch-to-click fix (iPhone/iPad user
  agents only), the `pageshow`/`pagehide` listeners, and the `console.error('[GTM] Error:')` on a failing
  activation (not visible to visitors).
- **Not ported** (owner decision 2026-11-11): HubSpot and Google site-verification tags, the reference's
  `useGtm`, `gtm.ts` and `services/analytics`, Emotion and `getInitialProps`.

## R4 — `pageview` pushes (FR-002)

- **Decision**: client component `GtmPageView` reads `usePathname()` and `useSearchParams()`; builds
  `page = pathname + (search ? "?" + search : "")`; skips the first value seen in the document (the
  container counts the landing page on load) and pushes once per later distinct `page` value. Pushed with
  `pushPageView(page)` which no-ops when `window.dataLayer` is not an array. Mounted inside `<Suspense
  fallback={null}>` in the root layout.
- **Rationale**: reference `useGtm` pushes on `routeChangeComplete` (never on first load); App Router has
  no router events, the documented way to observe navigations is `usePathname`/`useSearchParams`.
  `use-search-params.md`: when prerendered, the component using it must be inside `Suspense` or the tree
  above it is client-rendered. Redirects (`/auth` → `/auth/login`) resolve before the client commits, so
  only the final path is seen (US1.5). Back/forward produce new values (US1.4). A query-only change counts
  (Angular `NavigationEnd`, map §3).
- **Alternatives considered**: `useEffect` in the `(public)` layout — rejected, misses standalone pages.

## R5 — Title in place before the push (DV4, FR-003)

- **Decision**: after the route value changes, wait until `document.title` differs from the title recorded
  for the previous page, observed with a `MutationObserver` on `document.head` (`childList`, `subtree`,
  `characterData`), bounded by `TITLE_WAIT_MS = 1000`; then push. If another navigation happens while
  waiting, the pending push is flushed immediately (it still counts) before handling the new one; unmount
  disconnects the observer and flushes.
- **Rationale**: `generate-metadata.md` "Streaming metadata": the resolved metadata can stream after the
  initial UI, so the title can change after the route commit. Pages sharing a title (e.g. list filters)
  push after the 1 s bound.
- **Alternatives considered**: push in `useEffect` immediately — rejected (DV4); `requestAnimationFrame`
  only — not enough with streamed metadata.

## R6 — `user-registration` (FR-007, FR-008, DV3)

- **Decision**: `DataLayerEvent({ eventName, params? })` client component pushes
  `pushCustomEvent(eventName, params)` = `{ event: "custom", eventName, ...params }` once per mount (a ref
  guards React Strict Mode's double effect). The thank-you page renders `<DataLayerEvent
  eventName="user-registration" key={type} />` (a new `type` = a new arrival). No parameters (FR-017). No
  push when `window.dataLayer` is absent (non-production, FR-014).
- **Rationale**: reference `sendEventGA` shape without its UTM/localStorage enrichment (spec Assumptions);
  mounting ends with the page, so later navigations never re-fire (DV3); direct visits and reloads mount it
  (US2.3).

## R7 — Facebook domain verification (FR-010)

- **Decision**: root `metadata.verification = { other: { "facebook-domain-verification":
  "oxipbauyn910btstiimoge79n5ck40" } }` in `app/layout.tsx`, all environments.
- **Rationale**: `generate-metadata.md` `verification.other` renders `<meta name="{key}" content="{value}">`
  server-side, inherited by every route. Token is public (Angular `index.html:27-29`).

## R8 — No-script iframe (FR-011)

- **Decision**: `GtmNoScript` (Server Component) renders `<noscript><iframe
  src="https://www.googletagmanager.com/ns.html?id={id}" height="0" width="0" style="display:none;visibility:hidden"
  title="Google Tag Manager" /></noscript>` as the first child of `<body>`.

## R9 — Where the code lives

- **Decision**: `core/analytics/` — cross-cutting infrastructure like `core/auth`, `core/realtime`; no
  `features/` barrel; already inside the `core/**` coverage glob, so `vitest.config.ts` is not edited
  (keeps 033 disjoint from 034).

## R10 — Tests

- **Decision**: unit — `config.test.ts` (env matrix), `gtm-loader.test.ts` (execute the built string with
  `new Function` in jsdom, fake timers: first mousemove ignored, keyup/mouseover/mouseout ignored, click
  triggers once, 3.5 s fallback, hidden start, listeners removed, one `gtm.js` script inserted with the id,
  `dataLayer` created before activation and earlier pushes preserved, injection-proof id), `data-layer.test.ts`,
  `gtm-page-view.test.tsx` (mock `next/navigation`; first render no push; route change → push after title
  change; 1 s bound; flush on rapid navigation; query string kept), `data-layer-event.test.tsx`,
  `app/__tests__/root-layout.test.tsx` (verification meta in `metadata`; GTM pieces only with a prod id),
  thank-you page test. E2E opt-in `e2e/analytics.spec.ts` (`E2E_ANALYTICS=1`, server started from a
  production build with `NEXT_PUBLIC_GTM_ID=GTM-TEST000`; `page.route("**/gtm.js*")` fulfils an empty
  script and counts requests).
