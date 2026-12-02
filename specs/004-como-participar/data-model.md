# Data Model: Página "Cómo participar"

## ParticipateContent (mapeado, `features/participate/types.ts`)

Resultado de `fetchParticipateContent()`, envuelto en
`SectionState<ParticipateContent>` (`core/section-state.ts`).

| Campo | Tipo | Origen (raw) | Regla |
|---|---|---|---|
| `bannerDesktop` | `string \| null` | `banner` | Si falta, usa `bannerMobile` |
| `bannerMobile` | `string \| null` | `banner_mobile` | Si falta, usa `bannerDesktop` |
| `title` | `string \| null` | `post_title` | Texto plano; es el único `<h1>` |
| `subtitle` | `string \| null` | `post_sub_title` | Texto plano |
| `steps` | `Step[]` | `post_description` | `splitSteps` (research R5): 0 a 3 pasos |
| `videoId` | `string \| null` | `post_video_url` | `extractYoutubeId`; `null` si no es válido |
| `relatedVideos` | `RelatedVideo[]` | `slider[]` | Se descartan los que no tienen ID válido |

## Step

| Campo | Tipo | Regla |
|---|---|---|
| `label` | `"1er. paso" \| "2do. paso" \| "3er. paso"` | Fijo según la posición |
| `html` | `string` | Párrafo limpio, no vacío |

## RelatedVideo

| Campo | Tipo | Origen (raw) | Regla |
|---|---|---|---|
| `title` | `string` | `slider[].title` | Si viene vacío, se descarta el video |
| `videoId` | `string` | `slider[].video_url` | `extractYoutubeId`; se descarta si es `null` |
| `publishedAt` | `string \| null` | `slider[].created_at` | `dd/MM/aaaa` vía `formatPublicationDate`; `null` si el formato es inválido |

La miniatura no es un dato: la calcula el componente por índice
(`video-1.png` en índices pares y `video-2.png` en impares).

## Reglas de estado

| Condición | Estado |
|---|---|
| HTTP ok y hay al menos uno de: `title`, `subtitle`, un paso, `videoId` o un video relacionado | `success` |
| HTTP ok pero no hay ninguno de los anteriores | `empty` (solo se ven los banners fijos) |
| HTTP no-2xx, error de red o cuerpo que no es objeto | `error` |
| Mientras se hace streaming del Server Component | `loading.tsx` (esqueletos) |

## Campos del payload que se ignoran

`page_title`, `title`, `sub_title`, `register` y `slider[].description`.

## CtaBannerContent `secondary` (constante, `shared/components/banner-cta.constants.ts`)

| Campo | Valor |
|---|---|
| `title` | `Respondemos tus dudas` |
| `subtitle` | `Lee nuestra sección de preguntas frecuentes para conocer más sobre el proceso de subasta.` |
| `buttonText` | `Preguntas frecuentes` |
| `buttonUrl` | `/preguntas-frecuentes` |
| `external` | `false` (misma pestaña, `next/link`) |
| `imageUrl` | ninguna |
