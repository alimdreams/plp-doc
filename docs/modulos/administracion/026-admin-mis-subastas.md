---
id: 026-admin-mis-subastas
title: 026 · Mis subastas
sidebar_label: 026 · Mis subastas
description: Página privada `/admin/mis-subastas` con la cuadrícula de subastas en las que el postor ha pujado, su última oferta y su resultado.
---

# 026 · Mis subastas

> **Estado:** Implementado · **Rutas:** `/admin/mis-subastas` · **Carpeta de código:** `features/my-auctions`

## Resumen

`/admin/mis-subastas` muestra al postor autenticado todas las subastas en las que ha pujado. Cada subasta aparece como una tarjeta con su tipo (Online, Sobre cerrado o Múltiple), su imagen, su lote, sus contadores de visitas y participantes, su última oferta y una píldora de resultado (ganada o perdida). Reemplaza la pantalla "Mis subastas" de la aplicación Angular heredada.

La lista llega de una sola llamada, sin paginación, filtros ni pestañas. La píldora de resultado aparece en todas las tarjetas y es la única señal de estado: la API devuelve un historial de pujas ya cerrado, no un seguimiento en vivo.

Hay tres comportamientos que no existían en el legado:

- Si la carga falla, se muestra un error con "Reintentar" en lugar de un esqueleto que gira sin fin.
- Un campo que falta en una fila (imágenes, tarifa o tipo desconocido) no rompe la tarjeta: usa un valor por defecto.
- Un importe nulo se muestra como `USD 0.00`, no como "USD" vacío.

La página no tiene modo mock. La lectura va a `GET /my-auctions/` con el token de la cookie `httpOnly`.

## Historias de usuario y requisitos clave

- **US1 (P1), ver mi historial de pujas:** cuadrícula de tarjetas con tipo, imagen, lote, nombre, visitas, ofertas (solo Online), participantes, última oferta y resultado.
- **US2 (P2), ver galería y gestionar favoritos:** la imagen abre una galería cuando hay fotos. El corazón usa el mismo componente de favoritos que las tarjetas públicas.
- **US3 (P1), invitados y sesiones caducadas:** igual que en 021.
- **US4 (P1), lista resistente:** un fallo de red, un 5xx o una fila incompleta no rompe la página.

Requisitos funcionales clave (condensados de `spec.md`):

| Requisito | Resumen |
|---|---|
| FR-003 | Título `Mis subastas | Pasa La Posta`, `noindex, nofollow`, fuera del sitemap. Esqueleto mientras carga. |
| FR-004 | Una sola llamada sin parámetros, lista plana y cuadrícula CSS `minmax(290px,1fr)`. |
| FR-005 | Contenido de la tarjeta: tipo, imagen, `"Lote: {id}"`, nombre (dos líneas), visitas, ofertas (solo Online), participantes, última oferta y resultado. |
| FR-006 | Importes con dos decimales y formato USD. |
| FR-007 | La imagen abre la galería solo si hay al menos una foto. |
| FR-008 | El corazón reutiliza `FavoriteButton` y `useFavoriteToggle` de `features/auctions` sin cambios. |
| FR-009 | Lista vacía: un único estado "No hay resultados". |
| FR-010 | Error: "No pudimos cargar tus subastas en este momento." con "Reintentar" que llama a `router.refresh()`. |
| FR-011 | Mapper defensivo: `auction_media`, `fee` o `type` ausentes usan valores por defecto. |
| FR-015 | El elemento "Mis subastas" del menú de usuario sigue apuntando a esta página. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
|---|---|---|
| Lista plana, sin paginación, pestañas ni filtros. | El legado no tenía ninguno; la píldora de resultado ya cubre la necesidad de estado. | [spec.md, Clarifications](/artefactos/026-admin-mis-subastas/spec) |
| Sin enlace de la tarjeta al detalle de la subasta. | Paridad con el legado; añadirlo es una mejora aparte. | [spec.md, Clarifications](/artefactos/026-admin-mis-subastas/spec) |
| Error con el mismo copy y reintento que en el estado de cuenta (022). | Coherencia entre páginas privadas. | [spec.md, Clarifications](/artefactos/026-admin-mis-subastas/spec) |
| Corazón y galería reutilizados de `features/auctions` (`FavoriteButton`, `GalleryLightbox`). | Un único comportamiento de favoritos en todo el sitio. | `features/my-auctions/components/favorite-heart.tsx` y `gallery-trigger.tsx` |
| Imagen de respaldo: el placeholder público de subasta (`AUCTION_PLACEHOLDER_IMAGE`). | Evita un activo nuevo para un caso poco frecuente. | `features/my-auctions/constants.ts` |
| Tarjeta sin `total_offers` para Sobre cerrado y Múltiple. | El campo solo tiene sentido en subastas Online. | [spec.md, Edge Cases](/artefactos/026-admin-mis-subastas/spec) |

