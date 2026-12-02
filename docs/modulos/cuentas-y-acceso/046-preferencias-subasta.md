---
id: 046-preferencias-subasta
title: 046 · Preferencias de subasta
sidebar_label: 046 · Preferencias de subasta
description: Catálogo de tipos de subasta que el usuario elige como preferencias, con un mínimo de tres, en el modal de perfil requerido, en la pestaña de perfil y en el registro.
---

# 046 · Preferencias de subasta

> **Estado:** Implementado (tareas T001 a T068 y T070 a T074; el E2E opcional T069 no se ejecutó y la verificación manual T075 queda pendiente) · **Rutas:** `GET /api/auction-preferences` (BFF), pestaña `#preferencias` de `/admin/perfil`, modal de perfil requerido y `/registrarse` · **Carpeta de código:** `features/auction-preferences` (más `features/profile`, `features/profile-required`, `features/register` y `core/auth`)

## Resumen

Los usuarios eligen los tipos de subasta que les interesan (por ejemplo "Autos", "Inmuebles" o "Maquinaria"). El catálogo lo administra el backend; el usuario solo puede marcar opciones existentes. Un usuario puede tener cero o más preferencias, y el sitio exige **al menos tres** en todos los lugares donde se piden, porque el backend no impone ningún mínimo.

El problema que resuelve: la mayoría de usuarios ya existen y nunca volverán al registro. Por eso las preferencias se piden a través del modal de perfil requerido (032), que se abre tras el login cuando el backend indica que faltan. Además, la pestaña de perfil permite cambiarlas en cualquier momento y el formulario de registro las pide a los nuevos usuarios.

Decisiones de la propietaria (2026-12-01):

- Selección múltiple: una casilla por opción.
- Mínimo de tres, o el tamaño del catálogo si tiene menos de tres opciones.
- El mínimo lo aplica el sitio, no el backend.
- Las preferencias guardadas que ya no están en el catálogo se ignoran: no se muestran, no cuentan para el mínimo y no se vuelven a enviar.
- Solo se pregunta a los usuarios cuyo login marca las preferencias como faltantes. Las sesiones anteriores a esta funcionalidad cuentan como "no faltan".

Nota sobre la fuente: el `spec.md` menciona el contrato del backend en `docs/frontend-auction-preferences.md`. Ese archivo no existe en el repositorio, así que el contrato queda descrito aquí a partir del código y de la especificación.

## Historias de usuario y requisitos clave

- **US1 (P1) — Elegir preferencias tras el login:** el modal muestra el grupo "Preferencias de subasta" junto con otros campos faltantes. Un solo guardado envía todo.
- **US2 (P1) — Editar en el perfil:** la pestaña "Preferencias de subasta" marca las preferencias guardadas y reemplaza el conjunto completo al guardar.
- **US3 (P2) — Elegir al registrarse:** el formulario de `/registrarse` incluye el grupo y envía la elección con el registro.
- **US4 (P2) — Errores claros:** catálogo no disponible con "Reintentar", rechazo del backend mostrado bajo el grupo y datos conservados.

Requisitos funcionales clave (condensados de `spec.md`):

