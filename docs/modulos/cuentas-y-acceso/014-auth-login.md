---
id: 014-auth-login
title: 014 · Autenticación, sesión y cabecera de usuario
sidebar_label: 014 · Login y sesión
description: Inicio de sesión, recuperación y restablecimiento de contraseña, sesión en cookie httpOnly, cierre de sesión y estado de usuario en la cabecera.
---

# 014 · Autenticación, sesión y cabecera de usuario

> **Estado:** Implementado · **Rutas:** `/auth/login`, `/auth/forgot-password`, `/auth/forgot-password/gracias`, `/auth/reset-password`, `/auth/reset-password/gracias` · **Carpetas de código:** `features/auth`, `core/auth`, `features/layout` (cabecera), `proxy.ts`

## Resumen

Casi todas las funciones de la plataforma (pujar, saldo, favoritos, cuenta) requieren una sesión. Este módulo resuelve tres problemas:

1. **Iniciar sesión** con seudónimo o correo y contraseña, con reCAPTCHA, y volver a la página de origen.
2. **Guardar la sesión sin exponer el token** al navegador: el token vive en una cookie `httpOnly` y la cabecera recibe solo una vista sin secretos.
3. **Mostrar el estado de usuario** en la cabecera de todas las páginas públicas (alias, código, saldo y menú) sin volver dinámicas esas páginas.

También incluye la recuperación y el restablecimiento de contraseña, el cierre de sesión y las reglas de las páginas que solo admiten visitantes sin sesión.

La migración se hizo desde el módulo Angular `AuthModule` con paridad frente a producción. Las rutas son las de producción (`/auth/login`), no `/ingresar`. Las antiguas `/ingresar` y `/auth` redirigen a `/auth/login`.

Dos aclaraciones sobre la especificación original:

- La especificación describe un modo mock con `AUTH_API_MODE`. En el código actual **no existe** ese modo: todas las llamadas de autenticación van a la API real a través de `httpClient`, y la variable de entorno de base es `NEXT_PUBLIC_API_URL`.
- La especificación indica que el módulo de perfil requerido queda fuera. Desde entonces el login transporta las banderas `missing_fields` y el módulo 032 las consume (ver [032 · Modal de perfil requerido](/docs/modulos/cuentas-y-acceso/032-modal-perfil-requerido)).

## Historias de usuario y requisitos clave

- **US1 (P1) — Iniciar sesión:** el visitante escribe seudónimo o correo y contraseña, resuelve el reCAPTCHA y pulsa "Iniciar sesión". Vuelve a la página anterior o a `/`.
- **US2 (P1) — Cabecera de usuario y menú de cuenta:** con sesión aparecen avatar, "alias | código", "Saldo USD" y un menú con siete enlaces y "Cerrar sesión". Sin sesión, los botones "Ingresar" y "¡Regístrate ya!".
- **US3 (P1) — Cerrar sesión:** borra las cookies aunque la llamada a la API falle y vuelve a `/`.
- **US4 (P2) — Recuperar contraseña:** envío de correo con respuesta neutra (sin revelar si la cuenta existe) y restablecimiento con token.
- **US5 (P3) — Páginas solo para visitantes:** con sesión, las páginas de login y recuperación redirigen a `/`.

Requisitos funcionales clave (condensados de `spec.md`):

