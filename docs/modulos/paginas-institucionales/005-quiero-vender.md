---
id: 005-quiero-vender
title: 005 · Quiero vender
sidebar_label: 005 · Quiero vender
description: Wizard de tres pasos `/quiero-vender/paso/N` para enviar una solicitud de venta de bienes, con guardado de avance, reCAPTCHA y página de agradecimiento.
---

# 005 · Quiero vender

> **Estado:** Implementado · **Rutas:** `/quiero-vender`, `/quiero-vender/paso/1`, `/quiero-vender/paso/2`, `/quiero-vender/paso/3` y `/quiero-vender/gracias/{tipo}` · **Carpeta de código:** `features/want-to-sell`

## Resumen

"Quiero vender" es el formulario con el que un visitante solicita a Pasa la Posta subastar sus bienes. El visitante elige si vende como persona natural o como persona jurídica, indica qué bienes quiere vender y deja sus datos de contacto. Al final envía una única solicitud al backend.

El flujo se divide en tres rutas públicas, una por paso. La validación de acceso ocurre antes de mostrar la página: `proxy.ts` lee una cookie de avance (`wts_progress`) y redirige si el visitante intenta saltar pasos. Los datos del formulario se guardan en el navegador con Zustand (`wts_draft`), con caducidad de 30 días, para que "Anterior", recargar o volver más tarde no pierdan la información.

La especificación describía un backend simulado mientras se desarrollaba. Ese modo fue retirado: hoy el envío siempre llama al endpoint real `POST /want_to_sell/` desde una Server Action. Ver la sección de historial y de dudas.

## Historias de usuario y requisitos clave

- **US1 (P1) — Enviar una solicitud como persona natural:** el visitante completa los tres pasos sin datos de empresa.
- **US2 (P1) — Enviar una solicitud como persona jurídica:** el paso 3 pide además los datos de la empresa.
- **US3 (P2) — Volver atrás y retomar sin perder datos:** el visitante puede retroceder, recargar o volver después sin perder los datos ya completados, y no puede saltar a un paso sin completar.
- **US4 (P2) — Ver errores de validación y de envío:** los errores aparecen junto a cada campo y los rechazos del backend se muestran al visitante.
- **US5 (P3) — Encontrar la página desde buscadores:** metadatos en el paso 1, y pasos 2, 3 y gracias marcados como no indexables.

Requisitos funcionales clave (condensados de `spec.md`):

| ID | Requisito |
| --- | --- |
| FR-001 | `/quiero-vender` redirige a `/quiero-vender/paso/1`. Los pasos son públicos. |
| FR-002 | Títulos, bienes, tipos de documento, rubros y textos de gracias vienen del backend (`want-to-sell-page`). |
| FR-003 | Indicador de tres pasos en cada paso. |
| FR-004 | Paso 1: exactamente un tipo de persona. |
| FR-005 | Paso 2: al menos un bien marcado y un valor. |
| FR-006 | Paso 3: nombres, apellidos, tipo y número de documento, correo y teléfono. El número de documento sigue la regla de su tipo. |
| FR-007 | El avance se guarda para que no se pierda al retroceder, recargar o volver más tarde. Se borra tras un envío aceptado. |
| FR-008 | Un paso no se muestra si los anteriores no se completaron. |
| FR-009 | Un único envío con los datos de los tres pasos y el token de reCAPTCHA. |
| FR-010 | Indicador de carga y bloqueo de un segundo envío. |
| FR-011 | Tras un envío aceptado, redirección a `/quiero-vender/gracias/{tipo}`. |
| FR-012 y FR-013 | Mensajes de rechazo y errores por campo, con desplazamiento al primer campo inválido. |
| FR-014 | reCAPTCHA v2 en español, reiniciado tras un rechazo. |
| FR-015 | Metadatos en el paso 1; pasos 2, 3 y gracias no indexables. |
| FR-016 | Banner de comunidad de WhatsApp debajo del wizard. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Tres rutas de paso con un `[step]` dinámico. | Cada paso se valida y se renderiza en servidor. | `research.md` R1, `app/(public)/quiero-vender/paso/[step]/page.tsx` |
| Guarda de pasos en `proxy.ts` con la cookie `wts_progress`. | La cookie guarda solo hasta qué paso llegó, no datos personales. | `research.md` R2, `proxy.ts`, `features/want-to-sell/lib/step-guard.ts` |
| Cookie `wts_person` con el tipo de persona elegido. | Permite pre-seleccionar el tipo en el paso 3 y elegir la página de gracias. | `features/want-to-sell/constants.ts` |
| Borrador en Zustand con `persist` y clave `wts_draft`. | Conserva los campos entre pasos y recargas. Caduca a los 30 días. | `research.md` R3, `features/want-to-sell/stores/use-want-to-sell-draft.ts` |
| El reCAPTCHA no se persiste en el borrador. | Es un token de un solo uso. | `use-want-to-sell-draft.ts` (`partialize`) |
| Envío mediante la Server Action `submitWantToSell` contra `POST /want_to_sell/`. | El navegador nunca llama a la API; la Server Action vuelve a validar. | `research.md` R4, `features/want-to-sell/actions.ts` |
| Al aceptar el envío, se borran las cookies de avance y de tipo de persona. | Evita reutilizar un avance ya enviado. | `features/want-to-sell/actions.ts` |
| Formularios con React Hook Form y Zod. | Principio I de la constitución; el mismo esquema valida en cliente y servidor. | `research.md` R5, `features/want-to-sell/schemas.ts` |
| Máscara de moneda con `react-imask`. | Campo de valor en formato de moneda. | `research.md` R6 |
| reCAPTCHA v2 sin dependencias nuevas. | Se carga el componente compartido. | `research.md` R7, `shared/components/recaptcha.tsx` |
| Página de gracias con `ThanksCard` compartido. | Paridad con el diseño aprobado de `/registrarse/gracias`. | Cambio del 2026-11-27, `shared/components/thanks-card.tsx` |
| Los `loading.tsx` se eliminan. | Cambio 043: los formularios se renderizan en servidor y en el primer render del cliente. | `spec.md`, cambio del 2026-11-25 |

