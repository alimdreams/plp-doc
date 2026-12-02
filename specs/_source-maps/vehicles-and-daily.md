# Source map — legacy Angular "vehículos seminuevos", "vehículos siniestrados" and "subastas del día"

> Purpose: self-contained reference for writing speckit specs 018 (vehículos seminuevos), 019 (vehículos siniestrados) and 020 (subastas del día).
> Written 2026-09-25. Legacy repo: `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend` (paths below are relative to `src/`).
> Production survey: www.pasalaposta.com with Playwright (headless, desktop 1440×900 and mobile 390×844), GET only. Every non-GET was intercepted and aborted (only GA4 `g/collect` beacons). No login, no clicks, nothing submitted. API shapes fetched with `curl` GET, no auth header.
> Path aliases in the legacy repo: `@app/*` = `src/app/main/core/*`, `@core/*` = `src/@core/*`.
> Companion map: `specs/_source-maps/auctions.md` (015–017). Section numbers below cross-reference it as "auctions map §N".

---

## 0. TL;DR

- **The three modules are one page.** Each `index.module.ts` is ~30 lines: it routes `''` to the shared `VehiclesPageComponent` (`app/main/modules/front/vehicles-page/`) and provides a `VEHICLES_PAGE_CONFIG` token with 3 values: `routePath`, `defaultTitle` and an `endpoint`. Nothing else differs.
- **List-only landing pages. No detail routes, no pagination, no URL filters.** Each page does one `GET` and renders: banner carousel, company + price filter (client-side only), a heading, a card grid, an optional register CTA, a brands strip.
- **Different endpoints from the auctions module.** `/seminuevos/`, `/siniestrados/`, `/today/`. They are *not* `/products/?subcategory=…`. They return a flat, non-paginated envelope `{page_title, title, sub_title, banners[], banner, banner_mobile, companies[], pricing, items[]}`. Items have the same shape as `/products/` list items.
- **Cards reuse the auctions card and the auctions detail routes.** The legacy renders `<app-auction>` without `auctionType`, so the card defaults to `online` and **every** card links to `/subastas/{uid}`. That is a real bug on `/subastas-del-dia`: it mixes `type: 1` (online) and `type: 3` (multiple) items, and `GET /products/{multiple-uid}/` returns 404 (verified).
- **Prod state on 2026-09-25**: `/vehiculos-seminuevos` and `/vehiculos-siniestrados` are **empty** ("No hay resultados", banner only). `/subastas-del-dia` has **6 items** (3 online Pacífico Seguros items at 2:00/2:10/2:20 PM, 3 multiple items at 3:00/4:00 PM).
- **Per module:**
  - **018 `/vehiculos-seminuevos`**: `GET /seminuevos/`. Empty on prod. Reuse verdict: *not* a new `AUCTION_KINDS` entry and not a filtered view of an existing kind. It is a new, small "curated collection" page that reuses the auctions card, list states and filter widgets.
  - **019 `/vehiculos-siniestrados`**: `GET /siniestrados/`. Empty on prod. Same verdict: one more collection config on top of 018.
  - **020 `/subastas-del-dia`**: `GET /today/`. Populated, mixed kinds. Same page plus per-item kind routing (`type` → `/subastas/…` or `/subastas-multiples/…`). The same bug exists in plp-fend's home "Subastas del día" tab (§7).
- Home already consumes the same three lists through `GET /menu-filter/` (`features/home` category tabs). `/menu-filter/.today` holds the same 6 uids as `/today/` (different order).

---

## 1. Routing, route-level SEO, shell

`app/app-routing.module.ts` (lines 238–273):

| Path | Route `data.title` | Route `data.description` | Module |
|---|---|---|---|
| `vehiculos-siniestrados` | `Vehículos siniestrados \| Pasa La Posta` | `Bienvenido a Pasa La Posta! La Mejor plataforma de subastas online de carros, camiones, chatarra, maquinaria pesada, etc.` | `main/modules/front/vehiculos-siniestrados/index.module` |
| `vehiculos-seminuevos` | `Vehículos seminuevos \| Pasa La Posta` | same generic text | `main/modules/front/vehiculos-seminuevos/index.module` |
| `subastas-del-dia` | `Subastas del día \| Pasa La Posta` | same generic text | `main/modules/front/subastas-del-dia/index.module` |

Each child module has a single route: `'' → VehiclesPageComponent`. There is **no `:id` route** and no `'**'` redirect inside the module. Unknown sub-paths fall through to the app-level `'**' → ''` (home).

SEO:
- Title and description are set client-side by `AppComponent.initSeoMeta()` → `MetaService._init({title, description})` (`@core/services/meta.services.ts`), from the deepest route's `data`. Confirmed on prod for all three pages (desktop and mobile).
- **Canonical**: prod renders `<link rel="canonical" href="https://www.pasalaposta.com/">` on all three pages. It is the static `index.html` canonical, never updated, so every SPA page claims the home page as canonical (legacy SEO bug). plp-fend should emit a self-canonical like `auctionListMetadata` does.
- **JSON-LD**: none. `@core/services/schema.service.ts` has no call for these routes (its only "vehiculos" URLs are `/subastas-online/vehiculos-livianos/…` in the Organization/catalog schema, unrelated paths). Prod rendered zero `application/ld+json` scripts on these pages.
- **OG tags**: none.
- **Sitemap**: legacy `src/sitemap.xml` and `scripts/generate-sitemap.js` do not list these 3 paths. plp-fend `app/sitemap.ts` only lists the auctions kinds.

