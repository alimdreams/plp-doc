---
id: 045-galeria-imagenes
title: 045 · Galería de imágenes del detalle
sidebar_label: 045 · Galería de imágenes
description: Sustituye la galería del detalle de subasta por una cuadrícula tipo bento en escritorio, un carrusel con deslizamiento en móvil y un visor a pantalla completa cargado bajo demanda.
---

# 045 · Galería de imágenes del detalle

> **Estado:** Implementado (la verificación manual del quickstart Q1–Q15 y la ejecución del E2E quedaron pendientes) · **Rutas:** `/subastas/{uid}`, `/subastas-sobre-cerrado/{uid}`, `/subastas-multiples/{uid}` y la tarjeta de «Mis subastas» · **Carpeta de código:** `features/auctions/components/detail` (galería) y `features/my-auctions/components/gallery-trigger.tsx`

## Resumen

Las páginas de detalle de subasta (online, sellada y múltiple) comparten `AuctionDetailShell`, que renderiza el componente `Gallery`. La galería anterior era un deslizador Swiper de 4:3 de unos 580 px de alto, con una franja vertical de cuatro miniaturas a partir de 1200 px. Empujaba el nombre, las estadísticas y la descripción por debajo del pliegue, mostraba una foto a la vez y no tenía vista ampliada ni zoom.

La nueva galería tiene tres modos:

- **Escritorio (área de galería de al menos 640 px):** una cuadrícula bento de cuatro columnas y dos filas, de unos 420 px de alto, con la primera foto grande.
- **Móvil (área menor de 640 px):** un carrusel de una foto de ancho con deslizamiento nativo por CSS y un contador «K / N».
- **Visor a pantalla completa:** un diálogo oscuro con Swiper para navegar, ampliar (hasta 3×) y ver las miniaturas. Se carga la primera vez que el visitante lo abre.

El visor se aplica también a la tarjeta «Mis subastas»: pulsar la imagen abre el mismo visor en la primera foto. La vista en vivo de la sala de subasta múltiple (029) no cambia.

## Historias de usuario y requisitos clave

- **US1 (P1) — Ver muchas fotos a la vez en escritorio:** la cuadrícula muestra la primera foto grande y hasta cuatro pequeñas. La quinta muestra «+N fotos» si hay más, y el botón «Ver galería (N)» aparece sobre la foto grande.
- **US2 (P1) — Abrir cualquier foto a pantalla completa:** el visor se abre en la foto pulsada. Se navega con flechas, teclado, deslizamiento o miniaturas, y al cerrarlo el foco vuelve al control que lo abrió.
- **US3 (P1) — Deslizar fotos en el teléfono:** el carrusel muestra «3 / 12», y pulsar la foto abre el visor en esa posición.
- **US4 (P2) — Ampliar un detalle:** doble clic o doble toque amplía hasta 3×, se puede arrastrar para desplazar y al cambiar de foto el zoom se restablece.
- **US5 (P2) — Visor desde «Mis subastas»:** la imagen de la tarjeta abre el mismo visor en la foto 1. Una tarjeta sin fotos muestra la imagen simple, sin botón.

Requisitos clave (condensados de `spec.md`):

