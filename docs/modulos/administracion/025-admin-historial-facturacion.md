---
id: 025-admin-historial-facturacion
title: 025 · Historial de facturación
sidebar_label: 025 · Historial de facturación
description: Página privada `/admin/historial-facturacion` con facturas y comprobantes buscables, paginados y con enlace validado al documento.
---

# 025 · Historial de facturación

> **Estado:** Implementado · **Rutas:** `/admin/historial-facturacion` (los hijos redirigen a la página principal) · **Carpeta de código:** `features/billing-history`

## Resumen

`/admin/historial-facturacion` muestra al postor autenticado el historial de sus facturas y comprobantes: número, descripción, fecha, importe en USD y, cuando existe, un enlace al documento. Reemplaza la pantalla "Historial de facturación" de la aplicación Angular heredada.

Como en el estado de cuenta (022), el listado cambia según el ancho:

- **Desde 992 px:** tabla con paginador de 30 filas.
- **Debajo de 992 px:** tarjetas con "Ver más".

El estado de búsqueda y de página vive en la URL (`?page=N&search=Q`). La página no tiene saldos, barra de sanción ni nota de ayuda; solo el encabezado, la búsqueda, el listado y el banner comunitario.

El punto de seguridad principal es el enlace al documento. El valor llega desde el backend y se valida en el servidor antes de llegar a cualquier componente: solo se acepta `https`, sin credenciales, en `pasalaposta.com`, en un subdominio suyo o en `plp-statics.s3.amazonaws.com`. Si el enlace no pasa la validación, la fila se muestra sin enlace. La página no tiene modo mock; las lecturas van a `GET /billing/invoices/` con el token de la cookie `httpOnly`.

## Historias de usuario y requisitos clave

- **US1 (P1), ver mis facturas y comprobantes:** título "Historial de facturación", subtítulo "Accede a un registro detallado de tus facturas y pagos anteriores." y la lista de documentos.
- **US2 (P1), invitados enviados al login:** igual que en 021. Cualquier hijo de `/admin/historial-facturacion` lleva a la página principal.
- **US3 (P2), buscar:** el campo "Buscar" filtra tras 500 ms. Una búsqueda nueva siempre vuelve a la página 1.
- **US4 (P2), paginar o cargar más:** igual que en 022, con "Ver más" que pide la página por número.
- **US5 (P1), documentos que se abren con seguridad:** un enlace inseguro o de un host no permitido no se muestra; los válidos abren en nueva pestaña con `rel="noopener noreferrer"`.

Requisitos funcionales clave (condensados de `spec.md`):

| Requisito | Resumen |
|---|---|
| FR-003 | Título `Historial de facturación | Pasa La Posta`, `noindex, nofollow`, fuera del sitemap. Los hijos redirigen a la página principal. |
| FR-005 | Búsqueda con retardo de 500 ms, texto recortado y limitado a 100 caracteres. |
| FR-006 | Tabla desde 992 px con columnas "N° de cuenta", "Descripción", "Fecha", "Importe USD$" y una columna de enlace. |
| FR-007 | Tarjetas debajo de 992 px; una columna, y dos desde 768 px. |
| FR-010 | Importe `USD 1,234.50` en ambas vistas. La descripción es texto plano en la tabla y HTML saneado en la tarjeta. |
| FR-012 | El enlace solo sale del campo `file` de la API, se valida en el servidor y se abre con `target="_blank"` y `rel="noopener noreferrer"`. |
| FR-013 | Lecturas en el servidor con el token de la cookie; caché de datos compartida omitida. |
| FR-014 | El modo se decide con `BILLING_API_MODE`; esa parte del spec está superada (ver historial). |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
|---|---|---|
| Solo `https`, sin credenciales ni puerto explícito, en `pasalaposta.com`, sus subdominios o `plp-statics.s3.amazonaws.com`. | El host real de las facturas nunca se observó; estos son los hosts que el sitio ya confía para medios. Un host desconocido pierde el enlace, no la fila. | `lib/document-url.ts`, constantes `DOCUMENT_HOST_SUFFIX` y `DOCUMENT_EXTRA_HOSTS`, [research R9](/artefactos/025-admin-historial-facturacion/research) |
| La validación ocurre al mapear la respuesta del servidor (antes de llegar a los componentes). | Un `javascript:` o un `http:` nunca llega a un `href`. | `lib/mappers.ts` (`resolveDocumentUrl(item.file)`) |
| Importe con un único formateador para tabla y tarjetas. | El legado daba dos formatos distintos para el mismo importe negativo; se unifica en `USD -10.00`. | [spec.md, Clarifications](/artefactos/025-admin-historial-facturacion/spec) |
| Descripción en texto plano en la tabla y saneada en la tarjeta. | Paridad con el legado; producto podrá unificarlo más adelante. | [spec.md, Clarifications](/artefactos/025-admin-historial-facturacion/spec) |
| Encabezado `h2` oculto de forma visual ("Listado de facturas y comprobantes"). | Mantener el orden de encabezados h1, h2, h3 sin cambiar el banner compartido. | [spec.md, Clarifications](/artefactos/025-admin-historial-facturacion/spec) |
| Una búsqueda nueva siempre vuelve a la página 1; "Ver más" pide el número de página, no el `next` del payload. | Evita el error del legado móvil que reutilizaba `next`. | [research R6](/artefactos/025-admin-historial-facturacion/research) |

