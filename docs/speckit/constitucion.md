---
sidebar_position: 3
title: Constitución
description: Resumen de los principios de la constitución del proyecto (versión 2.3.0), sus reglas clave y el historial de enmiendas.
---

# Constitución

La constitución es el documento de gobierno del proyecto. Vive en `.specify/memory/constitution.md` y **prevalece sobre cualquier práctica ad hoc**. Los planes, las tareas y la revisión de código deben comprobar su cumplimiento antes de dar un módulo por terminado.

**Versión vigente: 2.3.0** · Ratificada el 2026-09-22 · Última enmienda el 2026-11-30.

Esta página resume la constitución. Ante cualquier duda, el texto original es la referencia.

## Principios

| # | Principio | Regla central |
|---|---|---|
| I | El stack es fijo | Next.js 16 con App Router, React 19, TypeScript `strict`. UI con shadcn/ui, Radix y Tailwind. Estado global con Zustand. Formularios con React Hook Form y Zod. Enmascarado con `react-imask`. Notificaciones con `sonner` y diálogos de Radix. Fetching desde cliente con TanStack Query. WebSocket con un wrapper de reconexión propio. Monitorización con `@sentry/nextjs`, GTM y GA4. |
| II | Estructura por features | `app/` solo rutas; `features/<nombre>/` con un único `index.ts`; `shared/` sin lógica de dominio; `core/` con cliente HTTP, auth, WebSocket base y configuración. Nombres de archivo en `kebab-case`, componentes en `PascalCase`, hooks con `use`. |
| III | Server Components por defecto | `"use client"` solo donde hace falta, en el archivo más específico. Los datos en tiempo real se leen en el servidor para el render inicial y se hidratan por WebSocket. |
| IV | Estados explícitos y cliente HTTP tipado | Todo flujo remoto pasa por `core/http-client.ts`. Cada feature modela carga, vacío, error y éxito como unión de tipos. Un 403 dispara invalidación centralizada de sesión. **No hay backends mock, fixtures de API ni interruptores `*_API_MODE`.** |
| V | Autenticación en cookies httpOnly | Tokens en cookies `httpOnly`, `secure`, `sameSite`, nunca en `localStorage`. Protección de rutas en `proxy.ts`. Reglas de entrada de las salas `/sala-subasta-multiple/{slug}` y `/en-vivo/{uid}`. |
| VI | Mecánicas de Next.js 16 | `proxy.ts` (sustituye a `middleware.ts`), `params` y `searchParams` como `Promise`, Turbopack por defecto, `"use cache"` permitido solo para contenido semiestático y nunca para saldo, sesión o estado de subasta en vivo. |
| VII | Testing obligatorio (NO NEGOCIABLE) | Strict TDD. Vitest y Testing Library para unidades y componentes; Playwright para flujos completos. Mínimo 80% de statements y branches por módulo. |
| VIII | Imports con alias y linters sin advertencias | Alias `@`, `@core`, `@shared`, `@features`, `@app`. ESLint y Prettier obligatorios. El build debe fallar ante cualquier advertencia de ESLint. |
| IX | SEO en páginas públicas | Toda ruta de `app/(public)/**` exporta metadata con `title`, `description`, `openGraph` y `alternates.canonical`. Las rutas de `app/(admin)/**` se excluyen de indexación. |

## Variables de entorno

La constitución incluye la tabla de variables de entorno. Solo documenta nombres y propósito; los valores nunca se guardan en el repositorio. Algunas variables destacadas:

- `NEXT_PUBLIC_API_URL`: base de la API REST.
- `NEXT_PUBLIC_SOCKET_URL`: base de los WebSockets de las subastas en vivo y múltiples.
- `NEXT_PUBLIC_SITE_URL`: URL pública para metadata, `sitemap.ts` y `robots.ts`.
- `REVALIDATE_SECRET` y `REVALIDATE_WARM_ORIGIN`: solo de servidor, para la revalidación bajo demanda (036).
- `VISANET_MERCHANT_ID` y `VISANET_SCRIPT_URL`: variantes solo de servidor de la pasarela.

Todo módulo que añada una variable debe agregarla a esta tabla como parte de su definición de terminado.

## Política de versiones

- **MAJOR**: eliminar o redefinir de forma incompatible un principio.
- **MINOR**: añadir un principio o ampliar materialmente la guía de uno existente.
- **PATCH**: aclaraciones de redacción o refinamientos no semánticos.

Cada enmienda requiere el diff propuesto, una justificación y un bump de versión, registrado en el *Sync Impact Report* al inicio del archivo.

## Historial de enmiendas

| Versión | Fecha | Cambio |
|---|---|---|
| 1.1.17 | Anterior a 2.0.0 | Se eliminan todos los backends mock, fixtures y conmutadores `*_API_MODE` y `*_SUBMIT_MODE`. |
| 2.0.0 | Posterior a 1.1.17 | MAJOR. La regla de `/sala-subasta-multiple/{slug}` pasa de "siempre admite" a las reglas de entrada de la aplicación Angular (sesión, términos de hoy, saldo). Origen: spec 029, FR-001. |
| 2.1.0 | Posterior a 2.0.0 | MINOR. Se añaden las reglas de entrada de la sala en vivo `/en-vivo/{uid}` (sesión, sancionado, términos de la familia `online`, saldo con falla cerrada). Origen: spec 030. |
| 2.1.1 | Posterior a 2.1.0 | PATCH. Se añaden `REVALIDATE_SECRET` y `REVALIDATE_WARM_ORIGIN` a la tabla de variables. Origen: spec 036. |
| 2.2.0 | 2026-11-27 | MINOR. Excepción temporal y acotada: solo `044-agendar-visitas` puede simular la API de visitas detrás de `VISITS_API_MODE`. Decisión explícita del dueño. |
| 2.3.0 | 2026-11-30 | MINOR. Se retira la excepción de 2.2.0 porque la API de visitas ya está publicada. El mock, el selector `VISITS_API_MODE` y sus pruebas se eliminan del código. |

Las enmiendas PATCH del *Decision Log* #7 y del Principio I, heredadas de la spec 015, siguen abiertas según el propio documento.

## Bitácora de decisiones

La constitución incluye una bitácora numerada de decisiones del dueño (por ejemplo, la decisión sobre `NoAccessGuard`, que no se migra por ser código muerto). Cada decisión indica su fecha y su motivo. Léela en el archivo original antes de cambiar una regla relacionada.

## Referencias

- Texto completo: `.specify/memory/constitution.md`
- Plantilla: `.specify/templates/constitution-template.md`
- Skill para enmendarla: `speckit-constitution`
