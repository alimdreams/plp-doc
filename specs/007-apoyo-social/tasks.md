---

description: "Task list for 007-apoyo-social"
---

# Tasks: Página "Apoyo social"

**Input**: Documentos de diseño en `specs/007-apoyo-social/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md,
contracts/social-support-api.md, quickstart.md

**Tests**: son OBLIGATORIOS (Principio VII, Strict TDD). En cada bloque, los
tests se escriben primero y deben FALLAR antes de implementar. En las
promociones a `shared/`/`core/`, el test se mueve primero apuntando al nuevo
path y falla hasta mover el módulo.

**Convenciones heredadas**:
- La paridad se compara contra producción.
- El navegador nunca llama a `api.pasalaposta.com`.
- La ruta va en español; los identificadores y la carpeta de feature, en
  inglés.
- Se instala con `npm` (esta feature no agrega dependencias).
- Se usan variantes arbitrarias `min-[576|992|1200px]:` y `max-[575px]:`,
  nunca mezcladas con `sm:`, `md:`, `lg:` o `xl:`.
- En los tests que importan código con `server-only`, agregar
  `vi.mock("server-only", () => ({}))`.
- Next 16 tiene cambios incompatibles: antes de escribir páginas, acciones,
  metadata o imágenes, leer las guías de `node_modules/next/dist/docs/` que
  lista `plan.md` (Technical Context).
- `shared/` y `core/` nunca importan de `features/`.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: paralelizable (archivos distintos, sin dependencias pendientes).
- **[Story]**: US1 a US4 según `spec.md`.

---

## Phase 1: Setup

- [X] T001 [P] Copiar `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/assets/images/video-1.png` a `public/images/social-support/card-fallback.png` (sha1 `1870fd38…`, imagen genérica de las tarjetas sin miniatura; research R8).
- [X] T002 [P] Agregar `"features/social-support/**/*.{ts,tsx}"` a `coverage.include` y `"features/social-support/index.ts"` a `coverage.exclude` en `vitest.config.ts`.

---

## Phase 2: Foundational (bloqueante)

**Propósito**: promover a `shared/`/`core/` lo que ahora usan dos features
(research R4), ampliar `PageBanner` y el limpiador (R5, R7), y crear la base
de `features/social-support`. `/quienes-somos` y `/como-participar` deben
quedar idénticas.

**⚠️ CRÍTICO**: ninguna historia empieza antes de terminar esta fase.

### Promoción a `shared/` y `core/`

- [X] T003 [P] Mover `features/participate/__tests__/format-publication-date.test.ts` a `core/__tests__/format-publication-date.test.ts`, importando de `@core/format-publication-date`. Agregar el caso de fecha sola `"2019-12-09"` → `"09/12/2019"` (formato de `published`, contracts). Debe fallar.
- [X] T004 Mover `features/participate/lib/format-publication-date.ts` a `core/format-publication-date.ts` sin cambios de lógica y actualizar el import de `features/participate/client.ts`. Depende de T003.
- [X] T005 [P] Crear `core/__tests__/json-ld.test.ts` con el bloque `serializeJsonLd` de `features/about/__tests__/json-ld.test.ts` (escapa `<`, `JSON.parse` devuelve el original), importando de `@core/json-ld`, y quitarlo del test de about. Debe fallar.
- [X] T006 Mover `serializeJsonLd` de `features/about/json-ld.ts` a `core/json-ld.ts`. Quitarlo de `features/about/index.ts` y hacer que `app/(public)/quienes-somos/page.tsx` lo importe de `@core/json-ld`. Depende de T005.
- [X] T007 [P] Mover `features/participate/__tests__/video-card.test.tsx` a `shared/components/__tests__/media-card.test.tsx`, adaptado a `MediaCard({ title, imageSrc, publishedAt, kind, onSelect })` (data-model):
  - Es un `button` dentro de un `h3` cuyo nombre accesible incluye el título; al hacer clic llama `onSelect()`.
  - La `img` usa el `imageSrc` recibido.
  - `kind="video"` dibuja el ícono de reproducción (`path` con `fill="#252527"`) y el texto oculto "Video"; `kind="article"` dibuja el ícono de expandir y "Artículo".
  - Título con `line-clamp-2` y `text-justify`; "Fecha de publicación: 27/12/2020"; sin la línea cuando `publishedAt` es `null`.
  Debe fallar.
- [X] T008 Crear `shared/components/media-card.tsx` a partir de `features/participate/components/video-card.tsx` (mismas clases y medidas; research R4, R10): el ícono sale de `kind` (SVG de expandir de `app-social-support-card`, `fill="black"`), texto `sr-only` con el tipo dentro del botón, `alt=""` en la miniatura. En `features/participate/components/video-carousel.tsx` renderizar `<MediaCard title={video.title} imageSrc={VIDEO_THUMBNAILS[index % VIDEO_THUMBNAILS.length]} publishedAt={video.publishedAt} kind="video" onSelect={() => setSelected(video)} />` y borrar `video-card.tsx`. Depende de T007.
- [X] T009 [P] Ampliar `shared/components/__tests__/page-banner.test.tsx` (research R5):
  - Sin `heading`, el HTML renderizado es igual al actual (snapshot del `section`) y no hay `h1`.
  - Con `heading={{ primary: "PASA LA POSTA", secondary: "UNA MARCA CON PROPÓSITO" }}` hay un único `h1` con ambas líneas como `span` en bloque, con las clases `sr-only` y `min-[992px]:not-sr-only` (o equivalentes) y la posición `min-[992px]:left-[46px] min-[1200px]:left-[22px]`.
  - Con solo `primary`, el `h1` tiene una línea.
  - Sin imágenes y con `heading`, renderiza solo el `h1` `sr-only`; sin imágenes ni `heading`, `null` (como hoy).
  Debe fallar.
- [X] T010 Implementar la prop opcional `heading` en `shared/components/page-banner.tsx` (research R5): `section` `relative` solo si hay `heading`; `h1` `absolute top-1/2 -translate-y-1/2`, cada línea `block text-[32px] leading-10 font-medium uppercase text-white`; `sr-only` debajo de 992px. Depende de T009.
- [X] T011 [P] Ampliar `core/__tests__/sanitize-rich-text.test.ts` con `sanitizeArticleHtml` (research R7):
  - Conserva `div`, `h4`, `p`, `br`, `strong`, `span` y `a` (con `rel="noopener noreferrer"`, sin `class`, `tabindex` ni `role`).
  - `<img style="border:0" src="https://static.xx.fbcdn.net/…/2764.png" alt="❤" width="16" height="16">` queda con `src`, `alt`, `width`, `height`, `loading="lazy"` y `decoding="async"`, sin `style`.
  - Descarta `img` con `src` `http:`, `data:` o `javascript:`, atributos `on*`, `iframe`, `script` y `style`.
  - Un `<a href="https://www.facebook.com/…">` sin `target` sale sin `target` (se abre en la misma pestaña, spec Historia 3 escenario 6).
  - Con una descripción real de contracts ("Una empresa con verdadero propósito.") conserva los 4 bloques `div` y el link.
  - `sanitizeRichText` sigue descartando `div`, `h4` e `img` (el perfil base no cambia).
  Debe fallar.
- [X] T012 Implementar `sanitizeArticleHtml(html)` en `core/sanitize-rich-text.ts` extendiendo las opciones base (tags `div`, `h2`–`h6`, `img`; `allowedSchemesByTag.img: ["https"]`; `transformTags.img` con `loading`/`decoding`), sin tocar `sanitizeRichText`. Depende de T011.
- [X] T013 Regresión del refactor: `npx vitest run features/about features/participate shared core` y `npx tsc --noEmit -p .` en verde, y `rg -n "features/" shared core` sin resultados. Depende de T004, T006, T008, T010 y T012.

### Base de `features/social-support`

- [X] T014 [P] Crear `features/social-support/types.ts` con `SocialSupportContent` y `SupportItem` según `data-model.md` (`kind: "video" | "article"`, `videoId: string | null`, `imageSrc: string | null`, `publishedAt: string | null`).
- [X] T015 [P] Crear `features/social-support/constants.ts` con `SOCIAL_SUPPORT_CONTENT_TAG`, `SOCIAL_SUPPORT_REVALIDATE_SECONDS`, `SUPPORT_ITEMS_TITLE`, `SUPPORT_ITEMS_SUBTITLE` y `SUPPORT_CARD_FALLBACK_IMAGE` (valores de `data-model.md`), y `features/social-support/index.ts` como único punto de entrada (vacío por ahora).
- [X] T016 [P] Test de `features/social-support/lib/sort-items.ts` en `features/social-support/__tests__/sort-items.test.ts` (`sortByPublishedDesc<T extends { published: string | null }>(items: T[]): T[]`, research R3):
  - Ordena por `published` descendente.
  - Los empates conservan el orden de entrada (caso real: 2019-11-02 de `slider1` ×2 antes que el de `slider2`).
  - `null`, `""` e `"invalid"` van al final, en su orden de entrada.
  - No muta el array recibido.
- [X] T017 Implementar `features/social-support/lib/sort-items.ts` comparando la clave `^\d{4}-\d{2}-\d{2}` como texto, sin `new Date()`. Depende de T016.

**Checkpoint**: `npx vitest run` en verde; `/quienes-somos` y `/como-participar` sin cambios (T013).

---

## Phase 3: Historia 1 - Conocer el compromiso social (P1) 🎯 MVP

**Objetivo**: `/apoyo-social` muestra el banner con el lema, el bloque
"Apoyo social" y el banner de comunidad, con estados de carga y de error.

**Prueba independiente**: quickstart §3 (lema, texto, un solo `h1`) y la
página con la API caída (error con "Reintentar").

### Tests ⚠️

- [X] T018 [P] [US1] Test del cliente en `features/social-support/__tests__/client.test.ts`, mockeando `@core/http-client` y `server-only`, con el fixture real de contracts:
  - Llama `get("/social-support/1/", { next: { revalidate: 3600, tags: ["social-support-content"] } })`.
  - Mapea banners, lema, `title`, `descriptionHtml` (sin `style`; contiene "info@pasalaposta.com") y `photo`.
  - Si falta un banner, usa el otro.
  - Une `slider1` + `slider2`, ordena (las dos del 2026-08-24 primero, en orden de `slider2`; en 2019-11-02, los de `slider1` antes), `kind`/`videoId` (`shorts/pyDeRR7bL7I…` → `"pyDeRR7bL7I"`, `video_url: ""` → `article`), `publishedAt` `"24/08/2026"`, `imageSrc: null` cuando `image` es `null`, `descriptionHtml` con `div`/`img` conservados.
  - Descarta ítems sin título; `slider1`/`slider2` que no son arrays → `[]`; ignora `page_title`, `register`, `photo` y `created_at` de los ítems.
  - `empty` sin ningún campo visible; `error` ante fallo HTTP o cuerpo que no es objeto.
- [X] T019 [P] [US1] Test de `features/social-support/components/support-intro.tsx` en `features/social-support/__tests__/support-intro.test.tsx`:
  - `h2` con `title` y el HTML recibido dentro de `RichText`.
  - Con `photo`: `img` con `src` = `photo`, `loading="lazy"`, clases `hidden min-[992px]:block`, y el texto con `min-[992px]:w-1/2`.
  - Sin `photo`: no hay `img` ni `w-1/2`.
  - Sin `title`, `descriptionHtml` ni `photo`: `null`.
- [X] T020 [P] [US1] Test de `features/social-support/actions.ts` en `features/social-support/__tests__/actions.test.ts`: `retrySocialSupportContent()` llama `updateTag("social-support-content")` exactamente una vez (mock de `next/cache`).
- [X] T021 [P] [US1] Test de `features/social-support/components/social-support-error.tsx` en `features/social-support/__tests__/social-support-error.test.tsx`: `role="alert"` con "No pudimos cargar la información de Apoyo social en este momento." y un botón "Reintentar".
- [X] T022 [P] [US1] Test de `features/social-support/components/social-support-skeleton.tsx` en `features/social-support/__tests__/social-support-skeleton.test.tsx`: `aria-busy="true"`; esqueletos `data-skeleton` `banner` (`h-[210px] … min-[992px]:h-[370px]`), `intro-title`, 3 `intro-line`, `intro-image` (`hidden min-[992px]:block`) y 4 `card`; el `h2` y la bajada fijos de la sección de iniciativas están presentes como texto (igual que producción).

### Implementación

- [X] T023 [US1] Implementar `features/social-support/client.ts` (`fetchSocialSupportContent(): Promise<SectionState<SocialSupportContent>>`, interfaces privadas `RawSocialSupportResponse`/`RawSupportItem` de contracts, reglas de `data-model.md`; nunca lanza). Usa `@core/http-client`, `@core/youtube`, `@core/format-publication-date`, `@core/sanitize-rich-text` y `sortByPublishedDesc`. Depende de T004, T012, T014, T015, T017 y T018.
- [X] T024 [P] [US1] Implementar `features/social-support/actions.ts` (`"use server"`, `updateTag(SOCIAL_SUPPORT_CONTENT_TAG)`); leer `updateTag.md`. Depende de T020.
- [X] T025 [P] [US1] Implementar `features/social-support/components/support-intro.tsx` con las medidas de research R6 (`py-8 min-[992px]:py-14`, flex con `gap-20` y `px-[50px]`/`min-[1200px]:px-[114px]` desde 992px, `h2` 28/35.84 → 32/40 con `mb-2`/`mb-[23px]`, imagen `next/image` `unoptimized` 500x589 `rounded-3xl aspect-[1.18] object-cover`). Depende de T019.
- [X] T026 [P] [US1] Implementar `features/social-support/components/social-support-error.tsx` con `<RetryButton onRetry={retrySocialSupportContent} />`. Depende de T021 y T024.
- [X] T027 [P] [US1] Implementar `features/social-support/components/social-support-skeleton.tsx` con `@/components/ui/skeleton` y las medidas de research R12: banner 210/370px (`rounded-2xl`/`min-[992px]:rounded-3xl`); intro con título 200x23, 3 líneas 300x23 e imagen 500x473 `rounded-3xl` en ≥992px; sección de iniciativas con el texto fijo y la misma grilla, con 4 tarjetas de 342px de alto (imagen 264 `rounded-lg` + líneas) para no desplazar el contenido (SC-007). Depende de T022.
- [X] T028 [US1] Exportar desde `features/social-support/index.ts`: `fetchSocialSupportContent`, `SupportIntro`, `SocialSupportSkeleton`, `SocialSupportError` y los tipos. Depende de T023 a T027.
- [X] T029 [US1] Crear `app/(public)/apoyo-social/page.tsx` con `export default async function SocialSupportPage()` dentro de `PageContainer`, en el orden de Angular (T033 y T042 completan los huecos):
  ```text
  JSON-LD                                  (siempre; T042)
  success → PageBanner (heading = lema) + SupportIntro
  success → SupportItems                   (T033)
  error   → SocialSupportError
  <BannerCta variant="community" />        (siempre: success, empty y error)
  ```
  `PageBanner` con `desktopSrc`, `mobileSrc`, `label="Apoyo social"` y `heading={{ primary: headingPrimary, secondary: headingSecondary }}` (solo si alguna existe). Depende de T010 y T028.
- [X] T030 [US1] Crear `app/(public)/apoyo-social/loading.tsx` con `export default function SocialSupportLoading()` dentro de `PageContainer`, que renderiza `SocialSupportSkeleton` (leer `02-guides/streaming.md`). Depende de T028.

**Checkpoint**: la US1 funciona sola y pasa quickstart §3 (sin las tarjetas).

---

## Phase 4: Historia 2 - Explorar las iniciativas (P2)

**Objetivo**: la sección "Nuestra labor social en Pasa La Posta" con la
grilla ordenada de tarjetas.

**Prueba independiente**: 24 tarjetas en el orden de producción, con sus
íconos, fechas y columnas (quickstart §3 y §5).

### Tests ⚠️

- [X] T031 [P] [US2] Test de `features/social-support/components/support-items.tsx` en `features/social-support/__tests__/support-items.test.tsx`:
  - `h2` "Nuestra labor social en Pasa La Posta" y la bajada literal de `data-model.md`.
  - Una `ul` con N `li`, en el orden recibido, con la clase `grid-cols-[repeat(auto-fill,minmax(310px,1fr))]`, `gap-x-6` y `gap-y-8`.
  - Ítem con `imageSrc: null` → miniatura `/images/social-support/card-fallback.png`.
  - Ítem `video` muestra el texto oculto "Video"; `article`, "Artículo".
  - Con `items=[]` no renderiza nada.

### Implementación

- [X] T032 [US2] Implementar `features/social-support/components/support-items-grid.tsx` (`"use client"`: `ul` con un `MediaCard` por ítem y estado `selected: SupportItem | null`; el diálogo se conecta en T037) y `support-items.tsx` (Server Component: `section py-8 min-[992px]:py-14`, `header mb-8` con `h2` 28/35.84 → 32/40 `tracking-[-0.25px]` `mb-2` y bajada 14px `leading-[1.42] min-[992px]:leading-normal text-text-secondary`; `null` si no hay ítems). Exportar `SupportItems` desde `index.ts`. Depende de T008 y T031.
- [X] T033 [US2] Renderizar `<SupportItems items={state.data.items} />` en `app/(public)/apoyo-social/page.tsx`, en la posición de T029. Depende de T029 y T032.

**Checkpoint**: US1 + US2 completas; la grilla coincide en orden con producción.

---

## Phase 5: Historia 3 - Ver el detalle de una iniciativa (P2)

**Objetivo**: el modal con título, video (si corresponde) y descripción.

**Prueba independiente**: abrir un video y un artículo, recorrer la
descripción y cerrar de las tres formas (quickstart §4).

### Tests ⚠️

- [X] T034 [P] [US3] Test de `features/social-support/components/support-item-dialog.tsx` en `features/social-support/__tests__/support-item-dialog.test.tsx`:
  - Con un ítem `video`: `role="dialog"` con el título como nombre accesible, un iframe `https://www.youtube.com/embed/{videoId}` sin `autoplay` y la descripción (HTML recibido).
  - Con un ítem `article`: sin iframe ni `img` de foto; antes de la descripción hay un espaciador vacío con `mb-[15px]` (el bloque `.video` vacío de producción, research R9).
  - Con `descriptionHtml: ""` no hay contenedor de descripción.
  - Clases de medida: `w-[650px] max-w-[80vw]`, `p-4 min-[992px]:p-6`, pantalla completa `max-[575px]:…`, interior `max-h-[85vh]` con cuerpo `overflow-y-auto`.
  - El botón "Cerrar" y Escape llaman `onClose`; con `item={null}` no hay diálogo.
