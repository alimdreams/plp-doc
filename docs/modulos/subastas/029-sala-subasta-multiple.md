---
id: 029-sala-subasta-multiple
title: 029 · Sala de subasta múltiple
sidebar_label: 029 · Sala múltiple
description: Sala en vivo de una subasta múltiple por empresa, con lotes en tiempo real, ofertas, cierre con resultado y canal WebSocket reconectable.
---

# 029 · Sala de subasta múltiple

> **Estado:** Implementado (validación manual de pujas pendiente) · **Rutas:** `/sala-subasta-multiple/[slug]` · **Carpeta de código:** `features/multiple-auction-room`

## Resumen

La sala de subasta múltiple es la pantalla en vivo donde un visitante con sesión, que ya aceptó los términos de la empresa en el día (flujo 028) y tiene saldo, sigue todos los lotes de una subasta múltiple y puja sobre los lotes activos. El parámetro `{slug}` es el slug de la **empresa**: una sala agrupa todos los lotes de esa empresa.

Hasta esta funcionalidad, los enlaces que generan 017 y 028 llevaban a la página de no encontrado. Este módulo construye la sala y reproduce el módulo Angular `front/multiple-auction` (commit `9cffef03` de `feature/live`), salvo las decisiones explícitas de la especificación. Cada desviación deliberada se marca como **reproducido** o **corregido** en `spec.md`.

La sala tiene dos partes. La primera es una carga REST de la lista de lotes a través de Route Handlers con Bearer añadido en el servidor. La segunda es un canal WebSocket por sala que aplica diez tipos de mensaje a un store por montaje. No hay modo mock: la sala consume la API real mediante `NEXT_PUBLIC_API_URL` y el canal de tiempo real que entrega el handler `channel`. Las tramas de prueba son datos de test derivados del código y de la captura de QA.

## Historias de usuario y requisitos clave

- **US1 (P1) — Entrar y seguir todos los lotes en vivo:** el visitante ve la cuadrícula de lotes y un panel lateral con estado, precio actual, líderes, ranking, mensaje de precio de reserva, contadores de resumen y cuenta atrás, todo actualizado en tiempo real.
- **US2 (P1) — Mejorar la oferta de un lote en vivo:** «Mejorar oferta» envía el siguiente importe del servidor para ese lote y bloquea el botón de ese lote hasta la confirmación, el error, la pérdida del canal o el tiempo de espera.
- **US3 (P2) — Cierre del lote y resultado personal:** al recibir el cierre, el lote muestra una animación de 8 segundos y pasa a finalizado. «Ver resultados» muestra el resultado del visitante.
- **US4 (P2) — Información del lote bajo demanda:** tres cajones laterales con descripción y ficha técnica, galería y video, o ranking de participantes (instantánea).
- **US5 (P3) — Usuarios conectados y streaming:** pestaña flotante de usuarios conectados (ventanas múltiples, arrastrables, actualización cada 20 segundos) y ventana flotante de transmisión.
- **US6 (P3) — Navegación y avisos:** selección de lote reflejada en la dirección, confirmación de salida al usar «atrás», recarga tras 5 segundos o más oculta y pulso rojo durante la última hora del primer lote.

Requisitos clave (condensados de `spec.md`):

