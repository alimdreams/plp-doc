---
id: 015-subastas
title: 015 · Subastas online (individual)
sidebar_label: 015 · Subastas online
description: Listado filtrable en /subastas, detalle en /subastas/{uid}, cuenta regresiva, pre-oferta en tiempo real y favoritos de las subastas online individuales, y base compartida del resto de módulos de subastas.
---

# 015 · Subastas online (individual)

> **Estado:** Implementado · **Rutas:** `/subastas`, `/subastas/[uid]` · **Carpeta de código:** `features/auctions`

## Resumen

El módulo 015 migra a Next.js la ruta Angular `subastas`, que presenta las subastas online individuales. Un visitante entra a `/subastas`, ve un listado de tarjetas de subasta, filtra por empresa, categoría o subcategoría, rango de precio y fecha, y carga más resultados al hacer scroll. Desde una tarjeta llega a `/subastas/{uid}`, donde ve la galería, los datos de la subasta, la cuenta regresiva y, si está autenticado, puede hacer una pre-oferta en tiempo real y marcar favoritos.

Este módulo también construye la **base compartida** de subastas: el listado (`AuctionListPage`), las tarjetas, el detalle, los filtros, los diálogos de términos y la configuración por tipo (`features/auctions/kinds.ts`). Los módulos [016-subastas-cerradas](./016-subastas-cerradas), [017-subastas-multiples](./017-subastas-multiples), [018-vehiculos-seminuevos](./018-vehiculos-seminuevos), [019-vehiculos-siniestrados](./019-vehiculos-siniestrados) y [020-subastas-del-dia](./020-subastas-del-dia) reutilizan esas piezas. Por eso, en las páginas de esos módulos, lo compartido aparece referenciado aquí y no se repite.

El objetivo es paridad visual y funcional con producción, con las mejoras acordadas por el cliente documentadas en el historial de cambios del spec.

## Historias de usuario y requisitos clave

- **US1 (P1) — Explorar y filtrar subastas online:** el visitante ve el encabezado, la barra o burbuja de filtros, las tarjetas y carga más al hacer scroll (FR-001, FR-002, FR-007).
- **US2 (P1) — Ver el detalle:** galería, empresa, estadísticas `visitas | inscritos | ofertas`, descripción, ficha técnica, testimonios y tarjeta derecha. El detalle debe renderizar aunque fallen llamadas secundarias (FR-010, FR-011).
- **US3 (P1) — Cuenta regresiva y salto a la sala en vivo:** la tarjeta cuenta hacia el inicio y, al llegar, un usuario autenticado y no sancionado ve «Ingresar a subasta en vivo» (FR-015, FR-017).
- **US4 (P2) — Pre-oferta:** solo para usuarios autenticados no sancionados, con términos aceptados. El servicio sube la oferta y la tarjeta se actualiza en vivo para todos (FR-018 a FR-025).
- **US5 (P2) — Favoritos:** corazón en tarjeta y detalle; invitados van a `/auth/login` (FR-026).
- **US6 (P3) — Buscadores y enlaces compartidos:** metadatos, datos estructurados y sitemap (FR-028).

Requisitos clave destacados:

