# Research: Subastas (online) and the shared auctions foundation

**Feature**: `015-subastas` | **Date**: 2026-09-24

Reuses what 001–014 already decided: `httpClient` never throws
(`core/http-client.ts`), `SectionState<T>` (`core/section-state.ts`), the
per-module mock backend behind a `*_MODE` env variable (014 R5), the
httpOnly session in `core/auth` read only on the server (014 R3), the
previous-URL return after login (014 R6), `serializeJsonLd`, `SITE_URL`,
`sanitize-html` profiles in `core/sanitize-rich-text.ts`, Swiper 14 for
carousels (004/012), Base UI primitives behind `components/ui/*`, `sonner`
toasts, `RetryButton` + `updateTag` Server Action for server error states
(`features/register/actions.ts`), no `loading.tsx` (007), arbitrary
Angular breakpoints `min-[768|992|1200px]:`, builds and E2E on port 3100
only. Only what is new or different is recorded here.

**Sources**:
- `specs/_source-maps/auctions.md` (legacy module, prod survey, R1–R13),
  cited as "map §n".
- Angular: `@core/services/schema.service.ts#addOnlineAuctionsSchema`
  (list JSON-LD), `assets/audio/start-auction-live.mp3`,
  `assets/images/dollar.png`, `assets/images/avatars/avatar.png`.
- Next docs read (`node_modules/next/dist/docs/01-app/`):
  `03-api-reference/04-functions/{after,generate-static-params,generate-metadata,redirect,revalidateTag,use-search-params,cookies,fetch}.md`,
  `03-api-reference/03-file-conventions/02-route-segment-config/index.md`
  (`revalidate`/`dynamicParams` still valid **because `cacheComponents`
  is off**), `02-guides/caching-without-cache-components.md`,
  `02-guides/incremental-static-regeneration.md`, `02-guides/json-ld.md`,
  `03-api-reference/03-file-conventions/{route,dynamic-routes,not-found}.md`.

---

## R1. Rendering and caching per route

| Route | Strategy | Why |
|---|---|---|
| `/subastas` | **Dynamic server render** (awaits `searchParams`); upstream reads through the Data Cache (`next.revalidate: 60`, tags `auctions:online:list`, `auctions:online:filters`); first page + filters + home CTA rendered on the server; further pages client-side | FR-005/SC-006 need filters honoured on **first render** and visible to crawlers (SC-009). Without Cache Components a static shell + `useSearchParams` would client-render the grid (the blog trade-off, 012 R3), losing crawlable filtered HTML. The render is cheap: every fetch is a Data Cache hit. |
| `/subastas/[uid]` | **ISR**: `generateStaticParams()` returns `[]` (all paths at runtime), `export const revalidate = 60`, detail fetch tagged `auction:online:{uid}`, comments tagged `auctions:comments` (revalidate 3600) | Same HTML for everyone; per-user parts (favorite, pre-offer placed, standing, live channel) are client islands fed by Route Handlers (R8). |
| Route Handlers under `app/api/auctions/**` | `dynamic = "force-dynamic"` only for the per-user ones (viewer, channel); the list-page handler uses the same Data Cache fetch as the page | constitution VI: never cache balance/session/live state. |

- Detail upstream **404 → `redirect("/")`** (legacy `location.href='/'`,
  FR-013). Any other failure **throws**: on a revalidation, ISR keeps the
  last good page; on a first render the segment's `error.tsx` shows a
  retry. A cached redirect for a 5xx is therefore impossible.
- Non-UUID `uid` → `redirect("/")` without calling upstream.
- `/subastas/{uid}/{anything…}` → `/subastas` via `next.config.ts`
  (307), Angular's child `'**' → ''`.
- Time-relative UI (countdown, relative badges) never renders
  `Date.now()` on the server (R5): ISR HTML stays valid for 60 s.

Rejected: list as static + client-only fetch (not crawlable, flashes
skeletons on shared links); detail as fully dynamic (every hit reaches the
API, no benefit because per-user data is client-side anyway); enabling
`cacheComponents` (cross-module, 014 R3).

## R2. Filters ↔ URL

Canonical URL params, all optional, parsed by a pure `parseListQuery()`:

| Param | Values | API param |
|---|---|---|
| `type` + `id` | `company\|category\|subcategory` + positive int | `?{type}={id}` |
| `min`, `max` | non-negative ints (USD) | `?min=&max=` |
| `date` | `YYYY-MM-DD` (valid calendar date) | `?date=` |

