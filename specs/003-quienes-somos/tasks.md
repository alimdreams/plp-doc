---

description: "Task list for 003-quienes-somos"
---

# Tasks: Página "Quiénes somos"

**Input**: Documentos de diseño en `specs/003-quienes-somos/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md,
contracts/about-api.md, quickstart.md

**Tests**: son OBLIGATORIOS (constitución Principio VII, Strict TDD). En
cada historia, los tests se escriben primero y deben FALLAR antes de
implementar.

**Referencia de paridad**: producción,
`https://www.pasalaposta.com/quienes-somos`, no QA.

**API**: el servidor llama directo a `https://api.pasalaposta.com/api`. El
navegador nunca llama a la API directamente (spec, Clarificación 2).

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: paralelizable (archivos distintos, sin dependencias pendientes).
- **[Story]**: US1, US2 o US3 según `spec.md`.

---

## Phase 1: Setup (Infraestructura Compartida)

**Propósito**: dependencias, assets y configuración.

- [X] T001 Instalar `sanitize-html`, `server-only` y `@types/sanitize-html` (dev) con `npm install sanitize-html server-only && npm install -D @types/sanitize-html` (el repo usa `package-lock.json`), que actualiza `package.json` (research.md R4).
- [X] T002 [P] Copiar `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/assets/images/about/about.jpg` a `public/images/about/about.jpg` (FR-004).
- [X] T003 [P] Copiar `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/assets/images/banner-cta/whatsapp-group.png` a `public/images/banner-cta/whatsapp-group.png` (FR-007).
- [X] T004 [P] Resolver el logo del JSON-LD (FR-011). Hallazgo al implementar: `https://www.pasalaposta.com/logo.png` responde 200 pero con el HTML de la SPA, no con una imagen, así que el logo de Angular ya estaba roto en producción. Tampoco hay un PNG del logo en los assets de Angular. Se usa el SVG existente `${SITE_URL}/images/logo/plp-primary-logo.svg` y no se crea `public/logo.png`.
- [X] T005 [P] Agregar `{ protocol: "https", hostname: "plp-statics.s3.amazonaws.com" }` a `images.remotePatterns` en `next.config.ts`, sin tocar el rewrite `/api-proxy/:path*` (research.md R5).
- [X] T006 [P] Agregar `"features/about/**/*.{ts,tsx}"` y `"shared/**/*.{ts,tsx}"` a `coverage.include` en `vitest.config.ts` (Principio VII).

---

## Phase 2: Foundational (Prerrequisitos Bloqueantes)

**Propósito**: contratos y utilidades de las que dependen las tres
historias.

**⚠️ CRÍTICO**: ninguna historia puede empezar antes de terminar esta fase.

- [X] T007 [P] Test en `core/__tests__/site-config.test.ts`: con `NEXT_PUBLIC_SITE_URL=""`, `SITE_URL` debe ser `"https://www.pasalaposta.com"`; con `"https://x.test"`, debe ser ese valor. Usar `vi.stubEnv` + `vi.resetModules` (research.md R8).
- [X] T008 Cambiar `??` por `||` en `core/site-config.ts` para que T007 pase (depende de T007).
- [X] T009 [P] Crear `core/section-state.ts` con `export type SectionState<T> = | { status: "loading" } | { status: "empty" } | { status: "error"; error: string } | { status: "success"; data: T };`, movido tal cual de `features/home/types.ts` (research.md R9).
- [X] T010 Reemplazar la definición de `SectionState` en `features/home/types.ts` por `import type { SectionState } from "@core/section-state";` + `export type { SectionState };`. El `import` es necesario porque `HomeData`, en el mismo archivo, usa `SectionState<...>`; una re-exportación sola no lo deja disponible en el archivo. Después, correr `pnpm vitest run features/home features/layout` para confirmar que no hay regresiones (depende de T009).
- [X] T011 [P] Crear `features/about/types.ts` con `AboutContent` y `AboutPhilosophy` según `data-model.md`:
  - `bannerDesktop: string | null`, `bannerMobile: string | null`, `title: string | null`.
  - `descriptionHtml: string` ("Saneado (R4); `""` si falta").
  - `philosophy: AboutPhilosophy | null` ("`null` si faltan título y descripción").
  - `AboutPhilosophy { title: string | null; descriptionHtml: string; photo: string | null }`.
