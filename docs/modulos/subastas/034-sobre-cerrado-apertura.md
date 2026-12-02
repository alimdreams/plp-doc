---
id: 034-sobre-cerrado-apertura
title: 034 · Sobre cerrado (apertura del sobre)
sidebar_label: 034 · Sobre cerrado
description: Página pública `/sobre-cerrado` que abre las ofertas recibidas de una subasta de sobre cerrado mediante un enlace con token, correo y PIN.
---

# 034 · Sobre cerrado (apertura del sobre)

> **Estado:** Implementado · verificación en vivo pendiente · **Rutas:** `/sobre-cerrado`, `/sobre-cerrado/*` · **Carpeta de código:** `features/sealed-envelope`

## Resumen

En las subastas de sobre cerrado (módulo 016) cada postor envía una única oferta oculta. La persona que tiene derecho a revisar esas ofertas recibe un enlace `/sobre-cerrado?token=…`. Al abrirlo introduce un correo electrónico y un PIN, resuelve el reCAPTCHA y consulta todas las ofertas del lote: quién ofertó, cuánto y cuándo.

Antes de este módulo el sitio no tenía esa pantalla: el módulo 016 la dejó fuera y el enlace habría terminado en un 404 tras el corte a la nueva plataforma. El módulo 034 porta la página del sitio Angular con paridad de comportamiento. Solo se apartan del original los defectos heredados que el spec corrige (DV1 a DV6).

La página es pública, no exige sesión y no muestra datos de la cuenta del visitante. El acceso depende únicamente de la posesión del enlace, del correo y del PIN. La generación de enlaces y PIN corresponde al backend y queda fuera de este módulo.

## Historias de usuario y requisitos clave

- **US1 (P1) · Abrir las ofertas con el enlace:** el titular del enlace envía correo y PIN, y ve el nombre del lote, su precio base, sus fotos y la lista de ofertas recibidas.
- **US2 (P1) · Datos incorrectos o petición fallida:** un error de validación muestra el mensaje del backend en un aviso emergente. Otros fallos muestran "Error al procesar datos". En ambos casos se conservan los valores escritos y el reCAPTCHA se reinicia.
- **US3 (P2) · Sin token o enlace roto:** `/sobre-cerrado` sin token (o con token vacío) redirige a `/`. `/sobre-cerrado/algo?token=ABC` redirige a `/sobre-cerrado?token=ABC`.
- **US4 (P3) · Aspecto de Angular:** maquetación y tamaños iguales a los del sitio original en 1440, 1024, 768 y 375 píxeles.

Requisitos clave (condensados de `spec.md`):

