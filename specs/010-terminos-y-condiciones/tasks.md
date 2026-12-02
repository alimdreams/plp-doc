---

description: "Task list for 010-terminos-y-condiciones"
---

# Tasks: Página "Términos y condiciones"

**Input**: Documentos de diseño en `specs/010-terminos-y-condiciones/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md,
contracts/terms-conditions-page.md, quickstart.md

**Tests**: son OBLIGATORIOS (Principio VII, Strict TDD). En cada bloque, los
tests se escriben primero y deben FALLAR por el motivo correcto antes de
implementar; un test que pasa de inmediato se verifica por mutación.

**Convenciones heredadas**:
- La paridad se compara contra producción.
- El navegador nunca llama a `api.pasalaposta.com`; el texto se pide en el
  servidor (`httpClient`) y el reintento es una Server Action.
- La ruta va en español; los identificadores y la carpeta de feature, en
  inglés (`features/terms-conditions`, nombre del módulo Angular).
- Variantes arbitrarias `min-[992px]:`, nunca `sm:`/`md:`/`lg:`/`xl:`.
- Next 16 tiene cambios incompatibles: antes de escribir el cliente, la
  acción, la página, la metadata o el sitemap, leer las guías de
  `node_modules/next/dist/docs/` que lista `plan.md` (Technical Context).
- `shared/` y `core/` no se modifican (`LegalDocument`, `RichText`,
  `RetryButton`, `sanitizeRichText` se reutilizan tal cual); las features no
  importan entre sí.
- Sin `loading.tsx` en la ruta (lección de `007`).

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: paralelizable (archivos distintos, sin dependencias pendientes).
- **[Story]**: US1 a US3 según `spec.md`.

---

## Phase 1: Setup

- [X] T001 [P] Agregar `"features/terms-conditions/**/*.{ts,tsx}"` a `coverage.include` y `"features/terms-conditions/index.ts"` a `coverage.exclude` en `vitest.config.ts`.

---

## Phase 2: Foundational (bloqueante)

**Propósito**: constantes, transformación de títulos, cliente y acción
(research R2–R5).

**⚠️ CRÍTICO**: ninguna historia empieza antes de terminar esta fase.

- [X] T002 [P] Crear `features/terms-conditions/constants.ts` (`TERMS_CONDITIONS_TITLE`, `TERMS_CONDITIONS_PATH`, `TERMS_CONTENT_TAG`, `TERMS_REVALIDATE_SECONDS` según `data-model.md`), `features/terms-conditions/types.ts` (`TermsContent`) y `features/terms-conditions/index.ts` (vacío por ahora).
- [X] T003 [P] Test de `promoteSectionTitles` en `features/terms-conditions/__tests__/promote-section-titles.test.ts` (data-model):
  - `<p><strong>1. INTRODUCCIÓN</strong></p>` → `<h2>1. INTRODUCCIÓN</h2>`; también con U+00A0 después del punto ("2. DEFINICIONES") y con espacios entre `p` y `strong`.
  - No promueve: subnumerados (`2.1 …`), títulos con texto después del `strong` en el mismo párrafo (`<p><strong>10. X</strong> texto</p>`), `strong` sin número (`Opción 1`), `strong` con etiquetas internas, párrafos vacíos ni texto sin `strong`.
  - Varios títulos en un mismo HTML; el resto del HTML queda byte a byte igual; el `textContent` (DOM) de la entrada y la salida es idéntico.
  Debe fallar.
- [X] T004 Implementar `features/terms-conditions/lib/promote-section-titles.ts` (función pura, research R5). Depende de T003.
- [X] T005 [P] Test de `fetchTermsContent` en `features/terms-conditions/__tests__/client.test.ts` (patrón `features/about/__tests__/client.test.ts`: mock de `server-only` y `@core/http-client`; fixture = extracto real de `GET /terms/` con título, párrafo con `style`, `<p>&nbsp;</p>`, apartado "2.1" en línea, `span` subrayado, `p.MsoNormal` y un `mailto:`):
  - Pide `"/terms/"` con `{ next: { revalidate: 3600, tags: ["terms-content"] } }`.
  - Éxito: `html` sin `style=`/`class=`, con `<h2>1. INTRODUCCIÓN</h2>`, el apartado "2.1" como `p > strong`, el `mailto:` con `rel="noopener noreferrer"`, y `&nbsp;` decodificado; solo expone `html`.
  - FR-011: un `<script>`, un `<img>` y un enlace `javascript:` agregados al fixture no aparecen en `html`.
  - `empty` con `text` ausente, `null`, `""`, `"   "` y `"<p>&nbsp;</p><p> </p>"`.
  - `error` ante falla del `httpClient` (mensaje propagado), respuesta que no es objeto (array, string, `null`) y `text` que no es string (número).
  Debe fallar.
- [X] T006 Implementar `features/terms-conditions/client.ts#fetchTermsContent()` (research R2–R3; `sanitizeRichText` + `promoteSectionTitles`; nunca lanza; sin `contact-page/1/`). Depende de T002, T004 y T005.
- [X] T007 [P] Test de `retryTermsContent` en `features/terms-conditions/__tests__/actions.test.ts`: llama `updateTag("terms-content")` una vez (mock de `next/cache`). Debe fallar.
- [X] T008 Implementar `features/terms-conditions/actions.ts` (`"use server"`, `retryTermsContent` → `updateTag(TERMS_CONTENT_TAG)`). Depende de T002 y T007.

