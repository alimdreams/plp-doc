# Feature Specification: "Blog" (list and article pages)

**Feature Branch**: `012-blog`

**Created**: 2026-09-24

**Status**: Draft

**Input**: Migrate the blog (routes `/blog` and `/blog/{slug}`) from the
Angular module
`/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/app/main/modules/front/news`
to Next.js, with visual and functional parity against production
(`https://www.pasalaposta.com/blog`). The list page shows a featured
article, a category filter and a grid of article cards that grows 9 at a
time. The article page shows the cover image, the category, title, lead and
body, links to the previous and next articles, and a carousel of the latest
articles. Both pages end with the WhatsApp community banner and the
"Empresas que confían en nosotros" logo strip.

Behavior was taken from the real Angular code and from production (survey of
2026-09-24):
- `pages/news/index.component.{html,ts,scss}` (list),
  `pages/detail/index.component.{html,ts,scss}` (article),
  `components/{card,main-card,tags}` and `index.module.ts` (routes: `''` and
  `':slug'`; the `categoria/:slug` route is commented out).
- `data.ts`: the articles are **not** served by the backend. They are a
  fixed list of 62 articles (ids 1–62) and 2 categories ("Subastas",
  "Video") compiled into the Angular bundle. `NEW_DETAIL_DATA` at the end of
  the file is an unused sample and is not migrated.
- `index.service.ts`: the only request is `GET /home/1/`, used for the
  companies' logos (`companies.logos`) of the logo strip.
- `SchemaService.addBlogSchema()`, `MetaService._init()` (article title and
  description), `latestNewsSwiperConfig`, the global `.tag-badge`,
  `.btn-group`, `.btn-link-small`, `.btn-primary-small` and `ellipsis-*`
  styles, and `app-brands-section`.
- Production measured with Playwright at 1440, 1024, 768 and 375px on
  `/blog`, `/blog?categoria=subastas`, `/blog?categoria=video` and four
  articles (ids 1, 60, 61, 62), including the "Ver más contenido" sequence
  (9 → 18 → 27 → 36 → 45 → 54 → 62).

## Clarifications

### Session 2026-09-24 (delegated decisions)

The user delegated every decision; they are recorded here and are final.

- Inherited from previous features (apply to all):
  - Parity is measured against production.
  - The browser never calls `api.pasalaposta.com`; the server does.
  - Routes stay in Spanish/production form (`/blog`, `?categoria=`); code
    identifiers and the feature folder are in English (`features/blog`).
  - No route-level loading screen: the full page arrives in the initial
    response (lesson of `007`).
- Where do the articles come from? → The same fixed list as production (62
  articles, their texts, dates, images and categories), kept in the site's
  code. There is no backend or CMS for articles; adding one is out of scope.
- In which order? → Production's: the list order (id 1 first, oldest first).
  "Previous"/"next" follow that order; "Las últimas noticias de la semana"
  shows the last 6 of the list, newest first (ids 62 → 57).
- Featured article → Always the first article of the list (id 1), whatever
  the category filter, and it also appears as the first card of the grid
  (parity). From 992px it is the wide card (image left, text right); below
  992px it is a regular card.
- Categories → Production's two, "Subastas" and "Video", in that order,
  filtering through the address (`/blog?categoria=subastas`). The active one
  is highlighted. "Video" has no articles today and shows "No hay
  resultados" (parity; business question). An unknown `categoria` also shows
  "No hay resultados" with no category highlighted.
- Articles 59–62 carry a broken category in production (their badge is an
  empty yellow sliver, and they never match a filter). → They show no
  category badge (no yellow sliver) and still match no filter; the space
  that production's empty badge takes (4px, plus its row padding on the
  article page) is kept, so every layout measures as production. They also have no publication date, like
  article 28 ("Deducible del Seguro…"): the date is omitted (production shows
  an empty one).
- Paging → 9 cards first; each "Ver más contenido" adds 9; the button
  disappears when everything is shown. Changing the category starts again at
  9.
- Unknown article address → the site's "page not found" (production renders
  a broken page).
- An article without body (id 60, "Subastando y ayudando") → header only,
  then the previous/next links (parity).
- Article body formatting → production's: paragraphs, subtitles (bold, body
  size), section titles, dividers, lists without bullets, bold text and
  links (brand blue, underlined). Links that open in a new tab in the data
  keep doing so. Nothing that can run code is rendered.
- Titles and descriptions → production's: list "Blog | Pasalaposta" with the
  "Pasa La Posta, nació el 13 de Junio del 2015…" description; article =
  its own title and lead. Canonical and Open Graph are each page's own
  (production points both at the home).