| Requisito | Descripción |
| --- | --- |
| FR-001 / FR-002 | Página standalone (sin cabecera, pie ni botón de WhatsApp del sitio). Sin token, redirección a `/`. |
| FR-003 / FR-004 | No exige ni comprueba sesión. No se indexa y no figura en el sitemap (DV5). |
| FR-006 / FR-007 | Correo obligatorio con el patrón de Angular, PIN obligatorio y reCAPTCHA resuelto. El botón queda deshabilitado mientras el formulario no es válido o hay una petición en curso. |
| FR-008 | Cada envío genera exactamente una petición con token, correo, PIN y respuesta del reCAPTCHA, tal como se escribieron. |
| FR-009 | Tras una pausa de 1 segundo, el formulario se sustituye por el resultado. |
| FR-010 | Importes con formato `{moneda} {importe}` (agrupación es-PE, hasta 3 decimales). Fechas `dd/MM/yyyy` y hora `HH:mm:ss a. m./p. m.`, en hora de Lima. |
| FR-011 / FR-013 | Carrusel de una foto con bucle. Sin fotos no se muestra. Sin ofertas se muestra un mensaje vacío. |
| FR-014 / FR-015 | Errores 400 muestran el mensaje del backend. Cualquier otro fallo muestra el mensaje genérico. El navegador nunca llama al backend directamente y el PIN nunca se registra en logs. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Portar el comportamiento de Angular completo (formulario, petición, resultado, redirecciones) en lugar de reducir la página a una redirección. | La decisión sobre la vigencia del flujo no se ha tomado en el backend. | spec.md, Clarificación 2026-11-11 (SQ1) |
| Server Action `openSealedEnvelopes` en lugar de un Route Handler. | Mismo patrón que los formularios de reclamaciones, registro y venta; el navegador no llama a la API. | research R3 |
| Validación del token y de los datos otra vez en el servidor. | Una Server Action es un endpoint POST público. | research R3, contracts/server.md §1 |
| Petición sin cabecera `Authorization` y con `cache: "no-store"`. | El enlace y el PIN bastan; no hay sesión que reenviar. | research R4, FR-003 |
| Errores 400 muestran el mensaje completo (campo o `detail`). | Corrige el defecto SE2 de Angular (solo mostraba el primer carácter). | DV1, research R5 |
| Reinicio visible del reCAPTCHA tras un fallo. | Corrige SE4: el visitante ve que debe resolverlo otra vez. | DV2, research R7 |
| Pausa de 1 segundo antes del resultado, con un guardia de envío en curso. | Paridad con Angular y prevención de envíos dobles. | FR-009, research R7 |
| "Regresar" remonta el formulario vacío con un reCAPTCHA nuevo. | Evita que el PIN quede visible tras consultar datos sensibles (SE6). | research R7, contracts/ui.md B6 |
| Formato de fecha y hora anclado a `America/Lima` con `parseLimaDateTime`. | Los datos de subasta se leen en hora de Lima con independencia de la zona del visitante. | research R8, 016 MR7 |
| Mensaje "No hay resultados" cuando no hay ofertas. | Corrige SE9. El texto es el de listas vacías ya existentes en el proyecto. | DV4, research R11 |
| Página con `robots: { index: false, follow: false }` y sin entrada en `app/sitemap.ts`. | Muestra datos privados detrás de un token. | DV5, FR-004 |
| Ningún cambio en `next.config.ts`; la redirección del comodín es un Route Handler de página. | Evita tocar un archivo compartido con el módulo 035. | research R2 |

## Arquitectura del módulo

### Rutas de Next.js

- `app/(standalone)/sobre-cerrado/page.tsx`: Server Component. Espera `searchParams`, redirige a `/` si no hay token, exporta `SEALED_ENVELOPE_METADATA` y renderiza `SealedEnvelopeView` con `SocialNetworks` como slot.
- `app/(standalone)/sobre-cerrado/[...rest]/page.tsx`: reconstruye la query y redirige a `/sobre-cerrado` conservando todas las claves.

### Feature `features/sealed-envelope`

| Archivo | Rol |
| --- | --- |
| `index.ts` | Exporta `SealedEnvelopeView` y `SEALED_ENVELOPE_METADATA`. |
| `constants.ts` | Textos literales, `SUCCESS_DELAY_MS` (1000), `TOKEN_MAX_LENGTH` (512), configuración del carrusel y avatar. |
| `types.ts` | `OpenFormValues`, `ReceivedOffer`, `OpenedLot`, `OpenResult`, `OpenView`. |
| `schemas.ts` | `openFormSchema` (Zod) y `OPEN_FORM_DEFAULTS`. |
| `mappers.ts` | `mapOpenedLot`: lectura defensiva de la respuesta del backend. |
| `actions.ts` | `"use server"`: `openSealedEnvelopes(token, input)`. Llama a `httpClient.post` y traduce la respuesta a `OpenResult`. |
| `lib/format.ts` | `formatMoney`, `formatOfferDate`, `formatOfferTime`. |
| `hooks/use-open-envelopes.ts` | Máquina de estados formulario, envío y resultado. Guardia de envío en curso y pausa de 1 segundo. |
| `components/sealed-envelope-view.tsx` | Contenedor cliente: banda amarilla, cabecera standalone, formulario o resultado. Muestra el aviso de error y reinicia el reCAPTCHA. |
| `components/open-envelopes-form.tsx` | Formulario con React Hook Form, `OutlinedInput`, reCAPTCHA y botón "ABRIR SOBRES". Superposición blanca con spinner durante el envío. |
| `components/offers-result.tsx` | Tarjeta de resultado: "Regresar", lote, precio base, carrusel y lista de ofertas o mensaje vacío. |
| `components/offer-card.tsx` | Una oferta: avatar, nombre completo, "código \| alias", importe, fecha y hora. |
| `components/lot-carousel.tsx` | Carrusel de Swiper (bucle desde dos imágenes, 800 ms, 26 px). Flechas amarillas con nombre accesible. |