| Requisito | Resumen |
| --- | --- |
| FR-003, FR-004 | Filtros de empresa y categoría con subcategorías; solo uno activo a la vez. Rango de precio con límites del servicio. |
| FR-005 | Todo filtro activo vive en la URL y se restaura al recargar, con atrás y adelante. Los enlaces legacy `?type=&id=` y `?date=YYYY-MM-DD` siguen funcionando. |
| FR-016 | Todos los horarios se leen como hora de Lima (`America/Lima`). |
| FR-020 | La credencial del canal en vivo se obtiene en el servidor. Solo ella llega al navegador; el token de sesión no. |
| FR-022 | Pre-oferta exige términos aceptados. Sin ellos se abre el modal de términos. |
| FR-024 | El saldo se vuelve a leer solo después de confirmar o rechazar una pre-oferta, nunca en cada mensaje. |
| FR-025 | Un canal caído se reconecta con retroceso exponencial. Tras varios fallos muestra error con reintento. Nunca recarga la página. |
| FR-029 | Visitas, favoritos y pre-ofertas van al backend real configurado en `NEXT_PUBLIC_API_URL`. No hay modo mock en la aplicación actual. |
| FR-030 | Defectos del Angular que no deben reproducirse (por ejemplo, días redondeados hacia arriba, HTML sin sanear, recarga completa por error del canal). |
| FR-031 | Si la pestaña estuvo oculta 60 s o más, los datos se refrescan en sitio. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Filtros en la URL, con una sola función de lectura (`parseListQuery`) y otra de escritura (`serializeListQuery`) | Restaurar el estado tras recarga y navegación, y conservar los enlaces legacy. Las piezas inválidas se descartan una a una; nunca lanza error. | research R2, data-model §5, contracts/pages.md §2 |
| El precio se ajusta a los límites del servicio (`clampPrice`) antes de pedir la primera página | El slider, el botón «Limpiar» y la lista deben coincidir | `app/(public)/subastas/page.tsx` |
| Página 1 renderizada en servidor; páginas siguientes desde `/api/auctions/[slug]/list` | SEO del primer bloque y scroll infinito sin recargar | research R3, FR-007 |
| Filtros del listado en un cliente de scroll infinito con clave `serializeListQuery` | Al cambiar filtros la lista se reinicia; la caché no mezcla resultados | contracts/route-handlers.md §7 |
| Detalle en ISR: `generateStaticParams` vacío y `revalidate = 60` | Cada detalle se genera al primer acceso y se cachea 60 s; el contenido es igual para todos | contracts/pages.md §1 |
| `uid` malformado o no encontrado responde 404 con `notFound()` | Decisión del dueño (2026-11-24) para evitar soft 404. Sustituye la redirección a `/` que aparece en el contrato original | spec 015, cabecera «Superseded 2026-11-24» |
| Etiquetas de caché por tipo y por recurso (`auctions:online:list`, `auctions:online:filters`, `auction:online:{uid}`, `auctions:comments`) | Invalidación precisa y reutilizable por los demás módulos | `features/auctions/constants.ts` |
| HTML de descripción y términos se sanea en el servidor, durante ISR | Nunca se sanea en el navegador y nunca llega sin sanear | FR-012, `features/auctions/detail-mappers.ts` |
| Pre-oferta por WebSocket con credencial obtenida en servidor | El token de sesión no debe llegar al navegador | FR-020, contracts/realtime.md §1 |
| Favoritos con actualización optimista y reversión si falla | Respuesta inmediata al usuario sin perder el estado si el servicio rechaza | FR-026, `features/auctions/hooks/use-favorite-toggle.ts` |
| Filtros en burbuja flotante (`filterLayout: "floating"`) en el listado online | Pedido del dueño (2026-11-27). La burbuja abre un modal; nada navega hasta pulsar «Aplicar» | spec 015, Change log 2026-11-27 |

## Arquitectura del módulo

Piezas principales (verificadas en el código):

