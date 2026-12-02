# Contract: `/terminos-y-condiciones`

Interfaz externa: el HTML servido a navegadores y buscadores (§1–§4) y el
servicio que consume el servidor del sitio (§5).

## 1. Ruta

- `GET /terminos-y-condiciones` → 200, HTML prerenderizado con
  revalidación de 1 h (ISR).
- El servidor del sitio pide `GET https://api.pasalaposta.com/api/terms/`
  (caché 1 h, tag `terms-content`). El navegador no hace ningún pedido a
  `api.pasalaposta.com`, tampoco al reintentar (Server Action).

## 2. Estructura accesible (igual con y sin JavaScript)

```text
main
└── (PageContainer)
    ├── section[aria-labelledby=terms-conditions-title]        (LegalDocument)
    │   └── div (wrapper)
    │       ├── header
    │       │   └── h1#terms-conditions-title "¡Términos y condiciones!"   (único h1, todos los estados)
    │       └── div[data-slot=legal-body]
    │           ├── éxito:  div (RichText)
    │           │           ├── h2 "1. INTRODUCCIÓN"
    │           │           ├── p … / p (vacío, una línea) / h2 "2. DEFINICIONES" / …
    │           │           ├── a[href="mailto:info@pasalaposta.com"][rel="noopener noreferrer"] ×2
    │           │           └── h2 "15. DATOS PERSONALES" + p …
    │           ├── error:  p[role=alert] "No pudimos cargar los términos y condiciones en este momento."
    │           │           button "Reintentar"
    │           └── vacío:  p "Los términos y condiciones no están disponibles en este momento."
    └── BannerCta community (h3 "Únete a nuestra comunidad de WhatsApp!")   (todos los estados)
```

Orden de encabezados con el texto actual: h1 → h2 ×14 → h3. Sin
`[aria-busy]` ni esqueleto. Títulos `h2` actuales (en orden, literal):
1. INTRODUCCIÓN · 2. DEFINICIONES · 3. OBLIGACIONES Y DERECHOS DE LOS
USUARIOS · 4. OBLIGACIONES Y DERECHOS DE PASA LA POSTA · 5. REGISTRO,
PARTICIPACIÓN Y PROCEDIMIENTO DE LAS SUBASTAS ONLINE (INDIVIDUAL Y
MULTIPLE) · 6. DESARROLLO Y REGLAS DE LA SUBASTA · 7. OFERTAS DE COMPRA: ·
8. CONSIDERACIONES PARA EL 1ER MEJOR POSTOR: · 9. CONSIDERACIONES PARA EL
2DO MEJOR POSTOR: · 12. RECARGA DE GARANTÍA · 13. ESTADO DE CUENTA ·
14. REQUISITOS TÉCNICOS Y EXCLUSIÓN DE RESPONSABILIDAD POR FALLAS TÉCNICAS ·
14. SANCIONES · 15. DATOS PERSONALES.

## 3. `<head>`

| Elemento | Valor |
|---|---|
| `<title>` | `Términos y condiciones \| Pasa La Posta` |
| `meta[name=description]` | `Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.` |
| `link[rel=canonical]` | `https://www.pasalaposta.com/terminos-y-condiciones` |
| `og:title` / `og:description` | iguales a título y descripción |
| `og:url` | la canónica |
| `og:site_name` / `og:locale` / `og:type` | `Pasa la Posta` / `es_PE` / `website` |

JSON-LD (un solo `script[type="application/ld+json"]` de la página, en
todos los estados):

```json
{
  "@context": "https://schema.org",
  "@type": "WebPage",
  "name": "Términos y Condiciones",
  "url": "https://www.pasalaposta.com/terminos-y-condiciones",
  "publisher": {
    "@type": "Organization",
    "name": "Pasa la Posta",
    "url": "https://www.pasalaposta.com"
  }
}
```

Serializado con `serializeJsonLd` (`<` → `<`).

## 4. Sitemap

`/sitemap.xml` incluye
`<loc>https://www.pasalaposta.com/terminos-y-condiciones</loc>` (`yearly`,
`0.3`).

## 5. Servicio consumido: `GET /terms/`

- Base `NEXT_PUBLIC_API_URL` (`https://api.pasalaposta.com/api`), sin
  autenticación; `200 application/json`; permite `GET, HEAD, OPTIONS`.
- Cuerpo (2026-09-24): `{ "text": "<p style=\"text-align: justify;\"><strong>1. INTRODUCCI&Oacute;N</strong></p>\r\n…" }`
  (39.683 caracteres; `p`×208, `strong`×88, `span`×3, `a`×2 `mailto:`).
- Solo se usa `text`. Mapeo y estados en `data-model.md`.