- **FR-001 (entrada):** se admite al visitante solo si, en este orden, tiene sesión, aceptó los términos de la empresa hoy en este navegador (registro de 028 en `localStorage`) y la comprobación de entrada informa saldo. Cualquier regla incumplida redirige en silencio a `/subastas-multiples`.
- **FR-003 (shell):** pantalla completa sin cabecera, pie ni menú móvil; título y descripción de Angular; excluida de indexación.
- **FR-004 y FR-006 (carga y reconexión):** si el canal conecta y no llega ningún mensaje en 10 segundos, se muestra «No pudimos conectar con la subasta.» con «Reintentar». Hay hasta 6 intentos con backoff, con una credencial nueva en cada uno. Tras cada reconexión se vuelve a leer la lista de lotes.
- **FR-015 a FR-018 (puja):** sin confirmación ni campo de importe. El bloqueo es por lote y se libera con la confirmación o el error del propio lote, con la pérdida del canal o a los 15 segundos. Una actualización del siguiente importe nunca cambia el precio mostrado.
- **FR-020 y FR-021 (cierre):** el cierre muestra la animación «Cerrando lote» durante 8 segundos. «Ver resultados» abre el modal de resultado; sin resultado guardado muestra el texto de perdedor con «USD 0».
- **FR-022 a FR-024 (cajones y popups):** cargan el detalle del lote en cada apertura con un cargador bloqueante.
- **FR-025 a FR-028 (navegación):** la dirección recoge `?tabId` y `#índice`. Cualquier navegación hacia atrás abre la confirmación de salida. La recarga tras ocultarse y el pulso rojo siguen el comportamiento de Angular.
- **FR-030 a FR-032 (accesibilidad, sesión y capa servidor):** todo elemento pulsable es accesible con teclado, los cajones se cierran con Esc y devuelven el foco, y los anuncios son educados. Un rechazo de autorización invalida la sesión de forma central (014). Toda lectura que necesita sesión y la credencial del canal pasan por la capa servidor del sitio.

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Aplicar las reglas de entrada de Angular: sesión, términos del día y saldo | La constitución V y su entrada del registro de decisiones se enmendaron en la versión 2.0.0 | `spec.md`, Clarifications (sesión 2026-11-02); FR-001 |
| La página comprueba solo la sesión en servidor; los términos (`localStorage`) y el saldo se comprueban en cliente | El registro de términos vive solo en el navegador (028); así no se envían datos de la sala a quien no cumple las reglas | `plan.md`, Complexity Tracking; `use-room-gate.ts` |
| La lista de lotes se lee en cliente, después de la puerta | Evita que el RSC o la respuesta inicial lleven datos de sala | `plan.md`, Principio III (justificado) |
| Un WebSocket por sala y una credencial nueva en cada intento | El token es de un solo uso por llamada (`channel` pide token en cada intento) | `contracts/realtime.md` §1; `realtime/room-channel.ts` |
| Reconexión con el wrapper del proyecto: 6 intentos, 1 a 8 segundos más hasta 500 ms de jitter | Reutiliza el patrón de `core/realtime/reconnecting-socket.ts` | research R6 |
| Primer mensaje en 10 segundos desde cada intento | Corrige el cargador infinito de Angular (MR2) | research R7; `constants.ts` |
| Bloqueo de oferta por lote, liberado a los 15 segundos o por el canal | Corrige el bloqueo permanente de Angular (MR4) | research R8; `OFFER_TIMEOUT_MS` |
| Reducer puro, store Zustand por montaje y temporizadores con clave `lote:tipo` | Las reglas se prueban sin React ni red; el cierre de un lote no congela a los demás (MR6) | research R9; `realtime/room-reducer.ts`, `room-timers.ts` |
| Panel de lote propio en lugar de Swiper; Swiper solo en la galería | Un único lote montado (SC-003); Swiper con todas las diapositivas montadas provocaba el congelado de MR6 | `plan.md`, Complexity Tracking; research R12 |
| Cuenta atrás en CSS, sin gsap ni nuevas dependencias | Principio I de la constitución y auditoría de librerías | research R11; `plan.md`, Technical Context |
| Sin modo mock: pruebas con servidores locales reales (`startLocalApi`) y el seam `WebSocketImpl` | Constitución IV; el seam solo sustituye el transporte | `plan.md`, Constitution Check |
| E2E opt-in contra el QA en vivo, no en CI | Decisión 2026-11-02: el inicio de sesión requiere reCAPTCHA y un servidor de repetición se descartó | research R16; `quickstart.md` §2 |
| Caché de datos propia de la sala con `X-PLP-Cache-Scope: multiple-room` | Una revalidación de la ficha pública `auction:multiple:{uid}` no debe llegar a la sala | comentario en `constants.ts` (owner, 2026-11-24) |
| Sala con `robots` `index: false` y título y descripción de Angular | Ruta protegida por sesión; mantiene el texto original | FR-003; `constants.ts` (`ROOM_METADATA`) |

## Arquitectura del módulo

Ruta y superficie de servidor:

- `app/(standalone)/sala-subasta-multiple/[slug]/page.tsx`: Server Component. Valida el slug con `ROOM_SLUG_PATTERN` (404 si falla), lee la sesión con `readSession` y redirige a `loginHref` con la propia sala como destino de retorno. Exporta `ROOM_METADATA` y monta `MultipleAuctionRoom`.
- `features/multiple-auction-room/index.ts`: entrada segura para cliente (constantes, tipos y `MultipleAuctionRoom`).
- `features/multiple-auction-room/server.ts`: entrada solo servidor; reexporta `server/room-reads.ts` (`fetchRoomLots`, `fetchRoomChannel`, `fetchRoomOnline`, `fetchLotDetail`), con `import "server-only"`.
- `app/api/auctions/multiple-rooms/[slug]/room/route.ts`: BFF de la lista de lotes (E2).
- `app/api/auctions/multiple-rooms/[slug]/channel/route.ts`: BFF de la credencial del canal; devuelve `{mode, url}` con el token dentro de la URL del socket.
- `app/api/auctions/multiple-rooms/[slug]/online/route.ts`: BFF de usuarios conectados (E5).
- `app/api/auctions/multiple-rooms/[slug]/allowed/route.ts`: BFF de saldo, reutilizado del módulo 028 sin cambios.
- `app/api/auctions/multiple/[uid]/lot/route.ts`: BFF público de la ficha del lote (E4), con caché `s-maxage=60`.

Cliente (`features/multiple-auction-room/`):

- `components/multiple-auction-room.tsx`: raíz cliente (`MultipleAuctionRoom`, `AdmittedRoom`, `LiveRoom`). Provee el `apiBase`, el seam de socket y el store, y monta el canal solo cuando las listas de lotes han cargado.
- `components/room-gate.tsx`, `components/room-states.tsx`, `components/room-layout.tsx`, `components/connection-notice.tsx`, `components/room-announcer.tsx`: puerta de entrada, estados de carga, layout, aviso de conexión y región de anuncios.
- `components/lot-list.tsx`, `lot-grid.tsx`, `lot-card.tsx`, `lot-overlays.tsx`, `lot-panel.tsx`, `summary-bar.tsx`, `close-countdown.tsx`, `ranking-table.tsx`, `reserve-banner.tsx`, `offer-button.tsx`, `offer-error-alert.tsx`, `result-modal.tsx`: vista de la cuadrícula, el panel y las acciones de puja y resultado.
- `components/lot-drawer.tsx`, `description-content.tsx`, `gallery-content.tsx`, `participants-content.tsx`, `gallery-carousel.tsx`, `processing-loader.tsx`: cajones de información del lote.
- `components/connected-users-tab.tsx`, `connected-users-popup.tsx`, `streaming-popup.tsx`, `companion-popup.tsx`, `video-button.tsx`, `exit-confirm.tsx`: pestaña y ventanas flotantes, y confirmación de salida.
- `components/icons.tsx`, `icon-paths.ts`, `room-animations.module.css`: iconos y animaciones propias (sin gsap).
- `hooks/`: `use-room-gate.ts` (FR-001), `use-room-lots.ts` (lista y relectura), `use-room-channel.ts` (conexión, primer mensaje, asentamiento, resincronización y sonidos), `use-offer.ts` (reglas de puja), `use-url-sync.ts`, `use-exit-confirm.ts`, `use-hidden-reload.ts`, `use-red-pulse.ts`, `use-draggable.ts`, `use-connected-users.ts`, `use-lot-detail.ts`, `use-is-desktop.ts`.
- `realtime/room-frame.ts`: `parseRoomFrame`; nunca lanza y devuelve `null` para lo que ignorar.
- `realtime/room-reducer.ts`: `roomReducer`, función pura que devuelve el nuevo estado y los efectos (`schedule` o `cancel`).
- `realtime/room-timers.ts`: temporizadores con clave `lote:tipo` para los diferidos de 1, 3, 6, 8 y 15 segundos.
- `realtime/room-channel.ts`: `createRoomChannel` sobre `ReconnectingSocket`; pide una URL nueva antes de cada intento.
- `store/room-store.ts`: `createRoomStore` (Zustand vanilla), `RoomStoreProvider`, `useRoom` con selectores por lote.
- `api/room-api.ts`: helpers de `fetch` (`fetchRoomLots`, `fetchRoomChannel`, `fetchRoomOnline`, `fetchLotDetail`) y `RoomApiContext` (`apiBase`).
- `mappers.ts`, `types.ts`, `constants.ts`: transformación de respuestas, tipos y constantes (copy, temporizaciones y recursos).
- `lib/`: `countdown.ts`, `pulse.ts`, `lot-view.ts`, `result-view.ts`, `sound.ts`, `ranking-time.ts`, `classes.ts`.

Dependencias externas al módulo:

- `features/auctions`: `requestMultipleEntry` (`lib/multiple-entry.ts`), `hasAcceptedToday` (`lib/terms-acceptance.ts`), `parseLimaDateTime` (`lib/lima-time.ts`), el diálogo `AlertDialog` y `AUCTION_COPY` para el copy de conexión.
- `core/realtime/reconnecting-socket.ts`: wrapper de reconexión del proyecto.
- `shared/hooks/use-second-ticker.ts`: reloj de un segundo compartido con `features/auctions`.

