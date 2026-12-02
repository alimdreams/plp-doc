---
id: 013-registrarse
title: 013 · Registro de usuarios
sidebar_label: 013 · Registro
description: Página pública de registro de postores (persona natural o empresa), su página de gracias con la activación de cuenta y la redirección del antiguo flujo por pasos.
---

# 013 · Registro de usuarios

> **Estado:** Implementado · **Rutas:** `/registrarse`, `/registrarse/gracias/[type]`, `/registrarse/paso/:step` (redirección) · **Carpeta de código:** `features/register`

## Resumen

El registro es la única vía para que un visitante se convierta en postor. Sin él, el sitio de subastas no incorpora usuarios nuevos. El módulo cubre tres piezas:

- **`/registrarse`**: un formulario de una sola página que crea una cuenta de persona natural o, si se marca "¿Eres una empresa?", de persona jurídica.
- **`/registrarse/gracias/[type]`**: una página independiente (sin cabecera ni pie del sitio) que pide al visitante activar la cuenta desde el correo de bienvenida.
- **`/registrarse/paso/:step`**: el antiguo flujo por pasos de Angular ya no existe. Cualquier segmento de paso redirige temporalmente a `/registrarse`.

La migración se hizo desde el módulo Angular `front/register` con paridad visual y funcional frente a producción. El navegador nunca llama a la API de producción: el contenido y los catálogos se leen en el servidor y el envío pasa por una Server Action.

El módulo ha crecido después de su especificación original. El formulario incluye hoy el grupo de **preferencias de subasta** (spec 046), que el registro también debe enviar, y el registro de documentos se valida según el tipo de documento (regla incorporada el 2026-11-25).

## Historias de usuario y requisitos clave

- **US1 (P1) — Registrarse como persona natural:** el visitante completa nombres, apellidos, documento, correo, fecha de nacimiento, teléfono, ocupación, seudónimo y contraseña (dos veces), resuelve el reCAPTCHA, acepta los términos y pulsa "Registrarse". Llega a `/registrarse/gracias/1`.
- **US2 (P1) — Registrarse como empresa:** al marcar "¿Eres una empresa?" aparecen Razón Social, RUC (11 dígitos) y Dirección. La cuenta se crea con `person_type` 2 y el visitante llega a `/registrarse/gracias/2`.
- **US3 (P2) — Validación y fallos:** mensajes idénticos a producción, y un fallo del backend se muestra como aviso sin perder los datos.
- **US4 (P3) — Página de gracias y URLs antiguas:** la página de activación de cuenta y la redirección de `/registrarse/paso/:step`.

Requisitos funcionales clave (condensados de `spec.md`):

