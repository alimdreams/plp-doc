---

description: "Task list for Layout Compartido (Header, Menú, Footer)"
---

# Tasks: Layout Compartido (Header, Menú, Footer)

**Input**: Documentos de diseño desde `/specs/002-layout-compartido/`

**Prerrequisitos**: plan.md, spec.md, research.md, data-model.md, contracts/layout-api.md, quickstart.md

**Tests**: obligatorios y bloqueantes (constitución, Principio VII — Strict TDD Mode activo). Cada historia de usuario escribe tests ANTES de la implementación y deben fallar primero.

**Organización**: las tareas están agrupadas por historia de usuario para permitir implementación y prueba independiente de cada una.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: puede ejecutarse en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: historia de usuario a la que pertenece (US1–US4)
- Cada tarea incluye la ruta de archivo exacta

## Phase 1: Setup (Infraestructura Compartida)

**Propósito**: assets y dependencias nuevas que esta feature necesita y `001-pagina-inicio` no instaló.

- [X] T001 [P] Exportar los dos logos (`plp-primary-logo`, `plp-secondary-logo`) como SVG estáticos en `public/images/logo/` (research.md §5 — reemplazan `mat-icon svgIcon`)
- [X] T002 [P] Verificar que `zustand` está en `package.json` (constitución Principio I); instalarlo si falta — primera feature de este repo que lo usa (research.md §1)

**Checkpoint**: assets y dependencias listas antes de continuar.

---

## Phase 2: Foundational (Prerrequisitos Bloqueantes)

**Propósito**: infraestructura núcleo que TODAS las historias de usuario necesitan.

**⚠️ CRÍTICO**: ninguna historia de usuario puede implementarse antes de completar esta fase.

- [X] T003 [P] Crear `features/layout/types.ts` con `NavItem`, `SubmenuCategory`, `FooterLink`, `SocialNetwork` per `data-model.md` (sin `SectionState` para estos — son constantes estáticas, research.md §8)
- [X] T004 [P] Crear `features/layout/constants.ts` con `NAV_ITEMS` (9 ítems, 2 con `submenu`), `FOOTER_LINKS` (6 institucionales + 4 de políticas), `SOCIAL_NETWORKS` (5 redes), `WHATSAPP_URL` y su texto de invitación — todos los valores confirmados contra el código fuente real (research.md §7, §8, §9); usar el mapeo de rutas del navbar DESKTOP para "Vehículos seminuevos"/"Vehículos siniestrados" en AMBOS casos (fix del bug del origen, research.md §7)
- [X] T005 Crear `features/layout/stores/use-layout-menu-store.ts` — store Zustand con `isMenuOpen: boolean`, `activeDropdownId: string | null`, `activeMobileSubmenuId: string | null`, y sus acciones (`openMenu`/`closeMenu`/`setActiveDropdown`/`setActiveMobileSubmenu`) per `data-model.md` § LayoutMenuState (depende de T002)
- [X] T006 [P] Crear `features/layout/index.ts` como único punto de entrada público (constitución Principio II)

**Checkpoint**: fundación lista — las historias de usuario pueden implementarse.

---

## Phase 3: Historia de Usuario 1 - Navegar el sitio desde el header en escritorio (Prioridad: P1) 🎯 MVP

**Goal**: header fijo con logo/buscador/redes/botones de sesión/menú de 9 ítems visible en toda página en viewport de escritorio, con mega-menú funcional en "Subastas"/"Vehículos" y buscador con resultados navegables.

**Prueba independiente**: cargar cualquier ruta en viewport de escritorio y verificar cada elemento del header, el mega-menú de las 2 opciones que lo tienen, y una búsqueda con y sin resultados (spec.md Historia 1, `quickstart.md` escenarios 1-2).

### Tests for User Story 1 ⚠️

> Escribir estos tests PRIMERO, deben fallar antes de implementar.