- Structured data → list: production's "Blog de Pasa la Posta" blog.
  Article: new, a blog post with title, lead, image, date (when known) and
  the publisher. Every article is listed in the sitemap.
- Logo strip → production's "Empresas que confían en nosotros" with the
  companies' logos from the home content, scrolling continuously. If the
  logos cannot be loaded, the strip is not shown (production hides it too);
  no error or retry for a decorative block.
- Accessibility improvements that do not change the look: the cover-image
  links of the cards are not announced separately, "Leer más" links carry
  the article title for screen readers, and the previous/next links carry
  the target title.
- Image and video body blocks exist in Angular's template but no article
  uses them → not migrated.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse the blog (Priority: P1)

A visitor (with or without a session) opens `/blog` from the main menu
("Noticias"), the footer or the contact shortcuts ("Blog") and sees the
title, the introduction, the featured article, the categories and the grid
of articles, and can load more.

**Why this priority**: it is the entry point to every article; without it
no content is reachable.

**Independent Test**: open `/blog` at 1440 and 375px, count the cards,
press "Ver más contenido" until it disappears and compare with production.

**Acceptance Scenarios**:

1. **Given** the visitor opens `/blog`, **Then** they see, within the site's
   header, footer and WhatsApp widget:
   - the title "Blog" and the text "Pasa La Posta, nació el 13 de Junio del
     2015 y es la primera plataforma de subastas online en el Perú que
     ofrece oportunidades para adquirir a precio de oportunidad.";
   - the featured article "El costo oculto de un auto usado: Mantenimiento
     vs. Depreciación" with its image, the "Subastas" badge, its lead and
     "Leer más";
   - a divider, "Categoría" with "Subastas" and "Video";
   - the first 9 articles as cards (image, category badge, date, title
     clamped to 2 lines, lead clamped to 4 lines, "Leer más");
   - "Ver más contenido", the WhatsApp community banner and the logo strip.
2. **Given** a viewport of 992px or more, **Then** the featured article is
   the wide card (image left, 5-line lead, no date); below 992px it is a
   regular card with its date.
3. **Given** the grid, **Then** it has 3 columns at 1440px, 2 at 1024px and
   768px, and 1 at 375px, with 32px between columns and 48px between rows.
4. **Given** the visitor presses "Ver más contenido", **Then** 9 more cards
   are appended (18, 27, … 54, then 62), and the button disappears when all
   62 are shown.
5. **Given** a card, **When** the visitor activates its image or "Leer más",
   **Then** the article opens at `/blog/{slug}`.

---

### User Story 2 - Read an article (Priority: P1)

The visitor opens an article and reads it, then moves to the previous or
next one or to one of the latest articles.

**Why this priority**: reading the article is the purpose of the blog.

**Independent Test**: open `/blog/diferencia-subasta-remate` and
`/blog/el-costo-oculto-de-un-auto-usado-mantenimiento-vs-depreciacion` at
the four widths and compare with production.

**Acceptance Scenarios**:

1. **Given** an article, **Then** the visitor sees the cover image, the
   category badge (linking to the filtered list), the title as the page's
   main heading, the lead and the body with production's formatting.
2. **Given** a viewport of 768px or more, **Then** below the body there are
   "Artículo anterior" (with the previous title) and "Artículo siguiente"
   (with the next title); the first article has no previous and the last
   has no next. Below 768px they are not shown (parity).
3. **Given** any article, **Then** after a divider the section "Las últimas
   noticias de la semana" shows the 6 latest articles as cards in a
   carousel: 3 visible from 992px, 2 from 768px, and cards 260px wide below
   768px with the next one peeking in; it can be dragged/swiped.
4. **Given** an unknown address such as `/blog/no-existe`, **Then** the
   site's "page not found" is shown with a not-found status.
5. **Given** the article "Subastando y ayudando: Panadería Belen" (no body),
   **Then** it shows the cover, title and lead, and directly after the lead
   the previous/next links (no body blocks between them); it shows no
   category badge, and the title sits where production's does.

---

### User Story 3 - Filter by category (Priority: P2)

**Why this priority**: helps find related articles, but every article is
reachable without it.

**Independent Test**: open `/blog?categoria=subastas` and
`/blog?categoria=video`, and click the categories on `/blog`.

**Acceptance Scenarios**:

1. **Given** the visitor clicks "Subastas", **Then** the address becomes
   `/blog?categoria=subastas`, "Subastas" is highlighted (blue with white
   text) and the grid shows the first 9 of the 58 "Subastas" articles, with
   "Ver más contenido".
