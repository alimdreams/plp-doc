# Contract: Revalidation Catalog

The backend names **content identifiers** (primary) and, optionally, individual **pages**. Each
identifier expires the listed cache tags (`revalidateTag(tag, { expire: 0 })`). Every page that reads
those tags rebuilds on its next request. Pages not listed keep their cache.

Tags are owned by the feature that fetches them. The site imports the same constants, so this table is
generated from code truth (research R8). Adding a content type later means adding a row here and an
entry in `features/revalidation/catalog.ts`. The endpoint does not change.

## Content identifiers

| `content` | Params | Tags expired | Warmable fixed pages | Not warmable (families / private) | Window | Backend trigger (suggested) |
|---|---|---|---|---|---|---|
| `about` | — | `about-content` | `/quienes-somos` | — | 3600 s | About-us page saved |
| `terms` | — | `terms-content` | `/terminos-y-condiciones` | — | 3600 s | Terms text saved |
| `participate` | — | `participate-content` | `/como-participar` | — | 3600 s | How-to-participate content saved |
| `social-support` | — | `social-support-content` | `/apoyo-social` | — | 3600 s | Social support content saved |
| `contact` | — | `contact-content` | `/contacto`, `/contacto/gracias` | — | 3600 s | Contact content saved |
| `register` | — | `register-content` | `/registrarse` | `/registrarse/gracias/{type}` | 3600 s | Register page content saved |
| `register-occupations` | — | `register-occupations` | `/registrarse` | `/api/occupations` (dynamic) | 3600 s | Occupation catalog changed |
| `want-to-sell` | — | `want-to-sell-content` | — | `/quiero-vender/paso/{step}` (guarded), `/quiero-vender/gracias/{type}` | 3600 s | Want-to-sell content saved |
| `complaints-book` | — | `complaints-book-options` | `/libro-de-reclamaciones` | — | 3600 s | Complaint options changed |
| `blog-partner-logos` | — | `blog-partner-logos` | `/blog` | `/blog/{slug}` | 3600 s | Partner logos changed |
| `home-listings` | — | `home-listings` | `/`, `/subastas`, `/subastas-sobre-cerrado`, `/subastas-multiples`, `/subastas-del-dia`, `/vehiculos-seminuevos`, `/vehiculos-siniestrados` | — | 60 s | Home banners, featured auctions, register banner or brand logos changed |
| `auction-list` | `family` | `auctions:{family}:list` | list page of `family`, `/sitemap.xml` | filtered list URLs | 60 s (sitemap 3600 s) | Auction created, published, unpublished or reordered |
| `auction-filters` | `family` | `auctions:{family}:filters` | list page of `family` | — | 60 s | Categories or companies of a family changed |
| `auction-detail` | `family`, `uid` | `auction:{family}:{uid}` | detail page of `family` + `uid` | — | 60 s | Auction data edited. Multiple room isolated: own cache entry + tag, owner 2026-11-24 |
| `auction-testimonials` | — | `auctions:comments` | — | every auction detail page | 3600 s | Testimonials changed |
| `auction-collection` | `collection` | `auctions:collection:{collection}` | page of `collection` | filtered collection URLs | 60 s | Collection membership or banner changed |
| `auction-company` | `companyId` | `auctions:company:{companyId}` | — | `/api/auctions/company/{id}` (dynamic, read by the multiple detail header) | 300 s | Company terms or data changed |

### Parameter values

| Param | Values | Mapping |
|---|---|---|
| `family` | `online`, `sealed`, `multiple` | list page: `/subastas`, `/subastas-sobre-cerrado`, `/subastas-multiples`; detail: `<list page>/{uid}` |
| `uid` | lowercase UUID | must be the uid used in the public URL |
| `collection` | `seminuevos`, `siniestrados`, `today` | `/vehiculos-seminuevos`, `/vehiculos-siniestrados`, `/subastas-del-dia` |
| `companyId` | positive integer | — |

## Allowed `pages`

Fixed paths: `/`, `/quienes-somos`, `/terminos-y-condiciones`, `/como-participar`, `/apoyo-social`,
`/contacto`, `/contacto/gracias`, `/registrarse`, `/libro-de-reclamaciones`, `/blog`, `/subastas`,
`/subastas-sobre-cerrado`, `/subastas-multiples`, `/subastas-del-dia`, `/vehiculos-seminuevos`,
`/vehiculos-siniestrados`, `/sitemap.xml` (17).

Patterns: `/subastas/{uid}`, `/subastas-sobre-cerrado/{uid}`, `/subastas-multiples/{uid}`.

A `pages` entry only rebuilds that page's own render (`revalidatePath`). It does **not** refresh shared
data used elsewhere. Prefer content identifiers. Use `pages` when only one page's render is wrong.

## Never targets (FR-013)

Session, balance, favorites, live and room state, `/admin/**`, `/auth/**`, `/api/**`, `/en-vivo/**`,
`/sala-subasta-multiple/**`. These are never cached for everyone.

**Owner decision (2026-11-24):** `/admin/**`, `/en-vivo/**` and `/sala-subasta-multiple/**` are excluded from
feature 036 entirely. The `profile-avatars` identifier was removed (it only affected `/admin/perfil`), so the
catalog has 17 identifiers. `pages` entries under these prefixes are rejected with 400 (case-insensitive and
percent-decoded), no catalog entry lists them as affected or warmable (tested), and no revalidate-on-visible
wrapper is mounted there. The multiple room's lot read (`features/multiple-auction-room/server/room-reads.ts`) sends the header
`X-PLP-Cache-Scope: multiple-room` and carries the room-only tag `multiple-room:lot:{uid}` (defined in
`features/multiple-auction-room/constants.ts`), so it has its own Data Cache entry and no catalog tag reaches it.
Reason: the Data Cache key covers URL and headers but not tags, so the former shared entry with
`auction:multiple:{uid}` would have been refreshed by on-demand revalidation. Static repository pages
(`/preguntas-frecuentes`, `/politica-de-privacidad`, `/blog/{slug}` bodies) change only on deploy.
