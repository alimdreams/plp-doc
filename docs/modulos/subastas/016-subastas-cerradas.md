---
id: 016-subastas-cerradas
title: 016 · Subastas a sobre cerrado
sidebar_label: 016 · Sobre cerrado
description: "Subastas a sobre cerrado (sobre cerrado): listado y detalle sobre el foundation de 015, oferta sellada, reserva de visita y estados de la tarjeta derecha."
---

# 016 · Subastas a sobre cerrado

> **Estado:** Implementado · **Rutas:** `/subastas-sobre-cerrado`, `/subastas-sobre-cerrado/{uid}` · **Carpeta de código:** `features/auctions` (kind `sealed`)

> **Nota de verificación:** en producción no había ninguna subasta a sobre cerrado el 2026-09-24 (MR10). Los contratos de la oferta, de la reserva y de los horarios se infirieron del código legado y no se han comprobado contra datos reales. La spec describe un backend simulado (`AUCTIONS_API_MODE`, almacén en memoria y fixtures selladas), pero en el código actual no existe ese modo: las escrituras llaman al API externo configurado en `NEXT_PUBLIC_API_URL`.

## Resumen

Las subastas a sobre cerrado son subastas en las que cada postor envía una única oferta sellada, es decir, sin ver las ofertas de los demás. Este módulo migra al Next.js las rutas `subastas-sobre-cerrado` del front Angular: el listado y el detalle de cada subasta.

El módulo no crea una carpeta nueva. Añade el tipo `sealed` a la base compartida de subastas que documenta [015-subastas](./015-subastas): el listado, los filtros, la tarjeta, el detalle y los favoritos se reutilizan. Lo que este módulo aporta es la tarjeta derecha a sobre cerrado (con cuenta atrás hasta el **cierre**), el envío de la oferta, la reserva de visita para inspeccionar los bienes y los estados que dependen de si el usuario ya ofertó, está sancionado o la subasta ya cerró.

Va dirigido a dos tipos de usuario: el visitante, que necesita ver la subasta sin iniciar sesión, y el postor con sesión, que puede ofertar y reservar visita.

## Historias de usuario y requisitos clave

- **US1 (P1), listar y filtrar:** el visitante ve el listado con el título "Subastas a sobre cerrado", la misma experiencia de filtros y scroll infinito que 015, y tarjetas con la variante sellada (sin corazón de favoritos, con "Visitas", "Ofertas" y "Participantes").
- **US2 (P1), ver el detalle:** el visitante ve la cabecera con `{visitas} visitas | {ofertas} ofertas` y el botón "Reservar visita", y la tarjeta derecha con la cuenta atrás "Finaliza en:". Los 404 y la carga del detalle siguen el patrón de 015.
- **US3 (P1), enviar una oferta sellada:** un postor con sesión, sin sanción y sin oferta previa rellena el monto (entero positivo, con prefijo `S/. ` o `USD `), un comentario opcional y acepta los términos. Tras confirmar en un diálogo, se envía exactamente una oferta y la tarjeta pasa a "OFERTA ENVIADA".
- **US4 (P2), reservar visita:** el postor con sesión abre el diálogo "AGENDA PARA LAS VISITAS", elige un horario sin cupo lleno y recibe la confirmación con el mapa y los datos de la visita.
- **US5 (P3), favoritos:** solo para postores con sesión, sobre el detalle. Las tarjetas selladas no muestran corazón.
- **US6 (P3), SEO y enlaces compartidos:** título, descripción, canónica y vista previa social propios; el listado no publica datos estructurados (FR-003).

Requisitos clave:

