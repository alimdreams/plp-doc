# Plan de Implementación: Layout Compartido (Header, Menú, Footer)

**Branch**: `002-layout-compartido` | **Fecha**: 2026-09-23 | **Spec**: [spec.md](./spec.md)

**Input**: Especificación de feature en `specs/002-layout-compartido/spec.md`

## Resumen

Migrar el layout compartido de `app-pasalaposta` (Angular, módulo
`layout/components/{toolbar,navbar,menu-mobile,footer,search,
social-networks,wtsp-contact}`) a un layout raíz de Next.js
(`app/layout.tsx`), reemplazando los placeholders que `001-pagina-inicio`
dejó explícitamente pendientes. Cubre: header con logo/buscador/redes/
botones de sesión y menú principal de 9 ítems (2 con mega-menú) en
desktop, menú mobile a pantalla completa con submenú propio, footer con
links institucionales/legales y RUC, y el widget flotante de WhatsApp —
todo para el visitante sin sesión (estado con sesión queda fuera de scope,
ver spec.md Clarifications). Enfoque técnico: Server Component para
footer/nav estático, Client Components acotados para el estado de menú
abierto/cerrado (Zustand, Principio I de la constitución) y el buscador
con debounce (TanStack Query).

## Contexto Técnico

**Lenguaje/Versión**: TypeScript 5.x en modo `strict: true`, React 19, Next.js 16 (App Router)

**Dependencias Primarias**: Tailwind CSS + shadcn/ui + Radix (UI — `Popover`/`Command` para el autocomplete del buscador, reemplazando `MatAutocomplete`), Zustand (estado compartido de apertura/cierre de menú — ver research.md §1), TanStack Query (debounce + fetch del buscador), `lucide-react` (íconos, ya usado en `features/home`)

**Storage**: N/A — sin persistencia propia; nav items/redes/footer son datos estáticos del cliente, los resultados de búsqueda vienen de `GET /search/` vía `core/http-client.ts`

**Testing**: Vitest + React Testing Library (unit/componente), Playwright (E2E de navegación menú desktop/mobile), cobertura mínima 80% (constitución, Principio VII)

**Plataforma Objetivo**: Web (Next.js server + navegador), sin requerimientos mobile-app nativos

**Tipo de Proyecto**: Aplicación web (frontend Next.js consumiendo API REST existente)

**Objetivos de Rendimiento**: apertura/cierre de menú percibida como instantánea (SC-003, spec.md); buscador no debe bloquear el resto del header si el backend falla (FR-015)

**Restricciones**: sin `localStorage` para el estado de menú (vive en memoria vía Zustand, se resetea en cada navegación como el origen Angular); scroll de fondo bloqueado mientras un menú/submenú está abierto (FR-011); Turbopack como build/dev por defecto (Principio VI)

**Escala/Alcance**: un layout raíz (`app/layout.tsx`) montado en TODAS las rutas del sitio, ~7 componentes (`app-header`/`app-nav-menu`/`app-mobile-menu`/`app-search`/`app-social-networks`/`app-footer`/`app-whatsapp-widget`), sin paginación

## Constitution Check

*GATE: debe pasar antes de la Fase 0. Re-chequeado después de la Fase 1.*