- [X] T007 [P] [US1] Test unitario de `features/layout/components/nav-menu.tsx` — renderiza los 9 ítems, despliega mega-menú en "Subastas" (2 categorías)/"Vehículos" (3 categorías) sin navegar, resalta la ruta activa (FR-005, FR-006) en `features/layout/__tests__/nav-menu.test.tsx`
- [X] T008 [P] [US1] Test unitario de `features/layout/components/header-search.tsx` — estados `idle`/`loading`/`empty`/`error`/`success`, debounce, mensaje "Sin resultados" en `features/layout/__tests__/header-search.test.tsx`
- [X] T009 [P] [US1] Test unitario de `features/layout/client.ts` — `searchAuctions(query)` mapea `RawAuctionItem[]` (reusa el mapper de `features/home/client.ts`) a `SectionState<AuctionItem[]>` en éxito/vacío/error HTTP, en `features/layout/__tests__/client.test.ts`
- [X] T010 [P] [US1] Test unitario de `features/layout/components/social-networks.tsx` — 5 íconos, cada uno `target="_blank"` con la URL real (research.md), en `features/layout/__tests__/social-networks.test.tsx`

### Implementation for User Story 1

- [X] T011 [US1] Implementar `features/layout/client.ts` — `searchAuctions(query: string)` contra `GET /search/?search=<query>` (contracts/layout-api.md) vía `core/http-client.ts`, reusando `AuctionItem`/mapper de `features/home` (depende de T003, T009)
- [X] T012 [P] [US1] Implementar `features/layout/components/social-networks.tsx` — 5 íconos SVG inline (`lucide-react` v1.x de este proyecto no incluye íconos de marca, ver research.md addendum), `target="_blank"` (depende de T004, T010)
- [X] T013 [US1] Implementar `features/layout/components/header-search.tsx` (`"use client"`) — input controlado + lista de resultados (research.md §5 addendum, no `Autocomplete` de `@base-ui/react` — decisión de simplificación), debounce 500ms, estados `idle`/`loading`/`empty`/`error`/`success` (FR-003, FR-015, research.md §3) (depende de T011, T008)
- [X] T014 [US1] Implementar `features/layout/components/nav-menu.tsx` (`"use client"`) — 9 ítems, mega-menú de "Subastas"/"Vehículos" reusando el patrón `.category-box` de `features/home`, resaltado de ruta activa vía `usePathname` (FR-004, FR-005, FR-006, research.md §4) (depende de T004, T005, T007)
- [X] T015 [US1] Implementar `features/layout/hooks/use-scroll-header.ts` — sticky/hide-on-scroll con umbral `154px` y ocultamiento direccional (research.md §2) (depende de T003)
- [X] T016 [US1] Implementar `features/layout/components/site-header.tsx` — compone logo (linkeado a `/`)/`header-search`/`social-networks`/botones "Ingresar"-"¡Regístrate ya!"/`nav-menu` para desktop, usa `use-scroll-header` (FR-001, FR-002, FR-004) (depende de T012, T013, T014, T015)
- [X] T017 [US1] Cerrar mega-menú automáticamente al navegar y bloquear scroll de fondo mientras está abierto (FR-010, FR-011) — dentro de `nav-menu.tsx` y `use-layout-menu-store.ts` (depende de T005, T014)

**Checkpoint**: Historia 1 completa y probable de forma independiente (`npm run dev`, ver `quickstart.md` escenarios 1-2).

---

## Phase 4: Historia de Usuario 2 - Navegar el sitio desde el menú en mobile (Prioridad: P1)

**Goal**: header adaptado a mobile (logo/hamburger/buscador) y menú full-screen con las mismas 9 opciones + submenú propio + accesos rápidos + redes sociales.

**Prueba independiente**: reducir el viewport, abrir el menú desde el hamburger, navegar (incluyendo las 2 opciones con submenú), y cerrarlo (spec.md Historia 2, `quickstart.md` escenario 3).

### Tests for User Story 2 ⚠️

- [X] T018 [P] [US2] Test unitario de `features/layout/components/mobile-menu.tsx` — abre/cierra desde el store, muestra las 9 opciones, despliega submenú de "Subastas"/"Vehículos" con botón "← Regresar", usa las MISMAS rutas que el desktop para "Vehículos seminuevos"/"Vehículos siniestrados" (fix del bug del origen, research.md §7) en `features/layout/__tests__/mobile-menu.test.tsx`
- [X] T019 [P] [US2] Test unitario: header en viewport mobile NO muestra redes sociales ni botones de sesión directamente (FR-007) en `features/layout/__tests__/site-header.test.tsx`

### Implementation for User Story 2

