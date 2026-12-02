---
id: 004-como-participar
title: 004 · Cómo participar
sidebar_label: 004 · Cómo participar
description: Página `/como-participar` con los tres pasos para participar en subastas, un video principal, videos relacionados en un carrusel y un modal de reproducción.
---

# 004 · Cómo participar

> **Estado:** Implementado · **Rutas:** `/como-participar` · **Carpeta de código:** `features/participate` (ruta en `app/(public)/como-participar/page.tsx`)

## Resumen

La página "Cómo participar" explica al visitante, en tres pasos, cómo participar en las subastas de Pasa la Posta. Además ofrece un video principal, un banner que lleva a las preguntas frecuentes y un carrusel de videos relacionados que abren en un modal.

El contenido proviene del recurso `how-to-take-part` del backend (`GET /how-to-take-part/1/`) y se obtiene en servidor. Los pasos se generan a partir de los párrafos del texto del backend, y los tabs que los muestran son un Client Component que cambia de paso sin pedir datos al servidor.

La especificación pedía esqueletos de carga. El cambio 043 elimina `loading.tsx`, de modo que el texto del primer paso está en el HTML inicial.

## Historias de usuario y requisitos clave

- **US1 (P1) — Aprender los tres pasos:** el visitante cambia entre "1er. paso", "2do. paso" y "3er. paso" y lee cada explicación.
- **US2 (P2) — Ver videos relacionados:** el visitante navega un carrusel de tarjetas y abre un video en un modal.
- **US3 (P3) — Ir a preguntas frecuentes o a la comunidad:** el banner de FAQ y el de comunidad de WhatsApp llevan a esos destinos.
- **US4 (P3) — Encontrar la página desde buscadores y redes:** metadatos, canónica, Open Graph y entrada en el sitemap.

Requisitos funcionales clave (condensados de `spec.md`):

| ID | Requisito |
| --- | --- |
| FR-001 y FR-002 | Página pública; contenido obtenido en servidor. |
| FR-003 | Banner de escritorio desde 992 px y mobile por debajo. Solo se descarga la imagen activa. |
| FR-004 | `post_title` es el único `<h1>`, seguido de `post_sub_title`. |
| FR-005 | Tres pestañas con etiquetas fijas, primera activa al cargar, operables con teclado. |
| FR-006 | Video principal de YouTube sin reproducción automática. |
| FR-007 | Banner "Respondemos tus dudas" con enlace a `/preguntas-frecuentes`. |
| FR-008 y FR-009 | Carrusel "Quizás te interese" y modal accesible que se cierra con Escape, con el botón o al hacer clic afuera. |
| FR-010 | Banner de comunidad de WhatsApp antes del footer. |
| FR-011 | El HTML del backend se limpia y conserva los enlaces `target="_blank"`. |
| FR-012 | Error explícito con reintento, sin afectar banners fijos ni metadatos. |
| FR-013 | Título, descripción, canónica, Open Graph y entrada en el sitemap. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Fetch en servidor con `revalidate: 3600` y etiqueta `participate-content`. | Mismo patrón que `003-quienes-somos`. | `research.md` R2, `features/participate/constants.ts` |
| Reintento con `retryParticipateContent()` que invalida la etiqueta. | La ruta se prerenderiza; `router.refresh()` solo devolvería el error guardado. | `research.md` R2 y R3, `features/participate/actions.ts` |
| Los pasos se dividen con `splitSteps(html)` en el servidor. | El texto del primer paso ya viene en el HTML inicial. Se toman como máximo tres párrafos no vacíos. | `research.md` R5, `features/participate/lib/split-steps.ts` |
| Las pestañas son un Client Component sobre base-ui Tabs. | Roles ARIA, navegación con flechas y cambio de paso sin peticiones de red. | `research.md` R6, `features/participate/components/step-tabs.tsx` |
| Cada paso se dibuja también de forma invisible en la misma celda de la rejilla. | Evita saltos de altura al cambiar de paso (cambio del 2026-11-27). | `features/participate/components/step-tabs.tsx` |
| Los IDs de YouTube se extraen con `extractYoutubeId`. | Acepta URL completa o ID suelto y descarta los valores no válidos. | `research.md` R7, `core/youtube.ts` |
| El video se incrusta con un `<iframe>` de embed estándar, sin script global. | Funciona como Server Component y basta para la paridad visual. | `research.md` R7, `shared/components/youtube-embed.tsx` |
| El modal se desmonta al cerrar. | El iframe desaparece y el video se detiene (SC-004). | `research.md` R8, `features/participate/components/video-dialog.tsx` |
| El carrusel usa Swiper con cuatro breakpoints. | Equivalente directo del carrusel de Angular. | `research.md` R9, `features/participate/components/video-carousel.tsx` |
| Los videos sin ID de YouTube válido o sin título se descartan. | Evita tarjetas rotas. Si no queda ninguno, la sección no se muestra. | `research.md` R9, `mapRelatedVideos` en `features/participate/client.ts` |

