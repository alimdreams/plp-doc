---
id: 003-quienes-somos
title: 003 · Quiénes somos
sidebar_label: 003 · Quiénes somos
description: Página institucional `/quienes-somos` con banner, bloque de presentación, filosofía, banner de la comunidad de WhatsApp y datos estructurados de la organización.
---

# 003 · Quiénes somos

> **Estado:** Implementado · **Rutas:** `/quienes-somos` · **Carpeta de código:** `features/about` (ruta en `app/(public)/quienes-somos/page.tsx`)

## Resumen

La página "Quiénes somos" presenta la empresa a visitantes que llegan desde buscadores, redes sociales o el menú del sitio. Su contenido es editable desde el panel administrativo del backend, por eso el frontend lo obtiene en servidor (`GET /about-us/1/`) y no lo tiene fijo en el código.

El contenido se renderiza en el servidor, dentro del layout compartido (`002-layout-compartido`). Como cambio posterior, la ruta ya no tiene `loading.tsx`, de modo que el texto está en el HTML inicial y es visible sin JavaScript. El navegador nunca llama directamente a la API de producción: toda la comunicación pasa por el servidor, lo que evita el bloqueo de CORS.

La página también declara título, descripción, canónica y Open Graph, y añade un bloque JSON-LD de tipo `Organization`, para cubrir los requisitos de SEO.

## Historias de usuario y requisitos clave

- **US1 (P1) — Conocer a la empresa:** el visitante ve el banner, el bloque "Quiénes somos" y la sección de filosofía.
- **US2 (P2) — Unirse a la comunidad de WhatsApp:** un banner de comunidad aparece después de la filosofía y antes del footer.
- **US3 (P3) — Encontrar la página desde buscadores y redes:** la página declara metadatos y datos estructurados completos.

Requisitos funcionales clave (condensados de `spec.md`):

| ID | Requisito |
| --- | --- |
| FR-001 | Página pública en `/quienes-somos`, sin sesión. |
| FR-002 | Contenido obtenido en servidor. Ninguna llamada del navegador va directo a `api.pasalaposta.com`. |
| FR-003 | Banner con imagen de escritorio o mobile según el viewport, con esquinas de 24 px en escritorio y 16 px en mobile. |
| FR-004 | `about_us_title` es el único `<h1>`; `about_us_description` se renderiza como texto con formato. |
| FR-005 | En escritorio, tarjeta de fondo neutro con imagen a la izquierda y texto a la derecha; en mobile, texto arriba e imagen abajo. |
| FR-006 | Sección de filosofía con título (`<h2>`), descripción con formato e imagen. |
| FR-007 | Banner de comunidad de WhatsApp después de la filosofía. |
| FR-008 | El HTML del backend se sanea antes de renderizarse. |
| FR-009 | Estado de error con reintento que invalida la caché del servidor. |
| FR-010 y FR-011 | Metadatos y datos estructurados `Organization`, solo en esta ruta. |
| FR-012 y FR-013 | Render dentro del layout compartido y medidas visuales alineadas con producción. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Fetch en Server Component con `revalidate: 3600` y la etiqueta `about-content`. | El contenido es semi-estático y cambia desde el panel; una hora basta. Sigue el mismo patrón que `features/home`. | `research.md` R2, `features/about/constants.ts` |
| No usar `"use cache"`. | Requiere habilitar `cacheComponents` en todo el proyecto. | `research.md` R2 |
| El reintento usa la Server Action `retryAboutContent`, que llama a `updateTag`. | La página es estática y `router.refresh()` devolvería el mismo render de error hasta una hora. | `research.md` R3, `features/about/actions.ts` |
| Se elimina `loading.tsx` y el esqueleto. | Cambio 043: el texto debe estar en el HTML inicial, visible sin JavaScript. | `spec.md`, cambio 2026-11-25 |
| El saneado del HTML se hace con `sanitizeRichText` en servidor. | Protege contra la ejecución de código del backend (SC-006). | `research.md` R4, `core/sanitize-rich-text.ts` |
| Banner de escritorio y mobile con `PageBanner`; si falta uno, se usa el otro. | Evita un banner vacío cuando solo hay una imagen. | `research.md` R5, `data-model.md` |
| Banner de WhatsApp como constante, con `BannerCta variant="community"`. | Contenido fijo, visible incluso en error o vacío. | `research.md` R6, `shared/components/banner-cta.tsx` |
| JSON-LD `Organization` solo en esta ruta. | Se renderiza en la página, no en el layout, para que no aparezca en otras rutas (FR-011). | `research.md` R7, `features/about/json-ld.ts` |
| `SITE_URL` controla la canónica y los metadatos. | Evita URLs vacías si la variable de entorno no existe. | `research.md` R8 |
| `SectionState<AboutContent>` modela el estado de la sección. | Principio IV de la constitución. | `research.md` R9, `core/section-state.ts` |