| ID | Requisito |
| --- | --- |
| FR-001 y FR-002 | Título, subtítulo, campos y orden idénticos a producción, más el grupo de preferencias de subasta añadido por 046. |
| FR-003 | Mensajes de validación de producción. Se muestran al tocar el campo o tras pulsar "Registrarse". |
| FR-004 | Fecha de nacimiento con máscara `DD/MM/YYYY` y envío como `YYYY-MM-DD`. Teléfono y RUC solo dígitos (9 y 11). Correo y seudónimo en minúsculas. |
| FR-005 | Contraseñas con icono de candado, botón para mostrar u ocultar y contador `n/32`. |
| FR-006 | El envío pasa por una Server Action que vuelve a validar y construye el payload de `POST /users/`. |
| FR-007 | Éxito: navegación a `/registrarse/gracias/{person_type}`. Fallo: aviso (toast). |
| FR-008 | Tras un fallo se enfoca y desplaza al primer campo inválido. |
| FR-009 | Contenido y ocupaciones con caché de una hora (`revalidate` 3600) y etiquetas de caché. |
| FR-010 | `/registrarse/gracias/[type]` es independiente y `noindex`. |
| FR-011 | `/registrarse/paso/:step` redirige temporalmente (307) a `/registrarse`. |
| FR-012 | Metadatos, URL canónica, Open Graph, JSON-LD `WebPage` y entrada en el sitemap. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Un solo formulario en lugar de un asistente por pasos. | Producción muestra un único formulario. Los pasos de Angular (`account`, `personal-information`) y su guard no tenían ruta ni plantilla que los usara. | `spec.md` Clarifications, R1 |
| No se migra el guard `RegisterGuard`; se migra la redirección de `paso/:step`. | El guard protegía pasos que ya no existen. La URL antigua debe seguir funcionando. | `next.config.ts` (`redirects`), `spec.md` |
| Sin pantalla de carga a nivel de ruta. | La página llega completa en la respuesta inicial, como exige la lección del módulo `007`. | `spec.md` Clarifications |
| El contenido y las ocupaciones se leen en el servidor con `revalidate` 3600 y etiquetas `register-content` y `register-occupations`. | El navegador nunca debe llamar a la API. La caché evita una petición por visita. | `features/register/client.ts`, `features/register/constants.ts` |
| Si falla el contenido o las ocupaciones, se muestra un error con "Reintentar" y no un formulario. | Producción usaba una lista local de ocupaciones con identificadores que no coinciden con el backend, lo que registraría ocupaciones erróneas. | `spec.md` Clarifications, `features/register/components/register-section.tsx` |
| El envío es una Server Action que vuelve a validar con el esquema reconstruido desde el catálogo en caché. | Una Server Action es un POST público; el cliente no es fuente de verdad. | `features/register/actions.ts` (`submitRegistration`) |
| El envío llama siempre a la API real mediante `httpClient.post("/users/")`. | No existe modo mock. El antiguo `REGISTER_SUBMIT_MODE` descrito en la especificación no está en el código. | `features/register/actions.ts`, búsqueda en el repositorio sin coincidencias |
| La página de gracias usa `ThanksCard` compartido y el mismo copy de CMS para ambos tipos de persona. | Diseño modernizado del 2026-11-27 sin duplicar componentes. | `spec.md` Change log, `shared/components/thanks-card.tsx` |
| El evento de conversión `user-registration` se envía al `dataLayer` de GTM, no a Meta Pixel. | La especificación original hablaba de `fbq`. El código usa `DataLayerEvent` de la spec 033. | `app/(standalone)/registrarse/gracias/[type]/page.tsx` |
| El tipo de documento se valida según su nombre (DNI, carnet de extranjería, pasaporte, otro). | Reglas de documento compartidas con `/quiero-vender`. | `spec.md` Change log 2026-11-25, `shared/lib/document-rules.ts` |

## Arquitectura del módulo

Archivos reales del módulo y de las rutas:

- `app/(public)/registrarse/page.tsx`: página del formulario. Lee contenido y ocupaciones en el servidor, exporta metadatos y pinta el JSON-LD.
- `app/(standalone)/registrarse/gracias/[type]/page.tsx`: página de gracias sin cabecera ni pie. Usa `SocialNetworks` como ranura y el evento `DataLayerEvent`.
- `next.config.ts`: redirección `/registrarse/paso/:step` a `/registrarse` (307).
- `app/sitemap.ts`: incluye `/registrarse` con frecuencia mensual y prioridad 0.5.
- `features/register/index.ts`: punto de entrada público del módulo.
- `features/register/client.ts`: `fetchRegisterContent` y `fetchOccupations` (solo servidor, caché de una hora).
- `features/register/actions.ts`: Server Actions `submitRegistration` y `retryRegisterContent`.
- `features/register/schemas.ts` y `features/register/lib/submit-payload.ts`: reglas de Zod y construcción del payload de `POST /users/`.
- `features/register/components/register-section.tsx`: componente de servidor que decide entre formulario y error.
- `features/register/components/register-form.tsx`: formulario cliente con React Hook Form, `IMaskInput` para la fecha y los campos compartidos.
- `features/register/components/register-error.tsx`: alerta con "Reintentar".
- `features/register/components/register-thanks.tsx`: contenido de la página de gracias.
- `features/register/json-ld.ts`: `WebPage` JSON-LD.
- `shared/components/fields/checkbox-box.tsx`, `outlined-field.tsx`, `outlined-select.tsx`, `shared/components/standalone-header.tsx`, `shared/components/thanks-card.tsx`: piezas compartidas.
- `shared/lib/document-rules.ts` y `shared/lib/form-rules.ts`: reglas y mensajes compartidos.
- `features/auction-preferences`: grupo de preferencias de subasta incorporado por la spec 046.

