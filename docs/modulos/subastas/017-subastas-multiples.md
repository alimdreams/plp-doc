---
id: 017-subastas-multiples
title: 017 · Subastas múltiples
sidebar_label: 017 · Subastas múltiples
description: Listado y ficha de subastas múltiples (lotes), con tarjeta de cuenta regresiva, favoritos, visitas y acceso a la sala en vivo.
---

# 017 · Subastas múltiples

> **Estado:** Implementado · **Rutas:** `/subastas-multiples`, `/subastas-multiples/[uid]` · **Carpeta de código:** `features/auctions` (tipo `multiple`)

## Resumen

Las subastas múltiples son subastas con varios lotes que se presentan al visitante como una ficha de vista previa. Esta funcionalidad migra desde Angular la ruta `subastas-multiples`: el listado en `/subastas-multiples` y la ficha estática en `/subastas-multiples/[uid]`.

El módulo no crea una pieza nueva. Reutiliza la base compartida de [015-subastas](./015-subastas) (shell de listado, filtros, tarjeta, shell de detalle, favoritos, contador de visitas, metadatos y sitemap) y añade el tipo `multiple` a esa base. Lo específico de este módulo es:

- la configuración del tipo `multiple` y su variante de tarjeta (sin contadores de ofertas ni participantes, con corazón interactivo);
- la tarjeta derecha `MultipleCard`, con cuenta regresiva que cambia a "Participar Ahora" a partir de 60 segundos antes del inicio;
- el flujo de "Participar Ahora", que hoy comprueba sesión, saldo y términos de la empresa antes de entrar a la sala en vivo (documentada en los módulos 028 y 029).

Este documento describe solo lo que 017 añade o cambia. Para el detalle de la base compartida, consulte [015-subastas](./015-subastas).

## Historias de usuario y requisitos clave

- **US1 (P1) — Explorar y filtrar subastas múltiples:** el visitante ve el listado con el encabezado `Subastas Múltiple`, filtra por empresa, categoría, precio o fecha y pide más resultados con scroll. Los filtros del tipo `multiple` se muestran en una burbuja flotante con modal (cambio del 2026-11-27).
- **US2 (P1) — Ver la ficha de vista previa:** el visitante ve la galería, las pestañas de descripción y ficha técnica, los testimonios y una tarjeta derecha informativa, igual para invitados y para usuarios con sesión. No aparece el carrusel de promociones.
- **US3 (P1) — Cuenta regresiva y salto a la sala:** a 60 segundos o menos del inicio (o si el inicio ya pasó al cargar), la cuenta regresiva desaparece y aparece "Participar Ahora".
- **US4 (P2) — Favoritos:** el corazón de la tarjeta y de la ficha alterna el favorito. Un invitado va a `/auth/login`.
- **US5 (P3) — Motores de búsqueda y enlaces compartidos:** título, descripción, canónica, vista previa social y JSON-LD del listado.

Requisitos clave del [spec.md](/artefactos/017-subastas-multiples/spec):

