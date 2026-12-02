# Contract: pages

| Route | Group | Guard | Metadata | Skeleton |
|---|---|---|---|---|
| `/admin/recuperar-saldo` | `(admin)` | `proxy.ts` (`/admin/:path*`) + `readSession()` -> `redirect(loginHref("/admin/recuperar-saldo"))` | title `Recuperar saldo | Pasa La Posta`, site default description, `robots: { index: false, follow: false }` | `loading.tsx` -> `RecoverSkeleton` |

Structure: `PageContainer` > section (py 32 / 80 from 992px) > wrapper 660px > header (`h1` "Recupera tu saldo", subtitle) > divider > form (`h2` "Registrar Operación", paragraph, fields, footer button) ; then `BannerCta variant="community"`. Unknown children (`/admin/recuperar-saldo/x`) are the site's 404. Hand-off: header user menu "Recuperar saldo" only (unchanged).
