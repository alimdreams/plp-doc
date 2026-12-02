---
id: 018-vehiculos-seminuevos
title: 018 · Vehículos seminuevos
sidebar_label: 018 · Vehículos seminuevos
description: Página de colección curada de subastas de vehículos seminuevos (`/vehiculos-seminuevos`), con filtros por empresa y precio, favoritos y SEO propio.
---

# 018 · Vehículos seminuevos

> **Estado:** Implementado (sin mock mode ni pruebas E2E del plan, ver [Pruebas](#pruebas)) · **Rutas:** `/vehiculos-seminuevos` · **Carpeta de código:** `features/auctions` (subárea de colecciones)

## Resumen

`/vehiculos-seminuevos` reemplaza la página Angular homónima. Muestra una colección curada por el negocio: una lista de subastas existentes (no un tipo de subasta nuevo) que el servicio público de colecciones devuelve en una sola respuesta, sin paginación. La página comparte el andamiaje de listados de [015-subastas](./015-subastas): tarjetas, estados de lista, favoritos y caché de datos. Lo que añade este módulo es la lectura de colección, su registro de configuración, los filtros de empresa y precio en la URL, el mapeo de cada ítem a su tipo de subasta y las metadatos propios de la ruta.

El objetivo para el visitante es ver el catálogo de seminuevos tal como lo configura el negocio, filtrarlo por empresa o rango de precio y entrar al detalle de cada subasta. El objetivo técnico es que la misma pieza (`CollectionListPage`) sirva a `/vehiculos-siniestrados` y `/subastas-del-dia` solo con configuración.

Fuera de alcance de este documento: el listado online, sellado y múltiple, sus tarjetas base y su filtro, que están en [015-subastas](./015-subastas) y sus hermanos 016 y 017.

## Historias de usuario y requisitos clave

- **US1 (P1) — Ver la colección:** el visitante ve el banner, el encabezado fijo "Vehículos seminuevos" y una tarjeta por ítem, en el orden que devuelve el servicio. Cada tarjeta enlaza al detalle de su tipo de subasta. Si la colección está vacía ve "No hay resultados" (o el estado rico vacío, ver [Estados](#estados)).
- **US2 (P2) — Filtrar por empresa y precio:** filtros flotantes con "Empresa" (una opción por empresa, con su número de ítems) y "Precio". Los filtros se combinan y viven en la URL de la página (`?company=` y `min`/`max`).
- **US3 (P3) — Favoritos:** los corazones de las tarjetas online y múltiples siguen FR-026 de 015: invitado a login, alternancia optimista con reversión, prerrelleno de favoritos sin hacer la página personal.
- **US4 (P3) — SEO y enlaces compartidos:** título, descripción, canónica propia sin parámetros y Open Graph en el HTML del servidor. Sin datos estructurados.

Requisitos clave (de [spec.md](/artefactos/018-vehiculos-seminuevos/spec)):

| Requisito | Resumen |
|---|---|
| FR-001, FR-002 | Render en servidor; la colección se lee una vez por render y nunca se envían filtros, paginación ni fechas al servicio. |
| FR-003 | Orden: banner, filtros (solo con ítems), encabezado, grilla o estado, y cierre con `RegisterCta` y `BrandsSection` del home. |
| FR-004 | El encabezado es siempre "Vehículos seminuevos"; el subtítulo solo aparece si el servicio lo envía. |
| FR-005, FR-006 | Cada tarjeta usa la presentación de su tipo; ítems de tipo desconocido se comportan como online. Orden del servicio. |
| FR-009 a FR-011 | Filtros combinados en el servidor, "Limpiar" restablece empresa y precio, y el estado queda en la URL. |
| FR-013, FR-014 | Metadatos propios y entrada en el mapa del sitio; configuración por colección. |
| FR-015 | No se portan los defectos del legado (esqueletos infinitos, todas las tarjetas al detalle online, canónica al home, etc.). |
| FR-016 | Mock mode con fixtures deterministas: **no existe en el código actual**, ver [Pruebas](#pruebas). |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
|---|---|---|
| La colección no es un `AuctionKind` nuevo; es una lista de subastas existentes con su propio registro. | Un tipo nuevo rompería las uniones de rutas, API y sitemap; la colección puede mezclar tipos. | research R1; spec "Resolved while writing this spec" |
| Vive en `features/auctions` (subárea `collections`), no en un feature propio. | Tarjeta, filtros, mappers y mocks son internos a `features/auctions`. Desviación del principio II registrada. | plan (Constitution Check, Complexity Tracking); research R1 |
| Lectura `GET /seminuevos/` con caché de datos de 60 s y etiqueta `auctions:collection:seminuevos`, sin query string. | Mismo contrato de caché que las listas de 015; el servicio ignora parámetros. | research R2; contracts/api.md §1 |
| Mapeo tolerante del sobre (forma plana actual y forma legada `results[0]`). | Evita crashes del legado y acepta ambas formas del servicio. | research R3; data-model §3 |
| `CollectionItem = { kind, auction }` envuelve el `AuctionItem` sin cambiarlo. | Las pruebas de 015 a 017 con `mapAuctionItem` siguen intactas. | research R4; data-model §2 |
| Filtros en la URL (`company`, `min`, `max`), aplicados en memoria sobre la colección ya leída. | Vista inicial filtrada en servidor, enlazable y compatible con atrás/adelante. | Q1 de la clarificación; research R5 |
| Precio por límites de la colección; sin `max` se usa el rango de precios base de los ítems; rango degenerado se ensancha. | El servicio envía `pricing.max: null` en producción. | research R6; data-model §5 |
| El banner siempre usa `HeroBanner` del home (también con un solo banner). | Mismo aspecto que el home en todos los casos. Composición en la ruta porque `features/home` ya importa `features/auctions`. | research R7 |
| Estados de lista de 015 más un reintento propio (`retryAuctionCollection`). | El error debe terminar con un botón de reintento, no con esqueletos. | research R8; spec FR-007 |
| Favoritos por ruta dinámica `/api/auctions/collections/[slug]/favorites`. | La página pública no se vuelve personal; 019 y 020 no requieren rutas nuevas. | research R9; contracts/route-handlers.md §1 |
| Canónica propia, Open Graph, sin JSON-LD y entrada en el sitemap. | Corrige la canónica del legado que apuntaba al home. | research R10; contracts/pages.md §3 y §5 |
| Filtros flotantes (botón "Filtrar subastas" con modal "Empresa" y "Precio"), no barra en línea. | Cambio del propietario; el modal aplica con "Aplicar". | Change log 2026-11-27 |
| Estado vacío rico (icono, texto y enlaces a online y múltiple) en lugar de "No hay resultados" desnudo. | Cambio del propietario, compartido con 019 y 020. | Change log 2026-11-27 |

## Arquitectura del módulo

Archivos reales (verificados en el repositorio):

- `app/(public)/vehiculos-seminuevos/page.tsx`: ruta dinámica (`searchParams` asíncrono). Exporta `metadata` con `collectionMetadata`, lee la colección y el CTA del home, aplica `parseCollectionQuery` y compone el banner, `CollectionListPage`, `RegisterCta` y `BrandsSection`.
- `app/api/auctions/collections/[slug]/favorites/route.ts`: `GET` dinámico, `private, no-store`. Slug desconocido responde 404.
- `features/auctions/collections.ts`: registro `AUCTION_COLLECTIONS` y `collectionBySlug`. Contiene también las entradas `siniestrados` y `today`, que pertenecen a 019 y 020 y no se usan en esta página.
- `features/auctions/collection-mappers.ts`: `auctionKindOfType`, `mapCollectionItem`, `mapAuctionCollection`, `collectionCompanies` y `normalizeCollectionPricing`. Funciones puras.
- `features/auctions/lib/collection-query.ts`: `parseCollectionQuery`, `serializeCollectionQuery`, `collectionHref` y `filterCollectionItems`.
- `features/auctions/lib/collection-staging.ts`: estado de borrador del modal (`collectionStagedFromQuery`, `buildCollectionQuery`).
- `features/auctions/client.ts`: `fetchAuctionCollection` (solo servidor).
- `features/auctions/writes.ts`: `fetchCollectionFavorites` (lectura con Bearer, solo servidor).
- `features/auctions/actions.ts`: `retryAuctionCollection` (Server Action con `updateTag`).
- `features/auctions/hooks/use-collection-favorites.ts`: `useCollectionFavorites` (TanStack Query, cliente).
- `features/auctions/components/collection/collection-list-page.tsx`: shell de servidor (encabezado, filtros, estados).
- `features/auctions/components/collection/collection-cards.tsx`: grilla cliente con `AuctionCard` por tipo y `FavoriteButton`.
- `features/auctions/components/collection/collection-floating-filters.tsx`: filtros flotantes cliente.
- `features/auctions/components/collection/collection-error.tsx`: error con `RetryButton`.
- `features/auctions/metadata.ts` (`collectionMetadata`), `features/auctions/sitemap.ts` (`getCollectionSitemapEntries`) y `app/sitemap.ts`.
- `features/auctions/types.ts` (`CollectionItem`, `AuctionCollection`, `CollectionQuery`, etc.) y `features/auctions/constants.ts` (`COLLECTION_COPY`, `auctionCollectionTag`, `LIST_REVALIDATE_SECONDS = 60`).
- Reutilizados de 015 sin cambios de contrato: `components/list/list-states.tsx` (`ListEmptyState`), `list-pending-boundary.tsx`, `floating-filter-shell.tsx`, `filter-select.tsx`, `price-slider-field.tsx`, `auction-card.tsx`, `favorite-button.tsx` y `shared/components/retry-button.tsx`.
- Catálogo de revalidación: `features/revalidation/catalog.ts` declara el contenido `auction-collection` con la etiqueta `auctions:collection:{slug}`.

```mermaid
flowchart LR
  P["app/(public)/vehiculos-seminuevos/page.tsx"] --> CL["features/auctions/client.ts fetchAuctionCollection"]
  CL --> HC["core/http-client.ts"]
  HC --> API["API upstream GET /seminuevos/"]
  CL --> MP["collection-mappers.ts mapAuctionCollection"]
  P --> QL["lib/collection-query.ts parseCollectionQuery"]
  P --> LP["components/collection/collection-list-page.tsx"]
  LP --> FF["collection-floating-filters.tsx cliente"]
  LP --> CC["collection-cards.tsx cliente"]
  LP --> CE["collection-error.tsx"]
  CC --> AC["components/auction-card.tsx de 015"]
  CC --> UF["hooks/use-collection-favorites.ts"]
  UF --> RH["app/api/auctions/collections/[slug]/favorites/route.ts"]
  RH --> WR["writes.ts fetchCollectionFavorites"]
  WR --> API
  CE --> SA["actions.ts retryAuctionCollection"]
  P --> HOME["RegisterCta y BrandsSection de features/home"]
```

## Flujos principales

### Carga de la página

La ruta lee la colección y el CTA del home en paralelo. La lectura de colección usa la caché de datos de 60 s; los filtros de la URL se aplican en memoria sobre la colección ya leída, así que cambiar un filtro no provoca una lectura nueva del servicio dentro de esa ventana.

```mermaid
sequenceDiagram
  participant B as Navegador
  participant P as Page servidor
  participant C as fetchAuctionCollection
  participant H as httpClient
  participant A as API upstream
  participant L as CollectionListPage
  participant K as CollectionCards
  participant F as Favoritos ruta
  B->>P: GET vehiculos-seminuevos con query opcional
  P->>C: lectura de la colección seminuevos
  C->>H: GET /seminuevos/ sin query, caché 60 s
  H->>A: petición pública
  A-->>H: 200 sobre de colección
  H-->>C: cuerpo
  C-->>P: success con mapAuctionCollection
  P->>P: parseCollectionQuery y filtros
  P->>L: banner, filtros, encabezado, estado
  L-->>B: HTML con tarjetas en orden del servicio
  B->>K: hidratación de tarjetas
  opt sesión válida y corazón interactivo
    K->>F: GET favoritos de la colección
    F->>A: GET /seminuevos/ con Bearer
    A-->>F: items con liked
    F-->>K: uid a id de favorito
  end
```

### Fallo y reintento

Si la lectura de colección falla, la página responde 200 con el estado de error dentro del HTML. El botón "Reintentar" expira la etiqueta de caché de la colección y refresca la ruta.

```mermaid
sequenceDiagram
  participant U as Visitante
  participant E as CollectionError
  participant X as retryAuctionCollection
  participant N as Caché de Next
  participant R as RetryButton
  U->>E: pulsa Reintentar
  E->>X: acción de servidor con slug seminuevos
  X->>N: updateTag auctions:collection:seminuevos
  X-->>R: resuelve
  R->>R: router refresh
  R-->>U: nueva lectura de la colección
```

### Filtros por empresa y precio

Los filtros se aplican en el servidor mediante la URL. El modal guarda la selección en borrador y solo navega al pulsar "Aplicar".

```mermaid
flowchart TD
  A["Usuario abre Filtrar subastas"] --> B["collectionStagedFromQuery toma el estado de la URL"]
  B --> C["Cambia Empresa o Precio en el borrador"]
  C --> D{"Pulsa Aplicar"}
  D -->|"No"| E["Cierra sin cambiar la URL"]
  D -->|"Sí"| F["buildCollectionQuery y collectionHref"]
  F --> G{"El enlace cambió"}
  G -->|"No"| H["Sin navegación"]
  G -->|"Sí"| I["Navegación con company min max"]
  I --> J["La página re-renderiza con parseCollectionQuery"]
```

## Modelo de datos y contratos

### Endpoints

| Método y ruta | Uso | Entrada | Respuesta | Errores |
|---|---|---|---|---|
| `GET /seminuevos/` (upstream, servidor) | Colección pública | Sin query string | Sobre con `banners`, `sub_title`, `companies`, `pricing` e `items` (cada ítem con `type`) | No 2xx o cuerpo no objeto: `status: "error"` |
| `GET /seminuevos/` con Bearer (upstream, servidor) | Favoritos del usuario | Cabecera `Authorization` | Se leen solo `items[].uid` y `items[].liked` | 401/403 limpia la sesión y devuelve `{}`; otros fallos devuelven `{}` |
| `GET /api/auctions/collections/{slug}/favorites` | Favoritos para el cliente | Slug de la ruta | `{ "uid": favoriteId }`, solo enteros positivos | Slug desconocido: 404; fallos: 200 con `{}` |
| Server Action `retryAuctionCollection(slug)` | Reintento del error | Slug de cadena | Sin valor; expira `auctions:collection:{slug}` | Slug desconocido: sin efecto |

Las escrituras de favoritos (`POST` y `DELETE` de 015) no cambian en este módulo; las tarjetas reutilizan `addFavorite` y `removeFavorite`.

Parámetros de la URL de la página: `company` (clave de empresa presente en la colección), `min` y `max` (enteros no negativos, `min ≤ max`, ajustados a los límites). Cualquier otro parámetro se ignora y los valores no válidos se descartan por separado.

### Tipos principales

```mermaid
classDiagram
  class AuctionCollection {
    subtitle string
    banners CollectionBanner
    items CollectionItem
    companies CollectionCompany
    pricing CollectionPricing
  }
  class CollectionItem {
    kind AuctionKind
    auction AuctionItem
  }
  class CollectionCompany {
    key string
    name string
    count number
  }
  class CollectionPricing {
    min number
    max number
  }
  class CollectionQuery {
    company string
    price CollectionPricing
  }
  AuctionCollection --> CollectionItem
  AuctionCollection --> CollectionCompany
  AuctionCollection --> CollectionPricing
  CollectionQuery --> CollectionPricing
```

Mapeo por tipo de ítem (`auctionKindOfType`): `1` es online, `2` es sellado y `3` es múltiple. Cualquier otro valor, incluido el texto `"3"`, se trata como online.

| Tipo | Espera (`timeWording`) | Estadísticas de ofertas | Corazón | Detalle |
|---|---|---|---|---|
| `auctions` (1 o desconocido) | Empieza | Sí | Interactivo | `/subastas/{uid}` |
| `sealed` (2) | Finaliza | Sí | Ninguno | `/subastas-sobre-cerrado/{uid}` |
| `multiple` (3) | Empieza | No | Interactivo | `/subastas-multiples/{uid}` |

Empresas de la colección: se derivan de los ítems (`slug` o, si no existe, `name`), en orden de primera aparición, con su número de ítems. El servicio no envía id, conteo ni logo de empresa.

Límites de precio (`normalizeCollectionPricing`): si el servicio no envía `min` o `max` (en producción, `max` llega como `null`), se usan el mínimo y el máximo de los precios base de los ítems. Sin precios, no hay filtro de precio. Si ambos límites coinciden, se ensanchan un 20 % (mínimo 100) y se redondean a enteros.

## Estados

La colección llega al servidor como `SectionState<AuctionCollection>`. Los estados visibles son:

| Estado | Condición | Lo que ve el visitante |
|---|---|---|
| Éxito con ítems | Lectura correcta con al menos un ítem | Filtros flotantes, encabezado y grilla de tarjetas |
| Vacío | Lectura correcta sin ítems | Banner, encabezado y estado rico "Por ahora no hay subastas disponibles", con enlaces a online y múltiple (nunca sellado). Sin filtros. |
| Sin resultados con filtros | Hay ítems, pero la URL no deja ninguno | Filtros visibles y "No encontramos subastas con estos filtros" con "Limpiar filtros" |
| Error | Lectura fallida | Mensaje de 015 ("No pudimos cargar las subastas.") y "Reintentar" |

Mientras se navega entre filtros, `ListPendingBoundary` (de 015) muestra el esqueleto de tarjetas.

El único estado de interacción propio del cliente es el modal de filtros:

```mermaid
stateDiagram-v2
  [*] --> Cerrado
  Cerrado --> Abierto : pulsa Filtrar subastas
  Abierto --> Abierto : cambia Empresa o Precio
  Abierto --> Abierto : pulsa Limpiar en el borrador
  Abierto --> Cerrado : cierra sin aplicar
  Abierto --> Navegando : pulsa Aplicar con cambios
  Navegando --> Cerrado : la página se re-renderiza
```

## Pruebas

Pruebas unitarias y de componentes presentes en el repositorio:

- `features/auctions/__tests__/collections.test.ts`, `collection-mappers.test.ts`, `collection-query.test.ts`, `collection-staging.test.ts`, `collection-floating-filters.test.tsx` y `collection-empty.test.tsx`.
- `features/auctions/components/collection/__tests__/collection-list-page.visibility.test.tsx`.
- `features/auctions/__tests__/metadata.test.ts` (incluye `collectionMetadata`).

Brechas frente a [tasks.md](/artefactos/018-vehiculos-seminuevos/tasks) y [quickstart.md](/artefactos/018-vehiculos-seminuevos/quickstart):

- No existen `features/auctions/mocks/collection-fixtures.ts` ni `mockAuctionCollection` o `mockCollectionFavorites`. El repositorio no tiene ningún modo mock (`AUCTIONS_API_MODE` no aparece en el código), así que el fixture de 8 ítems del plan no se usa.
- No existe `e2e/vehiculos-seminuevos.spec.ts`.
- No hay pruebas de la ruta de la página ni de la ruta de favoritos (`app/(public)/vehiculos-seminuevos/__tests__` y `app/api/auctions/collections/` no tienen tests).
- `COLLECTION_COPY.filterTitle` ("Filtrar por empresa") está definido, pero ya no lo usa ningún componente: el modal muestra "Empresa" y "Precio".

## Historial de cambios

Entradas tomadas de [spec.md](/artefactos/018-vehiculos-seminuevos/spec) (sección Change log y clarificaciones):

- **2026-09-25:** especificación inicial con clarificaciones Q1 (filtros en la URL), Q2 (encabezado fijo) y Q3 (banner y CTA del home). El análisis SpecKit no encontró hallazgos críticos y cerró 8 hallazgos en la documentación.
- **2026-11-27 (propietario):** las tarjetas de subastas online y múltiples usan la barra superior azul del color de las empresas del home; las sellados conservan su barra oscura.
- **2026-11-27 (propietario):** la barra animada de acento es absoluta sobre el borde superior de la tarjeta (`shared/lib/accent-bar.ts`), para que el hover no altere la altura.
- **2026-11-27 (propietario):** los títulos de las tarjetas de subastas van en negrita.
- **2026-11-27 (propietario):** las tarjetas de subastas reciben la misma barra animada de tipo que las tarjetas del home.
- **2026-11-27 (propietario):** el banner de seminuevos ya no tiene padding lateral `px-4`.
- **2026-11-27 (propietario):** la distancia entre el banner y el encabezado iguala la distancia entre el encabezado y la lista (`pb-6` y `pb-8` desde 992 px). El encabezado pierde su padding superior.
- **2026-11-27 (propietario):** en el modal flotante, las etiquetas en mayúsculas se ven 2 px más pequeñas y los nombres largos se parten en dos líneas.
- **2026-11-27 (propietario):** el degradado de la insignia de tiempo es más saturado para leerse sobre cualquier foto.
- **2026-11-27 (propietario):** la insignia de tiempo combina un lima pastel con azul claro de marca. Una variante oscura se descartó el mismo día.
- **2026-11-27 (propietario):** la burbuja de filtros usa el lima de PLP en lugar del azul primario, y su contador activo pasa a azul.
- **2026-11-27 (propietario):** los filtros de la colección flotan como en los listados de subastas. La barra en línea "Filtrar por empresa" se reemplaza por la burbuja "Filtrar subastas" con modal de "Empresa" y "Precio", que aplica con "Aplicar". La burbuja solo se muestra con ítems.
- **2026-11-27 (propietario):** la colección sin resultados usa el estado vacío rico compartido con 019 y 020, con la tarjeta de "Por ahora no hay subastas disponibles" y "No encontramos subastas con estos filtros".

El change log no menciona el mock mode, que aparece solo en el plan y en las tareas.

## Artefactos SpecKit

- [spec.md](/artefactos/018-vehiculos-seminuevos/spec)
- [plan.md](/artefactos/018-vehiculos-seminuevos/plan)
- [research.md](/artefactos/018-vehiculos-seminuevos/research)
- [data-model.md](/artefactos/018-vehiculos-seminuevos/data-model)
- [contracts/api.md](/artefactos/018-vehiculos-seminuevos/contracts/api)
- [contracts/pages.md](/artefactos/018-vehiculos-seminuevos/contracts/pages)
- [contracts/route-handlers.md](/artefactos/018-vehiculos-seminuevos/contracts/route-handlers)
- [quickstart.md](/artefactos/018-vehiculos-seminuevos/quickstart)
- [tasks.md](/artefactos/018-vehiculos-seminuevos/tasks)
- [checklists/requirements.md](/artefactos/018-vehiculos-seminuevos/checklists/requirements)
- Mapa de origen del legado: `specs/_source-maps/vehicles-and-daily.md` (citado en el plan como "map §n").
