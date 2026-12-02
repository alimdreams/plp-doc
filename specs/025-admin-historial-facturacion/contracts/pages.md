# Contract: pages and routing

| Route | Behaviour |
|---|---|
| `/admin/historial-facturacion` | Signed in: header, search, table or cards, community banner in the site shell. Guest: proxy redirect `307 /auth/login?returnUrl=%2Fadmin%2Fhistorial-facturacion[%3Fpage%3D2...]`. Cookie rejected by the API: `/api/auth/expired?returnUrl=<same>`. |
| `/admin/historial-facturacion?page=N&search=Q` | Server-rendered page N (invalid = 1) filtered by `Q` (trimmed, <= 100). A page beyond the last shows page 1. |
| `/admin/historial-facturacion/<x...>` | `307` redirect to `/admin/historial-facturacion` (next.config). |
| Header menu "Facturación" | `href="/admin/historial-facturacion"` (already in `features/layout/constants.ts`, desktop and mobile). |
| `/mock/billing/*.pdf` | Static fixture PDFs, used only by the mock. |

Metadata: title `Historial de facturación | Pasa La Posta`, site default description, `robots: { index: false, follow: false }`; no canonical/Open Graph/JSON-LD; not in `sitemap.xml`; `robots.txt` keeps `Disallow: /admin`.

Document links: `target="_blank"`, `rel="noopener noreferrer"`, only validated URLs. `loading.tsx` renders `BillingSkeleton`.
