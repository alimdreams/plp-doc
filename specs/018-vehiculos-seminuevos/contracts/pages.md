# Contract: page, params, metadata, copy, sitemap (018)

## 1. Route

| URL | File | Rendering | Status |
|---|---|---|---|
| `/vehiculos-seminuevos` | `app/(public)/vehiculos-seminuevos/page.tsx` | dynamic (awaits `searchParams`), Data Cache read (60 s) | 200 (also when the collection read fails: error state inside the page) |
| `/vehiculos-seminuevos/{anything}` | none | Next's not-found handling | 404 |

No `loading.tsx`, no `error.tsx` (the read never throws). Already linked
from the main menu ("Vehículos → Vehículos seminuevos",
`features/layout/constants.ts`); no menu change.

## 2. Query params

| Param | Values | Effect |
|---|---|---|
| `company` | a company key present in the collection (slug, else name) | only that company's items |
| `min`, `max` | non-negative integers, `min ≤ max`, clamped to the bounds | items with `min ≤ base price ≤ max`; the full range = no filter |
| anything else (`type`, `id`, `date`, `page`, …) | — | ignored |

Invalid or unknown values are dropped individually. Links and
navigations serialise as `company, min, max` (e.g.
`/vehiculos-seminuevos?company=rimac-seguros&min=3000&max=60000`).
"Limpiar filtro" → `router.replace("/vehiculos-seminuevos")` (company and
price reset, FR-010). Company menu items are `<Link>`s (crawlable); the
price applies on slider release.

## 3. Metadata

| Field | Value |
|---|---|
| title | `Vehículos seminuevos \| Pasa La Posta` |
| description | `Bienvenido a Pasa La Posta! La Mejor plataforma de subastas online de carros, camiones, chatarra, maquinaria pesada, etc.` |
| canonical | `${SITE_URL}/vehiculos-seminuevos` (never with params) |
| Open Graph | `{title, description, url: canonical, siteName: "Pasa la Posta", locale: "es_PE", type: "website"}` |
| JSON-LD | none |

## 4. Layout and copy (server-rendered, in order)

1. Banner: 0 banners → none; ≥ 1 → home `HeroBanner` swiper
   carousel (always, also for one banner; no wrapper).
2. Section `max-w-[1440px] px-4 min-[768px]:px-6 min-[1200px]:px-12` (015
   container), inside `ListPendingBoundary`:
   - filter bar, **only when the collection has items** (before
     filtering): `h4` "Filtrar por empresa"; company menu (label "Empresa"
     or the chosen company's name; options `{name}` + `({count})`); "Limpiar
     filtro" X when a filter is active; price range (015 `PriceRange`) when
     the bounds exist;
   - `h2` "Vehículos seminuevos" (015 heading classes), then `p` subtitle
     only when the service sends one; **no intro paragraph**;
   - error → "No pudimos cargar las subastas." + "Reintentar"; no items
     (none, or none matching) → "No hay resultados"; otherwise the grid
     (015 grid classes: 1/2/3/4 columns at <768/768/992/1200 px), cards in
     service order.
3. Home `RegisterCta` + `BrandsSection` (`fetchHomeCta()`), in the same
   wrapper as `/subastas` (`max-w-[1440px] … pb-12`), in every state.

Card per item kind: data-model §2 table.

## 5. Sitemap

`app/sitemap.ts` appends `getCollectionSitemapEntries(now)`:
`{url: "${SITE_URL}/vehiculos-seminuevos", changeFrequency: "daily",
priority: 0.8, lastModified: now}` — list path only (items are listed
under their own kind by 015–017).