**Checkpoint**: `npx vitest run features/terms-conditions` en verde.

---

## Phase 3: Historia 1 - Leer los términos y condiciones (P1) 🎯 MVP

**Objetivo**: `/terminos-y-condiciones` muestra el título, el texto
completo con sus títulos `h2` y enlaces, y el banner, en el HTML inicial.

**Prueba independiente**: quickstart §3 y §4.

### Tests ⚠️

- [X] T009 [P] [US1] Test de `features/terms-conditions/components/terms-conditions-section.tsx` en `features/terms-conditions/__tests__/terms-conditions-section.test.tsx` (estado `success` con HTML limpio de ejemplo):
  - `heading` nivel 1 `"¡Términos y condiciones!"` con `id="terms-conditions-title"`; `region` nombrada por él.
  - Dentro de `[data-slot="legal-body"]`: el HTML recibido tal cual (los `h2`, los `p`, el `a[href^="mailto:"]`), en un contenedor con la clase `[&_h2]:mt-0!` (research R5); sin `[role=alert]` ni botón.
  Debe fallar.
- [X] T010 [P] [US1] Test de la página en `app/(public)/terminos-y-condiciones/__tests__/page.test.tsx` (mock de `server-only`, `next/navigation` y `@core/http-client` con el fixture de T005; `render(await TermsConditionsPage())`):
  - Renderiza el `h1`, los `h2` del fixture y, después del texto, el `BannerCta` `community` ("Únete a nuestra comunidad de WhatsApp!").
  - Secuencia de niveles de encabezado `[1, 2×n, 3]` sin saltos (SC-003).
  - Test de sistema de archivos: falla si existe `app/(public)/terminos-y-condiciones/loading.tsx` (FR-007).
  Debe fallar.
- [X] T011 [P] [US1] Crear `e2e/terminos-y-condiciones.spec.ts` con el `beforeEach`/`afterEach` que falla si el navegador pide `api.pasalaposta.com` (patrón `e2e/politica-de-privacidad.spec.ts`) y dos casos iniciales: (a) `h1` "¡Términos y condiciones!" visible y primer `h2` del cuerpo "1. INTRODUCCIÓN"; (b) `test.use({ javaScriptEnabled: false })`: `h1`, todos los `h2` y el último `h2` visibles, 2 enlaces `mailto:`, 0 `[aria-busy="true"]` y sin `id="S:0"` en el HTML. Debe fallar (la ruta aún no existe).

### Implementación

