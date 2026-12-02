---
id: 024-admin-recuperar-saldo
title: 024 · Recuperar saldo
sidebar_label: 024 · Recuperar saldo
description: Solicitud privada de devolución del saldo de garantía a una cuenta bancaria propia, con validación y confirmación.
---

# 024 · Recuperar saldo

> **Estado:** Implementado · **Rutas:** `/admin/recuperar-saldo` · **Carpeta de código:** `features/recover-balance`

## Resumen

`/admin/recuperar-saldo` permite al postor autenticado pedir la devolución de su saldo de garantía a una cuenta bancaria propia. El formulario pide el tipo de cuenta, la moneda de la cuenta, el banco, el número de cuenta, el código de cuenta interbancaria (CCI) y el importe en USD. Tras confirmarlo en un diálogo, la solicitud se envía a la API y el usuario recibe un mensaje de éxito o de error.

Reemplaza la página "Recuperar saldo" de la aplicación Angular heredada, que casi no validaba nada más allá de los campos obligatorios. Esta versión valida en el servidor cada campo, impide enviar dos veces la misma solicitud y no guarda ni registra datos bancarios.

Es una sola página, sin pasos ni página de resultado: el éxito y el error se muestran en diálogos y avisos sobre el mismo formulario. La página no tiene modo mock; la solicitud va a la API real (`POST /recover-balance/`).

## Historias de usuario y requisitos clave

- **US1 (P1), pedir la devolución:** completar el formulario, confirmar y leer "Tu datos fueron enviados exitosamente". El formulario queda vacío al cerrar el diálogo.
- **US2 (P1), entender por qué falló:** un error de negocio (por ejemplo, saldo insuficiente) o de validación se muestra con su mensaje, y los datos escritos se conservan.
- **US3 (P1), invitados y sesiones caducadas:** igual que en 021.
- **US4 (P1), manejo seguro del dinero:** validación en el servidor, una sola solicitud ante doble envío, y ningún dato bancario en registros, almacenamiento o URL.

Requisitos funcionales clave (condensados de `spec.md`):

| Requisito | Resumen |
|---|---|
| FR-003 | Título `Recuperar saldo | Pasa La Posta`, `noindex, nofollow`, fuera del sitemap. |
| FR-004 | `h1` "Recupera tu saldo", título "Registrar Operación" y seis campos: tipo de cuenta, moneda, banco, número de cuenta, CCI e importe. |
| FR-005 | Tipos de cuenta "Ahorros" y "Cuenta Corriente". Diez bancos. Soles solo con BCP; al cambiar a otro banco la moneda vuelve a USD. |
| FR-006 | Importe enmascarado `USD 1,234`, solo dígitos, como máximo diez, sin decimales. |
| FR-007 | Los seis campos son obligatorios. Número de cuenta: 6 a 20 dígitos. CCI: exactamente 20 dígitos. Importe: entero de 1 a 9 999 999 999. |
| FR-008 | Server Action que vuelve a validar todo, comprueba el saldo disponible cuando puede leerlo y envía `POST /recover-balance/`. |
| FR-009 | Clasificación de fallos: un 401 con `message` (sin `detail`) y un 400 con `{campo: [mensaje]}` muestran su mensaje. Un 403 o un 401 sin mensaje cierran la sesión. Lo demás, "Error al procesar datos". |
| FR-010 | Diálogo de confirmación "¿Está seguro de enviar la información?" con un resumen. No se cierra con Esc ni con el fondo. |
| FR-011 | Éxito: diálogo "Tu datos fueron enviados exitosamente" y reinicio del formulario al cerrarlo. |
| FR-012 | Error: aviso con el mensaje del backend (texto plano, máximo 200 caracteres) o "Error al procesar datos". Los datos se conservan. |
| FR-015 | No se registran, almacenan ni ponen en la URL el número de cuenta, el CCI ni el token. En el diálogo solo se muestran los últimos cuatro dígitos. |
| FR-018 | El elemento "Recuperar saldo" del menú de usuario sigue apuntando a esta página. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
|---|---|---|
| Validación de número de cuenta y CCI solo con dígitos, tras quitar espacios y guiones. | Un error tipográfico en un número bancario es la forma más probable de enviar dinero a otra cuenta. | [spec.md, Clarifications](/artefactos/024-admin-recuperar-saldo/spec) |
| El importe no admite decimales: `12.50` queda como `USD 12`. | El legado quitaba solo el punto y habría enviado `1250`, cien veces más. | [spec.md, Edge Cases](/artefactos/024-admin-recuperar-saldo/spec) |
| El banco viaja como id de lista y el servidor lo convierte en su nombre. | Nunca se envía al API un texto libre del cliente como nombre de banco. | `lib/payload.ts` (`buildPayload`) |
| Deduplicación: `runOnce` por clave y registro de éxito de 30 s. | Un doble clic o una repetición idéntica no crea dos solicitudes. | `lib/dedupe.ts` y [research R5](/artefactos/024-admin-recuperar-saldo/research) |
| Pre-chequeo de saldo solo si el saldo puede leerse; si no, decide el backend. | Evita inventar un límite de negocio que el legado no tenía. | [spec.md, Clarifications](/artefactos/024-admin-recuperar-saldo/spec) |
| El mensaje "El monto solicitado supera tu saldo disponible." es propio de esta versión. | Es la única frase nueva; el resto del texto viene del legado. | [spec.md, Clarifications](/artefactos/024-admin-recuperar-saldo/spec) |
| Un 401 se trata como negocio solo si trae `message` y no `detail`. | Distinguir un saldo insuficiente de un token caducado (DRF). | `lib/failure.ts` y [research R4](/artefactos/024-admin-recuperar-saldo/research) |