```mermaid
flowchart TD
  PAGE["page.tsx (Server Component)"]
  ROOT["MultipleAuctionRoom (raiz cliente)"]
  GATE["RoomGate y useRoomGate"]
  ADM["AdmittedRoom y useRoomLots"]
  LIVE["LiveRoom"]
  STORE["createRoomStore (Zustand por montaje)"]
  CHAN["useRoomChannel"]
  RC["createRoomChannel"]
  RS["ReconnectingSocket (core/realtime)"]
  PARSE["parseRoomFrame"]
  RED["roomReducer (puro)"]
  TIM["room-timers"]
  HOOKS["useOffer, useUrlSync, useExitConfirm, useHiddenReload, useRedPulse"]
  UI["LotList, LotGrid, LotCard, LotPanel, cajones y popups"]
  API["room-api.ts (helpers fetch)"]
  AUTH["requestMultipleEntry y hasAcceptedToday (features/auctions)"]
  BFFR["BFF room"]
  BFFC["BFF channel"]
  BFFO["BFF online"]
  BFFL["BFF lot"]
  BFFA["BFF allowed (028)"]
  SRV["server/room-reads.ts (server-only)"]
  UP["API upstream"]
  SOCK["Socket en vivo"]

  PAGE --> ROOT --> GATE
  GATE --> AUTH --> BFFA
  GATE --> ADM --> API --> BFFR
  ADM --> LIVE
  LIVE --> STORE
  LIVE --> CHAN --> RC
  RC --> API --> BFFC
  RC --> RS <--> SOCK
  RC --> PARSE --> CHAN
  CHAN --> RED --> TIM --> STORE
  STORE --> UI --> HOOKS
  HOOKS --> STORE
  HOOKS --> RC
  UI --> API
  API --> BFFO
  API --> BFFL
  BFFR --> SRV
  BFFC --> SRV
  BFFO --> SRV
  SRV --> UP
  BFFL --> UP
  BFFA --> UP
```

## Flujos principales

### Entrada en la sala

El servidor solo comprueba el slug y la sesión. La puerta del cliente comprueba los términos del día en `localStorage` y después pide el saldo. Ninguna lectura de datos de la sala ocurre antes de que la puerta admita al visitante.

```mermaid
sequenceDiagram
  participant V as Visitante
  participant PG as Pagina servidor
  participant RG as RoomGate
  participant BF as BFF allowed
  participant BR as BFF room
  participant ST as Store
  participant CH as Canal cliente
  participant BC as BFF channel
  participant WS as Socket
  V->>PG: abre /sala-subasta-multiple/slug
  PG->>PG: valida slug y lee sesion
  alt sin sesion
    PG-->>V: redirige a login con retorno a la sala
  else con sesion
    PG-->>RG: HTML con MultipleAuctionRoom
    RG->>RG: hasAcceptedToday en localStorage
    alt terminos no aceptados hoy
      RG-->>V: router replace a subastas-multiples
    else terminos aceptados
      RG->>BF: GET allowed
      BF-->>RG: ok con hasBalance
      alt sin saldo o fallo
        RG-->>V: redirige en silencio
      else admitido
        RG->>BR: GET room
        BR-->>RG: 200 con lots
        RG->>ST: lotsLoaded con tabId
        ST->>CH: start del canal
        CH->>BC: GET channel
        BC-->>CH: url del socket con token
        CH->>WS: connect
        WS-->>CH: rafaga inicial de tramas
      end
    end
  end
```

Si `allowed` responde `guest`, el cliente llama a `sessionExpired()` (invalidación central, FR-031) en lugar de redirigir.

### Recepción de tramas en tiempo real

Cada trama pasa por el parser, que ignora lo malformado. Las tramas válidas se convierten en eventos del reducer, y el reducer decide qué temporizadores arma o cancela.

