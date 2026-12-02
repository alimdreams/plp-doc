# Implementation Plan: Página "Quiénes somos"

**Branch**: `003-quienes-somos` | **Date**: 2026-09-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-quienes-somos/spec.md`

## Summary

Migrar `/quienes-somos` (Angular `front/about`) a una ruta pública que se
renderiza en el servidor.

- **Datos**: obtiene `GET /about-us/1/` de la API de producción desde el
  servidor, con revalidación de 1 hora.
- **HTML del backend**: se sanea en el servidor con una allowlist sin
  estilos en línea.
- **Contenido**: banner responsive (corte en 992px, como Angular), bloque
  "Quiénes somos", bloque de filosofía y banner de comunidad de WhatsApp
  reutilizable en `shared/`.
- **Estados**: esqueletos vía `loading.tsx`, y error con reintento. El
  reintento es una Server Action que llama `updateTag("about-content")` y
  después `router.refresh()`, así ninguna llamada del navegador va a la API
  (research.md R3).
- **SEO**: metadata completa, JSON-LD de Organization y entrada en el
  sitemap.
- **Paridad**: se mide contra producción
  (`https://www.pasalaposta.com/quienes-somos`).

## Technical Context

- **Language/Version**: TypeScript 5 (strict), React 19.2, Next.js 16.3
  (App Router, Turbopack).
- **Primary Dependencies**: Tailwind 4, shadcn/ui (`components/ui/skeleton`,
  `button`) y `next/image`. Nuevo: `sanitize-html` + `@types/sanitize-html`
  (R4).
- **Storage**: N/A. Data Cache de Next con `revalidate: 3600` y la tag
  `about-content`.
- **Testing**: Vitest + React Testing Library (unitarios y componentes), y
  Playwright para un smoke E2E de la ruta.
- **Target Platform**: navegadores modernos, escritorio (≥992px) y mobile
  (375px).
- **Project Type**: web app (Next.js, un solo proyecto).
- **Performance Goals**: el contenido principal visible en menos de 2,5 s en
  una conexión móvil (SC-003). HTML completo en la primera respuesta.
- **Constraints**: el navegador nunca llama directo a `api.pasalaposta.com`
  (CORS). Las imágenes vienen de `plp-statics.s3.amazonaws.com`. Paridad de
  4px o menos contra producción.
- **Scale/Scope**: 1 ruta, 1 endpoint, unos 7 componentes y 1 componente
  compartido.

## Constitution Check

*GATE: se evalúa antes de Phase 0 y de nuevo después de Phase 1.*

| Principio | Cumplimiento | Estado |
|---|---|---|
| I. Stack fijo | Next 16, React 19, TS strict, shadcn y Tailwind. `sanitize-html` es una utilidad y no reemplaza nada del stack. | ✅ |
| II. Estructura por features | `features/about/` con `index.ts` como único punto de entrada. `shared/components/banner-cta.tsx` es UI sin dominio. `app/` solo compone. | ✅ |
| III. Server por defecto | Todo es Server Component salvo `AboutRetryButton`, que invoca la Server Action `retryAboutContent` y `router.refresh`. | ✅ |
| IV. Estados explícitos y cliente tipado | `SectionState<AboutContent>` vía `httpClient`, que nunca lanza. Hay loading, empty y error explícitos. `SectionState` pasa a `core/` (R9). | ✅ |
| V. Auth en cookies | No aplica: ruta pública sin sesión. | ✅ N/A |
| VI. Mecánicas Next 16 | Sin `params` dinámicos. Revalidación por tiempo y tag. La dependencia CommonJS corre solo en Node (R4). | ✅ |
| VII. TDD ≥80% | Tests primero para el mapper, el saneador, el cliente, los componentes y el JSON-LD. `vitest.config` agrega `features/about/**` y `shared/**` a la cobertura. Smoke E2E en Playwright. | ✅ |
| VIII. Alias `@` y cero warnings | Imports `@core/*`, `@shared/*` y `@features/*`. Se exige `pnpm lint` limpio. | ✅ |
| IX. SEO | `metadata` con title, description, openGraph y canonical. Entrada en `sitemap.ts`. JSON-LD. | ✅ |

**Re-check post-diseño**: sin violaciones y sin Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/003-quienes-somos/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/about-api.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
app/
├── (public)/quienes-somos/
│   ├── page.tsx               # metadata + fetch + composición + JSON-LD
│   └── loading.tsx            # esqueletos (FR-009)
└── sitemap.ts                 # + /quienes-somos

core/
├── section-state.ts           # NUEVO: SectionState<T> (movido de home, R9)
└── site-config.ts             # fix ?? → || (R8)

features/about/
├── index.ts                   # punto de entrada único
├── types.ts                   # AboutContent, AboutPhilosophy
├── client.ts                  # fetchAboutContent() + mapper + RawAboutResponse
├── actions.ts                 # "use server": retryAboutContent() → updateTag
├── json-ld.ts                 # buildOrganizationJsonLd()
├── lib/sanitize-rich-text.ts  # allowlist sanitize-html (server-only)
├── components/
│   ├── about-hero.tsx         # banner desktop/mobile (992px)
│   ├── about-intro.tsx        # h1 + descripción + about.jpg
│   ├── about-philosophy.tsx   # h2 + descripción + foto
│   ├── about-skeleton.tsx
│   ├── about-error.tsx
│   ├── about-retry-button.tsx # "use client" → router.refresh()
│   └── rich-text.tsx          # div con HTML saneado y tipografía del sitio
└── __tests__/                 # client, sanitize, json-ld, componentes

shared/components/
├── banner-cta.tsx             # variante "community"
├── banner-cta.constants.ts
└── __tests__/banner-cta.test.tsx

features/home/types.ts         # re-exporta SectionState desde @core/section-state
next.config.ts                 # remotePatterns += plp-statics.s3.amazonaws.com
vitest.config.ts               # coverage.include += features/about, shared
public/images/about/about.jpg                 # copiado del Angular
public/images/banner-cta/whatsapp-group.png   # copiado del Angular
e2e/quienes-somos.spec.ts      # smoke: h1, JSON-LD, banner de comunidad
```

**Structure Decision**: un solo proyecto Next.js con la organización por
features que ya existe. Esta feature crea por primera vez
`app/(public)/` y `shared/`, las dos previstas por la constitución.

## Complexity Tracking

Sin violaciones.

## Riesgos y seguimiento

- **R3**: el render de error puede quedar en la Full Route Cache. Lo
  resuelve el reintento con `updateTag` vía Server Action.
- **R8**: el fix de `SITE_URL` también corrige la canónica de la home.
  Hay que avisarlo en el PR.
- **Deuda**: `register-cta.tsx` de home podría migrar a
  `shared/components/banner-cta.tsx` (variante default) en una feature
  futura.
