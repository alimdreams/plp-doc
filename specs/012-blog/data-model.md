# Data Model: "Blog"

All article data is static (research R1). Only the partner logos are remote.

## BlogCategory

| Field | Type | Rule |
|---|---|---|
| `slug` | `string` | `"subastas"`, `"video"`; used in `?categoria=` |
| `name` | `string` | `"Subastas"`, `"Video"` |

`BLOG_CATEGORIES` keeps production's order.

## BlogPost

| Field | Type | Rule |
|---|---|---|
| `slug` | `string` | unique, kebab-case; the article address `/blog/{slug}` |
| `title` | `string` | non-empty, trimmed |
| `image` | `string` | `/images/blog/{file}`; the file exists in `public/` |
| `publishedAt` | `string \| null` | ISO `yyyy-MM-dd`; `null` for ids 28 and 59–62 |
| `excerpt` | `string` | trimmed plain text (lead) |
| `categorySlugs` | `readonly string[]` | each a `BlogCategory.slug`; `[]` for ids 59–62 |
| `blocks` | `readonly BlogPostBlock[]` | may be empty (id 60) |

`BLOG_POSTS` keeps production's order (ids 1 → 62); the order is the
contract for featured, grid, previous/next and "latest".

### BlogPostBlock (discriminated by `type`)

| `type` | Fields | Rendered as |
|---|---|---|
| `"text"` | `html: string` | sanitized rich text (`sanitizeArticleHtml`) |
| `"title"` | `title: string` | `h2` |
| `"divider"` | — | 1px rule |

## BlogPostSummary (what cards and the client grid receive)

`Pick<BlogPost, "slug" | "title" | "image" | "excerpt">` plus
`date: string | null` (`dd/MM/yyyy`, via `formatPublicationDate`) and
`category: BlogCategory | null` (the first valid category, as Angular's
`categories[0]`). Built by `toPostSummary(post)`.

## PostNeighbors

`{ previous: BlogPostSummary | null; next: BlogPostSummary | null }` from
`getPostNeighbors(slug)` (list order).

## PartnerLogo

| Field | Type | Rule |
|---|---|---|
| `src` | `string` | non-empty `companies.logos[].logo` from `GET /home/1/` |

State: `SectionState<PartnerLogo[]>` — `success` (≥1 logo), `empty`,
`error` (never thrown). Only `success` renders.

## Derived rules (`features/blog/lib/posts.ts`)

- `filterPostsByCategory(posts, slug)`: `slug === null` → all; otherwise
  posts whose `categorySlugs` include `slug` (exact match).
- `getLatestPosts(n = 6)`: last `n` posts, newest (highest index) first.
- `getPostBySlug(slug)`: post or `undefined`.
- `getFeaturedPost()`: the first post.
- Paging: `visible = filtered.slice(0, page * 9)`; `hasMore = visible.length < filtered.length`.
- Marquee repeat: 1 logo → ×12 (−50%, 24 s); 2–3 → ×6 (−50%, 24 s);
  4–6 → ×3 (−33.33%, 18 s); ≥7 → ×2 (−50%, 36 s).
