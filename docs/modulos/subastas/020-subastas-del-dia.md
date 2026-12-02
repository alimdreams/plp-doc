---
id: 020-subastas-del-dia
title: 020 · Subastas del día
sidebar_label: 020 · Subastas del día
description: Página de colección curada de las subastas del día (/subastas-del-dia), tercera configuración de la base de colecciones de 018, con tarjetas por tipo y entrada de menú condicionada.
---

# 020 · Subastas del día

> **Estado:** Implementado · **Rutas:** `/subastas-del-dia` · **Carpeta de código:** `features/auctions` (colecciones y `has-today-auctions.ts`) y `app/(public)/subastas-del-dia`

Este módulo documenta sólo lo que 020 añade sobre la base compartida. La base (lista de tarjetas, filtros en la dirección, favoritos, estado de error, frescura de 60 segundos y los contratos de la API) está descrita en [015-subastas](./015-subastas) y en la especificación de la colección de 018 (`specs/018-vehiculos-seminuevos`). La diferencia con 019 (`/vehiculos-siniestrados`) es que esta colección mezcla tipos de subasta y que añade un control de visibilidad en el menú.

## Resumen

`/subastas-del-dia` migra la página heredada de Angular "Subastas del día". Es la tercera y última colección curada, con las mismas piezas que 018 y 019 y sólo un registro más. A diferencia de las otras dos, en producción está poblada: el 2026-09-25 tenía seis subastas, tres online y tres múltiples, todas con fecha de ese mismo día.

Por eso 020 hace visible en la interfaz lo que la base ya resolvía: cada tarjeta se presenta según su tipo (cuenta regresiva, estadísticas de ofertas y corazón de favoritos de su propia lista) y enlaza a su detalle correspondiente. Además, la entrada "Subastas del día" del menú "Vehículos" se oculta mientras la colección no tiene subastas.

El encabezado es el fijo "Subastas del día", no el título del servicio. La colección no añade lógica de medianoche: el servicio decide qué es "hoy" y la página usa la misma ventana de 60 segundos que las demás listas.

## Historias de usuario y requisitos clave

- **US1 (P1), ver las subastas del día:** banner, encabezado y una tarjeta por item en el orden del servicio; con colección vacía, banner, encabezado y "No hay resultados"; con fallo, mensaje de error y "Reintentar".
- **US2 (P2), acotar por empresa y precio:** el mismo filtro flotante de 019 ("Filtrar subastas", con "Empresa" y "Precio").
- **US3 (P3), favoritos:** igual que las listas (invitado → login; identificado → corazón precargado y alternancia optimista).
- **US4 (P3), SEO:** título `Subastas del día | Pasa La Posta`, descripción de producción, canonical propio y Open Graph.

Requisitos clave (condensados de [spec.md](/artefactos/020-subastas-del-dia/spec)):

