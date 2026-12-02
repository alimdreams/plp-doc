---
id: 042-animaciones
title: 042 · Animaciones del sitio (módulo compartido)
sidebar_label: 042 · Animaciones
description: Módulo compartido de animaciones con Motion (menús de escritorio y móvil) que centraliza muelles, duraciones y variantes, y respeta la preferencia de movimiento reducido.
---

# 042 · Animaciones del sitio (módulo compartido)

> **Estado:** Implementado (pendiente de decisión del propietario sobre `layout` y `domMax`, tarea T049) · **Rutas:** menús de cabecera de todas las páginas con cabecera (submenús «Subastas» y «Vehículos» en escritorio, menú móvil) · **Carpeta de código:** `shared/animations/`, `app/providers.tsx`, `features/layout/components/nav-menu.tsx` y `mobile-menu.tsx`

## Resumen

Los menús de la cabecera (escritorio: «Subastas» y «Vehículos»; móvil: menú completo y submenús) cambiaban de forma brusca, o se desvanecían con una sola transición CSS `transition-all duration-200`. El propietario pidió un movimiento fluido.

El movimiento no es exclusivo del menú. Cualquier parte de la página puede necesitar una entrada, una aparición escalonada o un indicador que gire. Por eso las clases y las reglas de tiempo viven en un solo módulo, `shared/animations/`, y el menú es su primer consumidor. Los componentes del menú no tienen clases de transición escritas a mano para sus partes animadas.

El motor es **Motion** (`motion` 14.14.0, con la API de React desde `motion/react`). La versión inicial con clases CSS se sustituyó por Motion tras la retroalimentación del propietario (2026-11-25). Las cifras de CSS de la especificación original quedan superadas por las de este documento.

## Historias de usuario y requisitos clave

- **US1 (P1) — Panel de escritorio:** el panel baja y aparece con un muelle críticamente amortiguado. Al cerrar, permanece montado mientras sale (`EXIT`, 150 ms) y después se retira.
- **US2 (P1) — Tarjetas en cascada:** al abrir, las tarjetas aparecen una tras otra con `cascadeItem` y `cardRow`. Al cerrar salen juntas, sin escalonado.
- **US3 (P1) — Cambio de elemento con el menú abierto:** el panel no se cierra ni se vuelve a crear. Las tarjetas antiguas salen y las nuevas aparecen en cascada.
- **US4 (P2) — Chevron:** el indicador del elemento abierto gira 180 grados (`rotateOnOpen`).
- **US5 (P1) — Submenú móvil:** entra desde la derecha (`slideView`, con un desplazamiento de 32 px y opacidad). «Regresar» lo devuelve por la izquierda. El diálogo se desvanece (`fadeIn`).
- **US6 (P1) — Movimiento reducido:** con `prefers-reduced-motion`, los cambios de estado son instantáneos en lo que respecta al movimiento (`MotionConfig reducedMotion="user"`).
- **US7 (P2) — Reutilización:** otra parte de la página importa los presets y el escalonado desde `@shared/animations`, sin escribir clases de transición.

Requisitos clave (condensados de `spec.md`):

