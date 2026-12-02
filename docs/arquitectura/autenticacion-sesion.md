---
sidebar_position: 3
title: Autenticación y sesión
description: Login, cookies httpOnly, sesión de cabecera, modal de perfil requerido y reglas de entrada a las salas.
---

# Autenticación y sesión

La sesión vive **solo en cookies**. No hay `localStorage` ni tokens en el cliente (Principio V). Hay dos cookies y una ruta de lectura que la cabecera consulta para pintar el usuario.

## Cookies

Definidas en `core/auth/constants.ts`:

| Cookie | Contenido | Legible desde JS | Propósito |
|---|---|---|---|
| `plp_session` (`SESSION_COOKIE`) | Token de la API, usuario y, si aplica, la completitud del perfil (codificado). | No (`httpOnly`) | La única fuente de verdad del servidor. |
| `plp_signed_in` (`SIGNED_IN_COOKIE`) | Un valor fijo (`SIGNED_IN_VALUE`) que indica que hay sesión. | Sí (no `httpOnly`) | Pista para pintar el estado de cabecera antes de que llegue el JavaScript. No contiene datos sensibles. |

`core/auth/session-cookie.ts` define las opciones: `httpOnly: true`, `sameSite: "lax"`, `path: "/"`, `secure` solo en producción y una `maxAge` que sigue la vida del token. `saveSession`, `readSession` y `clearSession` están en `core/auth/session.ts`.

## Login

El formulario de login está en la ruta `app/(standalone)/auth/login/` (la constitución habla de `(public)/auth`, pero el código actual usa el grupo `(standalone)`). El envío llama a la Server Action `login` de `features/auth/actions.ts`:

1. Valida los datos con `loginSchema` (Zod). Si no pasa, devuelve un error genérico.
2. Llama a `loginWithApi` (`core/auth/api.ts`), que hace `POST /auth/` con `email`, `password` y `recaptcha`.
3. Si la API responde bien, `saveSession` escribe las dos cookies.
4. Si la API responde con error, `validationOr400` traduce el 400 a mensajes de campo.

La API puede devolver, en la misma respuesta de login, la lista `missing_fields` con los datos del perfil que faltan. `core/auth/profile-completion.ts` la convierte en un objeto `missing` con una marca por campo.

## Modal de perfil requerido (032 y 046)

Cuando el login indica campos pendientes, la cabecera de la sesión lo expone en `profileCompletion`. El componente `ProfileRequiredGate` (`features/profile-required/components/profile-required-gate.tsx`) decide si mostrar el modal "Completa tus datos":

- Solo para un usuario autenticado cuyo `profileCompletion` no es nulo.
- Pide las ocupaciones solo si el campo `occupation` está pendiente, y las preferencias de subasta solo si `auctionPreferences` lo está (046).
- Si el único pendiente son las preferencias, espera a que el catálogo cargue. Si el catálogo llega vacío, no muestra el modal.

El guardado es la Server Action `saveProfileRequired` (`features/profile-required/actions.ts`). Vuelve a leer la sesión en el servidor, valida solo los campos pendientes con `createProfileRequiredSchema`, envía `POST` de información de perfil y, si la API responde 401 o 403, cierra la sesión. El modal nunca confía en los datos del cliente para decidir qué se guarda.

## Vista de sesión para la cabecera

`GET /api/auth/session` (`app/api/auth/session/route.ts`) responde con `SessionView`:

- `{ status: "guest" }` si no hay sesión válida.
- `{ status: "authenticated", user, balance, profileCompletion }` si la hay.

El token nunca sale en esa respuesta. Si la API del saldo responde 401 o 403, la sesión se borra en el servidor y se responde `guest`, replicando el `HttpTokenInterceptor` de Angular. En el cliente, `useSession()` (`core/auth/use-session.ts`) consulta esta ruta con TanStack Query, con `staleTime: Infinity`, y `useSessionActions()` permite cambiar la vista tras cerrar sesión, guardar el perfil o cambiar el avatar sin volver a pedir el saldo.

## Ciclo de vida

```mermaid
sequenceDiagram
  participant B as Navegador
  participant L as Login Server Action
  participant A as API REST
  participant C as Cookies httpOnly
  participant V as GET api auth session
  B->>L: envía email y contraseña
  L->>A: POST auth con credenciales
  A-->>L: token, usuario y missing_fields
  L->>C: escribe plp_session y plp_signed_in
  L-->>B: ok
  B->>V: consulta la cabecera
  V->>C: lee plp_session en el servidor
  V->>A: GET saldo con Bearer
  V-->>B: authenticated sin token
```

## Estados de la sesión

```mermaid
stateDiagram-v2
  [*] --> Invitado
  Invitado --> Autenticado: login correcto
  Autenticado --> PerfilPendiente: login con missing_fields
  PerfilPendiente --> Autenticado: saveProfileRequired ok
  Autenticado --> Invitado: logout o 401/403 de la API
  PerfilPendiente --> Invitado: 401/403 al guardar
```

## Protección de rutas

`proxy.ts` (raíz del repositorio) se ejecuta antes de las páginas, con un `matcher` que cubre `/admin/:path*`, los pasos del wizard `/quiero-vender/paso/:step*` y las rutas de `auth` (`/auth/login`, `/auth/forgot-password`, `/auth/reset-password`).

- Sin cookie de sesión, las rutas `/admin/*` redirigen a `/auth/login` con retorno (`loginHref` de `core/auth/return-url.ts`).
- Con sesión, las rutas de invitado (login, recuperación) no se muestran.
- El wizard de "Quiero vender" (`/quiero-vender/paso/:step`) lee la cookie de progreso `PROGRESS_COOKIE` (escrita por el servidor) y, si el visitante salta un paso, lo envía al primer paso alcanzable. Nunca consulta `localStorage`.

Las páginas protegidas comprueban la sesión otra vez en el servidor. El proxy es una primera barrera, no la única.

## Reglas de entrada a las salas

Las salas tienen sus propias reglas, en este orden:

| Sala | Orden de comprobaciones | Referencia |
|---|---|---|
| `/sala-subasta-multiple/{slug}` (029) | sesión; términos de la empresa aceptados hoy en este navegador; saldo con `GET /multiple/{slug}/allowed/`. Cualquier fallo redirige en silencio a `/subastas-multiples`. | Principio V; `features/multiple-auction-room/` |
| `/en-vivo/{uid}` (030) | sesión; visitante sancionado enviado al detalle online; términos de la familia `online` antes de ofertar (salvo pre-oferta); saldo con la comprobación `allowed` antes de abrir el canal. Sin respuesta cuenta como sin saldo. | Principio V; `features/live-auction/` |

La regla de saldo es **falla cerrada**: si la comprobación falla o no llega, el canal no se abre.

## Referencias

- `core/auth/session.ts`, `core/auth/session-cookie.ts`, `core/auth/constants.ts`
- `core/auth/api.ts`, `core/auth/profile-completion.ts`, `core/auth/use-session.ts`, `core/auth/session-view.ts`
- `features/auth/actions.ts`, `features/profile-required/actions.ts`
- `proxy.ts`
- Artefactos: [spec 014](/artefactos/014-auth-login/spec), [spec 032](/artefactos/032-modal-perfil-requerido/spec), [spec 046](/artefactos/046-preferencias-subasta/spec)