```mermaid
flowchart LR
  P["app/(public)/registrarse/page.tsx"] --> S["RegisterSection"]
  S --> F["RegisterForm"]
  S --> E["RegisterError"]
  F --> SA["submitRegistration (actions.ts)"]
  F --> PREF["AuctionPreferencesField (046)"]
  SA --> CL["client.ts (caché 1 h)"]
  SA --> PAY["lib/submit-payload.ts"]
  SA --> HC["core/http-client"]
  HC --> API["API PLP POST /users/"]
  CL --> API2["API PLP GET /register-page/1/ y /occupations/"]
  T["app/(standalone)/registrarse/gracias/[type]/page.tsx"] --> TH["RegisterThanks"]
  T --> DL["DataLayerEvent user-registration"]
  N["next.config.ts"] -.-> R["/registrarse/paso/:step a /registrarse"]
```

## Flujos principales

### Carga de la página

La página es un Server Component. Pide en paralelo el contenido (`GET /register-page/1/`) y las ocupaciones (`GET /occupations/`). Si alguna de las dos falla, el encabezado se mantiene y el formulario se sustituye por el error con "Reintentar". "Reintentar" llama a `retryRegisterContent`, que invalida las dos etiquetas de caché y refresca la ruta.

```mermaid
sequenceDiagram
  autonumber
  participant V as Visitante
  participant P as Pagina registrarse
  participant C as Cache de datos
  participant API as API PLP
  V->>P: Abre /registrarse
  P->>C: fetchRegisterContent y fetchOccupations
  alt Cache vigente
    C-->>P: Contenido y ocupaciones
  else Cache caducada
    C->>API: GET /register-page/1/ y GET /occupations/
    API-->>C: Contenido y catalogo
    C-->>P: Resultados success o error
  end
  alt Ambos success
    P-->>V: Titulo, subtitulo y formulario
  else Alguno con error
    P-->>V: Titulo y alerta con Reintentar
  end
```

### Envío como persona natural o empresa

El formulario valida en cliente con Zod. Si es válido, `onValid` llama a `submitRegistration`. La Server Action vuelve a leer las ocupaciones, el contenido y el catálogo de preferencias, reconstruye el esquema y, si todo es válido, llama a `POST /users/`. En éxito el cliente navega con `router.push`. En fallo limpia el reCAPTCHA y muestra un toast.

```mermaid
sequenceDiagram
  autonumber
  participant V as Visitante
  participant F as RegisterForm
  participant A as submitRegistration
  participant C as Cache de datos
  participant H as httpClient
  participant API as API PLP
  V->>F: Completa datos y pulsa Registrarse
  F->>F: Validacion Zod en cliente
  F->>A: submitRegistration con los valores
  A->>C: fetchOccupations fetchRegisterContent fetchAuctionPreferences
  C-->>A: Catalogos en cache
  A->>A: createRegisterSchema y buildRegisterPayload
  A->>H: post a /users/ con payload
  H->>API: POST /users/
  alt Respuesta 2xx
    API-->>H: 201
    H-->>A: ok
    A-->>F: ok con personType 1 o 2
    F->>V: router.push a gracias con el tipo
  else Respuesta 400
    API-->>H: campo con mensaje
    H-->>A: error 400
    A-->>F: validation con primer mensaje
    F->>V: Toast con el mensaje y reCAPTCHA reiniciado
  else Otro fallo
    A-->>F: unknown
    F->>V: Toast Error al procesar datos
  end
```

