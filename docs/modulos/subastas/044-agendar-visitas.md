---
id: 044-agendar-visitas
title: 044 · Agendar visitas a una subasta
sidebar_label: 044 · Agendar visitas
description: Permite a un comprador logueado agendar una visita presencial a un vehículo desde el detalle de una subasta online o múltiple, con hasta dos acompañantes, en un diálogo centrado.
---

# 044 · Agendar visitas a una subasta

> **Estado:** Implementado · **Rutas:** `/subastas/{uid}` y `/subastas-multiples/{uid}` (con `#visitas` para abrir el diálogo) · **Carpeta de código:** `features/auction-visits`

## Resumen

Los compradores quieren ver el vehículo en persona antes de pujar. Hasta ahora el detalle de una subasta online (`/subastas/{uid}`) solo ofrecía un enlace de WhatsApp «Reservar visita». Este módulo lo reemplaza por un botón **«Agenda tu visita»** en el mismo lugar del encabezado. El botón abre un diálogo centrado (una hoja inferior en móvil) con todo el flujo: fecha, hora, acompañantes y confirmación.

El flujo es el de la competencia, con una mejora pedida por el propietario: el visitante puede llevar hasta **dos acompañantes**. La columna derecha de la subasta no cambia. Sigue teniendo la misma altura y el mismo comportamiento `sticky`, así que la tarjeta de puja y su casilla de términos siguen visibles en portátiles de 1366×768.

El módulo empezó con un servicio simulado para trabajar antes de que existiera el backend. Desde el 2026-11-30 usa **solo el cliente real** de la API de visitas. El mock, el selector `VISITS_API_MODE` y `resolveOwnDocument` se eliminaron. La retirada de la excepción temporal está prevista en la constitución 2.3.0.

El multiple (`/subastas-multiples/{uid}`) reutiliza el mismo botón y el mismo diálogo, con `kind` igual a `multiple`. Las subastas selladas (016) no cambian.

## Historias de usuario y requisitos clave

- **US1 (P1) — Reservar con fecha y hora:** un visitante logueado pulsa «Agenda tu visita», elige una fecha libre y después una hora libre, y confirma. El diálogo muestra el detalle de la visita, incluida la ubicación exacta, y el botón del encabezado pasa a «`Visita: {fecha} · {hora}`».
- **US2 (P1) — Hasta dos acompañantes:** cada acompañante tiene nombres, apellidos, tipo de documento (DNI, Carnet de extranjería o Pasaporte) y número. Se puede quitar antes de enviar. El botón de agregar desaparece al llegar a dos.
- **US3 (P2) — Mensajes claros ante errores:** horario tomado, visita ya existente, campos rechazados, sesión expirada, fallo del servicio y ausencia de fechas tienen cada uno un estado definido en el diálogo.
- **US4 (P2) — Invitados:** un visitante sin sesión ve el mismo botón. El diálogo le pide iniciar sesión y, al volver, regresa a `/subastas/{uid}#visitas` con el diálogo abierto.
- **US5 (P2) — Diseño compacto:** el botón no mueve la fila de estadísticas, y el diálogo tiene encabezado fijo, cuerpo con scroll y pie visible. Por debajo de 768 px es una hoja inferior.
- **US6 (P2) — Subastas múltiples:** igual que el online, con `kind` igual a `multiple`. Sin identificador de empresa se mantiene el enlace de WhatsApp.

Requisitos clave (condensados de `spec.md`):