### Componentes y módulos reutilizados

- `shared/components/standalone-header.tsx`: cabecera standalone.
- `features/layout` (`SocialNetworks`, importado desde `@features/layout`): enlaces "Visítanos".
- `shared/components/recaptcha.tsx` y `shared/components/fields/recaptcha-error.tsx`: reCAPTCHA y su mensaje de error.
- `shared/components/fields/outlined-field.tsx`: campos con borde.
- `shared/lib/submit-errors.ts` (`firstErrorMessage`) y `shared/lib/form-rules.ts` (patrón de correo y textos de error).
- `core/http-client.ts`: cliente HTTP. Usa `NEXT_PUBLIC_API_URL` como base.
- `features/auctions` (`parseLimaDateTime`), importado a través del `index.ts` del módulo.

Este módulo no añade ningún Route Handler en `app/api`. Las rutas que existen bajo `app/api/auctions/sealed/` corresponden al módulo 016 (visitas, horarios y visor de subastas de sobre cerrado), no a la apertura del sobre.

```mermaid
flowchart LR
  subgraph Rutas["Rutas App Router"]
    P["app/(standalone)/sobre-cerrado/page.tsx"]
    R["app/(standalone)/sobre-cerrado/[...rest]/page.tsx"]
  end
  subgraph Feature["features/sealed-envelope"]
    IDX["index.ts"]
    VIEW["components/sealed-envelope-view.tsx"]
    FORM["components/open-envelopes-form.tsx"]
    RES["components/offers-result.tsx"]
    CARD["components/offer-card.tsx"]
    CAR["components/lot-carousel.tsx"]
    HOOK["hooks/use-open-envelopes.ts"]
    ACT["actions.ts Server Action"]
    SCH["schemas.ts"]
    MAP["mappers.ts"]
    LIB["lib/format.ts"]
    CONST["constants.ts"]
    TYPES["types.ts"]
  end
  subgraph Compartido["Reutilizado"]
    HDR["shared/components/standalone-header.tsx"]
    SOC["features/layout SocialNetworks"]
    RC["shared/components/recaptcha.tsx"]
    RCE["shared/components/fields/recaptcha-error.tsx"]
    OI["shared/components/fields/outlined-field.tsx"]
    SUB["shared/lib/submit-errors.ts"]
    HTTP["core/http-client.ts"]
    LIMA["features/auctions parseLimaDateTime"]
  end
  API[("API REST POST sealed token open")]
  R -.-> P
  P --> IDX
  IDX --> VIEW
  P --> SOC
  VIEW --> HDR
  VIEW --> SOC
  VIEW --> HOOK
  VIEW --> FORM
  VIEW --> RES
  FORM --> SCH
  FORM --> OI
  FORM --> RC
  FORM --> RCE
  RES --> CAR
  RES --> CARD
  RES --> LIB
  CARD --> LIB
  LIB --> LIMA
  HOOK --> ACT
  HOOK --> CONST
  ACT --> SCH
  ACT --> MAP
  ACT --> SUB
  ACT --> CONST
  ACT --> HTTP
  MAP --> TYPES
  HTTP --> API
```

## Flujos principales

### Carga de la página y redirecciones