```mermaid
sequenceDiagram
  participant WS as Socket
  participant CH as createRoomChannel
  participant PF as parseRoomFrame
  participant HF as handleFrame
  participant RD as roomReducer
  participant TM as room-timers
  participant UI as Componentes suscritos
  WS->>CH: texto JSON
  CH->>PF: parseRoomFrame
  alt trama malformada o desconocida
    PF-->>CH: null
    Note over CH: se ignora y la sala sigue funcionando
  else trama valida
    PF-->>HF: RoomFrame
    HF->>HF: cancela primer mensaje y reinicia asentamiento de 1 s
    HF->>RD: evento de la trama
    RD-->>TM: efectos schedule o cancel
    RD-->>UI: nuevo estado por selector
    TM->>RD: evento diferido, por ejemplo closeFinished
    RD-->>UI: nuevo estado
  end
```

### Puja y errores

«Mejorar oferta» solo envía si el lote está en vivo, conoce su siguiente importe, el canal está `open`, el lote no está bloqueado y el importe no es el último enviado. Un fallo de envío no bloquea nada.

```mermaid
sequenceDiagram
  participant V as Visitante
  participant OB as useOffer
  participant ST as Store
  participant WS as Socket
  participant SV as Servidor en vivo
  participant AL as Alerta Mensaje
  V->>OB: pulsa Mejorar oferta
  alt lote no activo, sin importe o canal no abierto
    OB-->>V: no hace nada, sin sonido ni bloqueo
  else bloqueado o importe ya enviado
    OB-->>V: no hace nada
  else permitido
    OB->>WS: bid.create con auction_id, message y terms true
    alt socket no abierto
      WS-->>OB: false, nada enviado
    else enviado
      OB->>ST: offerSent, bloquea el lote y arma 15 segundos
      OB-->>V: sonido de oferta propia
      alt confirmacion del servidor
        SV-->>ST: bid.new, libera el bloqueo del lote
      else error del servidor
        SV-->>ST: bid.error con texto
        ST->>ST: a 1 segundo, libera el bloqueo y muestra la alerta
        ST->>AL: Mensaje con Aceptar
        V->>AL: pulsa Aceptar
        AL->>ST: offerErrorDismissed
      else sin respuesta
        Note over ST: a 15 segundos libera el bloqueo en silencio
      end
    end
  end
```

### Reconexión

Ante una caída, el estado de la sala pasa a `reconnecting`, se libera todo bloqueo de oferta y el wrapper reintenta. Cada intento pide una URL nueva al BFF `channel`. Al abrir de nuevo, la lista de lotes se vuelve a leer y se aplica.

```mermaid
sequenceDiagram
  participant WS as Socket
  participant RW as ReconnectingSocket
  participant ST as Store
  participant CH as Canal cliente
  participant BC as BFF channel
  participant BR as BFF room
  participant V as Visitante
  WS-->>RW: cierre inesperado
  RW->>ST: connection reconnecting, intento 1
  ST->>ST: libera todos los bloqueos de oferta
  loop hasta 6 intentos con backoff de 1 a 8 segundos mas jitter
    RW->>CH: getUrl
    CH->>BC: GET channel, token nuevo
    alt credencial valida y socket abierto
      BC-->>CH: url
      WS-->>RW: open
      RW->>ST: connection open
      ST->>BR: resincronizacion, GET room
      BR-->>ST: lotsReloaded
    else fallo del intento
      BC-->>RW: error, cuenta como intento fallido
    end
  end
  alt se agotan los 6 intentos
    RW->>ST: connection failed
    ST-->>V: No pudimos conectar con la subasta, con Reintentar
    V->>ST: Reintentar, vuelve a empezar en intento 1
  end
```

Si la credencial responde 403 (`onUnauthorized`), el canal no se reintenta y el visitante es enviado a iniciar sesión.

### Salida con confirmación

Cualquier navegación hacia atrás vuelve a apilar la dirección de la sala y abre la confirmación. Escribir una dirección o usar un enlace interno no pasa por esta confirmación.

```mermaid
sequenceDiagram
  participant V as Visitante
  participant HI as Historial del navegador
  participant EX as useExitConfirm
  participant DL as ExitConfirm
  participant RT as Router
  V->>HI: atras
  HI->>EX: popstate
  EX->>HI: pushState con la direccion de la sala
  EX->>DL: open
  alt Aceptar
    V->>DL: Aceptar
    DL->>EX: accept
    EX->>RT: push a subastas-multiples
  else Cancelar
    V->>DL: Cancelar
    DL->>EX: cancel, permanece en la sala
  else Volver de la lista
    V->>EX: back
    EX->>HI: history back, provoca otro popstate
  end
```

## Estados

### Conexión del canal

La sala guarda cuatro estados de conexión (`connecting`, `open`, `reconnecting`, `failed`). Los estados `idle` y `closed` del wrapper no se guardan en la sala: `idle` ocurre tras un 403 y `closed` al desmontar.

