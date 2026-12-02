---

description: "Task list for 008-preguntas-frecuentes"
---

# Tasks: Página "Preguntas frecuentes"

**Input**: Documentos de diseño en `specs/008-preguntas-frecuentes/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md,
contracts/faq-page.md, quickstart.md

**Tests**: son OBLIGATORIOS (Principio VII, Strict TDD). En cada bloque, los
tests se escriben primero y deben FALLAR antes de implementar.

**Convenciones heredadas**:
- La paridad se compara contra producción.
- El navegador nunca llama a `api.pasalaposta.com` (esta página no usa la
  API).
- La ruta va en español; los identificadores y la carpeta de feature, en
  inglés.
- Se instala con `npm`; el componente shadcn se agrega con
  `npx shadcn@latest add` (esta feature no agrega dependencias npm).
- Se usan variantes arbitrarias `min-[768|992|1200|1400px]:`, nunca
  mezcladas con `sm:`, `md:`, `lg:` o `xl:`.
- En los tests que importan código con `server-only`, agregar
  `vi.mock("server-only", () => ({}))`.
- Next 16 tiene cambios incompatibles: antes de escribir la página, la
  metadata o el límite cliente, leer las guías de `node_modules/next/dist/docs/`
  que lista `plan.md` (Technical Context).
- `shared/` y `core/` nunca importan de `features/`.
- Sin `loading.tsx` en la ruta (lección de `007`).

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: paralelizable (archivos distintos, sin dependencias pendientes).
- **[Story]**: US1 a US4 según `spec.md`.

---

## Phase 1: Setup

- [X] T001 Ejecutar `npx shadcn@latest add accordion` (estilo `base-nova` de `components.json`) y verificar: `components/ui/accordion.tsx` importa de `@base-ui/react/accordion`, `package.json`/`package-lock.json` sin dependencias nuevas, `npm run lint` sin warnings sobre el archivo generado. No editar el archivo generado (research R4). Anotar en Implementation notes la versión del CLI y el diff de `package.json` (debe ser vacío).
- [X] T002 [P] Agregar `"features/faq/**/*.{ts,tsx}"` a `coverage.include` y `"features/faq/index.ts"` a `coverage.exclude` en `vitest.config.ts`.

---

## Phase 2: Foundational (bloqueante)

**Propósito**: datos fijos, utilidades puras y la lista preparada en el
servidor (research R2, R3, R6).

**⚠️ CRÍTICO**: ninguna historia empieza antes de terminar esta fase.

- [X] T003 [P] Crear `features/faq/types.ts` (`RawFaqEntry`, `FaqEntry` según `data-model.md`), `features/faq/constants.ts` (`FAQ_TITLE`, `FAQ_INTRO`, `FAQ_PATH`) y `features/faq/index.ts` como único punto de entrada (vacío por ahora).
- [X] T004 [P] Test de los datos en `features/faq/__tests__/data.test.ts`:
  - `FAQ_ENTRIES` tiene 27 elementos.
  - Ninguna `question` empieza con `^\d+\.\s`, ninguna está vacía y todas terminan en `?` (verificado en producción el 2026-09-24).
  - Primera `question` "¿Qué significa una subasta online?", última "¿Cómo puedo donar a entidades benéficas a través de Pasa La Posta?", la 19 "¿Qué es el “Precio Mínimo Superado” en las subastas online individuales”?" (literal, con la comilla sobrante).
  - Ningún `answerHtml` vacío; en total contienen 15 `<a ` (contract §4).
  Debe fallar.
- [X] T005 Crear `features/faq/data.ts` transcribiendo literal las 27 entradas de `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/app/main/modules/front/faq/data.ts` (`title` → `question` sin el prefijo "N. "; `description` → `answerHtml` sin cambios de texto). Depende de T003 y T004.
- [X] T006 [P] Test de `features/faq/lib/to-plain-text.ts` en `features/faq/__tests__/to-plain-text.test.ts` (research R6):
  - Quita etiquetas y conserva el texto de los enlaces: respuesta 6 → `Ingresa al siguiente enlace: "¿Olvidaste tu contraseña?"`.
  - Las viñetas de la respuesta 1 quedan como texto corrido separado por un espacio (sin `<ul>`/`<li>`).
  - Decodifica `&amp;`, `&lt;`, `&gt;`, `&quot;`, `&#39;` y `&nbsp;`; colapsa espacios y saltos de línea; hace `trim`.
  - `""` → `""`; nunca contiene `<` ni `>` de etiquetas.
  Debe fallar.
