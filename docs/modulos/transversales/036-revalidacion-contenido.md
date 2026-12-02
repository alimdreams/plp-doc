---
id: 036-revalidacion-contenido
title: 036 · Revalidación de contenido bajo demanda
sidebar_label: 036 · Revalidación de contenido
description: Endpoint autenticado que el backend llama al publicar contenido para invalidar solo la caché afectada, con precalentado opcional y resultados por entrada.
---

# 036 · Revalidación de contenido bajo demanda

> **Estado:** Implementado · **Rutas:** `POST /api/revalidate` (solo método POST; el resto responde 405) · **Carpeta de código:** `features/revalidation/`

## Resumen

Las páginas públicas de contenido (quiénes somos, términos, cómo participar, registro, listados de subastas, detalle de subasta, etc.) se renderizan en el servidor y se guardan en caché durante una ventana de tiempo fija: 60 s para listados y detalles de subasta, 300 s para empresas y 3600 s para contenido editorial. Antes de este módulo, un cambio publicado en el backend solo llegaba al visitante cuando expiraba esa ventana.

El módulo añade un endpoint al que el backend llama justo después de publicar o editar contenido. La llamada indica qué contenido cambió (por identificador de catálogo o por página concreta). El sitio invalida solo las etiquetas de caché y las páginas que dependen de ese contenido. Opcionalmente, después de invalidar, vuelve a renderizar las páginas fijas afectadas para que el primer visitante no pague el coste del render. Las páginas que no dependen del contenido conservan su caché.

El destinatario de la llamada es el backend. Los visitantes no interactúan con este módulo y no se añade ninguna interfaz de usuario. El único efecto visible para el visitante es contenido más reciente.

La decisión de producción es que el sitio corre en una única instancia, sin CDN delante (propietario, 2026-11-24). Por eso basta con invalidar la caché propia de Next.js.

## Historias de usuario y requisitos clave

- **US1 (P1) — Publicación visible en segundos:** el backend notifica qué cambió y el visitante siguiente ve el contenido nuevo sin esperar la ventana de caché.
- **US2 (P1) — Solo el backend autorizado puede invalidar:** sin credencial válida, con datos mal formados o con identificadores fuera del catálogo, la petición se rechaza y no cambia ninguna caché.
- **US3 (P2) — Distinguir "invalidado" de "regenerado":** la respuesta y el log indican, por entrada, si la caché solo quedó marcada como caduca o si la página ya se volvió a renderizar.
- **US4 (P3) — Visitantes con la página abierta:** la página se actualiza al navegar de nuevo o al volver a la pestaña tras más de 60 s oculta (FR-018), sin sondeo ni canal push.

Requisitos clave (condensados de `spec.md`):

| Requisito | Resumen |
| --- | --- |
| FR-002, FR-003, FR-004 | Secreto compartido en la cabecera `Authorization: Bearer`, comparado sin fuga de tiempo. Si el secreto falta, el endpoint responde 500 y no invalida nada. La autenticación va antes de leer el cuerpo. |
| FR-005, FR-006 | Validación estricta contra el catálogo: campos desconocidos, identificadores desconocidos, páginas fuera de la lista permitida, listas vacías, más de 50 entradas o cuerpos de más de 16 KB se rechazan completos. |
| FR-007, FR-008 | Cada identificador invalida exactamente las etiquetas que lee; cada página invalida su propio render. |
| FR-009 | Cada entrada se procesa de forma independiente. El resultado global puede ser éxito, parcial o fallo. |
| FR-010, FR-011 | Precalentado opcional con 3 renders concurrentes como máximo, 10 s por página y 25 s en total. Resultados posibles por entrada: `invalidated`, `regenerated`, `regeneration_failed`, `not_warmable`, `failed`. |
| FR-012 | Cada lectura conserva su ventana periódica como red de seguridad. Ninguna ventana de contenido editorial supera 24 h. |
| FR-013 | Datos por visitante o en tiempo real (sesión, saldo, estado de sala en vivo) nunca son objetivo del endpoint. |
| FR-015, FR-016 | El contrato de llamada para el backend y las variables de entorno están documentados. |
| FR-018 | Las páginas abiertas se refrescan al navegar de nuevo o al volver a la pestaña. |

