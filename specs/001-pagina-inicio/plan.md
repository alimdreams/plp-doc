# Plan de Implementación: Página de Inicio (Home)

**Branch**: `001-pagina-inicio` | **Fecha**: 2026-09-22 | **Spec**: [spec.md](./spec.md)

**Input**: Especificación de feature en `specs/001-pagina-inicio/spec.md`

## Resumen

Migrar la home (`/`) de `app-pasalaposta` desde el módulo Angular
`front/index` a Next.js 16 / App Router, mostrando banners, tres listados
de subastas (destacadas, múltiples, sobre cerrado), una sección de
categorías con tabs filtrables, CTA de registro, sección de marcas, y el
flujo de activación de cuenta por link de email — todo con estados
explícitos de carga/vacío/error y revalidación al volver de inactividad
(reemplazando el `location.reload()` actual). Menú y footer se consumen
desde un layout compartido fuera del scope de este módulo (Clarifications).
Enfoque técnico: Server Components para el contenido inicial (fetch server-
side con revalidación por tiempo), Client Components acotados para tabs,
grilla de empresas (nota 2026-11-12: no es carrusel), revalidación por visibilidad y el flujo de
activación — según Principio III de la constitución.

## Contexto Técnico

**Lenguaje/Versión**: TypeScript 5.x en modo `strict: true`, React 19, Next.js 16 (App Router)

**Dependencias Primarias**: Tailwind CSS + shadcn/ui + Radix (UI), TanStack Query (fetch client-side), Zustand (no se usa estado global propio en esta feature — no hay estado compartido entre secciones que lo justifique), `swiper`/`swiper/react` (hero y logos de marcas; el tab Empresas es grilla desde 2026-11-12, ver `research.md` §1), `sonner` (toasts del flujo de activación), `@sentry/nextjs` (monitoreo, ya fijado por constitución)

**Storage**: N/A — la home no persiste datos propios; todo el contenido viene de la API REST del backend existente vía `core/http-client.ts`

**Testing**: Vitest + React Testing Library (unit/componente), Playwright (E2E del flujo de activación de cuenta), cobertura mínima 80% (constitución, Principio VII)

**Plataforma Objetivo**: Web (Next.js server + navegador), sin requerimientos mobile-app nativos

**Tipo de Proyecto**: Aplicación web (frontend Next.js consumiendo API REST externa existente)

**Objetivos de Rendimiento**: contenido de subastas visible en <3s en conexión estándar (SC-001); cambio de tab de categorías percibido como instantáneo, sin recarga de documento (SC-005)

**Restricciones**: sin `"use cache"` para datos de subastas en vivo (N/A aquí, esas viven en el módulo `live`); revalidación por tiempo (60s) para los listados de la home (`research.md` §2); sin `localStorage` para nada relacionado a sesión (N/A en esta feature, la home no requiere sesión); Turbopack como build/dev por defecto (Principio VI)

**Escala/Alcance**: una única ruta (`/`), ~6 secciones de contenido, sin paginación server-side documentada en el spec (los listados son "vigentes", no históricos paginados)

## Constitution Check

*GATE: debe pasar antes de la Fase 0. Re-chequeado después de la Fase 1.*

