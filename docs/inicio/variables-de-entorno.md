---
id: variables-de-entorno
title: Variables de entorno
sidebar_position: 2
description: Nombre, ámbito, obligatoriedad y propósito de cada variable de entorno de plp-fend, con el archivo donde se lee, y de las variables de las pruebas E2E agrupadas por suite.
---

# Variables de entorno

Esta página es la referencia de las variables que lee el código de `plp-fend`. Solo se documentan **nombres y propósitos**: los valores reales se piden al equipo y viven en `.env.local`, que nunca se sube al repositorio.

Cada fila indica el archivo donde se lee la variable. Si quieres comprobarlo tú mismo, busca el nombre en el repositorio con `rg "NOMBRE" --glob '!.env*'`.

:::warning No hay `.env.example`
El repositorio no tiene una plantilla `.env.example` ni `.env.local.example`, aunque algunas specs antiguas la mencionan. Esta página es la lista vigente.
:::

## Cómo leer la tabla

- **Ámbito servidor**: la variable se lee en código que corre en Node: Server Components, Route Handlers, Server Actions, `proxy.ts`, `instrumentation.ts` o configuración de Next.js.
- **Ámbito cliente**: la variable se lee en código del navegador. Solo es visible en el bundle si su nombre empieza por `NEXT_PUBLIC_`, y esa parte se fija **en el momento del build**, no al arrancar.
- **Ambos**: se lee en los dos lados.
- Next.js lee `.env.local` al arrancar `pnpm dev` y al ejecutar `pnpm build`. Si cambias una variable, reinicia el proceso.

## Variables de la aplicación

| Variable | Ámbito (servidor/cliente) | Obligatoria | Para qué sirve | Dónde se usa |
|---|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | Ambos | **Sí**, para cualquier página con datos | URL base de la API REST. El cliente HTTP la antepone a cada ruta y quita las barras finales. Si falta, la **primera llamada** lanza el error `NEXT_PUBLIC_API_URL is not configured`. El arranque no la valida. | `core/http-client.ts:35`, `features/recharge-balance/server.ts:25` |
| `NEXT_PUBLIC_SOCKET_URL` | Servidor (Route Handlers) | Sí para subastas en vivo y salas múltiples; no para el resto | Base de los canales WebSocket. El Route Handler arma la URL `…/preoffer/<uid>/?token=…` y se la devuelve al navegador. Sin la variable responde error. | `app/api/auctions/online/[uid]/channel/route.ts:39`, `app/api/auctions/online/[uid]/live-channel/route.ts:29`, `app/api/auctions/multiple-rooms/[slug]/channel/route.ts` |
| `NEXT_PUBLIC_SITE_URL` | Servidor | No. Por defecto `https://www.pasalaposta.com` | Dominio canónico para el sitemap, `robots.txt`, datos JSON-LD y metadatos `canonical`. Si la cadena está vacía usa el valor por defecto. En local, las URL generadas apuntan a producción si no defines esta variable. | `core/site-config.ts:3`, `app/sitemap.ts`, `app/robots.ts` |
| `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` | Cliente | No | Clave pública del widget de reCAPTCHA de los formularios. Si falta, el componente usa una clave por defecto definida en el propio archivo. | `shared/components/recaptcha.tsx:60` |
| `NEXT_PUBLIC_GTM_ID` | Servidor (se inyecta en el HTML) | No | Contenedor de Google Tag Manager (formato `GTM-` seguido de mayúsculas o dígitos). Solo se usa en un build de producción. Un valor con otro formato se ignora. | `core/analytics/config.ts:16`, `app/layout.tsx:32` |
| `NEXT_PUBLIC_SENTRY_DSN` | Ambos | No | DSN de Sentry para errores y trazas. En el cliente es la única fuente. En el servidor sirve de respaldo si falta `SENTRY_DSN`. Sin DSN, Sentry no envía eventos. | `sentry.client.config.ts:4`, `sentry.server.config.ts:4`, `sentry.edge.config.ts:4` |
| `SENTRY_DSN` | Servidor | No | DSN de Sentry para el runtime de Node y el runtime edge. Tiene prioridad sobre `NEXT_PUBLIC_SENTRY_DSN` en el servidor. | `sentry.server.config.ts:4`, `sentry.edge.config.ts:4` |
| `NEXT_PUBLIC_VISANET_MERCHANT_ID` | Servidor | Solo para recargar saldo | Id de comercio de la pasarela Visanet. Es el respaldo de `VISANET_MERCHANT_ID`. Debe tener de 6 a 12 dígitos. | `features/recharge-balance/lib/gateway-config.ts:25` |
| `NEXT_PUBLIC_VISANET_SCRIPT_URL` | Servidor | Solo para recargar saldo | URL del script de la pasarela. Respaldo de `VISANET_SCRIPT_URL`. Debe ser `https` y del dominio de la pasarela. | `features/recharge-balance/lib/gateway-config.ts:26` |
| `VISANET_MERCHANT_ID` | Servidor | Solo para recargar saldo | Igual que la anterior, pero **tiene prioridad** y no se expone al navegador. | `features/recharge-balance/lib/gateway-config.ts:25` |
| `VISANET_SCRIPT_URL` | Servidor | Solo para recargar saldo | Igual que la anterior, con prioridad sobre `NEXT_PUBLIC_VISANET_SCRIPT_URL`. | `features/recharge-balance/lib/gateway-config.ts:26` |
| `REVALIDATE_SECRET` | Servidor | Sí para `POST /api/revalidate`; no para la navegación normal | Secreto compartido con el backend para invalidar la caché de contenido. Debe tener al menos 32 caracteres. Si falta o es corto, el endpoint responde `500` y no invalida nada. El valor nunca se registra. | `features/revalidation/config.ts:34-36`, `app/api/revalidate/route.ts` |
| `REVALIDATE_WARM_ORIGIN` | Servidor | No | Origen al que la revalidación pide volver a generar las páginas. Por defecto `http://127.0.0.1:<PORT>`. Si no es una URL válida, el endpoint falla. | `features/revalidation/config.ts:38` |
| `PORT` | Servidor | No. Por defecto `3000` | Puerto que se usa para calcular el origen por defecto de la revalidación. La imagen de Docker la fija en `3000`. | `features/revalidation/config.ts:39`, `Dockerfile` |

