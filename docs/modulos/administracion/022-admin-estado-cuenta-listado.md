---
id: 022-admin-estado-cuenta-listado
title: 022 · Mi estado de cuenta
sidebar_label: 022 · Estado de cuenta
description: Página privada `/admin/estado-cuenta/listado` con saldos, operaciones buscables y paginadas, y aviso de suspensión.
---

# 022 · Mi estado de cuenta

> **Estado:** Implementado · **Rutas:** `/admin/estado-cuenta/listado` (redirecciones desde `/admin/estado-cuenta` y sus hijos) · **Carpeta de código:** `features/account-statement`

## Resumen

`/admin/estado-cuenta/listado` muestra al postor autenticado su estado de cuenta: los tres saldos (Saldo Contable, Saldo Disponible y Saldo Garantía) y el listado de sus operaciones, con número de comprobante, descripción, fecha e importe en USD. Reemplaza la pantalla "Mi estado de cuenta" de la aplicación Angular heredada.

Según el ancho de pantalla, las operaciones se muestran de dos formas:

- **Desde 992 px:** una tabla con paginador (30 filas por página, "1 – 30 de N" y botones anterior y siguiente).
- **Debajo de 992 px:** tarjetas con un enlace "Ver más" que añade la siguiente página.

Si la cuenta está suspendida, aparece una barra roja sobre el encabezado con la fecha de fin de suspensión tal como la envía el backend. Al pie de la lista, una nota explica cómo recargar el saldo.

El estado de la página (número de página y texto de búsqueda) vive en la URL (`?page=N&search=Q`), así la página se renderiza en el servidor, se puede compartir y el botón "atrás" funciona. La página no tiene modo mock: todas las lecturas van a la API real con el token de la cookie `httpOnly`.

## Historias de usuario y requisitos clave

- **US1 (P1), ver mis saldos y mis operaciones:** título "Mi estado de cuenta", subtítulo "Resumen claro de tus movimientos y saldo actual.", tres saldos y la lista de operaciones, de la más reciente a la más antigua tal como la devuelve el backend.
- **US2 (P1), invitados enviados al login:** igual que en 021. `/admin/estado-cuenta` y cualquier hijo desconocido llevan a `/admin/estado-cuenta/listado`.
- **US3 (P2), buscar:** el campo "Buscar..." filtra tras 500 ms sin escribir. Una búsqueda nueva vuelve a la página 1.
- **US4 (P2), paginar o cargar más:** el paginador de la tabla y "Ver más" en las tarjetas piden la página por número.
- **US5 (P3), cómo recargar saldo:** nota "¿No tienes saldo disponible?" con tres opciones, un botón al video de ayuda (nueva pestaña) y el enlace a `/admin/recargar-saldo`.

Requisitos funcionales clave (condensados de `spec.md`):

| Requisito | Resumen |
|---|---|
| FR-003 | Título `Estado de cuenta | Pasa La Posta`, `noindex, nofollow`, fuera del sitemap. |
| FR-005 | Barra "Cuenta suspendida hasta el:" solo si `sanction_end` es un texto no vacío. `is_sanctioned` no se consulta. |
| FR-006 | Saldos con `USD` y dos decimales; un valor no numérico se muestra como `USD --`. |
| FR-007 | Búsqueda con retardo de 500 ms, sin espacios en blanco, máximo 100 caracteres. |
| FR-008 | Tabla desde 992 px con columnas "N° de comprobante", "Descripción", "Fecha" e "Importe USD". Sin ordenación ni acciones por fila. |
| FR-010 | Tamaño de página 30. Búsqueda con `replace` en el historial; cambio de página con `push`. Una página fuera de rango muestra la página 1. |
| FR-011 | Las tarjetas empiezan en la página de la URL y "Ver más" continúa desde la última cargada. |
| FR-012 | Descripción como HTML saneado; importe con dos decimales. |
| FR-013 | Lista vacía: "No hay resultados". Error de carga: mensaje con "Reintentar", sin ocultar encabezado, búsqueda ni saldos. |
| FR-014 | La nota enlaza a `www.viabcp.com` y a `/admin/recargar-saldo`. Los enlaces externos abren en nueva pestaña con `rel="noopener noreferrer"`. |
| FR-015 | Lecturas en el servidor con el token de la cookie; la página privada evita la caché de datos compartida. |
| FR-016 | El modo de la API se decide con `ACCOUNT_STATEMENT_API_MODE`; esa parte del spec está superada (ver "Historial de cambios"). |
| FR-017 | Lectura tolerante del payload: números o cadenas decimales, claves ausentes, `count` ausente (se deriva de las filas). |
| FR-019 | Las Server Actions validan página (entero mayor o igual a 2) y texto de búsqueda; cierran la sesión ante 401 o 403. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
|---|---|---|
| Estado en la URL (`?page=N&search=Q`). | Página compartible, renderizada en el servidor y con historial. | [research R4](/artefactos/022-admin-estado-cuenta-listado/research) |
| Tabla y tarjetas se renderizan ambas; el CSS muestra una. | Evita un desajuste de hidratación al cruzar los 992 px. | [spec.md, Resolved](/artefactos/022-admin-estado-cuenta-listado/spec) |
| "Ver más" pide la página por número mediante una Server Action, nunca siguiendo una URL `next` del payload. | El legado seguía URLs absolutas del backend; así no se confía en ellas. | [research R6](/artefactos/022-admin-estado-cuenta-listado/research) |
| Un 404 de página mayor que 1 se trata como "página fuera de rango" y se muestra la página 1. | Un enlace antiguo no debe mostrar una pantalla de error. | [spec.md, Clarifications](/artefactos/022-admin-estado-cuenta-listado/spec) |
| Descripciones saneadas con `sanitizeRichText`. | El backend envía HTML; nunca se inyecta sin filtrar. | [research R7](/artefactos/022-admin-estado-cuenta-listado/research) |
| Importes con `Intl.NumberFormat("es-PE")` de dos decimales. | Paridad con el pipe `number:'1.2-2'` del legado. | [research R8](/artefactos/022-admin-estado-cuenta-listado/research) |
| Error visible con "Reintentar" en lugar de un giro infinito. | El legado dejaba el spinner indefinidamente. | [spec.md, Resolved](/artefactos/022-admin-estado-cuenta-listado/spec) |

