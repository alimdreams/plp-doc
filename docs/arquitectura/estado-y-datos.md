---
id: estado-y-datos
title: Estado y datos
sidebar_position: 10
description: Dónde vive cada dato (servidor o cliente), cómo se configura TanStack Query, qué stores de Zustand existen, el patrón de Server Actions con Zod y React Hook Form, y el estado en la URL de los listados.
---

# Estado y datos

El front end distingue tres lugares donde puede vivir un dato: el **servidor** (lecturas que se resuelven antes de enviar el HTML), el **estado de servidor en el cliente** (datos de la API que la pantalla necesita después de hidratar, gestionados por TanStack Query) y el **estado de cliente** (interfaz efímera o formularios, gestionados por React o por Zustand). La regla práctica es elegir el lugar más cercano al dato que preserve su frescura y su seguridad.

## En este artículo

- Conceptos
- Cómo está implementado
Árbol de decisión: ¿dónde guardo este estado?
- Hazlo / Evítalo
- Errores comunes
- Pasos siguientes

## Conceptos

| Tipo de dato | Dónde vive | Herramienta | Ejemplo real |
|---|---|---|---|
| Lectura pública para el HTML inicial | Servidor (Server Component) | `fetch` con `next.revalidate` y `tags` | Detalle de subasta en `features/auctions/client.ts` |
| Datos por usuario que cambian tras la carga | Cliente, caché de TanStack Query | `useQuery` | Vista por usuario de una subasta: `features/auctions/hooks/use-viewer.ts` |
| Sesión de cabecera | Cliente, caché de TanStack Query | `useQuery` con `staleTime: Infinity` | `core/auth/use-session.ts` |
| Mutaciones desde formularios | Servidor (Server Action) | `"use server"` + validación Zod | `features/auth/actions.ts` |
| Estado compartido de interfaz | Cliente | Zustand | `features/layout/stores/use-layout-menu-store.ts` |
| Filtros de un listado | URL (query string) | `searchParams` y `parseListQuery` | `features/auctions/lib/list-query.ts` |
| Token de la API | Cookie `httpOnly` del servidor | `saveSession` / `readSession` | `core/auth/session.ts` |

El token de la API nunca entra en el estado del cliente. Consulta [Autenticación y sesión](/docs/arquitectura/autenticacion-sesion) y [Flujo BFF](/docs/arquitectura/flujo-bff).

## Cómo está implementado

### Proveedor de TanStack Query

`AppProviders` crea el `QueryClient` dentro de `useState`, así cada montaje de la aplicación tiene su propia caché. El proveedor se monta una sola vez desde el layout raíz.

```tsx title="app/providers.tsx" {6-7,12}
"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Toaster } from "sonner";
import { PreviousUrlTracker } from "@core/auth/previous-url-tracker";
import { MotionProvider } from "@shared/animations";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <MotionProvider>
      <QueryClientProvider client={queryClient}>
        {/* Where to return after login (specs/014-auth-login research R6). */}
        <PreviousUrlTracker />
        {children}
        <Toaster richColors position="top-right" />
      </QueryClientProvider>
    </MotionProvider>
  );
}
```

El `QueryClient` se crea **sin opciones**. Eso significa que los valores por defecto de TanStack Query v5 siguen vigentes (reintentos automáticos de consultas, `staleTime` de 0 y revalidación al enfocar la ventana). El proyecto los ajusta **en cada hook**: la mayoría declara `retry: false` y `refetchOnWindowFocus: false`. No hay un ajuste global, así que un hook nuevo debe declararlos de forma explícita.

### Claves de consulta

Las claves son funciones exportadas junto al hook, no cadenas sueltas. Así la invalidación y la escritura optimista apuntan a la misma entrada.