- [X] T035 [P] [US3] Test de integración en `features/social-support/__tests__/support-items-grid.test.tsx`:
  - Clic en la tarjeta 2 abre el diálogo con su título.
  - Con foco en la tarjeta 3, `Enter` abre su diálogo (FR-007).
  - Con el diálogo abierto, `document.activeElement` está dentro de `role="dialog"`; al cerrar con Escape, el foco vuelve al botón de esa tarjeta y el iframe desaparece.

### Implementación

- [X] T036 [US3] Implementar `features/social-support/components/support-item-dialog.tsx` (`"use client"`) sobre `@/components/ui/dialog` con las medidas de research R9 (overlay `bg-black/60` sin desenfoque, sombra Material de 004, radio 12px, título 18px/23.94 medium `tracking-[0.25px]` `text-black/87` `pr-[15px]` con `mb-5`, ícono de cerrar de 24px, `YoutubeEmbed` `h-[350px]` con `loading="eager"` en bloque de 357px con `mb-[15px]`, descripción 14px/19.88 `tracking-[0.5px]` `text-text-secondary` con `[&_p]:text-justify [&_img]:block [&_h4]:font-bold [&_a]:text-primary`). Depende de T034.
- [X] T037 [US3] Conectar `SupportItemDialog` en `support-items-grid.tsx` (`item={selected}`, `onClose={() => setSelected(null)}`). Depende de T032, T035 y T036.

