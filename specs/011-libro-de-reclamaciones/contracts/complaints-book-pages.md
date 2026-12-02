# Contract: `/libro-de-reclamaciones` and `/libro-de-reclamaciones/gracias`

External interface: the HTML served to browsers and search engines.

## 1. Routes

- `GET /libro-de-reclamaciones` → 200, prerendered HTML, ISR (1 h, driven by
  the options fetch). Rendered inside `(public)` (site header, footer,
  WhatsApp widget). No `loading.tsx`.
- `GET /libro-de-reclamaciones/gracias` → 200, static HTML inside
  `(standalone)` (no header, footer or widget). No guard.
- The browser makes no request to `api.pasalaposta.com` on either page, nor
  when submitting or retrying.

## 2. `/libro-de-reclamaciones` — accessible structure

```text
main
└── (PageContainer)
    ├── section[aria-labelledby=complaints-book-title]
    │   └── div (wrapper)
    │       ├── aside (header)
    │       │   ├── h1#complaints-book-title "Libro de reclamaciones Virtual"
    │       │   ├── p "En el Libro de Reclamaciones de Pasa La Posta, nuestros clientes pueden registrar sus reclamos, entendidos como la manifestación de insatisfacción o disconformidad con el servicio brindado por nuestra organización."
    │       │   └── p "Su mensaje llegará directamente a nuestro buzón de correo info@pasalaposta.com, donde nuestro equipo lo atenderá con la mayor prontitud posible."
    │       └── div (content)
    │           ├── success: form[aria-label="Libro de reclamaciones"][novalidate]
    │           │   ├── row(2): textbox "Código de usuario" | combobox "Tipo de reclamo" (options from API)
    │           │   ├── row(2): textbox "Nombres" | textbox "Apellidos"
    │           │   ├── row(2): combobox "Tipo de documento" (DNI, Pasaporte, Carnet de extranjería, Otros) | textbox "Nro. de documento"
    │           │   ├── row(2): textbox "Teléfono" | textbox "Correo electrónico"
    │           │   ├── row(2): textbox "RUC" | textbox "Razón social"
    │           │   ├── row(3): textbox "Departamento" | textbox "Provincia" | textbox "Distrito"
    │           │   ├── textbox (multiline, 5 rows) "Comentario"
    │           │   ├── reCAPTCHA v2 (+ error line)
    │           │   ├── note (2 lines):
    │           │   │     "* Se le recuerda al usuario que los campos considerados obligatorios deberán ser llenados con información fidedigna a efectos de evitar inconvenientes al momento de remitir la información."
    │           │   │     "* La entidad deberá brindarle una respuesta en un plazo máximo de 30 (treinta) días hábiles."
    │           │   └── button[type=submit] "Enviar solicitud"  (pending: disabled, spinner + "Procesando...")
    │           └── error | empty:
    │               ├── p[role=alert] "No pudimos cargar el formulario del libro de reclamaciones en este momento."
    │               └── button "Reintentar"
    └── BannerCta community (h3 "Únete a nuestra comunidad de WhatsApp!")   (every state)
```

Heading order: h1 → h3 (banner). Exactly one `h1`. No `placeholder` text is
visible on any field.

## 3. `/libro-de-reclamaciones/gracias` — structure

```text
main
└── div (min-h-dvh; lime band 383px behind)
    ├── StandaloneHeader: a[href="/"][aria-label="Ir al inicio"] (logo) · "Visítanos" · social links (≥992px)
    └── div (content)
        └── div (card)
            ├── img[src$="/images/complaints-book/email-book.svg"][alt=""]
            ├── h1 "MUCHAS GRACIAS POR ESCRIBIRNOS"
            ├── p "Revisaremos tu caso a la brevedad y nos pondremos en contacto contigo para ayudarte a resolver tu queja o reclamo."
            └── a[href="/"] "Regresar a inicio"
```

No `header`/`footer` elements of the site layout, no WhatsApp widget.

## 4. `<head>`

| Element | `/libro-de-reclamaciones` | `/libro-de-reclamaciones/gracias` |
|---|---|---|
| `<title>` | `Libro de reclamaciones \| Pasa La Posta` | same |
| `meta[name=description]` | `Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.` | (root default) |
| `link[rel=canonical]` | `https://www.pasalaposta.com/libro-de-reclamaciones` | — |
| `og:title` / `og:description` | title / description | — |
| `og:url` | the canonical | — |
| `og:site_name` / `og:locale` / `og:type` | `Pasa la Posta` / `es_PE` / `website` | — |
| `meta[name=robots]` | — (indexable) | `noindex, nofollow` |

JSON-LD on `/libro-de-reclamaciones` (one `script[type="application/ld+json"]`,
every state, serialized with `serializeJsonLd`):

```json
{
  "@context": "https://schema.org",
  "@type": "ContactPage",
  "name": "Libro de Reclamaciones",
  "url": "https://www.pasalaposta.com/libro-de-reclamaciones"
}
```

## 5. Sitemap

`/sitemap.xml` includes
`<loc>https://www.pasalaposta.com/libro-de-reclamaciones</loc>` (`yearly`,
`0.3`) and does not include `/libro-de-reclamaciones/gracias`.
