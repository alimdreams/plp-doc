---

description: "Task list for 004-como-participar"
---

# Tasks: Página "Cómo participar"

**Input**: Documentos de diseño en `specs/004-como-participar/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md,
contracts/participate-api.md, quickstart.md

**Tests**: son OBLIGATORIOS (constitución Principio VII, Strict TDD). En cada
bloque, los tests se escriben primero y deben FALLAR antes de implementar.

**Convenciones heredadas**:
- La paridad se compara contra producción.
- El navegador nunca llama a `api.pasalaposta.com`.
- La ruta va en español; identificadores y carpeta de feature en inglés.
- Se instala con `npm` (hay `package-lock.json`).
- En los tests que importan código con `import "server-only"`, agregar
  `vi.mock("server-only", () => ({}))`.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: paralelizable (archivos distintos, sin dependencias pendientes).
- **[Story]**: US1 a US4 según `spec.md`.

---

## Phase 1: Setup (Infraestructura Compartida)

- [X] T001 [P] Copiar `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/assets/images/video-1.png` y `video-2.png` a `public/images/participate/` (research R9).
- [X] T002 [P] Agregar el componente shadcn `dialog` con `npx shadcn@latest add dialog`, que crea `components/ui/dialog.tsx` (estilo base-nova sobre `@base-ui/react/dialog`, ya instalado). Verificar que no se agreguen dependencias nuevas a `package.json` (research R8).
- [X] T003 [P] Agregar el token `--brand-2: #3773fa` en `:root` y `--color-brand-2: var(--brand-2)` en `@theme inline` de `app/globals.css`, con un comentario de origen (`_vars.scss` `--bg-brand2`) (research R10).
- [X] T004 [P] Agregar `"features/participate/**/*.{ts,tsx}"` y `"core/**/*.{ts,tsx}"` a `coverage.include`, y `"features/participate/index.ts"` a `coverage.exclude` en `vitest.config.ts` (`**/__tests__/**` ya está excluido). Así `core/youtube.ts` y `core/sanitize-rich-text.ts` quedan bajo el umbral del 80% (Principio VII). Efecto colateral: también se mide `core/http-client.ts`, que ya existía; si baja el total en T053, se le agregan tests, no se lo excluye.

---

## Phase 2: Foundational (piezas compartidas, bloqueante)

**Propósito**: mover a `shared/` y `core/` lo que ahora usan dos features
(research R3), y agregar las utilidades nuevas. `/quienes-somos` debe quedar
idéntica.

**⚠️ CRÍTICO**: ninguna historia empieza antes de terminar esta fase.

- [X] T005 [P] Test en `core/__tests__/youtube.test.ts` para `extractYoutubeId(value: string | null | undefined): string | null`:
  - Formatos válidos: `https://youtu.be/4iJS2Qe1P2A?si=QTWRQo24IGLRQNN9` da `4iJS2Qe1P2A`; `https://www.youtube.com/watch?v=3UuPy8S9Rzk` da `3UuPy8S9Rzk`; `https://www.youtube.com/embed/ou4sBf6CRJc` da `ou4sBf6CRJc`; el ID suelto `ou4sBf6CRJc` da `ou4sBf6CRJc`.
  - Da `null` para `""`, `null`, `"hola"` y `"https://vimeo.com/123"`.
