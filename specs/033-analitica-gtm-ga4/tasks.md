---

description: "Task list for 033-analitica-gtm-ga4"
---

# Tasks: Site analytics (GTM; GA4 and Meta Pixel inside the container)

**Input**: Design documents in `specs/033-analitica-gtm-ga4/`

**Prerequisites**: plan.md (slices S1–S5), spec.md (US1–US4, FR-001–FR-017, DV1–DV6, SC-001–SC-008),
research.md (R1–R10), data-model.md (§1–§4), contracts/gtm-loading.md (§1 HTML, §3 A1–A8),
contracts/data-layer.md (P1–P8, R1–R4), quickstart.md, source map `specs/_source-maps/analytics.md`,
constitution 2.1.0.

**Reference** (read-only): `/Users/htrigoso/Documents/AlimDreams/2026/new-web-aviva` —
`src/pages/_document.tsx` (GTMLoader), `src/@core/hooks/useGtm.ts`, `src/@core/lib/gtm.ts`,
`src/services/analytics/index.ts`. Port behaviour only (research R1, R3 list what is dropped).

**Tests**: MANDATORY (constitution VII, Strict TDD). Every **RED** task writes tests that run and fail for
the right reason before its **GREEN** task. Coverage ≥ 80 % of `core/analytics/**` (already inside the
`core/**` coverage glob — do not edit `vitest.config.ts`). Tests may mock `next/navigation` and stub
`process.env` with `vi.stubEnv` (restore with `vi.unstubAllEnvs`); nothing else.

**Product-owner rule**: behaviour as spec + clarifications; if a task needs a decision not in
spec/contracts, stop and ask.

**Parallel-work rules** (another implementer works on 034 at the same time on `main`; 035 too):
- Work on `main`; no branches, no worktrees. Commit only the files listed here (`git add <paths>`, never
  `git add -A`/`.`), one commit per slice with the exact message; no AI attribution; do not push.
- **Files 033 owns**: `core/analytics/**`, `app/layout.tsx`, `app/__tests__/root-layout.test.tsx`,
  `app/(standalone)/registrarse/gracias/[type]/page.tsx`,
  `app/(standalone)/registrarse/gracias/[type]/__tests__/page.test.tsx`, `env.example`,
  `env.local.example`, `e2e/analytics.spec.ts`.
- **Shared with 034**: none. **Never touch**: `vitest.config.ts`, `features/sealed-envelope/**`,
  `app/(standalone)/sobre-cerrado/**`, `e2e/sobre-cerrado*.spec.ts`, `specs/_source-maps/ui-parity.md`
  (034); `next.config.ts`, `app/__tests__/next-config.test.ts` (035); `app/providers.tsx`;
  `features/register/**` (use the page file only); `.specify/memory/constitution.md` (no new variable).
