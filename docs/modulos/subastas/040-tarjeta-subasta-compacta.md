---
id: 040-tarjeta-subasta-compacta
title: 040 · Tarjeta de subasta compacta
sidebar_label: 040 · Tarjeta compacta
description: "Reorganiza la tarjeta compartida AuctionCard para compactarla: etiqueta y visitas sobre la foto y precio base en una sola línea."
---

# 040 · Tarjeta de subasta compacta

> **Estado:** Implementado · **Rutas:** sin ruta propia (la tarjeta aparece en el inicio, en los listados, en las colecciones y en favoritos) · **Carpeta de código:** `features/auctions/components/auction-card.tsx`

## Resumen

`AuctionCard` es la tarjeta de subasta compartida por las secciones del inicio, los listados de subastas, las colecciones y los favoritos. Antes apilaba cuatro bloques antes del título y del pie: la etiqueta en forma de píldora (por ejemplo, «del 2014 - Salvamento»), el título, las estadísticas y la fecha, la garantía y la empresa. El pie, además, separaba «Precio base» del importe en dos líneas.

El propietario pidió compactar la tarjeta. Este módulo mueve la etiqueta y el contador de visitas sobre la imagen, y reúne el precio base en una sola línea. No cambian props, datos, rutas ni enlaces. Es un cambio solo de presentación, así que la tarjeta sigue siendo un componente de servidor (no tiene `"use client"`).

## Historias de usuario y requisitos clave

- **US1 (P1) — Etiqueta sobre la imagen:** el visitante ve la etiqueta de la subasta superpuesta en la esquina inferior izquierda de la foto, y el cuerpo de la tarjeta empieza directamente por el título.
- **US2 (P1) — Precio base en una línea:** «Precio base» y el importe aparecen en una sola línea centrada, con la etiqueta primero y el importe en negrita. Si no hay precio base, la etiqueta se muestra igualmente y no aparece importe.
- **US3 (P1) — Visitas sobre la imagen:** el contador («459 Visitas») se superpone en la esquina inferior derecha de la foto. Las ofertas y los participantes permanecen en el cuerpo.

Requisitos clave (condensados de `spec.md`):

- **FR-001:** la etiqueta se renderiza dentro del contenedor de la imagen (`div.relative`), en posición absoluta `bottom-2 left-2`, con `pointer-events-none` y `data-slot="card-tag"`.
- **FR-002:** el cuerpo de la tarjeta no renderiza la etiqueta.
- **FR-003 y FR-004:** la línea de precio es un único `<p>` con `flex items-baseline justify-center gap-2`. El importe no se renderiza si `basePrice` es nulo.
- **FR-005:** el padding del pie pasa de `py-3` a `py-2.5`. El enlace «Participar» no cambia.
- **FR-007 y FR-008:** el contador de visitas se superpone en `bottom-2 right-2` con `data-slot="card-visits"`. No se renderiza si `visits` es nulo. La fila de estadísticas del cuerpo conserva ofertas y participantes (solo con `showOfferStats`) y se omite si está vacía.
- **FR-006:** el corazón, la insignia relativa (arriba a la izquierda), la fecha, la garantía, la empresa y los enlaces no cambian.

## Decisiones de diseño

| Decisión | Motivo | Fuente |
|---|---|---|
| Superponer la etiqueta dentro del contenedor `relative` de la imagen | Comparte la caja de la foto y no ocupa altura en el cuerpo | research R1 |
| `pointer-events-none` en etiqueta y visitas | Un clic sobre ellas llega al enlace de la imagen | research R1, R5 |
| Un único `<p>` para la línea de precio | La etiqueta y el importe no se separan al envolver | research R2 |
| Importe de `text-xl` a `text-lg` | Con `text-xl` la línea es tan alta que se pierde el ahorro de espacio | research R2 |
| Solo cambia `py-3` a `py-2.5` en el pie | El propietario pidió que el botón «Participar» no cambie | research R3 |
| Visitas en la esquina inferior derecha, no arriba junto al corazón | El propietario lo pidió; el corazón ocupa esa esquina | research R5 (changelog 2026-11-25) |

## Arquitectura del módulo

- `features/auctions/components/auction-card.tsx`: componente `AuctionCard`. Contiene la función `tagOf`, que compone el texto `del {año} - {estado}` omitiendo lo que falte, y los dos overlays nuevos.
- `features/auctions/__tests__/auction-card.test.tsx`: pruebas de colocación de la etiqueta y del contador, de la línea de precio y de la ausencia de overlay cuando `visits` es nulo.
- `features/auctions/components/auction-card-skeleton.tsx`: esqueleto de carga de la tarjeta. No cambia en este módulo.