- [X] T006 Implementar `core/youtube.ts` portando el regex de `AppUtils.getYoutubeID`: `/(?:v=|\/|embed\/|watch\?v=|v\/|youtu\.be\/|\/v\/|\/embed\/|^)([a-zA-Z0-9_-]{11})/`. Depende de T005.
- [X] T007 [P] Test de `features/participate/lib/format-publication-date.ts` en `features/participate/__tests__/format-publication-date.test.ts`: `"2020-12-27T14:58:22.936000"` da `"27/12/2020"`, `"2024-11-27T17:17:35.835308"` da `"27/11/2024"`, `"2021-01-01T00:30:00Z"` da `"01/01/2021"` (sin corrimiento de zona horaria), e `"invalid"`, `""` y `null` dan `null`.
- [X] T008 Implementar `features/participate/lib/format-publication-date.ts` por manipulación de string (`/^(\d{4})-(\d{2})-(\d{2})/`), sin `new Date()` (research R9). Depende de T007.
- [X] T009 Mover `features/about/lib/sanitize-rich-text.ts` a `core/sanitize-rich-text.ts` y su test a `core/__tests__/sanitize-rich-text.test.ts`. Actualizar el import en `features/about/client.ts` a `@core/sanitize-rich-text` y borrar `features/about/lib/`. Agregar al test:
  - `<a href="https://youtu.be/x" target="_blank">` conserva `target="_blank"` y lleva `rel="noopener noreferrer"`.
  - `target="_self"` o `target="evil"` se eliminan.
  - El `post_description` real de `contracts/participate-api.md` conserva los 3 links "Ver video".
- [X] T010 Ampliar `core/sanitize-rich-text.ts`: permitir `target` en `a` y, en `transformTags.a`, conservar `target` solo si vale `_blank`, siempre con `rel: "noopener noreferrer"` (research R4). Depende de T009.
- [X] T011 [P] Mover `features/about/components/rich-text.tsx` a `shared/components/rich-text.tsx`, con `export function RichText`. Agregar `shared/components/__tests__/rich-text.test.tsx`: renderiza el HTML recibido y aplica la clase `text-text-secondary`. Actualizar los imports en `features/about`.
- [X] T012 [P] Mover `features/about/components/about-hero.tsx` a `shared/components/page-banner.tsx` con el nombre `PageBanner` y las props `desktopSrc`/`mobileSrc` (`string | null`). Mover su test a `shared/components/__tests__/page-banner.test.tsx`, adaptando nombres y props. Mantener `<picture>` + `getImageProps`, el corte en 992px y `fetchPriority="high"`.
- [X] T013 [P] Crear `shared/components/retry-button.tsx` (`"use client"`) con `RetryButton({ onRetry }: { onRetry: () => Promise<void> })`: `useTransition`, `await onRetry()` y luego `router.refresh()`, deshabilitado mientras está pendiente. Mover la lógica de `features/about/components/about-retry-button.tsx`, borrarlo y agregar `shared/components/__tests__/retry-button.test.tsx`:
  - llama `onRetry` y luego `refresh`;
  - queda deshabilitado mientras la promesa está pendiente;
  - no hace `fetch` desde el cliente.
- [X] T014 Actualizar `features/about` para usar las piezas movidas. Depende de T009 a T013.
  - `AboutError` renderiza `<RetryButton onRetry={retryAboutContent} />`.
  - `app/(public)/quienes-somos/page.tsx` usa `PageBanner` desde `@shared/components/page-banner`.
  - Quitar `AboutHero` de `features/about/index.ts`.
  - Adaptar `features/about/__tests__/about-error.test.tsx` para que mockee la action de about y verifique el flujo.
  - Correr `npx vitest run` y `npx tsc --noEmit -p .`: todo verde.
- [X] T015 [P] Crear `features/participate/types.ts` con `ParticipateContent`, `Step` y `RelatedVideo` según `data-model.md`:
  - `ParticipateContent`: `bannerDesktop`/`bannerMobile: string | null`, `title`/`subtitle: string | null`, `steps: Step[]` ("0 a 3 pasos"), `videoId: string | null` y `relatedVideos: RelatedVideo[]`.
  - `Step`: `label: "1er. paso" | "2do. paso" | "3er. paso"` y `html: string`.
  - `RelatedVideo`: `title: string`, `videoId: string` y `publishedAt: string | null` ("dd/MM/aaaa").
