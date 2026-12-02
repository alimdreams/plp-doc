# Contract: pages and routing

| Route | Behaviour |
|---|---|
| `/admin/estado-cuenta/listado` | Signed in: page (suspension bar, header, search, chips, table or cards, note, community banner) in the site shell. Guest (no cookie): proxy redirect `307 /auth/login?returnUrl=%2Fadmin%2Festado-cuenta%2Flistado[%3Fpage%3D2...]`. Cookie rejected by the API: page redirects to `/api/auth/expired?returnUrl=<same path+query>`. |
| `/admin/estado-cuenta/listado?page=N&search=Q` | Server-rendered page N (>= 1; invalid values = 1) filtered by `Q` (trimmed, <= 100 chars). A page beyond the last shows page 1. |
| `/admin/estado-cuenta` | `307` redirect to `/admin/estado-cuenta/listado` (next.config). |
| `/admin/estado-cuenta/<x>` and `/admin/estado-cuenta/<x>/<y...>` (x != `listado`), `/admin/estado-cuenta/listado/<y...>` | `307` redirect to `/admin/estado-cuenta/listado` (Angular `'**' -> listado`). |
| `/admin/recargar-saldo` | Unmigrated: link only (proxy guard applies; signed in: not found). |

Metadata: title `Estado de cuenta | Pasa La Posta`, description `Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.`, `robots: { index: false, follow: false }`; no canonical, Open Graph or JSON-LD; not in `sitemap.xml`; `robots.txt` keeps `Disallow: /admin`.

External links (new tab, `rel="noopener noreferrer"`): `https://www.viabcp.com/`, `https://www.youtube.com/watch?v=G61ejOfDRhc`.

`loading.tsx` renders `StatementSkeleton` (bar not included) while the server reads.
