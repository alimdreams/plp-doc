# Research: "Blog" (list and article pages)

Survey of 2026-09-24. Production measured with Playwright (Chromium) at
1440, 1024, 768 and 375px on `/blog`, `/blog?categoria=subastas`,
`/blog?categoria=video` and articles 1, 60, 61 and 62; body typography
checked on articles 1 and 59. Raw data and screenshots:
`<scratchpad>/prod/` (`survey.json`, `det.txt`, `*.png`).

## R1. Where the content comes from

- **Decision**: port Angular's `data.ts` into `features/blog/data.ts` as a
  typed, readonly list (`BLOG_POSTS`, `BLOG_CATEGORIES`), generated once from
  the Angular file by a throw-away script (scratchpad, not committed) so no
  text is retyped. Transformations, all lossless for what production shows:
  - `published_date` `dd/MM/yyyy` → ISO `yyyy-MM-dd` (`publishedAt`), shown
    back as `dd/MM/yyyy` with `@core/format-publication-date` and usable in
    JSON-LD/sitemap. Missing (ids 28 and 59–62; production shows an empty
    date for them) → `null`.
  - `categories` → `categorySlugs: string[]`. Ids 1–58 → `["subastas"]`;
    ids 59–62 carry `[CATEGORIES]` (an array inside the array: production
    renders `undefined`), mapped to `[]`.
  - `short_paragraph` → `excerpt`, trimmed (id 59 has surrounding newlines).
  - `image` `/assets/images/blog/X` → `/images/blog/X`.
  - `url` dropped (always `/blog/{slug}`).
  - `content[]` kept as blocks: `block_text` (`html`), `block_title`
    (`title`), `block_divider`.
- **Rationale**: production has no articles endpoint: `index.service.ts`
  only calls `GET /home/1/` (for logos) and both pages call `getNews()`
  from the bundle. Confirmed on production: the only API request of `/blog`
  and of an article is `GET https://api.pasalaposta.com/api/home/1/`.
- **Alternatives**: a JSON file under `public/` (loses types and
  tree-shaking of the bodies from the client bundle); hand-copying (error
  prone for ~140 KB of HTML).
- `NEW_DETAIL_DATA` (a Lorem-ipsum sample with `block_image`/`block_video`
  and `http://hacer.alimdreams.com` images) is never imported by the pages →
  not migrated, and neither are the image/video block renderers (no article
  uses them; spec Clarifications).

## R2. Rendering and caching

- **Decision**:
  - `/blog` is prerendered (static). Its only remote data is the logos
    fetch with `next: { revalidate: 3600, tags: ["blog-partner-logos"] }`,
    which makes the route ISR (1 h), as `003`–`011`.
  - `/blog/[slug]`: `generateStaticParams()` returns the 62 slugs and
    `dynamicParams = false`, so any other slug is a 404 without rendering
    (docs: `route-segment-config/dynamicParams.md`,
    `functions/generate-static-params.md`). `params` is awaited (Principle
    VI). `generateMetadata` reads the post from the same static list.
  - No `loading.tsx` on either route (lesson of `007`: a route-level
    Suspense boundary makes React 19.2 outline the prerendered content
    behind the skeleton).
  - No retry/Server Action: the logo strip is decorative and hidden on
    failure (spec); the ISR window recovers it.
- **Alternatives**: `searchParams` in the list page (makes the whole route
  dynamic for a client-only filter); `dynamicParams = true` (unknown slugs
  would render at request time only to call `notFound()`).

## R3. Category filter and "Ver más contenido"

- **Decision**: a Client Component `BlogCatalog` (category chips + grid +
  button) keeps the page count in state, and a thin `BlogCatalogFromUrl`
  reads `useSearchParams().get("categoria")` and renders
  `<BlogCatalog key={category} category={category} />` (the `key` resets
  the page count on a category change, FR-005). The page wraps it in
  `<Suspense fallback={<BlogCatalog category={null} />}>`: during
  prerendering `useSearchParams` bails out to client rendering up to that
  boundary (docs `use-search-params.md` §Prerendering), so the served HTML
  holds the fallback = the unfiltered first 9 cards (FR-013) and hydration
  swaps in the URL-driven one.
  - Chips are `<Link href="/blog?categoria=…" scroll={false}>` with
    `aria-current="page"` on the active one: a soft navigation, no server
    round trip for data (the page is static), the visitor stays at the
    filter like Angular's `routerLink`.
  - Only card summaries (no bodies) are passed to the client component.
  - Exact, case-sensitive slug match as Angular; unknown → "No hay
    resultados", no chip active.
- **Alternatives**: filtering on the server with `searchParams` (dynamic
  route, no static HTML); client-only rendering without a fallback (empty
  grid in the HTML and a layout jump).

## R4. Cards and the featured article