- [X] T016 [P] Crear `features/participate/constants.ts` con `PARTICIPATE_CONTENT_TAG = "participate-content"`, `PARTICIPATE_REVALIDATE_SECONDS = 3600`, `STEP_LABELS = ["1er. paso", "2do. paso", "3er. paso"] as const` y `VIDEO_THUMBNAILS = ["/images/participate/video-1.png", "/images/participate/video-2.png"] as const`. Crear también `features/participate/index.ts` como único punto de entrada.

**Checkpoint**: `npx vitest run` en verde. `/quienes-somos` sin cambios, verificado con su E2E contra el build (quickstart §6).

---

## Phase 3: Historia de Usuario 1 - Los 3 pasos y el video principal (Prioridad: P1) 🎯 MVP

**Objetivo**: `/como-participar` muestra el banner, el título, el subtítulo,
las pestañas de pasos y el video principal, con estados de carga y de error.

**Prueba independiente**: quickstart §3 (HTML con 3 pestañas y embed) y
recorrer las pestañas en el navegador.

### Tests for User Story 1 ⚠️

- [X] T017 [P] [US1] Test de `features/participate/lib/split-steps.ts` en `features/participate/__tests__/split-steps.test.ts`:
  - Con el `post_description` real devuelve 3 `Step`, con las etiquetas "1er. paso", "2do. paso" y "3er. paso", y cada `html` contiene "Ver video".
  - Descarta `<p>&nbsp;</p>` y `<p> </p>`.
  - Con 2 párrafos devuelve 2 pasos; con 5 devuelve los 3 primeros.
  - Con `""` o `null` devuelve `[]`.
  - Tolera `<p style="…">`: el atributo se elimina y el párrafo se conserva.
- [X] T018 [P] [US1] Test del cliente en `features/participate/__tests__/client.test.ts`, mockeando `@core/http-client`:
  - Llama `get("/how-to-take-part/1/", { next: { revalidate: 3600, tags: ["participate-content"] } })`.
  - Mapea el payload real completo de `contracts/participate-api.md`: `videoId` es `ou4sBf6CRJc`, hay 3 pasos y 3 videos relacionados con IDs extraídos y fechas `27/12/2020`, `27/11/2024` y `01/01/2021`.
  - Si falta un banner, usa el otro.
  - Descarta videos con `video_url` inválido o `title` vacío.
  - `slider` que no es array se trata como `[]`.
  - Da `empty` si no hay título, subtítulo, pasos, video ni relacionados.
  - Da `error` ante un fallo HTTP o un cuerpo que no es objeto.
  - Ignora `page_title`, `title`, `sub_title`, `register` y `slider[].description`.
- [X] T019 [P] [US1] Test de `features/participate/components/step-tabs.tsx` en `features/participate/__tests__/step-tabs.test.tsx`:
  - Hay `role="tablist"` con 3 `role="tab"`; el primero con `aria-selected="true"` y su texto visible.
  - Al hacer clic en "2do. paso", ese queda seleccionado y se muestra el texto del paso 2.
  - Con el foco en la pestaña 1, `ArrowRight` mueve a la 2.
  - Con 2 pasos hay 2 pestañas; con 0 no renderiza nada.
- [X] T020 [P] [US1] Test de `shared/components/youtube-embed.tsx` en `shared/components/__tests__/youtube-embed.test.tsx`: renderiza un `iframe` con `src="https://www.youtube.com/embed/{id}"`, el `title` recibido y `allowfullscreen`, sin `autoplay=1` en la URL.
- [X] T021 [P] [US1] Test de `features/participate/components/participate-steps.tsx` en `features/participate/__tests__/participate-steps.test.tsx`:
  - Hay un único `h1` con `title` y el `subtitle` debajo.
  - Renderiza `StepTabs` y el embed cuando hay `videoId`.
  - Sin `videoId` no hay iframe y la columna de pasos no lleva `w-[49%]`.
