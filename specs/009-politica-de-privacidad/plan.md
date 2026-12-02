# Implementation Plan: Página "Política de privacidad"

**Branch**: `009-politica-de-privacidad` | **Date**: 2026-09-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/009-politica-de-privacidad/spec.md`

## Summary

Migrar `/politica-de-privacidad` (Angular `front/privacy-policies`) a una
ruta pública estática que se renderiza en el servidor, y dejar la plantilla
de página legal lista para `010-terminos-y-condiciones`.

- **Datos**: el texto es fijo, como en Angular (`data.ts`); se transcribe a
  `features/privacy-policies/data.ts` como datos estructurados
  (introducción + 15 secciones con sus líneas), sin HTML. No hay caché,
  reintento ni estados de carga/error (research R2, R3).
- **Semántica**: los 15 títulos de sección son `h2` (producción usa
  `strong` dentro de un único párrafo); se ven igual (R3, R4).
- **Plantilla compartida**: `shared/components/legal-document.tsx`
  (`LegalDocument`) replica `.section-legal` de Angular (sección, ancho de
  lectura, `h1`, tipografía del cuerpo, `h2` y enlaces). La feature solo
  aporta el contenido (R4).
- **SEO**: metadata con canónica y Open Graph propios (corrige producción),
  JSON-LD `WebPage` con la URL real (producción la tiene mal) y sitemap
  (R6).
- **Sin `loading.tsx`**, todo Server Components, cero JavaScript propio; el
  E2E sin JavaScript lo protege (R5).
- **Paridad**: contra producción a 1440, 1024, 768 y 375px (R8).

## Technical Context

- **Language/Version**: TypeScript 5 (strict), React 19.2.8, Next.js 16.3.6
  (App Router, Turbopack).
- **Primary Dependencies**: ya instaladas (Tailwind 4). Sin dependencias
  nuevas; sin componentes shadcn nuevos.
- **Storage**: N/A. Contenido fijo en el código.
- **Testing**: Vitest + React Testing Library (Strict TDD), Playwright E2E
  (`e2e/politica-de-privacidad.spec.ts`).
- **Target Platform**: navegadores modernos, 375px a 1440px o más.
- **Project Type**: web app (Next.js, un solo proyecto).
- **Performance Goals**: HTML inicial completo; sin imágenes ni JavaScript
  propios. CLS ≤ 0,1 (SC-006).
- **Constraints**: nunca hay llamadas del navegador a `api.pasalaposta.com`.
  Paridad de 4px o menos. Variantes arbitrarias `min-[992px]:` únicamente,
  nunca mezcladas con `md:`/`lg:`/`xl:`. `shared/` y `core/` no importan de
  `features/`; las features no importan entre sí.
- **Next 16 (cambios incompatibles)**: antes de escribir código, leer en
  `node_modules/next/dist/docs/01-app/`:
  - `03-api-reference/04-functions/generate-metadata.md` y
    `03-api-reference/03-file-conventions/01-metadata/sitemap.md` (SEO);
  - `02-guides/json-ld.md` (datos estructurados);
  - `03-api-reference/03-file-conventions/loading.md` (por qué no hay
    `loading.tsx`);
  - `01-getting-started/05-server-and-client-components.md` (la página no
    necesita ningún límite cliente).
- **Scale/Scope**: 1 ruta estática, ~7 archivos nuevos en la feature, 1
  componente nuevo en `shared/`, 2 archivos compartidos modificados
  (`app/sitemap.ts`, `vitest.config.ts`).

## Constitution Check

*GATE: se evalúa antes de Phase 0 y de nuevo después de Phase 1.*

| Principio | Cumplimiento | Estado |
|---|---|---|
| I. Stack fijo | Tailwind; sin dependencias ni primitivas nuevas. | ✅ |
| II. Estructura por features | `features/privacy-policies/` (mapeo 1:1 con el módulo Angular) con `index.ts` como único punto de entrada. La plantilla común va a `shared/` porque la usarán dos features y no tiene lógica de dominio (research R1, R4). | ✅ |
| III. Server por defecto | Página, `PrivacyPolicySection` y `LegalDocument` son Server Components; no hay componentes cliente. | ✅ |
| IV. Estados explícitos | No aplica: no hay datos remotos (research R2). | ✅ N/A |
| V. Auth en cookies | No aplica: ruta pública. | ✅ N/A |
| VI. Mecánicas Next 16 | Sin params ni caché (contenido fijo, ruta `○`); `"use cache"` innecesario. Docs de Next leídas antes de codificar (Technical Context). | ✅ |
| VII. TDD ≥80% | Tests primero: datos (con hash de texto), `LegalDocument`, `PrivacyPolicySection`, JSON-LD, metadata, página y sitemap. E2E `politica-de-privacidad` (incluye sin JavaScript). Cobertura ≥80% en `features/privacy-policies/**` y sin bajar en `shared/**`. | ✅ |
| VIII. Alias `@` y cero warnings | `@core`, `@shared`, `@features`. Lint limpio. | ✅ |
| IX. SEO | Metadata completa con canónica propia, JSON-LD `WebPage` y sitemap. | ✅ |

**Re-check post-diseño**: sin violaciones. Esta feature no usa primitivas
de shadcn, así que no repite el desvío "Radix → base-ui" registrado en
`007`/`008`.

## Project Structure

### Documentation (this feature)

```text
specs/009-politica-de-privacidad/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/privacy-policy-page.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
app/
├── (public)/politica-de-privacidad/
│   ├── page.tsx                  # PrivacyPolicyPage: metadata + JSON-LD + PrivacyPolicySection + BannerCta (sin loading.tsx)
│   └── __tests__/{metadata,page}.test.ts(x)
├── __tests__/sitemap.test.ts     # + /politica-de-privacidad
└── sitemap.ts                    # + /politica-de-privacidad (yearly, 0.3)

shared/components/
├── legal-document.tsx            # NUEVO: LegalDocument (plantilla .section-legal; la reutiliza 010)
└── __tests__/legal-document.test.tsx

features/privacy-policies/
├── index.ts                      # único punto de entrada
├── types.ts                      # PrivacyPolicySection, PrivacyPolicyDocument
├── constants.ts                  # PRIVACY_POLICY_TITLE, PRIVACY_POLICY_PATH
├── data.ts                       # PRIVACY_POLICY (intro + 15 secciones, literal)
├── json-ld.ts                    # buildPrivacyPolicyJsonLd
├── components/
│   └── privacy-policy-section.tsx  # Server: LegalDocument + p/h2/p
└── __tests__/…

e2e/politica-de-privacidad.spec.ts
vitest.config.ts                  # coverage.include += features/privacy-policies/**; exclude su index.ts
```

**Structure Decision**: patrón de `008` sin acordeón ni HTML: contenido
tipado renderizado con JSX. Se promueve a `shared/` solo la plantilla
visual, porque `010` la necesita idéntica.

## Reutilización por `010-terminos-y-condiciones`

Investigado en Angular (research R1): son dos módulos distintos con la
misma plantilla y el mismo SCSS; el texto de términos viene de
`GET /terms/` (`{ text }`, HTML: `p`×208, `strong`×88, `span`×3, `a`×2
`mailto:`, `style="text-align: justify"` y `class="MsoNormal"` que Angular
descarta). `010` reutilizará, sin modificarlos:

| Pieza | Origen | Uso en `010` |
|---|---|---|
| `LegalDocument` | `shared/components/legal-document.tsx` (esta feature) | Misma sección/ancho/`h1`/tipografía con título "¡Términos y condiciones!"; dentro, `RichText` con el HTML limpio, o el esqueleto/error de su estado |
| Estilos de enlace del cuerpo | `LegalDocument` (`[&_a]:…`) | Los dos `mailto:info@pasalaposta.com` del texto |
| `sanitizeRichText` (perfil base) | `core/sanitize-rich-text.ts` (sin cambios) | Ya cubre `p`, `strong`, `span`, `a mailto:` y descarta `style`/`class` como Angular (verificado sobre `terms.json`) |
| `RichText`, `PageContainer`, `BannerCta community`, `RetryButton` | `shared/` (sin cambios) | Cuerpo HTML, contenedor, banner y reintento |
| Patrón de metadata/JSON-LD/sitemap/E2E | esta feature y `008` | Su propio `buildTermsConditionsJsonLd` (`WebPage`, URL real `/terminos-y-condiciones`; Angular usa `/terminos-condiciones`) |

Lo que decide `010` (no esta feature): el fetch en servidor con
revalidación de 1 h + tag y el error con `RetryButton` vía `updateTag`; si
convierte los títulos `<p><strong>N. …</strong></p>` en `h2` (el
`[&_h2]:mt-[1lh]` de `LegalDocument` asume que no hay línea en blanco
propia antes del título; en términos la línea en blanco es un
`<p>&nbsp;</p>`, así que `010` tendrá que medirlo); la llamada muerta a
`contact-page/1/`, que no se migra.

## Complexity Tracking

Sin desvíos de la constitución.

## Riesgos y seguimiento

- **Paridad de un bloque largo justificado (R8)**: 3.300–7.000px de texto;
  una diferencia mínima de métricas de fuente cambiaría cortes de línea y
  acumularía altura. Mitigación: la fuente es la misma (Rubik vía
  `next/font`, verificada al píxel en `008`); la paridad compara la `y` de
  los títulos 1 y 15 y el alto total. Si difiere más de 4px, revisar
  `letter-spacing`/`word-spacing` computados antes de tocar márgenes.
- **`1lh`**: soportado por los navegadores objetivo (Chrome 109+, Safari
  16.4+, Firefox 120+). Si la paridad mostrara una diferencia, se reemplaza
  por `mt-[19.88px] min-[992px]:mt-[21px]`.
- **Texto transcrito**: el hash de SC-001 falla ante cualquier palabra
  distinta; la transcripción se hace con un script, no a mano.
- **Erratas y enlaces del texto**: se copian literal (sección 13 repetida,
  correos sin enlace); follow-up de contenido/legal.
