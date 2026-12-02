# Implementation Plan: "Blog" (list and article pages)

**Branch**: `012-blog` | **Date**: 2026-09-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/012-blog/spec.md`

## Summary

Migrate Angular `front/news` (`/blog` and `/blog/:slug`). The 62 articles
are static content in Angular's bundle, so they move into
`features/blog/data.ts` (generated from the Angular file, research R1); the
only remote data is the partner logos from `GET /home/1/`.

- **List** (`/blog`): static/ISR page. Server: intro, featured post,
  divider, community banner, logo strip. Client: `BlogCatalog` (category
  chips via `?categoria=`, grid of 9 + "Ver más contenido") behind a
  Suspense boundary whose fallback is the unfiltered catalog, so the HTML
  carries the first 9 cards (R3).
- **Article** (`/blog/[slug]`): 62 SSG pages, `dynamicParams = false`
  (unknown → 404). Server: cover, badges, title, lead, sanitized body
  blocks, previous/next nav. Client: the "latest" Swiper carousel (R5).
- **Logo strip**: server fetch (1 h, tag), CSS marquee like Angular's
  `app-brands-section`, hidden unless `success` (R6).
- **SEO**: metadata, own canonical/OG, `Blog` and `BlogPosting` JSON-LD,
  sitemap with 63 URLs (R10).
- **Parity** ≤1px against production at 1440/1024/768/375 (R8, R9, R11).

## Technical Context

- **Language/Version**: TypeScript 5 (strict), React 19.2, Next.js 16.3 (App
  Router, Turbopack). Before writing code, read in
  `node_modules/next/dist/docs/01-app/03-api-reference/`:
  - `04-functions/generate-static-params.md`,
    `03-file-conventions/02-route-segment-config/dynamicParams.md`,
    `04-functions/not-found.md`;
  - `04-functions/use-search-params.md` (Suspense + prerender bail-out);
  - `04-functions/generate-metadata.md`,
    `03-file-conventions/01-metadata/sitemap.md`, `02-guides/json-ld.md`;
  - `02-components/image.md` and `02-components/link.md`;
  - `04-functions/fetch.md` (`next.revalidate`, `next.tags`);
  - `03-file-conventions/loading.md` (why there is none).
- **Primary Dependencies**: none new (`swiper`, `sanitize-html`,
  `next/image`, Tailwind 4 already installed).
- **Storage**: none. Next Data Cache for the logos (tag
  `blog-partner-logos`).
- **Testing**: Vitest + RTL for data, lib, client, JSON-LD, every component,
  both pages (metadata, params, not-found) and the sitemap; Playwright
  `e2e/blog.spec.ts`.
- **Target Platform**: modern browsers, 375 to 1440px and wider.
- **Project Type**: web app (Next.js, single project).
- **Performance Goals**: both routes prerendered; featured/cover image as
  eager high-priority LCP; other images lazy; CLS ≤ 0.1.
- **Constraints**: the browser never calls `api.pasalaposta.com`; parity
  ≤1px; arbitrary variants `min-[768|992|1200px]:` only; features never
  import each other; `shared/`/`core/` never import `features/`.
- **Scale/Scope**: 2 routes (63 pages), 1 endpoint, ~12 feature
  components/modules, 62 static images, 1 `globals.css` addition
  (marquee keyframes), sitemap update.

## Constitution Check

*GATE: evaluated before Phase 0 and again after Phase 1.*

| Principle | Compliance | Status |
|---|---|---|
| I. Fixed stack | Tailwind, `swiper` (already audited), `sanitize-html`; no new dependency. | ✅ |
| II. Features | `features/blog/` (Angular `news`, English name after the route) with `index.ts`; reuses `@core/format-publication-date`, `@core/json-ld`, `@core/sanitize-rich-text`, `@core/section-state`, `@shared/components/{page-container,banner-cta}`. | ✅ |
| III. Server by default | Pages, intro, featured, card, post header/body/nav, latest section, logo strip are Server Components. Client: `BlogCatalog` (state + URL) and `LatestPostsCarousel` (Swiper). | ✅ |
| IV. Explicit states, typed client | Logos as `SectionState<PartnerLogo[]>` through `httpClient` (never throws); static data needs no state. | ✅ |
| V. Auth | Public pages, no session. | ✅ N/A |
| VI. Next 16 mechanics | `params` awaited; `generateStaticParams` + `dynamicParams`; fetch `revalidate`/`tags`; docs read first; no `proxy.ts` change. | ✅ |
| VII. TDD ≥80% | Tests first for every module; `features/blog/**` added to coverage (target 100%); E2E for list → filter → load more → article. | ✅ |
| VIII. `@` aliases, zero warnings | Aliases across top-level folders; `lint --max-warnings=0`. | ✅ |
| IX. SEO | Title, description, canonical, OG, JSON-LD on both routes; sitemap with every article. | ✅ |
| Environment variables | None added. | ✅ |

**Post-design re-check**: no violations; no Complexity Tracking entries.

## Project Structure

### Documentation (this feature)

```text
specs/012-blog/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── blog-pages.md
│   └── home-companies-api.md
├── checklists/requirements.md
└── tasks.md            # includes the analyze log
```

### Source Code (repository root)

```text
app/(public)/blog/
├── page.tsx                         # BlogPage: metadata, JSON-LD, intro, featured, Suspense(BlogCatalog), BannerCta, PartnerLogos
├── [slug]/page.tsx                  # BlogPostPage: generateStaticParams, dynamicParams=false, generateMetadata, JSON-LD
└── __tests__/…, [slug]/__tests__/…

app/sitemap.ts, app/__tests__/sitemap.test.ts   # + /blog and 62 articles
app/globals.css                                  # + marquee keyframes/animations

features/blog/
├── index.ts
├── types.ts                         # BlogCategory, BlogPost, BlogPostBlock, BlogPostSummary, PostNeighbors, PartnerLogo
├── constants.ts                     # copy, page size, latest count, tag, revalidate, paths
├── data.ts                          # BLOG_CATEGORIES, BLOG_POSTS (generated, R1)
├── client.ts                        # fetchPartnerLogos (server)
├── json-ld.ts                       # buildBlogJsonLd, buildBlogPostingJsonLd
├── lib/
│   ├── posts.ts                     # queries: summary, filter, neighbors, latest, featured, by slug, url
│   └── marquee.ts                   # repeat factor/animation by logo count
├── sitemap.ts                       # getBlogSitemapEntries (used by app/sitemap.ts)
├── components/
│   ├── icons.tsx                    # arrow icons (Leer más, previous, next)
│   ├── category-badge.tsx           # yellow badge (span or link)
│   ├── post-card.tsx                # link card
│   ├── featured-post.tsx            # wide card ≥992 / card layout below
│   ├── blog-intro.tsx               # h1 + intro
│   ├── blog-catalog.tsx             # "use client": chips + grid + load more
│   ├── blog-catalog-from-url.tsx    # "use client": useSearchParams → BlogCatalog key
│   ├── post-header.tsx              # cover, badges, h1, lead
│   ├── post-body.tsx                # blocks (sanitized)
│   ├── post-navigation.tsx          # previous/next
│   ├── latest-posts.tsx             # section + title
│   ├── latest-posts-carousel.tsx    # "use client": Swiper
│   └── partner-logos.tsx            # marquee strip
└── __tests__/…

public/images/blog/…                 # 62 images copied from Angular
vitest.config.ts                     # coverage += features/blog/**
e2e/blog.spec.ts
```

**Structure Decision**: same pattern as `007`/`010` (app = routes, one
feature entry point, server pages without `loading.tsx`), plus `004`'s
Swiper conventions for the carousel.

No agent-context update script exists in `.specify/scripts/bash/` (spec-kit
1.0.6); no agent file is touched.

## Complexity Tracking

None.

## Risks and follow-up

- **Hydration of the catalog**: the Suspense fallback and the URL-driven
  catalog must render identical markup for `?categoria` absent, or the swap
  flickers. Both are the same component with `category={null}`.
- **Swiper before hydration**: pre-init slide widths avoid a full-width
  first slide in the HTML; the section is below the fold.
- **Two logo strips in the codebase** (home's Swiper `BrandsSection` and
  this one): follow-up to promote to `shared/` when a third page needs it.
- **Content changes need a deploy** (as in production). A CMS is a business
  decision (spec Assumptions).
- **Open business questions**: empty "Video" category, oldest-first order,
  articles 59–62 without category/date.