```mermaid
flowchart LR
  S["Secciones del inicio, listados, colecciones y favoritos"] --> AC["AuctionCard (servidor)"]
  AC --> W["div.relative (imagen)"]
  W --> IMG["next/image dentro del enlace"]
  W --> TAG["span data-slot card-tag bottom-left"]
  W --> VIS["span data-slot card-visits bottom-right"]
  AC --> BODY["Cuerpo: título, estadísticas, fecha, garantía, empresa"]
  AC --> FOOT["Pie: línea de precio base y botón Participar"]
```

## Flujos principales

La tarjeta no tiene estado ni llamadas propias. Se renderiza en el servidor junto con la sección que la contiene.

```mermaid
sequenceDiagram
  participant V as Visitante
  participant S as Seccion
  participant C as AuctionCard
  V->>S: Abre el inicio o un listado
  S->>C: Pasa el objeto auction y las props de presentación
  C->>C: Calcula tagOf con año y estado operativo
  C-->>S: Marcado con etiqueta sobre la imagen y precio en una línea
  S-->>V: HTML de la tarjeta compacta
```

## Modelo de datos y contratos

No hay cambio de datos. El módulo solo cambia dónde se muestran valores que ya existían en `AuctionItem`.

| Campo | Uso en la tarjeta | Cambio |
|---|---|---|
| `year` y `operationStateName` | Texto de la etiqueta | Se muestra sobre la imagen |
| `visits` | Contador `{visits} Visitas` | Se mueve de la fila de estadísticas a la imagen |
| `basePrice` y `currency` | Importe de la línea de precio | Queda en la misma línea que la etiqueta |
| `offers` y `participants` | Fila de estadísticas | Sin cambio |

Contrato de renderizado (resumen de `contracts/auction-card.md`): la raíz es un `<li>` con los mismos bordes y sombra; la etiqueta y el contador son `span` con `data-slot` y clases fijas; el cuerpo empieza por el `h3` del título; el pie tiene `border-t border-border px-4 py-2.5`.

## Pruebas

- **Pruebas unitarias:** `features/auctions/__tests__/auction-card.test.tsx`. Comprueban que la etiqueta tiene `data-slot="card-tag"`, que está en el mismo `div.relative` que la imagen y fuera del título, y que tiene `pointer-events-none`. También comprueban que el contador tiene `data-slot="card-visits"` y que no está en la fila de estadísticas, y que la línea de precio comparte un único `<p>`.
- **Consumidores:** `features/auctions/`, `features/home/` y `features/favorites/` se ejecutan para comprobar que nada se rompe.
- **Comprobación en navegador:** a 375 px y 1440 px, la distancia entre la etiqueta y el borde de la imagen es de 8 px, y la etiqueta y el contador no se solapan. Las capturas no forman parte del repositorio.

## Historial de cambios

- **2026-11-25:** especificación creada e implementada. La etiqueta pasa del cuerpo a una superposición en la esquina inferior izquierda de la imagen. «Precio base» y el importe comparten una línea y el padding del pie pasa de `py-3` a `py-2.5`. Archivos: `features/auctions/components/auction-card.tsx` y `features/auctions/__tests__/auction-card.test.tsx`.
- **2026-11-25 (visitas):** a petición del propietario, el contador de visitas pasa de la fila de estadísticas a la esquina inferior derecha de la imagen, con el mismo estilo de píldora que la etiqueta y el icono `Eye`. Ofertas y participantes permanecen en el cuerpo.

## Artefactos SpecKit

- [spec.md](/artefactos/040-tarjeta-subasta-compacta/spec)
- [plan.md](/artefactos/040-tarjeta-subasta-compacta/plan)
- [research.md](/artefactos/040-tarjeta-subasta-compacta/research)
- [data-model.md](/artefactos/040-tarjeta-subasta-compacta/data-model)
- [contracts/auction-card.md](/artefactos/040-tarjeta-subasta-compacta/contracts/auction-card)
- [quickstart.md](/artefactos/040-tarjeta-subasta-compacta/quickstart)
- [tasks.md](/artefactos/040-tarjeta-subasta-compacta/tasks)
- [checklists/requirements.md](/artefactos/040-tarjeta-subasta-compacta/checklists/requirements)