| Requisito | Resumen |
|---|---|
| FR-006 | La tarjeta cuenta atrás hasta el cierre y trata la subasta como cerrada a 60 s o menos del cierre. |
| FR-009 | Para usuarios con sesión se elige exactamente un estado de pie de tarjeta a partir de la sanción y de la oferta previa. |
| FR-012 | El envío exige términos aceptados y confirmación explícita; cada confirmación envía una sola oferta. |
| FR-013 | Un rechazo de validación muestra el primer mensaje del servicio; otro fallo muestra "Error al procesar datos". Los valores se conservan. |
| FR-014 | La oferta se envía desde el servidor con la sesión del usuario; el token nunca llega al navegador. |
| FR-024 | No se reproducen los defectos del legado (pie vacío para sancionados, detalle que no carga si falla el contador, `alert()` nativo, cuenta atrás redondeada hacia arriba, HTML sin sanear). |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
|---|---|---|
| Añadir `sealed` a `AUCTION_KINDS` en lugar de un módulo nuevo | Un módulo aparte duplicaría el listado, los filtros y las tarjetas. | plan.md, research R1 |
| Dividir el detalle en `AuctionDetailShell` y páginas por tipo | La columna derecha y la cabecera cambian por tipo; la izquierda es común. | research R1 |
| Derivar el pie de la tarjeta con una función pura `sealedCardState` | La elección no depende del orden de los efectos de React. | research R3 |
| Tratar la subasta como cerrada 60 s antes del cierre | Es el comportamiento de producción. | spec (MR5), research R3 |
| Formulario con React Hook Form, Zod y `react-imask` | Son las librerías que exige la constitución. | research R4 |
| Confirmación antes del envío | Evita envíos accidentales; el texto del diálogo es nuevo y está pendiente de validación de negocio. | research R4, R12 |
| Una sola llamada por confirmación (guarda con `ref` y `fieldset` deshabilitado) | Cumple SC-004 (como mucho una oferta registrada). | research R4 |
| Estado por usuario en un Route Handler sin caché (`force-dynamic`, `no-store`) | El ISR del detalle no puede cachear sesión ni sanción. | research R2, R7 |
| Reserva enviada a `/products/{uid}/visit-reservation/` | Paridad con producción, aunque los horarios vengan de `/sealed/`. | research R6, MR3 |
| Diálogos compartidos en lugar de `alert()` | Cumple FR-024. | spec |
| Botón "Reservar visita" en lugar del enlace de WhatsApp de 015 | Así lo muestra producción en subastas selladas. | spec US2, `book-visit-button.tsx` |
| Límite de 1000 caracteres en el comentario | Acota la entrada del Server Action; producción no tenía límite. | `OFFER_COMMENT_MAX`, research R12 (pendiente) |

## Arquitectura del módulo

Archivos reales del módulo:

| Archivo | Rol |
|---|---|
| `app/(public)/subastas-sobre-cerrado/page.tsx` | Listado (dinámico): filtros de la URL, primera página y banner de registro. |
| `app/(public)/subastas-sobre-cerrado/[uid]/page.tsx` | Detalle (ISR de 60 s, `revalidate = 60`). Un uid no válido o un 404 llaman a `notFound()`. |
| `app/(public)/subastas-sobre-cerrado/[uid]/error.tsx` | Error del detalle, reutilizado desde 015. |
| `app/api/auctions/sealed/[uid]/viewer/route.ts` | Estado por usuario: favorito, oferta previa y sanción. |
| `app/api/auctions/sealed/[uid]/schedules/route.ts` | Horarios de visita y requisitos del usuario con sesión. |
| `app/api/auctions/sealed/[uid]/visit/route.ts` | Registro de visita (fire-and-forget, siempre 204). |
| `app/api/auctions/[slug]/list/route.ts` | Paginación del listado (de 015; resuelve `sealed` por la configuración del kind). |
| `features/auctions/kinds.ts` | Configuración `AUCTION_KINDS.sealed`. |
| `features/auctions/constants.ts` | `SEALED_COPY` (textos) y `OFFER_COMMENT_MAX = 1000`. |
| `features/auctions/actions.ts` | Server Actions `submitSealedOffer` y `reserveVisit`. |
| `features/auctions/sealed-writes.ts` | Llamadas al API externa con la sesión (solo servidor). |
| `features/auctions/lib/sealed-card-state.ts` | `sealedCardState` y `showWinner` (funciones puras). |
| `features/auctions/lib/sealed-offer-schema.ts` | Esquema Zod de la oferta y opciones de la máscara de monto. |
| `features/auctions/lib/visit-info.ts` | `mapVisitInfo` y `visibleSlots` (funciones puras, no lanzan excepciones). |
| `features/auctions/hooks/use-sealed-viewer.ts` | Consulta del estado por usuario. |
| `features/auctions/hooks/use-sealed-offer.ts` | Máquina de estados de la oferta. |
| `features/auctions/hooks/use-visit-info.ts` | Consulta de horarios y mutación de reserva. |
| `features/auctions/components/sealed/sealed-detail-page.tsx` | Página servidor del detalle sellado. |
| `features/auctions/components/sealed/sealed-card.tsx` | Tarjeta derecha (cliente): elige el pie según el estado. |
| `features/auctions/components/sealed/sealed-offer-form.tsx` | Formulario de oferta (cliente). |
| `features/auctions/components/sealed/sealed-footers.tsx` | Pies "OFERTA ENVIADA", "Subasta cerrada", "CUENTA SUSPENDIDA" y bloque del ganador. |
| `features/auctions/components/sealed/book-visit-button.tsx` | Botón "Reservar visita" (cliente): alerta para invitados o diálogo. |
| `features/auctions/components/sealed/visit-reservation-dialog.tsx` | Diálogo de horarios, confirmación y vista de agradecimiento. |
| `features/auctions/components/sealed/visit-slot-item.tsx` | Fila de un horario. |

Piezas compartidas de 015 que 016 usa o generaliza:

| Pieza de 015 | Qué cambia en 016 |
|---|---|
| `AuctionDetailPage` | Se divide en `AuctionDetailShell` (galería, paneles, testimonios, promociones, contador de visitas) más las páginas por tipo. El resultado de 015 no cambia. |
| `DetailHeader` / `DetailStats` | Aceptan `bookVisitSlot` y `layout="sealed"` (`{visitas} visitas \| {ofertas} ofertas`). |
| `RightCard`, `GuestCard`, `Countdown` | `GuestCard` recibe el título de cuenta atrás (`Finaliza en:`). `toSealedCardAuction` añade el ganador. |
| `useCountdown` | Para `sealed`, el estado `started` significa cerrada. |
| `postVisit`, `VisitTracker`, `viewerQueryKey` | Reciben el kind o el slug (`sealed`). |
| `FavoriteButton` / `useFavoriteToggle` | El destino `viewer` lleva el slug, para actualizar la caché sellada. |
| `auctionListMetadata`, `auctionDetailMetadata`, `getAuctionSitemapEntries` | Reciben el kind; el listado no publica JSON-LD. |
| `AlertDialog`, `TermsDialog`, `RequirementsDialog`, `LocationMap` | Se reutilizan sin cambios. |

Diagrama de colaboración entre página, componentes, hooks, acciones, Route Handlers y el API externo:

```mermaid
flowchart LR
  PL["app/(public)/subastas-sobre-cerrado/page.tsx"] --> LP["AuctionListPage kind sealed"]
  PD["app/(public)/subastas-sobre-cerrado/[uid]/page.tsx"] --> SDP["SealedDetailPage"]
  SDP --> SHELL["AuctionDetailShell (015)"]
  SDP --> SC["SealedCard (cliente)"]
  SDP --> BVB["BookVisitButton (cliente)"]
  SC --> UV["useSealedViewer"]
  SC --> UO["useSealedOffer"]
  UO --> ACT["submitSealedOffer"]
  BVB --> VRD["VisitReservationDialog"]
  VRD --> UVI["useVisitInfo"]
  VRD --> URV["useReserveVisit"]
  URV --> RV["reserveVisit"]
  UV --> H1["Route Handler viewer"]
  UVI --> H2["Route Handler schedules"]
  ACT --> SW["sealed-writes.ts"]
  RV --> SW
  H1 --> SW
  H2 --> SW
  SW --> API["API externa NEXT_PUBLIC_API_URL"]
```

