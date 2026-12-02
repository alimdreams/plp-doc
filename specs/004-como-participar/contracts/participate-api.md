# Contract: How-to-take-part API

## `GET {NEXT_PUBLIC_API_URL}/how-to-take-part/1/`

- **Llamado desde**: el servidor (`features/participate/client.ts`). El
  navegador nunca lo llama (FR-002).
- **Producción**: `https://api.pasalaposta.com/api/how-to-take-part/1/`,
  verificado el 2026-09-23. Ojo: `/participate/1/` devuelve 404.
- **Autenticación**: ninguna.
- **Caché**: `revalidate: 3600`, con la tag `participate-content`.

### 200 — cuerpo (forma real observada)

```ts
interface RawParticipateResponse {
  page_title?: string | null;        // ignorado
  banner?: string | null;            // URL S3 (.webp)
  banner_mobile?: string | null;     // URL S3 (.webp)
  title?: string | null;             // ignorado ("VIDEOS TUTORIALES")
  sub_title?: string | null;         // ignorado
  post_title?: string | null;        // "¿Cómo participar de nuestras subastas?"
  post_sub_title?: string | null;    // "Participar de nuestras subastas es muy fácil..."
  post_description?: string | null;  // 3 <p>, cada uno con <a target="_blank">Ver video</a>
  post_video_url?: string | null;    // ID de YouTube suelto: "ou4sBf6CRJc"
  register?: unknown;                // ignorado
  slider?: {
    title?: string | null;
    description?: string | null;     // ignorado
    video_url?: string | null;       // "https://youtu.be/4iJS2Qe1P2A?si=..."
    created_at?: string | null;      // "2020-12-27T14:58:22.936000"
  }[];
}
```

Todos los campos se tratan como opcionales (Principio IV).

### Fallos

| Caso | Resultado |
|---|---|
| no-2xx, error de red o timeout | `{ status: "error" }` |
| JSON que no es objeto | `{ status: "error" }` |
| `slider` que no es array | Se trata como `[]`; no invalida la página |

## Contrato de UI: ruta `/como-participar`

| Salida | Requisito |
|---|---|
| `<title>` `Como participar \| Pasa La Posta` | FR-013 |
| `meta description` = descripción de la ruta en Angular | FR-013 |
| `link rel=canonical` = `${SITE_URL}/como-participar` | FR-013 |
| `og:url` = canónica, `og:type=website`, `og:locale=es_PE` | FR-013 |
| Un solo `<h1>` = `post_title` | FR-004 |
| `role="tablist"` con 3 `role="tab"` | FR-005 |
| El texto del primer paso está en el HTML inicial | Historia 4 |
| `<iframe src="https://www.youtube.com/embed/{videoId}">` | FR-006 |
| Entrada `/como-participar` en `sitemap.xml` | FR-013 |
| Sin `<script type="application/ld+json">` | Supuestos |
