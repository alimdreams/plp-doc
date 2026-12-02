# Source map — legacy Angular "auctions" front module

> Purpose: self-contained reference for writing speckit specs 015 (Subastas online, plus the shared foundation), 016 (sobre cerrado) and 017 (múltiples).
> Written 2026-09-24. Legacy repo: `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend` (paths below are relative to `src/`).
> Production survey: www.pasalaposta.com with Playwright, GET only. Every non-GET was intercepted and aborted. No login, no bids, nothing submitted.
> Path aliases in the legacy repo: `@app/*` = `src/app/main/core/*`, `@core/*` = `src/@core/*`.

---

## 0. TL;DR

- There are 3 routes, each a lazy Angular module with a **list** (`''`) page and a **detail** (`':id'`) page. The `:id` value is the auction **`uid`** (UUID), not the numeric id. The numeric id returns 404.
  - `/subastas` → `app/main/modules/front/auctions/pages/online`
  - `/subastas-sobre-cerrado` → `.../pages/closed`
  - `/subastas-multiples` → `.../pages/multiple`
- The 3 list pages are ~95% the same code. They differ only in the endpoint, the filter endpoint, the heading, the card `auctionType`, and the JSON-LD schema.
- The 3 detail pages share the gallery, the description and "Ficha técnica" panels, the comments block and the countdown. The right-hand card differs completely:
  - **online**: *pre-offer* card. For logged-in users it opens a WebSocket `wss://…/ws/preoffer/{id}/?token=…`. At T-60s it switches to "Ingresar a subasta en vivo", which links to `/en-vivo/{uid}` (another module, out of scope).
  - **closed (sobre cerrado)**: a sealed-offer form (`amount` + `comment` + terms) that sends `POST /sealed/{uid}/envelope/`. It is the only type with the "Reservar visita" schedule modal. It shows a winner block.
  - **multiple**: informational only. No pre-offer and no WebSocket (the WS code is dead). At the start time it shows "Participar Ahora", which links to `/sala-subasta-multiple/{company.slug}` (another module, out of scope).
- **Guests never open a WebSocket** (confirmed in code and on prod). Every page works for guests using GET endpoints only, **except** that the detail page fires `POST /{type}/{uid}/visit/` first and only then loads the auction (see Risk R1).
- Pagination is DRF page-number (`count/next/previous/results`) with infinite scroll that follows `next`. On prod, `next` was always `null` (29 items max observed). `?page=2` returns 404 `{"detail":"Página inválida."}`.
- Comments are **not per auction**. `GET /products/comments/` returns the same global testimonial list for all three types.

---

## 1. Routing, route-level SEO, shell

`app/app-routing.module.ts`:

| Path | Route `data.title` | Route `data.description` |
|---|---|---|
| `subastas` | `Subastas Online - Individual \| Pasa La Posta` | `Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.` |
| `subastas-sobre-cerrado` | `Subastas a sobre cerrado \| Pasa La Posta` | `Subasta sobres cerrados en Perú de carros, camiones, chatarra, maquinaria pesada, etc.` |
| `subastas-multiples` | `Subastas Online - Múltiples \| Pasa La Posta` | `Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.` |
| `en-vivo` (related, out of scope) | `Subasta en vivo \| Pasa La Posta` | same generic text |
| `sala-subasta-multiple` (related, out of scope) | `Sala de subasta Online - Múltiple \| Pasalaposta` | `Bienvenido a Pasa La Posta! La Mejor plataforma de subastas online de carros, camiones, chatarra, maquinaria pesada, etc.` |

Each child module (`pages/{online,closed,multiple}/index.module.ts`) defines:
```
'' → AuctionsListComponent   (resolve: AuctionService — stores route.params, resolves nothing)
':id' → AuctionsSingleComponent (same resolver)
'**' → redirectTo ''
```
So an unknown sub-path redirects to the list.

Every page renders `<app-toolbar>` (header), `<app-footer>` and `<app-menu-mobile>`. In plp-fend these are the shared layout (`features/layout`, spec 002).

Header side effect: when a detail response has `visibility === 2`, the detail page sets `commonService.visibility = true`. The toolbar then renames its "Subastas" title to **`Venta a sobre cerrado`** (`app/layout/components/toolbar/index.component.ts:114`). Prod items observed had `visibility: 1`. The meaning of 2 is unknown (see Risk R9).

plp-fend nav (`features/layout/constants.ts`) has only "Subastas Online - Individual" (`/subastas`) and "Subastas Online - Múltiple" (`/subastas-multiples`). `/subastas-sobre-cerrado` is **not** in the menu. The home "sealed" section and card links reach it.

---

## 2. Shared data layer

### 2.1 `pages/index.service.ts` — `AuctionService` (one instance per route module)

| Method | HTTP | URL (base `environment.api` = `https://api.pasalaposta.com/api`) | Notes |
|---|---|---|---|
| `get(url, query)` | GET | list URL or the `next` URL, plus query params | Maps `results` to `new Auction()` and returns `{auctions, next}` |
| `filters(type?)` | GET | `/categories-filter/` (online), `/categories-filter/sealed/`, `/categories-filter/multiple/` | Returns `{pricing:{min,max}, categories[], companies[]}` |
| `byId(status?)` | GET | `/products/{uid}/`, `/sealed/{uid}/`, `/multiple/{uid}/` | 404 → `location.href='/'` |
| `schedules(closed)` | GET | `/products/{uid}/available-schedules/` or `/sealed/{uid}/available-schedules/` | **auth required** (403 for guests) |
| `getComments(type?)` | GET | `/products/comments/` (the multiple variant uses `/multiple/comments/`, but no caller passes a type) | Global testimonials, the same for all types |
| `visitReservation(data, closed)` | POST | `/products/{uid}/visit-reservation/` or `/sealed/{uid}/visit-reservation/` | body `{schedule: <scheduleId>}`. **auth required** |
| `favorites(data)` | POST | `/favorites/` | Unused. Pages call `AuthService.addFavorites` instead |
| `saveEnvelope(data)` | POST | `/sealed/{uid}/envelope/` | body `{amount, comment}`. **auth required** |
| `visit({id,status})` | POST | `/products/{uid}/visit/`, `/sealed/{uid}/visit/`, `/multiple/{uid}/visit/` | body `{}`. Fired for **everyone, guests included**. It is a visit counter |
| `token(uid)` | GET | `/products/{uid}/token/` | **auth required** (guest → 403 `{"detail":"Las credenciales de autenticación no se proveyeron."}`). Returns `{token}` |
| `init(id, token)` | WS | `${environment.socket}/preoffer/{id}/?token={token}` (prod `wss://api.pasalaposta.com/ws/preoffer/4573/?token=…`) | Uses the **numeric** `auction.id`, not the uid |
| `preoffer()` | WS send | `{"type":"preoffer.create"}` | |
| `close()` | WS close | | Called on detail `ngOnDestroy` |