## Arquitectura del módulo

Archivos reales:

- `app/(public)/como-participar/page.tsx`: Server Component. Define `metadata`, llama a `fetchParticipateContent` y compone `PageBanner`, `ParticipateSteps`, `ParticipateError`, `BannerCta` (variantes `secondary` y `community`) y `RelatedVideos`.
- `features/participate/index.ts`: punto de entrada público.
- `features/participate/client.ts`: `fetchParticipateContent()` y el mapeo del contrato.
- `features/participate/actions.ts`: Server Action `retryParticipateContent()`.
- `features/participate/types.ts`: `Step`, `ParticipateContent` y `RelatedVideo`.
- `features/participate/constants.ts`: `PARTICIPATE_CONTENT_TAG`, `PARTICIPATE_REVALIDATE_SECONDS` (3600), `STEP_LABELS` y `VIDEO_THUMBNAILS`.
- `features/participate/lib/split-steps.ts`: `splitSteps(html)`.
- `features/participate/components/participate-steps.tsx`: título, subtítulo, video principal y pasos.
- `features/participate/components/step-tabs.tsx`: `StepTabs` (cliente) y `StepCard`.
- `features/participate/components/video-carousel.tsx`: `VideoCarousel` (cliente, Swiper).
- `features/participate/components/video-dialog.tsx`: `VideoDialog` (cliente, modal con el embed).
- `features/participate/components/related-videos.tsx`: sección "Quizás te interese".
- `features/participate/components/participate-error.tsx`: estado de error con reintento.
- `components/ui/dialog.tsx`: primitivo de diálogo compartido.
- `shared/components/media-card.tsx`: tarjeta de video compartida.
- `shared/components/youtube-embed.tsx`: iframe de YouTube.
- `core/youtube.ts`: `extractYoutubeId`.
- `core/format-publication-date.ts`: formato de fecha de publicación.

```mermaid
flowchart TD
  Page["app/(public)/como-participar/page.tsx"]
  Client["features/participate/client.ts"]
  Split["lib/split-steps.ts"]
  Steps["components/participate-steps.tsx"]
  Tabs["components/step-tabs.tsx"]
  Related["components/related-videos.tsx"]
  Carousel["components/video-carousel.tsx"]
  Dialog["components/video-dialog.tsx"]
  Card["shared/components/media-card.tsx"]
  Embed["shared/components/youtube-embed.tsx"]
  Err["components/participate-error.tsx"]
  Action["actions.ts retryParticipateContent"]
  Http["core/http-client.ts"]
  Api["API GET /how-to-take-part/1/"]

  Page --> Client
  Page --> Steps
  Page --> Related
  Page --> Err
  Client --> Split
  Client --> Http
  Http --> Api
  Steps --> Tabs
  Steps --> Embed
  Related --> Carousel
  Carousel --> Card
  Carousel --> Dialog
  Dialog --> Embed
  Err --> Action
```

## Flujos principales

### Carga de la página

```mermaid
sequenceDiagram
  participant V as Visitante
  participant P as ParticipatePage servidor
  participant F as fetchParticipateContent
  participant H as httpClient
  participant API as API externa
  V->>P: GET /como-participar
  P->>F: fetchParticipateContent()
  F->>H: get /how-to-take-part/1/ con revalidate 3600
  H->>API: GET /how-to-take-part/1/
  API-->>H: banner, post_title, post_description, post_video_url, slider
  H-->>F: Respuesta
  F->>F: splitSteps y extractYoutubeId
  F->>F: mapRelatedVideos descarta videos inválidos
  F-->>P: SectionState de ParticipateContent
  P-->>V: HTML con banner, pasos, FAQ, videos y comunidad
```

### Cambio de paso

```mermaid
sequenceDiagram
  participant V as Visitante
  participant T as StepTabs cliente
  participant S as Estado local
  V->>T: Pasa el mouse o pulsa el tab 2do. paso
  T->>S: setValue(1)
  S-->>T: Pinta el indicador en 2do. paso
  T-->>V: Muestra la tarjeta del paso sin pedir datos al servidor
```

### Abrir un video relacionado

```mermaid
sequenceDiagram
  participant V as Visitante
  participant C as VideoCarousel
  participant D as VideoDialog
  participant E as YoutubeEmbed
  V->>C: Pulsa una tarjeta
  C->>D: Abre el modal con título y videoId
  D->>E: Renderiza el iframe de YouTube
  E-->>V: Reproductor dentro del modal
  V->>D: Escape, botón cerrar o clic afuera
  D->>D: Desmonta el contenido
  D-->>V: Foco vuelve a la tarjeta y el video se detiene
```

