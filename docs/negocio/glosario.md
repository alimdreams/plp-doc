---
id: glosario
title: Glosario
sidebar_position: 5
description: Términos de negocio y técnicos que aparecen en el código y la documentación de Pasa la Posta, en orden alfabético, con su definición y la ubicación donde se usan.
---

# Glosario

Términos del dominio de subastas y de la arquitectura del front end, en orden alfabético. Cada entrada indica dónde aparece en el código (ruta relativa a `plp-fend/`), para que puedas verificarla. Los términos de negocio se toman de la FAQ publicada y de las especificaciones; los técnicos, de la documentación de Next.js y del propio proyecto.

## En este artículo

- Audiencia y prerrequisitos
- A – C
- E – G
- I – L
- M – O
- P – R
- S – Z

:::info Audiencia y prerrequisitos
Para cualquier persona del equipo. Si un término no aparece aquí, búscalo con `codegraph_explore` o en las [especificaciones](/docs/speckit/que-es-speckit).
:::

## A – C

| Término | Definición | Dónde aparece |
|---|---|---|
| **Adjudicación** | Asignación del bien al mejor postor al terminar la subasta. Dispara el cobro de la comisión. | `features/auctions/constants.ts` (`feeSuffix`: "del precio adjudicado"); `features/live-auction/constants.ts` |
| **Alias (seudónimo)** | Nombre público con el que se ve al postor en la sala. Protege su identidad. | `features/live-auction/types.ts` (frame `new`); `features/auctions/types.ts` (`winnerAlias`) |
| **API REST** | Servicio externo del que depende el front end. Su URL base está en la variable `NEXT_PUBLIC_API_URL`. | `core/http-client.ts`; `features/auctions/sealed-writes.ts` |
| **App Router** | Sistema de rutas de Next.js basado en carpetas. Los grupos entre paréntesis no añaden segmento a la URL. | `app/`, `app/(public)/`, `app/(admin)/`, `app/(standalone)/` |
| **Área privada (`/admin`)** | Rutas del usuario registrado: perfil, saldo, favoritos, mis subastas. No es un panel de administración de PLP. | `app/(admin)/layout.tsx`; `proxy.ts` |
| **BFF (Backend for Frontend)** | Capa de Route Handlers dentro de Next.js que habla con la API en nombre del navegador y protege la sesión. | `app/api/` (intro: `docs/intro.md`) |
| **Canal (WebSocket)** | Conexión en tiempo real de una sala: `preoffer`, `live` o `multiple`. | `features/live-auction/realtime/live-channel.ts`; `app/api/auctions/online/[uid]/channel/route.ts` |
| **Cierre** | Momento a partir del cual no se admite oferta. En sobre cerrado, 60 segundos antes de la hora de cierre. | `features/auctions/lib/countdown.ts`; `features/multiple-auction-room/constants.ts` (`CLOSE_MS`) |
| **Client Component** | Componente que se ejecuta en el navegador. Se marca con `"use client"`. | `features/live-auction/store/live-store.ts` |
| **Código de usuario** | Código de 6 dígitos asignado por PLP para identificar al usuario en el banco y en las recargas (FAQ). | `features/faq/data.ts`; `core/auth/types.ts` (`SessionUser.code`) |
| **Colección curada** | Grupo de subastas con un criterio fijo: `seminuevos`, `siniestrados` o `today`. | `features/revalidation/types.ts` (`CollectionSlug`); `features/auctions/collection-mappers.ts` |
| **Comisión** | Monto que paga el comprador a PLP al adjudicarse la subasta. Se publica como porcentaje en cada subasta y no está incluida en el precio. | `features/auctions/types.ts` (`feeName`); `features/auctions/constants.ts` (`feeSuffix`) |
| **Credencial de canal** | Token de corta duración que autoriza la conexión WebSocket. Es distinto del token de sesión y es lo único que llega al navegador. | `app/api/auctions/online/[uid]/channel/route.ts` |
| **Cuenta regresiva** | Contador hasta el inicio de la subasta. A los 60 segundos cambia al estado `started`. | `features/auctions/types.ts` (`CountdownState`); `features/auctions/lib/countdown.ts` |
| **Cuenta sancionada** | Cuenta suspendida hasta una fecha. No puede pre-ofertar ni entrar a la sala en vivo. | `core/auth/types.ts` (`AccountStanding`); `features/auctions/lib/sealed-card-state.ts` |

## E – G

