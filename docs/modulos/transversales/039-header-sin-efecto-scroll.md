---
id: 039-header-sin-efecto-scroll
title: 039 · Cabecera sin efectos de scroll
sidebar_label: 039 · Cabecera sin efecto scroll
description: La cabecera del sitio es parte normal del documento y se desplaza con la página en móvil y escritorio, sin fijarse, ocultarse ni añadir sombra al hacer scroll.
---

# 039 · Cabecera sin efectos de scroll

> **Estado:** Implementado · **Rutas:** todas las páginas con cabecera del sitio (layouts público y administrativo) · **Carpeta de código:** `features/layout/`, `app/globals.css`

## Resumen

La cabecera del sitio (módulo 002) imitaba el comportamiento de la barra superior de Angular mediante un escuchador de `window:scroll`. Pasados 154 px de desplazamiento, la cabecera pasaba a `sticky` con sombra. Al bajar se ocultaba (`-translate-y-full`) y al subir reaparecía. Mientras estaba visible llevaba el atributo `data-pinned` y publicaba su altura en la variable CSS `--site-header-height`. Así, la columna derecha pegajosa del detalle de subasta en línea (módulo 015) se colocaba debajo de la cabecera.

El propietario pidió que no haya ningún efecto de scroll. La cabecera es parte de la página y se desplaza con el contenido, en móvil y en escritorio. Este módulo quita el comportamiento y todo lo que existía solo para soportarlo.

## Historias de usuario y requisitos clave

- **US1 (P1) — Desplazamiento de una página:** al bajar 600 px y subir 200 px en cualquier página, la cabecera sale de la vista con la página y no reaparece fijada. Con 375 px y 1440 px de ancho, no tiene `data-pinned`, no es `sticky` y no tiene transformación.
- **US2 (P2) — Columna derecha del detalle en línea:** en el detalle de subasta en línea (≥ 1200 px), la columna derecha conserva su propio `position: sticky` a 16 px del borde superior de la ventana.

Requisitos clave (condensados de `spec.md`):

| Requisito | Resumen |
| --- | --- |
| FR-001 | La cabecera no reacciona al scroll en ningún viewport: sin escuchador, sin `sticky` o `fixed`, sin traslación de ocultar y mostrar, y sin sombra ligada al scroll. |
| FR-002 | La cabecera no publica `data-pinned` ni `--site-header-height`. |
| FR-003 | `app/globals.css` elimina la regla `body:has(header[data-pinned]) [data-sticky-right]`. La columna del detalle conserva su desplazamiento `top-4`. |
| FR-004 | Se elimina el hook `useScrollHeader` con su prueba. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Eliminar el hook en lugar de desactivarlo. | Nadie más lo usaba. Dejarlo sería código muerto que el propietario pidió quitar. | research R1 |
| No publicar `--site-header-height`. | Su único lector era la regla CSS de la cabecera fijada. | research R2 |
| La columna del detalle conserva `top-4`. | Sin cabecera fijada, 16 px desde el borde superior de la ventana es el desplazamiento correcto. | research R3 |
| `MobileMenu` se queda como hermano de `<header>`. | Ya no hace falta por la transformación, pero moverlo no cambia nada visible. Solo se corrige el comentario. | research R4 |
| Se mantiene `body { overflow-x: clip }`. | Sigue siendo necesario para que `position: sticky` de la columna funcione. | research R3 |
| Riesgo aceptado: un visitante al final de una página larga debe subir para llegar al menú. | Es una elección explícita del propietario. | plan, Risks |

## Arquitectura del módulo

