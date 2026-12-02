---
id: 032-modal-perfil-requerido
title: 032 · Modal de perfil requerido
sidebar_label: 032 · Perfil requerido
description: Diálogo no cerrable "Completa tus datos" que pide los datos que faltan a un usuario con sesión tras el login, y que hoy también puede pedir las preferencias de subasta.
---

# 032 · Modal de perfil requerido ("Completa tus datos")

> **Estado:** Implementado · **Rutas:** ninguna propia; aparece sobre cualquier página que muestre la cabecera del sitio · **Carpeta de código:** `features/profile-required` (más `core/auth` para la sesión y `app/api/occupations` para el catálogo)

## Resumen

En el sitio original (Angular), un usuario con sesión cuya cuenta no tiene teléfono, fecha de nacimiento u ocupación queda detenido por un diálogo llamado "Completa tus datos". El diálogo aparece en cada página con cabecera y **no se puede cerrar**: solo desaparece cuando se guardan los datos.

El módulo lleva esa regla a plp-fend. Su objetivo de negocio es que todo postor tenga los datos que el negocio necesita para facturar y contactarlo antes de pujar. Lo que el usuario debe completar depende de lo que el login le indica:

- Las banderas `missing_fields` del login (`cell_phone`, `birth_date`, `occupation`) se guardan en la sesión del servidor.
- Solo las banderas con valor exacto `true` abren el diálogo y solo se muestran los campos marcados.
- Desde la especificación 046, la bandera `auction_preferences` añade el grupo de preferencias de subasta al mismo diálogo.

Una vez guardado, las banderas de esos campos pasan a `false` para el resto de la sesión. Completar los mismos datos en `/admin/perfil` **no** cierra el diálogo: solo lo cierra guardarlo aquí. Es un comportamiento de paridad con Angular, documentado como PR4 en la especificación.

## Historias de usuario y requisitos clave

- **US1 (P1) — Completar los datos que faltan tras iniciar sesión:** el diálogo muestra solo los campos marcados, en orden, con el botón "Guardar". No vuelve a aparecer durante la misma sesión una vez guardado.
- **US2 (P1) — Reglas y mensajes exactos de Angular:** teléfono de 9 dígitos, fecha `DD/MM/YYYY` con al menos 18 años, ocupación obligatoria.
- **US3 (P2) — Catálogo de ocupaciones y "Otro":** la lista es la del backend. Si la cuenta ya tiene una ocupación, se preselecciona. Con "Otro" aparece el campo "Especifica tu ocupación".
- **US4 (P2) — Fallos del guardado y expiración de sesión:** mensaje del backend o genérico, datos conservados, y cierre de sesión ante 401 o 403.
- **US5 (P3) — Aspecto de Angular:** 480 px de ancho, fondo de 60 % sin desenfoque, tipografía y botón de la plataforma.

Requisitos funcionales clave (condensados de `spec.md`):

