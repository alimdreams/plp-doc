# Contract: pages and routing

| Route | Behaviour |
|---|---|
| `/admin/mis-subastas` | Signed in: header ("Mis subastas" + subtitle), the grid (loading skeleton → cards, empty state, or error state), community banner, in the site shell. Guest: proxy redirect `307 /auth/login?returnUrl=%2Fadmin%2Fmis-subastas`. Cookie rejected by the API: `/api/auth/expired?returnUrl=<same>`. |
| `/admin/mis-subastas/<x...>` | `307` redirect to `/admin/mis-subastas` (`next.config`, same convention as 025). |
| Header menu "Mis subastas" | `href="/admin/mis-subastas"` — already in `features/layout/constants.ts` `USER_MENU` (map §1); no change needed. |

Metadata: title `Mis subastas | Pasa La Posta`, site default description, `robots: { index: false, follow: false }`; no canonical/Open Graph/JSON-LD; not in `sitemap.xml`; `robots.txt` keeps `Disallow: /admin`.

`loading.tsx` renders `MyAuctionsSkeleton` (a grid of card-shaped skeletons, count fixed e.g. 6).
