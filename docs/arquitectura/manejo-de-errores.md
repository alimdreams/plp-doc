---
id: manejo-de-errores
title: Manejo de errores
sidebar_position: 12
description: Cómo se propagan los fallos desde la API hasta la pantalla, con HttpResult, las respuestas de error de los Route Handlers, los límites de error y not-found, las sesiones caducadas, los toasts con sonner y el envío de errores a Sentry.
---

# Manejo de errores

Un fallo puede nacer en la red, en la API o en el código del propio front end. El proyecto lo trata en capas: el cliente HTTP convierte cada fallo en un resultado tipado, los Route Handlers responden con un código y un cuerpo JSON sin datos sensibles, las pantallas muestran un estado de error dentro de la sección afectada, y solo los fallos que rompen un segmento llegan a un límite de error de Next.js. Los errores del servidor se envían a Sentry a través de `onRequestError`.

## En este artículo

- Conceptos
- Cómo está implementado
- Flujo de una petición que falla
- Hazlo / Evítalo
- Errores comunes
- Pasos siguientes

## Conceptos

| Capa | Qué hace | Ejemplo real |
|---|---|---|
| Resultado tipado | El cliente HTTP devuelve `{ ok: false, error }` en lugar de lanzar. | `core/http-client.ts` |
| Respuesta del BFF | El Route Handler responde `4xx` o `5xx` con un cuerpo JSON mínimo y `Cache-Control: private, no-store`. | `app/api/auctions/online/[uid]/viewer/route.ts` |
| Estado de sección | Cada bloque de la página tiene `loading`, `error`, `empty` o `success`. | `SectionState` en `core/section-state.ts` |
| Límite de error | `error.tsx` captura un fallo al renderizar el segmento y ofrece reintentar. | `app/(public)/subastas/[uid]/error.tsx` |
| No encontrado | `notFound()` muestra la página 404 de la sección. | `app/not-found.tsx`, `app/(public)/not-found.tsx` |
| Sesión caducada | Una respuesta 401 o 403 borra la cookie y envía al usuario al login. | `callWithSession` en `features/auctions/writes.ts` |
| Notificación | Un `toast` informa de una acción que falló sin cambiar la pantalla. | `Toaster` en `app/providers.tsx` |
| Monitorización | Sentry recibe los errores no controlados del servidor. | `instrumentation.ts` |

## Cómo está implementado

### Cliente HTTP: sin excepciones hacia la interfaz

`httpRequest` captura el fallo de red y convierte cada respuesta no válida en uno de tres motivos: `network`, `http-error` o `parse-error`. Un `http-error` conserva el estado y el cuerpo, para que un formulario pueda mostrar errores por campo.

```ts title="core/http-client.ts" {11-12}
  if (!response.ok) {
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      body = undefined;
    }
    return {
      ok: false,
      error: {
        reason: "http-error",
        status: response.status,
        message: `Request to ${url} failed with status ${response.status}`,
        ...(body === undefined ? {} : { body }),
      },
    };
  }
```

Hay una excepción a la regla de "nunca lanza". La URL base se resuelve antes del bloque `try`, así que si falta `NEXT_PUBLIC_API_URL` la función rechaza la promesa:

```ts title="core/http-client.ts" {3-5}
function resolveBaseUrl(): string {
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!base) {
    throw new Error(
      "NEXT_PUBLIC_API_URL is not configured. Set it in your environment before calling core/http-client.",
    );
  }
```

Esto contradice el comentario de cabecera del módulo ("never throws"). En la práctica, el error aparece como excepción de la acción o de la lectura y lo recoge el límite de error más cercano. Ten esto en cuenta al escribir pruebas.

### Route Handlers: respuestas de error mínimas

Un BFF nunca reenvía el cuerpo de error de la API. Devuelve un código y una clave corta, y se marca como privado y sin caché.

```ts title="app/api/auctions/online/[uid]/viewer/route.ts" {6,11}
const PRIVATE = { "Cache-Control": "private, no-store" };

export async function GET(_request: Request, { params }: { params: Promise<{ uid: string }> }): Promise<Response> {
  const { uid } = await params;
  if (!AUCTION_UID_PATTERN.test(uid)) {
    return Response.json({ error: "not-found" }, { status: 404, headers: PRIVATE });
  }

  const viewer = await fetchViewer(uid);
  if (viewer.status === "failed") {
    return Response.json({ error: "upstream" }, { status: 502, headers: PRIVATE });
  }
  return Response.json(viewer, { headers: PRIVATE });
}
```

