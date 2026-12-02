---
id: 021-admin-perfil
title: 021 · Mi perfil
sidebar_label: 021 · Mi perfil
description: Página privada `/admin/perfil` con datos personales, credenciales, avatar y preferencias de subasta.
---

# 021 · Mi perfil

> **Estado:** Implementado · **Rutas:** `/admin/perfil` (con fragmentos `#datos`, `#contrasenia`, `#preferencias`) · **Carpeta de código:** `features/profile`

## Resumen

`/admin/perfil` es la página privada donde un postor autenticado revisa y edita su información. Reemplaza la pantalla "Mi perfil" de la aplicación Angular heredada. Muestra una tarjeta con el avatar, el saludo y el nombre completo, y tres pestañas:

- **Datos personales** (`#datos`): nombres, apellidos, tipo y número de documento (solo lectura), fecha de nacimiento, teléfono, correo y ocupación. Si la cuenta es una empresa, también muestra el bloque "Información de la empresa".
- **Usuario y contraseña** (`#contrasenia`): código de usuario y alias (solo lectura) y cambio de contraseña.
- **Preferencias de subasta** (`#preferencias`): añadida por la especificación 046. Tiene su propio formulario y su propio botón "Guardar cambios", independiente de "Guardar datos".

El cambio de avatar se hace desde un diálogo que se abre desde la tarjeta. Las invitadas y los invitados se envían al login con `returnUrl` y vuelven a la página tras autenticarse.

La página no tiene modo mock. Todas las lecturas y escrituras van por el servidor contra la API real (`NEXT_PUBLIC_API_URL`), con el token de sesión en una cookie `httpOnly` que nunca llega al navegador. La especificación original describía un `PROFILE_API_MODE` con un backend simulado; esa parte está superada (ver `specs/README.md`).

## Historias de usuario y requisitos clave

- **US1 (P1), ver y editar mis datos personales:** el usuario ve sus datos precargados, cambia lo que necesita y pulsa "Guardar datos". Una empresa ve y valida también los campos de la empresa.
- **US2 (P1), invitados enviados al login:** un visitante sin sesión que abre `/admin/perfil` llega a `/auth/login?returnUrl=%2Fadmin%2Fperfil` antes de que se renderice ningún dato privado, y tras iniciar sesión vuelve a esa página.
- **US3 (P2), cambiar contraseña:** contraseña actual y nueva de 6 a 32 caracteres, con botón de mostrar y contador `n / 32`. Tras un cambio correcto ambos campos se limpian.
- **US4 (P2), cambiar avatar:** el diálogo "Avatars" lista los avatares disponibles. Al elegir uno, la tarjeta y el encabezado lo muestran de inmediato y la elección se guarda.
- **US5 (P3), pestañas y enlaces directos:** `#datos`, `#contrasenia` y `#preferencias` abren la pestaña correspondiente. El botón "atrás" del navegador cambia entre pestañas.

Requisitos funcionales clave (condensados de `spec.md`):