Related calls from other services:
- `AuthService.balance()` → `GET /billing/balance/` (auth, with a 500ms artificial delay). Fields used: `is_sanctioned`, `sanction_end`, `available`.
- `AuthService.addFavorites({auction: id})` → `POST /favorites/` returns `{id}`. The page stores that id in `auction.liked`.
- `AuthService.deleteFavorites(likedId)` → `DELETE /favorites/{likedId}/`.
- `IndexService.get()` → `GET /home/1/`. Every list page calls it only to get `register` (for the CTA banner) and `companies.logos` (for the brands strip). The code carries the note `// TODO: delete when list API includes companies`.

Auth: `HttpTokenInterceptor` adds `Authorization: Bearer <token>` when logged in. On 403 it calls `commonService.failedRequestCode()`. List and detail GETs work without a token. With a token, `liked` holds the favorite id or `false`.

Environment (legacy → plp-fend constitution env table):
- `environment.api` = `https://api.pasalaposta.com/api` (qa `https://qa-api.pasalaposta.com/api`) → `NEXT_PUBLIC_API_URL`
- `environment.socket` = `wss://api.pasalaposta.com/ws` (qa `wss://qa-api.pasalaposta.com/ws`) → `NEXT_PUBLIC_SOCKET_URL` (already declared in the constitution)

`api.service.ts` also defines URIs used by neighbouring modules. Keep them out of scope for 015-017, but note them for the live-room specs:
- `live.params(id, token)` = `${socket}/live/{id}/?token=`
- `live.allowed(id)` = `/products/{id}/allowed/`
- `envelopen.params(uid)` = `/sealed/{uid}/open/`
- `auctionMultiple.{sala,room,participants,ws,token,canParticipate,allowed}` → `/multiple/{slug}/company|room|online|can-participate|allowed/`, `${socket}/multiple/{slug}/?token=`, `/multiple/{uid}/token/`

### 2.2 `pages/index.model.ts`
Contains only `NgxRange`, a label formatter for the price slider:
- low label → `<b>Precio min:</b> $<n>`
- high label → `<b>Precio max:</b> $<n>`

The filter component does not use it; it renders its own labels.

### 2.3 `@app/models/auction.model.ts` — `Auction` (list mapping)
Fields: `id, name, date, hour, date_hour, details, base_price, purchase_condition, warranty_price, brand{name}, model{name}, color{name}, category{name,description}, subcategory{name,description}, operation_state{name}, year, fee{name}, auction_media{video_url,data_sheet,main_image,images[{image}]}, total_offers, participants, company{name,logo}, liked, uid, visits, currency`.

The constructor dereferences `data.category.name`, `data.subcategory.name`, `data.operation_state.name`, `data.fee.name`, `data.auction_media.*` and `data.company.name` without null checks, so it crashes if any of these objects is null. Detail pages use the raw JSON, not this class.

`@core/interfaces` `AuctionStatus` enum: `Online='online' | Closed='closed' | Multiple='multiple'`.

### 2.4 Real response shapes (prod, 2026-09-24, trimmed)

`GET /products/` (list). `/sealed/` and `/multiple/` have the same envelope and item shape:
```json
{"count":3,"next":null,"previous":null,"results":[{
 "uid":"34a5646d-3bb2-4916-bbe3-0100f37c0f8c","id":4573,
 "name":"TOYOTA YARIS DEL 2014 PLACA F7A474",
 "warranty_price":200,"year":null,"operation_state":{"name":"Salvamento"},
 "date_hour":"2026-09-25 14:00:00","end_hour":null,"base_price":3200,
 "auction_media":{"video_url":null,"data_sheet":"https://plp-statics.s3.amazonaws.com/auction/files/….pdf",
   "main_image":"https://plp-statics.s3.amazonaws.com/auction/image/….webp","images":[{"image":"….webp"}]},
 "participants":0,"total_offers":0,
 "category":{"name":"Vehículos livianos","description":"Vehículos livianos"},
 "subcategory":{"name":"Siniestrados","description":"Siniestrados"},
 "brand":null,"model":null,"color":null,"fee":{"name":"Comisión del 6%"},
 "company":{"name":"287° SUBASTA PACIFICO   SEGUROS","slug":"280-subasta-pacifico-seguros","logo":"https://…webp",
   "description":"25 SETIEMBRE / 2:00 PM - VEHICULOS SINIESTRADOS","menu_type":"online","order":89},
 "liked":false,"visits":842,"currency":"USD","visibility":1,"type":1,"auction_state":2,
 "streaming_url":null,"lot_number":1}]}
```
Notes:
- In lists, `warranty_price` is a **number** (`200`). In the detail response it is a **string** (`"200.00"`).
- In lists, `date_hour` has a space (`"2026-09-25 14:00:00"`). In the detail response it has a `T` (`"2026-09-25T14:00:00"`). Both are **naive America/Lima** times.
- `type` observed: 1 = online product, 3 = multiple.
- `auction_state` observed: 2. Possible mapping from `multiple-auction/index.interface.ts`: 1 Próximamente, 2 En curso, 3 En vivo, 4 Finalizado. This is unconfirmed for products; the list/detail pages do not use it.
- Multiple items also have a non-null `end_hour` (e.g. `"17:00:00"`).

`GET /products/{uid}/` (detail; `/multiple/{uid}/` has **identical keys**). It is the list item plus:
```
date "2026-09-25", hour "14:00:00", details (HTML, ~17-20 KB, Word-pasted tables),
purchase_condition (HTML, ~40 KB — full T&C shown in the terms modal),
warranty (bool — true once the current user placed a pre-offer/envelope),
consider_reservation_price (bool), banners [] ({image}), winner (null | alias string)
```

`GET /categories-filter/` (online):
```json
{"pricing":{"min":3200.0,"max":8000.0},
 "categories":[{"id":6,"name":"Vehículos livianos","qty":2,"subcategories":[{"id":21,"name":"Siniestrados","qty":2}]},
               {"id":7,"name":"Vehículos pesados","qty":1,"subcategories":[{"id":22,"name":"Siniestrado","qty":1}]}],
 "companies":[{"id":297,"name":"287° SUBASTA PACIFICO   SEGUROS","slug":"280-subasta-pacifico-seguros","qty":3,
               "description":"25 SETIEMBRE / 2:00 PM - VEHICULOS SINIESTRADOS","logo":"https://…","menu_type":"online"}]}
```
`GET /categories-filter/sealed/` returned `{"pricing":{"min":0,"max":null},"categories":[],"companies":[]}`. Note `max: null`: the slider must handle it.

