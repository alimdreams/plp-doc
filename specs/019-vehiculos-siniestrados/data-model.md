# Data Model: Vehículos siniestrados (curated collection page)

**Feature**: `019-vehiculos-siniestrados`. Everything in 018's
data-model (§2-§7: per-item kind, envelope mapping, pricing
normalisation, companies, query, favorites) applies unchanged. Only the
registry entry, its types and the fixtures are new.

## 1. Collection config

```ts
type CollectionSlug = "seminuevos" | "siniestrados";      // 020 adds "today"

interface AuctionCollectionConfig {
  slug: CollectionSlug;
  path: "/vehiculos-seminuevos" | "/vehiculos-siniestrados";
  endpoint: "/seminuevos/" | "/siniestrados/";
  heading: string; title: string; description: string;
}

AUCTION_COLLECTIONS.siniestrados = {
  slug: "siniestrados",
  path: "/vehiculos-siniestrados",
  endpoint: "/siniestrados/",
  heading: "Vehículos siniestrados",
  title: "Vehículos siniestrados | Pasa La Posta",
  description:
    "Bienvenido a Pasa La Posta! La Mejor plataforma de subastas online de carros, camiones, chatarra, maquinaria pesada, etc.",
};
```

`collectionBySlug("siniestrados")` -> that config; unknown -> `null`.
Cache tag `auctions:collection:siniestrados`. Registry key order:
`seminuevos`, `siniestrados`.

## 8. Mock fixtures (`mocks/collection-fixtures.ts`)

`MOCK_SINIESTRADOS_COLLECTION` (production envelope shape, map §2.4):

| # | source fixture | `type` | company key | base | notes |
|---|---|---|---|---|---|
| 1 | online n=1 (`FIXTURE_UIDS.liked`) | 1 | `rimac-seguros` | 2 500 USD | pre-favorited (`LIKED_FAVORITE_ID`) |
| 2 | online n=2 | *(absent)* | `pasa-la-posta` | 3 500 USD | no images; falls back to online |
| 3 | online n=6 | 1 | `pacifico-seguros` | 7 500 **PEN** | `S/.` on the card |
| 4 | sealed n=2 | 2 | `pacifico-seguros` | 5 000 USD | no heart, "Finaliza" |
| 5 | multiple n=2 | 3 | `pasa-la-posta` | 8 500 USD | |
| 6 | multiple n=3 | 3 | `mapfre-seguros` | 11 500 **PEN** | |
| 7 | multiple special `liked` | 3 | `pasa-la-posta` | 92 500 USD | pre-favorited (`MULTIPLE_LIKED_FAVORITE_ID`) |

Derived: companies `rimac-seguros` (1), `pasa-la-posta` (3),
`pacifico-seguros` (2), `mapfre-seguros` (1) in first-appearance order;
`pricing: {min: 0, max: null}` on the wire -> normalised
`{min: 2500, max: 92500}`; three banners
(`${S3}/collection-siniestrados-{1,2,3}.webp` + `-mobile`);
`sub_title: null`; `title: "vehículos siniestrados"` (ignored);
`page_title: "Vehículos siniestrados"`. Items are list items
(detail-only keys removed, `liked: false`). Base prices are copied from
the source fixtures, never retyped.

`mockAuctionCollection("siniestrados")` -> 200 + envelope;
`mockCollectionFavorites("siniestrados", token)` -> as seminuevos (same
liked mapping); expired token -> 403; unknown slug -> 404.
