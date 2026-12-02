# Research: Página "Apoyo social"

**Feature**: `007-apoyo-social` | **Fecha**: 2026-09-24

Se reutilizan las decisiones ya probadas en `003-quienes-somos` y
`004-como-participar` (datos en servidor, revalidación de 1 h con tag,
reintento con `updateTag`, `<picture>` para el banner, limpiador de HTML,
embed de YouTube sin script global, Dialog de base-ui). Acá solo se
documenta lo nuevo o lo que cambia. Los valores medidos en producción están
en el relevamiento (`facts.md` del scratchpad, resumido en R12).

## R1. Ruta y nombres

- **Decisión**: `app/(public)/apoyo-social/page.tsx` y `loading.tsx`, con los
  exports `SocialSupportPage` y `SocialSupportLoading`. La feature va en
  `features/social-support/` (nombre del módulo Angular `social-support`).
- **Rationale**: la ruta va en español y los identificadores en inglés
  (Clarificación heredada). Los enlaces del layout (`features/layout/
  constants.ts` y `contact-shortcuts.tsx`) ya apuntan a `/apoyo-social`, así
  que no se tocan.

## R2. Datos, caché y reintento (igual que 003/004)

- **Decisión**:
  - `fetchSocialSupportContent()` llama `GET /social-support/1/` desde el
    servidor, con `revalidate: 3600` y la tag `social-support-content`.
  - El reintento es la Server Action `retrySocialSupportContent()`, que llama
    `updateTag("social-support-content")`; `RetryButton` (shared) hace
    después `router.refresh()`.
- **Rationale**: la ruta sale estática con ISR de 1 h; un render con error
  quedaría cacheado toda la ventana si no se expira la tag (003 R3).
  Referencia Next 16: `node_modules/next/dist/docs/01-app/03-api-reference/
  04-functions/updateTag.md` y `fetch.md`.
- **Alternativa descartada**: `revalidateTag` (no garantiza leer datos
  frescos en la misma request; 003 R3).

## R3. Mapeo, unión y orden de las iniciativas

- **Decisión**: el mapper de `features/social-support/client.ts`:
  1. Toma `slider1` y `slider2` (si no son arrays, `[]`) y los concatena en
     ese orden.
  2. Descarta los ítems sin `title` (texto vacío tras `trim`).
  3. Calcula `videoId = extractYoutubeId(video_url)`; `kind` es `"video"` si
     hay ID y `"article"` si no.
  4. `publishedAt = formatPublicationDate(published)` (`dd/MM/aaaa` o
     `null`).
  5. Ordena con `sortByPublishedDesc`: compara la clave `YYYY-MM-DD` como
     string (orden lexicográfico = cronológico), descendente; las fechas
     inválidas van al final; `Array.prototype.sort` es estable (ES2019), así
     que los empates conservan el orden de la concatenación.
- **Rationale**: reproduce `[...slider1, ...slider2].sort(...)` de Angular
  (verificado: las 24 tarjetas de producción salen en ese orden, con
  empates 2019-11-02 y 2019-07-18 resueltos "slider1 primero") sin
  `new Date()`, que en Angular da `NaN` con fechas inválidas y un orden
  indefinido.
- **Tipo por ID válido y no por "URL no vacía"**: Angular abre un reproductor
  vacío si la URL no es de YouTube. Con los datos actuales (18 URLs válidas y
  6 vacías) el resultado es idéntico.
- **Unidad**: `features/social-support/lib/sort-items.ts` (pura, testeable).

## R4. Promoción de piezas a `shared/` y `core/` (Principio II)

Esta es la segunda feature que necesita la tarjeta de `004`, la fecha de
publicación y el serializador de JSON-LD de `003`. El Principio II prohíbe
importar internos de otra feature, así que se promueven:

| Pieza | De | A | Cambio |
|---|---|---|---|
| `VideoCard` | `features/participate/components/video-card.tsx` | `shared/components/media-card.tsx` (`MediaCard`) | Props genéricas: `title`, `imageSrc`, `publishedAt`, `kind: "video" \| "article"`, `onSelect: () => void`. El ícono depende de `kind` (play de `004`; expandir, SVG de `app-social-support-card`). Medidas intactas. |
| `formatPublicationDate` | `features/participate/lib/` | `core/format-publication-date.ts` | Sin cambios. Utilidad sin UI. |
| `serializeJsonLd` | `features/about/json-ld.ts` | `core/json-ld.ts` | Sin cambios. `buildOrganizationJsonLd` queda en `about`. |