- [X] T012 [US1] Implementar `features/terms-conditions/components/terms-conditions-section.tsx` (Server Component, research R8): `LegalDocument` con `TERMS_CONDITIONS_TITLE` y `titleId="terms-conditions-title"`; en `success`, `RichText` con `html` y `className="[&_h2]:mt-0!"`. Depende de T006 y T009.
- [X] T013 [US1] Exportar `fetchTermsContent`, `TermsConditionsSection`, `TERMS_CONDITIONS_PATH` y el tipo `TermsContent` desde `features/terms-conditions/index.ts`.
- [X] T014 [US1] Crear `app/(public)/terminos-y-condiciones/page.tsx` (`TermsConditionsPage`, Server Component `async`, sin `loading.tsx`): `PageContainer` > `TermsConditionsSection state={await fetchTermsContent()}` + `BannerCta variant="community"` (fuera de la rama de estado), con un comentario sobre la ausencia de `loading.tsx`. Verificar `npx next build` → `○ /terminos-y-condiciones` con revalidación de 1 h. Depende de T010, T012 y T013; T011 debe pasar contra el build en 3100.

**Checkpoint**: MVP navegable; T009–T011 en verde.

---

## Phase 4: Historia 2 - Texto no disponible (P2)

**Objetivo**: FR-009, FR-010 y SC-007.

**Prueba independiente**: tests unitarios con el servicio simulado (research
R10).

### Tests ⚠️

- [X] T015 [P] [US2] Ampliar `features/terms-conditions/__tests__/terms-conditions-section.test.tsx` (mock de `next/navigation` y `../actions`):
  - `error`: `h1` presente; `alert` "No pudimos cargar los términos y condiciones en este momento."; botón "Reintentar" que, al pulsarlo, ejecuta `retryTermsContent` y luego `router.refresh()`, sin `fetch` desde el navegador.
  - `empty` (y `loading`): `h1`; texto "Los términos y condiciones no están disponibles en este momento."; sin `alert` ni botón.
  Debe fallar.
- [X] T016 [US2] Ampliar `app/(public)/terminos-y-condiciones/__tests__/page.test.tsx`: con el `httpClient` fallando, la página muestra `h1`, la alerta, el botón "Reintentar" y el banner de comunidad. Depende de T010 (mismo archivo, en serie). Debe fallar.

### Implementación

- [X] T017 [US2] Implementar los estados `error` (alerta + `RetryButton onRetry={retryTermsContent}`, `flex flex-col items-start gap-4`) y `empty`/`loading` en `features/terms-conditions/components/terms-conditions-section.tsx` (research R3). Depende de T008, T015 y T016.

---

## Phase 5: Historia 3 - SEO (P3)

**Objetivo**: FR-012 y FR-007 a nivel HTML.

**Prueba independiente**: quickstart §3.

### Tests ⚠️

- [X] T018 [P] [US3] Test de `features/terms-conditions/json-ld.ts` en `features/terms-conditions/__tests__/json-ld.test.ts`: `buildTermsConditionsJsonLd()` es igual al objeto del contract §3 (con `SITE_URL`); `serializeJsonLd` del resultado no contiene `</`. Debe fallar.
- [X] T019 [P] [US3] Test de metadata en `app/(public)/terminos-y-condiciones/__tests__/metadata.test.ts` (contract §3): `title`, `description`, `alternates.canonical`, `openGraph` (`title`, `description`, `url`, `siteName`, `locale` `es_PE`, `type` `website`). Debe fallar.
- [X] T020 [US3] Ampliar `app/(public)/terminos-y-condiciones/__tests__/page.test.tsx`: un único `script[type="application/ld+json"]` con `@type` `WebPage` y `url` `${SITE_URL}/terminos-y-condiciones`, también en el estado de error. Depende de T016 (mismo archivo, en serie). Debe fallar.
- [X] T021 [P] [US3] Ampliar `app/__tests__/sitemap.test.ts`: incluye `${SITE_URL}/terminos-y-condiciones` con `changeFrequency: "yearly"` y `priority: 0.3`. Debe fallar.

### Implementación

