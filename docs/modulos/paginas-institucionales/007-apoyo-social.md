---
id: 007-apoyo-social
title: 007 · Apoyo social
sidebar_label: 007 · Apoyo social
description: Página de contenido de la labor social de Pasa La Posta, con grilla de iniciativas (videos y artículos) y detalle en modal.
---

# 007 · Apoyo social

> **Estado:** Implementado · **Rutas:** `/apoyo-social` · **Carpeta de código:** `features/social-support`

## Resumen

La página **Apoyo social** muestra la labor social de Pasa La Posta. Está compuesta por un banner con el lema de la marca, un bloque con texto y foto, una grilla de iniciativas sociales (videos de YouTube y artículos) y el banner de comunidad de WhatsApp.

El problema que resuelve es migrar la página Angular `front/social-support` a Next.js con paridad visual y funcional frente a producción (`https://www.pasalaposta.com/apoyo-social`). Los visitantes, con o sin sesión, son el público objetivo. El objetivo técnico es que el contenido llegue en el HTML inicial, que el navegador nunca llame a `api.pasalaposta.com` y que la página declare sus propios metadatos y datos estructurados, corrigiendo lo que producción copia del home.

El contenido proviene de `GET /social-support/1/`, que el servidor consulta con revalidación de 1 hora y una etiqueta de caché para poder invalidarla al reintentar.

## Historias de usuario y requisitos clave

- **US1 (P1) — Conocer el compromiso social de la marca:** el visitante ve el banner con el lema, el bloque "Apoyo social" (título, texto y foto en escritorio) y el banner de comunidad. Si el backend falla, ve un error con botón "Reintentar".
- **US2 (P2) — Explorar las iniciativas sociales:** la grilla reúne `slider1` y `slider2` y las ordena de la más reciente a la más antigua. Cada tarjeta muestra miniatura, tipo (video o artículo), título, fecha y un ícono de reproducción o expansión.
- **US3 (P2) — Ver el detalle de una iniciativa:** al activar una tarjeta se abre un modal con el título, el video (solo si es video) y la descripción. Se cierra con el botón, con Escape o pulsando fuera.
- **US4 (P3) — Encontrar la página desde buscadores y redes:** título, descripción, canónica y Open Graph propios; datos estructurados de página web y entrada en el sitemap.

Requisitos funcionales principales (condensados de `spec.md`):

| Requisito | Resumen |
| --- | --- |
| FR-001 | Ruta pública `/apoyo-social`, sin sesión. |
| FR-002 | El contenido se obtiene desde el servidor. El navegador no llama a la API. |
| FR-003 | Banner de escritorio desde 992px y mobile por debajo, descargando solo la imagen del viewport activo. |
| FR-004 | El lema es el único `h1` de la página: visible sobre el banner desde 992px y oculto a la vista por debajo. |
| FR-005 | Bloque "Apoyo social" con título, texto con formato y foto a la derecha desde 992px. |
| FR-006 | Sección "Nuestra labor social en Pasa La Posta" con bajada fija y grilla. Si no hay iniciativas, la sección no se muestra. |
| FR-007 / FR-008 | Tarjetas operables con mouse y teclado; modal accesible con foco atrapado y devolución del foco. |
| FR-009 | Banner de comunidad antes del footer, en todos los estados. |
| FR-010 | El HTML del backend se limpia antes de mostrarse. |
| FR-011 | Estado de error explícito con reintento. |
| FR-012 / FR-013 | Metadatos propios y datos estructurados `WebPage`. |
| FR-015 | `/quienes-somos` y `/como-participar` no cambian al compartir piezas. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| La llamada al backend se hace solo en el servidor (`fetchSocialSupportContent`). | Producción bloquea las llamadas del navegador por CORS. | `spec.md` (Clarifications), `contracts/social-support-api.md`, `features/social-support/client.ts` |
| Las iniciativas se unen (`slider1` + `slider2`) y se ordenan por la parte `YYYY-MM-DD` de `published`. Los empates conservan el orden del backend y las fechas inválidas van al final. | Paridad con el orden de Angular sin usar `new Date()`. | Research R3, `features/social-support/lib/sort-items.ts` |
| La grilla usa un CSS grid `auto-fill` con columnas mínimas de 310px. | Replica la grilla de producción. | `features/social-support/components/support-items-grid.tsx` |
| El modal usa `Dialog` de shadcn sobre `@base-ui/react`, con `DialogContent` y el contenido montado solo mientras hay un ítem seleccionado. | Foco atrapado, Escape y devolución del foco sin dependencias nuevas. Al cerrar se desmonta el iframe y se detiene el video. | Research R9, `features/social-support/components/support-item-dialog.tsx`, `components/ui/dialog.tsx` |
| Las descripciones se sanean con un perfil propio de artículos (`sanitizeArticleHtml`). El perfil base no cambia. | Seguridad (SC-006) sin afectar a otras páginas. | Research R7, `core/sanitize-rich-text.ts` |
| No hay `loading.tsx` ni esqueleto a nivel de ruta. | Un límite de Suspense dejaba el contenido fuera del HTML inicial. | Comentario en `app/(public)/apoyo-social/page.tsx` |
| El reintento usa una Server Action que llama a `updateTag`. | La ruta es estática y un `router.refresh()` devolvería el mismo error desde la caché. | Research R2, `features/social-support/actions.ts` |
| Metadatos y JSON-LD propios, con `WebPage` publicado por Pasa la Posta. | Producción apunta la canónica al home y declara una "organización" con el nombre de la página. | `spec.md` (Clarifications), `app/(public)/apoyo-social/page.tsx`, `features/social-support/json-ld.ts` |
| `MediaCard` se promovió a `shared/` porque la usan esta página y "Quizás te interese" (004). | Principio II: lo compartido por dos features va a `shared/`. | `plan.md` (R4), `shared/components/media-card.tsx` |
| Rediseño visual de tarjetas, modal y bloque "Apoyo social" (2026-11-27). | Pedido del owner; se documenta en el historial. | Historial de cambios de `spec.md` |

