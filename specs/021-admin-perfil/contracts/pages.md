# Contract: pages and routing

| Route | Behaviour |
|---|---|
| `/admin/perfil` | Signed in: page (card + tabs + community banner) in the site shell. Guest (no cookie): proxy redirect `307 /auth/login?returnUrl=%2Fadmin%2Fperfil`. Cookie rejected by the API: page redirects to `/api/auth/expired?returnUrl=%2Fadmin%2Fperfil`. |
| `/admin/perfil#datos` / `#contrasenia` | Client-side tab selection; anything else = first tab. |
| `/admin/<other>` | Proxy guard applies (guest -> login); signed in: 404 (unmigrated). |
| `/api/auth/expired?returnUrl=` | `GET`: clears `plp_session` and `plp_signed_in`, `307` to `/auth/login` (+ safe `returnUrl`). No body. |
| `/auth/login?returnUrl=` | After a successful login navigates to the safe `returnUrl`, else previous page, else `/`. Unsafe values are ignored. |

Metadata of `/admin/perfil`: title `Perfil | Pasa La Posta`, description `Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.`, `robots: { index: false, follow: false }`; no canonical, no Open Graph, no JSON-LD. Not in `sitemap.xml`; `robots.txt` keeps `Disallow: /admin`.

`proxy.ts` matcher adds `/admin/:path*`; the guest-only and want-to-sell behaviour is unchanged. The redirect keeps the query string of the original request inside `returnUrl` and drops nothing else.
