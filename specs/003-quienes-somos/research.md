# Research: Página "Quiénes somos"

**Feature**: `003-quienes-somos` | **Fecha**: 2026-09-23

Cada decisión cita la evidencia verificada en el código actual del repo o
en el Angular de origen.

## R1. Ubicación de la ruta

- **Decisión**: `app/(public)/quienes-somos/page.tsx` (+ `loading.tsx`).
- **Rationale**: el Principio IX nombra `app/(public)/**` para rutas
  públicas. El grupo `(public)` no cambia la URL y el layout raíz
  (`app/layout.tsx`, header/footer de `002`) sigue aplicando.
- **Alternativas**: `app/quienes-somos/` (como la home en `app/page.tsx`).
  Se descarta para empezar a respetar la convención de la constitución.
  La home no se mueve en esta feature.

## R2. Obtención de datos y bypass de producción

- **Decisión**: `features/about/client.ts#fetchAboutContent()` usa
  `httpClient.get("/about-us/1/")` desde un Server Component, con
  `next: { revalidate: 3600, tags: ["about-content"] }`. La base es
  `NEXT_PUBLIC_API_URL` (absoluta, `https://api.pasalaposta.com/api`).
- **Rationale**: la llamada de servidor a servidor no está sujeta a CORS
  (Clarificación 2). El contenido es semi-estático y cambia desde el panel
  admin, así que una hora de revalidación basta. Es el mismo patrón que
  `features/home/client.ts` (`next.revalidate` + tags).
- **Alternativas**: `"use cache"`. El Principio VI lo permite para
  páginas "about", pero requiere habilitar `cacheComponents` en
  `next.config.ts`, lo que afecta a todo el proyecto. Se descarta en esta
  feature. `/api-proxy` como base del servidor rompería el fetch, porque en
  el servidor el fetch necesita URL absoluta.

## R3. Reintento sin CORS

- **Decisión**: el estado de error se renderiza en el servidor e incluye un
  Client Component mínimo (`AboutRetryButton`). Ese botón ejecuta, dentro de
  `startTransition`, la Server Action `retryAboutContent()` de
  `features/about/actions.ts`, que llama `updateTag("about-content")`. Al
  terminar, el botón llama `router.refresh()`.
- **Rationale**:
  - **La página es estática.** `/quienes-somos` no usa APIs dinámicas, así
    que Next la prerenderiza (incluso en `pnpm build`) y la guarda en la
    Full Route Cache con la revalidación de 3600 s del fetch.
  - **`router.refresh()` solo no alcanza.** Si el render que quedó guardado
    es el de error, `router.refresh()` devuelve ese mismo payload hasta una
    hora.
  - **`updateTag` sí invalida.** Según
    `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/updateTag.md`,
    solo se puede llamar desde una Server Action y expira de inmediato la
    tag. El siguiente pedido espera datos nuevos en vez de servir el
    contenido guardado.
  - **Sin CORS.** Todo ocurre en el servidor, así que nunca hay una llamada
    directa del navegador a `api.pasalaposta.com` (FR-002, FR-009).
- **Alternativas**:
  - `router.refresh()` solo: no invalida la caché (ver arriba).
  - `revalidateTag(tag, "max")`: sirve el contenido viejo mientras
    revalida, así que el primer reintento seguiría mostrando el error.
  - TanStack Query en cliente contra `/api-proxy`: agrega hidratación y un
    segundo camino de datos para una página que se renderiza entera en el
    servidor.

## R4. Saneamiento del HTML del backend

- **Decisión**: agregar `sanitize-html` (+ `@types/sanitize-html`) y
  usarlo solo en el servidor, en `features/about/lib/sanitize-rich-text.ts`.
  - **Etiquetas permitidas**: `p`, `br`, `span`, `strong`, `b`, `em`, `i`,
    `u`, `ul`, `ol`, `li`, `blockquote`, `a`.
  - **Atributos**: solo `href` en `a`. Se eliminan `style`, `class` y
    `lang`.
  - **Esquemas**: `http`, `https` y `mailto`.
  - **Enlaces**: todo `a` recibe `rel="noopener noreferrer"`.
- **Rationale**: FR-008 y SC-006. Quitar `style` además reproduce lo que
  hace hoy el `DomSanitizer` de Angular: el `font-size: 24pt` del payload no
  se ve en producción. Al correr en un Server Component no suma peso al
  bundle del cliente, y como se ejecuta en Node, la dependencia CommonJS no
  presenta el riesgo de Turbopack del Principio VI.