**Checkpoint**: US1 a US3 completas.

---

## Phase 6: Historia 4 - SEO (P3)

### Tests ⚠️

- [X] T038 [P] [US4] Tests de la página en `app/(public)/apoyo-social/__tests__/`, mockeando `@features/social-support` y `@shared/components/*`:
  - `metadata.test.ts`: `title` "Apoyo Social | Pasa La Posta"; `description` "Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc."; `alternates.canonical` `${SITE_URL}/apoyo-social`; `openGraph` con el mismo título y descripción, `url` igual a la canónica (no el home), `siteName` "Pasa la Posta", `type` "website" y `locale` "es_PE".
  - `page.test.tsx` (estados, FR-009, FR-013, SC-004): con `fetchSocialSupportContent` en `error` se renderizan `SocialSupportError`, `BannerCta variant="community"` y el JSON-LD, sin banner ni intro; en `empty`, solo `BannerCta` y el JSON-LD; en `success` con `items: []`, no hay `SupportItems`; en `success`, `PageBanner` recibe `heading` con las dos líneas del lema.
- [X] T039 [P] [US4] Test de `features/social-support/json-ld.ts` en `features/social-support/__tests__/json-ld.test.ts`: `buildSocialSupportJsonLd()` devuelve exactamente el objeto `WebPage` de research R11 (con `publisher` Organization "Pasa la Posta" y `url` `SITE_URL`).
- [X] T040 [P] [US4] Ampliar `app/__tests__/sitemap.test.ts`: incluye `${SITE_URL}/apoyo-social`.

