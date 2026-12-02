---
id: requisitos-e-instalacion
title: Requisitos e instalación
sidebar_position: 1
description: Herramientas necesarias, instalación de Node y pnpm, clonado del repositorio, archivo .env.local, primer arranque y solución de los errores más comunes.
---

# Requisitos e instalación

Esta página te lleva desde un equipo vacío hasta la aplicación corriendo en `http://localhost:3000`. Al final tienes una lista de comprobación y una sección de errores frecuentes.

:::info Antes de empezar
Necesitas acceso a la API REST de PLP (`NEXT_PUBLIC_API_URL`). Sin esa URL la aplicación arranca, pero las páginas que consultan datos fallan. Pide al equipo la URL del ambiente de QA y los valores de prueba; no los busques en el repositorio.
:::

## Requisitos

| Herramienta | Versión | Para qué se usa | Cómo comprobarla |
|---|---|---|---|
| Node.js | **20.9.0 o superior** es el mínimo que exige Next.js 16 (`engines` en `node_modules/next/package.json`). **Recomendado: Node 24 LTS**, la misma línea que usa la imagen de Docker (`node:24-bookworm-slim`) y la del equipo de referencia (v24.21.0). | Ejecutar Next.js, Vitest y Playwright | `node -v` |
| pnpm | Versión de referencia **9.12.1**. La imagen de Docker instala `pnpm@10.28.0` (ver la advertencia de abajo). | Instalar dependencias desde `pnpm-lock.yaml` | `pnpm -v` |
| git | Cualquier versión reciente | Clonar el repositorio y trabajar con ramas | `git --version` |
| Chromium para Playwright | Lo instala Playwright | Solo para las pruebas E2E | ver [Errores frecuentes](#errores-frecuentes) |
| Acceso a la API | URL base de la API de QA | Cualquier página con datos | `NEXT_PUBLIC_API_URL` en `.env.local` |

:::note Sin `.nvmrc`
El repositorio **no tiene** `.nvmrc` ni el campo `engines` en `package.json`. Por eso las versiones de esta tabla están tomadas del código (`node_modules/next/package.json`) y de la imagen de Docker, no de un archivo de configuración del proyecto.
:::

## 1. Instalar Node.js

Usa un gestor de versiones para no depender de la instalación del sistema. Las dos opciones habituales son **nvm** y **fnm**.

Con **nvm**:

```bash
nvm install 24
nvm use 24
nvm alias default 24   # opcional: que sea la versión por defecto en nuevas terminales
node -v                # debe mostrar v24.x (mínimo v20.9.0)
```

Con **fnm**:

```bash
fnm install 24
fnm use 24
node -v
```

:::tip Versión explícita
Como no hay `.nvmrc`, escribe siempre la versión (`nvm install 24`, `fnm use 24`). Un `nvm use` sin argumentos no sabrá qué versión elegir.
:::

## 2. Activar pnpm

Node incluye **Corepack**, que gestiona pnpm sin instalarlo globalmente:

```bash
corepack enable
corepack prepare pnpm@9.12.1 --activate
pnpm -v                # debe mostrar 9.12.1
```

Si prefieres instalarlo sin Corepack, usa `npm install -g pnpm@9.12.1`.

:::warning Versión de pnpm
El `package.json` no tiene el campo `packageManager`, así que el repositorio no fija ninguna versión de pnpm. La imagen de Docker usa `pnpm@10.28.0` y el equipo de referencia `9.12.1`. Mientras el equipo no acuerde una versión oficial, usa la de referencia (9.12.1) y no cambies de versión mayor sin avisar.
:::

## 3. Clonar el repositorio

```bash
git clone <url-del-repositorio-plp-fend> plp-fend
cd plp-fend
```

La documentación (`plp-doc`) es un repositorio hermano y no es necesaria para ejecutar la aplicación. Sus comandos están en [Scripts y flujo diario](/docs/inicio/scripts-y-flujo-diario), en la sección del sitio de documentación.

## 4. Instalar dependencias

```bash
pnpm install
```

El archivo `.npmrc` del repositorio contiene `legacy-peer-deps=true`; pnpm lo lee automáticamente.

:::warning No uses npm para instalar
El repositorio versiona **dos** lockfiles: `pnpm-lock.yaml` y `package-lock.json`. La imagen de Docker instala con pnpm y `--frozen-lockfile`. Si ejecutas `npm install`, puedes modificar `package-lock.json` y ensuciar tu rama. Usa `pnpm install` y `pnpm add` para cambiar dependencias.
:::

## 5. Crear `.env.local`

Crea el archivo `.env.local` en la **raíz** del repositorio. Git lo ignora (`.gitignore` contiene `.env*`), así que nunca debe subirse.

```bash
# .env.local  (los valores reales los entrega el equipo)
NEXT_PUBLIC_API_URL=<url-base-de-la-api-de-qa>
```

Para el arranque local basta con `NEXT_PUBLIC_API_URL`. Las demás variables son opcionales o solo se necesitan para funciones concretas (salas en vivo, recarga de saldo, Sentry, analítica). Su nombre, su propósito y dónde se leen están en [Variables de entorno](/docs/inicio/variables-de-entorno).

:::danger Secretos
No copies valores reales a documentos, capturas, issues ni commits. El repositorio no tiene una plantilla `.env.example`, así que la lista de variables de esta documentación es la referencia.
:::

## 6. Arrancar el servidor de desarrollo

```bash
pnpm dev
```

Abre `http://localhost:3000` en el navegador. El script ejecuta `next dev`, con recarga en caliente.

:::info Analítica apagada en desarrollo
Google Tag Manager solo se carga en un build de producción (`core/analytics/config.ts`). En `pnpm dev` no verás el contenedor de GTM, y eso es lo esperado.
:::

## Lista de comprobación del primer arranque

- [ ] `node -v` muestra v20.9.0 o superior (recomendado v24).
- [ ] `pnpm -v` muestra la versión acordada (9.12.1 en la referencia).
- [ ] `pnpm install` termina sin errores.
- [ ] `.env.local` existe y contiene `NEXT_PUBLIC_API_URL`.
- [ ] `pnpm dev` muestra `Ready` y no muestra el error de `NEXT_PUBLIC_API_URL`.
- [ ] `http://localhost:3000` muestra la página de inicio.
- [ ] `http://localhost:3000/subastas` muestra subastas cargadas desde la API.
- [ ] `http://localhost:3000/admin` te redirige al inicio de sesión (la ruta privada está protegida por `proxy.ts`).
- [ ] `pnpm test` termina con todas las pruebas en verde.
- [ ] `pnpm lint` no reporta advertencias.

Cuando todo esté marcado, continúa con [Scripts y flujo diario](/docs/inicio/scripts-y-flujo-diario) y luego con [Estructura del proyecto](/docs/inicio/estructura-del-proyecto).

## Errores frecuentes

| Síntoma | Causa según el código | Solución |
|---|---|---|
| Error `NEXT_PUBLIC_API_URL is not configured` al cargar una página | `core/http-client.ts` lanza el error si la variable está vacía o no existe. | Añade la variable a `.env.local` y **reinicia** `pnpm dev`: Next.js lee las variables al arrancar. |
| La página carga, pero las listas están vacías o muestran error de red | `core/http-client.ts` devuelve un resultado `network` o `http-error` en lugar de lanzar excepciones, así que la página recibe un estado de error. | Revisa que `NEXT_PUBLIC_API_URL` apunte al ambiente correcto y que la API responda desde tu equipo. |
| Una sala en vivo no conecta | `app/api/auctions/online/[uid]/channel/route.ts` responde error si falta `NEXT_PUBLIC_SOCKET_URL` (el log dice `NEXT_PUBLIC_SOCKET_URL is not configured`). | Añade `NEXT_PUBLIC_SOCKET_URL` a `.env.local` y reinicia. |
| La recarga de saldo responde con el estado `gateway-unavailable` | `features/recharge-balance/lib/gateway-config.ts` devuelve `null` si el merchant id no tiene de 6 a 12 dígitos o si el script no es `https` del dominio de la pasarela, y `features/recharge-balance/server.ts` lo traduce a ese estado. | Pide a QA los valores `VISANET_*` o `NEXT_PUBLIC_VISANET_*`. |
| `pnpm: command not found` | pnpm no está activado. | Ejecuta `corepack enable` o instala pnpm como en el paso 2. |
| `pnpm dev` dice que el puerto 3000 está ocupado | Otro proceso usa el puerto. | Libera el puerto o usa `pnpm dev -- -p 3001`. |
| Las pruebas E2E dicen que no encuentran el navegador | Playwright no tiene Chromium instalado. | Ejecuta `pnpm exec playwright install chromium`. |
| `pnpm test:e2e` no arranca el servidor | `playwright.config.ts` lanza `npm run dev` como `webServer` en `http://localhost:3000`. | Ten `npm` disponible (viene con Node), o arranca `pnpm dev` antes y ejecuta las pruebas con el servidor ya en marcha. |
| Un E2E de la carpeta `e2e/` se salta sin error | Las suites en vivo son opcionales y se activan con variables `E2E_*`. | Revisa la sección de E2E en [Variables de entorno](/docs/inicio/variables-de-entorno#variables-de-pruebas-e2e). |
| `pnpm format` modificó archivos que no tocaste | `prettier --write .` reescribe todo el repositorio. | Revierte los cambios no relacionados y usa `pnpm exec prettier --write <archivo>` sobre archivos concretos. |