Un fallo de la API llega como `502` con `{ "error": "upstream" }`. Un identificador mal formado llega como `404`, sin consultar la API.

### Sesión caducada

Hay dos mecanismos. En una lectura del servidor, `callWithSession` borra la sesión cuando la API responde 401 o 403 y devuelve el estado de invitado, sin lanzar:

```ts title="features/auctions/writes.ts" {7-9}
export async function callWithSession(
  run: (token: string, signal: AbortSignal) => Promise<ApiResponse>,
): Promise<SessionCall> {
  const session = await readSession();
  if (!session) return { status: "guest" };
  const response = await run(session.token, AbortSignal.timeout(UPSTREAM_TIMEOUT_MS));
  if (isUnauthorized(response.status)) {
    await clearSession();
    return { status: "guest" };
  }
  return { status: "done", response };
}
```

En una Server Action, por ejemplo la de recuperación de saldo, un 401 o 403 devuelve `kind: "unauthenticated"` sin tocar las cookies, y el formulario redirige a `/api/auth/expired`. Esa ruta borra la cookie (solo un Route Handler o una Server Action pueden modificar cookies) y envía al login con `returnUrl`.

```ts title="app/api/auth/expired/route.ts" {2}
export async function GET(request: Request): Promise<Response> {
  await handleUnauthorized();
  const { searchParams, origin } = new URL(request.url);
  const returnUrl = safeReturnUrl(searchParams.get(RETURN_URL_PARAM));
  return NextResponse.redirect(new URL(returnUrl ? loginHref(returnUrl) : loginHref(""), origin));
}
```

El hook `useSessionExpired` en `shared/hooks/use-session-expired.ts` hace la misma redirección desde el cliente, con la ruta actual como destino.

### Límites de error

Hay cuatro archivos de límite en el proyecto:

| Archivo | Alcance | Qué muestra |
|---|---|---|
| `app/(public)/subastas/[uid]/error.tsx` | Detalle de subasta en línea | Mensaje y botón "Reintentar" |
| `app/(public)/subastas-sobre-cerrado/[uid]/error.tsx` | Detalle de subasta a sobre cerrado | Lo mismo |
| `app/(public)/subastas-multiples/[uid]/error.tsx` | Detalle de subasta múltiple | Lo mismo |
| `app/global-error.tsx` | Fallo del layout raíz | Su propio `<html>` y `<body>`, con un mensaje genérico |

Así es el límite de la subasta en línea. Recibe `retry` (que vuelve a pedir el segmento) y no el `reset` de Next, que no vuelve a consultar la API:

```tsx title="app/(public)/subastas/[uid]/error.tsx" {9}
export default function AuctionError({ retry }: AuctionErrorProps) {
  return (
    <section className="mx-auto flex w-full max-w-[1440px] flex-col items-center gap-4 px-4 min-[768px]:px-6 min-[1200px]:px-12 py-16 text-center">
      <p role="alert" className="text-base text-foreground">
        {AUCTION_COPY.detail.error}
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="rounded-full border border-primary px-6 py-2 text-sm font-medium text-primary"
      >
        {AUCTION_COPY.retry}
      </button>
    </section>
  );
}
```

El límite global nunca muestra el mensaje del error, porque puede contener detalles de la API:

```tsx title="app/global-error.tsx" {2-3}
        <main className="mx-auto flex w-full max-w-[1344px] flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
          <p role="alert" className="text-base text-foreground">
            No pudimos cargar esta página.
          </p>
```

**Hueco a revisar.** No hay `app/error.tsx` en la raíz ni en los grupos `(admin)`, `(standalone)` o `(public)`. Un fallo al renderizar esas rutas no pasa por un límite propio del proyecto y cae en el manejo por defecto de Next.js. Esto se deduce del árbol de archivos; no se ha comprobado en ejecución.

### Not found

`notFound()` se usa para identificadores mal formados y para un `404` de la API. El proyecto tiene dos archivos `not-found.tsx`: uno raíz, para URL que no coinciden con ninguna ruta, y otro en `(public)`, para `notFound()` lanzado desde una página pública. Ambos usan `NotFoundContent` del módulo `features/not-found`, y el CSS oculta la cabecera con `data-site-chrome` cuando la página marca `data-not-found`.