2. **Given** `/blog?categoria=video`, **Then** "Video" is highlighted and
   the grid is replaced by "No hay resultados"; there is no "Ver más
   contenido". The featured article is still shown.
3. **Given** the visitor had loaded more cards and changes the category,
   **Then** the grid starts again at 9.
4. **Given** an article badge is clicked, **Then** the list opens filtered
   by that category.

---

### User Story 4 - Find the blog from search engines (Priority: P3)

**Why this priority**: constitutional requirement (Principle IX); the
articles are evergreen content that brings search traffic.

**Independent Test**: inspect the served HTML of `/blog` and of an article,
and the sitemap.

**Acceptance Scenarios**:

1. **Given** `/blog`, **Then** the page declares the title "Blog |
   Pasalaposta", production's description, its own canonical URL and Open
   Graph, and the "Blog de Pasa la Posta" structured data; the featured
   article and the first 9 cards are in the served HTML.
2. **Given** an article, **Then** it declares its title and lead as title
   and description, its own canonical and Open Graph (with its image), and
   blog-post structured data; the full body is in the served HTML.
3. **Given** the sitemap, **Then** it lists `/blog` and the 62 articles.

---

### Edge Cases

- **Category in different case or unknown** (`?categoria=SUBASTAS`,
  `?categoria=foo`): exact match only, as production → "No hay resultados".
- **Several `categoria` values**: the first one is used.
- **Articles without date or category** (59–62): no date, no badge; the
  spacing of production's empty badge is kept.
- **Long titles**: 2 lines on cards (with ellipsis), full on the featured
  card and on the article; the previous/next titles are cut to one line.
- **Article leads with surrounding blank space** (id 59): trimmed.
- **Logo strip unavailable**: not shown; the rest of the page is unaffected.
- **JavaScript disabled**: the list shows the featured article and the
  first 9 unfiltered cards; articles are fully readable; filtering, "Ver más
  contenido" and the carousel's dragging need JavaScript (every article is
  still reachable through the sitemap and the previous/next links).
- **Logged-in visitor**: nothing changes.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `/blog` and `/blog/{slug}` MUST be public routes with the
  site's header, footer and WhatsApp widget. The existing links "Noticias"
  (main menu), "Blog" (footer) and "Blog" (contact shortcuts) MUST lead to
  `/blog`.
- **FR-002**: The system MUST contain production's 62 articles and 2
  categories with the same slugs, titles, leads, dates, images, categories
  and bodies, in production's order.
- **FR-003**: `/blog` MUST show the fixed title and introduction, the
  featured article (the first article), a divider, the category filter and
  the article grid (Story 1).
- **FR-004**: The grid MUST show 9 cards and add 9 per "Ver más contenido",
  hiding the button when everything is shown.
- **FR-005**: The category filter MUST read and write `?categoria=` and
  show only articles of that category; with no match it MUST show "No hay
  resultados". Changing the category MUST reset the grid to 9.
- **FR-006**: Cards MUST show image, category badge (when valid), date (when
  known), title (2 lines), lead (4 lines) and "Leer más", linking to the
  article. The featured card MUST follow Story 1 scenario 2.
- **FR-007**: `/blog/{slug}` MUST show cover, badge(s) linking to the
  filtered list, title (main heading), lead and body with the formatting of
  the Clarifications; unknown slugs MUST return "page not found".