| ID | Requisito |
| --- | --- |
| FR-001 | Login con el diseño dividido de producción, reCAPTCHA y reglas de botón deshabilitado. |
| FR-002 | Login por Server Action que vuelve a validar, llama a `POST /auth/` y guarda la sesión en cookie `httpOnly`. El token nunca llega al JavaScript del cliente. |
| FR-003 | Fallo de login: primer mensaje del 400 o `Error al procesar datos` en un toast; se reinicia el reCAPTCHA. |
| FR-004 | Tras el login, volver a la página previa segura del mismo origen, o `/`. |
| FR-005 | La cabecera muestra el estado de invitado o de usuario en cada página pública sin hacerlas dinámicas. |
| FR-007 | El saldo se consulta en servidor en cada petición, nunca en caché. Un 401 o 403 invalida la sesión. |
| FR-009 | Cierre de sesión: llamada a `GET /auth/logout/`, borrado de cookies y navegación a `/`, aunque la llamada falle. |
| FR-011 | `proxy.ts` redirige a `/` a quien tiene sesión y visita login, recuperación o restablecimiento. |
| FR-012 | `/ingresar`, `/auth` y `/auth/<desconocido>` redirigen a `/auth/login`. |
| FR-013 | Sin modo mock: ninguna petición de autenticación llega a la API desde el navegador. |
| FR-015 | Las páginas existentes y el formulario de registro siguen funcionando tras mover el campo de contraseña a `shared/`. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Sesión en una cookie `httpOnly` `plp_session` con token y `user` (alias, código, avatar). | La constitución prohíbe guardar sesiones en almacenamiento del navegador. Cookies `httpOnly` impiden leer el token desde JavaScript. | `spec.md` Clarifications, `core/auth/session-cookie.ts`, `core/auth/constants.ts` |
| Cookie legible `plp_signed_in=1` sin datos. | Permite que un script antes del pintado sepa que hay sesión y evita que los botones de invitado parpadeen. | `core/auth/signed-in-hint.ts`, `core/auth/constants.ts` |
| Vida de la cookie igual al `exp` del JWT, o 30 días si el token no es JWT. | El formato del token no está documentado; se usa el valor más preciso disponible. | `core/auth/session-cookie.ts` (`tokenMaxAge`), `core/auth/constants.ts` (`DEFAULT_SESSION_MAX_AGE`) |
| `Secure` solo en compilaciones de producción. | En `next dev` se sirve `http://localhost`, donde algunos navegadores descartan cookies `Secure`. | `core/auth/session-cookie.ts` (`sessionCookieOptions`) |
| La cabecera lee la sesión desde `GET /api/auth/session` (Route Handler dinámico) y no desde el layout. | Así las páginas públicas siguen siendo estáticas o ISR. | `app/api/auth/session/route.ts`, `spec.md` FR-005 |
| `proxy.ts` solo comprueba la existencia de la cookie. | Es una protección optimista; las páginas revalidan la sesión contra la API. | `proxy.ts` |
| El saldo se consulta con `GET /billing/balance/` en cada petición y se formatea con `toAmount` (acepta cadenas decimales). | DRF serializa los decimales como texto. | `core/auth/api.ts` (`fetchBalance`, `toAmount`) |
| Un 401 o 403 del backend cierra la sesión de forma central (`handleUnauthorized`). | Convención del proyecto; Angular solo lo hacía con 403. | `core/auth/unauthorized.ts`, `spec.md` Clarifications |
| El retorno tras el login usa `returnUrl` seguro, o la página anterior (`previous-url-tracker`), o `/`. | Evita redirecciones a otros orígenes. | `core/auth/return-url.ts` (`resolveLoginTarget`, `safeReturnUrl`) |
| La recuperación de contraseña responde igual si la API devuelve 400 por el correo. | Evita revelar si una cuenta existe. | `spec.md` US4, `contracts/auth-api.md` §4 |
| Sin dependencias de analítica en este módulo. | La analítica va por GTM y está fuera de alcance. | `spec.md` Clarifications |
| El aviso de saldo cero se recuerda con `localStorage`. | Es una preferencia de visualización por navegador, no un dato de sesión. | `features/layout/components/balance-tooltip.tsx` |

## Arquitectura del módulo

Archivos reales:

