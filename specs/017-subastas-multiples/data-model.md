# Data Model: Subastas múltiples (multiple-lot auction preview)

**Feature**: `017-subastas-multiples` — wire shapes in
[contracts/api.md](./contracts/api.md). Extends
`specs/015-subastas/data-model.md` (cited as "015 §n") and
`specs/016-subastas-cerradas/data-model.md` (cited as "016 §n");
everything there applies unchanged. Mappers stay pure, never throw, and
turn any missing/invalid nested value into `null`.

## 1. Multiple kind config (extends 015 §1)

```ts
AUCTION_KINDS.multiple = {
  kind: "multiple",
  slug: "multiple",
  listPath: "/subastas-multiples",
  apiPrefix: "/multiple",
  filtersPath: "/categories-filter/multiple/",
  heading: "Subastas Múltiple",
  timeWording: "start",             // badge "¡Empieza dentro de …!" / "¡Empieza en …!" below 992px
  countdownTitle: "Inicia en:",
  card: { showOfferStats: false, heart: "interactive" },
};
```

## 2. Multiple auction (summary and detail)

Same view models as 015 §2 (`AuctionItem`) and §3 (`AuctionDetail`); one
raw field addition, no view-model addition:

| Concept | Field | Rule |
|---|---|---|
| start time | `startsAt` | for multiple, `date_hour` is the auction's **start** time, exactly like `auctions` (unlike sealed's closing time) |
| currency | `currency` | list card: `"PEN"` → `S/.`; else `USD` (`formatPrice`, as 015). **Detail card only**: always `USD`, unlabelled, regardless of `currency` (spec Assumptions — production's hard-coded field, not a bug to fix) |
| offer stats | `totalOffers`, `participants` | never rendered for this kind (card: `showOfferStats: false`; detail: `DetailStats` layout `"multiple"` ignores both) |
| favorite | `favoriteId` | meaningful on Bearer reads, as every kind |
| **new raw field** | `end_hour` | present on the wire (`RawAuctionItem.end_hour?: string \| number \| null`), **never read** by any mapper, view model or component (spec Key Entities); a unit test asserts a fixture carrying it maps identically to one without it |

`RawAuctionItem` gains:

```ts
export interface RawAuctionItem {
  // …existing fields…
  /** Present for multiple auctions; never surfaced in this feature's UI. */
  end_hour?: string | number | null;
}
```

## 3. Multiple viewer (per-user, client) — deliberately minimal

Unlike 015's `AuctionViewer` (standing, `hasPreoffer`) and 016's
`SealedViewer` (standing, `hasOffer`), the multiple card has no sanction,
offer or standing concept (research R5), so its viewer carries only the
one thing the card needs:

```ts
type MultipleViewer =
  | { status: "guest" }
  | { status: "authenticated"; favoriteId: number | null };  // Bearer detail `liked` (positive int) else null
```

Source: `GET /api/auctions/multiple/[uid]/viewer`
(contracts/route-handlers.md §1). Query key
`["auctions", "multiple", uid, "viewer"]` (via the existing
`viewerQueryKey(uid, slug)` helper — no new key builder). Structurally a
subtype of the `ViewerWithFavorite` shape `useFavoriteToggle` already
accepts (`{status: "guest"} | {status: "authenticated", favoriteId}`), so
the favorite-toggle machinery needs no change to consume it.

## 4. Multiple card auction shape (extends 015 §"RightCardAuction")

```ts
/** RightCardAuction plus the one extra field ParticipateButton needs. */
type MultipleCardAuction = RightCardAuction & Pick<AuctionDetail, "company">;

/**
 * `currency` is forced to `"USD"` here (never the auction's real
 * currency): the detail's base price is always labelled USD, unlabelled
 * (map §6.3, spec Assumptions — production's hard-coded behaviour for
 * this one field, kept as-is, not treated as a defect to fix per 015's
 * MR11/FR-030 precedent). This is the only field `toMultipleCardAuction`
 * overrides; `CardSummary` itself needs no currency-related change —
 * only its unrelated `offerLabel` becomes optional (below).
 */
function toMultipleCardAuction(auction: AuctionDetail): MultipleCardAuction {
  return { ...toRightCardAuction(auction), currency: "USD", company: auction.company };
}
```

`CardSummary`'s `offerLabel` prop becomes optional (`offerLabel?:
string`); when absent/empty the `<p>{offerLabel}</p>` line is omitted
entirely (research R1) — the multiple card calls
`<CardSummary auction={...} offerAmount={auction.basePrice} titleAside={heart} />`
with no `offerLabel`, matching production's unlabelled `USD {base_price}`
(map §6.3). Combined with the forced `currency` above,
`formatPrice(offerAmount, "USD")` always renders `USD {amount}`,
regardless of the auction's real currency (e.g. `PEN`) — the list card
(`AuctionItem.currency`, a separate value from a separate mapper output)
is unaffected and stays currency-aware (FR-002).

## 5. Participate hand-off (research R4)

No new result/state-machine type is needed (unlike 016's offer/reservation
machines): the decision is a pure function of `useSession()`'s status and
`company.slug`, expressed directly in `ParticipateButton`:

| `useSession()` | `company.slug` | Rendered |
|---|---|---|
| `pending` | — | fixed-height placeholder, no link |
| `guest` | — | `<Link href="/auth/login">Participar Ahora</Link>` |
| `authenticated` | non-empty string | `<a href="/sala-subasta-multiple/{slug}">Participar Ahora</a>`, one navigation per mount (`useRef` guard on click) |
| `authenticated` | `null`/empty (edge case, not observed in production) | `<span aria-disabled="true">Participar Ahora</span>`, no `href` |

```text
running (header=countdown, footer=null)
  ─remaining ≤ 60s or already past at load─▶ started (header=null, footer=ParticipateButton)
```
Countdown state itself is 015's unchanged `useCountdown`/`CountdownState`
(015 §10); no new countdown variant.

## 6. Mock fixtures (`features/auctions/mocks/multiple-fixtures.ts`)

All uids match `AUCTION_UID_PATTERN`; media local `/images/…` or
`https://plp-statics.s3.amazonaws.com/mock/…`, never `*.pasalaposta.com`.
Start times are fixed Lima times (mostly 2030; one close enough for
clock-pinning, research R8).

| uid | Purpose |
|---|---|
| `00000000-0000-4000-a000-000000000001` … `…000000000029` | 29 list items (3 pages: 12 + 12 + 5): future starts, company/category variety, `…0003` PEN, `…0005` null brand/model/color/year/fee/company (and no category/subcategory, as 015/016's own "bare" item), `…0007` detail with `T` date spelling, `…0001` 2+ images + non-empty `banners` (proves promotions never render for this kind), `…0002` no images (gallery omitted), each item's raw shape carries a non-null `end_hour` |
| `…-a000-0000000000a1` | detail: `liked` favorite id set (heart pre-filled) |
| `…-a000-0000000000f1` | fixed start time used for the 60 s flip: E2E pins the clock 90 s before it (as 016 did for its closing flip) |
| `…-a000-0000000000f2` | start time already in the past at "now" (started at load, no flip animation, edge case) |
| `…-a000-0000000000f3` | `company: null` (no `slug`) — exercises the `ParticipateButton` disabled edge case once started |
| `…-a000-0000000000b1` | visit counter 500 (page still renders, `mockMultipleVisit`) |
| 015 `…-8000-000000000404` / `…-8000-000000000500` | detail 404 / 500 for the multiple route too (shared specials, 016 §9 convention) |

Filters (`mockFilterOptions("multiple")`): `pricing {min: 2206, max:
432684}` (matches the range the source map observed live on
2026-09-24, map §4.1), 4 categories with subcategories and several
companies (map §6), `?type=company&id=500` → 500 and `?date=1999-01-01`
→ empty, as 015/016.

No new mock store: multiple has no writes beyond visit (stateless,
`mockMultipleVisit`) and favorites (session-keyed, the existing
`mockAddFavorite`/`mockRemoveFavorite`/`mockListFavorites` helpers already
used by every kind).
