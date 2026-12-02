# Fase 1 — Modelo de Datos: Layout Compartido (Header, Menú, Footer)

Entidades derivadas de `spec.md` (§ Entidades Clave) y confirmadas contra
el código fuente Angular real (ver `research.md`). A diferencia de
`features/home`, la mayoría de estos datos son constantes estáticas del
cliente, no respuestas de API — solo el buscador consume el backend.

## NavItem (ítem de navegación)

Ítem del menú principal, compartido entre `nav-menu.tsx` (desktop) y
`mobile-menu.tsx` — una única fuente de datos para evitar el bug de
divergencia encontrado en el origen (research.md §7).

| Campo | Tipo | Notas |
|---|---|---|
| `id` | `string` | Identificador estable (ej. `"subastas"`, `"vehiculos"`) |
| `label` | `string` | Texto mostrado (ej. "Corporativo" — puede no coincidir textualmente con `href`, research.md §9) |
| `href` | `string \| null` | Ruta destino; `null` si el ítem SOLO despliega submenú (no navega directo) |
| `submenu` | `SubmenuCategory[] \| null` | Presente solo en "Subastas" (2 categorías) y "Vehículos" (3 categorías) |

## SubmenuCategory (categoría del mega-menú)

| Campo | Tipo | Notas |
|---|---|---|
| `id` | `string` | |
| `name` | `string` | ej. "Vehículos seminuevos" |
| `description` | `string \| null` | Texto secundario bajo el nombre, si lo hay |
| `operationType` | `'individual' \| 'multiple' \| 'sobre-cerrado' \| null` | Determina el tag visual, mismo patrón que `.section-categories__tag` de `features/home` |
| `href` | `string` | Ruta destino — usa siempre el mapeo del navbar desktop como fuente de verdad (research.md §7, fix del bug del origen) |

## FooterLink

| Campo | Tipo | Notas |
|---|---|---|
| `label` | `string` | |
| `href` | `string` | |
| `emphasized` | `boolean` | `true` solo para "Preguntas frecuentes" (viene en `<b>` en el origen) |
| `group` | `'institutional' \| 'policy'` | 6 institucionales, 4 de políticas |

## SocialNetwork

Compartida entre header, footer y menú mobile — mismos 5 valores en los
tres lugares, una sola fuente (`SOCIAL_NETWORKS` en `constants.ts`).

| Campo | Tipo | Notas |
|---|---|---|
| `id` | `'facebook' \| 'youtube' \| 'linkedin' \| 'instagram' \| 'tiktok'` | |
| `url` | `string` | URL externa completa, confirmada contra el código fuente (research.md) |
| `icon` | `LucideIcon` | Ícono de `lucide-react` correspondiente |

Todos los enlaces abren en pestaña nueva (`target="_blank"`, FR-014).

## AuctionItem (resultado de búsqueda) — REUSADO de `features/home`

El buscador del header NO define un tipo nuevo — `GET /search/?search=<q>`
devuelve el mismo shape que `RawAuctionItem` ya modelado en
`features/home/client.ts` (`warranty_price`, `total_offers`,
`participants`, `date_hour`, `company.logo`, `base_price`, `currency`,
`auction_media.main_image`, `operation_state`). `features/layout/client.ts`
importa `AuctionItem` desde `features/home` en vez de duplicar el tipo
(research.md §3).

## LayoutMenuState (Zustand — estado de cliente, no de datos remotos)

No es una entidad de datos del dominio — es el store que reemplaza el
`MenuService` (`BehaviorSubject`) del origen Angular (research.md §1).

| Campo | Tipo | Notas |
|---|---|---|
| `isMenuOpen` | `boolean` | Menú mobile full-screen abierto/cerrado |
| `activeDropdownId` | `string \| null` | Mega-menú desktop actualmente abierto (`NavItem.id` o `null`) |
| `activeMobileSubmenuId` | `string \| null` | Submenú mobile actualmente en vista (`NavItem.id` o `null`) — navegación por estado, no query params (research.md §4) |

## Estado de carga del buscador (único dato remoto de esta feature)

Único punto de esta feature que usa la unión de tipos obligatoria de la
constitución (Principio IV) — el resto de los datos son constantes
estáticas sin estado de carga posible (research.md §8):

```ts
type SectionState<T> =
  | { status: 'idle' }      // buscador vacío, sin request disparado aún
  | { status: 'loading' }   // "Procesando..." con spinner
  | { status: 'empty' }     // "Sin resultados"
  | { status: 'error'; error: string }
  | { status: 'success'; data: T };
```