- `app/(standalone)/auth/login/page.tsx`, `app/(standalone)/auth/forgot-password/page.tsx`, `app/(standalone)/auth/forgot-password/gracias/page.tsx`, `app/(standalone)/auth/reset-password/page.tsx` (lee `searchParams` y es dinámica) y `app/(standalone)/auth/reset-password/gracias/page.tsx`.
- `next.config.ts`: redirecciones 307 de `/ingresar`, `/auth` y `/auth/:slug`.
- `proxy.ts`: redirección de visitantes con sesión y protección de `/admin/*`.
- `features/auth/actions.ts`: Server Actions `login`, `requestPasswordReset` y `confirmPasswordReset`.
- `features/auth/schemas.ts`, `features/auth/types.ts`, `features/auth/constants.ts`, `features/auth/lib/field-state.ts`: reglas de formulario y estado de campos.
- `features/auth/components/login-form.tsx`: formulario de login (cliente, React Hook Form y Zod).
- `features/auth/components/forgot-password-form.tsx` y `reset-password-form.tsx`: formularios de recuperación.
- `features/auth/components/auth-layout.tsx`, `auth-heading.tsx`, `auth-form-layout.ts`, `form-mask.tsx`: diseño compartido de las páginas de autenticación.
- `core/auth/api.ts`: adaptador de servidor para `POST /auth/`, `GET /billing/balance/` y `GET /auth/logout/`.
- `core/auth/session.ts`: `readSession`, `saveSession`, `clearSession`, `hasSessionCookies`.
- `core/auth/session-cookie.ts`: codificación base64url, decodificación estricta, vida y opciones de cookie.
- `core/auth/session-view.ts`: vista sin token que responde la ruta `/api/auth/session`.
- `core/auth/actions.ts`: Server Action `logout`.
- `core/auth/use-session.ts`: hook de cliente con TanStack Query (`useSession`, `useSessionActions`).
- `core/auth/signed-in-hint.ts`: cookie legible y script previo al pintado.
- `core/auth/return-url.ts` y `previous-url-tracker.tsx`: retorno seguro tras el login.
- `core/auth/unauthorized.ts`: `isUnauthorizedStatus` y `handleUnauthorized`.
- `core/auth/types.ts` y `core/auth/constants.ts`: tipos y constantes de sesión.
- `app/api/auth/session/route.ts`: `GET /api/auth/session` (vista sin token, `Cache-Control: private, no-store`).
- `app/api/auth/expired/route.ts`: borra una sesión rechazada y envía al login.
- `features/layout/components/header-session.tsx`: isla de cabecera que decide entre invitado y usuario.
- `features/layout/components/user-menu.tsx`: tarjeta con los siete enlaces y "Cerrar sesión".
- `features/layout/components/balance-tooltip.tsx`: aviso de saldo cero.

```mermaid
flowchart LR
  L["app/(standalone)/auth/login/page.tsx"] --> LF["features/auth LoginForm"]
  LF --> LA["features/auth login action"]
  LA --> AA["core/auth/api.ts loginWithApi"]
  AA --> API["API PLP POST /auth/"]
  LA --> SS["core/auth/session.ts saveSession"]
  SS --> CK["Cookies plp_session y plp_signed_in"]
  H["features/layout HeaderSession"] --> SH["useSession"]
  SH --> RH["app/api/auth/session/route.ts"]
  RH --> SV["core/auth/session-view.ts"]
  SV --> SS2["readSession"]
  SV --> BAL["fetchBalance GET /billing/balance/"]
  H --> UM["features/layout UserMenu"]
  H --> BT["features/layout BalanceTooltip"]
  P["proxy.ts"] -.-> CK
  NC["next.config.ts"] -.-> R["/ingresar y /auth a /auth/login"]
```

## Flujos principales

### Login y cookie de sesión

El formulario bloquea el botón hasta que hay datos y reCAPTCHA. La Server Action vuelve a validar, llama a la API y, si hay éxito, guarda la sesión. La respuesta de éxito puede traer `missing_fields`: `toSession` los convierte en un `profileCompletion` que se guarda dentro de la misma cookie. Esa información la usa el módulo 032.

```mermaid
sequenceDiagram
  autonumber
  participant V as Visitante
  participant F as LoginForm
  participant A as login action
  participant AP as loginWithApi
  participant API as API PLP
  participant S as Cookies de sesion
  V->>F: Escribe identificador y contrasena y resuelve reCAPTCHA
  F->>A: login con los valores
  A->>A: loginSchema
  A->>AP: loginWithApi con credenciales
  AP->>API: POST /auth/ con email password recaptcha
  alt Respuesta 2xx
    API-->>AP: access_token user_alias user_code avatar y missing_fields
    AP->>AP: toSession y readLoginCompletion
    AP-->>A: sesion con profileCompletion opcional
    A->>S: saveSession cookie httpOnly plp_session
    A->>S: cookie legible plp_signed_in
    A-->>F: ok
    F->>V: router.push a returnUrl o pagina previa
  else Respuesta 400
    API-->>AP: campo con mensaje
    AP-->>A: validation
    A-->>F: mensaje
    F->>V: Toast con el mensaje y reCAPTCHA reiniciado
  else Otro fallo
    A-->>F: unknown
    F->>V: Toast Error al procesar datos
  end
```