- [X] T020 [US2] Implementar `features/layout/components/mobile-menu.tsx` (`"use client"`) — overlay full-screen, logo + botón "Cerrar", 9 opciones, vista de submenú vía `activeMobileSubmenuId` del store (NO query params, research.md §4), accesos rápidos (Apoyo social/Contacto/Blog vía `contact-shortcuts.tsx`) + `social-networks` bajo "Visítanos" (FR-008, FR-009) (depende de T004, T005, T012, T018)
- [X] T021 [US2] Adaptar `site-header.tsx` para viewport mobile — logo + ícono hamburger (dispara `openMenu` del store) + `header-search`, sin redes/botones de sesión directos (FR-007) (depende de T016, T019)
- [X] T022 [US2] Cerrar menú mobile automáticamente al navegar y bloquear scroll de fondo mientras está abierto (FR-010, FR-011) — mismo mecanismo que T017, dentro de `mobile-menu.tsx` (depende de T005, T020)

**Checkpoint**: Historias 1 y 2 funcionan de forma independiente, en desktop y mobile.

---

## Phase 5: Historia de Usuario 3 - Acceder a información institucional desde el footer (Prioridad: P2)

**Goal**: footer visible en toda página con logo, 6 links institucionales, 4 de políticas/legal, RUC, y redes sociales.

**Prueba independiente**: hacer scroll hasta el footer en cualquier ruta y verificar cada link (spec.md Historia 3, `quickstart.md` escenario 5).

### Tests for User Story 3 ⚠️

- [X] T023 [P] [US3] Test unitario de `features/layout/components/site-footer.tsx` — 6 links institucionales + 4 de políticas con sus hrefs reales, "Preguntas frecuentes" en negrita (`emphasized`), texto de RUC exacto, redes sociales, en `features/layout/__tests__/site-footer.test.tsx`

### Implementation for User Story 3

- [X] T024 [US3] Implementar `features/layout/components/site-footer.tsx` — Server Component, logo + `FOOTER_LINKS` agrupados por `group` + texto de RUC exacto (`"RUC: 20600509781 - PROFIT SOLUTIONS SOCIEDAD ANONIMA CERRADA - PROFIT SOLUTIONS S.A.C."`) + `social-networks` (FR-012) — una sola instancia responsive, no duplicada (research.md §10, a verificar visualmente contra QA) (depende de T004, T012, T023)

**Checkpoint**: Historias 1, 2 y 3 funcionan de forma independiente.

---

## Phase 6: Historia de Usuario 4 - Contactar por WhatsApp desde cualquier página (Prioridad: P3)

**Goal**: widget flotante de WhatsApp visible en toda página y posición de scroll.

**Prueba independiente**: cargar cualquier ruta, en cualquier posición de scroll, y verificar que el widget es visible y navega al chat correcto (spec.md Historia 4, `quickstart.md` escenario 6).

### Tests for User Story 4 ⚠️

- [X] T025 [P] [US4] Test unitario de `features/layout/components/whatsapp-widget.tsx` — link a `https://wa.me/51969606368`, texto "¡Hola! Estoy aquí para ayudarte.", `target="_blank"` en `features/layout/__tests__/whatsapp-widget.test.tsx`

### Implementation for User Story 4

- [X] T026 [US4] Implementar `features/layout/components/whatsapp-widget.tsx` — Server Component, `<a>` fijo (`position: fixed`) a `WHATSAPP_URL` (FR-013) (depende de T004, T025)

**Checkpoint**: las 4 historias de usuario funcionan de forma independiente.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Propósito**: integración final en el layout raíz y cierre de los placeholders que `001-pagina-inicio` dejó pendientes.