- `features/participate/components/video-carousel.tsx` pasa a renderizar
  `MediaCard` con `imageSrc={VIDEO_THUMBNAILS[index % 2]}`, `kind="video"` y
  `onSelect={() => setSelected(video)}`; se borra `video-card.tsx`. Su test se
  mueve a `shared/components/__tests__/media-card.test.tsx` (misma
  cobertura + caso `article`).
- `features/about/index.ts` deja de exportar `serializeJsonLd`;
  `app/(public)/quienes-somos/page.tsx` lo importa de `@core/json-ld`.
- **Regresión**: tests de `features/participate`, `features/about`, E2E
  `como-participar` y `quienes-somos`, y paridad rápida de ambas páginas
  (FR-015, SC-008).
- **Alternativa descartada**: duplicar la tarjeta en `social-support`. Son
  exactamente las mismas medidas (card 264px, `line-clamp-2`, fecha 12px,
  overlay 28x29) y divergirían en la próxima corrección de paridad.

## R5. Banner con lema (`PageBanner` + `heading`)

- **Hallazgo**: el único `h1` de producción es el lema superpuesto al banner
  (`.social-hero .caption`), oculto con `display:none` por debajo de 992px.
  Las reglas globales `.social-hero` de Angular también aplican a
  `sustainability` y `participate`, así que el lema es una capacidad del
  banner, no de esta página.
- **Decisión**: `shared/components/page-banner.tsx` gana una prop opcional
  `heading?: { primary: string | null; secondary: string | null }`:
  - Si viene, la `<section>` pasa a `relative` y renderiza un `<h1>` con dos
    `<span class="block">`: `absolute top-1/2 -translate-y-1/2`, 32px/40px,
    500, blanco, mayúsculas; `left-[46px]` en 992–1199px y `left-[22px]`
    desde 1200px (Angular: 70px desde el borde de la sección, que incluye el
    padding del contenedor de 24/48px).
  - Por debajo de 992px el `<h1>` lleva `sr-only` (mejora: producción no
    tiene `h1` accesible en mobile).
  - Si no hay ninguna imagen, `PageBanner` hoy devuelve `null`; con
    `heading` renderiza solo el `<h1 class="sr-only">` (Caso Límite).
  - Sin `heading`, el markup es idéntico al actual: `/quienes-somos` y
    `/como-participar` no cambian (test de no-regresión en
    `page-banner.test.tsx`).
- **Alternativa descartada**: un `SupportHero` propio que envuelva
  `PageBanner`. Duplicaría el `<picture>` o necesitaría un wrapper
  posicionado que cambia el DOM de las otras dos páginas.

## R6. Bloque "Apoyo social" (`SupportIntro`)

- **Decisión**: Server Component `features/social-support/components/
  support-intro.tsx`, migrado de `app-caption-with-text`:
  - `section` `py-8 min-[992px]:py-14`.
  - Contenedor `min-[992px]:flex min-[992px]:items-center
    min-[992px]:gap-20 min-[992px]:px-[50px] min-[1200px]:px-[114px]`.
  - Texto `min-[992px]:w-1/2` (Angular `width: 50%`, con `flex-shrink`
    por defecto: a 1440px mide 546.4px y la imagen 489.6px; se ajusta en la
    tarea de paridad).
  - `h2` (`post_title`): 28px/35.84px, `tracking-[-0.25px]`, `mb-2`; desde
    992px 32px/40px y `mb-[23px]`.
  - Texto con `RichText` (14px, 19.88 → 21px desde 992px, justificado,
    `text-text-secondary`), limpiado con `sanitizeRichText` (perfil base).
  - Imagen `next/image` `unoptimized`, `width={500} height={589}`,
    `rounded-3xl aspect-[1.18] object-cover`, `hidden min-[992px]:block`,
    `loading="lazy"` (el navegador no descarga imágenes lazy con
    `display:none`, así que mobile no la baja).
  - Sin foto, el texto ocupa el ancho; sin título, texto ni foto, devuelve
    `null`.
- **Rationale**: `AboutIntro` (003) tiene otro layout (tarjeta gris,
  `flex-row-reverse`), no es reutilizable. `app-caption-with-text` solo lo
  usa esta página entre las migradas; si `sustainability` lo necesita, se
  promueve entonces.

## R7. Limpiador de HTML: perfil "article" para las descripciones

- **Hallazgo**: las 24 descripciones usan `p` 53, `span` 38, `div` 25, `br`
  14, `img` 9 (emojis de `static.xx.fbcdn.net`, 16x16), `strong` 6, `a` 5 y
  `h4` 2. El limpiador de `core` descarta `div`, `h4` e `img`: el texto se
  conservaría, pero los bloques se pegarían y se perderían los emojis
  (DomSanitizer de Angular sí los conserva).
