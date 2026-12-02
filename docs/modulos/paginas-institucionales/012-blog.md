---
id: 012-blog
title: 012 · Blog
sidebar_label: 012 · Blog
description: Listado del blog con artículo destacado, filtro por categoría y carga incremental, y página de cada artículo con navegación y carrusel de últimas noticias.
---

# 012 · Blog

> **Estado:** Implementado · **Rutas:** `/blog` y `/blog/[slug]` · **Carpeta de código:** `features/blog`

## Resumen

El **blog** de Pasa La Posta reúne artículos sobre subastas, mantenimiento y tasación de vehículos, entre otros temas. Tiene dos páginas: el listado (`/blog`), con un artículo destacado, un filtro por categoría y una grilla de tarjetas que crece de a poco, y la página de cada artículo (`/blog/[slug]`), con portada, categoría, título, entradilla, cuerpo, enlaces al artículo anterior y siguiente, y un carrusel con las últimas noticias.

Es una migración de los módulos Angular `front/news` (listado y detalle) con paridad frente a producción (`https://www.pasalaposta.com/blog`). Los artículos no vienen del backend: son una lista fija de 62 artículos y 2 categorías ("Subastas" y "Video") que vive en `features/blog/data.ts`. Solo el logotipo de empresas viene de la API (`GET /home/1/`).

Las dos páginas terminan con el banner de comunidad de WhatsApp y con la franja "Empresas que confían en nosotros".

## Historias de usuario y requisitos clave

- **US1 (P1) — Recorrer el blog:** el visitante ve el título, la introducción, el artículo destacado, las categorías y las tarjetas, y puede cargar más. Desde 992px el destacado es una tarjeta ancha (imagen a la izquierda y texto a la derecha).
- **US2 (P1) — Leer un artículo:** el visitante ve la portada, la categoría, el título como `h1`, la entradilla y el cuerpo. Desde 768px ve los enlaces "Artículo anterior" y "Artículo siguiente". Después aparece el carrusel "Las últimas noticias de la semana".
- **US3 (P2) — Filtrar por categoría:** `/blog?categoria=subastas` muestra solo los artículos de esa categoría. `categoria=video` no tiene artículos y muestra "No hay resultados".
- **US4 (P3) — Encontrar el blog desde buscadores:** metadatos y datos estructurados propios de cada página, y el sitemap con `/blog` y todos los artículos.

Requisitos y reglas clave (condensados de `spec.md` y de su historial de cambios):

| Tema | Regla actual |
| --- | --- |
| Artículo destacado | Siempre es el artículo 1 de la lista, sin importar el filtro. También aparece como primera tarjeta. |
| Carga incremental | Se muestran 36 tarjetas al inicio y cada "Ver más contenido" agrega 12. Cambiar de categoría vuelve al inicio. |
| Orden | El de producción: del artículo 1 al 62, del más antiguo al más reciente. Las últimas noticias muestran las 6 más recientes, de la más nueva a la más antigua. |
| Artículos 59 a 62 | No tienen categoría ni fecha en producción. Se muestran sin insignia de categoría y no coinciden con ningún filtro. |
| Artículo sin cuerpo | El artículo 60 muestra solo portada, título y entradilla, seguidos de la navegación. |
| Dirección desconocida | `/blog/[slug]` no existe en la lista: responde con la página de no encontrado. |
| Logotipos | Si no se pueden cargar, la franja no se muestra. No hay mensaje de error. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Los artículos son datos fijos en `features/blog/data.ts`. | Producción no los obtiene de un backend. Un CMS queda fuera de alcance. | Research R1, `spec.md` (Clarifications) |
| El listado usa `useSearchParams` dentro de un `Suspense` con el catálogo sin filtro como respaldo. | El HTML inicial contiene el listado completo y el filtro se aplica en el navegador. | Comentario en `app/(public)/blog/page.tsx`, `features/blog/components/blog-catalog-from-url.tsx` |
| Carga incremental de 36 tarjetas y 12 por paso. | Cambio del owner (2026-11-27). Reemplaza los 9 por paso de la especificación original. | Historial de cambios de `spec.md`, `features/blog/constants.ts` |
| Los artículos se generan de forma estática con `generateStaticParams` y `dynamicParams = false`. | Las direcciones desconocidas responden con no encontrado, sin renderizar en tiempo de ejecución. | `app/(public)/blog/[slug]/page.tsx` |
| Los logotipos se obtienen en el servidor con revalidación de 3600 segundos y la etiqueta `blog-partner-logos`. | Es el único dato de API de la página y es decorativo. | `features/blog/client.ts`, `features/blog/constants.ts` |
| La tarjeta completa es un enlace (`stretched`) y solo hay un enlace por tarjeta. | Un único punto de tabulación por tarjeta. | Historial de cambios de `spec.md` (2026-11-27) |
| Los datos estructurados de cada artículo son `BlogPosting` con `isPartOf` y editor. | Dato nuevo, no existía en Angular para cada artículo. | `features/blog/json-ld.ts` |
| Sin `loading.tsx`. | Lección de 007: el listado se prerenderiza completo. | Comentario en `app/(public)/blog/page.tsx` |

