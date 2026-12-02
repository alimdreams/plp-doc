---
id: rendimiento-y-seo
title: Rendimiento y SEO
sidebar_position: 15
description: Server Components por defecto, tabla de ISR y revalidación por ruta y por lectura, estrategia de generateStaticParams, next/image y sus dominios remotos, metadatos y datos estructurados, sitemap y robots, y consideraciones de tamaño del bundle.
---

# Rendimiento y SEO

El sitio es público y depende del buscador y de la velocidad de carga. Las decisiones de rendimiento se toman en tres niveles: qué se renderiza en el servidor, cuánto tiempo se reutiliza cada respuesta (caché y revalidación) y cuánto JavaScript llega al navegador. El SEO sale de esas mismas decisiones: una página estática con metadatos completos y un sitemap actualizado.

## En este artículo

- Conceptos
- Cómo está implementado
- Hazlo / Evítalo
- Errores comunes
- Pasos siguientes

## Conceptos

| Concepto | Qué significa | Dónde se configura |
|---|---|---|
| Server Component | Componente que se renderiza en el servidor y no envía su código al navegador. Es el valor por defecto. | Cualquier archivo sin `"use client"` |
| Client Component | Componente hidratado en el navegador. Solo para estado, eventos o tiempo real. | `"use client"` al inicio del archivo |
| ISR | La página se genera la primera vez y se reutiliza hasta que caduca `revalidate`. | `export const revalidate` en la página |
| Revalidación de datos | Una lectura concreta reutiliza su respuesta durante un tiempo. | `next: { revalidate, tags }` en `fetch` |
| `generateStaticParams` | Decide qué rutas dinámicas se generan en el build. | Export en `page.tsx` |
| Dinámico | La página depende de la petición (cookies, `searchParams`) y no se reutiliza. | Lectura de `searchParams`, `cookies()` o `readSession()` |

## Cómo está implementado

### Server Components por defecto

El proyecto tiene unos 204 archivos con `"use client"`, sobre todo componentes de interfaz con estado, y 44 archivos con `import "server-only"` que nunca llegan al navegador. El resto son Server Components. La regla del proyecto es que una página sea Server Component y que solo los componentes que necesitan interacción se marquen como cliente (principio III de la constitución).

La página de detalle de subasta es el ejemplo: lee los datos en el servidor y pasa el resultado a un componente de presentación. La parte por usuario (favorito, puja) se carga en el cliente:

```tsx title="app/(public)/subastas/[uid]/page.tsx" {5}
export default async function AuctionPage({ params }: AuctionPageProps) {
  const { uid } = await params;
  if (!AUCTION_UID_PATTERN.test(uid)) notFound();

  const [detail, testimonials] = await Promise.all([readDetail(uid), fetchTestimonials()]);
  if (detail.kind === "not-found") notFound();

  return <AuctionDetailPage auction={detail.auction} testimonials={testimonials} />;
}
```

`readDetail` está envuelta en `cache` de React, así `generateMetadata` y la página comparten una sola lectura por render.

### ISR y revalidación por ruta

El proyecto usa dos niveles de revalidación. El primero es por página, con `export const revalidate`. El segundo es por lectura, con `next.revalidate` en `fetch`. Una página puede tener las dos.

**Revalidación por página:**

| Ruta | Valor | Archivo | Notas |
|---|---|---|---|
| `/subastas/[uid]` | 60 s | `app/(public)/subastas/[uid]/page.tsx` | `generateStaticParams` devuelve `[]` |
| `/subastas-sobre-cerrado/[uid]` | 60 s | `app/(public)/subastas-sobre-cerrado/[uid]/page.tsx` | Igual |
| `/subastas-multiples/[uid]` | 60 s | `app/(public)/subastas-multiples/[uid]/page.tsx` | Igual |
| `/sitemap.xml` | 3600 s | `app/sitemap.ts` | Se regenera cada hora |

**Revalidación por lectura** (valores de las constantes de cada feature):