`GET /categories-filter/multiple/`: 4 categories (Vehículos livianos, Vehículos pesados, Inmuebles, Lote) and several companies with `menu_type:"multiple"`. Subcategory names can repeat under different ids (two "Automóvil": ids 10 and 13).

`GET /products/comments/`, returned 1:1 by `/multiple/comments/` and `/sealed/comments/`:
```json
[{"name":"ravino","message":"<p>Plataforma confiable y segura para adquirir un bien</p>","created_at":"2024-02-23T14:52:53.034584"}, …]
```

Query params accepted by list endpoints (verified on `/multiple/`, prod, GET):

| Param | Example | Result |
|---|---|---|
| `category` | `?category=6` | count 16 |
| `subcategory` | `?subcategory=13` | filters |
| `company` | `?company=288` | count 2 |
| `min` & `max` | `?min=3000&max=5000` | count 7 |
| `date` | `?date=2026-09-25` | count 3 |
| `page` | `?page=2` | 404 `{"detail":"Página inválida."}` when out of range |

`page_size` and `limit` are ignored.

Auth-only endpoints return 403 for guests with `{"detail":"Las credenciales de autenticación no se proveyeron."}`:
- `/products/{uid}/available-schedules/`
- `/products/{uid}/token/`
- `/multiple/{uid}/token/`
- `/favorites/`

### 2.5 Timezone and date helpers
- `AppDateTz.getDate(d)` parses `d` as `America/Lima` and converts it to the browser tz. `diffSeconds(d)` returns target minus now, in seconds.
- Date display pipe: `dd 'de' MMMM / h:mm a` on the detail page (e.g. "25 de septiembre / 2:00 PM"). The card uses `dd 'de' MMM / h:mm a`. Prod renders "25 de set. / 2:00 p. m.".
- Timeago strings on cards (`AppUtils.timeAgo`, ngx-timeago with a 2s tick in the list modules):
  - past: `Ya inició hace …`
  - future: `{titleAgo} dentro de …` on desktop, `{titleAgo} en …` on mobile
  - `titleAgo` defaults to `Empieza`; the closed list uses `Finaliza`
  - `seconds` → `un minuto`, `minutes` → `%d minutos`
  - rendered as `¡{{ timeago }}!`. Prod: "¡Empieza dentro de 22 horas!", "¡Empieza dentro de 12 minutos!"

### 2.6 Page-wide behaviours (all 6 pages)
- **Visibility reload**: a `document:visibilitychange` handler runs `location.reload()` when the tab was hidden for ≥ 60 s. plp-fend already has `features/home/hooks/use-revalidate-on-visible.ts`, `useRevalidateOnVisible(thresholdMs)`.
- **Detail 404**: `location.href = '/'`.
- **Socket error** (online and multiple detail): the `onErrorSocket` BehaviorSubject fires `window.location.reload()` on the first WS `onerror`.

---

## 3. Shared components (`auctions/components/*`)

| Component (selector) | Inputs / outputs | Renders (verbatim copy) | Used by |
|---|---|---|---|
| **countdown** `app-countdown-auction` | `@Input eventDate`, `@Input title='Inicia en:'`, `@Output closeTimerEvent` | Title, then `{days} d : {hours} h : {minutes} m : {seconds} s`. 1 s interval. When remaining ≤ **60 s** it stops and emits `closeTimerEvent(true)`. So "start" fires 1 minute early. `days = asDays().toFixed(0)`, which **rounds** (1.6 d shows "2"): a bug, use floor. | all 3 detail pages. Closed uses `title='Finaliza en:'` |
| **expansion-panel-single** `app-auctions-single-panel` | `title`, `activeIcons`, `sheet`, `video` + `<ng-content>` | `<h1>{title}</h1>`. When `activeIcons` is set: `Video del bien` (only if `video`) and `Descargar ficha técnica` (always, `href=sheet`, opens in a new tab) | all detail pages (`Descripción`, `Ficha técnica`) |
| **expansion-panel** `app-auction-expansion-panel` | `item` | Collapsible header; name click → `/subastas?type=category&id={id}` | **Not used** by any auctions page (dead) |
| **filter** `app-filter` | `title='Filtrar Subasta'`, `loading`, `companies`, `categories`, `minValue`, `maxValue`, `filter(item,type)` fn, `handleSlide($event)` fn | See §4.2 | all 3 list pages |
| **modal-help** `app-alert-auctions-modal-help` | data `{items}` | Title `REQUERIMIENTOS`, then a bullet list of `item.name` | opened from modal-map |
| **modal-map** `app-alert-auctions-modal-map` | data `{type}` | Visit schedule, see §6.3 | closed detail only (online and multiple have a WhatsApp link instead) |
| **modal-term** `app-alert-auctions-modal-term` | data = HTML string (`auction.purchase_condition`) | Title `Términos y condiciones`, a close X, then `[innerHTML]` of the terms | all detail pages with a terms checkbox (online, closed) |

External components used:
- `@app/components/auction` `app-auction` (card) and `app-auction-skeleton`: see §4.3.
- `@core/components` `AppAlertDialog`: title default `Mensaje`, `[innerHTML]` description, buttons `Aceptar` / `Cancelar` (`Cancelar` hidden when `hide=true`).
- `AppAlertDialogNoCredit`: title `Saldo insuficiente`, `/assets/images/dollar.png`, description + link `Ir a recargar saldo.` → `/admin/recargar-saldo`, button `Aceptar`.
- `AppBannerCta`: register CTA fed by `/home/1/.register`, image `/assets/images/banner-cta/banner.png`, `schemeColor="secondary"`.
- `BrandsSection`: `/home/1/.companies.logos`.
- `SocialSupportCardModule`, `DirectivesModule`: imported but unused in templates.
- Other imports: `ngx-slider` (price range), `ngx-skeleton-loader`, `ngx-timeago`, `ngx-currency` / `CurrencyMask*` (closed amount input), swiper elements.
- Audio (`@core/common/audio.ts`): `Audio.audioStart()` plays `/assets/audio/start-auction-live.mp3` when the online (or multiple) countdown hits start.

---

## 4. List pages (`pages/{online,closed,multiple}/list`)

### 4.1 Layout and copy

