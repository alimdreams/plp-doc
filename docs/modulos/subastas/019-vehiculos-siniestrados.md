---
id: 019-vehiculos-siniestrados
title: 019 · Vehículos siniestrados
sidebar_label: 019 · Vehículos siniestrados
description: Página de colección curada de subastas de vehículos siniestrados (/vehiculos-siniestrados), segunda configuración de la base de colecciones de 018.
---

# 019 · Vehículos siniestrados

> **Estado:** Implementado · **Rutas:** `/vehiculos-siniestrados` · **Carpeta de código:** `features/auctions` (colecciones) y `app/(public)/vehiculos-siniestrados`

Este módulo documenta sólo lo que 019 añade sobre la base compartida. La base (lista de tarjetas, filtros en la dirección, favoritos, estado de error, frescura de 60 segundos y el simulador de la API) está descrita en [015-subastas](./015-subastas) y en la especificación de la colección de 018 (`specs/018-vehiculos-seminuevos`).

## Resumen

`/vehiculos-siniestrados` migra la página heredada de Angular de "Vehículos siniestrados". Es una colección curada: una lista de subastas existentes elegida por el backend, que se presenta con el mismo componente que `/vehiculos-seminuevos` (018) y que `/subastas-del-dia` (020). Las tres páginas sólo se diferencian por su configuración: ruta, encabezado fijo y colección del servicio.

Para el visitante, la página muestra el banner de la colección, el encabezado "Vehículos siniestrados", una cuadrícula de tarjetas (una por subasta, en el orden que devuelve el servicio), filtros por empresa y precio, y el cierre habitual de las listas (registro y marcas). Cada tarjeta enlaza al detalle de la subasta según su tipo.

En producción la colección estaba vacía el 2026-09-25, por lo que la página se verifica sobre todo con el estado vacío y con datos de la especificación.

## Historias de usuario y requisitos clave

- **US1 (P1), explorar la colección:** el visitante ve banner, encabezado y tarjetas renderizadas en el servidor; con colección vacía ve "No hay resultados"; con fallo del servicio ve el mensaje de error de 015 y un botón "Reintentar".
- **US2 (P2), acotar por empresa y precio:** filtro flotante "Filtrar subastas" (burbuja inferior) con "Empresa" y "Precio"; sin filtro de categoría; "Limpiar filtro" restablece ambos.
- **US3 (P3), favoritos:** invitado → login; usuario identificado → corazón precargado y alternancia optimista con reversión.
- **US4 (P3), SEO:** título `Vehículos siniestrados | Pasa La Posta`, descripción de producción, canonical propio sin parámetros, etiquetas Open Graph y entrada en el mapa del sitio.

Requisitos clave (condensados de [spec.md](/artefactos/019-vehiculos-siniestrados/spec)):

| Requisito | Resumen |
|---|---|
| FR-001, FR-002 | Render en servidor; una lectura de la colección `siniestrados` por render, sin parámetros de filtro, paginación ni fecha. |
| FR-003 | Orden: banner, barra de filtros (sólo con items), encabezado, cuadrícula o estado, registro y marcas. |
| FR-004 | Encabezado fijo "Vehículos siniestrados"; el título del servicio no se muestra. |
| FR-005, FR-006 | Cada tarjeta es la de su tipo de subasta y enlaza a su detalle; el orden es el del servicio. |
| FR-008 to FR-011 | Filtros por empresa y precio combinados (AND), aplicados en el sitio sobre la colección ya leída, guardados en la URL; valores no válidos se ignoran. |
| FR-013, FR-014 | Metadatos y mapa del sitio; sólo una configuración más de la base de 018. |
| FR-015 | No se portan los defectos heredados (esqueletos infinitos, enlace único al detalle online, precio sin reinicio, `()` en conteos, canonical a la portada). |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
|---|---|---|
| Colección curada, no un nuevo `AuctionKind` | La lista es elegida por el backend y cada item conserva su tipo. | [spec.md](/artefactos/019-vehiculos-siniestrados/spec) (Resolved while writing), [research.md](/artefactos/019-vehiculos-siniestrados/research) R1 |
| Una entrada más en el registro `AUCTION_COLLECTIONS` | La base de 018 es dirigida por configuración; no se crea módulo ni componente nuevo. | [research.md](/artefactos/019-vehiculos-siniestrados/research) R1, R2 |
| Banner siempre el carrusel `HeroBanner` de inicio | Con un solo banner el carrusel oculta flechas, puntos y autoplay. | [research.md](/artefactos/019-vehiculos-siniestrados/research) R4 |
| Filtros aplicados en memoria por el sitio | El servicio ignora parámetros; así el filtro no lanza lecturas nuevas (objetivo de menos de 1 s). | [spec.md](/artefactos/019-vehiculos-siniestrados/spec) FR-009, SC-004 |
| Filtros en la dirección de la página | Recargar, compartir y navegar atrás conservan el filtro; el primer render ya viene filtrado. | [spec.md](/artefactos/019-vehiculos-siniestrados/spec) FR-011 |
| Enlace por tipo de item (1 online, 2 sellado, 3 múltiple) | Evita el defecto de producción en el que todas las tarjetas van al detalle online (R2). | [spec.md](/artefactos/019-vehiculos-siniestrados/spec) Resolved; `specs/_source-maps/vehicles-and-daily.md` §2 |
| Empresa identificada por `slug` (o nombre) con conteo calculado | El servicio sólo envía nombre y slug, sin id ni conteo. | [spec.md](/artefactos/019-vehiculos-siniestrados/spec) Key entities, R5 |
| Rango de precio desde los items si falta `max` | Producción no envía cota superior en esta colección. | [spec.md](/artefactos/019-vehiculos-siniestrados/spec) Edge cases |
| Canonical propio y sin JSON-LD | SEO de la página; el canonical heredado apuntaba a la portada (R13). | [contracts/pages.md](/artefactos/019-vehiculos-siniestrados/contracts/pages) §3 |
| Frescura de 60 s, sin paginación | Igual que las listas de subastas; el servicio no pagina. | [contracts/api.md](/artefactos/019-vehiculos-siniestrados/contracts/api) |