- [X] T007 Implementar `features/faq/lib/to-plain-text.ts` (pura; por ejemplo `sanitize-html` con `allowedTags: []` + decodificación de entidades + colapso de espacios). Depende de T006.
- [X] T008 [P] Test de `features/faq/lib/get-faq-entries.ts` en `features/faq/__tests__/get-faq-entries.test.ts` (mock de `server-only`; data-model `FaqEntry`):
  - 27 entradas con `number` 1..27, `id` `faq-1`..`faq-27`, `label` `"1. ¿Qué significa una subasta online?"`.
  - `answerHtml` conserva `ul`/`li` (respuesta 1) y los 15 enlaces con el `href` y el `target` del contract §4; todos con `rel="noopener noreferrer"`; los `mailto:` sin `target`; `/auth/forgot-password` y `/admin/recargar-saldo` (relativos) conservados.
  - `answerText` sin etiquetas (usa `toPlainText`).
  Debe fallar.
- [X] T009 Implementar `features/faq/lib/get-faq-entries.ts` (`import "server-only"`; `sanitizeRichText` de `@core/sanitize-rich-text` sin cambios; research R3). Si el test muestra que el perfil base descarta algo de las respuestas, NO cambiar el perfil sin un test propio en `core/__tests__/sanitize-rich-text.test.ts` que pruebe que `003`/`004`/`007` no cambian. Depende de T005, T007 y T008.

**Checkpoint**: `npx vitest run features/faq` en verde.

---

## Phase 3: Historia 1 - Encontrar y leer una respuesta (P1) 🎯 MVP

**Objetivo**: `/preguntas-frecuentes` muestra título, bajada, las 27
preguntas y el banner de comunidad; una respuesta abierta a la vez.

**Prueba independiente**: quickstart §4 (primeros tres puntos) y §3 (HTML).

### Tests ⚠️

- [X] T010 [P] [US1] Test de `features/faq/components/faq-accordion.tsx` en `features/faq/__tests__/faq-accordion.test.tsx` (con `userEvent` y `vi.mock("server-only", () => ({}))`; entradas de `getFaqEntries` o un extracto):
  - Renderiza 27 `button` dentro de `heading` nivel 2, con los `label` en orden.
  - Al inicio todos `aria-expanded="false"`; las 27 respuestas están en el DOM (texto de la 5 "Es un código de 6 dígitos" presente) con el atributo `hidden` (research R5).
  - Clic en la 1 → `aria-expanded="true"`, su región visible y sin `hidden`, con la lista de la respuesta 1 (`listitem` ×2).
  - Clic en la 2 con la 1 abierta → solo la 2 abierta (SC-003).
  - Clic en la 2 abierta → ninguna abierta.
  - Doble clic rápido sobre la 3 → termina cerrada (`aria-expanded="false"`, región con `hidden`), sin estado intermedio (Caso Límite).
  - Clases del ítem: `border-t border-line`, `last:border-b` y `not-last:border-b-0` (anula el borde de shadcn; research R8); cuerpo `px-6 pb-4`.
  Debe fallar.
- [X] T011 [P] [US1] Test de `features/faq/components/faq-section.tsx` en `features/faq/__tests__/faq-section.test.tsx`:
  - Un único `h1` "¡Preguntas frecuentes!" y la bajada `FAQ_INTRO`.
  - `section` nombrada por el `h1` (`aria-labelledby`), con un `header` y la lista de 27 preguntas.
  - Clases de layout de research R7 (wrapper `min-[992px]:flex`, `min-[992px]:gap-10`, `min-[1200px]:gap-[100px]`, `min-[1400px]:gap-[138px]`; encabezado `min-[992px]:w-[39%] min-[992px]:max-w-[432px]`; `h1` `text-[28px] min-[992px]:text-[32px]`).
  Debe fallar.