| Término | Definición | Dónde aparece |
|---|---|---|
| **Empresa (company)** | Vendedor de las subastas múltiples. Tiene su propia sala, identificada por su slug. | `features/auctions/types.ts` (`AuctionCompany`); `app/api/auctions/company/[id]/route.ts` |
| **En vivo** | Subasta o lote que se puja en tiempo real dentro de una sala. | `app/(standalone)/en-vivo/[uid]/page.tsx`; `features/live-auction/` |
| **Estado de cuenta** | Pantalla con el saldo y los movimientos del usuario. | `features/account-statement/` |
| **Favorito** | Marca (corazón) para guardar una subasta. Requiere sesión. | `features/favorites/types.ts`; `app/api/auctions/online/favorites/route.ts` |
| **Garantía** | Importe que valida la oferta. Si no se gana se libera; si se gana queda retenido hasta pagar la comisión y al vendedor (FAQ). | `features/auctions/types.ts` (`warrantyPrice`); `features/faq/data.ts` |
| **Gateway (pasarela de pago)** | Servicio externo que cobra la recarga en el checkout. Su configuración sale del servidor. | `features/recharge-balance/types.ts` (`GatewayView`); `features/recharge-balance/lib/gateway-config.ts` |

## I – L

| Término | Definición | Dónde aparece |
|---|---|---|
| **Incremento** | Diferencia que el servidor aplica al ofertar. El front end muestra el siguiente monto (`nextAmount`) y no lo calcula. | `features/auctions/types.ts` (`PreofferState.nextAmount`); `features/multiple-auction-room/types.ts` (`LotLive.nextAmount`) |
| **ISR (Incremental Static Regeneration)** | Páginas generadas bajo demanda y guardadas en caché con un tiempo de revalidación. En subastas, 60 segundos. | `app/(public)/subastas/[uid]/page.tsx` (`export const revalidate = 60`) |
| **Lote** | Bien individual dentro de una subasta múltiple, con su propio estado, precio y puja. | `features/multiple-auction-room/types.ts` (`RoomLot`) |

## M – O

| Término | Definición | Dónde aparece |
|---|---|---|
| **Mejor postor** | Postor con la oferta más alta. Los textos distinguen primer y segundo puesto. | `features/auctions/constants.ts` (textos de resultado) |
| **Mis subastas** | Lista de subastas en las que el usuario ha pujado. | `features/my-auctions/types.ts` |
| **Oferta** | Monto enviado en una sala. En la sala en vivo y la múltiple viaja como frame `bid.create`. | `features/live-auction/hooks/use-live-offer.ts`; `features/multiple-auction-room/hooks/use-offer.ts` |
| **Ofertas recibidas** | Resultado de la apertura del sobre cerrado: todas las ofertas del lote. | `features/sealed-envelope/constants.ts` (`RESULT_HEADING`) |

## P – R

| Término | Definición | Dónde aparece |
|---|---|---|
| **Perfil requerido** | Modal no cerrable que pide los datos que faltan en el perfil. | `features/profile-required/components/profile-required-modal.tsx` |
| **Postor** | Persona registrada que puja en una subasta. | `features/multiple-auction-room/constants.ts` (`firstBidder`: "1er postor") |
| **Precio base** | Precio con el que inicia la subasta. | `features/auctions/types.ts` (`basePrice`) |
| **Precio de reserva ("Precio Mínimo Superado")** | Precio mínimo al que el vendedor acepta vender. Es confidencial hasta la puja (FAQ). | `features/auctions/types.ts` (`considerReservationPrice`, `AuctionResult.hasReserve`) |
| **Pre-oferta** | Oferta previa a la sala de una subasta online individual. Requiere sesión, sin sanción y términos aceptados. | `features/auctions/realtime/preoffer-reducer.ts`; `features/auctions/hooks/use-preoffer-channel.ts` |
| **Preferencias de subasta** | Intereses del postor elegidos de un catálogo. El mínimo es 3, o el tamaño del catálogo si es menor. | `features/auction-preferences/constants.ts` (`MIN_PREFERENCES`) |
| **Proxy (`proxy.ts`)** | Archivo de Next.js que intercepta rutas antes de renderizarlas. Aquí valida la presencia de cookies. | `proxy.ts` |
| **Puja** | Sinónimo de oferta, en lenguaje de usuario. | `features/live-auction/hooks/use-live-offer.ts` |
| **Recarga de saldo** | Pago en línea para aumentar el saldo, con orden previa y checkout. | `features/recharge-balance/`; `features/recharge-balance/client.ts` (`createOrder`) |
| **Recuperación de saldo** | Solicitud de devolución del saldo a una cuenta bancaria del titular. | `features/recover-balance/constants.ts` |
| **Revalidación** | Invalidación de caché de páginas o etiquetas cuando cambia el contenido. Se dispara con `POST /api/revalidate` y un Bearer. | `features/revalidation/`; `app/api/revalidate/route.ts`; `features/revalidation/auth.ts` |
| **Route Handler** | Endpoint del servidor definido en `route.ts` dentro de `app/api/`. | `app/api/auctions/online/[uid]/channel/route.ts` |