- [X] T027 Reemplazar los placeholders `TODO(shared-layout)` de `app/layout.tsx` (`001-pagina-inicio`, T010) por `site-header.tsx`, `{children}`, `site-footer.tsx`, `whatsapp-widget.tsx` (depende de T016, T020, T024, T026)
- [X] T028 [P] Test E2E Playwright de navegación completa (desktop y mobile, incluyendo mega-menú/submenú y cierre al navegar) en `e2e/layout-navigation.spec.ts` (FR-006, FR-010, FR-011)
- [X] T029 Ejecutar `npm run test:coverage` y verificar ≥80% de cobertura en `features/layout/` (constitución Principio VII) — se extendió `vitest.config.ts`'s `coverage.include` para cubrir `features/layout/**` (antes solo `features/home/**`); 91.34%/80.83%/93.91%/93.95% (stmt/branch/func/line)
- [X] T030 Ejecutar los 7 escenarios de `quickstart.md` manualmente y confirmar que pasan — verificado en vivo con Claude-in-Chrome: header desktop completo + mega-menú (con fix de z-index), menú mobile full-screen + submenú + Regresar/Cerrar (con fix de `position:fixed`), footer con RUC/links, widget de WhatsApp visible, resaltado de ruta activa incluso en una ruta 404. Escenario 2 (resultados reales del buscador) no verificado contra un backend real disponible — cubierto igual por tests unitarios con mocks.
- [X] T031 [P] Verificar Definición de Terminado (constitución §"SDD Migration Workflow"): sin `localStorage` para el estado de menú, sin dependencias Angular-only, `npx tsc --noEmit` y `npm run lint` sin warnings — arreglado un error real de `react-hooks/set-state-in-effect` + `react-hooks/refs` en `header-search.tsx` (ver research.md addendum)

---

## Dependencies & Execution Order

### Dependencias de Fase

- **Setup (Fase 1)**: sin dependencias — puede arrancar de inmediato
- **Foundational (Fase 2)**: depende de Setup — BLOQUEA todas las historias de usuario
- **Historias de Usuario (Fase 3+)**: todas dependen de Foundational
  - US1 y US2 son P1 — US2 reusa `site-header.tsx`/`social-networks.tsx`/el store de US1, se recomienda completar US1 primero
  - US3 (P2) y US4 (P3) son independientes de US1/US2 salvo por compartir `app/layout.tsx` como punto de integración final (T027)
- **Polish (Fase 7)**: depende de que las historias que se quieran incluir estén completas

### Dependencias entre Historias

- **US1 (P1)**: sin dependencia de otras historias — es el MVP (header desktop completo)
- **US2 (P1)**: reusa componentes de US1 (`social-networks.tsx`, el store, `site-header.tsx` se adapta en T021) pero es probable de forma independiente si US1 ya está implementada
- **US3 (P2)**: independiente de US1/US2 salvo integración en `app/layout.tsx`
- **US4 (P3)**: independiente de US1/US2/US3 salvo integración en `app/layout.tsx`

### Oportunidades de Paralelismo

- T001–T002 (Setup) en paralelo
- T003, T004, T006 (Foundational) en paralelo tras Setup; T005 depende de T002
- Tests de una misma historia marcados [P] en paralelo entre sí
- Con más de un desarrollador: tras Foundational, US1 y US2 pueden avanzar en paralelo (con cuidado en T021, que depende de T016 de US1); US3 y US4 son completamente paralelizables entre sí y respecto a US1/US2

---

## Parallel Example: Historia de Usuario 1

```bash
# Tests de US1 en paralelo:
Task: "Test unitario de nav-menu.tsx en features/layout/__tests__/nav-menu.test.tsx"
Task: "Test unitario de header-search.tsx en features/layout/__tests__/header-search.test.tsx"
Task: "Test unitario de client.ts en features/layout/__tests__/client.test.ts"
Task: "Test unitario de social-networks.tsx en features/layout/__tests__/social-networks.test.tsx"

# Tras T011, componentes de US1 en paralelo:
Task: "Implementar social-networks.tsx en features/layout/components/social-networks.tsx"
```

---

## Implementation Strategy

### MVP Primero (solo Historia 1)

1. Completar Fase 1: Setup
2. Completar Fase 2: Foundational (CRÍTICO)
3. Completar Fase 3: Historia de Usuario 1
4. **DETENER Y VALIDAR**: probar Historia 1 de forma independiente (`quickstart.md` escenarios 1-2)
5. Demo/deploy si está listo

### Entrega Incremental

1. Setup + Foundational → base lista
2. + US1 → probar independiente → demo (header desktop completo, ¡MVP!)
3. + US2 → probar independiente → demo (navegación completa desktop+mobile)
4. + US3 → probar independiente → demo (footer en toda página)
5. + US4 → probar independiente → demo (widget de WhatsApp)
6. Polish (integración en `app/layout.tsx` + E2E + cobertura + Definición de Terminado + verificación visual contra QA) → cierre del módulo

---

## Notes