| Archivo | Rol |
| --- | --- |
| `app/(public)/subastas/page.tsx` | Página del listado. Lee `searchParams`, ajusta el precio, pide filtros, CTA de registro, marcas y la primera página. |
| `app/(public)/subastas/[uid]/page.tsx` | Página del detalle (ISR, `revalidate = 60`). Valida el `uid`, llama a `notFound()` si no existe y pide testimonios. |
| `app/(public)/subastas/[uid]/error.tsx` | Límite de error del detalle con reintento. |
| `app/api/auctions/[slug]/list/route.ts` | Route Handler de páginas 2 y siguientes. Responde `400` si la página es menor que 2 y `502` si falla el upstream. |
| `app/api/auctions/online/favorites/route.ts` | Lectura de favoritos de la página actual (solo autenticados). |
| `app/api/auctions/online/[uid]/viewer/route.ts` | Estado del usuario sobre la subasta: favorito, garantía y datos de cuenta. |
| `app/api/auctions/online/[uid]/channel/route.ts` | Entrega la credencial del canal de pre-oferta. Bloquea invitados y sancionados. |
| `app/api/auctions/online/[uid]/visit/route.ts` | Registra la visita al detalle. |
| `features/auctions/server.ts` | Puerta de lectura del lado servidor (`fetchAuctionPage`, `fetchFilterOptions`, `fetchAuctionDetail`, `fetchTestimonials`). |
| `features/auctions/client.ts` | Lecturas públicas con Data Cache y etiquetas por tipo. Marcado `server-only`. |
| `features/auctions/kinds.ts` | Configuración de cada tipo (`auctions`, `sealed`, `multiple`): ruta, prefijo de API, ruta de filtros, texto de tiempo, corazón, diseño de filtros. |
| `features/auctions/lib/list-query.ts` | `parseListQuery`, `serializeListQuery`, `toApiParams`, `clampPrice`, `listHref`. |
| `features/auctions/mappers.ts` y `detail-mappers.ts` | Normalizan la respuesta del servicio. El detalle sanea HTML. |
| `features/auctions/actions.ts` | Server Actions de favoritos (`addFavorite`, `removeFavorite`) y reintentos (`retryAuctionList`). |
| `features/auctions/components/list/auction-list-page.tsx` | Compone encabezado, filtros, lista o estado vacío. Se reutiliza en 015, 016 y 017. |
| `features/auctions/components/list/auction-list-client.tsx` | Scroll infinito con `useInfiniteQuery` y `IntersectionObserver`. |
| `features/auctions/components/list/floating-filters.tsx` | Burbuja «Filtrar» y modal con empresa o categoría, precio y «Aplicar». |
| `features/auctions/components/list/filter-bar.tsx` y `filter-menu.tsx` | Barra de filtros inline (usada por el listado sobre cerrado). |
| `features/auctions/components/auction-card.tsx` | Tarjeta compartida de subasta. |
| `features/auctions/components/detail/auction-detail-page.tsx` y `auction-detail-shell.tsx` | Estructura del detalle: encabezado, galería, paneles y columna derecha. |
| `features/auctions/components/detail/visit-tracker.tsx` | Dispara el registro de visita al montar. |
| `features/auctions/components/online/online-card.tsx` | Tarjeta derecha para subasta online. Decide la variante (invitado, autenticado, sancionado). |
| `features/auctions/components/online/right-card.tsx`, `preoffer-footer.tsx`, `guest-card.tsx`, `preoffer-card.tsx` | Subcomponentes de la tarjeta derecha. |
| `features/auctions/components/detail/countdown.tsx` | Cuenta regresiva. |
| `features/auctions/components/favorite-button.tsx` | Corazón de tarjeta y detalle. |
| `features/auctions/hooks/use-viewer.ts` | Consulta `viewer` solo si hay sesión. |
| `features/auctions/hooks/use-preoffer-channel.ts` | Estado del canal de pre-oferta para la tarjeta. |
| `features/auctions/hooks/use-list-favorites.ts`, `use-favorite-toggle.ts` | Favoritos del listado y alternancia optimista. |
| `features/auctions/realtime/preoffer-channel.ts` | Credencial, URL del socket y canal de pre-oferta sobre `core/realtime/reconnecting-socket.ts`. |
| `features/auctions/realtime/preoffer-reducer.ts` | Reducer de mensajes del canal (`parsePreofferMessage`, `preofferReducer`). |
| `features/auctions/lib/lima-time.ts` | Lectura y formato de horas en `America/Lima`. |
| `features/auctions/sitemap.ts`, `metadata.ts`, `json-ld.ts` | SEO: sitemap, metadatos y datos estructurados. |

```mermaid
flowchart LR
  subgraph NAV["Navegador"]
    LC["AuctionListClient"]
    FF["FloatingFilters"]
    OC["OnlineCard"]
    FB["FavoriteButton"]
    PC["usePreofferChannel"]
  end
  subgraph SRV["Servidor Next.js"]
    PL["app/(public)/subastas/page.tsx"]
    PD["app/(public)/subastas/[uid]/page.tsx"]
    RL["app/api/auctions/[slug]/list/route.ts"]
    RC["app/api/auctions/online/[uid]/channel/route.ts"]
    RV["app/api/auctions/online/[uid]/viewer/route.ts"]
    SV["features/auctions/server.ts"]
    CL["features/auctions/client.ts"]
  end
  API["Servicio REST NEXT_PUBLIC_API_URL"]
  WS["Socket de pre-oferta NEXT_PUBLIC_SOCKET_URL"]

  FF -->|"navega con listHref"| PL
  PL --> SV
  LC -->|"pagina 2 o mas"| RL
  RL --> SV
  SV --> CL
  PD --> SV
  CL -->|"Data Cache con etiquetas"| API
  OC --> PC
  PC -->|"GET credencial"| RC
  RC -->|"token con sesion"| API
  PC -->|"WebSocket con token"| WS
  OC --> RV
  RV --> API
  FB -->|"Server Actions"| API
```