- [X] T012 [P] [US1] Test de la página en `app/(public)/preguntas-frecuentes/__tests__/page.test.tsx` (mock de `server-only`): renderiza `FaqSection` y, después, el `BannerCta` `community` ("Únete a nuestra comunidad de WhatsApp!"); y un test de sistema de archivos que falla si existe `app/(public)/preguntas-frecuentes/loading.tsx` (FR-010). Debe fallar.
- [X] T013 [P] [US1] Crear `e2e/preguntas-frecuentes.spec.ts` con el `beforeEach`/`afterEach` que falla si el navegador pide `api.pasalaposta.com` (patrón de `e2e/apoyo-social.spec.ts`) y dos casos iniciales: (a) 27 preguntas visibles y la 1 se abre al clic; (b) `test.use({ javaScriptEnabled: false })`: `h1` visible, 27 botones de pregunta visibles, 27 regiones de respuesta en el DOM (`toHaveCount(27)` sobre `section[aria-labelledby="faq-title"] [role=region]`, visibles o no), texto de la respuesta 5 presente en el HTML, `[aria-busy="true"]` con 0 elementos. Debe fallar (la ruta aún no existe).

### Implementación

- [X] T014 [US1] Implementar `features/faq/components/faq-accordion.tsx` (`"use client"`; research R4, R8): `Accordion` (`multiple={false}`, `hiddenUntilFound`, sin `defaultValue`), `AccordionItem` por entrada (`value={id}`, clases de ítem de R8), `FaqQuestion` con `Accordion.Header render={<h2 />}` + `Accordion.Trigger` de `@base-ui/react/accordion` (pregunta + chevron CSS `aria-hidden`), `AccordionContent className="px-6 pb-4"` con `RichText` (`className` de R8). Props: `Pick<FaqEntry, "id" | "label" | "answerHtml">[]`. Depende de T001, T009 y T010.
- [X] T015 [US1] Implementar `features/faq/components/faq-section.tsx` (Server Component; research R7): `section aria-labelledby`, `header` con `h1#faq-title` y bajada, y `FaqAccordion` con las entradas de `getFaqEntries()` (sin `answerText`). Depende de T014 y T011.
- [X] T016 [US1] Exportar `FaqSection` y `getFaqEntries` desde `features/faq/index.ts` (`buildFaqJsonLd` se agrega en T026).
- [X] T017 [US1] Crear `app/(public)/preguntas-frecuentes/page.tsx` (`FaqPage`, Server Component, sin `loading.tsx`): `PageContainer` > `FaqSection` + `BannerCta variant="community"`, con un comentario sobre la ausencia de `loading.tsx` (lección de `007`). Verificar `npx next build` → `○ /preguntas-frecuentes`. Depende de T015, T016 y T012; T013 debe pasar.

**Checkpoint**: MVP navegable; T010–T013 en verde.

---

## Phase 4: Historia 2 - Seguir los enlaces de una respuesta (P2)

**Objetivo**: los 15 enlaces con destino, pestaña, `rel` y estilo de
producción.

**Prueba independiente**: abrir las respuestas 2, 6, 8 y 10 (quickstart §4).

### Tests ⚠️

- [X] T018 [P] [US2] Ampliar `features/faq/__tests__/faq-accordion.test.tsx`: con la 8 abierta, `link` "info@pasalaposta.com" con `href="mailto:info@pasalaposta.com"` y sin `target`; `link` "969 606 368" con `https://wa.me/51969606368`, `target="_blank"` y `rel="noopener noreferrer"`; con la 2 abierta, "Ver video" a YouTube en `_blank`. La respuesta lleva las clases de enlace de R8 (`[&_a]:text-primary`, `[&_a]:underline`, `[&_a]:underline-offset-3`). Debe fallar hasta T019 si las clases faltan.

### Implementación

- [X] T019 [US2] Completar en `features/faq/components/faq-accordion.tsx` las clases de enlaces y listas de la respuesta (research R8) sin modificar `shared/components/rich-text.tsx`. Depende de T018.