- **FR-001 y FR-002:** el botón sustituye al enlace de WhatsApp solo si la subasta tiene identificador de empresa. Su texto por defecto está en el HTML inicial.
- **FR-003:** el diálogo es centrado desde 768 px y hoja inferior por debajo. Se cierra con Escape y con la X.
- **FR-004 a FR-006:** el formulario muestra en orden «Fecha», «Hora» (chips) y «Acompañantes (opcional · máx. 2)». El resumen y el botón van en el pie.
- **FR-007 y FR-008:** reglas de documento por tipo y no repetición entre acompañantes ni con el documento propio del visitante.
- **FR-010:** el detalle muestra Fecha, Hora, Ubicación, Dirección, Referencia (con enlace «Ver en Google Maps» solo si la URL es `https`) y Acompañantes cuando existen.
- **FR-016 y FR-017:** la lógica de visitas está detrás de una interfaz `VisitsService`. Hoy solo hay una implementación, la cliente real.
- **FR-018 y FR-019:** el token de sesión nunca llega al navegador, y el detalle de la visita (ubicación exacta incluida) se carga por visitante, nunca en el HTML cacheado.
- **FR-021:** abrir `#visitas` abre el diálogo. Al cerrarlo, el hash se quita con `replaceState`, sin nueva entrada en el historial.
- **FR-022:** cerrar el diálogo sin reservar conserva los datos escritos mientras el visitante siga en la página.
- **FR-025 a FR-029:** el `kind` (`auctions` o `multiple`) recorre todo el flujo. Las claves de caché lo incluyen para que los dos tipos no compartan datos.
- **FR-032:** el flujo sellado (016) y la columna derecha no cambian.

## Decisiones de diseño

| Decisión | Motivo | Fuente |
|---|---|---|
| El flujo vive en un diálogo y no en la columna derecha | La columna ya mide unos 590 px y es `sticky`; añadir altura corta la casilla de términos en portátiles pequeños | research R1 y R16; spec Clarifications |
| Botón en el hueco del enlace de WhatsApp (`bookVisitSlot`) | Ya existe el hueco del encabezado y no cambia el layout | research R1 |
| Pestañas y cajón lateral descartados | Las pestañas ocultan la acción y penalizan el SEO; el diálogo centrado ya existe en el sistema | spec Clarifications; research R16 |
| Las horas son chips de radio y la fecha es un select | Permite ver de un vistazo las horas libres del día elegido | spec Clarifications |
| Lectura de visita y disponibilidad en la ruta BFF, no en el HTML | El estado del visitante no debe quedar cacheado en la página pública | FR-019 |
| Escritura por Server Action `scheduleVisit` | El token permanece en el servidor; la acción valida `uid` y `kind` antes de leer la sesión | `features/auction-visits/actions.ts`, FR-018, FR-026 |
| Errores DRF mapeados a códigos internos en `lib/visit-errors.ts` | La UI muestra estados definidos y no textos crudos del backend | spec Changed 2026-11-30 |
| Documento de tipo de acompañante resuelto desde el perfil, nunca fijo en el código | El backend espera el identificador numérico del tipo de documento del perfil | spec Changed 2026-11-30 |
| Mock y `VISITS_API_MODE` eliminados | El API real está publicado; no queda ninguna ruta de simulación | spec Changed 2026-11-30 |

## Arquitectura del módulo

Piezas principales de `features/auction-visits` (todas bajo el alias `@features/auction-visits`):