| Requisito | Resumen |
|---|---|
| FR-001 a FR-003 | Listado con el mismo comportamiento que 015, tarjeta multiple y JSON-LD del listado. |
| FR-004 a FR-006 | Ficha con el shell de 015 sin promociones, cabecera solo con visitas y una tarjeta derecha única. |
| FR-007 y FR-008 | Cambio a estado iniciado a 60 segundos y "Participar Ahora" con una sola navegación por pulsación. |
| FR-009 | Sin preoferta, formulario sellado, conexión en tiempo real ni consulta de saldo dentro de la ficha. |
| FR-010 y FR-015 | Corazón según 015 y retorno desde el login a la misma ficha (sin `returnUrl`). |
| FR-016 | No se reproducen defectos heredados de Angular (redondeo hacia arriba de días, HTML sin sanear, nulos sin control). |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
|---|---|---|
| Añadir el tipo `multiple` a `AUCTION_KINDS` en lugar de crear un módulo nuevo | El shell, el filtro, la tarjeta y los favoritos ya son genéricos por tipo | [research.md](/artefactos/017-subastas-multiples/research) R1 |
| Vista derecha única para invitados y usuarios con sesión | Producción no distingue variantes para este tipo | [spec.md](/artefactos/017-subastas-multiples/spec) Clarificaciones; FR-006 |
| Viewer propio y mínimo (`{status, favoriteId}`) | No hay concepto de situación, oferta ni sanción en este tipo | [data-model.md](/artefactos/017-subastas-multiples/data-model) §3; R5 |
| Ficha ISR con `revalidate = 60` y `generateStaticParams` vacío | Mismo patrón que 015 y 016 | [research.md](/artefactos/017-subastas-multiples/research) R2 |
| Uid desconocido o malformado responde 404 con `notFound()`, no redirección a `/` | Decisión del propietario del 2026-11-24 (espec. 036) para evitar soft 404 | Cabecera de [spec.md](/artefactos/017-subastas-multiples/spec) y [contracts/pages.md](/artefactos/017-subastas-multiples/contracts/pages) |
| `showPromotions` desactivado en la ficha | Producción nunca muestra promociones para este tipo, aunque haya banners | [data-model.md](/artefactos/017-subastas-multiples/data-model) §4; R1 |
| "Participar Ahora" sin pedir `returnUrl` al login | La ruta de login de plp-fend no lee ese parámetro | [spec.md](/artefactos/017-subastas-multiples/spec) Clarificaciones |
| Precio base sin etiqueta y moneda forzada a `USD` solo en la tarjeta derecha | Paridad con el valor fijo de producción | [data-model.md](/artefactos/017-subastas-multiples/data-model) §2 y §4 |
| Acceso a la sala con comprobación previa (`requestMultipleEntry`) | Añadido por el módulo 028: saldo y aceptación de términos de la empresa | [028](/artefactos/028-multiple-terms-conditions/spec) |

## Arquitectura del módulo

Archivos de 017 (verificados en el repositorio):

- `app/(public)/subastas-multiples/page.tsx`: listado dinámico. Lee `searchParams`, pide filtros y la primera página, y publica `MULTIPLE_AUCTIONS_JSON_LD`.
- `app/(public)/subastas-multiples/[uid]/page.tsx`: ficha ISR. Valida el uid, lee el detalle y los testimonios, y usa `MultipleDetailPage`. Expone `generateMetadata`.
- `app/(public)/subastas-multiples/[uid]/error.tsx`: error de la ficha (reutiliza la interfaz de 015).
- `features/auctions/kinds.ts`: configuración de `AUCTION_KINDS.multiple` (ruta del listado, prefijo de API `/multiple` y opciones de tarjeta).
- `features/auctions/components/multiple/multiple-detail-page.tsx`: componente de servidor. Compone `AuctionDetailShell` (sin promociones), `DetailStats` con diseño `multiple` y `MultipleCard`.
- `features/auctions/components/multiple/multiple-card.tsx`: cliente. Cuenta regresiva, corazón y `ParticipateButton`.
- `features/auctions/components/multiple/participate-button.tsx`: cliente. Decide el destino según la sesión y el slug de la empresa.
- `features/auctions/hooks/use-multiple-viewer.ts`: consulta del favorito del usuario (`useQuery`, solo con sesión).
- `features/auctions/hooks/use-participation.ts`: flujo de comprobación, términos y entrada a la sala.
- `features/auctions/lib/multiple-entry.ts`: `requestMultipleEntry`, consulta de acceso a la sala. Nunca lanza error.
- `features/auctions/writes.ts`: `fetchMultipleViewer`, `fetchMultipleAllowed`, `postVisit` (con `apiPrefix`) y `fetchListFavorites` (con tipo).
- `features/auctions/types.ts`: tipo `MultipleViewer`.
- `app/api/auctions/multiple/[uid]/viewer/route.ts`, `app/api/auctions/multiple/[uid]/visit/route.ts` y `app/api/auctions/multiple/favorites/route.ts`: Route Handlers propios de 017.
- `app/api/auctions/multiple-rooms/[slug]/allowed/route.ts`: Route Handler de acceso a la sala (módulo 028).
- `app/(standalone)/sala-subasta-multiple/[slug]/page.tsx`: destino de "Participar Ahora". La sala está implementada en `features/multiple-auction-room` (módulo 029).