### Variables que Next.js y las herramientas fijan solas

No necesitas definirlas. Las listas aquí para que no te sorprendan al leer el código.

| Variable | Quién la fija | Para qué la usa el código |
|---|---|---|
| `NODE_ENV` | Next.js, Vitest o Playwright | Distingue producción de desarrollo: cookies con `secure` (`core/auth/session.ts:33`, `features/want-to-sell/actions.ts:35`), analítica solo en producción (`core/analytics/config.ts:15`). |
| `NEXT_RUNTIME` | Next.js | `instrumentation.ts` carga `sentry.server.config.ts` o `sentry.edge.config.ts` según el runtime. |
| `TZ` | `vitest.config.ts` (por proyecto) | Fija la zona horaria de las pruebas de fechas (`America/Lima`, `Asia/Tokyo`, `America/New_York`). La aplicación no la lee. |

### Variables que parecen existir, pero no se leen en el código

Las specs y la constitución mencionan varias variables que **no aparecen en el código de la aplicación**. No las configures esperando un efecto:

| Variable | Dónde aparece | Estado en el código |
|---|---|---|
| `CONTACT_SUBMIT_MODE` | `specs/006-contacto` | Sin lectura en el código. |
| `COMPLAINTS_BOOK_SUBMIT_MODE` | `specs/011-libro-de-reclamaciones` | Sin lectura en el código. |
| `WANT_TO_SELL_SUBMIT_MODE`, `REGISTER_SUBMIT_MODE` | `specs/005-quiero-vender`, `specs/013-registrarse` | Sin lectura en el código. |
| `*_API_MODE` (por ejemplo `VISITS_API_MODE`, `AUCTIONS_API_MODE`, `AUTH_API_MODE`) | Specs y tabla de la constitución | Sin lectura en el código. |
| `SITE_URL` | `specs/036-revalidacion-contenido/guia-backend-revalidacion.md` | Es una variable del **backend**. El front end usa `NEXT_PUBLIC_SITE_URL`. |

