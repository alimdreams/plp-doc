# Contract: pages and routing

| Route | Behaviour |
|---|---|
| `/admin/favoritos` | Signed in: header ("Mis favoritos" + subtitle), the grid (loading skeleton → cards, empty state, or error state) with "Ver más", community banner, in the site shell. Guest: proxy redirect `307 /auth/login?returnUrl=%2Fadmin%2Ffavoritos`. Cookie rejected by the API: `/api/auth/expired?returnUrl=<same>`. |
| `/admin/favoritos/<x...>` | `307` redirect to `/admin/favoritos` (`next.config`, same convention as 025/026). |
| Header menu "Mis favoritos" | `href="/admin/favoritos"` — already in `features/layout/constants.ts` `USER_MENU` (map §1); no change needed. |

Metadata: title `Favoritos | Pasa La Posta`, site default description, `robots: { index: false, follow: false }`; no canonical/Open Graph/JSON-LD; not in `sitemap.xml`; `robots.txt` keeps `Disallow: /admin`.

`loading.tsx` renders `FavoritesSkeleton` (a grid of card-shaped skeletons, matching `AuctionCardSkeleton` already used elsewhere in `features/auctions`, count fixed e.g. 8).