| ID | Requisito |
| --- | --- |
| FR-001 | Leer el catálogo (identificador y nombre) sin necesidad de sesión, en el orden recibido. |
| FR-002 | Grupo "Preferencias de subasta" con la pista "Elige al menos 3 tipos de subasta que te interesan." y una casilla por opción. |
| FR-003 | Mínimo de 3, o el tamaño del catálogo si es menor. Se aplica en el modal, el perfil y el registro. |
| FR-004 | Con menos del mínimo no se envía nada y aparece "Selecciona al menos 3 preferencias." bajo el grupo. |
| FR-005 | Se envía el conjunto completo, sin duplicados y sin identificadores fuera del catálogo. El guardado reemplaza el conjunto. |
| FR-006 | El login registra en la sesión del servidor si las preferencias faltan. Sin esa bandera, se lee como "no faltan". |
| FR-007 y FR-008 | El modal incluye el grupo cuando falta; al guardar, la bandera se limpia y el modal se cierra. |
| FR-009 | Un usuario al que la sesión marca "no faltan" nunca ve el grupo en el modal. |
| FR-010 | La pestaña de perfil guarda solo su conjunto, en un guardado propio. El guardado de datos personales no envía ni valida preferencias. |
| FR-011 | Los identificadores fuera del catálogo no se muestran, no cuentan y no se reenvían. |
| FR-013 a FR-015 | Estados de carga, error con "Reintentar" y vacío; el mensaje del backend se muestra bajo el grupo. |
| FR-016 y FR-018 | Accesibilidad y el mismo grupo, con las mismas etiquetas y reglas, en los tres lugares. |
| FR-017 | La sesión nunca llega al navegador; el guardado se hace en el servidor. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| El mínimo efectivo es `Math.min(3, tamaño del catálogo)`. | El mínimo debe poder cumplirse en catálogos pequeños. | `features/auction-preferences/lib/rules.ts` (`effectiveMinimum`), `features/auction-preferences/constants.ts` (`MIN_PREFERENCES = 3`), `spec.md` Clarifications |
| El sitio impone el mínimo; el backend acepta cualquier número. | El backend no tiene esa regla. | `spec.md` Clarifications |
| La sesión guarda solo la bandera `auctionPreferences` en `missing`, no las preferencias. | Las preferencias pueden cambiar en el perfil; la sesión solo necesita saber si faltan para el modal. | `contracts/session.md` §1, `core/auth/profile-completion.ts` |
| Las cookies anteriores a 046 se leen con `auctionPreferences` en `false`. | Ningún usuario existente debe cerrar sesión ni recibir el modal de forma inesperada. | `core/auth/profile-completion.ts` (`decodeCompletion`), FR-006 |
| El catálogo se expone en `GET /api/auction-preferences` como BFF, sin cookie. | El navegador nunca llama al backend. El catálogo es público. | `app/api/auction-preferences/route.ts`, `contracts/bff.md` |
| Caché de servidor de una hora (`AUCTION_PREFERENCES_REVALIDATE = 3600`) con etiqueta `auction-preferences`. | El catálogo cambia poco y lo administran los administradores. | `features/auction-preferences/client.ts`, `features/auction-preferences/constants.ts` |
| En el cliente, el hook usa TanStack Query con `staleTime` de cinco minutos, sin reintentos automáticos y con "Reintentar" manual. | Un error no debe repetirse en bucle; el usuario decide. | `features/auction-preferences/hooks/use-auction-preferences.ts` |
| Un solo componente de grupo (`AuctionPreferencesField`) en los tres lugares. | Mismas etiquetas, orden, reglas y estados (FR-018). | `features/auction-preferences/components/auction-preferences-field.tsx` |
| Cada Server Action vuelve a leer el catálogo y descarta los identificadores que no existen. | El cliente no es fuente de verdad (`sanitizeSelection`). | `features/profile/actions.ts` (`updateAuctionPreferences`), `features/register/actions.ts`, `features/profile-required/actions.ts` |
| El guardado de preferencias en el perfil es un formulario propio que envía solo `{ auction_preferences }`. | El owner decidió que el guardado de datos personales no quede bloqueado por el mínimo y que no mezcle datos. | `spec.md` Change log 2026-12-01, `features/profile/components/preferences-form.tsx` |
| Si el catálogo está vacío, el grupo no se muestra y no es obligatorio; la bandera de la sesión se mantiene. | Un catálogo vacío no puede exigir una elección imposible. | `spec.md` FR-014, `features/profile-required/actions.ts` |
| Si el catálogo falla en el guardado, la acción devuelve un fallo sin enviar nada (`failed` en el modal y `unknown` en registro y perfil). | Un catálogo no verificado no permite validar el mínimo. | `features/profile-required/actions.ts`, `features/register/actions.ts`, `features/profile/actions.ts` |
| El rechazo del backend con clave `auction_preferences` (400) se muestra bajo el grupo, con su mensaje. | Así el usuario sabe qué corregir sin perder el resto del formulario. | `features/register/actions.ts` (`toFailure`), `features/profile-required/actions.ts`, `features/auction-preferences/lib/backend-error.ts` |
| El modal espera al catálogo si solo faltan preferencias y se oculta si está vacío. | Evita abrir y cerrar el diálogo de forma visible. | `features/profile-required/components/profile-required-gate.tsx` |
| En el perfil, el grupo tiene un `legend` solo para lectores de pantalla (`hideLegend`). | La sección ya muestra el título visible "Preferencias de subasta". | `spec.md` Change log, `features/auction-preferences/components/auction-preferences-field.tsx` |

