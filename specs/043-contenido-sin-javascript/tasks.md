---

description: "Task list for 043 Public Content in the Initial HTML (No JavaScript)"

---

# Tasks: Public Content in the Initial HTML (No JavaScript)

**Input**: Design documents from `specs/043-contenido-sin-javascript/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/no-js-rendering.md, quickstart.md

**Tests**: Required (Strict TDD, red first). No mocks of Next internals.

**Organization**: By user story. US1 (P1) public content in the shell. US2 (P1) want-to-sell forms render at once and keep the draft. US3 (P2) scan of every public route.

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup and diagnosis

- [x] T001 Read `node_modules/next/dist/docs/01-app/02-guides/streaming.md` (Suspense, bots and crawlers) and `.../03-file-conventions/loading.md` (SEO). Result: a `loading.js` fallback is the static shell; `htmlLimitedBots` changes only the bot path (research.md R1–R3).
- [x] T002 Confirm the diagnosis with `curl` on the dev server, before any change: `/contacto` 15 skeletons in the shell, `/como-participar` 10, `/quienes-somos` 8, `/quiero-vender/paso/1` 10; the want-to-sell step HTML had no form. Result: matches the owner's report.
- [x] T003 Map the placeholder users with codegraph and `rg`: `ContactStep`, `AssetsStep`, `PersonTypeStep` (`useDraftHydrated`); `FieldSkeleton`, `StepFormPlaceholder`, `AssetCheckboxListSkeleton` are used only by the placeholders; `WantToSellSkeleton` is also used by the step page's "loading" branch (kept).

---

## Phase 2: Tests first (Strict TDD, red)

- [x] T004 [US1] Add `no-loading.test.ts` in `app/(public)/contacto/__tests__/`, `como-participar/__tests__/`, `quienes-somos/__tests__/` and `quiero-vender/paso/[step]/__tests__/`: the route has no `loading.tsx` (same convention as the FAQ test). Result: 4 failing before the change (the files existed).
- [x] T005 [US2] Add `features/want-to-sell/__tests__/no-js-render.test.tsx`: the `ContactStep` and `AssetsStep` server markup (`renderToStaticMarkup`) has the real fields and no `aria-busy`; the first client render with a draft (`hydrateRoot`) reports no recoverable error and then fills the form from the draft. Result: the two markup tests failed before the change (placeholder in the HTML). The two hydration tests passed on the old code too; they are kept as regression guards for the new code path, not as red tests.
- [x] T006 [US2] Redirect test in the same file: a hydrated visitor with no person type is replaced to step 1, and no form renders. Result: added during implementation, replacing a third markup case that was mis-specified (a hydrated store without a person type redirects, so it cannot render the form). It passes on the new code; it was not run red.

Red run (first run, before implementation): 9 files, 19 tests; 5 files and 7 tests failing (4 route tests, 2 of the markup tests in `no-js-render.test.tsx`, and the mis-specified third case that T006 replaced).

---

## Phase 3: Implementation

- [x] T007 [US2] `features/want-to-sell/components/contact-step.tsx`: remove the placeholder; `ContactStep` renders `ContactForm` keyed by the person type (draft type after hydration, else the cookie hint, else "1"); `ContactForm` starts from `EMPTY_DRAFT.contact` and applies the draft with `reset` in an effect once `useDraftHydrated()` is true. Result: T005 markup and hydration tests pass.
- [x] T008 [US2] `features/want-to-sell/components/assets-step.tsx`: remove the placeholder gate; `AssetsForm` starts from `EMPTY_DRAFT.assets` and applies the draft with `reset` once hydrated. Result: T005 pass.
- [x] T009 [US2] Remove `FieldSkeleton` and `StepFormPlaceholder` (`step-form-layout.tsx`) and `AssetCheckboxListSkeleton` (`fields/asset-checkbox-list.tsx`) with their `Skeleton` imports. Result: no references left.
- [x] T010 [US1] Delete the four public `loading.tsx` files (`contacto`, `como-participar`, `quienes-somos`, `quiero-vender/paso/[step]`). Admin and standalone loading files are untouched. Result: T004 pass.
- [x] T011 [US1] Delete `ContactSkeleton`, `ParticipateSkeleton`, `AboutSkeleton` (components, their tests, and their `index.ts` exports): they were used only by the deleted loading files. Update the stale comments in `contact-layout.ts`, `actions.ts`, `constants.ts` and the step page. Result: no references left.

---

## Phase 4: Verification

- [x] T012 Run `npx vitest run features/want-to-sell features/contact features/about features/participate` and the four public route folders plus `app`. Result: green (see the final run in the report: 104 files, 584 tests in the wider run; 9 files, 67 tests for want-to-sell).
- [x] T013 Scan every public route with the shell scan (quickstart §3). Result (before, after):

| Route | Skeletons in shell, before | after | `<h1>` in shell, after |
|---|---|---|---|
| `/contacto` | 15 | 0 | yes |
| `/como-participar` | 10 | 0 | yes |
| `/quienes-somos` | 8 | 0 | yes |
| `/quiero-vender/paso/1` (and `/quiero-vender`) | 10 | 0 | yes |
| `/quiero-vender/paso/2` (cookie `wts_progress=1`) | not measured (redirected to step 1 without the cookie; the placeholder was in the code) | 0; `#wts-active-price` in shell | yes |
| `/quiero-vender/paso/3` (cookies `wts_progress=2`, `wts_person=2`) | not measured (same reason) | 0; `#wts-business-name` and `#wts-name` in shell | yes |
| `/` | 0 | 0 | no `<h1>` (follow-up) |
| `/subastas`, `/subastas-del-dia`, `/vehiculos-seminuevos`, `/vehiculos-siniestrados`, `/subastas-multiples`, `/subastas-sobre-cerrado` | 0 | 0 | no `<h1>` in shell (follow-up) |
| `/subastas/{uid}`, `/subastas-multiples/{uid}`, `/blog`, `/blog/{slug}`, `/preguntas-frecuentes`, `/terminos-y-condiciones`, `/politica-de-privacidad`, `/libro-de-reclamaciones`, `/apoyo-social`, `/registrarse`, `/auth/login`, `/auth/forgot-password`, `/auth/reset-password`, `/en-vivo/{uid}` | 0 | 0 | yes (`<h1>` present) |

