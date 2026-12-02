---
id: 028-multiple-terms-conditions
title: 028 · Términos y condiciones de empresa en subastas múltiples
sidebar_label: 028 · Términos de empresa
description: El botón «Participar Ahora» de una subasta múltiple comprueba la sesión, el saldo y la aceptación diaria de los términos de la empresa antes de entrar a la sala; el listado filtrado por empresa muestra su cabecera con los términos.
---

# 028 · Términos y condiciones de empresa en subastas múltiples

> **Estado:** Implementado, con tareas abiertas (verificación visual y pruebas E2E) · **Rutas:** `/subastas-multiples` y `/subastas-multiples/[uid]` (sin rutas nuevas de página; dos Route Handlers nuevos bajo `/api/auctions/`) · **Carpeta de código:** `features/auctions` (`components/terms`, `hooks`, `lib`)

## Resumen

Este módulo lleva las subastas múltiples de `plp-fend` a la paridad con la aplicación Angular en lo relativo a los términos y condiciones de cada empresa. Antes de este cambio, «Participar Ahora» enviaba al visitante directamente a la sala. Ahora, un visitante con sesión pasa por tres comprobaciones en orden: la sesión, el saldo y la aceptación de los términos de la empresa, que solo se pide una vez por día y por empresa. Después, y solo entonces, se navega a la sala.

En el listado `/subastas-multiples`, cuando se filtra por una única empresa, el encabezado genérico se sustituye por una tarjeta con el logotipo, el nombre, la descripción y un botón para leer los términos.

:::warning[Modo de simulación retirado]
La especificación original describe un modo `mock` (`AUCTIONS_API_MODE=mock`) con fixtures y PDFs locales. Ese modo ya no existe en el código: no hay ningún módulo `features/auctions/mode.ts` ni carpeta `features/auctions/mocks`, y la variable no aparece en el repositorio. Las lecturas de la empresa (`fetchCompany`) y la comprobación de entrada (`fetchMultipleAllowed`) llaman siempre al servicio real. El propietario retiró los mocks (tareas T045 y T046 en `tasks.md`). Este documento describe el comportamiento actual; las cláusulas de mock de la especificación quedan obsoletas.
:::

## Historias de usuario y requisitos clave

- **US1 (P1) — Aceptar los términos antes de entrar:** el visitante con sesión pulsa «Participar Ahora», se comprueba su saldo, lee y acepta los términos de la empresa y entra a la sala. Al día siguiente, para la misma empresa, no se le vuelven a pedir.
- **US2 (P1) — Detención con mensaje claro:** sin saldo (o con respuesta de saldo ausente) aparece el diálogo «Saldo insuficiente»; si la comprobación falla, aparece «No se pudo validar tu participación. Inténtalo nuevamente.». En ambos casos no se abren los términos ni se navega.
- **US3 (P1) — Leer y aceptar el documento:** el diálogo muestra el PDF de la empresa, página a página, o el texto enriquecido si no hay PDF. El botón «Aceptar» se activa solo cuando el visitante llega al final del documento y marca la casilla.
- **US4 (P1) — Cabecera de empresa en el listado:** con un filtro por empresa, se muestran logotipo, nombre, descripción y el botón de términos (si la empresa tiene términos).
- **US5 (P2) — Botón mientras carga:** el botón de términos de la cabecera aparece de inmediato; si se pulsa mientras carga, queda ocupado y el diálogo se abre al llegar la respuesta.
- **US6 (P3) — Descarga anticipada:** el PDF se descarga en segundo plano al cargar el detalle o al llegar los términos de la cabecera. Un fallo no se reutiliza: la siguiente apertura vuelve a intentarlo.

Requisitos clave (condensados de `spec.md`):