- [P] = archivos distintos, sin dependencias pendientes
- [Story] mapea cada tarea a su historia de usuario para trazabilidad
- Los tests son obligatorios y deben escribirse y FALLAR antes de implementar (Strict TDD Mode, constitución Principio VII)
- Commitear después de cada tarea o grupo lógico
- El estado de sesión iniciada (avatar, saldo, menú de usuario) y la barra de countdown de subasta en vivo quedan explícitamente fuera de esta lista (spec.md Clarifications/Supuestos) — se especifican junto con `core/auth` y el módulo de subastas en vivo cuando existan
- La verificación visual pixel-a-pixel contra qa.pasalaposta.com (T030) debe seguir el mismo proceso usado en `001-pagina-inicio`: `getComputedStyle`/`getBoundingClientRect` en vivo con Claude-in-Chrome, nunca solo capturas de pantalla (que tienen un glitch conocido de frame duplicado/fantasma)

---

## Phase 8: Paridad con producción (rediseño) — 2026-09-23

**Propósito**: el layout se había medido contra QA, que no tiene el rediseño de
producción. Esta fase lo alinea con `https://www.pasalaposta.com`
(Clarificación 2026-09-23, FR-004, FR-006, FR-007, FR-008, FR-012, FR-013,
SC-006). Hallazgo: el código Angular del repo ya tiene ese rediseño, así que
se portó su SCSS y su markup y se verificó contra producción.

- [X] T032 [P] Test y reescritura de `features/layout/components/whatsapp-widget.tsx` como `app-wtsp-contact`: fijo a 30px de la derecha y 30px del borde inferior (70px desde 768px), círculo `--lime-dark` (#d8f30d) de 50px con el SVG de WhatsApp de producción, y desde 768px la burbuja con flecha. Test en `features/layout/__tests__/whatsapp-widget.test.tsx`.
- [X] T033 [P] Crear `features/layout/components/layout-icons.tsx` con los 13 SVG de producción: lupa, 5 redes, hamburguesa, chevron, cerrar, 3 accesos rápidos y flecha "Regresar".
- [X] T034 [P] Tokens en `app/globals.css`: `--lime-dark`, `--secondary-light` (#eff5ff), `--terciary` (#8890a8), `--line` (#ecedf2), `--disabled` (#d6d8e1), `--dark-gray`, `--hover-gray`.
- [X] T035 Reescribir `social-networks.tsx` y `header-search.tsx` con los estilos de `app-social-networks` y `app-search`.
- [X] T036 Reescribir `site-header.tsx` (`app-toolbar`: 2 filas en mobile, botones de sesión siempre visibles, `-small` debajo de 992px) y `nav-menu.tsx` (`app-navbar`: centrado, píldoras `btn-nav` con activo celeste, chevron de 27px, mega-menú a todo el ancho). Se mantuvo el área de clic extendida a la altura de la fila, con un pseudo-elemento invisible.
- [X] T037 Reescribir `mobile-menu.tsx` y `contact-shortcuts.tsx` (`app-menu-mobile`, `app-contact-options`, `app-mega-menu-mobile`).
- [X] T038 Reescribir `site-footer.tsx` (`app-footer`): logo oscuro, lista grande en mobile, links legales en grilla, RUC y redes según breakpoint.
- [X] T039 Medir contra producción a 1440, 1240, 1024 y 375px, con el menú mobile abierto. Resultado: header, footer, menú mobile y widget dentro de 4px (SC-006).
- [X] T040 Correr lint (sin warnings), typecheck, 202 tests unitarios y los E2E del layout. `e2e/layout-navigation.spec.ts` pasa 3/3 con `--workers=1`. Con 5 workers, `/` supera los 30 s de `load` porque las imágenes de la home son pesadas (misma causa que el LCP de 003/004).

**Pendiente fuera de esta fase**: `e2e/home-account-activation.spec.ts` (001) falla por diseño: mockea `**/activate` en el navegador, pero la activación es una Server Action que llama a la API desde el servidor, así que el mock nunca intercepta.

## Phase 9: Owner changes 2026-11-25

- [x] T041 Owner change 2026-11-25: header sticky works on desktop (body overflow-x changed to clip) and publishes --site-header-height and data-pinned. Commit 7cf8ae1. Files: app/globals.css, features/layout/components/site-header.tsx.