## Arquitectura del módulo

Ruta y capa de página:

- `app/(admin)/admin/estado-cuenta/listado/page.tsx`: Server Component. Normaliza `searchParams` con `parseStatementQuery`, lee la sesión, llama a `loadStatementPage` y renderiza `StatementPage`. Un `unauthorized` redirige a `/api/auth/expired`.
- `app/(admin)/admin/estado-cuenta/listado/loading.tsx`: esqueleto de la página completa.
- `next.config.ts` (`redirects()`): `/admin/estado-cuenta` y `/admin/estado-cuenta/:slug` (y sus rutas hijas) redirigen a `/admin/estado-cuenta/listado`. La regla de `listado/:rest+` evita bucles.

Feature `features/account-statement`:

- `index.ts` (público) y `server.ts` (solo servidor; `loadStatementPage`).
- `client.ts`: `fetchBalance` (`GET /billing/balance/`) y `fetchOperations` (`GET /billing/operations/?page=&search=`).
- `actions.ts`: Server Action `loadMoreOperations({ page, search })`.
- `lib/query.ts` (`parseStatementQuery`, `statementHref`), `lib/mappers.ts` (sanción, operaciones y saneado de la descripción), `lib/money.ts` (formato), `lib/range.ts` (rango "a – b de N").
- `constants.ts`: `STATEMENT_PATH`, `PAGE_SIZE = 30`, `MAX_SEARCH_LENGTH = 100`, `SEARCH_DEBOUNCE_MS = 500`, textos, `BCP_URL` y `RECHARGE_PATH`.
- `components/`: `statement-page.tsx`, `statement-navigation.tsx`, `balance-chips.tsx`, `sanction-bar.tsx`, `search-box.tsx`, `operations-view.tsx`, `operations-table.tsx`, `operations-cards.tsx`, `operation-card.tsx`, `pager.tsx`, `list-pending.tsx`, `recharge-note.tsx`, `statement-error.tsx`, `statement-skeleton.tsx`, `statement-layout.ts`.
- `metadata.ts` y `types.ts`.

```mermaid
flowchart LR
  R["page.tsx (listado)"] --> Q["parseStatementQuery"]
  R --> S["server.ts loadStatementPage"]
  S --> C["client.ts"]
  C --> B["GET /billing/balance/"]
  C --> O["GET /billing/operations/"]
  R --> P["StatementPage"]
  P --> SB["SanctionBar"]
  P --> BC["BalanceChips"]
  P --> SR["SearchBox"]
  P --> NV["StatementNavigation"]
  NV --> OV["OperationsView"]
  OV --> OT["OperationsTable y Pager"]
  OV --> OC["OperationsCards"]
  NV --> A["actions.ts loadMoreOperations"]
  P --> RN["RechargeNote"]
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
  B->>X: GET /admin/estado-cuenta/listado?page=2
  alt sin sesión
    X-->>B: 307 /auth/login?returnUrl=...
  else con cookie
    X->>P: continúa
    P->>P: parseStatementQuery
    P->>S: loadStatementPage(token, query)
    par saldo
      S->>A: GET /billing/balance/
    and operaciones
      S->>A: GET /billing/operations/?page=2
    end
    A-->>S: saldo y página de operaciones
    alt 401 o 403
      S-->>P: unauthorized
      P-->>B: redirect /api/auth/expired
    else éxito o fallo parcial
      S-->>P: datos (saldo "--" si falla)
      P-->>B: HTML de la página
    end
  end
```

### Buscar

La búsqueda escucha el evento `input` (incluye pegado y autocompletado), espera 500 ms y reemplaza la entrada del historial con la nueva URL.

