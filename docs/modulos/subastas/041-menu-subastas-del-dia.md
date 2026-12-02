---
id: 041-menu-subastas-del-dia
title: 041 · Menú «Subastas del día» cuando está vacío
sidebar_label: 041 · Menú subastas del día
description: Oculta la entrada «Subastas del día» del menú Vehículos mientras la colección de hoy no tiene subastas, sin cambiar la página.
---

# 041 · Menú «Subastas del día» cuando está vacío

> **Estado:** Implementado · **Rutas:** afecta al menú de todas las páginas con cabecera (`(public)` y `(admin)`); la entrada enlaza a `/subastas-del-dia` · **Carpeta de código:** `features/layout` y `features/auctions` (`has-today-auctions.ts`)

## Resumen

El menú **Vehículos** lista tres entradas: «Vehículos seminuevos», «Vehículos siniestrados» y «Subastas del día» (`/subastas-del-dia`). La colección «de hoy» la elige el backend, cambia cada día y a veces está vacía. Cuando lo está, la página muestra «No hay resultados», pero el menú seguía enlazando a ella.

El propietario pidió ocultar la entrada mientras no haya nada que mostrar. La página `/subastas-del-dia` no cambia. La decisión se toma en el servidor, en cada renderizado de los layouts, y reutiliza la misma lectura en caché de la página. Una lectura fallida nunca oculta la entrada.

## Historias de usuario y requisitos clave

- **US1 (P1) — Sin entrada vacía en el menú:** cuando la colección de hoy no tiene subastas, el menú de escritorio y el móvil listan solo «Vehículos seminuevos» y «Vehículos siniestrados». Si hay al menos una subasta, aparecen las tres entradas.
- **US2 (P1) — Un fallo de lectura conserva la entrada:** si la lectura de «hoy» falla, la entrada se mantiene. Si un elemento de menú se queda sin entradas, el elemento completo se elimina (hoy no es posible con los datos actuales).
- **US3 (P2) — Sin coste para la caché:** la comprobación no vuelve dinámicos los layouts públicos ni de administración, no lee cookies y reutiliza `fetchAuctionCollection("today")`.

Requisitos clave (condensados de `spec.md`):

- **FR-001 y FR-002:** la entrada no se renderiza en el mega menú de escritorio ni en el submenú «Vehículos» del menú móvil cuando la colección está vacía.
- **FR-003:** solo una lectura correcta con cero elementos devuelve «sin subastas». Cualquier otro estado conserva la entrada.
- **FR-004:** se reutiliza `fetchAuctionCollection("today")`, con la etiqueta de caché `auctions:collection:today`.
- **FR-005 y FR-006:** el filtro depende de datos (una lista de ids de submenú, no un booleano) y elimina los elementos vacíos.
- **FR-007:** el filtro no muta `NAV_ITEMS`.
- **FR-008:** no cambian la página `/subastas-del-dia`, sus datos, sus rutas ni el resto de entradas.

## Decisiones de diseño

| Decisión | Motivo | Fuente |
|---|---|---|
| Comprobación con `hasTodayAuctions()` en `features/auctions/has-today-auctions.ts`, reexportada desde `server.ts` | Usa la misma lectura cacheada que la página; no necesita endpoint nuevo | research R1 |
| Solo una lectura correcta y vacía oculta la entrada | Un error transitorio no debe quitar la navegación | research R2 |
| El servidor decide el valor y lo pasa como lista `hiddenSubmenuIds` | Evita un store de cliente y un efecto; el primer pintado ya es correcto | research R3 |
| Filtro puro `visibleNavItems(items, hiddenIds)` | Probado de forma aislada y sin mutar la entrada | research R4 |
| Memoización del filtro y un arreglo vacío compartido como valor por defecto | Evita que `NavMenu` entre en un bucle de renderizado por cambio de identidad | research R5 |

## Arquitectura del módulo

- `features/auctions/has-today-auctions.ts`: función `hasTodayAuctions()`. Lee `fetchAuctionCollection("today")` y devuelve `false` solo si el estado es `success` con cero elementos.
- `features/auctions/server.ts`: reexporta `hasTodayAuctions`. Solo lo importan los layouts de `app/`.
- `features/layout/constants.ts`: constante `TODAY_AUCTIONS_SUBMENU_ID` (`"subastas-del-dia"`).
- `features/layout/lib/visible-nav-items.ts`: función `visibleNavItems`, que filtra los submenús ocultos y elimina los elementos que quedan vacíos.
- `features/layout/components/site-header.tsx`: recibe `hiddenSubmenuIds` y lo pasa a `NavMenu` y a `MobileMenu`.
- `features/layout/components/nav-menu.tsx` y `mobile-menu.tsx`: calculan la lista visible con `useMemo` sobre los ids.
- `app/(public)/layout.tsx` y `app/(admin)/layout.tsx`: son asíncronos. Calculan `hiddenSubmenuIds` con `await hasTodayAuctions()` y lo pasan a `SiteHeader`.
- Pruebas: `features/auctions/__tests__/has-today-auctions.test.ts`, `features/layout/__tests__/visible-nav-items.test.ts`, `nav-menu.test.tsx`, `mobile-menu.test.tsx`, `site-header.test.tsx`, y `app/__tests__/site-layouts.test.tsx`.

