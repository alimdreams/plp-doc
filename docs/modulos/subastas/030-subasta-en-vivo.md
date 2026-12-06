---
id: 030-subasta-en-vivo
title: 030 · Subasta en vivo
sidebar_label: 030 · Subasta en vivo
description: Sala de subasta en vivo a pantalla completa, con canal WebSocket, cuenta atrás, reloj de martillo, puja y resultado personal.
---

# 030 · Subasta en vivo

> **Estado:** Implementado en código; validación con datos reales pendiente (gate LQ13 abierto) · **Rutas:** `/en-vivo/{uid}` · **Carpeta de código:** `features/live-auction`

## Resumen

La sala de subasta en vivo permite a un visitante con sesión seguir una subasta online (single) en tiempo real y mejorar su oferta. Sustituye a la página de no encontrado a la que llevaba el enlace «Ingresar a subasta en vivo» del detalle online, que plp-fend ya muestra hasta 60 segundos antes del inicio.

La sala es una página a pantalla completa, sin cabecera ni pie del sitio. Antes del inicio muestra una cuenta atrás hasta la hora de inicio en America/Lima. Después del inicio recibe por WebSocket las ofertas, los mensajes de precio de reserva, el ranking, los contadores y el cierre. El visitante puede pulsar «Mejorar tu oferta» con el siguiente importe que indica el servidor. Al final, el visitante ve su resultado personal y, si es primer mejor postor, puede dejar un comentario.

El comportamiento de referencia es la aplicación Angular `front/live` (commit `9cffef03`, mapa de origen `specs/_source-maps/live-auction.md`). La regla del producto es reproducir ese comportamiento salvo las decisiones explícitas del spec, que se marcan como **reproducido**, **corregido** o **añadido**.