## Arquitectura del módulo

Archivos verificados en el repositorio:

- `app/(public)/vehiculos-siniestrados/page.tsx`: ruta de servidor. Toma `AUCTION_COLLECTIONS.siniestrados`, lee la colección y la CTA de inicio en paralelo, parsea `searchParams` con `parseCollectionQuery` y monta banner, `CollectionListPage`, `RegisterCta` y `BrandsSection`. Exporta `metadata` con `collectionMetadata`.
- `features/auctions/collections.ts`: registro `AUCTION_COLLECTIONS` (entrada `siniestrados`) y `collectionBySlug`.
- `features/auctions/types.ts`: `CollectionSlug`, `AuctionCollectionConfig`, `CollectionItem`, `AuctionCollection`, `CollectionQuery`.
- `features/auctions/client.ts`: `fetchAuctionCollection(slug)`; lee `config.endpoint` sin cadena de consulta, con `revalidate` de 60 s y la etiqueta `auctions:collection:siniestrados`.
- `features/auctions/collection-mappers.ts`: `mapAuctionCollection`, `mapCollectionItem`, `auctionKindOfType`, `normalizeCollectionPricing` y `collectionCompanies`.
- `features/auctions/lib/collection-query.ts`: `parseCollectionQuery`, `filterCollectionItems`, `serializeCollectionQuery` y `collectionHref`.
- `features/auctions/lib/collection-staging.ts`: estado en borrador del modal de filtros hasta "Aplicar".
- `features/auctions/components/collection/collection-list-page.tsx`: cáscara compartida (encabezado, estados, filtros y cuadrícula).
- `features/auctions/components/collection/collection-cards.tsx`: cuadrícula; usa `AUCTION_KINDS` para la presentación de cada tipo.
- `features/auctions/components/collection/collection-floating-filters.tsx`: burbuja y modal de empresa y precio.
- `features/auctions/components/collection/collection-error.tsx`: estado de error con `RetryButton` y `retryAuctionCollection`.
- `features/auctions/components/auction-card.tsx` y `features/auctions/kinds.ts`: tarjeta y enlace de detalle (`auctionDetailUrl(kind, uid)`).
- `features/auctions/hooks/use-collection-favorites.ts`: lectura de favoritos sólo para usuarios identificados.
- `app/api/auctions/collections/[slug]/favorites/route.ts`: Route Handler de favoritos (ya existente, sin cambios para 019).
- `features/auctions/metadata.ts` y `features/auctions/sitemap.ts`: `collectionMetadata` y `getCollectionSitemapEntries`.
- `features/layout/constants.ts`: enlace del menú "Vehículos → Vehículos siniestrados" (ya existía).

```mermaid
flowchart LR
  R["app/(public)/vehiculos-siniestrados/page.tsx"] --> REG["features/auctions/collections.ts"]
  R --> CL["features/auctions/client.ts fetchAuctionCollection"]
  CL --> MAP["features/auctions/collection-mappers.ts"]
  CL --> API["Servicio de subastas GET siniestrados"]
  R --> Q["features/auctions/lib/collection-query.ts"]
  R --> LP["collection-list-page.tsx"]
  LP --> CARDS["collection-cards.tsx"]
  LP --> FILT["collection-floating-filters.tsx"]
  LP --> ERR["collection-error.tsx"]
  CARDS --> AC["components/auction-card.tsx"]
  CARDS --> FAV["use-collection-favorites.ts"]
  FAV --> RH["api/auctions/collections/slug/favorites"]
  AC --> KIND["features/auctions/kinds.ts"]
  R --> HOME["features/home RegisterCta y BrandsSection"]
```

