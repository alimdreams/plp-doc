---
id: 008-preguntas-frecuentes
title: 008 · Preguntas frecuentes
sidebar_label: 008 · Preguntas frecuentes
description: Página estática con 27 preguntas frecuentes en acordeón, enlaces a videos y canales de contacto, y datos estructurados FAQPage.
---

# 008 · Preguntas frecuentes

> **Estado:** Implementado · **Rutas:** `/preguntas-frecuentes` · **Carpeta de código:** `features/faq`

## Resumen

La página **Preguntas frecuentes** responde las dudas más comunes sobre el uso de la plataforma de subastas. Muestra un encabezado con título y bajada, una lista de 27 preguntas que se despliegan para mostrar su respuesta, y el banner de comunidad de WhatsApp.

Es una migración de la página Angular `front/faq` con paridad visual y funcional frente a producción (`https://www.pasalaposta.com/preguntas-frecuentes`). El público objetivo son los visitantes, con o sin sesión, que llegan desde el footer o desde el banner "Respondemos tus dudas" de `/como-participar`.

El contenido es fijo y vive en el código (`features/faq/data.ts`). Angular pedía además datos de la página de contacto que nunca usaba; esa llamada no se migra. Como consecuencia, la página no tiene estados de carga, vacío ni error, y el navegador no llama a ninguna API.

## Historias de usuario y requisitos clave

- **US1 (P1) — Encontrar y leer una respuesta:** el visitante ve las 27 preguntas cerradas y abre la que le interesa. Al abrir una, la anterior se cierra.
- **US2 (P2) — Seguir los enlaces de una respuesta:** varias respuestas enlazan a videos de YouTube, a WhatsApp, al correo de contacto o a secciones del sitio, con los mismos destinos que en producción.
- **US3 (P2) — Usar la página con teclado o lector de pantalla:** Tab y Shift+Tab recorren las preguntas, Enter y Espacio las abren o cierran, y cada pregunta se anuncia con su estado.
- **US4 (P3) — Encontrar la página desde buscadores y redes:** título, descripción, canónica y Open Graph propios, datos estructurados con las 27 preguntas y entrada en el sitemap.

Requisitos funcionales principales (condensados de `spec.md`):

| Requisito | Resumen |
| --- | --- |
| FR-001 | Ruta pública `/preguntas-frecuentes`, sin sesión. |
| FR-002 | `h1` "¡Preguntas frecuentes!" como único encabezado principal. Bajada a la izquierda desde 992px y arriba por debajo. |
| FR-003 | Las 27 preguntas en orden, con numeración y respuesta literal. |
| FR-004 | Como máximo una respuesta abierta a la vez. Al cargar, todas cerradas. |
| FR-005 | Operación con mouse, toque y teclado, con foco visible y estado anunciado. |
| FR-006 | Flecha que gira al abrir, con animación de 225 ms, salvo con movimiento reducido. |
| FR-007 | Enlaces con sus destinos y pestañas originales, y `rel="noopener noreferrer"`. |
| FR-010 | Todo el contenido, incluidas las respuestas, en el HTML inicial, sin esqueleto. |
| FR-012 | Datos estructurados `FAQPage` con 27 elementos. |
| FR-013 | Ninguna llamada a `api.pasalaposta.com`. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| El contenido es fijo en `features/faq/data.ts`. | Producción no lo obtiene de la API para mostrarlo. | Research R2, `spec.md` (Clarifications) |
| Acordeón de base-ui con `multiple={false}` y `hiddenUntilFound`. | Una sola respuesta abierta, y las respuestas cerradas quedan en el HTML y son encontrables con la búsqueda del navegador. | Research R4, `features/faq/components/faq-accordion.tsx` |
| La respuesta se sanea al preparar los datos en el servidor con `sanitizeRichText`. | Todos los enlaces reciben `rel="noopener noreferrer"`. El paquete `sanitize-html` no llega al cliente. | Research R3, `features/faq/lib/get-faq-entries.ts` |
| Cada pregunta es un `h2` dentro del acordeón. | Permite saltar entre preguntas con un lector de pantalla. Producción no las marca como encabezados. | `spec.md` (Clarifications), `faq-accordion.tsx` |
| No hay `loading.tsx` ni límite de Suspense. | Lección de 007: el contenido completo debe estar en el HTML inicial. | Comentario en `app/(public)/preguntas-frecuentes/page.tsx` |
| JSON-LD `FAQPage` con las 27 preguntas y texto plano. | Producción declara solo 5. | Research R6, `features/faq/json-ld.ts` |
| Se conserva el texto literal, con sus erratas. | La corrección de contenido queda como seguimiento. | `spec.md` (Clarifications) |
| Los enlaces internos a rutas aún no migradas se conservan. | Los migrará su propio módulo. | `spec.md` (Casos Límite) |

