---

description: "Task list for Página de Inicio (Home)"
---

# Tasks: Página de Inicio (Home)

**Input**: Documentos de diseño desde `/specs/001-pagina-inicio/`

**Prerrequisitos**: plan.md, spec.md, research.md, data-model.md, contracts/home-api.md, quickstart.md

**Tests**: obligatorios y bloqueantes (constitución, Principio VII — Strict TDD Mode activo). Cada historia de usuario escribe tests ANTES de la implementación y deben fallar primero.

**Organización**: las tareas están agrupadas por historia de usuario para permitir implementación y prueba independiente de cada una. Menú (toolbar/mobile) y footer quedan explícitamente fuera de esta lista de tareas — se migran como layout compartido en una feature separada (ver spec.md § Clarifications); aquí solo se construye lo que es contenido propio de `features/home`.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: puede ejecutarse en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: historia de usuario a la que pertenece (US1–US4)
- Cada tarea incluye la ruta de archivo exacta

## Phase 1: Setup (Infraestructura Compartida)

**Propósito**: inicializar el proyecto Next.js — actualmente no existe `package.json` en el repo (plan.md, research.md §6).

- [X] T001 Scaffoldear proyecto Next.js 16 (App Router, TypeScript `strict: true`, Tailwind CSS) en la raíz del repositorio, incluyendo los scripts de `package.json` (`dev`, `build`, `test`, `test:coverage`, `test:e2e`) que asume `quickstart.md`
- [X] T002 [P] Instalar y configurar shadcn/ui + Radix según constitución §2 (`components.json`, tema base)
- [X] T003 [P] Instalar dependencias de esta feature: `@tanstack/react-query`, `sonner`, `swiper`
- [X] T004 [P] Configurar ESLint + Prettier (constitución §12)
- [X] T005 [P] Configurar Vitest + React Testing Library con umbral de cobertura 80% (`vitest.config.ts`, constitución Principio VII)
- [X] T006 [P] Configurar Playwright (`playwright.config.ts`) para tests E2E
- [X] T007 [P] Configurar instrumentación de `@sentry/nextjs`
- [X] T008 [P] Crear `.env.local.example` con `NEXT_PUBLIC_API_URL`, `API_VERSION`, `SENTRY_DSN`/`NEXT_PUBLIC_SENTRY_DSN` (constitución §"Variables de Entorno")

**Checkpoint**: proyecto instalable y corriendo (`npm run dev` sirve una página en blanco) antes de continuar.

---

## Phase 2: Foundational (Prerrequisitos Bloqueantes)

**Propósito**: infraestructura núcleo que TODAS las historias de usuario necesitan.

**⚠️ CRÍTICO**: ninguna historia de usuario puede implementarse antes de completar esta fase.

- [X] T009 Implementar `core/http-client.ts` — cliente HTTP tipado único (constitución Principio IV), con manejo centralizado de errores no-2xx
- [X] T010 Crear `app/layout.tsx` raíz con estructura mínima (`<html>`, `<body>`, slots para menú/footer como placeholders — su contenido completo es responsabilidad de una feature de layout compartido separada, no de esta)
- [X] T011 [P] Crear `features/home/types.ts` con `Banner`, `Auction`, `CategoryFilter`, `Company`, `AccountActivation` y `SectionState<T>` per `data-model.md`
- [X] T012 [P] Crear `features/home/index.ts` como único punto de entrada público del módulo (constitución Principio II)

**Checkpoint**: fundación lista — las historias de usuario pueden implementarse (en orden de prioridad o en paralelo si hay más de un desarrollador).

---

## Phase 3: Historia de Usuario 1 - Ver la oferta de subastas al entrar al sitio (Prioridad: P1) 🎯 MVP

**Goal**: banners, los tres listados de subastas (destacadas, múltiples, sobre cerrado) y el CTA de registro visibles en `/` con sus estados de carga/vacío/datos.

**Prueba independiente**: cargar `/` sin sesión y verificar banner + 3 secciones de subastas + CTA de registro, cada una con datos o su estado vacío/skeleton correcto (spec.md Historia 1, FR-009, `quickstart.md` escenario 1).

### Tests for User Story 1 ⚠️

> Escribir estos tests PRIMERO, deben fallar antes de implementar.

