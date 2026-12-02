# Implementation Plan: Página "Preguntas frecuentes"

**Branch**: `008-preguntas-frecuentes` | **Date**: 2026-09-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/008-preguntas-frecuentes/spec.md`

## Summary

Migrar `/preguntas-frecuentes` (Angular `front/faq`) a una ruta pública
estática que se renderiza en el servidor.

- **Datos**: las 27 preguntas y respuestas son fijas, como en Angular
  (`data.ts`); se transcriben a `features/faq/data.ts`. La llamada muerta a
  `contact-page/1/` no se migra, así que no hay caché, reintento ni estados
  de carga/error (research R2).
- **HTML**: las respuestas pasan por `sanitizeRichText` (perfil base de
  `core`, sin cambios) en el servidor; los enlaces ganan
  `rel="noopener noreferrer"` (R3).
- **Acordeón**: shadcn `accordion` (base-nova sobre `@base-ui/react`, agregado
  con `npx shadcn@latest add accordion`), con un disparador propio en la
  feature para el `h2` y la flecha de producción. Una sola respuesta abierta,
  todas cerradas al inicio, `hiddenUntilFound` para que las respuestas estén
  en el HTML (R4, R5, R8).
- **Layout**: `FaqSection` (Server Component) con título, bajada y lista;
  `PageContainer`, `RichText` y `BannerCta` (shared) sin cambios (R7).
- **SEO**: metadata con canónica y Open Graph propios (corrige producción),
  JSON-LD `FAQPage` con las 27 preguntas (producción declara 5) y sitemap
  (R6).
- **Sin `loading.tsx`**: lección de `007`; el E2E sin JavaScript lo protege.
- **Paridad**: se mide contra producción a 1440, 1024, 768 y 375px, cerrada y
  con respuestas abiertas.

## Technical Context

- **Language/Version**: TypeScript 5 (strict), React 19.2.8, Next.js 16.3.6
  (App Router, Turbopack).
- **Primary Dependencies**: ya instaladas. Tailwind 4, shadcn/ui (base-nova
  sobre `@base-ui/react` 1.8; se agrega `components/ui/accordion.tsx` con el
  CLI), `sanitize-html` y `server-only`. Sin dependencias npm nuevas.
- **Storage**: N/A. Contenido fijo en el código.
- **Testing**: Vitest + React Testing Library (Strict TDD), Playwright E2E
  (`e2e/preguntas-frecuentes.spec.ts`).
- **Target Platform**: navegadores modernos, 375px a 1440px o más.
- **Project Type**: web app (Next.js, un solo proyecto).
- **Performance Goals**: HTML inicial completo (título, bajada, 27 preguntas
  y 27 respuestas). Sin imágenes propias. CLS ≤ 0,1 (SC-007).
- **Constraints**: nunca hay llamadas del navegador a `api.pasalaposta.com`.
  Paridad de 4px o menos. Variantes arbitrarias `min-[Npx]:` únicamente,
  nunca mezcladas con `md:`/`lg:`/`xl:`. `shared/` y `core/` no importan de
  `features/`.
- **Next 16 (cambios incompatibles)**: antes de escribir código, leer en
  `node_modules/next/dist/docs/01-app/`:
  - `03-api-reference/04-functions/generate-metadata.md` y
    `03-api-reference/03-file-conventions/01-metadata/sitemap.md` (SEO);
  - `02-guides/json-ld.md` (datos estructurados);
  - `03-api-reference/03-file-conventions/loading.md` (por qué no hay
    `loading.tsx`: streaming y HTML sin JavaScript);
  - `03-api-reference/01-directives/use-client.md` (límite servidor/cliente
    del acordeón).
- **Scale/Scope**: 1 ruta estática, 27 entradas, ~9 archivos nuevos en la
  feature, 1 componente shadcn nuevo, 1 archivo compartido modificado
  (`app/sitemap.ts`).

## Constitution Check

*GATE: se evalúa antes de Phase 0 y de nuevo después de Phase 1.*

| Principio | Cumplimiento | Estado |
|---|---|---|
| I. Stack fijo | shadcn (base-nova sobre base-ui: Accordion) y Tailwind. Sin dependencias nuevas. Desvío preexistente "Radix" → base-ui justificado en Complexity Tracking. | ✅ (justificado) |
| II. Estructura por features | `features/faq/` con `index.ts` como único punto de entrada. Reusa `shared/` (`PageContainer`, `RichText`, `BannerCta`) y `core/` (`sanitizeRichText`, `serializeJsonLd`, `SITE_URL`) sin modificarlos. `toPlainText` queda en la feature (un consumidor). | ✅ |
| III. Server por defecto | Página y `FaqSection` son Server Components. Client: solo `FaqAccordion` (hoja, `"use client"`). | ✅ |
| IV. Estados explícitos | No aplica: no hay datos remotos (research R2). Sin flags booleanas: el estado abierto lo maneja el Root de base-ui. | ✅ N/A |
| V. Auth en cookies | No aplica: ruta pública. | ✅ N/A |
| VI. Mecánicas Next 16 | Sin params dinámicos ni caché (contenido fijo, ruta `○`); `"use cache"` innecesario. Docs de Next leídas antes de codificar (Technical Context). | ✅ |
| VII. TDD ≥80% | Tests primero: datos, `toPlainText`, `getFaqEntries`, JSON-LD, `FaqSection`, `FaqAccordion` (una abierta, teclado, ARIA, HTML sin JS), metadata, página y sitemap. E2E `preguntas-frecuentes` (incluye sin JavaScript). Cobertura ≥80% en `features/faq/**`. | ✅ |
| VIII. Alias `@` y cero warnings | `@core`, `@shared`, `@features`, `@/components/ui`. Lint limpio. | ✅ |
| IX. SEO | Metadata completa con canónica propia, JSON-LD `FAQPage` y sitemap. | ✅ |

**Re-check post-diseño**: sin violaciones nuevas. El desvío preexistente del
Principio I (base-ui en lugar de Radix) se repite con el acordeón y queda
justificado en Complexity Tracking con su follow-up.

## Project Structure

### Documentation (this feature)

```text
specs/008-preguntas-frecuentes/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/faq-page.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
app/
├── (public)/preguntas-frecuentes/
│   ├── page.tsx                  # FaqPage: metadata + JSON-LD + FaqSection + BannerCta (sin loading.tsx)
│   └── __tests__/{metadata,page}.test.ts(x)
├── __tests__/sitemap.test.ts     # + /preguntas-frecuentes
└── sitemap.ts                    # + /preguntas-frecuentes

components/ui/accordion.tsx       # NUEVO: npx shadcn@latest add accordion (base-nova), sin editar

features/faq/
├── index.ts                      # único punto de entrada
├── types.ts                      # RawFaqEntry, FaqEntry
├── constants.ts                  # FAQ_TITLE, FAQ_INTRO, FAQ_PATH
├── data.ts                       # FAQ_ENTRIES (27, literal de Angular data.ts)
├── json-ld.ts                    # buildFaqJsonLd
├── lib/
│   ├── get-faq-entries.ts        # server-only: número, id, label, answerHtml limpio, answerText
│   └── to-plain-text.ts          # HTML → texto (JSON-LD)
├── components/
│   ├── faq-section.tsx           # Server: header (h1 + bajada) + FaqAccordion
│   └── faq-accordion.tsx         # "use client": Accordion + FaqQuestion (h2 + chevron) + RichText
└── __tests__/…

e2e/preguntas-frecuentes.spec.ts
vitest.config.ts                  # coverage.include += features/faq/**; exclude features/faq/index.ts
```

**Structure Decision**: patrón de `003`/`007` sin la capa de datos remotos.
No se promueve nada a `shared/`/`core/`: todo lo compartido que se necesita
ya existe y se usa tal cual.

## Complexity Tracking

| Desvío | Por qué se necesita | Alternativa más simple descartada |
|---|---|---|
| Principio I nombra "shadcn/ui + Radix"; el acordeón es el de shadcn base-nova sobre `@base-ui/react`, igual que el Dialog de `004`–`007` | Es la base de shadcn que el proyecto ya tiene instalada (`components.json` `base-nova`); base-ui aporta ARIA, teclado y `hiddenUntilFound` | Agregar `@radix-ui/react-accordion`: dependencia nueva y dos sistemas de primitivas en paralelo |
| El disparador del acordeón usa `@base-ui/react/accordion` directo en la feature, en lugar de `AccordionTrigger` de shadcn | `AccordionTrigger` fija un `h3` y los íconos de lucide; la página necesita `h2` (orden de encabezados) y la flecha de producción | Editar el archivo generado de shadcn: se aparta del upstream y dificulta `shadcn diff` |

**Follow-up (fuera de esta feature)**: enmienda PATCH de la constitución
para nombrar la base real de shadcn/ui del proyecto ("shadcn/ui, estilo
base-nova sobre `@base-ui/react`") en el Principio I y en la Bitácora #2.
Ya registrado en `007`; esta feature no lo introduce.

## Riesgos y seguimiento

- **SSR de paneles cerrados (R5)**: si base-ui no emitiera en el HTML los
  paneles cerrados con `hiddenUntilFound`, las respuestas faltarían sin
  JavaScript. Mitigación: test de componente + E2E sin JavaScript (fallan
  primero); plan B `keepMounted` con `hidden`.
- **Limpiador (R3)**: un `href` relativo o un `mailto:` descartado cambiaría
  los enlaces. Mitigación: test con los 15 enlaces del contract §4.
- **Clases de shadcn**: `AccordionItem` trae `not-last:border-b` y
  `AccordionContent` `pb-2.5` y estilos de enlaces; se pisan con `className`
  (`cn` = clsx + tailwind-merge): `not-last:border-b-0` en el ítem (evita
  el borde doble) y `px-6 pb-4` en el contenido. Un test de clases y la
  paridad lo verifican.
- **Teclado**: sin flechas/Inicio/Fin (desvío aceptado, Clarifications).
- **Erratas del contenido**: se copian literal; follow-up de contenido.
