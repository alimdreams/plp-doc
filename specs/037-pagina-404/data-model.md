# Data Model: Branded "Page Not Found" Page

This feature has no persistence and no remote data. The only "entities" are static constants in
`features/not-found/constants.ts` and `features/not-found/metadata.ts`. They are listed here so tests
and implementation use one source of truth.

## NotFoundCopy (constants.ts)

| Field | Value | Rule |
|---|---|---|
| `heading` | `¡Ups... 404!` | FR-004.2. Rendered as the page's only `h1` (FR-006) |
| `subtitle` | `La página que buscas no existe o ya no está disponible.` | FR-004.3 |
| `homeLabel` | `Volver al inicio` | FR-004.4. The link's accessible name |
| `homeHref` | `/` | SC-002. One action to home |

## NotFoundIllustration (constants.ts)

| Field | Value | Rule |
|---|---|---|
| `src` | `/images/not-found/not-found-auction.svg` | Static asset (research R4) |
| `width` | `1200` | Matches the SVG `viewBox` (no layout shift) |
| `height` | `600` | Matches the SVG `viewBox` |
| `alt` | `""` | Decorative (FR-006) |
| Max display width | `760px` | FR-004.1. Shrinks to the container width below that |
| Required colors | `#2556F0` (= `--primary`), `#F5F6F8` (= `--surface-subtle`) | Drift test (research R4) |

## NotFoundMetadata (metadata.ts)

| Field | Value | Rule |
|---|---|---|
| `title` | `Página no encontrada | Pasa La Posta` | FR-007, US3 |
| `robots.index` | `false` | FR-007, SC-004 |
| `robots.follow` | `true` | FR-007 ("links may be followed") |
| `alternates` | absent | US3: no canonical elsewhere |
| `openGraph` | absent | Not indexable (plan, Complexity Tracking) |

## Design token (app/globals.css)

| Token | Value | Tailwind utility |
|---|---|---|
| `--surface-subtle` | `#f5f6f8` | `bg-surface-subtle` (via `--color-surface-subtle` in `@theme inline`) |

No state transitions: the page is static for every request.
