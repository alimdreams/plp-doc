# Source map — legacy Angular analytics (GTM, Google Analytics, Meta Pixel)

Feeds spec `specs/033-analitica-gtm-ga4`. Cite it as "map §n". Legacy
defects and oddities are numbered **AN1–AN9** (§7). Open questions are
**AQ1–AQ4** (§8).

> Legacy repo: `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend`,
> branch `feature/live`, HEAD `9cffef03` (2026-10-12), clean. Paths below are
> relative to `src/`. Library code was read from the repo's installed
> `node_modules` (`angular-google-tag-manager` 1.10.0, `ngx-google-analytics`
> 14.0.1, `@angular/router` 16.2.12).
> plp-fend reference: `main` `1bfc2c4`.
> No production probe: nothing below was observed in a browser or in the GTM
> / GA / Meta consoles. Everything comes from code. Written 2026-11-11.

---

## 0. TL;DR

- **Three trackers are configured** in Angular; only **two actually load**:
  - **Meta (Facebook) Pixel** `694757912429140`: hard-coded in `index.html`,
    loads on every full page load, sends **one** `PageView` per full load (not
    per in-app navigation). The register thank-you page also sends
    `fbq('track', 'user-registration')`.
  - **Google Analytics (Universal Analytics)** `UA-110672766-1` through
    `ngx-google-analytics`: loads `gtag.js?id=UA-…` at bootstrap and sends a
    page view on boot and on every later in-app navigation. **UA stopped
    processing data on 2023-07-01**, so these hits are lost today (AN3).
  - **Google Tag Manager** `GTM-NRCGKLM` through `angular-google-tag-manager`:
    **configured but never loaded**. The library only injects `gtm.js` on the
    first `pushTag()`/`addGtmToDom()` call, and the app never calls either
    (AN1). Production therefore runs **no GTM container**.
- The `facebook-domain-verification` meta tag
  (`oxipbauyn910btstiimoge79n5ck40`) is in `index.html` `<head>` on every page.
- plp-fend: none of this exists. `env.example:18-23` declares
  `NEXT_PUBLIC_GTM_ID=GTM-NRCGKLM` and an empty
  `NEXT_PUBLIC_GA4_MEASUREMENT_ID`; no code reads them. Constitution Principle I
  (`.specify/memory/constitution.md:154`) requires GTM and GA4, and decision log
  #8 (`constitution.md:423`) migrates UA to GA4.

---

## 1. Inventory of files