> **Changed 2026-11-27** (owner): the article page takes the cards' look and reading column, shows the list's category tabs above the article (current: the post's first category), and keeps the date and categories as pills over the cover. Quoted: "mejora también el detalle del blog"; "en el detalle colocar los tabs al igual que en listado". See the change log.
- **FR-008**: From 768px the article MUST show "Artículo anterior"/"Artículo
  siguiente" with the neighbor titles, in list order.
- **FR-009**: Every article MUST show "Las últimas noticias de la semana"
  with the last 6 articles, newest first, in a draggable carousel (3 / 2 /
  260px-wide cards per Story 2 scenario 3).
- **FR-010**: Both pages MUST end with the WhatsApp community banner
  (existing one) and the "Empresas que confían en nosotros" logo strip with
  the home content's logos, scrolling continuously; the strip MUST be hidden
  when the logos are unavailable or empty.
- **FR-011**: The logos MUST be requested by the site's server and
  refreshed at most every hour; the browser never calls
  `api.pasalaposta.com`.
- **FR-012**: `/blog` MUST declare title, description, own canonical and
  Open Graph and `Blog` structured data; each article MUST declare its
  title, lead, own canonical, Open Graph with its image and `BlogPosting`
  structured data. The sitemap MUST list `/blog` and every article.
- **FR-013**: The served HTML of `/blog` MUST contain the featured article
  and the first 9 unfiltered cards; the served HTML of an article MUST
  contain its full body.
- **FR-014**: Visible sizes, colors, fonts and spacing MUST match production
  at 1440, 1024, 768 and 375px.
- **FR-015**: Image links of cards MUST NOT be separate stops for keyboard
  and screen readers; "Leer más" and previous/next links MUST expose the
  article title to assistive technologies.

### Key Entities

- **Category**: slug and name ("subastas"/"Subastas", "video"/"Video").
- **Article**: slug, title, cover image, publication date (optional), lead,
  categories (possibly none) and an ordered body made of blocks (text,
  section title, divider).
- **Partner logo**: image of a company from the home content.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of production's 62 articles are reachable at the same
  address, with the same title, lead and body text.
- **SC-002**: Side by side with production at 1440, 1024, 768 and 375px,
  every measured block of the list and of articles 1, 58, 61 and 62
  differs by 1px or less (the logo strip's scroll position excepted, as it
  moves continuously).
- **SC-003**: The list shows the first content without waiting for any
  request from the browser, and 0 requests go from the browser to
  `api.pasalaposta.com`.
- **SC-004**: "Ver más contenido" reaches all 62 articles in 6 presses, as
  production.
- **SC-005**: 100% of unknown article addresses answer "page not found".
- **SC-006**: Search engines receive title, description, canonical and
  structured data on 100% of the 63 pages, and the sitemap lists all of
  them.

## Assumptions

- The articles are fixed content in the code (as in production); editors
  change them through a code change. A CMS is out of scope.
- The logos come from the same home content Angular uses
  (`companies.logos`); no other home data is used on these pages.
- Images are copied from Angular's `src/assets/images/blog/` unchanged (only
  those referenced by an article).
- Article dates are publication dates written as day/month/year (Lima);
  they carry no time.
- **Business questions** (do not block): the empty "Video" category; the
  list's oldest-first order (production shows September 2024 first); the
  missing categories/dates of articles 59–62; the sample "Lorem ipsum"
  article in Angular's `NEW_DETAIL_DATA` (unused).

## Change log