El token de `access_token` nunca se devuelve en una respuesta HTTP. La cookie `plp_session` contiene el token y la vista mínima del usuario. Si el token no es un JWT, la vida de la cookie es de 30 días.

### Cabecera con sesión

La cabecera pide `GET /api/auth/session`. La ruta lee la cookie, consulta el saldo y responde sin el token. Si la cookie no se puede leer o el saldo responde 401 o 403, la ruta borra las cookies y responde invitado.

```mermaid
sequenceDiagram
  autonumber
  participant N as Navegador
  participant H as HeaderSession
  participant R as Route Handler session
  participant SV as session-view
  participant API as API PLP
  N->>H: Carga cualquier pagina publica
  H->>N: Muestra invitado o sesion segun la cookie plp_signed_in
  H->>R: GET /api/auth/session
  R->>SV: getSessionView
  SV->>SV: readSession desde plp_session
  alt Hay sesion valida
    SV->>API: GET /billing/balance/ con Bearer
    alt Saldo correcto
      API-->>SV: available
      SV-->>R: authenticated con user y balance
    else 401 o 403
      API-->>SV: rechazo
      SV->>SV: borrar cookies
      SV-->>R: guest
    end
  else Sin sesion valida
    SV-->>R: guest
  end
  R-->>H: JSON sin token con Cache-Control private no-store
  H-->>N: Alias, codigo y saldo o botones de invitado
```

### Cierre de sesión

`logout` lee la sesión, llama a `GET /auth/logout/` si existe y borra las cookies en `finally`. Esto garantiza que el cierre local ocurra aunque la API falle.

```mermaid
sequenceDiagram
  autonumber
  participant V as Visitante
  participant M as UserMenu
  participant A as logout action
  participant API as API PLP
  participant S as Cookies de sesion
  V->>M: Pulsa Cerrar sesion
  M->>A: logout
  A->>API: GET /auth/logout/ con Bearer
  API-->>A: respuesta ignorada
  A->>S: clearSession borra plp_session y plp_signed_in
  M-->>V: Cabecera de invitado y navegacion a /
```

### Restablecer contraseña

`/auth/reset-password?token=...` lee el token de los `searchParams`. Sin token, el botón nunca se habilita. Con dos contraseñas iguales de 6 a 10 caracteres, `confirmPasswordReset` llama a `POST /password_reset/confirm/` y navega a la página de gracias.

## Modelo de datos y contratos

### Endpoints

| Método y ruta | Quién lo llama | Entrada | Respuesta y errores |
| --- | --- | --- | --- |
| `POST /auth/` | `loginWithApi` (servidor) | `email` (alias o correo), `password`, `recaptcha` | 2xx con `access_token`, `user_alias`, `user_code`, `avatar` y opcionalmente `missing_fields`. 400 con `{ campo: [mensaje] }`. |
| `GET /billing/balance/` | `fetchBalance` (servidor) | Cabecera `Authorization: Bearer` | 200 con `available` (número o cadena). 401 o 403 invalida la sesión. |
| `GET /auth/logout/` | `logoutFromApi` (servidor) | Cabecera Bearer | Ignorada. |
| `POST /password_reset/` | `requestPasswordReset` (servidor) | `email` en minúsculas | 2xx o 400 por el correo: página de gracias. Otro: mensaje genérico. |
| `POST /password_reset/confirm/` | `confirmPasswordReset` (servidor) | `token`, `password`, `confirm_password` | 2xx: página de gracias. 400: primer mensaje. |
| `GET /api/auth/session` | Hook `useSession` (cliente, ruta propia) | Cookies | `{ status: "guest" }` o `{ status: "authenticated", user, balance, profileCompletion }`. Nunca contiene el token. |
| `GET /api/auth/expired` | Enlace de redirección (ruta propia) | Ninguna | Borra la sesión y redirige al login. |