```
<app-toolbar>
section.featured-auctions > main
  <app-filter …>                                   (left/top)
  .featured-auctions__content
    .featured-auctions__title
      h2  (per type)
      p   "Lleva tu negocio más lejos con nuestras subastas online. Conecta con más compradores y amplía tus oportunidades de venta."   (same for all 3)
    loading   → ul of 12 × <app-auction-skeleton>
    loaded    → ul of <app-auction> cards (+ 3 skeletons while fetching next page)
                div.b-more spinner while LOADING.MORE (shown while `next` exists)
    empty     → <p class="auction-list__no-results">No hay resultados</p>
<app-banner-cta>  (register CTA from /home/1/)
<app-brands-section> (logos from /home/1/)
<app-footer> <app-menu-mobile>
```

| | online | closed | multiple |
|---|---|---|---|
| `h2` | `Subastas online` | `Subastas a sobre cerrado` | `Subastas Múltiple` |
| list URL | `/products/` | `/sealed/` | `/multiple/` |
| filters URL | `/categories-filter/` | `/categories-filter/sealed/` | `/categories-filter/multiple/` |
| card inputs | `[auction]` (default type `online`, like shown, `Empieza`) | `titleAgo='Finaliza'`, `showLike=false`, `auctionType='closed'` | `auctionType="multiple"` |
| JSON-LD | `addOnlineAuctionsSchema()` | none | `addMultipleAuctionsSchema()` |
| filter nav target | `/subastas?type=…&id=…` | `/subastas-sobre-cerrado?type=…&id=…` | `/subastas-multiples?type=…&id=…` |

Prod state on 2026-09-24:
- `/subastas`: 3 cards; slider "Precio min: USD 3,200.00" / "Precio max: USD 8,000.00".
- `/subastas-sobre-cerrado`: **empty**, "No hay resultados"; slider USD 0.00 / 0.00.
- `/subastas-multiples`: 29 cards, slider USD 2,206.00 to 432,684.00.
- No page had a `next` page, so infinite scroll was not exercised live.

### 4.2 Filters and query params (`components/filter`)
- The header `h4` reads `Filtrar Subasta`. While loading, it shows skeletons.
- **Company dropdown**: button label defaults to `Empresa`. The list shows `company.name` and `({qty})`. A click navigates to `?type=company&id={id}`.
- **Category dropdown**: button label defaults to `Categoría`. Each category header is clickable (`?type=category&id=`). Nested subcategories show `({qty})` and navigate to `?type=subcategory&id=`.
- Only **one** filter is active at a time. Picking a company resets the category label, and the other way round.
- The clear "X" (`title="Limpiar filtro"`) appears when a filter is active. It navigates to `[]` with empty params and `replaceUrl`, then calls `filter({}, '')`, which resets `QUERY = {}`.
  - Legacy bug: the list does **not** refetch on clear. It relies on the queryParams subscription, which only refetches `getAuctions(false)` when params are empty. That happens to work because the subscription fires on navigation.
- On load, labels are re-hydrated from the URL (`type`, `id`) after a 500 ms delay.
- **Price range slider** (`ngx-slider`, floor/ceil = `pricing.min/max`):
  - mobile labels: `Precio min:` / `Precio max:` with `USD x,xxx.00` on a new line
  - desktop labels: `Precio min: USD …` / `Precio max: USD …`
  - `userChangeEnd` sets `QUERY.min` / `QUERY.max` and refetches. The price is **not** put in the URL, and it is combined with the current `type` filter.
- Params read by the list page from the URL:
  - `?type={company|category|subcategory}&id={n}` → API `?{type}={id}`
  - `?date=YYYY-MM-DD` → API `?date=` (kept on top of the existing QUERY; it clears the in-memory filter flags). Something outside this module sets `?date=`, likely the header or "Subastas del día".
- Legacy bugs: `getAuctions()` uses `urlNext` when it is set. A slider change after scrolling fetches the *next* page URL plus the params and replaces the list. After a slider change, `fetchMoreItems` keeps QUERY on top of `next` (next already carries the params).
- No sorting UI exists. Order is whatever the API returns (by date).

### 4.3 Auction card (`@app/components/auction` — `app-auction`)
Inputs: `auction`, `isLazyLoad`, `auctionType='online'`, `showLike=true`, `titleAgo='Empieza'`.

Renders:
- the image (`auction_media.main_image`) and a favorite heart (if `showLike`)
- the badge `¡{timeago}!`
- the `h3` name (2-line ellipsis)
- the tag `del {year} - {operation_state.name}` (year part omitted when null)
- the stats line `{visits} Visitas`, plus `{total_offers} Ofertas` and `{participants} Participantes` (hidden for **multiple**)
- `Subasta: dd 'de' MMM / h:mm a`
- `Garantía: USD x.xx` (the legacy card always prints USD for the guarantee)
- `Subastado por: {company.name}`
- `Precio base {S/.|USD} {base_price}` (`S/.` when `currency==='PEN'`)
- a `Participar` button

Clicks on the image or the button call `commonService.setVisits()` (localStorage flag `visits`) and navigate to `/subastas/{uid}`, `/subastas-sobre-cerrado/{uid}` or `/subastas-multiples/{uid}`.

Heart: a guest is sent to `/auth/login`. A logged-in user toggles the favorite (`POST /favorites/ {auction:id}` returns `{id}`, stored in `liked`; `DELETE /favorites/{liked}/` sets `liked=false`).

The skeleton has 1 image block (150 px, radius 24), 3 text lines, 2 blocks of 30 px and 1 pill of 48 px.

---

## 5. Detail pages — common skeleton

```
<app-toolbar>
section.section-slider
  loading spinner until LOADING.AUCTION
  .left
    gallery (only if auction_media.images.length):
      vertical thumbs swiper (prev/next arrows) + main horizontal swiper (thumbs-swiper) with prev/next
    section.auction-detail
      header: company logo (auction.company.logo), stats (see per type), "Reservar visita" button/link
      <app-auctions-single-panel title="Descripción"> [innerHTML]=auction.details
      <app-auctions-single-panel title="Ficha técnica" activeIcons sheet=data_sheet video=video_url>
          (if model) "Operatividad : {operation_state.name | '--'}"  "Modelo : {model.name}"
          "Categoría : {category.name}"  (if year) "Año : {year}"
          "Subcategoría : {subcategory.name}"  (if brand) "Marca : {brand.name}"
    section.auction-comments (global testimonials): avatar /assets/images/avatars/avatar.png, {name}, time "{created_at | dateAgo}", [innerHTML]=message
  .right
    the per-type card (sections 6.1 / 6.2 / 6.3)
    .promotions swiper of auction.banners[].image (online and closed; autoplay 2500 ms)
<app-footer> <app-menu-mobile>
```