| Requisito | Resumen |
| --- | --- |
| FR-001, FR-002 | El módulo vive en `shared/animations/` y se importa con `@shared/animations`. `MotionProvider` usa `LazyMotion` con `domAnimation` en modo estricto y `MotionConfig reducedMotion="user"`. Los elementos animados son `m.*`, nunca `motion.*`. |
| FR-003 | Tiempos desde `transitions.ts`: `SPRING_PANEL` y `SPRING_ITEM` (críticamente amortiguados), `EXIT` (150 ms, `easeIn`) y `STAGGER` (70 ms entre tarjetas y 80 ms antes de la primera). |
| FR-004, FR-006 | El panel de escritorio usa `AnimatePresence` con `dropdownPanel`. Mientras sale, es `inert`, `aria-hidden` y `data-state="closed"`. Las tarjetas siguen la presencia del panel. |
| FR-005 | La fila de tarjetas se identifica por el id del elemento dentro de `AnimatePresence mode="popLayout"`. |
| FR-007 | El chevron usa `rotateOnOpen`, con `data-state="open"` o `"closed"` en el elemento que gira. |
| FR-008, FR-009, FR-010 | El diálogo móvil usa `fadeIn`. Las vistas móviles usan `AnimatePresence mode="wait"` con `slideView` y `custom` para la dirección. Las tarjetas del submenú usan `cardRow` y `cascadeItem`. |
| FR-011 | Con movimiento reducido se desactivan las transformaciones. Las opacidades pueden mantenerse. |
| FR-012 | El cierre al cambiar de ruta, el bloqueo de scroll, el cierre al hacer clic fuera y las capas de atenuado conservan su comportamiento anterior. |
| FR-013 | `presets.ts` y `stagger.ts` no existen. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Motion en lugar de clases CSS. | Las clases con duraciones fijas se veían bruscas. Con muelles y salidas (`AnimatePresence`) el cierre también se anima. | spec, Change log (2026-11-25, Motion) y `research.md` R1 |
| Muelles críticamente amortiguados (amortiguación ≥ 1). | Sin rebote, salvo que el propietario lo pida. | `shared/animations/transitions.ts`, Convenciones de la especificación |
| `LazyMotion` con `domAnimation` y `strict`. | Solo se incluyen las funciones básicas de animación del paquete (ahorro de peso) y el modo estricto impide usar `motion.*` por error. | `shared/animations/motion-provider.tsx` |
| `layout` no se usa. | Requiere `domMax` (+15,3 KB gzip en cada página). Queda como decisión abierta del propietario (T049). | spec, Assumptions, `research.md` R2 |
| Las variantes usan siempre las etiquetas `hidden`, `visible` y `exit`. | Así un padre controla a sus hijos. | `shared/animations/variants.ts` |
| Las presets CSS y el auxiliar de escalonado se eliminaron. | Nada más los usaba. | FR-013 |

Valores reales del código en el momento de documentar:

| Nombre | Valor |
| --- | --- |
| `SPRING_PANEL` | Muelle: rigidez 380, amortiguación 36, masa 0,8. |
| `SPRING_ITEM` | Muelle: rigidez 320, amortiguación 36, masa 0,9. |
| `EXIT` | 0,15 s, `easeIn`. |
| `STAGGER` | `staggerChildren` 0,07 s y `delayChildren` 0,08 s. |
| `dropdownPanel` | Entra con opacidad 0 a 1, desplazamiento vertical de −8 px a 0 y escala vertical de 0,98 a 1. Sale con opacidad 0 y −6 px. |
| `cardRow` | Solo transmite el escalonado de `STAGGER` a sus hijos. |
| `cascadeItem` | Sube 12 px desde escala 0,98. Al salir solo se desvanece, en 0,12 s. |
| `slideView` | Desplazamiento horizontal de 32 px según la dirección (`custom`) y opacidad. |
| `fadeIn` | Opacidad, 0,2 s `easeOut` al entrar y `EXIT` al salir. |
| `rotateOnOpen` | `closed` a 0 grados y `open` a 180 grados con `SPRING_PANEL`. |

## Arquitectura del módulo

| Archivo | Función |
| --- | --- |
| `shared/animations/index.ts` | Entrada pública: `MotionProvider`, `EXIT`, `SPRING_ITEM`, `SPRING_PANEL`, `STAGGER`, `cardRow`, `cascadeItem`, `dropdownPanel`, `fadeIn`, `rotateOnOpen` y `slideView`. |
| `shared/animations/motion-provider.tsx` | `LazyMotion` (`domAnimation`, `strict`) y `MotionConfig` (`reducedMotion="user"`). |
| `shared/animations/transitions.ts` | Muelles, `EXIT` y `STAGGER`. |
| `shared/animations/variants.ts` | Variantes del menú y de las vistas móviles. |
| `app/providers.tsx` | Monta `MotionProvider` una sola vez en los proveedores de la aplicación. |
| `features/layout/components/nav-menu.tsx` | Panel de escritorio con `AnimatePresence`, fila de tarjetas con `mode="popLayout"` y chevrones con `rotateOnOpen`. |
| `features/layout/components/mobile-menu.tsx` | Diálogo con `fadeIn`, vistas con `slideView` y tarjetas del submenú con `cardRow` y `cascadeItem`. |

```mermaid
flowchart LR
  AP["app/providers.tsx"] --> MP["MotionProvider"]
  MP --> LM["LazyMotion domAnimation strict"]
  MP --> MC["MotionConfig reducedMotion user"]
  T["transitions.ts"] --> V["variants.ts"]
  V --> NM["nav-menu.tsx escritorio"]
  V --> MM["mobile-menu.tsx movil"]
  IDX["shared/animations/index.ts"] --> NM
  IDX --> MM
  NM --> AP2["AnimatePresence"]
  MM --> AP2
```