---

## Phase 5: Historia 3 - Teclado y lector de pantalla (P2)

**Objetivo**: FR-005, FR-006, FR-008.

**Prueba independiente**: recorrer la página solo con teclado y con lector
de pantalla (quickstart §4).

### Tests ⚠️

- [X] T020 [P] [US3] Ampliar `features/faq/__tests__/faq-accordion.test.tsx`:
  - `Tab` enfoca la pregunta 1; `Enter` la abre; `Space` la cierra; `Tab` pasa a la 2.
  - Con la 8 abierta, desde su pregunta `Tab` recorre sus 3 enlaces y luego la pregunta 9.
  - El `button` tiene `aria-controls` = `id` de la región; la región tiene `role="region"` y `aria-labelledby` = `id` del botón (nombre accesible = la pregunta).
  - El chevron tiene `aria-hidden="true"`.
  - Clases de estado: `hover:bg-black/4`, `focus-visible:bg-black/4` y un contorno `focus-visible:outline-*`/`ring-*`; rotación del chevron ligada al estado abierto (`data-panel-open`) y `motion-reduce:` sin transición en chevron, panel e ítem.
  Debe fallar donde falte.

### Implementación

- [X] T021 [US3] Ajustar `features/faq/components/faq-accordion.tsx` hasta pasar T020 (research R4, R8): foco visible, hover, animación de 225 ms `cubic-bezier(0.4,0,0.2,1)` de altura (`--accordion-panel-height`) y margen, `motion-reduce:transition-none`. Depende de T020.

---

## Phase 6: Historia 4 - SEO (P3)

**Objetivo**: FR-011, FR-012 y FR-010 a nivel HTML.

**Prueba independiente**: quickstart §3.

### Tests ⚠️

- [X] T022 [P] [US4] Test de `features/faq/json-ld.ts` en `features/faq/__tests__/json-ld.test.ts`: `buildFaqJsonLd(getFaqEntries())` devuelve `@type` `FAQPage`, `url` `${SITE_URL}/preguntas-frecuentes`, 27 `Question` en orden con `name` sin numeración y `acceptedAnswer.text` igual a `answerText` (sin `<`); `serializeJsonLd` del resultado no contiene `</`. Debe fallar.
- [X] T023 [P] [US4] Test de metadata en `app/(public)/preguntas-frecuentes/__tests__/metadata.test.ts` (contract §3): `title`, `description`, `alternates.canonical`, `openGraph` (`title`, `description`, `url`, `siteName`, `locale` `es_PE`, `type` `website`). Debe fallar.
- [X] T024 [P] [US4] Ampliar `app/(public)/preguntas-frecuentes/__tests__/page.test.tsx`: un único `script[type="application/ld+json"]` cuyo JSON tiene `@type` `FAQPage` y 27 `mainEntity`. Debe fallar.
- [X] T025 [P] [US4] Ampliar `app/__tests__/sitemap.test.ts`: incluye `${SITE_URL}/preguntas-frecuentes` con `changeFrequency: "monthly"` y `priority: 0.5`. Debe fallar.

### Implementación

- [X] T026 [US4] Implementar `features/faq/json-ld.ts#buildFaqJsonLd(entries)` y exportarlo en `features/faq/index.ts` (research R6). Depende de T022.
- [X] T027 [US4] En `app/(public)/preguntas-frecuentes/page.tsx`: `export const metadata` (contract §3; `SITE_URL` de `@core/site-config`) y el `<script type="application/ld+json">` con `serializeJsonLd(buildFaqJsonLd(getFaqEntries()))`. Depende de T023, T024 y T026.
- [X] T028 [US4] Agregar `/preguntas-frecuentes` a `app/sitemap.ts`. Depende de T025.

---

## Phase 7: Polish