| Requisito | Resumen |
|---|---|
| FR-001, FR-002 | Render en servidor; una lectura de la colección `today` sin parámetros. |
| FR-003 | Orden: banner, barra de filtros (sólo con items), encabezado, cuadrícula o estado, registro y marcas. |
| FR-004 | Encabezado fijo "Subastas del día"; el título del servicio no se muestra. |
| FR-005 | Cada tarjeta es la de su tipo y enlaza al detalle de ese tipo; sin fecha de fin combinada. |
| FR-008 a FR-011 | Filtros por empresa y precio (AND), aplicados en el sitio y guardados en la URL. |
| FR-014 | Configuración adicional de la base de 018, sin cambiar `/vehiculos-seminuevos` ni la lógica compartida. |
| FR-017 | Sin lógica de frescura ni de medianoche propia; la ventana compartida es de 60 s. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
|---|---|---|
| Colección curada, no un `AuctionKind` | "Hoy" abarca dos tipos (online y múltiple) y el tipo lo decide cada item. | [spec.md](/artefactos/020-subastas-del-dia/spec) Resolved; [research.md](/artefactos/020-subastas-del-dia/research) R1 |
| Tarjeta y enlace por tipo, sin ventana `end_hour` | Cada tipo mantiene su tarjeta; las múltiples no muestran ofertas ni participantes. | [spec.md](/artefactos/020-subastas-del-dia/spec) Clarifications (map Q2), SC-009 |
| Tipo ausente o desconocido se trata como online | Compatibilidad con el comportamiento heredado. | `auctionKindOfType` en `features/auctions/collection-mappers.ts`; [spec.md](/artefactos/020-subastas-del-dia/spec) FR-005 |
| Sin lógica de medianoche ni frescura propia | El servicio define "hoy". | [spec.md](/artefactos/020-subastas-del-dia/spec) FR-017; [research.md](/artefactos/020-subastas-del-dia/research) R11 |
| Menú: "Subastas del día" oculto si no hay subastas | Evitar un enlace a una página vacía. Un fallo de lectura mantiene el enlace. | Cambio 2026-11-25 (041) en [spec.md](/artefactos/020-subastas-del-dia/spec); `features/auctions/has-today-auctions.ts` |
| Defecto del inicio (todas las pestañas al detalle online) no se corrige aquí | Requiere cambios en la home; queda como seguimiento. | [spec.md](/artefactos/020-subastas-del-dia/spec) Clarifications (map Q6); [research.md](/artefactos/020-subastas-del-dia/research) R7 |
| Encabezado fijo y título del servicio ignorado | Copia uniforme con 018 y 019. | [spec.md](/artefactos/020-subastas-del-dia/spec) FR-004 |

## Arquitectura del módulo

Archivos verificados en el repositorio:

- `app/(public)/subastas-del-dia/page.tsx`: ruta de servidor. Usa `AUCTION_COLLECTIONS.today`, lee la colección y la CTA de inicio en paralelo, monta el banner (`CollectionBanner`), `CollectionListPage`, `RegisterCta` y `BrandsSection`. Exporta `metadata` con `collectionMetadata`.
- `features/auctions/collections.ts`: entrada `today` del registro (`/subastas-del-dia`, endpoint `/today/`).
- `features/auctions/client.ts`: `fetchAuctionCollection("today")`, con caché de 60 s y etiqueta `auctions:collection:today`.
- `features/auctions/collection-mappers.ts`: `mapCollectionItem` y `auctionKindOfType`, que traducen `type` a `AuctionKind`.
- `features/auctions/components/collection/collection-cards.tsx`: cuadrícula que aplica la configuración `AUCTION_KINDS` de cada item.
- `features/auctions/components/auction-card.tsx` y `features/auctions/kinds.ts`: tarjeta y enlace con `auctionDetailUrl(kind, uid)`.
- `features/auctions/components/collection/collection-list-page.tsx`: cáscara compartida con 018 y 019.
- `features/auctions/has-today-auctions.ts`: `hasTodayAuctions()`, que lee la misma colección cacheada.
- `features/layout/lib/visible-nav-items.ts`, `features/layout/components/nav-menu.tsx`, `features/layout/components/mobile-menu.tsx`: ocultan la entrada del submenú cuando `hiddenSubmenuIds` la incluye.
- `features/layout/constants.ts`: entrada del menú con id `subastas-del-dia` (`TODAY_AUCTIONS_SUBMENU_ID`).
- `app/(public)/layout.tsx` y `app/(admin)/layout.tsx`: llaman a `hasTodayAuctions` para componer el menú.

```mermaid
flowchart LR
  P["app/(public)/subastas-del-dia/page.tsx"] --> REG["features/auctions/collections.ts today"]
  P --> CL["features/auctions/client.ts fetchAuctionCollection"]
  CL --> MAP["features/auctions/collection-mappers.ts"]
  CL --> API["Servicio de subastas GET today"]
  P --> LP["collection-list-page.tsx"]
  LP --> CARDS["collection-cards.tsx"]
  CARDS --> AC["components/auction-card.tsx"]
  AC --> KIND["features/auctions/kinds.ts"]
  L["app/(public)/layout.tsx"] --> HT["has-today-auctions.ts"]
  HT --> CL
  L --> VN["visible-nav-items.ts"]
  VN --> NAV["nav-menu.tsx y mobile-menu.tsx"]
```

## Flujos principales