| Clave | Función exportada | Dato | Ajuste propio |
|---|---|---|---|
| `["auth", "session"]` | `SESSION_QUERY_KEY` | Vista de sesión de la cabecera | `staleTime: Infinity` |
| `["auctions", slug, uid, "viewer"]` | `viewerQueryKey` (`features/auctions/hooks/use-viewer.ts`) | Estado del usuario en una subasta | Solo activa con sesión |
| `["auctions", slug, "favorites", query, page]` | `listFavoritesQueryKey` | Corazones de una página de listado | Se escribe de forma optimista |
| `["auctions", "company", id]` | `companyTermsQueryKey` | Términos de la empresa | `staleTime: 300_000` |
| `["auctions", "sealed", uid, "schedules"]` | `visitInfoQueryKey` | Horarios de visita | `staleTime: 0` y `gcTime: 0` |
| `["auction-preferences"]` | `AUCTION_PREFERENCES_QUERY_KEY` | Catálogo de preferencias | `staleTime` de 5 minutos |
| `["auctions", "online", uid, "channel"]` | `channelQueryKey` | Credencial del canal en vivo | `staleTime: 0`, nunca reutilizada |

### Lectura con `useQuery`

El viewer solo se pide cuando la cabecera confirma una sesión autenticada. Un invitado no hace ninguna petición.

```ts title="features/auctions/hooks/use-viewer.ts" {9,10}
export function useViewer(uid: string) {
  const session = useSession();
  const { reset } = useSessionActions();
  const authenticated = session.data?.status === "authenticated";

  const query = useQuery({
    queryKey: viewerQueryKey(uid),
    queryFn: () => fetchViewer(uid),
    enabled: authenticated,
    retry: false,
    refetchOnWindowFocus: false,
  });
```

El hook no lanza el error al usuario: un efecto muestra un toast cuando `query.isError` es verdadero.

```ts title="features/auctions/hooks/use-viewer.ts" {2}
  useEffect(() => {
    if (query.isError) toast.error(AUCTION_COPY.viewerError);
  }, [query.isError]);
```

### Sesión de cabecera

La sesión se pide una vez por carga de página, igual que el saldo en la versión anterior. Después se actualiza con `setQueryData` o con `reset`, sin volver a pedirla.

```ts title="core/auth/use-session.ts" {5}
export function useSession() {
  return useQuery({
    queryKey: SESSION_QUERY_KEY,
    queryFn: fetchSessionView,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: false,
  });
}
```

### Escritura optimista y reversión

El botón de favorito cambia el dato antes de que responda el servidor. Si falla, restaura el valor anterior. Es el patrón de referencia para cualquier mutación que deba parecer instantánea.

```ts title="features/auctions/hooks/use-favorite-toggle.ts" {3-5,10}
    onMutate: async (current) => {
      const key = keyOf(target);
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData(key);
      writeFavorite(client, target, current === null ? OPTIMISTIC_FAVORITE_ID : null);
      return { previous };
    },
    onSuccess: (next) => writeFavorite(client, target, next),
    onError: (error, _current, context) => {
      client.setQueryData(keyOf(target), context?.previous);
      if (error instanceof FavoriteError && error.reason === "unauthenticated") reset();
      else toast.error(AUCTION_COPY.favoritesError);
    },
```

### Invalidación

Hay dos formas de invalidar en el proyecto. La primera es un prefijo amplio: al volver a la pestaña tras más de 60 segundos oculta, se invalidan todas las consultas de subastas.

```tsx title="features/auctions/components/detail/visibility-refresh.tsx" {4}
export function VisibilityRefresh() {
  const queryClient = useQueryClient();
  useRevalidateOnVisible(undefined, () => {
    void queryClient.invalidateQueries({ queryKey: ["auctions"] });
  });
  return null;
}
```

La segunda es específica: tras una puja anticipada, el canal invalida el viewer de la subasta y la sesión (saldo).

```ts title="features/auctions/hooks/use-preoffer-channel.ts" {2-3}
    const refreshBalance = () => {
      void queryClient.invalidateQueries({ queryKey: viewerQueryKey(uid) });
      void queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY });
    };
```

### Zustand: stores reales

El proyecto usa Zustand en cuatro sitios. Tres son stores globales o por montaje; el cuarto es una variante de `createStore` con contexto.

