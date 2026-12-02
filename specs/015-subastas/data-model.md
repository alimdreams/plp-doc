# Data Model: Subastas (online) and the shared auctions foundation

**Feature**: `015-subastas` — wire shapes in [contracts/api.md](./contracts/api.md).

All mappers live in `features/auctions/mappers.ts`, are pure, never
throw, and turn any missing/invalid nested value into `null` (edge case
"never crashes"; legacy `Auction` model null-crash not ported).

## 1. Auction kind

```ts
type AuctionKind = "auctions" | "sealed" | "multiple";   // moved from features/home/types.ts

interface AuctionKindConfig {             // features/auctions/kinds.ts
  kind: AuctionKind;
  slug: "online" | "sealed" | "multiple";  // cache tags + /api/auctions/{slug}/… segments
  listPath: "/subastas" | "/subastas-sobre-cerrado" | "/subastas-multiples";
  apiPrefix: "/products" | "/sealed" | "/multiple";
  filtersPath: "/categories-filter/" | "/categories-filter/sealed/" | "/categories-filter/multiple/";
  heading: string;                        // "Subastas online" (015)
  timeWording: "start" | "end";           // badge "Empieza" | "Finaliza"
  countdownTitle: "Inicia en:" | "Finaliza en:";
  card: { showOfferStats: boolean; heart: "interactive" | "decorative" | "none" };
}
```
015 fills `auctions` (online, `slug: "online"`, `heart: "interactive"`);
016/017 add theirs. Home renders the card with `heart: "decorative"`.

## 2. Auction summary (list item, card)

| View field | Wire | Rule |
|---|---|---|
| `uid` | `uid` | required string; item dropped if missing |
| `id` | `id` | required number (channel path, favorites body) |
| `name` | `name` | string, `""` fallback |
| `startsAt` | `date_hour` | `parseLimaDateTime` → epoch ms or `null` (both spellings) |
| `dateHour` | `date_hour` | raw string kept for home compatibility |
| `basePrice` | `base_price` | number or numeric string → number, else `null` |
| `currency` | `currency` | `"PEN"` → prints `S/.`, anything else `USD` |
| `warrantyPrice` | `warranty_price` | **type change: `string \| null` (home, 001) → `number \| null`**; wire number (list) or numeric string (detail) → number, else `null`; displayed through the money formatter (`USD 200.00`; home's filter card keeps today's visible text) |
| `operationStateName` | `operation_state.name` | `null` when absent |
| `year` | `year` | number or `null`; tag `del {year} - {state}` |
| `categoryName`, `subcategoryName` | `category.name`, `subcategory.name` | nullable |
| `feeName` | `fee.name` | nullable; tag `{fee} del precio adjudicado` |
| `brandName`, `modelName`, `colorName` | `brand/model/color.name` | nullable |
| `company` | `company{name,slug,logo}` | `{name, slug, logoUrl}` each nullable, or `null` |
| `companyName`, `companyLogo` | same | kept for home/layout compatibility |
| `mainImage` | `auction_media.main_image` | nullable → `/images/auction-placeholder.jpg` |
| `visits`, `totalOffers`, `participants` | same | number or `null` |
| `favoriteId` | `liked` | number → id; `false`/missing → `null` (only meaningful on Bearer fetches) |