| Dato | Valor | Dónde se define |
|---|---|---|
| Página de inicio (banners y listados) | 60 s | `HOME_REVALIDATE_SECONDS`, `features/home/client.ts` |
| Listados de subastas | 60 s | `LIST_REVALIDATE_SECONDS`, `features/auctions/constants.ts` |
| Detalle de subasta | 60 s | `DETAIL_REVALIDATE_SECONDS`, `features/auctions/constants.ts` |
| Comentarios de subasta | 3600 s | `COMMENTS_REVALIDATE_SECONDS`, `features/auctions/constants.ts` |
| Datos de empresa (términos) | 300 s | Constante local en `features/auctions/client.ts` |
| Contenido institucional (quiénes somos, contacto, cómo participar, registro, quiero vender, términos, apoyo social, libro de reclamaciones) | 3600 s | `REVALIDATE_SECONDS` o `*_REVALIDATE_SECONDS` de cada feature |
| Logos de socios del blog | 3600 s | `PARTNER_LOGOS_REVALIDATE_SECONDS`, `features/blog/constants.ts` |
| Catálogo de preferencias de subasta | 3600 s | `AUCTION_PREFERENCES_REVALIDATE`, `features/auction-preferences/constants.ts` |
| Sitemap de subastas | 3600 s | `SITEMAP_REVALIDATE_SECONDS`, `features/auctions/sitemap.ts` |

Las lecturas de subastas pasan por una función común que recibe el valor de revalidación y las etiquetas:

```ts title="features/auctions/client.ts" {2}
async function read(path: string, cache: { revalidate: number; tags: string[] }): Promise<ApiResponse> {
  return toResponse(await httpClient.get<unknown>(path, { next: cache }));
}
```

**Lo que no se revalida.** El saldo, la sesión y cualquier dato por usuario usan `cache: "no-store"`. Nunca se les pone `revalidate`, porque la respuesta de un usuario no puede servirse a otro. El detalle de la estrategia de etiquetas y de revalidación bajo demanda está en [Caché y revalidación](/docs/arquitectura/cache-revalidacion).

**Páginas dinámicas.** Una página que lee `searchParams` o `readSession()` no se puede generar de antemano. Los listados de `/subastas`, `/subastas-multiples`, `/subastas-sobre-cerrado` y las páginas de vehículos son dinámicos: su `page` se renderiza en cada petición, pero sus lecturas de API siguen cacheadas 60 segundos.

### `generateStaticParams`

La estrategia depende del tipo de ruta:

- **Detalles de subasta.** Devuelven `[]`. La primera visita genera la página y la reutiliza durante 60 segundos. No se genera nada en el build, porque el catálogo cambia todo el tiempo.

```ts title="app/(public)/subastas/[uid]/page.tsx" {3,6}
/** Every path is rendered on demand and then cached (ISR, research R1). */
export function generateStaticParams() {
  return [];
}

export const revalidate = 60;
```

- **Artículos del blog.** Se generan en el build a partir de la lista local de artículos. Un slug que no esté en la lista da 404, porque `dynamicParams` está en `false`.

```ts title="app/(public)/blog/[slug]/page.tsx" {3,6}
/** The 62 static articles are prerendered; any other slug is a 404 (research R2). */
export function generateStaticParams() {
  return getAllPostSlugs().map((slug) => ({ slug }));
}

export const dynamicParams = false;
```

- **Resto de rutas dinámicas** (`/quiero-vender/paso/[step]`, `/registrarse/gracias/[type]`, etc.). No exportan `generateStaticParams`, así que se generan la primera vez que se visitan.

### `next/image`

Las imágenes de contenido se sirven desde cuatro orígenes remotos, declarados en `next.config.ts`:

```ts title="next.config.ts" {13-14}
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.pasalaposta.com",
      },
      {
        protocol: "https",
        hostname: "pasalaposta.com",
      },
      // ...
      {
        protocol: "https",
        hostname: "cdn.pasalaposta.com",
      },
      // ...
      {
        protocol: "https",
        hostname: "plp-statics.s3.amazonaws.com",
      },
    ],
  },
```

Un host nuevo sin `remotePatterns` provoca un error en tiempo de ejecución al usar `next/image`. Hay unos 53 archivos que importan `next/image`. Varios componentes de banner y tarjeta usan `unoptimized`, que sirve la URL original sin pasar por el optimizador (`shared/components/page-banner.tsx`), porque las imágenes del CMS ya están dimensionadas. En ese caso el host no necesita estar en `remotePatterns`, pero tampoco se optimiza.

Las imágenes visibles al cargar la página usan `priority` (unas 22 apariciones en el código). Úsalo solo en la primera imagen de la pantalla.

### Metadatos y SEO

Cada página exporta `metadata` o `generateMetadata`. La raíz define el título y la verificación de Facebook. El detalle de subasta calcula los metadatos a partir de la lectura de la subasta y llama a `notFound()` si no existe:

```ts title="app/(public)/subastas/[uid]/page.tsx" {3,5}
export async function generateMetadata({ params }: AuctionPageProps): Promise<Metadata> {
  const { uid } = await params;
  if (!AUCTION_UID_PATTERN.test(uid)) notFound();
  const detail = await readDetail(uid);
  if (detail.kind === "not-found") notFound();

  return auctionDetailMetadata("auctions", detail.auction);
}
```

