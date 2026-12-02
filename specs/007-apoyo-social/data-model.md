# Data Model: Página "Apoyo social"

## SocialSupportContent (mapeado, `features/social-support/types.ts`)

Resultado de `fetchSocialSupportContent()`, envuelto en
`SectionState<SocialSupportContent>` (`core/section-state.ts`).

| Campo | Tipo | Origen (raw) | Regla |
|---|---|---|---|
| `bannerDesktop` | `string \| null` | `banner_image` | Si falta, usa `bannerMobile` |
| `bannerMobile` | `string \| null` | `banner_image_mobile` | Si falta, usa `bannerDesktop` |
| `headingPrimary` | `string \| null` | `banner_title` | Texto plano (`trim`); primera línea del `h1` |
| `headingSecondary` | `string \| null` | `banner_sub_title` | Texto plano; segunda línea del `h1` |
| `title` | `string \| null` | `post_title` | Texto plano; `h2` del bloque "Apoyo social" |
| `descriptionHtml` | `string` | `post_description` | `sanitizeRichText` (perfil base); `""` si falta |
| `photo` | `string \| null` | `post_photo` | URL; `null` si falta |
| `items` | `SupportItem[]` | `slider1[]` + `slider2[]` | research R3: unión, filtro, tipo y orden |

## SupportItem

| Campo | Tipo | Origen (raw) | Regla |
|---|---|---|---|
| `id` | `string` | posición | `"{lista}-{índice}"` (p. ej. `"slider2-0"`), estable para `key` |
| `title` | `string` | `title` | Si queda vacío tras `trim`, se descarta el ítem |
| `imageSrc` | `string \| null` | `image` | `null` si falta; el componente usa la imagen genérica |
| `publishedAt` | `string \| null` | `published` | `dd/MM/aaaa` vía `formatPublicationDate`; `null` si es inválida |
| `kind` | `"video" \| "article"` | `video_url` | `"video"` si `extractYoutubeId` da un ID |
| `videoId` | `string \| null` | `video_url` | `extractYoutubeId`; `null` en artículos |
| `descriptionHtml` | `string` | `description` | `sanitizeArticleHtml` (research R7); `""` si falta |

Orden de `items`: `published` descendente (clave `YYYY-MM-DD` como texto),
empates en el orden `slider1` → `slider2` y el orden original de cada lista,
fechas inválidas al final (`sortByPublishedDesc`, research R3).

## Reglas de estado

| Condición | Estado |
|---|---|
| HTTP ok y hay al menos uno de: un banner, `headingPrimary`, `headingSecondary`, `title`, `descriptionHtml`, `photo` o un ítem | `success` |
| HTTP ok pero no hay ninguno de los anteriores | `empty` (solo el banner de comunidad y el JSON-LD) |
| HTTP no-2xx, error de red o cuerpo que no es objeto | `error` |
| Mientras se hace streaming del Server Component | `loading.tsx` (esqueletos) |

Visibilidad por bloque en `success`:

| Bloque | Se muestra si |
|---|---|
| `PageBanner` (imagen) | hay `bannerDesktop` o `bannerMobile` |
| `h1` (lema) | hay `headingPrimary` o `headingSecondary` (sin imagen: solo `sr-only`) |
| `SupportIntro` | hay `title`, `descriptionHtml` o `photo` |
| `SupportItems` | `items.length > 0` |

## Campos del payload que se ignoran

`page_title`, `register`, `slider*[].photo` y `slider*[].created_at`.

## Constantes (`features/social-support/constants.ts`)

| Constante | Valor |
|---|---|
| `SOCIAL_SUPPORT_CONTENT_TAG` | `"social-support-content"` |
| `SOCIAL_SUPPORT_REVALIDATE_SECONDS` | `3600` |
| `SUPPORT_ITEMS_TITLE` | `"Nuestra labor social en Pasa La Posta"` |
| `SUPPORT_ITEMS_SUBTITLE` | `"Lleva tu negocio más lejos con nuestras subastas online. Conecta con más compradores y amplía tus oportunidades de venta."` |
| `SUPPORT_CARD_FALLBACK_IMAGE` | `"/images/social-support/card-fallback.png"` |

## MediaCard (`shared/components/media-card.tsx`, promovido de 004)

| Prop | Tipo | Nota |
|---|---|---|
| `title` | `string` | Nombre accesible y texto con `line-clamp-2` |
| `imageSrc` | `string` | Miniatura ya resuelta por el consumidor |
| `publishedAt` | `string \| null` | `null` oculta la línea de fecha |
| `kind` | `"video" \| "article"` | Ícono play o expandir, y texto oculto "Video"/"Artículo" |
| `onSelect` | `() => void` | Al activar la tarjeta |