Modelo de tipos principal:

```mermaid
classDiagram
  class AuctionCollectionConfig {
    slug
    path
    endpoint
    heading
    title
    description
  }
  class AuctionCollection {
    subtitle
    banners
    items
    companies
    pricing
  }
  class CollectionItem {
    kind
    auction
  }
  class CollectionQuery {
    company
    price
  }
  AuctionCollection "1" --> "many" CollectionItem
  AuctionCollectionConfig ..> AuctionCollection : lee
  CollectionQuery ..> CollectionItem : filtra
```

## Flujos principales

### Carga de la página (primer render en servidor)

```mermaid
sequenceDiagram
  participant B as Navegador
  participant P as PaginaServidor
  participant C as fetchAuctionCollection
  participant S as ServicioSubastas
  participant H as HomeCta
  B->>P: GET vehiculos-siniestrados con query
  P->>C: lee colección siniestrados
  C->>S: GET siniestrados sin parámetros
  S-->>C: 200 con items, banners, companies, pricing
  C-->>P: success con AuctionCollection
  P->>H: fetchHomeCta
  H-->>P: registro y marcas
  P->>P: parseCollectionQuery y filterCollectionItems
  P-->>B: HTML con banner, filtros, tarjetas y cierre
```

El servicio nunca recibe `company`, `min` ni `max`. El filtro se aplica en el servidor sobre la colección ya leída, así que la primera vista llega filtrada.

### Cambio de filtro desde la burbuja

```mermaid
sequenceDiagram
  participant B as Navegador
  participant M as CollectionFloatingFilters
  participant U as collectionHref
  participant P as PaginaServidor
  B->>M: elige empresa o rango en el modal
  M->>M: guarda borrador en collection-staging
  B->>M: pulsa Aplicar
  M->>U: construye URL con company min max
  U-->>B: navegación a la misma ruta con filtros
  B->>P: nueva petición con los parámetros
  P->>P: filtra en memoria sin nueva lectura del servicio
  P-->>B: cuadrícula filtrada o estado sin resultados
```

### Fallo del servicio

```mermaid
sequenceDiagram
  participant B as Navegador
  participant P as PaginaServidor
  participant C as fetchAuctionCollection
  participant A as Acciones
  P->>C: lee colección
  C-->>P: status error
  P-->>B: CollectionError con mensaje de 015 y Reintentar
  B->>A: pulsa Reintentar retryAuctionCollection
  A->>A: updateTag auctions:collection:siniestrados
  A-->>B: recarga la colección
```

### Favoritos (sólo usuarios identificados)

El corazón de las tarjetas online y múltiples se resuelve con `useCollectionFavorites("siniestrados")`, que consulta `/api/auctions/collections/siniestrados/favorites`. La página pública no depende del usuario: la consulta sólo se activa si la sesión está autenticada y si alguna tarjeta tiene corazón interactivo.

## Modelo de datos y contratos

Endpoint de servicio (verificado en [contracts/api.md](/artefactos/019-vehiculos-siniestrados/contracts/api)):

| Método | Ruta | Uso | Notas |
|---|---|---|---|
| GET | `/siniestrados/` | Colección completa | Sin parámetros de consulta. Caché de datos de 60 s con etiqueta `auctions:collection:siniestrados`. Respuesta plana, no paginada. |
| GET | `/siniestrados/` con Bearer | Favoritos del usuario | Sólo en modo `live`, sin caché (`no-store`). Se usa `items[].uid` y `items[].liked`. |

Ruta propia del sitio:

| Método | Ruta | Respuesta | Errores |
|---|---|---|---|
| GET | `/api/auctions/collections/siniestrados/favorites` | Invitado `{}`, identificado `{uid: favoriteId}` | Slug desconocido 404; respuesta `private, no-store`. |

Forma del envelope (de la especificación, [data-model.md](/artefactos/019-vehiculos-siniestrados/data-model)):

- `banners`: lista de imágenes de escritorio y móvil. Se admite la forma antigua de un único par `banner` y `banner_mobile`.
- `items`: cada subasta con `type` (1 online, 2 sellado, 3 múltiple). Sin `type` se trata como online.
- `pricing`: `min` y `max`; si falta `max`, se calcula con los precios base de los items.
- `companies`: sólo `name` y `slug`; el conteo se calcula en el sitio.
- `title`: se recibe pero no se muestra.

Configuración registrada:

| Campo | Valor |
|---|---|
| `slug` | `siniestrados` |
| `path` | `/vehiculos-siniestrados` |
| `endpoint` | `/siniestrados/` |
| `heading` | `Vehículos siniestrados` |
| `title` | `Vehículos siniestrados \| Pasa La Posta` |