## Flujos principales

### Carga del detalle

El detalle se sirve desde ISR para todos los visitantes. Las partes por usuario se cargan después, en el navegador.

```mermaid
sequenceDiagram
  participant N as Navegador
  participant S as Servidor
  participant A as API externa
  N->>S: GET /subastas-sobre-cerrado/uid
  S->>A: GET sealed uid detalle (cache 60 s)
  S->>A: GET comentarios de producto
  A-->>S: detalle y testimonios
  S-->>N: HTML con cabecera, paneles y tarjeta en estado de carga
  N->>S: POST /api/auctions/sealed/uid/visit
  S->>A: POST sealed uid visit
  opt Sesion iniciada
    N->>S: GET /api/auctions/sealed/uid/viewer
    S->>A: GET sealed uid detalle con Bearer
    S->>A: GET estado de cuenta
    A-->>S: liked, warranty y sancion
    S-->>N: viewer sin token
  end
```

La cuenta atrás y el estado del pie se calculan en el navegador. Un invitado no hace ninguna petición por usuario. Si falla el contador de visitas, el detalle se muestra igual (FR-004).

### Envío de la oferta

```mermaid
sequenceDiagram
  participant N as Navegador
  participant S as Servidor
  participant A as API externa
  N->>N: Validar monto y comprobar términos
  N->>N: Mostrar confirmación con el monto
  N->>S: submitSealedOffer con uid y entrada
  S->>S: Validar uid y sealedOfferSchema
  S->>S: Leer la sesión de la cookie
  S->>A: POST sealed uid envelope con Bearer
  alt 2xx
    A-->>S: Aceptada
    S-->>N: ok
    N->>N: Mostrar OFERTA ENVIADA
  else 400
    A-->>S: Mensajes por campo
    S-->>N: rejected con el primer mensaje
  else 401 o 403
    S->>S: Borrar la sesión
    S-->>N: unauthenticated
  else Otro fallo
    S-->>N: failed
  end
```

Si el Server Action recibe una entrada inválida, responde `failed` sin llamar al API externo.

### Reserva de visita

```mermaid
sequenceDiagram
  participant N as Navegador
  participant S as Servidor
  participant A as API externa
  N->>S: GET /api/auctions/sealed/uid/schedules
  S->>A: GET sealed uid available-schedules con Bearer
  A-->>S: horarios, requisitos y direccion
  S-->>N: VisitInfo mapeado
  N->>N: Mostrar horarios visibles
  N->>N: Confirmar el horario elegido
  N->>S: reserveVisit con uid y scheduleId
  S->>A: POST products uid visit-reservation con schedule
  alt Reservada
    A-->>S: 2xx
    S-->>N: ok
    N->>N: Mostrar VISITA RESERVADA
  else Rechazada
    A-->>S: 400 con mensaje
    S-->>N: rejected
    N->>N: Mostrar alerta y recargar horarios
  end
```

## Modelo de datos y contratos

### Endpoints internos (navegador a servidor)

| Método y ruta | Sesión | Respuesta | Errores |
|---|---|---|---|
| `GET /api/auctions/sealed/{uid}/viewer` | Opcional | `guest` o `authenticated` con `favoriteId`, `hasOffer` y `standing` | 404 uid no válido; 502 fallo del detalle con Bearer |
| `GET /api/auctions/sealed/{uid}/schedules` | Obligatoria | `VisitInfo` (horarios, requisitos, mapa, dirección, referencia, contacto) | 401 sin sesión; 502 fallo upstream |
| `POST /api/auctions/sealed/{uid}/visit` | Opcional | 204 siempre | Solo se registra en el log |
| Server Action `submitSealedOffer(uid, input)` | Obligatoria | `ok`, `rejected` (con mensaje), `failed` o `unauthenticated` | Entrada inválida: `failed` |
| Server Action `reserveVisit(uid, scheduleId)` | Obligatoria | `ok`, `rejected`, `failed` o `unauthenticated` | Entrada inválida: `failed` |

