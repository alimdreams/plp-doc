---
id: 043-contenido-sin-javascript
title: 043 · Contenido público en el HTML inicial (sin JavaScript)
sidebar_label: 043 · Contenido sin JavaScript
description: Las páginas públicas muestran su contenido real en la primera respuesta del servidor, sin esqueletos, y los formularios de Quiero vender se renderizan igual con y sin JavaScript.
---

# 043 · Contenido público en el HTML inicial (sin JavaScript)

> **Estado:** Implementado · **Rutas:** `/contacto`, `/como-participar`, `/quienes-somos`, `/quiero-vender/paso/[step]` (y el resto de rutas públicas, revisadas en el barrido) · **Carpeta de código:** `app/(public)/` y `features/want-to-sell/`

## Resumen

Algunas páginas públicas mostraban solo esqueletos de carga a un visitante sin JavaScript y a cualquier rastreador que no ejecute scripts. La causa estaba en los archivos `loading.tsx` de nivel de ruta. Next.js envolvía cada página en un límite Suspense cuyo *fallback* era el esqueleto, y el contenido real llegaba después en un segmento oculto que un script intercambiaba. Sin JavaScript, el esqueleto se quedaba. En el caso de Quiero vender, el formulario de cada paso aparecía solo después de cargar el borrador guardado en `localStorage`. Sin JavaScript, el formulario nunca se veía.

El propietario pidió que el contenido principal de las páginas públicas esté en la primera respuesta HTML, visible e indexable, y que siga funcionando con JavaScript como antes.

Este módulo elimina los cuatro archivos `loading.tsx` públicos, hace que los pasos de Quiero vender rendericen sus formularios en el servidor y en el primer render del cliente, y aplica el borrador después de la hidratación. También elimina los componentes de esqueleto y los marcadores que solo usaban esos archivos.

## Historias de usuario y requisitos clave

- **US1 (P1) — Páginas públicas sin JavaScript:** un visitante sin JavaScript lee el título, el texto y el formulario de `/contacto`, `/como-participar`, `/quienes-somos` y `/quiero-vender/paso/1` sin ver ningún esqueleto.
- **US2 (P1) — Formularios de Quiero vender:** el formulario real aparece en el primer render, y el borrador guardado rellena los valores después de la hidratación, sin errores de hidratación.
- **US3 (P2) — Resto de rutas públicas:** un barrido comprueba que ninguna ruta pública tiene esqueleto en el shell inicial.

Requisitos clave (condensados de `spec.md`):

| Requisito | Resumen |
| --- | --- |
| FR-001, FR-002 | Los `loading.tsx` de `app/(public)/contacto`, `como-participar`, `quienes-somos` y `quiero-vender/paso/[step]` no existen. Los de `(admin)` y `(standalone)` no cambian. |
| FR-003, FR-004 | Los pasos de Quiero vender renderizan su contenido real en el servidor y en el primer render. El borrador se aplica con `reset` después de la hidratación, sin desmontar el formulario solo por eso. |
| FR-005 | HTML del servidor y primer render del cliente idénticos, sin desajuste de hidratación. |
| FR-006 | Validación, acciones del servidor, guarda contra doble envío, reinicio de reCAPTCHA tras un error, botón "Anterior" y reglas de redirección del paso siguen funcionando. |
| FR-007 | Se eliminan los marcadores y esqueletos que solo usaban los archivos retirados. `WantToSellSkeleton` se conserva para el estado "loading" del paso. |
| FR-008 | Ninguna ruta pública tiene `data-slot="skeleton"` antes del primer segmento en streaming. |
| FR-009 | Sin cambios en rutas, datos, etiquetas de caché, catálogo de revalidación ni en el resto del marcado. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Eliminar los `loading.tsx` públicos en lugar de cambiar su contenido. | Sin ellos no hay límite Suspense con esqueleto, y el contenido forma parte del shell. | research y plan, decisión 1 |
| Los formularios de Quiero vender usan valores vacíos (`EMPTY_DRAFT`) en el servidor y en la primera hidratación. | El HTML del servidor debe coincidir con el primer render del cliente. | plan, decisión 2 |
| El borrador de `localStorage` se aplica con `reset` en un efecto, cuando `useDraftHydrated()` es verdadero. | Rellena el formulario sin marcador de posición. | `features/want-to-sell/components/contact-step.tsx`, `assets-step.tsx` |
| En el paso 3, el tipo de persona sale de la cookie `wts_person` (`personTypeHint`) y, tras la hidratación, manda el borrador. El formulario se reinicia con `key` según el tipo. | Una cookie obsoleta no puede dejar un formulario incorrecto. | plan, decisión 3 |
| Sin tipo de persona tras la hidratación, el visitante vuelve al paso 1. | Regla de negocio existente. | spec, US2 escenario 4 |
| Se aceptan respuestas más lentas del primer byte, porque las lecturas ya están en caché. | Antes ya esperaban al mismo contenido en el segmento en streaming. | spec, Assumptions y Risks |

## Arquitectura del módulo