- Read `AGENTS.md` and `node_modules/next/dist/docs/01-app/03-api-reference/02-components/script.md`,
  `.../02-guides/scripts.md` (inline scripts), `.../04-functions/use-search-params.md`,
  `.../04-functions/generate-metadata.md` (`verification`, streaming metadata) before coding. Use
  `codegraph_explore` before reading code; `rg`/`fd`/`bat`/`eza` only; `@core/*` aliases from `app/`.
  Zero ESLint warnings. Never read or print real `.env*` secrets files (only `env.example`, `env.local.example`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: different files, no dependency on an unfinished task. **[US#]**: user story. **OWNER**: product owner.

---

## Phase 1: Setup

- [x] T001 Create `core/analytics/` and `core/analytics/__tests__/` (no barrel `index.ts`; import files by path).

---

## Phase 2: Foundational (Slice S1 — gate and data-layer helpers)

- [x] T002 [P] RED `core/analytics/__tests__/config.test.ts`: `getGtmId(env)` → `"GTM-NRCGKLM"` for
  `{NODE_ENV:"production", NEXT_PUBLIC_GTM_ID:" GTM-NRCGKLM "}` (trimmed); `null` for `NODE_ENV`
  `"development"`/`"test"`; `null` for missing, `""`, `"   "`; `null` for ids not matching
  `^GTM-[A-Z0-9]+$` (`"gtm-abc"`, `"GTM-AB';alert(1)//"`, `"G-XXXX"`, `"UA-110672766-1"`); default arg reads
  `process.env` (via `vi.stubEnv`).
- [x] T003 [P] RED `core/analytics/__tests__/data-layer.test.ts`: with `window.dataLayer = []`:
  `pushPageView("/subastas?x=1")` appends exactly `{event:"pageview", page:"/subastas?x=1"}`;
  `pushCustomEvent("user-registration")` appends exactly `{event:"custom", eventName:"user-registration"}`
  (no extra keys); `pushCustomEvent("e", {a:1})` → `{event:"custom", eventName:"e", a:1}`; with
  `window.dataLayer` undefined or not an array → no throw, nothing created.
- [x] T004 GREEN `core/analytics/config.ts` (`GTM_ID_PATTERN`, `getGtmId(env = process.env)`) → T002 green.
- [x] T005 GREEN `core/analytics/data-layer.ts` (declare `window.dataLayer?: unknown[]` globally;
  `pushPageView`, `pushCustomEvent`) → T003 green.

**Checkpoint S1**: `npx vitest run core/analytics`; lint 0 warnings; commit
`feat(analytics): add the production-only GTM config and data layer helpers`.

---

## Phase 3: User Story 4 — GTM container available (P1) (Slice S2 — part 1)

**Goal**: inert loader + activation rules + noscript, production only. **Independent test**: A1–A8 in jsdom.

- [x] T006 [P] [US4] RED `core/analytics/__tests__/gtm-loader.test.ts` (jsdom, `vi.useFakeTimers()`, run
  `new Function(buildGtmLoaderScript("GTM-TEST000"))()` per test after resetting `window.dataLayer`,
  `document.head` scripts and `document.hidden` via `Object.defineProperty`; stub `requestAnimationFrame`
  to run the callback): A1 `window.dataLayer` is an array right after running and keeps entries pushed
  before (`[{x:1}]` stays first); no `gtm.js` script yet; A2 one `mousemove` → nothing; A3 any number of
  `keyup`/`mouseover`/`mouseout` → nothing; A4 second `mousemove` → activation; each of `keydown`,
  `mousedown`, `click`, `touchstart`, `wheel`, `input`, `visibilitychange` (on `document`) → activation;
  A5 3499 ms → nothing, 3500 ms → activation; A6 `document.hidden = true` at start → activation without
  events; T006 also covers the reference class: iOS fix on an iPhone UA (tap → click, swipe and text input excluded, no fix on other UAs), `pageshow`/`pagehide` listeners, `data-gtm-src` branch, failing snippet logged. A7 activation inserts exactly one `script[src="https://www.googletagmanager.com/gtm.js?id=GTM-TEST000"]`
  with `async`, pushes `{event:"gtm.js", "gtm.start": <number>}`, further events/timers add nothing (listeners
  removed: spy on `window.removeEventListener` for all 15 event types and `document.removeEventListener`
  for `visibilitychange`); an exception inside insertion (make `document.getElementsByTagName` return `[]`)
  is logged as `[GTM] Error:` and never throws; `buildGtmLoaderScript("bad id")` and `buildGtmSnippet("bad id")` throw;
  `fbq`, `gtag/js`, `UA-`.
- [x] T007 [P] [US4] RED `core/analytics/__tests__/gtm-components.test.tsx`: `GtmNoScript({gtmId})` renders a
  `noscript` with an `iframe` `src="https://www.googletagmanager.com/ns.html?id=GTM-TEST000"`, `height="0"`,
  `width="0"`, `style` display none/visibility hidden, `title="Google Tag Manager"`; `GtmScript({gtmId})`
  returns a fragment of two `next/script` elements, `id="gtm-snippet"` (`type="avivalazyloadscript"`) then `id="gtm-loader"`, both `strategy="beforeInteractive"` and
  `dangerouslySetInnerHTML.__html === buildGtmLoaderScript(gtmId)` (inspect the element props).
- [x] T008 [US4] GREEN `core/analytics/gtm-loader.ts` (`buildGtmLoaderScript(gtmId)`: validates with
  `GTM_ID_PATTERN`, returns an IIFE string with the official snippet wrapped in `loadGtm()`; R3 rules,
  `TRIGGER_EVENTS` list from research R3, `FALLBACK_MS = 3500`; a `GTMLoader` class ported from the reference, with the iOS touch fix (iPhone/iPad UA only), `pageshow`/`pagehide` listeners, the inert snippet run via type swap / `eval` / `data-gtm-src`; `buildGtmSnippet(gtmId)` returns the official snippet) → T006 green.
- [x] T009 [US4] GREEN `core/analytics/gtm-script.tsx` and `core/analytics/gtm-noscript.tsx` (Server
  Components, contracts/gtm-loading.md §1–§2) → T007 green.
- [x] T010 [US4] RED `app/__tests__/root-layout.test.tsx`: `metadata.verification.other` equals
  `{ "facebook-domain-verification": "oxipbauyn910btstiimoge79n5ck40" }` (US3); render `RootLayout` (or
  inspect its element tree) with `vi.stubEnv("NODE_ENV","production")` + `NEXT_PUBLIC_GTM_ID="GTM-TEST000"`
  → body's first child is `GtmNoScript`, tree contains `GtmScript` and `GtmPageView` inside `Suspense`;
  with the id empty, or `NODE_ENV="development"` → none of the three; children and `AppProviders` always present.
- [x] T011 [US4] GREEN edit `app/layout.tsx`: `const gtmId = getGtmId()`; add `verification` to `metadata`
  (keeping `title`/`description`); render per contracts/gtm-loading.md §2 → T010 green (until T014 exists,
  T010's `GtmPageView` assertion stays RED — do T011 together with T013–T014 if preferred; commit at the S2/S3
  checkpoints only when green).
- [x] T012 [US4] Edit `env.example` and `env.local.example`: `NEXT_PUBLIC_GTM_ID=` (empty) with the comment
  `# Set only in the production build (specs/033): empty = no GTM, no data layer.`; leave
  `NEXT_PUBLIC_GA4_MEASUREMENT_ID=` and its comment; add `# GA4 and the Meta Pixel are configured inside the
  GTM container; the site does not read this id (specs/033 FR-001).` above it.

---

## Phase 4: User Story 3 — Facebook domain verification (P1) (Slice S2 — part 2)

- [x] T013 [US3] Covered by T010/T011 (root metadata). Verify with `npm run build && npm run start` that
  `/`, `/subastas`, `/auth/login`, `/registrarse/gracias/1` HTML contain
  `<meta name="facebook-domain-verification" content="oxipbauyn910btstiimoge79n5ck40"/>` (record in
  quickstart §2 as a dated line in `specs/033-analitica-gtm-ga4/quickstart.md`).

**Checkpoint S2** (T006–T013, with T014–T016 if T010 needs them green): commit
`feat(analytics): load the GTM container after first interaction in production`.

---

## Phase 5: User Story 1 — Page views (P1) (Slice S3)

**Goal**: one `pageview` per in-app navigation after the title settles. **Independent test**: P1–P8.

- [x] T014 [US1] RED `core/analytics/__tests__/gtm-page-view.test.tsx` (mock `next/navigation`
  `usePathname`/`useSearchParams` with mutable values + `rerender`; `window.dataLayer = []`; fake timers):
  P1 first render → no push; P2 change to `/subastas` → no push until `document.title` changes, then exactly
  one `{event:"pageview", page:"/subastas"}`; title never changes → push at 1000 ms (not 999); P3 query kept
  (`/subastas-sobre-cerrado?type=company&id=3`); P4 back to the previous value → one more push; P6 rerender
  with the same URL → none; P7 two changes within the wait → first pushed immediately when the second
  starts, second after its title; unmount while waiting → pending pushed, observer disconnected; no
  `window.dataLayer` → nothing pushed, no throw.
- [x] T015 [US1] GREEN `core/analytics/gtm-page-view.tsx` (`"use client"`; `TITLE_WAIT_MS = 1000`;
  `MutationObserver` on `document.head` per research R5; `pushPageView`) → T014 and T010 green.

**Checkpoint S3**: commit `feat(analytics): announce in-app page views to GTM`.

---

## Phase 6: User Story 2 — Registration conversion (P1) (Slice S4)

**Goal**: one `user-registration` push per arrival on `/registrarse/gracias/{type}`; no `fbq`.

- [x] T016 [P] [US2] RED `core/analytics/__tests__/data-layer-event.test.tsx`: mount →
  exactly one `{event:"custom", eventName:"user-registration"}`; React `StrictMode` → still one; rerender
  same props → none; unmount + mount new instance (new `key`) → one more; `params` spread; no
  `window.dataLayer` → none.
- [x] T017 [P] [US2] RED `app/(standalone)/registrarse/gracias/[type]/__tests__/page.test.tsx`: the page
  element tree for `type "1"` and `"2"` contains `DataLayerEvent` with `eventName="user-registration"`, no
  `params`, `key` = the type; `RegisterThanks` still rendered (mock `@features/register`
  `fetchRegisterContent` only if needed — prefer `startLocalApi` as 013's page tests do).
- [x] T018 [US2] GREEN `core/analytics/data-layer-event.tsx` (`"use client"`; ref guard) → T016 green.
- [x] T019 [US2] GREEN edit `app/(standalone)/registrarse/gracias/[type]/page.tsx`: render
  `<DataLayerEvent key={type} eventName="user-registration" />` inside `<main>` (import from
  `@core/analytics/data-layer-event`); update its doc comment (013's "global analytics" deferral is owned by
  033) → T017 green.

**Checkpoint S4** (with T012): commit `feat(analytics): push the user-registration event on the thank-you page`.

---

## Phase 7: Polish (Slice S5)

- [x] T020 [P] `e2e/analytics.spec.ts` (opt-in: `test.skip(!process.env.E2E_ANALYTICS)`; runs against a server
  the developer started from `NEXT_PUBLIC_GTM_ID=GTM-TEST000 npm run build && … npm run start`, reused via
  `reuseExistingServer`): `page.route("**/gtm.js*")` fulfils an empty JS body and counts calls; load `/` →
  0 calls before interaction, 1 after a click; wait 3.5 s on a fresh page without interaction → 1; 3
  client navigations via links → still 1 call and 3 `pageview` entries in `window.dataLayer` with the
  right `page`; `/registrarse/gracias/1` direct load → one `user-registration` entry, then navigate away →
  still one; HTML contains the noscript iframe and the verification meta; `page.content()` has no `fbq`,
  `fbevents`, `gtag/js`.
- [ ] T021 Run `npm run test:coverage` (`core/analytics/**` ≥ 80 %), `npm run lint -- --max-warnings=0`,
  `npx tsc --noEmit`, and `rg -n "fbq|fbevents|gtag/js|UA-[0-9]" app core features shared` → no hits (SC-008).
- [ ] T022 Run quickstart §2 (dev: no loader, no `dataLayer`) and §3 (prod build with test id); append dated
  results to `specs/033-analitica-gtm-ga4/quickstart.md`.
- [ ] T023 OWNER Configure container GTM-NRCGKLM: GA4 tag (all pages + custom event `pageview` using
  `page`), Meta Pixel init `694757912429140` + `PageView`, trigger on custom event `custom` with
  `eventName = user-registration` → pixel `trackCustom user-registration` (plan O1).
- [ ] T024 OWNER Set `NEXT_PUBLIC_GTM_ID=GTM-NRCGKLM` only in the production build environment; verify
  SC-001, SC-002, SC-006 with GTM Preview, GA4 DebugView, Events Manager (plan O2).

**Checkpoint S5**: commit `test(analytics): add the opt-in production analytics e2e` (T020, T022 files).

---

## Dependencies & execution order

- T001 → S1 (T002–T005) → US4 (T006–T012) → US3 (T013) → US1 (T014–T015) → US2 (T016–T019) → Polish.
- RED before GREEN: T002→T004, T003→T005, T006→T008, T007→T009, T010→T011 (green after T015),
  T014→T015, T016→T018, T017→T019.
- T008 depends on T004 (`GTM_ID_PATTERN`); T015/T018 depend on T005.

## Parallel examples

- S1: T002 + T003. US4: T006 + T007. US2: T016 + T017.
- Against 034: zero shared files (see Parallel-work rules); 033 can run fully in parallel with 034.

## Implementation strategy

MVP = S1 + S2 + S3 (container loads in production and counts every page). Then S4 (conversion) and S5.
Nothing ships analytics outside production at any checkpoint.