## Arquitectura del módulo

Archivos reales:

- `app/(public)/quiero-vender/page.tsx`: redirige a `/quiero-vender/paso/1`.
- `app/(public)/quiero-vender/paso/[step]/page.tsx`: Server Component del paso. Valida `step` con `isStep`, llama a `notFound()` si no es válido y renderiza el paso correspondiente.
- `app/(standalone)/quiero-vender/gracias/[type]/page.tsx`: página de agradecimiento por tipo de persona.
- `proxy.ts`: guarda de pasos. Su `matcher` incluye `/quiero-vender/paso/:step*`.
- `features/want-to-sell/index.ts`: punto de entrada público.
- `features/want-to-sell/client.ts`: `fetchWantToSellContent()` contra `GET /want-to-sell-page/1/`.
- `features/want-to-sell/actions.ts`: `completeStep`, `submitWantToSell` y `retryWantToSellContent`.
- `features/want-to-sell/schemas.ts`: esquemas Zod de activos y contacto.
- `features/want-to-sell/lib/step-guard.ts`: `parseProgress`, `parsePersonTypeHint` y `resolveStepRedirect`.
- `features/want-to-sell/lib/submit-payload.ts`: `buildSubmitPayload` y `toNumber` (solo dígitos para el valor).
- `features/want-to-sell/constants.ts`: nombres de cookies, clave del borrador, TTL, etiquetas de pasos, rutas y textos de gracias.
- `features/want-to-sell/stores/use-want-to-sell-draft.ts`: borrador Zustand con `persist`.
- `features/want-to-sell/components/wizard-stepper.tsx`: indicador de pasos.
- `features/want-to-sell/components/person-type-step.tsx`: paso 1.
- `features/want-to-sell/components/assets-step.tsx` y `fields/asset-checkbox-list.tsx`: paso 2.
- `features/want-to-sell/components/contact-step.tsx`: paso 3, con el formulario de contacto y datos de empresa.
- `features/want-to-sell/components/step-form-layout.tsx`: encabezado, botones y pie compartidos.
- `features/want-to-sell/components/want-to-sell-error.tsx`: estado de error con reintento.
- `shared/components/recaptcha.tsx`: reCAPTCHA v2.
- `shared/components/thanks-card.tsx`: tarjeta de agradecimiento compartida.

```mermaid
flowchart TD
  Redir["app/(public)/quiero-vender/page.tsx"] --> Step1["paso/[step]/page.tsx"]
  Proxy["proxy.ts guarda de pasos"] --> Guard["lib/step-guard.ts"]
  Proxy --> Step1
  Step1 --> Client["client.ts fetchWantToSellContent"]
  Step1 --> Stepper["components/wizard-stepper.tsx"]
  Stepper --> P1["components/person-type-step.tsx"]
  Stepper --> P2["components/assets-step.tsx"]
  Stepper --> P3["components/contact-step.tsx"]
  P1 --> Draft["stores/use-want-to-sell-draft.ts"]
  P2 --> Draft
  P3 --> Draft
  P1 --> Complete["actions.ts completeStep"]
  P2 --> Complete
  P3 --> Submit["actions.ts submitWantToSell"]
  Submit --> Schemas["schemas.ts"]
  Submit --> Payload["lib/submit-payload.ts"]
  Submit --> Http["core/http-client.ts"]
  Http --> Api["API POST /want_to_sell/"]
  P3 --> Recaptcha["shared/components/recaptcha.tsx"]
  Submit --> Thanks["app/(standalone)/quiero-vender/gracias/[type]"]
```