- **Decision**:
  - One `PostCard` (Server-compatible, no hooks) used by the grid, the
    featured slot below 992px and the carousel. `shared/components/media-card.tsx`
    is **not** reused: it is a dialog-opening button card (264px image,
    play/expand icon, "Fecha de publicación:") whereas the blog card is a
    link card with badge, lead and "Leer más" — different markup, sizes and
    behavior.
  - One `FeaturedPost` that is the wide card from 992px and the regular card
    layout below (Angular swaps two components with `isDesktop`; one
    responsive component avoids rendering the article twice and loading two
    images).
  - The image link is `aria-hidden` + `tabIndex={-1}` (it has `alt=""` in
    production, so it was an unnamed link); "Leer más" has
    `aria-label="Leer más: {title}"` (FR-015; an `sr-only` span was dropped
    because Chromium inserts a space before it: "Leer más : …").
  - Featured image `loading="eager"` + `fetchPriority="high"` (LCP; `priority`
    is deprecated in this Next, `02-components/image.md`); grid/carousel
    images lazy. `next/image` with `unoptimized` (project convention).
- **Alternatives**: two components toggled with CSS (duplicate heading
  text and image download).

## R5. "Las últimas noticias de la semana" carousel

- **Decision**: Client Component with `swiper/react` (already a dependency,
  CSS imported globally), ported from `latestNewsSwiperConfig`: `FreeMode`,
  `grabCursor`, `slidesPerView: "auto"` with 16px gap and 260px slides below
  768px; `2` / 24px from 768; `3` / 24px from 992; `3` / 32px from 1200.
  Module-level options objects (identity stable, see `video-carousel.tsx`).
  Slides get pre-init widths with the same breakpoints so the served HTML
  does not show one full-width slide before hydration.
- Measured slide widths: 426.7 (1440), 309.3 (1024), 348 (768), 260 (375)
  → matches `(W − gaps) / n` for the container widths 1344/976/720.
- Content: last 6 posts, reversed (ids 62→57), identical on every article
  (Angular `news.reverse().slice(0, 6)`).

## R6. Logo strip ("Empresas que confían en nosotros")

- **Decision**: `PartnerLogos` Server Component inside `features/blog`
  plus `fetchPartnerLogos()` (`GET /home/1/` → `companies.logos[].logo`,
  1 h, tag `blog-partner-logos`, `SectionState<PartnerLogo[]>`; only
  `success` renders). CSS keyframe marquee like Angular's
  `app-brands-section` (not Swiper): the logos repeated ×12/×6/×3/×2 for
  1 / <4 / <7 / ≥7 logos and translated −50% (−33.33% for ×3) in 36 s / 24 s
  / 18 s linear infinite. Keyframes added to `app/globals.css` as theme
  animations; `motion-reduce:animate-none`.
- **Why not reuse the home's `BrandsSection`**: features must not import
  each other, and the home's version is a Swiper strip styled for `001`
  (qa), not production's `app-brands-section` measurements. Promoting it
  would change the home's look; out of scope. Follow-up: when auctions or
  vehicles (also using `app-brands-section`) migrate, promote this one to
  `shared/` and decide whether the home adopts it.
- **Production measurements** (strip, relative to its top):

  | | 1440 | 1024 | 768 | 375 |
  |---|---|---|---|---|
  | padding | 56 / 56 | 56 / 56 | 32 / 48 | 32 / 48 |
  | title | 45/52 500 center | same | 28/35.84 500 left | same (2 lines) |
  | text (mt 8) | 14/21 center | same | 14/19.88 justify | same |
  | header pb | 40 | 40 | 32 | 32 |
  | logos row | h60 | h60 | h56 | h56 |
  | item | 174×56, mx 8 | same | 86×56, mx 8 | same |

  Height: 293 (≥992), 251.6 (768), 307.3 (375). 21 logos today → ×2, 36 s.

## R7. Article body rendering and sanitization

- **Decision**: render each text block with `sanitizeArticleHtml`
  (`@core/sanitize-rich-text`, server-only, allows `div`, `h2`–`h6`, `ul`,
  `li`, `strong`, `a` with `target="_blank"` kept and `rel="noopener
  noreferrer"` forced). The content is ours, but the same path is used as
  every other HTML body in the site and it costs nothing at build time.
