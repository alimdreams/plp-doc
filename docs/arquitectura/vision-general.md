---
sidebar_position: 1
title: Visión general
description: Capas del front end, organización por features, alias de importación y mapa de dependencias entre carpetas.
---

# Visión general de la arquitectura

El front end se organiza en **cuatro capas de código** en la raíz del repositorio. La regla que lo sostiene es sencilla: las rutas solo componen, las features contienen el comportamiento de cada módulo, y `core/` y `shared/` no conocen ningún módulo concreto.

| Carpeta | Responsabilidad | Ejemplos reales |
|---|---|---|
| `app/` | Rutas de Next.js (App Router): páginas, layouts, Route Handlers y acciones de sesión. Sin lógica de negocio pesada. | `app/(public)/subastas/[uid]/page.tsx`, `app/api/auth/session/route.ts`, `proxy.ts` |
| `features/<nombre>/` | Un módulo funcional: componentes, hooks, clientes HTTP, acciones de servidor, reglas y pruebas. Expone un único punto de entrada `index.ts`. | `features/live-auction/`, `features/profile-required/`, `features/revalidation/` |
| `core/` | Infraestructura transversal: cliente HTTP tipado, sesión por cookies, autenticación, WebSocket base y configuración. | `core/http-client.ts`, `core/auth/session.ts`, `core/realtime/reconnecting-socket.ts` |
| `shared/` y `components/` | UI reutilizable sin lógica de dominio (`shared/`) y componentes de shadcn/ui (`components/ui/`). | `components/ui/dialog.tsx`, `shared/components/retry-button.tsx` |

Estas reglas vienen de la constitución (Principio II) y de la configuración real del repositorio.

## Organización por features

Cada módulo con código tiene una carpeta en `features/` cuyo nombre describe su función (por ejemplo, el módulo `030-subasta-en-vivo` vive en `features/live-auction/`). Dentro de la carpeta, la forma se repite:

```text
features/live-auction/
├── api/            cliente de la API de la sala en vivo
├── components/     componentes de presentación y contenedores
├── hooks/          hooks de cliente (TanStack Query, canal en vivo, pujas)
├── lib/            funciones puras (formato, cuenta atrás, reglas)
├── realtime/       canal WebSocket, reducer de estado y temporizadores
├── server/         lecturas que se ejecutan en el servidor
├── store/          estado de cliente con Zustand, cuando lo necesita
└── __tests__/      pruebas Vitest de la feature
```

No todas las features tienen todas las carpetas. Lo importante es que el resto del proyecto solo entra por el `index.ts` de la feature.

## Alias de importación

Los alias están definidos en `tsconfig.json` (`compilerOptions.paths`) y replicados en `vitest.config.ts`:

| Alias | Carpeta |
|---|---|
| `@/*` | raíz del repositorio |
| `@core/*` | `core/` |
| `@shared/*` | `shared/` |
| `@features/*` | `features/` |
| `@app/*` | `app/` |

ESLint prohíbe las importaciones relativas que suben carpetas (regla `no-restricted-imports` en `eslint.config.mjs`). Consulta [Convenciones](/docs/arquitectura/convenciones).

## Mapa de dependencias

```mermaid
flowchart LR
  APP["app/ rutas y Route Handlers"]
  FEAT["features/modulo"]
  CORE["core/ HTTP, sesión, realtime"]
  SHARED["shared/ y components/ui"]
  API["API REST NEXT_PUBLIC_API_URL"]
  WS["WebSocket NEXT_PUBLIC_SOCKET_URL"]

  APP --> FEAT
  APP --> CORE
  FEAT --> CORE
  FEAT --> SHARED
  CORE --> API
  FEAT --> WS
```

La flecha indica "importa de". `app/` compone features; las features usan `core/` para hablar con la API y `shared/` para la UI. `core/` y `shared/` no importan de `features/`.

## Qué ocurre en una petición de página

```mermaid
flowchart TD
  U["Navegador pide una ruta"] --> PX["proxy.ts: protege /admin y los pasos del wizard"]
  PX --> PG["Página de app/ (Server Component)"]
  PG --> FN["Lectura de features/*/server o features/*/client"]
  FN --> HC["core/http-client.ts"]
  HC --> API["API REST"]
  PG --> CC["Client Components hidratados con datos iniciales"]
  CC --> TQ["TanStack Query para datos desde el cliente"]
```

La página se renderiza en el servidor con los datos iniciales. Solo los componentes que necesitan estado, eventos del navegador o tiempo real se marcan como `"use client"` (Principio III).

## Estados de datos

Cada feature modela carga, vacío, error y éxito como una unión de tipos, no como banderas sueltas. El cliente HTTP nunca lanza excepciones hacia la UI: devuelve `HttpResult<T>` con `ok: true` o `ok: false` y un `reason` (`network`, `http-error` o `parse-error`). Esto está en `core/http-client.ts`.

## Enlaces relacionados

- [Flujo BFF](/docs/arquitectura/flujo-bff): cómo llega una petición a la API.
- [Autenticación y sesión](/docs/arquitectura/autenticacion-sesion): cookies y reglas de entrada.
- [Caché y revalidación](/docs/arquitectura/cache-revalidacion): ISR, etiquetas y revalidación bajo demanda.
- [Tiempo real](/docs/arquitectura/tiempo-real): canales WebSocket de las salas.
- [Pruebas](/docs/arquitectura/pruebas) y [Convenciones](/docs/arquitectura/convenciones).