| Archivo | Función |
| --- | --- |
| `app/(public)/contacto/loading.tsx`, `como-participar/loading.tsx`, `quienes-somos/loading.tsx`, `quiero-vender/paso/[step]/loading.tsx` | Eliminados. |
| `app/(public)/{contacto,como-participar,quienes-somos,quiero-vender/paso/[step]}/__tests__/no-loading.test.ts` | Pruebas nuevas que comprueban que el archivo no existe. |
| `app/(public)/quiero-vender/paso/[step]/page.tsx` | Muestra `WantToSellSkeleton` solo cuando el estado del paso es `loading`. |
| `features/want-to-sell/components/contact-step.tsx` | Renderiza el formulario de contacto con `personTypeHint` y aplica el borrador tras la hidratación. |
| `features/want-to-sell/components/assets-step.tsx` | Renderiza el formulario de activos y aplica el borrador tras la hidratación. |
| `features/want-to-sell/components/step-form-layout.tsx` | Elimina `FieldSkeleton` y `StepFormPlaceholder`. |
| `features/want-to-sell/components/fields/asset-checkbox-list.tsx` | Elimina `AssetCheckboxListSkeleton`. |
| `features/want-to-sell/components/want-to-sell-skeleton.tsx` | Se conserva. |
| `features/contact`, `features/participate`, `features/about` | Se eliminan `ContactSkeleton`, `ParticipateSkeleton` y `AboutSkeleton`, con sus pruebas y sus exportaciones en `index.ts`. |

```mermaid
flowchart LR
  R["Solicitud a una ruta publica"] --> P["page.tsx del servidor"]
  P --> C["Contenido cacheado en el servidor"]
  C --> HTML["HTML inicial con contenido real"]
  HTML --> JS{"Hay JavaScript?"}
  JS -->|no| V1["El visitante ve el contenido"]
  JS -->|si| H["Hidratacion con valores vacios"]
  H --> D["useDraftHydrated y reset con el borrador"]
  D --> V2["Formulario con los valores guardados"]
```

## Modelo de datos y contratos

No hay endpoints nuevos ni cambios en contratos. Los datos que usa el flujo de Quiero vender no cambian:

- **Borrador:** `localStorage`, gestionado por `useWantToSellDraft` (zustand con `persist`). Se lee solo en el cliente, tras la hidratación.
- **Cookies httpOnly:** `wts_progress` (paso permitido) y `wts_person` (tipo de persona, pista para el paso 3). Las lee el servidor.

El contrato de la página sin JavaScript (`contracts/no-js-rendering.md`) define qué debe aparecer en el HTML inicial de cada ruta. La especificación, por ejemplo, exige que en `/contacto` estén visibles el encabezado "¡Contáctanos! Estamos para ayudarte" y el formulario de contacto.

## Flujos principales

### Carga sin JavaScript

```mermaid
sequenceDiagram
  participant U as Visitante sin JS
  participant S as Servidor Next
  participant C as Cache de datos
  U->>S: GET /contacto
  S->>C: lee contenido con etiquetas
  C-->>S: contenido cacheado
  S-->>U: HTML inicial con encabezado y formulario
  Note over U: sin esqueleto en el shell
```

### Quiero vender con JavaScript

```mermaid
sequenceDiagram
  participant B as Navegador
  participant S as Servidor Next
  participant L as localStorage
  B->>S: GET /quiero-vender/paso/2
  S->>B: HTML con formulario vacio y cookies leidas
  B->>B: hidratacion con los mismos valores vacios
  B->>L: lee el borrador
  L-->>B: valores guardados
  B->>B: useDraftHydrated es verdadero y reset con el borrador
  Note over B: el formulario muestra los valores sin remontar por el borrador
```

## Estados

Estados del paso de Quiero vender según el borrador y las cookies:

```mermaid
stateDiagram-v2
  [*] --> Servidor
  Servidor --> Hidratado : primer render igual al servidor
  Hidratado --> Aplicado : borrador cargado
  Aplicado --> Listo : formulario con valores guardados
  Aplicado --> SinTipo : paso 3 sin tipo de persona
  SinTipo --> Paso1 : redireccion al paso 1
  Paso1 --> [*]
  Listo --> [*]
```

El estado `loading` del componente de la página muestra `WantToSellSkeleton`. Ese es el único esqueleto que queda, y no aparece en el HTML inicial de las rutas revisadas.

## Pruebas

| Ubicación | Qué cubre |
| --- | --- |
| `app/(public)/{contacto,como-participar,quienes-somos}/__tests__/no-loading.test.ts` y `app/(public)/quiero-vender/paso/[step]/__tests__/no-loading.test.ts` | Que el archivo `loading.tsx` no existe en cada ruta. |
| `app/(public)/preguntas-frecuentes/__tests__/page.test.tsx` y `app/(public)/politica-de-privacidad/__tests__/page.test.tsx` | La misma comprobación de ausencia de `loading.tsx` en las páginas revisadas en el barrido. |
| `features/want-to-sell/__tests__/no-js-render.test.tsx` | Marcado del servidor (`renderToStaticMarkup`), hidratación sin desajuste (`hydrateRoot`) y borrador aplicado tras la hidratación. |
| `quickstart.md` | Barrido manual de rutas públicas sin JavaScript y comprobación en el navegador con y sin JavaScript. |

## Historial de cambios

- **2026-11-25:** especificación creada e implementada. Se eliminan los cuatro `loading.tsx` públicos y los esqueletos `ContactSkeleton`, `ParticipateSkeleton`, `AboutSkeleton`, `FieldSkeleton`, `StepFormPlaceholder` y `AssetCheckboxListSkeleton`. Se añaden entradas de cambio fechadas en `specs/003`, `004`, `005` y `006`.

## Artefactos SpecKit

- [spec.md](/artefactos/043-contenido-sin-javascript/spec)
- [plan.md](/artefactos/043-contenido-sin-javascript/plan)
- [research.md](/artefactos/043-contenido-sin-javascript/research)
- [data-model.md](/artefactos/043-contenido-sin-javascript/data-model)
- [quickstart.md](/artefactos/043-contenido-sin-javascript/quickstart)
- [tasks.md](/artefactos/043-contenido-sin-javascript/tasks)
- [contracts/no-js-rendering.md](/artefactos/043-contenido-sin-javascript/contracts/no-js-rendering)
