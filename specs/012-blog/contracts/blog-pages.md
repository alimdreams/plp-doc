# Contract: blog pages

## 1. `/blog`

- Static (ISR 1 h because of the logos fetch). No `loading.tsx`.
- Metadata: title `Blog | Pasalaposta`; description `Pasa La Posta, nació
  el 13 de Junio del 2015 y es la primera plataforma de subastas online en
  el Perú que ofrece oportunidades para adquirir a precio de oportunidad.`;
  canonical `{SITE_URL}/blog`; OG `website`, same title/description/url,
  `siteName` "Pasa la Posta", `locale` `es_PE`.
- JSON-LD (always present):
  `{ "@context": "https://schema.org", "@type": "Blog", "name": "Blog de
  Pasa la Posta", "url": "{SITE_URL}/blog", "publisher": { "@type":
  "Organization", "name": "Pasa la Posta", "url": "{SITE_URL}" } }`.
- Order of content: intro (`h1` "Blog"), featured post, divider, catalog
  (chips + grid + "Ver más contenido" | "No hay resultados"), `BannerCta
  community`, logo strip (success only).
- Query: `categoria` (first value, exact slug). Anything else ignored.
- Served HTML: featured + first 9 unfiltered cards.

## 2. `/blog/[slug]`

- `generateStaticParams` → 62 slugs; `dynamicParams = false` → other slugs
  404 (site not-found page).
- Metadata: title = post title; description = excerpt; canonical
  `{SITE_URL}/blog/{slug}`; OG `article` with title, description, url,
  `images: [{SITE_URL}{image}]`, `publishedTime` (ISO) when known.
- JSON-LD `BlogPosting`: `headline`, `description`, `image` (absolute),
  `url`, `mainEntityOfPage` (url), `datePublished` (when known),
  `isPartOf` `{ "@type": "Blog", "name": "Blog de Pasa la Posta", "url":
  "{SITE_URL}/blog" }`, `publisher` Organization.
- Content: cover, badge links (`/blog?categoria={slug}`), `h1` title,
  lead, body blocks, previous/next nav (≥768px; `aria-label` "Artículo
  anterior: {title}" / "Artículo siguiente: {title}"), divider, "Las
  últimas noticias de la semana" (`h2`) + carousel of 6 cards, `BannerCta
  community`, logo strip.

## 3. Sitemap (`app/sitemap.ts`)

- `{SITE_URL}/blog`: `weekly`, priority 0.5.
- `{SITE_URL}/blog/{slug}` × 62: `yearly`, priority 0.4, `lastModified` =
  `publishedAt` (as a `Date`) when known, omitted otherwise.

## 4. Links into the blog (already present, unchanged)

`features/layout/constants.ts` ("Noticias" in the main menu, "Blog" in the
footer) and `features/layout/components/contact-shortcuts.tsx` ("Blog").