Load sequence (all 3 types):
1. The route `id` (a uid) is read.
2. **`POST /{products|sealed|multiple}/{uid}/visit/`** runs and is **awaited**. `commonService.removeVisits()` runs.
3. `byId()` runs.
4. The meta title and description are set.
5. Comments and swipers are initialised.
6. The terms checkbox is set to `auction.warranty` (disabled if already true).
7. The type-specific init runs.

If step 2 fails, the page **never loads**: the error is only `console.error`ed and the spinner stays forever. This was confirmed on prod by aborting the POST, which left the body empty apart from header and footer.

SEO per detail page (`MetaService._init` sets `document.title` and `meta[name=description]` on the client only):

| Type | Title | Description |
|---|---|---|
| online | `{name} \| Subasta Online - Individual` | `{name}` |
| closed | `{name} \| Subasta Online - Sobre cerrado` | `{name}` |
| multiple | `{name} \| Subasta Online - Múltiple` | `{name}` |

No OG tags, no canonical, and no JSON-LD on detail pages. Crawlers see the route-level title. In plp-fend, use `generateMetadata` server-side and consider `Product`/`Event` JSON-LD as an improvement.

Favorite heart on the detail card: same logic as the card, only in the logged-in online card, the closed logged-in card and the multiple card.

"Reservar visita":
- **online and multiple**: an `<a href="https://wa.me/51965942141" target="_blank">` (hard-coded WhatsApp number)
- **closed**: a `<button (click)="modalReservation()">` that opens modal-map. A guest gets the alert `Para ver los horarios disponibles debes iniciar sesión o crear una cuenta.`

The online component also has `modalReservation()`, but its template uses the WhatsApp link, so the method is dead code there.

---

## 6. Per-type detail specifics

### 6.1 Online (`pages/online/single`) — pre-offer

Header stats: `{visits} visitas | {participants} inscritos | {totalOffer} ofertas`. `participants` and `totalOffer` come from the WS, so a guest sees 0 and 0.

**Guest card** (`#guestCard`):
- countdown (`Inicia en:`)
- `h1 {name}`
- `Subasta: {date}`
- icon, `Precio base`, `USD {base_price}`
- tag `{fee.name} del precio adjudicado` (e.g. "Comisión del 6% del precio adjudicado")
- `Garantía USD {warranty_price}`
- button `Haz tu pre-oferta`, which goes to `/auth/login`

**Logged-in card**:
- a spinner mask until `LOADING.LIVE`
- countdown (only when `activeCountdown && !startLiveAuction`)
- `h1 {name}` + heart
- `Subasta: {date}`
- the current offer label: `{currentPreoffer.user}`, or `Oferta actual` when there is none
- `USD {currentPreoffer.amount}`, the fee tag and `Garantía USD {warranty_price}`

Footer when **sanctioned** (`is_sanctioned`):
- a button labelled `Haz tu pre-oferta` / `USD {base_price}`, or `Ingresar a subasta en vivo` once started
- the click opens an alert titled `CUENTA SUSPENDIDA` with `Tu cuenta ha sido suspendida hasta el <br> <strong>{sanction_end}</strong>`

Footer when **eligible**:
- a button `Haz tu pre-oferta` / `USD {amount}` (the next pre-offer amount from the WS), or `Ingresar a subasta en vivo` once `startLiveAuction`
- below it, while not started, the checkbox `He leído y acepto los` [`términos y condiciones`] `de la subasta.` The link opens modal-term with `purchase_condition`.

Init for a logged-in user:
1. `GET /billing/balance/` runs.
2. If sanctioned: `LOADING.LIVE=true`, and the displayed amount is `base_price`. No WS.
3. Otherwise `initPreoffer()` runs.
4. If `diffSeconds(date_hour) <= 60`, `startLiveAuction=true` and the start audio plays. If not, `activeCountdown=true`.

A guest gets `LOADING.LIVE=true` and no WS.

