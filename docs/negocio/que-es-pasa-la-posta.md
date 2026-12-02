---
id: que-es-pasa-la-posta
title: Qué es Pasa la Posta
sidebar_position: 1
description: Empresa, propuesta de valor, actores de la plataforma de subastas en línea, áreas del sitio y modelo económico visible en el código del front end.
---

# Qué es Pasa la Posta

**Pasa la Posta (PLP)** es una plataforma peruana de **subastas en línea** de vehículos y otros bienes. Empresas y personas ponen a la venta sus bienes; cualquier persona registrada puede participar como **postor** desde el navegador, con una cuenta, un saldo y, según el tipo de subasta, una garantía. Este front end es la aplicación web por la que los visitantes ven, siguen y pujan en esas subastas.

Esta página explica el negocio a nivel general. Las reglas de cada modalidad están en [Tipos de subasta](/docs/negocio/tipos-de-subasta), el recorrido de estados en [Ciclo de vida de una subasta](/docs/negocio/ciclo-de-vida-de-una-subasta) y el vocabulario en el [Glosario](/docs/negocio/glosario).

## En este artículo

- Audiencia y prerrequisitos
- Propuesta de valor
- Quién vende y quién compra
- Mapa de actores de la plataforma
- Áreas del sitio y rutas
- Modelo económico visible en el código
- Pasos siguientes

:::info Audiencia y prerrequisitos
Esta página es para un desarrollador front end que se incorpora al proyecto y no conoce el negocio. No necesitas conocimientos previos. Si todavía no has levantado la aplicación, empieza por [Requisitos e instalación](/docs/inicio/requisitos-e-instalacion).
:::

## Propuesta de valor

Según el contenido público del sitio, PLP ofrece:

- **Subastas online sin presencia física**: la puja se hace desde el navegador. Las visitas a los bienes se coordinan aparte ([FAQ](/docs/modulos/paginas-institucionales/008-preguntas-frecuentes)).
- **Varias modalidades**: subasta individual en vivo, subasta múltiple con varios lotes, subasta a sobre cerrado y colecciones curadas (seminuevos, siniestrados y subastas del día).
- **Transparencia del proceso**: cada subasta muestra su precio base, la comisión, la garantía, la fecha de inicio y el historial de ofertas en tiempo real.
- **Gestión de la cuenta**: perfil, estado de cuenta, recarga y recuperación de saldo, facturación, subastas en las que se ha pujado y favoritos.

## Quién vende y quién compra

| Rol | Quién es | Qué hace en la plataforma | Dónde se ve en el código |
|---|---|---|---|
| **Vendedor** (empresa o persona) | Empresa que liquida activos o persona que vende un bien | Solicita vender desde un formulario de tres pasos. PLP publica el bien como subasta. | Wizard `features/want-to-sell/` (ruta `/quiero-vender`) |
| **Postor** (comprador) | Persona registrada que puja | Ve subastas, paga garantía con saldo, presenta ofertas y, si gana, paga la comisión al adjudicarse | `features/auctions/`, `features/live-auction/`, `features/multiple-auction-room/` |
| **Visitante** | Persona sin sesión | Navega listados, detalles e información institucional. No puede ofertar. | Rutas públicas en `app/(public)/` |

:::note Empresas vendedoras
En el código, una subasta pertenece a una **empresa** (`AuctionCompany`). Las subastas múltiples muestran el encabezado de la empresa y tienen su propia sala por empresa (`/sala-subasta-multiple/{slug}`). Los términos y condiciones de la empresa se aceptan al entrar a esa sala ([028](/docs/modulos/subastas/028-multiple-terms-conditions)).
:::

## Mapa de actores de la plataforma

El front end no contiene la lógica de negocio: consume una **API REST propia** (`NEXT_PUBLIC_API_URL`) y canales **WebSocket** para las salas en vivo (`NEXT_PUBLIC_SOCKET_URL`). La API y su back office están fuera de este repositorio.

