---
id: 006-contacto
title: 006 · Contacto
sidebar_label: 006 · Contacto
description: Página `/contacto` con formulario de contacto validado, reCAPTCHA, envío mediante Server Action a `POST /contacts/` y página de gracias independiente.
---

# 006 · Contacto

> **Estado:** Implementado · **Rutas:** `/contacto` y `/contacto/gracias` · **Carpeta de código:** `features/contact` (rutas en `app/(public)/contacto/page.tsx` y `app/(standalone)/contacto/gracias/page.tsx`)

## Resumen

La página "Contacto" permite al visitante enviar un mensaje al equipo de Pasa la Posta cuando tiene dudas sobre los procesos de subasta. El formulario pide nombres, apellidos, tipo y número de documento, correo, teléfono y mensaje, y se protege con reCAPTCHA v2.

El título, el subtítulo, la imagen y el texto de agradecimiento vienen del recurso `contact-page` del backend. Se obtienen en servidor, de modo que el navegador nunca llama a la API directamente. El envío también ocurre en servidor, mediante la Server Action `submitContact`, que vuelve a validar los datos antes de llamar a `POST /contacts/`.

La página de gracias (`/contacto/gracias`) es independiente: no muestra el header, el footer ni el widget de WhatsApp, igual que en "Quiero vender".

## Historias de usuario y requisitos clave

- **US1 (P1) — Enviar un mensaje de contacto:** el visitante completa el formulario, resuelve el reCAPTCHA y envía una única solicitud.
- **US2 (P2) — Ver errores de validación y de envío:** los errores aparecen junto a cada campo; los rechazos del backend se muestran en una alerta.
- **US3 (P2) — Ver el contenido de la página y sus estados:** título, subtítulo, imagen y estados de carga, error o vacío.
- **US4 (P3) — Encontrar la página desde buscadores:** metadatos propios y entrada en el sitemap.

Requisitos funcionales clave (condensados de `spec.md`):

| ID | Requisito |
| --- | --- |
| FR-001 y FR-002 | Ruta pública; contenido del recurso `contact-page` obtenido en servidor. |
| FR-003 | Título y subtítulo con formato limpio; imagen a la derecha del formulario en escritorio y arriba en mobile. |
| FR-004 | Campos en orden fijo: Nombres, Apellidos completos, Tipo de documento, Número de documento, Correo electrónico, Teléfono, Mensaje y reCAPTCHA. |
| FR-005 | Todos los campos y el reCAPTCHA son obligatorios. |
| FR-006 y FR-007 | Límites de longitud y contador del mensaje (500). El correo se convierte a minúsculas. |
| FR-008 | reCAPTCHA v2 en español; sin resolverlo no se puede enviar. |
| FR-009 | Con errores no se envía nada; se muestran todos los errores y se enfoca el primer campo inválido. |
| FR-010 y FR-011 | Una única solicitud; capa "Procesando..." que impide un segundo envío. |
| FR-012 a FR-014 | Redirección a `/contacto/gracias`, alerta ante rechazos y página de gracias independiente. |
| FR-015 y FR-016 | Estados de carga, error y banner de comunidad de WhatsApp debajo de la sección. |
| FR-017 | Metadatos propios y canónica de la ruta. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Contenido en servidor con `revalidate: 3600` y etiqueta `contact-content`. | Mismo patrón que las páginas institucionales anteriores. | `research.md` R3, `features/contact/constants.ts` |
| Reintento con `retryContactContent()` que invalida la etiqueta. | Mismo motivo que `003` a `005`: la caché guardaría el error. | `research.md` R4, `features/contact/actions.ts` |
| Formulario con React Hook Form y Zod. | Principio I; validación en cliente y en servidor. | `research.md` R5, `features/contact/schemas.ts` |
| Tipo de documento con opciones fijas. | El backend no envía la lista en el contenido de la página. | `research.md` R6 |
| Envío mediante la Server Action `submitContact`, que vuelve a validar. | Una Server Action es un endpoint POST público; el servidor no confía en el cliente. | `research.md` R7, `features/contact/actions.ts` |
| Errores del envío: 400 muestra el primer mensaje de campo; 401 muestra el mensaje del backend; el resto usa "Error al procesar datos". | Reproduce el comportamiento de Angular. | `research.md` R8, `features/contact/actions.ts` (`toFailure`) |
| Página de gracias fuera del layout público. | Igual que la de "Quiero vender": una página sin cromo del sitio. | `research.md` R9, `app/(standalone)/contacto/gracias/page.tsx` |
| Capa "Procesando..." sobre el formulario durante el envío. | Impide dobles envíos (SC-004). | `research.md` R10 |
| Se eliminó `loading.tsx`. | Cambio 043: el texto y el formulario llegan en el HTML inicial. | `spec.md`, cambio del 2026-11-25 |

## Arquitectura del módulo

Archivos reales:

