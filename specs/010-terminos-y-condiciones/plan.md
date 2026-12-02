# Implementation Plan: Página "Términos y condiciones"

**Branch**: `010-terminos-y-condiciones` | **Date**: 2026-09-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/010-terminos-y-condiciones/spec.md`

## Summary

Migrar `/terminos-y-condiciones` (Angular `front/terms-conditions`) a una
ruta pública que se renderiza en el servidor con el texto de `GET /terms/`,
sobre la plantilla `LegalDocument` que dejó `009`.

- **Datos**: `fetchTermsContent()` pide `/terms/` desde el servidor con
  revalidación de 1 h y tag `terms-content`; devuelve
  `SectionState<TermsContent>` (éxito, vacío o error) y nunca lanza
  (research R2, R3).
- **HTML**: `sanitizeRichText` (perfil base, sin cambios) y
  `promoteSectionTitles`, que convierte los 14 párrafos-título
  (`<p><strong>N. …</strong></p>`) en `h2`; el texto queda idéntico al de
  producción (R4, R5).
- **Estados**: el `h1` siempre; error con alerta + `RetryButton` (Server
  Action con `updateTag`); vacío con mensaje neutro (R3).
- **SEO**: canónica y Open Graph propios, JSON-LD `WebPage` con la URL real
  y sitemap `yearly`/`0.3` (R7).
- **Sin `loading.tsx`**: el HTML inicial trae el texto completo; el E2E sin
  JavaScript lo protege (R6).
- **Paridad** contra producción a 1440, 1024, 768 y 375px, incluidos los
  enlaces `mailto:` (R9).

## Technical Context

- **Language/Version**: TypeScript 5 (strict), React 19.2.8, Next.js 16.3.6
  (App Router, Turbopack).
- **Primary Dependencies**: ya instaladas (`sanitize-html`, Tailwind 4). Sin
  dependencias nuevas; sin componentes shadcn nuevos (`RetryButton` ya usa
  `Button`).
- **Storage**: N/A. Caché de datos de Next (fetch con `revalidate` + tag).
- **Testing**: Vitest + React Testing Library (Strict TDD), Playwright E2E
  (`e2e/terminos-y-condiciones.spec.ts`).
- **Target Platform**: navegadores modernos, 375px a 1440px o más.
- **Project Type**: web app (Next.js, un solo proyecto).
- **Performance Goals**: HTML inicial completo; sin imágenes propias; CLS ≤
  0,1 (SC-006).
- **Constraints**: el navegador nunca llama a `api.pasalaposta.com`
  (tampoco al reintentar). Paridad de 4px o menos. Variantes arbitrarias
  `min-[992px]:` únicamente. `shared/` y `core/` no importan de
  `features/`; las features no importan entre sí. `LegalDocument` y
  `core/sanitize-rich-text.ts` no se modifican.
- **Next 16 (cambios incompatibles)**: antes de escribir código, leer en
  `node_modules/next/dist/docs/01-app/`:
  - `03-api-reference/04-functions/fetch.md` (`next.revalidate`,
    `next.tags`) y `03-api-reference/04-functions/updateTag.md`
    (reintento);
  - `03-api-reference/04-functions/generate-metadata.md`,
    `03-api-reference/03-file-conventions/01-metadata/sitemap.md` y
    `02-guides/json-ld.md` (SEO);
  - `03-api-reference/03-file-conventions/loading.md` (por qué no hay
    `loading.tsx`).
- **Scale/Scope**: 1 ruta ISR (1 h), 8 archivos nuevos en la feature (más sus tests); 2
  archivos compartidos modificados (`app/sitemap.ts`, `vitest.config.ts`).

## Constitution Check

*GATE: se evalúa antes de Phase 0 y de nuevo después de Phase 1.*

| Principio | Cumplimiento | Estado |
|---|---|---|
| I. Stack fijo | Tailwind; `RetryButton` compartido (ya existente); sin dependencias nuevas. | ✅ |
| II. Estructura por features | `features/terms-conditions/` (mapeo 1:1 con el módulo Angular), `index.ts` como único punto de entrada; reutiliza solo `shared/`/`core/`, nada de `features/privacy-policies`. | ✅ |
| III. Server por defecto | Página, `TermsConditionsSection`, `LegalDocument` y `RichText` son Server Components; el único cliente es `RetryButton` (solo en error). | ✅ |
| IV. Estados explícitos | `SectionState<TermsContent>` con éxito/vacío/error y `httpClient` tipado que nunca lanza. | ✅ |
| V. Auth en cookies | No aplica: ruta pública. | ✅ N/A |
| VI. Mecánicas Next 16 | Fetch con `next.revalidate` + `tags`; `updateTag` en Server Action; sin `cacheComponents`/`"use cache"` (como `003`). Docs leídas antes de codificar. | ✅ |
| VII. TDD ≥80% | Tests primero para función, cliente, acción, componente, JSON-LD, metadata, página y sitemap; E2E con caso sin JavaScript. Cobertura ≥80% en `features/terms-conditions/**`. | ✅ |
| VIII. Alias `@` y cero warnings | `@core`, `@shared`, `@features`. Lint limpio. | ✅ |
| IX. SEO | Metadata completa con canónica propia, JSON-LD `WebPage` y sitemap; texto completo en el HTML inicial. | ✅ |

**Re-check post-diseño**: sin violaciones.

## Project Structure

### Documentation (this feature)

```text
specs/010-terminos-y-condiciones/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/terms-conditions-page.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
app/
├── (public)/terminos-y-condiciones/
│   ├── page.tsx                  # TermsConditionsPage (async): metadata + JSON-LD + TermsConditionsSection + BannerCta (sin loading.tsx)
│   └── __tests__/{metadata,page}.test.ts(x)
├── __tests__/sitemap.test.ts     # + /terminos-y-condiciones
└── sitemap.ts                    # + /terminos-y-condiciones (yearly, 0.3)

features/terms-conditions/
├── index.ts                      # único punto de entrada
├── types.ts                      # TermsContent
├── constants.ts                  # TERMS_CONDITIONS_TITLE, _PATH, TERMS_CONTENT_TAG, TERMS_REVALIDATE_SECONDS
├── client.ts                     # fetchTermsContent (server-only vía sanitizeRichText)
├── actions.ts                    # "use server" retryTermsContent → updateTag
├── json-ld.ts                    # buildTermsConditionsJsonLd
├── lib/promote-section-titles.ts # p>strong "N. …" → h2
├── components/
│   └── terms-conditions-section.tsx  # Server: LegalDocument + RichText | error + RetryButton | vacío
└── __tests__/…

e2e/terminos-y-condiciones.spec.ts
vitest.config.ts                  # coverage.include += features/terms-conditions/**; exclude su index.ts
```

**Structure Decision**: patrón de `003` (fetch + estados + reintento) dentro
de la plantilla de `009`. Nada nuevo en `shared/` ni `core/`.

## Complexity Tracking

Sin desvíos de la constitución.

## Riesgos y seguimiento

- **Texto administrable**: si el negocio cambia el formato de los títulos
  (por ejemplo, sin negrita o con subnumeración), quedan como párrafos (se
  ven igual que en producción, sin navegación por secciones). El E2E solo
  fija el primer título y los enlaces de correo.
- **Paridad de un bloque largo (≈7.500–13.500px)**: se comparan cortes de
  línea de cada bloque y la `y` de títulos y enlaces; si difiere, revisar
  `letter-spacing`/`word-spacing` antes de tocar márgenes (como `009`).
- **`[&_h2]:mt-0!`**: si la paridad mostrara la línea en blanco duplicada,
  la causa sería esta anulación; se verifica con la `y` del segundo título.
- **Build sin API**: si `GET /terms/` falla durante el build, la página se
  prerenderiza con el error y el reintento (o la revalidación de 1 h) la
  recupera; es el mismo comportamiento que `003`.
- **Erratas y numeración del texto**: se muestran tal cual; follow-up de
  contenido/legal.