## Arquitectura del módulo

Ruta:

- `app/(admin)/admin/mis-subastas/page.tsx`: Server Component. Lee la sesión, llama a `loadMyAuctions` y renderiza `MyAuctionsPage`. Un `unauthorized` redirige a `/api/auth/expired`.
- `app/(admin)/admin/mis-subastas/loading.tsx`: esqueleto de la cuadrícula.

Feature `features/my-auctions`:

- `index.ts` (público), `server.ts` (`loadMyAuctions`) y `client.ts` (`fetchMyAuctions`, `GET /my-auctions/`).
- `lib/mappers.ts`: convierte cada fila en `MyAuction`. `toFeeLabel`, `toFavoriteId` y la lectura de `is_winner` están aquí.
- `badge.ts`: colores y etiquetas del tipo de subasta.
- `constants.ts`: `CARD_COPY`, `EMPTY_MESSAGE` ("No hay resultados"), `MY_AUCTIONS_ERROR_MESSAGE`, `RETRY_LABEL` y el placeholder de `features/auctions`.
- `types.ts` y `metadata.ts`.
- `components/`: `my-auctions-page.tsx`, `my-auctions-grid.tsx`, `my-auction-card.tsx`, `kind-badge.tsx`, `outcome-pill.tsx`, `gallery-trigger.tsx`, `favorite-heart.tsx`, `my-auctions-empty.tsx`, `my-auctions-error.tsx` y `my-auctions-skeleton.tsx`.

```mermaid
flowchart LR
  R["mis-subastas/page.tsx"] --> S["server.ts loadMyAuctions"]
  S --> C["client.ts fetchMyAuctions"]
  C --> API["GET /my-auctions/"]
  C --> M["lib/mappers.ts"]
  R --> P["MyAuctionsPage"]
  P --> G["MyAuctionsGrid"]
  P --> E["MyAuctionsEmpty o MyAuctionsError"]
  G --> K["MyAuctionCard"]
  K --> KB["KindBadge"]
  K --> OP["OutcomePill"]
  K --> GT["GalleryTrigger"]
  GT --> GL["GalleryLightbox de features/auctions"]
  K --> FH["FavoriteHeart"]
  FH --> FB["FavoriteButton de features/auctions"]
```

## Flujos principales

### Carga de la página

```mermaid
sequenceDiagram
  participant B as Navegador
  participant X as proxy.ts
  participant P as page.tsx
  participant S as server.ts
  participant A as API
  B->>X: GET /admin/mis-subastas
  alt sin sesión
    X-->>B: 307 /auth/login?returnUrl=%2Fadmin%2Fmis-subastas
  else con cookie
    X->>P: continúa
    P->>S: loadMyAuctions(token)
    S->>A: GET /my-auctions/ (Bearer, sin caché)
    alt 401 o 403
      A-->>S: rechazada
      S-->>P: unauthorized
      P-->>B: redirect /api/auth/expired
    else fallo de red o 5xx
      A-->>S: error
      S-->>P: error
      P-->>B: MyAuctionsError con Reintentar
    else éxito
      A-->>S: filas
      S->>S: mapea con valores por defecto
      S-->>P: lista
      P-->>B: cuadrícula de tarjetas
    end
  end
```

