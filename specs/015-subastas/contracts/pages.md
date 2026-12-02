# Contract: pages, params, metadata, redirects (015)

> **Superseded 2026-11-24** (owner, spec 036 follow-up): an unknown/ended auction or malformed uid answers HTTP 404 via `notFound()`, no redirect to `/`.

## 1. Routes

| URL | File | Rendering | Status |
|---|---|---|---|
| `/subastas` | `app/(public)/subastas/page.tsx` | dynamic (awaits `searchParams`), Data Cache reads | 200 |
| `/subastas/{uid}` | `app/(public)/subastas/[uid]/page.tsx` | ISR: `generateStaticParams() → []`, `export const revalidate = 60`, `dynamicParams` default `true` | 200 |
| `/subastas/{uid}` unknown (upstream 404) or non-UUID | same | `redirect("/")` | 307 |
| `/subastas/{uid}` upstream 5xx on first render | `[uid]/error.tsx` | error UI + "Reintentar" (`reset()`) | 200 (error boundary) |
| `/subastas/{uid}/{rest…}` | `next.config.ts` redirect `source: "/subastas/:uid/:rest+"` → `/subastas`, `permanent: false` | — | 307 |

Both pages render inside `app/(public)/layout.tsx` (header, footer,
WhatsApp widget). No `loading.tsx`.

## 2. `/subastas` query params

| Param | Format | Meaning | Written by |
|---|---|---|---|
| `type` | `company\|category\|subcategory` | active filter kind | dropdown items (`<Link>`) |
| `id` | positive integer | filter id | same |
| `min`, `max` | non-negative integers | price range (USD) | slider release (`router.push`) |
| `date` | `YYYY-MM-DD` | auctions of that day | external links (header/"Subastas del día") |

- Choosing a company/category/subcategory keeps `min`, `max`, `date` and
  replaces the other filter kind.
- "Limpiar filtro" (`title="Limpiar filtro"`) → `router.replace("/subastas")`;
  shown when any param is active.
- Invalid values ignored (research R2); canonical never includes params.

## 3. Metadata

| Route | title | description | canonical | OG | JSON-LD |
|---|---|---|---|---|---|
| `/subastas` | `Subastas Online - Individual \| Pasa La Posta` | `Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.` | `${SITE_URL}/subastas` | `website`, `siteName: "Pasa la Posta"`, `locale: "es_PE"` | `ONLINE_AUCTIONS_JSON_LD` (legacy `addOnlineAuctionsSchema`, verbatim) via `serializeJsonLd` |
| `/subastas/{uid}` | `{name} \| Subasta Online - Individual` | `{name}. Subastado por {company.name}.` (sentence omitted without company) | `${SITE_URL}/subastas/{uid}` | `website`, `images: [main_image]` when present | none (follow-up) |

`generateMetadata` for an unknown uid returns `{}` (the page redirects).

## 4. Sitemap

`app/sitemap.ts` (async) appends `getAuctionSitemapEntries()`:
`/subastas` (`changeFrequency: "daily"`, priority 0.8) + one entry per
current online auction `/subastas/{uid}` (`"daily"`, 0.6, `lastModified`
= now). Upstream failure → only `/subastas`.

## 5. Page copy (verbatim, production)

| Element | Text |
|---|---|
| List heading / intro | `Subastas online` / `Lleva tu negocio más lejos con nuestras subastas online. Conecta con más compradores y amplía tus oportunidades de venta.` |
| Filter bar | `Filtrar Subasta`, `Empresa`, `Categoría`, `Limpiar filtro`, `Precio min:`, `Precio max:` |
| Empty / error | `No hay resultados` / `No pudimos cargar las subastas.` + `Reintentar` |
| Card | `¡Empieza dentro de …!`, `¡Empieza en …!` (mobile), `¡Ya inició hace …!`, `del {year} - {state}`, `{n} Visitas`, `{n} Ofertas`, `{n} Participantes`, `Subasta:`, `Garantía: USD …`, `Subastado por:`, `Precio base`, `Participar` |
| Detail header | `{n} visitas \| {n} inscritos \| {n} ofertas`, `Reservar visita` |
| Panels | `Descripción`, `Ficha técnica`, `Video del bien`, `Descargar ficha técnica`, `Operatividad : …` (`--` empty), `Modelo : …`, `Categoría : …`, `Año : …`, `Subcategoría : …`, `Marca : …` |
| Right card | `Inicia en:`, `Subasta: {date}`, `Precio base`, `{fee} del precio adjudicado`, `Garantía USD …`, `Haz tu pre-oferta`, `Oferta actual`, `Ingresar a subasta en vivo`, `He leído y acepto los` `términos y condiciones` `de la subasta.` |
| Dialogs | `Mensaje`, `Aceptar`, `Cancelar`; `Términos y condiciones`; `Saldo insuficiente` + `Ir a recargar saldo.`; `CUENTA SUSPENDIDA` + `Tu cuenta ha sido suspendida hasta el` **{end}**; `Antes de realizar una preoferta debes aceptar los términos y condiciones.`; `REQUERIMIENTOS` (016) |
| Channel | `Reconectando…`, `No pudimos conectar con la subasta.`, `Reintentar` |
| Favorites toast | `No se pudo actualizar tus favoritos.` |

> **Changed 2026-11-25** (owner): right card and dialog styles follow production's measured sizes; the terms-required alert shows Cancelar. Copy is unchanged. See Change log.

## 6. Outbound links

| Link | Target |
|---|---|
| Card image / `Participar` | `/subastas/{uid}` (`<Link>`) |
| Guest `Haz tu pre-oferta`, guest heart | `/auth/login` (returns via 014 previous-URL tracker) |
| `Ingresar a subasta en vivo` | `<a href="/en-vivo/{uid}">` (not migrated) |
| `Ir a recargar saldo.` | `<a href="/admin/recargar-saldo">` (not migrated) |
| `Reservar visita` | `https://wa.me/51965942141`, new tab |
| `Descargar ficha técnica` / `Video del bien` | `data_sheet` / `video_url`, new tab |
