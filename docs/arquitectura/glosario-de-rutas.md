---
id: mapa-de-rutas
title: Mapa de rutas
sidebar_position: 16
description: Tabla de todas las rutas de app/ (páginas, redirecciones, Route Handlers y acciones de servidor) con su archivo, si exigen sesión, cómo se renderizan y el módulo SpecKit al que pertenecen.
---

# Mapa de rutas

Esta página lista **cada ruta** de `app/` del front end: 23 páginas públicas, 15 standalone, 8 de administración y 31 Route Handlers. Las columnas indican el archivo, si la ruta exige sesión, cómo se renderiza y el módulo de SpecKit al que pertenece. Los grupos de rutas `(public)`, `(standalone)` y `(admin)` no aparecen en la URL.

## En este artículo

- Cómo leer la tabla
- Páginas públicas
- Páginas standalone
- Páginas de administración
- Route Handlers (API)
- Acciones de servidor fuera de app
- Pasos siguientes

## Cómo leer la tabla

| Columna | Significado |
|---|---|
| **URL** | Ruta pública. Los corchetes son parámetros dinámicos. |
| **Archivo** | Ruta del archivo desde la raíz de `plp-fend`. |
| **Tipo** | Página (`page.tsx`) o Route Handler (`route.ts`). |
| **Autenticación** | `Sí` si la ruta exige sesión, `Opcional` si usa la sesión cuando existe y `No` si es pública. |
| **Renderizado** | Cómo se genera la respuesta, deducido del código: `ISR` por `revalidate` (de la página o de una lectura), `Estático`, `Bajo demanda` (sin `generateStaticParams`) o `Dinámico` (lee `searchParams`, cookies o usa `force-dynamic`). |
| **Módulo SpecKit** | Carpeta de `specs/` a la que pertenece la ruta. |

> **Advertencia.** El renderizado se dedujo leyendo los exports y las lecturas de cada archivo. No se ha confirmado con la salida de `next build`, porque el proyecto no se compiló para esta página. Antes de tomar una decisión de caché, verifica la salida del build.

Las páginas que solo redirigen se marcan como **Redirige**. Los archivos `loading.tsx`, `error.tsx` y `not-found.tsx` no son rutas y se describen en [Manejo de errores](/docs/arquitectura/manejo-de-errores).

## Páginas públicas

Viven en `app/(public)/`, que añade la cabecera, el pie y el widget de WhatsApp.

| URL | Archivo | Tipo | Autenticación | Renderizado | Módulo SpecKit |
|---|---|---|---|---|---|
| `/` | `app/(public)/page.tsx` | Página | No | ISR por datos (60 s) | 001-pagina-inicio |
| `/apoyo-social` | `app/(public)/apoyo-social/page.tsx` | Página | No | ISR por datos (3600 s) | 007-apoyo-social |
| `/blog` | `app/(public)/blog/page.tsx` | Página | No | ISR por datos (logos, 3600 s) | 012-blog |
| `/blog/[slug]` | `app/(public)/blog/[slug]/page.tsx` | Página | No | Estático (SSG, `dynamicParams` false) | 012-blog |
| `/como-participar` | `app/(public)/como-participar/page.tsx` | Página | No | ISR por datos (3600 s) | 004-como-participar |
| `/contacto` | `app/(public)/contacto/page.tsx` | Página | No | ISR por datos (3600 s) | 006-contacto |
| `/libro-de-reclamaciones` | `app/(public)/libro-de-reclamaciones/page.tsx` | Página | No | ISR por datos (3600 s) | 011-libro-de-reclamaciones |
| `/politica-de-privacidad` | `app/(public)/politica-de-privacidad/page.tsx` | Página | No | Estático (contenido en código) | 009-politica-de-privacidad |
| `/preguntas-frecuentes` | `app/(public)/preguntas-frecuentes/page.tsx` | Página | No | Estático (contenido local) | 008-preguntas-frecuentes |
| `/quienes-somos` | `app/(public)/quienes-somos/page.tsx` | Página | No | ISR por datos (3600 s) | 003-quienes-somos |
| `/quiero-vender` | `app/(public)/quiero-vender/page.tsx` | Página | No | Redirige a `/quiero-vender/paso/1` | 005-quiero-vender |
| `/quiero-vender/paso/[step]` | `app/(public)/quiero-vender/paso/[step]/page.tsx` | Página | No (proxy: cookie de progreso) | Bajo demanda | 005-quiero-vender |
| `/registrarse` | `app/(public)/registrarse/page.tsx` | Página | No | ISR por datos (3600 s) | 013-registrarse |
| `/subastas` | `app/(public)/subastas/page.tsx` | Página | No | Dinámico (`searchParams`) | 015-subastas |
| `/subastas/[uid]` | `app/(public)/subastas/[uid]/page.tsx` | Página | No (datos por usuario en cliente) | ISR (60 s, bajo demanda) | 015-subastas |
| `/subastas-del-dia` | `app/(public)/subastas-del-dia/page.tsx` | Página | No | Dinámico (`searchParams`) | 020-subastas-del-dia |
| `/subastas-multiples` | `app/(public)/subastas-multiples/page.tsx` | Página | No | Dinámico (`searchParams`) | 017-subastas-multiples |
| `/subastas-multiples/[uid]` | `app/(public)/subastas-multiples/[uid]/page.tsx` | Página | No | ISR (60 s, bajo demanda) | 017-subastas-multiples |
| `/subastas-sobre-cerrado` | `app/(public)/subastas-sobre-cerrado/page.tsx` | Página | No | Dinámico (`searchParams`) | 016-subastas-cerradas |
| `/subastas-sobre-cerrado/[uid]` | `app/(public)/subastas-sobre-cerrado/[uid]/page.tsx` | Página | No | ISR (60 s, bajo demanda) | 016-subastas-cerradas |
| `/terminos-y-condiciones` | `app/(public)/terminos-y-condiciones/page.tsx` | Página | No | ISR por datos (3600 s) | 010-terminos-y-condiciones |
| `/vehiculos-seminuevos` | `app/(public)/vehiculos-seminuevos/page.tsx` | Página | No | Dinámico (`searchParams`) | 018-vehiculos-seminuevos |
| `/vehiculos-siniestrados` | `app/(public)/vehiculos-siniestrados/page.tsx` | Página | No | Dinámico (`searchParams`) | 019-vehiculos-siniestrados |

