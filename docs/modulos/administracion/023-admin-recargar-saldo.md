---
id: 023-admin-recargar-saldo
title: 023 · Recargar saldo
sidebar_label: 023 · Recargar saldo
description: Flujo privado de recarga de garantía en USD, con elección de paquete, pasarela de tarjeta y páginas de resultado.
---

# 023 · Recargar saldo

> **Estado:** Implementado · **Rutas:** `/admin/recargar-saldo`, `/admin/recargar-saldo/checkout`, `/admin/recargar-saldo/gracias/[id]`, `/admin/recargar-saldo/error/[id]` · **Carpeta de código:** `features/recharge-balance`

## Resumen

Recargar saldo permite al postor autenticado añadir saldo de garantía a su cuenta con una tarjeta de crédito o débito. Reemplaza el flujo "Recargar saldo" de la aplicación Angular heredada, que tenía cuatro rutas bajo `admin/recargar-saldo`. El flujo tiene cuatro pasos:

1. **Formulario** (`/admin/recargar-saldo`): aparece un aviso sobre el recargo de tarjeta. Después, el usuario elige uno de doce paquetes fijos (de USD 52 a USD 2076) y confirma el monto en un diálogo.
2. **Checkout** (`/admin/recargar-saldo/checkout?id=<pedido>`): se carga la pasarela de pago (Niubiz, marca Visanet) en su propia ventana. La tarjeta se escribe solo en esa ventana; esta aplicación no recibe ni registra datos de tarjeta.
3. **Resultado de éxito** (`/admin/recargar-saldo/gracias/<id>`): "Transacción exitosa" con los datos del pedido.
4. **Resultado de error** (`/admin/recargar-saldo/error/<id>`): "Transacción fallida" con el motivo, o "Pago en proceso" si la pasarela aún no decide.

El monto lo decide el servidor a partir de la lista fija de paquetes. La URL solo lleva el id del pedido: la sesión de la pasarela y el total viajan en una cookie `httpOnly` de corta duración. Las páginas de resultado no confían en la dirección que las abrió: muestran el estado real que devuelve la API.

La página no tiene modo mock. El flujo llama a la API real (`POST /billing/payment/`, `GET /billing/payment/{id}/status/`) y carga la pasarela real solo con la configuración del servidor.

## Historias de usuario y requisitos clave

- **US1 (P1), elegir un monto y confirmarlo:** paquete único, total visible, diálogo "Mensaje" con "Aceptar" y "Cancelar". Solo "Aceptar" crea el pedido.
- **US2 (P1), pagar con tarjeta en la pasarela:** el checkout muestra los términos, las tarjetas aceptadas y la ventana de pago, que se abre sola 3,5 s después de cargar el script.
- **US3 (P1), ver el resultado:** éxito, fallo o "Pago en proceso", cada uno con su ruta.
- **US4 (P1), invitados y sesiones caducadas:** igual que en 021 y 022.
- **US5 (P1), pagos defensivos:** el monto se valida en el servidor, un doble clic crea un solo pedido, y no se registran datos sensibles.

Requisitos funcionales clave (condensados de `spec.md`):