## Arquitectura del módulo

Archivos reales:

- `app/(public)/quienes-somos/page.tsx`: Server Component. Define `metadata`, llama a `fetchAboutContent`, renderiza el JSON-LD y compone `PageBanner`, `AboutIntro`, `AboutPhilosophy`, `AboutError` y `BannerCta`.
- `features/about/index.ts`: punto de entrada público del módulo.
- `features/about/client.ts`: `fetchAboutContent()` llama a `httpClient.get("/about-us/1/")` y mapea la respuesta con `mapAboutContent` y `mapPhilosophy`.
- `features/about/actions.ts`: Server Action `retryAboutContent()`.
- `features/about/types.ts`: tipos `AboutContent` y `AboutPhilosophy`.
- `features/about/constants.ts`: `ABOUT_CONTENT_TAG`, `ABOUT_REVALIDATE_SECONDS` (3600) y `ABOUT_INTRO_IMAGE` (`/images/about/about.jpg`).
- `features/about/json-ld.ts`: `buildOrganizationJsonLd()`.
- `features/about/components/about-intro.tsx`: bloque "Quiénes somos".
- `features/about/components/about-philosophy.tsx`: sección de filosofía.
- `features/about/components/about-error.tsx`: estado de error con botón de reintento.
- `shared/components/page-banner.tsx`: banner responsive.
- `shared/components/banner-cta.tsx` y `banner-cta.constants.ts`: banner de comunidad.
- `shared/components/page-container.tsx`: contenedor de página.
- `shared/components/revalidate-on-visible.tsx`: revalidación al volver a la pestaña.
- `core/http-client.ts`, `core/sanitize-rich-text.ts`, `core/section-state.ts`, `core/json-ld.ts`: utilidades compartidas.

```mermaid
flowchart LR
  Page["app/(public)/quienes-somos/page.tsx"]
  Client["features/about/client.ts fetchAboutContent"]
  Json["features/about/json-ld.ts"]
  Intro["components/about-intro.tsx"]
  Phil["components/about-philosophy.tsx"]
  Err["components/about-error.tsx"]
  Act["features/about/actions.ts retryAboutContent"]
  Banner["shared/components/page-banner.tsx"]
  Cta["shared/components/banner-cta.tsx"]
  Reval["shared/components/revalidate-on-visible.tsx"]
  Sanit["core/sanitize-rich-text.ts"]
  Http["core/http-client.ts"]
  Api["API GET /about-us/1/"]

  Page --> Client
  Page --> Json
  Page --> Banner
  Page --> Intro
  Page --> Phil
  Page --> Err
  Page --> Cta
  Page --> Reval
  Client --> Sanit
  Client --> Http
  Http --> Api
  Err --> Act
  Act -. "updateTag about-content" .-> Client
```

## Flujos principales

### Carga de la página

```mermaid
sequenceDiagram
  participant V as Visitante
  participant P as AboutPage servidor
  participant F as fetchAboutContent
  participant H as httpClient
  participant API as API externa
  V->>P: GET /quienes-somos
  P->>F: fetchAboutContent()
  F->>H: get /about-us/1/ con revalidate 3600 y tag about-content
  H->>API: GET /about-us/1/
  API-->>H: Campos about_us_* y philosophy_*
  H-->>F: Respuesta o error
  F->>F: Mapea y sanea descripciones
  F-->>P: SectionState de AboutContent
  P-->>V: HTML con banner, intro, filosofía y banner de comunidad
```

### Reintento tras un error

```mermaid
sequenceDiagram
  participant V as Visitante
  participant E as AboutError cliente
  participant A as retryAboutContent
  participant C as Caché de Next
  participant P as AboutPage
  V->>E: Pulsa reintentar
  E->>A: retryAboutContent() dentro de startTransition
  A->>C: updateTag about-content
  C-->>A: Etiqueta expirada
  A-->>E: Termina
  E->>P: router.refresh()
  P->>P: fetchAboutContent sin usar el render guardado
  P-->>V: Contenido nuevo o error nuevo
```