## Páginas standalone

Viven en `app/(standalone)/`. Se muestran sin la cabecera ni el pie del sitio.

| URL | Archivo | Tipo | Autenticación | Renderizado | Módulo SpecKit |
|---|---|---|---|---|---|
| `/admin/recargar-saldo/error/[id]` | `app/(standalone)/admin/recargar-saldo/error/[id]/page.tsx` | Página | Sí (proxy y `readSession`) | Dinámico | 023-admin-recargar-saldo |
| `/admin/recargar-saldo/gracias/[id]` | `app/(standalone)/admin/recargar-saldo/gracias/[id]/page.tsx` | Página | Sí (proxy y `readSession`) | Dinámico | 023-admin-recargar-saldo |
| `/auth/forgot-password` | `app/(standalone)/auth/forgot-password/page.tsx` | Página | No (solo invitados: proxy) | Estático | 014-auth-login |
| `/auth/forgot-password/gracias` | `app/(standalone)/auth/forgot-password/gracias/page.tsx` | Página | No | Estático | 014-auth-login |
| `/auth/login` | `app/(standalone)/auth/login/page.tsx` | Página | No (solo invitados: proxy) | Estático | 014-auth-login |
| `/auth/reset-password` | `app/(standalone)/auth/reset-password/page.tsx` | Página | No (solo invitados: proxy) | Dinámico (`searchParams`) | 014-auth-login |
| `/auth/reset-password/gracias` | `app/(standalone)/auth/reset-password/gracias/page.tsx` | Página | No | Estático | 014-auth-login |
| `/contacto/gracias` | `app/(standalone)/contacto/gracias/page.tsx` | Página | No | Estático | 006-contacto |
| `/en-vivo/[uid]` | `app/(standalone)/en-vivo/[uid]/page.tsx` | Página | Sí (`readSession`; redirige al login) | Dinámico | 030-subasta-en-vivo |
| `/libro-de-reclamaciones/gracias` | `app/(standalone)/libro-de-reclamaciones/gracias/page.tsx` | Página | No | Estático | 011-libro-de-reclamaciones |
| `/quiero-vender/gracias/[type]` | `app/(standalone)/quiero-vender/gracias/[type]/page.tsx` | Página | No | Bajo demanda | 005-quiero-vender |
| `/registrarse/gracias/[type]` | `app/(standalone)/registrarse/gracias/[type]/page.tsx` | Página | No | Bajo demanda | 013-registrarse |
| `/sala-subasta-multiple/[slug]` | `app/(standalone)/sala-subasta-multiple/[slug]/page.tsx` | Página | Sí (`readSession`; redirige al login) | Dinámico | 029-sala-subasta-multiple |
| `/sobre-cerrado` | `app/(standalone)/sobre-cerrado/page.tsx` | Página | No (token en la URL; sin token redirige a `/`) | Dinámico (`searchParams`) | 034-sobre-cerrado-apertura |
| `/sobre-cerrado/[...rest]` | `app/(standalone)/sobre-cerrado/[...rest]/page.tsx` | Página | No | Redirige a `/sobre-cerrado` conservando la query | 034-sobre-cerrado-apertura |

