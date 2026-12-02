---
id: 011-libro-de-reclamaciones
title: 011 · Libro de reclamaciones
sidebar_label: 011 · Libro de reclamaciones
description: Formulario público del libro de reclamaciones virtual, con opciones desde el backend, validación, envío mediante Server Action y página de agradecimiento independiente.
---

# 011 · Libro de reclamaciones

> **Estado:** Implementado · **Rutas:** `/libro-de-reclamaciones` y `/libro-de-reclamaciones/gracias` · **Carpeta de código:** `features/complaints-book`

## Resumen

El **libro de reclamaciones virtual** es un formulario público de una sola etapa. Un cliente, sin iniciar sesión, registra un **reclamo** (insatisfacción con el servicio) o una **queja** sobre Pasa La Posta. Después del envío aceptado, ve una página de agradecimiento independiente.

Es una migración del módulo Angular `front/complaints-book` con paridad frente a producción (`https://www.pasalaposta.com/libro-de-reclamaciones`). Tiene dos rutas: la página con el formulario y `/libro-de-reclamaciones/gracias`, que es una página autónoma sin encabezado, pie de página ni widget de WhatsApp.

Hay dos diferencias importantes con la especificación original. Primero, las opciones "Tipo de reclamo" llegan del backend, con un estado de error y reintento propio. Segundo, en el código actual no existe un modo de simulación (`COMPLAINTS_BOOK_SUBMIT_MODE` ni datos de prueba): el envío siempre llama a la API real desde el servidor.

## Historias de usuario y requisitos clave

- **US1 (P1) — Presentar un reclamo o una queja:** el visitante lee el texto del libro, completa los 14 campos y el reCAPTCHA, envía el formulario y llega a `/libro-de-reclamaciones/gracias`.
- **US2 (P2) — Ver errores de validación y de envío:** los campos vacíos o con formato incorrecto muestran su mensaje y el foco va al primer campo inválido. Un rechazo del backend muestra su primer mensaje; cualquier otro fallo muestra "Error al procesar datos".
- **US3 (P2) — Tipos de reclamo no disponibles:** si las opciones fallan o llegan vacías, la página mantiene el título y el texto, y reemplaza el formulario por un mensaje con botón "Reintentar".
- **US4 (P3) — Encontrar la página desde buscadores:** metadatos propios, datos estructurados `ContactPage` y entrada en el sitemap. La página de agradecimiento no se indexa y no aparece en el sitemap.

Requisitos funcionales principales (condensados de `spec.md`):

| Requisito | Resumen |
| --- | --- |
| FR-001 / FR-002 | Ruta pública. Título "Libro de reclamaciones Virtual" y dos párrafos de introducción. El correo aparece como texto. |
| FR-003 | 14 campos en orden fijo, sin placeholders, más reCAPTCHA, nota y botón "Enviar solicitud". |
| FR-004 / FR-005 | "Tipo de reclamo" viene del backend. "Tipo de documento" tiene DNI, Pasaporte, Carnet de extranjería y Otros. |
| FR-006 / FR-007 | Campos obligatorios, excepto RUC y Razón social. Formatos y límites de longitud. |
| FR-009 | Un intento inválido no envía nada, muestra los errores y enfoca el primer campo inválido. |
| FR-010 / FR-011 | Un único envío con los 14 valores y el token del reCAPTCHA. Botón deshabilitado mientras se envía. |
| FR-012 / FR-013 | Éxito: redirección a `/gracias`. Rechazo: alerta, reinicio del reCAPTCHA y datos conservados. |
| FR-014 | Opciones no disponibles: título, texto y mensaje con reintento. |
| FR-015 | `/gracias` autónoma, sin sesión y sin envío previo. |
| FR-017 | Metadatos propios y JSON-LD `ContactPage`. La página de agradecimiento tiene `robots` con `index: false`. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Las opciones de "Tipo de reclamo" se obtienen en el servidor con revalidación de 3600 segundos y la etiqueta `complaints-book-options`. | Producción las pide al backend. El navegador no llama a la API. | `spec.md` (Clarifications), `features/complaints-book/client.ts`, `constants.ts` |
| Si las opciones fallan o están vacías, se muestra un error con reintento en lugar de un formulario que nunca se podría enviar. | Mejora sobre producción, que deja un select vacío. | `spec.md` (US3), `features/complaints-book/components/complaints-book-section.tsx` |
| El envío se hace con una Server Action (`submitComplaint`) que vuelve a validar con el esquema de Zod. | Una Server Action es un punto de entrada público, por lo que la validación no puede confiar en el cliente. | `features/complaints-book/actions.ts`, `schemas.ts` |
| El cuerpo del `POST /complaint-book/` usa las mismas claves que Angular. | Compatibilidad con el backend actual. | `features/complaints-book/lib/submit-payload.ts` |
| Los errores de envío se muestran con `toast.error` (Sonner). | El proyecto usa su sistema de notificaciones en lugar de una alerta de Angular. | `spec.md` (Clarifications), `features/complaints-book/components/complaints-book-form.tsx` |
| Tras un fallo, el reCAPTCHA se reinicia y el valor se borra. | Evita que el siguiente intento falle con "Campo requerido". | `spec.md` (Clarifications), `complaints-book-form.tsx` |
| La página de agradecimiento no tiene guardia. | Producción permite abrirla directamente. | Research R10, `app/(standalone)/libro-de-reclamaciones/gracias/page.tsx` |
| El JSON-LD es `ContactPage` con la URL real. | Producción declara una URL incorrecta (`/libro-reclamaciones`). | `features/complaints-book/json-ld.ts` |

