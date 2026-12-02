# Contract: `/politica-de-privacidad` (HTML público)

La página no consume ninguna API (research R2). Su interfaz externa es el
HTML servido a navegadores y buscadores.

## 1. Ruta

- `GET /politica-de-privacidad` → 200, HTML prerenderizado (ruta estática
  `○`).
- No hace ningún pedido a `api.pasalaposta.com`, ni en el servidor ni en el
  navegador.

## 2. Estructura accesible (igual con y sin JavaScript)

```text
main
└── (PageContainer)
    ├── section[aria-labelledby=privacy-policy-title]            (LegalDocument)
    │   └── div (wrapper)
    │       ├── header
    │       │   └── h1#privacy-policy-title "Política de privacidad y tratamiento de datos personales"   (único h1)
    │       └── div[data-slot=legal-body]
    │           ├── p  "PASA LA POSTA (en adelante “PLP” o “Nosotros”) …"
    │           ├── h2 "1. INFORMACIÓN RECOPILADA"
    │           ├── p ×2
    │           ├── …                                            (15 h2, 28 p de secciones)
    │           ├── h2 "15. CONTACTO"
    │           └── p  "Si tiene preguntas sobre esta Política de Privacidad, … info@pasalaposta.com."
    └── BannerCta community (h3 "Únete a nuestra comunidad de WhatsApp!")
```

Orden de encabezados: h1 → h2 ×15 → h3. Sin enlaces en el cuerpo. Sin
`[aria-busy]` ni esqueleto.

Títulos de sección (en orden):

1. INFORMACIÓN RECOPILADA
2. INFORMACIÓN ADICIONAL RECOPILADA
3. AUTORIZACIÓN DE REGISTRO Y TRATAMIENTO DE DATOS PERSONALES
4. ALMACENAMIENTO Y TRANSFERENCIA DE INFORMACIÓN PERSONAL. CONSENTIMIENTO
5. CUSTODIA Y CONFIDENCIALIDAD DE LOS DATOS PERSONALES
6. ACCESO A LA INFORMACIÓN PERSONAL POR TERCEROS
7. POLÍTICA DE RENUNCIA
8. DERECHOS DE ACCESO, CANCELACIÓN, RECTIFICACIÓN Y OPOSICIÓN DE DATOS PERSONALES
9. USO DE LA PÁGINA
10. PROTECCIÓN DE CONTRASEÑAS Y ACCESO
11. VÍNCULOS EXTERNOS
12. INFORMACIÓN PÚBLICA
13. RESPONSABLE DE LA PROTECCIÓN DE SU INFORMACIÓN PERSONAL
14. MODIFICACIONES
15. CONTACTO

## 3. `<head>`

| Elemento | Valor |
|---|---|
| `<title>` | `Política de privacidad \| Pasa La Posta` |
| `meta[name=description]` | `Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.` |
| `link[rel=canonical]` | `https://www.pasalaposta.com/politica-de-privacidad` |
| `og:title` / `og:description` | iguales a título y descripción |
| `og:url` | la canónica |
| `og:site_name` / `og:locale` / `og:type` | `Pasa la Posta` / `es_PE` / `website` |

JSON-LD (un solo `script[type="application/ld+json"]` de la página):

```json
{
  "@context": "https://schema.org",
  "@type": "WebPage",
  "name": "Política de Privacidad",
  "url": "https://www.pasalaposta.com/politica-de-privacidad",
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
`<loc>https://www.pasalaposta.com/politica-de-privacidad</loc>` (`yearly`,
`0.3`).
