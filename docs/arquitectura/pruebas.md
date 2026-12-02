---
sidebar_position: 6
title: Pruebas
description: Strict TDD, proyectos de Vitest, pruebas de componentes con Testing Library, configuraciones de Playwright y la carpeta e2e.
---

# Pruebas

El proyecto usa **TDD estricto** (Strict TDD Mode activo, configuración del entorno de trabajo). La constitución lo declara bloqueante (Principio VII): un módulo sin pruebas unitarias propias, o por debajo del umbral de cobertura, no puede pasar la verificación SDD.

## Qué se exige

| Requisito | Detalle |
|---|---|
| Momento | Las pruebas se escriben antes o junto con la implementación. |
| Unitarias y de componente | Vitest y Testing Library (`@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`). |
| E2E | Playwright para todo módulo con un flujo completo (wizards, pagos, subastas en vivo). |
| Cobertura | Al menos 80% de statements y branches por módulo, medido con `@vitest/coverage-v8` (`pnpm test:coverage`). |
| Mínimos | Lógica pura, todas las Server Actions y Route Handlers (éxito, error y autorización), componentes con estado no trivial y todos los guards y `proxy`. |

## Vitest

`vitest.config.ts` define el entorno `jsdom`, el archivo `vitest.setup.ts` y los alias `@`, `@core`, `@shared`, `@features` y `@app`. Además declara varios **proyectos**:

| Proyecto | Qué ejecuta |
|---|---|
| `unit` | Todas las pruebas, excepto E2E, `lima-time.test.ts` y el formato de sobre cerrado (que solo corren en las zonas horarias). |
| `tz-america-lima`, `tz-asia-tokyo`, `tz-america-new-york` | Pruebas de fechas y cuentas atrás bajo otra zona horaria (`TZ`): `lima-time`, `countdown` y `pulse` de las salas, y el formato de fechas del sobre cerrado. |
| `parity-harness` | Pruebas de los módulos de soporte de la paridad visual (`e2e/parity/support/__tests__`), en entorno `node`. |

Las pruebas viven junto a la feature, en `__tests__/`. Por ejemplo, `features/revalidation/__tests__/` tiene una prueba por pieza del módulo, y `features/live-auction/realtime/__tests__/` prueba el canal, el marco, el reducer y los temporizadores por separado.

```bash
pnpm test                 # vitest run
pnpm test:watch           # modo observación
pnpm test:coverage        # con cobertura V8
```

## Playwright

Hay cuatro configuraciones en la raíz:

| Archivo | Carpeta | Servidor que levanta | Uso |
|---|---|---|---|
| `playwright.config.ts` | `e2e/` | `npm run dev` en `localhost:3000` (o `PLAYWRIGHT_BASE_URL`) | Flujos generales. |
| `playwright.parity.config.ts` | `e2e/parity/` | `npm run build` y `next start -p 3100` | Paridad visual frente a la aplicación Angular. |
| `playwright.not-found.config.ts` | `e2e/not-found/` | build y `next start` en un puerto libre | Página 404 en producción (spec 037). |
| `playwright.revalidation.config.ts` | `e2e/revalidation/` | build y `next start`, con `REVALIDATE_WARM_ORIGIN` | Revalidación bajo demanda (spec 036). |

Los scripts son `pnpm test:e2e`, `pnpm test:e2e:revalidation` y `pnpm test:e2e:not-found`. Los E2E de la carpeta `e2e/` cubren módulos concretos, por ejemplo `agendar-visitas.spec.ts`, `sala-subasta-multiple-live.spec.ts`, `en-vivo-live.spec.ts`, `profile-required-live.spec.ts` y `galeria-imagenes.spec.ts`.

:::warning Estado de los E2E
La nota de `specs/README.md` indica que algunos E2E todavía están escritos contra datos de simulación. Hay que reescribirlos contra cuentas y datos del ambiente QA.
:::

## Pruebas de la capa HTTP

Las pruebas de integración usan un servidor HTTP real o se omiten (Principio IV). No hay backends simulados en el repositorio. Por eso, las pruebas de `core/__tests__/http-client.test.ts` y las de cada Route Handler (`app/api/**/__tests__/route.test.ts`) prueban la lógica con respuestas controladas, no con un servidor de mentira.

## Dónde mirar

- `vitest.config.ts`, `vitest.setup.ts`
- `playwright.config.ts` y las variantes `playwright.*.config.ts`
- `e2e/` y `e2e/parity/`
- Las carpetas `__tests__/` de cada feature