- [X] T022 [P] [US1] Test de `features/participate/actions.ts` en `features/participate/__tests__/actions.test.ts`: `retryParticipateContent()` llama `updateTag("participate-content")` exactamente una vez (mock de `next/cache`).
- [X] T023 [P] [US1] Test de `features/participate/components/participate-error.tsx` en `features/participate/__tests__/participate-error.test.tsx`: `role="alert"` con un mensaje comprensible y un botón "Reintentar" presente (el flujo lo cubre T013).
- [X] T024 [P] [US1] Test de `features/participate/components/participate-skeleton.tsx` en `features/participate/__tests__/participate-skeleton.test.tsx`: `aria-busy="true"` y esqueletos `data-skeleton` para `banner`, `title`, `subtitle`, 5 `line`, `video` y `carousel-title`.

### Implementation for User Story 1

- [X] T025 [US1] Implementar `features/participate/lib/split-steps.ts` con `splitSteps(html)`: usa `sanitizeRichText` de `@core/sanitize-rich-text`, extrae los `<p>` y descarta los vacíos (sin texto tras quitar `&nbsp;`, espacios y etiquetas), con un máximo de 3 y las etiquetas de `STEP_LABELS` (research R5). Depende de T010, T016 y T017.
- [X] T026 [US1] Implementar `features/participate/client.ts` (depende de T006, T015, T018, T025 y T008):
  - `fetchParticipateContent(): Promise<SectionState<ParticipateContent>>`, con la interfaz privada `RawParticipateResponse` de `contracts/participate-api.md`.
  - Reglas de estado de `data-model.md`. Nunca lanza.
- [X] T027 [P] [US1] Implementar `features/participate/actions.ts` (`"use server"`, `updateTag(PARTICIPATE_CONTENT_TAG)`). Depende de T022.
- [X] T028 [P] [US1] Implementar `shared/components/youtube-embed.tsx`: Server Component con `iframe` accesible, `loading` configurable (por defecto `"lazy"`) y `className` de medidas externo (research R7). Depende de T020.
- [X] T029 [US1] Implementar `features/participate/components/step-tabs.tsx` (`"use client"`) sobre `@/components/ui/tabs` (research R6). Depende de T019 y T011.
  - El contenido de cada panel es `RichText`.
  - El párrafo es un flex en columna con `gap-8`.
  - Los links se ven como botones píldora secundarios. El estilo exacto se mide en T052.
- [X] T030 [US1] Implementar `features/participate/components/participate-steps.tsx` con las medidas de research R12. Depende de T021, T028 y T029.
  - **Sección**: `py-4`, y `min-[992px]:py-14` y `xl:px-[162px]`.
  - **Columnas**: flex desde 992px, con `gap-[50px]` y `xl:gap-[138px]`; columna izquierda `w-[49%]`.
  - **Encabezados**: `h1` `headline-medium` y `headline-large` en ≥992px; subtítulo en color secundario con `pb-8`.
  - **Video**: `YoutubeEmbed` en `flex-1`, con `aspect-[0.79]`, `rounded-[12.7px]` y `min-[992px]:rounded-2xl`, y `loading="eager"`.
- [X] T031 [P] [US1] Implementar `features/participate/components/participate-skeleton.tsx` con `components/ui/skeleton`. Medidas: banner 370/210px, video 502/300px, radios de Angular (FR-012). Depende de T024.
- [X] T032 [P] [US1] Implementar `features/participate/components/participate-error.tsx`: `role="alert"` y `<RetryButton onRetry={retryParticipateContent} />`. Depende de T013, T023 y T027.
- [X] T033 [US1] Exportar desde `features/participate/index.ts`: `fetchParticipateContent`, `ParticipateSteps`, `ParticipateSkeleton`, `ParticipateError` y los tipos. Depende de T026 a T032.
- [X] T034 [US1] Crear `app/(public)/como-participar/page.tsx` con `export default async function ParticipatePage()`. Depende de T012 y T033.
  - Contenedor `mx-auto w-full max-w-[1440px] px-4 md:px-6 xl:px-12`, como en 003.
  - Estructura completa, en este orden (orden de Angular). T043 y T046 completan los huecos:
    ```text
    success → PageBanner + ParticipateSteps
    error   → ParticipateError
    <BannerCta variant="secondary" />   (siempre: success, error y empty)
    success → RelatedVideos             (solo con datos)
    <BannerCta variant="community" />   (siempre)
    ```
  - **empty**: solo los dos banners fijos.