- **Punto de entrada:** `index.ts` (cliente, exporta `VisitsTrigger`) y `server.ts` (servidor, con `loadMyVisit`, `loadVisitAvailability` y `scheduleVisitFor`).
- **Acción de escritura:** `actions.ts`, Server Action `scheduleVisit(uid, input, kind)`.
- **Servicio:** `service/visits-service.ts` (interfaz `VisitsService`) y `service/live-visits-service.ts` (`createLiveVisitsService`, cliente HTTP real).
- **Rutas BFF:** `route-responses.ts` comparte la lógica. Cada kind tiene dos Route Handlers finos: `app/api/auctions/online/[uid]/scheduled-visit/route.ts`, `app/api/auctions/online/[uid]/visit-availability/route.ts`, y sus equivalentes en `app/api/auctions/multiple/[uid]/`.
- **Hooks:** `hooks/use-my-visit.ts` (lee la visita propia), `hooks/use-visit-availability.ts` (lee fechas y horas), `hooks/use-schedule-visit.ts` (envía la reserva) y `hooks/use-visit-hash.ts` (abre y cierra con `#visitas`).
- **Componentes:** `visits-trigger.tsx` (botón y diálogo), `visits-trigger-button.tsx`, `visits-dialog.tsx` (marco del diálogo), `visit-form.tsx` (con `date-time-fields.tsx`, `time-slot-chips.tsx`, `companions-fieldset.tsx`, `companion-block.tsx` y `visit-summary-line.tsx`), `visit-detail.tsx`, `visits-guest.tsx`, `visits-message.tsx` y `visits-dialog-skeleton.tsx`.
- **Lógica pura:** `lib/dialog-state.ts` (estado del diálogo), `lib/visit-request-schema.ts` (validación zod), `lib/field-errors.ts`, `lib/visit-errors.ts`, `lib/contract-guards.ts`, `lib/visit-labels.ts` (etiquetas de fecha y hora), `lib/document-type-ids.ts`, `lib/own-document.ts`, `lib/draft.ts` y `lib/summary.ts`.
- **Constantes:** `constants.ts` (copy en español, `MAX_COMPANIONS = 2`, `NAME_MAX = 100`, `VISITS_HASH`, rutas de la API y claves de caché).

```mermaid
flowchart LR
  PAGE["app/(public)/subastas/[uid]/page.tsx servidor"] --> DP["auction-detail-page o multiple-detail-page"]
  DP --> VT["VisitsTrigger cliente"]
  VT --> HK["hooks de lectura y escritura"]
  HK --> BFF["Route Handlers scheduled-visit y visit-availability"]
  VT --> SA["Server Action scheduleVisit"]
  BFF --> SRV["features auction-visits server.ts"]
  SA --> SRV
  SRV --> LIVE["live-visits-service"]
  SRV --> PROF["Perfil del visitante"]
  LIVE --> API["API de visitas upstream"]
```

## Flujos principales

### 1. Carga del botón con la visita propia

El botón aparece en el HTML inicial con el texto por defecto. Después de hidratar, un visitante logueado consulta su visita para esta subasta. Un invitado no hace ninguna petición.

```mermaid
sequenceDiagram
  participant V as Visitante
  participant T as VisitsTrigger
  participant B as Route Handler BFF
  participant S as Servidor visits
  participant U as API de visitas
  V->>T: Carga la página del detalle
  T->>B: GET scheduled-visit del uid y kind
  B->>S: myVisitResponse
  S->>S: Lee sesión y resuelve subasta y empresa
  S->>U: GET auctions uid visits me company_id
  alt Hay visita
    U-->>S: 200 visita
    S-->>B: kind scheduled con el detalle
  else No hay visita
    U-->>S: 404 VISIT_NOT_FOUND
    S-->>B: kind none
  end
  B-->>T: 200 JSON privado sin token ni ids
  T-->>V: Boton Visita con fecha y hora, o Agenda tu visita
```

### 2. Carga de horarios al abrir el diálogo

Las fechas y el documento propio se leen solo cuando el diálogo se abre y el visitante no tiene visita.

```mermaid
sequenceDiagram
  participant V as Visitante
  participant T as VisitsTrigger
  participant B as Route Handler BFF
  participant S as Servidor visits
  participant U as API de visitas
  participant P as Perfil
  V->>T: Pulsa Agenda tu visita
  T->>B: GET visit-availability del uid y kind
  B->>S: loadVisitAvailability
  par Disponibilidad
    S->>U: GET availability company_id
    U-->>S: 200 fechas y horas libres
  and Documento propio
    S->>P: fetchOwnDocument
    P-->>S: Documento del visitante o nulo
  end
  S-->>B: dates y ownDocument
  B-->>T: 200 JSON privado
  T-->>V: Formulario, o mensaje si no hay fechas
```

### 3. Reserva de la visita

La reserva llama a la Server Action `scheduleVisit`. Valida la entrada, lee la sesión en el servidor y envía un único `POST`. Los acompañantes necesitan el tipo de documento del perfil.