Los tres Route Handlers responden con `Cache-Control: private, no-store`. El detalle de la página sí se cachea (ISR de 60 s).

### Endpoints del API externo que consume el módulo

Según `contracts/api.md` (los contratos no se han verificado contra producción):

| Llamada | Autenticación | Uso |
|---|---|---|
| `GET /sealed/` y `GET /categories-filter/sealed/` | No | Listado y filtros. |
| `GET /sealed/{uid}/` | No (página), Bearer (viewer) | Detalle; con Bearer se leen `liked` y `warranty`. |
| `POST /sealed/{uid}/visit/` | Opcional | Contador de visitas. |
| `POST /sealed/{uid}/envelope/` con `{amount, comment}` | Bearer | Oferta. |
| `GET /sealed/{uid}/available-schedules/` | Bearer | Horarios y requisitos. |
| `POST /products/{uid}/visit-reservation/` con `{schedule}` | Bearer | Reserva (paridad con producción). |

### Modelo de tipos

Los tipos están en `features/auctions/types.ts` (ver las secciones 016 del archivo):

- `SealedViewer`: `guest`, o `authenticated` con `favoriteId`, `hasOffer` y `standing` (nulo si la consulta de sanción falló).
- `SealedCardState`: `loading`, `guest`, `form`, `sent`, `suspended` o `closed`.
- `SealedOfferInput`: `amount` (entero positivo) y `comment` (texto de hasta 1000 caracteres).
- `SealedOfferResult` y `ReservationResult`: `ok`, `unauthenticated`, `rejected` (con `message`) o `failed`.
- `VisitInfo` y `VisitSlot`: horarios con `bookedByMe` y `remaining`, más requisitos y datos de contacto.

## Estados

### Pie de la tarjeta derecha

`sealedCardState` evalúa las reglas en orden y gana la primera que se cumple. La función está en `features/auctions/lib/sealed-card-state.ts`.

```mermaid
stateDiagram-v2
  [*] --> loading
  loading --> guest : sin sesion o viewer invitado o error
  loading --> sent : oferta confirmada o ya registrada
  loading --> closed : cerrada sin oferta
  loading --> suspended : sancionado sin oferta
  loading --> form : abierta sin oferta
  guest --> loading : inicia sesion
  form --> closed : cuenta atras de 60 s
  form --> sent : oferta aceptada
  suspended --> closed : cuenta atras de 60 s
  closed --> sent : oferta confirmada tras el cierre
  sent --> [*]
```

El bloque del ganador (`showWinner`) se muestra solo a usuarios con sesión en los estados `form`, `sent`, `closed` y `suspended`, y solo si hay alias. No depende de si la subasta está cerrada.

### Solicitud de oferta

```mermaid
stateDiagram-v2
  [*] --> idle
  idle --> idle : terminos no aceptados muestra alerta
  idle --> confirming : valido y terminos aceptados
  confirming --> idle : Cancelar
  confirming --> sending : Aceptar
  sending --> done : ok
  sending --> idle : rechazada o fallida muestra alerta
  sending --> idle : sin sesion y se reinicia la sesion
  done --> [*]
```

### Diálogo de reserva

El diálogo carga los horarios solo mientras está abierto (`staleTime: 0` y `gcTime: 0`). Al cerrarlo, una respuesta que llegue tarde se descarta. La vista de agradecimiento se abre directamente si el usuario elige un horario que ya tiene reservado.

## Pruebas

