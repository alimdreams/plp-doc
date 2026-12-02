---
id: 038-imports-con-alias
title: 038 · Imports solo con alias de ruta
sidebar_label: 038 · Imports con alias
description: Convención de código que obliga a importar módulos del proyecto mediante alias (@features, @shared, @core, @app y @) y no mediante rutas relativas, con una regla de ESLint que la vigila.
---

# 038 · Imports solo con alias de ruta

> **Estado:** Implementado · **Rutas:** no aplica (convención transversal) · **Carpeta de código:** todo el código fuente (`app/`, `features/`, `shared/`, `core/`, `components/`, `e2e/`) y la configuración de ESLint (`eslint.config.mjs`) y de TypeScript (`tsconfig.json`)

## Resumen

El proyecto mezclaba dos estilos de importación: los alias de `tsconfig` (`@core/*`, `@shared/*`, `@features/*`, `@app/*`, `@/*`) y las rutas relativas (`./types`, `../actions`). Al comienzo del cambio, 961 archivos contenían 2 418 especificadores relativos. Eso obligaba a resolver cadenas como `../../..` para entender de dónde venía cada import, y mover un archivo implicaba reescribir sus imports.

El propietario pidió un único estilo: cada import de un módulo del proyecto pasa por un alias. Es una convención de código y no una funcionalidad para el usuario. Por eso no tiene una página de producto, pero sí un módulo propio en la especificación.

## Historias de usuario y requisitos clave

- **US1 (P1) — Leer y mover código:** cualquier desarrollador ve el origen de cada import sin resolver cadenas relativas, y puede mover un archivo sin reescribir sus imports.
- **US2 (P1) — Evitar imports relativos por error:** si alguien añade `import { x } from "./y";`, el linter falla con `no-restricted-imports`.

Requisitos clave (condensados de `spec.md`):

| Requisito | Resumen |
| --- | --- |
| FR-001 | Cada import, re-exportación, `import()` dinámico, `require()` y mock de Vitest usa un alias. El alias depende de la carpeta superior del destino: `features/` usa `@features/`, `shared/` usa `@shared/`, `core/` usa `@core/`, `app/` usa `@app/`, y el resto (`components/`, `e2e/`, archivos raíz) usa `@/`. |
| FR-002 | ESLint rechaza las importaciones relativas con la regla `no-restricted-imports`, patrón `^\.{1,2}/` y severidad `error`. |
| FR-003 | El orden de imports sigue cumpliendo la regla `import/order`. |
| FR-004 | El comportamiento no cambia. Pasan la comprobación de tipos, el lint y la suite de pruebas unitarias. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Reescritura mecánica con un script que resuelve cada ruta relativa contra su archivo y la traduce al alias correspondiente. | Garantiza el mismo destino en todo el repositorio. | spec, Change log (2026-11-25) |
| Regla `no-restricted-imports` en ESLint con severidad `error`. | Impide que la convención regrese. | `eslint.config.mjs` |
| Las rutas que no son especificadores de módulo siguen relativas. | No son imports y no las resuelve el alias: `testDir` de Playwright, `setupFiles` de Vitest, `path.resolve(__dirname, "../loading.tsx")` en pruebas. | spec, Edge Cases |
| `next-env.d.ts` no se edita. | Lo genera Next.js y ESLint ya lo ignora. | spec, Edge Cases |
| Los comentarios que mencionan un archivo (por ejemplo `` `./server.ts` ``) son texto, no imports. | No afectan a la regla. | spec, Edge Cases |

## Arquitectura del módulo

El módulo es una convención con dos piezas técnicas. Ninguna contiene lógica de negocio.

| Pieza | Dónde está | Qué hace |
| --- | --- | --- |
| Alias de TypeScript | `tsconfig.json` (`paths`) | Define `@/*`, `@core/*`, `@shared/*`, `@features/*` y `@app/*`. |
| Resolución en tiempo de ejecución | `vitest.config.ts` (`resolve.alias`), Next.js y Playwright | Resuelven los mismos alias, por eso no hay que cambiar la configuración en tiempo de ejecución (Assumptions). |
| Regla de lint | `eslint.config.mjs`, bloque `no-restricted-imports` | Bloquea el patrón `^\.{1,2}/` con el mensaje `Use a path alias (@features/*, @shared/*, @core/*, @app/* or @/*), not a relative import.` |

```mermaid
flowchart LR
  F["Archivo en features/x"] -->|import desde @shared/...| S["shared/..."]
  F -->|import desde @features/y| Y["features/y (index.ts)"]
  F -->|import relativo ./z| BLK["ESLint: no-restricted-imports, error"]
  TS["tsconfig paths"] --> V["Vitest, Next.js y Playwright"]
  BLK -.->|bloquea| F
```

## Modelo de datos y contratos

No aplica. El módulo no tiene datos, endpoints ni contratos.

## Flujos principales

### Añadir un import nuevo

```mermaid
sequenceDiagram
  participant D as Desarrollador
  participant E as Editor
  participant L as ESLint
  D->>E: escribe import desde ./types
  E->>L: analiza el archivo
  L-->>D: error no-restricted-imports con el mensaje de alias
  D->>E: cambia a import desde @features/tipo-modulo
  E->>L: analiza de nuevo
  L-->>D: sin errores
```

### Mover un archivo

Con alias, mover un archivo a otra carpeta no cambia sus imports, siempre que el destino de cada alias siga existiendo. Esa es la razón principal del cambio (US1).

## Pruebas

| Ubicación | Qué cubre |
| --- | --- |
| Regla `no-restricted-imports` en `eslint.config.mjs` | Falla con severidad `error` ante cualquier import que empiece por `./` o `../`. |
| Suite completa de Vitest | Verifica que el comportamiento no cambió (FR-004). El conteo de pruebas debía coincidir con el de antes de la reescritura. |
| `npx tsc --noEmit` y `npx eslint .` | Criterios SC-002: sin errores de tipos y con cero errores y cero advertencias. |

Comprobación de SC-001 (búsqueda en el código fuente): no quedan especificadores relativos fuera de `next-env.d.ts`. Las cadenas que sí contienen `./` o `../` son rutas de sistema de archivos (`testDir`, `setupFiles`, `path.resolve`), que la especificación excluye expresamente.

## Estados

No aplica.

## Historial de cambios

- **2026-11-25:** especificación creada. Se reescribieron 2 418 especificadores en 961 archivos con un script. Después, `eslint --fix` reordenó los imports (300 correcciones de `import/order`, la única regla con hallazgos). Se añadió la regla `no-restricted-imports` a `eslint.config.mjs`. La prueba de entry-points del módulo 032 se actualizó a la forma con alias.

## Artefactos SpecKit

- [spec.md](/artefactos/038-imports-con-alias/spec)
