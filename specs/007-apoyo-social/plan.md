# Implementation Plan: Página "Apoyo social"

**Branch**: `007-apoyo-social` | **Date**: 2026-09-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/007-apoyo-social/spec.md`

## Summary

Migrar `/apoyo-social` (Angular `front/social-support`) a una ruta pública
que se renderiza en el servidor.

- **Datos**: obtiene `GET /social-support/1/` de producción desde el
  servidor, con revalidación de 1 h y la tag `social-support-content`. El
  reintento es una Server Action con `updateTag`, igual que 003/004.
- **Banner**: `PageBanner` (shared) gana una prop opcional `heading` para el
  lema superpuesto, que es el `h1` de la página (research R5).
- **Bloque "Apoyo social"**: Server Component propio (`SupportIntro`),
  migrado de `app-caption-with-text` (R6).
- **Iniciativas**: `slider1` + `slider2` se unen y ordenan por fecha en el
  servidor (R3). Grilla CSS con `MediaCard` (tarjeta de 004 promovida a
  `shared/`) y un Dialog de base-ui con video y descripción (R8, R9).
- **HTML**: nuevo perfil `sanitizeArticleHtml` en `core` para las
  descripciones (bloques, `h4`, emojis `https`); el perfil base no cambia
  (R7).
- **SEO**: metadata con canónica y Open Graph propios (corrige producción),
  JSON-LD `WebPage` y sitemap (R11).
- **Compartido**: `VideoCard` → `shared/components/media-card.tsx`,
  `formatPublicationDate` → `core/`, `serializeJsonLd` → `core/json-ld.ts`
  (R4). `/quienes-somos` y `/como-participar` deben quedar idénticas.
- **Paridad**: se mide contra producción a 1440, 1024, 768 y 375px, con el
  modal abierto.

## Technical Context

- **Language/Version**: TypeScript 5 (strict), React 19.2.8, Next.js 16.3.6
  (App Router, Turbopack).
- **Primary Dependencies**: ya instaladas. Tailwind 4, shadcn/ui (base-nova
  sobre `@base-ui/react`; `components/ui/dialog.tsx` y `skeleton.tsx` ya
  existen), `sanitize-html` y `server-only`. Sin dependencias nuevas.
- **Storage**: N/A. Data Cache de Next con revalidación de 3600 s y la tag
  `social-support-content`.
- **Testing**: Vitest + React Testing Library (Strict TDD), Playwright E2E
  (`e2e/apoyo-social.spec.ts`).
- **Target Platform**: navegadores modernos, 375px a 1440px o más.
- **Project Type**: web app (Next.js, un solo proyecto).
- **Performance Goals**: HTML inicial completo (lema, texto y 24 títulos).
  Solo se descarga el banner del viewport activo; miniaturas y foto lazy.
  CLS ≤ 0,1 del esqueleto al contenido (SC-007).
- **Constraints**: nunca hay llamadas del navegador a `api.pasalaposta.com`.
  Paridad de 4px o menos. Sin scripts globales de YouTube (Principio VI).
  Variantes arbitrarias `min-[Npx]:`/`max-[Npx]:` únicamente, nunca
  mezcladas con `md:`/`lg:`/`xl:`.
- **Next 16 (cambios incompatibles)**: antes de escribir código, leer en
  `node_modules/next/dist/docs/01-app/`:
  - `03-api-reference/04-functions/updateTag.md` y `fetch.md` (caché y
    reintento);
  - `03-api-reference/04-functions/generate-metadata.md` y
    `03-api-reference/03-file-conventions/01-metadata/sitemap.md` (SEO);
  - `02-guides/json-ld.md` (datos estructurados);
  - `03-api-reference/02-components/image.md` (`getImageProps`,
    `unoptimized`, `loading`);
  - `02-guides/streaming.md` (`loading.tsx`).
- **Scale/Scope**: 1 ruta, 1 endpoint, 24 iniciativas, ~7 archivos nuevos en
  la feature, 3 piezas promovidas y 2 piezas compartidas ampliadas
  (`PageBanner`, limpiador).

## Constitution Check

*GATE: se evalúa antes de Phase 0 y de nuevo después de Phase 1.*

| Principio | Cumplimiento | Estado |
|---|---|---|
| I. Stack fijo | shadcn (base-nova sobre base-ui: Dialog, Skeleton) y Tailwind, ya presentes. Sin dependencias nuevas. Desvío preexistente "Radix" → base-ui justificado en Complexity Tracking. | ✅ (justificado) |
| II. Estructura por features | `features/social-support/` con `index.ts`. Lo que ahora usan dos features se promueve a `shared/` (UI) y `core/` (utilidades) sin imports cruzados (R4). `shared/` no importa features. | ✅ |
| III. Server por defecto | Página, banner, `SupportIntro`, `SupportItems` y skeleton son Server Components. Client: `SupportItemsGrid`, `SupportItemDialog` y `RetryButton` (existente). | ✅ |
| IV. Estados explícitos | `SectionState<SocialSupportContent>` vía `httpClient`; loading, empty, error y success explícitos (data-model). Sin 403 posibles (endpoint público). | ✅ |
| V. Auth en cookies | No aplica: ruta pública. | ✅ N/A |
| VI. Mecánicas Next 16 | Sin params dinámicos. `updateTag` en la Server Action. Embed de YouTube sin IFrame API. Docs de Next leídas antes de codificar (Technical Context). | ✅ |
| VII. TDD ≥80% | Tests primero: `sortByPublishedDesc`, cliente (mapper con fixture real), `sanitizeArticleHtml`, `MediaCard`, `PageBanner` con `heading`, `SupportIntro`, `SupportItems`, grilla + diálogo (foco), acción, error, skeleton, JSON-LD, metadata y sitemap. E2E `apoyo-social`. | ✅ |
| VIII. Alias `@` y cero warnings | `@core`, `@shared`, `@features`. Lint limpio. | ✅ |
| IX. SEO | Metadata completa con canónica propia, JSON-LD y sitemap. | ✅ |

**Re-check post-diseño**: sin violaciones nuevas; el desvío preexistente del Principio I queda justificado en Complexity Tracking con su follow-up. La promoción de `MediaCard`,
`formatPublicationDate` y `serializeJsonLd` es exactamente lo que pide el
Principio II al aparecer un segundo consumidor.

## Project Structure

### Documentation (this feature)

```text
specs/007-apoyo-social/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/social-support-api.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
app/
├── (public)/apoyo-social/
│   ├── page.tsx                  # SocialSupportPage: metadata + JSON-LD + fetch + composición
│   ├── loading.tsx               # SocialSupportLoading
│   └── __tests__/metadata.test.ts
├── (public)/quienes-somos/page.tsx   # serializeJsonLd desde @core/json-ld
├── __tests__/sitemap.test.ts     # + /apoyo-social
└── sitemap.ts                    # + /apoyo-social