## Arquitectura del módulo

Página con formulario:

- `app/(public)/libro-de-reclamaciones/page.tsx`: página ISR. Obtiene las opciones, emite el JSON-LD, renderiza la sección y el banner de comunidad.
- `app/(public)/libro-de-reclamaciones/__tests__/metadata.test.ts`: prueba de los metadatos.

Página de agradecimiento:

- `app/(standalone)/libro-de-reclamaciones/gracias/page.tsx`: página autónoma con `SocialNetworks` y metadatos con `robots` en `index: false`.
- `app/(standalone)/libro-de-reclamaciones/gracias/__tests__/`: pruebas de la página y de los metadatos.

Feature `features/complaints-book`:

- `index.ts`: API pública (`fetchComplaintOptions`, `ComplaintsBookSection`, `ComplaintsBookThanks`, `buildComplaintsBookJsonLd`, `COMPLAINT_OPTIONS_TAG`).
- `client.ts`: `fetchComplaintOptions`. Mapea `GET /complaint-book/option/` a `Option[]`.
- `actions.ts`: `submitComplaint` (valida y envía) y `retryComplaintOptions` (`updateTag`).
- `schemas.ts`: esquema Zod del formulario y valores por defecto.
- `constants.ts`: textos fijos, etiquetas de los campos, límites de longitud y rutas.
- `types.ts`: `ComplaintSubmitInput` y `ComplaintSubmitResult`.
- `lib/submit-payload.ts`: `buildComplaintPayload`, que convierte los valores validados en el cuerpo del POST.
- `features/complaints-book/components/complaints-book-section.tsx`: Server Component. Muestra el formulario si hay opciones y el error en otro caso.
- `features/complaints-book/components/complaints-book-form.tsx`: Client Component con React Hook Form, envío y mensajes.
- `features/complaints-book/components/complaints-book-error.tsx`: mensaje de error con botón de reintento.
- `features/complaints-book/components/complaints-book-thanks.tsx`: contenido de la página de agradecimiento.
- `features/complaints-book/components/complaints-book-layout.ts`: clases de diseño compartidas por las filas del formulario.
- `json-ld.ts`: `ContactPage`.

Piezas compartidas:

- `shared/components/recaptcha.tsx`: reCAPTCHA v2 con la clave del sitio.
- `shared/components/fields/recaptcha-error.tsx`: mensaje de error del reCAPTCHA.
- `shared/lib/focus-first-invalid.ts`: enfoque del primer campo inválido.
- `shared/lib/submit-errors.ts`: `firstErrorMessage`, que toma el primer mensaje de un 400.
- `shared/lib/form-rules.ts`: mensajes de validación comunes.
- `shared/lib/document-types.ts`: opciones de "Tipo de documento".
- `shared/components/banner-cta.tsx`: banner de comunidad de WhatsApp.
- `features/layout` (`SocialNetworks`): iconos de redes sociales de la página de agradecimiento.

