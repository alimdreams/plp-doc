---
id: observabilidad-y-analitica
title: Observabilidad y analítica
sidebar_position: 14
description: Cómo se registran los errores con Sentry, qué escribe el proyecto en los logs, cómo se carga Google Tag Manager solo en producción, qué eventos empuja al data layer y dónde está cada uno en el código.
---

# Observabilidad y analítica

Hay dos sistemas distintos que a veces se confunden. La **observabilidad** responde a "¿qué se rompió?" y se resuelve con Sentry y con los logs del servidor. La **analítica** responde a "¿qué hizo el visitante?" y se resuelve con Google Tag Manager (GTM) y el data layer. Ambos funcionan solo en producción, salvo los logs del servidor, que se escriben también en local.

## En este artículo

- Conceptos
- Cómo está implementado
- Hazlo / Evítalo
- Errores comunes
- Pasos siguientes

## Conceptos

| Concepto | Herramienta | Dónde se ve | Ejemplo real |
|---|---|---|---|
| Error no controlado del servidor | Sentry (`captureRequestError`) | Panel de Sentry | Un Server Component que lanza |
| Aviso controlado de una operación | `console.error` con prefijo | Salida del servidor | `[auctions] visit not counted for ...` |
| Evento de negocio o de navegación | Data layer → GTM | Vista previa de GTM y GA4 | `pageview` al cambiar de ruta |
| Línea de log estructurada | `console.info` con JSON | Salida del servidor | `revalidation.request` |

Un error capturado con `try/catch` y devuelto como resultado **no llega a Sentry**. Solo llega si Next lo trata como error de la petición. El proyecto registra esos casos con `console.error`.

## Cómo está implementado

### Sentry

Sentry se carga en el servidor desde `instrumentation.ts`. El archivo decide qué configuración importar según el runtime de Next:

```ts title="instrumentation.ts" {2-3,6-7}
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("@/sentry.server.config");
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    await import("@/sentry.edge.config");
  }
}
```

Los errores de las peticiones llegan a Sentry por la exportación `onRequestError`:

```ts title="instrumentation.ts" {1-2}
export const onRequestError = async (
  ...args: Parameters<typeof import("@sentry/nextjs").captureRequestError>
) => {
  const Sentry = await import("@sentry/nextjs");
  Sentry.captureRequestError(...args);
};
```

La configuración del servidor y del edge toma el DSN de `SENTRY_DSN` y, si no existe, de `NEXT_PUBLIC_SENTRY_DSN`:

```ts title="sentry.server.config.ts" {4-5}
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 1,
});
```

`tracesSampleRate: 1` envía **todas** las transacciones. Es útil en el arranque, pero tiene coste en cuota y en rendimiento. Bájalo cuando el tráfico sea alto.

**Hallazgo: la configuración del cliente no se carga.** Existe `sentry.client.config.ts`, pero ningún archivo lo importa. No hay `instrumentation-client.ts` ni `withSentryConfig` en `next.config.ts`:

```ts title="sentry.client.config.ts" {4}
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 1,
});
```

Por tanto, los errores que ocurren solo en el navegador (los `throw` dentro de un efecto, por ejemplo) no se envían a Sentry. Esto contradice la tabla de variables de [Variables de entorno](/docs/inicio/variables-de-entorno), que describe `NEXT_PUBLIC_SENTRY_DSN` como fuente del cliente. Antes de depender de Sentry en el navegador, hay que añadir la inicialización del cliente.

### Logs del servidor

El proyecto usa `console.error` con un prefijo entre corchetes que indica el módulo. Así se puede filtrar la salida por área:

