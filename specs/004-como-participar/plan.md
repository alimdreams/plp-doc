# Implementation Plan: Página "Cómo participar"

**Branch**: `004-como-participar` | **Date**: 2026-09-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/004-como-participar/spec.md`

## Summary

Migrar `/como-participar` (Angular `front/participate`) a una ruta pública
que se renderiza en el servidor.

- **Datos**: obtiene `GET /how-to-take-part/1/` de producción desde el
  servidor, con revalidación de 1 h. El reintento es una Server Action con
  `updateTag`, igual que en 003.
- **Pasos**: la descripción se divide en hasta 3 pasos en el servidor. Se
  muestran en pestañas accesibles (shadcn Tabs sobre base-ui).
- **Videos**: embed de YouTube para el video principal, y un carrusel Swiper
  de videos relacionados que se abren en un Dialog accesible.
- **Banners**: se agrega la variante `secondary` ("Respondemos tus dudas")
  al banner CTA compartido y se reutiliza el de comunidad.
- **Compartido**: el banner con `<picture>`, el limpiador de HTML, `RichText`
  y el botón de reintento pasan de `features/about` a `shared/` y `core/`,
  porque ahora los usan dos features (research R3).
- **Paridad**: se mide contra producción.

## Technical Context

- **Language/Version**: TypeScript 5 (strict), React 19.2, Next.js 16.3 (App
  Router, Turbopack).
- **Primary Dependencies**:
  - Ya instaladas: Tailwind 4, shadcn/ui (base-nova sobre `@base-ui/react`),
    `swiper` 14, `sanitize-html` y `server-only`.
  - Nuevo: el componente shadcn `dialog` (código generado, sin paquete
    nuevo).
- **Storage**: N/A. Data Cache de Next con revalidación de 3600 s y la tag
  `participate-content`.
- **Testing**: Vitest + React Testing Library, y Playwright E2E para pestañas
  y modal.
- **Target Platform**: navegadores modernos, 375px a 1440px o más.
- **Project Type**: web app (Next.js, un solo proyecto).
- **Performance Goals**: cambio de pestaña en menos de 100 ms sin red
  (SC-003). HTML inicial completo. Solo se descarga el banner del viewport
  activo.
- **Constraints**: nunca hay llamadas del navegador a `api.pasalaposta.com`.
  Paridad de 4px o menos contra producción. Sin scripts globales de
  YouTube (Principio VI).
- **Scale/Scope**: 1 ruta, 1 endpoint, unos 8 componentes nuevos, 4 piezas
  movidas a `shared/`/`core/` y 1 variante nueva de banner.

## Constitution Check

*GATE: se evalúa antes de Phase 0 y de nuevo después de Phase 1.*

| Principio | Cumplimiento | Estado |
|---|---|---|
| I. Stack fijo | shadcn/base-ui (Tabs, Dialog), Tailwind y Swiper, ya presentes. Sin dependencias nuevas. | ✅ |
| II. Estructura por features | `features/participate/` con `index.ts`. Lo que usan dos features se mueve a `shared/` (UI) y `core/` (utilidades), sin imports cruzados entre features (R3). | ✅ |
| III. Server por defecto | Página, pasos, banners y embed son Server Components. Client: `StepTabs`, `VideoCarousel`, `VideoDialog` y `RetryButton`. | ✅ |
| IV. Estados explícitos | `SectionState<ParticipateContent>` vía `httpClient`, con loading, empty y error explícitos. | ✅ |
| V. Auth en cookies | No aplica: ruta pública. | ✅ N/A |
| VI. Mecánicas Next 16 | Sin params dinámicos. `updateTag` en la Server Action. Embed de YouTube sin script global de la IFrame API. Swiper ya auditado en home. | ✅ |
| VII. TDD ≥80% | Tests primero para `splitSteps`, `extractYoutubeId`, `formatPublicationDate`, el cliente, las pestañas, el diálogo, el carrusel, las variantes del banner y el limpiador (`target`). E2E de pestañas y modal. | ✅ |
| VIII. Alias `@` y cero warnings | `@core`, `@shared` y `@features`. Lint limpio. | ✅ |
| IX. SEO | Metadata completa y sitemap. | ✅ |

**Re-check post-diseño**: sin violaciones.

## Project Structure

### Documentation (this feature)

```text
specs/004-como-participar/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/participate-api.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
app/
├── (public)/como-participar/
│   ├── page.tsx                 # ParticipatePage: metadata + fetch + composición
│   ├── loading.tsx              # ParticipateLoading
│   └── __tests__/metadata.test.ts
├── globals.css                  # + token --brand-2 (#3773fa)
└── sitemap.ts                   # + /como-participar

core/
├── sanitize-rich-text.ts        # MOVIDO desde features/about/lib (+ target="_blank")
├── youtube.ts                   # NUEVO: extractYoutubeId
└── __tests__/{sanitize-rich-text,youtube}.test.ts

shared/components/
├── page-banner.tsx              # MOVIDO: AboutHero → PageBanner (<picture>, 992px)
├── rich-text.tsx                # MOVIDO desde features/about
├── retry-button.tsx             # MOVIDO: AboutRetryButton → RetryButton({ onRetry })
├── youtube-embed.tsx            # NUEVO: iframe accesible
├── banner-cta.tsx               # + variante "secondary"
├── banner-cta.constants.ts      # + SECONDARY_BANNER (FAQ)
└── __tests__/…

components/ui/dialog.tsx         # NUEVO: shadcn dialog (base-ui)

features/participate/
├── index.ts
├── types.ts                     # ParticipateContent, Step, RelatedVideo
├── constants.ts                 # tag, revalidate, STEP_LABELS, miniaturas
├── client.ts                    # fetchParticipateContent + mapper
├── actions.ts                   # "use server": retryParticipateContent → updateTag
├── lib/
│   ├── split-steps.ts
│   └── format-publication-date.ts
├── components/
│   ├── participate-steps.tsx    # h1, subtítulo, StepTabs y YoutubeEmbed
│   ├── step-tabs.tsx            # "use client"
│   ├── related-videos.tsx       # título "Quizás te interese" + VideoCarousel
│   ├── video-carousel.tsx       # "use client", Swiper + VideoDialog
│   ├── video-card.tsx
│   ├── video-dialog.tsx         # "use client", Dialog
│   ├── participate-skeleton.tsx
│   └── participate-error.tsx
└── __tests__/…

features/about/                  # usa PageBanner, RichText, RetryButton y core/sanitize-rich-text
public/images/participate/{video-1,video-2}.png   # copiados de Angular
e2e/como-participar.spec.ts
vitest.config.ts                 # coverage.include += features/participate/**
```

**Structure Decision**: se sigue el patrón de `003`. La novedad es mover
cuatro piezas de `features/about` a `shared/` y `core/` en cuanto aparece un
segundo consumidor, como pide el Principio II.

## Complexity Tracking

Sin violaciones.

## Riesgos y seguimiento

- **R3 (refactor de 003)**: mover las piezas puede romper `/quienes-somos`.
  Se mitiga con sus 30 tests existentes, su E2E y quickstart §6.
- **R4 (`target`)**: ampliar el limpiador cambia una pieza de seguridad. Se
  agregan tests: se descartan `target` distintos de `_blank` y
  `rel="noopener noreferrer"` es obligatorio.
- **Rendimiento**: el iframe de YouTube es pesado. Se considera la fachada
  `lite-youtube-embed` si el LCP resulta un problema; queda pendiente junto
  con la decisión de imágenes de 003 (T046).
- **`/preguntas-frecuentes`**: dará 404 hasta que se migre esa feature. Está
  documentado en la spec.