Las decisiones de exclusión de las salas en vivo, de `/admin` y de la sala de subasta múltiple (propietario, 2026-11-24) están en [spec.md](/artefactos/036-revalidacion-contenido/spec) (sección Edge Cases y Assumptions).

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Invalidar con `revalidateTag(tag, { expire: 0 })`. | Con `"max"` la siguiente petición sigue recibiendo la versión caduca (stale-while-revalidate). Con `expire: 0` la siguiente petición espera un render nuevo, lo que hace viable SC-001 (5 s). | research R1 (`features/revalidation/invalidator.ts`) |
| Ejecutar un *loopback* a sí mismo con `warm: false` antes de precalentar. | En Next.js, la invalidación de un Route Handler se aplica cuando el handler termina. Precalentar en el mismo handler leería la caché antigua y marcaría falsos `regenerated`. | research R2 (`features/revalidation/self-invalidate.ts`) |
| Considerar `regenerated` solo si la respuesta es 2xx y `x-nextjs-cache` es `MISS` o `REVALIDATED` (o `DYNAMIC` cuando la página no tiene entrada ISR). | Una respuesta `HIT` o `STALE` no demuestra que se haya renderizado de nuevo. | research R3 (`features/revalidation/warm.ts`) |
| Las etiquetas se importan de cada feature (`features/*/index.ts`), no se escriben como texto. | Renombrar una etiqueta no puede desincronizar la invalidación del `fetch` que la usa. | `features/revalidation/catalog.ts` |
| Secreto en cabecera y no en el cuerpo, con SHA-256 y `timingSafeEqual`. | Evita fugas por tiempo y por logs del cuerpo (FR-002). | research R5 (`features/revalidation/auth.ts`) |
| Rutas `pages` limitadas a una lista blanca de rutas fijas y patrones de detalle. | Una ruta arbitraria permitiría forzar renders a voluntad (vector de denegación de servicio). | `features/revalidation/paths.ts` |
| Puerto `Invalidator` con adaptador de Next.js. | Punto de extensión aislado por si cambian a varias instancias o a un CDN (Assumptions). | `features/revalidation/invalidator.ts` |
| Peticiones de precalentado y loopback con `fetch` nativo, no con `core/http-client.ts`. | Ese cliente apunta a `NEXT_PUBLIC_API_URL` (backend), y aquí la llamada va a la propia instancia. | plan, Complexity Tracking |
| Firma HMAC y marca de tiempo diferidas. | Requieren cambios en el backend. Se documenta como mejora futura. | `contracts/backend-integration.md` |

## Arquitectura del módulo

Archivos reales y su función:

