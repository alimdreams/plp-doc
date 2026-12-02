# Data Model: Página "Quiénes somos"

## AboutContent (mapeado, `features/about/types.ts`)

Resultado de `fetchAboutContent()`, envuelto en
`SectionState<AboutContent>` (`core/section-state.ts`).

| Campo | Tipo | Origen (raw) | Regla |
|---|---|---|---|
| `bannerDesktop` | `string \| null` | `about_us_banner` | Si falta, usa `bannerMobile` |
| `bannerMobile` | `string \| null` | `about_us_banner_mobile` | Si falta, usa `bannerDesktop` |
| `title` | `string \| null` | `about_us_title` | Texto plano, es el `<h1>` |
| `descriptionHtml` | `string` | `about_us_description` | Saneado (R4); `""` si falta |
| `philosophy` | `AboutPhilosophy \| null` | `philosophy_*` | `null` si faltan título y descripción |

## AboutPhilosophy

| Campo | Tipo | Origen (raw) | Regla |
|---|---|---|---|
| `title` | `string \| null` | `philosophy_title` | Es el `<h2>` |
| `descriptionHtml` | `string` | `philosophy_description` | Saneado (R4) |
| `photo` | `string \| null` | `philosophy_photo` | Si falta, se omite la imagen |

## Reglas de estado (`SectionState<AboutContent>`)

| Condición | Estado |
|---|---|
| HTTP ok y hay al menos uno de: `title`, `descriptionHtml` no vacío o `philosophy` no nula | `success` |
| HTTP ok pero sin título, descripción ni filosofía | `empty` (la página muestra solo el banner de comunidad) |

En `success`, cada bloque omite lo que le falta. Por ejemplo, con solo
filosofía se muestran el banner (si hay URL) y la sección de filosofía, y
`AboutIntro` no renderiza nada.
| HTTP no-2xx, error de red o JSON inválido | `error` |
| Mientras se hace streaming del Server Component | `loading.tsx` (esqueletos) |

## Campos del payload que se ignoran

`page_title`, `icons[]` y `register{}`. Angular no los renderiza, así que
no se mapean.

## CommunityBannerContent (constante, `shared/components/banner-cta.constants.ts`)

| Campo | Valor |
|---|---|
| `title` | `Únete a nuestra comunidad de WhatsApp!` |
| `subtitle` | `Tu número y datos personales permanecerán ocultos y en estricta confidencialidad` |
| `buttonText` | `Click aquí` |
| `buttonUrl` | `https://whatsapp.com/channel/0029Va9suSRLY6d6iCnCLm0u` |
| `imageUrl` | `/images/banner-cta/whatsapp-group.png` |

## OrganizationJsonLd (`features/about/json-ld.ts`)

`@type: Organization`. Valores:

- **Nombre**: `Pasa la Posta`.
- **`url`**: `${SITE_URL}/quienes-somos`.
- **`logo`**: `${SITE_URL}/images/logo/plp-primary-logo.svg`. El
  `/logo.png` de Angular devuelve el HTML de la SPA, no una imagen.
- **`sameAs`**: los 5 perfiles de `SchemaService.addAboutUsSchema`.
