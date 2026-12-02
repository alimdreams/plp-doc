# Source map — legacy Angular "Favoritos" (`/admin/favoritos`)

> Purpose: self-contained reference for writing speckit spec 027 (`027-admin-favoritos`).
> Written 2026-09-26. Legacy repo: `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend` (paths relative to `src/`).
> Production survey: GET only. Guest GET of `https://www.pasalaposta.com/admin/favoritos` → 200, the generic SPA `index.html` shell (`<title>Subastas Online en Perú | Pasalaposta</title>`, the app's default/home title, not the route's — confirming the same client-side guest-redirect-to-home bug already recorded for every other `/admin/*` page in `admin-profile.md` §1: the server always answers the same static shell, then Angular's `AuthGuard` bounces a guest to `/login?return=…`, itself a dead route, before it ever swaps in the "Favoritos" title). Unauthenticated GET of `https://api.pasalaposta.com/api/favorites/` → `403 {"detail":"Las credenciales de autenticación no se proveyeron."}`, header `allow: GET, POST, HEAD, OPTIONS` (the list endpoint accepts GET and POST; `DELETE` only exists on the detail endpoint `/favorites/{id}/`, not probed — no id is known without a session, and nothing may be submitted). Nothing was submitted, no login, no credentials, nothing favorited or unfavorited. The authenticated page and the real payload of `GET /favorites/` could not be observed: everything authenticated below comes from the legacy source and is flagged in §9.
> Path aliases in the legacy repo: `@app/*` = `src/app/main/core/*`, `@core/*` = `src/@core/*`.
> Companion maps: `admin-profile.md` (admin shell, guard, session handling: reused), `admin-status-account.md` (sister list page, conventions), `auctions.md` (favorite heart / API already documented for public pages).

---

## 0. TL;DR

- One page, no form, no tabs, no filters: `admin/favoritos` (lazy `favorite/index.module.ts`, `AuthGuard`). It shows the logged-in user's favorited auctions as a responsive card grid, reusing the exact same `<app-auction>` card component the public list pages use (`auctions.md` §4.3), each with its own favorite heart.
- One call: `AuthService.getFavorites()` → `GET /favorites/`, destructured as `{next, results}`. **No page or search param is ever sent, `next` is captured but never followed, `count` is never read, and there is no "Ver más"/pagination UI at all**: whatever the backend's first page contains is the entire list, forever, no matter how many favorites the user has. This is a more severe version of the "no pagination on this call" pattern in `admin-status-account.md` (which at least follows `next` for its mobile cards).
- **Card-type bug**: the favorites list passes each item to `<app-auction [auction]="auction.auction">` with **no `auctionType`, `titleAgo` or `showLike` override**, so every favorited auction renders with the card's **`online`** defaults regardless of whether the underlying auction is actually online, closed ("sobre cerrado") or multiple. Consequences: Ofertas/Participantes stats always show (the public multiple list hides them), the countdown/timeago prefix is always "Empieza", and — most importantly — clicking the image, the heart's sibling, or "Participar" always navigates to **`/subastas/{uid}`**, even for a favorited closed or multiple auction, whose real detail routes are `/subastas-sobre-cerrado/{uid}` and `/subastas-multiples/{uid}`. A favorited non-online auction is effectively unreachable from this page (wrong route, most likely a 404 downstream). See §9.1.
- **Unfavoriting doesn't leave the list**: the card's own heart (`showLike` defaults `true`) still works (`DELETE /favorites/{liked}/`), but the favorites page's `this.auctions` array is never touched by that toggle — the card just flips to the inactive heart in place. The item stays on screen, out of sync with the backend, until a full page reload.
- Loading/empty/error: 4 `<app-auction-skeleton>` placeholders while a badly-named `loading` flag is falsy (it is set **`true`** only once the fetch *resolves*, i.e. it really means "loaded", not "is loading"); `No hay resultados` when the resolved array is empty; **no `.catch`** on the fetch promise, so a failed request leaves the skeleton grid forever (the same uncaught-promise bug as `admin-status-account.md` §7.5).
- Shell: public toolbar + page + community banner + footer + mobile menu, no sidebar, no breadcrumb — identical shell/guard pattern to every other `/admin/*` page.
- The route's `AuthGuard` resolver (`FavoriteService`) resolves nothing (`Promise.all([])`), same convention as every sibling admin resolver; the real data fetch happens in the component's `ngOnInit`, not in the resolver.

---

## 1. Routing, guard, SEO, shell

`app/main/modules/admin/admin.module.ts` (routes array, 4th of 7 children): `path: 'favoritos'`, `data.title = 'Favoritos | Pasa La Posta'` (correct — **not** a copy-paste, unlike `recargar-saldo`/`recuperar-saldo` which share one wrong title, see `admin-recover-balance.md` §1), `data.description = 'Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.'` (the site-wide default, same as every admin route), lazy `loadChildren: () => import('./favorite/index.module').then(m => m.IndexModule)`, `canActivate: [AuthGuard]`.

`favorite/index.module.ts` declares one component and two routes:
```ts
{ path: '', component: AdminFavoriteComponent, resolve: { data: FavoriteService } }
{ path: '**', redirectTo: '' }
```
`FavoriteService.resolve()` (in `favorite/index.services.ts`) is the same do-nothing shape as `RecoveryBalanceService`/`AccountService`: it stores `route.params` in an unused field and returns `Promise.all([]).then(() => resolve())` — the navigation is never blocked and nothing is preloaded. Any unknown child path (`/admin/favoritos/x`) redirects to `/admin/favoritos` itself (the `'**'` catch-all), not a 404.

Module imports: `SharedModule`, `LayoutModule`, `AppCountdownModule`, `AppAuctionModule` (exports `AuctionComponent`/`app-auction` and `AuctionSkeletonComponent`/`app-auction-skeleton`, documented in full in `auctions.md` §3/§4.3), `AppBannerCtaModule`. **`AppCountdownModule` is a dead import**: nothing in `index.component.html`/`.ts` uses `<app-countdown>` or any countdown API — leftover, like the dead imports flagged in `admin-status-account.md` §2.7 and `admin-recover-balance.md` §2. `Router` is also injected into `AdminFavoriteComponent`'s constructor but never called — another dead import/dependency.

Guard: `AuthGuard` (`main/core/guards/auth.guard.ts`), the same broken guest redirect documented in `admin-profile.md` §1: `commonService.isLogged()` false → `router.navigate(['/login'], { queryParams: { return: state.url } })`, and `/login` is not a registered route, so the app-level `'**' → ''` wildcard sends the guest to the home page (verified pattern; production GET above shows the generic shell that this client-side bounce would apply to). plp-fend sends guests to `/auth/login?returnUrl=` instead (`proxy.ts` already covers `/admin/:path*`, per 021's convention).

Shell (`favorite/index.component.html`): `<app-toolbar>` → `section.section-favorite` → `<app-banner-cta type="community">` → `<app-footer>` → `<app-menu-mobile>`. Identical shell to every other admin page: plp-fend's `(admin)` layout (`SiteHeader`/`SiteFooter`/`WhatsappWidget`) + `BannerCta variant="community"`. No sidebar, no breadcrumb, no countdown (the `AppCountdownModule` import is dead, see above).

Entry point: the user dropdown item **"Mis favoritos"** → `/admin/favoritos` (legacy `app/layout/components/toolbar/data.ts`: `{ title: 'Mis favoritos', route: '/admin/favoritos' }`). This is **already present** in plp-fend's `features/layout/constants.ts` `USER_MENU` (`{ title: "Mis favoritos", href: "/admin/favoritos" }`, verified in this repo, desktop and mobile) and already listed as "unmigrated" in `admin-profile.md` §1's table of the seven admin children. No other legacy page links to `/admin/favoritos` (the public auction cards' heart favorites/unfavorites in place; it never links to this listing page).

SEO: private page, `noindex, nofollow`, no canonical, no Open Graph (constitution 021, same as every admin page). Title `Favoritos | Pasa La Posta` needs no correction here (unlike 024's `recuperar-saldo`).

---

## 2. Page structure and copy (Spanish, verbatim)

```
<app-toolbar>
section.section-favorite        %section__wrapper; padding-top/bottom 32 (80/56 from lg=992px); min-height 70vh
├─ __header                     padding-bottom 16 (40 from lg)
│   ├─ h1  "Mis favoritos"          headline-medium: 28px/128.5%/-0.25px/weight 500; display-medium 45px/52px from lg
│   └─ p   "Encuentra aquí todos los artículos que has marcado como favoritos para
│           acceder a ellos fácilmente."   padding-top 8, body-medium 14px/142% (body-large 14px/150% from lg), text-align justify
└─ __content
    └─ ul.favorite-list           display grid, grid-template-columns repeat(auto-fill, minmax(290px, 1fr)), gap 24
        └─ li.favorite-list__item  → <app-auction-skeleton>  (while !loading, ×4)
                                    or <app-auction [auction]="auction.auction">  (once loaded, one per favorite)
        (if loaded and empty) p.favorite-no-results  "No hay resultados"   body-large (14px/150%)
<app-banner-cta type="community">
<app-footer>
<app-menu-mobile>
```

There is no search box, no chips, no table/cards breakpoint switch, no "Ver más", no note block, no sanction bar — the page is exactly: header, one grid, done. This is the simplest of the four already-mapped admin list/form pages.

The grid has a single breakpoint-free rule (`auto-fill, minmax(290px, 1fr)`): it is a fluid grid, not a fixed 1/2/3/4-column layout — unlike plp-fend's own already-migrated `CollectionCards` grid (`features/auctions/components/collection/collection-cards.tsx`), which instead uses explicit Tailwind breakpoints (`grid-cols-1` → 2 at `min-[768px]` → 3 at `min-[992px]` → 4 at `min-[1200px]`). The spec-writer must decide whether to keep the legacy's fluid `minmax(290px,1fr)` behaviour or align with the already-built collection grid for visual consistency (see §9.6).

Each card is the shared `<app-auction>` component fully documented in `auctions.md` §4.3 (image + heart, `¡{timeago}!` badge, 2-line name, `del {year} - {operation_state.name}` tag, Visitas/Ofertas/Participantes, `Subasta: dd 'de' MMM / h:mm a`, `Garantía: USD x.xx`, `Subastado por: {company.name}`, `Precio base {S/.|USD} {base_price}`, `Participar` button) and the skeleton is `<app-auction-skeleton>` (`auctions.md` §4.3: 1 image block 150px/radius 24, 3 text lines, 2 blocks of 30px, 1 pill of 48px) — both reused verbatim, with no props overridden here (see §0 and §3.2 for why that matters).

---

## 3. Behaviour

### 3.1 Load (`AdminFavoriteComponent.ngOnInit`)

```ts
loading: boolean;               // undefined initially — falsy, same as false for *ngIf
auctions: any[] = [];
skeletons: any[] = new Array(4);

ngOnInit(): void {
  this.autService.getFavorites().then(({ next, results }: any) => {
    this.auctions = results;
    this.loading = true;        // legacy quirk: "loading" is only ever set true, meaning "done"
  });
}
```

- `loading` starts `undefined` (falsy) → the template's `*ngIf="!loading; else contentTemplate"` shows the 4-skeleton grid.
- On resolve, `auctions = results` and `loading = true` — the flag is a misnomer: it means "the fetch finished", not "a fetch is in flight". Once true it never goes back to false (there is no re-fetch anywhere on this page).
- **No `.catch`**: if the promise rejects (network error, 401/403, 500), neither `auctions` nor `loading` changes — the skeleton grid stays on screen forever. Identical shape to the uncaught `AccountService.balance()`/`getTable()` bug in `admin-status-account.md` §7.5.
- `next` is destructured out of the response but never read or stored: no "load more" exists on this page, unlike the mobile "Ver más" on `admin-status-account.md` §2.5, which does follow `next`.
- The resolver (`FavoriteService`, bound to `resolve: { data: FavoriteService }`) runs before the component but produces nothing usable (`Promise.all([])`): the real request happens only in `ngOnInit`, after the component (and its skeletons) are already on screen — i.e., the resolver does not block navigation or hide the skeleton flash.

### 3.2 Rendering each favorite (`<app-auction [auction]="auction.auction">`)

The outer `*ngFor="let auction of auctions"` iterates the **favorite records** (each one shadowing the loop variable name `auction`, confusingly), and only their nested `.auction` field — the actual auction object — is passed down. No other input is bound: `isLazyLoad`, `auctionType`, `showLike`, `titleAgo` are **all left at the `app-auction` component's defaults** (`auctionType='online'`, `showLike=true`, `titleAgo='Empieza'`, `isLazyLoad` falsy → the `else ngImage` branch, a plain `<img>`, is always used, i.e. images on this page are **never** lazy-loaded, unlike the public list pages which pass `isLazyLoad`).

Because `auctionType` is always `'online'` here:
- The stats row always shows `{visits} Visitas`, `{total_offers} Ofertas`, `{participants} Participantes` (the `*ngIf="auctionType !== AuctionStatus.Multiple"` guards on Ofertas/Participantes are always true on this page, even for a favorited **multiple** auction, which the public multiple list intentionally hides them for).
- `go(item)` — the click handler behind both the image and the "Participar" button — checks `this.auctionType` to decide the destination route (`auctions.md` §4.3): `online` → `/subastas/{uid}`, `closed` → `/subastas-sobre-cerrado/{uid}`, `multiple` → `/subastas-multiples/{uid}`. Since this page never sets `auctionType`, it is always `'online'`, so **every click always navigates to `/subastas/{uid}`** — correct only for favorited online auctions, wrong (most likely a 404, since the uid namespace differs per type) for favorited closed or multiple ones. See §9.1 for whether closed/multiple auctions can even be favorited today.
- The heart (`showLike` defaults to `true`, never turned off here) toggles the same `liked()` method as everywhere else: a guest is redirected to `/auth/login` (not reachable in practice — the whole page is guard-gated already); a logged-in user calls `AuthService.deleteFavorites(auction.liked)` (when `auction.liked` is numeric) or `AuthService.addFavorites({auction: auction.id})` (otherwise), flipping only that card's local `auction.liked` field — **the favorites page's own `this.auctions` array is never spliced**, so an unfavorited item stays visible (with the empty heart) until the user reloads the page. There is no "remove" affordance distinct from the heart, and no confirmation before unfavoriting.

### 3.3 What is not in the legacy

No search, no filters, no sort, no pagination/"Ver más", no bulk actions, no "clear all favorites", no empty-state illustration or CTA (`No hay resultados` is bare text, `body-large`, no link back to the auction lists), no distinct loading skeleton count logic (always exactly 4, regardless of how many favorites actually exist), no retry on error, no toast/snackbar of any kind on this page.

---

## 4. Data layer

Base `environment.api` (prod `https://api.pasalaposta.com/api`), Bearer token added by `HttpTokenInterceptor`; 403 → the interceptor's logout (modelled in `core/auth`, same as every other admin page).

| Call | Verb / URL | Body / response (as used) |
|---|---|---|
| `AuthService.getFavorites()` | `GET /favorites/` | destructures `{next, results}` from the response; `results` becomes `this.auctions`. No query params are ever sent (no `page`, no `search`). |
| `AuthService.addFavorites(data)` | `POST /favorites/` `{auction: id}` | → `{id}`, stored as the card's local `auction.liked` |
| `AuthService.deleteFavorites(id)` | `DELETE /favorites/{id}/` | response ignored; sets the card's local `auction.liked = false` |
| `FavoriteService.resolve()` | none | `Promise.all([])`: nothing is loaded |

`ApiService.favorite` (`main/core/services/api/api.service.ts`): `uri() = ${url}/favorites/`, `params(id) = ${url}/favorites/${id}/`. These are the exact same endpoints already documented in `auctions.md` (§2.4 auth-only list: `/favorites/` 403s for guests; §4.3/§7 `POST /favorites/ {auction:id}` → `{id}`, `DELETE /favorites/{id}/`) and already implemented server-side in plp-fend as `addFavoriteUpstream`/`removeFavoriteUpstream` (`features/auctions/writes.ts`) behind the `addFavorite`/`removeFavorite` Server Actions (`features/auctions/actions.ts`) and the `useFavoriteToggle`/`FavoriteButton` pair (`features/auctions/hooks/use-favorite-toggle.ts`, `features/auctions/components/favorite-button.tsx`). **None of that existing code fetches the list this page needs** (`GET /favorites/` returning the favorited auctions themselves): the closest existing piece, `useListFavorites`/`GET /api/auctions/{slug}/favorites` (`features/auctions/hooks/use-list-favorites.ts`), answers a different question — "which of *these already-rendered* auctions (by uid) are favorited" — for painting hearts on the public list pages, keyed `{uid: favoriteId}`; it does not return auction bodies. A favorites-listing fetch (this page's actual data need) does not exist yet in plp-fend and must be built.

Row/response shape (inferred from the template and `AuthService.addFavorites`/`getFavorites`, **not observed live**): the favorite record appears to be `{ id, auction: <Auction>, … }` — `id` is the favorite's own id (the one sent to `DELETE /favorites/{id}/`, and the one the card's `auction.liked` field is expected to already hold for items the current user has favorited), `auction` is the same nested `Auction` shape already fully documented in `auctions.md` §2.3/§2.4 (`id, name, date_hour, warranty_price, operation_state{name}, year, auction_media{main_image,…}, total_offers, participants, company{name}, liked, uid, visits, currency, base_price, …`). Whether the wrapper carries anything else (e.g. `created_at`, an explicit `kind`/`type` discriminator to tell online/closed/multiple apart) is unknown — the legacy never reads more than `.auction` off it. Destructuring `{next, results}` (no `count`) strongly implies the same DRF `PageNumberPagination` envelope (`{count, next, previous, results}`) as `/products/`, `/sealed/`, `/multiple/` (`auctions.md` §2.4) and `/billing/operations/` (`admin-status-account.md` §3); the client here simply never asks for more than page 1.

Production probe (GET, unauthenticated, 2026-09-26): `403 {"detail":"Las credenciales de autenticación no se proveyeron."}`, `allow: GET, POST, HEAD, OPTIONS`. Whether the real payload for an authenticated user matches the shape above, what the backend's default page size is, and whether closed/multiple auctions can appear in it are all unknown (§9).

Local persistence: none.

---

## 5. Formats and copy

- All copy is Spanish and verbatim: `Mis favoritos`; `Encuentra aquí todos los artículos que has marcado como favoritos para acceder a ellos fácilmente.`; `No hay resultados`.
- Money, dates, timeago and stats formatting on each card are exactly the shared `<app-auction>` card's, already specified in `auctions.md` §2.4/§2.5/§4.3 (e.g. `Garantía: USD x.xx`, `Precio base {S/.|USD} {base_price | number}`, `Subasta: dd 'de' MMM / h:mm a`, `¡{timeago}!`).
- No page-specific number/date formatting exists beyond the card's own.

---

## 6. States

| State | Legacy |
|---|---|
| Initial / fetching | 4 × `<app-auction-skeleton>` in the grid (`!loading`, i.e. `loading` still falsy) |
| Loaded, has favorites | grid of `<app-auction>` cards, one per `results` item, first backend page only |
| Loaded, no favorites | `No hay resultados` (plain text, no illustration/CTA) |
| Fetch error | **stuck on the skeleton grid forever** (uncaught promise, no `.catch`) |
| Un-favorite a card | that card's heart goes inactive; the card **stays in the grid** (list not resynced) until reload |
| Guest reaches the page | client-side bounce to the home page (`AuthGuard`/`'**'` bug, `admin-profile.md` §1); not observable live without credentials |
| Session rejected (403 on any call) | interceptor logout |

---

## 7. What wraps it

Toolbar with the user menu (already migrated), community banner (`variant="community"`), footer, mobile menu. No sidebar, no breadcrumb, no countdown despite the dead `AppCountdownModule` import.

---

## 8. (reserved — parity measurements added after implementation)

---

## 9. Unknowns and risks (flagged for the spec)

1. **R1 — card-type bug carries real navigation risk.** §0/§3.2: every favorite renders and links as if it were an online auction. Before building the new page, the spec-writer must decide: (a) does the backend's `/favorites/` response include a discriminator (a `kind`/`type` field, or is it inferable from which of `/products/`, `/sealed/`, `/multiple/` the nested `auction.uid` belongs to) so plp-fend can render each favorite with its **correct** kind (reusing the already-built, kind-aware `AuctionCard` + `AUCTION_KINDS` config and `auctionDetailUrl(kind, uid)` from `features/auctions/kinds.ts`, exactly like `CollectionCards` already does for curated collections, `features/auctions/components/collection/collection-cards.tsx`)? This can only be resolved by inspecting a real authenticated response or the backend serializer — not visible from the front end alone.
2. **R2 — can closed/multiple auctions even be favorited?** The public **closed list** cards pass `showLike=false` (`auctions.md` §4.1 table), so closed auctions cannot be favorited from that list; but `auctions.md` §5 notes the closed **detail** page's own right-hand card does carry a working heart for a logged-in user (independent `liked()`/`addFavorites`/`deleteFavorites` calls in `pages/closed/single/index.component.ts`). So closed auctions likely *can* end up in `/favorites/` via their detail page, even though the closed list itself never offers the heart. plp-fend's own already-migrated auctions module (`features/auctions/kinds.ts`) has already decided `sealed: { card: { heart: "none" } }` — i.e. the new sealed/closed card never shows a heart at all. If that product decision holds for 026, existing legacy-era sealed favorites (if any exist in the database) would still need to render read-only (no heart, informational only) in the new Favoritos page — a case the current `AUCTION_KINDS`/`FavoriteButton` wiring does not obviously cover, since it assumes the heart is either fully interactive or fully absent per kind, not "absent only here".
3. **R3 — no pagination is a real usability gap, not just a legacy footnote.** Only the backend's first page of favorites is ever shown (§0, §3.1); the backend's page size, and whether real users are likely to exceed it, are both unknown without an authenticated probe. The spec-writer should decide whether 026 adds real pagination/infinite scroll (most likely fix, consistent with `admin-status-account.md`'s decision for its own list) rather than porting the legacy's silent truncation.
4. **R4 — un-favoriting from this page should probably remove the card**, not just flip its heart in place (§3.2). Fixing this changes the page's own local state model in a way the legacy component never needed (it never removes from `this.auctions`); the spec should decide whether removal is instant, animated, or requires a confirm step, and whether the count of remaining favorites/empty state re-evaluates live.
5. **R5 — the exact favorite-record shape is unverified.** `{id, auction: {...}}` is inferred, not observed; unknown extra fields (e.g. `created_at`, a `kind` discriminator per R1) can only be confirmed against a real authenticated response or the backend serializer before wiring `ACCOUNT`-style mock/live modes (same caveat pattern as `admin-status-account.md` §7.1, `admin-billing-history.md` §8).
6. **R6 — grid layout choice.** The legacy grid is a fluid `auto-fill, minmax(290px, 1fr)` (no explicit breakpoints); plp-fend's own already-built `CollectionCards` grid (used for curated collections) instead uses fixed Tailwind breakpoints (1/2/3/4 columns at 0/768/992/1200px). Reusing `CollectionCards`' grid (or its pattern) for visual consistency across the site is recommended but is a product decision, not a given.
7. **R7 — reuse vs. rebuild of the favorite toggle.** The interactive-heart infrastructure (`useFavoriteToggle`, `FavoriteButton`, `addFavorite`/`removeFavorite` Server Actions, `features/auctions/writes.ts`) already exists and targets the exact same `/favorites/` endpoints; it is designed around a `FavoriteTarget` of kind `"list"` or `"viewer"` with a React Query key it optimistically rewrites. A `"favorites page"` target kind (or reuse of `"list"` with this page's own query key) would give R4's live-removal behaviour "for free" if the underlying list data is also held in React Query — worth confirming during planning rather than re-implemented from scratch.
8. **Dead code, not migrated**: `AppCountdownModule` import (favorite/index.module.ts) and the unused `Router` constructor injection (favorite/index.component.ts) — both inert, no countdown or programmatic navigation exists on this page.
9. **Legacy bugs not reproduced**: the `loading` flag's inverted naming (harmless once renamed, but a real trap if copied literally); the uncaught-fetch-promise infinite skeleton (R3-equivalent in `admin-status-account.md`); the always-online card type (R1); un-favorite not leaving the list (R4); the guest guard's dead `/login` redirect (`admin-profile.md` §1, shared by every admin page).