## Arquitectura del módulo

Archivos reales de la feature y de las piezas que usa:

- `app/(public)/apoyo-social/page.tsx`: Server Component de la ruta. Define metadatos, JSON-LD, obtiene el estado y compone las secciones.
- `app/(public)/apoyo-social/__tests__/`: pruebas de la página y de los metadatos.
- `features/social-support/index.ts`: API pública de la feature.
- `features/social-support/client.ts`: `fetchSocialSupportContent` y el mapeo del payload crudo a `SocialSupportContent`.
- `features/social-support/actions.ts`: Server Action `retrySocialSupportContent` (`"use server"`).
- `features/social-support/constants.ts`: etiqueta de caché, revalidación, textos fijos e imagen genérica.
- `features/social-support/types.ts`: tipos `SocialSupportContent`, `SupportItem` y `SupportItemKind`.
- `features/social-support/lib/sort-items.ts`: `sortByPublishedDesc`.
- `features/social-support/json-ld.ts`: `buildSocialSupportJsonLd`.
- `features/social-support/components/support-intro.tsx`: bloque "Apoyo social".
- `features/social-support/components/support-items.tsx`: Server Component de la sección (encabezado fijo y grilla; no renderiza nada sin ítems).
- `features/social-support/components/support-items-header.tsx`: encabezado fijo de la sección.
- `features/social-support/components/support-items-grid.tsx`: Client Component con la grilla y el estado del ítem seleccionado.
- `features/social-support/components/support-item-dialog.tsx`: Client Component con el modal de detalle.
- `features/social-support/components/social-support-error.tsx`: mensaje de error con botón de reintento.
- `shared/components/media-card.tsx`: tarjeta compartida (`kind` video o artículo).
- `shared/components/page-banner.tsx`: banner con la prop opcional `heading` para el lema.
- `shared/components/youtube-embed.tsx`: incrustado de YouTube sin reproducción automática.
- `shared/components/banner-cta.tsx`: banner de comunidad de WhatsApp (variante `community`).
- `shared/components/retry-button.tsx`: botón de reintento compartido.
- `core/sanitize-rich-text.ts`: `sanitizeRichText` y `sanitizeArticleHtml`.
- `core/format-publication-date.ts`: formato `dd/MM/aaaa` de la fecha.
- `core/youtube.ts`: `extractYoutubeId`.
- `core/http-client.ts`: cliente HTTP del servidor.