| Archivo | Cambio |
| --- | --- |
| `features/layout/components/site-header.tsx` | Sin estado de scroll, sin clases `sticky`, `shadow-sm` ni `translate-y-*`, sin `data-pinned` y sin publicar la altura. |
| `features/layout/hooks/use-scroll-header.ts` | Eliminado. |
| `features/layout/__tests__/use-scroll-header.test.ts` | Eliminado. |
| `features/layout/__tests__/site-header.test.tsx` | Prueba nueva: tras eventos de scroll a 600 px y 400 px, el `banner` no tiene `data-pinned` ni las clases prohibidas. |
| `app/globals.css` | Sin la regla de offset para `header[data-pinned]`. Se mantiene `overflow-x: clip` en `body`. |
| `features/auctions/components/detail/auction-detail-shell.tsx` | Sin cambios. Conserva `min-[1200px]:sticky min-[1200px]:top-4`. |

```mermaid
flowchart LR
  L["Layouts publico y admin"] --> SH["SiteHeader (sin estado de scroll)"]
  SH --> HS["HeaderSearch"]
  SH --> NM["NavMenu"]
  SH --> HSE["HeaderSession"]
  SH --> MM["MobileMenu (hermano de header)"]
  SH --> DIM["Capa de atenuado de mega menu"]
  AD["Detalle en linea en 1200 px o mas"] --> RC["Columna derecha sticky top-4"]
  CSS["app/globals.css overflow-x clip en body"] -.-> RC
```

## Modelo de datos y contratos

No hay datos ni endpoints. El criterio de comportamiento de la cabecera se recoge en FR-001 y FR-002 de la especificación. El contrato de la cabecera está en `contracts/site-header.md` (enlazado abajo).

## Flujos principales

### Desplazamiento en una página

```mermaid
sequenceDiagram
  participant V as Visitante
  participant H as Cabecera
  participant D as Documento
  V->>D: scroll hacia abajo 600 px
  D-->>H: se desplaza como parte del flujo normal
  Note over H: sin escuchador de scroll, sin cambio de clases
  V->>D: scroll hacia arriba 200 px
  D-->>H: la cabecera sigue fuera de la vista
  Note over H: no reaparece fijada y no tiene data-pinned
```

### Columna derecha del detalle en línea

En escritorio (≥ 1200 px), la columna derecha es `sticky` con `top-4`. El `body` tiene `overflow-x: clip` para que el `sticky` no se rompa. El resultado es que la tarjeta queda a 16 px del borde superior de la ventana mientras el visitante baja por la página.

## Estados

No hay estados nuevos. La cabecera siempre está en flujo normal. El menú móvil y la capa de atenuado del mega menú siguen funcionando como antes (Edge Cases de la especificación).

## Pruebas

| Ubicación | Qué cubre |
| --- | --- |
| `features/layout/__tests__/site-header.test.tsx` | Tras scroll a 600 px y 400 px, el `banner` no tiene `data-pinned`, `sticky`, `shadow-sm`, `translate-y-0` ni `-translate-y-full`. Es una prueba de contrato, porque jsdom no calcula el diseño. |
| Verificación manual (`quickstart.md`, §2) | Posición real de la cabecera a 375 px y 1440 px en el navegador. |

## Historial de cambios

- **2026-11-25:** especificación creada e implementada. Se eliminaron el comportamiento de scroll (`useScrollHeader`, `data-pinned`, `--site-header-height`) y la regla de offset de `app/globals.css`. Archivos: `features/layout/components/site-header.tsx`, `features/layout/hooks/use-scroll-header.ts` (eliminado) y su prueba, y `app/globals.css`.

## Artefactos SpecKit

- [spec.md](/artefactos/039-header-sin-efecto-scroll/spec)
- [plan.md](/artefactos/039-header-sin-efecto-scroll/plan)
- [research.md](/artefactos/039-header-sin-efecto-scroll/research)
- [data-model.md](/artefactos/039-header-sin-efecto-scroll/data-model)
- [quickstart.md](/artefactos/039-header-sin-efecto-scroll/quickstart)
- [tasks.md](/artefactos/039-header-sin-efecto-scroll/tasks)
- [contracts/site-header.md](/artefactos/039-header-sin-efecto-scroll/contracts/site-header)