| ID | Requisito |
| --- | --- |
| FR-001 | Las banderas y los valores guardados viven en el servidor, dentro de la sesión, nunca en el almacenamiento del navegador. |
| FR-002 | El diálogo se muestra si la sesión tiene al menos una bandera `true` entre las tres conocidas (DV1). |
| FR-003 | Solo en páginas con cabecera. No aparece en login, páginas de gracias, sala en vivo ni sala múltiple. |
| FR-004 | Reaparece en cada página con cabecera hasta que se guarda, incluso tras recargar o abrir otra pestaña. |
| FR-005 | No se puede cerrar: sin botón de cierre, Escape ni clic fuera no hacen nada. |
| FR-010 a FR-012 | Teléfono, fecha de nacimiento y ocupación con las reglas y mensajes de Angular. |
| FR-013 y FR-014 | Preselección de la ocupación guardada; campo de texto obligatorio con "Otro" u "Otros". |
| FR-016 | Si el catálogo de ocupaciones no carga, se muestra error con "Reintentar" y no se guarda. No se usa la lista local de Angular. |
| FR-018 y FR-019 | Guardar envía solo los campos mostrados a `POST /profile/info/` y el servidor vuelve a validar sin confiar en el cliente. |
| FR-021 | Éxito: el diálogo se cierra sin mensaje y las banderas guardadas pasan a `false`. |
| FR-022 y FR-023 | Fallo: mensaje y valores conservados. 401 o 403: la sesión termina. |
| FR-024 a FR-026 | Medidas, tipografía, foco y nombre accesible del diálogo. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Las banderas se guardan en la sesión del servidor, dentro de la cookie `httpOnly`. | Constitución V: la sesión no puede vivir en el navegador. Recargar la página no pierde el estado. | `spec.md` FR-001, `contracts/session.md` |
| Solo el valor exacto `true` cuenta. | Evita que `"true"` o `1` abran el diálogo por error. | `spec.md` edge cases, `core/auth/profile-completion.ts` |
| Solo las tres banderas conocidas abren el diálogo. | Una bandera desconocida sola dejaría un diálogo vacío que no se puede cerrar (DV1, PR3). | `spec.md` DV1 |
| El diálogo se monta en los layouts público y de administración. | Replica la colocación de la cabecera en Angular: donde hay cabecera, hay diálogo. | `app/(public)/layout.tsx`, `app/(admin)/layout.tsx`, `spec.md` FR-003 |
| El catálogo de ocupaciones se lee por `GET /api/occupations` (ruta propia) y se carga solo si el campo está marcado. | La lectura del catálogo se comparte con registro y perfil, con caché de una hora en servidor. | `contracts/server.md` §1–2, `app/api/occupations/route.ts` |
| Sin catálogo, no se guarda y se muestra "Reintentar". | Una lista local tenía identificadores que no coinciden con el backend (DV8, PR5). | `spec.md` Clarifications |
| "Otro" y "Otros" se detectan sin distinguir mayúsculas, espacios ni acentos. | Así lo hacía Angular; los nombres del catálogo no son uniformes. | `features/profile-required/lib/occupation-match.ts`, `spec.md` FR-014 |
| El guardado es una Server Action (`saveProfileRequired`) que vuelve a leer la sesión, el catálogo y valida con Zod. | Una Server Action es un POST público; el cliente no decide qué campos se guardan. | `features/profile-required/actions.ts` |
| El guardado reutiliza `postProfileInfo` del módulo de perfil, importado desde `@features/profile/server`. | Un único adaptador para `POST /profile/info/`. | `contracts/server.md` §4, `features/profile/client.ts` |
| 401 y 403 terminan la sesión de forma central (`handleUnauthorized`). | Convención del proyecto (DV7). | `core/auth/unauthorized.ts`, `features/profile-required/actions.ts` |
| Tras cerrar sesión o un 401 se usa `setGuest` y `router.refresh()`. | La cabecera vuelve a invitado sin recargar manualmente. | `features/profile-required/components/profile-required-gate.tsx` |
| Un diálogo que solo tiene preferencias espera al catálogo y se oculta si está vacío. | Evita un diálogo que se abre y se cierra (046 R9). | `features/profile-required/components/profile-required-gate.tsx` |

## Arquitectura del módulo

Archivos reales:

- `features/profile-required/components/profile-required-gate.tsx`: componente cliente montado en los layouts. Decide si mostrar el modal según la sesión y los hooks.
- `features/profile-required/components/profile-required-modal.tsx`: el diálogo, con React Hook Form, Zod y `zodResolver`. Usa el diálogo de `components/ui/dialog.tsx`.
- `features/profile-required/components/occupation-field.tsx`: campo de ocupación con estados de carga, error y "Reintentar".
- `features/profile-required/components/layout.ts`: clases de diseño (480 px, fondo, tipografía).
- `features/profile-required/hooks/use-occupations.ts`: consulta TanStack Query a `/api/occupations`, sin reintentos automáticos y con `staleTime` infinito.
- `features/profile-required/actions.ts`: Server Action `saveProfileRequired`.
- `features/profile-required/schemas.ts`: esquema Zod según los campos mostrados.
- `features/profile-required/lib/payload.ts`: `pickShownValues` y `buildProfileInfoPayload`.
- `features/profile-required/lib/occupation-match.ts`: preselección por identificador o por nombre normalizado.
- `features/profile-required/lib/save-error.ts`: mensaje de error del guardado.
- `features/profile-required/constants.ts` y `types.ts`: textos, clave de caché y tipos.
- `features/profile-required/index.ts`: punto de entrada público.
- `app/api/occupations/route.ts`: `GET /api/occupations` (catálogo para el cliente, sin sesión).
- `core/auth/profile-completion.ts`: `readLoginCompletion`, `decodeCompletion`, `toCompletionView`, `completeFields`, `COMPLETION_FIELDS`.
- `core/auth/session-view.ts` y `core/auth/use-session.ts`: vista de la sesión que recibe el cliente y `setProfileCompletion`.
- `features/profile/server.ts`: exporta `postProfileInfo` para el servidor.
- `features/register` (`fetchOccupations`): origen del catálogo en el servidor.

```mermaid
flowchart LR
  LAY["app/(public)/layout.tsx y app/(admin)/layout.tsx"] --> G["ProfileRequiredGate"]
  G --> US["useSession core/auth"]
  G --> UO["useOccupations hook"]
  UO --> RO["app/api/occupations/route.ts"]
  RO --> FO["fetchOccupations features/register"]
  G --> M["ProfileRequiredModal"]
  M --> OF["occupation-field.tsx"]
  M --> SA["saveProfileRequired actions.ts"]
  SA --> SES["readSession y saveSession"]
  SA --> PI["postProfileInfo features/profile/server"]
  PI --> API["API PLP POST /profile/info/"]
  SA --> CMP["completeFields core/auth/profile-completion.ts"]
  G --> AP["useAuctionPreferences 046"]
```

