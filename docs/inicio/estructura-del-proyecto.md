---
id: estructura-del-proyecto
title: Estructura del proyecto
sidebar_position: 4
description: Árbol anotado de plp-fend, responsabilidad de cada capa, alias de importación, dónde poner una página, una feature o una prueba, y diagramas generales del sistema y de los módulos.
---

# Estructura del proyecto

Esta página te orienta en el repositorio `plp-fend`. Para la justificación de las capas, lee [Visión general](/docs/arquitectura/vision-general); aquí encuentras el mapa práctico.

## Árbol anotado

Las carpetas y archivos son los que existen en el repositorio. Los niveles más profundos se describen en las tablas de abajo.

```text
plp-fend/
├── app/                        Rutas de Next.js (App Router). Solo composición.
│   ├── (public)/               Páginas públicas con cabecera y pie (subastas, blog, contacto...)
│   ├── (standalone)/           Páginas sin cabecera ni pie (login, sala en vivo, sobre cerrado...)
│   ├── (admin)/admin/          Área privada /admin, protegida por proxy.ts
│   ├── api/                    Route Handlers: BFF propio (sesión, canales, favoritos, revalidación...)
│   ├── layout.tsx              Layout raíz (carga Google Tag Manager en producción)
│   ├── not-found.tsx           Página 404
│   └── robots.ts, sitemap.ts   Metadatos de rastreo
├── core/                       Infraestructura transversal: no conoce módulos concretos
│   ├── auth/                   Sesión por cookies y llamadas de autenticación
│   ├── analytics/              Configuración de Google Tag Manager
│   ├── realtime/               WebSocket base con reconexión
│   ├── http-client.ts          Cliente HTTP tipado: única salida hacia la API
│   └── site-config.ts          SITE_URL del sitio
├── features/                   30 módulos funcionales (mapa más abajo)
│   └── <modulo>/               index.ts (punto de entrada), components, hooks, server, __tests__
├── shared/                     Utilidades y componentes sin lógica de dominio
│   ├── components/ hooks/ lib/ types/ animations/
├── components/ui/              Componentes de shadcn/ui (configurados en components.json)
├── e2e/                        Playwright: specs, support/, parity/, revalidation/, not-found/
├── __tests__/                  Pruebas de archivos de la raíz (proxy.test.ts)
├── specs/                      Artefactos SpecKit 001 a 047, más _source-maps/
├── .specify/                   Constitución, plantillas y scripts de SpecKit
├── .claude/                    Configuración de Claude Code y skills del proyecto
├── public/                     assets/, audio/, images/: archivos servidos tal cual
├── .lighthouse/                Informes JSON de Lighthouse de varias páginas
├── proxy.ts                    Guardas por cookie: /admin, formularios de invitados, pasos de vender
├── instrumentation.ts          Carga la configuración de Sentry según el runtime
├── sentry.client.config.ts     Sentry en el navegador
├── sentry.server.config.ts     Sentry en Node
├── sentry.edge.config.ts       Sentry en el runtime edge
├── next.config.ts              output "standalone", redirecciones heredadas y dominios de imágenes
├── Dockerfile · .dockerignore  Imagen de producción (Node 24, salida standalone)
├── vitest.config.ts            Proyectos de pruebas (unitarias y zonas horarias)
├── vitest.setup.ts             Configuración global de Vitest
├── playwright*.config.ts       Cuatro configuraciones: principal, paridad, 404 y revalidación
└── tsconfig.json · eslint.config.mjs · .prettierrc.json · components.json
```

:::info Qué es `proxy.ts`
En Next.js 16, `proxy.ts` sustituye a `middleware.ts`. Su `matcher` cubre `/admin/*`, `/auth/login`, `/auth/forgot-password`, `/auth/reset-password` y los pasos de `/quiero-vender/paso/`. Solo mira cookies: la comprobación real de la sesión se repite en las páginas.
:::

## Qué va en cada capa

| Capa | Responsabilidad | Puede importar de | Ejemplo real |
|---|---|---|---|
| `app/` | Rutas, layouts, metadatos y Route Handlers. Sin lógica de negocio pesada. | `features/` (por su `index.ts`), `core/`, `shared/` | `app/(public)/subastas/[uid]/page.tsx` |
| `features/<modulo>/` | Un módulo funcional completo: componentes, hooks, clientes de API, acciones de servidor y pruebas. | `core/`, `shared/` y sus propios archivos | `features/live-auction/` |
| `core/` | Infraestructura compartida: HTTP, sesión, realtime, analítica y configuración. | Solo otras partes de `core/` | `core/http-client.ts`, `core/auth/session.ts` |
| `shared/` y `components/ui/` | UI y utilidades reutilizables sin dominio. | Solo `shared/` y `components/ui/` | `shared/components/recaptcha.tsx` |

La regla de dependencias está en la constitución (Principio II) y se refuerza con ESLint. Las razones se explican en [Convenciones](/docs/arquitectura/convenciones).

## Alias de importación

Los alias se definen en `tsconfig.json` (`compilerOptions.paths`) y se replican en `vitest.config.ts`.