- [X] T022 [US3] Implementar `features/terms-conditions/json-ld.ts#buildTermsConditionsJsonLd()` (URL = `${SITE_URL}${TERMS_CONDITIONS_PATH}`) y exportarlo en `features/terms-conditions/index.ts` (research R7). Depende de T018.
- [X] T023 [US3] En `app/(public)/terminos-y-condiciones/page.tsx`: `export const metadata` (contract §3, canónica con `TERMS_CONDITIONS_PATH`) y el `<script type="application/ld+json">` con `serializeJsonLd(buildTermsConditionsJsonLd())` fuera de la rama de estado. Depende de T019, T020 y T022.
- [X] T024 [US3] Agregar `/terminos-y-condiciones` a `app/sitemap.ts` (`yearly`, `0.3`). Depende de T021.

---

## Phase 6: Polish

- [X] T025 Completar `e2e/terminos-y-condiciones.spec.ts` (quickstart §4; esperar `load` + 2 s, no `networkidle`):
  - Un único `h1`; niveles de encabezado de `main` `h1 → h2… → h3` (sin saltos); el último `h2` es "15. DATOS PERSONALES".
  - 2 enlaces `mailto:info@pasalaposta.com` visibles al desplazarse, con color `rgb(37, 86, 240)` y subrayado.
  - Banner de comunidad entre el último párrafo y el footer.
  - Desde `/preguntas-frecuentes`, el enlace "Términos y condiciones" del footer lleva a la ruta (FR-001); al llegar, `h1` y primer `h2` visibles y 0 `[aria-busy="true"]`.
  - A 375px y a 320px, `document.documentElement.scrollWidth` ≤ ancho del viewport.
  - Se conservan el caso sin JavaScript y la guardia de T011.
- [X] T026 Paridad visual (T-parity) contra `https://www.pasalaposta.com/terminos-y-condiciones` a **1440, 1024, 768 y 375px** (quickstart §5), abortando todo no-GET a la API: sección, wrapper, `h1` (caja y estilos), cuerpo, cada bloque de texto (`y`, líneas, cortes de línea, estilos computados de `p`/`h2` contra `p`/`strong`), `y` del primer, segundo (una sola línea en blanco antes, FR-004) y último título, enlaces (`y`, color, subrayado, offset, hover), banner y footer; texto completo idéntico (SC-001, research R5). Ajustar con variantes arbitrarias hasta 4px o menos (SC-002). Capturas lado a lado inspeccionadas.
- [X] T027 Regresión (quickstart §6, FR-014, SC-008): `npx vitest run` completo y todas las specs E2E juntas contra el build en 3100 (fallos conocidos previos: `home-account-activation` ×2, timeouts en paralelo de `contacto` "Corporativo"/`layout-navigation`, `004` inestable: solo se reportan). Confirmar con `git status` que `shared/` y `core/` no cambiaron en esta feature.
- [X] T028 Gates: `npm run lint -- --max-warnings=0`, `npx tsc --noEmit -p .`, `npx vitest run --coverage` (≥80% en `features/terms-conditions/**`; marcar tests solo de cobertura), `npx next build` (`○ /terminos-y-condiciones`, revalidación 1 h) y quickstart §3 con `curl`. Corregir lo que falle.
- [X] T029 Lighthouse mobile y desktop sobre el build (`npx lighthouse http://localhost:3100/terminos-y-condiciones`) y sobre producción. CLS ≤ 0,1 (SC-006); accesibilidad sin auditorías fallidas propias, `heading-order` incluido (SC-003); SEO sin faltantes de metadatos (SC-004). Anotar los resultados acá.

---

## Dependencies & Execution Order

- **Setup (T001)**: sin dependencias.
- **Foundational (T002–T008)**: bloquea todo.
- **US1 (T009–T014)**: MVP. Depende de Foundational.
- **US2 (T015–T017)**: depende de T012 (el componente existe). T015 y T009
  editan el mismo archivo; T016 y T010 también: van en serie.