- [X] T013 [P] [US1] Test unitario de estados carga/vacío/éxito de `features/home/components/auctions-section.tsx` en `features/home/__tests__/auctions-section.test.tsx`
- [X] T014 [P] [US1] Test unitario de `features/home/components/hero-banner.tsx` (con y sin banners) en `features/home/__tests__/hero-banner.test.tsx`
- [X] T015 [P] [US1] Test unitario de `features/home/client.ts` — mapeo de `HomeResponse` (contracts/home-api.md) a `SectionState<T>` en éxito y en error HTTP, en `features/home/__tests__/client.test.ts`
- [X] T016 [P] [US1] Test unitario de `features/home/components/register-cta.tsx` (con datos y en estado vacío/error) en `features/home/__tests__/register-cta.test.tsx` (FR-009)

### Implementation for User Story 1

- [X] T017 [US1] Implementar `features/home/client.ts` — `fetchHomeData()` contra `GET /home` (contracts/home-api.md) vía `core/http-client.ts`, con `fetch(..., { next: { revalidate: 60, tags: ['home-listings'] } })` (research.md §2), retornando `SectionState<T>` por sección, incluyendo el bloque `register` del contrato (depende de T009, T011)
- [X] T018 [P] [US1] Implementar `features/home/components/section-skeleton.tsx` usando `Skeleton` de shadcn/ui (research.md §5)
- [X] T019 [US1] Implementar `features/home/components/hero-banner.tsx` — Server Component, recibe `SectionState<Banner[]>` (depende de T011, T018)
- [X] T020 [US1] Implementar `features/home/components/auctions-section.tsx` — Server Component reutilizable para destacadas/múltiples/sobre-cerrado vía prop `kind: Auction['kind']`, con estado vacío "no hay subastas" (FR-002/003/004) y `target="_blank"` en el link `externalButtonUrl` cuando esté presente (FR-013) (depende de T011, T018)
- [X] T021 [US1] Implementar `features/home/components/register-cta.tsx` — Server Component, recibe el bloque `register` (título/subtítulo/texto de botón/URL) como `SectionState<HomeResponse['register']>` (FR-009) (depende de T011, T018)
- [X] T022 [US1] Implementar `app/page.tsx` — Server Component que llama `fetchHomeData()` (T017) y compone `hero-banner`, las 3 instancias de `auctions-section` y `register-cta` (depende de T017, T019, T020, T021)
- [X] T023 [US1] Verificar degradación por sección ante error de backend (FR-012) — cada sección muestra su propio estado de error sin bloquear el resto de la página

**Checkpoint**: Historia 1 completa y probable de forma independiente (`npm run dev`, ver `quickstart.md` escenario 1).

---

## Phase 4: Historia de Usuario 2 - Navegar el sitio desde el menú y filtrar por categoría (Prioridad: P1)

**Goal**: tabs de categorías funcionales (con el primero del backend como default, FR-005), navegación desde cualquier tarjeta hacia su detalle (FR-006), y cambio de tab sin recarga de documento (SC-005). El menú de navegación en sí (toolbar/mobile) NO es parte de esta feature (Clarifications) — solo se implementa lo que es contenido propio de la home.

**Prueba independiente**: cambiar de tab sin recarga de página y hacer clic en una tarjeta para verificar que navega al detalle correcto (spec.md Historia 2, `quickstart.md` escenario 2).

### Tests for User Story 2 ⚠️

- [X] T024 [P] [US2] Test unitario: `features/home/components/category-tabs.tsx` selecciona como activo el primer filtro recibido del backend sin valor hardcodeado (FR-005), y verifica que el cambio de tab no dispara una navegación de documento completo (SC-005), en `features/home/__tests__/category-tabs.test.tsx`
- [X] T025 [P] [US2] Test unitario: clic en tarjeta de subasta/empresa navega a la ruta de detalle correcta según `kind`/tipo, y que los links externos (`externalButtonUrl`) abren en pestaña nueva (FR-006, FR-013) en `features/home/__tests__/card-navigation.test.tsx`

### Implementation for User Story 2

- [X] T026 [P] [US2] Implementar `features/home/hooks/use-home-queries.ts` — hook TanStack Query para refetch de categorías/listado filtrado al cambiar de tab (depende de T009, T011)
- [X] T027 [US2] Implementar `features/home/components/category-tabs.tsx` (`"use client"`) — tabs + grilla de empresas para el tab "Empresas" (nota 2026-11-12: era carrusel `swiper/react`; Angular renderiza grilla en todos los anchos, research.md §1), tab por defecto = primero de la lista recibida del backend, cambio de tab actualiza contenido vía estado de cliente sin `<a>`/navegación de documento (FR-005, SC-005) (depende de T011, T026)
- [X] T028 [US2] Implementar navegación de tarjetas (FR-006) — `Link`/`router.push` hacia `/subastas/:id`, `/subastas-multiples/:id`, `/subastas-sobre-cerrado/:id`, o listado filtrado por empresa, y `target="_blank"` para `externalButtonUrl` (FR-013), dentro de `auctions-section.tsx` y `category-tabs.tsx` (depende de T020, T027)
- [X] T029 [US2] Integrar `category-tabs.tsx` en `app/page.tsx` (depende de T022, T027)