Piezas compartidas que 017 reutiliza o generaliza (sin repetir su detalle, véase [015-subastas](./015-subastas)): `AuctionListPage`, `AuctionCard`, `Countdown` y `useCountdown`, `FavoriteButton` y `useFavoriteToggle`, `useListFavorites` (ahora con parámetro `slug`), `RightCard` y `CardSummary` (la etiqueta de oferta es opcional), `auctionListMetadata` y `auctionDetailMetadata`, y `app/sitemap.ts` (tercera lectura en paralelo).

```mermaid
flowchart LR
  L["app/(public)/subastas-multiples/page.tsx"] --> AL["AuctionListPage kind multiple"]
  D["app/(public)/subastas-multiples/[uid]/page.tsx"] --> MDP["MultipleDetailPage"]
  MDP --> ADS["AuctionDetailShell showPromotions false"]
  MDP --> MC["MultipleCard"]
  MC --> MV["useMultipleViewer"]
  MC --> PB["ParticipateButton"]
  PB --> UP["useParticipation"]
  UP --> ME["requestMultipleEntry"]
  ME --> RA["app/api/auctions/multiple-rooms/slug/allowed"]
  MV --> RV["app/api/auctions/multiple/uid/viewer"]
  AL --> RF["app/api/auctions/multiple/favorites"]
  MC --> RVS["app/api/auctions/multiple/uid/visit"]
  RV --> WR["features/auctions/writes.ts"]
  RF --> WR
  RVS --> WR
  RA --> WR
  WR --> API["API upstream /multiple"]
  UP --> ROOM["sala-subasta-multiple slug"]
```

## Flujos principales

### Carga del listado y de la ficha

El listado es dinámico (depende de `searchParams`). La ficha es ISR de 60 segundos, así que el HTML es el mismo para todos. Las partes de cada usuario se piden después, en el cliente.

```mermaid
sequenceDiagram
  participant V as Visitante
  participant S as Servidor Next
  participant API as API upstream
  participant BFF as Route Handlers
  V->>S: GET subastas-multiples uid
  S->>API: GET multiple uid cache 60 s
  S->>API: GET products comments
  S-->>V: HTML con la ficha y la tarjeta
  alt sesion iniciada
    V->>BFF: GET multiple uid viewer
    BFF->>API: GET multiple uid con Bearer
    BFF-->>V: favoriteId o guest
  end
  V->>BFF: POST multiple uid visit
  BFF->>API: POST multiple uid visit
  BFF-->>V: 204 sin bloquear la ficha
```

Si el detalle devuelve 404, la página llama a `notFound()`. Cualquier otro fallo lanza un error: en ISR se mantiene la última página válida y en el primer render se muestra el error.

### Carga del listado con filtros

El listado usa `parseListQuery` y `clampPrice`, y lee filtros y página 1 en servidor. Las filas siguientes y el estado de favoritos llegan en cliente. El corazón usa `useListFavorites(serializedQuery, page, "multiple")`, que consulta `/api/auctions/multiple/favorites`.

### Entrada a la sala con "Participar Ahora"

Cuando la tarjeta pasa a estado iniciado, `ParticipateButton` decide según la sesión y el slug de la empresa:

- sesión pendiente: marcador vacío de la misma altura;
- invitado: enlace a `/auth/login`;
- sesión iniciada sin slug de empresa: elemento `span` con `aria-disabled`;
- sesión iniciada con slug: botón que ejecuta `useParticipation`.

```mermaid
sequenceDiagram
  participant V as Visitante
  participant B as ParticipateButton
  participant H as useParticipation
  participant BFF as Route Handler allowed
  participant API as API upstream
  participant T as Dialogo de terminos
  V->>B: pulsa Participar Ahora
  B->>H: press
  H->>BFF: GET multiple-rooms slug allowed
  BFF->>API: GET multiple slug allowed con Bearer
  API-->>BFF: has_balance
  BFF-->>H: ok con hasBalance o guest
  alt invitado
    H->>V: redirige a login
  else sin saldo o error
    H-->>V: AlertDialog de bloqueo
  else terminos pendientes hoy
    H->>T: muestra terminos de la empresa
    V->>T: acepta
    T->>H: resolve aceptado
    H->>V: router push sala-subasta-multiple slug
  else terminos ya aceptados
    H->>V: router push sala-subasta-multiple slug
  end
```