- **FR-001:** la galería se reemplaza en todas las páginas con `AuctionDetailShell`: online, sellada y múltiple.
- **FR-002 y FR-003:** con área de al menos 640 px, la cuadrícula usa `grid-cols-[3fr_3fr_2fr_2fr]` con dos filas de unos 420 px (nunca más de 440 px). El diseño cambia según el número de fotos (1, 2, 3, 4 o 5 o más).
- **FR-004 y FR-005:** cada foto visible es un botón que abre el visor. El botón «Ver galería (N)» se muestra con dos fotos o más.
- **FR-007:** con área menor de 640 px, el carrusel usa scroll-snap, muestra el contador y el botón de lupa.
- **FR-008:** la cuadrícula y el carrusel están en el HTML inicial y son visibles sin JavaScript.
- **FR-009 y FR-010:** el visor tiene contador «K de N», botón «Cerrar» de al menos 44 × 44 px, botones «Imagen anterior» y «Imagen siguiente» que se deshabilitan en los extremos (sin bucle), miniaturas y navegación por teclado y deslizamiento.
- **FR-011:** zoom hasta 3× por doble clic, doble toque o pellizco, con desplazamiento y restablecimiento al cambiar de foto.
- **FR-013:** la primera foto carga con prioridad alta y el resto de forma diferida. En el visor solo se piden la foto actual y sus vecinas.
- **FR-014:** el código del visor no forma parte del JavaScript inicial. Se carga al primer uso o al mostrar intención (puntero, foco o toque).
- **FR-015:** el texto alternativo es «`{nombre} - imagen {n}`». Los botones de la cuadrícula se etiquetan como «`Ampliar imagen {n} de {N}`».
- **FR-016:** las fotos siguen sirviéndose como hoy, con URL remotas y sin optimización de `next/image`.
- **FR-018 y FR-019:** todo el texto es español y sale de `AUCTION_COPY.gallery`. Sin fotos, la galería no renderiza nada.

## Decisiones de diseño

| Decisión | Motivo | Fuente |
|---|---|---|
| Cambio de diseño por contenedor (`@container/gallery`, 640 px) y no por viewport | El área de galería es la columna izquierda; un tablet recibe la cuadrícula | research R2, spec Assumptions |
| Ambas vistas en el HTML y CSS elige cuál mostrar | Funciona sin JavaScript y sin parpadeo de hidratación | research R2, FR-008 |
| Cuadrícula bento estática con `grid-cols-[3fr_3fr_2fr_2fr]` | Decisión del propietario: la foto principal es más ancha y se recorta menos | research R3, changelog 2026-11-27 |
| Carrusel móvil con scroll-snap en CSS, sin Swiper | Cero JavaScript de librería y funciona sin JavaScript | research R4 |
| Visor con Swiper (`Navigation`, `Keyboard`, `Zoom`, `Thumbs`, `A11y`), sin bucle | Zoom y miniaturas probados; sin bucle para que el visitante sepa dónde termina | research R5, FR-009 |
| Diálogo del visor sobre el primitivo `@base-ui/react/dialog` | Reutiliza el bloqueo de scroll y la gestión de foco del sistema | research R6, spec Assumptions |
| Carga diferida con `next/dynamic` (`ssr: false`) y precarga por intención | Saca Swiper del JavaScript inicial del detalle | research R7, SC-003 |
| `useGalleryLightbox` con una unión explícita de estados | Cumple la regla de estados explícitos del proyecto | `features/auctions/hooks/use-gallery-lightbox.ts` |
| Ver galería en una capa `pointer-events-none` sobre la cuadrícula | Un hermano con colocación explícita empujaba las celdas automáticas fuera de su sitio | contracts/gallery-ui.md, changelog de implementación |

## Arquitectura del módulo

Archivos reales en `features/auctions`:

- `lib/gallery-layout.ts`: función pura `bentoLayout(count)`, que devuelve la disposición según el número de fotos o `null` si no hay fotos.
- `hooks/use-gallery-lightbox.ts`: hook `useGalleryLightbox(count)`, con el estado del visor (`closed` u `open` con índice), `hasOpened`, la referencia de foco `returnFocusRef`, `openAt` y `close`.
- `components/detail/gallery.tsx`: componente `Gallery({ images, name })`. Es cliente. Contiene la cuadrícula, el carrusel y el visor diferido. Precarga el visor en el primer puntero, foco o toque.
- `components/detail/gallery-bento.tsx`: componente `GalleryBento`, estático y sin directiva de cliente.
- `components/detail/gallery-mobile-carousel.tsx`: componente `GalleryMobileCarousel`, con scroll-snap y contador.
- `components/detail/gallery-lightbox.tsx`: componente `GalleryLightbox`, con el diálogo base UI y dos instancias de Swiper (principal con zoom y miniaturas).
- `components/detail/gallery-lightbox-lazy.tsx`: `loadGalleryLightbox` (importación dinámica) y `LazyGalleryLightbox` (`next/dynamic` con `ssr: false`). `features/auctions/index.ts` lo exporta como `GalleryLightbox`.
- `constants.ts`: `AUCTION_COPY.gallery` con los textos en español.
- `app/globals.css`: importa los estilos de Swiper, incluido `swiper/css/zoom`.