## Arquitectura del módulo

Ruta:

- `app/(admin)/admin/recuperar-saldo/page.tsx`: Server Component. Lee la sesión; si no hay, redirige al login con `returnUrl`. El formulario no necesita datos previos.
- `app/(admin)/admin/recuperar-saldo/loading.tsx`: esqueleto de la página.

Feature `features/recover-balance`:

- `index.ts` (público) y `actions.ts` (Server Action `requestBalanceRecovery`).
- `client.ts`: `submitRecovery` (`POST /recover-balance/`).
- `schemas.ts`: validación Zod de los seis campos.
- `lib/payload.ts`: `buildPayload` arma el cuerpo del legado.
- `lib/dedupe.ts`: `runOnce`, `requestKey`, `markSucceeded`, `wasRecentlySucceeded` y `resetDedupe`.
- `lib/failure.ts`: `classifyFailure`, que decide entre sesión rechazada, mensaje de negocio y error genérico.
- `lib/money.ts`: `amountDigits` y `maskAmount`.
- `lib/account-mask.ts`: `lastFour`, para el resumen del diálogo.
- `lib/session-handoff.ts`: `sessionEnded` y `expiryHref`, para cerrar la sesión cuando la API la rechaza.
- `constants.ts`: `BANKS` (diez bancos; BCP tiene id 1), tipos de cuenta, `CURRENCY_LABELS`, `CURRENCY_PEN`, `RECOVER_PATH` y textos.
- `components/`: `recover-page.tsx`, `recover-form.tsx`, `confirm-dialog.tsx`, `success-dialog.tsx`, `currency-radios.tsx`, `form-mask.tsx`, `recover-layout.ts`, `recover-skeleton.tsx`.

```mermaid
flowchart LR
  PG["recuperar-saldo/page.tsx"] --> RP["RecoverPage"]
  RP --> RF["RecoverForm"]
  RF --> CR["CurrencyRadios"]
  RF --> CD["ConfirmDialog"]
  CD --> A["actions.ts requestBalanceRecovery"]
  RF --> SD["SuccessDialog"]
  A --> SC["schemas.ts"]
  A --> DD["lib dedupe runOnce"]
  A --> PL["lib payload buildPayload"]
  A --> CL["client.ts submitRecovery"]
  CL --> API["POST /recover-balance/"]
  A --> FL["lib failure classifyFailure"]
  A --> SH["lib session-handoff"]
```

## Flujos principales

### Enviar la solicitud

```mermaid
sequenceDiagram
  participant U as Usuario
  participant F as Formulario
  participant D as Confirmacion
  participant A as Accion
  participant API as API
  U->>F: completa los seis campos
  U->>F: pulsa Guardar cambios
  alt campos inválidos
    F-->>U: foco en el primer campo y mensajes en rojo
  else válido
    F->>D: muestra resumen con últimos cuatro dígitos
    U->>D: pulsa Aceptar
    D->>A: requestBalanceRecovery(valores)
    A->>A: revalida y mapea banco a su nombre
    A->>A: consulta saldo si puede leerse
    alt supera saldo disponible
      A-->>F: mensaje de saldo insuficiente, sin llamar a la API
    else continúa
      A->>API: POST /recover-balance/
      alt 2xx
        API-->>A: éxito
        A-->>F: ok
        F-->>U: Tu datos fueron enviados exitosamente
        U->>F: cierra el diálogo
        F->>F: reinicia el formulario
      else 401 con message o 400
        API-->>A: mensaje de negocio o de campo
        A-->>F: message
        F-->>U: aviso con el mensaje y datos conservados
      else 401 sin message o 403
        API-->>A: sesión rechazada
        A-->>F: unauthorized
        F-->>U: redirección por api/auth/expired
      else otro fallo
        A-->>F: error
        F-->>U: Error al procesar datos
      end
    end
  end
```