```mermaid
flowchart LR
  V["Visitante sin sesión"]
  P["Postor registrado"]
  E["Empresa o persona vendedora"]
  FE["Front end Next.js (plp-fend)"]
  BFF["Route Handlers en app/api (BFF)"]
  API["API REST de subastas (NEXT_PUBLIC_API_URL)"]
  WS["Canales WebSocket (NEXT_PUBLIC_SOCKET_URL)"]
  PG["Pasarela de pago"]

  V -->|navega| FE
  P -->|navega, puja| FE
  E -->|solicitud de venta| FE
  FE -->|lecturas y escrituras| BFF
  BFF -->|REST con token de sesión| API
  FE -->|sala en vivo| WS
  FE -->|checkout de recarga| PG
  API -->|saldo, estado de cuenta, ofertas| BFF
```

:::warning Qué significa "admin" en este repositorio
El prefijo `/admin` del código es el **área privada del usuario autenticado** (perfil, saldo, favoritos, mis subastas). No es un panel de administración de PLP. Las rutas están en `app/(admin)/admin/` y el control de acceso se describe en [Actores y permisos](/docs/negocio/actores-y-permisos).
:::

## Áreas del sitio y rutas

La tabla resume las áreas que un visitante puede abrir. Las rutas son las reales de `app/`; los módulos enlazan a la documentación de cada funcionalidad.

| Ruta | Para qué | Módulo |
|---|---|---|
| `/` | Inicio con subastas destacadas y accesos a cada modalidad | [001 Página de inicio](/docs/modulos/paginas-institucionales/001-pagina-inicio) |
| `/subastas` y `/subastas/[uid]` | Subastas online individuales: listado y detalle con pre-oferta | [015 Subastas online](/docs/modulos/subastas/015-subastas) |
| `/en-vivo/[uid]` | Sala en vivo de una subasta online individual | [030 Subasta en vivo](/docs/modulos/subastas/030-subasta-en-vivo) |
| `/subastas-sobre-cerrado` y `/subastas-sobre-cerrado/[uid]` | Subastas a sobre cerrado: una oferta oculta por postor | [016 Subastas a sobre cerrado](/docs/modulos/subastas/016-subastas-cerradas) |
| `/sobre-cerrado?token=…` | Apertura del sobre por la persona autorizada (correo, PIN y reCAPTCHA) | [034 Sobre cerrado](/docs/modulos/subastas/034-sobre-cerrado-apertura) |
| `/subastas-multiples` y `/subastas-multiples/[uid]` | Subastas múltiples: listado y detalle de la empresa | [017 Subastas múltiples](/docs/modulos/subastas/017-subastas-multiples) |
| `/sala-subasta-multiple/[slug]` | Sala en vivo de la subasta múltiple de una empresa | [029 Sala de subasta múltiple](/docs/modulos/subastas/029-sala-subasta-multiple) |
| `/vehiculos-seminuevos` | Colección curada de seminuevos | [018 Vehículos seminuevos](/docs/modulos/subastas/018-vehiculos-seminuevos) |
| `/vehiculos-siniestrados` | Colección curada de siniestrados | [019 Vehículos siniestrados](/docs/modulos/subastas/019-vehiculos-siniestrados) |
| `/subastas-del-dia` | Subastas del día | [020 Subastas del día](/docs/modulos/subastas/020-subastas-del-dia) |
| `/quiero-vender` | Wizard de tres pasos para solicitar una venta | [005 Quiero vender](/docs/modulos/paginas-institucionales/005-quiero-vender) |
| `/como-participar` | Guía pública para participar | [004 Cómo participar](/docs/modulos/paginas-institucionales/004-como-participar) |
| `/registrarse` | Registro de postores | [013 Registro de usuarios](/docs/modulos/cuentas-y-acceso/013-registrarse) |
| `/auth/login`, `/auth/forgot-password`, `/auth/reset-password` | Inicio de sesión y recuperación de contraseña | [014 Autenticación](/docs/modulos/cuentas-y-acceso/014-auth-login) |
| `/admin/perfil` | Datos personales y preferencias de subasta | [021 Mi perfil](/docs/modulos/administracion/021-admin-perfil), [046 Preferencias](/docs/modulos/cuentas-y-acceso/046-preferencias-subasta) |
| `/admin/estado-cuenta/listado` | Estado de cuenta: saldo y movimientos | [022 Mi estado de cuenta](/docs/modulos/administracion/022-admin-estado-cuenta-listado) |
| `/admin/recargar-saldo` y `/admin/recargar-saldo/checkout` | Recarga de saldo con pasarela | [023 Recargar saldo](/docs/modulos/administracion/023-admin-recargar-saldo) |
| `/admin/recuperar-saldo` | Solicitud de devolución del saldo | [024 Recuperar saldo](/docs/modulos/administracion/024-admin-recuperar-saldo) |
| `/admin/historial-facturacion` | Historial de facturación | [025 Historial de facturación](/docs/modulos/administracion/025-admin-historial-facturacion) |
| `/admin/mis-subastas` | Subastas en las que el usuario ha pujado | [026 Mis subastas](/docs/modulos/administracion/026-admin-mis-subastas) |
| `/admin/favoritos` | Subastas marcadas como favoritas | [027 Favoritos](/docs/modulos/administracion/027-admin-favoritos) |
| `/blog`, `/contacto`, `/apoyo-social`, `/preguntas-frecuentes`, `/quienes-somos` | Contenido institucional y de ayuda | Ver [Páginas institucionales](/docs/modulos) |