`AuctionItem` (home's current type) is extended with the new nullable
fields, so home/layout keep compiling.

## 3. Auction detail

`AuctionDetail = AuctionItem &`

| View field | Wire | Rule |
|---|---|---|
| `images` | `auction_media.images[].image` | string[] (non-empty strings only) |
| `videoUrl` | `auction_media.video_url` | nullable |
| `dataSheetUrl` | `auction_media.data_sheet` | nullable (link hidden when null) |
| `detailsHtml` | `details` | `sanitizeDocumentHtml` on the server |
| `termsHtml` | `purchase_condition` | `sanitizeDocumentHtml` on the server |
| `banners` | `banners[].image` | string[] |
| `hasPreoffer` | `warranty` | boolean; only trusted from the viewer (Bearer) fetch |
| `winnerAlias` | `winner` | nullable (016) |
| `dateLabel` | `date_hour` | `formatDetailDate` → `25 de septiembre / 2:00 PM` |

## 4. Filter options

```ts
interface FilterOptions {
  pricing: { min: number; max: number | null };   // max null → slider disabled
  categories: { id: number; name: string; qty: number; subcategories: { id: number; name: string; qty: number }[] }[];
  companies: { id: number; name: string; slug: string; qty: number }[];
}
```
Missing arrays → `[]`; missing `pricing.min` → `0`.

## 5. List query

```ts
type FilterType = "company" | "category" | "subcategory";
interface ListQuery {
  filter: { type: FilterType; id: number } | null;
  price: { min: number; max: number } | null;
  date: string | null;        // YYYY-MM-DD, valid calendar date
}
interface AuctionPage { items: AuctionItem[]; nextPage: number | null; count: number }
```
Validation (`parseListQuery`, research R2): unknown `type`, non-positive
or non-integer `id`, bad `date`, single price bound, `min > max` → that
piece is `null`. `clampPrice(price, pricing)` clamps into `[min, max]`
and returns `null` when the result equals the full range or `max` is
`null`. `serializeListQuery` emits keys in the order `type, id, min, max,
date` (stable cache/query keys). `nextPage` = `page` query param of the
DRF `next` URL, else `null`.

## 6. Testimonial

`{ name: string; messageHtml: string /* sanitizeRichText (article profile) */; createdAt: number | null }`
— from `/products/comments/`; rendered with relative past time
(`hace 2 años`) via `formatTimeAgo`. Avatar `/images/avatars/avatar.png`.

## 7. Viewer (per-user, client)

```ts
type AuctionViewer =
  | { status: "guest" }
  | { status: "authenticated"; favoriteId: number | null; hasPreoffer: boolean; standing: AccountStanding };

interface AccountStanding { sanctioned: boolean; sanctionEnd: string | null; available: number | null }
```
Source: `GET /api/auctions/online/[uid]/viewer` (contracts/route-handlers.md §3).
Derived card variant:

| Condition | Right card |
|---|---|
| `useSession()` guest (or viewer guest) | `guest` |
| authenticated, `standing.sanctioned` | `sanctioned` (no channel, no countdown, never flips: button stays `Haz tu pre-oferta` / `USD {basePrice}` → `CUENTA SUSPENDIDA`, as production) |
| authenticated, not sanctioned | `eligible` (opens channel) |
| viewer loading (session authenticated) | `eligible` skeleton mask (legacy `LOADING.LIVE`) |
| viewer error | `guest`-like layout with a toast; no channel |

## 8. Live pre-offer state

```ts
interface PreofferState {
  nextAmount: number | null;          // preoffer.amount
  current: { alias: string; amount: number } | null;   // preoffer.current
  totalOffers: number;                // preoffer.total (starts from detail.totalOffers)
  participants: number;               // preoffer.participants (starts from detail.participants)
  placed: boolean;                    // preoffer.created or viewer.hasPreoffer
  request: PreofferRequest;
  lastError: { code: "insufficient_balance" | "other"; message: string } | null;
}
type PreofferRequest = "idle" | "sending";
```
Button label: `nextAmount ?? basePrice`; current label `current.alias` or
`Oferta actual`; amount `current.amount ?? basePrice`.

### Pre-offer request state machine

```text
idle ──press & terms unchecked──▶ idle (+ alert "Antes de realizar…")
idle ──press & terms checked & channel open──▶ sending   (send {"type":"preoffer.create"})
sending ──preoffer.created──▶ idle, placed = true (checkbox checked+disabled), refresh balance
sending ──preoffer.error──▶ idle, lastError set (NoCredit or Alert dialog), refresh balance
sending ──15 s timeout / channel lost──▶ idle (+ toast)
sending ──press──▶ sending (ignored)
any ──countdown started──▶ button becomes "Ingresar a subasta en vivo" (<a href="/en-vivo/{uid}">)
```
(Eligible variant only; the sanctioned variant never flips.)
Press while channel not `open` → ignored with a toast (`Conectando…`).

## 9. Channel connection state

```ts
type ChannelStatus =
  | { kind: "idle" }                              // guest, sanctioned or not yet requested
  | { kind: "connecting" }
  | { kind: "open" }
  | { kind: "reconnecting"; attempt: number; retryInMs: number }
  | { kind: "failed" }                            // after 6 consecutive failures
  | { kind: "closed" };                           // disposed (unmount)
```

```text
idle ─start─▶ connecting ─open─▶ open
connecting|open ─error/close (not disposed)─▶ reconnecting(n) ─timer─▶ connecting
reconnecting(6 failed) ─▶ failed ─retry()─▶ connecting (n reset)
offline ─▶ reconnecting (timer paused) ; online ─▶ connecting now
any ─dispose()─▶ closed        (no page reload in any transition)
```
Credential (`getUrl`) is re-requested before each `connecting`; a 403
from the credential route → `idle` (session gone → guest card).

UI: `reconnecting` → small "Reconectando…" banner, button disabled;
`failed` → "No pudimos conectar con la subasta." + "Reintentar".

## 10. Countdown state

```ts
type CountdownState =
  | { kind: "pending" }                                   // server render / before mount
  | { kind: "running"; days: number; hours: number; minutes: number; seconds: number }
  | { kind: "started"; live: boolean };                   // live = flipped while watching
```
`remaining = startsAt − now`; `remaining ≤ 60 s` → `started`. `days =
floor(remaining / 86 400 s)`. `startsAt === null` → `started` never,
countdown hidden. `started.live` → play sound once.

```text
pending ─mount, remaining > 60─▶ running ─tick─▶ running … ─remaining ≤ 60─▶ started(live: true)
pending ─mount, remaining ≤ 60─▶ started(live: false)
```

## 11. List UI state

`SectionState<AuctionPage>` for page 1 (server). Continuation:
TanStack `status` + `isFetchingNextPage` + `hasNextPage` mapped to
`"idle" | "loading-more" | "error-more" | "done"`. Empty: page 1 success
with `items.length === 0` → "No hay resultados". Error: page 1 error →
message + `RetryButton(retryAuctionList)`.

## 12. Favorite toggle

```text
empty ─press (guest)─▶ navigate /auth/login
empty ─press─▶ filled (optimistic, pending) ─ok {id}─▶ filled(favoriteId=id)
                                              └fail─▶ empty + toast
filled ─press─▶ empty (optimistic, pending) ─ok─▶ empty ; └fail─▶ filled + toast
pending ─press─▶ ignored
401/403 ─▶ session reset → guest
```

## 13. Mock identifiers (auth mock, extends 014)

| Login identifier | Token | Balance / standing | Channel scenario |
|---|---|---|---|
| any other | `mock-token` | available 1234.5, not sanctioned | `default` |
| `sancionado@pasalaposta.test` | `mock-token-sanctioned` | sanctioned, `sanction_end: "31/12/2026"` | — (403) |
| `saldo-cero@pasalaposta.test` (014, reused) | `mock-token-zero-balance` | available 0, not sanctioned | `insufficient-balance` |
| `desconexion@pasalaposta.test` | `mock-token-drop` | 1234.5 | `drop` |
| `sesion-expirada@pasalaposta.test` (014) | `mock-token-expired` | 403 | viewer/channel → guest |