| File (Angular) | Lines | Role |
|---|---|---|
| `index.html` | 27-29 | `<meta name="facebook-domain-verification" content="oxipbauyn910btstiimoge79n5ck40">` |
| `index.html` | 30-57 | Meta Pixel base code (inline `<script>`): `fbq` stub, async `https://connect.facebook.net/en_US/fbevents.js`, `fbq('init', '694757912429140')` `:55`, `fbq('track', 'PageView')` `:56` |
| `index.html` | 58-64 | `<noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=694757912429140&ev=PageView&noscript=1"></noscript>` (inside `<head>`) |
| `app/app.module.ts` | 14-21, 41-45, 55-56 | `GoogleTagManagerModule.forRoot({ id: environment.GTM })`, `NgxGoogleAnalyticsModule.forRoot(environment.GA)`, `NgxGoogleAnalyticsRouterModule`, providers `GoogleTagManagerService` and `{ provide: 'googleTagManagerId', useValue: environment.GTM }` |
| `app/app.component.ts` | 8-9, 12, 32, 35 | Injects `GoogleTagManagerService` (`gtmService`) and `GoogleAnalyticsService` (`$gaService`); declares `fbq`. **Never uses any of them** (no call in the class) |
| `app/main/modules/front/register/thank/index.component.ts` | 7, 27, 37-43 | `metaPixel()` called from the constructor: subscribes to `router.events` `NavigationEnd` → `fbq('track', 'user-registration')` |
| `environments/environment.ts` | 10-11 | `GTM: 'GTM-NRCGKLM'`, `GA: 'UA-110672766-1'` |
| `environments/environment.prod.ts` | 9-10 | same values |
| `environments/environment.qa.ts` | 10-11 | same values (QA reports to the production properties, AN6) |
| `environments/environment.hmr.ts` | 10-11 | same values |
| `../package.json` | 46, 62, 101 | `angular-google-tag-manager ^1.10.0` listed **twice** (dependencies `:46` and devDependencies `:101`; constitution decision #10 calls it debt); `ngx-google-analytics 14.0.1` `:62` |

rg over `src/` for `gtag|fbq|dataLayer|pushTag|addGtmToDom|gaEvent|$gaService.`
returns only the lines above: there are **no other analytics events** (no GA
events, no GTM data-layer pushes, no other pixel events, no
`ga-event` directives in templates).

History: pixel code added `043b0ab7` (2023-02-13, "Update metacode"); the
`user-registration` event `f51ae018` (2023-02-21, "Update meta event pixel").

---

## 2. Google Tag Manager (configured, never loaded)

- `angular-google-tag-manager` 1.10.0
  (`node_modules/angular-google-tag-manager/fesm2022/angular-google-tag-manager.mjs`):
  - `GoogleTagManagerService` constructor only stores the config (`id`,
    `gtm_auth`, `gtm_preview`, `gtm_resource_path`); it does **not** touch the DOM.
  - `addGtmToDom()` pushes `{ 'gtm.start': Date.now(), event: 'gtm.js' }` to
    `window.dataLayer` and inserts `<script id="GTMscript" async
    src="https://www.googletagmanager.com/gtm.js?id=GTM-NRCGKLM">` as the first
    child of `<head>`.
  - `pushTag(item)` calls `addGtmToDom()` first when not loaded, then pushes.
  - `GoogleTagManagerModule.forRoot(config)` only provides the config token
    (no `APP_INITIALIZER`).
- The app never calls `pushTag`/`addGtmToDom` (rg: 0 hits in `src/`), so
  `gtm.js` is never requested and `window.dataLayer` is never created by GTM.
- No `<noscript><iframe src="https://www.googletagmanager.com/ns.html…">` in
  `index.html`.
- Consequence: whatever tags live in container `GTM-NRCGKLM` (unknown, AQ2) do
  **not** run on the Angular site today.

## 3. Google Analytics (Universal Analytics via `ngx-google-analytics`)

`node_modules/ngx-google-analytics/fesm2015/ngx-google-analytics.mjs`:

| Lines | Behaviour |
|---|---|
| 436-500 (`GoogleAnalyticsInitializer`, `APP_INITIALIZER`) | When `trackingCode` is set: runs `gtag('js', new Date())` and `gtag('config', 'UA-110672766-1')` (the initial page view), then appends `<script async src="https://www.googletagmanager.com/gtag/js?id=UA-110672766-1">` |
| 509-516, 525-545 (`NGX_GOOGLE_ANALYTICS_ROUTER_INITIALIZER_PROVIDER`, `APP_BOOTSTRAP_LISTENER`) | Provided by `NgxGoogleAnalyticsRouterModule` itself (`:670-676`), so importing the module without `forRoot` is enough. Subscribes to `NavigationEnd`, `skip(1)` (the first navigation is already counted by the initial `config`), no include/exclude rules |
| 175-194 (`pageView`) | Each later navigation: `gtag('config', 'UA-110672766-1', { page_path: event.urlAfterRedirects, page_location: document.location.href })`. No `page_title` (the router passes `undefined`) |

- Page path = `urlAfterRedirects` (includes the query string, e.g.
  `/subastas-sobre-cerrado?type=company&id=3`).
- No events, no user id, no consent mode, no anonymize-IP setting.
- UA properties stopped processing hits on 2023-07-01 (Google sunset); the hits
  are sent but discarded (AN3).

## 4. Meta Pixel

### 4.1 Base code (`index.html:30-64`)

- Standard Meta base code: defines the `fbq` queue stub, loads
  `https://connect.facebook.net/en_US/fbevents.js` async, then
  `fbq('init', '694757912429140')` and `fbq('track', 'PageView')`.
- Runs **once per full document load** (first visit, reload, new tab, or a full
  navigation such as `window.location.href = '/'` after logout). In-app (router)
  navigations send **no** `PageView` (AN2): the SPA never calls
  `fbq('track','PageView')` again.
- `<noscript>` image beacon for visitors without JavaScript (placed inside
  `<head>`, which browsers tolerate).
- Present on every route, including standalone pages (`/auth/*`, thank-you
  pages, `/en-vivo/:id`, `/sala-subasta-multiple/:slug`, `/sobre-cerrado`),
  because it is in the single `index.html`.

### 4.2 `user-registration` event (`register/thank/index.component.ts:37-43`)

- Route `/registrarse/gracias/:type` (`register/index.module.ts:47`).
- The constructor calls `metaPixel()`, which subscribes to
  `router.events.pipe(filter(NavigationEnd))` and calls
  `fbq('track', 'user-registration')` on each emission.
- Timing (verified in `@angular/router` 16.2.12 `fesm2022/router.mjs:4427-4435`):
  `activateRoutes` (which creates the routed component synchronously) runs
  **before** `NavigationEnd` is emitted for the same navigation. So the
  subscription created in the constructor receives the arrival's
  `NavigationEnd` → the event fires **once on arrival**, both after the
  register form's `router.navigate` and on a direct load/reload of the URL.
  (This contradicts `specs/013-registrarse/spec.md:97-101`, which says Angular
  only fired on the *next* navigation.)
- The subscription is never unsubscribed (`unsubscribeAll` is never used with
  `takeUntil`), so **every later in-app navigation fires `user-registration`
  again**, and each new visit to the thank-you page adds another subscription
  (AN4).
- Fires for both `type` values (`1` natural person, `2` company); no
  parameters (no value, no content name, no person type).
- `fbq('track', …)` with a non-standard name: Meta's documented call for
  custom events is `fbq('trackCustom', …)`; `track` with a custom name is
  accepted by the pixel and shows as a custom event, with a console warning
  in the Meta Pixel Helper (AN5).
- Users reach the page after a successful registration:
  `register/index.component.ts:294`
  `router.navigate([`/registrarse/gracias/${personType}`])`. The page has no
  guard, so a direct visit (or a reload) also fires the event.

## 5. Data and identifiers

| Item | Value | Where |
|---|---|---|
| GTM container | `GTM-NRCGKLM` | all `environment*.ts`; plp-fend `env.example:19` |
| GA property | `UA-110672766-1` (Universal Analytics, dead) | all `environment*.ts`; plp-fend `env.example:20-23` warns not to reuse it |
| GA4 measurement id | none in Angular | plp-fend `NEXT_PUBLIC_GA4_MEASUREMENT_ID=` empty |
| Meta Pixel id | `694757912429140` | `index.html:55,63` |
| Facebook domain verification | `oxipbauyn910btstiimoge79n5ck40` | `index.html:27-29` |
| Third-party hosts | `www.googletagmanager.com` (gtag.js; gtm.js never), `connect.facebook.net`, `www.facebook.com/tr` | — |

No cookie banner, consent dialog or privacy opt-out exists in Angular (rg
`cookie|consent` in templates: none). The privacy policy page content is
CMS-driven (spec 009).

## 6. plp-fend today

- `app/layout.tsx:22-30`: root layout renders only `<html lang="es">`,
  `<body>`, `AppProviders`. No analytics script, no verification meta.
- `env.example:18-23`: `NEXT_PUBLIC_GTM_ID=GTM-NRCGKLM`,
  `NEXT_PUBLIC_GA4_MEASUREMENT_ID=` (empty, with a note that GA4 must replace UA).
- rg `GTM_ID|GA4|fbq|facebook.net|694757912429140|facebook-domain-verification`
  over `app/ core/ features/ shared/`: no hits.
- `app/(standalone)/registrarse/gracias/[type]/page.tsx`: server page, no
  analytics; `specs/013-registrarse/spec.md:97-101,276-277` defers the pixel
  event to "global analytics".
- `specs/014-auth-login/spec.md:31`: "analytics only via GTM (not wired)".
- No Content-Security-Policy header in `next.config.ts`/`proxy.ts` (rg
  `Content-Security`: none), so third-party scripts are not blocked.
- Root layouts: `app/(public)/layout.tsx` (site chrome), `(standalone)`,
  `(admin)`; all share `app/layout.tsx`.

## 7. Legacy defects and oddities

- **AN1** GTM is configured but never injected: `gtm.js` never loads (§2).
- **AN2** Meta `PageView` is sent only on full document loads, not on in-app
  navigations (§4.1).
- **AN3** GA uses a Universal Analytics property, which no longer processes
  data (§3).
- **AN4** The `user-registration` subscription leaks: later in-app navigations
  re-fire the event (§4.2).
- **AN5** `user-registration` is sent with `track` instead of `trackCustom`
  (§4.2).
- **AN6** QA/dev environments report to the same production GTM/GA ids
  (`environment.qa.ts`, `environment.ts`); the pixel id is hard-coded for all
  environments in `index.html`.
- **AN7** `GoogleTagManagerService` and `GoogleAnalyticsService` are injected
  into `AppComponent` but never used.
- **AN8** `angular-google-tag-manager` is declared twice in `package.json`.
- **AN9** GA page views carry no `page_title`; GA would use `document.title`
  at hit time, which `MetaService` updates on the same `NavigationEnd`
  (ordering between the two subscribers is not guaranteed).

## 8. Open questions (owner)

- **AQ1** Meta Pixel: keep it in the site code (as Angular), or configure it as
  a tag inside GTM (then the site only loads GTM and pushes a data-layer
  event for `user-registration`)?
- **AQ2** What is inside container `GTM-NRCGKLM` today? Because Angular never
  loads it, enabling it in plp-fend would start running tags that have not run
  in production for years (possibly a GA4 tag, possibly a duplicate pixel).
- **AQ3** The GA4 measurement id (`G-…`) to use; Angular has none.
- **AQ4** Production vs QA/preview values: should non-production deployments
  send analytics at all (Angular does, AN6)?

**Owner answers (2026-11-11, encoded in `specs/033-analitica-gtm-ga4/spec.md` Clarifications):**
AQ1/AQ2/AQ3 — the owner configured `GTM-NRCGKLM` with the GA4 tag and the Meta Pixel (init +
`PageView`); the site loads only GTM (deferred, per the owner's `new-web-aviva` reference), pushes
`pageview` on in-app navigations and pushes `user-registration` as a custom data-layer event instead of
`fbq`. AQ4 — analytics load only in production; QA/preview/local load nothing.
