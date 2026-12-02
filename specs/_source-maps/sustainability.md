# Source map — legacy Angular "Sustentabilidad" page (`/sustentabilidad`)

Feeds spec `specs/035-sustentabilidad`. Cite it as "map §n". **Out of scope since 2026-11-11 (§9): the page is retired and only redirects to `/apoyo-social`; §0–§7 are historical context.** Legacy defects
and oddities are numbered **SU1–SU9** (§7). Open questions are **UQ1–UQ2** (§8).

> Legacy repo: `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend`,
> branch `feature/live`, HEAD `9cffef03` (2026-10-12), clean. Paths below are
> relative to `src/`. The module folder `app/main/modules/front/sustainability/`
> is **`su/`**; its twin `app/main/modules/front/social-support/` is **`ss/`**.
> Module history: `f9cce9f0` (2024-11-05, "added social support page") …
> `82178949` (2024-11-25, "Fixes all").
> plp-fend reference: `main` `1bfc2c4`; `features/social-support` (spec 007),
> `features/participate` (spec 004). No production probe of
> `/sustentabilidad`; the endpoint is the one 007 already captured
> (`GET /social-support/1/`, 24 initiatives on 2026-09-24). Written 2026-11-11.

---

## 0. TL;DR

- Same endpoint and model as Apoyo Social (`GET {API}/social-support/1/`),
  but a **different layout** of the same data:
  1. hero banner (identical to `/apoyo-social`);
  2. a yellow block with `post_title`, `post_description`, a **"Ver subastas"**
     button to `/subastas` and `post_photo` (apoyo-social uses
     `app-caption-with-text` without a button);
  3. **"Nuestra labor social en Pasa La Posta"** + intro, as a **Swiper
     carousel of `slider1` only**; clicking a card opens the dialog with the
     item's **`photo`** (no video);
  4. **"Quizás te interese"**: grid of **`slider2` only**, unsorted; clicking
     opens the dialog with the **video player**;
  5. community banner CTA, footer, mobile menu, site toolbar.
- Apoyo Social instead merges `slider1 + slider2`, sorts newest first and
  shows them in one grid titled "Nuestra labor social…" (§5).
- No JSON-LD (apoyo-social adds one), title "Sustentabilidad | Pasa La Posta".
- Not linked from header, footer, menus or any page (rg `sustentabilidad` in
  `app/`: only the route); listed in `src/sitemap.xml` and
  `scripts/generate-sitemap.js:82`.
- plp-fend: missing; declared "Out of scope (not ported)" only in
  `specs/_source-maps/ui-parity.md:68`.

---

## 1. Route and module

| File | Lines | Content |
|---|---|---|
| `app/app-routing.module.ts` | 112-121 | `path: 'sustentabilidad'`, `data.title: 'Sustentabilidad \| Pasa La Posta'`, `data.description: 'Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.'`, lazy `front/sustainability/index.module` |
| `su/index.module.ts` | 18-26 | single route `''` → `IndexComponent`, `resolve: { data: SustainabilityService }` (the resolver resolves `true` immediately; no prefetch). **No `**` child route** |
| `su/index.module.ts` | 28-50 | imports `ToolbarModule`, `AppCountdownModule` (unused), `FooterModule`, `MatDialogModule`, `MatIconModule`, `NgxSkeletonLoaderModule`, `MenuMobileModule`, `SocialSupportCardModule`, `AppBannerCtaModule`, `AppPlayerModule`; `CUSTOM_ELEMENTS_SCHEMA` (Swiper element) |
| `su/index.service.ts` | 27-37 | `get()`: `GET apiService.social.uri()` = `{API}/social-support/1/` (`@app/services/api/api.service.ts:101-103`) → `new Sustainability(response)`; errors reject and are **unhandled** (skeletons stay forever, SU3) |
| `su/index.model.ts` | 5-33 | fields `page_title`, `banner_image`, `banner_image_mobile`, `banner_title`, `banner_sub_title`, `post_title`, `post_description`, `post_photo`, `register` (`new Register()`), `slider1`, `slider2` (raw arrays, not mapped) |
| `su/data.ts` | — | unused mock response (commented import in the service) |

## 2. Component (`su/index.component.ts`)