- **US3 (T018–T024)**: T022 depende de T002; T023 de T014. T020 va después
  de T016 (mismo archivo).
- **Polish (T025–T029)**: al final; necesitan el build en 3100.

### Dentro de cada historia

Tests (fallan) → función/cliente → componente → exports → página.

## Parallel Example

```text
# Foundational:
T002 constants/types | T003 promote test | T005 client test | T007 action test

# Tests de US1 juntos:
T009 section | T010 page | T011 e2e

# Después de US1:
US2 (T015 → T016 → T017) | US3 (T018, T019, T021 → T022; T020 después de T016 → T023, T024)
```

## Implementation Strategy

1. Setup y Foundational: cobertura, títulos, cliente y acción.
2. MVP: US1 (texto completo en el HTML inicial + banner).
3. US2 (error/vacío) y US3 (SEO).
4. Polish: E2E completo, paridad, regresión, gates y Lighthouse.

## Notes

- Commit por tarea o grupo lógico, con conventional commits, cuando el
  usuario lo pida.
- Ninguna tarea escribe en la API; la paridad aborta cualquier pedido
  no-GET.
- Follow-ups fuera de alcance: numeración y erratas del texto legal (sin
  títulos "10."/"11.", "14." repetido); los administra el negocio.

---

## Analyze remediation (2026-09-24)

`/speckit-analyze` se corrió sobre spec, plan y tasks (con research,
data-model, contracts, quickstart y la constitución); como el usuario delegó
las decisiones, se aplicaron todas las remediaciones. Re-análisis: 0
CRITICAL y 0 HIGH; 14/14 FR y 8/8 SC con al menos una tarea; 29 tareas,
ninguna sin requisito o historia asociada; cero marcadores sin resolver. El
invariante de integridad del texto (SC-001) y la regla de títulos (R5) se
validaron con un prototipo sobre la respuesta real (scratchpad
`terminos/proto.cjs`): 14 `h2` y el mismo texto que producción (25.906
caracteres, mismo SHA-256).

| ID | Severidad | Hallazgo | Remediación aplicada |
|---|---|---|---|
| U1 | MEDIUM | FR-004 exige "sin espacio adicional" antes de cada título (el párrafo vacío ya es la línea en blanco y `LegalDocument` agrega `mt-[1lh]` al `h2`); ninguna tarea lo medía | T026: medir la `y` del segundo título (una sola línea en blanco); riesgo anotado en plan |
| I1 | LOW | plan.md decía "~9 archivos nuevos"; la estructura lista 8 | plan: "8 archivos nuevos (más sus tests)" |
| I2 | LOW | quickstart mencionaba `.env` además de `.env.local`; solo existe `.env.local` | quickstart corregido |
| F1 | LOW | T009/T015 y T010/T016/T020 editan los mismos archivos | Dependencies: en serie |
| A1 | LOW | Historia 1 escenario 4 ("abre el cliente de correo") no es automatizable | Aceptado: T005/T011/T025 verifican `href="mailto:…"`; el navegador resuelve el esquema |
| A2 | LOW | Historia 2 escenario 2 (reintento que muestra los términos) no es verificable en E2E: el fetch es del servidor de Next y la ruta se prerenderiza | Aceptado (research R10): T007 (`updateTag`), T015 (acción + `refresh`, sin `fetch` del navegador) y T016 lo cubren a nivel unitario, como `003` |
| A3 | LOW | Los E2E (T011, T025) dependen del texto vivo de la API ("1. INTRODUCCIÓN", "15. DATOS PERSONALES", 2 `mailto:`) | Aceptado: mismo criterio que `003`; solo se fijan bordes estables; riesgo en plan |
| K1 | LOW | Principio I (shadcn/Radix): `RetryButton` usa el `Button` existente (base-ui, desvío registrado en `007`/`008`) | Sin cambio: no se agregan primitivas; el follow-up de enmienda sigue abierto allí |