core/
├── format-publication-date.ts    # MOVIDO desde features/participate/lib
├── json-ld.ts                    # MOVIDO: serializeJsonLd desde features/about
├── sanitize-rich-text.ts         # + sanitizeArticleHtml (perfil base intacto)
└── __tests__/{format-publication-date,json-ld,sanitize-rich-text}.test.ts

shared/components/
├── media-card.tsx                # MOVIDO: VideoCard (004) → MediaCard ({ kind })
├── page-banner.tsx               # + prop opcional heading (h1 del lema)
└── __tests__/{media-card,page-banner}.test.tsx

features/participate/             # video-carousel usa MediaCard; client usa @core/format-publication-date
features/about/                   # index.ts deja de exportar serializeJsonLd

features/social-support/
├── index.ts
├── types.ts                      # SocialSupportContent, SupportItem
├── constants.ts                  # tag, revalidate, textos fijos, imagen genérica
├── client.ts                     # fetchSocialSupportContent + mapper
├── actions.ts                    # "use server": retrySocialSupportContent → updateTag
├── json-ld.ts                    # buildSocialSupportJsonLd
├── lib/sort-items.ts             # sortByPublishedDesc
├── components/
│   ├── support-intro.tsx         # h2 + RichText + foto (≥992px)
│   ├── support-items.tsx         # sección fija + SupportItemsGrid (null si vacío)
│   ├── support-items-grid.tsx    # "use client": grilla de MediaCard + estado del modal
│   ├── support-item-dialog.tsx   # "use client": Dialog con video y descripción
│   ├── social-support-skeleton.tsx
│   └── social-support-error.tsx
└── __tests__/…

public/images/social-support/card-fallback.png   # copia de video-1.png de Angular
e2e/apoyo-social.spec.ts
vitest.config.ts                  # coverage.include += features/social-support/**
```

**Structure Decision**: patrón de `003`/`004`. Lo nuevo es la promoción de
tres piezas al aparecer el segundo consumidor y dos ampliaciones opcionales
de piezas compartidas, sin cambiar su comportamiento por defecto.

## Complexity Tracking

| Desvío | Por qué se necesita | Alternativa más simple descartada |
|---|---|---|
| Principio I nombra "shadcn/ui + Radix" y "Radix Dialog"; el modal usa `components/ui/dialog.tsx` (shadcn base-nova sobre `@base-ui/react`), igual que `004`/`005`/`006` | Es la primitiva de diálogo que el proyecto ya tiene instalada y probada (foco atrapado, Escape, devolución del foco); introducir Radix solo para esta página duplicaría el sistema de diálogos que el mismo Principio I pide unificar | Agregar `@radix-ui/react-dialog`: dependencia nueva y dos implementaciones de diálogo en paralelo |

**Follow-up (fuera de esta feature)**: enmienda PATCH de la constitución
para nombrar la base real de shadcn/ui del proyecto ("shadcn/ui, estilo
base-nova sobre `@base-ui/react`") en el Principio I y en la Bitácora #2. Es
un desvío preexistente desde `004`; no lo introduce esta feature.

## Riesgos y seguimiento

- **R4 (promociones)**: mover `VideoCard`, `formatPublicationDate` y
  `serializeJsonLd` puede romper `/como-participar` o `/quienes-somos`. Se
  mitiga moviendo sus tests primero, con los E2E de ambas páginas y una
  paridad rápida contra el estado anterior (quickstart §6).
- **R7 (limpiador)**: un perfil nuevo de una pieza de seguridad. Tests
  obligatorios: `img` con `http:`/`data:`/`javascript:` se descarta,
  `onerror` se descarta, `iframe`/`script`/`style` se descartan, el perfil
  base sigue sin `div`/`img`.
- **Payload RSC**: las descripciones (~35 KB limpias) viajan al cliente con
  la grilla (R8). Aceptado; se revisa si el payload crece mucho.
- **Emojis externos**: las descripciones cargan imágenes de
  `static.xx.fbcdn.net` (hoy responden 200). Si Facebook las retira, se ven
  como imágenes rotas de 16px, igual que en producción.
- **Rendimiento**: banner mobile 182 KB y escritorio 336 KB servidos sin
  optimizar desde S3; se suma a la decisión pendiente de imágenes de 003
  (T046) con el Lighthouse de la tarea de polish.