## Modelo económico visible en el código

El front end muestra los conceptos económicos de cada subasta. Los importes exactos vienen de la API; aquí solo se documenta qué concepto existe y dónde aparece.

El saldo llega en la vista de sesión que consume la cabecera y las salas:

```ts title="core/auth/types.ts"
export type SessionView =
  | { status: "guest" }
  | {
      status: "authenticated";
      user: SessionUser;
      balance: number | null;
      profileCompletion: ProfileCompletionView | null;
    };
```

| Concepto | Qué es (según la FAQ publicada) | Dónde aparece en el código |
|---|---|---|
| **Precio base** | Precio con el que inicia la subasta | `basePrice` en `features/auctions/types.ts` |
| **Comisión** | Monto que paga el comprador a PLP cuando se adjudica la subasta. Se calcula sobre el valor final y no está incluida en el precio. | `feeName` en `features/auctions/types.ts`; texto `feeSuffix` en `features/auctions/constants.ts` |
| **Garantía** | Importe que se paga para validar la oferta. Si no se gana, se libera; si se gana, queda retenida hasta pagar al vendedor y la comisión. | `warrantyPrice` en `features/auctions/types.ts` |
| **Saldo** | Dinero disponible del usuario para cubrir garantías. Se consulta antes de ofertar en vivo. | `balance` en `SessionView` de `core/auth/types.ts` |
| **Recarga** | Pago en línea a través de la pasarela, o depósito bancario informado a PLP | `features/recharge-balance/` |
| **Recuperación** | Solicitud de devolución del saldo a una cuenta bancaria a nombre del titular | `features/recover-balance/` |
| **Facturación** | Historial de comprobantes | `features/billing-history/` |

:::info Fuente de los datos económicos
Las reglas de comisión, garantía, IGV y devolución vienen del contenido publicado en `features/faq/data.ts` (por ejemplo: "Todos los importes de las subastas incluyen IGV" y "el plazo para devolución puede tardar un plazo máximo de 7 días calendarios"). El cálculo real lo hace la API; el front end no recalcula comisiones ni garantías.
:::

:::tip Precio base frente a precio actual
El **precio base** es el punto de partida. El **precio actual** (la oferta más alta) y el **siguiente monto** (`nextAmount`) los calcula el servidor y llegan por WebSocket. El front end nunca propone un incremento por su cuenta.
:::

## Pasos siguientes

- [Tipos de subasta](/docs/negocio/tipos-de-subasta): reglas de cada modalidad, con diagramas de una puja.
- [Ciclo de vida de una subasta](/docs/negocio/ciclo-de-vida-de-una-subasta): estados que modela la interfaz y recorrido del usuario.
- [Actores y permisos](/docs/negocio/actores-y-permisos): qué puede hacer cada perfil y cómo se protegen las rutas.
- [Glosario](/docs/negocio/glosario): términos de negocio y técnicos con su ubicación en el código.
- [Arquitectura: visión general](/docs/arquitectura/vision-general): cómo se organiza el código que implementa estas reglas.