- **Decisión**: agregar `sanitizeArticleHtml(html)` en
  `core/sanitize-rich-text.ts`, que extiende las opciones base:
  - `allowedTags` base + `div`, `h2`, `h3`, `h4`, `h5`, `h6`, `img`;
  - `img`: solo `src`, `alt`, `width`, `height`; `allowedSchemesByTag.img:
    ["https"]`; `transformTags.img` agrega `loading="lazy"` y
    `decoding="async"`;
  - todo lo demás (sin `style`, `class`, `dir`, `tabindex`, `role`; links con
    `rel="noopener noreferrer"` y `target` solo `_blank`) igual que la base.
  - `sanitizeRichText` no cambia: `003`/`004` quedan idénticas.
- **Rationale**: un solo lugar para la seguridad del HTML (SC-006),
  sin ampliar la superficie de las otras páginas.
- **Alternativa descartada**: ampliar el perfil base (cambiaría el render
  de `003`/`004` si su CMS agrega `div`) o limpiar en la feature (dos
  limpiadores divergentes, rechazado en 004 R3).
- **Estilos**: `SupportItemDialog` aplica al contenedor de la descripción
  las reglas medidas: 14px/19.88px, `tracking-[0.5px]`,
  `text-text-secondary`; `[&_p]:text-justify`; `[&_img]:block`;
  `[&_h4]:font-bold` (14px, sin margen); `[&_a]:text-primary`.
  El color medido del link, `rgb(37,86,240)` (`--txt-secondary-brand` de
  Angular), es `#2556f0`, que ya existe como `--primary` en
  `app/globals.css`: no hace falta un token nuevo.

## R8. Grilla de iniciativas (`SupportItems`)

- **Decisión**:
  - `support-items.tsx` (Server Component): `section`
    `py-8 min-[992px]:py-14` con el `h2` fijo "Nuestra labor social en Pasa
    La Posta" (28px/35.84 → 32px/40 desde 992px, `tracking-[-0.25px]`,
    `mb-2`) y la bajada fija (14px, 19.88 → 21px, `text-text-secondary`), en
    un `header` con `mb-8`. Devuelve `null` si no hay ítems.
  - `support-items-grid.tsx` (`"use client"`): `ul` con
    `grid grid-cols-[repeat(auto-fill,minmax(310px,1fr))] gap-x-6 gap-y-8`,
    un `li` por ítem con `MediaCard`, y el estado del ítem seleccionado que
    controla `SupportItemDialog`.
  - La miniatura es `item.imageSrc ?? SUPPORT_CARD_FALLBACK_IMAGE`
    (`/images/social-support/card-fallback.png`, copia de `video-1.png`).
- **Rationale**: grilla CSS pura, sin Swiper (Clarifications). Solo la
  grilla es cliente porque necesita el estado del modal; los títulos igual
  llegan en el HTML inicial (SSR de Client Components).
- **Payload al cliente**: las 24 descripciones limpias (~35 KB) viajan en el
  RSC payload. Se acepta: es menos que una miniatura y evita un segundo
  pedido al abrir el modal.
- **Asset**: se copia en vez de apuntar a `/images/participate/video-1.png`
  para no acoplar las features por una ruta pública.

## R9. Modal de iniciativa (`SupportItemDialog`)

- **Decisión**: Client Component en `features/social-support/components/`,
  sobre `@/components/ui/dialog` (base-ui), como `VideoDialog` de 004 pero
  con las medidas de `.social-support-modal`:
  - `DialogContent` `w-[650px] max-w-[80vw] rounded-xl p-4
    min-[992px]:p-6` con la sombra Material de 004 y overlay `bg-black/60`
    sin desenfoque.
  - Por debajo de 576px: `max-[575px]:h-dvh max-[575px]:w-screen
    max-[575px]:max-w-none` (pantalla completa).
  - Interior `flex max-h-[85vh] flex-col`; encabezado fijo (título +
    cerrar, `mb-5`), cuerpo `overflow-y-auto`.
  - Video: `YoutubeEmbed` `h-[350px]` dentro de un bloque de 357px (línea
    inline de producción, igual que 004) + `mb-[15px]`. Artículo: solo el
    `mb-[15px]` (bloque vacío de producción).
  - Descripción con `dangerouslySetInnerHTML` del HTML ya limpio por
    `sanitizeArticleHtml` en el servidor.
