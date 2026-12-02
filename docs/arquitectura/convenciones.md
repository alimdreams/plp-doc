---
sidebar_position: 7
title: Convenciones
description: Imports con alias, nombres de archivos, ESLint sin advertencias, commits convencionales, notas de cambio en specs y idioma de la interfaz y de los artefactos.
---

# Convenciones

Estas reglas son las que aplica el código y la revisión. Las que vienen de la constitución se citan por su principio; las demás, de la configuración real del repositorio.

## Imports

- **Solo alias**: entre carpetas de nivel superior (`app`, `core`, `shared`, `features`) se importa con `@/`, `@core/`, `@shared/`, `@features/` o `@app/`. Las rutas relativas que suben carpetas están prohibidas (`no-restricted-imports` en `eslint.config.mjs`, Principio VIII).
- **Dentro de una feature** se permiten imports relativos cortos (`./` o `../` a un solo nivel).
- **Orden**: `import/order` agrupa builtin, externos, internos y alias; ordena alfabéticamente sin distinguir mayúsculas y no deja líneas en blanco entre grupos.
- **Punto de entrada**: cada feature expone un único `index.ts`. Las rutas de `app/` importan desde ahí, no desde carpetas internas.

## Nombres

| Elemento | Convención | Ejemplo |
|---|---|---|
| Archivos | `kebab-case` | `profile-required-modal.tsx` |
| Componentes | `PascalCase` | `ProfileRequiredModal` |
| Hooks | prefijo `use` | `useSession`, `useLiveChannel` |
| Carpetas de módulo | `NNN-nombre` en `specs/`, nombre en `features/` | `specs/030-subasta-en-vivo` y `features/live-auction` |

## Lint y formato

- ESLint con la configuración de Next.js (`core-web-vitals` y TypeScript) y `eslint-plugin-import`. El proyecto espera **cero advertencias**; no hay una categoría de advertencia tolerada (Principio VIII).
- Prettier con `.prettierrc.json`. `.prettierignore` excluye `node_modules`, `.next`, `build`, `coverage` y los lockfiles.
- `pnpm lint` ejecuta ESLint.

## Commits

Se usan **commits convencionales**: `feat(alcance): …`, `fix(alcance): …`, `docs(alcance): …`, `chore(alcance): …`. Los commits de la historia reciente siguen ese formato, por ejemplo `feat(auction-preferences): ask for auction preferences at login, profile and registration`.

## Notas de cambio en las specs

Cada cambio de un módulo se registra en el `spec.md` de ese módulo, en un bloque con esta forma:

```md
> **Changed YYYY-MM-DD** (owner): descripción breve del cambio y su motivo.
```

Algunos módulos también tienen una sección `## Change log` con entradas fechadas. Cuando un cambio sustituye una regla anterior, la nota lo dice y la regla antigua queda como historia, no se borra. El [cómo crear un módulo](/docs/speckit/como-crear-un-modulo) explica el procedimiento completo.

## Idioma

- **Interfaz**: el texto que ve el usuario está en español.
- **Documentación de la aplicación** (`plp-doc/`): español neutro profesional.
- **Artefactos técnicos de SpecKit**: los primeros módulos (001 a 010) están en español. A partir del 011 los encabezados están en inglés. Para la documentación nueva de un módulo, la práctica reciente es el inglés en los artefactos y el español en la UI.
- **Nombres técnicos** (archivos, funciones, endpoints, variables) no se traducen.

## Next.js 16

La constitución (Principio VI) exige algunas mecánicas de la versión 16:

- `proxy.ts` en la raíz sustituye a `middleware.ts`.
- `params` y `searchParams` se esperan como `Promise` en páginas y Route Handlers.
- Turbopack es el bundler por defecto. Las librerías CommonJS puras deben auditarse antes de usarse.

Antes de escribir código de Next.js conviene revisar la documentación de la versión instalada en `node_modules/next/dist/docs/`, como indica `AGENTS.md`.

## Referencias

- `tsconfig.json`, `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`
- Constitución: `.specify/memory/constitution.md`, Principios I a IX