`initPreoffer()`:
1. `GET /products/{uid}/token/` returns `{token}`.
2. A `ReconnectingWebSocket` opens on `wss://api.pasalaposta.com/ws/preoffer/{auction.id}/?token={token}`.
3. Each message is `JSON.parse(data)` → `{type, message}`.
4. **On every message** the page calls `updateAvailable()` (`GET /billing/balance/`, which updates the stored user's `available`) and sets `LOADING.LIVE=true`. That is one balance call per WS message (Risk R6).

| WS `type` | payload (`message`) | UI reaction |
|---|---|---|
| `preoffer.amount` | number | `amount` = the next pre-offer value shown on the button |
| `preoffer.total` | number | `totalOffer` (header "ofertas") |
| `preoffer.participants` | number | `participants` (header "inscritos") |
| `preoffer.current` | `{amount, user}` | the current top pre-offer (label = user alias) |
| `preoffer.created` | any | `auction.warranty = true` (the user now holds a pre-offer and guarantee) |
| `preoffer.error` | `{error, message}` | `error==='insufficient_balance'` opens the NoCredit dialog (`Saldo insuficiente` + `Ir a recargar saldo.`). Anything else opens the alert with `message` |

Client → server: `{"type":"preoffer.create"}`. There is no amount: the server decides the increment. The client has **no amount validation, no increment logic and no confirmation modal**. A pre-offer is one click.

Reconnection (`app/main/core/services/reconnecting-websocket.ts`): `reconnectInterval=5000 ms`, `timeoutInterval=3000 ms`, and it auto-reconnects on close unless it was force-closed. However, the detail page **reloads the whole page on the first `onerror`**. `onclose` only logs. `close()` runs on destroy.

`offert()` (button click):
- logged-in and `startLiveAuction` → navigate to `/en-vivo/{uid}`
- logged-in and terms checked → disable the checkbox and send `preoffer.create`
- guest → alert `Antes de realizar una preoferta debes inciar sesión o crear una cuenta.` ("inciar" is a legacy typo, verbatim)
- logged-in, terms unchecked → alert `Antes de realizar una preoferta debes aceptar los términos y condiciones.`

Note: in the guest card template the button goes straight to `/auth/login`. The guest branch of `offert()` is unreachable from the guest card.

`closeTimerEvent` (countdown ≤ 60 s): `startLiveAuction=true`, and `start-auction-live.mp3` plays (stopped and cleaned up on destroy).

`isOnline()` (the navigator.onLine stream) is defined but never used.

### 6.2 Closed / sobre cerrado (`pages/closed/single`) — sealed offer

- Countdown title: `Finaliza en:`. `date_hour` here is the **closing** time.
- Header stats: `{visits} visitas | {totalOffer} ofertas`, where `totalOffer = auction.participants`.
- `Reservar visita` opens modal-map (§6.4).
- Price display respects currency: `{S/.|USD} {base_price}`. Guarantee is still printed as `USD`.
- No WebSocket. `GET /billing/balance/` is used only for `is_sanctioned`, for logged-in users.
- `auctionClosed = diffSeconds(date_hour) <= 60`, also set by the countdown event.

**Guest card**:
- countdown (while not closed)
- `h1 {name}`
- `Subasta: {date}`
- `Precio base`, `{currency} {base_price}`, the fee tag, `Garantía USD {warranty_price}`
- button `Haz tu pre-oferta`, which goes to `/auth/login`

**Logged-in card**:
- countdown (while not closed)
- `h1` + heart
- `Subasta: …`
- `Precio base`, amount, fee tag, guarantee

Footer:
- not closed, not sanctioned, and `!auction.warranty` → the **form**:
  - `legend`: `SUBASTA A SOBRE CERRADO`
  - `p`: `Realiza tu oferta a sobre cerrado con tu mejor oferta.`
  - `Monto a ofertar`: currency-masked input. Prefix `S/. ` or `USD `, thousands `,`, precision 0, placeholder `0`. `Validators.required` only, error `(*) Campo requerido.`
  - `Comentario`: textarea, optional
  - terms checkbox: `He leído y acepto los términos y condiciones de la subasta.` (opens modal-term)
  - submit `Enviar oferta`, disabled while the form is invalid or sending
- not closed, not sanctioned, `warranty` true → the "offer sent" fieldset: legend `OFERTA ENVIADA`, text `¡Tu oferta se envió con éxito! Te enviaremos un correo con los detalles y pasos a seguir.`
- not closed and **sanctioned** → **the footer is empty**. No message is shown: a legacy gap.
- closed and `warranty` → "OFERTA ENVIADA" as above
- closed without `warranty` → `Subasta cerrada`
- if `auction.winner`: `EL GANADOR DE LA SUBASTA ES`, then the avatar and `{winner}`

`onSendOffer()`:
- terms unchecked → alert `Antes de realizar una preoferta debes aceptar los términos y condiciones.`
- otherwise `POST /sealed/{uid}/envelope/ {amount, comment}`, where `amount` is a number from the currency mask
  - success → `warranty=true`, which shows "OFERTA ENVIADA"
  - 400 → native `alert(firstFieldError)` (`AppUtils.showErrors` takes the first key's first message)
  - other errors → `alert('Error al procesar datos')`

There is **no min-amount check** on the client (no ≥ base_price rule) and **no confirmation modal**. Server-side rules are unknown (Risk R2).

### 6.3 Multiple (`pages/multiple/single`) — lot preview, entry to the room
- Header stats: only `{visits} visitas`. `Reservar visita` is the WhatsApp link.
- A single card for guests and logged-in users alike:
  - countdown (`Inicia en:`) while `!startLiveAuction`
  - `h1 {name}` + heart (a guest clicking the heart goes to `/auth/login`)
  - `Subasta: {date}`
  - `USD {base_price}` (no label; the "Oferta actual" line is commented out), the fee tag, `Garantía USD {warranty_price}`
- `startLiveAuction` is set when `diffSeconds(date_hour) < 0` at load, or when the countdown fires at ≤ 60 s. The sound plays via `Audio.audioStart()`.
- Footer (only when started): button `Participar Ahora`, which calls `handleRooms()`:
  - guest → `/auth/login?returnUrl=/sala-subasta-multiple/{company.slug}`
  - logged-in → `/sala-subasta-multiple/{company.slug}`
- **No pre-offer, no WS, no terms checkbox, no balance call**. `initPreoffer`, `offert`, `offerSancioned` and `modalTerm` exist but are unreachable (copy-paste from online). No promotions swiper.
- Note: plp-fend's `resolveReturnUrl` ignores `?returnUrl=` "as Angular". Verify how the Angular login handled `returnUrl` for this flow (Risk R8).

### 6.4 Visit reservation modal (`components/modal-map`) — closed only
1. On open it calls `schedules(true)`, i.e. `GET /sealed/{uid}/available-schedules/` (auth).
   - Response fields used: `schedules[] {id, date, start_hour, end_hour, scheduled(bool), limit}`, `requirements[] {name}`, `map_url`, `address`, `reference`, `contact_name`, `contact_phone`.
   - The schedule shape is inferred from code only; it could not be fetched as a guest.
2. The UI:
   - close X
   - title `AGENDA PARA LAS VISITAS`
   - link `(*) Requisitos para el ingreso a la subasta.`, which opens modal-help (`REQUERIMIENTOS`)
   - schedule cards: `Fecha: dd/MM/yyyy`, `Desde: h:mm a - h:mm a`, a `Agendado` badge when `scheduled`, a (disabled) checkbox otherwise
   - items with `!scheduled && limit === 0` (full) are hidden
   - empty state: `NO HAY DATOS PARA MOSTRAR`
3. Clicking an unscheduled item opens the confirm alert `¿Estás seguro de registrar en este horario?` (`Aceptar`/`Cancelar`).
   - On accept: `visitReservation({schedule:id})`. **Bug**: it is called without `closed=true`, so it POSTs to `/products/{uid}/visit-reservation/` even though the schedules came from `/sealed/…`. Confirm with the backend which one is correct (Risk R3).
   - 400 → `alertService.show(firstError)`; other errors → `Error al procesar los datos.`; then the schedules are reloaded.
4. Clicking an already-scheduled item goes straight to the thank-you view.
5. The thank-you view:
   - back link `Regresar`
   - `VISITA RESERVADA`
   - `Tu visita ha sido reservada con éxito. Hemos enviado a tu correo toda la información de la visita.`
   - an iframe of `map_url`
   - `Dirección:`, `Fecha y hora:`, `Referencia:`, `Contacto:`, `Teléfono:`

---

## 7. User actions — login matrix

| Action | Where | Guest | Logged-in |
|---|---|---|---|
| Browse lists, filters, infinite scroll | lists | ✅ | ✅ |
| View detail | details | ✅ (after the `visit` POST) | ✅ |
| Favorite (heart) | card (online, multiple), detail | → `/auth/login` | POST/DELETE `/favorites/` |
| Pre-offer | online detail | button → `/auth/login` | WS `preoffer.create`, requires the terms checkbox and not sanctioned |
| Enter live room | online detail at T-60s | n/a (guest card has no live button) | → `/en-vivo/{uid}` |
| Sealed offer | closed detail | button → `/auth/login` | POST `/sealed/{uid}/envelope/` |
| Reserve visit | closed detail | alert "Para ver los horarios…" | modal-map (GET schedules, POST reservation) |
| Reserve visit | online, multiple | WhatsApp link | WhatsApp link |
| Participate (multiple room) | multiple detail after start | → `/auth/login?returnUrl=/sala-subasta-multiple/{slug}` | → `/sala-subasta-multiple/{slug}` |
| Terms modal | online (logged-in), closed (logged-in) | — | opens `purchase_condition` HTML |
| Comments | details | read-only global testimonials | same (no posting UI here) |
| Sorting | — | none | none |

The mandate also asked about a "bidding increment" and "multiple-lot bidding". Neither lives in this module:
- Live bidding with increments runs in `/en-vivo` (`main/modules/front/live`).
- Multi-lot bidding runs in `/sala-subasta-multiple` (`main/modules/front/multiple-auction`).

Both need their own source maps.

---

## 8. Differences summary and recommended split

| Concern | online | closed | multiple |
|---|---|---|---|
| List page | shared | shared (card `Finaliza`, no like) | shared (card hides offers and participants) |
| JSON-LD on list | Online schema | — | Multiple schema |
| Detail gallery, panels, comments | shared | shared | shared |
| Header stats | visitas / inscritos / ofertas | visitas / ofertas | visitas |
| Reservar visita | WhatsApp | modal-map (auth) | WhatsApp |
| Countdown title | Inicia en: | Finaliza en: | Inicia en: |
| Right card | pre-offer (WS, balance, sanction, terms) | sealed form, OFERTA ENVIADA, Subasta cerrada, winner | static + "Participar Ahora" |
| WebSocket | yes (logged-in, not sanctioned) | no | no |
| Writes | WS `preoffer.create`, visit, favorites | envelope, visit-reservation, visit, favorites | visit, favorites |
| Promotions swiper (`banners`) | yes | yes | no |
| Currency-aware price | USD hard-coded | S/. or USD | USD hard-coded |

**Recommended split**

- **015-subastas (online) + shared foundation**. The foundation lives in a `features/auctions` module and is reused by 016 and 017:
  - `client.ts`: a list fetch per kind (`products|sealed|multiple`), query mapping (`category|subcategory|company|min|max|date|page`), filters fetch, detail fetch, comments fetch, and a `visit` POST behind a `*_MODE` flag (mock by default, like `AUTH_API_MODE`). **Do not block page render on the visit POST**: make it fire-and-forget, server-side or from a Server Action.
  - types plus the raw-to-camel mappers. Tolerate: number vs string `warranty_price`; `date_hour` with a space or a `T`; null `pricing.max`; null brand/model/color/year; `company.slug`.
  - list page shell: the filter bar (company and category dropdowns, clear, price slider), the grid with skeletons, infinite scroll following `next`, "No hay resultados", then the reused `BannerCta` and brands strip.
  - detail shell: gallery (swiper is already a dependency), `Descripción` / `Ficha técnica` panels with video and data-sheet links, the comments block, the countdown component (fix: floor days, emit at ≤60 s), the terms dialog, the favorite toggle (Server Action with the bearer from the cookie session; guest → login), `generateMetadata` per detail, and visibility revalidation (reuse `useRevalidateOnVisible`).
  - online-specific: the pre-offer card (guest, eligible and sanctioned variants), a reconnecting WS wrapper (the constitution mandates a project-owned native-WS wrapper), the WS token route handler (a server-side `GET /products/{uid}/token/` with the cookie session), the WS event reducer, the NoCredit dialog and the `/en-vivo/{uid}` hand-off link (a target page that does not exist yet).
- **016-subastas-sobre-cerrado**: the closed card states (form, sent, closed, winner, sanctioned gap), the envelope Server Action (RHF + Zod + react-imask currency mask; mock mode), and the visit-reservation modal with its requirements sub-dialog (auth GET schedules, POST reservation; mock mode).
- **017-subastas-multiples**: the card variant (hide offers and participants), the static detail card with "Participar Ahora" and return-url to `/sala-subasta-multiple/{slug}` (not migrated yet), and the Multiple JSON-LD. This is the smallest of the three: mostly configuration on top of 015.

Alternative (tradeoff): 015 could hold only the shared foundation plus the online list and guest detail, with a separate 015b for the WebSocket pre-offer. That keeps 015 shippable without live WS verification. The cost is one more spec.

---

## 9. Reusable pieces already in plp-fend

| Piece | Path | Reuse notes |
|---|---|---|
| `AuctionCard` | `features/home/components/auction-card.tsx` | Already matches the legacy card (image, remaining-time badge, tag, Visitas/Ofertas/Participantes, Subasta date, Garantía, Subastado por, Precio base, `Participar`). Gaps: no favorite toggle (the heart is decorative); stats are not hidden for `multiple`; no `Finaliza` wording for sealed; the remaining-time text is day-granular ("Inicia en N días") where legacy uses timeago ("Empieza dentro de 22 horas"). Recommend moving it to `features/auctions` (or `shared`) and exporting it back to home. |
| `AuctionItem`, `AuctionKind` (`"auctions"\|"sealed"\|"multiple"`), `mapAuctionItem`, `RawAuctionItem`, `auctionDetailUrl(kind, uid)` | `features/home/types.ts`, `features/home/client.ts` (exported from `features/home/index.ts`) | The detail URL builder already maps to `/subastas`, `/subastas-sobre-cerrado`, `/subastas-multiples`. `RawAuctionItem` lacks category, subcategory, fee, brand/model/year, images, liked and company.slug, so extend it. |
| `MenuCompany`, `fetchHomeData` (`/home/1/` register + companies.logos) | `features/home` | The list pages need the register CTA and brand logos, like the legacy. |
| `BrandsSection` | `features/home/components/brands-section.tsx` | Takes `SectionState<BrandLogo[]>`. |
| `BannerCta` (`SECONDARY_BANNER` variant) | `shared/components/banner-cta.tsx`, `banner-cta.constants.ts` | Register CTA. Check whether it is static or API-fed. |
| `SectionSkeleton` | `features/home/components/section-skeleton.tsx` | Card skeletons. |
| `useRevalidateOnVisible` | `features/home/hooks/use-revalidate-on-visible.ts` | Replaces the legacy 60 s visibility reload. |
| `httpClient` / `HttpResult` | `core/http-client.ts` | Never throws; `next` and `cache` options are available. |
| `SectionState<T>` | `core/section-state.ts` | |
| Session (cookie, server-only), `fetchBalance`, `useSession`, `getSessionView`, `resolveReturnUrl`, `isLiveAuthApi` (`AUTH_API_MODE`) | `core/auth/*` | `fetchBalance` returns only `available`; it must be extended for `is_sanctioned` and `sanction_end`. The bearer token is server-only, so WS-token and favorites calls must go through a Route Handler or Server Action. |
| `RichText`, `sanitizeRichText` | `shared/components/rich-text.tsx`, `core/sanitize-rich-text.ts` | For `details`, `purchase_condition` and comment `message` (the legacy renders raw `innerHTML`). |
| `LegalDocument` | `shared/components/legal-document.tsx` | A possible body for the terms dialog. |
| Dialog patterns | `features/participate/components/video-dialog.tsx`, `features/social-support/components/support-item-dialog.tsx` (`@base-ui/react`) | For the terms, help, map and alert dialogs. |
| `checkbox-box`, `outlined-field`, form rules, `submit-errors` | `shared/components/fields/*`, `shared/lib/*` | Terms checkbox and sealed form. |
| `serializeJsonLd`, `SITE_URL` | `core/json-ld.ts`, `core/site-config.ts` | List JSON-LD. |
| Deps | `swiper@14`, `@tanstack/react-query`, `zustand`, `@base-ui/react`, `@playwright/test` | Gallery, infinite list, dialogs. |
| Env | `NEXT_PUBLIC_SOCKET_URL` already in the constitution env table | For the WS base. |
| Placeholder image | `public/images/auction-placeholder.jpg` | |

Not present yet: any `/subastas*` route in `app/(public)`, a countdown component, a filter bar or price slider, a WS wrapper, a favorites API, and audio assets (`start-auction-live.mp3`).

---

## 10. Risks and unknowns

1. **R1 — the visit POST gates detail rendering.** The legacy awaits `POST /{type}/{uid}/visit/` before `GET` detail. Guests are included, and it fires on every load. Tests and previews would inflate prod visit counters. Put it behind a `*_MODE` (mock unless live) and never block render on it. This could not be exercised on prod (aborted), so its response shape is unknown.
2. **R2 — write endpoints not exercised**: `POST /sealed/{uid}/envelope/` (request and response shape, validation messages, min amount, repeat offers), `POST …/visit-reservation/`, `POST/DELETE /favorites/`, WS `preoffer.create`. Only code-derived knowledge exists; use QA with a test account.
3. **R3 — visit-reservation URL bug.** The modal loads `/sealed/{uid}/available-schedules/` but posts to `/products/{uid}/visit-reservation/`. Confirm the correct endpoint.
4. **R4 — WebSocket auth and protocol.** The token comes from `GET /products/{uid}/token/` (auth) and travels as a `?token=` query param. The path uses the **numeric id**. Message envelope: `{type, message}`. The exact payloads (`preoffer.current` shape, error codes other than `insufficient_balance`), the token TTL and server close codes are all unverified. The guest survey saw no WS traffic. In Next, the session token is an httpOnly cookie, so fetch the WS token server-side (Route Handler) and pass only the per-auction token to the client.
5. **R5 — the "start" happens 60 s early.** The countdown and the `diff <= 60` logic flip to "Ingresar a subasta en vivo" / "Subasta cerrada" 1 minute before `date_hour`. Decide whether to preserve this; it is probably intentional so users enter the live room in time.
6. **R6 — a balance call per WS message.** `updateAvailable()` runs on every message, which becomes a request storm during busy pre-offer windows. Recommend throttling or refreshing only on `preoffer.created` / `preoffer.error`.
7. **R7 — timezone.** The API sends naive Lima times in two formats. The countdown must parse them as `America/Lima` (UTC-5, no DST), not browser-local.
8. **R8 — hand-offs to unmigrated modules**: `/en-vivo/{uid}`, `/sala-subasta-multiple/{slug}` and `/admin/recargar-saldo`, plus the `?returnUrl=` behaviour (plp-fend's `resolveReturnUrl` ignores it). Decide on temporary behaviour: link to legacy URLs, or leave them 404.
9. **R9 — unknowns**: `visibility === 2` (renames the header title to "Venta a sobre cerrado"), `auction_state` / `type` semantics, `consider_reservation_price`, `lot_number` and `streaming_url` (unused here). The page size is unknown, and no prod list exceeded one page.
10. **R10 — no sealed data on prod or QA** (`count:0` on both on 2026-09-24). A closed detail response has not been sampled. Assume the same keys as products (the legacy reads the same fields plus `winner`), but verify.
11. **R11 — legacy bugs not to port**: countdown days rounding; the slider refetch using `urlNext`; the sanctioned closed footer being empty; the unreachable guest `offert()` branch; the online `modalReservation` dead code; the multiple WS dead code; the "inciar" typo (decide: keep verbatim or fix); USD hard-coded for the guarantee; `NgxRange` unused; `expansion-panel` unused; `Auction` model null-crashes.
12. **R12 — XSS.** `details`, `purchase_condition` and comment `message` are CMS HTML rendered with `innerHTML` (the `details` field has 17-40 KB of Word markup). Sanitize with `sanitizeRichText`.
13. **R13 — SEO.** The legacy sets detail meta client-side only. Detail pages should use `generateMetadata`, with the description possibly derived from the name plus the company. Detail URLs are uids, so check the sitemap strategy (dynamic list from the API?).

---

## 11. Survey log (prod, GET-only)
- Pages loaded: `/subastas`, `/subastas-sobre-cerrado`, `/subastas-multiples`, `/subastas/34a5646d-3bb2-4916-bbe3-0100f37c0f8c`, `/subastas-multiples/02778664-19ae-428a-ae4a-1604ce21bf68`.
- API calls seen on lists:
  - `/subastas`: `GET /products/`, `/categories-filter/`, `/home/1/`
  - `/subastas-sobre-cerrado`: `GET /sealed/`, `/categories-filter/sealed/`, `/home/1/`
  - `/subastas-multiples`: `GET /multiple/`, `/categories-filter/multiple/`, `/home/1/`
- On details, the only API call was `POST /{products|multiple}/{uid}/visit/`, which was **aborted**, so the pages stayed empty. Detail JSON was fetched directly via GET instead.
- WebSockets opened as guest: **none**.
- Other aborted non-GETs: GA4 `g/collect` beacons only.
- Scratch artifacts (ephemeral): `/private/tmp/claude-501/-Users-htrigoso-Documents-AlimDreams-2026-plp-fend/3769605b-a310-42ac-88cd-5960f36efe69/scratchpad/` (`survey-*.json`, `api*.json`, screenshots).
