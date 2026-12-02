# Contract: `/preguntas-frecuentes` (HTML público)

La página no consume ninguna API (research R2). Su interfaz externa es el
HTML servido a navegadores y buscadores.

## 1. Ruta

- `GET /preguntas-frecuentes` → 200, HTML prerenderizado (ruta estática `○`).
- No hace ningún pedido a `api.pasalaposta.com`, ni en el servidor ni en el
  navegador.

## 2. Estructura accesible (sin JavaScript y con JavaScript)

```text
main
└── (PageContainer)
    ├── section[aria-labelledby=faq-title]
    │   ├── header
    │   │   ├── h1#faq-title "¡Preguntas frecuentes!"      (único h1)
    │   │   └── p  "Encuentra respuestas rápidas…"
    │   └── div (acordeón)                                  ×27 ítems
    │       ├── h2 > button[aria-expanded=false][aria-controls=…] "1. ¿Qué significa una subasta online?"
    │       └── div[role=region][aria-labelledby=…][hidden=until-found]  (respuesta, en el HTML)
    └── BannerCta community (h3 "Únete a nuestra comunidad de WhatsApp!")
```

- Abierta: `button[aria-expanded=true]`, región sin `hidden`.
- Como máximo un `button[aria-expanded=true]`.

## 3. `<head>`

| Elemento | Valor |
|---|---|
| `<title>` | `Preguntas frecuentes \| Pasa La Posta` |
| `meta[name=description]` | `Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.` |
| `link[rel=canonical]` | `https://www.pasalaposta.com/preguntas-frecuentes` |
| `og:title` / `og:description` | iguales a título y descripción |
| `og:url` | la canónica |
| `og:site_name` / `og:locale` / `og:type` | `Pasa la Posta` / `es_PE` / `website` |

JSON-LD (un solo `script[type="application/ld+json"]` de la página):

```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "url": "https://www.pasalaposta.com/preguntas-frecuentes",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "¿Qué significa una subasta online?",
      "acceptedAnswer": { "@type": "Answer", "text": "Una subasta online, es una subasta virtual …" }
    }
  ]
}
```

`mainEntity` tiene 27 elementos, en orden, `name` sin numeración y `text`
sin etiquetas HTML. Serializado con `serializeJsonLd` (`<` → `<`).

## 4. Enlaces de las respuestas (15, igual que producción)

| Respuesta | Texto | `href` | `target` |
|---|---|---|---|
| 2 | Ver video | `https://www.youtube.com/watch?v=3UuPy8S9Rzk` | `_blank` |
| 3 | Ver video | `https://www.youtube.com/watch?v=3UuPy8S9Rzk` | `_blank` |
| 6 | "¿Olvidaste tu contraseña?" | `/auth/forgot-password` | `_blank` |
| 8 | info@pasalaposta.com | `mailto:info@pasalaposta.com` | — |
| 8 | 969 606 368 | `https://wa.me/51969606368` | `_blank` |
| 8 | 986 692 302 | `https://wa.me/51986692302` | `_blank` |
| 9 | 969 606 368 | `https://wa.me/51969606368` | `_blank` |
| 9 | 986 692 302 | `https://wa.me/51986692302` | `_blank` |
| 10 | "Recargar saldo" | `/admin/recargar-saldo` | `_blank` |
| 10 | 969 606 368 | `https://wa.me/51969606368` | `_blank` |
| 10 | 986 692 302 | `https://wa.me/51986692302` | `_blank` |
| 10 | info@pasalaposta.com | `mailto:info@pasalaposta.com` | — |
| 10 | Recargar saldo | `https://www.pasalaposta.com/admin/recargar-saldo` | `_blank` |
| 20 | Ver video | `https://www.youtube.com/watch?v=OcFsDHmimIE` | `_blank` |
| 27 | info@pasalaposta.com | `mailto:info@pasalaposta.com` | — |

Todos llevan `rel="noopener noreferrer"` (mejora; producción no tiene
`rel`).

## 5. Sitemap

`/sitemap.xml` incluye `<loc>https://www.pasalaposta.com/preguntas-frecuentes</loc>`
(`monthly`, `0.5`).