Unos 38 archivos definen `canonical` y 16 definen `openGraph`. Los datos estructurados (JSON-LD) se escriben con `serializeJsonLd`, que escapa `<` para no romper la etiqueta del script (ver [Seguridad](/docs/arquitectura/seguridad)).

**Sitemap y robots** son archivos de metadatos de Next. El sitemap lee las entradas de subastas en paralelo y se regenera cada hora:

```ts title="app/sitemap.ts" {2}
/** Regenerated hourly: the auctions entries change as auctions open and close (015). */
export const revalidate = 3600;
```

`robots.ts` permite el rastreo general, excluye `/admin` y apunta al sitemap:

```ts title="app/robots.ts" {6}
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: "/admin",
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
```

### Tamaño del bundle

Hay tres decisiones que mantienen el JavaScript inicial pequeño:

- **Motion en modo estricto.** `LazyMotion` con `domAnimation` carga solo las funciones necesarias. Ver [UI y estilos](/docs/arquitectura/ui-y-estilos).
- **Carga diferida del visor de galería.** El visor usa Swiper y un diálogo, así que se carga con `next/dynamic` sin SSR. El componente expone además `loadGalleryLightbox`, que permite precargar el fragmento al pasar el puntero:

```ts title="features/auctions/components/detail/gallery-lightbox-lazy.tsx" {2}
export const LazyGalleryLightbox = dynamic(() => loadGalleryLightbox().then((m) => m.GalleryLightbox), {
  ssr: false,
});
```

- **PDF en el cliente, solo cuando hace falta.** `pdfjs-dist` pesa mucho, así que el visor de términos lo importa con `await import("pdfjs-dist")` dentro de una función asíncrona y no al cargar el módulo.

Swiper solo se importa en dos componentes de cliente (`gallery-carousel.tsx` y `lot-carousel.tsx`). No lo importes en un layout.

## Hazlo / Evítalo

| Hazlo | Evítalo |
|---|---|
| Dejar la página como Server Component y marcar como cliente solo el componente interactivo. | Poner `"use client"` en una página completa para usar un solo botón. |
| Definir la constante de revalidación en la feature y reutilizarla. | Escribir `revalidate: 60` como número mágico en cada `fetch`. |
| Usar `cache: "no-store"` en datos por usuario. | Poner `revalidate` a datos de saldo, sesión o favoritos. |
| Añadir el dominio nuevo a `remotePatterns` antes de usar `next/image`. | Usar una URL externa en `<img>` sin optimizar, perdiendo el formato y el tamaño. |
| Usar `priority` solo en la imagen principal de la pantalla. | Poner `priority` en cada tarjeta de un listado. |
| Escribir `canonical` y `openGraph` en las páginas públicas. | Dejar que una página indexable use la URL con filtros como canónica. |
| Cargar con `dynamic` o `import()` los componentes pesados que no se ven al inicio. | Importar un visor o un editor en el layout raíz. |

## Errores comunes

- **Un usuario ve el saldo de otro.** Se añadió `revalidate` a una lectura por usuario y la respuesta quedó en caché del servidor. Usa `cache: "no-store"` en esa lectura.
- **Un artículo nuevo da 404.** `dynamicParams` está en `false` y la lista de artículos no incluye el slug. Hay que añadirlo a la fuente antes de publicar.
- **Una subasta recién creada tarda en aparecer.** La página tiene 60 s de revalidación. No es un fallo: espera o usa la revalidación bajo demanda ([Caché y revalidación](/docs/arquitectura/cache-revalidacion)).
- **`next/image` falla en producción con un host nuevo.** El dominio no está en `remotePatterns`. El error aparece solo cuando hay un `src` con ese host.
- **El LCP empeora tras añadir una carga pesada.** Un componente grande se importó en el layout. Muévelo con `dynamic` y `ssr: false`, como el visor de galería.
- **El sitemap no incluye una subasta nueva.** El sitemap se regenera cada 3600 s, así que una subasta puede tardar una hora en aparecer.

## Pasos siguientes

- [Caché y revalidación](/docs/arquitectura/cache-revalidacion): etiquetas, revalidación bajo demanda y qué no se cachea.
- [UI y estilos](/docs/arquitectura/ui-y-estilos): animaciones y puntos de corte.
- [Mapa de rutas](/docs/arquitectura/glosario-de-rutas): el tipo de renderizado de cada ruta.
- [Observabilidad y analítica](/docs/arquitectura/observabilidad-y-analitica): cómo medir el impacto de un cambio.