**Checkpoint**: Historias 1 y 2 funcionan de forma independiente.

---

## Phase 5: Historia de Usuario 3 - Acceder a información institucional y de soporte desde el footer (Prioridad: P2)

**Goal**: sección de marcas (logos de empresas asociadas) visible como contenido propio de la home. La navegación del footer en sí (links institucionales/legales) se valida contra el layout compartido cuando esa feature exista — no se implementa footer aquí (Clarifications).

**Prueba independiente**: hacer scroll y verificar que la sección de logos de empresas se renderiza con los datos del backend (spec.md Historia 3, `quickstart.md` escenario 3, acotado a la parte de contenido propio de esta feature).

### Tests for User Story 3 ⚠️

- [X] T030 [P] [US3] Test unitario de `features/home/components/brands-section.tsx` (con y sin empresas) en `features/home/__tests__/brands-section.test.tsx`

### Implementation for User Story 3

- [X] T031 [US3] Implementar `features/home/components/brands-section.tsx` — Server Component, recibe `SectionState<Company[]>` (depende de T011, T018)
- [X] T032 [US3] Integrar `brands-section.tsx` en `app/page.tsx` (depende de T022, T031)

**Checkpoint**: Historias 1, 2 y 3 funcionan de forma independiente.

---

## Phase 6: Historia de Usuario 4 - Confirmar la activación de cuenta al volver desde el email (Prioridad: P3)

**Goal**: detectar `?activated=<token>`, confirmar contra el backend, mostrar toast de éxito/error, y limpiar la URL (FR-010, FR-011).

**Prueba independiente**: entrar a `/` con token válido e inválido en la URL y verificar el toast y la limpieza de la URL (spec.md Historia 4, `quickstart.md` escenario 4).

### Tests for User Story 4 ⚠️

- [X] T033 [P] [US4] Test unitario del Server Action `activateAccount` (éxito/error, contracts/home-api.md) en `features/home/__tests__/actions.test.ts`
- [X] T034 [P] [US4] Test unitario de `features/home/components/account-activation-handler.tsx` (toast de éxito, toast de error, limpieza de URL) en `features/home/__tests__/account-activation-handler.test.tsx`
- [X] T035 [US4] Test E2E Playwright del flujo completo de activación (token válido e inválido) en `e2e/home-account-activation.spec.ts`

### Implementation for User Story 4

- [X] T036 [P] [US4] Implementar Server Action `activateAccount(token)` en `features/home/actions.ts` contra `POST /activate` (contracts/home-api.md) (depende de T009, T011)
- [X] T037 [US4] Implementar `features/home/components/account-activation-handler.tsx` (`"use client"`) — lee `?activated=` vía `useSearchParams`, llama `activateAccount`, muestra toast con `sonner`, limpia la URL con `router.replace('/')` (FR-010, FR-011) (depende de T036)
- [X] T038 [US4] Integrar `account-activation-handler.tsx` en `app/page.tsx` (depende de T022, T037)

**Checkpoint**: las 4 historias de usuario funcionan de forma independiente.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Propósito**: FR-014 (revalidación por inactividad) y SC-001 (rendimiento) son transversales a todas las secciones, no pertenecen a una sola historia; más validación final.