| Requisito | Resumen |
|---|---|
| FR-002 | Guardia en `proxy.ts` para todo `/admin/*` y comprobación de sesión en el servidor dentro de la página. |
| FR-003 | `returnUrl` solo si es una ruta del mismo origen, no `/auth/*`, sin caracteres de control y sin prefijos `//` ni `/\`. |
| FR-004 | Si la API responde 401 o 403, se borran las cookies de sesión y se redirige al login con el mismo `returnUrl`. |
| FR-005 | Página `noindex, nofollow`, fuera del sitemap; `/admin` sigue en `Disallow` en `robots`. |
| FR-008 | Orden del formulario de datos: Nombres y Apellidos; Tipo de documento y Nro. Documento (deshabilitados); Fecha de nacimiento y Teléfono; Correo y Ocupación; "Especifica tu ocupación" solo para "Otro". |
| FR-009 | Teléfono de exactamente 9 dígitos (mensaje `ERROR_PHONE_DIGITS`, entrada limitada a 9). Fecha `DD/MM/YYYY` real. Sin regla de edad. |
| FR-012 | Textos del botón: "Guardar datos", "Procesando..." y, tras el primer intento, "Guardar cambios". Éxito: "Datos actualizados". Un 400 muestra el primer mensaje del backend; cualquier otro fallo, "Error al procesar datos". |
| FR-014 | Cambio de contraseña a `POST /profile/user/`; se limpian los campos tras el éxito. |
| FR-015 | Avatar: se guarda con `POST /profile/info/` y se revierte con un mensaje si falla. |
| FR-016 | Todo el tráfico con el backend pasa por el servidor (Server Components y Server Actions). |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
|---|---|---|
| Grupo de rutas `app/(admin)/` con su propio `layout.tsx` que monta el encabezado, el pie y el widget de WhatsApp. | Un hogar para las páginas privadas y sin mezclar con `(public)`. | [research R1](/artefactos/021-admin-perfil/research) |
| Doble guardia: `proxy.ts` solo comprueba la cookie `plp_session`; la página valida la sesión contra la API. | El proxy es optimista; la validación real debe ocurrir en el servidor. | [research R2](/artefactos/021-admin-perfil/research) |
| Las pestañas se leen del `location.hash` con `useSyncExternalStore`. | Compatibilidad con los enlaces del legado; el fragmento no llega al servidor, por eso el primer render es "Datos personales". | [research R7](/artefactos/021-admin-perfil/research) |
| Las tres escrituras son Server Actions que vuelven a validar con el mismo esquema Zod. | El token nunca sale del servidor y la acción es un punto de entrada POST público. | [research R5](/artefactos/021-admin-perfil/research) |
| Los avatares se piden al abrir el diálogo (`GET /avatars/`, sin caché). | Cambio del 2026-11-25 del propietario; antes se precargaban con la página. | [spec.md, Change log](/artefactos/021-admin-perfil/spec) |
| Teléfono de 9 dígitos. | Cambio del 2026-11-25; la respuesta de clarificación original decía "sin regla de longitud" y queda superada. | [spec.md, FR-009](/artefactos/021-admin-perfil/spec) |
| Si falla el catálogo de ocupaciones o el perfil, se muestra un error con reintento (`router.refresh()`). | No se adivina nada; el legado usaba una lista de respaldo con ids que el backend no conoce. | [spec.md, Edge Cases](/artefactos/021-admin-perfil/spec) |
| Preferencias de subasta con su propio guardado (`updateAuctionPreferences`). | Que un error de preferencias no bloquee "Guardar datos" ni al revés. | [spec.md, Change log 2026-12-01](/artefactos/021-admin-perfil/spec) |

## Arquitectura del módulo

Ruta y capa de página:

- `app/(admin)/layout.tsx`: encabezado, pie y widget de WhatsApp de la ruta privada.
- `app/(admin)/admin/perfil/page.tsx`: Server Component. Lee la sesión, llama a `loadProfilePage` y renderiza `ProfilePage` (o redirige).
- `app/(admin)/admin/perfil/loading.tsx`: esqueleto de la tarjeta, las pestañas y el formulario.
- `proxy.ts` (raíz): el matcher incluye `/admin/:path*` y redirige a `/auth/login?returnUrl=...` cuando no hay cookie.
- `app/api/auth/expired/`: Route Handler `GET` que borra `plp_session` y `plp_signed_in` y redirige al login.

Feature `features/profile`:

- `index.ts` (público, apto para cliente) y `server.ts` (solo servidor; `loadProfilePage`, `fetchProfile`, `postProfileInfo`).
- `actions.ts`: Server Actions `updateProfile`, `changePassword`, `listAvatars`, `selectAvatar` y `updateAuctionPreferences`.
- `client.ts`: llamadas HTTP a `/profile/`, `/avatars/`, `/profile/info/` y `/profile/user/` a través de `core/http-client`. El catálogo de ocupaciones se reutiliza de `@features/register` (`fetchOccupations`).
- `schemas.ts`: `createPersonalSchema` (fábrica con los ids de ocupación "Otro"), `accountSchema` y el esquema de preferencias.
- `lib/profile-mapper.ts`, `lib/payloads.ts`, `lib/occupation-match.ts`: mapeo de la respuesta, payloads en snake_case y resolución de la ocupación.
- `constants.ts`: `TAB_HASHES`, `TABS`, textos y mensajes.
- `types.ts`, `metadata.ts`.
- Componentes en `components/`: `profile-page.tsx`, `profile-workspace.tsx` (contenedor cliente), `profile-tabs.tsx`, `profile-card.tsx`, `personal-form.tsx`, `account-form.tsx`, `preferences-form.tsx`, `avatar-dialog.tsx`, `profile-error.tsx`, `profile-skeleton.tsx`, `profile-layout.ts` y `form-mask.tsx`.

```mermaid
flowchart LR
  P["app/(admin)/admin/perfil/page.tsx"] --> S["features/profile/server.ts"]
  P --> PP["ProfilePage"]
  PP --> W["ProfileWorkspace (cliente)"]
  W --> T["ProfileTabs"]
  W --> C["ProfileCard"]
  W --> PF["PersonalForm"]
  W --> AF["AccountForm"]
  W --> PR["PreferencesForm"]
  W --> AD["AvatarDialog"]
  PF --> A["actions.ts"]
  AF --> A
  PR --> A
  AD --> A
  A --> CL["client.ts"]
  S --> CL
  CL --> API["API real (NEXT_PUBLIC_API_URL)"]
  CL --> REG["@features/register fetchOccupations"]