Result: no public route other than the four fixed ones had a skeleton in the shell. The routes without an `<h1>` in the shell are listed as a follow-up, not fixed here.

- [x] T014 Browser, JavaScript disabled (Playwright Chrome channel, `javaScriptEnabled: false`): `/contacto`, `/quiero-vender/paso/1`, `/quiero-vender/paso/3` (legal-entity cookies), `/como-participar`, `/quienes-somos`. Result: 0 skeletons, 0 `aria-busy` in each page; `/contacto` heading "¡Contáctanos! Estamos para ayudarte" with 9 fields; step 1 heading and stepper; step 3 with 12 fields including the business section; `/como-participar` and `/quienes-somos` headings present. Screenshots: `nojs-contacto.png`, `nojs-quiero-vender-paso-1.png`, `nojs-quiero-vender-paso-3-legal.png`, `nojs-como-participar.png`, `nojs-quienes-somos.png` in the session scratchpad. The screenshots show the form and the page content.
- [x] T015 Browser, JavaScript enabled: step 1 → step 2 (interest, price, message) → step 3 (name, email) → "Anterior" → reload step 2: message, price and interest restored; "Siguiente" → reload step 3: name and email restored; legal entity draft → reload step 3: business section shown and name restored. Console: no hydration errors. Only an existing warning remains: the LCP image notice for `/images/banner-cta/whatsapp-group.png` (not related to this change).
- [x] T016 `npx tsc --noEmit`: exit 0. `npx eslint` on the touched folders: exit 0.
- [x] T017 Add the dated Change log entries (`**2026-11-25** (043)`) to `specs/003-quienes-somos/spec.md`, `specs/004-como-participar/spec.md`, `specs/005-quiero-vender/spec.md`, `specs/006-contacto/spec.md`.

---

## Dependencies & Execution Order

- T001–T003 first (diagnosis).
- T004–T006 (red) before T007–T011.
- T007 and T008 are independent; T009 depends on both; T010 and T011 are independent of the want-to-sell changes.
- T012–T017 last.

## Follow-ups (not done here)

- Public pages without an `<h1>` in the shell: `/`, `/subastas`, `/subastas-del-dia`, `/vehiculos-seminuevos`, `/vehiculos-siniestrados`, `/subastas-multiples`, `/subastas-sobre-cerrado`. They have content in the shell (no skeleton), but no page heading, which matters for SEO.
- The LCP image notice on the banner CTA (`/images/banner-cta/whatsapp-group.png`) comes from `next/image` without `loading="eager"`; it is a performance note, unrelated to this change.