```mermaid
stateDiagram-v2
  [*] --> connecting: lotes cargados
  state "Conectando" as connecting
  state "Abierto" as open
  state "Reconectando" as reconnecting
  state "Fallido" as failed
  state "Inactivo tras 403" as idle
  state "Cerrado al desmontar" as closed
  connecting --> open: primera trama
  connecting --> reconnecting: error de conexion
  connecting --> failed: 10 segundos sin trama
  open --> reconnecting: cierre inesperado
  reconnecting --> open: conexion restaurada y relectura
  reconnecting --> failed: 6 intentos agotados
  failed --> connecting: Reintentar
  connecting --> idle: credencial 403
  connecting --> closed: desmontaje
  open --> closed: desmontaje
  reconnecting --> closed: desmontaje
  failed --> closed: desmontaje
  idle --> [*]
  closed --> [*]
```

Mientras la conexión no se ha asentado (un mensaje y un segundo de silencio), cada tarjeta y el panel muestran «Cargando...».

### Estado visual de un lote

```mermaid
stateDiagram-v2
  [*] --> Inactivo: upcoming o in-progress
  [*] --> Cerrado: finished al cargar, sin resultado
  Inactivo --> EnVivo: estado live
  EnVivo --> Esperando: bid.stop
  Esperando --> EnVivo: extra.time tras 3 segundos
  EnVivo --> Cerrando: bid.close con resultado
  Cerrando --> Cerrado: 8 segundos
  Cerrado --> [*]
```

Los estados `Esperando` y `Cerrando` son superposiciones que solo se muestran en lotes activos. `Esperando` se quita con un `extra.time` (tras 3 segundos) o con el cierre. El cierre congela solo la cuenta atrás de ese lote.

## Modelo de datos y contratos

### Rutas BFF (mismo origen)

Las rutas con sesión (`room`, `channel`, `online`) son `force-dynamic` y responden `Cache-Control: private, no-store`; la ruta pública `lot` responde `s-maxage=60`. El slug debe cumplir `^[a-z0-9][a-z0-9-]{0,99}$`; si no, responde 404 sin llamar al upstream.

| Método y ruta | Respuestas | Uso |
| --- | --- | --- |
| `GET /api/auctions/multiple-rooms/[slug]/room` | 200 `{"lots": RoomLot[]}`; 401 `unauthenticated`; 502 `upstream` | Lista de lotes en la carga y en cada reconexión |
| `GET /api/auctions/multiple-rooms/[slug]/channel` | 200 `{"mode":"live","url":"..."}`; 403 `unauthenticated`; 404 `empty` si no hay lotes; 502 `upstream` | Credencial y URL del socket, pedida antes de cada intento |
| `GET /api/auctions/multiple-rooms/[slug]/online` | 200 `{"users":[{alias, offers}]}`; 401; 502 | Popup de usuarios conectados, sondeo cada 20 segundos |
| `GET /api/auctions/multiple-rooms/[slug]/allowed` | Reutilizada de 028: `ok` con `hasBalance`, `guest` | Saldo en la puerta de entrada |
| `GET /api/auctions/multiple/[uid]/lot` | 200 `LotDetail` con `s-maxage=60`; 404; 502 | Cajones de información; ruta pública, sin sesión |

En el canal, el BFF toma el `uid` del primer lote de la lista, pide su token (E3) y construye `NEXT_PUBLIC_SOCKET_URL` + `/multiple/{slug}/?token=…`. El token solo viaja dentro de la URL del socket, y la sesión nunca llega al navegador.

### Endpoints upstream usados

Tabla de `contracts/api.md`. Los campos marcados como abiertos aún no están verificados contra producción (ver [contracts/api.md](/artefactos/029-sala-subasta-multiple/contracts/api)).

| Código | Método y ruta | Autenticación | Uso |
| --- | --- | --- | --- |
| E1 | `GET /multiple/{slug}/allowed/` | Bearer | Saldo (`has_balance`) |
| E2 | `GET /multiple/{slug}/room/` | Bearer | Lotes en orden REST |
| E3 | `GET /multiple/{uid}/token/` | Bearer | Token del canal de un lote |
| E4 | `GET /multiple/{uid}/` | Pública | Ficha del lote (descripción, ficha técnica, video, galería) |
| E5 | `GET /multiple/{slug}/online/` | Bearer | Usuarios conectados |