```mermaid
sequenceDiagram
  participant V as Visitante
  participant T as VisitsTrigger
  participant A as Server Action scheduleVisit
  participant S as Servidor visits
  participant P as Perfil
  participant U as API de visitas
  V->>T: Elige fecha, hora y acompañantes, y confirma
  T->>A: scheduleVisit uid input kind
  A->>A: Valida uid, kind y esquema zod
  A->>S: scheduleVisitFor
  opt Hay acompañantes
    S->>P: Tipos de documento del perfil
    P-->>S: Lista id y nombre
  end
  S->>U: POST auctions uid visits company_id con date time companions
  alt 201 creada
    U-->>S: 201 visita
    S-->>A: scheduled con el detalle
    A-->>T: scheduled
    T-->>V: Detalle de tu visita agendada
  else 400 con la clave time
    U-->>S: 400 SLOT_UNAVAILABLE
    S-->>A: slot-taken
    A-->>T: slot-taken
    T->>T: Recarga disponibilidad y limpia la hora
    T-->>V: Ese horario ya fue tomado. Elige otro.
  else 400 con la clave detail
    U-->>S: 400 VISIT_ALREADY_EXISTS
    S->>U: GET me
    S-->>A: already-scheduled
    A-->>T: Muestra la visita existente
  else 400 con errores de campo
    U-->>S: 400 VALIDATION_ERROR
    S-->>A: invalid con fieldErrors
    A-->>T: Errores en cada campo
  else 401 o 404
    U-->>S: 401 o 404
    S-->>A: unauthenticated o not-found
    A-->>T: Login de nuevo o no disponible
  end
```

## Modelo de datos y contratos

### Endpoints del BFF (navegador hacia Next.js)

| Método y ruta | Respuesta | Errores |
|---|---|---|
| `GET /api/auctions/online/{uid}/scheduled-visit` | 200 con `{ kind: "scheduled", visit }` o `{ kind: "none" }` | 401 sin sesión, 404 sin subasta o sin empresa, 502 fallo upstream |
| `GET /api/auctions/online/{uid}/visit-availability` | 200 con `{ dates, ownDocument }` | Igual que arriba |
| `GET /api/auctions/multiple/{uid}/scheduled-visit` | Igual que online | Igual que online |
| `GET /api/auctions/multiple/{uid}/visit-availability` | Igual que online | Igual que online |

Todas las respuestas llevan `Cache-Control: private, no-store`. No incluyen el token, el identificador de subasta ni el de empresa.

### Server Action

`scheduleVisit(uid, input, kind)` devuelve un `ScheduleVisitResult` con los estados `scheduled`, `already-scheduled`, `slot-taken`, `invalid`, `unauthenticated`, `not-found` o `failed`. Un `kind` que no sea `auctions` o `multiple` responde `failed` antes de leer la sesión.

### API de visitas upstream

La ruta base es `NEXT_PUBLIC_API_URL`, y los tres endpoints se llaman con `company_id` en la query.

| Operación | Llamada | Éxito |
|---|---|---|
| Visita propia | `GET /auctions/{uid}/visits/me/?company_id=` | 200 |
| Disponibilidad | `GET /auctions/{uid}/visits/availability/?company_id=` | 200 |
| Reservar | `POST /auctions/{uid}/visits/?company_id=` con `{ date, time, companions }` | 201 |

El cuerpo de la reserva usa `snake_case`: `first_name`, `last_name`, `document_type` (id numérico del perfil) y `document_number`. Las etiquetas de fecha y de hora (`dateLabel`, `timeLabel`) las construye el frontend a partir de `YYYY-MM-DD` y `HH:mm`.

### Mapeo de errores

