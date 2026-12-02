# Contract: About API

## `GET {NEXT_PUBLIC_API_URL}/about-us/1/`

- **Llamado desde**: el servidor (`features/about/client.ts`). El navegador
  nunca lo llama directamente (FR-002).
- **Producción**: `https://api.pasalaposta.com/api/about-us/1/`, verificado
  el 2026-09-23.
- **Autenticación**: ninguna.
- **Caché**: `revalidate: 3600`, con la tag `about-content`.

### 200 — cuerpo (forma real observada)

```ts
interface RawAboutResponse {
  page_title?: string | null;             // ignorado
  about_us_banner?: string | null;        // URL absoluta (S3 en prod)
  about_us_banner_mobile?: string | null; // URL absoluta (S3 en prod)
  about_us_title?: string | null;         // "¿Quiénes somos?"
  about_us_description?: string | null;   // HTML de editor (MsoNormal, style inline, <blockquote>)
  philosophy_photo?: string | null;       // URL absoluta
  philosophy_title?: string | null;       // "Nuestro Propósito"
  philosophy_description?: string | null; // HTML de editor
  icons?: { icon: string }[];             // ignorado
  register?: unknown;                     // ignorado
}
```

Todos los campos se tratan como opcionales: el mapper nunca asume que
existen (Principio IV).

### Fallos

| Caso | Resultado |
|---|---|
| no-2xx | `{ status: "error" }` |
| Error de red o timeout | `{ status: "error" }` |
| JSON inválido o que no es objeto | `{ status: "error" }` |

## Contrato de UI: ruta `/quienes-somos`

| Salida | Requisito |
|---|---|
| `<title>` `Quienes somos \| Pasa La Posta` | FR-010 |
| `meta description` = descripción de la ruta en Angular | FR-010 |
| `link rel=canonical` = `${SITE_URL}/quienes-somos` | FR-010 |
| `og:title`, `og:description`, `og:url`, `og:type=website`, `og:locale=es_PE` | FR-010 |
| Un solo `<h1>` = `about_us_title` | FR-004 |
| `<script type="application/ld+json">` de Organization | FR-011 |
| Entrada `/quienes-somos` en `sitemap.xml` | Principio IX |
