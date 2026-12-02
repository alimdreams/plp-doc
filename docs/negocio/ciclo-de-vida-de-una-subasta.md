---
id: ciclo-de-vida-de-una-subasta
title: Ciclo de vida de una subasta
sidebar_position: 3
description: Estados de cada modalidad tal como los modela el front end, qué muestra la interfaz en cada uno, cómo llegan las actualizaciones en tiempo real y el recorrido del usuario desde el registro hasta la adjudicación.
---

# Ciclo de vida de una subasta

Una subasta pasa por estados que la interfaz representa con **uniones de TypeScript** y **reductores** puros: la cuenta regresiva, la sala en vivo, la tarjeta de sobre cerrado y el estado de cada lote. Esta página muestra esos estados, lo que ve el usuario en cada uno, cómo llegan los cambios por WebSocket y el recorrido completo del postor.

Los estados se describen tal como los modela el front end. La decisión final (por ejemplo, quién gana) la toma la API.

## En este artículo

- Audiencia y prerrequisitos
- Estados de la subasta online individual
- Estados de la tarjeta de sobre cerrado
- Estados de un lote de subasta múltiple
- Actualizaciones en tiempo real
- Recorrido del postor
- Pasos siguientes

:::info Audiencia y prerrequisitos
Para desarrolladores front end. Antes conviene leer [Tipos de subasta](/docs/negocio/tipos-de-subasta), que define las modalidades.
:::

## Subasta online individual

El estado de la cuenta regresiva está en `CountdownState` (`features/auctions/types.ts`) y el de la sala en `LiveState` (`features/live-auction/types.ts`). Juntos forman el recorrido siguiente.

```mermaid
stateDiagram-v2
  [*] --> Pendiente
  state "Cuenta regresiva, más de 60 s" as Cuenta
  state "Iniciada, 60 s o menos" as Iniciada
  state "En vivo, sala abierta" as EnVivo
  state "Finalizada" as Finalizada

  Pendiente --> Cuenta: countdown running
  Cuenta --> Iniciada: faltan 60 s o menos
  Pendiente --> Iniciada: la hora ya pasó al cargar
  Iniciada --> EnVivo: started con live true y sesión
  EnVivo --> Finalizada: frame close con result
  EnVivo --> Finalizada: auctionFinished
  Finalizada --> [*]
```

| Estado | Qué muestra la interfaz | Origen en el código |
|---|---|---|
| **Pendiente / cuenta regresiva** | "Inicia en:" con días, horas, minutos y segundos. La pre-oferta está disponible. | `CountdownState` `pending` y `running`; `features/auctions/lib/countdown.ts` |
| **Iniciada (60 s o menos)** | El contador desaparece. Un postor elegible ve "Ingresar a subasta en vivo". Un invitado sigue viendo "Haz tu pre-oferta", que lleva al login. | `CountdownState` `started`; `COUNTDOWN_THRESHOLD_SECONDS` |
| **En vivo** | Sala con precio actual, siguiente monto, ranking, contadores y barra de martillo. Solo con saldo suficiente. | `LiveState.activeLiveAuction`, `features/live-auction/` |
| **Finalizada** | "Subasta finalizada" y el resultado del postor. | `LiveState.finished`; frame `close` con `LiveResult` |

:::note Subasta que ya empezó
Si la subasta ya empezó al cargar la sala, `activeLiveAuction` nace en `true` (`createInitialLiveState`). Si no tiene hora de inicio (`startsAt` es `null`), también se abre de inmediato.
:::

### Resultado de la puja

El frame `close` trae un `AuctionResult` con tres datos: `place` (puesto; 0 significa sin oferta o sin ranking), `amount` (importe) y `hasReserve` (si se alcanzó el precio de reserva). La interfaz elige el encabezado según el puesto y la modalidad (`features/auctions/constants.ts`, textos de "mejor postor").

## Estados de la tarjeta de sobre cerrado

En sobre cerrado no hay sala. Lo que cambia es la **tarjeta** del detalle, cuyo estado calcula `sealedCardState` (`features/auctions/lib/sealed-card-state.ts`). Las reglas se evalúan en orden y gana la primera que coincide.

```mermaid
flowchart TD
  S1{"Sesión pendiente"} -->|sí| L["loading"]
  S1 -->|no| S2{"Visitante sin sesión"}
  S2 -->|sí| G["guest"]
  S2 -->|no| S3{"Lectura del postor pendiente"}
  S3 -->|sí| L
  S3 -->|no| S4{"Lectura con error o invitado"}
  S4 -->|sí| G
  S4 -->|no| S5{"Ya ofertó"}
  S5 -->|sí| SE["sent"]
  S5 -->|no| S6{"Subasta cerrada"}
  S6 -->|sí| C["closed"]
  S6 -->|no| S7{"Cuenta sancionada"}
  S7 -->|sí| SU["suspended"]
  S7 -->|no| F["form"]
```

La función que implementa este orden:

```ts title="features/auctions/lib/sealed-card-state.ts"
export function sealedCardState({ session, viewer, closed, offerConfirmed }: SealedCardInput): SealedCardState {
  if (session === "pending") return "loading";
  if (session === "guest") return "guest";
  if (viewer.kind === "loading") return "loading";
  if (viewer.kind === "error" || viewer.value.status === "guest") return "guest";
  const value = viewer.value;
  if (offerConfirmed || value.hasOffer) return "sent";
  if (closed) return "closed";
  if (value.standing?.sanctioned === true) return "suspended";
  return "form";
}
```

| Estado | Qué ve el usuario | Notas |
|---|---|---|
| `loading` | Indicador de carga | Mientras llegan la sesión y la lectura del postor. |
| `guest` | Invitación a iniciar sesión | Sin formulario de oferta. No se muestra corazón de favorito. |
| `form` | Campo de monto, comentario opcional y botón de envío | Estado normal para un postor que aún no ha ofertado. |
| `sent` | Confirmación de oferta enviada | Se muestra cuando `hasOffer` es verdadero o tras enviar. |
| `closed` | Subasta cerrada | Se alcanza 60 s antes del cierre. |
| `suspended` | Alerta `CUENTA SUSPENDIDA` con la fecha de fin | Viene de `standing.sanctioned`. |

:::tip Ganador en sobre cerrado
El bloque del ganador (`showWinner`) aparece para estados de postor autenticado (`form`, `sent`, `closed`, `suspended`) cuando hay alias ganador, aunque la subasta esté cerrada.
:::

## Estados de un lote de subasta múltiple

En la subasta múltiple cada **lote** tiene su propio estado (`LotState`), que viene de la API como número y se mapea en `features/multiple-auction-room/mappers.ts`.

```mermaid
stateDiagram-v2
  [*] --> Proximo
  state "Próximo (upcoming)" as Proximo
  state "En curso (in-progress)" as EnCurso
  state "En vivo (live)" as EnVivo
  state "Cerrado (finished)" as Cerrado

  Proximo --> EnCurso: valor 2 desde la API
  EnCurso --> EnVivo: valor 3 desde la API
  EnVivo --> Cerrado: bid.close y luego CLOSE_MS (8 s)
  Cerrado --> [*]
```

El mapeo está en el propio módulo:

```ts title="features/multiple-auction-room/mappers.ts"
const STATES: Record<number, LotState> = { 1: "upcoming", 2: "in-progress", 3: "live", 4: "finished" };
```

| Valor de la API | Estado | Qué muestra la sala |
|---|---|---|
| `1` | `upcoming` | Lote pendiente, sin puja |
| `2` | `in-progress` | Lote en curso. El código no define en qué se diferencia de `live`; verificar con el backend. |
| `3` | `live` | Cinta "En vivo", puja habilitada |
| `4` | `finished` | Cinta "Cerrado" y resultado (`ROOM_COPY.ribbons.finished`) |

:::warning Transiciones
Al recibir `bid.close` el lote se marca como `closing` con su resultado, y pasa a `finished` cuando termina el temporizador `CLOSE_MS` (`features/multiple-auction-room/realtime/room-reducer.ts`). Las demás transiciones llegan con los datos del servidor. No hay en este repositorio una máquina de estados que las valide.
:::

## Actualizaciones en tiempo real

Las salas en vivo reciben cambios por **WebSocket**. La URL del canal la entrega un Route Handler, que añade una **credencial de canal**; el token de sesión nunca llega al navegador (FR-020 de 015).

| Canal | Ruta del Route Handler | Ruta del socket | Eventos que recibe | Eventos que envía |
|---|---|---|---|---|
| Pre-oferta | `GET /api/auctions/online/[uid]/channel` | `/preoffer/{auctionId}/` | `preoffer.amount`, `preoffer.total`, `preoffer.participants`, `preoffer.current`, `preoffer.created`, `preoffer.error` | `preoffer.create` |
| Sala en vivo | `GET /api/auctions/online/[uid]/live-channel` | `/live/{auctionId}/` | `time`, `amount`, `new`, `message`, `ranking`, `error`, `total`, `participants`, `offers`, `stop`, `close` | `bid.create` con `message` y `terms` |
| Sala múltiple | `GET /api/auctions/multiple-rooms/[slug]/channel` | `/multiple/{slug}/` | Eventos del reductor de la sala: `bid.amount`, `bid.ranking`, `bid.new`, `bid.error`, `bid.stop`, `extra.time`, `bid.close` | `bid.create` con `auction_id`, `message` y `terms` |

- Los mensajes desconocidos o malformados se ignoran (`ignored` en `LiveFrame`).
- Si el canal no responde a tiempo, la sala aplica un tiempo máximo de espera al primer mensaje (`FIRST_MESSAGE_TIMEOUT_MS`).
- Si el canal se cae, la conexión pasa a `reconnecting` con un número de intento y, en la pre-oferta, un `retryInMs`.
- Como respaldo, `GET /api/auctions/online/[uid]/live-status` responde con `closed` (si la subasta ya cerró). Una respuesta 401 indica sesión expirada.

