---
sidebar_position: 4
title: Caché y revalidación
description: Revalidación temporal (ISR), etiquetas de caché, invalidación tras mutaciones y revalidación bajo demanda con POST /api/revalidate.
---

# Caché y revalidación

El sitio combina tres mecanismos de caché de Next.js 16. Cada dato usa el que corresponde a su frescura:

1. **Revalidación temporal** (`next: { revalidate }` en las lecturas y `export const revalidate` en las páginas).
2. **Etiquetas** (`next: { tags }`), que permiten expirar un conjunto de datos de una vez.
3. **Revalidación bajo demanda** desde fuera de la aplicación, con `POST /api/revalidate` (spec 036).

La constitución prohíbe usar `"use cache"` para saldo, sesión o estado de una subasta en vivo (Principio VI). En el código actual no hay ningún uso de `"use cache"`.

## Revalidación temporal

| Dónde | Valor | Ejemplo real |
|---|---|---|
| Página de detalle de subasta en línea | `export const revalidate = 60` | `app/(public)/subastas/[uid]/page.tsx` |
| Página de detalle de subasta a sobre cerrado | `revalidate = 60` | `app/(public)/subastas-sobre-cerrado/[uid]/page.tsx` |
| Página de detalle de subasta múltiple | `revalidate = 60` | `app/(public)/subastas-multiples/[uid]/page.tsx` |
| Mapa del sitio | `revalidate = 3600` | `app/sitemap.ts` |
| Lecturas del cliente HTTP | `REVALIDATE_SECONDS` o la constante de cada módulo | `features/register/client.ts`, `features/home/client.ts` |

Las lecturas del detalle de empresa (`features/auctions/client.ts`) y las de la sala múltiple (`features/multiple-auction-room/server/room-reads.ts`) también usan `revalidate` con etiquetas propias.

## Etiquetas

Cada lectura cacheada declara sus etiquetas en `next.tags`. Las etiquetas son constantes exportadas por la feature:

| Tipo | Ejemplo | Definición |
|---|---|---|
| Contenido institucional | `REGISTER_CONTENT_TAG`, `ABOUT_CONTENT_TAG`, `TERMS_CONTENT_TAG` | `features/*/constants.ts` |
| Listados de subastas | `auctions:${slug}:list`, `auctions:${slug}:filters`, `auctions:collection:${slug}` | `features/auctions/constants.ts` |
| Detalle de subasta | `auction:${slug}:${uid}` (`auctionDetailTag`) | `features/auctions/constants.ts` |
| Empresa | `auctions:company:${id}` (`auctionCompanyTag`) | `features/auctions/constants.ts` |
| Sala múltiple | etiqueta por lote (`roomLotDetailTag(uid)`) | `features/multiple-auction-room/server/room-reads.ts` |

## Invalidación tras mutaciones

Cuando una Server Action cambia datos que otra lectura mostraría, llama a `updateTag` de `next/cache`. Por ejemplo, `features/about/actions.ts`, `features/contact/actions.ts` y `features/complaints-book/actions.ts` expiran su etiqueta de contenido, para que el siguiente render espere datos frescos en lugar de mostrar los antiguos. `features/auctions/actions.ts` expira las etiquetas de listado, filtros y colección del slug afectado.

## Revalidación bajo demanda (036)

`POST /api/revalidate` (`app/api/revalidate/route.ts`) permite que un sistema externo pida la invalidación de contenido. Las piezas están en `features/revalidation/`:

| Pieza | Función |
|---|---|
| `auth.ts` | Exige `Authorization: Bearer <secreto>`. Compara el valor con `timingSafeEqual` sobre resúmenes de ambos lados. |
| `config.ts` | Lee `REVALIDATE_SECRET` y `REVALIDATE_WARM_ORIGIN`. Si el secreto falta o es corto, el endpoint rechaza las peticiones. |
| `schema.ts` y `body.ts` | Validan el cuerpo JSON de la notificación. |
| `catalog.ts` | Mapa de contenidos (`about`, `terms`, `participate`, `contact`, `home-listings`…) a sus etiquetas y rutas. |
| `invalidator.ts` | Llama a `revalidateTag(tag, { expire: 0 })` y a `revalidatePath(path)`. |
| `warm.ts` | Pide de nuevo las páginas afectadas para precalentar la caché. Se registran los resultados por página. |
| `live-room-exclusion.test.ts` | Prueba la exclusión de las salas en vivo en la invalidación. |

La respuesta es `200` si todo funcionó, `207` si hubo éxito parcial y `500` si falló. Cada petición lleva un identificador de solicitud para seguir el registro.

```mermaid
flowchart LR
  S["Sistema externo"] -->|"POST con Bearer"| R["POST api revalidate"]
  R --> A{"Secreto válido"}
  A -->|no| X["401 o 403"]
  A -->|sí| C["catalog: contenido a etiquetas y rutas"]
  C --> I["invalidator: revalidateTag y revalidatePath"]
  I --> W["warm: precalienta las páginas"]
  W --> OK["200, 207 o 500 con requestId"]
```

Las variables `REVALIDATE_SECRET` y `REVALIDATE_WARM_ORIGIN` están documentadas en la tabla de variables de entorno de la constitución. El secreto es solo de servidor.

## Qué no se cachea

- Saldo, sesión y perfil: siempre `cache: "no-store"` (por ejemplo `fetchBalance` en `core/auth/api.ts`).
- Estado de subastas en vivo y canales: los Route Handlers de canal son dinámicos (véase [Tiempo real](/docs/arquitectura/tiempo-real)).

## Pruebas

- `pnpm test:e2e:revalidation` ejecuta `playwright.revalidation.config.ts` contra un build de producción (`e2e/revalidation/`).
- `features/revalidation/__tests__/` tiene pruebas de cada pieza (autorización, catálogo, invalidación, precalentado, exclusión de salas).

## Referencias

- Artefactos: [spec 036](/artefactos/036-revalidacion-contenido/spec), [plan 036](/artefactos/036-revalidacion-contenido/plan) y [contrato de la ruta](/artefactos/036-revalidacion-contenido/contracts/revalidate-api).