Cobertura de requisitos (resumen): FR-001 T014/T025 · FR-002
T009/T015/T016 · FR-003 T005/T006/T026 · FR-004 T003/T004/T009/T010/T026 ·
FR-005 T025/T026 · FR-006 T010/T016/T025 · FR-007 T010/T011/T025/T028 ·
FR-008 T005/T011/T015 · FR-009 T007/T008/T015/T016/T017 · FR-010
T005/T015/T017 · FR-011 T005 · FR-012 T018–T024/T028 · FR-013 T026 ·
FR-014 T027. SC-001 T026 · SC-002 T026 · SC-003 T010/T025/T029 · SC-004
T019/T028/T029 · SC-005 T011 · SC-006 T029 · SC-007 T015/T016 · SC-008
T027.

---

## Implementation notes (2026-09-24)

**Estado**: 29/29 tareas cerradas. Decisiones tomadas por delegación del
usuario, consistentes con spec/plan/research.

### Failing-first (Strict TDD)

| Test | Falló primero por | Luego |
|---|---|---|
| T003 `promote-section-titles.test.ts` | `../lib/promote-section-titles` no existía | 12/12 verdes tras T004 |
| T005 `client.test.ts`, T007 `actions.test.ts` | `../client` / `../actions` no existían | verdes tras T006/T008 |
| T009 sección, T010 página | módulos inexistentes (`../components/…`, `../page`) | verdes tras T012–T014 |
| T011 E2E | ruta 404 sobre el build anterior en 3100 (2/2 ✘) | 2/2 ✓ tras el build nuevo |
| T015 (error/vacío/loading ×4), T016 (página con falla) | sin `alert`, botón ni mensaje (5 ✘) | verdes tras T017 |
| T018 JSON-LD, T019 metadata, T020 JSON-LD en página ×2, T021 sitemap | módulo inexistente / `metadata` undefined / 0 scripts / entrada ausente | verdes tras T022–T024 |
| T025 (E2E completo, escrito sobre la ruta ya implementada) | pasó de inmediato | **Verificación por mutación** con un build mutante (`promoteSectionTitles` identidad + `[&_a]:no-underline!`): fallan 5/8 (primer `h2`, esquema de encabezados, enlaces subrayados, navegación desde el footer, sin JavaScript); los 3 no afectados (banner, 375/320px) pasan. Se restauró y se reconstruyó |

### Decisiones

- **Títulos (R5)**: regla sobre la salida de `sanitizeRichText`; 14 `h2` con
  el texto actual. `[&_h2]:mt-0!` en el `RichText` anula el `mt-[1lh]` de
  `LegalDocument` (el párrafo vacío ya es la línea en blanco): paridad Δ0
  en el segundo título. `LegalDocument`, `RichText`, `RetryButton` y
  `core/` no se tocaron.
- **Estados**: el error usa `text-destructive` con el tamaño heredado del
  cuerpo (14px) y `RetryButton` compartido; `loading` se renderiza como
  vacío (nunca se produce). `text` ausente/`null` = vacío; `text` no string
  = error.
- **Build**: `○ /terminos-y-condiciones` con Revalidate `1h` / Expire `1y`
  (igual que `/quienes-somos`).
- **HTML servido**: 173 KB; el payload RSC repite el HTML del
  `dangerouslySetInnerHTML` (por eso `rg '<h2>'` cuenta 28; en el DOM y con
  `'<h2>[^<]*</h2>'` son 14; quickstart §3 corregido).

### Paridad (T026) — build 3100 vs producción

Harness: `terminos/terms-parity.mjs` + `terms-diff.mjs` + `terms-comp.py`
(scratchpad; bloques = cada hijo del cuerpo, 208 = 194 `p` + 14 títulos,
con líneas y cortes por palabra sobre todos los nodos de texto).

