---

description: "Task list for 012-blog"
---

# Tasks: "Blog" (list and article pages)

**Input**: Design documents in `specs/012-blog/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md,
contracts/blog-pages.md, contracts/home-companies-api.md, quickstart.md

**Tests**: MANDATORY (Principle VII, Strict TDD). In every block the tests
are written first and must FAIL for the right reason before implementing; a
test that passes at once is proven by a temporary mutation.

**Inherited conventions**:
- Parity is measured against production.
- The browser never calls `api.pasalaposta.com`; the logos are fetched on
  the server (`httpClient`).
- Route as in production (`/blog`, `?categoria=`); identifiers and the
  feature folder in English (`features/blog`).
- Arbitrary variants `min-[768|992|1200px]:` only, never
  `sm:`/`md:`/`lg:`/`xl:`.
- In tests importing `server-only` code: `vi.mock("server-only", () => ({}))`.
- Next 16 has breaking changes: before writing pages, metadata, images,
  links or the sitemap, read the guides listed in `plan.md` (Technical
  Context).
- No `loading.tsx` on the routes (lesson of `007`); `proxy.ts` untouched.
- Features never import each other; `shared/`/`core/` never import
  `features/`.
- Port 3000 is the user's dev server: builds run on 3100 and only that
  process is stopped. `git checkout -- test-results` if Playwright rewrites
  it. No scripts in the repo root; nothing is committed or staged.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: parallelizable (different files, no pending dependency).
- **[Story]**: US1–US4 from `spec.md`.

---

## Phase 1: Setup

- [x] T001 [P] In `vitest.config.ts`, add `"features/blog/**/*.{ts,tsx}"` to `coverage.include` and `"features/blog/index.ts"` to `coverage.exclude`.
- [x] T002 [P] Copy the 62 images referenced by Angular's `NEWS_DATA` (`Blog1.webp`…`Blog58.webp`, `Blog1PLP.webp`, `subastando-y-ayudando-2.jpeg`, `subasta-remates-mobile.jpg`, `8-cosas-que-debo-tener-en-cuenta-para-comprar-un-vehiculo-760x530.jpg`) from Angular's `src/assets/images/blog/` to `public/images/blog/` unchanged (byte-identical; unreferenced files are not copied).

---

## Phase 2: Foundational (blocking)

**Purpose**: the static content, its queries and the card shared by the list
and the article.

**⚠️ CRITICAL**: no story starts before this phase ends.

- [x] T003 [P] Create `features/blog/types.ts` (`BlogCategory`, `BlogPost`, `BlogPostBlock` = `{type:"text";html}|{type:"title";title}|{type:"divider"}`, `BlogPostSummary`, `PostNeighbors`, `PartnerLogo`) and `features/blog/constants.ts` (`BLOG_PATH="/blog"`, `CATEGORY_PARAM="categoria"`, `BLOG_PAGE_SIZE=9`, `LATEST_POSTS_COUNT=6`, `BLOG_TITLE`, `BLOG_INTRO`, `LATEST_POSTS_TITLE="Las últimas noticias de la semana"`, `NO_RESULTS_TEXT="No hay resultados"`, `LOAD_MORE_TEXT="Ver más contenido"`, `CATEGORY_LABEL="Categoría"`, `PARTNER_LOGOS_TAG="blog-partner-logos"`, `PARTNER_LOGOS_REVALIDATE_SECONDS=3600`, `PARTNER_LOGOS_TITLE`, `PARTNER_LOGOS_TEXT`) per data-model.md.
- [x] T004 [P] Test `features/blog/__tests__/data.test.ts`: `BLOG_CATEGORIES` equals `[{slug:"subastas",name:"Subastas"},{slug:"video",name:"Video"}]`; `BLOG_POSTS` has 62 posts; slugs unique and kebab-case; first slug `el-costo-oculto-de-un-auto-usado-mantenimiento-vs-depreciacion`, last `8-cosas-que-debo-tener-en-cuenta-para-comprar-un-vehiculo`; 58 posts with `["subastas"]` and ids 59–62 (`que-debes-tener-…`, `subastando-y-ayudando`, `diferencia-subasta-remate`, `8-cosas-…`) with `categorySlugs: []` and `publishedAt: null`; article 28 (`deducible-del-seguro-…`) also `publishedAt: null`; every other `publishedAt` matches `^\d{4}-\d{2}-\d{2}$` (first `2024-09-15`); titles and excerpts non-empty and trimmed; every `image` starts with `/images/blog/` and exists under `public/images/blog/`; `subastando-y-ayudando` has 0 blocks; `8-cosas-…` has 18 blocks starting `text`, `divider`, `title`; no block type other than text/title/divider. Must fail.
- [x] T005 Generate `features/blog/data.ts` from Angular's `data.ts` with a scratchpad script (research R1: date → ISO, categories → slugs, `[CATEGORIES]` → `[]`, excerpt trimmed, image path rewritten, `url` dropped, `block_text|block_title|block_divider` → `text|title|divider`), then format with Prettier. Depends on T003, T004.
- [x] T006 [P] Test `features/blog/__tests__/posts.test.ts` for `features/blog/lib/posts.ts`: `postPath(slug)`; `toPostSummary` (date `15/09/2024` via `formatPublicationDate`, `null` without date; `category` = first known category or `null`); `filterPostsByCategory` (`null` → all 62, `"subastas"` → 58, `"video"`/`"foo"`/`"SUBASTAS"` → 0); `getPostBySlug` (found / `undefined`); `getFeaturedPost` = first; `getPostNeighbors` (first: previous `null`; last: next `null`; middle both; unknown slug → both `null`); `getLatestPosts()` = ids 62→57 slugs; `getCategory(slug)`. Must fail.
- [x] T007 Implement `features/blog/lib/posts.ts`. Depends on T005, T006.
- [x] T008 [P] Test `features/blog/__tests__/post-card.test.tsx`: `PostCard` renders an `article` with the image inside a link to `/blog/{slug}` that is `aria-hidden` and `tabIndex=-1`, the badge "Subastas" (none when `category` is `null`, but the header row keeps production's 4px with `min-h-1`), `<time>` with the date (none when `null`), an `h2` with the title (`title` attribute, `line-clamp-2`), the lead (`line-clamp-4`), and a "Leer más" link to the article whose accessible name includes the title; `headingLevel="h3"` renders an `h3`; `imageLoading="eager"` sets eager + high fetch priority. Also `CategoryBadge` (span, or link to `/blog?categoria={slug}` when `href`) and the arrow icons are `aria-hidden`. Must fail.
- [x] T009 Implement `features/blog/components/{icons,category-badge,post-card}.tsx` with the measured classes (research R8: image `aspect-[1.75] rounded-2xl`, content `pt-4`, header `mb-3 gap-4 min-h-1`, badge `px-1.5 py-0.5 text-xs leading-[1.33] rounded bg-accent`, title `text-lg leading-[1.33]`, lead `text-sm leading-[1.42] text-justify text-text-secondary`, "Leer más" `p-1 border border-transparent gap-2 font-medium text-primary`). Depends on T007, T008.

**Checkpoint**: `npx vitest run features/blog` green.

---

## Phase 3: User Story 1 - Browse the blog (Priority: P1) 🎯 MVP

**Goal**: `/blog` with intro, featured article, grid of 9 + "Ver más
contenido", community banner and logo strip.

**Independent Test**: open `/blog`, press "Ver más contenido" until it
disappears (62 cards).

- [x] T010 [P] [US1] Test `features/blog/__tests__/client.test.ts` (mocks `server-only`, `@core/http-client`; contracts/home-companies-api.md): calls `get("/home/1/", { next: { revalidate: 3600, tags: ["blog-partner-logos"] } })`; success keeps order and trims; drops blank/non-string logos; `empty` when none valid; `error` on HTTP failure (message propagated), non-object body, missing `companies`, non-array `logos`. Must fail.
- [x] T011 [US1] Implement `features/blog/client.ts#fetchPartnerLogos(): Promise<SectionState<PartnerLogo[]>>` (server-only, never throws). Depends on T010.
- [x] T012 [P] [US1] Test `features/blog/__tests__/marquee.test.ts` for `lib/marquee.ts#getMarqueePlan(count)`: 1 → repeat 12, `animate-marquee-half-24`; 2–3 → 6, same; 4–6 → 3, `animate-marquee-third-18`; ≥7 → 2, `animate-marquee-half-36`; 0 → repeat 0. Then test `features/blog/__tests__/partner-logos.test.tsx`: section named "Empresas que confían en nosotros", `h2` title and text, logos repeated per plan with `alt=""`, animation class and `motion-reduce:animate-none`. Must fail.
- [x] T013 [US1] Implement `features/blog/lib/marquee.ts`, `features/blog/components/partner-logos.tsx` (R6 measurements) and add to `app/globals.css` the keyframes `marquee-half` (0 → −50%) and `marquee-third` (0 → −33.33%) and `@theme` animations `--animate-marquee-half-36|24`, `--animate-marquee-third-18`. Depends on T012.
- [x] T014 [P] [US1] Test `blog-intro.test.tsx` (`h1` "Blog" + intro text, classes 28/35.84 → 45/52 at 992) and `featured-post.test.tsx` (image eager/high priority, badge, `h2` title, lead `min-[992px]:line-clamp-5`, date hidden from 992 (`min-[992px]:hidden`), "Leer más" with title, links to the article; wide layout classes `min-[992px]:flex-row`). Must fail.
- [x] T015 [US1] Implement `features/blog/components/{blog-intro,featured-post}.tsx` (R8). Depends on T014.
- [x] T016 [P] [US1] Test `blog-catalog.test.tsx` (`"use client"` `BlogCatalog`, props `posts: BlogPostSummary[]`, `categories`, `category: string | null`): 9 cards in a list; "Ver más contenido" adds 9 each press up to 62 and disappears; no button when ≤9; `category="video"` → "No hay resultados" and no list/button; `category="subastas"` → 9 of 58. Must fail.
- [x] T017 [US1] Implement `features/blog/components/blog-catalog.tsx` (grid `grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-x-8 gap-y-12`, button R8). Depends on T016.
- [x] T018 [P] [US1] Test `app/(public)/blog/__tests__/page.test.tsx` (mocks: `server-only`, `@features/blog` client fetch, `next/navigation`): renders the intro, featured post, 9 cards (fallback catalog), `BannerCta` "Click aquí", the logo strip on success and none on error/empty; JSON-LD script present. Must fail.
- [x] T019 [US1] Implement `app/(public)/blog/page.tsx` (PageContainer; hero/divider/catalog wrappers with `min-[1200px]:px-[114px]`; `Suspense` around `BlogCatalogFromUrl` with the `BlogCatalog category={null}` fallback — the URL component lands in US3, until then render the fallback) and export the public API from `features/blog/index.ts`. Depends on T011, T013, T015, T017, T018.