## Arquitectura del módulo

- `app/(public)/preguntas-frecuentes/page.tsx`: página estática. Define metadatos, emite el JSON-LD, renderiza `FaqSection` y el banner de comunidad.
- `app/(public)/preguntas-frecuentes/__tests__/`: pruebas de la página y de los metadatos.
- `features/faq/index.ts`: API pública de la feature (`FaqSection`, `getFaqEntries`, `buildFaqJsonLd`).
- `features/faq/data.ts`: las 27 preguntas y sus respuestas en HTML.
- `features/faq/types.ts`: `RawFaqEntry` (dato fijo) y `FaqEntry` (dato preparado).
- `features/faq/constants.ts`: ruta `FAQ_PATH` y textos fijos.
- `features/faq/lib/get-faq-entries.ts`: numera, sanea la respuesta y genera el texto plano. Usa `server-only`.
- `features/faq/lib/to-plain-text.ts`: convierte la respuesta en texto plano para el JSON-LD.
- `features/faq/json-ld.ts`: `buildFaqJsonLd`.
- `features/faq/components/faq-section.tsx`: Server Component que obtiene las entradas y renderiza el encabezado y el acordeón.
- `features/faq/components/faq-accordion.tsx`: Client Component con el acordeón, el disparador de cada pregunta y la región de la respuesta.
- `core/sanitize-rich-text.ts`: limpieza base de texto enriquecido (`sanitizeRichText`).
- `core/json-ld.ts`: `serializeJsonLd`.
- `shared/components/rich-text.tsx`: render del HTML saneado.
- `shared/components/banner-cta.tsx`: banner de comunidad de WhatsApp.
- `components/ui/accordion.tsx`: primitiva de acordeón compartida del proyecto.

```mermaid
flowchart LR
  N["Navegador"] -->|GET /preguntas-frecuentes| P["app/(public)/preguntas-frecuentes/page.tsx"]
  P --> D["features/faq/data.ts"]
  P --> G["features/faq/lib/get-faq-entries.ts"]
  G --> SR["core/sanitize-rich-text.ts"]
  G --> TP["features/faq/lib/to-plain-text.ts"]
  P --> J["features/faq/json-ld.ts"]
  P --> FS["features/faq/components/faq-section.tsx"]
  FS --> FA["features/faq/components/faq-accordion.tsx cliente"]
  FA --> UI["components/ui/accordion.tsx"]
  FA --> RT["shared/components/rich-text.tsx"]
  P --> BC["shared/components/banner-cta.tsx"]
```

## Flujos principales

### Carga de la página (sin llamadas de red)

La página se prerenderiza. Las 27 respuestas van en el HTML, cerradas.

```mermaid
sequenceDiagram
  participant B as Navegador
  participant P as page.tsx
  participant G as get-faq-entries
  participant F as faq-section
  B->>P: GET /preguntas-frecuentes
  P->>G: getFaqEntries
  G->>G: numera, sanea y genera texto plano
  G-->>P: 27 entradas
  P->>F: renderiza FaqSection
  P-->>B: HTML con encabezado, 27 preguntas y respuestas cerradas
  B->>B: hidrata el acordeón
```

### Abrir una pregunta

Solo puede haber una respuesta abierta. Abrir otra cierra la anterior, y pulsar la abierta la cierra.

```mermaid
sequenceDiagram
  participant U as Visitante
  participant A as FaqAccordion
  participant R as Respuesta
  U->>A: pulsa la pregunta 1
  A->>R: abre la región de la pregunta 1
  U->>A: pulsa la pregunta 2
  A->>R: cierra la pregunta 1
  A->>R: abre la region de la pregunta 2
  U->>A: pulsa la pregunta 2 otra vez
  A->>R: cierra la pregunta 2
```

### Enlace dentro de una respuesta