```mermaid
sequenceDiagram
  participant U as Usuario
  participant SB as SearchBox
  participant N as StatementNavigation
  participant R as Router
  U->>SB: escribe "abc"
  SB->>SB: espera 500 ms sin cambios
  SB->>N: texto "abc" sin espacios
  N->>R: replace ?search=abc (sin page)
  R-->>U: lista de la página 1 filtrada
```

### Ver más en tarjetas

```mermaid
sequenceDiagram
  participant U as Usuario
  participant C as OperationsCards
  participant A as loadMoreOperations
  participant API as API
  U->>C: pulsa Ver más
  C->>C: muestra Procesando y bloquea el botón
  C->>A: loadMoreOperations(page siguiente, search)
  A->>API: GET /billing/operations/?page=N
  alt éxito
    API-->>A: filas
    A-->>C: página con filas nuevas
    C-->>U: agrega las tarjetas
  else fallo
    A-->>C: error
    C-->>U: mensaje de error y reintento
  end
```

## Modelo de datos y contratos

Endpoints (llamadas solo desde el servidor, con `Authorization: Bearer`):

| Método y ruta | Uso | Errores |
|---|---|---|
| `GET /billing/balance/` | Saldos y `sanction_end`. | 401 o 403: sesión caducada. Otro fallo: saldo `USD --`. |
| `GET /billing/operations/?page=N&search=Q` | Página de operaciones de 30 elementos. | 404 en página mayor que 1: página 1. 404 en página 1 o error: estado de error. |

Entidades principales (ver `data-model.md`):

- `Operation`: `{ number, description (HTML saneado), date (tal como llega), amount }`.
- `OperationsPage`: `{ operations, count, page, pageSize, hasNext }`.
- `BalanceSummary`: `{ countable, available, inWarranty, sanctionEnd }`.
- `StatementQuery`: `{ page, search }`, derivado de la URL.

### Redirecciones

| Origen | Destino | Regla |
|---|---|---|
| `/admin/estado-cuenta` | `/admin/estado-cuenta/listado` | `redirects()` en `next.config.ts`, temporal. |
| `/admin/estado-cuenta/:slug` (salvo `listado`) | `/admin/estado-cuenta/listado` | Igual; equivale al `'**'` de Angular. |
| `/admin/estado-cuenta/:slug/:rest+` | `/admin/estado-cuenta/listado` | Igual. |
| `/admin/estado-cuenta/listado/:rest+` | `/admin/estado-cuenta/listado` | Igual. |

## Estados

```mermaid
stateDiagram-v2
  [*] --> Cargando
  Cargando --> Con_datos: operaciones OK
  Cargando --> Vacio: lista sin filas
  Cargando --> Error: fallo de operaciones
  Con_datos --> Procesando: cambia página o búsqueda
  Procesando --> Con_datos
  Procesando --> Error
  Error --> Procesando: Reintentar
  Vacio --> Procesando: nueva búsqueda
```

## Pruebas

En `features/account-statement/__tests__/`:

- `mappers.test.ts`, `money.test.ts` y `range.test.ts`: lectura tolerante, importes y rangos.
- `query.test.ts`: `page` inválido, búsqueda recortada.
- `balance-chips.test.tsx` y `sanction-bar.test.tsx`: saldos y barra de sanción.
- `operations-table.test.tsx`, `operation-card.test.tsx`, `pager.test.tsx` y `statement-navigation.test.tsx`: tabla, tarjetas y navegación.
- `search-box.test.tsx`, `recharge-note.test.tsx` y `statement-skeleton.test.tsx`.

Otras pruebas: `app/(admin)/admin/estado-cuenta/listado/__tests__/loading.test.tsx` y `core/__tests__/sanitize-rich-text.test.ts` (saneado de descripciones).

## Historial de cambios

- **2026-09-25:** especificación inicial. Las aclaraciones de búsqueda con `replace`, el 404 como página fuera de rango y la regla de `sanction_end` quedaron fijadas en esa fecha.
- Las referencias a un modo mock con `ACCOUNT_STATEMENT_API_MODE` y a datos de prueba (75 operaciones, cuentas `@pasalaposta.test`) quedan como registro histórico. Según `specs/README.md`, la aplicación no tiene modo mock y su E2E debe apuntar a cuentas de QA.

## Artefactos SpecKit

- [spec.md](/artefactos/022-admin-estado-cuenta-listado/spec)
- [plan.md](/artefactos/022-admin-estado-cuenta-listado/plan)
- [research.md](/artefactos/022-admin-estado-cuenta-listado/research)
- [data-model.md](/artefactos/022-admin-estado-cuenta-listado/data-model)
- [contracts/actions.md](/artefactos/022-admin-estado-cuenta-listado/contracts/actions)
- [contracts/api.md](/artefactos/022-admin-estado-cuenta-listado/contracts/api)
- [contracts/pages.md](/artefactos/022-admin-estado-cuenta-listado/contracts/pages)
- [quickstart.md](/artefactos/022-admin-estado-cuenta-listado/quickstart)
- [tasks.md](/artefactos/022-admin-estado-cuenta-listado/tasks)
- [checklists/requirements.md](/artefactos/022-admin-estado-cuenta-listado/checklists/requirements)
