# Data Model: Vehículos seminuevos (curated collection page)

**Feature**: `018-vehiculos-seminuevos` — wire shapes in
[contracts/api.md](./contracts/api.md). Extends
`specs/015-subastas/data-model.md` ("015 §n") and 017's; everything there
applies unchanged. Mappers stay pure, never throw, and turn any
missing/invalid nested value into `null` (research R3).

## 1. Collection config (new, client-safe registry)

```ts
type CollectionSlug = "seminuevos";            // 019 adds "siniestrados", 020 "today"

interface AuctionCollectionConfig {
  slug: CollectionSlug;
  path: "/vehiculos-seminuevos";               // union grows with 019/020
  endpoint: "/seminuevos/";                    // upstream, never with a query string
  heading: string;                             // fixed copy (clarified Q2)
  title: string;                               // route <title>
  description: string;                         // route meta description
}

AUCTION_COLLECTIONS.seminuevos = {
  slug: "seminuevos",
  path: "/vehiculos-seminuevos",
  endpoint: "/seminuevos/",
  heading: "Vehículos seminuevos",
  title: "Vehículos seminuevos | Pasa La Posta",
  description:
    "Bienvenido a Pasa La Posta! La Mejor plataforma de subastas online de carros, camiones, chatarra, maquinaria pesada, etc.",
};

collectionBySlug(slug: string): AuctionCollectionConfig | null   // unknown → null
```