### Carga de la página

```mermaid
sequenceDiagram
  participant B as Navegador
  participant P as PaginaServidor
  participant C as fetchAuctionCollection
  participant S as ServicioSubastas
  participant H as HomeCta
  B->>P: GET subastas-del-dia con query
  P->>C: lee colección today
  C->>S: GET today sin parámetros
  S-->>C: 200 con items mixtos, banners, companies, pricing
  C-->>P: success con AuctionCollection
  P->>H: fetchHomeCta
  H-->>P: registro y marcas
  P->>P: parseCollectionQuery y filterCollectionItems
  P-->>B: HTML con banner, filtros y tarjetas por tipo
```

El servicio recibe siempre la misma petición. Los filtros de empresa y precio se aplican después, en el servidor, y la primera vista llega ya filtrada.

### Clic en una tarjeta según su tipo

```mermaid
flowchart TD
  I["Item de la colección"] --> T{"type del item"}
  T -->|"1 o ausente"| ON["/subastas/uid online"]
  T -->|"2"| SE["/subastas-sobre-cerrado/uid sellado"]
  T -->|"3"| MU["/subastas-multiples/uid múltiple"]
```

Las tres rutas de detalle ya existen (015 a 017). Así se corrige el defecto heredado en el que todas las tarjetas iban al detalle online y los items múltiples no tenían página.

### Visibilidad de la entrada del menú

```mermaid
sequenceDiagram
  participant L as Layout
  participant HT as hasTodayAuctions
  participant C as fetchAuctionCollection
  participant M as Menu
  L->>HT: comprueba si hay subastas hoy
  HT->>C: lee today cacheada
  C-->>HT: success con items o error
  HT-->>L: true si hay items o si la lectura falló
  L->>M: visibleNavItems oculta subastas-del-dia cuando es false
```

La lectura usa la misma entrada de caché que la página, así que no añade una consulta por visita en la ventana de 60 segundos.

## Modelo de datos y contratos

Endpoint de servicio (verificado en [contracts/api.md](/artefactos/020-subastas-del-dia/contracts/api)):

| Método | Ruta | Uso | Notas |
|---|---|---|---|
| GET | `/today/` | Colección del día | Sin parámetros de consulta. Caché de datos de 60 s con etiqueta `auctions:collection:today`. |
| GET | `/today/` con Bearer | Favoritos del usuario | Sólo en modo `live`, sin caché. Se usan `items[].uid` y `items[].liked`. |

Ruta propia del sitio: `GET /api/auctions/collections/today/favorites`, con las mismas respuestas que las otras colecciones (invitado `{}`, identificado `{uid: favoriteId}`, slug desconocido 404).

Tipos de item en la colección (de [data-model.md](/artefactos/020-subastas-del-dia/data-model)):

| `type` | Tipo de subasta | Destino del enlace | Tarjeta |
|---|---|---|---|
| 1 | online (`auctions`) | `/subastas/{uid}` | Ofertas visibles, corazón interactivo. |
| 2 | sellado (`sealed`) | `/subastas-sobre-cerrado/{uid}` | Sin corazón. |
| 3 | múltiple (`multiple`) | `/subastas-multiples/{uid}` | Sin ofertas ni participantes. |
| ausente u otro | online | `/subastas/{uid}` | Como online. |

El tipo 2 está soportado por la base, pero en la especificación se infiere y no se ha observado en producción (R3).

Configuración registrada: `slug` `today`, `path` `/subastas-del-dia`, `endpoint` `/today/`, `heading` `Subastas del día`, `title` `Subastas del día | Pasa La Posta`.

Clases de la configuración y de la colección (de [data-model.md](/artefactos/020-subastas-del-dia/data-model)):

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
  AuctionCollection "1" --> "many" CollectionItem
  AuctionCollectionConfig ..> AuctionCollection : lee
```

## Estados

La página comparte los estados de 019 (`SectionState` con carga, vacío, error y éxito). Lo específico de 020 es el estado de la entrada del menú:

```mermaid
stateDiagram-v2
  [*] --> Visible
  Visible --> Oculta: la colección no tiene subastas
  Oculta --> Visible: la colección vuelve a tener subastas
  Visible --> Visible: la lectura falla