## Arquitectura del módulo

Archivos reales:

- `features/auction-preferences/constants.ts`: `MIN_PREFERENCES`, textos (`AUCTION_PREFERENCES_COPY`), rutas, etiqueta de caché y tiempos.
- `features/auction-preferences/types.ts`: `AuctionPreference` (equivalente a `Option`) y `AuctionPreferencesState`.
- `features/auction-preferences/lib/rules.ts`: `effectiveMinimum`, `sanitizeSelection`, `minimumMessage`, `hintText`, `preferencesIssue`.
- `features/auction-preferences/lib/catalog-mapper.ts`: `mapCatalog`, que descarta elementos malformados.
- `features/auction-preferences/lib/backend-error.ts`: `preferencesErrorOf`, que extrae el mensaje de la clave `auction_preferences`.
- `features/auction-preferences/client.ts`: `fetchAuctionPreferences` (solo servidor, caché y etiqueta).
- `features/auction-preferences/server.ts`: entrada solo servidor.
- `features/auction-preferences/hooks/use-auction-preferences.ts`: hook de cliente que lee el BFF.
- `features/auction-preferences/components/auction-preferences-field.tsx`: grupo de casillas con sus estados.
- `features/auction-preferences/index.ts`: punto de entrada público.
- `app/api/auction-preferences/route.ts`: `GET /api/auction-preferences`.
- `features/profile/components/preferences-form.tsx`: formulario de la pestaña `#preferencias`.
- `features/profile/components/profile-workspace.tsx` y `profile-tabs.tsx`: pestañas con la fragmentación de URL `#datos`, `#contrasenia` y `#preferencias`.
- `features/profile/actions.ts`: `updateAuctionPreferences`.
- `features/profile/schemas.ts`: `createAuctionPreferencesSchema`.
- `features/profile/lib/payloads.ts`: `buildAuctionPreferencesPayload`, que devuelve `{ auction_preferences: [...] }`.
- `features/profile-required/components/profile-required-modal.tsx`, `profile-required-gate.tsx`, `features/profile-required/schemas.ts`, `features/profile-required/lib/payload.ts`: integración con el modal (032).
- `features/register/components/register-form.tsx`, `features/register/actions.ts`, `features/register/schemas.ts`, `features/register/lib/submit-payload.ts`: integración con el registro (013).
- `core/auth/profile-completion.ts`: bandera `auctionPreferences` y `completeFields(stored, saved, cleared)`.

```mermaid
flowchart LR
  BFF["app/api/auction-preferences/route.ts"] --> CL["features/auction-preferences/client.ts"]
  CL --> UP["API PLP GET /auction-preferences/"]
  HK["hooks/use-auction-preferences.ts"] --> BFF
  GRP["AuctionPreferencesField"] --> RU["lib/rules.ts"]
  M["ProfileRequiredModal 032"] --> GRP
  PF["PreferencesForm pestaña perfil"] --> GRP
  RF["RegisterForm 013"] --> GRP
  M --> HK
  PF --> HK
  RF --> HK
  SAM["saveProfileRequired"] --> CL
  SAU["updateAuctionPreferences"] --> CL
  SAR["submitRegistration"] --> CL
  SAM --> PI["postProfileInfo POST /profile/info/"]
  SAU --> PI
  SAR --> RP["POST /users/"]
```

## Flujos principales

### Carga del catálogo por el BFF

Los tres lugares usan el mismo hook. El navegador llama al BFF, que lee el catálogo en el servidor con caché. Un catálogo vacío es un `200` con lista vacía; un fallo del backend es un `502`, que el hook trata como error y ofrece "Reintentar".