```

## Flujos principales

### Carga de la página

El Server Component lee la cookie de sesión, llama a la API y devuelve el resultado al cliente. Si la API responde 401 o 403, la página redirige a `/api/auth/expired`.

```mermaid
sequenceDiagram
  participant B as Navegador
  participant X as proxy.ts
  participant P as page.tsx
  participant S as server.ts
  participant A as API
  B->>X: GET /admin/perfil
  alt sin cookie plp_session
    X-->>B: 307 /auth/login?returnUrl=%2Fadmin%2Fperfil
  else con cookie
    X->>P: continúa
    P->>S: loadProfilePage(token)
    S->>A: GET /profile/ (Bearer, no-store)
    S->>A: GET /occupations/ (caché 1 h)
    A-->>S: perfil y catálogo
    alt 401 o 403
      S-->>P: unauthorized
      P-->>B: redirect /api/auth/expired?returnUrl=%2Fadmin%2Fperfil
    else éxito
      S-->>P: success con datos
      P-->>B: HTML con tarjeta y pestañas
    end
  end
```

### Guardar datos personales

```mermaid
sequenceDiagram
  participant U as Usuario
  participant F as PersonalForm
  participant A as updateProfile
  participant API as API
  U->>F: pulsa Guardar datos
  F->>F: valida con Zod (onTouched)
  F->>A: updateProfile(values)
  A->>A: relee perfil y ocupaciones
  A->>A: vuelve a validar y arma payload
  A->>API: POST /profile/info/
  alt 2xx
    API-->>A: respuesta
    A-->>F: ok con nombres
    F-->>U: Datos actualizados y tarjeta al día
  else 400
    API-->>A: mensaje de campo
    A-->>F: validation con mensaje
    F-->>U: toast con el primer mensaje
  else 401 o 403
    A-->>F: unauthenticated
    F->>F: expira la sesión y redirige al login
  else otro
    A-->>F: unknown
    F-->>U: Error al procesar datos
  end
```

### Cambiar avatar

La lista de avatares se pide cada vez que se abre el diálogo. La selección actualiza la tarjeta de inmediato y se revierte si el guardado falla.

```mermaid
sequenceDiagram
  participant U as Usuario
  participant W as ProfileWorkspace
  participant D as AvatarDialog
  participant A as selectAvatar
  participant API as API
  U->>W: pulsa Cambiar avatar
  W->>D: abre el diálogo
  D->>A: listAvatars() (GET /avatars/ sin caché)
  A-->>D: lista o error con reintento
  U->>D: elige un avatar
  D->>W: onPick(avatar)
  W->>W: cierra el diálogo y muestra el avatar
  W->>A: selectAvatar(id)
  A->>API: POST /profile/info/ con avatar id
  alt éxito
    API-->>A: avatar confirmado
    A->>A: reescribe la cookie de sesión
    A-->>W: ok con avatarUrl
    W->>W: actualiza el encabezado
  else fallo
    A-->>W: error
    W->>W: restaura el avatar anterior y muestra el aviso
  end
```

### Cambiar contraseña

```mermaid
sequenceDiagram
  participant U as Usuario
  participant F as AccountForm
  participant A as changePassword
  participant API as API
  U->>F: escribe contraseña actual y nueva
  F->>A: changePassword(values)
  A->>A: relee perfil y valida
  A->>API: POST /profile/user/
  alt 2xx
    A-->>F: ok
    F->>F: limpia los dos campos
    F-->>U: Datos actualizados
  else 400
    A-->>F: validation
    F-->>U: primer mensaje del backend
  else 401 o 403
    A-->>F: unauthenticated
    F-->>U: redirección al login
  end
```

## Modelo de datos y contratos

Contratos de servidor (tomados de `contracts/`, verificados contra `features/profile/actions.ts`):

| Acción | Entrada | Éxito | Fallos |
|---|---|---|---|
| `updateProfile(values)` | `PersonalFormValues` | `{ ok: true, firstName, lastName }` | `validation`, `unauthenticated`, `unknown` |
| `changePassword(values)` | `AccountFormValues` | `{ ok: true }` | igual |
| `selectAvatar(avatarId)` | entero positivo que exista en la lista | `{ ok: true, avatarUrl }` | `unknown` si el id no está en la lista; igual |
| `updateAuctionPreferences(input)` | ids de preferencias | guardado | igual (ver 046) |

Llamadas a la API (solo en el servidor):

| Llamada | Autenticación | Caché | Uso |
|---|---|---|---|
| `GET /profile/` | Bearer | `no-store` | Carga de la página; 401 o 403 se convierten en `unauthorized`. |
| `GET /occupations/` | ninguna | ISR 1 h, etiqueta `register-occupations` | Catálogo de ocupaciones (lo reutiliza `@features/register`). |
| `GET /avatars/` | ninguna | `no-store` | Diálogo de avatar, cada vez que se abre. |
| `POST /profile/info/` | Bearer | sin caché | Datos personales, avatar y preferencias. El cuerpo incluye `first_name`, `last_name`, `avatar`, etc. |
| `POST /profile/user/` | Bearer | sin caché | Contraseña: `{user_code, user_alias, old_password, new_password}`. |

Rutas y guardias ([contracts/pages.md](/artefactos/021-admin-perfil/contracts/pages)):

| Ruta | Comportamiento |
|---|---|
| `/admin/perfil` | Con sesión: página completa. Sin cookie: `307` al login con `returnUrl`. Cookie rechazada: redirección a `/api/auth/expired`. |
| `/admin/perfil#datos`, `#contrasenia`, `#preferencias` | Selección de pestaña en cliente. Cualquier otro fragmento muestra la primera pestaña. |
| `/admin/<otra>` | La guardia del proxy aplica. Con sesión, la ruta no migrada responde 404. |
| `/api/auth/expired?returnUrl=` | `GET`: borra `plp_session` y `plp_signed_in`; `307` a `/auth/login`. |