```

Con la colección vacía, la página muestra banner y encabezado con la tarjeta de estado vacío de la base (enlaces a online y múltiple, nunca a sellado), sin barra de filtros.

## Pruebas

Pruebas verificadas en el repositorio:

- `features/auctions/__tests__/collections.test.ts`: registro de `today` y orden `seminuevos`, `siniestrados`, `today`.
- `features/auctions/__tests__/collection-mappers.test.ts`: tipos y envelope.
- `features/auctions/__tests__/has-today-auctions.test.ts`: `hasTodayAuctions` con colección con items, vacía y con fallo.
- `app/__tests__/site-layouts.test.tsx` y `app/(admin)/__tests__/layout.test.tsx`: menú con la entrada oculta o visible.
- `features/layout/__tests__/visible-nav-items.test.ts`, `nav-menu.test.tsx` y `mobile-menu.test.tsx`: filtrado del submenú.
- `features/auctions/__tests__/collection-empty.test.tsx` y `collection-floating-filters.test.tsx`: estados compartidos.

No existe la prueba de página `app/(public)/subastas-del-dia/__tests__` ni el E2E `e2e/subastas-del-dia.spec.ts` que preveía el plan. El fixture de simulador que preveía el plan (`MOCK_TODAY_COLLECTION`) no existe en el repositorio actual, porque la aplicación no tiene modo mock.

## Historial de cambios

| Fecha | Autor | Cambio |
|---|---|---|
| 2026-11-25 | 041, owner | La entrada "Subastas del día" de "Vehículos" se oculta en los menús de escritorio y móvil mientras la colección no tiene subastas. Vuelve cuando la colección las tiene. La comprobación reutiliza la colección cacheada; una lectura fallida mantiene la entrada. |
| 2026-11-27 | owner | Tarjetas online y múltiples con barra superior azul, como las del inicio; las sellado conservan barra oscura. |
| 2026-11-27 | owner | Barra de acento animada absoluta sobre el borde, para que el hover no infle la tarjeta. |
| 2026-11-27 | owner | Títulos de tarjeta en negrita. |
| 2026-11-27 | owner | Barra de tipo animada de 3 px (5 px con hover), sin movimiento con reducción de movimiento. |
| 2026-11-27 | owner | Banner sin padding lateral en el contenedor de la página. |
| 2026-11-27 | owner | El espacio entre banner y encabezado iguala el de encabezado y lista. |
| 2026-11-27 | owner | Encabezado con menos espacio superior e inferior. |
| 2026-11-27 | owner | Opciones del modal en mayúsculas con 13 px y texto que se ajusta en dos líneas. |
| 2026-11-27 | owner | Etiqueta de degradado más saturada, con contraste de texto de al menos 4.5:1. |
| 2026-11-27 | owner | Etiqueta de tiempo con degradado lima pastel a azul claro; punto naranja bajo 24 h. |
| 2026-11-27 | owner | Filtros flotantes "Filtrar subastas" con modal de "Empresa" y "Precio", aplicados con "Aplicar". |
| 2026-11-27 | owner | Estado vacío compartido: icono, mensaje, enlaces y "Limpiar filtros" con filtros activos. |

## Artefactos SpecKit

- [spec.md](/artefactos/020-subastas-del-dia/spec)
- [plan.md](/artefactos/020-subastas-del-dia/plan)
- [research.md](/artefactos/020-subastas-del-dia/research)
- [data-model.md](/artefactos/020-subastas-del-dia/data-model)
- [contracts/api.md](/artefactos/020-subastas-del-dia/contracts/api)
- [contracts/pages.md](/artefactos/020-subastas-del-dia/contracts/pages)
- [contracts/route-handlers.md](/artefactos/020-subastas-del-dia/contracts/route-handlers)
- [quickstart.md](/artefactos/020-subastas-del-dia/quickstart)
- [tasks.md](/artefactos/020-subastas-del-dia/tasks)
- [checklists/requirements.md](/artefactos/020-subastas-del-dia/checklists/requirements)