```mermaid
sequenceDiagram
  autonumber
  participant U as Componente que pide el grupo
  participant H as useAuctionPreferences
  participant R as GET api auction-preferences
  participant C as fetchAuctionPreferences
  participant CA as Cache de datos
  participant API as API PLP
  U->>H: Monta el grupo con enabled
  H->>R: fetch con no-store y credenciales del mismo origen
  R->>C: fetchAuctionPreferences
  C->>CA: GET auction-preferences con etiqueta
  alt Cache vigente
    CA-->>C: Catalogo
  else Cache caducada
    CA->>API: GET /auction-preferences/
    API-->>CA: Lista ordenada por nombre
  end
  alt Lista con opciones
    C-->>R: success con datos
    R-->>H: preferences con elementos
    H-->>U: state success con casillas
  else Lista vacia
    C-->>R: empty
    R-->>H: preferences vacio
    H-->>U: state empty y el grupo no se muestra
  else Error
    C-->>R: error
    R-->>H: 502 upstream
    H-->>U: state error con Reintentar
  end
```

### Guardado en el modal de perfil requerido (032)

El modal envía el grupo junto con los otros campos faltantes. `saveProfileRequired` vuelve a leer el catálogo, aplica el mínimo y envía `auction_preferences` en el mismo `POST /profile/info/`. Si el catálogo estaba vacío, no envía nada y la bandera se mantiene.

```mermaid
sequenceDiagram
  autonumber
  participant V as Visitante
  participant M as ProfileRequiredModal
  participant A as saveProfileRequired
  participant C as fetchAuctionPreferences
  participant P as postProfileInfo
  participant API as API PLP
  V->>M: Marca preferencias y pulsa Guardar
  M->>M: Si el catalogo no esta listo no envia y revela mensajes
  M->>M: Esquema con minimo efectivo
  alt Por debajo del minimo
    M-->>V: Selecciona al menos 3 preferencias bajo el grupo
  else Suficientes
    M->>A: saveProfileRequired con auctionPreferences
    A->>C: Catalogo para validar y filtrar
    alt Catalogo error
      C-->>A: error
      A-->>M: failed generico
    else Catalogo vacio o con datos
      C-->>A: empty o success
      A->>A: Quita ids fuera del catalogo y valida
      A->>P: POST /profile/info/ con auction_preferences
      P->>API: POST /profile/info/
      alt 2xx
        API-->>P: ok
        A->>A: completeFields limpia la bandera auctionPreferences
        A-->>M: ok
        M-->>V: Cierra el modal
      else 400 con auction_preferences
        API-->>P: mensaje
        A-->>M: failed con field auctionPreferences
        M-->>V: Mensaje bajo el grupo y datos conservados
      end
    end
  end
```

### Guardado en la pestaña de perfil

La pestaña tiene su propio formulario y su propio botón. `updateAuctionPreferences` valida el formato antes de leer la sesión, vuelve a leer el catálogo y envía solo `{ auction_preferences }`. Los datos personales no se tocan.

```mermaid
sequenceDiagram
  autonumber
  participant V as Visitante
  participant PF as PreferencesForm
  participant A as updateAuctionPreferences
  participant S as Sesion servidor
  participant C as fetchAuctionPreferences
  participant API as API PLP
  V->>PF: Cambia la seleccion y pulsa Guardar cambios
  PF->>A: updateAuctionPreferences con ids
  A->>A: Formato de ids valido o unknown
  A->>S: readSession
  alt Sin sesion
    S-->>A: nada
    A-->>PF: unauthenticated
  else Con sesion
    A->>C: fetchAuctionPreferences
    alt Catalogo error
      C-->>A: error
      A-->>PF: unknown
    else Catalogo success o empty
      C-->>A: catalogo
      A->>A: Minimo efectivo y sanitizeSelection
      alt Por debajo del minimo
        A-->>PF: unknown sin envio
      else Suficientes
        A->>API: POST /profile/info/ con auction_preferences
        alt 2xx
          API-->>A: ok
          A-->>PF: ok y toast Preferencias actualizadas
        else 401 o 403
          A->>S: handleUnauthorized
          A-->>PF: unauthenticated
        else 400 con auction_preferences
          A-->>PF: validation con field auctionPreferences
        end
      end
    end
  end
```

### Registro (013)

`submitRegistration` lee el catálogo junto con las ocupaciones y el contenido. Si el catálogo tiene error, el registro se bloquea. Si está vacío, el envío incluye `auction_preferences: []`.