- [X] T012 [P] Test en `features/about/__tests__/sanitize-rich-text.test.ts`:
  - Elimina `<script>`, `onclick`, `style` y `class`, y descarta `href="javascript:..."`.
  - Conserva `p`, `br`, `span`, `strong`, `b`, `em`, `i`, `u`, `ul`, `ol`, `li`, `blockquote` y `a[href]` con esquemas `http`, `https` y `mailto`.
  - Agrega `rel="noopener noreferrer"` a los `a`.
  - Decodifica entidades sin romperlas (`naci&oacute;` se ve como "nació").
  - Usar como fixture el `about_us_description` real de `contracts/about-api.md`.
  - Agregar `vi.mock("server-only", () => ({}))`: el paquete lanza un error fuera del entorno de servidor de React, y jsdom es ese caso. El mismo mock va en T015, que importa el cliente, y este importa el limpiador.
- [X] T013 Implementar `features/about/lib/sanitize-rich-text.ts` con `sanitizeRichText(html: string | null | undefined): string` sobre `sanitize-html` y la allowlist de research.md R4. Debe devolver `""` para null o undefined. La primera línea del archivo es `import "server-only";`, para que el build falle si un Client Component lo importa (depende de T001, T012).
- [X] T014 [P] Crear `features/about/index.ts` como único punto de entrada público (Principio II). Se completa en cada historia.

**Checkpoint**: `pnpm vitest run core features/about features/home features/layout` en verde.

---

## Phase 3: Historia de Usuario 1 - Conocer a la empresa (Prioridad: P1) 🎯 MVP

**Objetivo**: `/quienes-somos` muestra el banner, el bloque "Quiénes somos"
y la filosofía con datos de producción, más los estados de carga y de error
con reintento.

**Prueba independiente**: con `pnpm dev`, abrir `/quienes-somos` a 1440px y
375px y verificar que se ven los tres bloques con el contenido del backend
(quickstart §3). Con la API caída, debe verse el error con "Reintentar"
(quickstart §5).

### Tests for User Story 1 ⚠️

- [X] T015 [P] [US1] Test del cliente en `features/about/__tests__/client.test.ts`, mockeando `@core/http-client`:
  - Llama `httpClient.get("/about-us/1/", { next: { revalidate: 3600, tags: ["about-content"] } })`.
  - Mapea el payload real a `AboutContent` y sanea ambas descripciones.
  - Si falta un banner, usa el otro.
  - `philosophy` es `null` si faltan título y descripción.
  - Da `success` si hay al menos uno de: `title`, `descriptionHtml` no vacío o `philosophy` no nula. Incluye un caso solo con filosofía.
  - Da `empty` si no hay título, descripción ni filosofía.
  - Da `error` ante un fallo HTTP o de red, o si el cuerpo no es un objeto.
  - Ignora `page_title`, `icons` y `register`.
- [X] T016 [P] [US1] Test de `features/about/components/about-hero.tsx` en `features/about/__tests__/about-hero.test.tsx`: (revisado al implementar) usa `<picture>` con `<source media="(min-width: 992px)">` para escritorio y un solo `<img>` mobile con `fetchpriority="high"` (research.md R5); ambas con la URL de respaldo si una falta; no renderiza nada si faltan las dos.
- [X] T017 [P] [US1] Test de `features/about/components/about-intro.tsx` en `features/about/__tests__/about-intro.test.tsx`:
  - Un único `h1` con `title` y la descripción renderizada como HTML (párrafos presentes).
  - Imagen `/images/about/about.jpg`.
  - Omite el `h1` si `title` es null.
  - Devuelve `null` si faltan tanto `title` como `descriptionHtml` (caso solo filosofía).
- [X] T018 [P] [US1] Test de `features/about/components/about-philosophy.tsx` en `features/about/__tests__/about-philosophy.test.tsx`: `h2` con el título, la descripción y la foto; omite la imagen si `photo` es null; devuelve `null` si `philosophy` es null.
- [X] T019 [P] [US1] Test de `features/about/components/about-error.tsx` y `about-retry-button.tsx` en `features/about/__tests__/about-error.test.tsx`: muestra `role="alert"` con un mensaje comprensible. Al pulsar "Reintentar" llama primero `retryAboutContent()` (mock de `../actions`) y, cuando resuelve, `router.refresh()` (mock de `next/navigation`), sin invocar `fetch` desde el cliente. Mientras la action corre, el botón queda deshabilitado.
- [X] T020 [P] [US1] Test de `features/about/actions.ts` en `features/about/__tests__/actions.test.ts`: `retryAboutContent()` llama `updateTag("about-content")` exactamente una vez (mock de `next/cache`) (research.md R3).
- [X] T021 [P] [US1] Test de `features/about/components/about-skeleton.tsx` en `features/about/__tests__/about-skeleton.test.tsx`: renderiza esqueletos para el banner, el título, 5 líneas de texto y la imagen, con `aria-busy="true"`.