| Requisito | Resumen |
|---|---|
| FR-001 | Formulario y checkout dentro del shell administrativo; gracias y error sin cabecera ni pie (grupo `(standalone)`). |
| FR-005 | El aviso sobre el recargo se abre en cada visita y solo se cierra con su botón "X". |
| FR-006 | Selección única. El total es igual al paquete elegido y usa separador de miles es-PE. |
| FR-007 | El diálogo de confirmación no se cierra con Esc ni al pulsar el fondo. Su superficie es blanca opaca (cambio local, sin tocar el `Dialog` compartido). |
| FR-008 | La Server Action valida el monto (entero, uno de los doce paquetes), llama a `POST /billing/payment/` y guarda `{id, session, total}` en una cookie `httpOnly`, `SameSite=Lax`, válida 20 minutos. |
| FR-010 | El checkout valida el `id` de la URL contra la cookie. Si falta, no coincide o expiró, vuelve al formulario. El total y la sesión nunca vienen de la URL. |
| FR-011 | Script de la pasarela con atributos `data-*` desde la configuración del servidor; formulario con acción `.../billing/payment/{id}/process/`; el botón de inicio se pulsa a los 3500 ms. |
| FR-013 | Las páginas de resultado leen `GET /billing/payment/{id}/status/` en el servidor, sin caché. |
| FR-015 | "Pago en proceso" sin palabras de éxito, con "Actualizar estado" y "Regresar". |
| FR-016 | 404 muestra la página de no encontrado; otro fallo, un error con "Reintentar". |
| FR-017 | Modo de la API: no existe en el código actual (la aplicación no tiene modo mock). Ver historial. |
| FR-019 | No se registran datos de tarjeta, tokens de pasarela ni tokens de sesión, ni aparecen en la URL. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
|---|---|---|
| Paquetes fijos: 52, 104, 208, 311, 415, 519, 623, 727, 830, 934, 1038 y 2076 USD. | Son los únicos montos aceptados. El 3,8 % de comisión ya va incluido, como indica la nota del legado. | [spec.md, Resolved](/artefactos/023-admin-recargar-saldo/spec) |
| Pedido en cookie `httpOnly` (`plp_recharge_order`, ruta `/admin/recargar-saldo`, 20 min) y solo `?id=` en la URL. | Evita que la sesión de la pasarela y el total aparezcan en el historial o se manipulen. | [spec.md, Clarifications](/artefactos/023-admin-recargar-saldo/spec) |
| Si el `total` de la API difiere del monto confirmado (tolerancia `TOTAL_TOLERANCE`), el pedido se rechaza. | Nunca se cobra un monto distinto al confirmado. Se verifica en `lib/mappers.ts`. | [spec.md, Clarifications](/artefactos/023-admin-recargar-saldo/spec) |
| `runOnce` por clave: las llamadas concurrentes comparten una sola ejecución. | Anti doble envío sin cabecera de idempotencia (contrato de la API desconocido). | [research R5](/artefactos/023-admin-recargar-saldo/research) |
| Las páginas de resultado redirigen según el estado real: éxito en la ruta de error va a `gracias`, fallo en `gracias` va a `error`. | Una URL no puede afirmar un resultado de pago. | `resolveResult` en `features/recharge-balance/server.ts` |
| Estado "pendiente" neutro en ambas rutas. | El legado no tenía estado pendiente; mostrar éxito o fallo sería una afirmación sobre dinero. | [spec.md, Clarifications](/artefactos/023-admin-recargar-saldo/spec) |
| Configuración de la pasarela solo en el servidor; el script se valida como `https` en el dominio de la pasarela. | Ninguna URL ni credencial de pasarela llega al código cliente sin validar. | `lib/gateway-config.ts` |
| Logo de la pasarela desde el propio sitio (`/assets/images/logo-visa.png`). | Cambio del 2026-11-25: la ruta antigua devolvía HTML en el sitio Angular. | [spec.md, Change log](/artefactos/023-admin-recargar-saldo/spec) |

## Arquitectura del módulo

Rutas:

- `app/(admin)/admin/recargar-saldo/page.tsx` y `loading.tsx`: formulario de recarga.
- `app/(admin)/admin/recargar-saldo/checkout/page.tsx` y `loading.tsx`: checkout con la pasarela.
- `app/(standalone)/admin/recargar-saldo/gracias/[id]/page.tsx`: resultado de éxito (sin cabecera ni pie).
- `app/(standalone)/admin/recargar-saldo/error/[id]/page.tsx`: resultado de error o pendiente.

Feature `features/recharge-balance`:

- `index.ts` (público) y `server.ts` (`loadCheckout`, `loadPaymentResult`, `resolveResult`).
- `actions.ts`: Server Action `createRechargeOrder(amount)`.
- `client.ts`: `createOrder` (`POST /billing/payment/`) y `fetchPaymentStatus` (`GET /billing/payment/{id}/status/`).
- `lib/order-cookie.ts`: `writeOrder`, `readOrder`, `clearOrder` y opciones de la cookie.
- `lib/gateway-config.ts`: `getGatewayConfig()` lee las variables `VISANET_MERCHANT_ID` y `VISANET_SCRIPT_URL` (con variante `NEXT_PUBLIC_`).
- `lib/in-flight.ts`: `runOnce`.
- `lib/mappers.ts`: validación de la respuesta del pedido y del estado. `lib/card-mask.ts`: `maskCard`. `lib/money.ts`, `lib/order-cookie.ts`.
- `constants.ts`: `PACKAGES`, `PACKAGE_AMOUNTS`, `MIN_AMOUNT`, `MAX_AMOUNT`, `ORDER_COOKIE`, `ORDER_TTL_SECONDS`, `GATEWAY_AUTO_OPEN_DELAY_MS = 3500`.
- `components/`: `recharge-page.tsx`, `recharge-workspace.tsx`, `package-card.tsx`, `total-bar.tsx`, `notice-dialog.tsx`, `confirm-dialog.tsx`, `checkout-page.tsx`, `accepted-cards.tsx`, `gateway-loader.tsx`, `gateway-error.tsx`, `result-page.tsx`, `result-shell.tsx`, `result-rows.tsx`, `result-error.tsx`, `pending-actions.tsx`, `money-bag-icon.tsx` y los esqueletos.