## S – Z

| Término | Definición | Dónde aparece |
|---|---|---|
| **Sala** | Pantalla en vivo que reúne los lotes de una empresa. | `features/multiple-auction-room/`; `app/(standalone)/sala-subasta-multiple/[slug]/page.tsx` |
| **Saldo** | Dinero disponible del usuario para cubrir garantías. Llega en la sesión. | `core/auth/types.ts` (`SessionView.balance`); `features/recharge-balance/` |
| **Server Action** | Función marcada con `"use server"` que el cliente invoca para mutar datos. | `features/auctions/actions.ts`; `features/profile-required/actions.ts` |
| **Server-only** | Marca de módulo que impide importarlo desde el navegador. | `features/auctions/sealed-writes.ts`; `core/auth/session.ts` |
| **Sesión** | Estado de autenticación guardado en cookies httpOnly. | `core/auth/session.ts`; `core/auth/constants.ts` (`SESSION_COOKIE`) |
| **Sobre cerrado** | Modalidad en la que cada postor envía una oferta oculta que solo se revela al abrir el sobre. | `features/auctions/lib/sealed-offer-schema.ts`; `features/sealed-envelope/` |
| **Standing (estado de cuenta de subasta)** | Datos de sanción de la cuenta (`sanctioned`, `sanctionEnd`) y saldo disponible. | `core/auth/types.ts` (`AccountStanding`); `core/auth/api.ts` (`fetchAccountStanding`) |
| **Subasta del día** | Colección con las subastas que empiezan hoy (`today`). | `features/auctions/has-today-auctions.ts`; `app/(public)/subastas-del-dia/page.tsx` |
| **Subasta múltiple** | Modalidad con varios lotes de una empresa en un mismo horario (`AuctionKind` `multiple`). | `features/auctions/types.ts` |
| **Subasta online individual** | Modalidad con un solo bien, pre-oferta y sala en vivo (`AuctionKind` `auctions`). | `features/auctions/types.ts` |
| **Términos de la empresa** | Condiciones de la empresa que se aceptan antes de pujar o entrar a la sala. | `features/auctions/lib/terms-acceptance.ts`; `features/auctions/constants.ts` (`TERMS_COPY`) |
| **Token de sobre** | Credencial de la URL `/sobre-cerrado?token=…` de la persona autorizada a abrir el sobre. Máximo 512 caracteres. | `features/sealed-envelope/constants.ts` (`TOKEN_MAX_LENGTH`) |
| **Visita** | Recorrido presencial al bien antes de ofertar. Se agenda con la API y admite hasta 2 acompañantes. | `features/auction-visits/constants.ts` (`MAX_COMPANIONS`) |
| **Wizard "Quiero vender"** | Formulario de tres pasos para solicitar la venta de un bien. | `features/want-to-sell/constants.ts` (`TOTAL_STEPS`, `WIZARD_STEP_LABELS`) |
| **Zona horaria de Lima** | Todas las fechas de la API se interpretan como `America/Lima`, sin importar la zona del visitante. | `features/live-auction/lib/countdown.ts` (`parseLimaDateTime`) |
| **Zustand (store)** | Biblioteca de estado de cliente. La sala en vivo crea un store por montaje. | `features/live-auction/store/live-store.ts` |

## Términos de proceso del proyecto

| Término | Definición | Dónde aparece |
|---|---|---|
| **Angular (legado)** | La aplicación anterior de la que se porta el comportamiento. Las especificaciones citan su código como fuente. | `specs/015-subastas/spec.md` |
| **Constitución** | Reglas no negociables del proyecto (stack, arquitectura, pruebas). | `.specify/memory/constitution.md` |
| **Feature** | Carpeta `features/<nombre>/` de un módulo, con un punto de entrada `index.ts`. | `features/` |
| **SpecKit** | Método spec-driven con el que se diseñan los módulos. Sus artefactos viven en `specs/NNN-nombre/`. | `specs/` |

## Pasos siguientes

- [Qué es Pasa la Posta](/docs/negocio/que-es-pasa-la-posta): el contexto de estos términos.
- [Tipos de subasta](/docs/negocio/tipos-de-subasta): cómo se usan en cada modalidad.
- [Ciclo de vida de una subasta](/docs/negocio/ciclo-de-vida-de-una-subasta): los estados donde aparecen.
- [Actores y permisos](/docs/negocio/actores-y-permisos): sesión, cookies y acceso por perfil.