La aplicación no tiene modo mock. Todas las lecturas y escrituras de la sala van al API real configurado en `NEXT_PUBLIC_API_URL`, y el socket usa `NEXT_PUBLIC_SOCKET_URL`. Los datos de frames de `__tests__/fixtures` son solo para pruebas (véase [Pruebas](#pruebas)).

## Historias de usuario y requisitos clave

- **US1 (P1), entrar y seguir la subasta en vivo:** el visitante ve imagen, nombre, línea de comisión, ranking, contadores y feed. Antes del inicio ve la cuenta atrás; después, cada mensaje en tiempo real.
- **US2 (P1), reloj de martillo:** tras cada oferta, la sala cuenta segundos sin ofertas. Desde el segundo 5 llena una barra durante 9 segundos y muestra «a la 1...» (7 s), «a las 2...» (10 s) y «a las 3...» (13 s) con el importe de la última oferta.
- **US3 (P1), mejorar la oferta:** envía una oferta por el importe siguiente, bloquea el botón hasta la respuesta, muestra el rechazo junto al botón y gestiona los términos del día.
- **US4 (P2), cierre y resultado personal:** máscara al parar, modal de resultado al cerrar, comentario del primer puesto y salida a `/`.
- **US5 (P2), saldo:** sin saldo no se abre el canal; un diálogo redirige a `/` si el visitante no recarga en 60 segundos.

Requisitos clave (condensados de `spec.md`):

| Grupo | Requisitos | Resumen |
| --- | --- | --- |
| Entrada | FR-001, FR-002, FR-003 | Sesión obligatoria (sin sesión, login con retorno); visitante sancionado enviado al detalle online; ruta no encontrada si falta uid o no existe; sin cabecera ni pie, título y descripción de Angular, sin indexar. |
| Estados de carga | FR-004, FR-009 | Máscara «Procesando datos...» hasta el primer mensaje; error con «Reintentar» si falla la lectura o si no llega mensaje en 10 s; cada visita empieza limpia. |
| Diseño | FR-005 | Tarjeta de escritorio desde 992 px y columna móvil por debajo, con un único estado de sala. |
| Canal | FR-006, FR-007, FR-008 | Un socket por visita; once tipos de mensaje; reconexión con credencial nueva en cada intento, hasta 6 intentos; sin recarga REST tras reconectar. |
| Cuenta atrás y feed | FR-010, FR-011 | Cuenta atrás en HH:MM:SS con horas totales, calculada contra la hora de Lima; al llegar a cero, sonido de inicio y botón activo. |
| Reloj | FR-012, FR-013 | Pasos a 7, 10 y 13 s; resincronización con `bid.time`; parada y reanudación. |
| Puja | FR-015 a FR-018 | Una oferta por pulsación, candado con liberación por evento o por 15 s, tooltip de error 2,5 s, términos del día en formato `online`. |
| Saldo | FR-019 | Comprobación de saldo antes de abrir el canal; fallo equivale a sin saldo; reintento a los 60 s. |
| Cierre | FR-020 a FR-022 | Parada con máscara; cierre con modal de resultado; comentario `POST /comment/` con solo `{message}`. |
| Estado | FR-023 | Estado de sala en un store por visita; datos de servidor en TanStack Query, nunca en el store. |
| Accesibilidad y dispositivo | FR-024 a FR-028 | Sonidos solo en nueva oferta, mensaje de reserva e inicio; teclado y foco; sesión caducada gestionada centralmente; wake lock. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Carpeta nueva `features/live-auction/` con entrada cliente `index.ts` y entrada servidor `server.ts` | Un módulo propio con su máquina de estados; `server.ts` aísla las lecturas `server-only` (015 T028). | plan.md, Complexity Tracking |
| Store de Zustand por montaje (`createLiveStore`) con reductor puro `liveReducer(state, event)` que devuelve estado y efectos | Reglas testeables sin React ni red; los temporizadores se gestionan con claves y se cancelan al desmontar. | research R9, FR-023 |
| Reloj y barra con CSS, sin progressbar.js | Sin dependencias nuevas; la barra respeta la resincronización del servidor. | research R10, plan Technical Context |
| Reconexión del wrapper `ReconnectingSocket` (6 intentos, 1 a 8 s, jitter 500 ms) con credencial nueva por intento | Mismo patrón que 029 (FR-006 de 029). | research R6, FR-008 |
| Primer mensaje en 10 s; candado de oferta liberado en 15 s | Evitar máscaras infinitas (LV7) y botones bloqueados (LV5). | research R8, FR-004, FR-016 |
| Comprobación de saldo antes del canal; fallo cuenta como sin saldo; reintento a los 60 s | Corrige LV2 (Angular abría el canal antes de comprobar). | research R13, FR-019 |
| Entrada con sesión y sancionados comprobados en servidor | Constitución, principio V (versión 2.1.0). | plan Constitution Check |
| Términos con la familia `online` del registro de 028, por navegador y día de Lima | Formato idéntico al de Angular (SC-007). | research R12, FR-018 |
| El modal de resultado se extrae a `features/auctions` con variante `live` | Una sola vista para 029 y 030 (LQ20). | research R14, FR-021 |
| Comentario con `POST /comment/` solo con `{message}` | Paridad con Angular; la vinculación con usuario y subasta se confirma en la captura C13. | research R14, FR-022 |
| Ningún agente, script ni prueba E2E contra QA envía `bid.create` ni publica comentarios; las pruebas unitarias usan un socket falso | Regla del propietario para QA: las pujas de captura las hace el propietario a mano. | research R15, quickstart |
| Sin dependencias de terceros nuevas (Wake Lock y `Intl` nativos) | Restricción del plan. | plan Technical Context |

## Arquitectura del módulo

Archivos principales y su papel. Todas las rutas están verificadas en el repositorio.

| Archivo | Papel |
| --- | --- |
| `app/(standalone)/en-vivo/[uid]/page.tsx` | Server Component: uid, sesión, comprobación de sanción, detalle con el Bearer del visitante y sin caché, y render de `LiveAuctionRoom` o `LiveLoadError`. |
| `app/api/auctions/online/[uid]/live-channel/route.ts` | BFF: devuelve `{mode: "live", url}` con `NEXT_PUBLIC_SOCKET_URL` y ruta `/live/{id}/`. Una llamada por intento. |
| `app/api/auctions/online/[uid]/allowed/route.ts` | BFF: comprobación de saldo. |
| `app/api/auctions/online/[uid]/comment/route.ts` | BFF: `POST` del comentario del primer puesto. |
| `app/api/auctions/online/[uid]/live-status/route.ts` | BFF condicional: lectura del estado de cierre tras reconectar (ver [Puntos abiertos](#puntos-abiertos-y-discrepancias)). |
| `features/live-auction/server/live-reads.ts` | Lecturas y escrituras de servidor: `fetchLiveChannel`, `fetchLiveAllowed`, `fetchLiveStatus`, `postLiveComment`. |
| `features/live-auction/api/live-api.ts` | Contexto `LiveApiContext` (base de la API) y helpers cliente que nunca lanzan: `requestLiveChannel`, `requestLiveAllowed`, `requestLiveViewer`, `requestLiveStatus`, `postLiveComment`. |
| `features/live-auction/components/live-auction-room.tsx` | Raíz cliente: `LiveStoreProvider`, `useLiveBalance`, `useLiveChannel`, `useWakeLock`, `LiveSendContext`. |
| `features/live-auction/hooks/use-live-balance.ts` | Puerta de saldo: `checking`, `ok`, `blocked` y `leaving`; recomprobación a los 60 s. |
| `features/live-auction/hooks/use-live-channel.ts` | Canal de la sala: estados de conexión, límite de primer mensaje, cierre del socket y lectura de estado tras reconectar. |
| `features/live-auction/hooks/use-live-offer.ts` | Reglas de pulsación, términos del día, envío de `bid.create` y candado. |
| `features/live-auction/hooks/use-live-comment.ts` | Mutación del comentario y navegación a `/` (100 ms tras éxito). |
| `features/live-auction/hooks/use-wake-lock.ts` | Wake Lock de pantalla (opcional, FR-028). |
| `features/live-auction/realtime/live-channel.ts` | `createLiveChannel`: `ReconnectingSocket` con credencial nueva por intento. |
| `features/live-auction/realtime/live-frame.ts` | `parseLiveFrame`: convierte texto en `LiveFrame` o `null`; nunca lanza. |
| `features/live-auction/realtime/live-reducer.ts` | `liveReducer` y `createInitialLiveState`: reglas de la sala y efectos. |
| `features/live-auction/realtime/live-timers.ts` | `createLiveTimers` y `applyEffects`: temporizadores con clave, sonidos y scroll. |
| `features/live-auction/store/live-store.ts` | `createLiveStore`, `LiveStoreProvider`, `useLive`, `subscribeScroll`. |
| `features/live-auction/store/live-selectors.ts` | Valores derivados (máscara, candado, progreso de la barra, texto del martillo). |
| `features/live-auction/components/*.tsx` | Presentación: cabecera, contadores, feed, barra de martillo, cuenta atrás, ranking, panel de usuarios, botón de puja, tooltip, términos, alerta, diálogo de saldo, modal de resultado, finalizada, anuncios para lectores de pantalla. |
| `features/live-auction/constants.ts` | Copy, tiempos (`FIRST_MESSAGE_TIMEOUT_MS`, `OFFER_TIMEOUT_MS`, `BALANCE_REDIRECT_TIME_MS`), pasos del martillo y recursos. |
| `features/live-auction/mappers.ts`, `types.ts`, `lib/countdown.ts` | Mapeo del detalle a `LiveAuction`, tipos, cuenta atrás con hora de Lima. |
| `features/live-auction/index.ts` y `server.ts` | Entradas cliente y servidor. |
| `features/auctions/components/result/result-modal.tsx` | Modal de resultado compartido (variante `live`, también usada por 029). |
| `shared/hooks/use-media-query.ts`, `shared/lib/play-sound.ts` | Punto de corte de 992 px y reproducción de sonidos. |

```mermaid
flowchart LR
  subgraph NAV["Navegador"]
    PG["page.tsx Server Component"]
    RM["LiveAuctionRoom"]
    BAL["useLiveBalance"]
    CH["useLiveChannel"]
    OF["useLiveOffer"]
    CM["useLiveComment"]
    WL["useWakeLock"]
    ST["LiveStoreProvider y createLiveStore"]
    RED["liveReducer puro"]
    TM["createLiveTimers"]
    SEL["live-selectors"]
    LC["createLiveChannel"]
    RS["ReconnectingSocket de core"]
    FP["parseLiveFrame"]
    UI["Feed ranking contadores barra y cuenta atras"]
    RES["ResultModal variante live"]
  end
  subgraph BFF["Route Handlers del servidor"]
    H1["GET online uid allowed"]
    H2["GET online uid live-channel"]
    H3["POST online uid comment"]
    H4["GET online uid live-status condicional"]
    V0["GET online uid viewer de 015"]
  end
  SRV["features/live-auction/server live-reads"]
  API["API upstream NEXT_PUBLIC_API_URL"]
  WS["Socket NEXT_PUBLIC_SOCKET_URL live id"]

  PG --> RM
  PG --> SRV
  RM --> BAL
  RM --> CH
  RM --> OF
  RM --> WL
  RM --> ST
  RM --> UI
  RM --> RES
  BAL --> H1
  CH --> LC
  LC --> RS
  LC --> FP
  RS --> H2
  RS --> WS
  CH -.-> H4
  CH --> ST
  OF --> V0
  OF --> LC
  CM --> H3
  RES --> CM
  ST --> RED
  ST --> TM
  TM -.-> ST
  SEL -.-> ST
  UI --> SEL
  H1 --> SRV
  H2 --> SRV
  H3 --> SRV
  H4 --> SRV
  V0 --> SRV
  SRV --> API
```

## Store de la sala

El estado de la sala vive en un store de Zustand (vanilla) creado por montaje con `createLiveStore(initial)`. `LiveStoreProvider` crea el store con `createInitialLiveState(auction, Date.now())`, lo destruye al desmontar y evita que una visita herede estado de otra (FR-009). El store contiene un único campo `live` con el estado de la sala. Cada cambio pasa por `dispatch(event)`, que:

1. Llama a `liveReducer(state, event)`, función pura que devuelve `{state, effects}`.
2. Si el estado cambió, lo guarda.
3. Aplica los efectos en orden con `applyEffects`: temporizadores (`schedule` y `cancel` por clave), sonidos (`playSound`) y scroll del feed (`scrollFeed`).

Campos de `LiveState` (`types.ts`):

| Campo | Contenido |
| --- | --- |
| `connection` | `idle`, `connecting`, `open`, `reconnecting` (con intento) o `failed`. |
| `initSocket`, `activeLiveAuction`, `stop`, `finished` | Primer mensaje recibido, sala iniciada (inicio alcanzado), parada y finalización. |
| `amount` | Importe de la siguiente oferta; 0 hasta el primer `bid.amount`. |
| `offers`, `nextFeedId` | Feed (ofertas y mensajes de reserva) con identificadores estables. |
| `ranking`, `counters` | Filas del ranking y contadores (`totalOffer`, `participants`, `ownOffers`). |
| `clock`, `barResync`, `attempts`, `delayStep` | Reloj de martillo: segundos, resincronización de la barra, pasos visibles y paso pendiente de limpiar. |
| `sending`, `error` | Candado de oferta y texto del error del servidor. |
| `dialogModalTerm`, `termsMissing`, `openUsers` | Diálogos de términos, alerta de términos ausentes y panel de usuarios. |
| `result` | Resultado personal (`place`, `amount`, `hasReserve`) recibido en `bid.close`. |

Temporizadores con clave (`TimerKey`): `clock` (1 s), `delayStep` (2 s), `bidError` (2,5 s) y `offer` (15 s). Programar una clave ya armada sustituye su temporizador.

Selectores (`live-selectors.ts`): `selectMask` (sin primer mensaje, salvo que el socket haya fallado, o parada), `selectCanSendBid` (sin envío pendiente, sin parada y sin diálogo de términos abierto), `selectButtonDisabled` (sin inicio o con envío pendiente), `selectBarProgress` (0 antes del segundo 5, lleno desde el 13), `selectCallMessage` y `selectButtonAmount`. Cada componente se suscribe solo a su selector mediante `useLive`, de modo que un contador no vuelve a renderizar el feed.

## Flujos principales

### Entrar en la sala

```mermaid
sequenceDiagram
  participant B as Navegador
  participant P as Page en-vivo
  participant BFF as Route Handlers
  participant API as API upstream
  participant WS as Socket en vivo
  B->>P: GET /en-vivo/uid
  P->>P: valida uid y lee la sesion
  alt sin sesion
    P-->>B: redirect a login con retorno
  end
  P->>API: standing de cuenta con Bearer
  alt sancionado
    P-->>B: redirect al detalle online
  end
  P->>API: detalle de la subasta con Bearer del visitante y sin caché
  P-->>B: HTML con LiveAuctionRoom
  B->>BFF: GET online uid allowed
  BFF->>API: GET products uid allowed con Bearer
  API-->>BFF: has_balance
  BFF-->>B: status ok y hasBalance
  alt sin saldo o fallo de comprobacion
    B-->>B: dialogo Saldo insuficiente sin canal
  else con saldo
    B->>BFF: GET online uid live-channel
    BFF->>API: detalle para el id numerico y token
    API-->>BFF: token
    BFF-->>B: url con token
    B->>WS: conexion WebSocket
    WS-->>B: primer mensaje
    B-->>B: mascara fuera y sala visible
  end
```

Notas: la página decide la entrada en servidor (sesión, sanción y detalle) antes de renderizar. Si la lectura de standing falla, la página admite al visitante y el handler del canal vuelve a comprobar. Si el detalle falla, se muestra `LiveLoadError` con «Reintentar».

### Recibir ofertas en tiempo real

```mermaid
sequenceDiagram
  participant WS as Socket en vivo
  participant CH as createLiveChannel
  participant ST as Store y liveReducer
  participant TM as Temporizadores
  participant SN as Sonidos
  participant UI as Componentes
  WS->>CH: texto JSON con type y message
  CH->>CH: parseLiveFrame sin lanzar errores
  alt trama invalida, ignorada o desconocida
    CH-->>CH: se descarta sin cambios visibles
  else trama valida
    CH->>ST: dispatch frame
    ST->>ST: liveReducer devuelve estado y efectos
    ST->>SN: sonido OTROS LANCES en bid.new
    ST->>TM: armar reloj de 1 s y cancelar oferta pendiente
    ST->>UI: nuevo item en feed y scroll al final
    ST->>UI: ranking y contadores segun el tipo
  end
  loop cada segundo sin ofertas
    TM->>ST: clockTick
    ST->>UI: paso a la 1 en 7 s o a las 2 en 10 s o a las 3 en 13 s
    ST->>UI: barra desde el segundo 5 hasta el 14
  end
```

Tipos de mensaje (`LiveFrame`, `live-frame.ts`): `bid.time` (segundos, resincroniza el reloj), `bid.amount` (siguiente importe), `bid.new` (alias, importe y avatar), `bid.message` (texto de reserva), `bid.ranking`, `bid.error`, `bid.total`, `bid.participants`, `bid.offers`, `bid.stop` y `bid.close` (resultado personal). Los tipos `extra.time`, `room.stats` y `bid.resumen` se ignoran.

### Mejorar la oferta y sus errores

```mermaid
sequenceDiagram
  participant U as Visitante
  participant OF as useLiveOffer
  participant ST as Store
  participant V as Viewer de 015
  participant T as Terminos del dia
  participant WS as Socket en vivo
  U->>OF: pulsa Mejorar tu oferta
  OF->>ST: selectCanSendBid
  alt envio pendiente parada o dialogo abierto
    ST-->>OF: no hace nada sin candado
  else puede enviar
    OF->>V: lectura de preoferta cacheada o nueva
    alt tiene preoferta o termino aceptado hoy
      OF->>WS: bid.create con message amount y terms true
      alt socket no abierto
        WS-->>OF: send devuelve false sin candado
      else enviado
        OF->>ST: bidSubmitted y candado con timeout de 15 s
      end
    else sin preoferta ni termino de hoy
      OF->>T: abrir terminos o alerta si no hay texto ni PDF
      U->>T: marca Acepto tras llegar al final
      T->>OF: termsClosed con aceptado
      OF->>OF: recordAcceptance y envia el importe mas reciente
    end
  end
  alt bid.error del servidor
    WS-->>ST: bid.error con texto
    ST->>U: tooltip rojo 2,5 s y candado liberado
  else bid.new de cualquiera
    WS-->>ST: bid.new
    ST->>U: candado liberado y reloj reiniciado
  else sin respuesta en 15 s
    ST->>U: candado liberado en silencio
  end
```

Reglas de pulsación: el botón está deshabilitado antes del inicio y mientras hay envío pendiente. El importe se envía tal cual, incluido 0 antes del primer `bid.amount` (paridad con Angular). Un envío que no sale por el socket no toma candado. La conexión que no está en `open` libera el candado.

### Reconexión

```mermaid
sequenceDiagram
  participant RS as ReconnectingSocket
  participant CH as useLiveChannel
  participant ST as Store
  participant BFF as live-channel y live-status
  participant WS as Socket en vivo
  WS-->>RS: cierre inesperado
  RS->>ST: connection reconnecting intento 1
  ST-->>ST: Reconectando visible y candado liberado
  RS->>RS: espera backoff de 1 s con jitter
  RS->>BFF: credencial nueva para este intento
  alt credencial sin url
    BFF-->>RS: unauthenticated o sanctioned
    RS-->>CH: sesion expirada o fallo sin reintento
  else credencial correcta
    RS->>WS: nueva conexion con token nuevo
    WS-->>RS: open
    RS->>ST: connection open
    CH->>BFF: GET live-status una vez tras la caida
    alt closed true
      CH->>ST: auctionFinished y socket cerrado
    else closed false o fallo
      CH-->>ST: sin cambios y el feed se conserva
    end
  end
  Note over RS,ST: Tras 6 intentos fallidos aparece No pudimos conectar con la subasta y Reintentar
  ST->>CH: retry desde failed
  CH->>RS: nuevo intento desde el 1
```

El reductor no recarga los datos de la sala. Tras reconectar, ranking, contadores e importe se actualizan con los siguientes mensajes del servidor. Las ofertas hechas durante la caída no se rellenan en el feed.

### Cierre y salida

No existe un hook `useExitConfirm` en `features/live-auction`. El hook equivalente de 029 vive en `features/multiple-auction-room`. La salida de esta sala ocurre al terminar la subasta, sin confirmación previa.

```mermaid
sequenceDiagram
  participant WS as Socket en vivo
  participant ST as Store
  participant UI as Sala
  participant M as Modal de resultado
  participant BFF as Route Handler comment
  participant U as Visitante
  WS->>ST: bid.stop
  ST->>UI: mascara Procesando datos y reloj parado
  WS->>ST: bid.close con resultado propio
  ST->>UI: socket cerrado y resultado guardado
  ST->>M: abrir modal no cerrable por fuera
  alt primer puesto
    U->>M: escribe comentario y pulsa Enviar
    M->>BFF: POST comment solo con message
    alt comentario guardado
      M->>U: redirect a / tras 100 ms
    else error
      M->>U: toast Error al procesar datos 10 s y modal abierto
    end
  else otro puesto
    U->>M: pulsa la X
    M->>U: redirect a /
  end
```

El diálogo de saldo también sale a `/` sin confirmación: «Aceptar» lo hace al instante, y el temporizador de 60 s lo hace si el visitante no ha recargado saldo.

## Estados

### Conexión del socket (`ReconnectingSocket`)

```mermaid
stateDiagram-v2
  [*] --> idle
  idle --> connecting: start
  connecting --> open: onopen
  connecting --> idle: credencial sin url
  connecting --> reconnecting: fallo de credencial o cierre
  open --> reconnecting: cierre inesperado
  reconnecting --> connecting: backoff cumplido u online
  reconnecting --> failed: 6 intentos agotados
  failed --> connecting: retry Reintentar
  connecting --> closed: dispose
  open --> closed: dispose o bid.close
  reconnecting --> closed: dispose
  failed --> closed: dispose
  closed --> [*]
```

El hook añade dos reglas que no son del socket. Si no llega ningún mensaje en 10 s desde cada intento de conexión, el canal se cierra y la sala pasa a `failed`. Si la credencial responde `sanctioned`, la sala pasa a `failed` sin reintentos.

### Comprobación de saldo (`useLiveBalance`)

```mermaid
stateDiagram-v2
  [*] --> checking
  checking --> ok: hasBalance true
  checking --> blocked: sin saldo o fallo o sin respuesta
  checking --> leaving: sesion caducada
  blocked --> ok: recomprobacion a 60 s con saldo
  blocked --> leaving: Aceptar o recomprobacion sin saldo
  ok --> [*]
  leaving --> [*]
```

### Estados visibles de la sala

| Estado | Condición | Lo que ve el visitante |
| --- | --- | --- |
| Carga | Sin primer mensaje | Máscara «Procesando datos...». |
| Antes del inicio | Hora de inicio en Lima posterior al reloj del cliente | «Iniciaremos la subasta en:» con cuenta atrás. Botón deshabilitado. |
| En vivo | Inicio alcanzado | Feed, reloj de martillo y botón activo. |
| Reconectando | `reconnecting` | Aviso «Reconectando…». |
| Fallo | `failed`, error del detalle o sancionado | «No pudimos conectar con la subasta.» o `LiveLoadError`, con «Reintentar». |
| Parada | `bid.stop` | Máscara y botón bloqueado. |
| Finalizada | `auctionFinished` | «Subasta finalizada» en lugar del feed (solo tras la lectura de estado). |
| Resultado | `bid.close` | Modal de resultado. |

## Modelo de datos y contratos

### Endpoints del API upstream

Llamadas solo desde el servidor, con `NEXT_PUBLIC_API_URL` como base. Estado según `contracts/api.md`.

| Id | Método y ruta | Autenticación | Uso | Estado |
| --- | --- | --- | --- | --- |
| L1 | `GET /products/{uid}/` | Pública, Data Cache 60 s; en la sala, Bearer y sin caché | Detalle de la página de la sala (Bearer) y `id` numérico del canal (caché pública) | Existente; `consider_reservation_price` añadido |
| L1b | `GET /products/{uid}/` | Bearer, `no-store` | Estado de cierre del `live-status` | Condicional (C12) |
| L2 | `GET /products/{uid}/token/` | Bearer (tras leer standing) | Token del socket | Existente |
| L3 | `wss://…/live/{id}/?token=…` | Token en la consulta | Socket de la sala | Código derivado, sin captura |
| L4 | `GET /products/{uid}/allowed/` | Bearer | Comprobación de saldo | Nuevo en 030 |
| L5 | `POST /comment/` | Bearer | Comentario `{message}` | Nuevo en 030 |

### Route Handlers propios

Todos exportan `dynamic = "force-dynamic"` y responden `Cache-Control: private, no-store`. El token de sesión nunca sale del servidor. Un `uid` que no cumple `AUCTION_UID_PATTERN` responde 404.

| Ruta | Método | Respuestas principales |
| --- | --- | --- |
| `/api/auctions/online/[uid]/live-channel` | GET | 200 `{mode: "live", url}` con `NEXT_PUBLIC_SOCKET_URL` y `/live/{id}/?token=`. 403 `unauthenticated` o `sanctioned`. 404 si no existe. 502 `upstream`. |
| `/api/auctions/online/[uid]/allowed` | GET | 200 `{status: "ok", hasBalance}` o `{status: "guest"}` (sesión caducada). 502 si falla. |
| `/api/auctions/online/[uid]/comment` | POST | Cuerpo `{message}`; 400 `invalid` si no es texto o si mide 0 o más de 500 caracteres tras recortar. 200 `{ok: true}`. 401 `unauthenticated`. 502 `upstream`. |
| `/api/auctions/online/[uid]/live-status` | GET | 200 `{closed}`. 401 o 502. Existe en código aunque el gate no esté cerrado. |

Reutilizado: `GET /api/auctions/online/[uid]/viewer` (015), que devuelve `hasPreoffer` y `standing`, y `GET /api/auth/expired` (021).

Desde el 2026-12-04, `GET /api/auctions/online/[uid]/viewer?terms=1` añade `terms` (`companySlug`, `termsPdfUrl`, `termsHtml`, `hasVisibleTerms`), leído del mismo detalle con el Bearer del visitante y sin caché. La sala decide con esos términos si abre el diálogo o la alerta, y usa las props del servidor solo si esa lectura no es `ok`. Sin `terms=1` la respuesta no cambia.

### Contrato del socket (código derivado, sin captura)

Sobre `{"type": string, "message": unknown}`. El cliente solo envía un tipo de trama:

```json
{"type": "bid.create", "message": 1200, "terms": true}
```

El envío solo se produce cuando `selectCanSendBid` se cumple, el cliente acepta los términos del día y el socket está abierto. Los nombres de las claves y los tipos se confirmarán con la captura LQ13. Hasta entonces, `live-frame.ts` y los fixtures de prueba son código derivado.

### Tipos de datos principales

| Tipo | Origen | Campos |
| --- | --- | --- |
| `LiveAuction` | `toLiveAuction` (mappers) | `uid`, `id` (numérico, para el canal), `name`, `startsAt` (epoch ms de la hora de Lima; `null` equivale a en vivo), `mainImage`, `feeName`, `considerReservationPrice`, `companySlug`, `termsPdfUrl`, `termsHtml`. |
| `LiveFrame` | `parseLiveFrame` | Tipos listados en el flujo de recepción. |
| `LiveResult` | `AuctionResult` de `features/auctions` | `place`, `amount`, `hasReserve`. |
| Registro de términos | `features/auctions/lib/terms-acceptance.ts` | Clave `pasalaposta-storage.online.{slug}` con la fecha de Lima en JSON, idéntica a la de Angular. |

### Constantes de tiempo

| Constante | Valor | Uso |
| --- | --- | --- |
| `CLOCK_TICK_MS` | 1 s | Tick del reloj de martillo. |
| `PROGRESSBAR_TIMINGS` | 5, 7, 10, 13 s | Inicio de la barra y pasos. |
| `PROGRESSBAR_DURATION_MS` | 9 s | Duración de la barra. |
| `CLOCK_MAX_S` | 14 s | Límite de `bid.time` válido. |
| `DELAY_STEP_MS` | 2 s | Ocultar pasos 1 y 2. |
| `TOOLTIP_DELAY_MS` | 2,5 s | Tooltip de error. |
| `FIRST_MESSAGE_TIMEOUT_MS` | 10 s | Primer mensaje tras conectar. |
| `OFFER_TIMEOUT_MS` | 15 s | Candado de oferta. |
| `BALANCE_REDIRECT_TIME_MS` | 60 s | Recomprobación de saldo. |
| `COMMENT_NAVIGATE_DELAY_MS` | 100 ms | Salida a `/` tras comentar. |
| `COMMENT_ERROR_TOAST_MS` | 10 s | Aviso de error del comentario. |

### Recursos y copy

Textos en `LIVE_COPY` y sonidos en `LIVE_ASSETS` (`features/live-auction/constants.ts`): `/audio/inicio-auction.mp3` (inicio), `/audio/otros-lances.mp3` (cada oferta) y `/audio/se-levanta-precio-de-reserva.mp3` (mensaje de reserva). El modal de resultado usa `RESULT_COPY` y `RESULT_ASSETS` de `features/auctions`.

## Pruebas

Hay 43 archivos de prueba de Vitest bajo el módulo y sus rutas, y un archivo Playwright opt-in.

| Ubicación | Qué cubre |
| --- | --- |
| `features/live-auction/__tests__/` | Constantes, entradas, mapeo y `support/fake-web-socket.ts` (seam del `WebSocketImpl`) y `support/wait-until.ts`. |
| `features/live-auction/__tests__/fixtures/` | `auction-detail.ts`, `raw-auction-detail.ts` y `live-frames.ts`. Son datos solo de prueba, no se sirven ni se usan en la aplicación. Los frames están marcados como `code-derived, not observed`. |
| `features/live-auction/realtime/__tests__/` | Parser de tramas, reductor (una prueba por fila de `data-model.md` §6), temporizadores y canal. |
| `features/live-auction/store/__tests__/` | Selectores y store (instancias independientes, limpieza al desmontar, sin re-render innecesario). |
| `features/live-auction/hooks/__tests__/` | Saldo, canal, comentario, oferta y wake lock. |
| `features/live-auction/components/__tests__/` | Sala completa, flujo del reloj, cierre, resultado, cuenta atrás, ranking, términos, anuncios y accesibilidad. |
| `features/live-auction/lib/__tests__/countdown.test.ts` | Cuenta atrás con hora de Lima; también se ejecuta en los proyectos `tz-lima`, `tz-tokyo` y `tz-new-york`. |
| `features/live-auction/api/__tests__/live-api.test.ts` | Helpers cliente contra un servidor HTTP local. |
| `app/(standalone)/en-vivo/[uid]/__tests__/page.test.tsx` | Entrada de la página: sesión, sanción y detalle. |
| `app/api/auctions/online/[uid]/{live-channel,allowed,comment,live-status}/__tests__/route.test.ts` | Handlers contra un servidor HTTP local. |
| `e2e/en-vivo-live.spec.ts` | Playwright opt-in, con E1 a E9 y casos E6a a E6c. Se omite sin `E2E_LIVE_AUCTION=1`, `E2E_LIVE_UID` y `E2E_LIVE_STORAGE_STATE`. Nunca envía `bid.create` ni comentarios (guardas `forbidBids` y `guardQaChannel`). |

Reglas de prueba: no se mockean `fetch` ni la capa de datos del servidor. Los handlers se prueban contra servidores locales con `startLocalApi`, y el socket se sustituye solo por el seam del `WebSocketImpl`.

## Historial de cambios

Estas son las fechas registradas en los artefactos y en el spec:

- **2026-11-02:** la captura del gate LQ13 se hará con la sesión única del propietario, como en 029 (`research.md` R15 y `contract-capture.md`).
- **2026-11-03:** creación del spec (estado Draft) y sesión de clarificaciones con las reglas de entrada, la política de reconexión, la comprobación de saldo, la captura de cierre perdido y la vinculación del comentario.
- **2026-11-03:** decisión del propietario que revierte LV6 a la paridad con Angular: el importe empieza en 0 y las guardas de pulsación son las de Angular (`spec.md`, Clarifications).
- **2026-11-03:** la constitución pasa de 2.0.0 a 2.1.0 (principio V y entrada 11 de la bitácora) antes de `/speckit-plan` (`spec.md`, Assumptions).
- **2026-11-03:** plan, research, data-model y tasks. El resultado de la fase S16 se registra con frames derivados del código, y las tareas de captura T027 a T032 siguen abiertas (`tasks.md`).
- **2026-12-04:** los términos de la sala se leen con el detalle del visitante (`/viewer?terms=1`) y las props del servidor quedan como respaldo (`spec.md`, FR-018 y Change log).
- **2026-12-04:** la página de la sala lee el detalle con el Bearer del visitante y sin Data Cache (`cache: "no-store"`), como `liveService.byId()` de Angular. Las páginas públicas de detalle mantienen ISR (`spec.md`, Change log).
- **2026-12-04:** las filas de oferta del feed recuperan el diseño de Angular (tarjeta gris redondeada, centrada, con el importe junto al alias y no debajo) tras un reporte de QA del cliente (`spec.md`, Change log).

## Puntos abiertos y discrepancias

- **Gate LQ13 abierto.** Las tareas T027 a T032 (captura, R15-result y firma del propietario) están sin marcar. `capture/README.md` indica «Status: not started». Sin embargo, `tasks.md` marca como hechas tareas realtime de las fases S06 a S16 (por ejemplo T064, T065 a T070, T075 a T110). Esas tareas se ejecutaron sobre el contrato derivado del código, algo que el plan prohíbe. Los contratos `realtime.md` y `api.md` siguen en estado «code-derived, unverified».
- **`live-status` implementado y usado sin decisión C12.** El spec dice que el fallback solo se construye si la captura C12 demuestra que el cierre no se reenvía. En código existe la ruta y `useLiveChannel` la consulta siempre tras cada reconexión. Además, `fetchLiveStatus` deduce el cierre de `winner` no vacío, un campo que el contrato dejó pendiente de la captura.
- **Mascara tras parar.** FR-013 y la tarea T084 dicen que un `bid.new` posterior a una parada «levanta la máscara». El reductor conserva `stop` (regla P-05 y prueba `live-reducer.test.ts`). El comportamiento de código es reproducir Angular.
- **Guardas de pulsación.** `research.md` R12 incluye en la guarda `connection.kind === "open"` y `nextAmount !== null`. El código depende del botón deshabilitado y de que `send()` devuelva `false` cuando el socket no está abierto.
- **Comentario sin verificar.** La vinculación del comentario con el usuario y la subasta (C13) depende de la captura manual del propietario. El código envía solo `{message}`.

## Artefactos SpecKit

- [spec.md](/artefactos/030-subasta-en-vivo/spec)
- [plan.md](/artefactos/030-subasta-en-vivo/plan)
- [research.md](/artefactos/030-subasta-en-vivo/research)
- [data-model.md](/artefactos/030-subasta-en-vivo/data-model)
- [quickstart.md](/artefactos/030-subasta-en-vivo/quickstart)
- [tasks.md](/artefactos/030-subasta-en-vivo/tasks)
- [contracts/api.md](/artefactos/030-subasta-en-vivo/contracts/api)
- [contracts/route-handlers.md](/artefactos/030-subasta-en-vivo/contracts/route-handlers)
- [contracts/realtime.md](/artefactos/030-subasta-en-vivo/contracts/realtime)
- [contracts/pages.md](/artefactos/030-subasta-en-vivo/contracts/pages)
- [contracts/contract-capture.md](/artefactos/030-subasta-en-vivo/contracts/contract-capture)
- [capture/README.md](/artefactos/030-subasta-en-vivo/capture/)
- [checklists/requirements.md](/artefactos/030-subasta-en-vivo/checklists/requirements)