## Flujos principales

### Aparición del diálogo

El gate se monta en cada layout con cabecera. Lee la sesión que ya cargó la cabecera. Si el visitante es invitado o no tiene banderas `true`, no renderiza nada. Si hay banderas, muestra el modal con solo los campos marcados. El catálogo de ocupaciones solo se pide cuando `occupation` está marcado.

```mermaid
sequenceDiagram
  autonumber
  participant V as Visitante
  participant L as Layout con cabecera
  participant G as ProfileRequiredGate
  participant S as useSession
  participant R as api occupations
  participant M as ProfileRequiredModal
  V->>L: Abre una pagina con cabecera
  L->>G: Monta el gate
  G->>S: Lee la sesion en cache o desde GET /api/auth/session
  alt Invitado o sin banderas
    S-->>G: Sin profileCompletion
    G-->>V: No muestra nada
  else Con banderas true
    S-->>G: profileCompletion con fields
    opt Ocupacion marcada
      G->>R: GET /api/occupations
      R-->>G: occupations en orden del backend
    end
    G->>M: Abre el modal con campos marcados
    M-->>V: Completa tus datos con Guardar
  end
```

### Guardado

El botón envía los valores mostrados al servidor. La Server Action vuelve a comprobar que los campos enviados coinciden con las banderas de la sesión y que cumplen las reglas. Solo entonces llama a `POST /profile/info/`.

```mermaid
sequenceDiagram
  autonumber
  participant V as Visitante
  participant M as ProfileRequiredModal
  participant A as saveProfileRequired
  participant S as Sesion servidor
  participant C as Catalogo
  participant API as API PLP
  V->>M: Pulsa Guardar con datos validos
  M->>M: Valida con Zod y bloquea segundo envio
  M->>A: saveProfileRequired con campos mostrados
  A->>S: readSession
  alt Sin sesion
    S-->>A: nada
    A-->>M: unauthenticated
  else Con sesion
    A->>A: Comprueba que los campos coinciden con las banderas
    opt Ocupacion marcada
      A->>C: fetchOccupations
      C-->>A: catalogo success
    end
    A->>A: Esquema Zod del servidor y payload
    A->>API: POST /profile/info/ con Bearer
    alt 2xx
      API-->>A: ok
      A->>S: saveSession con banderas guardadas en false
      A-->>M: ok con profileCompletion nuevo o null
      M->>M: onSaved cierra el diálogo
    else 401 o 403
      API-->>A: rechazo
      A->>S: handleUnauthorized borra la sesion
      A-->>M: unauthenticated
      M->>M: setGuest y router.refresh
    else Otro fallo
      API-->>A: 400 con detail o error
      A-->>M: failed con mensaje
      M->>V: Mensaje sobre Guardar y valores conservados
    end
  end
```

Cuando `completeFields` deja todas las banderas en `false`, la sesión queda sin `profileCompletion` y el diálogo no vuelve a aparecer. Si queda alguna, el diálogo se mantiene con esos campos.

### Catálogo de ocupaciones con error

Si `GET /api/occupations` falla o devuelve un cuerpo malformado, el campo muestra el error y un botón "Reintentar". "Guardar" no envía nada hasta que el catálogo se carga. Al cargar, `matchStoredOccupation` preselecciona la ocupación guardada si existe en el catálogo, salvo que el usuario ya haya elegido otra.

## Modelo de datos y contratos

### Banderas y valores de la sesión

| Clave en la sesión | Tipo | Origen | Efecto |
| --- | --- | --- | --- |
| `missing.cellPhone` | booleano | `missing_fields.cell_phone` del login | Muestra "Teléfono". |
| `missing.birthDate` | booleano | `missing_fields.birth_date` del login | Muestra "Fecha de nacimiento". |
| `missing.occupation` | booleano | `missing_fields.occupation` del login | Muestra "Ocupación". |
| `missing.auctionPreferences` | booleano | `missing_fields.auction_preferences` del login (046) | Muestra el grupo de preferencias. Si falta la bandera en una cookie antigua, se lee como `false`. |
| `cellPhone`, `birthDate`, `occupation` | texto o nulo | Campos del login | Valores prellenados. |

### Endpoints

| Método y ruta | Quién lo llama | Uso | Errores |
| --- | --- | --- | --- |
| `GET /api/occupations` | Hook `useOccupations` (cliente) | Catálogo del campo de ocupación. | 502 con `{ error: "upstream" }` si el catálogo no se puede leer. |
| `POST /profile/info/` | `saveProfileRequired` (servidor) | Guarda solo los campos mostrados: `cell_phone`, `birth_date` (`YYYY-MM-DD`), `occupation` (número) y `occupation_other` si aplica. Con 046, también `auction_preferences`. | 401 o 403 terminan la sesión. 400 muestra `detail` o el mensaje genérico. |