## Arquitectura del módulo

Ruta:

- `app/(admin)/admin/historial-facturacion/page.tsx`: Server Component. Normaliza la URL, lee la sesión y llama a `loadBillingPage`. Un `unauthorized` redirige a `/api/auth/expired`.
- `app/(admin)/admin/historial-facturacion/loading.tsx`: esqueleto de la página.

Feature `features/billing-history`:

- `index.ts` (público) y `server.ts` (`loadBillingPage`).
- `client.ts`: `fetchInvoices` (`GET /billing/invoices/?page=&search=`).
- `actions.ts`: Server Action `loadMoreInvoices({ page, search })`.
- `lib/query.ts` (página y búsqueda), `lib/mappers.ts` (`mapInvoicesPage`), `lib/document-url.ts` (`resolveDocumentUrl`), `lib/money.ts` y `lib/range.ts`.
- `constants.ts`: `PAGE_SIZE = 30`, `SEARCH_PLACEHOLDER = "Buscar"`, `SEARCH_LABEL`, `downloadName` (`"Descargar comprobante <número>"`), las constantes de host y el máximo de longitud (2048).
- `metadata.ts` y `types.ts` (`Invoice`, `InvoicesPage`, `InvoicesQuery`).
- `components/`: `billing-page.tsx`, `billing-navigation.tsx`, `billing-layout.ts`, `search-box.tsx`, `invoices-view.tsx`, `invoices-table.tsx`, `invoices-cards.tsx`, `invoice-card.tsx`, `document-link.tsx`, `pager.tsx`, `list-pending.tsx`, `billing-error.tsx` y `billing-skeleton.tsx`.

```mermaid
flowchart LR
  R["historial-facturacion/page.tsx"] --> Q["lib query"]
  R --> S["server.ts loadBillingPage"]
  S --> C["client.ts fetchInvoices"]
  C --> API["GET /billing/invoices/"]
  C --> M["mappers.ts mapInvoicesPage"]
  M --> D["document-url.ts resolveDocumentUrl"]
  R --> P["BillingPage"]
  P --> SB["SearchBox"]
  P --> NV["BillingNavigation"]
  NV --> IV["InvoicesView"]
  IV --> IT["InvoicesTable y Pager"]
  IV --> IC["InvoicesCards"]
  IC --> DL["DocumentLink"]
  IT --> DL
  NV --> A["actions.ts loadMoreInvoices"]
```

## Flujos principales

### Carga de la página

```mermaid
sequenceDiagram
  participant B as Navegador
  participant X as proxy.ts
  participant P as page.tsx
  participant S as server.ts
  participant A as API
  B->>X: GET /admin/historial-facturacion
  alt sin sesión
    X-->>B: 307 /auth/login?returnUrl=...
  else con cookie
    X->>P: continúa
    P->>S: loadBillingPage(token, query)
    S->>A: GET /billing/invoices/?page=N
    alt 401 o 403
      A-->>S: rechazada
      S-->>P: unauthorized
      P-->>B: redirect /api/auth/expired
    else éxito
      A-->>S: documentos
      S->>S: valida cada enlace file
      S-->>P: página con enlaces válidos o nulos
      P-->>B: HTML de la lista
    end
  end
```

### Abrir un documento

```mermaid
sequenceDiagram
  participant U as Usuario
  participant L as DocumentLink
  participant N as Nueva pestaña
  U->>L: pulsa el icono o Descargar
  L->>N: abre href validado con noopener noreferrer
  N-->>U: documento PDF
```