## Flujos principales

### Abrir el submenú de escritorio

```mermaid
sequenceDiagram
  participant V as Visitante
  participant N as NavMenu
  participant P as Panel dropdownPanel
  participant C as Tarjetas cardRow
  V->>N: clic en Subastas
  N->>P: monta con estado open
  P->>P: entra con SPRING_PANEL
  P->>C: el padre pasa visible
  C->>C: cascadeItem escalonado con STAGGER
  Note over C: cada tarjeta sube y aparece en orden
```

### Cambiar de elemento con el panel abierto

El panel no se vuelve a montar. Las tarjetas de la lista anterior salen con `popLayout` y las del nuevo elemento entran en cascada. El chevron del elemento activo gira y el del anterior vuelve a 0 grados.

### Cerrar

```mermaid
sequenceDiagram
  participant V as Visitante
  participant N as NavMenu
  participant P as Panel
  participant C as Tarjetas
  V->>N: clic fuera o en el mismo elemento
  N->>P: estado closed
  P->>P: sale con EXIT en 0,15 s
  C->>C: salen juntas con su variante exit
  P-->>N: retirado del DOM al terminar la salida
```

### Menú móvil

- Abrir el menú: el diálogo entra con `fadeIn`.
- Tocar «Subastas»: la vista principal sale hacia la izquierda y el submenú entra desde la derecha (`slideView` con dirección `1`). Sus tarjetas se escalonan.
- «Regresar»: dirección `-1`. La lista principal vuelve desde la izquierda.

## Estados

El estado del panel de escritorio tiene cuatro momentos, que corresponden a `data-state` y a la presencia en el DOM:

```mermaid
stateDiagram-v2
  [*] --> Cerrado
  Cerrado --> Abriendo : clic en elemento
  Abriendo --> Abierto : muelle asentado
  Abierto --> Abierto : cambio de elemento
  Abierto --> Cerrando : clic fuera o cambio de ruta
  Cerrando --> Cerrado : EXIT terminado
```

Al cargar la página no hay animación inicial: los menús están cerrados al montarse.

## Pruebas

| Ubicación | Qué cubre |
| --- | --- |
| `shared/animations/__tests__/transitions.test.ts` | Valores de muelles, `EXIT` y `STAGGER`. Que los muelles son críticamente amortiguados. |
| `shared/animations/__tests__/variants.test.ts` | Etiquetas `hidden`, `visible` y `exit` de cada variante, y la dirección de `slideView`. |
| `shared/animations/__tests__/motion-provider.test.tsx` | `LazyMotion` estricto y `MotionConfig` con `reducedMotion="user"`. |
| `features/layout/__tests__/` (por ejemplo `mobile-menu.test.tsx`) | Comportamiento de los menús que consumen el módulo, como el cierre al cambiar de ruta y los estados de los paneles. |

Según la especificación, la comprobación en un navegador real (muestreo de opacidad por fotograma, SC-001 a SC-005) se hace con Chrome. jsdom no calcula animaciones, así que las pruebas unitarias verifican el contrato y no los píxeles.

## Historial de cambios

- **2026-11-25 (042, Motion):** comentarios del propietario: la versión con CSS seguía siendo brusca. Se sustituye por Motion (`motion` 14.14.0) con `MotionProvider` en `AppProviders`. Se eliminan las presets CSS y el auxiliar de escalonado.
- **2026-11-25 (042, cascada):** las tarjetas aparecían junto con el panel y se veían bruscas. Se añadieron `cascadeItem` y el escalonado. La especificación original cita un desplazamiento de 150 ms y un paso de 120 ms, y una subida de 16 px. Esos valores **no** existen en el código actual, que usa `STAGGER` y `cascadeItem` tal como se describe arriba.
- **2026-11-25 (042):** creación del módulo `shared/animations/` y de su primer consumidor, el menú de la cabecera.

## Artefactos SpecKit

- [spec.md](/artefactos/042-animaciones/spec)
- [plan.md](/artefactos/042-animaciones/plan)
- [research.md](/artefactos/042-animaciones/research)
- [data-model.md](/artefactos/042-animaciones/data-model)
- [quickstart.md](/artefactos/042-animaciones/quickstart)
- [tasks.md](/artefactos/042-animaciones/tasks)
- [contracts/animations-api.md](/artefactos/042-animaciones/contracts/animations-api)