### Toasts

`sonner` se monta una vez en `AppProviders`, con `richColors` y posición superior derecha. Se usa para errores de acciones que el usuario disparó (un favorito que no se guardó, una petición de visita que falló). Hay unas 31 llamadas a `toast.*` en el código.

Un toast no sustituye el estado de sección: si una lista no puede cargar, la sección muestra su propio mensaje con `role="alert"`, y el toast solo se usa para la acción fallida.

### Envío a Sentry

Sentry se inicializa en el servidor desde `instrumentation.ts`, según el runtime. Los errores no controlados de las peticiones llegan a `captureRequestError` a través de `onRequestError`:

```ts title="instrumentation.ts" {2-3}
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("@/sentry.server.config");
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    await import("@/sentry.edge.config");
  }
}
```

`onRequestError` completa el archivo: reenvía a `Sentry.captureRequestError` los parámetros que Next le pasa.

El detalle de la configuración de Sentry está en [Observabilidad y analítica](/docs/arquitectura/observabilidad-y-analitica).

## Flujo de una petición que falla

La vista por usuario de una subasta falla con un error 5xx de la API. El usuario ve un estado de error en la cabecera de la subasta y un toast, pero la página sigue usable.

```mermaid
sequenceDiagram
  participant U as Usuario
  participant H as useViewer en el navegador
  participant R as Route Handler viewer
  participant A as API REST
  U->>H: abre la subasta con sesión iniciada
  H->>R: GET /api/auctions/online/uid/viewer
  R->>A: GET con token desde la cookie
  A-->>R: 500 error del servidor
  R-->>H: 502 con error upstream
  H->>H: query.isError pasa a verdadero
  H-->>U: toast de error y variante error
  U->>H: no hay acción automática, la página sigue visible
```

## Hazlo / Evítalo

| Hazlo | Evítalo |
|---|---|
| Devolver `{ ok: false, error }` y decidir en la sección qué mostrar. | Lanzar desde una función de lectura que llama un componente. |
| Mostrar el mensaje de error de una validación (`400`) con `firstErrorMessage`. | Mostrar `error.message` de una excepción, que puede incluir detalles internos. |
| Responder en el BFF con `{ error: "upstream" }` y `Cache-Control: private, no-store`. | Reenviar el cuerpo de error de la API al navegador. |
| Usar `retry` en `error.tsx` para volver a pedir el segmento. | Usar `reset` esperando que vuelva a consultar la API. |
| Limpiar la sesión en un Route Handler o en una Server Action. | Borrar cookies desde un Server Component: Next lo rechaza. |
| Registrar con `console.error` un prefijo y un identificador, sin datos personales. | Registrar el token, la cookie o el cuerpo completo de una respuesta. |

## Errores comunes

- **La página muestra la pantalla de error de Next en lugar del mensaje del proyecto.** La ruta no tiene `error.tsx` propio y ningún ancestro lo tiene. Añade un límite en el segmento o usa una sección con estado de error.
- **Un reintento no vuelve a cargar los datos.** Se usó `reset`, que solo vuelve a renderizar. Usa `retry` (la firma de `AuctionError`).
- **La cookie de sesión no se borra.** La lectura que detecta el 401 intenta borrarla durante el render de una página. Mueve la limpieza a un Route Handler y redirige a `/api/auth/expired`.
- **Un error de configuración parece un fallo de red.** Falta `NEXT_PUBLIC_API_URL`, y la excepción de `resolveBaseUrl` aparece como error genérico. Revisa las variables de entorno antes de depurar la red.
- **Un toast aparece dos veces.** Un efecto que muestra el toast depende de un objeto nuevo en cada render. Depende del booleano (`query.isError`), como en `use-viewer.ts`.

## Pasos siguientes

- [Estado y datos](/docs/arquitectura/estado-y-datos): de dónde vienen los datos que pueden fallar.
- [Seguridad](/docs/arquitectura/seguridad): por qué el cuerpo de error de la API no llega al navegador.
- [Observabilidad y analítica](/docs/arquitectura/observabilidad-y-analitica): dónde se registran los errores.
- [Flujo BFF](/docs/arquitectura/flujo-bff): el recorrido completo de una petición.
