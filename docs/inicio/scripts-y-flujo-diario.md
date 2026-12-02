---
id: scripts-y-flujo-diario
title: Scripts y flujo diario
sidebar_position: 3
description: Qué hace cada script de plp-fend y de plp-doc, cuándo usarlo, y el flujo de trabajo diario con Vitest, lint y Playwright.
---

# Scripts y flujo diario

Esta página describe los scripts de `package.json` de la aplicación, los del sitio de documentación y el ciclo de trabajo diario. Todos los comandos se ejecutan desde la raíz del repositorio correspondiente.

:::tip Usa pnpm
Los comandos de esta página usan `pnpm`, como el resto del equipo. Las pruebas de Playwright con servidor automático llaman internamente a `npm run dev`, así que `npm` también debe estar disponible.
:::

## Scripts de la aplicación (`plp-fend`)

| Script | Comando que ejecuta | Qué hace | Cuándo usarlo |
|---|---|---|---|
| `pnpm dev` | `next dev` | Servidor de desarrollo en `http://localhost:3000`, con recarga en caliente. | Trabajo diario en la interfaz. |
| `pnpm build` | `next build` | Genera el build de producción en `.next/` (y la salida `standalone`, porque `next.config.ts` define `output: "standalone"`). | Antes de `pnpm start`, de las suites E2E de producción o de revisar un problema que solo aparece en build. |
| `pnpm start` | `next start` | Sirve el build generado. **Requiere** haber ejecutado `pnpm build`. | Probar el comportamiento de producción en local. |
| `pnpm lint` | `eslint` | Ejecuta ESLint con `eslint.config.mjs`. | Antes de cada commit. El proyecto espera **cero advertencias**. |
| `pnpm format` | `prettier --write .` | Reescribe **todo** el repositorio con Prettier. | Casi nunca. Ver la advertencia de abajo. |
| `pnpm test` | `vitest run` | Ejecuta todas las pruebas unitarias y de componente una vez. | Antes de cada commit y en CI. |
| `pnpm test:watch` | `vitest` | Vitest en modo observación: vuelve a correr las pruebas al guardar. | Mientras escribes una prueba o una implementación. |
| `pnpm test:coverage` | `vitest run --coverage` | Pruebas con cobertura V8. Falla si statements, branches o lines quedan por debajo del 80% (`vitest.config.ts`). | Antes de dar por cerrado un módulo. |
| `pnpm test:e2e` | `playwright test` | Pruebas E2E de la carpeta `e2e/` en Chromium. Si no hay servidor en `localhost:3000`, lanza `npm run dev`. | Cuando cambias un flujo de usuario completo. |
| `pnpm test:e2e:revalidation` | `playwright test -c playwright.revalidation.config.ts` | Hace `build` y `next start` en el puerto 3100 con `REVALIDATE_SECRET` y prueba `/api/revalidate`. | Cuando cambias la caché, ISR o la revalidación. Necesita `REVALIDATE_SECRET`. |
| `pnpm test:e2e:not-found` | `playwright test -c playwright.not-found.config.ts` | Hace `build` y `next start` en el puerto 3101 y prueba la página 404 de producción. | Cuando cambias `app/not-found` o el módulo 037. |

:::warning No ejecutes `pnpm format` a la ligera
`prettier --write .` reescribe todos los archivos del repositorio, incluidos los que no tocaste, y genera un diff enorme. Para formatear archivos concretos usa:

```bash
pnpm exec prettier --write features/profile/components/mi-archivo.tsx
pnpm exec prettier --check features/profile   # solo comprobar
```
:::

### Pruebas de paridad visual (sin script)

`playwright.parity.config.ts` no tiene script en `package.json`, porque compara contra la aplicación Angular de QA y necesita variables propias. Se ejecuta a mano y solo con `E2E_PARITY=1`:

```bash
E2E_PARITY=1 NEXT_PUBLIC_API_URL=<url-qa> PARITY_ANGULAR_URL=<url-angular> \
  PARITY_ANGULAR_STATE=<ruta-absoluta> PARITY_NEXT_STATE=<ruta-absoluta> \
  pnpm exec playwright test -c playwright.parity.config.ts
```

Las variables están en [Variables de entorno](/docs/inicio/variables-de-entorno), en la sección de paridad visual. Sin `E2E_PARITY=1` la suite no hace nada.

### Ejecutar una sola prueba

```bash
pnpm test features/profile                             # filtra por ruta o nombre
pnpm test features/profile/__tests__/select-avatar.test.ts
pnpm exec playwright test e2e/agendar-visitas.spec.ts  # un solo E2E
pnpm exec playwright test --ui                         # interfaz de Playwright
```

## Sitio de documentación (`plp-doc`)

Este sitio es un proyecto Docusaurus 3.10 en el repositorio hermano `plp-doc`. Sus scripts están en su propio `package.json`.

| Comando | Qué hace | Cuándo usarlo |
|---|---|---|
| `pnpm --dir plp-doc install` | Instala las dependencias del sitio. | Primera vez. |
| `pnpm --dir plp-doc start` | `docusaurus start`: servidor de desarrollo con recarga en vivo. | Escribir o revisar páginas. |
| `pnpm --dir plp-doc build` | `docusaurus build`: genera el sitio estático en `plp-doc/build`. | Antes de publicar, o para comprobar que no hay enlaces rotos. |
| `pnpm --dir plp-doc typecheck` | `tsc`. | Antes de tocar `docusaurus.config.ts` o `src/`. |
| `pnpm --dir plp-doc sync-specs` | `node scripts/sync-specs.mjs`: **borra** `plp-doc/specs/` y lo vuelve a copiar desde `plp-fend/specs`. | Cada vez que cambien los artefactos SpecKit de la aplicación. |