| Line | Behaviour |
|---|---|
| 18 | `@ViewChild('swiperSocial') componentRef` |
| 19 | `skeletons = new Array(4)` |
| 20 | `config = socialSwiperConfig` (§4) |
| 35-38 | `CustomResponsiveService.layout$` → `isDesktop` |
| 45-50 | `getHero()`: desktop → `banner_image`, else `banner_image_mobile` (no fallback, SU5) |
| 52-59 | `init()`: fetch, `social = res`, `loading = true` (**inverted name: `true` = loaded**), `initSwiper()` |
| 61-69 | `initSwiper()`: after **1000 ms** assigns the config and `initialize()` (SU4) |
| 71-86 | `open(slider, status)`: `matDialog.open(ParticipateDialogComponent, { width: '650px', data: { slider, showPlayer: status }, panelClass: 'social-support-modal' })` |
| 26-27, 88-92 | countdown `@ViewChild` + `close()`: dead (countdown is commented out in the template) |

No `SchemaService` call (apoyo-social calls `addSocialSupportSchema()`,
`ss/index.component.ts:42`).

## 3. Template (`su/index.component.html`) and styles

| Line | Section |
|---|---|
| 1-3 | commented `<app-countdown>` |
| 4 | `<app-toolbar>` (site header; plp-fend `(public)` layout) |
| 6-24 | `section.section-hero.social-hero`: caption (`h1.title` → `banner_title` / `banner_sub_title`, white, uppercase, `headline-large-m`, absolute left 70 px, vertically centred, hidden below 992 px — `@core/scss/base/_components.scss:77-103`) once loaded; skeleton 100 % × 370 px (desktop) / 210 px, radius 24/16 px while loading; then `<img [src]="getHero()" alt="">` (`.section-hero`, `_components.scss:357-374`: aspect 1.71, min-height 200, radius 16; ≥992 aspect 3.36, radius 24). **Identical to `ss/index.component.html:1-24`** |
| 26-50 | `section.sustainability-header-wrapper` → `.sustainability-header`: `<h2 class="title" [innerHTML]="post_title">` (**HTML-bound**, apoyo-social binds text), `<div class="paragraph" [innerHTML]="post_description">`, `<a href="/subastas" class="btn-primary rounded-full"> Ver subastas </a>` (a plain link: full page load, SU6), image `post_photo` (`alt=""`) with skeleton 500×400 desktop / 100 %×250, radius 24 |
| 52-94 | `section.videos-social`: header skeleton 250×20 while loading, then `<h2>Nuestra labor social en Pasa La Posta</h2>` and `<p>Lleva tu negocio más lejos con nuestras subastas online. Conecta con más compradores y amplía tus oportunidades de venta.</p>`; `<swiper-container class="swiper-social" init="false">` with one `<swiper-slide class="pointer" (click)="open(item, false)">` per `social.slider1` rendering `<app-social-support-card [image]="item.image" [title]="item.title" [date]="item.published" [type]="item.video_url ? 'video' : 'article'">`; `.swiper-footer > .swiper-pagination`; `.horizontal-divider` (1 px, `--brd-primary-on`, `_components.scss:1342-1346`) |
| 96-131 | `section.section-videos`: `<h3>Quizás te interese</h3>`; while loading 4 skeletons 100 %×229 px radius 8; then `ul.videos` with one `<li class="pointer" (click)="open(slider, true)">` per `social.slider2` (**API order, not sorted**) → same card |
| 133-135 | `<app-banner-cta type="community">`, `<app-footer>`, `<app-menu-mobile>` |

Styles:

- `su/index.component.scss:6-81` — `.sustainability-header-wrapper`:
  `%section__wrapper`; below 992 px `padding-inline: 0`; ≥992 padding
  56 px top/bottom. `.sustainability-header`: `%side-padding`, padding 24 px
  top / 32 px bottom, **background `--bg-primary` (yellow)**; ≥992: padding
  `80px 82px`, radius 32 px, flex `row-reverse` (DOM order is text then image,
  so the **image shows on the left and the text on the right**), centred,
  gap 80 px. Below 992 px the blocks stack: text first, image under it. Title: `headline-medium`, pb 8 (≥992 `display-medium`, pb 24).
  Paragraph: `body-medium`, `--txt-secondary`, pb 16 (≥992 `body-large`,
  pb 24). Title column ≥992 width 52.5 %; below 992 padding-bottom 56 px.
  Image: width 100 %, radius 24, aspect 1.3, `object-fit: cover`, max-height
  350 px at every width.
- `.videos-social` (global, `_components.scss:105-171`, shared with
  `app-participate`): `%section__wrapper`, pt 32 (≥992 56); title mb 32; h2
  `headline-medium` (≥992 `headline-large-m`) mb 8; p `body-medium`
  `--txt-secondary` (≥992 `body-large`); content pb 32 (≥992 56); below 768 the
  swiper bleeds 16 px to the right; slides 253 px wide below 576; pagination
  centred, pt 24, gap 13, **hidden from 992 px**.