El token se valida en el servidor, antes de que llegue ningún dato al navegador. Sin token, la respuesta es una redirección a `/`.

```mermaid
sequenceDiagram
  participant N as Navegador
  participant R as Ruta rest
  participant P as Pagina sobre cerrado
  participant S as SealedEnvelopeView
  N->>P: GET sobre-cerrado con query
  alt Sin token o token vacio
    P-->>N: Redireccion 307 a la raiz
  else Token presente
    P->>S: Renderiza con el primer valor del token
    S-->>N: Cabecera, banda y formulario
  end
  N->>R: GET sobre-cerrado con segmentos extra
  R-->>N: Redireccion 307 a sobre-cerrado con la misma query
```

### Apertura del sobre: envío, resultado y errores

Este es el flujo central. Cubre el bloqueo del botón, el envío único, el resultado tras la pausa, los mensajes de error y el estado con cero ofertas.

```mermaid
sequenceDiagram
  participant U as Visitante
  participant F as OpenEnvelopesForm
  participant H as useOpenEnvelopes
  participant A as openSealedEnvelopes
  participant C as httpClient
  participant API as API REST
  participant T as Aviso emergente
  U->>F: Escribe correo, PIN y resuelve el reCAPTCHA
  alt Formulario no valido
    F-->>U: Boton ABRIR SOBRES deshabilitado, no hay envio
  else Pulsa ABRIR SOBRES o Enter
    F->>H: submit con los valores
    alt Ya hay una peticion en curso
      H-->>F: Se ignora el envio
    else Primer envio
      H->>H: view sending, superposicion y Procesando
      H->>A: openSealedEnvelopes con token y valores
      A->>A: Valida token y openFormSchema
      alt Validacion local fallida
        A-->>H: kind unknown
        H->>T: Error al procesar datos
        H-->>U: Formulario con valores y reCAPTCHA reiniciado
      else Datos validos
        A->>C: POST sealed token open sin sesion y no-store
        C->>API: POST con email, pin y recaptcha
        alt Respuesta 2xx con cuerpo objeto
          API-->>C: Lote con ofertas
          C-->>A: Respuesta exitosa
          A->>A: mapOpenedLot
          A-->>H: ok con lote
          H->>H: Espera 1000 ms
          H-->>U: Resultado Ofertas recibidas
          alt Sin ofertas
            U-->>U: Mensaje No hay resultados
          end
        else Respuesta 400
          API-->>C: Error con cuerpo
          A->>A: firstErrorMessage del cuerpo
          A-->>H: kind validation con mensaje
          H->>T: Mensaje del backend
          H-->>U: Formulario con valores y reCAPTCHA reiniciado
        else Otro estado, error de red o cuerpo no legible
          API-->>C: Estado distinto de 400 o sin respuesta
          A-->>H: kind unknown
          H->>T: Error al procesar datos
          H-->>U: Formulario con valores y reCAPTCHA reiniciado
        end
      end
    end
  end
```

Puntos a tener en cuenta:

- La guardia de envío en curso (`inFlight`) bloquea un segundo envío antes de que React vuelva a renderizar. Un Enter durante el envío tampoco envía nada.
- Un fallo nunca espera la pausa de 1 segundo. Solo el éxito la aplica.
- El formulario conserva el mismo `key` durante un fallo, por lo que `resetRecaptcha` actúa sobre el widget montado.
- La respuesta no se guarda. Si el visitante recarga la página, vuelve a ver el formulario vacío.

### Regresar al formulario

```mermaid
sequenceDiagram
  participant U as Visitante
  participant V as OffersResult
  participant H as useOpenEnvelopes
  participant F as OpenEnvelopesForm
  U->>V: Pulsa Regresar
  V->>H: back
  H->>H: view form y formKey incrementado
  H->>F: Nueva instancia con key nueva
  F-->>U: Formulario vacío con reCAPTCHA nuevo
```

## Estados