Si estás dentro de `plp-doc/`, quita `--dir plp-doc`. El comando `pnpm sync-specs` acepta como argumento la ruta de otra carpeta `specs/`; por defecto usa `../plp-fend/specs`.

:::warning `plp-doc/specs/` es una copia
Como el script borra la carpeta antes de copiarla, cualquier cambio manual dentro de `plp-doc/specs/` se pierde. Los cambios van siempre en `plp-fend/specs/`.
:::

:::info Artefactos SpecKit
La sección **Artefactos SpecKit** del sitio muestra en modo lectura la carpeta `plp-doc/specs/`. Esa carpeta es una copia: edita los archivos en `plp-fend/specs/`, ejecuta `pnpm sync-specs` y commitea también `plp-doc/specs/` para que el despliegue no dependa del repositorio de la aplicación.
:::

## Flujo de trabajo diario

Este es el ciclo recomendado para un cambio en `plp-fend`. Las reglas de fondo están en [Convenciones](/docs/arquitectura/convenciones) y en [Pruebas](/docs/arquitectura/pruebas).

### 1. Partir de `main` actualizado

```bash
git switch main
git pull
git switch -c <nombre-descriptivo-de-la-rama>
```

Trabaja en una rama por cambio. No hagas commits directos en `main`.

### 2. Arrancar la aplicación

```bash
pnpm dev
```

Mantén `pnpm test:watch` abierto en otra terminal mientras programas.

### 3. Escribir la prueba primero (TDD estricto)

El proyecto usa **TDD estricto**: la constitución (Principio VII) exige pruebas propias para cada módulo, y en el modo Strict TDD la prueba se escribe antes o junto con la implementación.

1. Escribe la prueba en `features/<modulo>/__tests__/` con Vitest y Testing Library.
2. Ejecuta `pnpm test features/<modulo>` y confirma que **falla por la razón correcta**.
3. Implementa lo mínimo para que pase.
4. Refactoriza con la prueba en verde.

Los clientes HTTP y las Route Handlers se prueban con respuestas controladas; no hay backends simulados en el repositorio (ver [Pruebas](/docs/arquitectura/pruebas)).

### 4. Verificar antes de commitear

```bash
pnpm lint
pnpm test
pnpm test:coverage       # si tocaste un módulo completo
```

`pnpm lint` debe terminar sin advertencias. El umbral de cobertura del 80% se aplica en `pnpm test:coverage`.

### 5. Ejecutar E2E cuando el flujo lo requiera

No todos los cambios necesitan E2E. Ejecútalos cuando toques un flujo que atraviesa páginas, formularios, sesión o tiempo real:

```bash
pnpm test:e2e                        # suite general, en localhost:3000
pnpm exec playwright test e2e/<archivo>.spec.ts
```

Las suites en vivo (salas, sobre cerrado, login real) se saltan sin sus variables `E2E_*`. Para activarlas, sigue [Variables de pruebas E2E](/docs/inicio/variables-de-entorno#variables-de-pruebas-e2e).

### 6. Revisar lo que vas a commitear

```bash
git status
git diff --staged
```

- No incluyas `.env*`, `node_modules/`, `.next/` ni archivos generados por Playwright.
- Si cambió `package-lock.json` sin que lo pidieras, revierte ese archivo: el lockfile de referencia es `pnpm-lock.yaml`.
- Si instalaste o cambiaste dependencias con `pnpm add`, el commit debe incluir `pnpm-lock.yaml`.

:::danger Nunca commitees secretos
Ningún valor real de API, de `.env.local`, de cuentas de QA, de `storageState` o de tokens debe entrar en un commit, en un test ni en un documento. Si lo hiciste por error, avisa al equipo de inmediato: borrar el commit no basta, porque el valor ya quedó en el historial.
:::

### 7. Commitear con Conventional Commits

El formato es `tipo(alcance): descripción`, y los tipos habituales son `feat`, `fix`, `docs`, `test`, `refactor` y `chore`:

```bash
git commit -m "feat(auction-preferences): ask for auction preferences at login"
```

El alcance usa el nombre del módulo o de la carpeta afectada, como en el historial reciente (`feat(auction-visits): …`, `chore(gitignore): …`).

### 8. Registrar el cambio en la spec del módulo

Si el cambio altera el comportamiento de un módulo SpecKit, añade una nota fechada en el `spec.md` de ese módulo antes de commitear:

```md
> **Changed YYYY-MM-DD** (owner): descripción breve del cambio y su motivo.
```

Los detalles están en [Convenciones](/docs/arquitectura/convenciones#notas-de-cambio-en-las-specs) y en [Cómo crear un módulo](/docs/speckit/como-crear-un-modulo).

## Lista rápida

| Momento | Comando |
|---|---|
| Empezar el día | `pnpm dev` y `pnpm test:watch` |
| Antes de commitear | `pnpm lint` y `pnpm test` |
| Módulo terminado | `pnpm test:coverage` |
| Flujo completo cambiado | `pnpm test:e2e` |
| Revisar la documentación | `pnpm --dir plp-doc start` |