Cuando un envío está en curso, `submitting` (ref) y el estado pendiente impiden un segundo envío.

### Validación en cliente

| Campo | Regla | Mensaje |
| --- | --- | --- |
| Fecha de nacimiento | Requerida, formato real y mayor de 18 años | `(*) Campo requerido.`, `(*) Formato no válido (DD/MM/YYYY).`, `(*) Debes ser mayor de 18 años.` |
| Teléfono | Requerido, 9 dígitos | `(*) Campo requerido.` o `(*) Ingresa un teléfono válido de 9 dígitos.` |
| Ocupación | Requerida. Si es "Otro", la especificación exige el campo de texto | `(*) Campo requerido.` |
| Contraseña | Al menos 6 y como máximo 32 caracteres | `La contraseña debe tener al menos 6 caracteres` |
| Confirmar contraseña | Igual a la contraseña | `Las contraseñas no coinciden.` |
| RUC (empresa) | 11 dígitos | `(*) El RUC debe tener 11 dígitos numéricos.` |
| Número de documento | Según el tipo: DNI 8 dígitos; carnet de extranjería 9 a 12 dígitos; pasaporte 6 a 12 alfanuméricos en mayúsculas; otro 4 a 20 alfanuméricos | Mensaje por tipo (regla de 2026-11-25) |
| reCAPTCHA | Resuelto | `(*) Debes completar el captcha.` |
| Términos | Aceptados | `(*) Debes aceptar los términos y condiciones.` |

Los campos de nombres, apellidos, tipo de documento, correo, seudónimo, razón social y dirección solo se marcan en rojo, sin mensaje, como en producción.

## Modelo de datos y contratos

### Endpoints consumidos

| Método y ruta | Quién lo llama | Uso | Errores |
| --- | --- | --- | --- |
| `GET /register-page/1/` | `fetchRegisterContent` (servidor) | Título, subtítulo, tipos de documento y copy de gracias. Caché 3600 s, etiqueta `register-content`. | Cualquier fallo deja el contenido en `error`. |
| `GET /occupations/` | `fetchOccupations` (servidor) | Lista de ocupaciones en orden del backend. Caché 3600 s, etiqueta `register-occupations`. | Sin opciones válidas, estado `empty`. |
| `POST /users/` | `submitRegistration` (servidor) | Crea la cuenta. Payload de la tabla siguiente. | 2xx éxito; 400 muestra el primer mensaje; otro fallo muestra `Error al procesar datos`. |

Payload de `POST /users/` (ordenado como en Angular):

| Clave | Contenido |
| --- | --- |
| `first_name`, `last_name` | Nombres y apellidos. |
| `document_type` | Identificador numérico del tipo de documento. |
| `document_number` | Número de documento. |
| `email` | Correo en minúsculas. |
| `birth_date` | `YYYY-MM-DD`. |
| `cell_phone` | Nueve dígitos. |
| `occupation` | Identificador numérico. |
| `occupation_other` | Solo si la ocupación es "Otro". |
| `user_alias` | Seudónimo en minúsculas. |
| `password` | Contraseña. |
| `business_name`, `business_number`, `business_address` | Solo en empresa. |
| `auction_preferences` | Lista de identificadores de preferencias (046). |
| `terms_conditions` | `true`. |
| `recaptcha` | Token del reCAPTCHA. |
| `person_type` | `1` persona natural o `2` empresa. |

### Tipos principales

```mermaid
classDiagram
  class RegisterContent {
    +string title
    +string subtitle
    +Option[] documentTypes
    +ThanksCopy thanks
  }
  class ThanksCopy {
    +string title
    +string descriptionHtml
  }
  class Option {
    +number id
    +string name
  }
  class RegisterFormValues {
    +string firstName
    +string birthDate
    +number documentType
    +boolean isBusiness
    +boolean terms
    +string[] recaptcha
  }
  class RegisterPayload {
    +number person_type
    +number document_type
    +string birth_date
    +number[] auction_preferences
  }
  class RegisterSubmitResult {
    +boolean ok
    +string personType
    +string kind
    +string message
  }
  class SectionState {
    +string status
  }
  RegisterContent --> ThanksCopy
  RegisterContent --> Option
  RegisterFormValues ..> RegisterPayload : buildRegisterPayload
  RegisterPayload ..> RegisterSubmitResult : resultado
  RegisterContent ..> SectionState : envuelto en
```