## Flujos principales

### Carga del listado con filtros

El visitante llega a `/subastas?type=company&id=12&min=100&max=900`. La página parsea la URL, ajusta el precio a los límites reales del servicio y pide la primera página en servidor. Las páginas siguientes llegan desde el Route Handler cuando el centinela está a 400 px de entrar en pantalla.

```mermaid
sequenceDiagram
  participant U as Visitante
  participant P as Pagina subastas
  participant Q as parseListQuery
  participant C as Data Cache
  participant A as Servicio REST
  participant L as AuctionListClient
  participant R as Route Handler list
  U->>P: GET subastas con filtros en la URL
  P->>Q: parseListQuery de searchParams
  P->>C: fetchFilterOptions y fetchHomeCta en paralelo
  C->>A: GET categories-filter
  P->>P: clampPrice contra pricing del servicio
  P->>C: fetchAuctionPage pagina 1 con toApiParams
  C->>A: GET products con company, min, max
  A-->>C: lista y nextPage
  P-->>U: HTML con la primera pagina
  U->>L: el centinela entra a 400 px
  L->>R: GET api auctions online list con filtros y page 2
  R->>C: fetchAuctionPage pagina 2
  R-->>L: items y nextPage
  L-->>U: tarjetas nuevas y tres esqueletos mientras llega
```

### Cambio de filtro desde la burbuja

Los filtros no navegan hasta que el visitante pulsa «Aplicar». Entonces se construye la nueva consulta, se compara con la actual y, si cambió, se navega con una transición de Next.js. El listado se vuelve a renderizar en servidor con la nueva URL.

```mermaid
sequenceDiagram
  participant U as Visitante
  participant F as FloatingFilters
  participant N as useListNavigation
  participant R as Router Next.js
  participant P as Pagina subastas
  U->>F: abre la burbuja Filtrar
  F->>F: staged desde la URL actual
  U->>F: elige empresa y rango de precio
  U->>F: pulsa Aplicar
  F->>F: buildFilterQuery y serializeListQuery
  alt la consulta cambio
    F->>N: navigate con listHref
    N->>R: router.push dentro de una transicion
    R->>P: nueva peticion con searchParams
    P-->>U: lista nueva y estado pendiente mientras tanto
  else sin cambios
    F-->>U: cierra el modal sin navegar
  end
```

### Carga del detalle

El detalle es ISR. Para un `uid` válido, la página obtiene el detalle y los testimonios en paralelo. Si el servicio responde 404, se llama a `notFound()`. Si falla por otra causa, la excepción activa `error.tsx` en la primera render, y ISR conserva la última página correcta en renders posteriores.

```mermaid
sequenceDiagram
  participant U as Visitante
  participant D as Pagina detalle
  participant C as Data Cache
  participant A as Servicio REST
  participant V as VisitTracker
  U->>D: GET subastas uid
  D->>D: AUCTION_UID_PATTERN
  alt uid no valido
    D-->>U: 404 con notFound
  else uid valido
    D->>C: fetchAuctionDetail con etiqueta auction online uid
    C->>A: GET products uid
    D->>C: fetchTestimonials con etiqueta auctions comments
    C->>A: GET products comments
    alt detalle 404
      D-->>U: 404 con notFound
    else detalle correcto
      D->>D: mapAuctionDetail sanea HTML
      D-->>U: HTML ISR de 60 s
      U->>V: monta el cliente
      V->>A: POST visita fuera del camino critico
    end
  end
```

### Pre-oferta en tiempo real

La pre-oferta solo se ofrece a usuarios autenticados y no sancionados. Antes de enviarla, el visitante debe aceptar los términos. El navegador nunca recibe el token de sesión: el servidor entrega una credencial del canal y el WebSocket se conecta con ella.

