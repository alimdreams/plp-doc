# Contrato de interfaz: endpoints consumidos por la Home

`features/home` no expone una API — consume la API REST existente del
backend de `app-pasalaposta`, a través de `core/http-client.ts`. Este
documento fija el contrato TypeScript que el cliente espera de cada
endpoint.

> **Corrección (2026-09-22):** la versión anterior de este documento era
> una INFERENCIA del código Angular fuente, nunca confirmada contra el
> backend real. Varios campos estaban mal (nombres, anidamiento, y un
> campo `detailUrl`/`externalButtonUrl` por tarjeta que no existe), lo
> que causó una cadena de runtime errors en producción. Este documento
> se reescribió completo a partir de respuestas REALES obtenidas con
> `curl` contra QA — es la fuente de verdad, no una inferencia.

## `GET {NEXT_PUBLIC_API_URL}/home/1/`

**Path verificado en QA.** El `1` final se preserva tal cual (segmento
del path real, propósito no confirmado — posiblemente un id de
región/sede; no se asume su significado, solo se replica).

Respuesta real (solo se documentan los campos consumidos por la UI; el
payload real de cada `AuctionItem` trae muchos más — `brand`, `model`,
`color`, `fee`, `warranty`, `participants`, etc. — que se descartan en el
mapeo):

```ts
interface RawHomeResponse {
  page_title: string;
  banners: {
    title1: string | null;
    title2: string | null;
    image: string;
    image_mobile: string | null;
    description: string | null; // HTML — ver nota de sanitización abajo
    url: string | null;
    text_button: string | null;
  }[];
  register: {
    register_title: string;
    register_sub_title: string | null;
    register_button_text: string;
    register_button_url: string;
  };
  auctions: {
    auction_title: string;
    auction_sub_title: string | null;
    auction_button_text: string | null;
    auction_button_url: string | null;
    auction_bottom_button_text: string | null;
    auction_bottom_button_url: string | null;
    auctions: RawAuctionItem[]; // puede venir vacío []
  };
  sealed: { sealed_title: string; /* …mismo shape con prefijo sealed_ */ auctions: RawAuctionItem[] };
  multiple: { multiple_title: string; /* …mismo shape con prefijo multiple_ */ auctions: RawAuctionItem[] };
  companies: { logos: { logo: string }[] }; // strip de marcas, SIN id/name/link
  comments: { name: string; message: string; created_at: string }[]; // no consumido por la UI aún
}

interface RawAuctionItem {
  uid: string; // identificador estable usado para armar la ruta de detalle
  id: number;
  name: string;
  date_hour: string | null;
  base_price: number | null;
  currency: string | null;
  company?: { name?: string; logo?: string };
  auction_media?: { main_image?: string | null }; // imagen de tarjeta
  warranty_price?: string | null; // ej. "200.00" — misma currency
  operation_state?: { name?: string }; // ej. "Salvamento" — tag de card
  visits?: number | null;
  total_offers?: number | null;
  participants?: number | null;
  // ... muchos más campos no usados por esta feature (details, fee,
  // category, subcategory, etc.) — no se tipan aquí porque no se
  // consumen.
}
```

> **Corrección (2026-09-23):** `warranty_price`, `operation_state`,
> `visits`, `total_offers`, `participants` y `company.logo` estaban
> antes en la lista de "no usados" de este documento. Se confirmaron
> reales contra `/home/1/` (mismo endpoint, misma request) y se activó
> su consumo al implementar paridad visual pixel-a-pixel con
> qa.pasalaposta.com — los necesitan `AuctionCard` (`.auction`) y
> `FilterCard` (`.filter-card`). Ver `data-model.md` y `research.md` §8.

**IMPORTANTE — no hay link "ver más" por tarjeta.** El botón "ver más"
(`auction_button_url` / `sealed_button_url` / `multiple_button_url`, y
sus variantes `_bottom_`) es a nivel de SECCIÓN, no por subasta. La
ruta de detalle de cada tarjeta se arma en el cliente combinando la
sección (`kind`) + `uid` (`auctionDetailUrl` en `client.ts`), tal como
estaba planeado en el diseño original para la navegación — nunca vino
del backend.

Estados de error: cualquier respuesta no-2xx o timeout se traduce en
`SectionState<T>` con `status: 'error'` para cada sección afectada
(FR-012); el cliente HTTP tipado NO debe lanzar una excepción no
capturada hacia el árbol de componentes.

## `GET {NEXT_PUBLIC_API_URL}/menu-filter/`

**Path verificado en QA.**

```ts
interface RawMenuFiltersResponse {
  companies: {
    id: number;
    name: string;
    slug: string;
    qty: number;
    description: string | null;
    logo: string;
    menu_type: string | null;
  }[];
  seminuevos: RawAuctionItem[];
  siniestrados: RawAuctionItem[];
  today: RawAuctionItem[]; // puede venir vacío []
}
```

**IMPORTANTE — esto cambia la arquitectura de `category-tabs`.** Este
endpoint NO devuelve solo etiquetas de filtro que después haya que
re-consultar: devuelve **las 4 listas ya completas** en una sola
respuesta. El componente de tabs NO hace refetch al cambiar de tab, solo
muestra/oculta la lista correspondiente que ya tiene en memoria desde el
fetch inicial (ver `research.md` §7 para la decisión de dejar de usar
TanStack Query en esta feature).

El tab "Empresas" usa la key `companies`, que es una entidad DISTINTA de
`home/1/`'s `companies.logos` (acá trae id/name/slug/logo/qty/description,
allá es solo `{ logo: string }[]`), aunque ambas vienen de un campo
llamado igual en dos endpoints distintos.

No hay `label`/`order` por tab en la respuesta real — las etiquetas de
los 4 tabs son fijas en el cliente (`companies`, `seminuevos`,
`siniestrados`, `today`), solo las listas son dinámicas.

## `POST {NEXT_PUBLIC_API_URL}/activate` (equivalente a `apiService.activate.uri()` / `activateAccount`)

⚠️ Path aún **no verificado** contra QA (solo `/home/1/` y
`/menu-filter/` se confirmaron con `curl`) — sigue siendo inferencia
hasta que se confirme igual que los otros dos.

Request:

```ts
interface ActivateAccountRequest {
  token: string; // valor de ?activated=<token>
}
```

Response (éxito):

```ts
interface ActivateAccountResponse {
  status: 'success';
  message: string;
}
```

Response (error — token inválido/expirado):

```ts
interface ActivateAccountErrorResponse {
  status: 'error';
  message: string;
}
```

## Nota sobre campos HTML

`banners[].description`, `auctions[].details`,
`auctions[].purchase_condition` y `comments[].message` vienen con tags
HTML del backend (ej. `<p>Excelente subasta.</p>`). Ninguno de estos se
renderiza actualmente en la UI de la home (no hay sección de
"detalles"/"condiciones de compra"/comentarios implementada todavía), así
que no hay `dangerouslySetInnerHTML` en el código — se evita el riesgo de
XSS por diseño, no por sanitización. Si una futura tarea necesita
renderizar alguno de estos campos, debe pasar por una librería de
sanitización (el proyecto no tiene `dompurify`/`sanitize-html` instalada
todavía) antes de usar `dangerouslySetInnerHTML`; nunca renderizarlos
crudos.

## Notas de validación

- Estos tipos reflejan la respuesta REAL confirmada en QA, no una
  inferencia — si el backend cambia, este documento y
  `features/home/client.ts` se actualizan juntos.
- Ningún campo de este contrato incluye datos de sesión/auth — la home
  no requiere sesión (Historia de Usuario 1), consistente con el spec.