- `.section-videos` (global, `_components.scss:376-413`): grid
  `repeat(auto-fill, minmax(310px, 1fr))`, row gap 32, column gap 24; header
  h3 `headline-medium` (≥992 `headline-large-m`); padding 32/56.
- `.social-support-modal` (global, `_components.scss:1315-1327`): below 576
  full screen, dialog content min-height 88vh.

## 4. Carousel config (`@core/config/config-swiper.ts:182-204`)

`socialSwiperConfig`: `a11y.enabled`, `slidesPerView: 'auto'`, `effect:
'slide'`, `spaceBetween: 24`, breakpoints 768 → 2, 992 → 3, 1200 → 4 slides,
`pagination: { el: '.swiper-pagination', clickable: true }`. No navigation
arrows, no loop. Same config and markup as `/como-participar`
(`front/participate/index.component.html:100-130`), which plp-fend already
ports (`features/participate/components/video-carousel.tsx`, spec 004).

## 5. Dialog (`su/components/modal/*`)

- Class `ParticipateDialogComponent` (name copied from participate), selector
  `app-sustainability-dialog`. Template **identical** to the apoyo-social dialog
  (`diff` of `ss/components/modal/*`: only the selector differs).
- `index.component.ts:19-26`: `showPlayer = data.showPlayer`; `title =
  slider.title`; `description = slider.description`; `image = slider.photo`;
  `videoSource = slider.video_url` only when `showPlayer`.
- `index.component.html`: title `<h1>` + round close icon (24 px,
  `dialogRef.close(true)`); body: `showPlayer` → `<app-player [url]="videoSource"
  height="350px">` (YouTube iframe API; no URL → empty player box); else
  `<div class="image"><img [src]="image" alt=""></div>`; then
  `<div class="dialog-description" [innerHTML]="description">`.
- Consequences:
  - **slider1** cards (carousel) open with `showPlayer = false` → the item's
    **`photo`** image (not `image`, the card thumbnail) + description; a video
    item shows **no video** here (SU1).
  - **slider2** cards (grid) open with `showPlayer = true` → video player
    (empty for articles) + description. Same as apoyo-social, where every card
    opens with `true`.
- plp-fend `features/social-support/components/support-item-dialog.tsx`
  implements the `showPlayer = true` variant (007 FR-008); the `photo`
  variant does not exist yet, and `features/social-support/client.ts:101-103`
  explicitly drops `slider*[].photo` ("Angular never renders them" — true for
  apoyo-social, **not** for sustentabilidad).

## 6. Card (`@app/components/social-support-card/*`)

Same card as apoyo-social (plp-fend `shared/components/media-card.tsx`):
image (fallback `/assets/images/video-1.png` when empty), title (2-line
ellipsis), "Fecha de publicación: dd/MM/yyyy", video/article icon overlay.

## 7. Legacy defects and oddities

- **SU1** Carousel items open the dialog without their video, even video items.
- **SU2** `slider2` is shown in API order (apoyo-social sorts by date).
- **SU3** API failure leaves skeletons forever; no error state.
- **SU4** Carousel initialised 1 s after load.
- **SU5** No banner fallback when one of the two images is missing.
- **SU6** "Ver subastas" is a plain `href` (full reload) instead of router navigation.
- **SU7** `post_title` bound as HTML.
- **SU8** Dead code: countdown, `data.ts`, `register` field, `page_title`.
- **SU9** The page is unlinked; only the sitemap and search engines reach it.

## 8. Open questions (owner)

- **UQ1** Keep `/sustentabilidad` as its own page, or redirect it to
  `/apoyo-social` (same content source, unlinked page)?
- **UQ2** Is `/sustentabilidad` still indexed/visited (Search Console)? Decides
  whether it stays in the sitemap.

## 9. Owner decision (2026-11-11) — page retired

- **UQ1 answered**: only Apoyo Social must exist; `/sustentabilidad` only
  redirects to `/apoyo-social` (permanent, 308). Spec 035 now covers just that
  redirect (plus its config test) and keeps the URL out of plp-fend's
  `app/sitemap.ts`.
- **UQ2 moot**: the URL is not listed in the plp-fend sitemap; the permanent
  redirect transfers its indexing to `/apoyo-social`.
- §0–§7 remain as **historical context only — out of scope**. SU1–SU8 are not
  ported, and 007's client does not need the `photo` field.