`RegisterSubmitResult` es una unión: éxito con `personType` (`"1"` o `"2"`), fallo de validación con mensaje, o fallo desconocido.

## Estados

### Página

```mermaid
stateDiagram-v2
  [*] --> Cargando
  Cargando --> Formulario: contenido y ocupaciones success
  Cargando --> ErrorCarga: alguno con error o vacio
  ErrorCarga --> Cargando: Reintentar
  Formulario --> Enviando: pulsar Registrarse con datos validos
  Enviando --> Gracias: respuesta 2xx
  Enviando --> Formulario: 400 o fallo y toast
  Gracias --> [*]
```

### Formulario de envío

```mermaid
stateDiagram-v2
  [*] --> Inactivo
  Inactivo --> Validando: pulsar Registrarse
  Validando --> Inactivo: hay errores y se revelan
  Validando --> Pendiente: datos validos
  Pendiente --> Redirigiendo: ok
  Pendiente --> Inactivo: fallo con toast y reCAPTCHA reiniciado
  Redirigiendo --> [*]
```

## Pruebas

- `features/register/__tests__/`: `actions.test.ts`, `schemas.test.ts`, `submit-payload.test.ts`, `register-form.test.tsx`, `register-thanks.test.tsx`, `json-ld.test.ts`.
- `shared/lib/__tests__/document-rules.test.ts` y `form-rules.test.ts`: reglas de documento y mensajes compartidos.
- `app/(public)/registrarse/__tests__/metadata.test.ts`: título, descripción, canónica y Open Graph.
- `app/(standalone)/registrarse/gracias/[type]/__tests__/page.test.tsx`: página de gracias.
- La especificación prevé `e2e/registrarse.spec.ts` con el reCAPTCHA simulado. En el repositorio no existe ese archivo; solo hay E2E para autenticación y perfil requerido (`e2e/auth-login-live.spec.ts`, `e2e/profile-required-live.spec.ts`). Ver la sección de dudas.

## Historial de cambios

- **2026-09-24**: creación de la especificación y del plan. Migración desde `front/register` de Angular.
- **2026-11-25** (propietario): reglas de número de documento por tipo, compartidas con `/quiero-vender`. Las reglas se movieron a `shared/lib/document-rules.ts`. Archivos del registro: `features/register/schemas.ts`, `features/register/constants.ts`, `features/register/actions.ts`, `features/register/components/register-form.tsx`.
- **2026-11-27** (propietario): la página de gracias se rediseña con la tarjeta `ThanksCard`, pasos siguientes, consejo sobre el correo no deseado y acciones "Iniciar sesión" e "Ir al inicio". Se mantiene la ruta.
- **2026-11-27** (propietario): en la página de gracias las redes sociales siguen visibles en móvil.
- **2026-12-01** (spec 046): el formulario incorpora el grupo "Preferencias de subasta" y envía `auction_preferences`.

## Artefactos SpecKit

- [spec.md](/artefactos/013-registrarse/spec)
- [plan.md](/artefactos/013-registrarse/plan)
- [research.md](/artefactos/013-registrarse/research)
- [data-model.md](/artefactos/013-registrarse/data-model)
- [quickstart.md](/artefactos/013-registrarse/quickstart)
- [tasks.md](/artefactos/013-registrarse/tasks)
- [contracts/register-api.md](/artefactos/013-registrarse/contracts/register-api)
- [contracts/register-pages.md](/artefactos/013-registrarse/contracts/register-pages)
- [checklists/requirements.md](/artefactos/013-registrarse/checklists/requirements)
