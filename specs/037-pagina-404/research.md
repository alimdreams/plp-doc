# Research: Branded "Page Not Found" Page

**Feature**: `037-pagina-404` | **Date**: 2026-11-24 | **Spec**: [spec.md](./spec.md)

All sources are local and pinned to the installed framework (`next@16.3.6`). Doc paths are relative to
`node_modules/next/dist/docs/01-app/03-api-reference/`.

---

## R1 — Which file convention serves the page

> **Superseded by owner decision 2026-11-24**: the page has no site header, menu or footer. Only `app/not-found.tsx`
> exists; `app/(public)/not-found.tsx` was dropped. `notFound()` from `(public)` pages climbs to the root
> boundary, which sits above the `(public)` layout, so the layout is not rendered. The production E2E asserts this.
> The table and reasoning below describe the earlier two-boundary design and are kept for history.

**Decision**: Two `not-found.tsx` files that share one feature component:

| File | Catches | Layout around it | Renders |
|---|---|---|---|
| `app/not-found.tsx` | Every URL that matches no route, plus any `notFound()` with no closer boundary (today: `(standalone)` pages) | Root layout only (`<html>`, `<body>`, providers, GTM) | `SiteHeader` + `<main className="flex-1">` + `NotFoundContent` + `SiteFooter` |
| `app/(public)/not-found.tsx` | `notFound()` thrown by any page in the `(public)` group (auction details, blog post, want-to-sell step) | Public layout (header, profile gate, `<main>`, footer, WhatsApp) | `NotFoundContent` only |

**Rationale**:
- `03-file-conventions/not-found.md` ("Reference > Props", "Good to know"): "the root `app/not-found.js`
  ... handle[s] any unmatched URLs for your whole application." The root boundary renders inside the
  root layout only, and this project's root layout has no chrome (`app/layout.tsx` doc comment). So
  the root file must mount `SiteHeader`/`SiteFooter` itself to meet FR-003.
- `04-functions/not-found.md` ("Calling `notFound()` after streaming has started"): "the exception
  propagates to the nearest `not-found` boundary ... Without one, the nearest parent `not-found`
  boundary renders." A `not-found.tsx` in the `(public)` segment is the nearest boundary for every
  public page. It renders inside the public layout, so the header and footer stay mounted on
  client-side navigation, and there is no duplicate chrome.
- Shared markup lives once in `features/not-found` (`NotFoundContent` + `notFoundMetadata`). Each app
  file is a thin route file (Principle II).

**Alternatives considered**:
- *Root file only*: it works, because a `notFound()` from `(public)` would climb to the root boundary,
  which replaces the public layout. Rejected because a client-side navigation to a missing auction
  would unmount and remount the whole public layout, and public 404s would lose the WhatsApp widget
  that every other public page has.
- *`global-not-found.js`* (experimental, `experimental.globalNotFound`): the docs say it is for apps
  with **multiple root layouts** or a dynamic top-level segment, and that it "bypasses your app's
  normal rendering", so it would need its own `<html>`, `<body>`, `globals.css`, font, providers and
  GTM. This app has one root layout, so the reasons given in the docs do not apply. Rejected: it is
  experimental, it duplicates the document shell, and GTM would not load on 404 pages.
- *Catch-all `app/(public)/[...missing]/page.tsx` that calls `notFound()`*: this would route unknown
  URLs through the public layout. Rejected: it makes every unknown URL a dynamic render, it also
  catches unknown `/admin/**` paths (out of scope), and it is a workaround for something the root
  file already does.

## R2 — HTTP status 404 (FR-002)

**Decision**: Rely on Next's built-in status. No proxy rewrite, no custom response.

**Rationale**:
- `03-file-conventions/not-found.md`: "Next.js will return a `200` HTTP status code for streamed
  responses, and `404` for non-streamed responses."
- `03-file-conventions/loading.md` § Status Codes: once streaming has started, "the status code of the
  response cannot be updated", and the fix is to decide before any Suspense boundary or suspending
  `await`.