- [X] T039 [P] Implementar `features/home/hooks/use-revalidate-on-visible.ts` — revalida queries de TanStack Query al volver de inactividad prolongada, sin `location.reload()` (FR-014, research.md §3)
- [X] T040 [P] Test unitario de `use-revalidate-on-visible.ts` (simula `visibilitychange` + umbral) en `features/home/__tests__/use-revalidate-on-visible.test.ts`
- [X] T041 Integrar `use-revalidate-on-visible` en `app/page.tsx` o en un wrapper cliente de la home (depende de T022, T039)
- [ ] T042 Medir el tiempo hasta contenido visible de subastas en `/` (ej. Lighthouse CI o Web Vitals) y verificar que cumple SC-001 (<3s en conexión estándar)
- [X] T043 Ejecutar `npm run test:coverage` y verificar ≥80% de cobertura en `features/home/` (constitución Principio VII)
- [ ] T044 Ejecutar los 6 escenarios de `quickstart.md` manualmente y confirmar que pasan
- [X] T045 [P] Verificar Definición de Terminado (constitución §"SDD Migration Workflow"): sin `localStorage`, sin dependencias Angular-only, variables de entorno documentadas
- [X] T046 Configurar alias absolutos `@core/*`, `@shared/*`, `@features/*`, `@app/*` en `tsconfig.json` (`compilerOptions.paths` + `baseUrl`) y confirmar que no quedan imports relativos que atraviesen carpetas de nivel superior en `features/home`, `core`, `app` (constitución Principio VIII)
- [X] T047 Instalar `eslint-plugin-import` y agregar la regla `import/order` (alias antes que relativos, orden alfabético) en `eslint.config.mjs`; ejecutar `npx eslint --fix .` para reordenar imports existentes (constitución Principio VIII)
- [X] T048 Verificar que `npm run lint` pasa con cero *warnings* (no solo cero errores) en todo el repo (constitución Principio VIII)
- [X] T049 Agregar `export const metadata` (Next.js Metadata API) a `app/page.tsx` con `title`, `description`, `openGraph` y `alternates.canonical` (constitución Principio IX)
- [X] T050 Crear `app/sitemap.ts` (`MetadataRoute.Sitemap`) incluyendo la ruta `/` (constitución Principio IX)
- [X] T051 Crear `app/robots.ts` (`MetadataRoute.Robots`) permitiendo indexar `/` y bloqueando `/admin` (constitución Principio IX)

---

## Dependencies & Execution Order

### Dependencias de Fase

- **Setup (Fase 1)**: sin dependencias — puede arrancar de inmediato
- **Foundational (Fase 2)**: depende de Setup — BLOQUEA todas las historias de usuario
- **Historias de Usuario (Fase 3+)**: todas dependen de Foundational
  - US1 y US2 son P1 — se recomienda completarlas primero y en orden (US2 reutiliza `auctions-section.tsx` de US1 para navegación de tarjetas, T028)
  - US3 (P2) y US4 (P3) son independientes de US1/US2 salvo por compartir `app/page.tsx` como punto de integración
- **Polish (Fase 7)**: depende de que las historias que se quieran incluir estén completas; T039–T041 (FR-014) y T042 (SC-001) requieren que `app/page.tsx` ya exista (T022)

### Dependencias entre Historias

- **US1 (P1)**: sin dependencia de otras historias — es el MVP
- **US2 (P1)**: reutiliza `auctions-section.tsx` de US1 (T028 depende de T020) pero es probable de forma independiente si US1 ya está implementada
- **US3 (P2)**: independiente de US1/US2 salvo integración en `app/page.tsx`
- **US4 (P3)**: independiente de US1/US2/US3 salvo integración en `app/page.tsx`

### Oportunidades de Paralelismo

- Todas las tareas [P] de Setup (T002–T008) en paralelo
- T011 y T012 (Foundational) en paralelo tras T009/T010
- Tests de una misma historia marcados [P] en paralelo entre sí
- Con más de un desarrollador: tras Foundational, US1 y US2 pueden avanzar en paralelo (con cuidado en T028, que depende de ambas); US3 y US4 son completamente paralelizables entre sí y respecto a US1/US2

---

## Parallel Example: Historia de Usuario 1

```bash
# Tests de US1 en paralelo:
Task: "Test unitario de auctions-section.tsx en features/home/__tests__/auctions-section.test.tsx"
Task: "Test unitario de hero-banner.tsx en features/home/__tests__/hero-banner.test.tsx"
Task: "Test unitario de client.ts en features/home/__tests__/client.test.ts"
Task: "Test unitario de register-cta.tsx en features/home/__tests__/register-cta.test.tsx"

# Tras T017, componentes de US1 en paralelo:
Task: "Implementar section-skeleton.tsx en features/home/components/section-skeleton.tsx"
```

---

## Implementation Strategy

### MVP Primero (solo Historia 1)

1. Completar Fase 1: Setup
2. Completar Fase 2: Foundational (CRÍTICO)
3. Completar Fase 3: Historia de Usuario 1
4. **DETENER Y VALIDAR**: probar Historia 1 de forma independiente (`quickstart.md` escenario 1)
5. Demo/deploy si está listo

### Entrega Incremental

1. Setup + Foundational → base lista
2. + US1 → probar independiente → demo (¡MVP!)
3. + US2 → probar independiente → demo (navegación completa de la home)
4. + US3 → probar independiente → demo
5. + US4 → probar independiente → demo
6. Polish (FR-014 + SC-001 + cobertura + Definición de Terminado) → cierre del módulo

