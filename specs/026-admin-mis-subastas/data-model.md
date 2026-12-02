# Data Model: Mis subastas

## 1. Wire shape (upstream, lenient)

`GET /my-auctions/` (Bearer, no query params) → a **plain array** (map §4), not `{count,next,results}`:

| Wire field | Notes |
|---|---|
| `id` | number; else the row is dropped (no stable key otherwise) |
| `name` | string; else `""` |
| `type` | `1` online / `2` sealed / `3` multiple; anything else → `"unknown"` badge (FR-011) |
| `auction_media.main_image` | URL string; else the shared fallback placeholder |
| `auction_media.images[].image` | URL string array; missing/empty → `[]` (no gallery affordance) |
| `visits` | number; else `0` |
| `total_offers` | number; else `0`; only rendered when `type === 1` |
| `participants` | number; else `0` |
| `my_last_offer` | number; else `null` → "Última oferta recibida" shows `USD 0.00` (spec Edge Cases) |
| `fee.name` | string; else `""` → fee tag omitted (not rendered blank) |
| `is_winner` | boolean; else `false` (renders "Perdiste la subasta") |
| `last_offer` | number; else `0` |
| `liked` | number (favorite id) or `false`/absent → `null` |

Errors: 401/403 → unauthenticated (session cleared, `/api/auth/expired`); any other status, network failure or unreadable body → `error` (FR-010).

## 2. Domain types (`features/my-auctions/types.ts`)

- `AuctionCardKind` = `1 | 2 | 3 | "unknown"`
- `MyAuction` `{ id: number, name: string, kind: AuctionCardKind, image: string, galleryImages: string[], visits: number, totalOffers: number | null (null when kind !== 1), participants: number, myLastOffer: number, feeLabel: string | null, isWinner: boolean, lastOffer: number, favoriteId: number | null }`
- `MyAuctionsResult` = `{ status: "success"; auctions: MyAuction[] } | { status: "unauthenticated" } | { status: "error" }`

## 3. Kind badge (`features/my-auctions/badge.ts`)

| `kind` | Label | Background | Foreground |
|---|---|---|---|
| `1` | Online | `#e1fe2f` | `#23252e` |
| `2` | Sobre cerrado | `#353845` | `#e1fe2f` |
| `3` | Múltiple | `#2556f0` | `#ffffff` |
| `"unknown"` | Online (fallback) | `#e1fe2f` | `#23252e` |

## 4. Mapper rules (`lib/mappers.ts`)

Defensive per FR-011/R6: `auction_media` missing → `{ image: FALLBACK_IMAGE, galleryImages: [] }`; `fee` missing → `feeLabel: null` (tag not rendered); `type` outside `1|2|3` → `kind: "unknown"` (badge falls back to Online look, per §3, rather than crashing); `total_offers` read only when `kind === 1`, otherwise `null` and never rendered.

## 5. States

| Surface | States |
|---|---|
| List | loading (skeleton grid) · success (grid of cards) · empty (styled "No hay resultados") · error (message + "Reintentar") |
| Card gallery | available (`galleryImages.length > 0`, click opens `Dialog`+`Gallery`) · unavailable (no click affordance) |
| Card favorite | guest (login link) · idle (outline/filled) · pending (`aria-busy`) — states owned entirely by the reused `FavoriteButton`/`useFavoriteToggle` |
| Outcome pill | won (green, "Ganaste la subasta") · lost (red, "Perdiste la subasta") |