Pruebas unitarias y de componentes encontradas en `features/auctions/__tests__/`:

- `sealed-card-state.test.ts`: reglas de `sealedCardState` y `showWinner`.
- `sealed-offer-schema.test.ts`: esquema de la oferta y máscara de monto.
- `sealed-offer-form.test.tsx`: formulario de oferta.
- `sealed-footers.test.tsx`: pies de la tarjeta.
- `sealed-detail-page.test.tsx`: página del detalle sellado.
- `visit-info.test.ts` y `visit-slot-item.test.tsx`: mapeo y filas de horarios.

Pruebas de rutas encontradas en `app/(public)/subastas-sobre-cerrado/[uid]/__tests__/`: `page.test.tsx` (página y metadatos del detalle) y `error.test.tsx`.

No encontré pruebas para los tres Route Handlers de `app/api/auctions/sealed/`, ni para el listado `app/(public)/subastas-sobre-cerrado/page.tsx`, ni un end-to-end propio de 016. Los archivos `e2e/sobre-cerrado.spec.ts` y `e2e/sobre-cerrado-live.spec.ts` prueban la ruta independiente `/sobre-cerrado`, que pertenece a otro módulo.

## Diferencias con 015

- **Listado:** misma experiencia y mismo componente (`AuctionListPage`). La tarjeta es sellada: sin corazón, con textos "Finaliza" y precio base según la moneda.
- **Cabecera del detalle:** muestra `visitas | ofertas` y un botón "Reservar visita" (no el enlace de WhatsApp).
- **Tarjeta derecha:** cuenta atrás "Finaliza en:" hasta el cierre, estados propios (oferta, enviada, cerrada, suspendida) y bloque del ganador.
- **Favoritos:** solo para usuarios con sesión y solo en el detalle.
- **Escrituras:** oferta y reserva son nuevas en este tipo; el contador de visitas y los favoritos reutilizan los de 015.
- **Datos estructurados:** ni el listado ni el detalle los publican para subastas selladas (FR-003).

## Historial de cambios

Entradas condensadas de la spec y de los cambios que afectan a este módulo (la spec tiene más entradas sobre componentes compartidos):

- **2026-09-24:** creación de la spec y del plan. Decisiones de paridad con producción y de la confirmación previa al envío.
- **2026-11-24** (owner, spec 036): una uid desconocida o terminada responde HTTP 404 con `notFound()`, sin redirigir a `/`. Esto sustituye la regla original de la spec, y el código ya lo implementa.
- **2026-11-25** (owner): la alerta de términos incluye el botón "Cancelar" y el pie sellado se muestra fuera de la caja con relleno. El avatar del bloque del ganador pasó a una ilustración SVG propia (`public/images/avatars/avatar.svg`).
- **2026-11-27** (owner, compartido con 015 y 017): la galería del detalle se reemplaza por la de la spec 045; la tarjeta derecha, la cabecera, las tablas de descripción y ficha técnica, los títulos de las tarjetas y la barra animada del tipo cambian en todos los módulos de subastas. El listado vacío ya no sugiere subastas selladas.

## Artefactos SpecKit

- [spec.md](/artefactos/016-subastas-cerradas/spec)
- [plan.md](/artefactos/016-subastas-cerradas/plan)
- [research.md](/artefactos/016-subastas-cerradas/research)
- [data-model.md](/artefactos/016-subastas-cerradas/data-model)
- [quickstart.md](/artefactos/016-subastas-cerradas/quickstart)
- [tasks.md](/artefactos/016-subastas-cerradas/tasks)
- [contracts/api.md](/artefactos/016-subastas-cerradas/contracts/api)
- [contracts/pages.md](/artefactos/016-subastas-cerradas/contracts/pages)
- [contracts/route-handlers.md](/artefactos/016-subastas-cerradas/contracts/route-handlers)
- [checklists/requirements.md](/artefactos/016-subastas-cerradas/checklists/requirements)