**Checkpoint**: US1 usable at `/blog`.

---

## Phase 4: User Story 2 - Read an article (Priority: P1)

**Goal**: `/blog/[slug]` with header, body, previous/next and latest
carousel; unknown slugs 404.

**Independent Test**: open `/blog/diferencia-subasta-remate` and
`/blog/no-existe`.

- [x] T020 [P] [US2] Test `post-header.test.tsx` (cover eager/high priority `aspect-[1.74] max-h-[350px] min-[992px]:aspect-[1.97] rounded-3xl`; badge links to `/blog?categoria=subastas`; no badge (a 16/20px spacer keeps production's spacing) without categories; `h1` title; lead) and `post-body.test.tsx` (mocks `server-only`: text blocks sanitized — a `<script>` and `onclick` are dropped, `target="_blank"` kept with `rel="noopener noreferrer"`; title block `h2`; divider `role="separator"`/`hr`-like element; empty blocks → nothing). Must fail.
- [x] T021 [US2] Implement `features/blog/components/{post-header,post-body}.tsx` (R7, R9). Depends on T020.
- [x] T022 [P] [US2] Test `post-navigation.test.tsx`: both links with labels "Artículo anterior"/"Artículo siguiente", `href` to the neighbors, accessible names including the titles, the titles in one-line spans; only next for the first post, only previous for the last; nothing when both null; container `hidden min-[768px]:flex`. Must fail.
- [x] T023 [US2] Implement `features/blog/components/post-navigation.tsx`. Depends on T022.
- [x] T024 [P] [US2] Test `latest-posts.test.tsx`: `h2` "Las últimas noticias de la semana" and 6 cards (mock `swiper/react` to plain divs) in the order given; `latest-posts-carousel` passes the Angular breakpoints (768 → 2/24, 992 → 3/24, 1200 → 3/32) and `FreeMode`. Must fail.
- [x] T025 [US2] Implement `features/blog/components/{latest-posts,latest-posts-carousel}.tsx` (R5). Depends on T024.
- [x] T026 [P] [US2] Test `app/(public)/blog/[slug]/__tests__/page.test.tsx`: `generateStaticParams` returns the 62 slugs; `dynamicParams === false`; the page renders header, body, navigation, latest (6), banner and logos for a known slug; `notFound()` for an unknown slug. Must fail.
- [x] T027 [US2] Implement `app/(public)/blog/[slug]/page.tsx` (section `pt-6 pb-6 min-[992px]:pt-14 min-[992px]:pb-8 min-[1200px]:px-[228px]`, divider, latest, `BannerCta`, logos; `await params`). Depends on T021, T023, T025, T026.

**Checkpoint**: articles readable.

---

## Phase 5: User Story 3 - Filter by category (Priority: P2)

**Goal**: category chips driven by `?categoria=`.

**Independent Test**: `/blog?categoria=subastas`, `/blog?categoria=video`.

- [x] T028 [P] [US3] Extend `blog-catalog.test.tsx`: label "Categoría"; chips "Subastas" and "Video" linking to `/blog?categoria=subastas|video` with `scroll={false}`; the active chip has `aria-current="page"` and the active classes; none active for `null`/unknown. Add `blog-catalog-from-url.test.tsx` (mock `useSearchParams`): passes the first `categoria` value, `null` when absent, and remounts (page count back to 9) when the category changes. Must fail.
- [x] T029 [US3] Implement the chips in `blog-catalog.tsx` (R8: label 14/19.88 → 18/23.94; column gap 20 → row gap 32 at 992; chips bleed −16px below 768) and `features/blog/components/blog-catalog-from-url.tsx`; wire it inside the page's `Suspense`. Depends on T028.

---

## Phase 6: User Story 4 - Find the blog from search engines (Priority: P3)

- [x] T030 [P] [US4] Test `features/blog/__tests__/json-ld.test.ts`: `buildBlogJsonLd()` equals contracts §1; `buildBlogPostingJsonLd(post)` has headline, description, absolute image, url, mainEntityOfPage, `datePublished` only when known, `isPartOf`, publisher; serialized output escapes `<`. Must fail.
- [x] T031 [US4] Implement `features/blog/json-ld.ts`. Depends on T030.
- [x] T032 [P] [US4] Test `app/(public)/blog/__tests__/metadata.test.ts` and `app/(public)/blog/[slug]/__tests__/metadata.test.ts` (contracts §1–2: title, description, canonical, OG incl. article image/publishedTime; unknown slug → `{}`), and extend `app/__tests__/sitemap.test.ts` (contracts §3: `/blog` weekly 0.5; 62 article URLs yearly 0.4; `lastModified` equals the publication date for article 1 and is absent for article 62). Must fail.
- [x] T033 [US4] Implement `metadata`/`generateMetadata` and the JSON-LD scripts in both pages, and the blog entries in `app/sitemap.ts` (`getBlogSitemapEntries()` in `features/blog/sitemap.ts`, exported from `@features/blog`, tested in `features/blog/__tests__/sitemap.test.ts`). Depends on T027, T031, T032.

---

## Phase 7: Polish & cross-cutting

- [x] T034 Gates: `npx vitest run` (all green), `npx vitest run --coverage` (`features/blog/**` ≥80%, target 100%), `npx tsc --noEmit -p .`, `npm run lint -- --max-warnings=0`, `npm run build` (`/blog` ISR 1h, 62 SSG articles).
- [x] T035 Write `e2e/blog.spec.ts` (no browser request to `api.pasalaposta.com`; list: h1, featured, 9 cards, load more ×6 → 62 and button gone; chips → URL + "No hay resultados" for video; card → article with h1; badge → filtered list; next link (1440) and hidden at 375; carousel has 6 cards; `/blog/no-existe` → 404; the raw HTML of `/blog` (Playwright `request`, no JavaScript) contains the featured title and 9 card titles and the raw HTML of an article contains its last body paragraph (FR-013); main menu "Noticias" leads to `/blog`) and run it against the 3100 build.
- [x] T036 Parity: run `<scratchpad>/survey.mjs` against production and the 3100 build at 1440/1024/768/375 for `/blog`, `?categoria=video`, articles 1, 58, 61, 62; fix every gap >1px except the intended ones (research R11); record the numbers in this file.
- [x] T037 Cleanup: stop the 3100 server, remove scratch scripts from the repo (none expected), `git checkout -- test-results` if changed; nothing staged.

---

## Dependencies & Execution Order

- Setup (T001–T002) → Foundational (T003–T009) → US1 (T010–T019) → US2
  (T020–T027, only needs Foundational + T011/T013 for the logos) → US3
  (T028–T029, needs T017/T019) → US4 (T030–T033, needs both pages) →
  Polish.
- Inside every block: test task first, implementation after.

### Parallel opportunities

- T001 ∥ T002; T003 ∥ T004 ∥ T006 ∥ T008 (tests/types in different files).
- US1: T010 ∥ T012 ∥ T014 ∥ T016 ∥ T018.
- US2: T020 ∥ T022 ∥ T024 ∥ T026.
- US4: T030 ∥ T032.

## Implementation Strategy

MVP = Phases 1–3 (the list works with every article card). Then US2 (the
articles), US3 (filter), US4 (SEO), and the polish gates, E2E and parity.

---

## Analyze log (2026-09-24)

`/speckit-analyze` over spec.md, plan.md, tasks.md and the constitution.
0 CRITICAL, 2 HIGH, 1 MEDIUM, 2 LOW; all fixed in place:

| ID | Severity | Finding | Fix |
|---|---|---|---|
| I1 | HIGH | SC-002 allowed 4px for wrapping text while plan/research target ≤1px, and did not name the intended 59–62 differences. | SC-002 now ≤1px on list + articles 1/58, listing the intended differences (research R11). |
| B1 | HIGH | US2 scenario 5 "no empty gaps beyond production's" was untestable. | Rewritten as an observable layout (cover, title, lead, then previous/next; no badge row). |
| E1 | MEDIUM | FR-013 (content in the served HTML) had no automated check beyond the page unit test's fallback render. | T035 asserts the raw HTML of `/blog` and of an article. |
| C1 | LOW | T033 referenced `getBlogSitemapEntries` without a file/test. | Named `features/blog/sitemap.ts` + its test. |
| C2 | LOW | T012 test path without folder. | Full path. |

Coverage: FR-001–FR-015 and SC-001–SC-006 each map to ≥1 task (FR-001 →
T035; FR-002 → T004/T005; FR-003/004 → T014–T019; FR-005 → T016/T028/T029;
FR-006 → T008/T009/T014; FR-007 → T020/T021/T026/T027; FR-008 → T022/T023;
FR-009 → T024/T025; FR-010/011 → T010–T013; FR-012 → T030–T033; FR-013 →
T018/T035; FR-014 → T036; FR-015 → T008/T022). Constitution: no conflicts
(Principles II–IX satisfied by the plan's check; E2E present; coverage gate
in T034).

---

## Implementation log (2026-09-24)

- **Tests**: 92 new unit tests (`features/blog` 76, `app/(public)/blog` 15,
  `app/__tests__/sitemap.test.ts` +1); full suite 789 green. Coverage
  of `features/blog/**` and `app/(public)/blog/**`: 100% statements,
  branches, functions and lines.
- **Gates**: `tsc` clean, `lint --max-warnings=0` clean, `next build` OK
  (`/blog` ○ ISR 1h, 62 × ● `/blog/[slug]` ISR 1h).
- **E2E** (`e2e/blog.spec.ts`, 9 tests) green against the 3100 build. Full
  suite: only the known failures (home-account-activation ×2, contacto
  "Corporativo", layout-navigation under parallel load) plus
  `como-participar` "switches the step text", a pre-existing race (fails
  2/5 runs with this feature's CSS removed; two tabpanels coexist during
  Base UI's exit transition).
- **Parity (T036)**: 744 boxes (list, `?categoria=video`, articles 1, 58,
  61, 62 × 1440/1024/768/375) compared against production: max Δ 0.30px.
  Fixes found by the survey are in research R12. Measurement notes: on the
  list, production's `main` is 32px shorter because the hero's margin
  collapses through it (all element positions match); the logo marquee's
  phase is time-dependent.
- **Found during implementation**: article 28 also has no date in
  production (data test and docs updated); "Leer más" uses `aria-label`
  instead of an `sr-only` span (Chromium inserted a space in the name).