La interfaz tiene tres estados de vista (`OpenView`) y un estado de ciclo de vida del formulario. La pausa de 1 segundo es un temporizador dentro de `sending`: la vista sigue en `sending` hasta que el temporizador cambia a `result`.

```mermaid
stateDiagram-v2
  [*] --> form
  form --> sending : enviar con datos validos
  sending --> sending : nuevo envio ignorado
  sending --> form : fallo de validacion o desconocido
  sending --> result : exito tras 1000 ms
  result --> form : Regresar incrementa formKey
  result --> [*] : recarga de la pagina
```

Notas sobre los estados:

- `form`: el botón está deshabilitado si el formulario no es válido. Los fallos muestran un aviso emergente y conservan los valores escritos.
- `sending`: el botón muestra "Procesando..." y aparece la superposición blanca con spinner.
- `result`: muestra la cabecera "Ofertas recibidas", el lote y sus fotos. Si no hay fotos, el carrusel no se renderiza. Si no hay ofertas, aparece "No hay resultados".

## Modelo de datos y contratos

### Endpoint consumido

| Método y ruta | Cuerpo | Respuesta de éxito | Errores |
| --- | --- | --- | --- |
| `POST /sealed/{token}/open/` (el token va codificado en un solo segmento) | `{ email, pin, recaptcha }`, valores tal como se escribieron | Objeto con `name`, `currency`, `base_price`, `media.images[].image` y `envelopes[]` | 400 con mensaje (`campo: [mensaje]` o `detail`) se muestra tal cual. Cualquier otro estado se trata como fallo genérico. |

La base de la URL es `NEXT_PUBLIC_API_URL`, leída por `core/http-client.ts`. El PIN, el correo, el reCAPTCHA y el token no se registran en logs. Solo se registra el estado HTTP.

Los campos de la respuesta se leen de forma defensiva en `mapOpenedLot`. Las cadenas ausentes quedan vacías, los números en texto se convierten y solo un cuerpo que no es objeto produce el fallo desconocido.

### Tipos principales

| Tipo | Campos |
| --- | --- |
| `OpenFormValues` | `email`, `pin`, `recaptcha` (todos cadenas) |
| `OpenedLot` | `name`, `currency`, `basePrice` (número o nulo), `images` (lista de cadenas), `offers` (lista de `ReceivedOffer`) |
| `ReceivedOffer` | `fullName`, `code`, `alias`, `currency`, `amount` (número o nulo), `createdAt` (texto o nulo) |
| `OpenResult` | `{ ok: true, lot }` o `{ ok: false, kind: "validation", message }` o `{ ok: false, kind: "unknown" }` |
| `OpenView` | `{ step: "form" }`, `{ step: "sending" }` o `{ step: "result", lot }` |

Estos tipos se describen en `data-model.md`. La forma de la respuesta del backend sigue sin confirmarse con datos reales (véase Historial y dudas).

## Pruebas

| Ubicación | Qué cubre |
| --- | --- |
| `features/sealed-envelope/__tests__/schemas.test.ts` | Reglas del formulario y valores por defecto. |
| `features/sealed-envelope/__tests__/mappers.test.ts` | Lectura defensiva de la respuesta. |
| `features/sealed-envelope/__tests__/format.test.ts` | Importes, fechas y horas. Se ejecuta en los proyectos de zona horaria de Lima, Tokio y Nueva York. |
| `features/sealed-envelope/__tests__/actions.test.ts` | Server Action contra `startLocalApi`: validación, mapeo de respuestas, cabeceras y ausencia de datos en logs. |
| `features/sealed-envelope/__tests__/use-open-envelopes.test.ts` | Máquina de estados, guardia de envío, pausa y `back`. |
| `features/sealed-envelope/__tests__/open-envelopes-form.test.tsx` | Textos, habilitación del botón, reCAPTCHA y superposición. |
| `features/sealed-envelope/__tests__/sealed-envelope-view.test.tsx` | Flujo completo, avisos de error y reinicio del reCAPTCHA. |
| `features/sealed-envelope/__tests__/offers-result.test.tsx`, `offer-card.test.tsx`, `lot-carousel.test.tsx` | Resultado, tarjetas de oferta y carrusel. |
| `app/(standalone)/sobre-cerrado/__tests__/page.test.tsx` y `rest-page.test.tsx` | Puerta del token, metadatos y redirecciones conservando la query. |
| `e2e/sobre-cerrado.spec.ts` | Redirecciones, formulario y ausencia de cabecera, pie y WhatsApp. No escribe en el backend. |
| `e2e/sobre-cerrado-live.spec.ts` | Prueba opcional con credenciales de QA. Se omite si faltan `E2E_SEALED_ENVELOPE_TOKEN`, `E2E_SEALED_ENVELOPE_EMAIL` o `E2E_SEALED_ENVELOPE_PIN`. |