## Flujos principales

### Carga de un paso

```mermaid
sequenceDiagram
  participant V as Visitante
  participant Px as proxy.ts
  participant G as resolveStepRedirect
  participant P as Página del paso
  participant C as fetchWantToSellContent
  V->>Px: GET /quiero-vender/paso/2
  Px->>G: resolveStepRedirect con la cookie wts_progress
  alt Paso anterior sin completar
    G-->>Px: redirige al paso permitido
    Px-->>V: Redirección al paso permitido
  else Paso permitido
    Px->>P: Continúa
    P->>P: isStep valida el número
    P->>C: fetchWantToSellContent()
    C-->>P: SectionState con contenido del backend
    P-->>V: Formulario del paso con datos del borrador
  end
```

### Avanzar de paso

```mermaid
sequenceDiagram
  participant V as Visitante
  participant F as Formulario del paso
  participant D as Borrador Zustand
  participant A as completeStep
  participant Ck as Cookies
  V->>F: Pulsa Siguiente con datos válidos
  F->>D: Guarda campos del paso
  F->>A: completeStep(paso, tipo de persona)
  A->>Ck: wts_progress = máximo entre valor actual y paso
  A->>Ck: wts_person si el paso es 1
  A-->>F: Termina
  F-->>V: Navega al siguiente paso
```

### Envío de la solicitud

```mermaid
sequenceDiagram
  participant V as Visitante
  participant F as ContactStep
  participant R as reCAPTCHA
  participant S as submitWantToSell
  participant C as fetchWantToSellContent
  participant H as httpClient
  participant API as API POST /want_to_sell/
  participant Ck as Cookies
  V->>F: Pulsa Enviar
  F->>R: Obtiene el token
  R-->>F: token
  F->>S: submitWantToSell con datos y token
  S->>S: Valida tipo de persona, bienes y contacto
  S->>C: Lee tipos de documento del CMS
  S->>H: post /want_to_sell/ con el payload
  H->>API: POST /want_to_sell/
  alt Respuesta 2xx
    API-->>H: Creado
    S->>Ck: Borra wts_progress y wts_person
    S-->>F: ok true y personType
    F-->>V: Redirige a /quiero-vender/gracias/{tipo}
  else Respuesta 400 con mensaje de campo
    API-->>H: Error de validación
    S-->>F: kind validation y mensaje
    F->>R: Reinicia el reCAPTCHA
    F-->>V: Muestra el mensaje y conserva los datos
  else Otro error
    S-->>F: kind unknown
    F-->>V: Error al procesar datos
  end
```

## Modelo de datos y contratos

Endpoints (`contracts/want-to-sell-api.md`):

| Método y ruta | Llamado desde | Caché | Uso |
| --- | --- | --- | --- |
| `GET {NEXT_PUBLIC_API_URL}/want-to-sell-page/1/` | Servidor (`client.ts`). | `revalidate: 3600`, etiqueta `want-to-sell-content`. | Títulos, subtítulos, bienes (`interests`), tipos de documento, rubros y textos de gracias. |
| `POST {NEXT_PUBLIC_API_URL}/want_to_sell/` | Server Action `submitWantToSell`. | `no-store`. | Envío de la solicitud. |

Payload del envío (`SubmitPayload`):

- `person_type`: `"1"` para persona natural y `"2"` para persona jurídica.
- `interests`: lista de identificadores de bienes marcados.
- `active_price`: valor en dígitos, sin separadores.
- `name`, `last_name`, `document_type`, `document_number`, `email` (en minúsculas), `cell_phone`.
- `business_name`, `business_number`, `business_address` y `business_area`: solo si `person_type` es `"2"`.
- `recaptcha`, `auction_qty` (siempre `1`) y `terms_conditions` (siempre `true`).

Respuesta del envío (`SubmitResult`):

| Caso | Resultado |
| --- | --- |
| 2xx | `{ ok: true, personType }` |
| 400 con mensaje por campo | `{ ok: false, kind: "validation", message }` |
| Cualquier otro caso | `{ ok: false, kind: "unknown" }`, con el mensaje "Error al procesar datos". |

```mermaid
classDiagram
  class WantToSellContent {
    title string
    subtitle string
    interests Option[]
    documentTypes Option[]
    businessAreas Option[]
    thanks ThanksText[]
  }
  class WantToSellDraft {
    personType string
    assets string[]
    contact ContactFields
    savedAt number
  }
  class SubmitPayload {
    person_type string
    interests number[]
    active_price string
    recaptcha string
    auction_qty number
    terms_conditions boolean
  }
  class SubmitResult {
    ok boolean
    kind string
    message string
    personType string
  }
  WantToSellDraft --> SubmitPayload : buildSubmitPayload
  SubmitPayload --> SubmitResult
```