Acciones: `retryAuctionCollection("siniestrados")` en `features/auctions/actions.ts`, que invalida la etiqueta de la colección.

## Estados

La página no tiene máquina de estados propia. Cada sección usa `SectionState<AuctionCollection>` (`loading`, `empty`, `error`, `success`):

- `loading`: en la carga cliente de la cuadrícula (`ListPendingBoundary`), con cuatro tarjetas de esqueleto. En el primer render no aparece.
- `success` con items: banner, filtros flotantes (sólo con items), encabezado y cuadrícula.
- `success` sin items: banner y encabezado, sin barra de filtros, con la tarjeta de estado vacío "Por ahora no hay subastas disponibles" (enlaces a las listas online y múltiple, nunca a sellado).
- `success` con filtros que no dejan nada: la barra permanece y la tarjeta dice "No encontramos subastas con estos filtros" con "Limpiar filtros".
- `error`: `CollectionError` con el mensaje de 015 y "Reintentar"; no hay esqueletos infinitos.

## Pruebas

Pruebas verificadas en el repositorio:

- `features/auctions/__tests__/collections.test.ts`: registro (orden `seminuevos`, `siniestrados`, `today`), `collectionBySlug` y etiqueta de caché.
- `features/auctions/__tests__/collection-mappers.test.ts`: envelope, tipos, precios y empresas.
- `features/auctions/__tests__/collection-query.test.ts` y `collection-staging.test.ts`: parseo de la URL y borrador del modal.
- `features/auctions/__tests__/collection-empty.test.tsx`: estados vacío, filtrado y error.
- `features/auctions/__tests__/collection-floating-filters.test.tsx`: burbuja y modal.
- `features/auctions/__tests__/metadata.test.ts`: título, descripción y canonical.
- `features/auctions/components/collection/__tests__/collection-list-page.visibility.test.tsx`: visibilidad de la cuadrícula.
- `app/__tests__/site-layouts.test.tsx`: menú y cierre de páginas.

No existen pruebas de página propias de 019 (`app/(public)/vehiculos-siniestrados/__tests__`) ni un E2E `e2e/vehiculos-siniestrados.spec.ts`, aunque el plan las preveía. El plan también preveía fixtures de simulador (`MOCK_SINIESTRADOS_COLLECTION`); en el repositorio actual no existe un módulo de mocks, así que no se documentan como comportamiento vigente.

## Historial de cambios

Todas las entradas son del 2026-11-27 (owner), tomadas de la nota de cambios de la especificación.

| Fecha | Cambio |
|---|---|
| 2026-11-27 | Tarjetas online y múltiples con barra superior azul, como las tarjetas de empresa del inicio; las sellado conservan barra oscura. |
| 2026-11-27 | La barra animada de acento es absoluta sobre el borde, así el hover no infla la tarjeta. |
| 2026-11-27 | Títulos de tarjeta en negrita. |
| 2026-11-27 | Barra de tipo animada de 3 px (5 px con hover), sin movimiento con reducción de movimiento. |
| 2026-11-27 | Banner sin padding lateral; el espacio entre banner y encabezado iguala el de encabezado y lista. |
| 2026-11-27 | Encabezado con menos espacio superior e inferior. |
| 2026-11-27 | Opciones del modal en mayúsculas con 13 px y texto que se ajusta en dos líneas. |
| 2026-11-27 | Etiqueta de degradado más saturada para leerse sobre cualquier foto, con contraste de texto de al menos 4.5:1. |
| 2026-11-27 | Etiqueta de tiempo con degradado lima pastel a azul claro; punto naranja bajo 24 h. |
| 2026-11-27 | Filtros flotantes: burbuja "Filtrar subastas" con modal de "Empresa" y "Precio", aplicados con "Aplicar"; la barra inline desaparece. |
| 2026-11-27 | Estado vacío compartido con icono, mensaje y enlaces; con filtros, "Limpiar filtros". |

## Artefactos SpecKit

- [spec.md](/artefactos/019-vehiculos-siniestrados/spec)
- [plan.md](/artefactos/019-vehiculos-siniestrados/plan)
- [research.md](/artefactos/019-vehiculos-siniestrados/research)
- [data-model.md](/artefactos/019-vehiculos-siniestrados/data-model)
- [contracts/api.md](/artefactos/019-vehiculos-siniestrados/contracts/api)
- [contracts/pages.md](/artefactos/019-vehiculos-siniestrados/contracts/pages)
- [contracts/route-handlers.md](/artefactos/019-vehiculos-siniestrados/contracts/route-handlers)
- [quickstart.md](/artefactos/019-vehiculos-siniestrados/quickstart)
- [tasks.md](/artefactos/019-vehiculos-siniestrados/tasks)
- [checklists/requirements.md](/artefactos/019-vehiculos-siniestrados/checklists/requirements)