### Implementación

- [X] T041 [US4] Implementar `features/social-support/json-ld.ts` y exportar `buildSocialSupportJsonLd` desde `index.ts`. Depende de T039.
- [X] T042 [US4] En `app/(public)/apoyo-social/page.tsx`: `export const metadata: Metadata` (FR-012; leer `generate-metadata.md`) y el `<script type="application/ld+json">` con `serializeJsonLd(buildSocialSupportJsonLd())` de `@core/json-ld`, fuera de la rama de estados (leer `02-guides/json-ld.md`). Depende de T006, T029, T038 y T041.
- [X] T043 [US4] Agregar `/apoyo-social` (`changeFrequency: "monthly"`, `priority: 0.5`) en `app/sitemap.ts` (leer `sitemap.md`). Depende de T040.

---

## Phase 7: Polish

- [X] T044 [P] E2E en `e2e/apoyo-social.spec.ts` (quickstart §4), con un listener que falla si el navegador pide `api.pasalaposta.com` (esperar `load` + 2 s, no `networkidle`):
  - Un único `h1` con el lema; `h2` "Apoyo social" y "Nuestra labor social en Pasa La Posta".
  - La cantidad de tarjetas es igual a la de ítems con título de `GET https://api.pasalaposta.com/api/social-support/1/`, obtenido por el test con `request` de Playwright (Node, no el navegador), y la primera tarjeta es la de `published` más reciente (24 y "Pasa La Posta y Pachamama Raymi" el 2026-09-24).
  - Clic en la primera tarjeta de video → `role="dialog"` con iframe `embed/`; Escape lo cierra, el iframe desaparece y el foco vuelve a la tarjeta.
  - Foco en la primera tarjeta de artículo + `Enter` → diálogo sin iframe, con descripción; el botón "Cerrar" lo cierra.
  - A 375px el diálogo mide el viewport completo.
  - Desde `/`, el ítem "Apoyo Social" del menú lleva a `/apoyo-social` (FR-001) y antes del footer se ve el banner de comunidad (FR-009).
