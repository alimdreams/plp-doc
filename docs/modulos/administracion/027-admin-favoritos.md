---
id: 027-admin-favoritos
title: 027 · Favoritos
sidebar_label: 027 · Favoritos
description: Página privada `/admin/favoritos` con las subastas marcadas como favoritas, paginación "Ver más" y eliminación desde la propia tarjeta.
---

# 027 · Favoritos

> **Estado:** Implementado · **Rutas:** `/admin/favoritos` · **Carpeta de código:** `features/favorites`

## Resumen

`/admin/favoritos` muestra al postor autenticado todas las subastas que ha marcado como favoritas. Cada favorito se presenta con la misma tarjeta (`AuctionCard`) que las listas públicas de subastas, y el corazón permite quitar el favorito. Reemplaza la pantalla "Favoritos" de la aplicación Angular heredada.

Respecto al legado, esta versión corrige tres puntos:

- **Tipo de subasta correcto:** el legado mostraba todos los favoritos como subastas online, así que un favorito sobre cerrado o múltiple enlazaba a la ruta de detalle equivocada. Aquí cada tarjeta usa su tipo real (`type` 1, 2 o 3; cualquier otro valor se trata como online) y enlaza a su propia ruta de detalle.
- **Eliminación inmediata:** al quitar un favorito, la tarjeta sale de la cuadrícula sin recargar la página. En el legado el corazón cambiaba y la tarjeta quedaba visible hasta recargar.
- **Paginación real:** el legado solo cargaba la primera página. Aquí la primera página llega en el servidor y "Ver más" pide las siguientes por número.

Si la carga falla, se muestra un error con "Reintentar" y no un esqueleto que gira sin fin. La página no tiene modo mock: la lectura va a `GET /favorites/?page=N` con el token de la cookie `httpOnly`.

## Historias de usuario y requisitos clave

- **US1 (P1), ver mis favoritos:** cuadrícula de tarjetas con el mismo aspecto que las listas públicas. Cada tarjeta enlaza a la ruta de detalle de su tipo real.
- **US2 (P1), quitar un favorito desde aquí:** el corazón llama a la misma acción de favorito que las tarjetas públicas (`DELETE /favorites/{id}/`). Si tiene éxito, la tarjeta sale de la cuadrícula; si falla, la tarjeta se queda con su corazón restaurado.
- **US3 (P1), invitados y sesiones caducadas:** igual que en 021.
- **US4 (P1), lista resistente:** un fallo de lectura o una fila sin tipo reconocible no rompe la página.

Requisitos funcionales clave (condensados de `spec.md`):

| Requisito | Resumen |
|---|---|
| FR-003 | Título `Favoritos | Pasa La Posta`, `noindex, nofollow`, fuera del sitemap. |
| FR-004 | Primera página en el servidor (`GET /favorites/?page=1`); cuadrícula de 1, 2, 3 y 4 columnas en 0, 768, 992 y 1200 px; "Ver más" mientras haya `next`. |
| FR-005 | Tipo derivado del campo `type`: 1 online, 2 sobre cerrado, 3 múltiple; cualquier otro valor o ausencia, online. |
| FR-006 | El corazón es siempre interactivo en esta página, también en sobre cerrado (las tarjetas públicas lo ocultan). Su estado inicial sale de la respuesta de la lista. |
| FR-007 | Reutiliza `FavoriteButton` y `useFavoriteToggle` de `features/auctions`. Un favorito quitado sale de la cuadrícula; un fallo lo deja con el corazón restaurado. |
| FR-008 | Lista vacía: un único estado "No hay resultados". |
| FR-009 | Error de lectura: estado de error con reintento. |
| FR-010 | Mapper defensivo: tipo desconocido, online; campos no críticos con los valores de `AuctionCard`. |
| FR-011 | Modo de la API con `FAVORITES_API_MODE`; esa parte del spec está superada (ver historial). |
| FR-014 | El elemento "Mis favoritos" del menú de usuario sigue apuntando a esta página. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
|---|---|---|
| Cada favorito se renderiza con su tipo real, no con el de online del legado. | Evita enlazar a una ruta de detalle equivocada (un 404 probable). | [spec.md, Clarifications](/artefactos/027-admin-favoritos/spec) |
| Corazón interactivo también en sobre cerrado, solo en esta página. | Todo visitante de esta página tiene sesión, y cada tarjeta ya es favorita. | [spec.md, Clarifications](/artefactos/027-admin-favoritos/spec) |
| Eliminar saca la tarjeta de la cuadrícula. | Corrige el legado, que dejaba una tarjeta ya no favorita hasta recargar. | [spec.md, Clarifications](/artefactos/027-admin-favoritos/spec) |
| Paginación con "Ver más" por número (`loadMoreFavorites`). | Usa el envoltorio `{count, next, previous, results}`; el legado ignoraba `next`. | [spec.md, Clarifications](/artefactos/027-admin-favoritos/spec) |
| Cuadrícula de `CollectionCards` con breakpoints fijos. | Coherencia visual con el resto de cuadrículas de subastas. | [spec.md, Clarifications](/artefactos/027-admin-favoritos/spec) |
| No se hace una lectura aparte de favoritos. | Todo elemento de esta lista ya es favorito; el id viene en la respuesta. | [spec.md, Clarifications](/artefactos/027-admin-favoritos/spec) |