- [X] T035 [US1] Crear `app/(public)/como-participar/loading.tsx` con `export default function ParticipateLoading()`, que renderiza `ParticipateSkeleton`. Depende de T033.

**Checkpoint**: la US1 funciona sola y pasa quickstart §3.

---

## Phase 4: Historia de Usuario 2 - Videos relacionados (Prioridad: P2)

**Objetivo**: carrusel "Quizás te interese" con tarjetas y un modal que
reproduce el video.

**Prueba independiente**: pulsar una tarjeta abre el modal con el video y
Escape lo cierra (quickstart §4).

### Tests for User Story 2 ⚠️

- [X] T036 [P] [US2] Test de `features/participate/components/video-card.tsx` en `features/participate/__tests__/video-card.test.tsx`:
  - Es un `button` accesible cuyo nombre incluye el título.
  - La miniatura es `/images/participate/video-1.png` en el índice 0 y `video-2.png` en el índice 1.
  - Muestra "Fecha de publicación: 27/12/2020" y, si `publishedAt` es `null`, no muestra la línea.
  - El título lleva `line-clamp-2` y hay un ícono SVG de reproducción.
- [X] T037 [P] [US2] Test de `features/participate/components/video-dialog.tsx` en `features/participate/__tests__/video-dialog.test.tsx`:
  - Con `video` no nulo se ve `role="dialog"` con el título y un iframe `embed/{videoId}`.
  - El botón "Cerrar" llama `onClose`.
  - Escape llama `onClose`.
  - Con `video={null}` no hay dialog ni iframe.
- [X] T038 [P] [US2] Test de `features/participate/components/related-videos.tsx` en `features/participate/__tests__/related-videos.test.tsx`:
  - Hay un `h2` "Quizás te interese" y N tarjetas para N videos.
  - Al hacer clic en la tarjeta 2 se abre el diálogo con su título.
  - Foco (FR-009): con el diálogo abierto, `document.activeElement` está dentro de `role="dialog"`; al cerrar con Escape, el foco vuelve al botón de la tarjeta 2.
  - Con `[]` no renderiza nada.

### Implementation for User Story 2

- [X] T039 [P] [US2] Implementar `features/participate/components/video-card.tsx`: miniatura por índice (`VIDEO_THUMBNAILS[index % 2]`), SVG de reproducción de `app-social-support-card`, título con `line-clamp-2` y fecha. Las medidas exactas se toman en T052. Depende de T036.
- [X] T040 [US2] Implementar `features/participate/components/video-dialog.tsx` (`"use client"`) con `@/components/ui/dialog`. Depende de T002, T028 y T037.
  - Controlado por `video: RelatedVideo | null` y `onClose`.
  - `max-w-[95vw]` y `w-[750px]`; título como encabezado del diálogo.
  - `YoutubeEmbed` de 350px de alto.
  - El contenido se desmonta al cerrar, lo que detiene el video (research R8, SC-004).