- [X] T029 Completar `e2e/preguntas-frecuentes.spec.ts` (quickstart §4; esperar `load` + 2 s, no `networkidle`):
  - Un único `h1`; 27 preguntas en orden (primera y última del contract).
  - Una sola abierta: abrir 1, abrir 2 (la 1 se cierra), cerrar 2 (ninguna).
  - Teclado: Tab hasta la 1, Enter abre, Space cierra; con la 8 abierta, Tab pasa por sus 3 enlaces y luego a la 9.
  - Enlaces de la 8 (`mailto:`, `wa.me` con `_blank` y `rel`).
  - A 375px, una pregunta de 2 líneas no se superpone con su flecha (el `boundingBox` del texto termina antes que el del chevron).
  - Desde `/como-participar`, el botón "Preguntas frecuentes" lleva a la ruta (FR-001) y antes del footer se ve el banner de comunidad (FR-009).
  - Se conservan el caso sin JavaScript y la guardia de T013.
- [X] T030 Paridad visual (T-parity) contra `https://www.pasalaposta.com/preguntas-frecuentes` a **1440, 1024, 768 y 375px** (quickstart §5), abortando todo pedido no-GET a `api.pasalaposta.com`. Estados: todo cerrado, la 1 abierta, la 10 abierta, hover y foco de una pregunta. Bloques: wrapper (x, ancho, gap, padding), encabezado (ancho, `h1`, bajada), lista (x, ancho), ítem cerrado (alto, borde), ítem abierto (margen, cuerpo, viñetas, enlaces), chevron (posición y rotación), alto total de la sección y posición del banner de comunidad. Ajustar con variantes arbitrarias hasta 4px o menos (SC-002, FR-014); referencias en research R10.
- [X] T031 Regresión (quickstart §6, FR-015, SC-008): `npx vitest run shared core app features`, E2E `e2e/quienes-somos.spec.ts`, `e2e/como-participar.spec.ts` y `e2e/apoyo-social.spec.ts` contra el build en 3100. Confirmar con `git diff --stat` que `shared/` y `core/` no cambiaron; si cambiaron, comparar visualmente `/quienes-somos`, `/como-participar` y `/apoyo-social` a 1440 y 375px contra `main`.
- [X] T032 Gates: `npm run lint` (cero warnings), `npx tsc --noEmit -p .`, `npx vitest run --coverage` (≥80% statements/branches/functions/lines en `features/faq/**`, sin bajar de 80% en `shared/**` ni `core/**`), `npx next build` (`○ /preguntas-frecuentes`, sin revalidación) y quickstart §3 con `curl` (título, canónica y `og:url` propios, un `h1`, 27 `h2` de preguntas, JSON-LD con 27 `Question`, respuesta 5 en el HTML, 0 `S:0`, 0 menciones a la API, sitemap). Corregir lo que falle.
- [X] T033 Lighthouse mobile y desktop sobre el build (`npx lighthouse http://localhost:3100/preguntas-frecuentes`) y sobre producción. CLS ≤ 0,1 obligatorio (SC-007); accesibilidad sin auditorías fallidas propias de la página (SC-004; las heredadas de piezas compartidas, como el "Click aquí" de `BannerCta`, se anotan como en `007`); SEO sin faltantes de metadatos (SC-005). Anotar los resultados acá.

---

## Dependencies & Execution Order

- **Setup (T001–T002)**: sin dependencias.
- **Foundational (T003–T009)**: bloquea todo.
- **US1 (T010–T017)**: MVP. Depende de Foundational y de T001.
- **US2 (T018–T019)** y **US3 (T020–T021)**: dependen de T014; tocan el
  mismo archivo, así que van en serie (US2 → US3).
- **US4 (T022–T028)**: T026 depende de T009; T027 de T017. Independiente de
  US2/US3.
- **Polish (T029–T033)**: al final; T029–T031 y T033 necesitan el build en
  3100.

### Dentro de cada historia

Tests (fallan) → utilidades → componentes → exports → página.

## Parallel Example

```text
# Foundational:
T003 types/constants | T004 data test | T006 to-plain-text test | T008 get-faq-entries test

# Tests de US1 juntos:
T010 accordion | T011 section | T012 page | T013 e2e

# Después de US1, en paralelo:
US2 → US3 (mismo archivo, en serie) | US4 (T022, T023, T024, T025 → T026 → T027, T028)
```

## Implementation Strategy