:::info Por qué importa
La constitución del proyecto contiene la tabla "Variables de Entorno" y las specs la actualizan con filas nuevas. Esa tabla describe lo que se decidió, pero el código actual es la fuente de verdad. Si una spec dice que una variable cambia un comportamiento, comprueba con `rg` que el código la lea antes de depender de ella.
:::

## Variables en Docker

El `Dockerfile` hace dos cosas distintas:

- **En el build**, monta el archivo `.env` como secreto (`--mount=type=secret,id=env,target=/app/.env`). Las variables `NEXT_PUBLIC_*` quedan **incrustadas** en el bundle, así que cambiarlas exige reconstruir la imagen.
- **En el arranque**, la imagen ejecuta `node server.js` y las variables de servidor se pasan con `docker run --env-file .env`. `PORT=3000` y `HOSTNAME=0.0.0.0` vienen fijados en la imagen.

El `.dockerignore` excluye `.env*`, así que ningún archivo de entorno entra en la imagen por copia directa.

## Variables de pruebas E2E

Las suites E2E de la carpeta `e2e/` se dividen en pruebas que siempre corren y **suites en vivo**. Las suites en vivo son opt-in: si falta su variable de activación, Playwright las marca como `skipped` y no falla.

Reglas comunes:

- Las rutas de `storageState` deben ser **absolutas**. Los helpers lo comprueban con `isAbsolute`.
- Los archivos de sesión se **leen**; las pruebas no los escriben.
- Las credenciales son de una cuenta de QA y nunca se guardan en el repositorio.

### Configuración general de Playwright

| Variable | Obligatoria | Para qué sirve | Dónde se usa |
|---|---|---|---|
| `PLAYWRIGHT_BASE_URL` | No. Por defecto `http://localhost:3000` | URL del servidor que prueba `playwright.config.ts`. | `playwright.config.ts:3` |
| `CI` | No | Si está definida, Playwright no reutiliza un servidor que ya esté corriendo (`reuseExistingServer`). | `playwright.config.ts:24` |
| `NOT_FOUND_E2E_PORT` | No. Por defecto `3101` | Puerto de `pnpm test:e2e:not-found`. | `playwright.not-found.config.ts:12` |
| `REVALIDATE_E2E_PORT` | No. Por defecto `3100` | Puerto de `pnpm test:e2e:revalidation`. | `playwright.revalidation.config.ts:10` |

### Paridad visual (`E2E_PARITY`)

Compara la aplicación Next.js con la aplicación Angular de QA. Se ejecuta con `playwright.parity.config.ts`, que no tiene script en `package.json`.

| Variable | Obligatoria | Para qué sirve | Dónde se usa |
|---|---|---|---|
| `E2E_PARITY` | Sí, con valor `1` | Activa la suite. Cualquier otro valor la desactiva. | `e2e/parity/support/settings.ts` |
| `NEXT_PUBLIC_API_URL` | Sí, en una ejecución de paridad | Debe ser **exactamente** la URL de la API de QA definida en `settings.ts`. Si no coincide, la suite falla antes de capturar nada. | `e2e/parity/support/settings.ts:144` |
| `PARITY_ANGULAR_URL` | Sí si la suite está activa | URL `https` de la aplicación Angular. No puede apuntar a un host de producción. | `e2e/parity/support/settings.ts` |
| `PARITY_NEXT_URL` | No. Por defecto `http://localhost:3100` | URL de la aplicación Next.js. Solo `localhost` o `127.0.0.1`. | `e2e/parity/support/settings.ts` |
| `PARITY_ANGULAR_STATE` | Sí si la suite está activa | Ruta absoluta al `storageState` de la aplicación Angular. | `e2e/parity/support/settings.ts` |
| `PARITY_NEXT_STATE` | Sí si la suite está activa | Ruta absoluta al `storageState` de la aplicación Next.js. | `e2e/parity/support/settings.ts` |
| `PARITY_AREA` | No | Área a comparar. Debe ser uno de los valores de `PARITY_AREAS`. | `e2e/parity/support/settings.ts` |
| `PARITY_ONLY` | No | Lista de pantallas concretas a comparar. | `e2e/parity/support/settings.ts` |
| `PARITY_ALLOW_SUBMIT` | No | Tipos de envío de formulario que la suite puede ejecutar. Cualquier valor desconocido lanza error. | `e2e/parity/support/settings.ts` |
| `PARITY_CAPTCHA_PLACEHOLDER` | No | Valor que sustituye al captcha en las capturas. | `e2e/parity/support/settings.ts` |