```mermaid
flowchart LR
  F["recargar-saldo/page.tsx"] --> RW["RechargeWorkspace"]
  RW --> PC["PackageCard y TotalBar"]
  RW --> ND["NoticeDialog"]
  RW --> CD["ConfirmDialog"]
  CD --> A["actions.ts createRechargeOrder"]
  A --> OC["order-cookie.ts"]
  A --> CL["client.ts createOrder"]
  CL --> API["POST /billing/payment/"]
  CK["checkout/page.tsx"] --> SV["server.ts loadCheckout"]
  SV --> OC
  CK --> GL["GatewayLoader"]
  GL --> GC["gateway-config.ts"]
  GL --> PROC["POST /billing/payment/id/process/"]
  R["gracias y error pages"] --> RS["server.ts resolveResult"]
  RS --> ST["GET /billing/payment/id/status/"]
  R --> RP["ResultPage"]
```

## Flujos principales

### Elegir paquete y crear el pedido

```mermaid
sequenceDiagram
  participant U as Usuario
  participant F as Formulario
  participant D as Confirmacion
  participant A as Accion
  participant API as API
  U->>F: abre la página y cierra el aviso
  U->>F: elige USD 104
  F->>F: total USD 104 y Continuar activo
  U->>F: pulsa Continuar
  F->>D: muestra Mensaje y el monto
  U->>D: pulsa Aceptar
  D->>A: createRechargeOrder(104)
  A->>A: valida el monto contra la lista
  A->>API: POST /billing/payment/ con amount 104
  API-->>A: id, session y total
  A->>A: compara total con el monto
  alt total coincide
    A->>A: guarda la cookie del pedido 20 min
    A-->>F: ok con orderId
    F->>F: navega a checkout con id
  else error o rechazo
    A-->>F: invalid, unknown o unauthenticated
    F-->>U: Error al procesar pago en línea
  end
```

### Pagar en la pasarela

El checkout comprueba la cookie del pedido. Si es válida, renderiza el script de la pasarela con los atributos `data-*` y pulsa su botón a los 3,5 segundos.

```mermaid
sequenceDiagram
  participant U as Usuario
  participant C as Checkout
  participant S as Servidor
  participant G as Pasarela
  participant API as API
  U->>C: abre checkout con id
  C->>S: loadCheckout(id)
  S->>S: lee cookie y compara id
  alt sin pedido válido
    S-->>U: redirect a recargar-saldo
  else pedido válido
    S-->>C: pedido y configuración de la pasarela
    C->>G: carga script con data-sessiontoken y data-amount
    G-->>C: script cargado
    C->>C: espera 3500 ms y pulsa el botón de inicio
    U->>G: escribe la tarjeta en su ventana
    G->>API: POST /billing/payment/id/process/
    API-->>G: resultado
    G-->>U: redirige a gracias o error
  end
```

### Ver el resultado

```mermaid
sequenceDiagram
  participant B as Navegador
  participant P as Pagina de resultado
  participant S as resolveResult
  participant API as API
  B->>P: GET gracias o error con id
  P->>S: resolveResult(ruta, token, id)
  S->>API: GET /billing/payment/id/status/
  alt 404
    S-->>B: página no encontrada
  else error
    S-->>B: error con Reintentar
  else éxito en la ruta de error
    S-->>B: redirect a gracias
  else fallo en la ruta de gracias
    S-->>B: redirect a error
  else pendiente
    S-->>B: Pago en proceso
  else resultado que coincide
    S-->>B: render con las filas del pedido
  end
```

## Modelo de datos y contratos

Endpoints (solo desde el servidor, con `Authorization: Bearer`, sin caché):