| Respuesta upstream | Código interno | Resultado de la acción |
|---|---|---|
| 401 | `UNAUTHORIZED` | Se borra la sesión y se responde `unauthenticated` |
| 404 en la visita propia | `VISIT_NOT_FOUND` | Se responde `kind none` (sin visita) |
| 404 en disponibilidad o reserva | `SUBASTA_NOT_FOUND` | `not-found` |
| 400 con la clave `company_id` | `INVALID_COMPANY_ID` | `failed` |
| 400 con la clave `time` | `SLOT_UNAVAILABLE` | `slot-taken` |
| 400 con la clave `detail` en la reserva | `VISIT_ALREADY_EXISTS` | `already-scheduled` (carga la visita existente) |
| 400 con otros campos | `VALIDATION_ERROR` | `invalid` con los errores por campo |
| Cualquier otro caso | `UNEXPECTED` | `failed` |

### Tipos principales

```mermaid
classDiagram
  class ScheduledVisit {
    +string visitId
    +number subastaId
    +number companyId
    +string date
    +string dateLabel
    +string time
    +string timeLabel
    +string location
    +string address
    +string reference
    +string mapsUrl
    +Companion[] companions
  }
  class Availability {
    +number subastaId
    +number companyId
    +AvailableDate[] dates
  }
  class AvailableDate {
    +string date
    +string label
    +AvailabilitySlot[] slots
  }
  class AvailabilitySlot {
    +string time
    +string label
  }
  class Companion {
    +string firstName
    +string lastName
    +string documentType
    +string documentNumber
  }
  class VisitApiError {
    +string code
    +string message
    +details
  }
  Availability "1" --> "0..*" AvailableDate
  AvailableDate "1" --> "0..*" AvailabilitySlot
  ScheduledVisit "1" --> "0..*" Companion
```

Los tipos de documento de un acompañante son `DNI`, `CE` y `PASSPORT` en el modelo interno. El backend recibe el identificador numérico del perfil.

## Estados

El diálogo se decide con `toDialogState` (en `lib/dialog-state.ts`) a partir de la lectura de la visita propia, la de disponibilidad y dos banderas de UI (`expired` y `justBooked`).

```mermaid
stateDiagram-v2
  [*] --> Cargando
  Cargando --> Invitado : sin sesion
  Cargando --> Detalle : visita existente
  Cargando --> Formulario : hay fechas libres
  Cargando --> Vacio : no hay fechas
  Cargando --> Error : lectura fallida
  Cargando --> NoDisponible : subasta no encontrada
  Formulario --> Enviando : pulsa Agenda tu visita
  Enviando --> Detalle : 201 o visita ya existente
  Enviando --> Formulario : horario tomado o campos invalidos
  Enviando --> Error : fallo del servicio
  Enviando --> Invitado : sesion expirada
  Error --> Cargando : Reintentar
  Invitado --> Cargando : login y regreso con la ruta visitas
  Detalle --> [*] : Cerrar
  Formulario --> [*] : Cerrar, el borrador se conserva
```

El botón del encabezado tiene dos estados: «Agenda tu visita» (por defecto, invitado, carga o sin visita) y «`Visita: {fecha} · {hora}`» con icono de confirmación, cuando la visita propia existe.

## Pruebas

- **Unitarias y de componentes:** `features/auction-visits/__tests__/` tiene 31 archivos. Cubren el servicio real (`live-visits-service.test.ts`), el mapeo de errores (`visit-errors.test.ts`), los guards de contrato (`contract-guards.test.ts`), las etiquetas (`visit-labels.test.ts`), el esquema de validación (`visit-request-schema.test.ts`), el estado del diálogo (`dialog-state.test.ts`), los hooks, el formulario, los chips de hora, los acompañantes, el detalle, el invitado, el marco del diálogo y el tamaño de los textos de error (`field-error-size.test.tsx`).
- **Route Handlers:** `app/api/auctions/online/[uid]/scheduled-visit/__tests__/`, `visit-availability/__tests__/` y sus equivalentes de `multiple`.
- **End to end:** `e2e/agendar-visitas.spec.ts`. La versión de la especificación indica que el bloque de invitado se ejecuta siempre y el de usuario logueado es opcional.
- **Verificación con el backend (2026-11-30):** en QA se comprobó la lectura de visita (404 como «sin visita»), la disponibilidad (200) y la reserva con dos acompañantes (201). Después, la lectura de la visita devuelve 200.

