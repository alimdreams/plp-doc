---
id: 010-terminos-y-condiciones
title: 010 · Términos y condiciones
sidebar_label: 010 · Términos y condiciones
description: Página legal con los términos y condiciones de uso de las subastas, texto administrado por el negocio y servido desde el servidor con reintento ante error.
---

# 010 · Términos y condiciones

> **Estado:** Implementado · **Rutas:** `/terminos-y-condiciones` · **Carpeta de código:** `features/terms-conditions`

## Resumen

La página **Términos y condiciones** muestra las condiciones de uso de las subastas. Los usuarios las aceptan al registrarse y al pujar. El público son los visitantes, con o sin sesión, que llegan desde el footer, desde el registro o desde un enlace externo.

Es una migración de la página Angular `front/terms-conditions` con paridad frente a producción (`https://www.pasalaposta.com/terminos-y-condiciones`). A diferencia de la política de privacidad (009), el texto **sí viene de la API**: el servidor consulta `GET /terms/` y el campo `text` contiene HTML generado por el editor del negocio. El título "¡Términos y condiciones!" es fijo, porque la API no lo envía.

Frente a producción, que deja un esqueleto para siempre si la API falla, aquí hay un error explícito con botón "Reintentar". Si la API responde sin texto, se muestra un mensaje neutro sin botón.

## Historias de usuario y requisitos clave

- **US1 (P1) — Leer los términos y condiciones:** el visitante ve el título y el texto completo publicado por el negocio, con negritas, líneas en blanco y enlaces de correo.
- **US2 (P2) — Texto no disponible:** si el servicio falla, ve un mensaje de error anunciado como alerta y un botón "Reintentar". Si responde sin texto, ve un mensaje neutro.
- **US3 (P3) — Encontrar la página desde buscadores y redes:** metadatos propios, datos estructurados `WebPage` y entrada en el sitemap.

Requisitos funcionales principales (condensados de `spec.md`):

| Requisito | Resumen |
| --- | --- |
| FR-002 | `h1` "¡Términos y condiciones!" en todos los estados. |
| FR-003 / FR-004 | Texto del negocio sin cambios. Los títulos numerados en negrita que ocupan un párrafo completo pasan a `h2`. |
| FR-008 | El texto se pide desde el servidor y se actualiza en una hora como máximo. El navegador no llama a la API, ni al reintentar. |
| FR-009 / FR-010 | Error con reintento, o estado vacío sin botón. |
| FR-011 | HTML saneado: solo formato de texto y enlaces `http(s)` o `mailto`. |
| FR-012 | Metadatos, JSON-LD con la URL real y entrada en el sitemap. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| El texto se obtiene en el servidor con revalidación de 3600 segundos y la etiqueta `terms-content`. | Mismo criterio que 003. La etiqueta permite invalidar la caché al reintentar. | Research R2, `features/terms-conditions/client.ts`, `constants.ts` |
| El reintento usa una Server Action con `updateTag`. | La ruta se prerenderiza, y un `router.refresh()` devolvería el error desde la caché. | Research R3, `features/terms-conditions/actions.ts` |
| Los títulos numerados que son un párrafo completo en negrita se promueven a `h2`. | Permite navegar por encabezados. Se ven igual que en producción. | Research R5, `features/terms-conditions/lib/promote-section-titles.ts` |
| El HTML se limpia con `sanitizeRichText` antes de promover los títulos. | El patrón de promoción depende de la salida normalizada del saneador. | `features/terms-conditions/client.ts` |
| Se ignoran los estilos en línea del editor. | Así se ve en producción. | `spec.md` (Clarifications) |
| La plantilla `LegalDocument` de 009 se reutiliza sin cambios. | Evita duplicar el diseño de página legal. | `spec.md` (FR-014), `shared/components/legal-document.tsx` |
| La llamada `contact-page/1/` de Angular no se migra. | Su resultado nunca se usaba en la página. | `spec.md` (Clarifications) |
| Sin `loading.tsx`. | Lección de 007: el texto debe estar en el HTML inicial. | Comentario en `app/(public)/terminos-y-condiciones/page.tsx` |

## Arquitectura del módulo

- `app/(public)/terminos-y-condiciones/page.tsx`: página que obtiene el texto con `fetchTermsContent` en el servidor. Define metadatos y JSON-LD, y renderiza la sección, el banner de comunidad y `RevalidateOnVisible`.
- `app/(public)/terminos-y-condiciones/__tests__/metadata.test.ts`: prueba de los metadatos.
- `features/terms-conditions/index.ts`: API pública (`fetchTermsContent`, `TermsConditionsSection`, `TERMS_CONDITIONS_PATH`, `TERMS_CONTENT_TAG`, `buildTermsConditionsJsonLd`).
- `features/terms-conditions/client.ts`: `fetchTermsContent`. Lee `text`, sanea, promueve títulos y devuelve el estado.
- `features/terms-conditions/actions.ts`: `retryTermsContent` (`"use server"`), que llama a `updateTag`.
- `features/terms-conditions/constants.ts`: título fijo, ruta, etiqueta de caché y revalidación.
- `features/terms-conditions/types.ts`: `TermsContent` (`html`).
- `features/terms-conditions/lib/promote-section-titles.ts`: promueve los títulos numerados a `h2`.
- `features/terms-conditions/components/terms-conditions-section.tsx`: Server Component que elige el contenido según el estado.
- `features/terms-conditions/json-ld.ts`: `buildTermsConditionsJsonLd`.
- `shared/components/legal-document.tsx`: plantilla de página legal, compartida con 009.
- `shared/components/rich-text.tsx`: render del HTML saneado.
- `shared/components/retry-button.tsx`: botón de reintento compartido.
- `shared/components/banner-cta.tsx`: banner de comunidad de WhatsApp.
- `core/http-client.ts`: cliente HTTP del servidor.
- `core/sanitize-rich-text.ts`: `sanitizeRichText`.

