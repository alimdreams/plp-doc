---
id: actores-y-permisos
title: Actores y permisos
sidebar_position: 4
description: Visitante, usuario registrado, usuario con perfil incompleto, usuario sancionado y área privada; cómo la sesión, las cookies y proxy.ts controlan el acceso a cada página y qué puede hacer cada actor.
---

# Actores y permisos

El front end **no tiene roles ni permisos por perfil**. El acceso depende de tres cosas: si hay una cookie de sesión, si la API acepta el token y si la cuenta está sancionada o le faltan datos. Esta página describe los actores que distingue la interfaz, cómo se aplica cada control y qué puede hacer cada uno.

## En este artículo

- Audiencia y prerrequisitos
- Actores
- Cómo se controla el acceso
- Cookies de sesión
- Tabla actor por capacidad
- Pasos siguientes

:::info Audiencia y prerrequisitos
Para desarrolladores front end. Se asume conocer las rutas de [Qué es Pasa la Posta](/docs/negocio/que-es-pasa-la-posta) y el flujo de autenticación de [014](/docs/modulos/cuentas-y-acceso/014-auth-login).
:::

## Actores

| Actor | Cómo se reconoce | Ejemplo de uso |
|---|---|---|
| **Visitante** | No tiene cookie `plp_session` ni token válido. | Lee el listado de subastas y el contenido institucional. |
| **Usuario registrado** | Tiene `plp_session` y la API acepta el token. | Puja, guarda favoritos, ve su estado de cuenta. |
| **Usuario con perfil incompleto** | Registrado, pero el login indica campos pendientes en `profileCompletion`. | Ve el modal "Completa tus datos" hasta guardarlo. |
| **Usuario sancionado** | `standing.sanctioned` es verdadero en `GET /billing/balance/`. | Ve la tarjeta "CUENTA SUSPENDIDA" y no puede pre-ofertar ni entrar a la sala. |
| **Sesión expirada** | La API responde 401 o 403 con el token guardado. | Se limpian las cookies y vuelve a iniciar sesión. |
| **Vendedor (no autenticado)** | Visitante que completa el wizard de "Quiero vender". | Envía una solicitud de venta sin cuenta. |

:::warning Sin personal de PLP en este front end
Este repositorio no implementa un panel de administración de PLP. El prefijo `/admin` es el área privada del usuario registrado. La gestión de catálogos (por ejemplo, las preferencias de subasta) la hace el backend, fuera de este proyecto.
:::

## Cómo se controla el acceso

El control se aplica en cuatro capas, de la más temprana a la más precisa.

### 1. `proxy.ts` (optimista, por cookies)

El archivo `proxy.ts` en la raíz del proyecto intercepta las rutas indicadas en su `matcher`:

| Regla | Rutas | Comportamiento |
|---|---|---|
| Área privada | `/admin/:path*` | Sin `plp_session`, redirige a `/auth/login?returnUrl=…`. |
| Solo invitados | `/auth/login`, `/auth/forgot-password`, `/auth/reset-password` | Con sesión, redirige a `/`. |
| Guard del wizard | `/quiero-vender/paso/:step*` | Lee la cookie `wts_progress` y envía al paso alcanzable más lejano. |

:::note Es optimista
`proxy.ts` solo mira si la cookie existe. No valida el token. Por eso cada página privada vuelve a comprobar la sesión en el servidor (capa 2).
:::

La configuración completa del filtro es:

```ts title="proxy.ts"
export const config = {
  matcher: ["/quiero-vender/paso/:step*", "/admin/:path*", "/auth/login", "/auth/forgot-password", "/auth/reset-password"],
};
```

### 2. Comprobación en cada página del servidor

Las páginas de `app/(admin)/` y `app/(standalone)/` llaman a `readSession()` (`core/auth/session.ts`). Si no hay sesión, redirigen al login con `loginHref`. Si el token ya no sirve, redirigen a `/api/auth/expired`, que limpia la sesión y devuelve al login con `returnUrl`.

```tsx title="app/(admin)/admin/favoritos/page.tsx"
const session = await readSession();
if (!session) redirect(loginHref(FAVORITES_PATH));
```

Una respuesta 401 o 403 de la API en un Server Action también limpia la sesión (`handleUnauthorized` en `core/auth/unauthorized.ts`).

### 3. Estado de la cuenta

Antes de dejar entrar a una sala en vivo, el servidor lee el estado de la cuenta:

```tsx title="app/(standalone)/en-vivo/[uid]/page.tsx"
const standing = await fetchAccountStanding(token);
if (!standing.ok) return standing.reason === "unauthorized" ? "unauthorized" : "admitted";
return standing.standing.sanctioned ? "sanctioned" : "admitted";
```

