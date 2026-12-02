---
sidebar_position: 5
title: Tiempo real
description: Canales WebSocket de las subastas en línea, la sala en vivo (030) y la sala de subasta múltiple (029), con reconexión, credenciales de un solo uso y estados visibles.
---

# Tiempo real

Las salas de subasta reciben cambios (lotes, cuenta atrás, pujas, comentarios) por **WebSocket**. El navegador nunca construye la URL del socket: la pide a un Route Handler, que lee la cookie de sesión y devuelve una credencial nueva en cada intento de conexión.

## Piezas comunes

| Pieza | Archivo | Función |
|---|---|---|
| Socket con reconexión | `core/realtime/reconnecting-socket.ts` | Clase `ReconnectingSocket`. Reintenta con backoff exponencial y jitter, hasta `maxAttempts` (6 por defecto). Antes de cada conexión pide una URL nueva. |
| URL del socket | `NEXT_PUBLIC_SOCKET_URL` | Base de los canales (variable pública, definida en la constitución). |
| Credencial | Route Handlers bajo `app/api/auctions/**/channel` y `live-channel` | Leen la cookie, piden la credencial a la API y construyen la URL del socket en el servidor. |

Cada sala expone su estado de conexión al usuario (conectando, conectada, reintentando, desconectada). Tras reconectar, recarga los lotes o el estado para no quedarse con datos antiguos (FR-006 de la spec 029).

## Subasta en línea: preoferta

`features/auctions/realtime/preoffer-channel.ts` abre el canal de **preoferta** de una subasta en línea:

1. `fetchChannelCredential` llama a `GET /api/auctions/online/{uid}/channel` (mismo origen). Un 403 (invitado o visitante sancionado) devuelve `null`, y el canal no se abre.
2. Con la credencial, `createPreofferChannel` abre `{NEXT_PUBLIC_SOCKET_URL}/preoffer/{id}/?token=…`.
3. `preoffer-reducer.ts` aplica los mensajes al estado de la preoferta.

## Sala en vivo (030)

La ruta es `app/(standalone)/en-vivo/[uid]/page.tsx`. Su estado vive en `features/live-auction/`:

| Pieza | Archivo |
|---|---|
| Credencial del canal | `GET /api/auctions/online/[uid]/live-channel` (`app/api/auctions/online/[uid]/live-channel/route.ts`), pedida con `requestLiveChannel` en `features/live-auction/api/live-api.ts` |
| Canal y envío | `features/live-auction/realtime/live-channel.ts` (`createLiveChannel`), con `LiveSocketContext` y `LiveSendContext` |
| Reducer y marco | `live-reducer.ts`, `live-frame.ts` |
| Temporizadores | `live-timers.ts` (cuenta atrás previa al inicio y tiempos de la subasta) |
| Hooks | `use-live-channel.ts`, `use-live-offer.ts`, `use-live-comment.ts`, `use-live-balance.ts` |
| Pantalla activa | `use-wake-lock.ts` pide un *screen wake lock* mientras la sala está abierta (FR-028). Si el navegador lo rechaza, la sala funciona igual. |

Antes de abrir el canal, la sala comprueba el saldo con `GET /api/auctions/online/[uid]/allowed` y, si falta o falla, **no abre el canal** y muestra "Saldo insuficiente" (véase [Autenticación y sesión](/docs/arquitectura/autenticacion-sesion)).

```mermaid
sequenceDiagram
  participant B as Navegador
  participant R as Route Handler live-channel
  participant A as API REST
  participant W as WebSocket
  B->>R: GET api auctions online uid live-channel
  R->>A: pide id y token del canal con la cookie
  A-->>R: id y token
  R-->>B: URL del socket con credencial nueva
  B->>W: conecta con la URL
  W-->>B: mensajes de lote, cuenta atrás y pujas
  W--xB: se corta la conexión
  B->>R: nueva credencial antes de reintentar
```

## Sala de subasta múltiple (029)

La ruta es `app/(standalone)/sala-subasta-multiple/[slug]/page.tsx`. Sus piezas están en `features/multiple-auction-room/`:

| Pieza | Archivo |
|---|---|
| Canal | `realtime/room-channel.ts` (`createRoomChannel`), `hooks/use-room-channel.ts` |
| Credencial | `GET /api/auctions/multiple-rooms/[slug]/channel`, pedida con `fetchRoomChannel` (`api/room-api.ts`) |
| Lotes iniciales | `GET /api/auctions/multiple-rooms/[slug]/room` (lectura en el servidor, `server/room-reads.ts`) |
| Usuarios conectados | `hooks/use-connected-users.ts` (estado por instancia de navegador) |
| Estado de lotes | `realtime/room-reducer.ts`, `room-frame.ts`, `room-timers.ts` |
| Entrada | `hooks/use-room-gate.ts` aplica las reglas de sesión, términos y saldo antes de mostrar la sala |

El render inicial sale del servidor, y después la sala se hidrata con los datos del WebSocket (Principio III). Las pruebas de `features/multiple-auction-room/realtime/__tests__/` cubren el canal, el marco de mensajes, el reducer y los temporizadores.

## Estados de conexión

```mermaid
stateDiagram-v2
  [*] --> Conectando
  Conectando --> Conectada: socket abierto
  Conectada --> Reintentando: se corta la conexión
  Reintentando --> Conectando: espera backoff y pide URL nueva
  Reintentando --> Desconectada: se agotan maxAttempts
  Desconectada --> Conectando: el usuario reintenta
```

## Reglas que no cambian

- La credencial es de un solo uso por intento. Nunca se guarda en `localStorage`.
- El canal no se abre si la comprobación de saldo falla (falla cerrada).
- Las respuestas de canal son dinámicas y no se cachean (véase [Caché y revalidación](/docs/arquitectura/cache-revalidacion)).

## Referencias

- Artefactos: [spec 029](/artefactos/029-sala-subasta-multiple/spec), [contracts/realtime 029](/artefactos/029-sala-subasta-multiple/contracts/realtime), [spec 030](/artefactos/030-subasta-en-vivo/spec), [contracts/realtime 030](/artefactos/030-subasta-en-vivo/contracts/realtime).