- **Rationale**: base-ui aporta foco atrapado, Escape, clic afuera y
  devolución del foco (FR-008). El contenido se desmonta al cerrar, así que
  el iframe desaparece y el video se detiene (SC-003).
- **Sin promoción a `shared/`**: difiere de `VideoDialog` en ancho (650 vs
  750), máximo (80vw vs 95vw), pantalla completa, scroll y descripción. Un
  componente compartido con 5 variantes sería más complejo que dos
  específicos. El SVG de cerrar se duplica (24 líneas); se promueve si
  aparece un tercer modal.

## R10. Tarjeta accesible

- `MediaCard` conserva el patrón de 004: el `<button>` vive dentro del `h3`
  y un `after:absolute after:inset-0` extiende el área de clic a toda la
  tarjeta; `focus-visible` dibuja el anillo sobre la tarjeta. El ícono lleva
  `aria-hidden`; el tipo se anuncia con texto oculto ("Video" / "Artículo")
  dentro del botón, para cumplir FR-007 sin cambiar lo visible.
- Hover: producción solo cambia el cursor (medido: sin transform, color ni
  opacidad), así que no se agrega efecto.

## R11. SEO y datos estructurados

- **Metadata** (`export const metadata`, patrón 003/004): `title` "Apoyo
  Social | Pasa La Posta", la descripción de la ruta Angular,
  `alternates.canonical` `${SITE_URL}/apoyo-social` y `openGraph` con título,
  descripción, `url` canónica, `siteName` "Pasa la Posta", `locale`
  "es_PE" y `type` "website". Corrige la canónica y el Open Graph del home
  que declara producción. Guía: `node_modules/next/dist/docs/01-app/
  03-api-reference/04-functions/generate-metadata.md`.
- **JSON-LD**: `features/social-support/json-ld.ts#buildSocialSupportJsonLd()`
  devuelve `{"@context":"https://schema.org","@type":"WebPage","name":
  "Apoyo Social – Pasa la Posta","url":"${SITE_URL}/apoyo-social",
  "description":"Iniciativas sociales y donaciones realizadas por Pasa la
  Posta","publisher":{"@type":"Organization","name":"Pasa la Posta","url":
  SITE_URL}}`, serializado con `core/json-ld.ts#serializeJsonLd`. Se
  renderiza en la página, fuera de la rama de estados. Guía:
  `node_modules/next/dist/docs/01-app/02-guides/json-ld.md`.
- **Sitemap**: `/apoyo-social` (`changeFrequency: "monthly"`, `priority:
  0.5`). Guía: `.../03-file-conventions/01-metadata/sitemap.md`.

## R12. Paridad y medición (resumen del relevamiento)

- **Método**: el de 003/004/006 (`getBoundingClientRect` +
  `getComputedStyle` contra producción) a 1440, 1024, 768 y 375px, más el
  modal abierto (video "Pasa La Posta y Pachamama Raymi" y artículo
  "Donación de pollos para los niños del Hogar"). Tolerancia 4px.
- **Referencias medidas en producción**:

| Bloque | 1440 | 1024 | 768 | 375 |
|---|---|---|---|---|
| Banner img | 1344x400 r24 | 976x290.5 r24 | 720x421 r16 | 343x200.6 r16 |
| Lema (h1) | x=70, 2x40px | x=70 | oculto | oculto |
| Intro (sección) | 526.9 alto | 471.6 | 187.3 | 286.7 |
| Intro texto / imagen | 546.4 / 489.6x414.9 | 371.7 / 424.3x359.6 | —/oculta | —/oculta |
| Grilla columnas | 4x318 | 2x476 | 2x348 | 1x343 |
| Tarjeta | 342 alto | 342 | 342 | 342 |
| Modal (video) | 650x683.6, p24 | 650, p24 | 614.4 (80vw), p16 | 375x812 |

- **Skeleton de producción**: banner 370/210px (r24/r16), título 200x23,
  3 líneas 300x23, imagen 500x473 r24 (≥992), título y bajada fijos de la
  sección visibles, 4 tarjetas de 229px r8 en la grilla. El skeleton de Next
  reserva además el alto real de la tarjeta (342px) para no desplazar el
  contenido (SC-007).

## R13. Rendimiento

- El LCP es el banner (mobile 750x640, 182 KB; escritorio 1920x474, 336 KB),
  con `fetchPriority="high"` vía `PageBanner`. Las 24 miniaturas y la foto
  del bloque son lazy.
- Lighthouse mobile contra el build y contra producción, como 004 T055; se
  suma a la decisión pendiente de imágenes de 003. No bloquea el cierre.