1. Setup (shadcn accordion, cobertura) y datos + utilidades (T001–T009).
2. MVP: US1 (lista, una abierta, banner de comunidad, HTML sin JavaScript).
3. US2 (enlaces) → US3 (teclado y ARIA); US4 (SEO) en paralelo.
4. Polish: E2E completo, paridad (la tarea más larga), regresión, gates y
   Lighthouse.

## Notes

- Commit por tarea o grupo lógico, con conventional commits, cuando el
  usuario lo pida.
- Ninguna tarea escribe en la API; la paridad aborta cualquier pedido
  no-GET.
- Follow-ups fuera de alcance: erratas del contenido (decisión de negocio) y
  la enmienda PATCH del Principio I (ya registrada en `007`).

---

## Analyze remediation (2026-09-24)

`/speckit-analyze` se corrió sobre spec, plan y tasks (con research,
data-model, contracts, quickstart y la constitución); como el usuario delegó
las decisiones, se aplicaron todas las remediaciones. Re-análisis: 0
CRITICAL y 0 HIGH abiertos en los artefactos de la feature; 15/15 FR y 8/8
SC con al menos una tarea; 33 tareas, ninguna sin requisito o historia
asociada; cero marcadores sin resolver.

| ID | Severidad | Hallazgo | Remediación aplicada |
|---|---|---|---|
| C1 | CRITICAL | Principio I exige "shadcn/ui + Radix"; el acordeón es shadcn base-nova sobre `@base-ui/react` (desvío preexistente desde `004`) y el disparador usa la primitiva de base-ui directo | plan: dos filas en Complexity Tracking (única base de primitivas instalada; `h2` y flecha de producción sin editar el archivo generado) y follow-up de enmienda PATCH de la constitución, ya registrado en `007`. Escalado como follow-up; no se edita la constitución; no bloquea |
| M1 | MEDIUM | SC-004 ("sin errores de accesibilidad") contradecía T033, que acepta auditorías heredadas de piezas compartidas (`BannerCta`) | spec SC-004: errores propios de la página; los de piezas compartidas se registran en su feature |
| M2 | MEDIUM | Caso Límite "doble clic rápido" sin tarea | T010: caso de doble clic |
| M3 | MEDIUM | `AccordionItem` de shadcn trae `not-last:border-b`; con el `border-t` de producción daría 2px entre preguntas | research R8, plan (Riesgos) y T010: anular con `not-last:border-b-0` y test de clases |
| L1 | LOW | FR-006 "~225 ms" no era verificable | FR-006: 225 ms, y sin animación con movimiento reducido |
| L2 | LOW | T016 exportaba `buildFaqJsonLd` antes de existir (orden) | T016 sin `buildFaqJsonLd`; lo exporta T026 |
| L3 | LOW | T010/T012 importan código `server-only` sin el mock | T010 y T012: `vi.mock("server-only")` |
| L4 | LOW | quickstart §6 (`shared core app`) vs T031 (`… features`) | quickstart alineado a T031 |
| L5 | LOW | T013 contaba `[role=region]` en toda la página | T013: selector acotado a la sección FAQ |
| L6 | LOW | Principio IV (unión de estados) sin flujo de datos remotos | Sin cambio: N/A justificado en el Constitution Check (research R2) |
| L7 | LOW | FR-005 menciona toque; solo hay pruebas con clic | Aceptado: base-ui trata toque y clic igual; E2E con clic |

Cobertura de requisitos (resumen): FR-001 T017/T029 · FR-002 T011/T015/T030
· FR-003 T004/T005/T010/T029 · FR-004 T010/T014/T029 · FR-005
T010/T020/T021/T029 · FR-006 T020/T021/T030 · FR-007 T008/T018/T019/T029 ·
FR-008 T020/T021/T030 · FR-009 T012/T017/T029 · FR-010
T010/T012/T013/T032 · FR-011 T023/T025/T027/T028/T032 · FR-012
T022/T024/T026/T027 · FR-013 T013/T029/T032 · FR-014 T030 · FR-015 T031.
SC-001 T004/T008/T029 · SC-002 T030 · SC-003 T010/T029 · SC-004
T020/T029/T033 · SC-005 T023/T032/T033 · SC-006 T013 · SC-007 T033 · SC-008
T031.