```mermaid
flowchart LR
  N["Navegador"] -->|GET /libro-de-reclamaciones| P["app/(public)/libro-de-reclamaciones/page.tsx"]
  P --> C["features/complaints-book/client.ts"]
  C --> H["core/http-client.ts"]
  H --> AO["API complaint-book option"]
  P --> S["features/complaints-book/components/complaints-book-section.tsx"]
  S --> F["features/complaints-book/components/complaints-book-form.tsx cliente"]
  S --> E["features/complaints-book/components/complaints-book-error.tsx"]
  F --> SC["features/complaints-book/schemas.ts"]
  F --> RC["shared/components/recaptcha.tsx"]
  F --> A["features/complaints-book/actions.ts submitComplaint"]
  A --> SC
  A --> PL["features/complaints-book/lib/submit-payload.ts"]
  A --> HP["core/http-client.ts"]
  HP --> AP["API complaint-book POST"]
  F -->|router.push| G["app/(standalone)/libro-de-reclamaciones/gracias/page.tsx"]
```

## Flujos principales

### Carga del formulario

Las opciones se obtienen en el servidor y la página se prerenderiza. El formulario se monta solo si hay opciones válidas.

```mermaid
sequenceDiagram
  participant B as Navegador
  participant P as page.tsx
  participant C as client.ts
  participant API as API complaint-book option
  B->>P: GET /libro-de-reclamaciones
  P->>C: fetchComplaintOptions
  C->>API: GET /complaint-book/option/
  API-->>C: lista de opciones
  C-->>P: success con opciones
  P-->>B: formulario con Reclamo y Queja
```

### Envío aceptado

El formulario valida en el cliente. Después, la Server Action vuelve a validar y envía el POST a la API.

```mermaid
sequenceDiagram
  participant U as Visitante
  participant F as ComplaintsBookForm
  participant A as submitComplaint
  participant API as API complaint-book POST
  participant R as Router
  U->>F: pulsa Enviar solicitud
  F->>F: valida con el esquema y el reCAPTCHA
  F->>A: envia los valores validados
  A->>A: vuelve a validar en el servidor
  A->>API: POST /complaint-book/ con 14 campos y recaptcha
  API-->>A: 201
  A-->>F: ok
  F->>R: router.push /libro-de-reclamaciones/gracias
```

### Rechazo del backend

Un 400 muestra el primer mensaje del backend. Cualquier otro fallo muestra "Error al procesar datos". En ambos casos el reCAPTCHA se reinicia y los datos se conservan.

```mermaid
sequenceDiagram
  participant U as Visitante
  participant F as ComplaintsBookForm
  participant A as submitComplaint
  participant API as API complaint-book POST
  U->>F: pulsa Enviar solicitud
  F->>A: envia los valores
  A->>API: POST /complaint-book/
  API-->>A: 400 con mensajes por campo
  A-->>F: validation con primer mensaje
  F->>F: reinicia reCAPTCHA y borra el token
  F-->>U: toast con el mensaje y datos conservados
```

### Opciones no disponibles y reintento

```mermaid
sequenceDiagram
  participant U as Visitante
  participant S as ComplaintsBookSection
  participant E as ComplaintsBookError
  participant A as retryComplaintOptions
  participant P as page.tsx
  S->>E: estado error o vacio
  E-->>U: mensaje y boton Reintentar
  U->>A: pulsa Reintentar
  A->>A: updateTag complaints-book-options
  A->>P: router.refresh
  P->>P: nueva llamada al servidor
  P-->>U: formulario o nuevo error
```

## Estados

El formulario tiene tres estados de interfaz principales. El botón cambia de texto y se deshabilita mientras se envía.

```mermaid
stateDiagram-v2
  [*] --> Editando
  Editando --> Invalido: pulsa Enviar con errores
  Invalido --> Editando: corrige los campos
  Editando --> Enviando: pulsa Enviar valido
  Enviando --> Aceptado: respuesta 201
  Enviando --> Rechazado: 400 o fallo
  Rechazado --> Editando: reCAPTCHA reiniciado y datos conservados
  Aceptado --> [*]: redirige a gracias
```