Todas las llamadas de autenticación usan `cache: "no-store"`.

### Tipos principales

```mermaid
classDiagram
  class StoredSession {
    +string token
    +SessionUser user
    +ProfileCompletion profileCompletion
  }
  class SessionUser {
    +string alias
    +string code
    +string avatarUrl
  }
  class SessionView {
    +string status
    +SessionUser user
    +number balance
  }
  class ProfileCompletion {
    +CompletionMissing missing
    +string cellPhone
    +string birthDate
    +string occupation
  }
  class CompletionMissing {
    +boolean cellPhone
    +boolean birthDate
    +boolean occupation
    +boolean auctionPreferences
  }
  class LoginCredentials {
    +string email
    +string password
    +string recaptcha
  }
  class AuthActionResult {
    +boolean ok
    +string kind
    +string message
  }
  StoredSession --> SessionUser
  StoredSession --> ProfileCompletion
  ProfileCompletion --> CompletionMissing
  SessionView ..> SessionUser : sin token
  LoginCredentials ..> AuthActionResult : login
```

La vista `SessionView` es la única forma de la sesión que llega al navegador. `StoredSession` solo vive en el servidor, dentro de la cookie.

## Estados

### Botón de inicio de sesión

```mermaid
stateDiagram-v2
  [*] --> Deshabilitado
  Deshabilitado --> Habilitado: campos completos y reCAPTCHA resuelto
  Habilitado --> Procesando: pulsar Iniciar sesion
  Procesando --> Habilitado: fallo con toast
  Procesando --> Redirigiendo: exito
  Redirigiendo --> [*]
```

### Cabecera

```mermaid
stateDiagram-v2
  [*] --> Esqueleto
  Esqueleto --> Invitado: sin cookie plp_signed_in o sesion no valida
  Esqueleto --> Usuario: sesion valida con saldo
  Usuario --> Invitado: cerrar sesion o 401 y 403
  Invitado --> Usuario: login exitoso
```

El estado de carga de la cabecera es un esqueleto: si existe la pista `plp_signed_in` pero no la sesión, se muestra el esqueleto y después los botones de invitado.

## Pruebas

- `features/auth/__tests__/`: `schemas.test.ts`, `field-state.test.ts`, `auth-layout.test.tsx`.
- `core/auth/__tests__/`: `api.test.ts`, `session.test.ts`, `session-cookie.test.ts`, `session-view.test.ts`, `unauthorized.test.ts`, `return-url.test.tsx`, `signed-in-hint.test.tsx`, `use-session-avatar.test.tsx`, `upstream.test.ts`, `profile-completion.test.ts`.
- `app/(standalone)/auth/*/__tests__/page.test.tsx`: páginas de login, recuperación y restablecimiento.
- `__tests__/proxy.test.ts`: redirecciones de `proxy.ts`.
- E2E: `e2e/auth-login-live.spec.ts`, que inicia sesión y cierra sesión desde el menú de la cabecera contra el backend real.

## Historial de cambios

- **2026-09-24**: creación de la especificación, el plan y el modelo de datos. Migración del `AuthModule` de Angular.
- El `spec.md` no contiene entradas de cambio posteriores. Las extensiones del login (`missing_fields`, preferencias de subasta) están documentadas en las especificaciones 032 y 046.

## Artefactos SpecKit

- [spec.md](/artefactos/014-auth-login/spec)
- [plan.md](/artefactos/014-auth-login/plan)
- [research.md](/artefactos/014-auth-login/research)
- [data-model.md](/artefactos/014-auth-login/data-model)
- [quickstart.md](/artefactos/014-auth-login/quickstart)
- [tasks.md](/artefactos/014-auth-login/tasks)
- [contracts/auth-api.md](/artefactos/014-auth-login/contracts/auth-api)
- [contracts/auth-pages.md](/artefactos/014-auth-login/contracts/auth-pages)
- [checklists/requirements.md](/artefactos/014-auth-login/checklists/requirements)