```mermaid
flowchart LR
  L["Layout publico o admin (servidor)"] --> H["hasTodayAuctions"]
  H --> F["fetchAuctionCollection today (Data Cache)"]
  L --> SH["SiteHeader"]
  SH --> NM["NavMenu escritorio"]
  SH --> MM["MobileMenu"]
  NM --> VI["visibleNavItems"]
  MM --> VI
  VI --> NI["NAV_ITEMS sin mutar"]
```

## Flujos principales

El layout espera a una lectura cacheada por renderizado. Si la colección tiene subastas o la lectura falla, la lista de ids ocultos está vacía. Solo una colección correcta y vacía oculta la entrada.

```mermaid
sequenceDiagram
  participant V as Visitante
  participant L as Layout
  participant H as hasTodayAuctions
  participant C as fetchAuctionCollection
  participant M as Menu
  V->>L: Solicita una pagina publica o de administracion
  L->>H: await hasTodayAuctions
  H->>C: fetchAuctionCollection today
  C-->>H: success con items o error
  H-->>L: true si hay subastas o si fallo la lectura
  L->>M: hiddenSubmenuIds vacio o con subastas-del-dia
  M->>M: visibleNavItems filtra el submenu
  M-->>V: Menu Vehiculos con o sin Subastas del dia
```

## Modelo de datos y contratos

No hay campos nuevos en la API. Se añaden dos valores calculados por renderizado.

| Nombre | Tipo | Significado |
|---|---|---|
| `hasTodayAuctions()` | `Promise<boolean>` | `false` solo para una lectura correcta con cero elementos |
| `hiddenSubmenuIds` | `readonly string[]` | Ids de submenú que no se muestran; por defecto, un arreglo vacío compartido |
| `visibleNavItems(items, hiddenIds)` | `NavItem[]` | Copia de `items` sin las entradas ocultas |

Reglas de contrato:

| Resultado de la lectura | Resultado de la comprobación |
|---|---|
| `success` con elementos | `true` (se muestra la entrada) |
| `success` sin elementos | `false` (se oculta la entrada) |
| Error o cualquier otro estado | `true` (se muestra la entrada) |

Comportamiento del menú **Vehículos**:

| Condición | Escritorio | Móvil |
|---|---|---|
| Sin prop, o lista vacía | Seminuevos, siniestrados y subastas del día | Igual |
| Con `["subastas-del-dia"]` | Seminuevos y siniestrados | Igual |
| Todas las entradas ocultas | El elemento «Vehículos» no se renderiza | Igual |

## Pruebas

- **`visibleNavItems`:** sin ids ocultos, con una entrada oculta, con un elemento que se queda vacío, con elementos sin submenú, con ids desconocidos y comprobación de que no hay mutación.
- **`hasTodayAuctions`:** con un mock de `fetchAuctionCollection` para los tres resultados, y comprobación de que lee `"today"`.
- **Componentes de menú:** `NavMenu`, `MobileMenu` y `SiteHeader`, renderizados con y sin la prop.
- **Layouts:** `app/__tests__/site-layouts.test.tsx` simula `hasTodayAuctions` y comprueba que la prop llega a `SiteHeader` en ambos estados.
- **Navegador (SC-001):** a 1440 px y 375 px, con la colección vacía, la entrada no aparece en ningún menú y la página muestra «No hay resultados».

## Historial de cambios

- **2026-11-25:** especificación creada e implementada. «Subastas del día» se oculta del menú Vehículos (escritorio y móvil) mientras la colección «hoy» esté vacía. Un fallo de lectura conserva la entrada. La comprobación reutiliza `fetchAuctionCollection("today")`.
  - Archivos: `features/auctions/has-today-auctions.ts`, `features/auctions/server.ts`, `features/layout/lib/visible-nav-items.ts`, `features/layout/constants.ts`, `features/layout/components/site-header.tsx`, `features/layout/components/nav-menu.tsx`, `features/layout/components/mobile-menu.tsx`, `app/(public)/layout.tsx`, `app/(admin)/layout.tsx` y sus pruebas.

## Artefactos SpecKit

- [spec.md](/artefactos/041-menu-subastas-del-dia/spec)
- [plan.md](/artefactos/041-menu-subastas-del-dia/plan)
- [research.md](/artefactos/041-menu-subastas-del-dia/research)
- [data-model.md](/artefactos/041-menu-subastas-del-dia/data-model)
- [contracts/nav-menu.md](/artefactos/041-menu-subastas-del-dia/contracts/nav-menu)
- [quickstart.md](/artefactos/041-menu-subastas-del-dia/quickstart)
- [tasks.md](/artefactos/041-menu-subastas-del-dia/tasks)
- [checklists/requirements.md](/artefactos/041-menu-subastas-del-dia/checklists/requirements)