| Principio | Cumplimiento | Nota |
|---|---|---|
| I. Stack fijo | ✅ PASA | Usa exactamente el stack fijado (shadcn/ui+Tailwind, TanStack Query, sonner). Zustand no se usa en esta feature porque no hay estado cliente compartido entre secciones — no es una violación, es la ausencia de necesidad. `swiper` se justifica en `research.md` §1 como equivalente directo del Angular actual, no como librería nueva fuera de acuerdo. |
| II. Estructura por features | ✅ PASA | Se crea `features/home/` con único punto de entrada `features/home/index.ts`, no enumerado literalmente en la tabla de la constitución (que mapea módulos Angular existentes) pero consistente con su patrón — `front/index` es el módulo origen. |
| III. Server vs Client | ✅ PASA | Contenido inicial en Server Component (`app/page.tsx`); `"use client"` acotado a tabs, carrusel, activación y hook de revalidación por visibilidad — ver `research.md`. |
| IV. Datos explícitos / cliente HTTP tipado | ✅ PASA | `SectionState<T>` (`data-model.md`) para cada sección; fetch vía `core/http-client.ts` (prerrequisito, ver §6 de `research.md`). |
| V. Auth en cookies httpOnly | N/A | Esta feature no maneja sesión ni rutas protegidas; el estado de sesión del menú es responsabilidad del layout compartido/`core/auth`, fuera de este módulo. |
| VI. Mecánicas Next.js 16 | ✅ PASA | Sin `params`/`searchParams` dinámicos de ruta (la home es `/`); `searchParams` para `?activated=` se lee del lado cliente vía `useSearchParams`, no requiere `await` de Server Component. `swiper` auditado para Turbopack en `research.md` §1. |
| VII. Testing obligatorio | ✅ PASA (a cumplir en implementación) | Se exige Vitest+RTL, Playwright para el flujo de activación (Historia 4, flujo completo), y ≥80% cobertura antes de verificación SDD. |

Sin violaciones que requieran justificación — no se llena Complexity Tracking.

## Estructura del Proyecto

### Documentación (esta feature)

```text
specs/001-pagina-inicio/
├── plan.md              # Este archivo
├── research.md          # Fase 0
├── data-model.md         # Fase 1
├── quickstart.md         # Fase 1
├── contracts/
│   └── home-api.md       # Fase 1
└── tasks.md              # Fase 2 (/speckit-tasks, no generado por este comando)
```

### Código fuente (raíz del repositorio)

El proyecto Next.js aún no está scaffoldeado (no existe `package.json` en
la raíz al momento de este plan) — `/speckit-tasks` debe incluir tareas de
bootstrap antes de las tareas propias de esta feature (`research.md` §6).
Estructura objetivo, siguiendo la constitución (§3):

```text
app/
├── layout.tsx                          # Layout raíz compartido: menú + footer (prerrequisito externo a esta feature, ver Clarifications)
└── page.tsx                            # Ruta "/" — Server Component, compone features/home

features/
└── home/
    ├── index.ts                        # Único punto de entrada público (Principio II)
    ├── types.ts                        # Banner, Auction, CategoryFilter, Company, AccountActivation, SectionState<T>
    ├── client.ts                       # Fetch server-side (Server Component) contra core/http-client
    ├── actions.ts                      # Server Action: activateAccount(token)
    ├── hooks/
    │   ├── use-home-queries.ts         # TanStack Query hooks para revalidación client-side
    │   └── use-revalidate-on-visible.ts # Hook de revalidación por inactividad (FR-014)
    ├── components/
    │   ├── hero-banner.tsx
    │   ├── category-tabs.tsx           # "use client" — tabs + grilla de empresas (2026-11-12: no carrusel)
    │   ├── auctions-section.tsx        # reutilizado para destacadas/múltiples/sobre-cerrado vía props
    │   ├── register-cta.tsx
    │   ├── brands-section.tsx
    │   ├── account-activation-handler.tsx # "use client" — lee ?activated=, llama Server Action, muestra toast
    │   └── section-skeleton.tsx
    └── __tests__/
        ├── auctions-section.test.tsx
        ├── category-tabs.test.tsx
        ├── account-activation-handler.test.tsx
        └── actions.test.ts

core/
└── http-client.ts                      # Prerrequisito compartido (research.md §6), no exclusivo de esta feature

e2e/
└── home-account-activation.spec.ts     # Playwright — Historia 4 (flujo completo)
```

**Decisión de estructura**: aplicación web de un solo proyecto Next.js
(no hay separación frontend/backend en este repo — el backend ya existe y
es externo). Se usa la variante de proyecto único de la constitución (§3),
sin las carpetas `backend/`/`frontend/` separadas del template genérico,
porque este repositorio es exclusivamente el frontend.

## Complexity Tracking

Sin violaciones de la Constitution Check — tabla no aplica.
