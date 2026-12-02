# Contrato de interfaz: endpoints consumidos por el Layout

`features/layout` no expone una API — consume la API REST existente del
backend de `app-pasalaposta`, a través de `core/http-client.ts` (el mismo
cliente ya construido para `001-pagina-inicio`). Este documento fija el
único endpoint remoto que esta feature consume: el buscador del header.
El resto de los datos (nav items, footer, redes sociales, WhatsApp) son
constantes estáticas del cliente — ver `data-model.md` y `research.md`
§8, no tienen contrato de API.

> **Fuente**: confirmado leyendo `search/index.component.ts` del código
> Angular real (`/Users/htrigoso/Documents/AlimDreams/2024/
> pasalaposta-frontend/src/app/layout/components/search/`) — no inferido
> de la UI en vivo.

## `GET {NEXT_PUBLIC_API_URL}/search/`

> **Changed 2026-11-25** (owner): the header search no longer calls this endpoint from the browser. It goes through the Server Action `searchAuctionsAction` (`features/layout/actions.ts`), which calls `searchAuctions` on the server. The API's CORS only allows `https://www.pasalaposta.com`, so the browser request failed on every other origin. The endpoint itself is unchanged.

**Query param**: `search` (string) — el término tecleado por el
visitante, sin mínimo de caracteres (research.md §3).

**Debounce**: 500ms desde el último `valueChange` antes de disparar la
request (comportamiento del cliente, no del contrato del endpoint).

Respuesta real: un array de `RawAuctionItem` — MISMO shape ya documentado
en `specs/001-pagina-inicio/contracts/home-api.md` (`uid`, `id`, `name`,
`date_hour`, `base_price`, `currency`, `company`, `auction_media`,
`warranty_price`, `operation_state`, `visits`, `total_offers`,
`participants`). No se retipa acá — `features/layout/client.ts` importa
`AuctionItem`/`RawAuctionItem` desde `features/home`.

```ts
// GET /search/?search=mazda
type RawSearchResponse = RawSearchItem[]; // puede venir vacío []

interface RawSearchItem extends RawAuctionItem {
  /** Confirmado en `search/index.component.ts#detail()` — 1=subasta individual, 2=sobre cerrado, 3=múltiple. */
  type: 1 | 2 | 3;
}
```

**`type` resuelve el `kind` de la ruta de detalle** — mapeo confirmado
contra `AuctionType` (`@core/interfaces/index.ts` del origen):

| `type` | `AuctionKind` (`features/home`) | Ruta |
|---|---|---|
| `1` | `auctions` | `/subastas/:uid` |
| `2` | `sealed` | `/subastas-sobre-cerrado/:uid` |
| `3` | `multiple` | `/subastas-multiples/:uid` |

**Estados de la UI** (ver `data-model.md` § Estado de carga del
buscador):

- Sin request disparado aún (campo vacío, recién montado): `idle`
- Request en curso: `loading` → mensaje `"Procesando..."` con spinner
- Response `200` con array vacío: `empty` → mensaje `"Sin resultados"`
- Response no-2xx o timeout: `error` → mensaje de error genérico, sin
  romper el resto del header (FR-015, degradación no bloqueante)
- Response `200` con items: `success` → lista de resultados, cada uno
  navegable a su detalle vía `auctionDetailUrl` (mismo helper de
  `features/home/client.ts`, reusado — no hay `kind` explícito en la
  respuesta de búsqueda, a confirmar en implementación si el backend lo
  infiere de `operation_state`/`category` o si hay que asumir un `kind`
  por defecto).

> **Actualización (2026-09-23):** el gap de "sin `kind` explícito" abajo
> quedó resuelto al confirmar `RawSearchItem.type` — se deja el
> historial de la duda original por trazabilidad.

**Resuelto — `type` reemplaza al `kind` inferido**: a diferencia de los
listados de `/home/1/` y `/menu-filter/` (pre-separados por sección), la
respuesta de `/search/` viene en un solo array con `type` numérico por
ítem — confirmado contra `search/index.component.ts#detail()` y el enum
`AuctionType` del origen (tabla arriba). `features/layout/client.ts`
mapea `type` → `AuctionKind` antes de llamar `auctionDetailUrl`.