- **Typography** (measured, identical at every width): `p`, `ul`, `li`, `a`
  14/21, justified, `#545c75`; `a` `#2556f0`, 500, underline offset 3px;
  inner `h2`/`h3` 14px/normal, 700, `#23252e`, no margins; lists without
  bullets or indent; `strong` 700; a text block has `padding-bottom: 24px`;
  inside a `div` wrapper every non-last child gets `padding-bottom: 24px`
  (Angular's `div :not(:last-child)`, article 62). Title blocks: 28/35.84,
  500, `mb-16`. Divider blocks: 1px `#ecedf2`, margin 36 (<992) / 56.

## R8. Measured layout (list page)

Relative to the top of `main` (production's header ends at 161px at every
width). Container = the site's `PageContainer` (16/24/48 px sides).

| Block | 1440 | 1024 | 768 | 375 |
|---|---|---|---|---|
| extra side padding of hero/divider/grid | +114 (≥1200) | 0 | 0 | 0 |
| hero margin-top | 32 | 32 | 32 | 32 |
| h1 | 45/52, 500 | 45/52 | 28/35.84 | 28/35.84 |
| intro (mt 8) | 14/21 justify | 14/21 | 14/19.88 | 14/19.88 |
| head → card | 64 | 64 | 44 | 44 |
| featured | wide: img 534×351.3 (1.52, r24), gap 24, text 50% | img 464×305.3 | regular card 720 wide | regular card |
| featured title / lead | 28/35.84 500; 14/21 clamp 5 | same | card | card |
| divider | py 40, 1px `#ecedf2` | 40 | 36 | 36 |
| "Categoría" | 18/23.94 `#23252e`, row, gap 32 | same | 14/19.88 `#545c75`, column, gap 20 | same; chips bleed −16 |
| chips | 12/15.96, 7×11 pad, r8, `#f6f7f9`/`#545c75`; active `#2556f0`/white; gap 8; h32 | | | |
| filter → grid | 48 | 48 | 48 | 48 |
| grid | 3 cols 350.7, gap 48/32 | 2 cols 472 | 2 cols 344 | 1 col 343 |
| card | img 1.75 r16; pt16; header h20 gap16 mb12; title 18/23.94 clamp 2 mb12; lead 14/19.88 clamp 4 justify mb12; "Leer más" 14/21 500 `#2556f0`, p4 + 1px transparent border, gap 8, h35 | | | |
| badge | 12/15.96, 2×6 pad, r4, `#e1fe2f`, h20 | | | |
| date | 14/normal `#23252e`, h17 | | | |
| grid → button | 64 | 64 | 48 | 48 |
| button | 14/15.96 500, p11 + 1px border, pill, `#2556f0`, 149.1×40 | | | |
| section bottom padding | 32 | 32 | 24 | 24 |

## R9. Measured layout (article page)

| Block | 1440 | 1024 | 768 | 375 |
|---|---|---|---|---|
| section padding | 56 / 32, sides +228 (≥1200) | 56 / 32 | 24 / 24 | 24 / 24 |
| cover | 888×450.8 (1.97, r24) | 976×495.4 | 720×350 (1.74, max-h 350) | 343×197.1 |
| header padding | 32 / 32 | 32 / 32 | 16 / 24 | 16 / 24 |
| badge row | pb 16, gap 16 | 16 | 12 | 12 |
| h1 | 36/43.92, 400, pb 16 | same | 28/35.84, 500, pb 12 | same |
| lead | 14/21 justify `#545c75` | same | 14/19.88 | 14/19.88 |
| prev/next | py 32; link 12/15.96 `#545c75` gap 4, h21; title 14/19.88, one line, 30ch (266.7) | same | py 16 | hidden |
| divider | 1px `#ecedf2`, sides as section | same | same | same |
| latest | pt 56 pb 32; h2 36/43.92 400, mb 24 | same | pt 28 pb 16; 28/35.84 500, mb 40 | same |

Then the community banner (existing `BannerCta`) and the logo strip.

## R10. SEO

- `/blog`: title "Blog | Pasalaposta" and description from Angular's
  `NewsComponent.ngOnInit` (verified on production), own canonical and OG
  (production's are the home's). JSON-LD: production's `Blog` ("Blog de
  Pasa la Posta", `/blog`) plus `publisher` Organization.
- Article: title = post title, description = lead (Angular `MetaService`),
  canonical `/blog/{slug}`, OG `type: "article"` with the cover image
  (absolute URL) and `publishedTime` when known. JSON-LD `BlogPosting`:
  `headline`, `description`, `image`, `datePublished` (when known), `url`,
  `mainEntityOfPage`, `isPartOf` Blog, `publisher`. Serialized with
  `@core/json-ld`.
- Sitemap: `/blog` (`weekly`, 0.5) and 62 articles (`yearly`, 0.4,
  `lastModified` = publication date when known).

## R11. Parity method

Same survey script on production and on a production build of this repo on
port 3100 (never the user's 3000), same four widths, comparing boxes
relative to the top of `main` and computed type/colors; target ≤1px.
Intended differences are not geometric: articles 59–62 show no yellow
empty badge (its 4px space is kept, research R12), unknown slugs answer
404, and the logo marquee's phase differs by time.

## R12. Parity findings fixed during implementation

- Angular's `headline-medium` carries `letter-spacing: -0.25px` (28px
  titles below 992px, section titles, featured title from 992px); without
  it article 1's title wrapped to 4 lines at 375px instead of 3.
- The category chips' label is a 14px `span` (line-height 1.14) inside the
  12px `.btn-group`; the chip is 84.7/60.7px wide, not 76/55.5.
- The logo row's strut is 14px/normal (production's body), which makes the
  row 60px from 992px; the site's 16px/24px body made it 63px.
- Production's empty badge on articles 59–62 is 4px tall (padding only):
  cards keep `min-h-1` in the meta row and the article header keeps a
  16/20px spacer, so the "latest" slides (ids 62→57, on every article)
  match production exactly.