| Alias | Apunta a |
|---|---|
| `@/*` | raíz del repositorio |
| `@app/*` | `app/` |
| `@core/*` | `core/` |
| `@shared/*` | `shared/` |
| `@features/*` | `features/` |

Reglas prácticas:

- Entre carpetas de nivel superior, importa **siempre con alias**. Las rutas relativas que suben carpetas (`../`) están prohibidas por ESLint.
- Dentro de una misma feature puedes usar imports relativos cortos (`./` o `../` a un nivel).
- Importa de una feature **solo** desde su `index.ts`, no desde sus carpetas internas.

```ts
// Correcto
import { loginHref } from "@core/auth/return-url";
import { SocialNetworks } from "@features/layout";

// Incorrecto: ruta relativa que sube carpetas
import { loginHref } from "../../core/auth/return-url";
```

## Dónde poner algo nuevo

| Quiero añadir... | Dónde va | Referencia |
|---|---|---|
| Una página pública | `app/(public)/<ruta>/page.tsx` | `app/(public)/blog/` |
| Una página sin cabecera ni pie | `app/(standalone)/<ruta>/page.tsx` | `app/(standalone)/en-vivo/` |
| Una página del área privada | `app/(admin)/admin/<ruta>/page.tsx` | `app/(admin)/admin/` |
| Un endpoint propio del front end (BFF) | `app/api/<recurso>/route.ts` | `app/api/auth/session/route.ts` |
| Lógica de un módulo nuevo | `features/<nombre>/` con un `index.ts` que exporte lo público | `features/faq/` |
| Una llamada a la API | Cliente o lectura dentro de la feature, usando `httpClient` de `core/` | `core/http-client.ts` |
| Un componente reutilizable sin dominio | `shared/components/` | `shared/components/` |
| Un componente de shadcn/ui | `components/ui/`, generado con el CLI de shadcn | `components.json` |
| Una prueba unitaria o de componente | `features/<nombre>/__tests__/` | `features/faq/__tests__/` |
| Una prueba E2E | `e2e/<nombre>.spec.ts` | `e2e/preguntas-frecuentes.spec.ts` |
| Documentación SpecKit de un módulo | `specs/NNN-nombre/` | [Cómo crear un módulo](/docs/speckit/como-crear-un-modulo) |

:::tip Antes de crear nada
Busca si ya existe una feature para el tema. Las 30 carpetas de `features/` cubren la mayoría de los flujos, y reutilizarla evita duplicar hooks y clientes.
:::

## Mapa de features por área

Cada carpeta de `features/` pertenece a una de las cinco áreas de la documentación de módulos. Los nombres son los de la carpeta, no los del módulo SpecKit.

| Área (docs/modulos) | Features |
|---|---|
| [Páginas institucionales](/docs/modulos/paginas-institucionales) (12) | `home`, `layout`, `about`, `participate`, `want-to-sell`, `contact`, `social-support`, `faq`, `privacy-policies`, `terms-conditions`, `complaints-book`, `blog` |
| [Cuentas y acceso](/docs/modulos/cuentas-y-acceso) (4) | `register`, `auth`, `profile-required`, `auction-preferences` |
| [Subastas](/docs/modulos/subastas) (5) | `auctions`, `multiple-auction-room`, `live-auction`, `sealed-envelope`, `auction-visits` |
| [Administración](/docs/modulos/administracion) (7) | `profile`, `account-statement`, `recharge-balance`, `recover-balance`, `billing-history`, `my-auctions`, `favorites` |
| [Transversales](/docs/modulos/transversales) (2) | `revalidation`, `not-found` |

Algunos módulos de la documentación no tienen carpeta con su nombre en `features/`. Por ejemplo, la paridad visual (031) vive en `e2e/parity/`, y la sustentabilidad (035) ya no tiene feature: la ruta `/sustentabilidad` redirige a `/apoyo-social` en `next.config.ts`.

## Diagrama general del sistema

El siguiente diagrama muestra el navegador, Next.js con sus capas internas, la API y los servicios externos. Los nombres entre paréntesis son las variables de entorno que activan cada conexión (ver [Variables de entorno](/docs/inicio/variables-de-entorno)).