Estados de las opciones (`SectionState`):

```mermaid
stateDiagram-v2
  [*] --> Opciones
  Opciones --> Formulario: success con opciones
  Opciones --> ErrorOpciones: error o lista vacia
  ErrorOpciones --> Opciones: Reintentar con updateTag
```

## Modelo de datos y contratos

Endpoints (`contracts/complaints-book-api.md`):

| Método y ruta | Quién llama | Uso |
| --- | --- | --- |
| `GET /complaint-book/option/` | Servidor (`fetchComplaintOptions`) | Opciones de "Tipo de reclamo", cada una con `id` entero positivo y `name`. |
| `POST /complaint-book/` | Servidor (`submitComplaint`) | Envío del reclamo o la queja. Respuesta `201` si se acepta. |

Cuerpo del POST (`ComplaintPayload`): `code`, `name`, `last_name`, `document_type`, `document_number`, `business_name`, `business_number`, `email`, `phone`, `department`, `province`, `district`, `complaint_book_option`, `detail` y `recaptcha`.

Reglas de validación del esquema:

| Campo | Regla |
| --- | --- |
| Obligatorios | Todos, salvo RUC y Razón social. Se recortan espacios antes de validar. |
| Número de documento | Solo números, con las formas que acepta Angular. Hasta 20 caracteres. |
| Teléfono | Solo dígitos. Hasta 20 caracteres. |
| RUC | Opcional. Solo dígitos. Hasta 11 caracteres. |
| Correo | Formato de correo de Angular. Hasta 150 caracteres. |
| Comentario | Hasta 2000 caracteres, en un área de 5 líneas. |
| Textos cortos | Hasta 150 caracteres. |

Los mensajes son los de producción, incluidas las variantes sin punto: "(*) Campo requerido.", "(*) Campo requerido", "(*) Solo números" y "(*) No es un correo válido".

Metadatos:

| Elemento | Valor |
| --- | --- |
| `<title>` de la página | Libro de reclamaciones \| Pasa La Posta |
| Canónica | `${SITE_URL}/libro-de-reclamaciones` |
| JSON-LD | `ContactPage` con nombre "Libro de Reclamaciones" y URL real |
| `<title>` de `/gracias` | Libro de reclamaciones \| Pasa La Posta, con `robots` en `index: false` |

## Pruebas

- `features/complaints-book/__tests__/`:
  - `schemas.test.ts`: reglas del esquema.
  - `submit-payload.test.ts`: forma del cuerpo del POST.
  - `json-ld.test.ts`: `ContactPage`.
  - `complaints-book-thanks.test.tsx`: página de agradecimiento.
- `app/(public)/libro-de-reclamaciones/__tests__/metadata.test.ts`: metadatos.
- `app/(standalone)/libro-de-reclamaciones/gracias/__tests__/`: `page.test.tsx` y `metadata.test.ts`.

No hay un archivo de extremo a extremo (`e2e/`) específico para este módulo. No se encontró un archivo de pruebas para `actions.ts` ni para `complaints-book-form.tsx` dentro de `features/complaints-book/__tests__/`.

## Historial de cambios

No hay entradas de cambio fechadas en `spec.md`. La especificación es de 2026-09-24.

## Artefactos SpecKit

- [spec.md](/artefactos/011-libro-de-reclamaciones/spec)
- [plan.md](/artefactos/011-libro-de-reclamaciones/plan)
- [research.md](/artefactos/011-libro-de-reclamaciones/research)
- [data-model.md](/artefactos/011-libro-de-reclamaciones/data-model)
- [contracts/complaints-book-pages.md](/artefactos/011-libro-de-reclamaciones/contracts/complaints-book-pages)
- [contracts/complaints-book-api.md](/artefactos/011-libro-de-reclamaciones/contracts/complaints-book-api)
- [quickstart.md](/artefactos/011-libro-de-reclamaciones/quickstart)
- [tasks.md](/artefactos/011-libro-de-reclamaciones/tasks)
- [checklists/requirements.md](/artefactos/011-libro-de-reclamaciones/checklists/requirements)
