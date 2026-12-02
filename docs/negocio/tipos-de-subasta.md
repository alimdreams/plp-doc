---
id: tipos-de-subasta
title: Tipos de subasta
sidebar_position: 2
description: Modalidades de subasta que existen en el código del front end (online individual, sobre cerrado, múltiple y colecciones curadas), sus reglas, rutas, carpetas y diagramas de una puja.
---

# Tipos de subasta

El front end distingue **tres tipos de subasta** en el código (`AuctionKind`: `auctions`, `sealed` y `multiple`) y tres **colecciones curadas** que muestran subastas de cualquiera de esos tipos. La **sala en vivo** no es un tipo propio: es el modo de puja en tiempo real de la subasta online individual y de la subasta múltiple.

Esta página describe cada modalidad desde el punto de vista del postor, sus reglas verificables en el código y la ruta por la que se entra.

## En este artículo

- Audiencia y prerrequisitos
- Vista general
- Subasta online individual
- Subasta a sobre cerrado
- Subasta múltiple
- Colecciones curadas
- Tiempos y reglas comunes
- Comparación de modalidades
- Pasos siguientes

:::info Audiencia y prerrequisitos
Para desarrolladores front end. Conviene haber leído [Qué es Pasa la Posta](/docs/negocio/que-es-pasa-la-posta). Los términos como *pre-oferta*, *lote* o *sobre cerrado* están en el [Glosario](/docs/negocio/glosario).
:::

## Vista general

| Tipo en el código | Nombre para el usuario | Qué se vende | Cómo se puja |
|---|---|---|---|
| `auctions` (`online`) | Subasta online individual | Un bien por subasta | Pre-oferta y luego puja en la sala en vivo |
| `sealed` | Subasta a sobre cerrado | Un bien; cada postor envía una oferta oculta | Una sola oferta por postor, sin ver las demás |
| `multiple` | Subasta online múltiple | Varios lotes de una misma empresa | Puja directa por lote en la sala de la empresa |
| Colección `seminuevos`, `siniestrados`, `today` | Vehículos seminuevos, vehículos siniestrados, subastas del día | Subastas filtradas por una categoría o por el día | Depende del tipo de cada subasta |

```ts title="features/auctions/types.ts"
export type AuctionKind = "auctions" | "sealed" | "multiple";
```

En las tarjetas de la sección "Mis subastas" el tipo se codifica con un número: `1` online, `2` sobre cerrado y `3` múltiple (`features/my-auctions/types.ts`). En las colecciones, el tipo llega en el campo `type` y lo traduce `auctionKindOfType` (`features/auctions/collection-mappers.ts`).

## Subasta online individual

**Para el usuario.** Cada bien tiene su subasta con fecha y hora de inicio. Antes de que empiece, un postor registrado puede presentar una **pre-oferta** desde el detalle. Cuando faltan 60 segundos o menos, el detalle ofrece entrar a la **sala en vivo** (`/en-vivo/{uid}`), donde se sigue la puja en tiempo real.

| Concepto | Regla |
|---|---|
| Listado y detalle | `/subastas` y `/subastas/[uid]`. Unidad de datos en `features/auctions/` (015). |
| Pre-oferta | Solo para usuarios con sesión y sin sanción. Un invitado ve la tarjeta de invitado y el botón lleva a `/auth/login`. Se requiere aceptar los términos del modal antes de enviar. |
| Sala en vivo | `/en-vivo/[uid]` (`app/(standalone)/en-vivo/[uid]/page.tsx`). Requiere sesión. Un usuario sancionado es redirigido al detalle. |
| Control de saldo | Sin saldo, la sala no abre el canal: se muestra un diálogo con enlace a `/admin/recargar-saldo`. Se vuelve a comprobar a los 60 s (`BALANCE_REDIRECT_TIME_MS`). Si sigue sin saldo, se envía a `/`. |
| Oferta en vivo | Frame `bid.create` con `message` (el monto siguiente) y `terms: true`. |
| Cierre | Lo decide el servidor. La FAQ publicada indica que la subasta cierra 12 segundos después del último lance. El front end recibe el resultado en el frame `close`. |
| Incrementos | El servidor calcula el siguiente monto (`nextAmount`). La FAQ indica un máximo de 5 incrementos o hasta 3 minutos antes del inicio; ese límite no aparece validado en este repositorio, así que se aplica en la API. |

