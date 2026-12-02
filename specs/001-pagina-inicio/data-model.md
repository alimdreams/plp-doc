# Fase 1 — Modelo de Datos: Página de Inicio (Home)

Entidades derivadas de `spec.md` (§ Entidades Clave), tipadas para
TypeScript estricto. Son los tipos que consume `features/home/`,
mapeados desde la respuesta REAL del backend (confirmada con `curl`
contra QA, ver `contracts/home-api.md`) a través de
`features/home/client.ts`. No son un contrato de base de datos — la
home no persiste datos propios.

> **Corrección (2026-09-22):** la versión anterior de este documento
> modelaba campos que no existen en el backend real (`Auction.detailUrl`,
> `Auction.externalButtonUrl` por tarjeta, `CategoryFilter` genérico con
> `label`/`order`). Reescrito contra las respuestas reales.

## Banner

Pieza promocional del hero (`banners[]` en `/home/1/`).

| Campo | Tipo | Notas |
|---|---|---|
| `title1` | `string \| null` | Texto superpuesto principal |
| `title2` | `string \| null` | Texto superpuesto secundario |
| `image` | `string` | URL de la imagen (desktop) |
| `imageMobile` | `string \| null` | URL de la imagen (mobile) |
| `description` | `string \| null` | HTML — no renderizado actualmente, ver contracts/home-api.md |
| `url` | `string \| null` | URL destino si el banner es clickeable |
| `textButton` | `string \| null` | Texto del botón/CTA superpuesto |

## AuctionItem (subasta)

Un ítem en cualquiera de los tres listados de la home (destacadas,
múltiples, sobre cerrado) o en las listas de `menu-filter`. Solo se
tipan los campos que la UI consume — el payload real trae muchos más
(`brand`, `model`, `color`, `fee`, `category`, etc.).

| Campo | Tipo | Notas |
|---|---|---|
| `uid` | `string` | Identificador estable; usado para armar la ruta de detalle (FR-006) |
| `id` | `number` | Id numérico interno |
| `name` | `string` | Título mostrado en la tarjeta |
| `dateHour` | `string \| null` | Fecha/hora ISO de la subasta |
| `basePrice` | `number \| null` | Precio base |
| `currency` | `string \| null` | Moneda del precio |
| `mainImage` | `string \| null` | `auction_media.main_image` — imagen de la tarjeta |
| `companyName` | `string \| null` | `company.name` |
| `companyLogo` | `string \| null` | `company.logo` — usado por la card de `section-categories` (`FilterCard`) |
| `warrantyPrice` | `string \| null` | `warranty_price` — monto en string, misma `currency` |
| `operationStateName` | `string \| null` | `operation_state.name` (ej. "Salvamento") — tag de la card |
| `visits` | `number \| null` | `visits` |
| `totalOffers` | `number \| null` | `total_offers` |
| `participants` | `number \| null` | `participants` |

> **Corrección (2026-09-23):** `warranty`, `participants`, `total_offers`,
> `visits`, `operation_state`, `company.logo` fueron descartados en la
> versión original de este documento como "no consumidos por la UI".
> Confirmados reales contra el backend con `curl` (mismo endpoint
> `/home/1/`) al implementar paridad visual pixel-a-pixel con
> qa.pasalaposta.com — la UI sí los necesita para replicar `.auction` y
> `.filter-card`. Ver `research.md` §8.

No hay `detailUrl` ni `externalButtonUrl` por tarjeta — el backend real
no los tiene. La ruta de detalle se arma en el cliente con
`auctionDetailUrl(kind, uid)` (`client.ts`), combinando la sección
(`AuctionKind`) con el `uid`.

> **Nota (2026-09-23):** un mismo `AuctionItem` se renderiza con DOS
> componentes de card visualmente distintos, ambos consumiendo el mismo
> tipo: `AuctionCard` (`features/home/components/auction-card.tsx`,
> layout vertical, usado por `auctions-section.tsx`) y `FilterCard`
> (`features/home/components/filter-card.tsx`, layout horizontal
> 130px/1fr, usado por `category-tabs.tsx` para seminuevos/siniestrados/
> subastas del día). No son intercambiables — replican `.auction` y
> `.filter-card` de qa.pasalaposta.com respectivamente, que son
> componentes Angular distintos con markup y estilos propios.