| Principio | Cumplimiento | Nota |
|---|---|---|
| I. Stack fijo | ✅ PASA | Primera feature de este repo que realmente necesita Zustand — el origen Angular usa un `MenuService` (probable `BehaviorSubject`) compartido entre `toolbar`/`menu-mobile`; se migra a un store Zustand (`useLayoutMenuStore`), exactamente el caso previsto por la constitución (§I) para reemplazar `BehaviorSubject`/`CommonService`. `MatAutocomplete`/`mat-icon` (Angular Material) no tienen equivalente en el stack fijo — se resuelven con Radix `Popover`/`Command` y assets SVG estáticos (research.md §5). |
| II. Estructura por features | ✅ PASA | Se crea `features/layout/` con único punto de entrada `features/layout/index.ts`, mapeado 1:1 al módulo Angular `layout/`. |
| III. Server vs Client | ✅ PASA | Footer y el shell del header son Server Components; `"use client"` acotado al store de menú, el trigger del mega-menú/menú mobile, y el buscador — nunca en `app/layout.tsx` completo. |
| IV. Datos explícitos / cliente HTTP tipado | ✅ PASA | El buscador modela `SectionState<AuctionItem[]>` igual que `features/home`; nav items/redes/footer son constantes tipadas (no vienen del backend, confirmado contra el código fuente real — no hay estado "loading" para ellos). |
| V. Auth en cookies httpOnly | N/A | Esta feature especifica y construye el layout para visitante SIN sesión (spec.md Clarifications) — la rama con-sesión de `toolbar/` (avatar, saldo, `AuthService`) queda fuera de scope hasta que exista `core/auth`. |
| VI. Mecánicas Next.js 16 | ✅ PASA | Sin `params`/`searchParams` de ruta; el submenú mobile del origen Angular usa query params (`?type=company&id=X`) — decisión de research.md §4 sobre si se porta igual o se simplifica a estado de cliente. |
| VII. Testing obligatorio | ✅ PASA (a cumplir en implementación) | Vitest+RTL para cada componente, Playwright para el flujo completo de navegación (desktop y mobile), ≥80% cobertura antes de verificación SDD. |

Sin violaciones que requieran justificación — no se llena Complexity Tracking.

## Estructura del Proyecto

### Documentación (esta feature)

```text
specs/002-layout-compartido/
├── plan.md              # Este archivo
├── research.md          # Fase 0
├── data-model.md         # Fase 1
├── quickstart.md         # Fase 1
├── contracts/
│   └── layout-api.md     # Fase 1
└── tasks.md              # Fase 2 (/speckit-tasks, no generado por este comando)
```

### Código fuente (raíz del repositorio)

```text
app/
└── layout.tsx                          # Layout raíz — monta features/layout (header+footer+widget), envuelve <main>{children}</main>

features/
└── layout/
    ├── index.ts                        # Único punto de entrada público (Principio II)
    ├── types.ts                        # NavItem, SubmenuCategory, FooterLink, SocialNetwork
    ├── client.ts                       # searchAuctions(query) contra GET /search/ (reusa AuctionItem de features/home)
    ├── constants.ts                    # NAV_ITEMS, FOOTER_LINKS, SOCIAL_NETWORKS, WHATSAPP_URL (datos estáticos confirmados contra el código fuente real, no hardcodeados por esta spec)
    ├── stores/
    │   └── use-layout-menu-store.ts    # Zustand — isMenuOpen, activeDropdownId (desktop), activeMobileSubmenuId (mobile)
    ├── hooks/
    │   └── use-scroll-header.ts        # Sticky/hide-on-scroll del header desktop (research.md §2)
    ├── components/
    │   ├── site-header.tsx             # Server Component — compone logo/search/social/botones/nav (desktop) + hamburger (mobile)
    │   ├── nav-menu.tsx                # "use client" — 9 ítems + mega-menú de 2 (reusa .category-box de features/home)
    │   ├── mobile-menu.tsx             # "use client" — overlay full-screen + submenú propio
    │   ├── header-search.tsx           # "use client" — Radix Popover/Command, debounce 500ms
    │   ├── social-networks.tsx         # 5 íconos, target="_blank"
    │   ├── site-footer.tsx             # Server Component
    │   └── whatsapp-widget.tsx         # Server Component — <a> a wa.me, position fixed
    └── __tests__/
        ├── nav-menu.test.tsx
        ├── mobile-menu.test.tsx
        ├── header-search.test.tsx
        └── client.test.ts

core/
└── http-client.ts                      # Ya existe (001-pagina-inicio) — reusado, no exclusivo de esta feature

e2e/
└── layout-navigation.spec.ts           # Playwright — navegación completa desktop y mobile
```

**Decisión de estructura**: se sigue el mismo patrón de proyecto único
Next.js que `001-pagina-inicio` (constitución §3), con `features/layout/`
como carpeta hermana de `features/home/`, mapeada 1:1 al módulo Angular
`layout/` origen.

## Complexity Tracking

Sin violaciones de la Constitution Check — tabla no aplica.