Si el enlace del backend no pasó la validación, el componente no recibe `href` y no hay nada que pulsar.

### Ver más en tarjetas

```mermaid
sequenceDiagram
  participant U as Usuario
  participant C as InvoicesCards
  participant A as loadMoreInvoices
  participant API as API
  U->>C: pulsa Ver más
  C->>C: muestra Procesando y bloquea el botón
  C->>A: loadMoreInvoices(página siguiente, búsqueda)
  A->>API: GET /billing/invoices/?page=N
  alt éxito
    API-->>A: filas
    A-->>C: filas validadas
    C-->>U: agrega las tarjetas
  else fallo
    A-->>C: error
    C-->>U: mensaje y reintento
  end
```

## Modelo de datos y contratos

Endpoint:

| Método y ruta | Uso | Errores |
|---|---|---|
| `GET /billing/invoices/?page=N&search=Q` | Página de documentos (30 por página). | 401 o 403: sesión caducada. 404 en página mayor que 1: página 1. Otro fallo: error con "Reintentar". |

Entidad `Invoice`: `{ number, description (texto plano), descriptionHtml (saneado), date (tal como llega), amount, documentUrl (validado o null) }`.

Reglas del enlace (`resolveDocumentUrl`):

1. El valor debe ser una cadena no vacía de hasta 2048 caracteres.
2. Debe ser una URL absoluta con protocolo `https:`.
3. Sin usuario ni contraseña, y sin puerto explícito.
4. El host debe ser `pasalaposta.com`, un subdominio suyo o `plp-statics.s3.amazonaws.com`.

Cualquier otro caso devuelve `null` y la fila se muestra sin enlace.

### Redirecciones

No hay reglas en `next.config.ts` para esta ruta. Los hijos (`/admin/historial-facturacion/<cualquier cosa>`) se resuelven con la regla `/admin/historial-facturacion/:rest+` del mismo archivo, que redirige a la página principal con `permanent: false`.

## Estados

```mermaid
stateDiagram-v2
  [*] --> Cargando
  Cargando --> Con_datos: página OK
  Cargando --> Vacio: sin documentos
  Cargando --> Error: fallo de lectura
  Con_datos --> Procesando: cambia página o búsqueda
  Procesando --> Con_datos
  Procesando --> Error
  Error --> Procesando: Reintentar
```

## Pruebas

En `features/billing-history/__tests__/`:

- `mappers.test.ts`, `document-url.test.ts`, `money.test.ts`, `range.test.ts` y `query.test.ts`: lectura tolerante, validación de enlaces y formato.
- `invoices-table.test.tsx`, `invoice-card.test.tsx`, `document-link.test.tsx` y `pager.test.tsx`: tabla, tarjetas, enlaces y paginador.
- `billing-navigation.test.tsx`, `search-box.test.tsx` y `billing-skeleton.test.tsx`.

Ruta: `app/(admin)/admin/historial-facturacion/__tests__/loading.test.tsx`.

## Historial de cambios

- **2026-09-26:** especificación inicial. Las aclaraciones fijaron los hosts permitidos, el formato único de importes y el encabezado oculto `h2`.
- La especificación menciona un modo mock con `BILLING_API_MODE` y documentos de prueba en `/mock/billing/`. Según `specs/README.md`, la aplicación no tiene modo mock; esa parte queda como registro histórico. La lista de hosts sigue pendiente de confirmar con un listado real de facturas.

## Artefactos SpecKit

- [spec.md](/artefactos/025-admin-historial-facturacion/spec)
- [plan.md](/artefactos/025-admin-historial-facturacion/plan)
- [research.md](/artefactos/025-admin-historial-facturacion/research)
- [data-model.md](/artefactos/025-admin-historial-facturacion/data-model)
- [contracts/actions.md](/artefactos/025-admin-historial-facturacion/contracts/actions)
- [contracts/api.md](/artefactos/025-admin-historial-facturacion/contracts/api)
- [contracts/pages.md](/artefactos/025-admin-historial-facturacion/contracts/pages)
- [quickstart.md](/artefactos/025-admin-historial-facturacion/quickstart)
- [tasks.md](/artefactos/025-admin-historial-facturacion/tasks)
- [checklists/requirements.md](/artefactos/025-admin-historial-facturacion/checklists/requirements)