Errores por endpoint: si E1, E2, E3 o E5 responden 401 o 403, la sesión se limpia y el visitante va a iniciar sesión. E4 no depende de la sesión.

### Canal WebSocket

URL: `{NEXT_PUBLIC_SOCKET_URL}/multiple/{slug}/?token=…`. Todas las tramas del servidor tienen el sobre `{"type", "auction_id", "message"}`. `auction_id` es un número para tramas de lote y `null` para tramas de sala.

| Tipo | Ámbito | Efecto en la sala |
| --- | --- | --- |
| `bid.amount` | Lote | Fija el siguiente importe (`nextAmount`); no cambia el precio actual |
| `bid.ranking` | Lote | Ranking, líderes y precio actual (primer postor o precio base) |
| `bid.new` | Lote | Libera el bloqueo de oferta de ese lote |
| `bid.error` | Lote | Tras 1 segundo, alerta «Mensaje» y liberación del bloqueo |
| `bid.stop` | Lote | Muestra «Esperando» |
| `extra.time` | Lote | Nueva hora de fin, cuenta atrás reiniciada, animación de 6 segundos, quita «Esperando» a los 3 segundos |
| `bid.close` | Lote | Resultado del visitante, «Cerrando lote» durante 8 segundos y congelación de solo ese lote |
| `bid.resumen` | Sala | Contadores de compradores, ofertas y lotes |
| `bid.message` | Lote | Banner de precio de reserva y sonido |
| `room.stats`, `bid.time`, `bid.total`, `bid.participants`, `bid.offers` | — | Ignorados |

Los campos marcados como abiertos en `contracts/realtime.md` (formas exactas de `bid.error`, `bid.close` y `bid.new`) siguen pendientes de captura con una segunda sesión. La forma en que `bid.new` llega (solo al postor o a todos) queda abierta, y el guardia de importe duplicado funciona en ambos casos.

Trama de cliente (única): `{"type":"bid.create","auction_id":<id>,"message":<siguiente importe>,"terms":true}`.

### Tipos principales

- `RoomLot`: `id`, `uid`, `name`, `lotNumber`, `state` (`upcoming`, `in-progress`, `live`, `finished`), `endAt`, `endDate`, `basePrice`, `warranty` (texto tal cual), `feeName`, `imageUrl`, `companyLogoUrl`, `streamingUrl`.
- `LotLive`: `nextAmount`, `currentPrice`, `ranking`, `leaders`, `reserveMessage`, `waiting`, `extraTime`, `closing`, `frozenRemainingMs`, `result`, `pendingSince`, `lastSentAmount`.
- `RoomState`: `order`, `lots`, `summary`, `selectedId`, `panelIndex`, `settled`, `connection`, `resyncing`, `offerError`, `pulse`.
- `RoomEvent`: eventos del reducer (`lotsLoaded`, `bid.*`, `offerSent`, `connection`, `resync`, `settled`, `select`, etc.).

### Constantes de tiempo

| Constante | Valor | Uso |
| --- | --- | --- |
| `SETTLE_IDLE_MS` | 1 s | Asentamiento tras la última trama |
| `FIRST_MESSAGE_TIMEOUT_MS` | 10 s | Primer mensaje tras cada intento |
| `OFFER_TIMEOUT_MS` | 15 s | Liberación silenciosa del bloqueo de oferta |
| `OFFER_ERROR_DELAY_MS` | 1 s | Retardo de la alerta de error |
| `STOP_CLEAR_DELAY_MS` | 3 s | Quitar «Esperando» |
| `EXTRA_TIME_MS` | 6 s | Animación de tiempo extra |
| `CLOSE_MS` | 8 s | Animación de cierre antes de finalizar |
| `ONLINE_POLL_MS` | 20 s | Sondeo de usuarios conectados |
| `HIDDEN_RELOAD_MS` | 5 s | Recarga tras pestaña oculta |
| `LAST_HOUR_MS`, `PULSE_EVERY_MS`, `PULSE_ON_MS` | 1 h, 30 s, 4 s | Pulso rojo del primer lote |

## Pruebas

Las pruebas viven junto al código, en carpetas `__tests__`:

- `features/multiple-auction-room/realtime/__tests__/`: `room-frame.test.ts`, `room-reducer.test.ts`, `room-timers.test.ts` y `room-channel.test.ts` (con el seam `WebSocketImpl`).
- `features/multiple-auction-room/hooks/__tests__/`: gate, lotes, canal, puja, URL, salida, recarga por pestaña, pulso, usuarios conectados, detalle y arrastre.
- `features/multiple-auction-room/components/__tests__/`: una prueba por componente relevante (cuadrícula, tarjeta, superposiciones, panel, resumen, cuenta atrás, ranking, botón de oferta, resultado, cajones, popups, aviso de conexión, anunciador, estados de carga).
- `features/multiple-auction-room/lib/__tests__/`: cuenta atrás, pulso, vista del lote, vista del resultado y sonido.
- `features/multiple-auction-room/__tests__/`: `multiple-auction-room.test.tsx` (integración con servidores locales), `mappers.test.ts`, `constants.test.ts`, `entry-points.test.ts`, con `fixtures/room-frames.ts` (tramas de prueba) y `support/`.
- `features/multiple-auction-room/api/__tests__/room-api.test.ts` y `server/__tests__/room-reads.lot-detail.test.ts`.
- `app/api/auctions/multiple-rooms/[slug]/{room,channel,online}/__tests__/route.test.ts` y `app/api/auctions/multiple/[uid]/lot/__tests__/route.test.ts`.
- `app/(standalone)/sala-subasta-multiple/[slug]/__tests__/page.test.tsx`.
- `features/auctions/__tests__/multiple-entry.test.ts`: entrada compartida con 028.
- Pruebas de zona horaria: los casos de cuenta atrás y pulso se ejecutan en los proyectos `tz-lima`, `tz-tokyo` y `tz-new-york` de Vitest.
- E2E opt-in: `e2e/sala-subasta-multiple-live.spec.ts` y `e2e/support/room-live.ts`. Solo se ejecutan contra el QA con `E2E_LIVE_ROOM=1` y la sesión exportada del propietario, nunca en CI, y se detienen si el host del canal no es QA. Los escenarios que requieren forzar errores del servidor se cubren con pruebas unitarias.

Las tramas de `fixtures/room-frames.ts` son de prueba. Algunas están marcadas como `code-derived, not observed` hasta completar la captura pendiente (T149).

Comandos de referencia (de `quickstart.md`): `npx vitest run --project unit features/multiple-auction-room` y `npx vitest run --project tz-lima --project tz-tokyo --project tz-new-york`.

## Historial de cambios

- **2026-11-02:** especificación, plan y research de la sala (sesión de clarificación de 2026-11-02). Se decidió aplicar las reglas de entrada de Angular, corregir los tres defectos de tiempo real (MR4, MR5 y MR6) y reconectar con el patrón del proyecto. Captura de contrato en QA con una sola sesión (`capture/`, C1 a C12); bids y cierre quedan como **abiertos** para validación manual.
- **2026-11-25 (propietario):** refactor de Modern Web Guidance sin cambio de comportamiento: la lista de unidades de la cuenta atrás de cierre usa `toReversed()` en lugar de invertir in situ. Commit `49b3878`, archivo `features/multiple-auction-room/components/close-countdown.tsx`.

Pendientes al cierre de este documento (cuatro tareas abiertas en `tasks.md`): T145, paridad visual manual con la sala Angular en 1440, 1024, 768 y 375 px (SC-006); T146, prueba manual de humo con la sesión del propietario; T148, verificar con una segunda sesión si `bid.new` llega a todos los usuarios o solo al postor; y T149, sustituir las tramas aún no observadas en QA (C1, C8 y C10 con segunda sesión, y otras plazas) en `fixtures/room-frames.ts`.

## Artefactos SpecKit

- [spec.md](/artefactos/029-sala-subasta-multiple/spec)
- [plan.md](/artefactos/029-sala-subasta-multiple/plan)
- [research.md](/artefactos/029-sala-subasta-multiple/research)
- [data-model.md](/artefactos/029-sala-subasta-multiple/data-model)
- [quickstart.md](/artefactos/029-sala-subasta-multiple/quickstart)
- [tasks.md](/artefactos/029-sala-subasta-multiple/tasks)
- Contratos: [api.md](/artefactos/029-sala-subasta-multiple/contracts/api), [realtime.md](/artefactos/029-sala-subasta-multiple/contracts/realtime), [route-handlers.md](/artefactos/029-sala-subasta-multiple/contracts/route-handlers), [pages.md](/artefactos/029-sala-subasta-multiple/contracts/pages) y [contract-capture.md](/artefactos/029-sala-subasta-multiple/contracts/contract-capture)
- Captura de QA: [capture/README.md](/artefactos/029-sala-subasta-multiple/capture/)