### Cuando el contenido cambia en el backend

Las páginas de subasta usan ISR con revalidación de 60 segundos. El backend puede invalidar páginas o etiquetas con `POST /api/revalidate`, protegido por un encabezado `Authorization: Bearer` que se compara en tiempo constante (`features/revalidation/auth.ts`). Ver [036 Revalidación de contenido](/docs/modulos/transversales/036-revalidacion-contenido).

## Recorrido del postor

Este es el recorrido completo, con cada paso que existe en el código. Los pasos sin pantalla propia se indican como tal.

```mermaid
flowchart LR
  R["1. Registro"] --> L["2. Inicio de sesión"]
  L --> P["3. Perfil requerido"]
  P --> PR["4. Preferencias de subasta"]
  PR --> SA["5. Saldo y recarga"]
  SA --> G["6. Garantía"]
  G --> V["7. Visita opcional"]
  V --> O["8. Pre-oferta u oferta"]
  O --> A["9. Resultado y adjudicación"]
  A --> C["10. Comisión y pago al vendedor"]
```

| Paso | Qué pasa | Qué comprueba el código | Módulo |
|---|---|---|---|
| 1. Registro | El visitante crea su cuenta en `/registrarse`. | El código de usuario de 6 dígitos lo asigna PLP (FAQ); no se genera en el formulario. | [013](/docs/modulos/cuentas-y-acceso/013-registrarse) |
| 2. Inicio de sesión | Se crea la cookie de sesión. | `plp_session` (httpOnly) y `plp_signed_in`. Ver [Actores y permisos](/docs/negocio/actores-y-permisos). | [014](/docs/modulos/cuentas-y-acceso/014-auth-login) |
| 3. Perfil requerido | Un modal no cerrable pide teléfono, fecha de nacimiento u ocupación si faltan. | Campos `cellPhone`, `birthDate`, `occupation` en `ProfileCompletion`. | [032](/docs/modulos/cuentas-y-acceso/032-modal-perfil-requerido) |
| 4. Preferencias | Se eligen intereses de un catálogo. | Mínimo `MIN_PREFERENCES` = 3, o el tamaño del catálogo si es menor. | [046](/docs/modulos/cuentas-y-acceso/046-preferencias-subasta) |
| 5. Saldo y recarga | Se añade saldo con la pasarela o con depósito. | La orden se crea con `POST /billing/payment/` (`features/recharge-balance/client.ts`); el saldo llega en `SessionView.balance`. | [023](/docs/modulos/administracion/023-admin-recargar-saldo) |
| 6. Garantía | La tarjeta muestra el importe de la garantía de la subasta. | `warrantyPrice`. No tiene paso propio: el servidor rechaza la oferta sin saldo (`insufficient_balance`). | [015](/docs/modulos/subastas/015-subastas) |
| 7. Visita | Se agenda una visita al bien (opcional). | `features/auction-visits/`; hasta 2 acompañantes (`MAX_COMPANIONS`). | [044](/docs/modulos/subastas/044-agendar-visitas) |
| 8. Pre-oferta u oferta | Se oferta según la modalidad. | Ver [Tipos de subasta](/docs/negocio/tipos-de-subasta). | [015](/docs/modulos/subastas/015-subastas), [030](/docs/modulos/subastas/030-subasta-en-vivo), [029](/docs/modulos/subastas/029-sala-subasta-multiple), [016](/docs/modulos/subastas/016-subastas-cerradas) |
| 9. Resultado | Se muestra el puesto y el importe. | `AuctionResult` (`place`, `amount`, `hasReserve`). | [030](/docs/modulos/subastas/030-subasta-en-vivo) |
| 10. Comisión y pago | El ganador paga la comisión y al vendedor. PLP contacta al ganador. | Solo texto de la FAQ; no hay paso de pago en el front end. | [008 FAQ](/docs/modulos/paginas-institucionales/008-preguntas-frecuentes) |

:::warning Paso 3 y las reglas de ofertar
El modal de perfil requerido no se puede cerrar: aparece en cada página con cabecera hasta guardar los campos que faltan. La pre-oferta traduce el error `insufficient_balance` a un diálogo de saldo, y la sala en vivo comprueba el saldo antes de abrir el canal.
:::

## Pasos siguientes

- [Actores y permisos](/docs/negocio/actores-y-permisos): quién puede llegar a cada paso.
- [Tipos de subasta](/docs/negocio/tipos-de-subasta): reglas de cada modalidad con diagramas de puja.
- [Glosario](/docs/negocio/glosario): definiciones de lote, sobre cerrado, precio de reserva y otros términos.
- [Arquitectura: tiempo real](/docs/arquitectura/tiempo-real): cómo se abren y cierran los canales WebSocket.
- [Arquitectura: flujo BFF](/docs/arquitectura/flujo-bff): cómo los Route Handlers llegan a la API.