- [X] T041 [US2] Implementar `features/participate/components/video-carousel.tsx` (`"use client"`) con `swiper/react`, configuración `socialSwiperConfig` portada (research R9) y estado del video seleccionado; renderiza `VideoDialog`. Depende de T039 y T040.
  - Medidas del SCSS global de Angular (`@core/scss/base/_components.scss`, `.videos-social`):
    - **Slide debajo de 576px**: `width: 253px` (lo que exige `slidesPerView: "auto"`). Entre 576 y 767px, Angular no fija ancho; verificar en T052.
    - **Carrusel debajo de 768px**: `padding-right: 16px`, `margin-right: -16px` y `width: calc(100% + 16px)`, para que la tarjeta siguiente asome hasta el borde.
    - **Sección**: `padding-top` de 32px (56px desde 992px); el título lleva `margin-bottom` de 32px.
- [X] T042 [US2] Implementar `features/participate/components/related-videos.tsx`: Server Component con el `h2` "Quizás te interese" y `VideoCarousel`; devuelve `null` si la lista está vacía. Exportarlo desde `features/participate/index.ts`. Depende de T038 y T041.
- [X] T043 [US2] Renderizar `<RelatedVideos videos={state.data.relatedVideos} />` en `app/(public)/como-participar/page.tsx`, en la posición definida en T034 (solo en `success`, entre el banner `secondary` y el de comunidad). Depende de T034, T042 y T046.

**Checkpoint**: US1 + US2 completas.

---

## Phase 5: Historia de Usuario 3 - Banners de preguntas frecuentes y comunidad (Prioridad: P3)

**Objetivo**: banner azul "Respondemos tus dudas" y banner de comunidad,
visibles incluso con error.

### Tests for User Story 3 ⚠️

- [X] T044 [P] [US3] Ampliar `shared/components/__tests__/banner-cta.test.tsx` con `variant="secondary"`:
  - `h3` "Respondemos tus dudas" y el subtítulo literal de `data-model.md`.
  - El link "Preguntas frecuentes" con `href="/preguntas-frecuentes"`, sin `target="_blank"`.
  - Sin imagen.
  - Fondo `bg-brand-2`, título blanco y botón `bg-accent`.
  - `variant="community"` sigue igual.

### Implementation for User Story 3

- [X] T045 [US3] Agregar `SECONDARY_BANNER` a `shared/components/banner-cta.constants.ts` y la variante `secondary` a `shared/components/banner-cta.tsx`: link interno con `next/link`, esquema de color de research R10 y sin imagen. `community` queda sin cambios. Depende de T003 y T044.
- [X] T046 [US3] En `app/(public)/como-participar/page.tsx`, fuera de la rama de estados y en las posiciones definidas en T034: `<BannerCta variant="secondary" />` y `<BannerCta variant="community" />` (Historia 3, escenario 3). Depende de T034 y T045.

---

## Phase 6: Historia de Usuario 4 - SEO (Prioridad: P3)

### Tests for User Story 4 ⚠️

- [X] T047 [P] [US4] Test de la metadata en `app/(public)/como-participar/__tests__/metadata.test.ts`, mockeando `@features/participate` y `@shared/components/*`:
  - `title` "Como participar | Pasa La Posta".
  - `description` "Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.".
  - `alternates.canonical` `${SITE_URL}/como-participar`.
  - `openGraph` con `url` igual a la canónica, `type` "website" y `locale` "es_PE".
- [X] T048 [P] [US4] Ampliar `app/__tests__/sitemap.test.ts`: incluye `${SITE_URL}/como-participar`.

### Implementation for User Story 4

- [X] T049 [US4] Agregar `export const metadata: Metadata` en `app/(public)/como-participar/page.tsx` según el contrato de UI (FR-013), sin JSON-LD. Depende de T034 y T047.
- [X] T050 [US4] Agregar `/como-participar` (`changeFrequency: "monthly"`, `priority: 0.5`) en `app/sitemap.ts`. Depende de T048.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T051 [P] E2E en `e2e/como-participar.spec.ts` con Playwright (quickstart §4):
  - Hay un único `h1`, 3 pestañas y el iframe del video principal.
  - Al hacer clic en "2do. paso" cambia el texto sin pedidos de red nuevos.
  - Al hacer clic en la primera tarjeta del carrusel se abre `role="dialog"` con un iframe `embed/`; Escape lo cierra y el iframe desaparece.
  - No hay pedidos del navegador a `api.pasalaposta.com` (esperar `load` + 2 s, no `networkidle`).