### Solicitud repetida

```mermaid
sequenceDiagram
  participant U as Usuario
  participant A as Accion
  participant API as API
  U->>A: envío 1
  U->>A: envío 2 idéntico mientras el 1 está en curso
  A->>A: runOnce comparte la ejecución
  A->>API: una sola solicitud
  API-->>A: éxito
  A-->>U: ambos reciben éxito
  U->>A: mismo envío dentro de 30 s
  A->>A: wasRecentlySucceeded responde éxito
  A-->>U: sin llamada a la API
```

## Modelo de datos y contratos

Endpoint:

| Método y ruta | Cuerpo | Respuestas |
|---|---|---|
| `POST /recover-balance/` | `{ account_type, currency, bank, account_number, cci, amount }`, con `bank` como nombre y `amount` como cadena de dígitos. | 2xx: éxito. 400: `{campo: [mensaje]}`. 401 con `message`: mensaje de negocio. 401 sin `message` o 403: sesión rechazada. Otros: error genérico. |

Reglas del formulario:

- Moneda: `USD` siempre disponible; `PEN` (Soles) solo si el banco es BCP.
- Número de cuenta: 6 a 20 dígitos. CCI: 20 dígitos.
- Importe: entero de 1 a 9 999 999 999 (diez dígitos como máximo al escribir).

Bancos (`BANKS` en `constants.ts`): los diez del legado, en su orden. BCP tiene id 1; el resto solo acepta USD.

### Redirecciones

Este módulo no añade reglas en `next.config.ts`. No hay alias heredados de esta ruta; la única entrada es el menú de usuario, que apunta a `/admin/recuperar-saldo`.

## Estados

```mermaid
stateDiagram-v2
  [*] --> Editando
  Editando --> Validando: pulsa Guardar cambios
  Validando --> Editando: campos inválidos
  Validando --> Confirmando: válido
  Confirmando --> Editando: Cancelar
  Confirmando --> Enviando: Aceptar
  Enviando --> Exito: 2xx
  Enviando --> Editando: error de negocio o genérico
  Enviando --> SesionCaducada: 403 o 401 sin mensaje
  Exito --> Editando: cierra el diálogo y reinicia
```

## Pruebas

En `features/recover-balance/__tests__/`:

- `schemas.test.ts`, `account-mask.test.ts` y `money.test.ts`: reglas de los campos, cuenta, CCI e importe.
- `payload.test.ts`: cuerpo del legado con el nombre del banco.
- `dedupe.test.ts`: `runOnce` y la ventana de 30 segundos.
- `failure.test.ts`: clasificación de respuestas.
- `currency-radios.test.tsx`: moneda según el banco.
- `form-mask.test.tsx`, `confirm-dialog.test.tsx` y `success-dialog.test.tsx`: formato del importe, diálogos y reinicio.

Ruta: `app/(admin)/admin/recuperar-saldo/` no tiene carpeta `__tests__` propia. No se encontró un E2E específico de esta página en `e2e/`.

## Historial de cambios

- **2026-09-26:** especificación inicial. Las aclaraciones fijaron las reglas de cuenta, CCI e importe, el mensaje de saldo insuficiente y la vuelta a USD al cambiar de banco.
- La especificación menciona un modo mock con `RECOVER_API_MODE` y una cuenta de prueba reservada. Según `specs/README.md`, la aplicación no tiene modo mock; esas partes quedan como registro histórico.

## Artefactos SpecKit

- [spec.md](/artefactos/024-admin-recuperar-saldo/spec)
- [plan.md](/artefactos/024-admin-recuperar-saldo/plan)
- [research.md](/artefactos/024-admin-recuperar-saldo/research)
- [data-model.md](/artefactos/024-admin-recuperar-saldo/data-model)
- [contracts/actions.md](/artefactos/024-admin-recuperar-saldo/contracts/actions)
- [contracts/api.md](/artefactos/024-admin-recuperar-saldo/contracts/api)
- [contracts/pages.md](/artefactos/024-admin-recuperar-saldo/contracts/pages)
- [quickstart.md](/artefactos/024-admin-recuperar-saldo/quickstart)
- [tasks.md](/artefactos/024-admin-recuperar-saldo/tasks)
- [checklists/requirements.md](/artefactos/024-admin-recuperar-saldo/checklists/requirements)