## Páginas de administración

Viven en `app/(admin)/admin/`. Todas están bajo la guarda `/admin/:path*` de `proxy.ts`, y cada página vuelve a comprobar la sesión con `readSession()`.

| URL | Archivo | Tipo | Autenticación | Renderizado | Módulo SpecKit |
|---|---|---|---|---|---|
| `/admin/estado-cuenta/listado` | `app/(admin)/admin/estado-cuenta/listado/page.tsx` | Página | Sí | Dinámico | 022-admin-estado-cuenta-listado |
| `/admin/favoritos` | `app/(admin)/admin/favoritos/page.tsx` | Página | Sí | Dinámico | 027-admin-favoritos |
| `/admin/historial-facturacion` | `app/(admin)/admin/historial-facturacion/page.tsx` | Página | Sí | Dinámico (`searchParams`) | 025-admin-historial-facturacion |
| `/admin/mis-subastas` | `app/(admin)/admin/mis-subastas/page.tsx` | Página | Sí | Dinámico | 026-admin-mis-subastas |
| `/admin/perfil` | `app/(admin)/admin/perfil/page.tsx` | Página | Sí | Dinámico | 021-admin-perfil |
| `/admin/recargar-saldo` | `app/(admin)/admin/recargar-saldo/page.tsx` | Página | Sí | Dinámico | 023-admin-recargar-saldo |
| `/admin/recargar-saldo/checkout` | `app/(admin)/admin/recargar-saldo/checkout/page.tsx` | Página | Sí | Dinámico (`searchParams`) | 023-admin-recargar-saldo |
| `/admin/recuperar-saldo` | `app/(admin)/admin/recuperar-saldo/page.tsx` | Página | Sí | Dinámico | 024-admin-recuperar-saldo |

Además, `next.config.ts` redirige `/admin/estado-cuenta` y sus hijos a `/admin/estado-cuenta/listado`, y `/admin/mis-subastas/*`, `/admin/favoritos/*` e `/admin/historial-facturacion/*` a su página principal. Esas redirecciones no crean archivos de ruta.

## Route Handlers (API)

Viven en `app/api/`. Son el BFF: el navegador llama a estas rutas y ellas llaman a la API REST con el token de la cookie. Las respuestas privadas llevan `Cache-Control: private, no-store`.