---

## Notes

- [P] = archivos distintos, sin dependencias pendientes
- [Story] mapea cada tarea a su historia de usuario para trazabilidad
- Los tests son obligatorios y deben escribirse y FALLAR antes de implementar (Strict TDD Mode, constitución Principio VII)
- Commitear después de cada tarea o grupo lógico
- Menú (toolbar/mobile) y footer completos quedan fuera de este `tasks.md` — pertenecen a una feature de layout compartido separada; aquí solo se referencian como dependencia externa (T010). FR-007/FR-008/SC-002 se cierran recién cuando esa feature exista.

## Corrección post-producción (2026-09-22)

El contrato de `contracts/home-api.md`/`data-model.md` era una
inferencia nunca confirmada contra el backend real, y causó runtime
errors en producción. Se corrigió contra respuestas reales confirmadas
con `curl` en QA: `contracts/home-api.md`, `data-model.md`,
`features/home/types.ts`, `features/home/client.ts`, todos los
componentes de `features/home/components/`, `category-tabs.tsx` (dejó
de re-fetchear por tab — las 4 listas ya vienen completas en
`/menu-filter/`), `use-revalidate-on-visible.ts` (dejó de depender de
TanStack Query, ahora usa `router.refresh()`), y todos los tests de
`features/home/__tests__/`. Ver `research.md` §7 para el detalle de las
decisiones de diseño tomadas. `npx tsc --noEmit`, `npm run lint` y
`npm run test -- --coverage` verdes al cierre de esta corrección.

## Fase 8: Paridad visual pixel-a-pixel con QA (2026-09-23)

**Propósito**: la home funcionaba (Fases 1–7) pero no se veía como
qa.pasalaposta.com — colores/tipografía de shadcn sin tokens de marca,
cards sin el diseño real, sin paridad mobile. Ver `research.md` §8
para el detalle completo de cada decisión.

- [X] T052 [P] Definir tokens de marca reales (`--color-primary`,
  `--color-foreground`, `--color-accent`, tipografía Rubik) en
  `app/globals.css`, verificados con `getComputedStyle` contra QA
- [X] T053 Reactivar `warranty_price`, `operation_state`, `visits`,
  `total_offers`, `participants`, `company.logo` en `AuctionItem`
  (`types.ts`, `client.ts`) — confirmados reales con `curl`, ver
  `data-model.md` y `contracts/home-api.md`
- [X] T054 Rediseñar `hero-banner.tsx` — carrusel `swiper/react` con
  autoplay/paginación/flechas reales (antes no era carrusel), fix del
  bug de Chromium `.swiper-wrapper` + `overflow`/`border-radius`, fix
  de autoplay reseteado por props inline, `banner.imageMobile`
  activado con toggle `sm:hidden`/`sm:block`
- [X] T055 [P] Reestilizar `auctions-section.tsx`/crear
  `auction-card.tsx` compartido — replica `.auction` de QA (badge de
  tiempo, corazón, tag, meta con íconos, precio, botón "Participar"),
  grilla a 4 columnas
- [X] T056 [P] Crear `filter-card.tsx` — card horizontal separada de
  `AuctionCard`, replica `.filter-card` de QA para
  seminuevos/siniestrados/subastas del día en `category-tabs.tsx`
- [X] T057 [P] Reestilizar `category-tabs.tsx` — barra de tabs con
  línea inferior 100% ancho, subrayado azul del tab activo,
  `flex-none` (no estirar tabs), `overflow-x-auto` para mobile,
  `CompaniesCarousel` rediseñado como `.category-box` de QA
- [X] T058 [P] Reestilizar `register-cta.tsx` — banner azul full-bleed
  con imagen (asset estático descargado de QA) en vez de caja gris
- [X] T059 [P] Reestilizar `brands-section.tsx` — logos a color (no
  grayscale), marquee infinito con `swiper/react` en vez de grid
  estático, mismo fix de autoplay que T054
- [X] T060 Agregar placeholder de imagen (`public/images/auction-placeholder.jpg`)
  para `mainImage` nulo en `auction-card.tsx`/`filter-card.tsx`
- [X] T061 Cambiar todas las `<Image>` de `next/image` en
  `features/home/components/` a `unoptimized` (sin `srcset`/proxy
  `/_next/image`, `src` directo)

**Checkpoint**: `npx tsc --noEmit` limpio, 51 tests de Vitest en verde,
verificado visualmente contra qa.pasalaposta.com con Claude-in-Chrome
al cierre de cada tarea de esta fase.