- [X] T045 Paridad visual (T-parity) contra `https://www.pasalaposta.com/apoyo-social` a **1440, 1024, 768 y 375px** (quickstart §5), abortando todo pedido no-GET a `api.pasalaposta.com`. Estados: página completa, hover de tarjeta (solo cursor), modal de video ("Pasa La Posta y Pachamama Raymi") y de artículo ("Donación de pollos para los niños del Hogar"), y skeleton (el de Next reserva la altura final, diferencia documentada). Bloques: banner y lema (posición x/y), intro (texto, imagen, alto de sección), header de la sección, columnas y filas de la grilla, tarjeta (imagen, título, fecha, overlay), modal (ancho, padding, título, video, descripción, alto máximo), banner de comunidad. Ajustar con variantes arbitrarias hasta 4px o menos (SC-002, FR-014); referencias en research R12 y el relevamiento.
- [X] T046 Regresión final de 003 y 004 (quickstart §6, FR-015, SC-008): `npx vitest run features/about features/participate shared core`, E2E `e2e/quienes-somos.spec.ts` y `e2e/como-participar.spec.ts` contra el build en 3100, y comparación visual de `/quienes-somos` y `/como-participar` (con el modal de video abierto) a 1440 y 375px contra `main` antes de esta feature: sin diferencias.
- [X] T047 Gates: `npm run lint` (cero warnings), `npx tsc --noEmit -p .`, `npx vitest run --coverage` (≥80% statements/branches/functions/lines en `features/social-support/**`, sin bajar de 80% en `shared/**`, `core/**`, `features/participate/**` ni `features/about/**`), `npx next build` (`/apoyo-social` estática con revalidación de 1 h) y quickstart §3 con `curl` (título, canónica y `og:url` propios, un `h1`, JSON-LD, 24 `h3`, sitemap). Corregir lo que falle.
- [X] T048 Lighthouse mobile sobre el build (`npx lighthouse http://localhost:3100/apoyo-social --form-factor=mobile --only-categories=performance`) y sobre producción. CLS ≤ 0,1 es obligatorio (SC-007); LCP y score se anotan acá y se suman a la decisión pendiente de imágenes de 003 (T046 de 003).

---

## Dependencies & Execution Order

- **Setup (T001–T002)**: sin dependencias.
- **Foundational (T003–T017)**: bloquea todo. El refactor (T003–T012)
  cierra con la regresión T013 antes de usar las piezas desde
  `social-support`.
- **US1 (T018–T030)**: MVP. Depende de Foundational.
- **US2 (T031–T033)**: depende de T008 (MediaCard); T033 necesita T029.
- **US3 (T034–T037)**: depende de US2 (T032).
- **US4 (T038–T043)**: T042 necesita T006 y T029; independiente de US2/US3.
- **Polish (T044–T048)**: al final; T044–T046 y T048 necesitan el build en
  3100.

### Dentro de cada historia

Tests (fallan) → utilidades → cliente → componentes → exports → página.

## Parallel Example

```text
# Foundational (tests y promociones independientes):
T003 date | T005 json-ld | T007 media-card | T009 page-banner | T011 sanitize | T014 types | T015 constants | T016 sort

# Tests de US1 juntos:
T018 client | T019 intro | T020 actions | T021 error | T022 skeleton

# Después de US1, en paralelo:
US2 (T031 → T032 → T033) | US4 (T038, T039, T040 → T041 → T042, T043)
# y luego US3 (T034, T035 → T036 → T037)
```

## Implementation Strategy

1. Refactor a `shared/`/`core/` con 003 y 004 en verde (T003 → T013).
2. MVP: base de la feature y US1 (banner con lema, "Apoyo social", error y
   skeleton).
3. US2 (grilla) → US3 (modal); US4 (SEO) en paralelo.
4. Polish: E2E, paridad (la tarea más larga), regresión, gates y
   Lighthouse.

## Notes

- Commit por tarea o grupo lógico, con conventional commits, cuando el
  usuario lo pida.
- Ninguna tarea escribe en la API: el endpoint es de solo lectura
  (`allow: GET`) y la paridad aborta cualquier pedido no-GET.

---

## Analyze remediation (2026-09-24)