Un usuario sancionado es redirigido al detalle de la subasta online. Si la lectura falla por otro motivo, la entrada se permite y el canal vuelve a comprobarlo.

### 4. Gate del perfil requerido

`ProfileRequiredGate` está montado en los layouts `app/(public)/layout.tsx` y `app/(admin)/layout.tsx`. Si la sesión trae `profileCompletion` con campos pendientes, muestra el modal de [032](/docs/modulos/cuentas-y-acceso/032-modal-perfil-requerido). El modal no se puede cerrar hasta guardar los campos. Los campos posibles son `cellPhone`, `birthDate`, `occupation` y `auctionPreferences` (`CompletionField` en `core/auth/types.ts`).

## Cookies de sesión

| Cookie | Tipo | Contenido | Quién la lee |
|---|---|---|---|
| `plp_session` | httpOnly | Token de la API y datos para la cabecera (alias, código, avatar). | Solo el servidor (`core/auth/session.ts`). |
| `plp_signed_in` | Legible desde JavaScript | Valor `"1"`, sin datos. Evita que aparezcan los botones de invitado antes de pintar. | El script de pre-pintado. |
| `wts_progress` | httpOnly | Paso alcanzado del wizard "Quiero vender". | `proxy.ts`. |
| `wts_person` | httpOnly | Tipo de persona elegido en el paso 1 (`"1"` natural, `"2"` jurídica). | El wizard. |
| Cookie de orden de recarga | httpOnly | Orden creada para el checkout. | `features/recharge-balance/lib/order-cookie.ts`. |

:::tip Nunca el token en el navegador
La sesión vive solo en cookies httpOnly (`core/auth/session.ts`). Para la sala en vivo, el servidor pide una **credencial de canal** y solo esa llega al navegador (FR-020 de [015](/docs/modulos/subastas/015-subastas)).
:::

## Tabla actor por capacidad

| Capacidad | Visitante | Usuario registrado | Perfil incompleto | Sancionado |
|---|:---:|:---:|:---:|:---:|
| Ver listados y detalles de subastas | Sí | Sí | Sí | Sí |
| Ver el importe de la garantía y la comisión | Sí | Sí | Sí | Sí |
| Pre-oferta en subasta online | No (va al login) | Sí | Bloqueado por el modal | No (tarjeta suspendida) |
| Entrar a la sala en vivo `/en-vivo/[uid]` | No (va al login) | Sí, con saldo | Bloqueado por el modal | No (vuelve al detalle) |
| Oferta a sobre cerrado | No (tarjeta de invitado) | Sí | Bloqueado por el modal | No (tarjeta suspendida) |
| Entrar a la sala múltiple `/sala-subasta-multiple/[slug]` | No (va al login) | Sí, tras aceptar términos | Bloqueado por el modal | Según la API |
| Favoritos (corazón) | No | Sí. En sobre cerrado, los invitados no ven el corazón. | Sí | Sí |
| Agendar visita | No | Sí | Sí | Según la API |
| Ver "Mis subastas" y favoritos (`/admin/mis-subastas`, `/admin/favoritos`) | No (va al login) | Sí | Sí | Sí |
| Ver estado de cuenta, facturación y perfil | No (va al login) | Sí | Sí | Sí |
| Recargar saldo (`/admin/recargar-saldo`) | No (va al login) | Sí | Sí | Según la API |
| Recuperar saldo (`/admin/recuperar-saldo`) | No (va al login) | Sí | Sí | Según la API |
| Solicitar venta ("Quiero vender") | Sí | Sí | Sí | Sí |
| Registrarse (`/registrarse`) | Sí | Sí | Sí | Sí |
| Iniciar sesión (`/auth/login`) | Sí | No (va a `/`) | No (va a `/`) | No (va a `/`) |
| Abrir el sobre cerrado con token | Sí, con el enlace y el PIN de la persona autorizada | Sí, con el enlace | Sí | Sí |

:::note Qué no verifica el front end
La tabla refleja lo que comprueba la interfaz. Si la API rechaza una operación para un usuario sancionado (por ejemplo, una recarga), la respuesta se muestra como error. No existe en el código una lista de operaciones bloqueadas por sanción, así que las celdas "Según la API" dependen del backend.
:::

## Pasos siguientes

- [Ciclo de vida de una subasta](/docs/negocio/ciclo-de-vida-de-una-subasta): qué estado ve cada actor en cada momento.
- [Tipos de subasta](/docs/negocio/tipos-de-subasta): reglas de puja de cada modalidad.
- [Autenticación, sesión y cabecera de usuario](/docs/modulos/cuentas-y-acceso/014-auth-login): flujo completo de login y expiración.
- [Glosario](/docs/negocio/glosario): definiciones de sesión, sanción, perfil requerido y otros términos.
