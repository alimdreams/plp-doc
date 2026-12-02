---

description: "Task list for 009-politica-de-privacidad"
---

# Tasks: Página "Política de privacidad"

**Input**: Documentos de diseño en `specs/009-politica-de-privacidad/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md,
contracts/privacy-policy-page.md, quickstart.md

**Tests**: son OBLIGATORIOS (Principio VII, Strict TDD). En cada bloque, los
tests se escriben primero y deben FALLAR antes de implementar.

**Convenciones heredadas**:
- La paridad se compara contra producción.
- El navegador nunca llama a `api.pasalaposta.com` (esta página no usa la
  API).
- La ruta va en español; los identificadores y la carpeta de feature, en
  inglés (`features/privacy-policies`, nombre del módulo Angular).
- Se usan variantes arbitrarias `min-[992px]:`, nunca mezcladas con `sm:`,
  `md:`, `lg:` o `xl:`.
- Next 16 tiene cambios incompatibles: antes de escribir la página, la
  metadata o el sitemap, leer las guías de `node_modules/next/dist/docs/`
  que lista `plan.md` (Technical Context).
- `shared/` y `core/` nunca importan de `features/`; las features no
  importan entre sí.
- Sin `loading.tsx` en la ruta (lección de `007`).
- Esta feature no implementa nada de `010`; solo deja `LegalDocument` en
  `shared/` (plan, "Reutilización por `010`").

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: paralelizable (archivos distintos, sin dependencias pendientes).
- **[Story]**: US1 a US3 según `spec.md`.

---

## Phase 1: Setup

- [X] T001 [P] Agregar `"features/privacy-policies/**/*.{ts,tsx}"` a `coverage.include` y `"features/privacy-policies/index.ts"` a `coverage.exclude` en `vitest.config.ts`.

---

## Phase 2: Foundational (bloqueante)

**Propósito**: datos fijos y plantilla compartida (research R3, R4).

**⚠️ CRÍTICO**: ninguna historia empieza antes de terminar esta fase.

- [X] T002 [P] Crear `features/privacy-policies/types.ts` (`PrivacyPolicySection`, `PrivacyPolicyDocument` según `data-model.md`), `features/privacy-policies/constants.ts` (`PRIVACY_POLICY_TITLE`, `PRIVACY_POLICY_PATH`) y `features/privacy-policies/index.ts` como único punto de entrada (vacío por ahora).
- [X] T003 [P] Test de los datos en `features/privacy-policies/__tests__/data.test.ts` (data-model):
  - `PRIVACY_POLICY.sections` tiene 15 elementos; los títulos, en orden, son los del contract §2 (sin el prefijo "N. ").
  - Cantidad de `paragraphs` por sección: `[2,1,1,3,2,2,1,4,4,1,1,2,2,1,1]`.
  - `intro` empieza con "PASA LA POSTA (en adelante “PLP” o “Nosotros”)"; el último párrafo de la sección 15 termina en "info@pasalaposta.com.".
  - Ningún texto vacío ni con espacios al inicio/fin; ninguno contiene `<`, `>` ni entidades (`/&[a-z#0-9]+;/i`).
  - Integridad (SC-001): concatenar sin separador `intro` y, por sección, `` `${n}. ${title}` `` + `paragraphs`, colapsar `/\s+/g` → `" "` y `trim` → longitud 15551 y SHA-256 (`node:crypto`) `bd8efeaf6236787da4d7c0458b4ef239d446f036fac09e93ad99daf23b6279e1`.
  Debe fallar.
- [X] T004 Crear `features/privacy-policies/data.ts` (`PRIVACY_POLICY`) con un script descartable del scratchpad que parte el HTML de `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/app/main/modules/front/privacy-policies/data.ts` por `<br><br>` y `<br>`, quita `<strong>`/`<span>`/`<p>`, decodifica entidades en un DOM y quita el prefijo "N. " de los títulos (research R3). No editar el texto a mano. Depende de T002 y T003.
- [X] T005 [P] Test de `shared/components/legal-document.tsx` en `shared/components/__tests__/legal-document.test.tsx` (research R4):
  - Un único `heading` nivel 1 con `title` e `id` = `titleId` (por defecto `"legal-title"`); la `region` se nombra con ese título (`aria-labelledby`).
  - `children` se renderiza dentro de `[data-slot="legal-body"]`, después del `header`.
  - Reutilizable sin contenido propio (FR-012): con otro `title` ("¡Términos y condiciones!") y `titleId`, y un hijo con un `<a href="mailto:…">`, renderiza ese título y ese hijo sin agregar texto propio.
  - Clases: sección `pt-8 pb-8 min-[992px]:pt-16 min-[992px]:pb-16`; wrapper `mx-auto min-[992px]:max-w-[888px]`; header `mb-6`; `h1` `text-[28px] leading-[35.84px] font-medium tracking-[-0.25px] text-foreground min-[992px]:text-[45px] min-[992px]:leading-[52px]`; cuerpo `text-justify text-sm leading-[1.42] text-text-secondary min-[992px]:leading-normal [&_h2]:mt-[1lh] [&_h2]:font-bold [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-3`.
  Debe fallar.
- [X] T006 Implementar `shared/components/legal-document.tsx` (`LegalDocument`, Server Component sin estado, sin imports de `features/`; comentario que remite a `.section-legal` de Angular y a su reutilización en `010`). Depende de T005.

**Checkpoint**: `npx vitest run features/privacy-policies shared/components/__tests__/legal-document.test.tsx` en verde.

---

## Phase 3: Historia 1 - Leer la política de privacidad (P1) 🎯 MVP

**Objetivo**: `/politica-de-privacidad` muestra el título, el texto completo
y el banner de comunidad, en el HTML inicial.

**Prueba independiente**: quickstart §3 y §4.

### Tests ⚠️

- [X] T007 [P] [US1] Test de `features/privacy-policies/components/privacy-policy-section.tsx` en `features/privacy-policies/__tests__/privacy-policy-section.test.tsx`:
  - `heading` nivel 1 `PRIVACY_POLICY_TITLE` con `id="privacy-policy-title"`; `region` nombrada por él.
  - 15 `heading` nivel 2 con `"1. INFORMACIÓN RECOPILADA"` … `"15. CONTACTO"` en orden.
  - Dentro de `[data-slot="legal-body"]`: 29 `p` (intro + 28) y 15 `h2`, en el orden intro → (h2 → sus p)×15; sin `a`.
  - El `textContent` del cuerpo, colapsado como en T003, tiene el mismo SHA-256 (SC-001).
  Debe fallar.
- [X] T008 [P] [US1] Test de la página en `app/(public)/politica-de-privacidad/__tests__/page.test.tsx`: renderiza `PrivacyPolicySection` y, después, el `BannerCta` `community` ("Únete a nuestra comunidad de WhatsApp!"); y un test de sistema de archivos que falla si existe `app/(public)/politica-de-privacidad/loading.tsx` (FR-007). Debe fallar.
- [X] T009 [P] [US1] Crear `e2e/politica-de-privacidad.spec.ts` con el `beforeEach`/`afterEach` que falla si el navegador pide `api.pasalaposta.com` (patrón de `e2e/preguntas-frecuentes.spec.ts`) y dos casos iniciales: (a) `h1` visible y 15 `h2` en el cuerpo; (b) `test.use({ javaScriptEnabled: false })`: `h1`, los 15 `h2` y el último párrafo visibles, `[aria-busy="true"]` con 0 elementos. Debe fallar (la ruta aún no existe).

### Implementación

- [X] T010 [US1] Implementar `features/privacy-policies/components/privacy-policy-section.tsx` (Server Component; research R7): `LegalDocument` con `titleId="privacy-policy-title"`, `p` para `intro` y, por sección, `h2` `` `${n}. ${title}` `` + un `p` por párrafo (`key` estable). Sin clases de tipografía propias. Depende de T004, T006 y T007.
- [X] T011 [US1] Exportar `PrivacyPolicySection` y `PRIVACY_POLICY_PATH` desde `features/privacy-policies/index.ts` (`buildPrivacyPolicyJsonLd` se agrega en T019).
- [X] T012 [US1] Crear `app/(public)/politica-de-privacidad/page.tsx` (`PrivacyPolicyPage`, Server Component, sin `loading.tsx`): `PageContainer` > `PrivacyPolicySection` + `BannerCta variant="community"`, con un comentario sobre la ausencia de `loading.tsx` (lección de `007`). Verificar `npx next build` → `○ /politica-de-privacidad`. Depende de T008, T010 y T011; T009 debe pasar contra el build en 3100.

**Checkpoint**: MVP navegable; T007–T009 en verde.

---

## Phase 4: Historia 2 - Ubicar una sección (P2)

**Objetivo**: estructura de encabezados sin saltos (FR-004, SC-003).

**Prueba independiente**: recorrer los encabezados con un lector de
pantalla; buscar "DERECHOS DE ACCESO".

### Tests ⚠️

- [X] T013 [P] [US2] Ampliar `app/(public)/politica-de-privacidad/__tests__/page.test.tsx`: la secuencia de niveles de todos los encabezados de la página es `[1, 2×15, 3]` (h1 → h2 → h3 del banner, sin saltos); el `h2` de la sección 8 contiene "DERECHOS DE ACCESO". Debe fallar si algún título quedara como `strong` o con otro nivel.

### Implementación

- [X] T014 [US2] Ajustar `features/privacy-policies/components/privacy-policy-section.tsx` hasta pasar T013 (si ya pasa, registrar en Implementation notes la verificación por mutación: cambiar un `h2` por `h3` o `strong` debe fallar T007 o T013). Depende de T013.

---

## Phase 5: Historia 3 - SEO (P3)

**Objetivo**: FR-008, FR-009 y FR-007 a nivel HTML.

**Prueba independiente**: quickstart §3.

### Tests ⚠️

- [X] T015 [P] [US3] Test de `features/privacy-policies/json-ld.ts` en `features/privacy-policies/__tests__/json-ld.test.ts`: `buildPrivacyPolicyJsonLd()` es igual al objeto del contract §3 (con `SITE_URL`); `serializeJsonLd` del resultado no contiene `</`. Debe fallar.
- [X] T016 [P] [US3] Test de metadata en `app/(public)/politica-de-privacidad/__tests__/metadata.test.ts` (contract §3): `title`, `description`, `alternates.canonical`, `openGraph` (`title`, `description`, `url`, `siteName`, `locale` `es_PE`, `type` `website`). Debe fallar.
- [X] T017 [P] [US3] Ampliar `app/(public)/politica-de-privacidad/__tests__/page.test.tsx`: un único `script[type="application/ld+json"]` cuyo JSON tiene `@type` `WebPage` y `url` `${SITE_URL}/politica-de-privacidad`. Debe fallar.
- [X] T018 [P] [US3] Ampliar `app/__tests__/sitemap.test.ts`: incluye `${SITE_URL}/politica-de-privacidad` con `changeFrequency: "yearly"` y `priority: 0.3`. Debe fallar.

### Implementación

- [X] T019 [US3] Implementar `features/privacy-policies/json-ld.ts#buildPrivacyPolicyJsonLd()` (URL = `${SITE_URL}${PRIVACY_POLICY_PATH}`) y exportarlo en `features/privacy-policies/index.ts` (research R6). Depende de T015.
- [X] T020 [US3] En `app/(public)/politica-de-privacidad/page.tsx`: `export const metadata` (contract §3; canónica y `og:url` = `${SITE_URL}${PRIVACY_POLICY_PATH}`, con `SITE_URL` de `@core/site-config`) y el `<script type="application/ld+json">` con `serializeJsonLd(buildPrivacyPolicyJsonLd())`. Depende de T016, T017 y T019.
- [X] T021 [US3] Agregar `/politica-de-privacidad` a `app/sitemap.ts`. Depende de T018.

---

## Phase 6: Polish

- [X] T022 Completar `e2e/politica-de-privacidad.spec.ts` (quickstart §4; esperar `load` + 2 s, no `networkidle`):
  - Un único `h1`; 15 `h2` en el orden del contract; niveles de encabezado de la página `h1 → h2 → h3`.
  - Último párrafo ("Si tiene preguntas sobre esta Política de Privacidad…") visible; banner de comunidad entre el texto y el footer.
  - Desde `/preguntas-frecuentes` (estática, sin llamadas a la API), el enlace "Políticas de privacidad" del footer lleva a la ruta (FR-001); al llegar, el `h1` y el primer `h2` están visibles y no hay `[aria-busy="true"]` (sin esqueleto en navegación interna, Caso Límite).
  - A 375px y a 320px (equivalente a zoom 200% de 640px, Caso Límite), `document.documentElement.scrollWidth` ≤ ancho del viewport (sin desplazamiento lateral).
  - Se conservan el caso sin JavaScript y la guardia de T009.
- [X] T023 Paridad visual (T-parity) contra `https://www.pasalaposta.com/politica-de-privacidad` a **1440, 1024, 768 y 375px** (quickstart §5), abortando todo pedido no-GET a `api.pasalaposta.com`. Bloques: sección (alto, padding), wrapper (x, ancho), `h1` (alto, fuente, interlineado, tracking, color), cuerpo (y, alto), estilos computados de `p` y `h2` (fuente, peso, interlineado, color, `text-align`) contra `p`/`strong` de producción, `y` de los títulos 1 y 15, y posición/alto del banner de comunidad. Ajustar con variantes arbitrarias hasta 4px o menos (SC-002, FR-011); referencias en research R8. Capturas lado a lado (página completa) inspeccionadas.
- [X] T024 Regresión (quickstart §6, FR-013, SC-007): `npx vitest run shared core app features` y E2E `quienes-somos`, `como-participar`, `apoyo-social` y `preguntas-frecuentes` contra el build en 3100. Confirmar con `git diff --stat` que los únicos cambios en `shared/` son `legal-document.tsx` y su test, y que `core/` no cambió.
- [X] T025 Gates: `npm run lint` (cero warnings), `npx tsc --noEmit -p .`, `npx vitest run --coverage` (≥80% statements/branches/functions/lines en `features/privacy-policies/**` y en `shared/components/legal-document.tsx`, sin bajar de 80% en `shared/**` ni `core/**`), `npx next build` (`○ /politica-de-privacidad`, sin revalidación) y quickstart §3 con `curl` (título, canónica y `og:url` propios, un `<h1>`, 15 `<h2>`, JSON-LD `WebPage` con la URL canónica, último párrafo en el HTML, 0 `S:0`/`aria-busy`/menciones a la API, sitemap). Corregir lo que falle.
- [X] T026 Lighthouse mobile y desktop sobre el build (`npx lighthouse http://localhost:3100/politica-de-privacidad`) y sobre producción. CLS ≤ 0,1 obligatorio (SC-006); accesibilidad sin auditorías fallidas propias de la página, `heading-order` incluido (SC-003; el "Click aquí" heredado de `BannerCta` se anota como en `007`/`008`); SEO sin faltantes de metadatos (SC-004). Anotar los resultados acá.

---

## Dependencies & Execution Order

- **Setup (T001)**: sin dependencias.
- **Foundational (T002–T006)**: bloquea todo.
- **US1 (T007–T012)**: MVP. Depende de Foundational.
- **US2 (T013–T014)**: depende de T012 (la página existe). T013 y T017 editan
  el mismo archivo (`page.test.tsx`): van en serie (T013 → T017), aunque US2
  y US3 avancen en paralelo.
- **US3 (T015–T021)**: T019 depende de T002; T020 de T012. Independiente de
  US2.
- **Polish (T022–T026)**: al final; T022–T024 y T026 necesitan el build en
  3100.

### Dentro de cada historia

Tests (fallan) → datos/plantilla → componente → exports → página.

## Parallel Example

```text
# Foundational:
T002 types/constants | T003 data test | T005 legal-document test

# Tests de US1 juntos:
T007 section | T008 page | T009 e2e

# Después de US1, en paralelo:
US2 (T013 → T014) | US3 (T015, T016, T018 → T019; T017 después de T013 → T020, T021)
```

## Implementation Strategy

1. Setup y Foundational: cobertura, datos (con hash) y `LegalDocument`.
2. MVP: US1 (texto completo en el HTML inicial + banner).
3. US2 (encabezados) y US3 (SEO) en paralelo.
4. Polish: E2E completo, paridad, regresión, gates y Lighthouse.

## Notes

- Commit por tarea o grupo lógico, con conventional commits, cuando el
  usuario lo pida.
- Ninguna tarea escribe en la API; la paridad aborta cualquier pedido
  no-GET.
- Follow-ups fuera de alcance: erratas del texto legal (sección 13
  repetida, "subjet") y enlazar correos/URL del texto (decisión de
  contenido/legal).

---

## Analyze remediation (2026-09-24)

`/speckit-analyze` se corrió sobre spec, plan y tasks (con research,
data-model, contracts, quickstart y la constitución); como el usuario delegó
las decisiones, se aplicaron todas las remediaciones. Re-análisis: 0
CRITICAL y 0 HIGH; 13/13 FR y 7/7 SC con al menos una tarea; 26 tareas,
ninguna sin requisito o historia asociada; cero marcadores sin resolver. El
invariante de integridad del texto (hash de SC-001) se validó con un
prototipo de la transcripción de T004 (scratchpad `privacidad/proto.cjs`):
15.551 caracteres y el mismo SHA-256 que producción, 28 párrafos, sin
espacios en los bordes ni caracteres `&<>`.

| ID | Severidad | Hallazgo | Remediación aplicada |
|---|---|---|---|
| F1 | MEDIUM | T013 (US2) y T017 (US3) editan el mismo `page.test.tsx`, ambas `[P]`, con US2 y US3 declaradas en paralelo | Dependencies y Parallel Example: T013 → T017 en serie |
| U1 | MEDIUM | Caso Límite "zoom 200%" sin tarea | T022: `scrollWidth` ≤ viewport también a 320px |
| U2 | MEDIUM | FR-012 (plantilla reutilizable por `010`) solo se probaba con el contenido de privacidad | T005: caso con otro título/`titleId` y un hijo con enlace, sin texto propio de la plantilla |
| U3 | MEDIUM | T022 navegaba desde `/`, cuyo navegador podría pedir la API y romper la guardia del `afterEach` sin relación con esta página | T022: navegar desde `/preguntas-frecuentes` (estática, sin API) |
| U4 | LOW | Caso Límite "sin esqueleto en navegación interna" sin verificación | T022: tras la navegación del footer, `h1`/`h2` visibles y 0 `[aria-busy]` |
| I1 | LOW | `PRIVACY_POLICY_PATH` se exportaba pero ni la metadata ni el JSON-LD lo usaban | T019 y T020 construyen la URL con `PRIVACY_POLICY_PATH` |
| A1 | LOW | Historia 2, escenario 2 (Ctrl/Cmd+F) no es automatizable | Aceptado: T013 verifica que el texto buscado está en el `h2` 8; la búsqueda nativa encuentra texto del DOM |
| A2 | LOW | La `y` del `h2` (bloque) y la del `strong` de producción (inline, caja de 17px) difieren ~1,4–2px por construcción | Aceptado y documentado en research R8; dentro de la tolerancia de 4px |
| K1 | LOW | Principio II: `shared/components/legal-document.tsx` tiene un solo consumidor al cerrar esta feature | Aceptado: es UI sin lógica de dominio y `010` es su segundo consumidor (plan, "Reutilización por `010`"); no es un desvío |
| K2 | LOW | Principio IV (unión de estados) sin flujo de datos remotos | Sin cambio: N/A justificado en el Constitution Check (research R2) |

Sin hallazgos de nivel constitución: esta feature no usa primitivas de
shadcn/base-ui, así que no repite el desvío del Principio I registrado en
`007`/`008` (su follow-up de enmienda PATCH sigue abierto allí).

Cobertura de requisitos (resumen): FR-001 T012/T022 · FR-002
T005/T007/T022/T023 · FR-003 T003/T004/T007/T022 · FR-004
T005/T007/T013/T014/T023 · FR-005 T005/T023 · FR-006 T008/T012/T022 ·
FR-007 T008/T009/T022/T025 · FR-008 T016/T018/T020/T021/T025 · FR-009
T015/T017/T019/T020 · FR-010 T009/T022/T025 · FR-011 T023 · FR-012
T005/T006 · FR-013 T024. SC-001 T003/T007 · SC-002 T023 · SC-003
T013/T026 · SC-004 T016/T025/T026 · SC-005 T009/T022 · SC-006 T026 ·
SC-007 T024.

---

## Implementation notes (2026-09-24)

**Estado**: 26/26 tareas cerradas. Decisiones tomadas por delegación del
usuario, consistentes con spec/plan/research.

### Failing-first (Strict TDD)

| Test | Falló primero por | Luego |
|---|---|---|
| T003 `data.test.ts` | `../data` no existía | verde tras T004 (15.551 caracteres, SHA-256 igual al de producción) |
| T005 `legal-document.test.tsx` | `../legal-document` no existía | verde tras T006 |
| T007 `privacy-policy-section.test.tsx`, T008 `page.test.tsx` | módulos inexistentes | verdes tras T010–T012 |
| T009 E2E | ruta 404 sobre el build anterior en 3100 (2/2 ✘) | 2/2 ✓ tras el build nuevo |
| T015 JSON-LD, T016 metadata, T017 JSON-LD en página, T018 sitemap | módulo inexistente / `metadata` undefined / 0 scripts / entrada ausente | verdes tras T019–T021 |
| T013 (esquema de encabezados) | pasó de inmediato (T010 ya usaba `h2`) | **T014, verificación por mutación**: `h2`→`h3` y `h2`→`p>strong` hacen fallar 4 tests (T007 ×2, T008, T013); se restauró |

T022 (E2E completo) se escribió en Polish sobre la ruta ya implementada
(7/7 ✓); el caso inicial de T009 sí se vio fallar.

### Decisiones

- **Transcripción (T004)**: script descartable del scratchpad
  (`privacidad/gen-data.cjs`) sobre el `data.ts` de Angular, parseado en un
  DOM de Chromium; `data.ts` se formateó con Prettier. Erratas literales.
- **Claves React**: `title` para secciones (únicos) e índice para los
  párrafos (datos fijos, nunca se reordenan).
- **`LegalDocument`**: `[&_h2]:mt-[1lh]` se mantuvo (la paridad dio Δ0; no
  hizo falta el plan B `mt-[19.88px]`). Sin `cn`/`className` (no hay
  consumidor que lo necesite; `010` lo agrega si lo requiere).
- **Colores**: `text-primary` (#2556f0) = `--txt-secondary-brand` de Angular
  (verificado en `_vars.scss:44`).

### Paridad (T023) — build 3100 vs producción

Harness: `privacidad/priv-parity.mjs` + `priv-diff.mjs` + `priv-comp.py`
(scratchpad). Posiciones relativas al inicio de la sección; se comparan
también el corte de línea de cada uno de los 44 bloques (intro, 15 títulos,
28 párrafos) por la posición de la primera palabra de cada línea.

| Bloque | 1440 | 1024 | 768 | 375 |
|---|---|---|---|---|
| wrapper (x, y, ancho) | 0 | 0 | 0 | 0 |
| `h1` (caja, fuente, interlineado, tracking, color) | 0 | 0 | 0 | 0 |
| header (alto, mb) / cuerpo (x, y, ancho, alto) | 0 | 0 | 0 | 0 |
| 44 bloques de texto: `y`, líneas, cortes, estilos | 0, cortes = | 0, cortes = | 0, cortes = | 0, cortes = |
| título 1 / título 15 (`y`) | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| banner (y, alto) y título del banner | 0 | 0 | 0 | 0 |
| footer (y, alto) | 0 | 0 | 0,4 | 0,4 |
| alto del documento desde la sección | 0 | 0 | 0 | 0 |
| diferencia de píxeles (sección + banner) | 0 px | solo banner | solo banner | 0 px |

- `section`/banner difieren en `x`/ancho solo por dónde está el padding:
  Angular lo pone dentro de `section.section-legal` y de `app-banner-cta`;
  acá lo pone `PageContainer`. Los contenidos (wrapper, textos, banner
  visible) coinciden al píxel.
- Diferencia de píxeles del banner a 1024/768: orden de pintado de
  `BannerCta` (compartido, previo a esta feature): producción dibuja la
  imagen de autos encima del título; Next deja el texto encima
  (`relative z-10`). No se toca (FR-013); ver Open items.
- Las capturas de página completa pierden imágenes `loading="lazy"`
  (banner a 768, logo del footer) por el redimensionado de Playwright; se
  verificó con capturas de viewport que cargan igual que en producción.
- 320px: `scrollWidth` = 320 (sin desplazamiento lateral).

### Regresión, gates y Lighthouse (T024–T026)

- `npx vitest run --coverage`: 110 archivos / 549 tests ✓; global 96,26 %
  stmts / 88,69 % branches. `features/privacy-policies/**` y
  `shared/components/legal-document.tsx`: 100 % en todo (ningún test es solo
  de cobertura: todos verifican comportamiento o contrato).
- `npm run lint -- --max-warnings=0` ✓, `npx tsc --noEmit -p .` ✓,
  `npx next build`: `○ /politica-de-privacidad` sin revalidación.
- quickstart §3 (curl): título, canónica y `og:url` propios, un `h1`, 15
  `h2`, JSON-LD `WebPage` con la URL canónica, último párrafo en el HTML, 0
  menciones a `api.pasalaposta.com`/`S:0`/`aria-busy`, sitemap `yearly`/`0.3`.
- `shared/`: solo `legal-document.tsx` y su test son nuevos; `core/` sin
  cambios de esta feature (sus cambios pendientes son de `007`/`008`).
- E2E, todas las specs juntas contra 3100: 44 ✓ / 4 ✘, todas fuera de esta
  ruta: `home-account-activation` ×2 (falla también aislada; fallo previo,
  con error-context versionado en `529a6d2`), `contacto` "Corporativo" y
  `layout-navigation` desktop (timeout de `goto('/')` en paralelo; pasan
  con `--workers=1`). El caso inestable de `004` pasó.
- Lighthouse:

| | Perf | A11y | BP | SEO | CLS | LCP |
|---|---|---|---|---|---|---|
| Local mobile | 98 | 100 | 96 | 92 | 0 | 2,4 s |
| Local desktop | 100 | 100 | 96 | 92 | 0 | 0,6 s |
| Prod mobile | 49 | 88 | 77 | 67 | 0 | 8,1 s |
| Prod desktop | 82 | 93 | 77 | 69 | 0 | 2,1 s |

  Local: `heading-order` y `canonical` pasan; fallan solo `link-text`
  ("Click aquí" de `BannerCta`, heredado como en `007`/`008`) y
  `errors-in-console` (404 del prefetch de `/ingresar` y `/registrarse` del
  layout, rutas aún no migradas; igual en `008`). Producción falla además
  `heading-order`, `landmark-one-main`, `canonical` y `robots-txt`.

### Open items

- `BannerCta` (shared): orden de pintado imagen/texto de 768 a 1199px
  distinto de producción (producción tapa parte del título). Decidir en una
  feature del layout si se replica o se mantiene la legibilidad.
- `app/__tests__/sitemap.test.ts` tiene un problema de Prettier previo (línea
  de `quiero-vender`), no introducido acá.
- Follow-ups de contenido ya listados: erratas del texto legal y enlazar
  correos/URL.

### Qué reutiliza `010` tal cual

`shared/components/legal-document.tsx` (sección, columna de 888px, `h1`,
tipografía del cuerpo, `h2` con línea en blanco, estilos de enlace; probado
con "¡Términos y condiciones!" y un `mailto:`), el patrón de
metadata/JSON-LD `WebPage`/sitemap/E2E de esta feature, y los harnesses de
paridad del scratchpad (`priv-parity.mjs`, `priv-diff.mjs`, `priv-comp.py`,
`banner-vp.mjs`), cambiando selectores y ruta.
