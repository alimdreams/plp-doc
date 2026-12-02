# Source map — legacy Angular "Mis subastas" (`/admin/mis-subastas`)

> Purpose: self-contained reference for writing speckit spec 026 (`026-admin-mis-subastas`).
> Written 2026-09-26. Legacy repo: `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend` (paths relative to `src/`).
> Production survey: GET only (`curl`). Guest GET of `https://www.pasalaposta.com/admin/mis-subastas` (200, SPA shell — the static HTML carries only the default site `<title>`; the legacy sets the real title client-side and, for a guest, ends on the home page per the same broken `AuthGuard` redirect already recorded in `admin-profile.md` §1, which curl cannot reproduce because it never runs the app's JS). Unauthenticated GET of `https://api.pasalaposta.com/api/my-auctions/` → `403 {"detail":"Las credenciales de autenticación no se proveyeron."}`, `allow: GET, HEAD, OPTIONS` (2026-09-26). Nothing was submitted, no login, no credentials, no favorite toggled. The authenticated page and the real payload of the endpoint could not be observed: everything authenticated below comes from the legacy source and is flagged in §9.
> Path aliases in the legacy repo: `@app/*` = `src/app/main/core/*`, `@core/*` = `src/@core/*`.
> Companion maps: `admin-profile.md` (admin shell, guard, session handling: reused), `admin-billing-history.md` and `admin-status-account.md` (sister list pages: paginator/"Ver más" conventions do **not** apply here, see §0), `auctions.md` (auction card fields/statuses/kinds and the favorite POST/DELETE mechanics, already documented for public pages and reused as-is here).

---

## 0. TL;DR

- One page, **no tabs, no filters, no search, no pagination** — unlike `admin-billing-history.md` and `admin-status-account.md`. `admin/mis-subastas` (lazy `auction/index.module.ts`, `AuthGuard`) renders a header ("Mis subastas" + subtitle) and a single **CSS grid of cards**, one per auction the user has bid on, each showing the auction's kind (Online / Sobre cerrado / Múltiple), a cover image with a gallery modal, a favorite heart, visit/offer/participant counts, the user's own last offer, and a **won/lost outcome pill** with the winning amount. Then the community banner and the footer.
- One endpoint: `GET {api}/my-auctions/` (`ApiService.myAuction.uri()`), Bearer token by interceptor, **no query params at all**. The response is consumed as a **plain array** (`this.auctions = res`), not the `{count, next, results}` shape of the sibling list pages: the client fetches everything in one call and there is no "load more".
- Two more calls are reused from the public auction cards (`auctions.md`): `POST /favorites/ {auction: id}` and `DELETE /favorites/{id}/` for the heart toggle. No other write.
- Every card unconditionally renders a **"Ganaste la subasta" / "Perdiste la subasta"** pill (green `is_winner: true` / red otherwise) with `USD {last_offer}`: nothing in the template branches on an "in progress" state, so this list reads as **the user's finished bidding history** (win/lose), not a live tracker of ongoing auctions — see §9 for why this is inferred, not confirmed against a real payload.
- Guard: `AuthGuard` on `mis-subastas` (same broken guest redirect as the profile, `admin-profile.md` §1). The module's `'**'` child redirects to `''`. Title `Mis subastas | Pasa La Posta`, description = the site default.
- Entry point: already wired in plp-fend. `features/layout/constants.ts` `USER_MENU` has `{ title: "Mis subastas", href: "/admin/mis-subastas" }` (verified against the legacy `layout/components/toolbar/data.ts`: title `Mis subastas`, route `/admin/mis-subastas`, exact match).
- Legacy quirks that matter: the `loading` flag is really a "loaded" flag (starts falsy, spinner shows while `!loading`, set to `true` only on a **successful** resolve — a failed request has no `.catch` and spins forever, same bug family as the sibling list pages); the amount pipes are the bare Angular `number` pipe (no fixed 2-decimals like the sibling pages' currency/`1.2-2`); the "ofertas" stat only appears for online auctions (`type === 1`); the empty-state `<li>` carries a **mismatched class** (`auction-list__item` instead of `my-auction-list__item`), so it gets none of the grid item's card styling; `AppCountdownModule` is imported in the module but never used in the template (dead import).

---

## 1. Routing, guard, SEO, shell

`app/main/modules/admin/admin.module.ts`: path `mis-subastas` → lazy `./auction/index.module`, `canActivate: [AuthGuard]`, `data.title = 'Mis subastas | Pasa La Posta'`, `data.description = 'Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.'` (the site default, applied client-side by `AppComponent.initSeoMeta()`; no robots meta tag — plp-fend's `app/robots.ts` already disallows `/admin`).

`auction/index.module.ts` routes: `'' → AdminAuctionComponent` (resolver `{ data: MyAuctionService }`, whose `resolve()` is `Promise.all([]).then(resolve)` — resolves nothing, exactly the dead-resolver pattern of every sibling admin page) and `'** → redirectTo: ''`. So `/admin/mis-subastas/<anything>` lands back on `/admin/mis-subastas` (plp-fend: a `next.config` redirect, same convention as `admin-billing-history.md` §1).

Guard: `AuthGuard` (`main/core/guards/auth.guard.ts`): `commonService.isLogged()` = `!!localStorage token`; if not, `router.navigate(['/login'], {queryParams: {return: state.url}})`, and `/login` is not a route, so the app-level `'** → ''` sends the guest to the home page — the same bug already recorded in `admin-profile.md` §1. plp-fend sends guests to `/auth/login?returnUrl=` via `proxy.ts` (`/admin/:path*` already covers this route). 403 on any call → logout by the HTTP interceptor (modelled in `core/auth`).

Shell (`auction/index.component.html`): `<app-toolbar>` → `section.section-auction` → `<app-banner-cta type="community">` → `<app-footer>` → `<app-menu-mobile>`. Same shell as every admin page: plp-fend `(admin)` layout (SiteHeader/SiteFooter/WhatsappWidget) + `BannerCta variant="community"`. No sidebar, no breadcrumb.

Entry point (verified): `features/layout/constants.ts` `USER_MENU` already has `{ title: "Mis subastas", href: "/admin/mis-subastas" }` (6th item, desktop and mobile dropdown) — this matches the legacy `layout/components/toolbar/data.ts` (`title: 'Mis subastas'`, `route: '/admin/mis-subastas'`) exactly, so no further entry-point work is needed for 027. Nothing else in the legacy links to this page (no card, no note, no button references `mis-subastas` anywhere outside the toolbar dropdown and the admin routing module).

Production check (2026-09-26, GET): `https://www.pasalaposta.com/admin/mis-subastas` → 200, the SPA's static shell (the pre-rendered `<title>` is the app default `Subastas Online en Perú | Pasalaposta`, not the route's title — the legacy sets it with JS after bootstrap, which `curl` never runs). The guest redirect to the home page could not be re-observed with `curl` (no JS execution) but follows the same `AuthGuard` code already verified for `admin-profile.md`.

---

## 2. Page structure and copy (Spanish, verbatim)

```
section.section-auction   %section__wrapper (width 100%, max 1440, side padding 16), padding-top 32 / bottom 32 (80/56 from 992px), min-height 100vh
├─ __header                padding-bottom 16 (40 from 992px)
│   ├─ h1  "Mis subastas"                                                              headline-medium 28px/128.5%/-0.25px/weight 500; display-medium 45px/52px from 992px
│   └─ p   "Administra y sigue el estado de tus subastas en un solo lugar. ¡Haz tu     padding-top 8, body-medium 14px/142%; body-large 14px/150% from 992px
│           mejor oferta y gana!"
└─ __content
    ├─ (loading) centered spinner (SVG, 50×50 circle, r=20, stroke-width 3), no text, while !loading
    └─ (loaded)  ul.my-auction-list  — CSS grid, columns repeat(auto-fill, minmax(290px, 1fr)), gap 16 (24 from 992px)
        ├─ li.my-auction-list__item  × N   (2.1, one per auction)
        └─ li.auction-list__item  (*ngIf auctions.length === 0)  "No hay resultados"   — mismatched class, see §9
```

Nothing between the section and the community banner (no note, no balance chips, no sanction bar): this is the simplest of the four admin list pages.

### 2.1 Card (`my-auction-list__item-main`)

Container: `background: var(--white)`, `border: 1px solid rgba(37, 86, 240, 0.25)`, `border-radius: 24px`, `box-shadow: 0 3px 6px rgba(0,0,0,.06), 0 3px 6px rgba(0,0,0,.1)`, `overflow: hidden`, full height, flex column.

**Kind indicator** (`.indicator`, absolute top-right, `padding: 5px 14px`, `border-radius: 0 0 0 12px`, icon 18×18 + `span` 12px), by `auction.type` (`[attr.data-type]`):

| `type` | Icon | Label | Background | Text/icon colour |
|---|---|---|---|---|
| `1` | hammer (inline SVG) | **Online** | `--bg-primary` `#e1fe2f` | `--txt-primary` `#23252e` |
| `2` | envelope (inline SVG, Material "mail" glyph) | **Sobre cerrado** | `--bg-black` `#353845` | `--bg-primary` `#e1fe2f` |
| `3` | 2×2 grid (inline SVG) | **Múltiple** | `--bg-brand1` `#2556f0` | `--white` |

These three values match the `type` field already documented in `auctions.md` (online/sealed/multiple auction kinds), reused verbatim here.

**Image / gallery** (`figure`, `role="button"`, click → `modal(auction)`):

- `<img [src]="getImage(auction)">`: `auction.auction_media.main_image` when truthy, else the fallback **`/assets/images/video-2.png`** (a different default from the public auction card's fallback — the "my auctions" list has its own). `width: 100%`, `object-fit: cover`, `aspect-ratio: 2` (2:1).
- Hover reveals `.wave`: `background: rgba(0,0,0,.5)` sliding up from the bottom (`transform: translateY(100%)` → `0`, `transition: .35s`) with a centred 32.667×32.667 "expand" icon (magnifier/corners SVG, white). **The hover overlay appears on every card regardless of whether there are images to show** — `modal()` only opens the dialog when `auction.auction_media.images.length > 0`; with an empty gallery the figure is still `role="button"` and still shows the hover affordance but clicking does nothing (legacy quirk, not reproduced: plp-fend should gate the hover affordance on `images.length > 0` too, decision for the spec).
- Favorite heart (`.favorite`, absolute bottom-right, `background: var(--bg-secondary-light)` `#eff5ff`, `border-radius: 6px`, `padding: 6px`): outline heart by default, filled heart on hover or when `auction.liked` is truthy (both paths filled `#2556F0`; CSS swap via `.icon__inactive` / `.icon__active`, no colour change, only outline vs solid). Click → `liked(auction)`.

**Card body** (`.card`, `padding: 12px 16px 16px`):

- `.tag-sm` **"Lote: {{ auction.id }}"** (pill, `--brd-secondary-light` border, `--bg-secondary-light` background, `--txt-secondary-brand` `#2556f0` text).
- `h3.ellipsis-2` `{{ auction.name }}` (2-line clamp, `[title]="auction.name"` for the full name on hover) — headline-small 18px/133% weight 400 (regular, unlike most `h3` in the app which use the medium variant).
- Summary row (`ul.card__content__summary`, `border-top`/`border-bottom: 1px solid var(--brd-primary-on)` `#ecedf2`, `padding: 12px 0`, flex-wrap, gap 8), each `li` an icon (16×16, fill `#8890A8`) + body-small (12px/133%) text:
  1. **"{{ auction.visits }} visitas"** — always.
  2. **"{{ auction.total_offers }} ofertas"** — only `*ngIf="auction.type === 1"` (online auctions only; sealed and multiple auctions show no offers count — legacy inconsistency, kept).
  3. **"{{ auction.participants }} participantes"** — always.
- Offer block (`.card__content__body__offer`, centred, gap 12): a 36×36 gavel/hand icon + **"Última oferta recibida"** (body-small, `--txt-secondary` `#545c75`) / **"USD {{ auction.my_last_offer | number }}"** (headline-small-m, 18px/133% weight 500).
- Fee tag: **"{{ auction.fee.name }} del precio adjudicado"** (`.tag-sm`, centred) — same copy convention as the public auction card (`auctions.md`, e.g. "Comisión del 6% del precio adjudicado").
- Outcome pill (`.card__content__body__actions`, pill `border-radius: 999px`, `padding: 6px 32px`, centred, **always rendered, no `*ngIf`**): `[class.loser]="!auction.is_winner"` — background `--bg-success` `#439f6e` when `is_winner` is truthy, `--bg-error` `#f93232` (`.loser`) otherwise. Two lines, both white:
  - `span.name`: **"{{ auction.is_winner ? 'Ganaste' : 'Perdiste' }} la subasta"** (body-small).
  - `span.value`: **"USD {{ auction.last_offer | number }}"** (body-large, weight 500).

### 2.2 Loading / empty

- While `!loading`: a centred spinner (inline SVG, `viewBox 0 0 50 50`, circle `r=20`, `stroke-width 3`, class `spinner`/`path` — a generic spinning-circle animation shared across the app), no label text, `w-100 f-center` wrapper. No skeleton (unlike the sibling list pages).
- Empty result: `*ngIf="auctions.length === 0"` renders **`<li class="auction-list__item"><p>No hay resultados</p></li>`** as a sibling of the `*ngFor` inside the same `<ul>`. The class is a typo (the grid/card styles are all scoped to `.my-auction-list__item`, not `.auction-list__item`), so this message renders as **plain, unstyled text** inside the grid, not a styled empty card (§9).

### 2.3 Gallery modal (`AdminAuctionModalComponent` / `AdminAuctionSwiperComponent`)

`MatDialog.open(AdminAuctionModalComponent, { disableClose: false, panelClass: 'modal-full-swiper', width: '800px', data: auction.auction_media.images })`.

- Header: a single close (X) button, top-right (`justify-content: flex-end`), no title text.
- Content (`padding: 0`): `<app-admin-auction-swiper [images]="images">` — a `<swiper-container>` (Swiper web component, `init="false"`, initialized in `ngAfterViewInit` after a 10 ms `setTimeout`) with one `<swiper-slide><img [src]="image.image"></swiper-slide>` per image, plus two 48×48 nav buttons (`.x-swiper-button-prev` / `-next`, absolute, vertically centred) using `mat-icon [svgIcon]="'swiper-arrow-left'|'swiper-arrow-right'"` (an icon already registered globally and reused by the site's other galleries — `@core/components/banner`, the multiple-auction swiper modals — so no new asset).
- Swiper config (`modalSwiperConfig`, `@core/config/config-swiper.ts`): `modules: [A11y, Pagination]`, `a11y.enabled: true`, `speed: 800`, `effect: 'slide'`, `loop: true`, `spaceBetween: 26`, `slidesPerView: 1`, `navigation` bound to the two buttons above. (Pagination module is imported but no pagination element is declared in the template, so no dots render — dead config, not migrated.)
- `disableClose: false`: Esc and the backdrop both close it (unlike the confirm/alert dialogs of the money-flow pages, which use `disableClose: true`).

---

## 3. Behaviour

### 3.1 Load (`ngOnInit`)

`myAuctionService.list().then(res => { this.loading = true; this.auctions = res; })` — **no `.catch`**. `loading` starts `undefined` (falsy): the template shows the spinner while `!loading`. On a **successful** resolve `loading` becomes `true` and the list renders (even if `res` is an empty array — the empty-state `<li>` then takes over inside the same grid). On a **failed** request the promise rejects, nothing catches it, `loading` never flips: **the spinner spins forever** — the same "no catch → infinite loading" bug already documented for `admin-billing-history.md` and `admin-status-account.md`. Naming: `loading` is really "loaded"/"ready", not "in flight".

### 3.2 Gallery (`modal(auction)`)

`modal({ auction_media: { images } })`: if `images.length > 0`, opens the dialog of §2.3 with `data: images`; the returned `dialogRef` is stored on the component and cleared in `afterClosed()`. If `images.length === 0`, the method returns without opening anything (the click is silently swallowed; see the hover-affordance quirk in §2.1).

### 3.3 Favorite toggle (`liked(auction)`)

Identical mechanics to the public auction card, already documented in `auctions.md` (§"Heart"/favorites): guest (`!commonService.getUser()`) → `router.navigate(['/auth/login'])`; logged-in and `AppUtils.isNumeric(auction.liked)` (i.e. `liked` already holds a favorite id) → `authService.deleteFavorites(auction.liked)` then set `auction.liked = false`; otherwise → `authService.addFavorites({ auction: auction.id })` then set `auction.liked = res.id`. No optimistic UI beyond this (no loading state on the heart itself, no error handling — a rejected promise here is also uncaught).

### 3.4 What is not in the legacy

No sorting, no filtering, no search, no pagination, no "load more", no tab to distinguish ongoing vs. finished vs. won vs. lost auctions, no date shown per card (no bid date, no auction end date), no link from the card to the auction's detail page (the only click targets are the image → gallery modal, and the heart → favorite toggle — there is **no way to navigate from this list to the auction detail page itself**), no empty-state styling, no retry-on-error affordance, no count of how many auctions total.

---

## 4. Data layer

Base `environment.api` (prod `https://api.pasalaposta.com/api`), Bearer token by interceptor (403 → logout, modelled in `core/auth`).

| Call | Verb / URL | Query / body | Response (legacy usage) |
|---|---|---|---|
| `MyAuctionService.list()` | `GET /my-auctions/` | none | a **plain array** (not `{count,next,results}`); each item consumed as described in §2.1/§5 |
| `resolve()` | none | — | `Promise.all([])`: nothing is loaded by the route resolver |
| `AuthService.addFavorites({auction: id})` | `POST /favorites/` | `{auction: id}` | `{id}` (stored in `auction.liked`) — reused from `auctions.md` |
| `AuthService.deleteFavorites(likedId)` | `DELETE /favorites/{id}/` | — | 2xx (no body read); `auction.liked` set to `false` — reused from `auctions.md` |

Row/card shape, as read by the templates (types unconfirmed — see §9): `{ id, name, type (1|2|3), auction_media: { main_image, images: [{ image }] }, visits, total_offers, participants, my_last_offer, fee: { name }, is_winner, last_offer, liked }`. `total_offers` is only read when `type === 1`; every other field is read unconditionally.

Production probe (GET, unauthenticated, 2026-09-26): `GET /my-auctions/` → `403 {"detail":"Las credenciales de autenticación no se proveyeron."}`, `allow: GET, HEAD, OPTIONS` (read-only endpoint, same shape as every other admin list endpoint already surveyed). No pagination query params exist to test (the client never sends any).

Local persistence: none.

---

## 5. Formats and copy

- Money: **bare Angular `number` pipe** (`{{ auction.my_last_offer | number }}` / `{{ auction.last_offer | number }}`), `LOCALE_ID = 'es-PE'`, literal `USD ` prefix typed in the template (not a currency pipe). With no `digitsInfo` argument Angular's `DecimalPipe` defaults to `minIntegerDigits:1, minFractionDigits:0, maxFractionDigits:3`: e.g. `1234` → `USD 1,234`; `1234.5` → `USD 1,234.5`; `1234.567` → `USD 1,234.567` (rounded to 3 decimals, **not** the fixed-2-decimals convention (`1.2-2`/currency pipe) used by `admin-billing-history.md` and `admin-status-account.md`). A `null`/`undefined` amount renders nothing (empty pipe output), leaving a bare `USD ` in the DOM.
- Counts (`visits`, `total_offers`, `participants`): interpolated as-is, no pipe, so any decimal or string value from the API prints unformatted.
- All copy in §2 is Spanish and verbatim, including "¡Haz tu mejor oferta y gana!", "Ganaste la subasta" / "Perdiste la subasta", "Lote: {id}", "Última oferta recibida", "{fee.name} del precio adjudicado", "No hay resultados", "Online" / "Sobre cerrado" / "Múltiple".

---

## 6. States

| State | Legacy |
|---|---|
| Loading (first, and forever on error) | centred spinner, no text; **no `.catch`**, so a failed request never leaves this state |
| Loaded, with results | grid of cards, §2.1 |
| Loaded, empty array | unstyled `<li>` "No hay resultados" (mismatched CSS class, §2.2) |
| Gallery available (`images.length > 0`) | click on the image opens the swiper modal |
| Gallery empty | click on the image does nothing (hover affordance still shows) |
| Guest clicks the heart | redirect to `/auth/login` |
| Logged-in clicks the heart | POST/DELETE `/favorites/`, icon swaps outline/filled |
| Session rejected (403) | interceptor logout |
| Auction won | green pill, "Ganaste la subasta" |
| Auction lost (or `is_winner` falsy/absent) | red pill, "Perdiste la subasta" |

---

## 7. What wraps it

Toolbar with the user menu (already migrated, entry point confirmed in §1), community banner, footer, mobile menu. No sidebar, no breadcrumb, no countdown (the imported `AppCountdownModule` is dead — never referenced in the template).

---

## 8. (reserved — parity measurements added after implementation)

---

## 9. Unknowns and risks

1. **Authenticated payload never observed.** No credentials were used; the row shape of §4 is modelled entirely from the template bindings and parsed leniently by inference. Before enabling a "live" API mode, a maintainer must compare one real response — in particular whether `is_winner`/`last_offer` are present (and what they mean) for an auction the user is still actively bidding on.
2. **No tabs, no status field, no date — is this "history" or "everything"?** The template unconditionally renders a won/lost pill for every card, which strongly suggests the endpoint returns only **finished** auctions the user bid on (a bidding history), not a live tracker of currently-open auctions the user is participating in. But nothing in the code confirms this (no `auction_state`/`status` field is read, no date is shown, there's no "en curso" branch). The task brief's assumption of tabs (`En curso`/`Ganadas`/`Perdidas`/`Ofertadas`, mirroring `admin-billing-history.md`) **does not match the legacy code**: there are no tabs, no `mat-tab`, and no client-side status filter anywhere in this module. The spec writer must decide whether plp-fend (a) keeps the legacy's flat list as-is, or (b) adds tabs/filters as a genuine improvement — and if (b), the filter values would have to come from a **new** field the current endpoint may or may not already return (unverified).
3. **Unbounded fetch, no pagination.** Unlike every other admin list page, `GET /my-auctions/` takes no `page`/`search` and the client renders the entire array at once. If a heavy bidder has hundreds of rows this has no cap in the legacy. The spec writer should decide whether to add client- or server-side pagination in plp-fend (safe default) or preserve the unbounded fetch for parity.
4. **`getImage` fallback asset** `/assets/images/video-2.png` needs an equivalent placeholder shipped in plp-fend (`public/`) — distinct from the public auction card's own fallback image already tracked in `auctions.md`.
5. **No detail link.** There is no way to navigate from a card to the auction's own detail page (`/subastas/...`, `/subastas-sobre-cerrado/...`, `/subastas-multiples/...`, per `auctions.md`'s URL builder) — only the image (gallery) and the heart are clickable. The spec writer should decide whether adding a detail link is an in-scope improvement (kept out of the legacy) or explicitly deferred.
6. **Legacy bugs not reproduced by default (call out per spec Clarifications):** `loading` flag semantics/infinite spinner on error (no `.catch`); hover "expand" affordance shown even when the gallery is empty; empty-state `<li>` with a mismatched CSS class (unstyled "No hay resultados"); `total_offers` shown only for `type === 1` with no equivalent for sealed/multiple; bare `number` pipe instead of a fixed-2-decimals currency format (inconsistent with the sibling admin pages); dead `AppCountdownModule` import; unused `Pagination` swiper module (no pagination dots rendered) in the gallery modal; the guest redirect to the home page (`admin-profile.md` §1 bug, same everywhere).
7. **Favorite/heart error handling** is uncaught in the legacy (`addFavorites`/`deleteFavorites` promises have no `.catch` in this component either) — same as `auctions.md` already flags for the public cards. plp-fend should decide on a consistent error UX for the heart across all pages that reuse it, not just this one.
8. **`fee.name` / `auction_media` / `type` null-safety.** As in `auctions.md` §"dereferences...without null checks", the template reads `auction.fee.name` and `auction.auction_media.main_image`/`.images` without guards; a row missing either would throw in the legacy. plp-fend's mapper should default these defensively rather than reproduce the crash.
9. Other admin pages (perfil, estado de cuenta, recargar/recuperar saldo, facturación, favoritos) are separate modules; this page links to none of them and none of them links here (only the shared toolbar dropdown does, per §1).
10. Parity against production at 1440/1024/768/375 is possible only for the guest redirect and the static shell; the authenticated grid, the gallery modal and the favorite toggle are checked only against the legacy SCSS/TS above (§8 is filled in after implementation, per the project convention).