## Arquitectura del módulo

Ruta:

- `app/(admin)/admin/favoritos/page.tsx`: Server Component. Lee la sesión, llama a `loadFavoritesPage` y renderiza la página. Un `unauthorized` redirige a `/api/auth/expired`.
- `app/(admin)/admin/favoritos/loading.tsx`: esqueleto de la cuadrícula.

Feature `features/favorites`:

- `index.ts` (público) y `server.ts` (`loadFavoritesPage`).
- `client.ts`: `fetchFavorites(token, page)` (`GET /favorites/?page=N`).
- `actions.ts`: Server Action `loadMoreFavorites({ page })`.
- `lib/mappers.ts`: `mapFavoritesPage`. Convierte cada fila en `FavoriteItem` con `id`, `kind` y el `auction` anidado. `hasNext` se calcula a partir de `next`.
- `constants.ts`: `favoritesQueryKey`, textos y mensajes (`MORE_LABEL`, `MORE_ERROR_MESSAGE`).
- `types.ts` (`FavoriteItem`, `FavoritesPage`) y `metadata.ts`.
- `components/`: `favorites-page.tsx`, `favorites-grid.tsx`, `favorite-card.tsx`, `load-more.tsx`, `favorites-empty.tsx`, `favorites-error.tsx` y `favorites-skeleton.tsx`.

Reutilizados de `features/auctions`: `AuctionCard`, `FavoriteButton`, `AUCTION_KINDS` y `useFavoriteToggle`.

```mermaid
flowchart LR
  R["favoritos/page.tsx"] --> S["server.ts loadFavoritesPage"]
  S --> C["client.ts fetchFavorites"]
  C --> API["GET /favorites/?page=N"]
  C --> M["lib/mappers.ts"]
  R --> P["FavoritesPage"]
  P --> G["FavoritesGrid"]
  P --> E["FavoritesEmpty o FavoritesError"]
  G --> FC["FavoriteCard"]
  FC --> AC["AuctionCard de features/auctions"]
  FC --> FB["FavoriteButton de features/auctions"]
  P --> LM["LoadMore"]
  LM --> A["actions.ts loadMoreFavorites"]
  A --> C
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
  B->>X: GET /admin/favoritos
  alt sin sesión
    X-->>B: 307 /auth/login?returnUrl=%2Fadmin%2Ffavoritos
  else con cookie
    X->>P: continúa
    P->>S: loadFavoritesPage(token)
    S->>A: GET /favorites/?page=1
    alt 401 o 403
      A-->>S: rechazada
      S-->>P: unauthorized
      P-->>B: redirect /api/auth/expired
    else fallo
      A-->>S: error
      S-->>P: error
      P-->>B: FavoritesError con reintento
    else éxito
      A-->>S: página con next
      S-->>P: items y hasNext
      P-->>B: cuadrícula y botón Ver más si hay next
    end
  end
```

### Ver más