### Implementation for User Story 1

- [X] T022 [US1] Implementar `features/about/client.ts`:
  - `fetchAboutContent(): Promise<SectionState<AboutContent>>`, con la interfaz privada `RawAboutResponse` de `contracts/about-api.md` y el mapper.
  - Usa `revalidate: 3600` y la tag `about-content`.
  - Nunca lanza.
  - Depende de T009, T011, T013 y T015.
- [X] T023 [P] [US1] Implementar `features/about/components/rich-text.tsx`: Server Component que recibe HTML ya saneado y lo renderiza con `dangerouslySetInnerHTML` y la tipografía del sitio. Estilos: `text-justify`, color secundario, body-medium en mobile y body-large en ≥992px, con valores medidos en producción (research.md R10). Depende de T013.
- [X] T024 [P] [US1] Implementar `features/about/components/about-hero.tsx` (revisado al implementar): `<picture>` con `getImageProps`, corte en 992px, `rounded-2xl` en mobile y `min-[992px]:rounded-3xl` (FR-003), y `fetchPriority="high"` en el `<img>` (research.md R5). Depende de T005 y T016.
- [X] T025 [US1] Implementar `features/about/components/about-intro.tsx` (FR-004, FR-005, research.md R10). Depende de T023 y T017.
  - **Mobile**: columna con `gap-14`; imagen `aspect-square rounded-3xl`.
  - **≥992px**: tarjeta `rounded-[32px]` con fondo neutro, padding 80px/82px, `flex-row-reverse`, `gap-20` e `items-center`; imagen `aspect-[0.8] w-auto`.
  - **Texto**: ancho máximo 55%.
- [X] T026 [US1] Implementar `features/about/components/about-philosophy.tsx`: padding vertical de 32px en mobile y 56px en ≥992px, con la imagen al lado (FR-006). Paridad con `caption-with-image` de Angular. Depende de T023 y T018.
- [X] T027 [P] [US1] Implementar `features/about/components/about-skeleton.tsx` con `components/ui/skeleton`. Medidas: banner 370px de alto en escritorio y 210px en mobile; imagen 500×473px con radio de 32px (FR-009). Depende de T021.
- [X] T028 [US1] Implementar, según FR-009 y research.md R3 (depende de T019 y T020):
  - `features/about/actions.ts` (`"use server"`), con `export async function retryAboutContent() { updateTag("about-content"); }`.
  - `features/about/components/about-retry-button.tsx` (`"use client"`): usa `useTransition`, `await retryAboutContent()` y luego `router.refresh()`; el botón queda deshabilitado mientras `isPending`.
  - `features/about/components/about-error.tsx`: Server Component con `role="alert"`.
- [X] T029 [US1] Exportar desde `features/about/index.ts`: `fetchAboutContent`, `AboutHero`, `AboutIntro`, `AboutPhilosophy`, `AboutSkeleton`, `AboutError` y los tipos. Depende de T022 a T028.
- [X] T030 [US1] Crear `app/(public)/quienes-somos/page.tsx`: Server Component `async` que llama `fetchAboutContent()` y renderiza según el estado (FR-001, FR-002, FR-012). Solo importa de `@features/about`. Depende de T029.
  - **success**: `AboutHero`, `AboutIntro` y `AboutPhilosophy`.
  - **error**: `AboutError`.
  - **empty**: nada del bloque.
  - Contenedor `max-w-[1344px]`, como la home.
- [X] T031 [US1] Crear `app/(public)/quienes-somos/loading.tsx`, que renderiza `AboutSkeleton` (FR-009). Depende de T029.

**Checkpoint**: la US1 funciona sola; se completan quickstart §3 y §5.

---

## Phase 4: Historia de Usuario 2 - Unirse a la comunidad de WhatsApp (Prioridad: P2)