| Método y ruta | Uso | Notas |
|---|---|---|
| `POST /billing/payment/` | Crea el pedido con `{ amount }`. | Respuesta validada: `id`, `session` y `total` numérico igual al monto. |
| `POST /billing/payment/{id}/process/` | Acción del formulario de la pasarela (lo envía el script del proveedor). | Se construye con la URL base de la API. |
| `GET /billing/payment/{id}/status/` | Estado del pago para las páginas de resultado. | Se mapea a `{outcome, orderNumber, date, email, amount, card, currency, reason}`. |

Estados de resultado: `success`, `failed`, `pending`. La tarjeta se muestra enmascarada; si el valor parece un número completo, `maskCard` deja los últimos cuatro dígitos.

Atributos del script de la pasarela (`data-*`, según `constants.ts` y `gateway-loader.tsx`): logo del comercio, token de sesión, canal `web`, id del comercio, número de compra (id del pedido), monto, minutos de expiración (20) y URL de tiempo agotado (`/`).

### Redirecciones

Este módulo no añade reglas en `next.config.ts`. Las rutas del flujo no tienen alias heredados del legado en esa configuración; un hijo desconocido de `/admin/recargar-saldo` responde con la página de no encontrado.

## Estados

```mermaid
stateDiagram-v2
  [*] --> SinPaquete
  SinPaquete --> PaqueteElegido: elige paquete
  PaqueteElegido --> Confirmando: Continuar
  Confirmando --> SinPaquete: Cancelar
  Confirmando --> Creando: Aceptar
  Creando --> Checkout: pedido creado
  Creando --> PaqueteElegido: error de pedido
  Checkout --> Pagando: script cargado
  Pagando --> Resultado: pasarela responde
  Resultado --> PagoExitoso
  Resultado --> PagoFallido
  Resultado --> PagoPendiente
```

## Pruebas

En `features/recharge-balance/__tests__/`, entre otras pruebas:

- Selección y total: `package-card`, `total-bar` y `recharge-workspace`.
- Diálogos: `notice-dialog`, `confirm-dialog` y su fondo opaco.
- Acción y cookie: pruebas de `createRechargeOrder` y del pedido en cookie.
- Pasarela: `gateway-loader`, `gateway-config`, `gateway-button-style.test.ts` (estilo del botón inyectado).
- Resultado: `resolveResult`, `result-page`, `result-rows`, `pending-actions` y `card-mask`.

Rutas: `app/(admin)/admin/recargar-saldo/__tests__/loading.test.tsx` y `checkout/__tests__/loading.test.tsx`, además de `app/(standalone)/admin/recargar-saldo/gracias/[id]/__tests__/` y `error/[id]/__tests__/`. La guardia con `returnUrl` para estas rutas se prueba en `__tests__/proxy.test.ts`, y `app/__tests__/next-config.test.ts` recoge las rutas de resultado.

## Historial de cambios

- **2026-09-26:** especificación inicial. Las aclaraciones fijaron la cookie de pedido, el rechazo de totales distintos, el estado pendiente y el bloqueo de doble envío.
- **2026-11-25 (propietario):** el botón de inicio de la pasarela recibe un estilo global de producción (162x48, imagen propia, anillo de foco visible). El logo de la pasarela se sirve desde este sitio.
- **2026-11-27 (propietario):** las páginas de `gracias` y `error` usan el shell de agradecimiento compartido (icono por estado, recibo en lista de definición y acciones tipo píldora). La lógica de rutas no cambia.
- El modo mock descrito en la especificación (pasarela simulada, cuenta `recarga-error@pasalaposta.test`) queda como registro histórico. La aplicación no tiene modo mock: el checkout usa la pasarela real o muestra "No pudimos cargar la pasarela de pago. Inténtalo nuevamente.".

## Artefactos SpecKit

- [spec.md](/artefactos/023-admin-recargar-saldo/spec)
- [plan.md](/artefactos/023-admin-recargar-saldo/plan)
- [research.md](/artefactos/023-admin-recargar-saldo/research)
- [data-model.md](/artefactos/023-admin-recargar-saldo/data-model)
- [contracts/actions.md](/artefactos/023-admin-recargar-saldo/contracts/actions)
- [contracts/api.md](/artefactos/023-admin-recargar-saldo/contracts/api)
- [contracts/pages.md](/artefactos/023-admin-recargar-saldo/contracts/pages)
- [quickstart.md](/artefactos/023-admin-recargar-saldo/quickstart)
- [tasks.md](/artefactos/023-admin-recargar-saldo/tasks)
- [checklists/requirements.md](/artefactos/023-admin-recargar-saldo/checklists/requirements)