- Legacy links `?type=&id=` and `?date=` keep working unchanged (same
  spelling). Price is **added** to the URL (production kept it in memory;
  clarified).
- Invalid pieces are dropped individually (unknown type, non-numeric id,
  bad date, `min > max`, one bound only). `min/max` are clamped to the
  service bounds; a value equal to both bounds is dropped (no-op filter).
  No request is ever sent with an empty bound.
- Selecting company/category/subcategory **replaces** the other two
  (single active filter) and keeps price and date; `router.push` (history
  entry, back/forward works). Slider release → `router.push`. "Limpiar
  filtro" → `router.replace("/subastas")` (legacy `replaceUrl`), clearing
  type/id, price and date.
- Every navigation re-renders the Server Component with the new first
  page; the client list is keyed by the serialized query, so infinite
  scroll restarts from page 1 (FR-007; legacy bug R11 not ported).
- Filter/price/clear navigations run inside `useTransition` provided by a
  client `ListPendingBoundary`; while `isPending` it shows
  `AuctionListSkeleton` (12 card + filter-bar skeletons, FR-002) — the
  loading state without `loading.tsx`.
- Dropdown labels are derived from the URL + filter options on the
  server (no 500 ms re-hydration delay as legacy).

## R3. Infinite scroll

- TanStack Query `useInfiniteQuery` (constitution I/IV) in
  `AuctionListClient`, `initialData` = the server's first page,
  `getNextPageParam` = `nextPage` (a page **number** parsed from DRF's
  `next` URL — the absolute upstream URL never reaches the browser).
- Next pages come from `GET /api/auctions/{slug}/list?…&page=n`
  (contracts/route-handlers.md §1), same mapper as the server.
- Trigger: an `IntersectionObserver` sentinel (`rootMargin: "400px"`)
  after the grid; while fetching: 3 card skeletons + spinner (map §4.1).
- DRF 404 `{"detail":"Página inválida."}` on a page > 1 → `nextPage:
  null`, items kept (edge case). A failed next page shows an inline
  "Reintentar" under the grid (the loaded cards stay).
- Page size is unknown (never > 1 page on prod); the mock serves 12 per
  page to exercise 3 pages.

## R4. Price slider and filter bar primitives

- `@base-ui/react/slider` (installed, v1.8) wrapped as
  `components/ui/slider.tsx` (shadcn/Base UI convention like
  `dialog.tsx`, `select.tsx`). Range mode (two thumbs); apply on
  `onValueCommitted` (release/keyboard commit), the equivalent of
  ngx-slider `userChangeEnd`.
- Disabled when `max` is `null` or `min === max` (sealed returns `max:
  null`); labels still show the available bound(s).
- Labels: `Precio min: USD 3,200.00` / `Precio max: USD 8,000.00`
  (`Intl.NumberFormat("en-US", {minimumFractionDigits: 2})` — prod prints
  `,` thousands and `.` decimals); stacked (`Precio min:` + new line) below
  768px.
- Company/category dropdowns: `@base-ui/react/menu` (already used by
  `features/layout/components/user-menu.tsx`), items are `<Link>`s to the
  filtered URL (works without JS, crawlable). Category headers and nested
  subcategories both selectable; `({qty})` suffix. Repeated subcategory
  names under different ids (map §2.4) are keyed by id.

## R5. Lima time, formats, countdown

