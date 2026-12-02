---
sidebar_position: 2
title: Flujo BFF
description: Cómo las peticiones del navegador llegan a la API REST, pasando por Route Handlers, Server Actions y el cliente HTTP tipado.
---

# Flujo BFF: del navegador a la API

El front end actúa como **BFF** (Backend for Frontend): Next.js recibe las peticiones del navegador, las completa con la sesión cuando hace falta y las reenvía a la API REST. El token de la API **nunca llega al navegador**: vive en una cookie `httpOnly` y solo el servidor lo lee.

## Piezas

| Pieza | Dónde está | Para qué |
|---|---|---|
| Route Handlers | `app/api/**/route.ts` | Endpoints propios de Next.js que llama el cliente (sesión, canales WebSocket, favoritos, revalidación). |
| Server Actions | `features/*/actions.ts` con `"use server"`, por ejemplo `features/auth/actions.ts` | Mutaciones iniciadas desde formularios: login, recuperación de contraseña, perfil requerido. |
| Lecturas de servidor | `features/*/client.ts` o `features/*/server/*.ts` | Llamadas a la API ejecutadas en el servidor, con `cache` y `next.revalidate` cuando procede. |
| Cliente HTTP | `core/http-client.ts` | Único punto de salida a la API. Construye la URL, serializa el cuerpo y devuelve `HttpResult<T>`. |
| Sesión | `core/auth/session.ts` | Lee y escribe la cookie de sesión con `next/headers`. |

## Cliente HTTP

`core/http-client.ts` resuelve la URL base con `process.env.NEXT_PUBLIC_API_URL`, quita las barras finales y antepone esa base a cada ruta que empieza por `/`. Si la variable falta, lanza un error claro al configurar la primera llamada.

```text
httpClient.get("/auth/logout/")   →   ${NEXT_PUBLIC_API_URL}/auth/logout/
```

Las rutas que ya son absolutas (`https://…`) se usan tal cual. Las peticiones tienen `Content-Type: application/json` por defecto y aceptan `next`, `cache` y `signal` para controlar caché y cancelación.

Las respuestas nunca se propagan como excepciones:

- `network` cuando `fetch` falla (sin red, tiempo agotado).
- `http-error` cuando la respuesta no es 2xx; se conserva `status` y el cuerpo JSON si existe, para mostrar errores por campo.
- `parse-error` cuando el cuerpo no se puede leer como JSON.
- Un `204 No Content` devuelve `ok: true` con `data: null`.

## Flujo de una lectura desde el servidor

```mermaid
sequenceDiagram
  participant B as Navegador
  participant P as Página en app
  participant F as Feature
  participant H as core http-client
  participant A as API REST
  B->>P: GET /subastas/uid
  P->>F: leer detalle de la subasta
  F->>H: httpClient.get con next revalidate y tags
  H->>A: GET NEXT_PUBLIC_API_URL/...
  A-->>H: 200 con JSON
  H-->>F: ok true con data
  F-->>P: datos tipados
  P-->>B: HTML renderizado
```

## Flujo de una mutación con Server Action

```mermaid
sequenceDiagram
  participant B as Navegador
  participant SA as Server Action en features/auth
  participant API as core auth api
  participant H as core http-client
  participant S as core auth session
  participant A as API REST
  B->>SA: login con email y contraseña
  SA->>SA: validar con Zod (loginSchema)
  SA->>API: loginWithApi
  API->>H: POST /auth/ con credenciales
  H->>A: POST NEXT_PUBLIC_API_URL/auth/
  A-->>H: token y datos del usuario
  H-->>API: HttpResult
  API-->>SA: LoginResult ok
  SA->>S: saveSession escribe la cookie httpOnly
  SA-->>B: ok, el navegador nunca ve el token
```

## Flujo de un Route Handler

Los Route Handlers de `app/api/` leen la cookie, llaman a la API con `Authorization: Bearer` y devuelven al cliente solo lo que el cliente necesita. Por ejemplo, `GET /api/auth/session` (`app/api/auth/session/route.ts`) devuelve el usuario, el saldo y la completitud del perfil, pero nunca el token. Está marcado como `force-dynamic` porque depende de las cookies de la petición.

Los canales en vivo funcionan igual: el navegador pide primero `GET /api/auctions/online/{uid}/channel`, y el Route Handler devuelve una URL de WebSocket con credencial de un solo uso (véase [Tiempo real](/docs/arquitectura/tiempo-real)).

## Qué no debe hacer una feature

- No leer `process.env.NEXT_PUBLIC_API_URL` a mano: usar siempre `core/http-client.ts`.
- No guardar el token en `localStorage` ni en el estado de cliente (Principio V de la constitución).
- No hacer `fetch` directo a la API desde un Client Component: pasar por un Route Handler o por TanStack Query con el cliente de `core/`.

## Referencias en el código

- `core/http-client.ts`: `httpRequest`, `httpClient.get`, `httpClient.post`, `httpClient.delete`.
- `core/auth/api.ts`: `loginWithApi` (`POST /auth/`), `fetchBalance`, `logoutFromApi` (`GET /auth/logout/`).
- `core/auth/session.ts`: `readSession`, `saveSession`, `clearSession`.
- `features/auth/actions.ts`: `login`, `requestPasswordReset`, `confirmPasswordReset`.
