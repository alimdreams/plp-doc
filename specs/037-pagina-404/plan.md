# Implementation Plan: Branded "Page Not Found" Page

**Branch**: `037-pagina-404` (spec folder only; work stays on the current branch) | **Date**: 2026-11-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/037-pagina-404/spec.md`

## Summary

Add a branded 404 page at two boundaries with one shared content component: `app/not-found.tsx` for unmatched
URLs (renders the page's one `<main>`), and `app/(public)/not-found.tsx` for `notFound()` thrown inside the
`(public)` group (renders no `<main>`, since it sits in the layout's `<main>`). Owner decision (2026-11-24):
the page has no site header, menu or footer; it is a
full-screen centered page with only the illustration, heading, subtitle and home link.

Both files render the same Server Component, `NotFoundContent`, and export the same metadata (`title:
"Página no encontrada | Pasa La Posta"`, `robots: { index: false, follow: true }`, no canonical). Both come from a new
`features/not-found/` folder with a single `index.ts`. The illustration is the existing static SVG,
rendered with `next/image` and `alt=""` (decorative). The 404 status comes from Next itself: unmatched
routes and the non-streamed `notFound()` calls in the auction pages answer 404 (research R2). A
production-mode Playwright suite proves the status and the branded page for an unknown URL, a malformed
uid and a missing auction of each kind.

## Technical Context

**Language/Version**: TypeScript 5 (`strict`), React 19

**Primary Dependencies**: Next.js 16.3.6 (App Router, `output: "standalone"`, no `cacheComponents`),
Tailwind CSS v4 (`@theme inline` tokens in `app/globals.css`), `next/image`, `next/link`. No new
runtime dependencies. `@axe-core/playwright` is an owner decision (research R7).

**Storage**: N/A. Static copy and a static asset in `public/images/not-found/`.

**Testing**: Vitest + React Testing Library (component, metadata, asset drift, route files).
Playwright with a new opt-in production config (`next build && next start`) for status and head
checks (research R7).

**Target Platform**: Node.js standalone server (single container), modern browsers, 320–1440 px.

**Project Type**: Web application (Next.js App Router, feature folders).

**Performance Goals**: The 404 HTML carries no inline art. The illustration (2.5 KB) is cached by the
browser. No data fetching on the page.

**Constraints**: Status 404, never 200 or a redirect (FR-002). WCAG AA contrast on `#F5F6F8`
(research R5). No horizontal scroll at 320 px. Zero ESLint warnings. `@` aliases. ≥ 80% coverage for
`features/not-found` and the two route files.

**Scale/Scope**: 1 feature folder (4 source files), 2 route files, 1 CSS token, 1 asset tweak, 1
Playwright config + 1 spec, plus config lines in `vitest.config.ts`, `playwright.config.ts` and
`package.json`.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Evidence |
|---|---|---|
| I. Fixed stack | PASS | Tailwind, `next/image`, `next/link` only. No new libraries; axe is gated behind an owner decision. |
| II. Feature structure, single entry | PASS | `features/not-found/index.ts` is the only import surface. The route files only compose (`@features/not-found`, `@/features/layout`). Files are kebab-case and components PascalCase. |
| III. Server Components by default | PASS | `NotFoundContent` and `app/not-found.tsx` are Server Components. The only client code is the existing `SiteHeader`. |
| IV. Explicit data states, typed HTTP | N/A | No remote data. Upstream "not found" vs "error" classification stays in the auction pages (parallel task). FR-009 is preserved because this feature does not touch `error.tsx`. |
| V. Auth in httpOnly cookies | N/A | No auth surface. `proxy.ts` is unchanged. |
| VI. Next.js 16 mechanics | PASS | Uses the documented `not-found.js` conventions. Rejects experimental `global-not-found` (research R1). No `params` (not-found takes no props). No `"use cache"`. |
| VII. TDD, ≥ 80% coverage, Playwright | PASS | Tests are written first for content, metadata, asset and route files (research R8). The production E2E covers the full flow. Coverage globs are added. |
| VIII. `@` aliases, zero warnings | PASS | Cross-folder imports use aliases; `pnpm lint` must have zero warnings. |
| IX. Public SEO | PASS with justified deviation | `title` and `robots: noindex, follow` are set. `alternates.canonical`, `openGraph` and `description` are **omitted on purpose**: a 404 is not an indexable public route, and a canonical would point a missing URL elsewhere (spec US3). See Complexity Tracking. |

**Post-design re-check (after Phase 1)**: unchanged. All gates pass, and there is one justified
deviation (IX).

## Project Structure

### Documentation (this feature)