```mermaid
flowchart TB
  NAV["Navegador"]

  subgraph NEXT["Next.js 16 con App Router"]
    direction TB
    PX["proxy.ts<br/>guardas de /admin y de los pasos de vender"]
    PAGES["app/ páginas y layouts<br/>Server Components"]
    CLIENT["Client Components<br/>use client"]
    RH["Route Handlers<br/>app/api/**/route.ts (BFF)"]
    SA["Server Actions<br/>features/*/actions.ts (BFF)"]
    INS["instrumentation.ts<br/>Sentry en servidor"]
    subgraph CAPAS["Capas de código"]
      direction LR
      FEAT["features/<br/>módulos"]
      CORE["core/<br/>HTTP, sesión, realtime"]
      SHARED["shared/ y components/ui"]
    end
  end

  API["API REST<br/>NEXT_PUBLIC_API_URL"]
  WS["Servidor de sockets<br/>NEXT_PUBLIC_SOCKET_URL"]
  SENTRY["Sentry<br/>SENTRY_DSN"]
  GTM["Google Tag Manager<br/>NEXT_PUBLIC_GTM_ID, solo producción"]
  VISA["Pasarela Visanet<br/>VISANET_SCRIPT_URL"]
  RECAP["Google reCAPTCHA<br/>NEXT_PUBLIC_RECAPTCHA_SITE_KEY"]
  CDN["Imágenes<br/>cdn.pasalaposta.com y S3"]

  NAV -->|"petición de página"| PX
  PX --> PAGES
  PAGES --> CLIENT
  CLIENT -->|"fetch a /api"| RH
  CLIENT -->|"formularios"| SA
  CLIENT -->|"canal en vivo con token"| WS
  PAGES --> FEAT
  RH --> FEAT
  SA --> FEAT
  FEAT --> CORE
  FEAT --> SHARED
  CORE -->|"Authorization Bearer"| API
  NAV -->|"errores y trazas"| SENTRY
  INS -.->|"errores del servidor"| SENTRY
  PAGES -->|"script inline"| GTM
  CLIENT -->|"carga del script"| VISA
  CLIENT -->|"widget"| RECAP
  NAV -->|"next/image"| CDN

  classDef app fill:#2556f0,color:#ffffff,stroke:#2556f0
  classDef light fill:#eff5ff,color:#23252e,stroke:#2556f0
  classDef dark fill:#23252e,color:#ffffff,stroke:#23252e
  classDef accent fill:#e1fe2f,color:#23252e,stroke:#23252e
  class PX,PAGES,CLIENT,RH,SA,INS app
  class FEAT,CORE,SHARED light
  class API,WS dark
  class SENTRY,GTM,VISA,RECAP,CDN accent
```

Puntos clave del diagrama:

- El navegador **nunca** habla directamente con la API REST. Las llamadas pasan por Route Handlers o Server Actions, que añaden el token desde una cookie `httpOnly`. Detalles en [Flujo BFF](/docs/arquitectura/flujo-bff).
- Las salas en vivo son la excepción parcial: el navegador abre el WebSocket con una URL que le entrega un Route Handler, con un token de uso limitado. Detalles en [Tiempo real](/docs/arquitectura/tiempo-real).
- Google Tag Manager, Visanet y reCAPTCHA son **externos**: la aplicación solo carga sus scripts. Sentry recibe errores del navegador y del servidor.

## Diagrama de módulos por área

Este diagrama muestra cómo las carpetas de `features/` se agrupan en las cinco áreas de la documentación. Cada área enlaza a sus páginas de módulo.

```mermaid
flowchart LR
  F["features/<br/>30 carpetas"]

  subgraph G1["Páginas institucionales"]
    direction TB
    G1A["home, layout, about, participate,<br/>want-to-sell, contact, social-support,<br/>faq, privacy-policies, terms-conditions,<br/>complaints-book, blog"]
  end

  subgraph G2["Cuentas y acceso"]
    direction TB
    G2A["register, auth, profile-required,<br/>auction-preferences"]
  end

  subgraph G3["Subastas"]
    direction TB
    G3A["auctions, multiple-auction-room,<br/>live-auction, sealed-envelope,<br/>auction-visits"]
  end

  subgraph G4["Administración"]
    direction TB
    G4A["profile, account-statement,<br/>recharge-balance, recover-balance,<br/>billing-history, my-auctions, favorites"]
  end

  subgraph G5["Transversales"]
    direction TB
    G5A["revalidation, not-found"]
  end

  F --> G1A
  F --> G2A
  F --> G3A
  F --> G4A
  F --> G5A

  classDef area fill:#eff5ff,color:#23252e,stroke:#2556f0
  classDef root fill:#2556f0,color:#ffffff,stroke:#2556f0
  class F root
  class G1A,G2A,G3A,G4A,G5A area
```

Las áreas y sus páginas de módulo:

- [Páginas institucionales](/docs/modulos/paginas-institucionales)
- [Cuentas y acceso](/docs/modulos/cuentas-y-acceso)
- [Subastas](/docs/modulos/subastas)
- [Administración](/docs/modulos/administracion)
- [Transversales](/docs/modulos/transversales)

## Docker

El `Dockerfile` construye una imagen de producción en dos etapas sobre `node:24-bookworm-slim`. Compila con `pnpm build` usando el `.env` montado como secreto, y la imagen final ejecuta `node server.js` como usuario `node`. Las variables de entorno y su efecto en el build están en [Variables de entorno](/docs/inicio/variables-de-entorno#variables-en-docker).

## Enlaces relacionados

- [Visión general de la arquitectura](/docs/arquitectura/vision-general): capas y dependencias con más detalle.
- [Convenciones](/docs/arquitectura/convenciones): nombres, imports, lint y commits.
- [Scripts y flujo diario](/docs/inicio/scripts-y-flujo-diario): comandos para trabajar cada día.