| Store | Archivo | Qué guarda | Persistencia |
|---|---|---|---|
| `useLayoutMenuStore` | `features/layout/stores/use-layout-menu-store.ts` | Menú móvil abierto, desplegable activo y submenú activo | Ninguna |
| `useWantToSellDraft` | `features/want-to-sell/stores/use-want-to-sell-draft.ts` | Borrador del formulario "Quiero vender" (tipo de persona, activos y contacto) | `localStorage` con la clave `wts_draft`, mediante `persist` |
| Store de la subasta en vivo | `features/live-auction/store/live-store.ts` | Estado de la sala y temporizadores, creado con `createStore` | Ninguna, un store por sala |
| Store de la sala múltiple | `features/multiple-auction-room/store/room-store.ts` | Estado de la sala y temporizadores | Ninguna, un store por montaje |

El store del menú es global y pequeño. Los dos últimos no son globales: se crean por montaje y se comparten con un contexto, para que cada visita empiece limpia.

```ts title="features/multiple-auction-room/store/room-store.ts" {8-10}
const RoomStoreContext = createContext<RoomStoreApi | null>(null);

/**
 * Creates one store per mount and disposes its timers when the room unmounts.
 * `store` lets a test inject a store it has seeded through the reducer.
 */
export function RoomStoreProvider({ children, store: injected }: { children: ReactNode; store?: RoomStoreApi }) {
  const [created] = useState(createRoomStore);
  const store = injected ?? created;
  useEffect(() => () => store.getState().dispose(), [store]);
  return createElement(RoomStoreContext.Provider, { value: store }, children);
}
```

El borrador de "Quiero vender" usa `persist` y solo guarda los campos del formulario. Así no se persiste nunca el token de reCAPTCHA, de un solo uso.

```ts title="features/want-to-sell/stores/use-want-to-sell-draft.ts" {3-7}
      name: DRAFT_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ personType, assets, contact, savedAt }) => ({
        personType,
        assets,
        contact,
        savedAt,
      }),
```

### Server Actions

Las mutaciones de formularios son funciones `"use server"` dentro de `features/*/actions.ts`. Hay 22 de estos archivos. Cada acción **vuelve a validar** su entrada, porque una Server Action es un endpoint POST público.

```ts title="features/auth/actions.ts" {7}
export async function login(input: LoginFormValues): Promise<AuthActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return UNKNOWN;

  const result = await loginWithApi(parsed.data);
  if (result.ok) {
    await saveSession(result.session);
    return { ok: true };
  }
  return validationOr400({ status: result.status, body: result.body });
}
```

La acción devuelve un resultado tipado (`{ ok: true }` o `{ ok: false, kind }`) y nunca lanza. El formulario decide qué mostrar según `kind`.

### Zod y React Hook Form

El esquema de Zod vive en `schemas.ts` y se importa tanto desde el formulario como desde la acción. Así la regla se escribe una sola vez.

```ts title="features/auth/schemas.ts" {3}
export const loginSchema = z.object({
  email: z.string().min(1, MESSAGES.invalidOnly),
  password: z.string().min(1, MESSAGES.invalidOnly).max(LOGIN_PASSWORD_MAX_LENGTH, MESSAGES.invalidOnly),
  recaptcha: z.string().min(1, MESSAGES.required),
});
```

El formulario de acceso conecta el esquema con `zodResolver` y muestra los errores tras tocar cada campo, como `ErrorStateMatcher` de Material en la versión anterior.

```tsx title="features/auth/components/login-form.tsx" {2,4}
  const { control, register, handleSubmit, setValue, formState } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    // Material's `ErrorStateMatcher`: fields turn red once touched.
    mode: "onTouched",
    defaultValues: DEFAULTS,
  });
```

El formulario de recuperación de saldo sigue el mismo patrón, pero su esquema usa `superRefine` para reglas cruzadas, como que el banco sea compatible con la moneda. El esquema se importa en `features/recover-balance/actions.ts` y se vuelve a ejecutar en el servidor.

### Estado en la URL

Los filtros de `/subastas` viven en la query string, así un enlace reproduce la misma vista. `parseListQuery` convierte los parámetros en un objeto tipado y descarta los valores inválidos uno por uno sin lanzar errores. `serializeListQuery` produce siempre el mismo orden de claves, útil como clave de caché.