### Sesión y cuentas

| Suite (archivo) | Variables | Obligatoria para correrla | Para qué sirve |
|---|---|---|---|
| Login real (`e2e/auth-login-live.spec.ts`) | `E2E_LIVE_LOGIN=1`, `E2E_LOGIN_EMAIL`, `E2E_LOGIN_PASSWORD` | Las tres | Inicia sesión contra la API real y comprueba el bloque de cuenta y el cierre de sesión. |
| Perfil requerido (`e2e/profile-required-live.spec.ts`) | `E2E_PROFILE_REQUIRED_STORAGE_STATE` | Sí | `storageState` de una cuenta de QA marcada con perfil incompleto. |
| Agendar visitas (`e2e/agendar-visitas.spec.ts`) | `E2E_VISITS=1`, `E2E_VISITS_STORAGE_STATE` (absoluta), `E2E_VISITS_UID` | `E2E_VISITS` y `E2E_VISITS_STORAGE_STATE` | `E2E_VISITS_UID` es opcional: si falta, toma el primer enlace de `/subastas`. |
| Galería de imágenes (`e2e/galeria-imagenes.spec.ts`) | `E2E_GALLERY_UID` | No | Subasta concreta. Si falta, toma el primer enlace de `/subastas`. |
| Analítica (`e2e/analytics.spec.ts`) | `E2E_ANALYTICS=1` | Sí | Requiere un build de producción con `NEXT_PUBLIC_GTM_ID=GTM-TEST000`, según el propio archivo. |

### Subasta en vivo

Helper: `e2e/support/live-auction.ts`. Spec: `e2e/en-vivo-live.spec.ts`.

| Variable | Obligatoria | Para qué sirve |
|---|---|---|
| `E2E_LIVE_AUCTION=1` | Sí | Activa la suite. |
| `E2E_LIVE_UID` | Sí | Uid de la subasta en vivo de QA. |
| `E2E_LIVE_STORAGE_STATE` | Sí (ruta absoluta) | Sesión de la cuenta que participa. |

### Sala de subasta múltiple

Helper: `e2e/support/room-live.ts`. Spec: `e2e/sala-subasta-multiple-live.spec.ts`.

| Variable | Obligatoria | Para qué sirve |
|---|---|---|
| `E2E_LIVE_ROOM=1` | Sí | Activa la suite. |
| `E2E_ROOM_SLUG` | Sí | Slug de la sala de QA. |
| `E2E_ROOM_STORAGE_STATE` | Sí (ruta absoluta) | Sesión de la cuenta que participa. |
| `E2E_ROOM_ALLOW_BID=1` | No | Permite los escenarios que **pujan**. Requiere también las variables anteriores y el permiso del responsable para esa ejecución. |

### Sobre cerrado

Spec: `e2e/sobre-cerrado-live.spec.ts`.

| Variable | Obligatoria | Para qué sirve |
|---|---|---|
| `E2E_SEALED_ENVELOPE_TOKEN` | Sí | Token de un sobre cerrado de QA. |
| `E2E_SEALED_ENVELOPE_EMAIL` | Sí | Correo de la cuenta de prueba. |
| `E2E_SEALED_ENVELOPE_PIN` | Sí | PIN de la cuenta de prueba. |

La suite solo corre si están **las tres**.

### Revalidación en producción

Spec: `e2e/revalidation/revalidation.prod.spec.ts`. Config: `playwright.revalidation.config.ts`.

| Variable | Obligatoria | Para qué sirve |
|---|---|---|
| `REVALIDATE_SECRET` | Sí | Debe ser el mismo valor que tiene el backend. La configuración de Playwright la pasa al servidor que levanta. Si está vacía, el endpoint responde `500`. |

Más detalle en [Caché y revalidación](/docs/arquitectura/cache-revalidacion) y [Pruebas](/docs/arquitectura/pruebas).