- [X] T052 Medir en vivo contra `https://www.pasalaposta.com/como-participar` a 1440, 1024 y 375px, en tamaños y posiciones verticales relativas al banner. Incluye los estilos globales pendientes: `ngx-tabs`, `btn-secondary` de "Ver video", `.videos-social`, la tarjeta de video y el banner `secondary`. Ajustar las clases en `features/participate/components/*.tsx` y `shared/components/banner-cta.tsx` hasta tener diferencias de 4px o menos (FR-014, SC-002). Usar variantes arbitrarias `min-[Npx]:` en lugar de mezclarlas con `md:`, `lg:` o `xl:` (lección de 003).
- [X] T053 Correr `npm run lint` (cero warnings), `npx vitest run --coverage` (≥80% en `features/participate/**`, `features/about/**` y `shared/**`), `npx tsc --noEmit -p .` y `npx next build` (`/como-participar` sale estática con 1 h). Corregir lo que falle.
- [X] T054 Regresión de 003 (quickstart §6): los tests de `features/about` y el E2E `e2e/quienes-somos.spec.ts` contra el build pasan, y la paridad de `/quienes-somos` a 1440 y 375px sigue en 0px.
- [X] T055 Lighthouse mobile sobre el build (`npx lighthouse http://localhost:3100/como-participar --form-factor=mobile --only-categories=performance`), comparado contra producción. Anotar LCP y score, y sumarlo a la decisión pendiente de imágenes y videos de 003 (T046). No bloquea el cierre.
  - **Resultado 2026-09-23**: local score 75, LCP 21,0 s, FCP 0,8 s, TBT 30 ms, CLS 0,004. Producción Angular: score 37, LCP 31,8 s, FCP 5,8 s, TBT 660 ms, CLS 0,119. El LCP es el banner mobile, un WebP de 2,5 MB servido sin optimizar desde S3 (el de escritorio pesa 3,3 MB). Se suma a la decisión pendiente de imágenes de 003 (T046).

---

## Dependencies & Execution Order

### Dependencias entre fases

- **Setup (T001–T004)**: sin dependencias.
- **Foundational (T005–T016)**: bloquea todo. T014 cierra el refactor de 003
  y depende de T009 a T013.
- **US1 (T017–T035)**: depende de Foundational (incluye `extractYoutubeId`
  y `formatPublicationDate`, que usa el cliente T026).
- **US2 (T036–T043)**: sus componentes solo dependen de Foundational y T002.
  La integración T043 necesita T034 y T046.
- **US3 (T044–T046)**: depende de T003. T046 necesita T034.
- **US4 (T047–T050)**: T049 necesita T034.
- **Polish (T051–T055)**: al final.

### Dentro de cada historia

Tests (fallan) → utilidades → cliente → componentes → exports → página.

## Parallel Example

```text
# Foundational, en paralelo:
T005 youtube test | T007 date test | T011 rich-text | T012 page-banner | T013 retry-button | T015 types | T016 constants

# Tests de US1 + US2, juntos:
T017 split-steps | T018 client | T019 step-tabs | T020 youtube-embed | T036 video-card | T037 video-dialog
```

## Implementation Strategy

### MVP

Phase 1 → Phase 2 (incluye la regresión de 003) → US1 → validar quickstart
§3.

### Entrega incremental

US2 (carrusel y modal) → US3 (banners) → US4 (SEO) → Polish (paridad,
gates, regresión y Lighthouse).

## Notes

- Commit por tarea o grupo lógico, con conventional commits, cuando el
  usuario lo pida.
- `/preguntas-frecuentes` dará 404 hasta migrar esa feature; está
  documentado en la spec.