Cache tag: `auctionCollectionTag(slug) = "auctions:collection:{slug}"`.
Copy: `COLLECTION_COPY.filterTitle = "Filtrar por empresa"`; everything
else reuses `AUCTION_COPY` (`filters.company` "Empresa", `filters.clear`
"Limpiar filtro", `filters.priceMin/priceMax`, `list.empty` "No hay
resultados", `list.error`, `retry`).

## 2. Per-item kind (extends 015 §2)

`RawAuctionItem` gains `type?: number | string | null` (never read by
`mapAuctionItem`).

```ts
auctionKindOfType(type: unknown): AuctionKind
// 1 → "auctions", 2 → "sealed", 3 → "multiple"; anything else → "auctions"
// (numbers only: "3" as a string is "auctions")

interface CollectionItem {
  kind: AuctionKind;           // decides card settings and detail link
  auction: AuctionItem;        // mapAuctionItem output, unchanged
}

mapCollectionItem(value: unknown): CollectionItem | null   // null when mapAuctionItem is null
```

Card settings per item: `AUCTION_KINDS[item.kind]` → `timeWording`,
`card.showOfferStats`, `card.heart`; link `auctionDetailUrl(item.kind,
auction.uid)`.

| kind | wording | offer stats | heart | detail |
|---|---|---|---|---|
| `auctions` (type 1 / unknown) | Empieza | yes | interactive | `/subastas/{uid}` |
| `sealed` (type 2) | Finaliza | yes | none | `/subastas-sobre-cerrado/{uid}` |
| `multiple` (type 3) | Empieza | no | interactive | `/subastas-multiples/{uid}` |

## 3. Collection (view model)

```ts
interface CollectionBanner { image: string; imageMobile: string | null }
interface CollectionCompany { key: string; name: string; count: number }  // key = slug ?? name
interface CollectionPricing { min: number; max: number }                   // integers, min < max

interface AuctionCollection {
  subtitle: string | null;
  banners: CollectionBanner[];
  items: CollectionItem[];               // service order (FR-006)
  companies: CollectionCompany[];        // derived from items (§4)
  pricing: CollectionPricing | null;     // null → no price filter
}

fetchAuctionCollection(slug): Promise<SectionState<AuctionCollection>>
// success (also with items: []) | error. Never "empty"/"loading": an empty
// collection still carries banners and subtitle (Principle IV union kept).
```

Mapping rules (`mapAuctionCollection`, research R3):

| Output | Source (first match wins) |
|---|---|
| `data` | `results[0]` (non-empty array) → body |
| raw items | `data.items` → `data.subastas.items` → `[]`; `mapCollectionItem`, invalid dropped |
| `subtitle` | `data.sub_title` → `data.subastas.subtitulo` → `null` (non-empty string only) |
| `banners` | `data.banners[]` → `data.banner` (array) → `[{image: banner, image_mobile: banner_mobile}]` → `[]`; `image` missing → use `image_mobile`; both missing → dropped |
| `companies` | derived from items (§4); service `companies`/`empresas` are **not** needed (they carry no count) |
| `pricing` | `data.pricing` → `data.precios` → `null`, then §5 |
| ignored | `title`, `page_title`, `subastas.titulo`, `register` |

## 4. Company options (derived)

`collectionCompanies(items)`: one entry per distinct company key among the
items (`auction.company.slug`, else `auction.company.name`; items without
a company are skipped), in first-appearance order, `name` from the first
item, `count` = items with that key. Grouping is by key, so the same slug
appearing on items of different kinds counts once.

## 5. Price bounds (`normalizeCollectionPricing`, research R6)

1. `min`, `max` = `toNumber(...)` (015 mapper helper).
2. Either missing → from items' non-null `basePrice` (min/max); no prices
   → `null`.
3. `min === max` → `min = max(0, min - w)`, `max = max + w`, `w =
   max(round(max * 0.2), 100)`.
4. `Math.floor(min)`, `Math.ceil(max)`.

## 6. Collection query (URL, research R5)

```ts
interface CollectionQuery {
  company: string | null;                 // a key present in companies
  price: { min: number; max: number } | null;
}

parseCollectionQuery(params, collection): CollectionQuery
// company: kept only if it equals a companies[].key (exact, case-sensitive)
// price: min & max /^\d+$/, min ≤ max, then clampPrice(price, pricing)
//        (015, reused) → null when pricing is null or range = full bounds
serializeCollectionQuery(query): string   // "company=…&min=…&max=…", this order, omitted when null
collectionHref(path, query): string       // path or path?serialized
filterCollectionItems(items, query): CollectionItem[]
// company: companyKey(item) === query.company
// price: basePrice !== null && min ≤ basePrice ≤ max (currency-blind, map R6)
```

State transitions: filter change / price release / clear → navigation to
`collectionHref` (inside `ListPendingBoundary`) → server re-render reads
the Data Cache (≤ 60 s old), re-applies the query. Clear → bare path.

## 7. Favorites (research R9)

`fetchCollectionFavorites(slug): Promise<Record<string, number>>` — guest
or failure `{}`; `uid → liked` for items whose `liked` is a positive
integer. Client key `["auctions", "collections", slug, "favorites"]`.

## 8. Mock fixtures (`mocks/collection-fixtures.ts`, research R11)

`seminuevos` envelope (production shape, map §2.4):

| # | source fixture | `type` | company key | base | notes |
|---|---|---|---|---|---|
| 1 | online n=1 (`FIXTURE_UIDS.liked`) | 1 | `rimac-seguros` | 2 500 USD | pre-favorited (`LIKED_FAVORITE_ID`) |
| 2 | sealed n=1 | 2 | `rimac-seguros` | 3 200 USD | no heart, "Finaliza" |
| 3 | multiple n=1 | 3 | `rimac-seguros` | 5 500 USD | no offer stats |
| 4 | online n=5 | 1 | `pasa-la-posta` | 6 500 USD | |
| 5 | online n=6 | 1 | `pacifico-seguros` | 7 500 **PEN** | `S/.` on the card |
| 6 | online n=10 | *(absent)* | — (no company) | 11 500 USD | falls back to online |
| 7 | multiple n=5 | 3 | — (bare) | 17 500 USD | missing optional data |
| 8 | multiple special `liked` | 3 | `pasa-la-posta` | 92 500 USD | pre-favorited (`MULTIPLE_LIKED_FAVORITE_ID`) |

Derived: companies `rimac-seguros` (3), `pasa-la-posta` (2),
`pacifico-seguros` (1); `pricing: {min: 0, max: null}` on the wire →
normalised `{min: 2500, max: 92500}`; one banner pair
(`${S3}/collection-seminuevos.webp` / `…-mobile.webp`); `sub_title: null`;
`title: "vehículos seminuevos"` (ignored). Items are list items (detail-only
keys removed, `liked: false`). Exact values are asserted in the fixture
unit test; the implementer copies base prices from the source fixtures,
never retypes them.