| Prefijo | Ejemplo | Archivo |
|---|---|---|
| `[auctions]` | `[auctions] visit failed for ${uid}` | `app/api/auctions/online/[uid]/visit/route.ts` |
| `[live-auction]` | `[live-auction] detail ${uid} unavailable` | `app/(standalone)/en-vivo/[uid]/page.tsx` |
| `[multiple-rooms]` | `[multiple-rooms] channel: NEXT_PUBLIC_SOCKET_URL is not configured` | `app/api/auctions/multiple-rooms/[slug]/channel/route.ts` |
| `[sealed-envelope]` | `[sealed-envelope] open request failed` | `features/sealed-envelope/actions.ts` |

Algunos logs no tienen prefijo, como `scheduleVisit failed` en `features/auction-visits/actions.ts`. Usa el prefijo en código nuevo.

El caso más estructurado es la revalidación bajo demanda. Cada evento es una línea JSON, y las claves de credenciales se eliminan antes de escribir:

```ts title="features/revalidation/log.ts" {7,13-14}
/**
 * One JSON line per event on server stdout (research R12, contracts/revalidate-api.md
 * § Log lines). Credential-bearing keys are dropped recursively, so neither the
 * Authorization header nor the secret can reach a log line.
 */

const CREDENTIAL_KEYS = new Set(["authorization", "secret", "token"]);

function sanitize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitize);
  if (value === null || typeof value !== "object") return value;
  const clean: Record<string, unknown> = {};
  for (const [key, inner] of Object.entries(value)) {
    if (!CREDENTIAL_KEYS.has(key.toLowerCase())) clean[key] = sanitize(inner);
  }
  return clean;
}
```

Los tres eventos son `revalidation.entry`, `revalidation.request` y `revalidation.rejected`.

### Google Tag Manager: cuándo se activa

GTM solo se activa en producción y con un identificador que cumple el patrón. La comprobación no es solo de formato: el identificador acaba dentro de un script en línea, así que el patrón también es una barrera de seguridad.

```ts title="core/analytics/config.ts" {2-3}
export function getGtmId(env: EnvLike = process.env): string | null {
  if (env.NODE_ENV !== "production") return null;
  const id = (env.NEXT_PUBLIC_GTM_ID ?? "").trim();
  return GTM_ID_PATTERN.test(id) ? id : null;
}
```

El layout raíz decide qué montar según ese valor. Si es `null`, no se renderiza nada de GTM:

