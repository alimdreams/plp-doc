# Contract: page, params, metadata, copy, sitemap (019)

Identical to 018 `contracts/pages.md` with:

## 1. Route

| URL | File | Rendering | Status |
|---|---|---|---|
| `/vehiculos-siniestrados` | `app/(public)/vehiculos-siniestrados/page.tsx` | dynamic (awaits `searchParams`), Data Cache 60 s | 200 (also on read failure) |
| `/vehiculos-siniestrados/{anything}` | none | not-found | 404 |

Menu link exists already (`features/layout/constants.ts`, id
`vehiculos-siniestrados`); no change.

## 2. Query params

`company`, `min`, `max` exactly as 018 §2; everything else ignored.

## 3. Metadata

| Field | Value |
|---|---|
| title | `Vehículos siniestrados \| Pasa La Posta` |
| description | `Bienvenido a Pasa La Posta! La Mejor plataforma de subastas online de carros, camiones, chatarra, maquinaria pesada, etc.` |
| canonical | `${SITE_URL}/vehiculos-siniestrados` (never with params) |
| Open Graph | `{title, description, url: canonical, siteName: "Pasa la Posta", locale: "es_PE", type: "website"}` |
| JSON-LD | none |

## 4. Layout and copy

018 §4 with heading `h2` "Vehículos siniestrados". The banner is always
home's `HeroBanner` swiper (also for one banner; none for zero banners or
an error).

## 5. Sitemap

`getCollectionSitemapEntries(now)` now returns two entries
(`/vehiculos-seminuevos`, `/vehiculos-siniestrados`), `daily`, 0.8.