- **Alternativas**:
  - `isomorphic-dompurify`: arrastra `jsdom` al servidor y es más pesado.
  - Allowlist casera con regex: frágil ante HTML malformado.
  - Renderizar el HTML sin sanear: viola SC-006.

## R5. Banner responsive (escritorio vs mobile)

- **Decisión (revisada al implementar)**: `<picture>` con
  `<source media="(min-width: 992px)">` para el banner de escritorio y un
  `<img>` mobile con `fetchPriority="high"` y `loading="eager"`. Las props
  salen de `getImageProps` de `next/image` (patrón "Art direction" de
  `node_modules/next/dist/docs/01-app/03-api-reference/02-components/image.md`).
  Si una URL falta, se usa la otra.
- **Por qué se cambió**: el plan original usaba dos `next/image` alternadas
  con CSS, pero un `<img>` oculto igual se descarga. En mobile se bajaba
  también el PNG de escritorio (844 KB). Lighthouse identifica el banner
  como el elemento LCP.
- **Rationale del corte**: en Angular `isDesktop` es `(min-width: 992px)`
  (`lg` en `responsive.service.ts`), no el `lg` de Tailwind (1024px).
- **Requisito derivado**: `plp-statics.s3.amazonaws.com` en
  `images.remotePatterns` de `next.config.ts`, porque en producción las
  imágenes del payload vienen de S3.

## R6. Banner de comunidad de WhatsApp

- **Decisión**: nuevo `shared/components/banner-cta.tsx`, un Server
  Component presentacional con `variant: "community"` y contenido fijo en
  `shared/components/banner-cta.constants.ts`. La imagen
  `whatsapp-group.png` se copia a `public/images/banner-cta/`.
- **Rationale**: en Angular `app-banner-cta` es un componente de `@core`
  que usan varias páginas estáticas. Según el Principio II, UI reutilizable
  sin lógica de dominio va en `shared/`. Crear `shared/` ahora evita que
  `about` exporte UI para las siguientes features.
- **Fuera de alcance**: migrar `features/home/components/register-cta.tsx`
  (variante `default`, con datos de la API) a este componente. Queda como
  deuda anotada.

## R7. Datos estructurados (JSON-LD)

- **Decisión**: `<script type="application/ld+json">` dentro de
  `page.tsx`, serializado con `JSON.stringify(...).replace(/</g, "\\u003c")`.
- **Rationale**: es lo que indica
  `node_modules/next/dist/docs/01-app/02-guides/json-ld.md` para Next 16.
  Al ir en la página y no en el layout, el script solo existe en
  `/quienes-somos` (FR-011), lo que reemplaza el `removeAllSchemas()` de
  Angular.

## R8. `SITE_URL` vacío

- **Hallazgo**: `.env.local` define `NEXT_PUBLIC_SITE_URL=` (vacío), y
  `core/site-config.ts` usa `??`. Resultado: `SITE_URL === ""`, la
  canónica sale vacía y las URLs de Open Graph y JSON-LD quedan relativas,
  hoy también en la home.
- **Decisión**: cambiar a `||` en `core/site-config.ts`, con un test. Es un
  cambio de una línea que FR-010 necesita para ser correcto.

## R9. `SectionState` compartido

- **Decisión**: mover `SectionState<T>` de `features/home/types.ts` a
  `core/section-state.ts`. `features/home/types.ts` lo re-exporta, así que
  la API pública de home no cambia.
- **Rationale**: es el contrato de estados del Principio IV, que pertenece
  a `core/` y no a una feature. Importarlo desde `@features/home` acoplaría
  `about` a `home`.
- **Alternativas**: duplicar el tipo en `about`. Se descarta porque tener
  dos definiciones del contrato constitucional tiende a divergir.

## R10. Breakpoints y medidas de paridad

- **Medidas del SCSS de Angular**:
  - **Sección**: padding de 32px arriba y 24px abajo.
  - **Tarjeta en ≥992px**: `rounded-[32px]`, `bg-neutral`, padding
    80px/82px, `gap-20` y `flex-row-reverse`.
  - **Mobile**: `gap-14`.
  - **Imagen**: en mobile `aspect-square`; en ≥992px `aspect-[0.8]` y
    `w-auto`, con `rounded-3xl`.
  - **Texto**: ancho máximo 55%.
  - **Filosofía**: padding de 32px en mobile y 56px en ≥992px.
- **A medir en vivo** contra `https://www.pasalaposta.com/quienes-somos`
  con `getBoundingClientRect()`: los tokens `headline-medium`,
  `display-medium`, `body-medium` y `body-large`, y los colores
  `--bg-neutral` y `--txt-secondary`. Es el mismo método usado en `002`.