```tsx title="app/layout.tsx" {2,8}
export default function RootLayout({ children }: LayoutProps<"/">) {
  const gtmId = getGtmId();
  return (
    <html lang="es" className={`${rubik.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {gtmId ? <GtmNoScript gtmId={gtmId} /> : null}
        <AppProviders>{children}</AppProviders>
        {gtmId ? (
          <>
            <GtmScript gtmId={gtmId} />
            <Suspense fallback={null}>
              <GtmPageView />
            </Suspense>
          </>
        ) : null}
```

`GtmScript` carga dos scripts en `beforeInteractive`, en orden: el fragmento oficial inerte y el cargador. El cargador activa el contenedor cuando hay una interacción del usuario (teclado, puntero, rueda, clic o entrada de texto), cuando la página vuelve a estar visible, o tras 3,5 segundos si no hubo ninguna. Una página que se abre oculta se activa de inmediato.

### Data layer

Las dos funciones de empuje son la única puerta de entrada al data layer. Si el cargador no se ejecutó (desarrollo, pruebas), no hacen nada y no lanzan error:

```ts title="core/analytics/data-layer.ts" {3,8}
/** Announces an in-app page view. `page` is the path plus its query string, never personal data. */
export function pushPageView(page: string): void {
  getDataLayer()?.push({ event: "pageview", page });
}

/** Pushes a custom event in the shape the GTM container maps to tags (`{event: "custom", eventName, ...params}`). */
export function pushCustomEvent(eventName: string, params: Record<string, DataLayerParamValue> = {}): void {
  getDataLayer()?.push({ event: "custom", eventName, ...params });
}
```

`GtmPageView` emite un `pageview` en cada navegación interna. Espera a que cambie el título del documento (con un límite de 1 segundo) para que el evento reporte el título correcto. La primera página no se anuncia, porque el contenedor la cuenta al cargar.

`DataLayerEvent` emite un evento personalizado una vez al montarse, con una referencia que evita el doble disparo de `StrictMode`:

```tsx title="core/analytics/data-layer-event.tsx" {11-13}
export function DataLayerEvent({
  eventName,
  params,
}: {
  eventName: string;
  params?: Record<string, string | number | boolean>;
}) {
  const announced = useRef(false);

  useEffect(() => {
    if (announced.current) return;
    announced.current = true;
    pushCustomEvent(eventName, params);
  }, [eventName, params]);
```

**Eventos reales del proyecto:**

| Evento | Forma en el data layer | Origen | Cuándo se emite |
|---|---|---|---|
| Vista de página | `{ event: "pageview", page }` | `GtmPageView`, en `app/layout.tsx` | En cada navegación interna, desde la segunda página |
| Registro de usuario | `{ event: "custom", eventName: "user-registration" }` | `DataLayerEvent` en `app/(standalone)/registrarse/gracias/[type]/page.tsx` | Una vez por cada llegada a la página de gracias del registro |

Solo hay un evento personalizado en el código. `pushCustomEvent` acepta parámetros, pero ninguna llamada los pasa todavía.

## Hazlo / Evítalo

| Hazlo | Evítalo |
|---|---|
| Usar `pushCustomEvent` a través de `DataLayerEvent` para un evento de llegada. | Llamar a `window.dataLayer.push` directamente, porque no comprueba que el cargador exista. |
| Usar `eventName` en kebab-case, como `user-registration`. | Usar nombres con espacios o mayúsculas, porque el contenedor los mapea por nombre. |
| Registrar un `console.error` con prefijo de módulo y el identificador de la entidad. | Registrar un objeto de respuesta completo que puede llevar datos personales. |
| Mantener datos personales fuera de la URL. | Poner correo, documento o teléfono en la query string, porque `pageview` la envía tal cual. |
| Revisar `tracesSampleRate` antes de subir el tráfico. | Dejarlo en `1` en producción sin medir la cuota. |
| Probar los eventos en la vista previa de GTM en producción. | Esperar que aparezcan en `next dev`: GTM está desactivado fuera de producción. |

## Errores comunes

- **Los eventos no aparecen en local.** `getGtmId` devuelve `null` si `NODE_ENV` no es `production`. Es el comportamiento esperado: prueba con un build de producción o con la vista previa de GTM.
- **Un error del navegador no aparece en Sentry.** Falta la inicialización del cliente (ver el hallazgo de arriba). Un error del servidor sí aparece si Next lo propaga.
- **Un error capturado no aparece en Sentry.** El `try/catch` lo convirtió en resultado y nunca llegó a Next. Llama a `Sentry.captureException` en ese punto si quieres verlo en el panel, o deja el `console.error`.
- **Dos `pageview` seguidos para la misma página.** Un cambio de query string sin cambio de ruta cuenta como otra página, porque `page` incluye la query. Es el comportamiento documentado.
- **El `pageview` llega con el título de la página anterior.** El título tardó más de 1 segundo en cambiar y el evento se envió con el valor que había. Revisa que la página actualice `document.title`.
- **Un script de GTM bloquea la hidratación.** El cargador va en `beforeInteractive`. No muevas `GtmScript` dentro de un componente de cliente.

## Pasos siguientes

- [Manejo de errores](/docs/arquitectura/manejo-de-errores): cómo se propagan los errores hasta la pantalla.
- [Seguridad](/docs/arquitectura/seguridad): qué nunca debe aparecer en un log ni en el data layer.
- [Variables de entorno](/docs/inicio/variables-de-entorno): `NEXT_PUBLIC_GTM_ID`, `SENTRY_DSN` y demás.
- [Pruebas](/docs/arquitectura/pruebas): cómo se prueban `data-layer` y los eventos.