```mermaid
sequenceDiagram
  participant U as Usuario
  participant L as LoadMore
  participant A as loadMoreFavorites
  participant API as API
  U->>L: pulsa Ver más
  L->>L: muestra cargando y bloquea el botón
  L->>A: loadMoreFavorites(página siguiente)
  A->>API: GET /favorites/?page=N
  alt éxito
    API-->>A: nuevas filas
    A-->>L: filas nuevas
    L-->>U: añade tarjetas y oculta el botón si no hay next
  else fallo
    A-->>L: error
    L-->>U: MORE_ERROR_MESSAGE
  end
```

### Quitar un favorito

```mermaid
sequenceDiagram
  participant U as Usuario
  participant F as FavoriteButton
  participant API as Accion de favorito
  participant G as Cuadricula
  U->>F: pulsa el corazón lleno
  F->>F: pasa a vacío al instante
  F->>API: DELETE /favorites/{id}/
  alt éxito
    API-->>F: ok
    F->>G: marca la tarjeta como quitada
    G-->>U: la tarjeta sale de la cuadrícula
  else fallo
    API-->>F: error
    F-->>U: el corazón vuelve a lleno y la tarjeta se queda
  end
```

## Modelo de datos y contratos

Endpoint:

| Método y ruta | Uso | Errores |
|---|---|---|
| `GET /favorites/?page=N` | Página de favoritos con `{count, next, previous, results}`. | 401 o 403: sesión caducada. Otro fallo: error con reintento. |

Modelo `FavoriteItem`: `id` (id del favorito, usado para quitarlo), `kind` (`online`, `sealed` o `multiple`) y `auction` (la subasta anidada, mapeada con el mismo formato que las listas públicas).

Eliminación: la misma acción de favorito que usan las tarjetas públicas, que llama a `DELETE /favorites/{id}/`.

### Redirecciones

No hay reglas en `next.config.ts` para esta ruta. Un hijo de `/admin/favoritos/<cualquier cosa>` redirige a la página principal con la regla `/admin/favoritos/:rest+` (`permanent: false`).

## Estados

```mermaid
stateDiagram-v2
  [*] --> Cargando
  Cargando --> Con_tarjetas: primera página con filas
  Cargando --> Vacio: sin favoritos
  Cargando --> Error: fallo de lectura
  Con_tarjetas --> Cargando_mas: pulsa Ver más
  Cargando_mas --> Con_tarjetas: página añadida
  Cargando_mas --> Con_tarjetas: fallo con mensaje
  Con_tarjetas --> Vacio: se quitan todos
  Error --> Cargando: Reintentar
```

## Pruebas

En `features/favorites/__tests__/`:

- `mappers.test.ts`: tipos, valores por defecto y `hasNext`.
- `favorites-page.test.tsx`, `favorites-grid.test.tsx`: cuadrícula y estructura de la página.
- `favorite-card-removal.test.tsx`: eliminación desde la tarjeta.
- `favorites-empty.test.tsx`, `favorites-error.test.tsx` y `favorites-skeleton.test.tsx`.

Ruta: `app/(admin)/admin/favoritos/__tests__/loading.test.tsx`.

## Historial de cambios

- **2026-09-26:** especificación inicial. Las aclaraciones fijaron el tipo real de cada tarjeta, el corazón interactivo, la eliminación inmediata y la paginación "Ver más".
- La especificación describe un mock con dos páginas de favoritos. Según `specs/README.md`, la aplicación no tiene modo mock; esa parte queda como registro histórico. Antes de habilitar el uso real hay que confirmar con una respuesta real de `GET /favorites/` que el campo `type` existe en cada fila; el mapper ya usa `type` del nivel superior o del `auction` anidado como respaldo.

## Artefactos SpecKit

- [spec.md](/artefactos/027-admin-favoritos/spec)
- [plan.md](/artefactos/027-admin-favoritos/plan)
- [research.md](/artefactos/027-admin-favoritos/research)
- [data-model.md](/artefactos/027-admin-favoritos/data-model)
- [contracts/actions.md](/artefactos/027-admin-favoritos/contracts/actions)
- [contracts/api.md](/artefactos/027-admin-favoritos/contracts/api)
- [contracts/pages.md](/artefactos/027-admin-favoritos/contracts/pages)
- [quickstart.md](/artefactos/027-admin-favoritos/quickstart)
- [tasks.md](/artefactos/027-admin-favoritos/tasks)
- [checklists/requirements.md](/artefactos/027-admin-favoritos/checklists/requirements)