```mermaid
flowchart LR
  N["Navegador"] -->|GET /terminos-y-condiciones| P["app/(public)/terminos-y-condiciones/page.tsx"]
  P --> C["features/terms-conditions/client.ts"]
  C --> H["core/http-client.ts"]
  H --> A["API terms"]
  C --> SZ["core/sanitize-rich-text.ts"]
  C --> PT["features/terms-conditions/lib/promote-section-titles.ts"]
  P --> S["features/terms-conditions/components/terms-conditions-section.tsx"]
  S --> LD["shared/components/legal-document.tsx"]
  S --> RT["shared/components/rich-text.tsx"]
  S --> RB["shared/components/retry-button.tsx cliente"]
  RB --> AC["features/terms-conditions/actions.ts"]
  P --> BC["shared/components/banner-cta.tsx"]
```

## Flujos principales

### Carga de la página

El servidor pide el texto, lo limpia y lo renderiza. El HTML inicial incluye el texto completo.

```mermaid
sequenceDiagram
  participant B as Navegador
  participant P as page.tsx
  participant C as client.ts
  participant API as API terms
  B->>P: GET /terminos-y-condiciones
  P->>C: fetchTermsContent
  C->>API: GET /terms/
  API-->>C: 200 con campo text
  C->>C: sanitizeRichText y promoteSectionTitles
  C-->>P: success con html
  P-->>B: HTML con h1, texto y banner
```

### Error y reintento

El botón "Reintentar" expira la caché del servidor. El navegador no llama a la API.

```mermaid
sequenceDiagram
  participant U as Visitante
  participant S as TermsConditionsSection
  participant R as RetryButton
  participant A as retryTermsContent
  participant P as page.tsx
  U->>S: ve el mensaje de error con role alert
  U->>R: pulsa Reintentar
  R->>A: Server Action
  A->>A: updateTag terms-content
  R->>P: router.refresh
  P->>P: nueva llamada a /terms/ desde el servidor
  P-->>U: texto o nuevo error
```

## Modelo de datos y contratos

Endpoint consumido: `GET {NEXT_PUBLIC_API_URL}/terms/`, desde el servidor. Solo se usa el campo `text`, que es HTML de un editor (párrafos, negritas, líneas vacías como separadores y dos enlaces `mailto:`).

Resultado del cliente (`TermsContent`): `html` ya saneado y con títulos promovidos.

| Caso | Estado resultante |
| --- | --- |
| Respuesta no 2xx, error de red o tiempo agotado | `error` con mensaje |
| Cuerpo que no es un objeto, o `text` que no es cadena | `error` |
| `text` ausente, `null` o sin texto visible (solo etiquetas o espacios) | `empty` |
| Texto útil | `success` |

Metadatos y datos estructurados:

| Elemento | Valor |
| --- | --- |
| `<title>` | Términos y condiciones \| Pasa La Posta |
| Canónica | `${SITE_URL}/terminos-y-condiciones` |
| JSON-LD | `WebPage` con nombre "Términos y Condiciones", URL real y `publisher` de tipo `Organization` |

## Estados

```mermaid
stateDiagram-v2
  [*] --> Cargando
  Cargando --> Exito: texto con contenido visible
  Cargando --> Vacio: sin texto o solo espacios
  Cargando --> Error: fallo de red o forma invalida
  Error --> Cargando: Reintentar con updateTag
  Vacio --> [*]
  Exito --> [*]
```

- `Cargando` existe solo en el tipo `SectionState`. El servidor siempre resuelve la llamada antes de renderizar, así que el cliente nunca muestra ese estado.
- En `Vacio` se muestra el título y el mensaje "Los términos y condiciones no están disponibles en este momento.", sin botón.
- En `Error` se muestra el mensaje "No pudimos cargar los términos y condiciones en este momento.", anunciado con `role="alert"`, y el botón "Reintentar".

## Pruebas

- `features/terms-conditions/__tests__/`:
  - `actions.test.ts`: la Server Action expira la etiqueta.
  - `json-ld.test.ts`: forma del `WebPage`.
  - `promote-section-titles.test.ts`: promoción de títulos numerados.
- `app/(public)/terminos-y-condiciones/__tests__/metadata.test.ts`: metadatos.
- `e2e/terminos-y-condiciones.spec.ts`: prueba de extremo a extremo.

No se encontró un archivo de pruebas de `client.ts` ni de `terms-conditions-section.tsx` en la carpeta de la feature.

## Historial de cambios

No hay entradas de cambio fechadas en `spec.md`. La especificación es de 2026-09-24.

## Artefactos SpecKit

- [spec.md](/artefactos/010-terminos-y-condiciones/spec)
- [plan.md](/artefactos/010-terminos-y-condiciones/plan)
- [research.md](/artefactos/010-terminos-y-condiciones/research)
- [data-model.md](/artefactos/010-terminos-y-condiciones/data-model)
- [contracts/terms-conditions-page.md](/artefactos/010-terminos-y-condiciones/contracts/terms-conditions-page)
- [quickstart.md](/artefactos/010-terminos-y-condiciones/quickstart)
- [tasks.md](/artefactos/010-terminos-y-condiciones/tasks)
- [checklists/requirements.md](/artefactos/010-terminos-y-condiciones/checklists/requirements)