```mermaid
sequenceDiagram
  autonumber
  participant V as Visitante
  participant RF as RegisterForm
  participant A as submitRegistration
  participant C as Catalogo de preferencias
  participant API as API PLP
  V->>RF: Marca preferencias y envia el formulario
  RF->>A: submitRegistration con auctionPreferences
  A->>C: fetchAuctionPreferences en paralelo con ocupaciones
  alt Error de catalogo
    C-->>A: error
    A-->>RF: unknown y toast
  else Catalogo success o empty
    C-->>A: catalogo o vacio
    A->>A: Esquema con minimo y payload con sanitizeSelection
    A->>API: POST /users/ con auction_preferences
    API-->>A: 201 o 400
    A-->>RF: ok o validation con field auctionPreferences
  end
```

## Modelo de datos y contratos

### Endpoints

| Método y ruta | Quién lo llama | Entrada | Respuesta |
| --- | --- | --- | --- |
| `GET /api/auction-preferences` (BFF) | Hook del cliente | Ninguna; sin cookie | `200 { preferences: [...] }` (lista vacía si no hay opciones). `502 { error: "upstream" }` si el backend falla. `Cache-Control: private, no-store`. |
| `GET /auction-preferences/` (backend) | `fetchAuctionPreferences` (servidor) | Ninguna; público, sin paginación, orden alfabético | Lista de `{ id, name }`. Caché de una hora, etiqueta `auction-preferences`. |
| `POST /profile/info/` con `auction_preferences` | `updateAuctionPreferences` y `saveProfileRequired` | Lista de identificadores enteros; reemplaza el conjunto completo | 2xx éxito; 400 con `{ auction_preferences: [mensaje] }`; 401 o 403 terminan la sesión. |
| `POST /users/` con `auction_preferences` | `submitRegistration` | Lista de identificadores como parte del registro | Igual que en 013. |
| Login `POST /auth/` | Login (014) | `missing_fields.auction_preferences` en la respuesta | La bandera pasa a `missing.auctionPreferences` en la sesión. Los identificadores del login se ignoran. |

### Tipos principales

```mermaid
classDiagram
  class AuctionPreference {
    +number id
    +string name
  }
  class AuctionPreferencesState {
    +string status
    +AuctionPreference[] data
  }
  class SectionState {
    +string status
  }
  class AuctionPreferencesFormInput {
    +number[] auctionPreferences
  }
  class SaveAuctionPreferencesResult {
    +boolean ok
    +string kind
    +string message
    +string field
  }
  class CompletionMissing {
    +boolean auctionPreferences
  }
  class ProfileCompletionView {
    +string[] fields
  }
  class Profile {
    +number[] auctionPreferences
  }
  AuctionPreferencesState --> AuctionPreference
  AuctionPreferencesState ..> SectionState : variante de
  AuctionPreferencesFormInput ..> SaveAuctionPreferencesResult : updateAuctionPreferences
  CompletionMissing ..> ProfileCompletionView : fields incluye auctionPreferences
  Profile --> AuctionPreference : ids guardados
```

`Profile.auctionPreferences` contiene identificadores guardados, que pueden incluir ids que ya no están en el catálogo. Esos ids se filtran antes de mostrarlos.

## Estados

### Grupo de preferencias

El componente `AuctionPreferencesField` tiene cuatro estados del catálogo. El estado `empty` no renderiza nada.

```mermaid
stateDiagram-v2
  [*] --> Cargando
  Cargando --> Lista: catalogo con opciones
  Cargando --> Vacio: catalogo sin opciones
  Cargando --> Error: fallo de lectura
  Error --> Cargando: Reintentar
  Lista --> Lista: marcar o desmarcar
  Lista --> ErrorMinimo: enviar por debajo del minimo
  ErrorMinimo --> Lista: cambiar la seleccion
  Lista --> ErrorBackend: 400 con auction_preferences
  ErrorBackend --> Lista: cambiar la seleccion
  Vacio --> [*]
```

El estado `Cargando` muestra esqueletos con `aria-busy` y un aviso `role="status"` para lectores de pantalla. El estado `Error` muestra "No pudimos cargar las preferencias." con el botón "Reintentar".