## Arquitectura del módulo

Rutas:

- `app/(public)/blog/page.tsx`: listado. Define metadatos, JSON-LD `Blog`, la introducción, el destacado, el catálogo con filtro, la franja de logotipos y el banner de comunidad.
- `app/(public)/blog/[slug]/page.tsx`: artículo. Define `generateStaticParams`, `dynamicParams = false`, `generateMetadata` y el JSON-LD `BlogPosting`. Llama a `notFound()` si el slug no existe.
- `app/(public)/blog/__tests__/` y `app/(public)/blog/[slug]/__tests__/`: pruebas de las páginas y de los metadatos.

Feature `features/blog`:

- `index.ts`: API pública (datos, componentes, JSON-LD y sitemap).
- `data.ts`: `BLOG_CATEGORIES` y `BLOG_POSTS` (62 artículos).
- `types.ts`: `BlogCategory`, `BlogPost`, `BlogPostBlock`, `BlogPostSummary`, `CatalogPost`, `PostNeighbors` y `PartnerLogo`.
- `constants.ts`: rutas, parámetros, cantidades (`BLOG_INITIAL_COUNT` 36, `BLOG_PAGE_SIZE` 12, `LATEST_POSTS_COUNT` 6), textos fijos y etiquetas de caché.
- `lib/posts.ts`: `getCategory`, `filterPostsByCategory`, `getPostBySlug`, `getFeaturedPost`, `getPostNeighbors`, `getLatestPosts`, `getCatalogPosts` y `getAllPostSlugs`.
- `lib/reading-time.ts`: tiempo de lectura (200 palabras por minuto, mínimo 1).
- `lib/marquee.ts`: lógica de la franja de logotipos.
- `client.ts`: `fetchPartnerLogos`, que lee `companies.logos` de `GET /home/1/`.
- `json-ld.ts`: `buildBlogJsonLd` y `buildBlogPostingJsonLd`.
- `sitemap.ts`: `getBlogSitemapEntries`.
- `features/blog/components/blog-catalog-from-url.tsx`: lee `categoria` de la URL y pasa la categoría al catálogo.
- `features/blog/components/blog-catalog.tsx`: Client Component con la grilla y el botón "Ver más contenido".
- `features/blog/components/category-filter.tsx`: pestañas de categoría (enlaces con `?categoria=`).
- `features/blog/components/featured-post.tsx`: artículo destacado (ancho desde 992px).
- `features/blog/components/post-card.tsx`, `features/blog/components/read-more-link.tsx`, `features/blog/components/category-badge.tsx` y `features/blog/components/post-date.tsx`: tarjeta y sus piezas.
- `features/blog/components/blog-intro.tsx`: título "Blog" y la introducción.
- `features/blog/components/post-header.tsx`, `features/blog/components/post-body.tsx` y `features/blog/components/post-navigation.tsx`: partes del artículo.
- `features/blog/components/latest-posts.tsx` y `features/blog/components/latest-posts-carousel.tsx`: carrusel de últimas noticias.
- `features/blog/components/partner-logos.tsx`: franja "Empresas que confían en nosotros".
- `features/blog/components/icons.tsx`: íconos del módulo.

Piezas compartidas:

- `shared/components/banner-cta.tsx`: banner de comunidad.
- `shared/components/revalidate-on-visible.tsx`: revalidación al volver a la pestaña.
- `shared/components/page-container.tsx`: contenedor de página.
- `shared/components/rich-text.tsx`: render del HTML del cuerpo, si aplica.
- `core/json-ld.ts`: `serializeJsonLd`.
- `core/http-client.ts`: cliente HTTP del servidor.

```mermaid
flowchart LR
  N["Navegador"] -->|GET /blog| LP["app/(public)/blog/page.tsx"]
  LP --> DA["features/blog/data.ts"]
  LP --> PO["features/blog/lib/posts.ts"]
  LP --> CF["features/blog/client.ts"]
  CF --> HC["core/http-client.ts"]
  HC --> AH["API home"]
  LP --> CU["features/blog/components/blog-catalog-from-url.tsx"]
  CU --> BC["features/blog/components/blog-catalog.tsx cliente"]
  BC --> PC["features/blog/components/post-card.tsx"]
  LP --> PL["features/blog/components/partner-logos.tsx"]
  N -->|GET /blog/slug| AP["app/(public)/blog/[slug]/page.tsx"]
  AP --> PO
  AP --> PH["features/blog/components/post-header.tsx"]
  AP --> PB["features/blog/components/post-body.tsx"]
  AP --> PN["features/blog/components/post-navigation.tsx"]
  AP --> LA["features/blog/components/latest-posts.tsx"]
  LA --> LC["features/blog/components/latest-posts-carousel.tsx cliente"]
```

## Flujos principales

### Carga del listado

```mermaid
sequenceDiagram
  participant B as Navegador
  participant L as blog page.tsx
  participant P as posts.ts
  participant C as client.ts
  participant API as API home
  B->>L: GET /blog
  L->>C: fetchPartnerLogos
  C->>API: GET /home/1/
  API-->>C: companies.logos
  L->>P: getCatalogPosts y getFeaturedPost
  P-->>L: 62 tarjetas y el destacado
  L-->>B: HTML con destacado, 36 tarjetas y franja si hay logos
```

### Filtro por categoría y "Ver más contenido"

El catálogo se renderiza en el servidor sin filtro. Al cargar, el navegador aplica `categoria` de la URL y el contador de páginas vuelve a uno.

```mermaid
sequenceDiagram
  participant U as Visitante
  participant F as CategoryFilter
  participant U2 as URL
  participant C as BlogCatalog
  U->>F: pulsa Subastas
  F->>U2: /blog?categoria=subastas
  U2->>C: useSearchParams devuelve subastas
  C->>C: filtra por categorySlugs y muestra 36
  U->>C: pulsa Ver mas contenido
  C->>C: agrega 12 tarjetas
  U->>F: pulsa Video
  F->>U2: /blog?categoria=video
  C-->>U: No hay resultados, sin boton
```

### Lectura de un artículo

```mermaid
sequenceDiagram
  participant B as Navegador
  participant A as [slug] page.tsx
  participant P as posts.ts
  B->>A: GET /blog/slug
  A->>P: getPostBySlug
  alt el slug existe
    P-->>A: BlogPost
    A->>P: getPostNeighbors y getLatestPosts
    A-->>B: portada, titulo, entradilla, cuerpo y navegacion
  else el slug no existe
    A-->>B: pagina no encontrada con estado 404
  end
```

## Modelo de datos y contratos

Modelo de artículo (`BlogPost`): `slug`, `title`, `image` (ruta bajo `/images/blog/`), `publishedAt` (`yyyy-MM-dd` o `null`), `excerpt` (entradilla en texto plano), `categorySlugs` y `blocks`.

Bloques del cuerpo (`BlogPostBlock`): `text` (HTML), `title` y `divider`. Son los únicos tipos que usa producción. Las imágenes y los videos del cuerpo existen en la plantilla Angular, pero ningún artículo los usa.

Categorías (`BlogCategory`): `subastas` ("Subastas") y `video` ("Video"). El valor de `slug` es el de `?categoria=`.