### Redirecciones relacionadas

`next.config.ts` no redirige rutas de `/admin/perfil`. La regla de `returnUrl` está en el login (`proxy.ts` y la página de login), no en `redirects()`.

## Estados

```mermaid
stateDiagram-v2
  [*] --> Cargando
  Cargando --> Listo: perfil y ocupaciones OK
  Cargando --> Error: fallo de lectura
  Cargando --> Redirigido: 401 o 403
  Error --> Cargando: reintento (router.refresh)
  Listo --> Guardando: enviar formulario
  Guardando --> Listo: 2xx
  Guardando --> Listo: 400 o fallo (muestra aviso)
  Guardando --> Redirigido: 401 o 403
  Redirigido --> [*]
```

## Pruebas

Pruebas unitarias en `features/profile/__tests__/`:

- `profile-tabs.test.tsx`, `profile-workspace.test.tsx` y `profile-error.test.tsx`: pestañas, fragmentos y error.
- `personal-form.test.tsx`, `schemas.test.ts`, `occupation-match.test.ts` y `payloads.test.ts`: validación, ocupación "Otro" y payloads.
- `account-form` (cubierto desde `profile-workspace.test.tsx`), `preferences-form.test.tsx` y `update-auction-preferences.test.ts`.
- `avatar-dialog.test.tsx` y `select-avatar.test.ts`: lista, error y selección.
- `profile-card.test.tsx`, `profile-mapper.test.ts` y `update-profile.test.ts`.

Otras pruebas:

- `app/(admin)/admin/perfil/__tests__/loading.test.tsx`: esqueleto.
- `app/(admin)/__tests__/layout.test.tsx`: shell privado.
- Pruebas de `proxy.ts` y `next.config` (`__tests__/proxy.test.ts`, `app/__tests__/next-config.test.ts`) cubren la guardia y las redirecciones de rutas privadas.
- `e2e/profile-required-live.spec.ts`: incluye casos sobre `/admin/perfil` (grupo de preferencias accesible y ajustado en varios anchos, según 046).

## Historial de cambios

- **2026-09-25:** creación de la especificación, migrando la página "Mi perfil" de la aplicación Angular heredada.
- **2026-11-25 (propietario):** el avatar de respaldo pasa a ser un SVG de marca (commit `0b8b3b9`).
- **2026-11-25 (propietario):** los avatares se piden con `GET /avatars/` al abrir el diálogo, no con la página. Cuadrícula de 2, 3 y 4 columnas según el ancho.
- **2026-11-25 (propietario):** el teléfono debe tener exactamente 9 dígitos, con el mensaje `ERROR_PHONE_DIGITS` y entrada limitada a 9 caracteres.
- **2026-12-01 (propietario):** nueva pestaña "Preferencias de subasta" (`#preferencias`) con formulario y guardado propios (spec 046). "Guardar datos" ya no valida ni envía las preferencias.

## Artefactos SpecKit

- [spec.md](/artefactos/021-admin-perfil/spec)
- [plan.md](/artefactos/021-admin-perfil/plan)
- [research.md](/artefactos/021-admin-perfil/research)
- [data-model.md](/artefactos/021-admin-perfil/data-model)
- [contracts/actions.md](/artefactos/021-admin-perfil/contracts/actions)
- [contracts/api.md](/artefactos/021-admin-perfil/contracts/api)
- [contracts/pages.md](/artefactos/021-admin-perfil/contracts/pages)
- [quickstart.md](/artefactos/021-admin-perfil/quickstart)
- [tasks.md](/artefactos/021-admin-perfil/tasks)
- [checklists/requirements.md](/artefactos/021-admin-perfil/checklists/requirements)