| Archivo | Función |
| --- | --- |
| `app/api/revalidate/route.ts` | Ruta delgada: exporta `POST` y, para el resto de métodos, `methodNotAllowed` (405 con `Allow: POST`). `force-dynamic`. |
| `features/revalidation/index.ts` | Entrada pública única del módulo. |
| `features/revalidation/handler.ts` | Canal de la petición: configuración, autenticación, cuerpo, validación, servicio y mapeo de estados HTTP. |
| `features/revalidation/config.ts` | Lee `REVALIDATE_SECRET` (mínimo 32 caracteres) y `REVALIDATE_WARM_ORIGIN`. Solo servidor (`server-only`). |
| `features/revalidation/auth.ts` | Analiza `Bearer` y compara los hashes con `timingSafeEqual`. |
| `features/revalidation/body.ts` | Lee el cuerpo con límite de 16 384 bytes y exige `application/json`. |
| `features/revalidation/schema.ts` | Validación Zod estricta (`strictObject`), deduplicación y límite de 50 entradas. |
| `features/revalidation/paths.ts` | Normaliza las rutas de `pages`, aplica la lista blanca y construye la ruta de detalle por familia y uid. |
| `features/revalidation/types.ts` | Tipos del módulo: `ContentTarget`, `CatalogEntry`, `ResolvedEntry`, `EntryOutcome`, `RevalidationResult` y los puertos. |
| `features/revalidation/catalog.ts` | Catálogo de 17 identificadores: etiquetas, páginas fijas y familias que no se pueden precalentar. |
| `features/revalidation/service.ts` | Expande las entradas, invalida cada una de forma aislada y, si se pidió precalentar, ejecuta el loopback y el precalentado. |
| `features/revalidation/invalidator.ts` | Adaptador de Next.js: `revalidateTag(tag, { expire: 0 })` y `revalidatePath(path)`. |
| `features/revalidation/self-invalidate.ts` | Cliente del loopback a `POST /api/revalidate` de la misma instancia, con la cabecera `x-revalidate-parent-id`. |
| `features/revalidation/warm.ts` | Precalentado: concurrencia 3, límite por página de 10 s, límite total de 25 s y clasificación por `x-nextjs-cache`. |
| `features/revalidation/log.ts` | Una línea JSON por entrada y por petición. Nunca registra el secreto ni la cabecera `Authorization`. |
| `shared/components/revalidate-on-visible.tsx` | Envoltorio `"use client"` de `useRevalidateOnVisible`, que devuelve `null`. Se monta en las páginas que no tenían refresco (FR-018). |

```mermaid
flowchart LR
  B["Backend (Django)"] -->|POST /api/revalidate| R["app/api/revalidate/route.ts"]
  R --> H["features/revalidation/handler.ts"]
  H --> C["config.ts y auth.ts"]
  H --> P["body.ts y schema.ts"]
  H --> S["service.ts"]
  S --> K["catalog.ts y paths.ts"]
  S --> I["invalidator.ts (revalidateTag y revalidatePath)"]
  S --> L["self-invalidate.ts (loopback)"]
  S --> W["warm.ts (precalentado)"]
  S --> G["log.ts"]
  X["features de contenido (client.ts)"] -.->|fetch con next.tags| K
  M["shared/components/revalidate-on-visible.tsx"] --> V["shared/hooks/use-revalidate-on-visible.ts"]
```

## Modelo de datos y contratos

### Tipos principales

El cuerpo de la notificación (`RevalidationNotification`) tiene tres campos: `targets`, `pages` y `warm`. Cada elemento de `targets` es un `ContentTarget`, que se discrimina por `content` y lleva parámetros solo cuando el identificador los necesita.

```mermaid
classDiagram
  direction LR
  class RevalidationNotification {
    +ContentTarget[] targets
    +string[] pages
    +boolean warm
  }
  class ContentTarget {
    <<abstract>>
    +ContentId content
  }
  class ParameterlessTarget
  class FamilyTarget {
    +AuctionFamily family
  }
  class DetailTarget {
    +AuctionFamily family
    +string uid
  }
  class CollectionTarget {
    +CollectionSlug collection
  }
  class CompanyTarget {
    +number companyId
  }
  class ContentId {
    <<enumeration>>
  }
  class AuctionFamily {
    <<enumeration>>
    online
    sealed
    multiple
  }
  class CollectionSlug {
    <<enumeration>>
    seminuevos
    siniestrados
    today
  }
  note for ContentId "17 identificadores: about, terms, participate, social-support, contact, register, register-occupations, want-to-sell, complaints-book, blog-partner-logos, home-listings, auction-testimonials, auction-list, auction-filters, auction-detail, auction-collection, auction-company"
  RevalidationNotification "1" o-- "1..50" ContentTarget
  ContentTarget <|-- ParameterlessTarget
  ContentTarget <|-- FamilyTarget
  ContentTarget <|-- DetailTarget
  ContentTarget <|-- CollectionTarget
  ContentTarget <|-- CompanyTarget
  ContentTarget --> ContentId
  FamilyTarget --> AuctionFamily
  DetailTarget --> AuctionFamily
  CollectionTarget --> CollectionSlug
```