- **2026-11-27** (owner): Blog post cards and the article cover use the blue top bar (light blue ↔ primary) of the online/multiple auction and company cards ("aplicar los cards en /blog"). Files: features/blog/components/post-card.tsx, features/blog/components/post-header.tsx, features/blog/__tests__/post-card.test.tsx.
- **2026-11-27** (owner): The shared animated accent bar (`shared/lib/accent-bar.ts`) is absolutely positioned over the card's top edge (`absolute inset-x-0 top-0 z-10`, `pointer-events-none`), so growing from 3 to 5 px on hover no longer pushes the content and the card keeps its height ("el borde animado que aparece en la parte superior debe ser con posición absoluta para que cuando se aplique el hover no se hinche la tarjeta"). Every card using it is `relative` (the auction card gained it). Files: shared/lib/accent-bar.ts, features/auctions/components/auction-card.tsx, features/blog/components/post-header.tsx, shared/lib/__tests__/accent-bar.test.ts.
- **2026-11-27** (owner): The article page gets the card look ("mejora también el detalle del blog"): a breadcrumb "Blog › category" above the cover; a `rounded-3xl` cover with the date pill (bottom-left, calendar icon) and the category pills as links (bottom-right, lime → light-blue gradient) over it, and the animated accent bar on its top edge; a bold h1, a "X min de lectura" line (200 words per minute, minimum 1, computed from the blocks by `features/blog/lib/reading-time.ts`), and a left-aligned lead; body text at `text-base` in a 72ch column with lime list bullets, bold section titles with a gradient accent, and gradient dividers; previous and next as two link cards, stacked below 768px. Owner feedback (browser): "mejora la alineación a la izquierda y el interlineado aumentar": the body column starts on the header's left edge (no centring), line height 1.8, `mb-5` between paragraphs and lists, `mt-6`/`mb-2` around bold subtitles (h2/h3 or a line that is only bold), and `space-y-2` between list items. Owner: "mostrar 36 en el listado por defecto": the list shows 36 cards first (9 rows of 4, `BLOG_INITIAL_COUNT`) and each "Ver más contenido" press adds 12 (`BLOG_PAGE_SIZE`), so the 62 posts take 36 → 48 → 60 → 62. Owner: "reduce los espacios y hazlo simétrico": one 24 px vertical gap on the list page and the article page: the list section's top padding above the "Blog" h1 (`pt-6`), the intro's bottom margin (`mb-6`), the divider wrapper (`py-6` at every width), the category row's bottom padding (`pb-6`, shared `CategoryFilter`), and the article's category block (`mt-6`). Owner: "en /blog también ocupar todo el ancho del viewport y la cantidad de columnas del listado de tarjetas sería de 4": the list page drops its three 114 px side paddings (intro, divider, articles) and spans the full container; the card grid is 1 column, 2 from 640 px, 3 from 992 px, 4 from 1200 px (`gap-4`); the page size goes from 9 to 12 (12 per "Ver más contenido") so rows stay full; the featured post keeps its image and text side by side from 992 px. Owner: "reduce los espacios y que sea simétrico": one 24 px rhythm for the gap above the breadcrumb (article top padding, also from 992px, was 56 px there), lead to cover and cover to body (`mt-6` / `mb-6`); the small gaps inside the header are 8–12 px (breadcrumb to h1 12 px, h1 to meta 8 px, meta to lead 12 px). The lead stays; it repeats the first paragraph on many posts, which is content. Owner: "en el detalle el título debe ir primero, luego la imagen": the article header now reads breadcrumb, h1, reading time, lead, and then the cover (`mt-6`, with its date and category pills), so the body follows the cover; the cover keeps eager loading and high fetch priority. Owner: "el bloque de Categoría colocar al final": the category tabs move from the top of the article to its end, after the body and the previous/next cards, with `mt-8` above; the active category, the hrefs and the links are unchanged. Owner (browser): "el detalle del blog debe ocupar todo el ancho del viewport": the 228px side padding from 1200px is removed from the article and the divider, and the body column drops its 72ch cap, so the header, tabs, body and navigation span the full page width. The cover is capped at 480px tall from 992px (`object-cover`). Reading time checked on the real article "El costo oculto…" (158 words, so 1 min at 200 wpm; the helper counts every block). Also (owner): "en el detalle colocar los tabs al igual que en listado": the list's category tabs render at the top of the article, above the breadcrumb, with the post's first category as the current tab (`aria-current="page"`); the list's filter is extracted to `features/blog/components/category-filter.tsx` (links keep the scroll position only on the list). Files: features/blog/components/post-header.tsx, post-body.tsx, post-navigation.tsx, category-filter.tsx, blog-catalog.tsx, features/blog/lib/reading-time.ts, features/blog/constants.ts, app/(public)/blog/[slug]/page.tsx, and their tests.
- **2026-11-27** (owner): The whole blog card is clickable ("y que sea clickeable toda la tarjeta también") through one stretched link: "Leer más" (`stretched`) extends its hit area over the `relative` card with an `::after` overlay, and its focus ring outlines the whole card. The separate decorative image link is removed, so there is still exactly one link and one tab stop per card. Files: features/blog/components/post-card.tsx, features/blog/components/read-more-link.tsx, features/blog/__tests__/post-card.test.tsx.
- **2026-11-27** (owner): The blog grid gaps shrink to 16 px both ways (first 24 px; "reduce un poco el espacio de la grilla") (were 32 px across and 48 px down), now that each card has its own frame ("reduce los espacios de la grilla"). Files: features/blog/components/blog-catalog.tsx, features/blog/__tests__/blog-catalog.test.tsx.
- **2026-11-27** (owner): The category moves from the top-left corner tab to a pill at the image's bottom-right (same lime → light-blue gradient, `rounded-full`, truncated at 55% of the width), opposite the date pill ("y el tag de subastas a la derecha inferior de la imagen"). Files: features/blog/components/post-card.tsx, features/blog/__tests__/post-card.test.tsx.
- **2026-11-27** (owner): Blog cards get a softer frame (`border-line`, a soft diffuse shadow that deepens on hover) and the date moves onto the image as a white pill at the bottom-left with a calendar icon ("más suave el borde y mejorar el box shadow, y la fecha colócala dentro de la imagen como pastilla en la parte inferior izquierda con un ícono de fecha"). The empty 4 px meta row is gone. Files: features/blog/components/post-card.tsx, features/blog/__tests__/post-card.test.tsx.
- **2026-11-27** (owner): Blog post cards take the auction cards' look ("los cards del blog también dale el estilo que le diste a AuctionCard de subastas"): a `rounded-3xl` card with the `border-primary/25` frame and soft shadow, the shared animated accent bar on top (lime ↔ light blue, slides on hover, off with reduced motion), a full-bleed image, the category as a corner tab over the image (pastel lime → light-blue gradient, deep-blue text, like the auctions' time badge), a padded body, and a bold title. The featured post and the article header keep `CategoryBadge` as before. Files: features/blog/components/post-card.tsx, features/blog/__tests__/post-card.test.tsx.