:::tip Módulos relacionados
[015 Subastas online](/docs/modulos/subastas/015-subastas) (listado, detalle y pre-oferta), [030 Subasta en vivo](/docs/modulos/subastas/030-subasta-en-vivo) (sala), [040 Tarjeta compacta](/docs/modulos/subastas/040-tarjeta-subasta-compacta) y [045 Galería](/docs/modulos/subastas/045-galeria-imagenes).
:::

### Cómo se presenta una pre-oferta

```mermaid
sequenceDiagram
  autonumber
  actor U as Postor
  participant D as Detalle de la subasta
  participant R as Route Handler de canal
  participant WS as Canal preoffer

  U->>D: Pulsa Haz tu pre-oferta
  alt Términos no aceptados
    D-->>U: Abre el modal de términos
    U->>D: Acepta al llegar al final del texto
  end
  D->>R: GET /api/auctions/online/uid/channel
  R-->>D: URL del canal con credencial de canal (no el token de sesión)
  D->>WS: preoffer.create
  WS-->>D: preoffer.created
  WS-->>D: preoffer.amount, preoffer.total, preoffer.participants
  D-->>U: Pre-oferta registrada
  opt Saldo insuficiente
    WS-->>D: preoffer.error con insufficient_balance
    D-->>U: Diálogo de saldo insuficiente
  end
```

### Cómo se presenta una oferta en la sala en vivo

```mermaid
sequenceDiagram
  autonumber
  actor U as Postor
  participant S as Sala /en-vivo/uid
  participant G as Control de saldo
  participant WS as Canal live

  U->>S: Entra a la sala
  S->>G: Consulta saldo y estado de cuenta
  alt Sin saldo
    G-->>U: Diálogo con enlace a recargar saldo
  else Con saldo
    S->>WS: Abre el canal live con credencial
    WS-->>S: time, amount, new, ranking
    U->>S: Envía oferta con el monto siguiente
    S->>WS: bid.create con message y terms true
    WS-->>S: amount actualizado y new
    WS-->>S: close con result (place, amount, hasReserve)
  end
```

La oferta que viaja por el canal tiene esta forma (`features/live-auction/types.ts`):

```ts title="features/live-auction/types.ts"
export interface ClientBidFrame {
  type: "bid.create";
  message: number;
  terms: true;
}
```

## Subasta a sobre cerrado

**Para el usuario.** Cada postor envía **una oferta oculta** (monto y comentario opcional). Nadie ve las ofertas de los demás durante la subasta. Al cierre, la persona autorizada abre el sobre con un enlace que incluye un token, un correo y un PIN, y ve todas las ofertas recibidas (módulo 034).