Cookies:

| Cookie | Contenido | Caducidad |
| --- | --- | --- |
| `wts_progress` | Último paso completado (`0`, `1` o `2`). | `PROGRESS_MAX_AGE_SECONDS` (30 días). |
| `wts_person` | Tipo de persona elegido. | Se borra tras un envío aceptado. Opciones en `WIZARD_COOKIE_OPTIONS`. |

## Estados

Estados del wizard:

```mermaid
stateDiagram-v2
  [*] --> Paso1
  Paso1 --> Paso2: tipo de persona válido
  Paso2 --> Paso1: Anterior
  Paso2 --> Paso3: al menos un bien y valor válido
  Paso3 --> Paso2: Anterior
  Paso3 --> Enviando: Enviar con reCAPTCHA
  Enviando --> Gracias: respuesta 2xx
  Enviando --> Paso3: rechazo o error, con datos conservados
  Gracias --> [*]
```

Estados del envío:

```mermaid
stateDiagram-v2
  [*] --> Inactivo
  Inactivo --> Procesando: clic en Enviar
  Procesando --> Aceptado: ok true
  Procesando --> Rechazado: kind validation
  Procesando --> ErrorGeneral: kind unknown
  Rechazado --> Inactivo: reCAPTCHA reiniciado
  ErrorGeneral --> Inactivo: reintento
  Aceptado --> [*]
```

## Pruebas

En `features/want-to-sell/__tests__/`:

- `actions.test.ts` y `submit-payload.test.ts`: Server Action y payload.
- `schemas.test.ts` y `fields.test.tsx`: validación de campos.
- `step-guard.test.ts`: reglas de acceso por paso.
- `use-want-to-sell-draft.test.ts`: borrador y caducidad.
- `person-type-step.test.tsx`, `asset-checkbox-list.test.tsx`, `contact-step.test.tsx`: pasos.
- `step-buttons.test.tsx`, `step-form-footer.test.tsx`, `step-form-layout.test.tsx`, `wizard-stepper.test.tsx`: componentes del wizard.
- `no-js-render.test.tsx`: render sin JavaScript.

En las rutas: `app/(standalone)/quiero-vender/gracias/[type]/__tests__/page.test.tsx`, y `app/(public)/quiero-vender/paso/[step]/__tests__/metadata.test.ts` y `no-loading.test.ts`.

No se encontró una prueba E2E de este flujo en `e2e/`.

## Historial de cambios

- **2026-09-23:** especificación, plan, investigación, modelo de datos y contrato. La especificación define el backend simulado como modo de desarrollo.
- **2026-11-25 (owner):** el número de documento sigue la regla de cada tipo, compartida con `/registrarse`.
- **2026-11-25 (043):** se eliminan los `loading.tsx`; los formularios se renderizan en servidor.
- **2026-11-27 (owner):** rediseño visual del wizard (título en negrita, etiquetas bajo el indicador de pasos, espacios verticales más compactos) y de la página de gracias, que adopta `ThanksCard`.

## Artefactos SpecKit

- [spec.md](/artefactos/005-quiero-vender/spec)
- [plan.md](/artefactos/005-quiero-vender/plan)
- [research.md](/artefactos/005-quiero-vender/research)
- [data-model.md](/artefactos/005-quiero-vender/data-model)
- [contracts/want-to-sell-api.md](/artefactos/005-quiero-vender/contracts/want-to-sell-api)
- [quickstart.md](/artefactos/005-quiero-vender/quickstart)
- [tasks.md](/artefactos/005-quiero-vender/tasks)
- [checklists/requirements.md](/artefactos/005-quiero-vender/checklists/requirements)

## Dudas abiertas

- La especificación (Clarificaciones y `contracts/want-to-sell-api.md`) describe un backend simulado con `WANT_TO_SELL_SUBMIT_MODE`. El código no tiene esa variable; el envío es siempre real. Según `specs/README.md`, la aplicación no tiene modo mock.
- La especificación pide esqueletos de carga. Se eliminaron con el cambio 043, pero `features/want-to-sell/components/want-to-sell-skeleton.tsx` sigue en el repositorio. Confirmar si aún se usa.
- No hay E2E de "Quiero vender" en `e2e/`. Los E2E existentes de `e2e/` están escritos contra datos mock, según `specs/README.md`.
- El contrato marca el envío como dependiente de `WANT_TO_SELL_SUBMIT_MODE=live`. Si la variable ya no existe, el envío real queda como único camino; confirmar que no hace falta una variable de entorno nueva.