Los enlaces de la respuesta mantienen su destino y su pestaña. Los que abren una pestaña nueva no reciben acceso a la página de origen.

```mermaid
sequenceDiagram
  participant U as Visitante
  participant R as Respuesta abierta
  participant Y as YouTube
  participant W as WhatsApp
  U->>R: pulsa Ver video en la respuesta 2
  R->>Y: abre en pestaña nueva
  U->>R: pulsa un numero de WhatsApp
  R->>W: abre en pestaña nueva
```

## Modelo de datos y contratos

La página no consume ninguna API. Su interfaz externa es el HTML público y el JSON-LD.

Estructura accesible esperada (`contracts/faq-page.md`):

- `h1` "¡Preguntas frecuentes!" (único `h1`) y la bajada "Encuentra respuestas rápidas a las preguntas más comunes. Si necesitas más ayuda, ¡contáctanos!".
- 27 `h2` que contienen un botón con `aria-expanded`, y una región por pregunta asociada a su botón.
- Como máximo un botón con `aria-expanded="true"`.
- Banner de comunidad con un `h3`.

Metadatos (`app/(public)/preguntas-frecuentes/page.tsx`):

| Elemento | Valor |
| --- | --- |
| `<title>` | Preguntas frecuentes \| Pasa La Posta |
| `meta description` | Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc. |
| Canónica | `${SITE_URL}/preguntas-frecuentes` |
| Open Graph | Título, descripción y URL propios, `es_PE`, tipo `website` |

Datos estructurados: un `FAQPage` con `mainEntity` de 27 elementos `Question`. El `name` va sin numeración y el `text` de la respuesta es texto plano.

Enlaces de las respuestas (de `contracts/faq-page.md`): 15 enlaces en total. Los videos (respuestas 2, 3 y 20) abren YouTube en una pestaña nueva. Los números de WhatsApp (respuestas 8, 9 y 10) abren `wa.me` en una pestaña nueva. Los correos `info@pasalaposta.com` (respuestas 8, 10 y 27) usan `mailto:`. Los enlaces a `/auth/forgot-password` (respuesta 6) y a `/admin/recargar-saldo` (respuesta 10) se conservan como en producción.

## Estados

El acordeón tiene un estado por pregunta (cerrada o abierta). No hay estados de carga, vacío ni error porque el contenido es fijo.

```mermaid
stateDiagram-v2
  [*] --> TodasCerradas
  TodasCerradas --> PreguntaAbierta: pulsa una pregunta
  PreguntaAbierta --> PreguntaAbierta: pulsa otra pregunta
  PreguntaAbierta --> TodasCerradas: pulsa la misma pregunta
```

Con movimiento reducido (`prefers-reduced-motion`), la transición de altura y de la flecha no se anima.

## Pruebas

- `features/faq/__tests__/`:
  - `data.test.ts`: contenido de las 27 preguntas.
  - `get-faq-entries.test.ts`: numeración, saneado y texto plano.
  - `to-plain-text.test.ts`: conversión a texto plano.
  - `json-ld.test.ts`: 27 elementos `Question` sin numeración.
  - `faq-accordion.test.tsx`: una sola respuesta abierta y estados de `aria-expanded`.
  - `faq-section.test.tsx`: composición de la sección.
- `app/(public)/preguntas-frecuentes/__tests__/`: `page.test.tsx` y `metadata.test.ts`.
- `e2e/preguntas-frecuentes.spec.ts`: prueba de extremo a extremo.

## Historial de cambios

No hay entradas de cambio fechadas en `spec.md`. La especificación es de 2026-09-24 y no registra modificaciones posteriores.

## Artefactos SpecKit

- [spec.md](/artefactos/008-preguntas-frecuentes/spec)
- [plan.md](/artefactos/008-preguntas-frecuentes/plan)
- [research.md](/artefactos/008-preguntas-frecuentes/research)
- [data-model.md](/artefactos/008-preguntas-frecuentes/data-model)
- [contracts/faq-page.md](/artefactos/008-preguntas-frecuentes/contracts/faq-page)
- [quickstart.md](/artefactos/008-preguntas-frecuentes/quickstart)
- [tasks.md](/artefactos/008-preguntas-frecuentes/tasks)
- [checklists/requirements.md](/artefactos/008-preguntas-frecuentes/checklists/requirements)