## Historial de cambios

- **2026-11-11:** especificación creada, con clarificaciones de la sesión del mismo día. Se fija la paridad con Angular, se mantiene la página completa (no una redirección) y se decide que la verificación con datos reales de QA es una tarea diferida que depende del propietario. Se registra la implementación inicial (`feat(sealed-envelope): port the /sobre-cerrado opening page`).
- **2026-11-25:** refactor para importar todos los módulos mediante alias de ruta (`refactor: import every module through its path alias`).

Pendientes de la lista de tareas (`tasks.md`): la comparación visual con el arnés 031 (T032), la ejecución de la prueba en vivo (T034 y T037), la cobertura y la lista de comprobaciones finales (T035) y la revisión visual del resultado por el propietario (T038).

## Dudas y discrepancias entre spec y código

- **Forma de la respuesta sin verificar (SQ2):** la forma del éxito y los mensajes 400 se han inferido de las plantillas de Angular. No hay datos reales de QA. Si la prueba en vivo muestra otra forma, el spec debe corregirse.
- **Color de la banda:** `contracts/ui.md` §5 indica `bg-primary`. El código usa `bg-accent` en `sealed-envelope-view.tsx`. El resultado visual puede ser el mismo, pero conviene confirmarlo con el arnés 031.
- **Firma del hook:** el plan indica `useOpenEnvelopes(token)`. El código recibe además `onFailure`, y el contenedor muestra el aviso. El comportamiento es el mismo.
- **Validación del token:** `contracts/server.md` §1 menciona que el token no debe contener `/`. El código solo comprueba que no esté vacío y que tenga como máximo 512 caracteres; la codificación `encodeURIComponent` evita que el token rompa la ruta.
- **Grupo de documentación:** la carpeta `plp-doc/docs/modulos/subastas/` no tiene aún `_category_.json`. Esta página se ha escrito sin crearlo.
- **Ruido de rutas:** `app/api/auctions/sealed/` y `app/(public)/subastas-sobre-cerrado/` pertenecen al módulo 016 y no a este. Se han citado solo como contexto.
- **Verificación pendiente:** la tarea T032 (paridad visual) y la tarea T038 (firma del propietario) siguen abiertas. El estado "Implementado" describe el código, no la validación en vivo.

## Artefactos SpecKit

- [spec.md](/artefactos/034-sobre-cerrado-apertura/spec)
- [plan.md](/artefactos/034-sobre-cerrado-apertura/plan)
- [research.md](/artefactos/034-sobre-cerrado-apertura/research)
- [data-model.md](/artefactos/034-sobre-cerrado-apertura/data-model)
- [contracts/server.md](/artefactos/034-sobre-cerrado-apertura/contracts/server)
- [contracts/ui.md](/artefactos/034-sobre-cerrado-apertura/contracts/ui)
- [quickstart.md](/artefactos/034-sobre-cerrado-apertura/quickstart)
- [tasks.md](/artefactos/034-sobre-cerrado-apertura/tasks)
- [checklists/requirements.md](/artefactos/034-sobre-cerrado-apertura/checklists/requirements)