## Modelo de datos y contratos

Endpoint consumido (`contracts/participate-api.md`):

| Método y ruta | Llamado desde | Caché | Respuesta relevante |
| --- | --- | --- | --- |
| `GET {NEXT_PUBLIC_API_URL}/how-to-take-part/1/` | Servidor. | `revalidate: 3600`, etiqueta `participate-content`. | `banner`, `banner_mobile`, `post_title`, `post_sub_title`, `post_description`, `post_video_url`, `slider[]`. |

Notas del contrato:

- `/participate/1/` devuelve 404 en producción. El contrato usa `how-to-take-part/1`.
- `post_video_url` llega como ID suelto de YouTube. Los `slider[].video_url` llegan como URL completa.
- `slider` que no es un arreglo se trata como `[]` y no invalida la página.

Errores: no-2xx, red, timeout o JSON que no es objeto. Se convierten en `{ status: "error" }`.

Estados de datos (`SectionState<ParticipateContent>`): `success` si hay título, subtítulo, pasos, video o videos relacionados; `empty` si no hay ninguno; `error` en los casos anteriores.

```mermaid
classDiagram
  class ParticipateContent {
    bannerDesktop string
    bannerMobile string
    title string
    subtitle string
    steps Step[]
    videoId string
    relatedVideos RelatedVideo[]
  }
  class Step {
    label string
    html string
  }
  class RelatedVideo {
    title string
    videoId string
    publishedAt string
  }
  ParticipateContent --> Step
  ParticipateContent --> RelatedVideo
```

Las etiquetas de los pasos son fijas (`STEP_LABELS`: "1er. paso", "2do. paso", "3er. paso"). El backend no las envía.

## Estados

Estados de la página (la respuesta del servidor):

```mermaid
stateDiagram-v2
  [*] --> Renderizando
  Renderizando --> Contenido: success
  Renderizando --> Vacio: empty
  Renderizando --> Error: error
  Error --> Renderizando: reintento con updateTag
  Contenido --> [*]
  Vacio --> [*]
```

Estados del modal de video:

```mermaid
stateDiagram-v2
  [*] --> Cerrado
  Cerrado --> Abierto: clic en tarjeta
  Abierto --> Cerrado: Escape, cerrar o clic afuera
  Cerrado --> [*]
```

## Pruebas

- `app/(public)/como-participar/__tests__/metadata.test.ts` y `no-loading.test.ts`: metadatos y ausencia de `loading.tsx`.
- `features/participate/__tests__/split-steps.test.ts`: división de pasos.
- `features/participate/__tests__/actions.test.ts`: Server Action de reintento.
- `features/participate/__tests__/participate-steps.test.tsx` y `step-tabs.test.tsx`: pasos y pestañas.
- `features/participate/__tests__/related-videos.test.tsx`: carrusel.
- `features/participate/__tests__/video-dialog.test.tsx`: modal.
- `e2e/como-participar.spec.ts`: prueba E2E de la página.

## Historial de cambios

- **2026-09-23:** especificación, plan, investigación, modelo de datos y contrato.
- **2026-11-25 (043):** se elimina `loading.tsx`. El contenido llega en el HTML inicial.
- **2026-11-27 (owner):** la sección de pasos se rediseña como segmento con pastilla deslizante. El cambio de paso deja de parpadear. Las tarjetas de video `MediaCard` adoptan la tarjeta de blog y de subastas, y la pastilla de categoría se separa de la miniatura.

## Artefactos SpecKit

- [spec.md](/artefactos/004-como-participar/spec)
- [plan.md](/artefactos/004-como-participar/plan)
- [research.md](/artefactos/004-como-participar/research)
- [data-model.md](/artefactos/004-como-participar/data-model)
- [contracts/participate-api.md](/artefactos/004-como-participar/contracts/participate-api)
- [quickstart.md](/artefactos/004-como-participar/quickstart)
- [tasks.md](/artefactos/004-como-participar/tasks)
- [checklists/requirements.md](/artefactos/004-como-participar/checklists/requirements)

## Dudas abiertas

- La especificación (FR-005) pide etiquetas fijas, y el código las toma de `STEP_LABELS`. Coincide, pero la tarjeta de paso muestra además "Paso N de M" con el mismo número de paso.
- La especificación (FR-012) pide esqueletos. El cambio 043 los retira. Esta página sigue el estado actual.
- `e2e/como-participar.spec.ts` existe; no se verificó su cobertura frente a los escenarios de la especificación.
- El carrusel de la especificación pide la paginación de la Historia 2; no se verificó en esta documentación que las cuatro configuraciones de breakpoint coincidan con producción (SC-002).