```mermaid
sequenceDiagram
  participant U as Visitante
  participant C as OnlineCard
  participant H as Route Handler channel
  participant A as Servicio REST
  participant S as Socket preoffer
  U->>C: pulsa Haz tu pre-oferta
  alt terminos no aceptados
    C-->>U: abre modal de terminos
    U->>C: acepta al final del texto
  end
  C->>H: GET credencial del canal
  H->>H: valida sesion y sancion
  H->>A: GET products uid token con Bearer
  A-->>H: token del canal
  H-->>C: modo live con URL del socket
  C->>S: conexion WebSocket
  S-->>C: preoffer amount total participants current
  U->>C: pulsa la pre-oferta
  C->>S: preoffer create
  alt confirmada
    S-->>C: preoffer created
  else rechazada
    S-->>C: preoffer error con motivo
  end
  C->>H: refresca viewer y sesion para el saldo
```

### Favoritos

Los invitados son redirigidos a `/auth/login`. Un usuario autenticado ve el cambio al instante; si el servicio falla, el estado anterior se restaura.

```mermaid
sequenceDiagram
  participant U as Visitante
  participant B as FavoriteButton
  participant Q as Cache de consulta
  participant S as Server Action
  participant A as Servicio REST
  U->>B: pulsa el corazon
  alt invitado
    B-->>U: redirige a auth login
  else autenticado
    B->>Q: actualizacion optimista
    B->>S: addFavorite o removeFavorite
    S->>A: POST favorites o DELETE favorites id
    alt error
      B->>Q: restaura el valor anterior
      B-->>U: aviso de que no se pudo actualizar
    end
  end
```

## Modelo de datos y contratos

### Tipos principales

```mermaid
classDiagram
  class ListQuery {
    +FilterRef filter
    +PriceRange price
    +string date
  }
  class FilterRef {
    +string type
    +number id
  }
  class PriceRange {
    +number min
    +number max
  }
  class AuctionPage {
    +AuctionItem items
    +number nextPage
    +number count
  }
  class AuctionItem {
    +string uid
    +number id
    +string name
    +number startsAt
  }
  class AuctionDetail {
    +string detailsHtml
    +string termsHtml
    +string videoUrl
    +string dataSheetUrl
  }
  class AuctionKindConfig {
    +string kind
    +string slug
    +string listPath
    +string apiPrefix
    +string filtersPath
  }
  class FilterOptions {
    +Pricing pricing
    +Category categories
  }
  ListQuery --> FilterRef
  ListQuery --> PriceRange
  AuctionPage --> AuctionItem
  AuctionItem <|-- AuctionDetail
```

Notas sobre los tipos:

- `ListQuery.filter` es `null` o una referencia a `company`, `category` o `subcategory` con un `id` entero positivo.
- `ListQuery.date` es una fecha `YYYY-MM-DD` válida en calendario; si no lo es, se descarta.
- `DetailResult` es `found` (con `AuctionDetail`) o `not-found`.
- El orden de claves de `serializeListQuery` es `type`, `id`, `min`, `max`, `date`. Es la clave de caché de la lista.

### Endpoints consumidos (contrato del servicio)

Según `specs/015-subastas/contracts/api.md`, verificado con las rutas usadas en `features/auctions/client.ts`:

| Método y ruta | Uso | Caché o auth |
| --- | --- | --- |
| `GET /products/` | Lista de subastas, con `company`, `category` o `subcategory`, `min`, `max`, `date` y `page` | Data Cache 60 s, etiqueta `auctions:online:list` |
| `GET /categories-filter/` | Opciones de empresa, categoría, subcategoría y rango de precio | Data Cache 60 s, etiqueta `auctions:online:filters` |
| `GET /products/{uid}/` | Detalle de la subasta | Data Cache 60 s, etiqueta `auction:online:{uid}` |
| `GET /products/comments/` | Testimonios | Data Cache 3600 s, etiqueta `auctions:comments` |
| `POST /products/{uid}/visit/` | Registro de visita | Bearer si hay sesión |
| `POST /favorites/` | Agregar favorito con `{"auction": id}` | Bearer |
| `DELETE /favorites/{favoriteId}/` | Quitar favorito | Bearer |
| `GET /products/{uid}/token/` | Credencial del canal de pre-oferta | Bearer; invitado recibe 403 |
| `GET /billing/balance/` | Saldo y estado de sanción | Bearer |

### Route Handlers internos

Según `specs/015-subastas/contracts/route-handlers.md`:

| Método y ruta | Respuesta principal | Notas |
| --- | --- | --- |
| `GET /api/auctions/[slug]/list?…&page=n` | `{ items, nextPage }` con `Cache-Control: public, s-maxage=60, stale-while-revalidate=60` | `page` menor que 2 responde 400; slug desconocido responde 404; fallo del upstream responde 502. |
| `GET /api/auctions/online/favorites` | Mapa de `uid` a id de favorito | Solo con sesión. `force-dynamic`. |
| `GET /api/auctions/online/[uid]/viewer` | Datos del usuario sobre la subasta | `force-dynamic`. Se consulta solo con sesión. |
| `GET /api/auctions/online/[uid]/channel` | Modo `live` con URL `NEXT_PUBLIC_SOCKET_URL/preoffer/{id}/?token=…` | Sin sesión: 403 `unauthenticated`. Con sanción: 403 `sanctioned`. Fallo del upstream: 502 `upstream`. |
| `POST /api/auctions/online/[uid]/visit` | Registro de visita | `force-dynamic`. |
| Server Actions `addFavorite` y `removeFavorite` | `FavoriteResult` | En `features/auctions/actions.ts`. |

### Páginas y metadatos

| Ruta | Archivo | Render | Estado |
| --- | --- | --- | --- |
| `/subastas` | `app/(public)/subastas/page.tsx` | Dinámico (lee `searchParams`) | 200 |
| `/subastas/{uid}` | `app/(public)/subastas/[uid]/page.tsx` | ISR, `revalidate = 60`, `generateStaticParams` vacío | 200 |
| `uid` malformado o no encontrado | misma página | `notFound()` | 404 |
| Error del servicio en la primera render del detalle | `app/(public)/subastas/[uid]/error.tsx` | Error boundary con reintento | 200 con UI de error |
| `/subastas/{uid}/{resto}` | `next.config.ts` | Redirección temporal a `/subastas` | 307 |

Los parámetros de `/subastas` son `type`, `id`, `min`, `max` y `date`. El listado publica título, descripción y datos estructurados de producción. El sitemap incluye el listado y las subastas vigentes (`features/auctions/sitemap.ts`).

### Canal de pre-oferta

Mensajes del servidor al navegador (según `specs/015-subastas/contracts/realtime.md`):

| Tipo | Efecto en el estado |
| --- | --- |
| `preoffer.amount` | Siguiente monto de pre-oferta |
| `preoffer.total` | Total de ofertas |
| `preoffer.participants` | Número de participantes |
| `preoffer.current` | Oferta actual con alias y monto |
| `preoffer.created` | Pre-oferta confirmada; el visitante queda con pre-oferta colocada |
| `preoffer.error` | Error; si el código es `insufficient_balance`, se muestra el diálogo de saldo |

Mensaje del navegador al servidor: `{"type":"preoffer.create"}`, sin monto. Los mensajes desconocidos se ignoran.

## Estados

### Lista: carga adicional

Estados de `ListLoadState` en `auction-list-client.tsx`:

```mermaid
stateDiagram-v2
  [*] --> idle : nextPage no es nulo
  [*] --> done : nextPage es nulo
  idle --> loadingMore : el centinela entra en pantalla
  loadingMore --> idle : llega una pagina con nextPage
  loadingMore --> done : llega la ultima pagina
  loadingMore --> errorMore : falla la pagina
  errorMore --> loadingMore : Reintentar
```

### Canal de pre-oferta

Estados de la conexión (`SocketStatus` en `core/realtime/reconnecting-socket.ts`, y `ChannelStatus` en `use-preoffer-channel.ts`):

```mermaid
stateDiagram-v2
  [*] --> idle
  idle --> connecting : visitante elegible con terminos y subasta iniciada
  connecting --> open : socket abierto
  connecting --> reconnecting : fallo de conexion
  open --> reconnecting : cierre inesperado
  reconnecting --> open : reconexion exitosa
  reconnecting --> failed : demasiados intentos
  failed --> connecting : nuevo intento manual
  open --> closed : el visitante sale del detalle
  closed --> [*]
```

`failed` muestra «No pudimos conectar con la subasta.» con «Reintentar». Mientras reintenta, se muestra «Reconectando…».

## Pruebas