El candado `lock` (un `useRef`) impide que una doble pulsación produzca más de una navegación. La comprobación de términos se guarda en el cliente con `recordAcceptance` para el día actual.

### Favorito de la ficha

`MultipleCard` pasa `favoriteId` de `useMultipleViewer` a `FavoriteButton` con `target={{ kind: "viewer", uid, slug: "multiple" }}`. Solo se consulta el viewer con sesión iniciada; un viewer `guest` reinicia la sesión del encabezado y un error muestra el aviso de `AUCTION_COPY.viewerError`.

## Modelo de datos y contratos

Tipos clave (verificados en el código):

- `MultipleViewer`: `{status: "guest"}` o `{status: "authenticated", favoriteId: number | null}`.
- `MultipleCardAuction`: `RightCardAuction` más `company`. `toMultipleCardAuction` fuerza `currency` a `USD` solo para la tarjeta derecha.
- `MultipleEntry` (`features/auctions/lib/multiple-entry.ts`): `{status: "ok", hasBalance}`, `{status: "guest"}` o `{status: "failed"}`.
- `RawAuctionItem.end_hour`: campo que llega del servidor y que no se usa en la interfaz.

### Endpoints propios (Route Handlers)

| Método y ruta | Respuesta | Notas |
|---|---|---|
| `GET /api/auctions/[slug]/list` | Lista paginada | Compartido con 015; `slug` `multiple` resuelve por la configuración del tipo. |
| `GET /api/auctions/multiple/[uid]/viewer` | `{status: "guest"}` o `{status: "authenticated", favoriteId}` | Siempre `force-dynamic` y `no-store`. Un fallo upstream responde 502 según el contrato. |
| `POST /api/auctions/multiple/[uid]/visit` | 204 | Un fallo solo se registra en el log. |
| `GET /api/auctions/multiple/favorites` | `{[uid]: favoriteId}` | Guest, fallo o 401/403 responden `{}`. |
| `GET /api/auctions/multiple-rooms/[slug]/allowed` | `ok` con `hasBalance`, `guest` o error | Lo usa la entrada a la sala (módulo 028). |

Detalle de los contratos: [contracts/route-handlers.md](/artefactos/017-subastas-multiples/contracts/route-handlers).

### Endpoints upstream que consume el tipo `multiple`

| Llamada | Uso |
|---|---|
| `GET /multiple/` | Listado y favoritos del listado (con Bearer). |
| `GET /categories-filter/multiple/` | Opciones de filtro, con etiqueta de caché `auctions:multiple:filters`. |
| `GET /multiple/{uid}/` | Detalle (ISR) y `liked` del viewer (con Bearer). |
| `POST /multiple/{uid}/visit/` | Contador de visitas. |
| `GET /multiple/{slug}/allowed/` | Saldo para entrar a la sala (con Bearer, `has_balance`). |

Detalle de los contratos: [contracts/api.md](/artefactos/017-subastas-multiples/contracts/api). El contrato describe un selector `AUCTIONS_API_MODE` que ya no existe en el código de `features/auctions` (no aparece en `writes.ts`); las llamadas de escritura y de Bearer van directamente al servicio configurado.

## Estados

La tarjeta derecha tiene dos estados visibles. El paso de uno a otro es automático.

```mermaid
stateDiagram-v2
  [*] --> Contando
  Contando --> Iniciada: 60 segundos o menos, o ya pasó al cargar
  Iniciada --> [*]
```

El estado de la pulsación de "Participar Ahora" es un hook independiente de la tarjeta:

```mermaid
stateDiagram-v2
  [*] --> Inactivo
  Inactivo --> Comprobando: pulsa
  Comprobando --> Login: invitado
  Comprobando --> Bloqueado: sin saldo o error
  Comprobando --> Terminos: faltan terminos de hoy
  Comprobando --> Entrando: terminos ya aceptados
  Terminos --> Entrando: acepta
  Terminos --> Inactivo: cancela
  Bloqueado --> Inactivo: cierra
  Entrando --> [*]
  Login --> [*]
```

`busy` es verdadero en `Comprobando` y `Entrando`. Durante ese tiempo el botón tiene `aria-busy` y no recibe eventos del puntero.

## Pruebas

Archivos de prueba que existen en el repositorio:

- `features/auctions/__tests__/multiple-detail-page.test.tsx`: composición de la ficha.
- `features/auctions/__tests__/multiple-card-compact.test.tsx`: tarjeta derecha y corazón.
- `features/auctions/__tests__/participate-button.test.tsx`: ramas de sesión y de slug.
- `features/auctions/__tests__/multiple-entry.test.ts`: lectura de `requestMultipleEntry`.
- `features/auctions/__tests__/favorite-button.test.tsx`: corazón compartido.
- `app/(public)/subastas-multiples/[uid]/__tests__/page.test.tsx` y `error.test.tsx`: página y error de la ficha.
- `app/api/auctions/multiple/[uid]/visit/__tests__/route.test.ts`, `…/lot/__tests__/route.test.ts`, `…/scheduled-visit/__tests__/route.test.ts` y `…/visit-availability/__tests__/route.test.ts`.
- `app/(standalone)/sala-subasta-multiple/[slug]/__tests__/page.test.tsx`, y las pruebas de `features/multiple-auction-room/__tests__/` (módulo 029).

No hay en el repositorio la prueba E2E `e2e/subastas-multiples.spec.ts` que prevé el plan. La única prueba E2E relacionada es `e2e/sala-subasta-multiple-live.spec.ts`, que corresponde a la sala.

## Historial de cambios

- **2026-11-24** (propietario, espec. 036): un uid desconocido, eliminado o malformado responde 404 con `notFound()`, sin redirección a `/`. La cabecera de la especificación y de los contratos indica esta sustitución.
- **2026-11-25** (propietario): los componentes compartidos recibieron los cambios de 015 (cajas de cuenta regresiva, radio de tarjeta, texto, sombra y etiqueta de comisión en color lima). La sala conserva su icono de oferta centrado. Commit `bca3725`.
- **2026-11-27** (propietario, varias entradas): cambios de estilo y de estructura compartidos por 015, 016 y 017:
  - la barra de color superior de las tarjetas online y múltiples es azul claro, y la animación de borde se hace con posición absoluta;
  - los filtros de `/subastas-multiples` pasan a una burbuja flotante con modal de "Aplicar" y "Limpiar"; `/subastas` y el sobre cerrado mantienen la barra;
  - los listados vacíos muestran un estado vacío real (sin filtros se ocultan los filtros y se sugiere el otro tipo; con filtros se ofrece "Limpiar filtros");
  - las tablas de "Descripción" y "Ficha técnica" tienen bordes y columna de etiquetas con ancho fijo;
  - la cabecera de la ficha agrupa logo, separador y estadísticas en una fila desde 768 px;
  - la galería se reemplaza por la del módulo 045 (commit `1b91038`);
  - la tarjeta derecha es compacta: sin texto visible "Inicia en:" (se mantiene como nombre accesible), y "Participar Ahora" es la última fila de la tarjeta, con texto de 18 px (23 px desde 1400 px);
  - el título de las tarjetas es en negrita.

## Artefactos SpecKit

- [spec.md](/artefactos/017-subastas-multiples/spec): especificación, historias, requisitos y registro de cambios.
- [plan.md](/artefactos/017-subastas-multiples/plan): plan de implementación y tabla de constitución.
- [research.md](/artefactos/017-subastas-multiples/research): decisiones R1 a R10.
- [data-model.md](/artefactos/017-subastas-multiples/data-model): tipos, tabla de estados y fixtures planificados.
- [contracts/api.md](/artefactos/017-subastas-multiples/contracts/api): llamadas upstream.
- [contracts/pages.md](/artefactos/017-subastas-multiples/contracts/pages): rutas, metadatos y copys.
- [contracts/route-handlers.md](/artefactos/017-subastas-multiples/contracts/route-handlers): Route Handlers y claves de consulta.
- [quickstart.md](/artefactos/017-subastas-multiples/quickstart): comprobaciones manuales.
- [tasks.md](/artefactos/017-subastas-multiples/tasks): tareas.
- [checklists/requirements.md](/artefactos/017-subastas-multiples/checklists/requirements): lista de verificación de requisitos.

Módulos relacionados: [015-subastas](./015-subastas) (base compartida), [028](/artefactos/028-multiple-terms-conditions/spec) (términos y acceso a la sala) y [029](/artefactos/029-sala-subasta-multiple/spec) (sala en vivo).