- `app/(public)/contacto/page.tsx`: Server Component. Define `metadata`, llama a `fetchContactContent()` y compone la sección de contacto, el estado de error y el banner de comunidad.
- `app/(standalone)/contacto/gracias/page.tsx`: página de gracias. Sin header, footer ni WhatsApp.
- `features/contact/index.ts`: punto de entrada público.
- `features/contact/client.ts`: `fetchContactContent()` contra `GET /contact-page/1/`.
- `features/contact/actions.ts`: Server Actions `submitContact` y `retryContactContent`.
- `features/contact/schemas.ts`: esquema Zod del formulario (`contactFormSchema`).
- `features/contact/lib/submit-payload.ts`: `buildContactPayload`.
- `features/contact/constants.ts`: `CONTACT_CONTENT_TAG`, `REVALIDATE_SECONDS`, rutas y límites de longitud.
- `features/contact/types.ts`: `ContactContent`, `ContactFormValues` y tipos de respuesta.
- `features/contact/components/contact-section.tsx`: sección que contiene el formulario y la imagen.
- `features/contact/components/contact-form.tsx`: formulario.
- `features/contact/components/contact-error.tsx`: estado de error con reintento.
- `features/contact/components/contact-layout.ts`: piezas de maquetación.
- `shared/components/recaptcha.tsx`: reCAPTCHA v2 compartido.
- `shared/components/banner-cta.tsx`: banner de comunidad.

```mermaid
flowchart TD
  Page["app/(public)/contacto/page.tsx"]
  Section["components/contact-section.tsx"]
  Form["components/contact-form.tsx"]
  Schema["schemas.ts contactFormSchema"]
  Payload["lib/submit-payload.ts"]
  Submit["actions.ts submitContact"]
  Client["client.ts fetchContactContent"]
  Error["components/contact-error.tsx"]
  Retry["actions.ts retryContactContent"]
  Recap["shared/components/recaptcha.tsx"]
  Cta["shared/components/banner-cta.tsx"]
  Thanks["app/(standalone)/contacto/gracias/page.tsx"]
  Http["core/http-client.ts"]
  Api["API POST /contacts/"]

  Page --> Client
  Page --> Section
  Page --> Error
  Page --> Cta
  Section --> Form
  Form --> Schema
  Form --> Recap
  Form --> Submit
  Submit --> Schema
  Submit --> Payload
  Submit --> Http
  Http --> Api
  Submit --> Thanks
  Error --> Retry
```

## Flujos principales

### Carga de la página

```mermaid
sequenceDiagram
  participant V as Visitante
  participant P as ContactoPage servidor
  participant F as fetchContactContent
  participant H as httpClient
  participant API as API externa
  V->>P: GET /contacto
  P->>F: fetchContactContent()
  F->>H: get /contact-page/1/ con revalidate 3600
  H->>API: GET /contact-page/1/
  API-->>H: title, sub_title, image, thanks_title, thanks_description
  H-->>F: Respuesta
  F-->>P: SectionState de ContactContent
  P-->>V: HTML con formulario, imagen y banner de comunidad
```

### Envío con validación

```mermaid
sequenceDiagram
  participant V as Visitante
  participant F as ContactForm
  participant Z as contactFormSchema
  participant R as reCAPTCHA
  participant S as submitContact
  participant API as API POST /contacts/
  participant Rt as Router
  V->>F: Pulsa Enviar datos
  F->>Z: Valida todos los campos
  alt Hay errores
    Z-->>F: Errores por campo
    F-->>V: Muestra errores y enfoca el primer campo
  else Datos válidos
    F->>R: Espera el token
    R-->>F: token
    F->>F: Muestra la capa Procesando
    F->>S: submitContact con datos y token
    S->>Z: Revalida en servidor
    S->>API: POST /contacts/ con el payload
    alt Respuesta 2xx
      API-->>S: Creado
      S-->>F: ok true
      F->>Rt: Navega a /contacto/gracias
    else Respuesta 400 o 401
      API-->>S: Error con mensaje
      S-->>F: kind validation o unauthorized
      F->>R: Reinicia el reCAPTCHA
      F-->>V: Muestra la alerta y conserva los datos
    else Otro error
      S-->>F: kind unknown
      F-->>V: Error al procesar datos
    end
  end
```

## Modelo de datos y contratos

Endpoints (`contracts/contact-api.md`):

| Método y ruta | Llamado desde | Caché | Uso |
| --- | --- | --- | --- |
| `GET {NEXT_PUBLIC_API_URL}/contact-page/1/` | Servidor (`client.ts`). | `revalidate: 3600`, etiqueta `contact-content`. | Título, subtítulo, imagen y textos de gracias. |
| `POST {NEXT_PUBLIC_API_URL}/contacts/` | Server Action `submitContact`. | `no-store`. | Envío del mensaje. |

Campos del contenido (`RawContactContent`): `title` y `sub_title` se muestran como HTML limpio, `image` es una URL absoluta, y `thanks_title` y `thanks_description` alimentan la página de gracias. `page_title` y `register` se ignoran.