---

## Implementation notes (2026-09-24)

- **T001**: shadcn CLI 4.21.0, `npx shadcn@latest add accordion --yes` →
  `components/ui/accordion.tsx` only (imports `@base-ui/react/accordion`,
  1.8.0). `package.json`/`package-lock.json` unchanged (checksums identical:
  empty diff). Lint clean. The generated file is not edited. Findings: its
  `AccordionContent` puts `className` on an inner `div` (the `Panel`'s own
  classes are fixed) and uses `animate-accordion-down/up`, which this
  project does not define (no `tw-animate-css`), so the panel height
  animation is done from the feature (see T021).
- **T005**: `features/faq/data.ts` was generated by a throwaway script
  (scratchpad) that evaluates the Angular `data.ts` and emits each
  `description` verbatim as a template literal; a second check confirmed
  that `"{n}. " + question` and `answerHtml` are byte-identical to the 27
  Angular entries.
- **T009**: the base `sanitizeRichText` profile keeps everything (15 links,
  relative `href`s, `mailto:`, `ul`/`li`); `core/` unchanged. Mutation check:
  with the raw HTML instead of the sanitized one, the `rel` test fails.
- **T010/T014 (R5 verified, test first)**: base-ui 1.8 server-renders the
  27 closed panels with a boolean `hidden` (React only supports booleans)
  and switches them to `hidden="until-found"` after hydration; without
  JavaScript the answers are in the HTML, hidden. `keepMounted` plan B not
  needed. base-ui only sets the button's `aria-controls` while its panel is
  open, so the tests find a closed answer through the region's
  `aria-labelledby`.
- **T014 decisions**: the body padding (`px-6 pb-4`) lives on the
  `RichText` inside `AccordionContent` (its inner `div` gets `pb-0`): a
  padded box animated to height 0 would still be 16px tall and jump. The
  panel height animation is declared on the item's direct child panel
  (`*:data-[slot=accordion-content]:…`, `*:data-starting-style:h-0`,
  `*:data-ending-style:h-0`) because the generated `AccordionContent` does
  not take panel classes; base-ui waits for that transition before hiding.
  The shadcn inner `div`'s `[&_a]:hover:text-foreground` is overridden to
  keep the brand link color on hover. Mutation checks: removing
  `hiddenUntilFound`, `multiple={false}`, `not-last:border-b-0`, the `h2` or
  the body padding each fails at least one test.
- **T017**: `npx next build` → `○ /preguntas-frecuentes` (no revalidation).
  T013 initially failed against the missing route (404) and passes on the
  3100 build.