`/speckit-analyze` se corrió sobre spec, plan y tasks (con research,
data-model, contracts y la constitución); como el usuario delegó las
decisiones, se aplicaron todas las remediaciones. Re-análisis: 0 CRITICAL,
0 HIGH abiertos en los artefactos de la feature; 15/15 FR y 8/8 SC con al
menos una tarea; 48 tareas, ninguna sin requisito o historia asociada;
cero marcadores sin resolver.

| ID | Severidad | Hallazgo | Remediación aplicada |
|---|---|---|---|
| C1 | CRITICAL | Principio I exige "shadcn/ui + Radix" y "Radix Dialog"; el plan usa el Dialog de shadcn base-nova sobre `@base-ui/react` y lo marcaba ✅ sin justificar (desvío preexistente desde `004`) | plan: fila en Complexity Tracking (reutilizar la única primitiva de diálogo instalada, sin sumar Radix) y follow-up de enmienda PATCH de la constitución fuera de esta feature; Constitution Check y re-check actualizados. Queda escalado como follow-up, no bloquea |
| E1 | MEDIUM | FR-009 y FR-013 ("en todos los estados") y SC-004 (error en vez de esqueleto) sin test a nivel página; solo el E2E con la API real (siempre en éxito) | T038: `page.test.tsx` con `error`, `empty`, `success` sin ítems y `success` (banner con `heading`) |
| A1 | LOW | FR-008 exige cerrar "pulsando fuera", imposible con el modal a pantalla completa por debajo de 576px | spec FR-008: aclarado que en ese caso quedan el botón y Escape |
| A2 | LOW | T044 "24 tarjetas (o las que devuelva la API ese día)" no era verificable | T044: la cantidad esperada sale del mismo endpoint pedido desde Node con `request` de Playwright |
| F1 | LOW | Deriva de redacción: T034 "mt/bloque de 15px" vs research R9 `mb-[15px]` | T034 alineado a research R9 (espaciador vacío con `mb-[15px]`) |
| E2 | LOW | Historia 3 escenario 6 (links en la misma pestaña) sin test | T011: un link sin `target` sale sin `target` |
| U1 | LOW | T036 no fijaba `loading` del iframe (por defecto `lazy` en `YoutubeEmbed`), distinto de `VideoDialog` de 004 | T036: `loading="eager"` dentro del modal |

Cobertura de requisitos (resumen): FR-001 T029/T044 · FR-002 T018/T023/T044
· FR-003 T029 (+ tests existentes de `PageBanner`) · FR-004 T009/T010/T038/T044
· FR-005 T019/T025 · FR-006 T018/T031/T032 · FR-007 T007/T035 · FR-008
T034–T037/T044 · FR-009 T029/T038/T044 · FR-010 T011/T012/T018/T036 ·
FR-011 T021/T022/T026/T027/T030 · FR-012 T038/T040/T042/T043 · FR-013
T038/T039/T041/T042 · FR-014 T045 · FR-015 T013/T046. SC-001 T044/T045 ·
SC-002 T045 · SC-003 T035/T044 · SC-004 T021/T038 · SC-005 T038/T047 ·
SC-006 T011 · SC-007 T027/T048 · SC-008 T046.

---

## Implementation notes (Phases 1–3, 2026-09-24)

Decisiones tomadas durante `/speckit-implement` (el usuario delegó todas):

- **Regresión 003/004 (T013)**: antes 35 archivos / 143 tests en
  `features/about features/participate shared core`; después 36 / 162 (+19,
  todos nuevos: fecha +1, `MediaCard` +2, `PageBanner` +4,
  `sanitizeArticleHtml` +11, carrusel +1; ninguno eliminado). Suite completa:
  84/417 → 91/461. E2E `quienes-somos` y `como-participar` contra el build en
  3100: 6/6. La tarjeta de `/como-participar` mide lo mismo con y sin el
  texto oculto nuevo (318x349.8 a 1440, 253x349.8 a 375).
- **Alternancia de miniaturas de 004**: el caso "alterna `video-1`/`video-2`
  por índice" del test de `VideoCard` pasó a `related-videos.test.tsx`
  (ahora lo decide `VideoCarousel`, no la tarjeta).
- **`MediaCard` (T008)**: el texto oculto del tipo va después del título,
  separado por un espacio, así que el nombre accesible es "{título} Video" /
  "{título} Artículo". Exporta también `MediaCardKind`.
- **`PageBanner` + `heading` (T010)**: el `h1` usa `max-[991px]:sr-only` en
  lugar de `sr-only min-[992px]:not-sr-only` porque `not-sr-only` fija
  `position: static` y competiría con `absolute` en el mismo breakpoint. Entre
  las dos líneas hay un espacio (sin efecto visual entre `span` en bloque)
  para que el texto no quede "POSTAUNA" para buscadores; el test lo detectó.
  Sin imágenes y con `heading`, devuelve solo `<h1 class="sr-only">`, sin
  `section`. El test de no regresión compara el HTML exacto capturado antes
  del cambio.
- **`sanitizeArticleHtml` (T012)**: una `img` cuyo `src` se rechaza
  (`http:`, `data:`, `javascript:`) se descarta entera con `exclusiveFilter`
  (sanitize-html dejaría una `img` sin `src`). `loading`/`decoding` los fija
  `transformTags`, así que el valor del backend nunca se conserva.
