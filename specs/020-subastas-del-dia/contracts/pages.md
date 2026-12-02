# Contract: page, params, metadata, copy, sitemap (020)

Identical to 018 `contracts/pages.md` with:

## 1. Route

| URL | File | Rendering | Status |
|---|---|---|---|
| `/subastas-del-dia` | `app/(public)/subastas-del-dia/page.tsx` | dynamic (awaits `searchParams`), Data Cache 60 s | 200 (also on read failure) |
| `/subastas-del-dia/{anything}` | none | not-found | 404 |

Menu link exists already (`features/layout/constants.ts`, id
`subastas-del-dia`); no change.

## 2. Query params

`company`, `min`, `max` exactly as 018 §2; everything else ignored.

## 3. Metadata

| Field | Value |
|---|---|
| title | `Subastas del día \| Pasa La Posta` |
| description | `Bienvenido a Pasa La Posta! La Mejor plataforma de subastas online de carros, camiones, chatarra, maquinaria pesada, etc.` |
| canonical | `${SITE_URL}/subastas-del-dia` (never with params) |
| Open Graph | `{title, description, url: canonical, siteName: "Pasa la Posta", locale: "es_PE", type: "website"}` |
| JSON-LD | none |

## 4. Layout and copy

018 §4 with heading `h2` "Subastas del día". Cards are per item kind (type 1 -> `/subastas/{uid}`, 2 -> `/subastas-sobre-cerrado/{uid}`, 3 -> `/subastas-multiples/{uid}`, else online); no `end_hour` window is added. The banner is always
home's `HeroBanner` swiper (also for one banner; none for zero banners or
an error).

## 5. Sitemap

`getCollectionSitemapEntries(now)` now returns three entries
(`/vehiculos-seminuevos`, `/vehiculos-siniestrados`, `/subastas-del-dia`), `daily`, 0.8.