| Ubicación | Cubre |
| --- | --- |
| `features/auctions/__tests__/list-query.test.ts` | `parseListQuery`, `serializeListQuery`, `toApiParams`, `clampPrice` |
| `features/auctions/__tests__/auction-list-empty.test.tsx` | Estados vacíos del listado |
| `features/auctions/__tests__/auction-list-floating-filters.test.tsx` | Burbuja de filtros y «Aplicar» |
| `features/auctions/__tests__/list-pending-boundary.test.tsx` | Estado pendiente de navegación de filtros |
| `features/auctions/__tests__/auction-card.test.tsx`, `relative-time-badge.test.tsx` | Tarjeta compartida y etiqueta de tiempo |
| `features/auctions/__tests__/auction-detail-page.test.tsx`, `auction-detail-shell.test.tsx` | Composición del detalle |
| `features/auctions/__tests__/countdown.test.ts`, `countdown.test.tsx`, `use-countdown.test.tsx` | Cuenta regresiva y paso a estado iniciado |
| `features/auctions/__tests__/preoffer-reducer.test.ts`, `preoffer-card.test.tsx`, `preoffer-footer.test.tsx` | Reducer del canal y tarjeta de pre-oferta |
| `features/auctions/__tests__/terms-dialog.test.tsx`, `terms-acceptance.test.ts`, `terms.test.ts` | Modal de términos y aceptación |
| `features/auctions/__tests__/favorite-button.test.tsx` | Corazón y favoritos |
| `features/auctions/__tests__/technical-sheet.test.tsx`, `detail-panel.test.tsx`, `detail-header.test.tsx` | Paneles y encabezado del detalle |
| `features/auctions/__tests__/gallery*.test.*` | Galería (módulo 045) |
| `features/auctions/__tests__/kinds.test.ts` | Configuración por tipo |
| `app/(public)/subastas/[uid]/__tests__/page.test.tsx`, `error.test.tsx` | Página y error del detalle |
| `e2e/auction-not-found.spec.ts` | Comportamiento 404 de una subasta inexistente |

En la búsqueda no aparecieron tests de los Route Handlers `favorites` ni `channel`.

## Historial de cambios

Resumen de las entradas fechadas del spec (`specs/015-subastas/spec.md`, sección Change log):

- **2026-09-24:** creación del spec a partir del Angular y de un relevamiento GET-only de producción.
- **2026-11-24:** un `uid` desconocido o malformado responde 404 con `notFound()`, no redirige a `/`. Decisión del dueño, dentro del seguimiento del spec 036.
- **2026-11-25:** la tarjeta derecha se parece a la de producción (cuenta regresiva en cuatro cajas, botón de oferta, diálogo centrado). Testimonios como carrusel accesible. Avatar por defecto. La columna derecha del detalle queda pegada al hacer scroll en escritorio (`position: sticky` desde 1200 px).
- **2026-11-25 (040):** la tarjeta compartida es más compacta. La etiqueta del año y estado pasa a la imagen, y las visitas también.
- **2026-11-27:** el filtro se vuelve burbuja flotante con modal; las tablas de descripción y ficha técnica adoptan el mismo estilo; los títulos de las tarjetas van en negrita; la etiqueta de tiempo cambia a un tono lima pastel; el estado vacío se muestra como tarjeta con enlace a la otra modalidad; el pre-oferta usa un modal de términos en lugar de una casilla.
- **2026-11-27 (045):** la galería pasa a ser un bento con carrusel y lightbox a pantalla completa, componente compartido por 015, 016 y 017.

Estas entradas afectan también a los módulos 016 y 017, porque comparten componentes.

## Artefactos SpecKit

- [spec.md](/artefactos/015-subastas/spec)
- [plan.md](/artefactos/015-subastas/plan)
- [research.md](/artefactos/015-subastas/research)
- [data-model.md](/artefactos/015-subastas/data-model)
- [contracts/api.md](/artefactos/015-subastas/contracts/api)
- [contracts/pages.md](/artefactos/015-subastas/contracts/pages)
- [contracts/realtime.md](/artefactos/015-subastas/contracts/realtime)
- [contracts/route-handlers.md](/artefactos/015-subastas/contracts/route-handlers)
- [quickstart.md](/artefactos/015-subastas/quickstart)
- [tasks.md](/artefactos/015-subastas/tasks)
- [checklists/requirements.md](/artefactos/015-subastas/checklists/requirements)