| Bloque | 1440 | 1024 | 768 | 375 |
|---|---|---|---|---|
| sección (alto, padding), wrapper, `h1` (caja y estilos), header, cuerpo | 0 | 0 | 0 | 0 |
| 208 bloques: `y`, alto, líneas, cortes, estilos (`p` y `h2`↔`strong`) | 0, todos = | 0, todos = | 0, todos = | 0, todos = |
| títulos 1 / 2 / último (`y`) | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| 2 enlaces `mailto:` (caja, color `rgb(37, 86, 240)`, subrayado, offset 3px, cursor) y hover | 0 | 0 | 0 | 0 |
| título del banner | 0 | 0 | 0 | 0 |
| footer (alto) | 0 | 0 | 0,4 | 0,4 |
| alto del documento desde la sección | 0 | 0 | 0 | 0 |
| texto completo (25.906 caracteres, SHA-256) | idéntico | idéntico | idéntico | idéntico |
| píxeles > 40 en la sección | 0 | 0 | 0 | 0 |

- Diferencia de píxeles solo en el banner a 1024/768 (1.339 / 1.059 px):
  el orden de pintado imagen/texto de `BannerCta`, open item ya registrado
  en `009` (no se toca, FR-014).
- Capturas lado a lado inspeccionadas (inicio, enlaces, final y hover).

### Regresión, gates y Lighthouse (T027–T029)

- `npx vitest run --coverage`: 117 archivos / 596 tests ✓; global 96,36 %
  stmts / 88,93 % branches. `features/terms-conditions/**`: 100 % en
  líneas, ramas y funciones. El caso `loading` de T015 existe sobre todo
  por exhaustividad (cubre una rama que no se produce en runtime), aunque
  fija la regla del data-model.
- `npm run lint -- --max-warnings=0` ✓, `npx tsc --noEmit -p .` ✓,
  Prettier ✓ en los archivos nuevos, `npx next build` ✓.
- quickstart §3 (curl): título, canónica y `og:url`/`og:title` propios, un
  `h1`, 14 `h2`, 2 `mailto:`, JSON-LD `WebPage` con la URL canónica,
  "15. DATOS PERSONALES" en el HTML, 0 menciones a
  `api.pasalaposta.com`/`S:0`/`aria-busy`/estilos en línea, sitemap
  `yearly`/`0.3`.
- `shared/` y `core/`: sin cambios de esta feature (sus cambios pendientes
  son de `007`–`009`); `009` sigue con su paridad porque `LegalDocument` no
  cambió.
- E2E, todas las specs juntas contra 3100: 51 ✓ / 5 ✘, todas fuera de esta
  ruta: `home-account-activation` ×2 (fallo previo conocido) y `contacto`
  "Corporativo" + `layout-navigation` desktop y mobile (timeout de
  `goto('/')` en paralelo; 10/10 ✓ con `--workers=1`). `politica-de-privacidad`
  y el caso inestable de `004` pasaron.
- Lighthouse:

| | Perf | A11y | BP | SEO | CLS | LCP |
|---|---|---|---|---|---|---|
| Local mobile | 92 | 100 | 96 | 92 | 0 | 3,3 s |
| Local desktop | 99 | 100 | 96 | 92 | 0 | 1,0 s |
| Prod mobile | 50 | 89 | 77 | 67 | 0 | 14,7 s |
| Prod desktop | 78 | 93 | 77 | 69 | 0 | 2,9 s |

  Local: `heading-order` y `canonical` pasan; fallan solo `link-text`
  ("Click aquí" de `BannerCta`, heredado) y `errors-in-console` (404 del
  prefetch de `/ingresar` y `/registrarse`, rutas aún no migradas), igual
  que `009`. Producción falla además `heading-order`, `landmark-one-main`,
  `link-name`, `aria-command-name`, `crawlable-anchors`, `canonical` y
  `robots-txt`. El LCP móvil local (3,3 s) refleja el texto largo (HTML de
  173 KB con el payload RSC).

### Open items

- `BannerCta` (shared): orden de pintado de 768 a 1199px (heredado de `009`).
- Contenido (negocio/legal): numeración del texto (sin títulos "10."/"11.",
  "14." repetido) y erratas.
- Peso del HTML: el payload RSC duplica el texto (~30 KB); si hiciera falta,
  evaluar en una feature transversal (no afecta CLS ni la paridad).
