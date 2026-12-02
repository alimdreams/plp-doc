# Data Model: Subastas del día (curated collection page)

**Feature**: `020-subastas-del-dia`. Everything in 018's
data-model (§2-§7: per-item kind, envelope mapping, pricing
normalisation, companies, query, favorites) applies unchanged. Only the
registry entry, its types and the fixtures are new.

## 1. Collection config

```ts
type CollectionSlug = "seminuevos" | "siniestrados" | "today";     // 020 adds "today"

interface AuctionCollectionConfig {
  slug: CollectionSlug;
  path: "/vehiculos-seminuevos" | "/vehiculos-siniestrados" | "/subastas-del-dia";
  endpoint: "/seminuevos/" | "/siniestrados/" | "/today/";
  heading: string; title: string; description: string;
}

AUCTION_COLLECTIONS.today = {
  slug: "today",
  path: "/subastas-del-dia",
  endpoint: "/today/",
  heading: "Subastas del día",
  title: "Subastas del día | Pasa La Posta",
  description:
    "Bienvenido a Pasa La Posta! La Mejor plataforma de subastas online de carros, camiones, chatarra, maquinaria pesada, etc.",
};
```

`collectionBySlug("today")` -> that config; unknown -> `null`.
Cache tag `auctions:collection:today`. Registry key order:
`seminuevos`, `siniestrados`, `today`.


## 8. Mock fixtures (`mocks/collection-fixtures.ts`)

`MOCK_TODAY_COLLECTION` (production envelope shape, map §2.4; mixed kinds like
production's `/today/`):

| # | source fixture | `type` | company key | base | notes |
|---|---|---|---|---|---|
| 1 | online n=1 (`FIXTURE_UIDS.liked`) | 1 | `rimac-seguros` | 2 500 USD | pre-favorited |
| 2 | online n=5 | 1 | `pasa-la-posta` | 6 500 USD | |
| 3 | online n=6 | 1 | `pacifico-seguros` | 7 500 **PEN** | `S/.` on the card |
| 4 | sealed n=1 | 2 | `rimac-seguros` | 3 200 USD | no heart, "Finaliza" |
| 5 | multiple n=1 | 3 | `rimac-seguros` | 5 500 USD | offers/participants hidden |
| 6 | multiple n=4 | 3 | `pacifico-seguros` | 14 500 USD | |
| 7 | multiple special `liked` | 3 | `pasa-la-posta` | 92 500 USD | pre-favorited |

Derived: companies `rimac-seguros` (3), `pasa-la-posta` (2),
`pacifico-seguros` (2) in first-appearance order; the fixture sends
`pricing: {min: 0, max: null}` so the item-derived normalisation is exercised
-> `{min: 2500, max: 92500}`; three banners
(`${S3}/collection-today-{1,2,3}.webp` + `-mobile`); `sub_title: null`;
`title: "Subasta del día"` (ignored); `page_title: "Subasta del día"`. Items
are list items (detail-only keys removed, `liked: false`). Base prices are
copied from the source fixtures, never retyped (the table is asserted against
the source objects).

`mockAuctionCollection("today")` -> 200 + envelope;
`mockCollectionFavorites("today", token)` -> as the other collections;
expired token -> 403; unknown slug -> 404.