Navigation (entry points):
- Legacy desktop navbar (`layout/mock/navbar.ts` id 4 `Vehículos`, `layout/components/navbar/index.component.ts` dropdown `4`): `Vehiculos seminuevos` → `/vehiculos-seminuevos`, `Vehiculos siniestrados` → `/vehiculos-siniestrados`, `Subastas del dia` → `/subastas-del-dia`, each with the description `Lleva tu negocio más lejos con nuestras subastas online.`
- Legacy mobile menu (`layout/components/menu-mobile/index.component.ts:38-57`) has the seminuevos/siniestrados URLs **swapped**. plp-fend already fixed this in `features/layout/constants.ts` (`NAV_ITEMS` id `vehiculos`), so the nav links to the 3 routes already exist in plp-fend and currently 404.
- Shell: `<app-toolbar>`, `<app-footer>`, `<app-menu-mobile>` = plp-fend's shared layout (`features/layout`).

---

## 2. Data layer

### 2.1 Endpoints (`main/core/services/api/api.service.ts:274-284`)

| Module | ApiService key | HTTP | URL (base `environment.api` = `https://api.pasalaposta.com/api`) |
|---|---|---|---|
| seminuevos | `vehiculosSeminuevos.uri()` | GET | `/seminuevos/` |
| siniestrados | `vehiculosSiniestrados.uri()` | GET | `/siniestrados/` |
| subastas del día | `subastasDelDia.uri()` | GET | `/today/` |

- **One call per page load. No query params are sent.** No filters endpoint, no `/home/1/` call, no comments, no visit POST. Prod network log confirms exactly one API request per page (§9).
- These are **not** the auctions endpoints (`/products/`, `/sealed/`, `/multiple/`, `/categories-filter/*`). They are curated backend collections. The response already includes its own `companies` and `pricing` (the equivalent of `/categories-filter/`), but no `categories`.
- Query params are **ignored** by the backend (verified on `/today/` with `?company=…`, `?min=&max=`, `?page=2`, `?date=2026-09-26`: all returned the same 6 items). `/seminuevos/?page=2` returns 200 with the same (empty) body, not DRF's 404 "Página inválida.". So: no server-side filtering, no pagination.
- No auth required. Response header `vary: Origin, Cookie`; with a bearer token `liked` presumably holds the favorite id (guest → `false`), same as the auctions lists.
- Dev-only mock layer: `main/core/mock/mock-api.*` intercepts `/siniestrados/`, `/seminuevos/`, `/today/` and `/menu-filter/` when not in production. `MOCK_API_CONFIG.globalEnabled = false`. The mock data files (`mock-data/vehiculos-*.data.ts`, `subastas-del-dia.data.ts`) use an **older DRF-wrapped shape** (`{count,next,previous,results:[{page_title, banner, empresas, subastas:{titulo, subtitulo, items}, register, precios}]}`). That is why the service normalizes two shapes.

### 2.2 `vehicles-page.service.ts` — `VehiclesPageService.get()`

Mapping (tolerant of both the old and the current shape):

| Output | Source (first match wins) |
|---|---|
| `data` | `response.results[0]` if `results` is non-empty, else `response` |
| raw items | `data.items` → `data.subastas.items` → `[]`, then each `new Auction(item)` (`@app/models/auction.model.ts`, see auctions map §2.3; it crashes on null `category`/`subcategory`/`operation_state`/`fee`/`auction_media`/`company`) |
| `subastas` | `data.subastas` or `{titulo: data.title \|\| data.page_title \|\| '', subtitulo: data.sub_title \|\| '', items}` |
| `banners` | `data.banners[]` → `data.banner[]` (array) → `[{image: data.banner, image_mobile: data.banner_mobile}]` → `[]` |
| `pageTitle` | `data.pageTitle \|\| data.page_title \|\| data.title \|\| ''` (**unused in the template**) |
| `empresas` | `data.empresas \|\| data.companies \|\| []` |
| `register` | `data.register \|\| {}` (prod never sends `register`) |
| `precios` | `data.precios \|\| data.pricing \|\| {min:0, max:0}` |

Error handling: `subscribe(..., reject)`; the component has no `.catch`. On an HTTP error the skeletons stay forever (no error UI).

### 2.3 `vehicles-page.component.ts` — state and client-side filtering

- `init()`: calls `get()`, stores `allItems`, `hasAuctions = allItems.length > 0`, `register = new Register(register)`, and resolves the price range.
- `resolvePriceRange(prices, items)`:
  - `min = Number(prices.min)`, `max = Number(prices.max)`. If not finite, it falls back to the min/max of `items[].base_price`, then to `0` / `min`.
  - If `min === max`, it widens the range by `max(round(max*0.2), 100)` on both sides (min clamped at 0).
  - Quirk: `pricing.max: null` → `Number(null) === 0` is finite, so the item fallback never runs for `null`. It only matters when items exist, which has not happened with `max: null` on prod.