```mermaid
flowchart LR
  N["Navegador"] -->|GET /apoyo-social| P["app/(public)/apoyo-social/page.tsx"]
  P --> F["features/social-support/client.ts"]
  F --> H["core/http-client.ts"]
  H --> A["API social-support/1"]
  P --> J["features/social-support/json-ld.ts"]
  P --> I["features/social-support/components/support-intro.tsx"]
  P --> S["features/social-support/components/support-items.tsx"]
  S --> G["features/social-support/components/support-items-grid.tsx cliente"]
  G --> MC["shared/components/media-card.tsx"]
  G --> D["features/social-support/components/support-item-dialog.tsx cliente"]
  D --> YE["shared/components/youtube-embed.tsx"]
  P --> E["features/social-support/components/social-support-error.tsx"]
  E --> RB["shared/components/retry-button.tsx cliente"]
  RB --> AC["features/social-support/actions.ts"]
  P --> BC["shared/components/banner-cta.tsx"]
```

## Flujos principales

### Carga de la página

El servidor obtiene el contenido, lo mapea y renderiza el HTML completo. Las descripciones y los títulos llegan en la respuesta inicial.

```mermaid
sequenceDiagram
  participant B as Navegador
  participant P as page.tsx
  participant C as client.ts
  participant API as API social-support
  B->>P: GET /apoyo-social
  P->>C: fetchSocialSupportContent
  C->>API: GET /social-support/1/
  API-->>C: 200 JSON
  C->>C: mapea banner, texto, foto e iniciativas
  C->>C: sortByPublishedDesc sobre slider1 y slider2
  C-->>P: success, empty o error
  P-->>B: HTML con lema, bloque, 24 tarjetas y banner
```

Si la respuesta no es un objeto, o si la llamada falla, `fetchSocialSupportContent` devuelve `error` y nunca lanza excepciones. Si no hay contenido útil, devuelve `empty`.

### Apertura del detalle de una iniciativa

La selección vive en `SupportItemsGrid`. El modal solo existe mientras hay un ítem seleccionado, así que cerrarlo desmonta el iframe del video.

```mermaid
sequenceDiagram
  participant U as Visitante
  participant G as SupportItemsGrid
  participant D as SupportItemDialog
  participant Y as YoutubeEmbed
  U->>G: activa una tarjeta con mouse o teclado
  G->>D: item seleccionado
  alt el ítem es video
    D->>Y: videoId con loading eager
    Y-->>U: reproductor sin reproducción automática
  else el ítem es artículo
    D-->>U: solo título y descripción
  end
  U->>D: cierra con botón, Escape o clic fuera
  D->>G: onClose
  G->>G: selected pasa a null y el video se desmonta
```

### Error del backend y reintento

El reintento no llama a la API desde el navegador. La Server Action expira la etiqueta de caché y luego el cliente refresca la ruta.

```mermaid
sequenceDiagram
  participant U as Visitante
  participant E as SocialSupportError
  participant R as RetryButton
  participant A as retrySocialSupportContent
  participant P as page.tsx
  U->>E: ve el mensaje de error
  U->>R: pulsa Reintentar
  R->>A: Server Action
  A->>A: updateTag social-support-content
  R->>P: router.refresh
  P->>P: nueva llamada al servidor
  P-->>U: contenido o nuevo error
```

## Modelo de datos y contratos

### Endpoint consumido

`GET {NEXT_PUBLIC_API_URL}/social-support/1/`, llamado desde el servidor. No requiere autenticación. Caché: `revalidate` de 3600 segundos con la etiqueta `social-support-content`.

Campos usados del cuerpo `200`:

| Campo | Uso en la página |
| --- | --- |
| `banner_image` / `banner_image_mobile` | Banner de escritorio y mobile. Si falta uno, se usa el otro. |
| `banner_title` / `banner_sub_title` | Lema del `h1`, en dos líneas. |
| `post_title` | Título del bloque "Apoyo social". |
| `post_description` | Texto del bloque, saneado. |
| `post_photo` | Foto del bloque (desde 992px). |
| `slider1` / `slider2` | Iniciativas. Si no es un arreglo, se trata como vacío. |

Campos ignorados a propósito: `page_title`, `register`, `slider*[].photo` y `slider*[].created_at`, porque producción no los muestra.

Fallos del contrato:

| Caso | Resultado |
| --- | --- |
| Respuesta no 2xx, error de red o tiempo agotado | `{ status: "error" }` |
| JSON que no es un objeto | `{ status: "error" }` |
| `slider1` o `slider2` que no son arreglos | Se tratan como `[]` sin invalidar la página |

### Tipos internos

```mermaid
classDiagram
  class SocialSupportContent {
    bannerDesktop
    bannerMobile
    headingPrimary
    headingSecondary
    title
    descriptionHtml
    photo
  }
  class SupportItem {
    id
    title
    imageSrc
    publishedAt
    kind
    videoId
    descriptionHtml
  }
  SocialSupportContent "1" --> "*" SupportItem : items
```