**Objetivo**: banner de comunidad reutilizable, visible siempre antes del
footer, incluso si la API falla.

**Prueba independiente**: en `/quienes-somos`, el banner muestra el título,
el subtítulo, la imagen y "Click aquí", que abre el canal en una pestaña
nueva. Con la API caída sigue visible.

### Tests for User Story 2 ⚠️

- [X] T032 [P] [US2] Test de `shared/components/banner-cta.tsx` en `shared/components/__tests__/banner-cta.test.tsx` con `variant="community"`:
  - `h3` con "Únete a nuestra comunidad de WhatsApp!".
  - Subtítulo "Tu número y datos personales permanecerán ocultos y en estricta confidencialidad".
  - Imagen `/images/banner-cta/whatsapp-group.png`.
  - Link "Click aquí" con `href="https://whatsapp.com/channel/0029Va9suSRLY6d6iCnCLm0u"`, `target="_blank"` y `rel="noopener noreferrer"`.

### Implementation for User Story 2

- [X] T033 [P] [US2] Crear `shared/components/banner-cta.constants.ts` con `COMMUNITY_BANNER` (valores literales de la tabla CommunityBannerContent en `data-model.md`).
- [X] T034 [US2] Implementar `shared/components/banner-cta.tsx` (Server Component, `variant: "community"`). Mismo lenguaje visual que `features/home/components/register-cta.tsx`: fondo, `rounded-3xl`, imagen decorativa con `alt=""`. Padding vertical de 48px en ≥992px según el SCSS de Angular `&.community`; el resto de medidas se toma de producción. Depende de T003, T032 y T033.
- [X] T035 [US2] Renderizar `<BannerCta variant="community" />` en `app/(public)/quienes-somos/page.tsx`, después del bloque de contenido y fuera de la rama de estados, para que siga visible con error o vacío (Historia 2, escenario 3). Depende de T030 y T034.

**Checkpoint**: US1 + US2 completas.

---

## Phase 5: Historia de Usuario 3 - SEO y datos estructurados (Prioridad: P3)

**Objetivo**: metadata propia, JSON-LD de Organization y entrada en el
sitemap (FR-010, FR-011, Principio IX).

**Prueba independiente**: pasa quickstart §4 (`curl` sin JavaScript).

### Tests for User Story 3 ⚠️

- [X] T036 [P] [US3] Test de `features/about/json-ld.ts` en `features/about/__tests__/json-ld.test.ts`:
  - `buildOrganizationJsonLd()` devuelve `@context` `https://schema.org`, `@type` `Organization`, `name` "Pasa la Posta", `url` `${SITE_URL}/quienes-somos`, `logo` `${SITE_URL}/images/logo/plp-primary-logo.svg` y un `sameAs` con las 5 URLs de `SchemaService.addAboutUsSchema`: facebook `pasalaposta/`, instagram `pasalaposta.pe/`, linkedin `pasa-la-posta/`, youtube `UCou04Tw1YtMaD3_Bz62IswA` y tiktok `@subastas.pasalaposta`.
  - `serializeJsonLd()` reemplaza `<` por `<`.
- [X] T037 [P] [US3] Test en `app/__tests__/sitemap.test.ts`: `sitemap()` incluye `${SITE_URL}/quienes-somos`.
- [X] T038 [P] [US3] Test de la metadata en `app/(public)/quienes-somos/__tests__/metadata.test.ts`:
  - `title` "Quienes somos | Pasa La Posta".
  - `description` "Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.".
  - `alternates.canonical` `${SITE_URL}/quienes-somos`.
  - `openGraph` con `url` igual a la canónica, `type` "website" y `locale` "es_PE".

### Implementation for User Story 3

- [X] T039 [US3] Implementar `features/about/json-ld.ts` con `buildOrganizationJsonLd()` y `serializeJsonLd()`, y exportarlos desde `features/about/index.ts` (research.md R7). Depende de T036 y T008.
- [X] T040 [US3] Agregar `export const metadata: Metadata` en `app/(public)/quienes-somos/page.tsx` según `contracts/about-api.md` (contrato de UI), y el `<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildOrganizationJsonLd()) }} />` (FR-010, FR-011). Depende de T030, T038 y T039.
- [X] T041 [US3] Agregar la entrada `/quienes-somos` (`changeFrequency: "monthly"`, `priority: 0.5`) en `app/sitemap.ts`. Depende de T037.