## Historial de cambios

- **2026-11-27:** especificación creada. Se añadió la constitución 2.2.0, que permitía un mock temporal para este módulo. Se diseñó la planificación y las tareas.
- **2026-11-27 (propietario):** se retiró la tarjeta «VISITAS» de la columna derecha. El botón «Agenda tu visita» sustituye al enlace de WhatsApp del encabezado y el flujo se abre en un diálogo. Las horas pasan a chips y `#visitas` abre el diálogo tras el login.
- **2026-11-27:** se implementó el módulo con el servicio simulado. Las validaciones de documento de los acompañantes siguen las mismas reglas que registro y quiero-vender (`@shared/lib/document-rules`): el DNI solo admite dígitos, y el pasaporte, mayúsculas y dígitos. Los textos de error de los campos del formulario pasan a 10 px.
- **2026-11-27:** se incorporaron las subastas múltiples (User Story 6) con las rutas BFF de `multiple`. Las claves de caché y del mock incluyen el `kind`. Un invitado en una subasta múltiple vuelve a su propia página tras el login (`VISIT_DETAIL_PATH`).
- **2026-11-30 (API real):** el cliente vivo sigue el contrato publicado de la API de visitas. Las rutas usan el `uid` de la subasta y los cuerpos son `snake_case`. Los errores DRF se mapean a códigos internos. Los tipos de documento de los acompañantes se toman del perfil.
- **2026-11-30 (retirada del mock):** se eliminaron `service/mock/`, `select-visits-service.ts`, la opción `resolveOwnDocument` y la variable `VISITS_API_MODE`. La excepción temporal de la constitución se retira en la 2.3.0.

## Pendientes y notas

- **Pregunta abierta para el backend:** la API identifica las subastas solo por el `subastaId` numérico, sin distinguir el tipo. Los ids de subastas online y múltiples no deben colisionar aguas arriba, o el backend debe distinguirlos (por ejemplo, con un campo `kind`). El propietario debe confirmarlo antes de salir a producción.
- **Flujo sellado pendiente:** el código de subastas selladas todavía usa los endpoints retirados `available-schedules` y `visit-reservation` (`features/auctions/sealed-writes.ts`, `lib/visit-info.ts`, `actions.ts` y `components/sealed/book-visit-button.tsx`). Este módulo no lo cambia.
- **Documento de contrato:** el código cita `docs/api-visitas-subastas 2.md` como referencia del contrato vivo. Ese archivo no está versionado en este repositorio, así que no se enlaza desde esta documentación. La tabla de errores de `contracts/bff.md` (409 y 422) corresponde al contrato simulado anterior; el código actual usa el mapeo DRF de la sección anterior.
- **Historial:** la especificación conserva menciones al mock y a `VISITS_API_MODE` como historia. No describen el comportamiento actual.
- **Sin cancelación ni reprogramación:** el contrato no ofrece esas operaciones, así que quedan fuera de alcance.

## Artefactos SpecKit

- [spec.md](/artefactos/044-agendar-visitas/spec)
- [plan.md](/artefactos/044-agendar-visitas/plan)
- [research.md](/artefactos/044-agendar-visitas/research)
- [data-model.md](/artefactos/044-agendar-visitas/data-model)
- [contracts/visits-service.md](/artefactos/044-agendar-visitas/contracts/visits-service)
- [contracts/bff.md](/artefactos/044-agendar-visitas/contracts/bff)
- [contracts/visits-dialog-ui.md](/artefactos/044-agendar-visitas/contracts/visits-dialog-ui)
- [reference/visits-api.md](/artefactos/044-agendar-visitas/reference/visits-api) (contrato simulado original, solo como historia)
- [quickstart.md](/artefactos/044-agendar-visitas/quickstart)
- [tasks.md](/artefactos/044-agendar-visitas/tasks)
- [checklists/requirements.md](/artefactos/044-agendar-visitas/checklists/requirements)