Respuesta de éxito: `{ ok: true, profileCompletion }`, donde `profileCompletion` puede ser `null` si ya no queda ninguna bandera.

### Tipos principales

```mermaid
classDiagram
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
  class ProfileCompletionView {
    +string[] fields
    +string cellPhone
    +string birthDate
    +string occupation
  }
  class ProfileRequiredSubmitInput {
    +string cellPhone
    +string birthDate
    +number occupation
    +string occupationOther
    +number[] auctionPreferences
  }
  class ProfileRequiredResult {
    +boolean ok
    +string kind
    +string message
    +string field
  }
  class OccupationsState {
    +string status
  }
  ProfileCompletion --> CompletionMissing
  ProfileCompletion ..> ProfileCompletionView : toCompletionView
  ProfileRequiredSubmitInput ..> ProfileRequiredResult : saveProfileRequired
  ProfileCompletionView ..> OccupationsState : campo ocupacion
```

La vista `ProfileCompletionView` es lo único que llega al navegador: campos marcados y valores de texto, nunca el token.

## Estados

### Diálogo

```mermaid
stateDiagram-v2
  [*] --> Oculto
  Oculto --> Abierto: sesion con banderas true
  Abierto --> Enviando: pulsar Guardar con datos validos
  Enviando --> Abierto: fallo con mensaje
  Enviando --> Oculto: exito sin banderas pendientes
  Abierto --> Oculto: sesion terminada 401 o 403
  Abierto --> Abierto: exito con banderas pendientes
```

### Campo de ocupación

```mermaid
stateDiagram-v2
  [*] --> Cargando
  Cargando --> Lista: catalogo success
  Cargando --> Error: catalogo error
  Error --> Cargando: Reintentar
  Lista --> Lista: elegir otra opcion
  Lista --> ConTexto: elegir Otro u Otros
  ConTexto --> Lista: elegir otra opcion vacia el texto
```

### Grupo de preferencias (046)

El grupo de preferencias tiene sus propios estados: cargando, error con "Reintentar", vacío (no se muestra ni es obligatorio), lista con casillas y error de mínimo o del backend. El detalle está en [046 · Preferencias de subasta](/docs/modulos/cuentas-y-acceso/046-preferencias-subasta).

## Pruebas

- `features/profile-required/__tests__/`: `profile-required-modal.test.tsx`, `profile-required-gate.test.tsx`, `actions.test.ts`, `occupation-field.test.tsx`, `schemas.test.ts`, `constants.test.ts`, `entry-points.test.ts`, `layout-classes.test.tsx`.
- `features/profile-required/hooks/__tests__/use-occupations.test.tsx`.
- `features/profile-required/lib/__tests__/`: `occupation-match.test.ts`, `payload.test.ts`, `save-error.test.ts`.
- `core/auth/__tests__/profile-completion.test.ts` y `use-session-completion.test.tsx`: lectura de banderas, decodificación de cookie, vista y `completeFields`.
- E2E: `e2e/profile-required-live.spec.ts`, contra el backend real.

## Historial de cambios

- **2026-11-11**: creación de la especificación a partir del módulo Angular `app-profile-required-modal`. Clarificaciones: respuesta del login verificada en QA (PQ2 cerrada), error con "Reintentar" para el catálogo (DV8) y aprobación de los deviations DV1 a DV7.
- **2026-12-01** (spec 046): el diálogo puede mostrar también el grupo de preferencias de subasta, con la bandera `auction_preferences`. El guardado envía `auction_preferences` cuando el catálogo no está vacío y limpia la bandera solo si se envió.
- El `spec.md` no tiene una sección `Change log` propia. Los cambios de la especificación 032 se registran en sus clarificaciones.

## Artefactos SpecKit

- [spec.md](/artefactos/032-modal-perfil-requerido/spec)
- [plan.md](/artefactos/032-modal-perfil-requerido/plan)
- [research.md](/artefactos/032-modal-perfil-requerido/research)
- [data-model.md](/artefactos/032-modal-perfil-requerido/data-model)
- [quickstart.md](/artefactos/032-modal-perfil-requerido/quickstart)
- [tasks.md](/artefactos/032-modal-perfil-requerido/tasks)
- [contracts/server.md](/artefactos/032-modal-perfil-requerido/contracts/server)
- [contracts/session.md](/artefactos/032-modal-perfil-requerido/contracts/session)
- [contracts/ui.md](/artefactos/032-modal-perfil-requerido/contracts/ui)
- [checklists/requirements.md](/artefactos/032-modal-perfil-requerido/checklists/requirements)