Lo que sigue sin cambios: `auction-detail-shell.tsx`, `components/ui/dialog.tsx` y `features/multiple-auction-room/*`.

```mermaid
flowchart LR
  SHELL["AuctionDetailShell servidor"] --> G["Gallery cliente"]
  G --> BENTO["GalleryBento escritorio"]
  G --> CAR["GalleryMobileCarousel movil"]
  G --> HOOK["useGalleryLightbox"]
  G --> LAZY["LazyGalleryLightbox next dynamic"]
  LAZY --> LB["GalleryLightbox diálogo base UI"]
  LB --> SW["Swiper principal con zoom y miniaturas"]
  MY["GalleryTrigger en Mis subastas"] --> LB
```

## Flujos principales

### Apertura del visor desde la cuadrícula

El visor no se carga hasta que el visitante lo necesita. La precarga empieza con la primera señal de intención, y el primer clic monta el componente.

```mermaid
sequenceDiagram
  participant V as Visitante
  participant G as Gallery
  participant H as useGalleryLightbox
  participant D as LazyGalleryLightbox
  participant L as GalleryLightbox
  V->>G: Pasa el puntero o enfoca la galería
  G->>D: loadGalleryLightbox precarga el chunk
  V->>G: Pulsa la foto 3 o Ver galería
  G->>H: openAt índice y disparador
  H-->>G: state open con índice y foco guardado
  G->>D: Monta el visor la primera vez
  D->>L: Renderiza el diálogo en el índice
  L-->>V: Muestra la foto 3 de 12 a pantalla completa
  V->>L: Pulsa Escape o Cerrar
  L->>H: close
  H-->>V: El foco vuelve a la foto 3
```

### Carrusel en móvil

El carrusel no usa JavaScript para deslizarse. Solo el botón de lupa y la foto llaman a `openAt`.

```mermaid
sequenceDiagram
  participant V as Visitante
  participant C as GalleryMobileCarousel
  participant H as useGalleryLightbox
  V->>C: Desliza la foto con scroll-snap
  C-->>V: Actualiza el contador K / N
  V->>C: Pulsa la foto o la lupa
  C->>H: openAt K con el botón como disparador
  H-->>V: Abre el visor en la foto K
```

## Modelo de datos y contratos

No hay API nueva ni datos persistidos. El módulo recibe `images: string[]` y `name` del detalle.

| Valor | Tipo | Uso |
|---|---|---|
| `images` | `string[]` | URL de cada foto en orden; las repetidas se tratan como fotos distintas |
| `bentoLayout(count)` | función pura | Qué fotos son visibles, dónde van y cuántas quedan en «+N fotos» |
| `LightboxState` | `{ status: "closed" }` o `{ status: "open", index }` | Estado del visor |
| `AUCTION_COPY.gallery` | textos | Todos los textos visibles, en español |

Disposición de la cuadrícula de escritorio:

| Número de fotos | Disposición |
|---|---|
| 1 | Una foto a ancho completo; sin botón «Ver galería» y, en móvil, sin contador |
| 2 | Dos mitades iguales |
| 3 | La primera a la izquierda y dos apiladas a la derecha |
| 4 | La primera a la izquierda; a la derecha, una ancha arriba y dos pequeñas abajo |
| 5 o más | La primera más cuatro pequeñas; con más de 5, la última muestra «+N fotos» |

## Estados