| URL | Archivo | Tipo | Autenticación | Renderizado | Módulo SpecKit |
|---|---|---|---|---|---|
| `/api/auction-preferences` | `app/api/auction-preferences/route.ts` | Route Handler | No | Dinámico (`force-dynamic`) | 046-preferencias-subasta |
| `/api/auctions/[slug]/list` | `app/api/auctions/[slug]/list/route.ts` | Route Handler | No | Dinámico (lee la URL; datos con caché de 60 s) | 015-subastas |
| `/api/auctions/collections/[slug]/favorites` | `app/api/auctions/collections/[slug]/favorites/route.ts` | Route Handler | Opcional (invitado: vacío) | Dinámico (`force-dynamic`) | 018-vehiculos-seminuevos |
| `/api/auctions/company/[id]` | `app/api/auctions/company/[id]/route.ts` | Route Handler | No | Dinámico (lee la URL; datos con caché de 300 s) | 028-multiple-terms-conditions |
| `/api/auctions/multiple-rooms/[slug]/allowed` | `app/api/auctions/multiple-rooms/[slug]/allowed/route.ts` | Route Handler | Sí | Dinámico (`force-dynamic`) | 029-sala-subasta-multiple |
| `/api/auctions/multiple-rooms/[slug]/channel` | `app/api/auctions/multiple-rooms/[slug]/channel/route.ts` | Route Handler | Sí | Dinámico (`force-dynamic`) | 029-sala-subasta-multiple |
| `/api/auctions/multiple-rooms/[slug]/online` | `app/api/auctions/multiple-rooms/[slug]/online/route.ts` | Route Handler | Sí | Dinámico (`force-dynamic`) | 029-sala-subasta-multiple |
| `/api/auctions/multiple-rooms/[slug]/room` | `app/api/auctions/multiple-rooms/[slug]/room/route.ts` | Route Handler | Sí | Dinámico (`force-dynamic`) | 029-sala-subasta-multiple |
| `/api/auctions/multiple/[uid]/lot` | `app/api/auctions/multiple/[uid]/lot/route.ts` | Route Handler | No | Dinámico (lectura sin caché) | 029-sala-subasta-multiple |
| `/api/auctions/multiple/[uid]/scheduled-visit` | `app/api/auctions/multiple/[uid]/scheduled-visit/route.ts` | Route Handler | Sí | Dinámico (`force-dynamic`) | 044-agendar-visitas |
| `/api/auctions/multiple/[uid]/viewer` | `app/api/auctions/multiple/[uid]/viewer/route.ts` | Route Handler | Sí | Dinámico (`force-dynamic`) | 017-subastas-multiples |
| `/api/auctions/multiple/[uid]/visit-availability` | `app/api/auctions/multiple/[uid]/visit-availability/route.ts` | Route Handler | Sí | Dinámico (`force-dynamic`) | 044-agendar-visitas |
| `/api/auctions/multiple/[uid]/visit` | `app/api/auctions/multiple/[uid]/visit/route.ts` | Route Handler | Opcional (usa la sesión si existe) | Dinámico (`force-dynamic`) | 017-subastas-multiples |
| `/api/auctions/multiple/favorites` | `app/api/auctions/multiple/favorites/route.ts` | Route Handler | Opcional (invitado: vacío) | Dinámico (`force-dynamic`) | 017-subastas-multiples |
| `/api/auctions/online/[uid]/allowed` | `app/api/auctions/online/[uid]/allowed/route.ts` | Route Handler | Sí | Dinámico (`force-dynamic`) | 030-subasta-en-vivo |
| `/api/auctions/online/[uid]/channel` | `app/api/auctions/online/[uid]/channel/route.ts` | Route Handler | Sí (403 sin sesión) | Dinámico (`force-dynamic`) | 015-subastas |
| `/api/auctions/online/[uid]/comment` | `app/api/auctions/online/[uid]/comment/route.ts` | Route Handler | Sí (401 sin sesión) | Dinámico (`force-dynamic`) | 030-subasta-en-vivo |
| `/api/auctions/online/[uid]/live-channel` | `app/api/auctions/online/[uid]/live-channel/route.ts` | Route Handler | Sí | Dinámico (`force-dynamic`) | 030-subasta-en-vivo |
| `/api/auctions/online/[uid]/live-status` | `app/api/auctions/online/[uid]/live-status/route.ts` | Route Handler | Sí (401 sin sesión) | Dinámico (`force-dynamic`) | 030-subasta-en-vivo |
| `/api/auctions/online/[uid]/scheduled-visit` | `app/api/auctions/online/[uid]/scheduled-visit/route.ts` | Route Handler | Sí | Dinámico (`force-dynamic`) | 044-agendar-visitas |
| `/api/auctions/online/[uid]/viewer` | `app/api/auctions/online/[uid]/viewer/route.ts` | Route Handler | Sí (invitado: vista de invitado) | Dinámico (`force-dynamic`) | 015-subastas |
| `/api/auctions/online/[uid]/visit-availability` | `app/api/auctions/online/[uid]/visit-availability/route.ts` | Route Handler | Sí | Dinámico (`force-dynamic`) | 044-agendar-visitas |
| `/api/auctions/online/[uid]/visit` | `app/api/auctions/online/[uid]/visit/route.ts` | Route Handler | Opcional (usa la sesión si existe) | Dinámico (`force-dynamic`) | 015-subastas |
| `/api/auctions/online/favorites` | `app/api/auctions/online/favorites/route.ts` | Route Handler | Opcional (invitado: vacío) | Dinámico (`force-dynamic`) | 015-subastas |
| `/api/auctions/sealed/[uid]/schedules` | `app/api/auctions/sealed/[uid]/schedules/route.ts` | Route Handler | Sí (401 sin sesión) | Dinámico (cookie) | 016-subastas-cerradas |
| `/api/auctions/sealed/[uid]/viewer` | `app/api/auctions/sealed/[uid]/viewer/route.ts` | Route Handler | Sí | Dinámico (`force-dynamic`) | 016-subastas-cerradas |
| `/api/auctions/sealed/[uid]/visit` | `app/api/auctions/sealed/[uid]/visit/route.ts` | Route Handler | Opcional (usa la sesión si existe) | Dinámico (`force-dynamic`) | 016-subastas-cerradas |
| `/api/auth/expired` | `app/api/auth/expired/route.ts` | Route Handler | No (borra la cookie y redirige) | Dinámico (`force-dynamic`) | 021-admin-perfil |
| `/api/auth/session` | `app/api/auth/session/route.ts` | Route Handler | No (devuelve la vista sin token) | Dinámico (`force-dynamic`) | 014-auth-login |
| `/api/occupations` | `app/api/occupations/route.ts` | Route Handler | No | Dinámico (`force-dynamic`) | 013-registrarse |
| `/api/revalidate` | `app/api/revalidate/route.ts` | Route Handler | Bearer con `REVALIDATE_SECRET` (no es cookie) | Dinámico (`force-dynamic`) | 036-revalidacion-contenido |