| Concepto | Regla |
|---|---|
| Listado y detalle | `/subastas-sobre-cerrado` y `/subastas-sobre-cerrado/[uid]`. Carpeta `features/auctions/` (016). |
| Formulario | Monto sin mínimo en el cliente (`features/auctions/lib/sealed-offer-schema.ts`) y comentario opcional de hasta `OFFER_COMMENT_MAX` = 1000 caracteres. |
| Estado de la tarjeta | Calculado en orden por `sealedCardState`: `loading`, `guest`, `sent` (ya ofertó), `closed`, `suspended` (sancionado) o `form`. Ver [Ciclo de vida](/docs/negocio/ciclo-de-vida-de-una-subasta#estados-de-la-tarjeta-de-sobre-cerrado). |
| Cierre | La subasta cuenta como **cerrada** 60 segundos antes de su hora de cierre (`COUNTDOWN_THRESHOLD_SECONDS`), igual que en producción. |
| Apertura del sobre | `/sobre-cerrado?token=…`, con correo, PIN y reCAPTCHA. Sin token, la página redirige a `/`. Módulo 034. |
| Visita | Reserva de visita con el diálogo de la modalidad. Nota: el código de sobre cerrado sigue llamando a endpoints retirados (ver [044](/docs/modulos/subastas/044-agendar-visitas)). |

:::warning Pendiente conocido
La especificación 044 indica que la reserva de visitas de sobre cerrado todavía usa `available-schedules` y `visit-reservation`, que el backend ha retirado. No se cambió en ese módulo. Verificar antes de tocar esa parte.
:::

```mermaid
sequenceDiagram
  autonumber
  actor U as Postor
  participant F as Formulario de oferta
  participant SA as Server Action submitSealedOffer
  participant API as API REST

  U->>F: Ingresa monto y comentario opcional
  F->>SA: Envía la oferta validada
  SA->>API: POST /sealed/uid/envelope/ con token de sesión
  alt Respuesta 2xx
    API-->>SA: Oferta aceptada
    SA-->>F: ok
    F-->>U: Estado enviado
  else Respuesta 400 con mensaje
    API-->>SA: Error de validación
    SA-->>F: rejected con el mensaje
    F-->>U: Muestra el mensaje
  else Otro error
    SA-->>F: failed
    F-->>U: Error genérico
  end
```

## Subasta múltiple

**Para el usuario.** Una empresa publica varios **lotes** en un mismo horario. El listado (`/subastas-multiples`) muestra la empresa y su subasta; el detalle (`/subastas-multiples/[uid]`) presenta el encabezado y el botón **Participar**. La sala de la empresa (`/sala-subasta-multiple/{slug}`) reúne todos los lotes, con el ranking de cada uno.

| Concepto | Regla |
|---|---|
| Listado y detalle | `/subastas-multiples` y `/subastas-multiples/[uid]` (017). Carpeta `features/auctions/`. |
| Términos de la empresa | Se aceptan antes de entrar a la sala (028). Cada oferta envía `terms: true`. |
| Pre-oferta | **No existe**. Se entra directamente con "Participar" (FAQ). |
| Acceso a la sala | Requiere sesión; un invitado es llevado al login y vuelve a la sala después (`app/(standalone)/sala-subasta-multiple/[slug]/page.tsx`). |
| Estados de un lote | `upcoming` (1), `in-progress` (2), `live` (3), `finished` (4). Se mapean en `features/multiple-auction-room/mappers.ts`. |
| Oferta | Frame `bid.create` con `auction_id` (id del lote), `message` (el `nextAmount` del lote) y `terms: true`. |
| Cierre del lote | Al recibir `bid.close`, el lote queda en cierre (`closing`) durante `CLOSE_MS` (8 s) y después pasa a `finished`. El frame `extra.time` cambia la hora de fin y marca tiempo extra durante `EXTRA_TIME_MS` (6 s). |
| Resultado | Frame `close` con `result`: puesto (`place`), importe y si hay precio de reserva. Los textos distinguen primer y segundo postor. |

:::note Dónde está la sala
La especificación 017 describe el detalle como una vista estática; la sala está implementada después por el módulo 029. El detalle de 017 entrega al usuario a `/sala-subasta-multiple/{slug}`.
:::

```mermaid
sequenceDiagram
  autonumber
  actor U as Postor
  participant S as Sala /sala-subasta-multiple/slug
  participant WS as Canal multiple

  U->>S: Entra con sesión y términos aceptados
  S->>S: Carga los lotes por REST (lotsLoaded)
  S->>WS: Abre el canal /multiple/slug con credencial
  WS-->>S: bid.amount y bid.ranking por lote
  U->>S: Participar en el lote con su nextAmount
  S->>WS: bid.create con auction_id, message y terms true
  WS-->>S: bid.amount, bid.new y bid.ranking
  opt Tiempo extra
    WS-->>S: extra.time con la nueva hora de fin
  end
  WS-->>S: bid.close con result y cierre de CLOSE_MS
  S-->>U: Lote cerrado con su resultado
```

## Colecciones curadas

**Para el usuario.** Tres páginas muestran un subconjunto de subastas ya publicadas. Comparten un mismo componente y solo cambian la ruta, el título y la colección del backend.

| Colección (`CollectionSlug`) | Ruta | Carpeta / módulo |
|---|---|---|
| `seminuevos` | `/vehiculos-seminuevos` | `features/auctions/` (018) |
| `siniestrados` | `/vehiculos-siniestrados` | `features/auctions/` (019) |
| `today` | `/subastas-del-dia` | `features/auctions/` (020) |

- El menú "Subastas del día" solo aparece cuando hay subastas del día (`hasTodayAuctions`, módulo 041).
- Los favoritos de colección tienen su propio endpoint: `app/api/auctions/collections/[slug]/favorites/route.ts`.
- Las consultas de listado usan una revalidación de 60 segundos (`LIST_REVALIDATE_SECONDS` en `features/auctions/constants.ts`).

## Tiempos y reglas comunes

| Regla | Valor | Fuente en el código |
|---|---|---|
| Umbral de cuenta regresiva | 60 segundos antes del inicio o del cierre | `COUNTDOWN_THRESHOLD_SECONDS` en `features/auctions/constants.ts` |
| Zona horaria de las fechas | Hora de Lima (UTC−5, sin cambio de horario), aunque el visitante esté en otra zona | `parseLimaDateTime` en `features/live-auction/lib/countdown.ts` |
| Tiempo de espera de la pre-oferta | 15 s | `PREOFFER_TIMEOUT_MS` |
| Tiempo de espera de una oferta en vivo | 15 s | `OFFER_TIMEOUT_MS` en `features/live-auction/constants.ts` |
| Primer mensaje del canal | 10 s | `FIRST_MESSAGE_TIMEOUT_MS` en `features/live-auction/constants.ts` |
| Reintento de la sala tras corte | Reconexión con contador de intentos | `ConnectionState` en `features/multiple-auction-room/types.ts` |
| Revalidación de páginas de subasta | 60 s (ISR) | `export const revalidate = 60` en `app/(public)/subastas/[uid]/page.tsx` |

:::warning Sanción de la cuenta
Un usuario sancionado no tiene canal en vivo ni pre-oferta: la tarjeta muestra la alerta `CUENTA SUSPENDIDA` ("Tu cuenta ha sido suspendida hasta el") con la fecha de fin. El servidor también responde 403 con `sanctioned` al pedir el canal. Ver [Actores y permisos](/docs/negocio/actores-y-permisos).
:::

## Comparación de modalidades

| Aspecto | Online individual | Sobre cerrado | Múltiple | Colección curada |
|---|---|---|---|---|
| Listado | `/subastas` | `/subastas-sobre-cerrado` | `/subastas-multiples` | `/vehiculos-seminuevos`, `/vehiculos-siniestrados`, `/subastas-del-dia` |
| Detalle | `/subastas/[uid]` | `/subastas-sobre-cerrado/[uid]` | `/subastas-multiples/[uid]` | Depende del tipo de la subasta |
| Prefijo de la API | `/products` | `/sealed` | `/multiple` | Según el tipo |
| Pre-oferta | Sí | No | No | Según el tipo |
| Oferta | Pre-oferta y puja en vivo | Oferta única oculta | Puja por lote | Según el tipo |
| Tiempo real | Canal `preoffer` y canal `live` | No | Canal `multiple` | Según el tipo |
| Sala | `/en-vivo/[uid]` | No | `/sala-subasta-multiple/[slug]` | Según el tipo |
| Visibilidad de ofertas | Pública en vivo | Oculta hasta la apertura | Pública en la sala | Según el tipo |
| Módulos | 015, 030 | 016, 034 | 017, 028, 029 | 018, 019, 020 |

## Pasos siguientes

- [Ciclo de vida de una subasta](/docs/negocio/ciclo-de-vida-de-una-subasta): estados que modela la interfaz y el recorrido completo del usuario.
- [Actores y permisos](/docs/negocio/actores-y-permisos): quién puede pujar en cada modalidad.
- [Glosario](/docs/negocio/glosario): términos como lote, pre-oferta, sobre cerrado y precio de reserva.
- [Módulos de subastas](/docs/modulos/subastas/015-subastas): documentación de cada funcionalidad con rutas, contratos y pruebas.