- `filter(item, type)`: `type === 'company'` stores `item.name`; an empty type (from the filter's clear X) resets it.
- `onChange({value, highValue})` stores the price range.
- `applyFilters()`: filters `allItems` by `auction.company?.name === selectedCompanyName` **and** `base_price` within `[min, max]` (currency ignored: PEN and USD prices are compared on one axis). No refetch, no URL change.
- `isDesktop` is subscribed but unused in the template.

### 2.4 Real response shapes (prod, 2026-09-25, trimmed)

`GET /seminuevos/` (200, 392 bytes) — **empty**:
```json
{"page_title":"Vehiculos seminuevos",
 "banners":[{"image":"https://plp-statics.s3.amazonaws.com/page/seminuevos/banner-EXCLUSIVO_PANDERO.webp",
             "image_mobile":"https://plp-statics.s3.amazonaws.com/page/seminuevos/banner-phone-_PANDERO_EXCLUSIVO.webp"}],
 "banner":null,"banner_mobile":null,
 "title":"vehículos seminuevos","sub_title":null,
 "companies":[],"pricing":{"min":0,"max":null},"items":[]}
```

`GET /siniestrados/` (200, 423 bytes) — **empty**, same keys:
```json
{"page_title":"Vehículos siniestrados",
 "banners":[{"image":"https://plp-statics.s3.amazonaws.com/page/siniestrados/banner-pc-_PAC%C3%8DFICO_EXCLUSIVO_FINAL.webp",
             "image_mobile":"https://plp-statics.s3.amazonaws.com/page/siniestrados/banner-phone-_PAC%C3%8DFICO_EXCLUSIVO.webp"}],
 "banner":null,"banner_mobile":null,
 "title":"vehículos siniestrados","sub_title":null,
 "companies":[],"pricing":{"min":0,"max":null},"items":[]}
```
Note: `page_title` "Vehiculos seminuevos" has no accent, `title` is lowercase. The page renders `title` verbatim (lowercase) as the `h2`.

`GET /today/` (200, 13.8 KB) — **6 items**:
```json
{"title":"Subasta del día","page_title":"Subasta del día","sub_title":null,
 "banner":null,"banner_mobile":null,
 "banners":[{"image":"https://plp-statics.s3.amazonaws.com/page/subastasdeldia/banner-pc-_SDD_03_JULIO.webp",
             "image_mobile":"https://plp-statics.s3.amazonaws.com/page/subastasdeldia/banner-phone-_SDD_03_JULIO.webp"}],
 "pricing":{"min":3200.0,"max":11250.0},
 "companies":[{"name":"287° SUBASTA PACIFICO   SEGUROS","slug":"280-subasta-pacifico-seguros"},
              {"name":"1° SUBASTA SANTA ELENA","slug":"1-subasta-santa-elena"},
              {"name":"5° SUBASTA COOPERATIVA DE AHORROS Y CREDITOS SAN CRISTOBAL DE HUAMANGA","slug":"5-subasta-cooperativa-de-ahorros-y-creditos-san-cr"}],
 "items":[{ /* identical keys to a /products/ list item, see auctions map §2.4 */
   "uid":"34a5646d-3bb2-4916-bbe3-0100f37c0f8c","id":4573,"name":"TOYOTA YARIS DEL 2014 PLACA F7A474",
   "warranty_price":200,"year":null,"operation_state":{"name":"Salvamento"},
   "date_hour":"2026-09-25 14:00:00","end_hour":null,"base_price":3200,
   "auction_media":{"video_url":null,"data_sheet":"https://…pdf","main_image":"https://…webp","images":[{"image":"…"}]},
   "participants":1,"total_offers":1,
   "category":{"name":"Vehículos livianos","description":"Vehículos livianos"},
   "subcategory":{"name":"Siniestrados","description":"Siniestrados"},
   "brand":null,"model":null,"color":null,"fee":{"name":"Comisión del 6%"},
   "company":{"name":"287° SUBASTA PACIFICO   SEGUROS","slug":"280-subasta-pacifico-seguros","logo":"https://…webp",
              "description":"25 SETIEMBRE / 2:00 PM - VEHICULOS SINIESTRADOS","menu_type":"online","order":89},
   "liked":false,"visits":985,"currency":"USD","visibility":1,"type":1,"auction_state":2,
   "streaming_url":null,"lot_number":1}]}
```

Item keys (all 6 items): `auction_media, auction_state, base_price, brand, category, color, company, currency, date_hour, end_hour, fee, id, liked, lot_number, model, name, operation_state, participants, streaming_url, subcategory, total_offers, type, uid, visibility, visits, warranty_price, year`. This is exactly the `/products/` list item, so `mapAuctionItem` (plp-fend) maps it as-is.

The 6 `/today/` items:

| uid (prefix) | name | `type` | `company.menu_type` | `date_hour` | `end_hour` | base | sub / state |
|---|---|---|---|---|---|---|---|
| `34a5646d` | TOYOTA YARIS DEL 2014 PLACA F7A474 | 1 | online | 2026-09-25 14:00:00 | null | 3200 | Siniestrados / Salvamento |
| `ba0ebba3` | HYUNDAI H100 DEL 2024 PLACA CBK731 | 1 | online | 14:10 | null | 8000 | Siniestrado / Salvamento |
| `529626a3` | SUBARU FORESTER DEL 2017 PLACA AWL037 | 1 | online | 14:20 | null | 4000 | Siniestrados / Salvamento |
| `01069f3a` | CHANGAN - ALSVIN DEL 2022 - PLACA CDG383 | **3** | multiple | 15:00 | 16:00:00 | 3444 | Automóvil / Usado |
| `d7ebb449` | MG - MG 5 DEL 2023 - PLACA Z7G151 | **3** | multiple | 15:00 | 16:00:00 | 5163 | Automóvil / Usado |
| `f0142cb6` | CAMION HINO DUTRO AWR846 DEL 2017 - USADO | **3** | multiple | 16:00 | 17:00:00 | 11250 | Camión / Usado |

All are "today" in Lima (2026-09-25). All currencies are USD. No `type: 2` (sealed) item was observed, so whether `/today/` can include sealed auctions is unknown.

Differences vs. the auctions filter options (`/categories-filter/*`, auctions map §2.4):
- `companies[]` here has only `{name, slug}`: **no `id`, no `qty`, no `logo`**. `/categories-filter/` companies have all of these.
- No `categories[]`.
- `pricing.max` can be `null` (seminuevos, siniestrados).

Kind resolution check (GET):
- `GET /products/01069f3a-…/` (a `type: 3` item) → **404** `{"detail":"No encontrado."}`.
- `GET /multiple/01069f3a-…/` → 200, `type: 3`.
- `GET /products/34a5646d-…/` (a `type: 1` item) → 200.

`GET /menu-filter/` (home category tabs, already consumed by plp-fend home): keys `companies, seminuevos, siniestrados, today`. On 2026-09-25: `seminuevos: []`, `siniestrados: []`, `today`: the same 6 uids as `/today/` (order differs), 12 companies with `{id, name, slug, qty, logo, menu_type, description}` (a global list, not today's).

---

## 3. Shared components used

| Component | Source | Inputs used here | Notes |
|---|---|---|---|
| `app-banner` | `@core/components/banner` | `[banners]` | Swiper carousel with prev/next arrows (shown even for a single slide). `image` on desktop, `image_mobile` below `isDesktop`. The template supports `banner.url` + button, but these responses have no url/text. |
| `app-filter` | `main/modules/front/auctions/components/filter` (the auctions filter, auctions map §4.2) | `title='Filtrar por empresa'`, `loading=!LOADING.FILTERS`, `companies`, `categories=[]`, `minValue`, `maxValue`, `filter`, `handleSlide` | The category dropdown (2nd `.category-btn`) is hidden by `vehicles-page.component.scss` (`::ng-deep … .category-btn:nth-child(2) {display:none}`). Rendered only when `hasAuctions`. |
| `app-auction` / `app-auction-skeleton` | `@app/components/auction` (auctions map §4.3) | `[isLazyLoad]="true"`, `[auction]` only | No `auctionType` → default `'online'`: offers/participants shown, heart shown, `Empieza` wording, and `go()` navigates to `/subastas/{uid}` for every item. |
| `app-banner-cta` | `@core/components` | `register.*`, `schemeColor="primary"` | Rendered only if `register.register_title`. Prod responses never include `register`, so it **never renders** on prod. Note: `primary` scheme here vs `secondary` on the auctions lists. |
| `app-brands-section` | `@app/components/brands-section` | `[brands]="companies"` | Rendered when `companies.length`. It renders `logo.logo` images, but these `companies` have no `logo` → on `/subastas-del-dia` prod shows the heading and intro with **no logos** (confirmed in the screenshot). |

Modules imported but unused in the template: `AppCountdownModule`, `MatSnackBarModule`, `MatIconModule`, `LazyLoadImageModule` (used indirectly by the card).

---

## 4. Page layout and copy (identical for the 3 modules)

### 4.1 Layout

```
<app-toolbar>
<app-banner [banners]>                               (full-width carousel, arrows)
section.featured-auctions > main.featured-auctions__wrapper
  <app-filter *ngIf="hasAuctions" title="Filtrar por empresa" …>   (company dropdown + price slider)
  .featured-auctions__content
    .featured-auctions__title
      h2  {{ auctionsSection.titulo || config.defaultTitle }}
      p   {{ auctionsSection.subtitulo }}            (only if truthy; null on prod)
    loading → ul.auction-list of 4 × <app-auction-skeleton>
    loaded  → ul.auction-list of <app-auction> cards
    empty   → <p class="auction-list__no-results">No hay resultados</p>
<app-banner-cta *ngIf="register?.register_title">   (never on prod)
<app-brands-section *ngIf="companies?.length">      (logo-less on prod)
<app-footer> <app-menu-mobile>
```

Grid and breakpoints: the same global `.featured-auctions` / `.auction-list` styles as the auctions lists (`@core/scss/base/_global.scss:997+`, `grid-template-columns: repeat(auto-fill, minmax(290px, 1fr))`, with a layout change at `lg` = 992 px). Breakpoints (`@core/services/responsive.service.ts`): xs 0, sm 576, md 768, lg 992, xl 1200. The filter's price labels switch between the mobile two-line and the desktop inline variant at `isDesktop` (auctions map §4.2).

### 4.2 Copy

| | seminuevos | siniestrados | subastas del día |
|---|---|---|---|
| `defaultTitle` (fallback `h2` when the API title is empty) | `Subastas de vehículos seminuevos` | `Subastas de vehículos siniestrados` | `Subastas del día` |
| `h2` actually rendered on prod (API `title`) | `vehículos seminuevos` (lowercase) | `vehículos siniestrados` (lowercase) | `Subasta del día` (singular) |
| Subtitle `p` | none (`sub_title: null`) | none | none |
| Banner (desktop / mobile) | `page/seminuevos/banner-EXCLUSIVO_PANDERO.webp` / `banner-phone-_PANDERO_EXCLUSIVO.webp` | `page/siniestrados/banner-pc-_PACÍFICO_EXCLUSIVO_FINAL.webp` / `banner-phone-_PACÍFICO_EXCLUSIVO.webp` | `page/subastasdeldia/banner-pc-_SDD_03_JULIO.webp` / `banner-phone-_SDD_03_JULIO.webp` (artwork dated "03 Viernes Julio", stale) |
| Prod state | empty | empty | 6 cards |

Shared verbatim copy:
- Filter header `h4`: `Filtrar por empresa`. Company dropdown default: `Empresa`. Each option shows `{name}` and `({qty})`; `qty` is missing here, so it renders `()`.
- Price labels: desktop `Precio min: USD 3,200.00` / `Precio max: USD 11,250.00`; mobile `Precio min:` / `Precio max:` with the amount on a new line.
- Clear X: `title="Limpiar filtro"`.
- Empty state: `No hay resultados`.
- Brands strip: `Empresas que confían en nosotros` + `Damos a tu negocio el impulso necesario para llegar más lejos, con resultados excepcionales y relaciones basadas en confianza.`
- **No intro paragraph** under the heading. The auctions lists show `Lleva tu negocio más lejos con nuestras subastas online. …`; these pages do not.
- **No error state** (skeletons forever on failure). **No loading copy**.

Card copy on prod `/subastas-del-dia` (example, same card as the auctions lists): `¡Empieza dentro de 5 horas!`, `TOYOTA YARIS DEL 2014 PLACA F7A474`, `Salvamento`, `985 Visitas`, `1 Ofertas`, `1 Participantes`, `Subasta: 25 de set. / 2:00 p. m.`, `Garantía: USD 200.00`, `Subastado por: 287° SUBASTA PACIFICO SEGUROS`, `Precio base`, `USD 3,200`, `Participar`. The 3 multiple items also show `0 Ofertas` / `0 Participantes` (the multiple list hides these; here they are shown because `auctionType` defaults to `online`).

### 4.3 Filters and query params

- Company filter: client-side, by **company name**. One company at a time. Picking one sets the dropdown label.
- Price filter: client-side, `userChangeEnd` of the slider, on `base_price` (currency-blind), combined with the company filter.
- Clear X: calls `router.navigate([], {queryParams: {}, replaceUrl: true})` then `filter({}, '')`, which resets the company only. The price range is **not** reset on clear (the slider keeps its values; `priceRange` stays set).
- URL: filters never write to the URL. The auctions filter's `ngAfterViewInit` reads `?type=company&id=` and looks up `company.id`, but these companies have no `id`, so URL hydration never matches.
- No sorting, no pagination, no infinite scroll. Order = API order (by date/time).
- The filter is hidden entirely when the list is empty (`*ngIf="hasAuctions"`), which is why the empty pages show only banner + heading + "No hay resultados".

---

## 5. Detail pages and card links

- **None of the three modules has a detail route.** There is no `:id` child route and no module-specific detail component.
- Card clicks (image or `Participar`) call `commonService.setVisits()` and `router.navigate(['/subastas/{uid}'])`, because `auctionType` is not passed (default `'online'`). The legacy therefore sends **every** item to the online detail page.
- Consequence on prod today: the 3 multiple items (`type: 3`) link to `/subastas/{uid}`. The online detail first `POST`s `/products/{uid}/visit/` and then `GET /products/{uid}/`, which returns **404** for a multiple uid (verified by GET). The legacy detail's 404 path sends the user to `/` (auctions map §5). So those 3 cards are broken on prod. (The click itself was not exercised; this is derived from code plus the verified 404.)
- Correct targets in plp-fend: `type 1 → /subastas/{uid}`, `type 3 → /subastas-multiples/{uid}`, and presumably `type 2 → /subastas-sobre-cerrado/{uid}` (unconfirmed, see R3). Use `auctionDetailUrl(kind, uid)` from `features/auctions/kinds.ts`.
- `company.menu_type` (`online` / `multiple`) matches `type` for all 6 items and is an alternative signal, but `type` is the auction's own field; prefer it.

---

## 6. Differences and recommended split

### 6.1 The 3 modules vs. each other

| Concern | seminuevos | siniestrados | subastas del día |
|---|---|---|---|
| Route | `/vehiculos-seminuevos` | `/vehiculos-siniestrados` | `/subastas-del-dia` |
| Endpoint | `/seminuevos/` | `/siniestrados/` | `/today/` |
| Route title | `Vehículos seminuevos \| Pasa La Posta` | `Vehículos siniestrados \| Pasa La Posta` | `Subastas del día \| Pasa La Posta` |
| Fallback heading | `Subastas de vehículos seminuevos` | `Subastas de vehículos siniestrados` | `Subastas del día` |
| Kinds in the data | unknown (empty; presumably online) | unknown (empty) | online + multiple mixed |
| Everything else | shared | shared | shared |

### 6.2 vs. the migrated auctions lists (`features/auctions`, 015–017)

| Concern | auctions lists (plp-fend) | these 3 pages (legacy) |
|---|---|---|
| Data | `/{products\|sealed\|multiple}/` DRF pages + `/categories-filter/*` + `/home/1/` | one flat `GET`, no pagination |
| Filtering | server-side via URL (`?type=&id=`, `min/max`, `date`) | client-side, in-memory, not in the URL |
| Filters shown | company + category + price | company + price (category hidden) |
| Company options | `{id, name, qty}` | `{name, slug}` only |
| Hero banner | none | banner carousel from the response |
| Heading | fixed per kind + intro paragraph | API `title` (fallback constant), optional `sub_title`, no intro |
| Cards | kind-specific (`showOfferStats`, heart, `Finaliza`) | always online-style |
| Card links | per kind | always `/subastas/{uid}` (bug) |
| Skeletons | 12 + 3 on next page | 4 |
| Error state | `No pudimos cargar las subastas.` + retry (plp-fend) | none (spins forever) |
| Register CTA / brands | from `/home/1/` | from the response (`register` never sent; companies have no logos) |
| JSON-LD | online / multiple schema | none |
| Visibility reload | yes (60 s hidden) | no |

### 6.3 Reuse verdict

**Not a new `AUCTION_KINDS` entry.** `AuctionKind` is the detail-route/API-prefix axis (`/products`, `/sealed`, `/multiple`), with a DRF list, a filters endpoint, detail pages and per-kind card settings. These pages have none of that: no detail, no `/categories-filter/`, no pagination, and `/today/` mixes kinds. Adding them as kinds would break the `listPath`/`apiPrefix`/`filtersPath` union types and the sitemap/detail assumptions.

**Not a filtered view of an existing kind.** The backend curates these lists (`/seminuevos/` ≠ `/products/?subcategory=…`; `/today/` spans two kinds). There is no reliable filter to reproduce them from the kind endpoints.

**Genuinely new, but thin.** A new "collection" concept with a small config (route, endpoint, fallback heading, metadata) plus a list page that composes existing pieces: `AuctionCard` (with a per-item kind), `AuctionCardSkeleton`, `ListEmpty`/`ListError`, a banner carousel, and the filter widgets (`FilterMenu`, `PriceRange`) fed from the response. Suggested home: `features/auctions/collections/` (or `features/vehicle-collections/`) exporting `COLLECTIONS = { seminuevos, siniestrados, today }` and `fetchCollection(slug)`.

Design decisions the spec must make (see §8 for the product questions):
- Filtering: keep client-side (faithful, simple: the whole list is in memory) or move to URL params applied server-side on the in-memory list (shareable, consistent with 015). Either way no API params exist.
- Item kind: add `kind` (or `type`) to `AuctionItem` in `mapAuctionItem` so cards link correctly.
- Company filter key: `slug` (these companies have no `id`).

### 6.4 Recommended split

- **018 — vehículos seminuevos + the shared collection foundation.** Collection config type and registry, `fetchCollection` (server-only, Data Cache + tag, `*_API_MODE` mock fixtures since prod is empty), the mapper for the flat envelope (tolerate `banners[]` vs `banner/banner_mobile`, `pricing.max: null`, companies without `id/qty/logo`, and optionally the legacy `results[0]`/`subastas`/`empresas` shape), the per-item kind in `mapAuctionItem`, the collection list page (banner, filter bar variant, heading, grid, empty/error states, CTA and brands decisions), route `app/(public)/vehiculos-seminuevos/page.tsx`, metadata (self-canonical), sitemap entry.
- **019 — vehículos siniestrados.** Config entry + route + metadata + tests. Mostly configuration; could be merged into 018 (tradeoff: one fewer spec vs. 018 staying minimal). Both endpoints are empty on prod, so 018/019 can only be verified against fixtures or QA.
- **020 — subastas del día.** Config entry + route, plus the mixed-kind specifics: per-item link routing (`type` → kind), per-item card settings (hide offer stats for multiple items? see Q2), the `end_hour` display question, and **fixing the same link bug in home's "Subastas del día" tab** (`features/home/components/category-tabs.tsx` passes `kind="auctions"` for all three lists). This is the only module with live prod data, so it is the best end-to-end check.

Alternative (tradeoff): implement the foundation in 020 first (live data available for verification) and make 018/019 config-only. It contradicts the fixed 018→020 numbering, so it only works if the specs are written in order but the foundation is flagged as "verified in 020".

---

## 7. Reusable pieces already in plp-fend

| Piece | Path | Reuse notes |
|---|---|---|
| `AuctionCard` | `features/auctions/components/auction-card.tsx` | Takes `kind`, `timeWording`, `showOfferStats`, `heart`, `heartSlot`. Link via `auctionDetailUrl(kind, uid)`. For collections pass the per-item kind. |
| `AuctionCardSkeleton` | `features/auctions/components/auction-card-skeleton.tsx` | Loading grid. |
| `FavoriteButton`, `useListFavorites` | `features/auctions/components/favorite-button.tsx`, `features/auctions/hooks/use-list-favorites.ts` | Legacy shows the heart on these cards. `useListFavorites` is keyed by kind slug + list query + page; a collection needs its own key or a per-item variant. |
| `mapAuctionItem`, `mapAuctionItems`, `RawAuctionItem`, `AuctionItem` | `features/auctions/mappers.ts`, `features/auctions/types.ts` | Items map 1:1. `AuctionItem` has **no `type`/kind** field today: add one. |
| `auctionDetailUrl`, `AUCTION_KINDS` | `features/auctions/kinds.ts` | Detail targets for per-item links. |
| `FilterMenu`, `PriceRange`, `ClearFilterButton`, `FilterBar` | `features/auctions/components/list/*` | `FilterBar` is URL-driven and takes `SectionState<FilterOptions>` with `id`-keyed companies and categories. Reuse `FilterMenu` + `PriceRange` directly, or adapt `FilterBar` with a "companies only" mode keyed by slug. |
| `ListEmpty`, `ListError` | `features/auctions/components/list/list-states.tsx` | `No hay resultados`; the error + retry is bound to `retryAuctionList(slug: AuctionSlug)`, so a collection needs its own retry action/tag. |
| `AuctionListPage`, `AuctionListClient`, `list-query.ts` | `features/auctions/components/list/*`, `features/auctions/lib/list-query.ts` | Kind-bound (infinite scroll through `/api/auctions/{slug}/list`, DRF pages). Not reusable as-is; use as the layout reference (container widths, heading classes). |
| `AUCTION_COPY` | `features/auctions/constants.ts` | `list.empty`, `list.error`, `filters.company`, card copy. |
| `VisibilityRefresh` / `useRevalidateOnVisible` | `features/auctions/components/detail/visibility-refresh.tsx`, `shared/hooks/use-revalidate-on-visible.ts` | Not in the legacy for these pages; optional (useful for "today"). |
| `HeroBanner`, `Banner` | `features/home/components/hero-banner.tsx`, `features/home/types.ts` | Swiper carousel with `image`/`imageMobile` and custom arrows. Takes `SectionState<Banner[]>`; `Banner` requires `title1`, `url`, etc. (map the collection banners with nulls). Already exported from `@features/home`. |
| `PageBanner` | `shared/components/page-banner.tsx` | Single responsive `<picture>` banner (desktop ≥992 px / mobile). An option when there is exactly one banner (the case on prod for all three). |
| `RegisterCta`, `BrandsSection`, `fetchHomeCta` | `features/home` | Used by 015–017 via `/home/1/`. Legacy collections read CTA/brands from their own response (absent / logo-less). See Q4. |
| `CategoryTabs` (home "Seminuevos", "Siniestrados", "Subastas del día" tabs), `fetchHomeData` (`GET /menu-filter/`) | `features/home/components/category-tabs.tsx`, `features/home/client.ts` | Already renders the same lists on home with `FilterCard`, **all hard-coded to `kind="auctions"`** (lines ~33-43, `AuctionList … kind: "auctions"`): the multiple items of "today" link to a 404 detail. Fix together with 020. |
| `FilterCard` | `features/home/components/filter-card.tsx` | Compact card used by the home tabs; takes `kind`. |
| `NAV_ITEMS` (`vehiculos` group) | `features/layout/constants.ts` | Links to the 3 routes already exist (currently 404 in plp-fend). |
| `auctionListMetadata` pattern, `SITE_URL`, `serializeJsonLd` | `features/auctions/metadata.ts`, `core/site-config.ts`, `core/json-ld.ts` | Copy the pattern (title, description, self-canonical, OG) for the 3 routes. |
| `getAuctionSitemapEntries` pattern | `features/auctions/sitemap.ts`, `app/sitemap.ts` | Add the 3 list paths (no per-item entries: items already appear under their kind). |
| `httpClient`, `SectionState` | `core/http-client.ts`, `core/section-state.ts` | Never-throwing fetch + section state. |
| UI primitives | `components/ui/{select,slider,skeleton,button}.tsx` | Used by the auctions filter bar. |
| Placeholder image | `public/images/auction-placeholder.jpg` via `AUCTION_PLACEHOLDER_IMAGE` | |

Not present yet: any `app/(public)/vehiculos-*` or `subastas-del-dia` route, a collection fetcher/type, a per-item kind on `AuctionItem`, a slug-keyed company filter.

---

## 8. Risks and unknowns

1. **R1 — two of three pages are empty on prod** (`/seminuevos/`, `/siniestrados/`: `items: []`, `companies: []`, `pricing.max: null`). 018/019 can only be verified with fixtures or QA data. Use `/today/` items as the fixture template (same item shape).
2. **R2 — the card link bug.** Legacy sends every card to `/subastas/{uid}`; multiple items 404 there. plp-fend home "today" tab repeats it. Decide to fix (recommended) rather than port.
3. **R3 — `type` semantics.** Observed `1` = online (`/products/`), `3` = multiple (`/multiple/`). `2` = sealed is inferred from the admin template (`auction.type === 2` → "Sobre cerrado", `main/modules/admin/auction/index.component.html:85-107`) but no sealed item was seen in any collection. Unknown types: fall back to `/subastas/{uid}` or hide the card.
4. **R4 — no server filtering or pagination.** The backend ignores every query param and returns the whole list. If a collection grows large (hundreds of items), the page has no paging. The legacy has the same limit.
5. **R5 — company filter key.** Collection companies have no `id`/`qty`/`logo`; filter by `slug` (or name, like the legacy). The `({qty})` count must be computed client-side from the items or dropped (legacy shows `()`).
6. **R6 — currency-blind price filter.** `base_price` in PEN and USD share one slider axis. All observed items are USD. Keep, or filter only by the dominant currency.
7. **R7 — heading copy.** The API `title` is lowercase for the vehicle pages ("vehículos seminuevos") and singular for today ("Subasta del día"), while the route titles and fallbacks are capitalised/plural. Decide: render the API title verbatim (legacy), or use fixed copy.
8. **R8 — CTA and brands strip.** `register` never arrives, so the CTA never renders on prod; the brands strip renders an empty logo row (companies without logos) on `/subastas-del-dia`. Decide between dropping them, or reusing `/home/1/` like 015–017.
9. **R9 — stale banner art** ("03 Viernes Julio" on `/today/`) is CMS content, not a code issue; nothing to migrate, but QA should not treat it as a bug.
10. **R10 — "today" boundary.** The backend decides what "today" means (Lima date presumably). Caching must be short (items start and finish within hours) and the list should revalidate around midnight Lima. `end_hour` is present for multiple items and unused by the legacy card.
11. **R11 — `vary: Cookie` / `liked`.** Guest responses carry `liked: false`. If hearts are interactive, fetch favorites separately (as 015 does with `useListFavorites`) so the public list stays cacheable.
12. **R12 — legacy bugs not to port**: skeletons forever on error; clear-X does not reset the price range; `pricing.max: null` treated as 0; filter URL hydration by missing `company.id`; unused `pageTitle`/`isDesktop`; the `Auction` model null-crashes; banner arrows on a single slide; mobile menu URL swap (already fixed).
13. **R13 — SEO.** Legacy canonical points to the home page and the description is the generic "Bienvenido a Pasa La Posta!…" text on all three. Decide whether to keep the generic description or write specific ones; emit self-canonical and OG either way. No JSON-LD in the legacy.

### Open product questions
- Q1: Filters — keep the legacy client-side, non-URL filtering, or make them URL params like 015 (shareable, back-button friendly)?
- Q2: On `/subastas-del-dia`, should multiple items render like the multiple list (hide Ofertas/Participantes) and link to `/subastas-multiples/{uid}`? (Recommended: yes.) And should the card show the `end_hour` window for multiple items?
- Q3: Heading — API `title` verbatim (lowercase "vehículos seminuevos", "Subasta del día") or fixed copy ("Vehículos seminuevos", "Subastas del día")?
- Q4: Register CTA and brands strip — omit (as prod effectively does), or reuse the `/home/1/` CTA and logos like the auctions lists?
- Q5: Merge 018 and 019 into one spec, given they differ only by config and both are empty on prod?
- Q6: Fix home's "Subastas del día" tab link bug inside 020, or as a separate fix now?

---

## 9. Survey log (prod, GET-only, 2026-09-25)

API (`curl`, no auth header):

| URL | Status | Notes |
|---|---|---|
| `https://api.pasalaposta.com/api/seminuevos/` | 200 | 392 B, `items: []` |
| `https://api.pasalaposta.com/api/siniestrados/` | 200 | 423 B, `items: []` |
| `https://api.pasalaposta.com/api/today/` | 200 | 13.8 KB, 6 items; `allow: GET, HEAD, OPTIONS`, `vary: Origin, Cookie` (HEAD request for headers) |
| `https://api.pasalaposta.com/api/today/?company=1-subasta-santa-elena` | 200 | unfiltered (6) |
| `https://api.pasalaposta.com/api/today/?company=297` | 200 | unfiltered (6) |
| `https://api.pasalaposta.com/api/today/?min=5000&max=12000` | 200 | unfiltered (6) |
| `https://api.pasalaposta.com/api/today/?page=2` | 200 | unfiltered (6) |
| `https://api.pasalaposta.com/api/today/?date=2026-09-26` | 200 | unfiltered (6) |
| `https://api.pasalaposta.com/api/seminuevos/?page=2` | 200 | same empty body |
| `https://api.pasalaposta.com/api/products/01069f3a-8de9-4817-9940-67b415a9fe51/` | 404 | `{"detail":"No encontrado."}` (a type-3 item) |
| `https://api.pasalaposta.com/api/multiple/01069f3a-8de9-4817-9940-67b415a9fe51/` | 200 | type 3 |
| `https://api.pasalaposta.com/api/products/34a5646d-3bb2-4916-bbe3-0100f37c0f8c/` | 200 | type 1 |
| `https://api.pasalaposta.com/api/menu-filter/` | 200 | `seminuevos: []`, `siniestrados: []`, `today`: same 6 uids, 12 companies |
| `https://api.pasalaposta.com/api/vehiculos-seminuevos/` | 404 | HTML "Not Found" (only the short paths exist) |
| `https://api.pasalaposta.com/api/today` (no trailing slash) | 301 | redirect to the slash form |

Pages (Playwright headless, desktop and mobile; each navigation 200):
- `https://www.pasalaposta.com/vehiculos-seminuevos` → API calls: only `GET 200 /api/seminuevos/`. Rendered: banner, `h2` "vehículos seminuevos", "No hay resultados", no filter, no CTA, no brands. Mobile banner = `image_mobile`.
- `https://www.pasalaposta.com/vehiculos-siniestrados` → only `GET 200 /api/siniestrados/`. Same layout as above with "vehículos siniestrados".
- `https://www.pasalaposta.com/subastas-del-dia` → only `GET 200 /api/today/`. Rendered: banner, "Filtrar por empresa" + `Empresa` dropdown (no category dropdown) + price slider USD 3,200.00–11,250.00, `h2` "Subasta del día", 6 cards, "Empresas que confían en nosotros" with no logos.
- All three: `document.title` and meta description as in §1; canonical `https://www.pasalaposta.com/`; no JSON-LD.
- Aborted non-GETs: GA4 `g/collect` beacons only (analytics.google.com, stats.g.doubleclick.net, www.google.com). No card or button was clicked.
- Scratch artifacts (ephemeral, outside the repo): `/private/tmp/claude-501/-Users-htrigoso-Documents-AlimDreams-2026-plp-fend/a32528d1-04ec-4793-b4e9-5f3f5f23f49f/scratchpad/` (`seminuevos.json`, `siniestrados.json`, `today.json`, `mf.json`, `survey.json`, `shot_*.png`).