### Marcar o quitar un favorito

El corazón delega en `useFavoriteToggle`, que actualiza el estado de forma optimista y muestra su propio aviso si falla.

```mermaid
sequenceDiagram
  participant U as Usuario
  participant H as FavoriteHeart
  participant F as FavoriteButton
  participant API as Accion de favorito
  U->>H: pulsa el corazón
  H->>F: cambia a relleno o vacío al instante
  F->>API: POST para añadir o DELETE para quitar
  alt éxito
    API-->>F: ok
    F-->>U: estado confirmado
  else fallo
    API-->>F: error
    F-->>U: restaura el estado anterior y muestra aviso
  end
```

## Modelo de datos y contratos

Endpoint:

| Método y ruta | Uso | Errores |
|---|---|---|
| `GET /my-auctions/` | Lista completa de subastas del postor, sin paginación. | 401 o 403: sesión caducada. 5xx o cuerpo ilegible: error con "Reintentar". |

Entidad `MyAuction` (`types.ts`): `id`, `name`, `type` (online, sealed o multiple), imagen de portada y galería, `visits`, `total_offers` (solo Online), `participants`, última oferta del postor, etiqueta de tarifa (`feeLabel`), `favoriteId` (si está marcada como favorita) e `isWinner`.

La API no expone una paginación: el mapper trata la respuesta como lista plana. Los nombres de campo se tomaron de las plantillas del legado y se leen de forma tolerante.

### Redirecciones

No hay reglas en `next.config.ts`. Un hijo de `/admin/mis-subastas/<cualquier cosa>` redirige a la página principal con la regla `/admin/mis-subastas/:rest+`, con `permanent: false`.

## Estados

```mermaid
stateDiagram-v2
  [*] --> Cargando
  Cargando --> Con_tarjetas: lista con filas
  Cargando --> Vacio: lista sin filas
  Cargando --> Error: fallo de lectura
  Error --> Cargando: Reintentar (router.refresh)
```

## Pruebas

En `features/my-auctions/__tests__/`:

- `mappers.test.ts` y `badge.test.ts`: mapeo defensivo, tipos y colores.
- `my-auction-card` cubierto por `my-auctions-grid.test.tsx` y `my-auctions-page.test.tsx`.
- `kind-badge.test.tsx`, `outcome-pill.test.tsx`: tipo y resultado.
- `gallery-trigger.test.tsx`: la galería solo se abre con fotos.
- `my-auctions-empty.test.tsx`, `my-auctions-error.test.tsx` y `my-auctions-skeleton.test.tsx`.

Ruta: `app/(admin)/admin/mis-subastas/__tests__/loading.test.tsx`.

## Historial de cambios

- **2026-09-26:** especificación inicial. Las aclaraciones fijaron la lista plana, el copy de error y la reutilización del favorito.
- La especificación describe un mock con subastas de prueba. Según `specs/README.md`, la aplicación no tiene modo mock; esa parte queda como registro histórico. Antes de habilitar el uso real hay que confirmar con una respuesta real de `GET /my-auctions/` que los campos `is_winner` y `liked` existen con esos nombres.

## Artefactos SpecKit

- [spec.md](/artefactos/026-admin-mis-subastas/spec)
- [plan.md](/artefactos/026-admin-mis-subastas/plan)
- [research.md](/artefactos/026-admin-mis-subastas/research)
- [data-model.md](/artefactos/026-admin-mis-subastas/data-model)
- [contracts/actions.md](/artefactos/026-admin-mis-subastas/contracts/actions)
- [contracts/api.md](/artefactos/026-admin-mis-subastas/contracts/api)
- [contracts/pages.md](/artefactos/026-admin-mis-subastas/contracts/pages)
- [quickstart.md](/artefactos/026-admin-mis-subastas/quickstart)
- [tasks.md](/artefactos/026-admin-mis-subastas/tasks)
- [checklists/requirements.md](/artefactos/026-admin-mis-subastas/checklists/requirements)
