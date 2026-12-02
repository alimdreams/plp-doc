---

description: "Task list for 037 Branded Page Not Found"
---

# Tasks: Branded "Page Not Found" Page

**Input**: Design documents from `specs/037-pagina-404/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/not-found-page.md, quickstart.md

**Tests**: REQUIRED by Constitution VII (Strict TDD, ≥ 80% coverage) and spec FR-010. Every test task
comes before the implementation task it covers, and it must fail first (red → green).

**Organization**: By user story. US1 (P1) builds the shared content and the `(public)` boundary. US2
(P2) adds the root boundary for unmatched URLs and reuses US1's content. US3 (P2) adds metadata to
both boundaries.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: parallelizable (different files, no dependency on an incomplete task)
- **[Story]**: US1–US3 from spec.md

These conventions apply to every task:
- `@` aliases across top-level folders (Principle VIII).
- kebab-case files.
- Breakpoint variants only `min-[768px]:`, `min-[992px]:`, `min-[1200px]:`.
- Server Components (no `"use client"` in `features/not-found`).
- Code, comments and test names in English. UI copy in Spanish, exactly as in data-model.md.

**Do NOT touch**:
- `app/(public)/subastas/[uid]/**`, `app/(public)/subastas-sobre-cerrado/[uid]/**`,
  `app/(public)/subastas-multiples/[uid]/**` and `e2e/auction-not-found.spec.ts`. The parallel task
  owns them.
- `app/(admin)/**`, `app/(standalone)/**`, `next.config.ts`, `proxy.ts`.

---

## Phase 1: Setup

**Purpose**: Feature skeleton and tooling

- [X] T001 [P] In `vitest.config.ts`, add `"features/not-found/**/*.{ts,tsx}"`, `"app/not-found.tsx"` and `"app/\\(public\\)/not-found.tsx"` to `coverage.include` (escaped parens, same as the existing `(public)` globs). Add `"features/not-found/index.ts"` and `"features/not-found/**/__tests__/**"` to `coverage.exclude` with a `// 037 T001` comment.
- [X] T002 [P] Set up the production E2E (research R7):
  - Create `playwright.not-found.config.ts`, modeled on `playwright.revalidation.config.ts`:
    - `testDir: "./e2e/not-found"`
    - `PORT = Number(process.env.NOT_FOUND_E2E_PORT ?? 3101)`, `baseURL http://127.0.0.1:${PORT}`
    - `webServer.command: pnpm run build && pnpm exec next start -p ${PORT}`
    - `reuseExistingServer: false`, `timeout: 300_000`, `workers: 1`
    - a doc comment saying it must not run at the same time as the revalidation suite, because both
      build into `.next`
  - Add `"test:e2e:not-found": "playwright test -c playwright.not-found.config.ts"` to `package.json`.
  - Add `"**/not-found/**"` to `testIgnore` in `playwright.config.ts`. That file already has
    uncommitted edits, so add only the array entry.
- [X] T003 [P] Create `features/not-found/constants.ts` with:
  - `NOT_FOUND_COPY = { heading: "¡Ups... 404!", subtitle: "La página que buscas no existe o ya no está disponible.", homeLabel: "Volver al inicio", homeHref: "/" } as const`
  - `NOT_FOUND_ILLUSTRATION = { src: "/images/not-found/not-found-auction.svg", width: 1200, height: 600 } as const`

  Create `features/not-found/index.ts` with the single-entry doc comment (Principle II). It has no
  exports yet.

---

## Phase 2: Foundational (blocking)

**Purpose**: Surface token and a clean, token-aligned asset. US1 and US2 both render on this surface.

- [X] T004 Write `features/not-found/__tests__/illustration-asset.test.ts` (node fs, no DOM). It reads `public/images/not-found/not-found-auction.svg` and `app/globals.css` and asserts:
  - (a) the SVG contains `#2556F0` and `#F5F6F8` (case-insensitive);
  - (b) `--primary` in `globals.css` equals `#2556f0`, and `--surface-subtle` equals `#f5f6f8`
    (case-insensitive);
  - (c) the root `<svg ...>` tag has `aria-hidden="true"` and does **not** have `role="img"`.

  The test MUST fail now: there is no `--surface-subtle` yet, and the asset has `role="img"`.
- [X] T005 In `app/globals.css`, add `--surface-subtle: #f5f6f8;` to `:root` with a comment (`/* 037: 404 page surface; must match the paddle hole fill in public/images/not-found/not-found-auction.svg. */`). Add `--color-surface-subtle: var(--surface-subtle);` to `@theme inline`.
- [X] T006 [P] In `public/images/not-found/not-found-auction.svg`, remove `role="img"` from the root `<svg>` and keep `aria-hidden="true"`. Change no art. T004 must pass now.

**Checkpoint**: `pnpm test -- features/not-found/__tests__/illustration-asset.test.ts` is green.

---

## Phase 3: User Story 1 - Visitor reaches an ended auction (Priority: P1) 🎯 MVP

**Goal**: A `notFound()` from any public page (auction details included) renders the branded content
inside the public layout, with status 404.

**Independent Test**: `/subastas/not-a-uid` and
`/subastas/00000000-0000-4000-8000-000000000000` answer 404 and show the illustration, heading, subtitle and
"Volver al inicio", with no site header or footer (owner 2026-11-24). The link leads to `/`.

### Tests for User Story 1 (write first, must fail)

- [X] T007 [P] [US1] Write `features/not-found/__tests__/not-found-content.test.tsx` (RTL). Render `<NotFoundContent />` and assert:
  - exactly one `heading` with `level: 1` and name `¡Ups... 404!`;
  - the text `La página que buscas no existe o ya no está disponible.`;
  - `link` with name `Volver al inicio` and `href="/"`;
  - an `img` with `alt=""` whose `src` contains `not-found-auction.svg`, and
    `queryByRole("img")` is null (decorative, so not exposed);
  - the root element has the class `bg-surface-subtle`;
  - the order in the DOM is illustration → heading → subtitle → link.

  Import the component from `@features/not-found`.
- [X] T008 [P] [US1] Create `app/(public)/not-found.tsx` (reinstated 2026-11-24: route-level boundary inside the public `<main>`; chrome hidden by CSS). It renders `NotFoundContent` WITHOUT a `<main>` and exports `metadata = notFoundMetadata`. The 2026-11-24 removal was an orchestrator assumption, not an owner decision; the owner's only requirement is no header/footer, which the CSS rule already covers. Tests: `app/(public)/__tests__/not-found.test.tsx`.

### Implementation for User Story 1

- [X] T009 [US1] Create `features/not-found/components/not-found-content.tsx` (Server Component, no props), using `NOT_FOUND_COPY` and `NOT_FOUND_ILLUSTRATION` from `../constants`:
  - **Section**: `<section className="flex flex-1 flex-col items-center bg-surface-subtle px-4 py-12 text-center min-[768px]:py-16 min-[992px]:py-20">`.
  - **Illustration**: `next/image` with `src`/`width`/`height` from the constants, `alt=""`,
    `priority`, `className="h-auto w-full max-w-[760px]"` and
    `sizes="(min-width: 768px) 760px, 100vw"`.
  - **Heading**: `<h1>` with `text-[28px] font-bold leading-tight text-foreground min-[768px]:text-[36px] min-[992px]:text-[44px]`
    and a top margin.
  - **Subtitle**: `<p>` with `text-base text-text-secondary min-[768px]:text-lg`. Do **not** use
    `text-muted-foreground`: it is 4.47 : 1 on this surface and fails AA (research R5).
  - **Link**: `next/link` with `href={NOT_FOUND_COPY.homeHref}`, class
    `mt-8 font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary`.

  T007 must pass.
- [X] T010 [US1] Export `NotFoundContent` from `features/not-found/index.ts`.
- [X] T011 [US1] Reinstated 2026-11-24 together with T008: `app/(public)/not-found.tsx` is the `(public)` boundary (no `<main>`, see plan decision 7).

- [X] T012 [US1] Create `e2e/not-found/not-found.prod.spec.ts` with a shared helper `expectBrandedNotFound(page, response)`:
  - `response.status() === 404`;
  - the URL path is unchanged (no redirect);
  - the `h1` is `¡Ups... 404!`;
  - the subtitle is visible;
  - the `link` named `Volver al inicio` has `href="/"`;
  - `page.locator("header")` and `page.locator("footer")` have count 0 (owner 2026-11-24: no site chrome).

  Add these tests:
  - (a) `/subastas/not-a-uid` → branded 404. Needs no backend.
  - (b) one test per kind (`/subastas`, `/subastas-sobre-cerrado`, `/subastas-multiples`) for
    `/{kind}/00000000-0000-4000-8000-000000000000` → branded 404. If the status is not 404 and is
    ≥ 500, or the response is 200 without the branded `h1`, call
    `test.skip(true, \`backend unreachable or misconfigured: ${kind} answered ${status}\`)`. Any other
    non-404 status fails the test.
  - (c) clicking `Volver al inicio` on (a) lands on `/`.

  Run with `pnpm test:e2e:not-found` (depends on T002).

**Checkpoint**: The MVP is in place. Public `notFound()` shows the branded page with 404.

---

## Phase 4: User Story 2 - Visitor types or follows an unknown address (Priority: P2)

**Goal**: Any URL that matches no route shows the same content, full screen with no site chrome, and
status 404.

**Independent Test**: `/ruta-que-no-existe` answers 404 with the branded content and no header or footer, and
does not scroll horizontally at 320/768/992/1440 px.

### Tests for User Story 2 (write first, must fail)

- [X] T013 [P] [US2] Write `app/__tests__/not-found.test.tsx` (owner 2026-11-24: no site chrome):
  - Render the default export of `app/not-found.tsx`. Assert: one `main` with class `min-h-dvh` that contains the
    `h1` `¡Ups... 404!`; no `header`, no `footer`, no `banner`, no `contentinfo`.
  - No mock of `@/features/layout` is needed, because the file must not import it.
  - No WhatsApp widget or profile gate is rendered.

### Implementation for User Story 2

- [X] T014 [US2] Create `app/not-found.tsx` (Server Component). It returns
  `<main className="flex min-h-dvh flex-col"><NotFoundContent /></main>`, with the import from `@features/not-found`.
  2026-11-24 update: the `<main>` is restored. Unmatched URLs have no layout `<main>`, so this is the only one there (plan decision 7).
  No `SiteHeader`, `SiteFooter`, `WhatsappWidget` or `ProfileRequiredGate`. Add a doc comment: it handles unmatched URLs; `notFound()` from `(public)` pages is handled by `app/(public)/not-found.tsx`. T013 must pass.

- [X] T015 [US2] Extend `e2e/not-found/not-found.prod.spec.ts` (`expectBrandedNotFound` asserts no header or footer):
  - (a) `/ruta-que-no-existe` → `expectBrandedNotFound`.
  - (b) `/ruta-que-no-existe/anidada/profunda` → `expectBrandedNotFound`.
  - (c) For each viewport width `[320, 768, 992, 1440]` (height 900), load `/ruta-que-no-existe` and
    assert `document.documentElement.scrollWidth <= window.innerWidth` (SC-003). Assert that the
    illustration's bounding box width is `<= 760` and `<= viewport width`.
  - (d) Route `**/images/not-found/**` to `abort()`, load `/ruta-que-no-existe`, and assert that the
    `h1`, subtitle and link are still visible (FR-008).

**Checkpoint**: Unknown URLs and public `notFound()` both show the branded page with 404.

---

## Phase 5: User Story 3 - Search engines drop missing pages (Priority: P2)

**Goal**: Every 404 has the title `Página no encontrada | Pasa La Posta` and a `noindex` robots instruction, and no
canonical.

**Independent Test**: Fetch a missing URL. The status is 404, `<title>` is `Página no encontrada | Pasa La Posta`, every
robots meta contains `noindex`, and there is no `link[rel=canonical]`.

### Tests for User Story 3 (write first, must fail)

- [X] T016 [P] [US3] Write `features/not-found/__tests__/metadata.test.ts`. Import `notFoundMetadata` from `@features/not-found` and assert:
  - `title === "Página no encontrada | Pasa La Posta"`;
  - `robots` is `{ index: false, follow: true }`;
  - `alternates`, `openGraph` and `description` are `undefined` ("`alternates` absent; US3: no
    canonical elsewhere").
- [X] T017 [P] [US3] Extend `app/__tests__/not-found.test.tsx`: assert that the module's named export `metadata`
  is the same object as `notFoundMetadata` from `@features/not-found` (`toBe`).

### Implementation for User Story 3

- [X] T018 [US3] Create `features/not-found/metadata.ts`: `export const notFoundMetadata: Metadata = { title: "Página no encontrada | Pasa La Posta", robots: { index: false, follow: true } };`. Use `import type { Metadata } from "next"`. Add a doc comment citing research R3: the not-found metadata export is resolved by `resolve-metadata.js` `collectMetadata`, Next also injects `noindex` on 404s, and there is intentionally no canonical or Open Graph (plan, Complexity Tracking). Export it from `features/not-found/index.ts`. T016 must pass.
- [X] T019 [US3] Add `export const metadata = notFoundMetadata;` (imported from `@features/not-found`) to
  `app/not-found.tsx`. T017 must pass.

- [X] T020 [US3] Extend `e2e/not-found/not-found.prod.spec.ts` with head checks for `/ruta-que-no-existe`, `/subastas/not-a-uid` and the zero-UUID online auction (same skip rule as T012):
  - `await page.title()` is `Página no encontrada | Pasa La Posta`;
  - `meta[name="robots"]` count is ≥ 1, and every `content` contains `noindex`;
  - `link[rel="canonical"]` count is 0.

  Also add one `request.get("/ruta-que-no-existe", { maxRedirects: 0 })` check: the status is 404 and
  the raw HTML contains `<title>Página no encontrada | Pasa La Posta</title>`. This is what a crawler sees, without JS.

**Checkpoint**: All three stories are covered, and every 404 is noindex with the right title.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T021 **[APPROVED by owner 2026-11-24; installed. Passing 2026-11-24 after the `(public)` boundary was reinstated (plan decision 7)]** Add the dev dependency `@axe-core/playwright` (research R7) and add a test to `e2e/not-found/not-found.prod.spec.ts`: `new AxeBuilder({ page }).analyze()` on `/ruta-que-no-existe` and `/subastas/not-a-uid` → `violations` equals `[]` (SC-005). Without approval, add a structural a11y test instead:
  - exactly one `h1`;
  - the illustration `img` has `alt=""`;
  - `getByRole("link", { name: "Volver al inicio" })` resolves;
  - `getByRole("img")` does not match the illustration.
- [X] T022 Run `pnpm test:coverage`. `features/not-found/**` and `app/not-found.tsx` must have ≥ 80% statements, branches, functions and lines. Expect 100%: there are no branches.
- [X] T023 [P] Run `pnpm lint` (zero warnings, including `jsx-a11y`) and `pnpm exec tsc --noEmit`. Fix any import-order or alias issues in the new files only.
- [X] T024 [P] Run the full `pnpm test`. In particular, confirm that `app/__tests__/site-layouts.test.tsx` and `app/__tests__/root-layout.test.tsx` still pass: the new root `not-found.tsx` must not import `profile-required`.
- [X] T025 Run `pnpm test:e2e:not-found` (production build). Run 2026-11-24 after the reinstatement: 20 passed, 0 failed, 0 skipped (the earlier 18/2 run predates the `(public)` boundary). All tests must pass. Backend-dependent cases may skip only with the reason message. Record the outcome (passed/skipped counts and skip reasons) in the PR description, not in a file.
- [ ] T026 (partial: curl and screenshots done; VoiceOver, image-blocked visual and art sign-off still pending) Do the manual checks in `specs/037-pagina-404/quickstart.md` §3:
  - compare with `illustration-draft.png`, and check there is no visible ellipse around the paddle
    hole;
  - check with VoiceOver;
  - check with images blocked;
  - `curl` for the status and head.

  Report any differences from the draft art to the owner (FR-005 sign-off) and do not change the art
  without approval.

---

## Dependencies & Execution Order

- **Setup (T001–T003)**: no dependencies; all [P].
- **Foundational (T004 → T005, T006)**: T004 first (red). T005 and T006 can run in parallel. Blocks
  US1 and US2 (surface token).
- **US1 (T007, T008 → T009 → T010 → T011 → T012)**: depends on Foundational. T012 also depends on T002.
- **US2 (T013 → T014 → T015)**: depends on US1 T009–T010 (`NotFoundContent`). T008 and T011 are reinstated (2026-11-24). T015 extends the spec
  file from T012, so it runs after T012.
- **US3 (T016, T017 → T018 → T019 → T020)**: T017 and T019 depend on `app/not-found.tsx` (T014).
  T020 extends the E2E file after T015.
- **Polish (T021–T026)**: after US3. T023 and T024 can run in parallel.
- **External dependency**: the auction scenarios in T012 and T020 require the parallel task's
  `notFound()` calls in the three auction pages. If that task has not landed yet, those E2E cases fail
  with a non-404 status. Wait for it; do not edit those pages.

### Story completion order

US1 (MVP) → US2 → US3. US2 and US3 cannot run fully in parallel: they share the route files and the
E2E spec file.

## Parallel Examples

```text
# Setup
T001 vitest.config.ts  |  T002 playwright.not-found.config.ts + package.json + playwright.config.ts  |  T003 features/not-found/constants.ts + index.ts

# Foundational (after T004 is red)
T005 app/globals.css  |  T006 public/images/not-found/not-found-auction.svg

# US1 tests
T007 features/not-found/__tests__/not-found-content.test.tsx  |  T008 `app/(public)/not-found.tsx` (reinstated 2026-11-24)

# US3 tests
T016 features/not-found/__tests__/metadata.test.ts  |  T017 root route-file metadata assertion

# Polish
T023 lint + tsc  |  T024 full vitest
```

## Implementation Strategy

1. **MVP**: Setup, Foundational and US1. Public `notFound()` (auction details) shows the branded 404.
   This is the most frequent case (spec US1).
2. **Increment 2**: US2. Unknown URLs get the same page, full screen, with no site chrome.
3. **Increment 3**: US3. Title, `noindex` and no canonical, checked in the rendered HTML.
4. **Polish**: coverage, lint, full suites, production E2E, manual art sign-off. Axe runs only if the
   owner approves the dependency.

Total: 26 tasks. Setup 3, Foundational 3, US1 6, US2 3, US3 5, Polish 6.