- **FR-003:** el orden de las comprobaciones es sesión, saldo, aceptación y navegación. El saldo se lee en cada pulsación, aunque la aceptación de hoy ya exista.
- **FR-004 y FR-005:** saldo ausente o insuficiente, o fallo de la comprobación, bloquean la entrada con el mensaje correspondiente y no navegan.
- **FR-009:** aceptar registra la aceptación y navega una sola vez a `/sala-subasta-multiple/{slug de la empresa}`. Cerrar con la «X» no registra nada.
- **FR-011:** la aceptación se guarda por navegador y empresa, con la fecha del calendario de Lima. No contiene datos personales.
- **FR-012:** si el almacenamiento no está disponible, el visitante entra igualmente y se le volverá a preguntar en la siguiente pulsación.
- **FR-016 y FR-018:** la casilla y «Aceptar» dependen del final del documento; el diálogo tiene nombre accesible y gestiona el foco.
- **FR-017:** el HTML de los términos se sanea en el servidor antes de llegar al navegador.

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| -------- | ------ | ------ |
| El navegador descarga el PDF directamente desde la dirección que devuelve el backend, sin proxy ni lista de dominios | Paridad con Angular. Sin rutas nuevas. El host del PDF solo admite el origen `https://www.pasalaposta.com`; en otros orígenes el PDF falla y se aplica el texto o el mensaje de error | `research.md` R1 (decisión del propietario) |
| Renderizar el PDF con `pdfjs-dist` (6.4.299) en un componente cliente | Un `iframe` no permite saber si el visitante llegó al final ni ajustar el ancho. La compilación con Turbopack se verificó en la tarea T001 | `research.md` R2 |
| La clave de `localStorage` es `pasalaposta-storage.multiple.{slug}` con valor JSON de la fecha de Lima | Mantiene la aceptación al pasar de Angular a Next.js y permite que la futura sala la lea | `research.md` R4, `data-model.md` §4 |
| El saldo se consulta con `GET` sin caché (`no-store`) y la respuesta del navegador nunca incluye el token | El saldo es un dato de sesión (constitución, principio VI) | `contracts/api.md` §2, `research.md` R6 |
| La ruta de comprobación es `multiple-rooms/[slug]/allowed` y no `multiple/[uid]/...` | Next.js no admite dos nombres distintos para el mismo segmento dinámico, y aquí el valor es un slug de empresa | `research.md` R6 |
| La cabecera es un componente cliente que lee `/api/auctions/company/{id}` con TanStack Query (caché de 5 minutos) | Permite mostrar el estado de carga y compartir la caché con el flujo de participación | `research.md` R5 y R9 |
| Si el PDF falla y no hay texto, se muestra «No se pudo cargar el documento.» | Decisión del propietario. Angular deja un área vacía (MT1) | `spec.md` FR-015 |
| La aceptación es por navegador, no por cuenta | Paridad con Angular (MT6), aprobada por el propietario | `spec.md` FR-011 |

## Arquitectura del módulo