```ts title="features/auctions/lib/list-query.ts" {4-6}
/** Stable key order `type, id, min, max, date` (cache/query keys). */
export function serializeListQuery(query: ListQuery): string {
  const params = new URLSearchParams();
  if (query.filter) {
    params.set("type", query.filter.type);
    params.set("id", String(query.filter.id));
  }
  if (query.price) {
    params.set("min", String(query.price.min));
    params.set("max", String(query.price.max));
  }
  if (query.date) params.set("date", query.date);
  return params.toString();
}
```

La página lee `searchParams` en el servidor y el cliente navega con `router.push` o `router.replace` dentro de una transición, lo que mantiene el listado visible mientras llega la nueva página. Los filtros solo navegan si la consulta serializada cambió (`floating-filters.tsx`).

## Árbol de decisión: ¿dónde guardo este estado?

```mermaid
flowchart TD
  A["Nuevo dato o estado"] --> B{"¿Lo produce la API o el servidor?"}
  B -->|"No, lo decide el usuario en pantalla"| C{"¿Debe sobrevivir a una recarga?"}
  C -->|"No"| D["useState en el componente"]
  C -->|"Sí, en la URL"| E["searchParams y router.push o replace"]
  C -->|"Sí, en el navegador"| F["Zustand con persist y localStorage"]
  B -->|"Sí"| G{"¿Hace falta en el HTML inicial o en SEO?"}
  G -->|"Sí"| H["Server Component con fetch y revalidate"]
  G -->|"No"| I{"¿Cambia mientras el usuario está en la página?"}
  I -->|"No"| H
  I -->|"Sí"| J{"¿Lo modifica el usuario?"}
  J -->|"No, solo se lee"| K["useQuery con clave exportada"]
  J -->|"Sí, con respuesta inmediata"| L["useMutation con onMutate y rollback"]
  J -->|"Sí, desde un formulario"| M["Server Action con validación Zod"]
  B -->|"Es el token de la sesión"| N["Cookie httpOnly, nunca en cliente"]
```

## Hazlo / Evítalo

| Hazlo | Evítalo |
|---|---|
| Declarar `retry` y `refetchOnWindowFocus` en cada `useQuery`. | Confiar en los valores por defecto del `QueryClient` sin revisarlos. |
| Exportar la clave de consulta desde el hook que la usa. | Escribir `["auctions", uid]` a mano en otro archivo. |
| Usar un store de Zustand por montaje cuando el estado pertenece a una pantalla. | Crear un store global para datos de una sola sala. |
| Validar con el mismo esquema Zod en el formulario y en la Server Action. | Validar solo en el cliente. |
| Guardar filtros y paginación en la URL. | Guardar filtros solo en Zustand, donde un enlace no los reproduce. |
| Hacer `fetch` con `cache: "no-store"` para datos por usuario (saldo, sesión). | Poner `revalidate` a datos por usuario. |
| Guardar en `persist` solo los campos del formulario. | Persistir tokens, contraseñas o el token de reCAPTCHA. |

## Errores comunes

- **Un hook de consulta reintenta tres veces tras un 401.** El `QueryClient` no tiene opciones, así que un `useQuery` sin `retry: false` reintenta por defecto. Declara `retry` siempre.
- **La vista no se actualiza tras una compra.** La invalidación usa una clave distinta de la que lee el hook. Importa la clave exportada, no la escribas.
- **Un store de sala conserva datos de la visita anterior.** El store es global en lugar de crearse por montaje. Usa `RoomStoreProvider` o `LiveStoreProvider`.
- **El formulario acepta valores que la acción rechaza.** Se duplicó la regla en el cliente con otro esquema. Reutiliza el mismo `schemas.ts`.
- **La acción lanza una excepción y el formulario se queda sin feedback.** Una Server Action debe devolver un resultado tipado (`{ ok, kind }`) y dejar que el formulario decida el mensaje.

## Pasos siguientes

- [Manejo de errores](/docs/arquitectura/manejo-de-errores): qué pasa cuando una consulta falla.
- [Caché y revalidación](/docs/arquitectura/cache-revalidacion): los valores de `revalidate` y las etiquetas.
- [Seguridad](/docs/arquitectura/seguridad): por qué el token nunca llega al estado del cliente.
- [Convenciones](/docs/arquitectura/convenciones): nombres de archivos y de claves.