- Parsing: `parseLimaDateTime("2026-09-25 14:00:00" | "2026-09-25T14:00:00")`
  → epoch ms by appending `-05:00` (Lima is UTC−5, no DST since 1994).
  `null` for anything else. Never `new Date(naive)` (browser tz, the bug in
  today's `features/home/components/auction-card.tsx#formatAuctionDate`).
- Display always with `timeZone: "America/Lima"`:
  - card: `25 de set. / 2:00 p. m.` — `Intl` `es-PE`
    (`day: "numeric"`, `month: "short"`, `hour: "numeric"`,
    `minute: "2-digit"`), assembled as `{d} de {mon}. / {time}`;
  - detail: `25 de septiembre / 2:00 PM` — `month: "long"`, 12 h with
    `AM`/`PM` in upper case (Angular's `h:mm a`).
  Both pure, unit-tested under `TZ=Asia/Tokyo` and `TZ=America/New_York`.
- Countdown (`useCountdown(targetMs, {thresholdSeconds: 60})`): one shared
  1 s ticker via `useSyncExternalStore`; server snapshot `null` → a
  fixed-width placeholder (`-- d : -- h : -- m : -- s`) so ISR HTML and
  hydration agree and there is no CLS. Parts: `d = floor(total/86400)`
  (fix of the legacy `toFixed(0)` round-up), `h`, `m`, `s` from the
  remainder. `remaining <= 60 s` → state `started` (kept 60 s early,
  clarified R5); `startedLive` is true only when the flip happens after
  mount (drives the sound).
- Relative badge (`¡Empieza dentro de 22 horas!`, `¡Ya inició hace …!`,
  mobile `¡Empieza en …!`): `formatTimeAgo(targetMs, nowMs)` ports
  ngx-timeago's Spanish strings with the legacy overrides (`seconds` →
  `un minuto`, `minutes` → `%d minutos`). Thresholds as ngx-timeago
  (<45 s seconds, <90 s minute, <45 min minutes, <90 min hour, <24 h
  hours, <42 h day, <30 d days, <45 d month, <365 d months, <1.5 y year,
  else years). Rendered by a client island that first renders with the
  server's `renderedAt` (identical markup), then ticks every 30 s.
  Desktop/mobile wording both rendered, toggled by CSS at
  `BADGE_MOBILE_BREAKPOINT` (initially 768px; confirmed in parity, T075).
- Clock source: the visitor's clock (as legacy). SC-004's "±1 s of Lima
  time" assumes a synced device clock; Playwright pins it with
  `page.clock` for deterministic E2E.

## R6. Realtime channel (pre-offer)

- **`core/realtime/reconnecting-socket.ts`** (constitution I: native
  WebSocket + project-owned reconnect wrapper; II: websocket base lives in
  `core/`). Framework-free class with typed status events:
  `idle → connecting → open → reconnecting(n) → open | failed`, `closed`
  on dispose. Backoff `min(1000·2^(n−1), 8000)` ms + 0–500 ms jitter
  (≤ 8.5 s, satisfies SC-005's 10 s); 6 consecutive failed attempts →
  `failed` (card error state + "Reintentar", which restarts at n=1).
  `online` events retry immediately; `offline` pauses. Before each
  (re)connect the wrapper calls an async `getUrl()` so a fresh credential
  is fetched (token TTL unknown, R4) through TanStack
  `queryClient.fetchQuery({queryKey: ["auctions", "online", uid,
  "channel"], staleTime: 0, retry: false})` (constitution I: every client
  fetch through TanStack Query). **Never reloads the page** (legacy
  bug). Dispose on unmount (legacy `ngOnDestroy → close()`).
- **Credential**: `GET /api/auctions/online/[uid]/channel` (server, cookie
  session; no query params — the numeric `id` for the socket path is
  derived server-side from `fetchAuctionDetail(uid)`, a Data Cache hit) →
  live: `{mode: "live", url: "{NEXT_PUBLIC_SOCKET_URL}/preoffer/{id}/?token={t}"}`
  from upstream `GET /products/{uid}/token/`; mock: `{mode: "mock",
  scenario}`. The session token never leaves the server (FR-020); only the
  per-auction channel token does. Guests/sanctioned → 403 and the client
  never asks (FR-018/019).
- **Mock channel** (`features/auctions/realtime/mock-preoffer-channel.ts`,
  loaded with dynamic `import()` only when the server answers `mode:
  "mock"`, so it is absent from the live code path): same
  `PreofferChannel` interface, deterministic script (contracts/realtime.md
  §4) including another bidder, insufficient balance and a drop/recover
  scenario.
- **Protocol** (map §6.1): in `{type, message}`; out `{"type":
  "preoffer.create"}`. A pure `preofferReducer(state, event)` maps
  messages; unknown types or malformed JSON are ignored (FR-021).
- **Balance refresh** only on `preoffer.created` or `preoffer.error`
  (FR-024, R6): invalidate the viewer query and the header session query
  (`SESSION_QUERY_KEY`), never per message.

## R7. Pre-offer flow, dialogs, sanction

- Button `Haz tu pre-oferta / USD {amount}`: terms unchecked → alert
  dialog `Antes de realizar una preoferta debes aceptar los términos y
  condiciones.`; checked → send once, state `sending` (button ignores
  presses) until `preoffer.created` (→ `placed`, checkbox checked +
  disabled) or `preoffer.error` (→ `idle`, checkbox re-enabled, dialog).
  A 15 s timeout without answer returns to `idle` with a toast.
- `insufficient_balance` → `NoCreditDialog` (`Saldo insuficiente`,
  `public/images/auctions/dollar.png`, `Ir a recargar saldo.` →
  `/admin/recargar-saldo`, `Aceptar`); other errors → `AlertDialog` with
  the service `message`.
- Sanctioned (`is_sanctioned`) → no channel, **no countdown and no flip**:
  the button always shows `Haz tu pre-oferta` / `USD {base_price}`, also
  at and after the start time. Production: the sanctioned branch of
  `pages/online/single/index.component.ts` never sets `activeCountdown`, so
  `showAuthenticatedCountdown` is false, the countdown component that
  emits `closeTimerEvent` is not rendered, and `startLiveAuction` stays
  false; the template's `Ingresar a subasta en vivo` branch for sanctioned
  users is unreachable (map §6.1 lists it from the template only). Press →
  `AlertDialog` title `CUENTA SUSPENDIDA`, body `Tu cuenta ha sido
  suspendida hasta el` + bold `{sanction_end}` (printed as received;
  format unverified).
- Dialog system: `@base-ui/react/alert-dialog` and `components/ui/dialog.tsx`
  (constitution: Radix-style dialogs; Base UI is the stack in use since
  002). Shared foundation delivers `AlertDialog` ("Mensaje",
  "Aceptar"/"Cancelar"), `TermsDialog` ("Términos y condiciones" + X),
  `RequirementsDialog` ("REQUERIMIENTOS" + list), `NoCreditDialog`,
  `LocationMap` (iframe of `map_url`, `title` + `loading="lazy"`); the
  last two are verified in isolation for 016.
- Legacy typo "inciar" is unreachable in 015 (guest button is a link);
  any copy constant is written "iniciar" (spec Assumptions; a constants
  test asserts no copy contains "inciar").
- Guest pre-offer button → `<Link href="/auth/login">`; return is the
  014 previous-URL tracker (FR-018). No `?returnUrl=`.

## R8. Per-user data on cached pages (viewer)

The list and detail HTML are shared/cached, so everything user-specific is
fetched client-side from Route Handlers that read the httpOnly session:

- `GET /api/auctions/online/[uid]/viewer` → `{status:"guest"}` or
  `{status:"authenticated", favoriteId, hasPreoffer, standing:{sanctioned,
  sanctionEnd, available}}`, built from upstream `GET /products/{uid}/`
  **with Bearer** (`liked`, `warranty`) and `GET /billing/balance/`
  (`is_sanctioned`, `sanction_end`, `available`), both `no-store`.
- `GET /api/auctions/online/favorites?{list query}&page=n` → `{[uid]:
  favoriteId}` for the cards on screen (same list endpoint with Bearer;
  map §2.1: "with a token, `liked` holds the favorite id").
- The Bearer upstream reads (detail with Bearer, list with Bearer) are
  **Live-only**: in default and `mock` modes they go to the mock adapter
  (contracts/api.md §8), like the writes; the standing follows
  `AUTH_API_MODE`.
- Both run only when `useSession()` says `authenticated` (guests: zero
  requests). 401/403 upstream → `clearSession()` + `{status:"guest"}` and
  the client resets `SESSION_QUERY_KEY` (edge case "session expires",
  constitution IV).
- `core/auth/api.ts` gains `fetchAccountStanding(token)` (same
  `/billing/balance/`, extra fields); `fetchBalance` keeps its contract and
  is re-implemented on top of it (one upstream call shape).
  `core/auth/mock-backend.ts` gains reserved identifiers
  (contracts/api.md §8).

## R9. Favorites

Server Actions in `features/auctions/actions.ts` (`"use server"`, like
`features/auth/actions.ts`): `addFavorite(auctionId)` → upstream `POST
/favorites/ {auction:id}` → `{id}`; `removeFavorite(favoriteId)` →
`DELETE /favorites/{id}/`. Bearer from the cookie; mock unless
`AUCTIONS_API_MODE=live`. Client `FavoriteButton` uses `useMutation`
with optimistic toggle of the viewer/favorites query data, rollback +
toast (`No se pudo actualizar tus favoritos.`) on failure, and ignores
presses while pending (FR-026). Guest → `<Link href="/auth/login">`.

`httpClient` gains `delete` (it already supports the method in
`HttpRequestOptions`).

## R10. Visit counter (fire-and-forget)

`after()` is **not** usable: on an ISR page it runs at build/revalidation
time, not per load (`after.md` "Good to know"). So a client island
`VisitTracker` calls `POST /api/auctions/online/[uid]/visit` once per
mount through a TanStack `useMutation` (constitution I; `mutationFn` =
`fetch` `keepalive: true`, `retry: false`, errors swallowed, React Strict
Mode double-invoke guarded by a ref). The Route Handler forwards to upstream
`POST /products/{uid}/visit/` (`body {}`) only in `live` mode, with the
Bearer when a session exists (legacy sends it through the interceptor),
answers `204` always. Render never waits for it (FR-011, SC-003, R1).

## R11. Gallery and carousels

Swiper 14 (already used by `features/home/components/hero-banner.tsx`,
`features/blog/components/latest-posts-carousel.tsx`): `Thumbs` +
`Navigation` for the gallery (vertical thumbs ≥ 992px, horizontal below —
verify in parity), `Autoplay {delay: 2500}` for promotions (`banners`).
Both client islands; no gallery when `images` is empty, no promotions when
`banners` is empty. `next/image` with `unoptimized` for S3 media (same
choice as `AuctionCard`), first main image `loading="eager"` +
`fetchPriority="high"` (LCP; `priority` is deprecated per 014 notes).

## R12. Rich HTML sanitization

`details` (Word tables, 17–20 KB) and `purchase_condition` (~40 KB) need
tables; comment `message` uses the existing `sanitizeRichText` (article
profile). New server-only profile
`sanitizeDocumentHtml()` in `core/sanitize-rich-text.ts` = the article
profile + `table, thead, tbody, tfoot, tr, th, td, caption, colgroup,
col` with `colspan`/`rowspan`; still no `style`/`class`/event handlers/
`javascript:` (FR-012, SC-007). Sanitized on the server during ISR; the
terms HTML goes to the client dialog as a prop (compresses to ~8 KB;
lazy fetching rejected as extra round-trip + mock work).

## R13. SEO

- `/subastas`: static `metadata` — title `Subastas Online - Individual |
  Pasa La Posta`, description `Subasta online en Perú de carros, camiones,
  chatarra, maquinaria pesada, etc.`, canonical `${SITE_URL}/subastas`
  (canonical ignores filters), OG `website`. JSON-LD: production's
  `addOnlineAuctionsSchema()` object **verbatim** (its `hasPart` URLs
  point to `/subastas-online/...` paths production also publishes;
  flagged, not "fixed").
- `/subastas/[uid]`: `generateMetadata` — title `{name} | Subasta Online -
  Individual`, description `{name}. Subastado por {company}.` (company
  omitted when missing), canonical, OG `website` with `main_image`.
  Uses the same cached fetch as the page (deduped). No detail JSON-LD in
  015 (not required; `Product` rich results need data we don't have —
  follow-up).
- Sitemap: `getAuctionSitemapEntries()` from `features/auctions/sitemap.ts`
  (follows `next` up to 20 pages, `revalidate: 3600`); `app/sitemap.ts`
  becomes `async`. Failure → only `/subastas` is listed (never breaks the
  sitemap).

## R14. `AUCTIONS_API_MODE`

One server-only variable, read by `features/auctions/mode.ts`:

| Value | Public reads (list, filters, detail, comments) | Bearer reads (viewer detail, favorites list), writes (visit, favorites), channel + token |
|---|---|---|
| `live` (production only, requires `AUTH_API_MODE=live`) | real API | real API / real WebSocket |
| unset / anything else (incl. `live` without `AUTH_API_MODE=live`) | real API (`NEXT_PUBLIC_API_URL`) | simulated (mock adapter, mock channel) |
| `mock` | deterministic fixtures (`features/auctions/mocks/fixtures.ts`) | simulated |

Default keeps parity work against real data safe (clarification "writes
simulated unless live"); `mock` makes E2E hermetic **for auctions data
only**: the home/layout reads composed on the same pages (register CTA,
brands strip, header search, `fetchHomeCta`) stay real and are not
covered by `AUCTIONS_API_MODE`. Added to the constitution env table
(PATCH 1.1.5) as part of DoD.

`live` is honoured only together with `AUTH_API_MODE=live`: a mock auth
token (`mock-token*`) must never reach the real auctions API. With
`AUCTIONS_API_MODE=live` and any other `AUTH_API_MODE`,
`auctionsApiMode()` returns `"default"` and logs one warning. The account
standing (`/billing/balance/`) always follows `AUTH_API_MODE` (014).

## R15. Links to unmigrated modules and assets

- `/en-vivo/{uid}` and `/admin/recargar-saldo`: plain `<a href>` (no
  `<Link>` prefetch of a 404); they show the not-found page until migrated
  (clarified R8).
- "Reservar visita": `https://wa.me/51965942141`, `target="_blank"`,
  `rel="noopener noreferrer"`.
- Assets copied from Angular: `public/audio/start-auction-live.mp3`,
  `public/images/auctions/dollar.png`, `public/images/avatars/avatar.png`.
  Sound: `new Audio(src).play().catch(() => {})` once on a live flip,
  paused on unmount.

## R16. Where code lives (shared foundation)

- **`features/auctions/`** owns the auction domain for 015–017: kinds,
  raw types + mappers, client (list/filters/detail/comments), card,
  list shell, detail shell, countdown, time helpers, favorites, visit,
  dialogs, pre-offer. Public entry `features/auctions/index.ts`.
- `AuctionCard`, `auctionDetailUrl`, `mapAuctionItem`, `RawAuctionItem`,
  `AuctionItem`, `AuctionKind` **move** from `features/home` to
  `features/auctions`; `features/home` and `features/layout` import them
  from `@features/auctions` (home's index stops re-exporting them).
  `features/auctions` never imports `features/home`: the list page
  (`app/`) composes home's `RegisterCta`/`BrandsSection` with a new
  narrow `fetchHomeCta()` (`/home/1/` only, same tag/revalidate as
  `fetchHomeData`) — no cycle.
- `useRevalidateOnVisible` is promoted to
  `shared/hooks/use-revalidate-on-visible.ts` (second consumer); home
  re-exports it for its own component.
- Card variants for 016/017 via props: `kind`, `timeWording:
  "start"|"end"`, `showOfferStats`, `heart: "none"|"decorative"|"interactive"`.
  Home keeps `decorative` (no behaviour change there beyond the Lima-time
  and timeago badge fix).

## R17. Testing strategy

- **Unit (Vitest + RTL, TDD, ≥ 80 %, target 100 %)**: query parser/
  serializer, mappers (number/string guarantee, both date spellings, null
  nested fields, `max: null`), Lima time + formats (3 TZs), timeago,
  countdown hook (fake timers), reducer, reconnecting socket (fake
  WebSocket + timers: backoff, cap, failed, online/offline, dispose, no
  reload), mock channel script, Route Handlers (guest/auth/401/mode),
  Server Actions, every component state (list loading/empty/error/success,
  card variants, filter bar, slider disabled, right-card variants,
  dialogs), pages (metadata, redirect, generateStaticParams), sitemap,
  `next.config.ts` redirect, `core/auth` standing.
  `vitest.config.ts` coverage `include` += `features/auctions/**`,
  `app/api/auctions/**`, `app/(public)/subastas/**`, `components/ui/slider.tsx`;
  `exclude` += `features/auctions/index.ts`, `features/auctions/mocks/fixtures.ts`.
- **E2E** (`e2e/subastas.spec.ts`, `AUCTIONS_API_MODE=mock`, port 3100):
  every user story; `page.clock` for countdown, `timezoneId` for R5;
  a request recorder asserts zero requests to `*.pasalaposta.com` from
  the browser and the auctions module runs no upstream calls in `mock`
  mode (SC-002; home/layout reads stay real, R14).
- Nothing in any automated test writes to production; live-mode
  verification is manual on QA with a test account (map R2).

## R18. Parity method

Same as 012/014: Playwright screenshots of production vs
`localhost:3100` (default mode, real read data, simulated writes) at
1440/1024/768/375, `getBoundingClientRect` diffs ≤ 4 px (SC-001) for
filter bar, cards, gallery, panels, right card, testimonials. Logged-in
variants of production are captured with 014's client-side fake session
technique (every non-GET aborted, `GET /billing/balance/` answered
locally, WebSocket routed to a local stub via `page.routeWebSocket`),
never a real account or bid.