**Checkpoint**: las tres historias completas.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T042 [P] Smoke E2E en `e2e/quienes-somos.spec.ts` con Playwright: carga `/quienes-somos`, hay un único `h1` y es visible, existe `script[type="application/ld+json"]` y el link "Click aquí" apunta al canal de WhatsApp. Seguir el estilo de `e2e/layout-navigation.spec.ts`.
- [X] T043 Medir en vivo contra `https://www.pasalaposta.com/quienes-somos` a 1440px y 375px con `getBoundingClientRect()` y `getComputedStyle()`: tipografías, colores `--bg-neutral`/`--txt-secondary` y espaciados. Ajustar las clases en `features/about/components/*.tsx` y `shared/components/banner-cta.tsx` hasta tener diferencias de 4px o menos por bloque (FR-013, SC-002, research.md R10).
- [X] T044 [P] Verificar en DevTools > Network que "Reintentar" no genera peticiones del navegador a `api.pasalaposta.com` (quickstart §5, FR-002).
- [X] T045 Correr `pnpm lint` (cero warnings), `pnpm vitest run --coverage` (≥80% en statements y branches para `features/about/**` y `shared/**`) y `pnpm build`, y corregir lo que falle (Principios VII y VIII).
- [ ] T046 Ejecutar quickstart.md §1 a §7 completo y anotar en el PR que el fix de `SITE_URL` (T008) también corrige la canónica de la home.
  - Medir SC-003 sobre el build de producción, no sobre `pnpm dev`: `pnpm build && pnpm start` y luego `npx lighthouse http://localhost:3000/quienes-somos --form-factor=mobile --only-categories=performance`.
  - Criterio: LCP de 2,5 s o menos. Anotar el valor en el PR.
  - **Resultado 2026-09-23 (PENDIENTE)**: score 80-81, LCP 5,3-5,5 s, FCP 0,8 s, CLS 0,004, TBT 10 ms. Producción Angular con la misma configuración: score 45, LCP 16,5 s. El LCP es el banner mobile, un PNG de 422 KB servido sin optimizar desde S3. SC-003 no se cumple mientras las imágenes se sirvan sin optimizar; requiere decisión.

---

## Dependencies & Execution Order

### Dependencias entre fases

- **Setup (T001–T006)**: sin dependencias.
- **Foundational (T007–T014)**: depende de T001 (para T013). Bloquea todas
  las historias.
- **US1 (T015–T031)**: depende de Foundational.
- **US2 (T032–T035)**: los componentes solo dependen de Setup (T003), así
  que se pueden hacer en paralelo con US1. La integración T035 requiere
  T030.
- **US3 (T036–T041)**: T036 a T039 y T041 solo dependen de Foundational
  (T008). T040 requiere T030.
- **Polish (T042–T046)**: después de las tres historias.

### Dentro de cada historia

Primero los tests, que deben fallar. Después, en este orden: tipos y
cliente, componentes, exportación en `index.ts` y composición en `page.tsx`.

## Parallel Example: User Story 1

```text
# Todos los tests de US1 juntos:
T015 client.test.ts | T016 about-hero | T017 about-intro | T018 about-philosophy | T019 about-error | T021 about-skeleton

# Luego, componentes independientes:
T023 rich-text | T024 about-hero | T027 about-skeleton
```

## Parallel Example: US2 + US3 junto a US1

```text
T032 + T033 (banner-cta)   ‖   T036 + T037 + T038 (tests SEO)   ‖   T022 (client US1)
```

## Implementation Strategy

### MVP (solo US1)

1. Phase 1 y Phase 2.
2. Phase 3 (US1). Validar quickstart §3 y §5.
3. En este punto ya se puede hacer una demo de la página con su contenido
   real.

### Entrega incremental

1. Agregar US2 (banner de comunidad): mismo componente para las siguientes
   páginas estáticas.
2. Agregar US3 (SEO): la página ya se puede indexar.
3. Polish: paridad medida contra producción y gates de lint, cobertura y
   build.

## Notes

- Todo `[P]` toca archivos distintos.
- Cada historia se puede verificar sola.
- Hacer commit por tarea o grupo lógico, con conventional commits.
- Deuda anotada, fuera de esta feature: migrar `register-cta.tsx` de home a
  `shared/components/banner-cta.tsx` (research.md R6).