En las filas con `Sí`, el Route Handler o la función que llama leen la cookie de sesión. Una respuesta sin sesión depende de cada ruta: `401` (cuando la ruta lo declara), `403` (el canal) o la vista de invitado. Para las rutas `Opcional` la sesión solo cambia la respuesta.

## Acciones de servidor fuera de app

Las Server Actions no tienen URL. Viven en `features/*/actions.ts` (y en `core/auth/actions.ts`), empiezan por `"use server"` y se llaman desde formularios o componentes de cliente. Hay 22 archivos:

| Archivo | Módulo SpecKit | Uso |
|---|---|---|
| `core/auth/actions.ts` | 014-auth-login | `logout`: cierre de sesión |
| `features/about/actions.ts` | 003-quienes-somos | Reintento e invalidación del contenido institucional |
| `features/account-statement/actions.ts` | 022-admin-estado-cuenta-listado | `loadMoreOperations`: más operaciones del estado de cuenta |
| `features/auction-visits/actions.ts` | 044-agendar-visitas | `scheduleVisit`: programar una visita |
| `features/auctions/actions.ts` | 015-subastas | Invalidación de listados, filtros y colecciones |
| `features/auth/actions.ts` | 014-auth-login | `login`, `requestPasswordReset`, `confirmPasswordReset` |
| `features/billing-history/actions.ts` | 025-admin-historial-facturacion | `loadMoreInvoices`: más facturas |
| `features/complaints-book/actions.ts` | 011-libro-de-reclamaciones | `submitComplaint` y reintento de opciones |
| `features/contact/actions.ts` | 006-contacto | `submitContact` y reintento del contenido |
| `features/favorites/actions.ts` | 027-admin-favoritos | Añadir y quitar favoritos |
| `features/home/actions.ts` | 001-pagina-inicio (carpeta `home`) | `activateAccount` |
| `features/layout/actions.ts` | 002-layout-compartido | `searchAuctionsAction`: búsqueda desde la cabecera |
| `features/participate/actions.ts` | 004-como-participar | `retryParticipateContent` |
| `features/profile-required/actions.ts` | 032-modal-perfil-requerido | `saveProfileRequired` |
| `features/profile/actions.ts` | 021-admin-perfil (preferencias: 046) | `updateProfile`, `updateAuctionPreferences`, `changePassword`, `listAvatars`, `selectAvatar` |
| `features/recharge-balance/actions.ts` | 023-admin-recargar-saldo | Recarga de saldo |
| `features/recover-balance/actions.ts` | 024-admin-recuperar-saldo | `requestBalanceRecovery` |
| `features/register/actions.ts` | 013-registrarse | Registro de usuario |
| `features/sealed-envelope/actions.ts` | 034-sobre-cerrado-apertura | `openSealedEnvelopes` |
| `features/social-support/actions.ts` | 007-apoyo-social | `retrySocialSupportContent` |
| `features/terms-conditions/actions.ts` | 010-terminos-y-condiciones | `retryTermsContent` |
| `features/want-to-sell/actions.ts` | 005-quiero-vender | `completeStep`, `submitWantToSell`, `retryWantToSellContent` |

## Pasos siguientes

- [Visión general](/docs/arquitectura/vision-general): cómo se organizan las carpetas que contienen estas rutas.
- [Flujo BFF](/docs/arquitectura/flujo-bff): el recorrido de una petición hasta la API.
- [Rendimiento y SEO](/docs/arquitectura/rendimiento-y-seo): los valores de revalidación en detalle.
- [Autenticación y sesión](/docs/arquitectura/autenticacion-sesion): qué rutas redirigen a quién.