### Modal con preferencias

El modal se comporta igual que en 032, con un paso adicional: mientras el catálogo no está listo, el envío no se realiza.

```mermaid
stateDiagram-v2
  [*] --> Esperando
  Esperando --> Abierto: campos marcados y catalogo listo o solo otros campos
  Esperando --> Oculto: solo preferencias y catalogo vacio
  Abierto --> Abierto: error de preferencias bajo el grupo
  Abierto --> Enviando: enviar con minimo cumplido
  Enviando --> Oculto: exito y bandera limpia
  Enviando --> Abierto: fallo con mensaje
```

## Pruebas

- `features/auction-preferences/__tests__/`: `rules.test.ts`, `catalog-mapper.test.ts`, `backend-error.test.ts`, `client.test.ts`, `auction-preferences-field.test.tsx`, `entry-points.test.ts`.
- `features/auction-preferences/hooks/__tests__/use-auction-preferences.test.tsx`.
- `features/profile/__tests__/`: `update-auction-preferences.test.ts`, `preferences-form.test.tsx` y `personal-form.test.tsx`.
- `features/profile-required/__tests__/` y `features/register/__tests__/`: pruebas de integración con las bibliotecas de preferencias.
- `core/auth/__tests__/profile-completion.test.ts` y `use-session-completion.test.tsx`: bandera de preferencias, cookies anteriores y `completeFields` con limpieza.
- E2E: no hay un E2E específico de preferencias. El E2E opcional T069 con axe está escrito pero no se ejecutó, según `tasks.md`.
- Resultado registrado en el historial: `pnpm vitest run` con 588 archivos y 4856 pruebas en verde; cobertura de `features/auction-preferences` de 99,07 % en sentencias y 97,08 % en ramas. Son datos de la implementación, no se han vuelto a verificar en este documento.

## Historial de cambios

- **2026-12-01** (propietario): creación de la especificación. Decisiones de selección múltiple, mínimo de tres, aplicación del mínimo en el sitio, ids fuera del catálogo ignorados y prompt solo a los usuarios con bandera.
- **2026-12-01** (plan): creación del plan, la investigación, el modelo de datos y los contratos. La sesión solo guarda la bandera.
- **2026-12-01** (propietario): el botón "Guardar" del perfil se mantiene deshabilitado mientras el formulario no es válido.
- **2026-12-01** (tareas): creación de `tasks.md` con T001 a T076, ordenadas por historia de usuario.
- **2026-12-01** (implementación): implementación de T001 a T068 y T070 a T074 con TDD estricto. Desviaciones: contratos de `core/auth`, perfil y registro con la clave nueva, enfoque en el `fieldset` cuando el primer campo inválido es el grupo, y leyenda del grupo en el perfil solo para lectores de pantalla.
- **2026-12-01** (revisión): el perfil usa `hideLegend` porque ya muestra el título visible.
- **2026-12-01** (propietario): la sección de preferencias en el perfil es un bloque propio con separador y panel.
- **2026-12-01** (propietario): el grupo deja la pestaña de datos personales y pasa a ser la tercera pestaña del perfil, con formulario y botón propios. Supersede la suposición de guardado conjunto.

## Artefactos SpecKit

- [spec.md](/artefactos/046-preferencias-subasta/spec)
- [plan.md](/artefactos/046-preferencias-subasta/plan)
- [research.md](/artefactos/046-preferencias-subasta/research)
- [data-model.md](/artefactos/046-preferencias-subasta/data-model)
- [quickstart.md](/artefactos/046-preferencias-subasta/quickstart)
- [tasks.md](/artefactos/046-preferencias-subasta/tasks)
- [contracts/bff.md](/artefactos/046-preferencias-subasta/contracts/bff)
- [contracts/preferences-field-ui.md](/artefactos/046-preferencias-subasta/contracts/preferences-field-ui)
- [contracts/server-actions.md](/artefactos/046-preferencias-subasta/contracts/server-actions)
- [contracts/session.md](/artefactos/046-preferencias-subasta/contracts/session)
- [checklists/requirements.md](/artefactos/046-preferencias-subasta/checklists/requirements)