- Unmatched URLs are resolved at routing time, so the root boundary always answers 404.
- The auction detail routes call `notFound()` at the top of the page component, before any Suspense
  boundary. They have no `loading.tsx` (verified: `app/(public)/subastas*/[uid]/` contains only
  `page.tsx`, `error.tsx` and `__tests__`). So these responses are not streamed, and they answer 404.
  That work belongs to the parallel task. This feature only **verifies** it end to end (R7).
- Root layout's `<Suspense>` wraps only `GtmPageView` (production with a GTM id). It does not suspend
  the page, so the shell is not flushed before `notFound()` runs. The production E2E (R7) is the guard
  for this.

**Risk recorded**: if a later change adds a `loading.tsx` or an outer `<Suspense>` to an auction
detail, those 404s become soft (200 + `noindex`). The production E2E catches it.

## R3 — Metadata on a `not-found.tsx` (FR-007, US3)

**Decision**: Each `not-found.tsx` exports `metadata` (a static object), re-using one constant from the
feature:

```ts
{ title: "Página no encontrada | Pasa La Posta", robots: { index: false, follow: true } }
```

There is no `alternates.canonical` and no `openGraph`.

**Rationale**:
- The docs mention a `metadata` export only for `global-not-found.js`
  (`03-file-conventions/not-found.md` § Metadata), and `04-functions/generate-metadata.md` says
  "Metadata can be added to `layout.js` and `page.js` files". The installed source still resolves
  the error-convention module's metadata: in `node_modules/next/dist/lib/metadata/resolve-metadata.js:415-444`,
  `collectMetadata` loads `getComponentTypeModule(tree, errorConvention)` and stores its
  `metadata`/`generateMetadata` as `errorMetadataItem`. Because the docs don't promise this, the
  production E2E asserts the rendered `<title>` and robots meta (R7). If the export were ever
  ignored, the test would fail rather than pass silently.
- `04-functions/not-found.md` and `03-file-conventions/not-found.md` § Metadata: Next automatically
  injects `<meta name="robots" content="noindex" />` on 404 responses. The explicit `robots` keeps
  `follow` documented (FR-007: "links may be followed") and still works if Next stops injecting the
  tag. Two robots tags may appear. Both say `noindex`, so that is harmless, and the E2E asserts
  "every robots meta contains `noindex`".
- No canonical: a canonical on a 404 would point a missing URL at another address, which is what
  US3 forbids ("no canonical address pointing elsewhere"). This is a justified deviation from
  Principle IX's minimum field set (see plan, Complexity Tracking).

**Alternatives considered**: `generateMetadata` is not needed because nothing is dynamic. A title
template from the root layout is not used either, because the root has a plain `title` string and no
template.

## R4 — Illustration delivery: `next/image` of the static SVG vs inline SVG component

**Decision**: Render the existing file `public/images/not-found/not-found-auction.svg` with
`next/image` (`src="/images/not-found/not-found-auction.svg"`, `width={1200}`, `height={600}`,
`alt=""`, `priority`, responsive classes `h-auto w-full max-w-[760px]`).

**Rationale**:
- **Accessibility (FR-006)**: `alt=""` makes the `<img>` decorative (presentation role), so assistive
  technology does not announce it. The attributes inside the SVG are ignored when the SVG is used as
  an image.
- **Graceful failure (FR-008)**: if the image is blocked or fails to load, the browser drops it and the
  heading, subtitle and link still render. Nothing in the text depends on the image.
- **Caching and weight**: the 2.5 KB asset is fetched once and cached by the browser. It is not
  repeated in every 404 HTML response, and bots hitting many missing URLs never download it.