Endpoint consumido (`contracts/home-companies-api.md`): `GET {NEXT_PUBLIC_API_URL}/home/1/`, desde el servidor. Se usa `companies.logos`, con elementos que contienen `src`. Si la forma no es la esperada o no hay logotipos, el estado es `error` o `empty` y la franja no se muestra.

Metadatos:

| Página | `<title>` | Canónica | Datos estructurados |
| --- | --- | --- | --- |
| `/blog` | Blog \| Pasalaposta | `${SITE_URL}/blog` | `Blog` "Blog de Pasa la Posta" con editor |
| `/blog/[slug]` | El título del artículo | `${SITE_URL}/blog/[slug]` | `BlogPosting` con título, entradilla, imagen, fecha si existe, `isPartOf` y editor |

La descripción de `/blog` es la de producción: "Pasa La Posta, nació el 13 de Junio del 2015 y es la primera plataforma de subastas online en el Perú que ofrece oportunidades para adquirir a precio de oportunidad." La del artículo es su entradilla.

Sitemap: `features/blog/sitemap.ts` incluye `/blog` y los 62 artículos.

## Estados

El catálogo cambia de estado según la categoría. El tiempo de lectura se calcula a partir de los bloques del artículo.

```mermaid
stateDiagram-v2
  [*] --> Inicial
  Inicial --> Filtrado: elige una categoria
  Filtrado --> Filtrado: elige otra categoria
  Filtrado --> Inicial: quita el filtro
  Inicial --> MasTarjetas: pulsa Ver mas contenido
  MasTarjetas --> MasTarjetas: pulsa Ver mas contenido
  MasTarjetas --> Inicial: cambia la categoria
  Filtrado --> SinResultados: categoria sin articulos
```

Estados de la franja de logotipos (`SectionState`): `success` la muestra; `error` y `empty` la ocultan, sin mensaje ni reintento.

## Pruebas

- `features/blog/__tests__/`: pruebas de los datos, las rutas de los artículos, el catálogo, el filtro por categoría, la tarjeta, el destacado, el encabezado y el cuerpo del artículo, la navegación, las últimas noticias, la franja de logotipos, el JSON-LD, el sitemap, el tiempo de lectura y el marquee.
- `app/(public)/blog/__tests__/`: `page.test.tsx` y `metadata.test.ts`.
- `app/(public)/blog/[slug]/__tests__/`: `page.test.tsx` y `metadata.test.ts`.
- `e2e/blog.spec.ts`: prueba de extremo a extremo de listado y artículo.

## Historial de cambios

Entradas del "Change log" de `spec.md`, todas de 2026-11-27 y del propietario:

- Las tarjetas del blog y la portada del artículo usan la barra superior azul de las tarjetas de subastas y empresas.
- La barra de acento animada compartida se posiciona de forma absoluta sobre el borde de la tarjeta, para que el hover no cambie su altura.
- El detalle del artículo adopta el estilo de tarjeta: migas de pan, portada redondeada con fecha y categoría, título en `h1`, tiempo de lectura, entradilla y cuerpo con más interlineado.
- La tarjeta completa es clicable mediante un único enlace extendido ("Leer más").
- Las separaciones de la grilla bajan a 16px.
- La categoría pasa a una pastilla en la esquina inferior derecha de la imagen.
- Las tarjetas tienen un borde más suave y una sombra difusa.
- Las tarjetas adoptan el estilo de las tarjetas de subastas.

Además, el cambio del 2026-11-27 sobre el listado fija 36 tarjetas iniciales y 12 por paso, y el ancho completo del contenedor. La descripción original de la especificación dice 9 por paso. Se toma como vigente lo del historial.

## Artefactos SpecKit

- [spec.md](/artefactos/012-blog/spec)
- [plan.md](/artefactos/012-blog/plan)
- [research.md](/artefactos/012-blog/research)
- [data-model.md](/artefactos/012-blog/data-model)
- [contracts/blog-pages.md](/artefactos/012-blog/contracts/blog-pages)
- [contracts/home-companies-api.md](/artefactos/012-blog/contracts/home-companies-api)
- [quickstart.md](/artefactos/012-blog/quickstart)
- [tasks.md](/artefactos/012-blog/tasks)
- [checklists/requirements.md](/artefactos/012-blog/checklists/requirements)
