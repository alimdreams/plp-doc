---
id: 009-politica-de-privacidad
title: 009 · Política de privacidad
sidebar_label: 009 · Política de privacidad
description: Página legal estática con la política de privacidad y tratamiento de datos personales, y la plantilla compartida de página legal.
---

# 009 · Política de privacidad

> **Estado:** Implementado · **Rutas:** `/politica-de-privacidad` · **Carpeta de código:** `features/privacy-policies`

## Resumen

La página **Política de privacidad y tratamiento de datos personales** explica cómo Pasa La Posta trata los datos personales de sus usuarios. Es un texto que la ley exige tener publicado. El público son los visitantes, con o sin sesión, que llegan desde el footer ("Políticas de privacidad") o desde un enlace externo.

Es una migración de la página Angular `front/privacy-policies` con paridad frente a producción (`https://www.pasalaposta.com/politica-de-privacidad`). El texto es fijo y vive en el código (`features/privacy-policies/data.ts`), igual que en Angular. Por eso la página no tiene estados de carga, vacío ni error, y no llama a ninguna API.

Además, este módulo define la **plantilla visual de página legal** (`shared/components/legal-document.tsx`). La reutiliza `010-terminos-y-condiciones` con su propio título y su propio texto.

## Historias de usuario y requisitos clave

- **US1 (P1) — Leer la política de privacidad:** el visitante ve el título, el párrafo de introducción y las 15 secciones numeradas, en orden, con el banner de comunidad al final.
- **US2 (P2) — Ubicar una sección con lector de pantalla o búsqueda:** cada una de las 15 secciones es un subtítulo `h2` de la página. La búsqueda del navegador encuentra los títulos.
- **US3 (P3) — Encontrar la página desde buscadores y redes:** título, descripción, canónica y Open Graph propios, datos estructurados `WebPage` con la URL real y entrada en el sitemap.

Requisitos funcionales principales (condensados de `spec.md`):

| Requisito | Resumen |
| --- | --- |
| FR-002 / FR-003 | `h1` "Política de privacidad y tratamiento de datos personales" y texto literal de producción: introducción y 15 secciones. |
| FR-004 | Cada título de sección es un `h2` numerado, con el aspecto de producción. |
| FR-005 | Texto justificado, en color secundario, con un ancho máximo de 888px desde 992px. |
| FR-006 / FR-007 | Banner de comunidad después del texto. Todo el texto está en el HTML inicial, sin esqueleto. |
| FR-008 / FR-009 | Metadatos propios y datos estructurados `WebPage`, con Pasa la Posta como editor. |
| FR-012 | La plantilla de página legal queda compartida y sin contenido propio. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| El texto es fijo en `features/privacy-policies/data.ts`. | Se verificó que producción muestra exactamente ese texto. | Research R2, `spec.md` (Clarifications) |
| Cada título de sección pasa de negrita en un párrafo a `h2`. | Permite navegar por encabezados. Se ve igual que en producción. | Research R3, `features/privacy-policies/components/privacy-policy-section.tsx` |
| La plantilla `LegalDocument` contiene solo el diseño y no el texto. | Permite reutilizarla en `010`. | Research R4, `shared/components/legal-document.tsx` |
| Sin `loading.tsx`. | Lección de 007: el texto debe estar en el HTML inicial. | Comentario en `app/(public)/politica-de-privacidad/page.tsx` |
| El JSON-LD usa la URL real `/politica-de-privacidad`. | Producción declara `/politica-privacidad`, una URL que no existe. | `features/privacy-policies/json-ld.ts` |
| Se conservan las erratas del texto (por ejemplo, el párrafo repetido de la sección 13). | La corrección del texto legal es una decisión de contenido. | `spec.md` (Clarifications y Casos Límite) |
| Los correos y el sitio aparecen como texto, sin enlace. | Así se muestran en producción. | `spec.md` (Clarifications) |

## Arquitectura del módulo

- `app/(public)/politica-de-privacidad/page.tsx`: página estática. Define metadatos, emite el JSON-LD, renderiza la sección y el banner de comunidad.
- `app/(public)/politica-de-privacidad/__tests__/`: `page.test.tsx` y `metadata.test.ts`.
- `features/privacy-policies/index.ts`: API pública (`PrivacyPolicySection`, `PRIVACY_POLICY_PATH`, `buildPrivacyPolicyJsonLd`).
- `features/privacy-policies/data.ts`: introducción y las 15 secciones con sus párrafos.
- `features/privacy-policies/constants.ts`: título fijo y ruta pública.
- `features/privacy-policies/types.ts`: `PrivacyPolicySection` y `PrivacyPolicyDocument`.
- `features/privacy-policies/components/privacy-policy-section.tsx`: Server Component que compone el texto dentro de `LegalDocument`.
- `features/privacy-policies/json-ld.ts`: `buildPrivacyPolicyJsonLd`.
- `shared/components/legal-document.tsx`: plantilla compartida de página legal.
- `shared/components/banner-cta.tsx`: banner de comunidad de WhatsApp.
- `core/json-ld.ts`: `serializeJsonLd`.