## AuctionSectionContent

Una de las tres secciones de listado (`auctions`/`sealed`/`multiple` en
`/home/1/`), con su copy y el botón "ver más" A NIVEL DE SECCIÓN (nunca
por tarjeta).

| Campo | Tipo | Notas |
|---|---|---|
| `title` | `string` | ej. `auction_title` |
| `subtitle` | `string \| null` | ej. `auction_sub_title` |
| `buttonText` | `string \| null` | ej. `auction_button_text` |
| `buttonUrl` | `string \| null` | ej. `auction_button_url` |
| `bottomButtonText` | `string \| null` | ej. `auction_bottom_button_text` |
| `bottomButtonUrl` | `string \| null` | ej. `auction_bottom_button_url` |
| `items` | `AuctionItem[]` | Puede venir vacío |

## RegisterCtaContent

| Campo | Tipo | Notas |
|---|---|---|
| `title` | `string` | `register_title` |
| `subtitle` | `string \| null` | `register_sub_title` |
| `buttonText` | `string` | `register_button_text` |
| `buttonUrl` | `string` | `register_button_url` |

## BrandLogo

Logo de empresa asociada (`companies.logos` en `/home/1/`). El payload
real es SOLO `{ logo: string }` — sin id, name ni link — por eso la
sección de marcas renderiza un strip de imágenes sin link.

| Campo | Tipo | Notas |
|---|---|---|
| `logoUrl` | `string` | `logo` |

## MenuCompany

Empresa/negocio del tab "Empresas" (`companies[]` en `/menu-filter/`).
Es una entidad DISTINTA de `BrandLogo` pese a compartir el nombre
"companies" en dos endpoints distintos.

| Campo | Tipo | Notas |
|---|---|---|
| `id` | `number` | |
| `name` | `string` | |
| `slug` | `string` | Usado para armar la ruta de subastas filtradas por empresa |
| `qty` | `number` | |
| `description` | `string \| null` | |
| `logoUrl` | `string` | `logo` |
| `menuType` | `string \| null` | `menu_type` |

## MenuFiltersResponse (tabs de categoría)

El backend real (`GET /menu-filter/`) devuelve las 4 listas de los tabs
YA COMPLETAS en una sola respuesta — no hay `label`/`order` por tab que
leer del backend. Las etiquetas de los 4 tabs son fijas en el cliente
(`CategoryTabKey`); el componente de tabs solo muestra/oculta la lista
correspondiente ya cargada, sin refetch al cambiar de tab (ver
`research.md` §7).

| Campo | Tipo | Notas |
|---|---|---|
| `companies` | `MenuCompany[]` | Tab "Empresas" |
| `seminuevos` | `AuctionItem[]` | Tab "Seminuevos" |
| `siniestrados` | `AuctionItem[]` | Tab "Siniestrados" |
| `today` | `AuctionItem[]` | Tab "Subastas del día"; puede venir vacío |

## AccountActivation (activación de cuenta)

No es una entidad persistida en el cliente; representa el resultado de
procesar el token de activación recibido por URL.

| Campo | Tipo | Notas |
|---|---|---|
| `token` | `string` | Tomado de `?activated=<token>` (FR-010) |
| `status` | `'success' \| 'error'` | Resultado de la llamada al backend |
| `message` | `string` | Texto mostrado en el toast (sonner) |

## Estado de carga por sección (Principio IV de la constitución)

Cada sección de la home (banners, destacadas, múltiples, sobre-cerrado,
categorías) se modela con la unión de tipos obligatoria de la
constitución, nunca con flags booleanos sueltos:

```ts
type SectionState<T> =
  | { status: 'loading' }
  | { status: 'empty' }
  | { status: 'error'; error: string }
  | { status: 'success'; data: T };
```