Los puertos que aíslan el efecto lateral son `Invalidator` (expira una entrada), `SelfInvalidator` (llama al propio endpoint con `warm: false`) y `PageFetcher` (la función `fetch` en producción). Los tipos viven en `features/revalidation/types.ts`.

### Del catálogo a etiquetas y páginas

Cada identificador del catálogo (`features/revalidation/catalog.ts`) produce tres cosas: las etiquetas de caché que expira, las páginas fijas que se pueden precalentar y las familias de páginas que no tienen dirección fija.

```mermaid
flowchart LR
  T["ContentTarget (content y params)"] --> E["CATALOG[content]"]
  E --> TG["tags: etiquetas de caché"]
  E --> FP["fixedPages: rutas fijas (precalentables)"]
  E --> FA["families: páginas sin dirección fija (not_warmable)"]
  TG --> RT["revalidateTag etiqueta con expire 0"]
  FP --> RP["precalentado de cada ruta"]
  FA --> NW["notWarmable en la respuesta"]
```

Ejemplos de la tabla de `contracts/catalog.md`:

| `content` | Parámetros | Etiqueta expirada | Páginas precalentables | Ventana de la lectura |
| --- | --- | --- | --- | --- |
| `terms` | ninguno | `terms-content` | `/terminos-y-condiciones` | 3600 s |
| `home-listings` | ninguno | `home-listings` | `/`, `/subastas`, `/subastas-sobre-cerrado`, `/subastas-multiples`, `/subastas-del-dia`, `/vehiculos-seminuevos`, `/vehiculos-siniestrados` | 60 s |
| `auction-list` | `family` | `auctions:{family}:list` | página de lista de la familia y `/sitemap.xml` | 60 s |
| `auction-detail` | `family`, `uid` | `auction:{family}:{uid}` | detalle de la familia y uid | 60 s |
| `auction-testimonials` | ninguno | `auctions:comments` | ninguna (`not_warmable`: cada detalle de subasta) | 3600 s |
| `auction-company` | `companyId` | `auctions:company:{companyId}` | ninguna (`/api/auctions/company/{id}` es dinámico) | 300 s |

Las páginas `pages` aceptan solo rutas fijas (17 entradas, por ejemplo `/`, `/quienes-somos`, `/contacto/gracias`) o los patrones `/subastas/{uid}`, `/subastas-sobre-cerrado/{uid}` y `/subastas-multiples/{uid}`. Una entrada de `pages` solo rehace su propio render y no refresca datos compartidos. Por eso la vía preferida son los identificadores de contenido.

Las rutas `/admin/**`, `/en-vivo/**`, `/sala-subasta-multiple/**`, `/auth/**`, `/api/**` y los datos por visitante quedan fuera (FR-013). Se rechazan con 400 aunque se escriban en mayúsculas o codificadas en porcentaje.

### Endpoint

`POST /api/revalidate` con `Authorization: Bearer <REVALIDATE_SECRET>` y `Content-Type: application/json`. Ejemplo de cuerpo:

```json
{
  "targets": [
    { "content": "terms" },
    { "content": "auction-detail", "family": "online", "uid": "3f0c2a8e-5b1d-4c6f-9a7e-2d4b8c1e0f9a" }
  ],
  "pages": ["/quienes-somos"],
  "warm": false
}
```

Orden de comprobaciones (`contracts/revalidate-api.md`): método (405), configuración (500 `misconfigured`), credencial (401), tamaño del cuerpo (413), formato y esquema (400) y, solo después, invalidación. Nada se invalida si falla una comprobación anterior.