```mermaid
flowchart LR
  N["Navegador"] -->|GET /politica-de-privacidad| P["app/(public)/politica-de-privacidad/page.tsx"]
  P --> PS["features/privacy-policies/components/privacy-policy-section.tsx"]
  PS --> D["features/privacy-policies/data.ts"]
  PS --> LD["shared/components/legal-document.tsx"]
  P --> J["features/privacy-policies/json-ld.ts"]
  P --> BC["shared/components/banner-cta.tsx"]
```

## Flujos principales

### Carga de la página

No hay llamadas de red. La página se prerenderiza con el texto completo.

```mermaid
sequenceDiagram
  participant B as Navegador
  participant P as page.tsx
  participant S as privacy-policy-section
  participant D as data.ts
  B->>P: GET /politica-de-privacidad
  P->>S: renderiza la sección
  S->>D: lee PRIVACY_POLICY
  D-->>S: introduccion y 15 secciones
  S-->>P: LegalDocument con h1, texto y h2
  P-->>B: HTML completo con banner de comunidad
```

### Navegación por encabezados

Un lector de pantalla recorre el `h1`, luego las 15 secciones como `h2`, y por último el encabezado del banner.

```mermaid
sequenceDiagram
  participant U as Lector de pantalla
  participant H as Encabezados
  U->>H: h1 titulo de la politica
  H-->>U: h2 1 INFORMACION RECOPILADA
  H-->>U: h2 2 INFORMACION ADICIONAL RECOPILADA
  H-->>U: h2 15 CONTACTO
  H-->>U: h3 banner de comunidad
```

## Modelo de datos y contratos

Modelo del contenido (`features/privacy-policies/types.ts`):

- `PrivacyPolicyDocument`: `intro` (texto) y `sections` (lista ordenada).
- `PrivacyPolicySection`: `title` sin número (el número sale de la posición) y `paragraphs`.

Las 15 secciones son, en orden: Información recopilada, Información adicional recopilada, Autorización de registro y tratamiento de datos personales, Almacenamiento y transferencia de información personal, Custodia y confidencialidad de los datos personales, Acceso a la información personal por terceros, Política de renuncia, Derechos de acceso, cancelación, rectificación y oposición, Uso de la página, Protección de contraseñas y acceso, Vínculos externos, Información pública, Responsable de la protección de su información personal, Modificaciones y Contacto.

Metadatos y datos estructurados:

| Elemento | Valor |
| --- | --- |
| `<title>` | Política de privacidad \| Pasa La Posta |
| Canónica | `${SITE_URL}/politica-de-privacidad` |
| JSON-LD | `WebPage` con nombre "Política de Privacidad", URL real y `publisher` de tipo `Organization` |

No hay contratos de API.

## Estados

La página no tiene estados. El contenido es fijo y siempre se muestra completo, con o sin JavaScript. No se muestra ningún esqueleto.

## Pruebas

- `features/privacy-policies/__tests__/`:
  - `data.test.ts`: contenido y orden de las secciones.
  - `json-ld.test.ts`: forma del `WebPage`.
  - `privacy-policy-section.test.tsx`: composición de la sección.
- `app/(public)/politica-de-privacidad/__tests__/`: `page.test.tsx` y `metadata.test.ts`.
- `e2e/politica-de-privacidad.spec.ts`: prueba de extremo a extremo.

## Historial de cambios

No hay entradas de cambio fechadas en `spec.md`. La especificación es de 2026-09-24.

## Artefactos SpecKit

- [spec.md](/artefactos/009-politica-de-privacidad/spec)
- [plan.md](/artefactos/009-politica-de-privacidad/plan)
- [research.md](/artefactos/009-politica-de-privacidad/research)
- [data-model.md](/artefactos/009-politica-de-privacidad/data-model)
- [contracts/privacy-policy-page.md](/artefactos/009-politica-de-privacidad/contracts/privacy-policy-page)
- [quickstart.md](/artefactos/009-politica-de-privacidad/quickstart)
- [tasks.md](/artefactos/009-politica-de-privacidad/tasks)
- [checklists/requirements.md](/artefactos/009-politica-de-privacidad/checklists/requirements)