El visor tiene dos estados explícitos: `closed` y `open` con un índice. El zoom se restablece al cambiar de foto, y el montaje del componente diferido ocurre la primera vez que el estado pasa a `open`.

```mermaid
stateDiagram-v2
  [*] --> Cerrado
  Cerrado --> Precargando : puntero foco o toque sobre la galeria
  Precargando --> Abierto : openAt indice
  Cerrado --> Abierto : openAt indice sin precarga
  Abierto --> Abierto : flechas teclado deslizamiento o miniatura
  Abierto --> Ampliado : doble clic doble toque o pellizco
  Ampliado --> Abierto : doble clic o cambio de foto
  Abierto --> Cerrado : Escape Cerrar o fondo
```

## Pruebas

- **Lógica pura:** `features/auctions/__tests__/gallery-layout.test.ts` cubre `bentoLayout` para cada número de fotos.
- **Hook:** `use-gallery-lightbox.test.tsx` cubre `openAt` con clamp del índice, `close` y la referencia de foco.
- **Componentes:** `gallery.test.tsx` (reescrito), `gallery-bento.test.tsx`, `gallery-mobile-carousel.test.tsx` y `gallery-lightbox.test.tsx`. Swiper y `swiper/react` se simulan con el patrón ya usado en el proyecto.
- **Mis subastas:** `features/my-auctions/__tests__/gallery-trigger.test.tsx` comprueba que la imagen abre el visor compartido.
- **End to end y accesibilidad:** `e2e/galeria-imagenes.spec.ts` (Playwright con `@axe-core/playwright`). Está escrito, pero según el historial no se ejecutó en la implementación.
- **Cobertura:** el registro de implementación indica un 98 % de sentencias y un 95 % de ramas en los archivos nuevos.

## Historial de cambios

- **2026-11-27 (propietario):** las miniaturas del visor se centran horizontalmente cuando la tira es más estrecha que la pantalla. Una tira más larga sigue desplazándose desde la izquierda.
- **2026-11-27 (propietario):** el margen inferior de la galería se reduce de 45 px (10 px bajo 1200 px) a 24 px (16 px bajo 1200 px).
- **2026-11-27 (decisiones del propietario):** la cuadrícula usa `grid-cols-[3fr_3fr_2fr_2fr]` en lugar de cuatro columnas iguales. La caja sigue siendo `aspect-[13/7]` con `max-h-[440px]`. Una foto sola no tiene botón «Ver galería»: toda la foto es el botón.
- **2026-11-27 (implementación):** se crearon `gallery-layout.ts`, `use-gallery-lightbox.ts`, `gallery-bento.tsx`, `gallery-mobile-carousel.tsx`, `gallery-lightbox.tsx`, `gallery-lightbox-lazy.tsx` y las pruebas correspondientes. `gallery.tsx` se reescribió. Se ajustaron `constants.ts`, `index.ts`, `gallery-trigger.tsx` y `globals.css`. No se tocaron `auction-detail-shell.tsx`, `components/ui/dialog.tsx` ni la sala multiple. Se registraron dos desviaciones del contrato: la capa de «Ver galería» y la lectura del movimiento reducido en el inicializador de estado.
- **2026-11-27:** se creó la especificación, con `plan.md`, `research.md`, `data-model.md`, `contracts/gallery-ui.md`, `quickstart.md`, `tasks.md` y la lista de verificación.

## Artefactos SpecKit

- [spec.md](/artefactos/045-galeria-imagenes/spec)
- [plan.md](/artefactos/045-galeria-imagenes/plan)
- [research.md](/artefactos/045-galeria-imagenes/research)
- [data-model.md](/artefactos/045-galeria-imagenes/data-model)
- [contracts/gallery-ui.md](/artefactos/045-galeria-imagenes/contracts/gallery-ui)
- [quickstart.md](/artefactos/045-galeria-imagenes/quickstart)
- [tasks.md](/artefactos/045-galeria-imagenes/tasks)
- [checklists/requirements.md](/artefactos/045-galeria-imagenes/checklists/requirements)
