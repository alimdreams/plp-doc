# Contract: pages

## §1 `/registrarse` (`app/(public)/registrarse/page.tsx`)

- Metadata: title `Registrarse | Pasa La Posta`; description `Subasta online
  en Perú de carros, camiones, chatarra, maquinaria pesada, etc.`; canonical
  `${SITE_URL}/registrarse`; Open Graph (title, description, url, siteName
  "Pasa la Posta", locale `es_PE`, type `website`).
- JSON-LD `WebPage` `{ name: "Registrarse", url }`, rendered on every state.
- Server HTML contains the h1, the subtitle and every field label (success)
  or the alert + "Reintentar" (error); then the community `BannerCta`.
- Sitemap: `monthly`, priority `0.5`.

## §2 `/registrarse/gracias/[type]` (`app/(standalone)/…/page.tsx`)

- Metadata: title `Registrarse | Pasa La Posta`, `robots: noindex, nofollow`.
- `type === "1"` → `thanks.natural`, else `thanks.legal`.
- Standalone: no site header/footer/WhatsApp; `StandaloneHeader` with the
  dark logo and the `SocialNetworks` slot.
- Fires `fbq("track", "user-registration")` once when `window.fbq` exists.

## §3 `/registrarse/paso/:step`

`next.config.ts` `redirects()` → `/registrarse`, 307.