- **Project convention**: header, footer and auth logos already use `next/image` with string `src`
  paths under `/images/...` (`features/layout/components/site-header.tsx:50`). For SVG, `next/image`
  skips optimization on its own (`02-components/image.md` § `dangerouslyAllowSVG`: "This happens
  automatically when `src` ends with `.svg`"), so the `images` config does not change.
- **Swappable art**: the owner may still adjust the art (FR-005). With a static file, that is an
  asset swap and needs no code change.

**Trade-off accepted (color tokens)**: an `<img>` cannot read CSS variables, so `#2556F0` (= `--primary`)
and `#F5F6F8` (the page surface, also the fill of the paddle's hole) are hard-coded in the file. A unit
test checks that the asset still contains both values and that they match the tokens in
`app/globals.css`. If the brand color or surface changes, that test fails.

**Alternatives considered**:
- *Inline SVG React component* with `fill="var(--primary)"` and `aria-hidden`: the colors would follow
  the tokens live. Rejected because it adds about 2.5 KB of markup to every 404 response, art changes
  would need code changes, and the drift test above covers the color risk at much lower cost.
- *Static import* (`import art from "@/public/...svg"`) for a hashed, immutable URL: this goes against
  the repo convention (string paths), and the caching gain is small for a 2.5 KB file.

**Asset clean-up (implementation)**: the draft root `<svg>` has both `role="img"` and `aria-hidden="true"`,
which contradict each other. Remove `role="img"`. The "CERRADA" label uses
`font-family="Rubik, Arial, sans-serif"`. Inside `<img>` the web font is not available, so it renders
in Arial. That is acceptable for the draft. Converting the text to paths is an owner art decision
(open question).

## R5 — Layout, tokens and contrast (FR-004, FR-006, SC-003)

**Decision**:
- Add one token to `app/globals.css`: `--surface-subtle: #f5f6f8;` plus `--color-surface-subtle` in
  `@theme inline`. Use `bg-surface-subtle` for the content area. `--neutral` (`#f6f7f9`) is close but
  not exact, and the SVG's paddle hole is painted `#F5F6F8`, so any mismatch would show as a visible
  ellipse.
- Heading: `text-foreground` (`#23252e`), bold. Subtitle: `text-text-secondary` (`#545c75`). Link:
  `text-primary` (`#2556f0`).
- Breakpoints use only the project convention: `min-[768px]:`, `min-[992px]:`, `min-[1200px]:`.
- Container: `flex flex-col items-center text-center px-4 py-12 min-[768px]:py-16 min-[992px]:py-20`.
  Illustration `w-full max-w-[760px] h-auto`. Heading roughly `text-[28px] min-[768px]:text-[36px] min-[992px]:text-[44px]`.
  Subtitle `text-base min-[768px]:text-lg`. Link with extra top spacing (`mt-8`) and
  `underline-offset-4 hover:underline focus-visible:` ring.

**Contrast check** (WCAG relative luminance against `#F5F6F8`, L≈0.921):

| Use | Color | Ratio | AA normal text (4.5) |
|---|---|---|---|
| Heading | `#23252e` (`--foreground`) | ≈ 14 : 1 | pass |
| Subtitle | `#545c75` (`--text-secondary`) | ≈ 6.1 : 1 | pass |
| Link | `#2556f0` (`--primary`) | ≈ 5.3 : 1 | pass |
| *Rejected* subtitle | `#6b7280` (`--muted-foreground`) | ≈ 4.47 : 1 | **fail** |

`--muted-foreground` looks like the natural "grey subtitle", but it fails AA on this surface, so the
plan uses `--text-secondary` instead.

## R6 — Server vs client

**Decision**: `NotFoundContent` and both `not-found.tsx` files are Server Components. No hooks, no
`usePathname`. `SiteHeader` is already a client component imported from `@/features/layout`. That
import is a client boundary from a Server Component and is allowed (Principle III). `next/link` is used
for "Volver al inicio" (`href="/"`).

## R7 — End-to-end verification in production mode (FR-010, SC-001)

**Decision**: Add a new opt-in Playwright config, `playwright.not-found.config.ts`, modeled on
`playwright.revalidation.config.ts`:
- `testDir: "./e2e/not-found"`, `webServer: pnpm run build && pnpm exec next start -p ${PORT}`, with
  `PORT` taken from `NOT_FOUND_E2E_PORT` (default `3101`) and `reuseExistingServer: false`.
- Add the script `"test:e2e:not-found": "playwright test -c playwright.not-found.config.ts"`.
- Add `"**/not-found/**"` to `testIgnore` in `playwright.config.ts` so the dev suite does not pick it
  up.

Spec `e2e/not-found/not-found.prod.spec.ts`:
1. `/ruta-que-no-existe` → status 404, `h1` "¡Ups... 404!", header and footer visible, link "Volver al
   inicio" → `/`. No backend needed.
2. `/subastas/not-a-uid` (malformed uid) → 404 and the branded page. No backend needed.
3. `/subastas/00000000-0000-4000-8000-000000000000`, `/subastas-sobre-cerrado/<same>` and
   `/subastas-multiples/<same>` → 404 and the branded page. **Skip gracefully**: if the response is
   not 404 and the status is ≥ 500, or the existing detail error screen is shown, call `test.skip(true,
   "backend unreachable: ...")`. Any other non-404 status fails the test.
4. Head checks on (1) and (3): `<title>` is "Página no encontrada | Pasa La Posta", every `meta[name="robots"]`
   contains `noindex` (at least one exists), and there is no `link[rel="canonical"]`.
5. Structural a11y checks: exactly one `h1`, the illustration `img` has `alt=""`, and the link has an
   accessible name. At 320 px viewport, `document.documentElement.scrollWidth <= 320` (SC-003). The
   768, 992 and 1440 widths are checked the same way.

**Accessibility scanner**: `@axe-core/playwright` is **not** a dependency (`package.json`). `axe-core`
appears in `pnpm-lock.yaml` only as a transitive dependency of `eslint-plugin-jsx-a11y`. Adding the
package is an **owner decision** (SC-005). Until it is approved, SC-005 is covered by the structural
checks above, by `eslint-plugin-jsx-a11y` at lint time, and by the contrast table in R5. If it is
approved, the spec gains `new AxeBuilder({ page }).analyze()` → `violations` equals `[]` (task T021,
gated).

**Relationship to the parallel task**: `e2e/auction-not-found.spec.ts` (dev suite, untracked, owned by
the parallel task) asserts that the malformed uid answers 404. This feature does not edit it. The new
production spec adds the branded-page assertions.

## R8 — Coverage and tests

**Decision**: Vitest + RTL, written before the code (Strict TDD):
- `features/not-found/__tests__/not-found-content.test.tsx`: heading level 1 and text, subtitle text,
  link name and `href="/"`, decorative image (`alt=""`, src), surface class present.
- `features/not-found/__tests__/metadata.test.ts`: title, `robots.index === false`,
  `robots.follow === true`, no `alternates`, no `openGraph`.
- `features/not-found/__tests__/illustration-asset.test.ts`: the SVG file contains `#2556F0` and
  `#F5F6F8` (case-insensitive), these equal `--primary` and `--surface-subtle` in `app/globals.css`,
  and the root `<svg>` has no `role="img"`.
- `app/__tests__/not-found.test.tsx`: root file renders header, content and footer in that order, with
  `@/features/layout` mocked as in `site-layouts.test.tsx`. Its `metadata` equals `notFoundMetadata`.
  It does not mount `ProfileRequiredGate`.
- `app/(public)/__tests__/not-found.test.tsx`: renders content only (no header or footer). Its
  `metadata` equals `notFoundMetadata`.

Coverage `include` in `vitest.config.ts` gains `features/not-found/**/*.{ts,tsx}`, `app/not-found.tsx`
and `app/\\(public\\)/not-found.tsx` (escaped parens, as the existing comment explains).
`features/not-found/index.ts` and `features/not-found/**/__tests__/**` go in `exclude`.

## R9 — Out-of-scope side effects (recorded, not changed)

- `(standalone)` pages that call `notFound()` (`en-vivo/[uid]`, `sala-subasta-multiple/[slug]`,
  `admin/recargar-saldo/{gracias,error}/[id]`) have no own boundary. Today they get Next's default
  404. After this feature they climb to `app/not-found.tsx` and show the branded page with header and
  footer. The spec scopes these areas out, and this plan adds no `(standalone)/not-found.tsx`. The
  owner should confirm the side effect is acceptable (open question).
- `/admin/**` unknown paths: `proxy.ts` runs first for `/admin/:path*`. Authenticated unknown admin
  paths reach the root boundary, so the same side effect applies.
- Redirect rules in `next.config.ts` (`/subastas/:uid/:rest+` → list, etc.) run before routing and are
  unchanged.
