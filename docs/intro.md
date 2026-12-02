---
id: intro
sidebar_position: 1
title: Introducción
description: Qué es PLP, con qué tecnologías está construido, cómo está organizado el repositorio y cómo usar este sitio.
---

# Introducción

Esta documentación describe el **front end de Pasala Posta (PLP)**, la aplicación web de subastas de vehículos y bienes de la empresa. Está pensada para programadores que se incorporan al proyecto, para quien revisa un cambio y para quien necesita entender por qué una pantalla se comporta como se comporta.

## Empieza aquí

Si es tu primer día en el proyecto, sigue estas cuatro páginas en orden:

1. **[Requisitos e instalación](/docs/inicio/requisitos-e-instalacion)**: herramientas, Node y pnpm, clonado, `.env.local` y primer arranque con `pnpm dev`.
2. **[Variables de entorno](/docs/inicio/variables-de-entorno)**: qué variable se necesita, dónde se lee y qué pasa si falta.
3. **[Scripts y flujo diario](/docs/inicio/scripts-y-flujo-diario)**: cada script, el ciclo de trabajo con TDD, lint y Playwright.
4. **[Estructura del proyecto](/docs/inicio/estructura-del-proyecto)**: el árbol del repositorio, dónde va cada cosa y los diagramas generales.

## Qué es PLP

PLP es el sitio público y privado desde el que las personas:

- consultan las subastas, sus lotes y sus detalles, con galería de imágenes;
- participan en subastas en línea, en subastas a sobre cerrado, en subastas múltiples y en subastas en vivo;
- agendan visitas a los vehículos y bienes;
- gestionan su cuenta: perfil, estado de cuenta, recarga y recuperación de saldo, historial de facturación, subastas en las que han pujado y favoritos;
- leen el contenido institucional (quiénes somos, cómo participar, preguntas frecuentes, términos, privacidad, blog, contacto).

El sitio consume una **API REST propia** (`NEXT_PUBLIC_API_URL`) y, para las salas en vivo, **canales WebSocket** (`NEXT_PUBLIC_SOCKET_URL`). El front end no tiene backend propio de negocio: solo un BFF delgado dentro de Next.js que protege la sesión.

## Stack

Las versiones se toman de `package.json` del repositorio.

| Área | Tecnología | Versión en `package.json` |
|---|---|---|
| Framework | Next.js con App Router | `next` 16.3.6 |
| UI | React | `react` 19.2.8 |
| Lenguaje | TypeScript en modo `strict` | `typescript` ^5 |
| Estilos | Tailwind CSS | `tailwindcss` ^4 |
| Componentes | shadcn/ui (`components.json`) y Base UI | `@base-ui/react` ^1.8.0 |
| Datos desde cliente | TanStack Query | `@tanstack/react-query` ^5.103.2 |
| Estado global de cliente | Zustand | `zustand` ^5.0.15 |
| Formularios | React Hook Form + Zod | `react-hook-form` ^7.88.0, `zod` ^4.6.5 |
| Pruebas unitarias | Vitest y Testing Library | `vitest` ^5.0.1, `@testing-library/react` ^16.3.3 |
| Pruebas E2E | Playwright | `@playwright/test` ^1.63.0 |
| Monitorización | Sentry | `@sentry/nextjs` ^10.75.2 |

La constitución del proyecto fija este stack para todos los módulos (Principio I). Consulta [Convenciones](/docs/arquitectura/convenciones) y [Constitución](/docs/speckit/constitucion) para ver las reglas completas.

## Organización del repositorio

Estas son las carpetas de nivel superior del repositorio `plp-fend`:

| Carpeta | Qué contiene |
|---|---|
| `app/` | Solo rutas de Next.js: páginas, layouts, Route Handlers (`app/api/`) y `proxy.ts` en la raíz. Sin lógica de negocio pesada. |
| `core/` | Infraestructura compartida: cliente HTTP tipado (`core/http-client.ts`), sesión y autenticación (`core/auth/`), WebSocket base (`core/realtime/`), analítica y configuración del sitio. |
| `features/` | Un directorio por módulo funcional (por ejemplo `features/live-auction/`). Cada uno expone un único punto de entrada. |
| `shared/` | Componentes y utilidades reutilizables sin lógica de dominio. |
| `components/` | Componentes de shadcn/ui (`components/ui/`). |
| `e2e/` | Pruebas de extremo a extremo con Playwright, incluida la paridad visual y la revalidación. |
| `specs/` | Artefactos SpecKit de cada módulo (`NNN-nombre/`): especificación, plan, investigación, modelo de datos, contratos, guía rápida y tareas. |
| `.specify/` | Constitución, plantillas y scripts de SpecKit. |
| `../plp-doc/` | Este sitio de documentación (Docusaurus), en un repositorio hermano. No forma parte de la aplicación. |

Cada feature sigue la misma forma: componentes de presentación, hooks, acciones de servidor o clientes HTTP, y pruebas en su carpeta `__tests__/`. Las rutas de `app/` importan siempre desde un alias (`@features/...`, `@core/...`, `@shared/...`, `@app/...` o `@/...`), nunca con rutas relativas que suben carpetas.

## Cómo ejecutar la aplicación

Los pasos completos (Node, pnpm, `.env.local`, `pnpm dev` y solución de errores frecuentes) están en [Requisitos e instalación](/docs/inicio/requisitos-e-instalacion). Los scripts de `package.json` están en [Scripts y flujo diario](/docs/inicio/scripts-y-flujo-diario).

La variable más importante es `NEXT_PUBLIC_API_URL`, la URL base de la API: la aplicación no tiene modo mock y todas las llamadas van a esa URL. La lista completa está en [Variables de entorno](/docs/inicio/variables-de-entorno). Nunca se deben guardar valores reales de entorno ni secretos en el repositorio.

## Cómo ejecutar este sitio de documentación

```bash
pnpm --dir plp-doc install   # primera vez
pnpm --dir plp-doc start     # desarrollo, con recarga en vivo
pnpm --dir plp-doc build     # genera el sitio estático en plp-doc/build
```

## Cómo navegar este sitio

- **[Guía de inicio](/docs/inicio)** reúne la instalación, las variables de entorno, los scripts y la estructura del repositorio.
- **[Arquitectura](/docs/arquitectura/vision-general)** explica las capas, el flujo de datos con la API, la autenticación, la caché, el tiempo real, las pruebas y las convenciones del código.
- **[SpecKit](/docs/speckit/que-es-speckit)** explica el método spec-driven con el que se construyó el proyecto, sus artefactos, la constitución y cómo crear un módulo nuevo.
- **[Módulos](/docs/modulos)** tiene una página por cada uno de los 46 módulos (001 a 046), con su estado, sus rutas, sus flujos principales, sus contratos y sus pruebas. El [índice de módulos](/docs/speckit/indice-de-modulos) los resume en una tabla.
- **Artefactos SpecKit** (sección de la barra superior) muestra en modo lectura los documentos originales de `specs/`. Se generan a partir de los mismos archivos, así que no hay copias que puedan quedar desfasadas.
- La **búsqueda** del encabezado indexa esta documentación y los artefactos, en español e inglés.

Los diagramas están escritos en Mermaid y se renderizan en la página. Los enlaces a artefactos originales apuntan a `/artefactos/<módulo>/<documento>`.

:::note Idioma
Los textos de la documentación están en español neutro. Los nombres técnicos (archivos, funciones, endpoints, componentes) se mantienen tal como aparecen en el código.
:::