| Estado | Cuándo | ¿Reintentar el backend? |
| --- | --- | --- |
| 200 | Ninguna entrada falló. | No |
| 207 | Algunas entradas fallaron (`status: partial`). | Sí, solo las fallidas |
| 400 | Entrada inválida (`issues` indica la ruta del error). | No, corregir el origen |
| 401 | Credencial ausente o incorrecta. Incluye `WWW-Authenticate: Bearer`. | No, corregir el secreto |
| 405 | Método distinto de POST. Incluye `Allow: POST`. | No |
| 413 | Cuerpo mayor de 16 384 bytes. | No, dividir la notificación |
| 500 | Configuración incorrecta, todas las entradas fallaron o error inesperado. | Sí, con retroceso limitado |

Cada respuesta incluye `X-Request-Id` y `Cache-Control: no-store`. El campo `entries` lista cada entrada con su `outcome`, sus `tags`, sus `pages` (si hubo precalentado) y su `durationMs`.

Las operaciones son idempotentes: repetir una notificación expira las mismas etiquetas y, con `warm: true`, vuelve a renderizar las mismas páginas.

### Variables de entorno

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `REVALIDATE_SECRET` | Sí | Secreto compartido, de al menos 32 caracteres aleatorios. Solo servidor. Nunca `NEXT_PUBLIC_` ni en el repositorio. Si falta o es corto, el endpoint responde 500. |
| `REVALIDATE_WARM_ORIGIN` | No | Origen para el precalentado y el loopback. Por defecto `http://127.0.0.1:{PORT}`. Solo `http(s)`, sin ruta, query ni credenciales. Si es inválido, el endpoint responde 500. |

Ambas están en la tabla de variables de la constitución (`.specify/memory/constitution.md`).

## Flujos principales

### Notificación sin precalentado

```mermaid
sequenceDiagram
  participant B as Backend
  participant R as Route Handler
  participant H as handler.ts
  participant S as service.ts
  participant N as Next cache
  B->>R: POST /api/revalidate con Bearer y JSON
  R->>H: handleRevalidationRequest
  H->>H: lee config y compara el Bearer
  H->>H: lee cuerpo y valida con Zod
  H->>S: runRevalidation warm false
  loop cada entrada
    S->>N: revalidateTag etiqueta con expire 0
    S->>N: revalidatePath si hay paginas
  end
  S-->>H: entradas con outcome invalidated
  H-->>B: 200 con entries y requestId
```

### Notificación con precalentado (`warm: true`)

Next aplica la invalidación al terminar el handler. Por eso, antes de renderizar, el handler hace un loopback a sí mismo con `warm: false`. Cuando esa respuesta llega, la caché ya está caducada y el precalentado puede leer contenido nuevo.

```mermaid
sequenceDiagram
  participant B as Backend
  participant H as Handler externo
  participant L as Loopback interno
  participant N as Next cache
  participant W as Precalentado
  B->>H: POST warm true
  H->>H: valida y comprueba que no es loopback
  H->>L: POST warm false con x-revalidate-parent-id
  L->>N: revalidateTag y revalidatePath
  N-->>L: invalidacion aplicada al terminar
  L-->>H: 200 con entries invalidated
  H->>W: fetch de cada ruta fija invalidada (max 3 a la vez)
  W->>N: GET ruta con cache no-store
  N-->>W: x-nextjs-cache MISS o REVALIDATED o DYNAMIC
  W-->>H: regenerated o regeneration_failed por ruta
  H-->>B: 200 o 207 con outcome por entrada
```

Reglas de precalentado:

- Límite de 3 renders concurrentes, 10 s por página y 25 s en total (FR-010). Las páginas que no empiezan antes del límite total se marcan como `deadline_exceeded`.
- Un fallo de precalentado no revierte la invalidación. El resultado sigue siendo `invalidated` y la página queda como `regeneration_failed` con su motivo.
- Si el loopback falla, las entradas se invalidan igualmente en el mismo proceso y se responden como `invalidated` con `warmSkipped: "loopback_failed"`.
- Una entrada sin páginas fijas (por ejemplo `auction-testimonials`) queda como `not_warmable`.

### Notificación con una entrada fallida