- `SupportItem.id` tiene la forma `{lista}-{indice}` (por ejemplo `slider2-0`) y sirve como clave de React.
- `kind` es `video` solo cuando `video_url` contiene un ID válido de YouTube. En otro caso es `article`.
- `publishedAt` tiene formato `dd/MM/yyyy` o es `null` si la fecha no es válida.

## Estados

La página recibe un `SectionState` del servidor. El modal tiene su propio estado de apertura.

```mermaid
stateDiagram-v2
  [*] --> Cargando
  Cargando --> Exito: contenido con datos
  Cargando --> Vacio: sin datos utiles
  Cargando --> Error: fallo de red o forma invalida
  Error --> Cargando: Reintentar y updateTag
  Exito --> [*]
  Vacio --> [*]
```

```mermaid
stateDiagram-v2
  [*] --> Cerrado
  Cerrado --> Abierto: activa una tarjeta
  Abierto --> Cerrado: boton cerrar, Escape o clic fuera
  Abierto --> Abierto: cambia el ítem seleccionado
```

Notas de estado:

- "Cargando" existe solo en el tipo `SectionState`. En la práctica, la respuesta llega ya renderizada desde el servidor, por lo que no se muestra un esqueleto.
- Con `status: empty` o `status: error`, la página no renderiza el banner de lema, el bloque "Apoyo social" ni la sección de iniciativas. Solo se muestra el banner de comunidad y, en error, el mensaje con reintento.
- La sección de iniciativas no renderiza nada si la lista está vacía (`SupportItems` devuelve `null`).

## Pruebas

- `features/social-support/__tests__/`: `actions.test.ts`, `json-ld.test.ts`, `sort-items.test.ts`, `support-intro.test.tsx`, `support-items.test.tsx`, `support-items-grid.test.tsx` y `support-item-dialog.test.tsx`.
- `app/(public)/apoyo-social/__tests__/`: `page.test.tsx` y `metadata.test.ts`.
- `shared/components/__tests__/media-card.test.tsx`: pruebas de la tarjeta compartida.
- `e2e/apoyo-social.spec.ts`: prueba de extremo a extremo de la página.

No se encontró un archivo de pruebas dedicado al mapeo de `client.ts` dentro de `features/social-support/__tests__/`. El mapeo se cubre de forma indirecta en las pruebas de la página y de la grilla.

## Historial de cambios

Entradas tomadas de la sección "Change log" de `spec.md`:

- **2026-11-27** (owner): la barra de acento animada compartida (`shared/lib/accent-bar.ts`) pasa a posición absoluta sobre el borde de la tarjeta, para que el hover no empuje el contenido.
- **2026-11-27** (owner): el modal de iniciativas se rediseña como una tarjeta de 720px con encabezado fijo (título, fecha, tipo y botón de cerrar) y cuerpo con desplazamiento. Por debajo de 768px es una hoja inferior.
- **2026-11-27** (owner): se elimina el botón "Escríbenos" del bloque "Apoyo social". El correo de contacto queda dentro del texto del CMS.
- **2026-11-27** (owner): se eliminan la pastilla "Labor social" y el ícono de correo del bloque "Apoyo social". La foto se muestra también por debajo de 992px.
- **2026-11-27** (owner): las pastillas de `MediaCard` dejan de tapar la miniatura y pasan a una fila debajo de la imagen.
- **2026-11-27** (owner): `MediaCard` adopta el estilo de las tarjetas de subastas y blog.
- **2026-11-25** (owner): refactor de la guía de Modern Web Guidance, sin cambio de comportamiento. El orden usa `toSorted()` en lugar de un ordenamiento in situ.

## Artefactos SpecKit

- [spec.md](/artefactos/007-apoyo-social/spec)
- [plan.md](/artefactos/007-apoyo-social/plan)
- [research.md](/artefactos/007-apoyo-social/research)
- [data-model.md](/artefactos/007-apoyo-social/data-model)
- [contracts/social-support-api.md](/artefactos/007-apoyo-social/contracts/social-support-api)
- [quickstart.md](/artefactos/007-apoyo-social/quickstart)
- [tasks.md](/artefactos/007-apoyo-social/tasks)
- [checklists/requirements.md](/artefactos/007-apoyo-social/checklists/requirements)