- `app/(public)/subastas-multiples/page.tsx`: página del listado. Sin cambios de metadatos.
- `app/(public)/subastas-multiples/[uid]/page.tsx`: página del detalle en ISR (60 s). Llama a `fetchAuctionDetail` y muestra `MultipleDetailPage`.
- `features/auctions/components/list/auction-list-page.tsx`: decide si mostrar `CompanyHeader`. Solo para el tipo con `companyHeader: true` (`features/auctions/kinds.ts`), con filtro de empresa y con resultados.
- `features/auctions/components/terms/company-header.tsx`: cabecera de empresa (cliente). Gestiona el estado de carga, el logotipo con `Image` (con `unoptimized`) y el botón de términos.
- `features/auctions/components/terms/company-terms-dialog.tsx`: diálogo base UI en modo `read` (cabecera) o `accept` (participación). Ignora Esc y el clic fuera en modo `accept`.
- `features/auctions/components/terms/terms-pdf-viewer.tsx`: renderiza las páginas del PDF como `canvas` con `pdfjs-dist`, importado dinámicamente. Ocupa el 65 % de la altura de la vista y no tiene capa de texto.
- `features/auctions/components/multiple/multiple-card.tsx`: al montarse, precarga el PDF de la empresa del detalle.
- `features/auctions/components/multiple/participate-button.tsx`: invitado (enlace a `/auth/login`), sin slug (inactivo) o con sesión (botón con `useParticipation`).
- `features/auctions/hooks/use-participation.ts`: máquina de estados del botón (ver [Estados](#estados)). Contiene el bloqueo por `ref` contra pulsaciones dobles.
- `features/auctions/hooks/use-company-terms.ts`: consulta `useQuery` de la empresa y la función `fetchCompanyTerms`, compartidas por la cabecera y el flujo de participación.
- `features/auctions/lib/multiple-entry.ts`: llama a `/api/auctions/multiple-rooms/{slug}/allowed`. Nunca lanza excepciones; devuelve `ok`, `guest` o `failed`.
- `features/auctions/lib/terms-acceptance.ts`: lee y escribe la aceptación en `localStorage`. Usa la fecha de Lima con `Intl`.
- `features/auctions/lib/terms-pdf-cache.ts`: caché de módulo con las descargas del PDF. Un fallo se elimina de la caché.
- `features/auctions/lib/terms.ts`: funciones puras `visibleText`, `hasTerms`, `dialogTitle` y `buttonLabel`.
- `app/api/auctions/company/[id]/route.ts`: Route Handler público de la empresa, con caché pública de 300 s.
- `app/api/auctions/multiple-rooms/[slug]/allowed/route.ts`: Route Handler de comprobación de entrada, `force-dynamic` y `private, no-store`.
- `features/auctions/client.ts` (`fetchCompany`) y `features/auctions/writes.ts` (`fetchMultipleAllowed`): llamadas al servicio. `fetchCompany` usa la caché de datos de Next durante 300 s con la etiqueta `auctions:company:{id}`. `fetchMultipleAllowed` usa `callWithSession` y envía el Bearer solo en el servidor.
- `features/auctions/detail-mappers.ts` (`mapCompanyTerms`) y `features/auctions/mappers.ts`: transforman los datos de la empresa. El HTML de los términos se sanea aquí.
- `features/auctions/constants.ts` (`TERMS_COPY`): todo el texto del módulo.
- `features/auctions/components/dialogs/alert-dialog.tsx`: diálogos «Saldo insuficiente», «Mensaje» y «Advertencia».

```mermaid
flowchart LR
  LIST["app/(public)/subastas-multiples/page.tsx"] --> LP["components/list/auction-list-page.tsx"]
  LP --> CH["components/terms/company-header.tsx"]
  CH --> UCT["hooks/use-company-terms.ts"]
  CH --> CDLG["components/terms/company-terms-dialog.tsx"]
  DET["app/(public)/subastas-multiples/[uid]/page.tsx"] --> MC["components/multiple/multiple-card.tsx"]
  MC --> PB["components/multiple/participate-button.tsx"]
  PB --> UP["hooks/use-participation.ts"]
  UP --> UCT
  UP --> ME["lib/multiple-entry.ts"]
  UP --> ACC["lib/terms-acceptance.ts"]
  UP --> CDLG
  UP --> ROOM["app/(standalone)/sala-subasta-multiple/[slug]/page.tsx"]
  CDLG --> PDFV["components/terms/terms-pdf-viewer.tsx"]
  PDFV --> PDFC["lib/terms-pdf-cache.ts"]
  UCT --> RC["app/api/auctions/company/[id]/route.ts"]
  RC --> FC["features/auctions/client.ts fetchCompany"]
  ME --> RA["app/api/auctions/multiple-rooms/[slug]/allowed/route.ts"]
  RA --> FA["features/auctions/writes.ts fetchMultipleAllowed"]
  FC --> API["Servicio de subastas (GET company)"]
  FA --> API2["Servicio de subastas (GET allowed con Bearer)"]
  PDFC --> S3["Host del PDF de términos (descarga directa)"]
  ACC --> LS["localStorage pasalaposta-storage.multiple.slug"]
```

## Flujos principales

### Pulsar «Participar Ahora» (acceptance)

El flujo sigue el orden de FR-003. La comprobación de entrada y los términos se piden solo tras pulsar el botón; un invitado no genera ninguna petición.

```mermaid
sequenceDiagram
  participant V as Visitante
  participant B as Boton Participar
  participant H as Route Handler allowed
  participant F as fetchMultipleAllowed
  participant A as Servicio de subastas
  participant C as Route Handler company
  participant D as Dialogo de aceptacion
  participant L as localStorage
  V->>B: Pulsa Participar Ahora
  B->>H: GET allowed del slug de la empresa
  H->>F: Comprobacion con Bearer en el servidor
  F->>A: GET multiple slug allowed
  A-->>F: has_balance
  F-->>H: ok con hasBalance
  H-->>B: status ok y hasBalance
  alt Sin saldo
    B-->>V: Dialogo Saldo insuficiente
  else Con saldo y aceptado hoy
    B->>V: Navega a la sala del slug
  else Con saldo y sin aceptacion hoy
    B->>C: GET company con id de la empresa
    C-->>B: Terminos saneados
    B->>D: Abre en modo aceptar y termina el estado ocupado
    V->>D: Lee hasta el final y marca la casilla
    V->>D: Pulsa Aceptar
    D->>L: Guarda la fecha de Lima para el slug
    D->>B: Acepta y navega una sola vez
    B->>V: Navega a la sala del slug
  end
```

Si la comprobación devuelve `guest`, `useSessionActions().reset()` limpia la sesión y se navega a `/auth/login`. Si el Route Handler responde 502, el diálogo «Mensaje» aparece y el botón vuelve a estar disponible. Si la lectura de la empresa falla, se usan como respaldo el texto y la dirección del PDF del propio detalle (FR-007).

### Carga de la cabecera y precarga del PDF

```mermaid
sequenceDiagram
  participant U as Visitante
  participant LP as Listado filtrado
  participant CH as Cabecera de empresa
  participant RC as Route Handler company
  participant PF as Cache de PDF
  participant S as Host del PDF
  LP->>CH: Renderiza con los datos del filtro
  CH->>RC: GET company con el id
  RC-->>CH: Nombre, logotipo, descripcion y terminos
  CH->>PF: Precarga el PDF sin credenciales
  PF->>S: fetch de la direccion terms_pdf
  S-->>PF: Bytes del PDF o error
  Note over PF,S: Un error se descarta de la cache y no se muestra
  U->>CH: Pulsa el boton mientras carga
  CH-->>U: Boton ocupado y el diálogo se abre al llegar
```

## Modelo de datos y contratos

### Endpoints

| Método y ruta | Quién lo llama | Respuestas |
| ------------- | -------------- | ---------- |
| `GET /api/auctions/company/[id]` | `useCompanyTerms` y `fetchCompanyTerms` | 200 con `CompanyTerms` y `Cache-Control` público de 300 s. 404 si el id no es un entero positivo o si la empresa no existe. 502 si falla el servicio |
| `GET /api/auctions/multiple-rooms/[slug]/allowed` | `requestMultipleEntry` (también usado por la puerta de la sala) | 200 con `{status: "ok", hasBalance}` o `{status: "guest"}`. 404 si el slug no cumple el patrón. 502 si falla el servicio |
| `GET /company/{id}/` (servicio, público) | `fetchCompany` | 404 se convierte en `empty`; otro fallo en `error` |
| `GET /multiple/{slug}/allowed/` (servicio, Bearer) | `fetchMultipleAllowed` | Se lee solo `has_balance === true`. Los campos `allowed` y `terms_enabled` se ignoran |
| URL `terms_pdf` (host S3) | `getTermsPdfData` en el navegador | Bytes del PDF. Sin CORS para otros orígenes |

Los Route Handlers devuelven el mismo `status` y `hasBalance` que el servicio. El token de sesión no aparece en ninguna respuesta.

### Tipos principales

```mermaid
classDiagram
  class CompanyTerms {
    +string name
    +string slug
    +string logoUrl
    +string description
    +string termsHtml
    +string termsTitle
    +string termsPdfUrl
  }
  class MultipleEntry {
    +string status
    +boolean hasBalance
  }
```

Los campos `logoUrl`, `description`, `termsTitle` y `termsPdfUrl` pueden ser `null`. El campo `termsHtml` es `""` cuando no hay texto. La API de la empresa no devuelve `id`: el identificador es el parámetro de la petición.

El registro de aceptación tiene la clave `pasalaposta-storage.multiple.{slug}` y el valor `JSON.stringify` de la fecha de Lima (por ejemplo, `"2026-10-12"`). La lectura acepta también la fecha sin comillas. Cualquier otro valor cuenta como no aceptado.

## Estados

`useParticipation` es la única máquina de estados real de este módulo. La cabecera de empresa tiene tres situaciones (cargando, con datos y con error) que se derivan de `useCompanyTerms`.

```mermaid
stateDiagram-v2
  [*] --> idle
  idle --> checking: pulsa con sesion
  checking --> blocked: sin saldo o comprobacion fallida o sin terminos
  checking --> entering: saldo y aceptado hoy
  checking --> terms: saldo y sin aceptacion
  checking --> idle: invitado y redireccion a login
  terms --> entering: acepta con casilla y Aceptar
  terms --> idle: cierra con la X
  blocked --> idle: cierra el aviso
  entering --> [*]: navegacion a la sala
```

El estado `busy` (`checking` o `entering`) controla `aria-busy`, el icono de carga y `pointer-events`. El bloqueo por `ref` impide pulsaciones dobles mientras está en `checking` o `entering`. Se libera al abrir el diálogo de términos, al cerrar un aviso o al cerrar el diálogo sin aceptar.

## Pruebas

Pruebas unitarias encontradas en el repositorio:

- `features/auctions/__tests__/terms-acceptance.test.ts`: fecha de Lima, clave y valor de `localStorage`.
- `features/auctions/__tests__/terms.test.ts`: funciones puras de `lib/terms.ts`.
- `features/auctions/__tests__/multiple-entry.test.ts`: `requestMultipleEntry`.
- `features/auctions/__tests__/participate-button.test.tsx`: ramas invitado, sin slug y con sesión, y el paso de datos al hook.
- `features/auctions/__tests__/terms-dialog.test.tsx`: el diálogo de términos de 015/016 (`TermsDialog`), no el diálogo de empresa.
- `features/auctions/__tests__/company-header-empty.test.tsx`: cabecera de empresa cuando la lista queda vacía.
- `features/auctions/__tests__/multiple-card-compact.test.tsx`: cuenta regresiva de la tarjeta múltiple; mockea la precarga del PDF.

No se encontraron pruebas para: `CompanyTermsDialog`, `TermsPdfViewer`, `CompanyHeader` (fuera del caso vacío), `useParticipation`, `terms-pdf-cache`, `fetchCompany`, `fetchMultipleAllowed` ni los Route Handlers `company/[id]` y `multiple-rooms/[slug]/allowed`. Tampoco existe `e2e/subastas-multiples.spec.ts`; el único spec de E2E relacionado es `e2e/sala-subasta-multiple-live.spec.ts`. Las tareas T019, T030, T039 y T042 siguen abiertas.

## Historial de cambios

- **2026-11-27** (propietario): la tarjeta de empresa de un listado filtrado por empresa recibe el mismo espaciado vertical que el encabezado por defecto (`pt-8 pb-8`, y `pt-10 pb-10` desde 992 px). Archivos: `features/auctions/components/list/auction-list-page.tsx` y `features/auctions/__tests__/company-header-empty.test.tsx`.
- **2026-11-27** (propietario): un listado filtrado por empresa que queda vacío ya no muestra el bloque de empresa; aparece el encabezado «Subastas Múltiple» con el estado «No encontramos subastas con estos filtros». Mismos archivos.
- **Fecha no registrada** (tareas T045 y T046): el propietario retiró los mocks, `AUCTIONS_API_MODE=mock` y los PDFs locales. La cláusula de simulación de la especificación queda obsoleta.

## Artefactos SpecKit

- [spec.md](/artefactos/028-multiple-terms-conditions/spec)
- [plan.md](/artefactos/028-multiple-terms-conditions/plan)
- [research.md](/artefactos/028-multiple-terms-conditions/research)
- [data-model.md](/artefactos/028-multiple-terms-conditions/data-model)
- [quickstart.md](/artefactos/028-multiple-terms-conditions/quickstart)
- [tasks.md](/artefactos/028-multiple-terms-conditions/tasks)
- [contracts/api.md](/artefactos/028-multiple-terms-conditions/contracts/api)
- [contracts/pages.md](/artefactos/028-multiple-terms-conditions/contracts/pages)
- [contracts/route-handlers.md](/artefactos/028-multiple-terms-conditions/contracts/route-handlers)
- [checklists/requirements.md](/artefactos/028-multiple-terms-conditions/checklists/requirements)

La mapa de origen de la aplicación Angular (`specs/_source-maps/multiple-terms-conditions.md`, citado como «map §n» y «MT1–MT12») está fuera de la carpeta del módulo y no se enlaza aquí.