```mermaid
sequenceDiagram
  participant B as Backend
  participant S as service.ts
  participant N as Next cache
  participant G as log.ts
  B->>S: targets terms y auction-detail
  S->>N: expira terms-content
  N-->>S: ok
  S->>N: expira auction tag
  N-->>S: lanza excepcion
  S->>G: logEntry terms invalidated
  S->>G: logEntry auction-detail failed invalidate_error
  S-->>B: 207 status partial con cada entrada
```

Cada entrada se procesa aunque la anterior falle (FR-009). El estado global es `success` si ninguna falla, `failure` si fallan todas y `partial` en el resto.

### Visitantes con la página abierta

La parte del visitante no pasa por el endpoint. Las páginas de contenido montan `RevalidateOnVisible`, que llama a `useRevalidateOnVisible` (`shared/hooks/use-revalidate-on-visible.ts`). Al navegar de nuevo, o al volver a la pestaña tras más de 60 s oculta, la página se vuelve a pedir al servidor. Las páginas de listado y de detalle ya usaban `VisibilityRefresh` (015); la página de colecciones lo monta con la misma finalidad (tarea T044).

## Pruebas

| Ubicación | Qué cubre |
| --- | --- |
| `features/revalidation/__tests__/` (18 archivos) | Autenticación, cuerpo, esquema, catálogo, rutas, precalentado, invalidación, servicio, loopback, registro, aislamiento de salas en vivo y de caché de sala, y los manejadores de éxito, rechazo y precalentado. |
| `e2e/revalidation/revalidation.prod.spec.ts` (con `playwright.revalidation.config.ts`) | Flujo de extremo a extremo sobre `next build && next start` en el puerto 3100: cabeceras de caché, precalentado y rechazos. Se ejecuta con `test:e2e:revalidation`. |

Según la tarea T050 de `tasks.md`, la ejecución contra producción registró 4 de 4 pruebas en verde. La captura manual de cURL y una línea de log de ejemplo no se completaron. El plan exige ≥ 80 % de cobertura para `features/revalidation`.

## Estados

El módulo no tiene estados de interfaz. Cada entrada tiene un resultado final: `invalidated`, `regenerated`, `regeneration_failed`, `not_warmable` o `failed`.

## Historial de cambios

- **2026-11-24:** especificación creada y aclarada. Decisiones del propietario: un solo contenedor sin CDN, `/admin`, salas en vivo y sala de subasta múltiple fuera de alcance, identificador `profile-avatars` eliminado y retorno a la pestaña en lugar de sondeo (FR-018).
- **2026-11-24:** la ampliación de las ventanas editoriales de 3600 s a 21600 s (T051) queda **aplazada** por el propietario hasta que la integración con el backend funcione de forma estable en producción.
- **Sin fecha en la especificación:** `contracts/backend-integration.md` documenta la autenticación estática por Bearer y deja la firma HMAC con marca de tiempo como mejora futura, no implementada.

## Artefactos SpecKit

- [spec.md](/artefactos/036-revalidacion-contenido/spec)
- [plan.md](/artefactos/036-revalidacion-contenido/plan)
- [research.md](/artefactos/036-revalidacion-contenido/research)
- [data-model.md](/artefactos/036-revalidacion-contenido/data-model)
- [quickstart.md](/artefactos/036-revalidacion-contenido/quickstart)
- [tasks.md](/artefactos/036-revalidacion-contenido/tasks)
- [contracts/revalidate-api.md](/artefactos/036-revalidacion-contenido/contracts/revalidate-api)
- [contracts/catalog.md](/artefactos/036-revalidacion-contenido/contracts/catalog)
- [contracts/backend-integration.md](/artefactos/036-revalidacion-contenido/contracts/backend-integration)
- [guia-backend-revalidacion.md](/artefactos/036-revalidacion-contenido/guia-backend-revalidacion)
- [evidence-t050.md](/artefactos/036-revalidacion-contenido/evidence-t050)