```text
specs/037-pagina-404/
├── spec.md
├── illustration-draft.png
├── checklists/requirements.md
├── plan.md              # this file
├── research.md          # Phase 0
├── data-model.md        # Phase 1 (static content model)
├── contracts/
│   └── not-found-page.md   # HTTP + UI + head contract
├── quickstart.md        # Phase 1 validation guide
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
features/not-found/
├── index.ts                         # single entry: NotFoundContent, notFoundMetadata
├── constants.ts                     # copy strings, home href, illustration src/width/height
├── metadata.ts                      # notFoundMetadata: Metadata
├── components/
│   └── not-found-content.tsx        # Server Component: illustration, h1, subtitle, link
└── __tests__/
    ├── not-found-content.test.tsx
    ├── metadata.test.ts
    └── illustration-asset.test.ts

app/
├── not-found.tsx                    # NEW: unmatched URLs; main + content, no site chrome (decisions 1, 7)
├── __tests__/not-found.test.tsx     # NEW
├── globals.css                      # EDIT: --surface-subtle token + @theme mapping
└── (public)/
    ├── not-found.tsx                # NEW: notFound() from public pages; content, no main (decision 7)
    └── __tests__/not-found.test.tsx # NEW

public/images/not-found/not-found-auction.svg   # EDIT: drop role="img" (keep art)

e2e/not-found/not-found.prod.spec.ts            # NEW: production-mode status/head/branding checks
playwright.not-found.config.ts                  # NEW: build + start on port 3101
playwright.config.ts                            # EDIT: testIgnore "**/not-found/**"
vitest.config.ts                                # EDIT: coverage include/exclude
package.json                                    # EDIT: "test:e2e:not-found" script
```

**Not touched**: `app/(public)/subastas*/[uid]/**` (parallel task owns the `notFound()` calls),
`e2e/auction-not-found.spec.ts` (parallel task), `app/(admin)/**`, `app/(standalone)/**`,
`next.config.ts`, `proxy.ts`.

**Structure Decision**: a new feature folder `features/not-found/`, following the convention of the
other content features (for example `features/social-support`). The route files stay thin: the root one
composes the layout feature and the not-found feature, and the public one only renders the content.

## Key Design Decisions (details in research.md)

1. **Two boundaries, one content** (R1): root for unmatched URLs, `(public)` for `notFound()`.
   `global-not-found` and a catch-all route are rejected.
2. **Status 404 is framework-native** (R2): the 404 holds only while the response is not streamed. The
   production E2E guards this for the auction routes.
3. **Metadata exported from `not-found.tsx`** (R3): supported by the installed resolver
   (`resolve-metadata.js:415-444`) but documented only for `global-not-found`. The E2E asserts the
   rendered head so the behavior is verified, not assumed.
4. **`next/image` of the static SVG, `alt=""`** (R4): decorative, cacheable, art swappable without code
   changes. A drift test ties its colors to the CSS tokens.
5. **New `--surface-subtle: #f5f6f8` token; subtitle uses `--text-secondary`** (R5):
   `--muted-foreground` fails AA on this surface (4.47 : 1).
6. **No site chrome** (owner decision 2026-11-24, FR-003): no header, footer, profile gate or WhatsApp
   widget. Next renders a route-level `notFound()` inside the `(public)` layout (the layout is not
   replaced), so the CSS approach (approved by the owner, 2026-11-24): `app/(public)/layout.tsx` wraps each
   chrome element in `<div data-site-chrome className="contents">` (no box, layout unchanged), and
   `NotFoundContent` carries `data-not-found`. `app/globals.css` hides
   `body:has([data-not-found]) [data-site-chrome]` with `display: none !important`.
7. **Landmarks: one `<main>` per 404 page** (reinstated 2026-11-24; supersedes the earlier div-only
   decision). `app/not-found.tsx` renders `<main>`: unmatched URLs have no layout `<main>`, so it is the
   only one. `app/(public)/not-found.tsx` renders no `<main>`: it sits inside the `(public)` layout's
   `<main>`, and a second one would nest (axe `landmark-no-duplicate-main`, `landmark-main-is-top-level`).
   This clears axe `landmark-one-main` and `region` on `/ruta-que-no-existe` (tasks.md T021, passing).

## Risks

| Risk | Mitigation |
|---|---|
| A future `loading.tsx` or Suspense in an auction detail turns 404 into a soft 200 | The production E2E asserts status 404 per auction kind |
| Next stops honoring `metadata` exported from `not-found.tsx` | The E2E asserts `<title>`. Next's auto-injected `noindex` remains as a fallback for robots |
| Brand color or surface changes and the SVG drifts | The asset drift unit test fails |
| `(standalone)` 404s now show the public chrome | Recorded in research R9. Owner confirmation requested |
| Prod E2E and revalidation E2E both build into `.next` | Run them sequentially. The config documents this |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Principle IX: no `alternates.canonical`, `openGraph`, or `description` on the 404 metadata | The page is `noindex` by requirement (FR-007), and the spec forbids a canonical pointing elsewhere (US3) | A self-canonical is impossible (the URL does not exist), and a canonical to `/` turns the 404 into a signal that the URL duplicates the home page. Open Graph on a noindex error page has no consumer |