- **Fixture (T018)**: extracto real en
  `features/social-support/__tests__/fixtures/social-support-response.ts`
  (3 ítems de `slider1`, 5 de `slider2`; las descripciones largas se cortan
  tras su primer bloque, salvo "Donación de pollos…" y "Una empresa con
  verdadero propósito." que se usan enteras). Los `id` usan el índice dentro
  de la lista recibida.
- **Mapper (T023)**: `hasContent` cuenta `bannerDesktop` (que ya incluye el
  fallback al mobile), las dos líneas del lema, `title`, `descriptionHtml`,
  `photo` e ítems, según data-model.
- **Encabezado fijo de la sección de iniciativas**: se creó
  `components/support-items-header.tsx` (`SupportItemsHeader`, `h2` + bajada
  con las medidas de R8) para que el skeleton (T027) y `SupportItems` (T032)
  compartan el mismo markup. T032 debe usarlo.
- **`SupportIntro` (T025)**: la foto lleva `min-w-0`; sin eso el atributo
  `width=500` impide que el ítem flex se encoja y no se reproduce el reparto
  de Angular. Medido en el build: 1440 texto 546.4 / foto 489.6x414.9 /
  sección 526.9; 1024 371.7 / 424.3x359.6 / 471.6; 768 sección 187.3; 375
  286.7; lema en x=70, y=337 a 1440 (todo igual a R12).
- **Skeleton (T027)**: líneas de la intro en columna con `gap-2`; tarjeta de
  342px = imagen 264 + 12 + caja de título 48 + fecha 18. Como 003/004, el
  HTML prerenderizado incluye el fallback de `loading.tsx` y el contenido en
  `<div hidden id="S:0">` (streaming de Next); es el mismo patrón de
  `/quienes-somos`.
- **Página (T029)**: `heading` solo se pasa si existe alguna línea del lema.
  `/apoyo-social` sale `○` con revalidación de 1 h. El `<title>` y la canónica
  todavía son los del layout: llegan con T038/T042 (Phase 6).
- **Abierto para T045**: la tarjeta de 004 con título de 2 líneas mide
  349.8px (caja de título 47.9 + `pb-2`), no los 342 de R12; revisar contra
  producción en la paridad de la grilla.

## Implementation notes (Phases 4–6, 2026-09-24)

- **Grilla (T031–T033)**: `SupportItems` usa `SupportItemsHeader` (mismo
  markup que el skeleton). La página además solo renderiza `SupportItems`
  si hay ítems (T038 lo exige a nivel página); `SupportItems` conserva su
  propio `null` con `items=[]` (T031).
- **Bloque del video del modal (T036)**: `h-[358px]`, no 357 como 004. En
  producción el `.video` de `.social-support-modal` mide 358 (iframe 350
  inline con `line-height` 24px, relevamiento 1440 y 375); en 004 el
  contexto tenía otra altura de línea.
- **Modal**: `sm:max-w-[80vw]` para anular el `sm:max-w-sm` base del
  `DialogContent` de shadcn (mismo recurso que `VideoDialog` de 004; con
  `twMerge` una clase sin variante no pisa la de `sm:`). En pantalla
  completa (<576) se conserva el radio de 12px (producción lo mantiene en
  el container). Las partes llevan `data-part` (`wrapper`, `body`,
  `media`, `description`) para los tests. El artículo renderiza el
  espaciador vacío `mb-[15px]` antes de la descripción; con
  `descriptionHtml: ""` no hay contenedor. Los links quedan en la misma
  pestaña (el limpiador solo conserva `target="_blank"` si ya venía).
- **SEO (T038–T043)**: metadata estática como 003/004 (título, descripción
  de la ruta Angular, canónica y Open Graph propios, `es_PE`). JSON-LD
  `WebPage` con `publisher` (R11) fuera de la rama de estados. Sitemap
  `/apoyo-social` mensual, 0,5.
- **Verificación**: 97 archivos / 484 tests (antes 91/461), `tsc` y lint
  limpios, build `○ /apoyo-social` 1h. `curl` al build en 3100: título,
  canónica, `og:*`, JSON-LD y `<loc>` correctos; un `h1`; 0 menciones a
  `api.pasalaposta.com` en el HTML. Hay 25 `<h3>`: 24 tarjetas + el `h3`
  de `BannerCta` (compartido, igual en `/quienes-somos`); T047 debe contar
  solo los `h3` de la grilla.
- **Abierto para T045**: sigue pendiente la tarjeta de 2 líneas (349.8 vs
  342, nota de Phases 1–3) y la altura del modal a 375 (producción deja el
  contenido desbordar el wrapper de 85vh; acá el cuerpo hace scroll dentro
  de él).

## Implementation notes (Phase 7, 2026-09-24)

- **E2E (T044)**: `e2e/apoyo-social.spec.ts`, 8 casos contra el build en
  3100, con un `afterEach` que falla si el navegador pide
  `api.pasalaposta.com`. Las tarjetas se cuentan con `main ul li h3 button`
  (el `h3` de `BannerCta` queda fuera). La cantidad esperada y la tarjeta más
  reciente salen del endpoint pedido con `request` (Node). Se agregó un caso
  sin JavaScript (ver el punto siguiente).
- **Skeleton en el HTML prerenderizado → se quitó `loading.tsx`**: la causa
  es React 19.2 (Fizz), no Next. `loading.tsx` envuelve la página en un
  `Suspense`. Al prerenderizar, ese límite se completa, pero pesa más de
  `progressiveChunkSize` (12.800 bytes, fijo: Next no lo expone), así que
  `isEligibleForOutlining` lo saca del shell. El HTML trae el fallback en su
  lugar y el contenido en `<div hidden id="S:0">`, que `$RC` intercambia con
  un script en línea. Efectos medidos: sin JavaScript solo se veía el
  skeleton (sin `h1` ni tarjetas), y el skeleton desplazaba el contenido
  entre 29 y 210 px (banner de 370/210 contra 400/290,5/421/200,6 reales).
  Como la ruta es estática (ISR 1 h), la primera carga no tiene fase de
  carga, y en la navegación cliente el payload RSC ya llegó por prefetch.
  El reintento (`updateTag` + `router.refresh()`) no depende de
  `loading.tsx`. Decisión: borrar `app/(public)/apoyo-social/loading.tsx`,
  `SocialSupportSkeleton` y su test (serían código muerto), con un
  comentario en `page.tsx`. FR-011 (skeleton) queda sin objeto en esta ruta
  estática; el error con reintento sigue igual. TDD: el caso E2E "without
  JavaScript" falló antes (sin `h1` visible) y pasa después. El HTML ya no
  tiene `B:0`/`S:0`, y `○ /apoyo-social` sigue estática. **Follow-up (sin
  tocar en esta tarea)**: `/quienes-somos`, `/como-participar` y `/contacto`
  tienen el mismo patrón (verificado en `/quienes-somos`: sin JavaScript solo
  se ve el skeleton) y ganarían lo mismo borrando su `loading.tsx`.
- **Paridad (T045)**: `as-parity.mjs` + `as-diff.mjs` (scratchpad),
  abortando todo pedido no-GET a la API (0 ocurrieron). Mide rects relativos
  al banner, glifos y estilos computados de los 24 cards, la intro, los
  headers, el CTA, el footer y el modal (video y artículo, con scroll).
  Resultado final, máx Δ: página 0,1/0,1/0,4/0,4 px (1440/1024/768/375);
  modal video y artículo, abierto y scrolleado, 0,1 px (≥768) y 0 px (375).
  El hover y el cierre son idénticos. Las capturas lado a lado se revisaron.
  Correcciones:
  - `shared/components/media-card.tsx`: miniatura `rounded-[8px]`. Antes era
    `rounded-lg`, que en este tema vale 12 px; producción usa 8 px aquí y en
    `/como-participar`.
  - `support-item-dialog.tsx`: `min-[576px]:mt-1`, porque el pane de Material
    tiene `margin-top: 8px` y el modal queda 4 px debajo del centro. Debajo
    de 576 px, el cuerpo lleva `max-[575px]:min-h-[88vh] max-h-[95vh]` y el
    panel `max-[575px]:overflow-y-auto`. Se replica producción: el cuerpo
    (714,5 px) desborda el wrapper de 85vh y el área visible llega a
    y=798,4, igual que en producción (antes cortaba en 706).
  - La tarjeta de 2 líneas mide 349,8 px también en producción: los 342 de
    R12 eran la de 1 línea. `MediaCard` no cambió de tamaño.
  - Diferencias sin efecto visual: el surface de producción tiene radio 4,
    recortado por el container de 12; la sombra es igual (más capas `ring`
    en 0); `max-height`/`overflow` no limitan desde 576 px.
- **Desvío aceptado**: el foco inicial del modal va al botón "Cerrar"
  (base-ui). Producción enfoca el container. Se mantiene por accesibilidad,
  y no se ve al abrir con el mouse.
- **Regresión (T046)**: vitest `about/participate/shared/core` 36/163.
  Build de `main` (antes de 007) en un worktree hermano, en el puerto 3200,
  contra el actual. `/quienes-somos` es idéntica píxel a píxel a 1440 y
  375. `/como-participar` (con y sin modal) mantiene todas las posiciones;
  solo cambia el radio de las miniaturas (12 → 8 px, ahora igual a
  producción) y aparece el `sr-only` 1x1 de T008. E2E de las 5 páginas:
  27/27. `como-participar › switches the step text` falló 1 vez con 5
  workers y pasó 16/16 solo y 27/27 al repetir: es un flake previo de 004
  (clic antes de hidratar), anotado como follow-up.
- **Gates (T047)**: lint 0, `tsc` ok, vitest 96 archivos / 484 tests.
  Cobertura global 96,2/88,7/97,6/97,6. `features/social-support/**`: todos
  los archivos ≥ 80% (ramas: `support-intro` 84,6, `support-item-dialog`
  90; el resto 100). `shared/**` y `core/**` al 100%.
  `features/participate/components` 83,3% de ramas (`video-dialog.tsx`
  75%, preexistente de 004). No hay tests solo de cobertura. Build:
  `○ /apoyo-social 1h`. `curl`: título, canónica y `og:url` propios, un
  `h1`, un JSON-LD `WebPage`, 24 `h3` de la grilla (25 con `BannerCta`),
  sitemap, 0 `S:`, 0 menciones a la API.
- **Lighthouse (T048)**, Lighthouse 13.5, build en 3100 contra producción:
  | | Perf | A11y | SEO | BP | LCP | CLS | TBT |
  |---|---|---|---|---|---|---|---|
  | local mobile | 83 | 100 | 92 | 96 | 4,7 s | 0 | 20 ms |
  | prod mobile | 45 | 91 | 69 | 77 | 15,6 s | 0,019 | 620 ms |
  | local desktop | 93 | 100 | 92 | 96 | 1,7 s | 0 | 0 ms |
  | prod desktop | 66 | 91 | 69 | 77 | 3,8 s | 0,119 | 70 ms |
  CLS 0 (SC-007 ok). SEO −8 por el "Click aquí" de `BannerCta`
  (compartido, copia de producción). BP −4 por el 404 del prefetch de
  `/ingresar` (ruta aún no migrada). El LCP mobile es el banner sin
  optimizar (182 KB): se suma a la decisión pendiente de imágenes de 003
  (T046).
- **Observado fuera de alcance (002)**: el header del layout es `sticky`,
  pero al hacer scroll no se queda arriba (`top` -1200 con `scrollY` 1200).
  Producción lo tiene `fixed` y visible. Afecta a todas las páginas.
  Follow-up de `002-layout-compartido`.
