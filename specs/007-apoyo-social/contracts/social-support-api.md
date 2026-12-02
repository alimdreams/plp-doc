# Contract: Social-support API

## `GET {NEXT_PUBLIC_API_URL}/social-support/1/`

- **Llamado desde**: el servidor (`features/social-support/client.ts`). El
  navegador nunca lo llama (FR-002).
- **Producción**: `https://api.pasalaposta.com/api/social-support/1/`,
  verificado el 2026-09-24 (200, `allow: GET`, 43 KB, 24 iniciativas).
- **Autenticación**: ninguna.
- **Caché**: `revalidate: 3600`, con la tag `social-support-content`.

### 200 — cuerpo (forma real observada)

```ts
interface RawSocialSupportResponse {
  page_title?: string | null;          // ignorado ("Apoyo Social")
  banner_image?: string | null;        // URL S3, 1920x474 (desktop)
  banner_image_mobile?: string | null; // URL S3, 750x640 (mobile)
  banner_title?: string | null;        // "PASA LA POSTA"
  banner_sub_title?: string | null;    // "UNA MARCA CON PROPÓSITO"
  post_title?: string | null;          // "Apoyo social"
  post_description?: string | null;    // 1 <p> con 2 <span style="…">; termina en "info@pasalaposta.com"
  post_photo?: string | null;          // URL S3, 500x589
  register?: unknown;                  // ignorado
  slider1?: RawSupportItem[];          // 6 artículos (video_url "")
  slider2?: RawSupportItem[];          // 18 videos
}

interface RawSupportItem {
  title?: string | null;
  description?: string | null;  // HTML: p, span, div, br, img (emojis fbcdn), strong, a, h4
  video_url?: string | null;    // "", "https://youtu.be/ID?si=…", "watch?v=ID&t=12s", "youtube.com/shorts/ID?si=…"
  image?: string | null;        // miniatura; null en 1 ítem
  photo?: string | null;        // ignorado (Angular nunca lo muestra)
  published?: string | null;    // "2026-08-24"
  created_at?: string | null;   // ignorado
}
```

Todos los campos se tratan como opcionales (Principio IV).

### Fixture de tests

Los tests del cliente usan un extracto real del payload del 2026-09-24:
- los 2 ítems de `slider2` del 2026-08-24 (empate);
- "Somos una empresa con propósito" (`image: null`, URL `shorts/`);
- los ítems de 2019-11-02 de `slider1` (2) y `slider2` (1), para el empate
  entre listas;
- un artículo con `div`/`img`/`a` en la descripción.

### Fallos

| Caso | Resultado |
|---|---|
| no-2xx, error de red o timeout | `{ status: "error" }` |
| JSON que no es objeto | `{ status: "error" }` |
| `slider1`/`slider2` que no es array | Se trata como `[]`; no invalida la página |

## Contrato de UI: ruta `/apoyo-social`

| Salida | Requisito |
|---|---|
| `<title>` `Apoyo Social \| Pasa La Posta` | FR-012 |
| `meta description` = descripción de la ruta en Angular | FR-012 |
| `link rel=canonical` = `${SITE_URL}/apoyo-social` (no el home) | FR-012 |
| `og:title` = título, `og:url` = canónica, `og:type=website`, `og:locale=es_PE` | FR-012 |
| `<script type="application/ld+json">` con `@type` `WebPage` y `publisher` Organization "Pasa la Posta" | FR-013 |
| Un solo `<h1>` con "PASA LA POSTA" y "UNA MARCA CON PROPÓSITO" | FR-004 |
| `h2` "Apoyo social" y el texto de `post_description` en el HTML inicial | FR-005, Historia 4 |
| `h2` "Nuestra labor social en Pasa La Posta" y 24 `h3` (títulos) en el HTML inicial | FR-006, Historia 4 |
| Sin `<iframe>` hasta abrir el modal de un video | FR-008 |
| Entrada `/apoyo-social` en `sitemap.xml` | FR-012 |