- **T018/T020 (passed immediately)**: the link, list, hover/focus, chevron
  and reduced-motion classes of research R8 were already written in T014,
  so these tests were green on first run. Each was mutation-checked by
  deleting one class/attribute at a time (`[&_a]:underline-offset-3`,
  `[&_li]:ml-[25px]`, `min-[992px]:leading-[1.42]`,
  `focus-visible:outline-2`, `focus-visible:bg-black/4`, the open-state
  chevron rotation, the panel's `motion-reduce`, `aria-hidden`): every
  mutation fails exactly one test. T019 needed no further change.
- **T022–T025** failed first (missing module, `undefined` metadata and
  sitemap entry, no JSON-LD script) and pass after T026–T028.
- **T021 (verified in the browser, 3100 build)**: the first build did NOT
  animate the panel height (0 → 255px in one frame): Tailwind emitted the
  `*:data-starting-style:h-0` rules before the
  `*:data-[slot=accordion-content]:h-(--accordion-panel-height)` rule with
  the same specificity, so the variable height always won. Fixed by
  scoping the collapsed rules to the slot too
  (`*:data-[slot=accordion-content]:data-starting-style:h-0`, one more
  attribute → higher specificity), with a test. Sampled per frame: height
  and margin now open and close together over ~225ms; with
  `prefers-reduced-motion: reduce` both change instantly. A second bug found
  the same way: `outline-none` sets `--tw-outline-style: none`, so
  `focus-visible:outline-2` drew nothing; `focus-visible:outline-solid`
  added (computed: solid 2px #2556f0, offset -2px).
- **T030 parity** (harness `faq-parity.mjs` + `faq-diff.mjs` in the
  scratchpad; getBoundingClientRect/getComputedStyle relative to the
  section top; 0 non-GET requests to the API). States: initial (all 27
  items), 1 open, 10 open, hover on 3, keyboard focus on 1, hover on the
  open 1, keyboard focus on the open 1; widths 1440/1024/768/375. Final max
  Δ: 0px at 1440/1024 and 0.4px at 768/375 in every state; document height,
  community banner and footer positions equal; typography/colors equal.
  Fixes made during parity: (1) chevron laid out like Material's indicator
  (24px block, `::after` inline-block `vertical-align: middle` on a 14px
  `line-height: normal` line, plus a 2px lift for the `next/font` Rubik
  metrics) — pixel bounding box of the chevron now identical (Δ 0px, was
  8px right / 3px low); (2) hover tints only closed questions
  (`not-data-panel-open:hover:bg-black/4`), as production's
  `.mat-expanded:hover { background: inherit }`; keyboard focus on an open
  question keeps the tint in both. The only remaining difference is the
  intended focus outline (production has none). Side-by-side screenshots
  (full page with banner and footer, 1 open at 375, 10 open at 1024,
  hover/focus crops) inspected: no visible difference.
- **T029**: `e2e/preguntas-frecuentes.spec.ts` — 9 cases, all green on the
  3100 build: h1 + order, single open, keyboard (also asserts the computed
  focus outline is `solid`), answer 8 links, 375px two-line question vs
  chevron, `/como-participar` → FAQ with the community banner before the
  footer, no API calls (load + 2s), and the JavaScript-disabled case; the
  `afterEach` API guard runs on every case.
- **T031**: `npx vitest run` (shared, core, app, features): 104 files / 527
  tests green. This feature did not edit `shared/` or `core/` (their diff
  in the working tree is 007's). All E2E specs together on 3100
  (quienes-somos, como-participar, quiero-vender, contacto, apoyo-social,
  preguntas-frecuentes): 35 passed, 1 failed — the known flaky 004 case
  "switches the step text without any network request", which fails only
  under the parallel full run and passes 3/3 in isolation (not fixed; out
  of scope).
- **T032**: `eslint . --max-warnings 0` clean (two `import/order` warnings
  in the new files fixed with `--fix`); `tsc --noEmit` clean; coverage
  100/100/100/100 for every file in `features/faq/**` (no coverage-only
  tests); total 96.2/88.7/97.7/97.7; `shared/**` and `core/**` files all
  ≥80%. Pre-existing files of other features below 80% in some metric
  (home filter-card, category-tabs, auction-card; layout contact-shortcuts,
  nav-menu, site-header; about-philosophy; participate video-dialog) are
  not touched by this feature. `next build` → `○ /preguntas-frecuentes`
  (no revalidation; `x-nextjs-cache: HIT`). Quickstart §3 curl: own title,
  canonical and `og:url`; 1 `<h1>`; 27 `<h2><button`; 27 `"Question"`;
  0 API mentions / `S:0`; answer 5 in the HTML; one JSON-LD script tag;
  sitemap entry present.
- **T033 Lighthouse** (lighthouse 12, headless Chrome):

  | Run | Perf | A11y | Best pr. | SEO | CLS | LCP |
  |---|---|---|---|---|---|---|
  | 3100 mobile | 97 | 100 | 96 | 92 | 0.000 | 2.56s |
  | 3100 desktop | 100 | 100 | 96 | 92 | 0.000 | 0.65s |
  | prod mobile | 45 | 90 | 79 | 67 | 0.000 | 8.93s |
  | prod desktop | 82 | 94 | 78 | 69 | 0.000 | 2.21s |

  Local: no page-owned accessibility or SEO failures; the only failed audit
  is `link-text` for the inherited "Click aquí" of `BannerCta` (recorded as
  in 007). Production fails heading-order, link-name, crawlable-anchors,
  robots-txt and canonical, all fixed locally.
