# Implementation Plan: Site analytics (GTM; GA4 and Meta Pixel inside the container)

**Branch**: `033-analitica-gtm-ga4` (spec folder only; work stays on `main`) | **Date**: 2026-11-11 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/033-analitica-gtm-ga4/spec.md`

## Summary

The site loads only the owner's GTM container, only in production, using the reference's deferred
pattern adapted to App Router (research R1–R4); GA4 and the Meta Pixel live inside the container.

- **Gate** (R2): `core/analytics/config.ts` `getGtmId()` returns the id only when `NODE_ENV ===
  "production"` and `NEXT_PUBLIC_GTM_ID` matches `^GTM-[A-Z0-9]+$`; otherwise `null` and nothing is
  rendered or pushed. `env.example` and `env.local.example` ship `NEXT_PUBLIC_GTM_ID=` empty.
- **Loader** (R1, R3, [contracts/gtm-loading.md](./contracts/gtm-loading.md)): root layout renders
  `<GtmScript gtmId>` — one inline `next/script` `strategy="beforeInteractive"` that creates
  `window.dataLayer` at parse time and holds the official GTM snippet as an un-run function, triggered
  once by first real interaction / 3.5 s / hidden tab (reference `GTMLoader` class, iOS touch fix included);
  `<GtmNoScript gtmId>` is the first child of `<body>`.
- **Page views** (R4–R5, [contracts/data-layer.md](./contracts/data-layer.md)): client `<GtmPageView />`
  (in `<Suspense>` in the root layout) pushes `{event: "pageview", page: pathname+search}` on every
  in-app navigation except the first, after the new title is in place.
- **Registration** (R6): `/registrarse/gracias/[type]` renders `<DataLayerEvent eventName="user-registration"
  key={type} />`, which pushes `{event: "custom", eventName: "user-registration"}` once per arrival.
- **Domain verification** (R7): root `metadata.verification.other["facebook-domain-verification"]`.

## Technical Context

- **Language/Version**: TypeScript 5 strict, React 19.2, Next.js 16.3.6 (App Router). Next docs read:
  `02-components/script.md` (`beforeInteractive` in the root layout, inline scripts need `id`, runs once per
  document), `02-guides/third-party-libraries.md` (`@next/third-parties`, experimental),
  `04-functions/use-search-params.md` (Suspense when prerendered), `04-functions/generate-metadata.md`
  (`verification.other`, streaming metadata).
- **Primary Dependencies**: `next/script`, `next/navigation`. No new dependency.
- **Storage**: `window.dataLayer` only (no cookies/localStorage of our own).
- **Testing**: Vitest + RTL (jsdom) for config, loader (executed in jsdom with fake timers), data-layer,
  `GtmPageView`, `DataLayerEvent`, root layout and the thank-you page; opt-in Playwright spec against a
  production build with a test id (GTM request intercepted); owner checks with GTM Preview.
- **Target Platform**: browsers; production deployment only.
- **Project Type**: web application (Next.js frontend).
- **Performance Goals**: no third-party request before interaction/3.5 s (SC-005); inline loader < 3 KB.
- **Constraints**: no `fbq`, `fbevents.js`, `gtag/js`, `UA-` (SC-008); no PII in pushes (FR-017); zero
  ESLint warnings; ≥ 80 % coverage of `core/analytics/**` (already in the `core/**` coverage glob).
- **Scale/Scope**: 1 new `core/analytics/` folder (~7 files), 2 app files edited, 2 env examples.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.* Constitution v2.1.0.

| Principle | Status | Notes |
| --- | --- | --- |
| I. Fixed stack | ✅ | GTM loaded; GA4 delivered by the GA4 tag inside GTM (spec Clarifications, decision #8 satisfied); `@sentry/nextjs` untouched. |
| II. Structure | ✅ | Cross-cutting monitoring lives in `core/analytics/` (core = shared infrastructure/config); `app/` only renders it. kebab-case files. |
| III. Server Components default | ✅ | `GtmScript`, `GtmNoScript` are Server Components; `"use client"` only in `gtm-page-view.tsx` and `data-layer-event.tsx`; root layout stays a Server Component. |
| IV. Typed client / states / no mocks | ✅ | No HTTP data flow; no mock backend. |
| V. Auth cookies | ✅ | Not touched; no PII to the data layer. |
| VI. Next 16 mechanics | ✅ | `next/script` `beforeInteractive` in the root layout as documented; `useSearchParams` inside `Suspense`; no `proxy.ts` change. Inline script, no third-party npm package (Turbopack audit not needed). |
| VII. Testing, Strict TDD | ✅ | RED before every GREEN; loader behaviour tested by executing the generated script in jsdom; e2e opt-in. |
| VIII. `@` imports, zero warnings | ✅ | `@core/analytics/...` from `app/`. |
| IX. SEO | ✅ | Adds a verification meta to the root metadata; no route changes. |
| Env vars table | ✅ | No new variable (`NEXT_PUBLIC_GTM_ID` listed). The "production only" convention is recorded in `env.example` comments. |
| Decision Log | ✅ | #8 (GA4) via the container; #10 (`angular-google-tag-manager` not ported). |

**Result: PASS, no violations.** Post-design re-check: PASS.

## Project Structure

### Documentation (this feature)

```text
specs/033-analitica-gtm-ga4/
├── spec.md
├── plan.md              # this file
├── research.md          # R1–R10
├── data-model.md        # config, data-layer entries, loader state
├── quickstart.md        # tests, prod-build checks, GTM Preview (owner)
├── contracts/
│   ├── gtm-loading.md   # HTML emitted, activation rules
│   └── data-layer.md    # pushes and when
├── checklists/
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
core/analytics/                      # NEW
├── config.ts                        # getGtmId(): string | null  (prod + id pattern)
├── gtm-loader.ts                    # buildGtmLoaderScript(gtmId): string (inline JS)
├── data-layer.ts                    # pushPageView(page), pushCustomEvent(eventName, params?)
├── gtm-script.tsx                   # <GtmScript gtmId> next/script beforeInteractive
├── gtm-noscript.tsx                 # <GtmNoScript gtmId> iframe
├── gtm-page-view.tsx                # "use client" route-change pageview with title wait
├── data-layer-event.tsx             # "use client" one push per mount
└── __tests__/…
app/layout.tsx                       # metadata.verification + GTM pieces when getGtmId()
app/__tests__/root-layout.test.tsx   # NEW
app/(standalone)/registrarse/gracias/[type]/page.tsx              # + <DataLayerEvent key={type} />
app/(standalone)/registrarse/gracias/[type]/__tests__/page.test.tsx  # NEW
env.example, env.local.example       # NEXT_PUBLIC_GTM_ID= (empty) + comment
e2e/analytics.spec.ts                # NEW opt-in (E2E_ANALYTICS=1, prod build with test id)
```

**Structure Decision**: single Next.js app; new `core/analytics/`; three existing files edited.

**Parallel-work boundary**: 033 never edits `vitest.config.ts` (coverage already includes `core/**`),
`next.config.ts` / its test (035), or anything under `features/sealed-envelope/**`,
`app/(standalone)/sobre-cerrado/**`, `e2e/sobre-cerrado*` (034). No file is shared with 034.

## Slices (on `main`, sequential, one commit per slice)

| # | Slice | Story | Commit message |
| --- | --- | --- | --- |
| S1 | Config gate + data layer helpers | Found. | `feat(analytics): add the production-only GTM config and data layer helpers` |
| S2 | Deferred GTM loader + noscript + verification meta | US4, US3 | `feat(analytics): load the GTM container after first interaction in production` |
| S3 | In-app page views | US1 | `feat(analytics): announce in-app page views to GTM` |
| S4 | Registration conversion + env examples | US2 | `feat(analytics): push the user-registration event on the thank-you page` |
| S5 | E2E + records | Polish | `test(analytics): add the opt-in production analytics e2e` |

## Complexity Tracking

No constitution violations to justify.

## Risks and owner actions

| ID | Risk / action | Mitigation |
| --- | --- | --- |
| K1 | `NEXT_PUBLIC_*` is inlined at build: a QA image built with the prod id would load GTM | Each environment builds with its own env (current deploy); `NODE_ENV` gate excludes `next dev`; R2 notes an explicit flag as a later owner option |
| K2 | Streaming metadata: the new title may land after the route commit | `GtmPageView` waits for the title (R5, bounded 1 s) |
| K3 | Container not configured (GA4 tag, pixel, `user-registration` trigger, `pageview` trigger) | Owner action O1 before go-live |
| O1 | Owner: configure GTM-NRCGKLM (GA4 tag on `gtm.js` + custom event `pageview`; Meta Pixel init/PageView; custom event `custom` with `eventName = user-registration`) | before cutover |
| O2 | Owner: set `NEXT_PUBLIC_GTM_ID=GTM-NRCGKLM` only in the production build environment; verify with GTM Preview (quickstart §3) | at cutover |