Campos del envío (`ContactPayload`), según los metadatos reales del endpoint:

| Campo | Tipo | Obligatorio | Longitud máxima |
| --- | --- | --- | --- |
| `name` | texto | sí | 150 |
| `last_name` | texto | sí | 150 |
| `document_type` | campo fijo | sí | n/a |
| `document_number` | texto | sí | 20 |
| `email` | texto | sí | 150 |
| `phone` | texto | sí | 150 |
| `message` | texto | sí | 500 |
| recaptcha | token | sí | n/a |

Errores del envío (`ContactSubmitResult`):

| Caso | `kind` | Mensaje |
| --- | --- | --- |
| 2xx | `ok: true` | Redirección a gracias. |
| 400 con mensaje de campo | `validation` | Primer mensaje del primer campo. |
| 401 con `message` | `unauthorized` | Mensaje del backend. |
| Otro caso o red | `unknown` | "Error al procesar datos". |

```mermaid
classDiagram
  class ContactContent {
    title string
    subtitle string
    image string
    thanksTitle string
    thanksDescription string
  }
  class ContactFormValues {
    name string
    lastName string
    documentType string
    documentNumber string
    email string
    phone string
    message string
    recaptcha string
  }
  class ContactPayload {
    name string
    last_name string
    document_type string
    document_number string
    email string
    phone string
    message string
    recaptcha string
  }
  class ContactSubmitResult {
    ok boolean
    kind string
    message string
  }
  ContactFormValues --> ContactPayload : buildContactPayload
  ContactPayload --> ContactSubmitResult
```

## Estados

Estado de la página (respuesta de `fetchContactContent`):

```mermaid
stateDiagram-v2
  [*] --> Renderizando
  Renderizando --> Formulario: success
  Renderizando --> Vacio: empty
  Renderizando --> Error: error
  Error --> Renderizando: reintento con updateTag
  Formulario --> [*]
  Vacio --> [*]
```

Estado del envío:

```mermaid
stateDiagram-v2
  [*] --> Editando
  Editando --> Validando: clic en Enviar datos
  Validando --> Editando: errores de campo
  Validando --> Procesando: datos válidos y reCAPTCHA resuelto
  Procesando --> Gracias: ok true
  Procesando --> Rechazado: validation o unauthorized
  Procesando --> ErrorGeneral: unknown
  Rechazado --> Editando: reCAPTCHA reiniciado, datos conservados
  ErrorGeneral --> Editando
  Gracias --> [*]
```

## Pruebas

- `features/contact/__tests__/schemas.test.ts`: validación de campos y límites.
- `features/contact/__tests__/submit-payload.test.ts`: construcción del payload.
- `app/(public)/contacto/__tests__/metadata.test.ts` y `no-loading.test.ts`: metadatos y ausencia de `loading.tsx`.
- `app/(standalone)/contacto/gracias/__tests__/metadata.test.ts` y `page.test.tsx`: página de gracias.

No se encontraron, en `features/contact/__tests__/`, pruebas de componentes ni de la Server Action `submitContact`. Tampoco se encontró una prueba E2E específica de `/contacto` en `e2e/`.

## Historial de cambios

- **2026-09-23:** especificación, plan, investigación, modelo de datos y contrato. Se verificó la respuesta real de `contact-page/1` y los metadatos de `POST /contacts/` con `OPTIONS`. El endpoint de envío nunca se llamó durante el relevamiento.
- **2026-11-25 (043):** se elimina `loading.tsx`; el encabezado, el texto y el formulario llegan en el HTML inicial.

## Artefactos SpecKit

- [spec.md](/artefactos/006-contacto/spec)
- [plan.md](/artefactos/006-contacto/plan)
- [research.md](/artefactos/006-contacto/research)
- [data-model.md](/artefactos/006-contacto/data-model)
- [contracts/contact-api.md](/artefactos/006-contacto/contracts/contact-api)
- [quickstart.md](/artefactos/006-contacto/quickstart)
- [tasks.md](/artefactos/006-contacto/tasks)
- [checklists/requirements.md](/artefactos/006-contacto/checklists/requirements)

## Dudas abiertas

- La especificación (FR-010) y el contrato describen un backend simulado fuera de producción controlado por `CONTACT_SUBMIT_MODE`. El código no tiene esa variable y el envío es siempre real. Según `specs/README.md`, la aplicación no tiene modo mock. Si se prueba en QA, cada envío crea un mensaje real.
- El contrato indica que `POST /contacts/` nunca se llamó durante el relevamiento. El campo `message` y la forma exacta del payload deben confirmarse contra QA antes de dar el envío por validado.
- La especificación pide esqueletos (FR-015). El cambio 043 los retira. Esta página sigue el estado actual.
- Faltan pruebas de componentes y de la Server Action `submitContact` en `features/contact/__tests__/`.