El reintento no llama a la API desde el navegador. Todo ocurre en el servidor mediante la Server Action.

## Modelo de datos y contratos

Endpoint consumido (`contracts/about-api.md`):

| Método y ruta | Llamado desde | Caché | Respuesta relevante |
| --- | --- | --- | --- |
| `GET {NEXT_PUBLIC_API_URL}/about-us/1/` | Servidor (`features/about/client.ts`). | `revalidate: 3600`, tag `about-content`. | `about_us_banner`, `about_us_banner_mobile`, `about_us_title`, `about_us_description`, `philosophy_photo`, `philosophy_title`, `philosophy_description`. |

Errores: respuesta no-2xx, error de red, timeout, JSON que no es un objeto. Todos se convierten en `{ status: "error" }`.

Reglas de estado (`data-model.md`):

| Condición | Estado |
| --- | --- |
| HTTP correcto y hay título, descripción o filosofía. | `success` |
| HTTP correcto pero sin título, descripción ni filosofía. | `empty`. La página muestra solo el banner de comunidad. |
| HTTP no-2xx, red o JSON inválido. | `error` |

Campos del modelo (`AboutContent`):

- `bannerDesktop` y `bannerMobile`: cada uno toma el valor del otro si falta.
- `title`: texto plano, es el `<h1>`.
- `descriptionHtml`: saneado; cadena vacía si falta.
- `philosophy`: `null` si faltan título y descripción. Si existe, contiene `title` (`<h2>`), `descriptionHtml` y `photo` (se omite si falta).

```mermaid
classDiagram
  class AboutContent {
    bannerDesktop string
    bannerMobile string
    title string
    descriptionHtml string
    philosophy AboutPhilosophy
  }
  class AboutPhilosophy {
    title string
    descriptionHtml string
    photo string
  }
  class SectionState {
    <<type>>
    loading
    empty
    error
    success
  }
  SectionState --> AboutContent
  AboutContent --> AboutPhilosophy
```

Campos ignorados a propósito: `page_title`, `icons` y `register`.

## Estados

```mermaid
stateDiagram-v2
  [*] --> Renderizando
  Renderizando --> Contenido: estado success
  Renderizando --> Vacio: estado empty
  Renderizando --> Error: estado error
  Contenido --> [*]
  Vacio --> [*]
  Error --> Renderizando: reintento con updateTag
```

En los tres casos el banner de comunidad se muestra, porque está fuera del bloque de estado.

## Pruebas

- `app/(public)/quienes-somos/__tests__/metadata.test.ts`: título, descripción y canónica.
- `app/(public)/quienes-somos/__tests__/no-loading.test.ts`: comprueba que no existe `loading.tsx`.
- `features/about/__tests__/actions.test.ts`: Server Action de reintento.
- `features/about/__tests__/about-intro.test.tsx` y `about-philosophy.test.tsx`: presentación de las secciones.
- `features/about/__tests__/json-ld.test.ts`: JSON-LD de la organización.
- `shared/components/__tests__/banner-cta.test.tsx`, `page-banner.test.tsx` y `revalidate-on-visible.test.tsx`: componentes compartidos.
- `e2e/quienes-somos.spec.ts`: prueba E2E de la página.

## Historial de cambios

- **2026-09-23:** especificación, plan, investigación, modelo de datos y contrato. Se verificó que el origen de datos es el recurso `about-us/1` y que las llamadas se hacen desde el servidor.
- **2026-11-25 (043):** se elimina `loading.tsx` y `about-skeleton.tsx`. El contenido llega en el HTML inicial.

## Artefactos SpecKit

- [spec.md](/artefactos/003-quienes-somos/spec)
- [plan.md](/artefactos/003-quienes-somos/plan)
- [research.md](/artefactos/003-quienes-somos/research)
- [data-model.md](/artefactos/003-quienes-somos/data-model)
- [contracts/about-api.md](/artefactos/003-quienes-somos/contracts/about-api)
- [quickstart.md](/artefactos/003-quienes-somos/quickstart)
- [tasks.md](/artefactos/003-quienes-somos/tasks)
- [checklists/requirements.md](/artefactos/003-quienes-somos/checklists/requirements)

## Dudas abiertas

- La especificación (FR-009 y la Historia del estado de carga) menciona esqueletos mediante `loading.tsx`. El cambio 043 los elimina. Esta página sigue el estado actual.
- No hay pruebas automáticas de paridad visual con producción (SC-002); se verifican a mano.
