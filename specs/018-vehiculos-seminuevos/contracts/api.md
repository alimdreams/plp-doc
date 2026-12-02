# Contract: upstream collection endpoint and mock (018)

Base: `NEXT_PUBLIC_API_URL` / server `httpClient` (015), e.g.
`https://api.pasalaposta.com/api`. Server-only; the browser never calls it.

## 1. `GET /seminuevos/` (public collection read)

- Called by `fetchAuctionCollection("seminuevos")` with **no query
  string** (the service ignores every param, map §2.1) and
  `{next: {revalidate: 60, tags: ["auctions:collection:seminuevos"]}}`.
- No auth header on the public read. `vary: Origin, Cookie`.
- Response (200, current production shape, map §2.4):

```json
{
  "page_title": "Vehiculos seminuevos",
  "title": "vehículos seminuevos",
  "sub_title": null,
  "banners": [{ "image": "https://…/banner.webp", "image_mobile": "https://…/banner-phone.webp" }],
  "banner": null, "banner_mobile": null,
  "companies": [{ "name": "…", "slug": "…" }],
  "pricing": { "min": 0, "max": null },
  "items": [ /* /products/ list items (015 contracts/api.md §1) + "type": 1|2|3 */ ]
}
```

- Tolerated legacy shape (research R3): `{results: [{page_title, banner,
  empresas, subastas: {titulo, subtitulo, items}, register, precios}]}`.
- Non-2xx, network failure or non-object body → `{status: "error"}`.
- `?page=2` returns the same body (no DRF pagination, never used).

## 2. `GET /seminuevos/` with Bearer (favorites preload)

- Called by `fetchCollectionFavorites("seminuevos")` only in
  `AUCTIONS_API_MODE=live`, `cache: "no-store"`, `Authorization: Bearer
  {token}`, `AbortSignal.timeout` as 015's Bearer reads.
- Only `items[].uid` + `items[].liked` are read: `liked` positive integer →
  favorite id; `false`/other → not a favorite.
- 401/403 → `clearSession()` and `{}`; other failure → `{}`.

## 3. Favorite writes

Unchanged: `POST /favorites/ {auction: id}` and `DELETE /favorites/{id}/`
through the existing `addFavorite`/`removeFavorite` Server Actions (015
contracts/route-handlers.md §6), simulated unless `AUCTIONS_API_MODE=live`.

## 4. Mock (`AUCTIONS_API_MODE=mock` reads; default and mock Bearer reads)

| Function | Answer |
|---|---|
| `mockAuctionCollection("seminuevos")` | 200 + the fixture envelope (data-model §8) |
| `mockAuctionCollection(unknown)` | 404 `{"detail":"No encontrado."}` |
| `mockCollectionFavorites("seminuevos", token)` | expired mock token → 403; else 200 + envelope with `liked` = `LIKED_FAVORITE_ID` (online liked uid), `MULTIPLE_LIKED_FAVORITE_ID` (multiple liked uid), `false` otherwise |
| `mockCollectionFavorites(unknown, token)` | 404 |

Deterministic, no network, no timers. In default mode the public read is
real (production: empty, map R1) while the favorites read is the mock.
