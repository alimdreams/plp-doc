# Source map — legacy Angular "abrir sobres" page (`/sobre-cerrado?token=`)

Feeds spec `specs/034-sobre-cerrado-apertura`. Cite it as "map §n". Legacy
defects and oddities are numbered **SE1–SE10** (§8). Open questions are
**SQ1–SQ4** (§9).

> Legacy repo: `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend`,
> branch `feature/live`, HEAD `9cffef03` (2026-10-12), clean. Paths below are
> relative to `src/`. The module folder `app/main/modules/closed-envelope/` is
> abbreviated **`ce/`**. Path aliases: `@app/*` = `src/app/main/core/*`,
> `@core/*` = `src/@core/*`.
> Module history: created 2024-11-03 (`5711a489`…`0dc2d311`), last change
> `ac9a2706` (2024-12-02, "Update meta tags").
> plp-fend reference: `main` `1bfc2c4`; CodeGraph index used for plp-fend claims.
> No production probe: no token/PIN was available, so the `POST
> /sealed/{token}/open/` answer was never observed. Its shape below is
> inferred from the template only. Written 2026-11-11.

---

## 0. TL;DR

- A standalone page (no site header, footer or mobile menu) where someone
  holding a **token link** opens the sealed offers of one sealed-envelope lot.
- Without `?token=` the page navigates to `/` (§2).
- Form "ABRIR SUBASTAS A SOBRE CERRADO": "Correo electrónico", "Pin",
  reCAPTCHA v2, button "ABRIR SOBRES" ("Procesando..." while sending).
- `POST {API}/sealed/{token}/open/` body `{ email, pin, recaptcha }`.
- Success (after an extra 1 s delay) replaces the form with "Ofertas
  recibidas": lot name, "Precio base: {currency} {base_price}", an image
  carousel, "Resultado de ofertas recibidas" and one card per offer
  (avatar, full name, "code | alias", "{currency} {amount}", "Fecha:
  dd/MM/yyyy" and time). "Regresar" goes back to an empty-state form.
- Failure: 400 → first backend field message in a snackbar; other →
  "Error al procesar datos"; the reCAPTCHA is cleared.
- Nothing in the Angular app links to this page; it is in the production
  sitemap (`src/sitemap.xml`, `scripts/generate-sitemap.js:90`). The token link
  is presumably sent by the backend (SQ1).
- plp-fend: nothing exists (rg `sobre-cerrado`, `/open/`, "ABRIR SOBRES",
  "Ofertas recibidas": no hits). Explicitly out of scope of 016
  (`specs/016-subastas-cerradas/spec.md:478-480`) and listed as not ported in
  `specs/_source-maps/ui-parity.md:68`.

---

## 1. Route and module

| File | Lines | Content |
|---|---|---|
| `app/app-routing.module.ts` | 213-222 | `path: 'sobre-cerrado'`, `data.title: 'Sobre cerrado \| Pasa La Posta'`, `data.description: 'Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.'`, lazy `closed-envelope/index.module` |
| `ce/index.module.ts` | 21-32 | child routes: `''` → `ClosedEnvelopeComponent` with `resolve: {}` (no data); `'**'` → `redirectTo: ''` (so `/sobre-cerrado/anything` → `/sobre-cerrado`) |
| `ce/index.module.ts` | 34-51 | declares `ClosedEnvelopeComponent`, `FormClosedEnvelopeComponent`, `UserItemClosedEnvelopeComponent`; imports `SharedModule`, `MatDialogModule`, `MatFormFieldModule`, `MatIconModule`, `MatInputModule`, `MatSnackBarModule`, `RecaptchaModule`, `RecaptchaFormsModule`, `SocialNetworksModule` |
| `ce/index.module.ts` | 52-63 | `RECAPTCHA_SETTINGS.siteKey: '6Lcb1YAaAAAAADS6FcR_ch2qa-QnggBTa8-3KGZE'` (production key, same as plp-fend `shared/components/recaptcha.tsx:7`); `RECAPTCHA_LANGUAGE: 'es'` |

- No guard. Session not required; the HTTP interceptor
  (`@app/interceptors/http.token.interceptor.ts:20-40`) still adds
  `Authorization: Bearer <token>` when a session exists, and a 403 logs the
  user out (`common.service.ts:76`) — same as every Angular call.
- Page `<title>`/description come from `MetaService` (`app.component.ts:95-127`).
- `app.component.html` is only `<router-outlet>`: the page has no shell; it
  renders its own header (§3).

## 2. Page component (`ce/index.component.ts`)

| Line | Behaviour |
|---|---|
| 15 | `config = closedEnvelopSwiperConfig` (§6) |
| 16 | `@ViewChild('swiperSlider') sliderRef` |
| 18-20 | `isDesktop`, `item: any` (the open result), `token: string` |
| 28-32 | `BreakpointObserver('(min-width: 1200px)')` → `isDesktop` (**never used** in the template, SE8) |
| 35-44 | `ngOnInit`: subscribes to `queryParams`; `token` present → `this.token = token`; absent/empty → `router.navigate(['/'])` |
| 46-48 | `back()`: `item = null` → the form is shown again (a **new** form instance: email, pin and reCAPTCHA are empty, SE6) |
| 50-54 | `onChangeEvents($event)`: `item = $event` (the raw response), then `initSwiper()` |
| 56-65 | `initSwiper()`: after **1000 ms** assigns the config to `<swiper-container>`, `initialize()`, `swiper.update()` (images appear unstyled/stacked for ~1 s, SE7) |

## 3. Page template (`ce/index.component.html`) and styles (`ce/index.component.scss`)

- `section.section-envelope` (`:1`) with an unused `<div class="bg">` (`:2`).
  `:host` is `display:flex; width:100%; height:100%; overflow:hidden`;
  the section scrolls (`overflow-y:auto`) (`scss:3-13`).
- Yellow band: `.section-envelope:before` — absolute, full width, **383 px**
  high, `background: var(--primary)`, `z-index:1` (`scss:15-24`). The cards
  overlap it (`z-index:101`).
- Header (`html:3-11`, `scss:26-63`): flex, space-between, `z-index:1`,
  padding `15px` (≥1200: `15px 70px 0`). Left: logo `custom:plp-primary-logo`
  linking `/`, **75×74** (≥1200: **110×110**). Right: text "Visítanos" +
  `<app-social-networks>` (Facebook, YouTube, LinkedIn, Instagram, TikTok;
  `layout/components/social-networks/index.component.html:3-92`), color
  `var(--txt-secondary)`, gap 16 px, icons filled `--txt-secondary`.
  plp-fend already has this exact header: `shared/components/standalone-header.tsx`
  (+ `features/layout` `SocialNetworks`).
- Content (`html:12-141`):
  - `*ngIf="!item"` → `<app-form-close-envelope [token]>` (§4); margin
    `0 15px` (≥768: `0 auto`) (`scss:66-71`).
  - `*ngIf="item"` → result card `.list-close-envelope` (§5).

## 4. Form (`ce/components/form-closed-envelope/*`)

### 4.1 Template (`index.component.html`)

| Line | Element / copy |
|---|---|
| 2-12 | `.closed-envelope__mask` while `loading`: white 80 % overlay over the card with the global SVG `.spinner` |
| 16 | `<h2>ABRIR SUBASTAS A SOBRE CERRADO</h2>` |
| 19-22 | `<p>Para iniciar con el proceso, es necesario que ingrese un correo electrónico válido y un pin.</p>` |
| 26-30 | `<form novalidate autocomplete="off" (ngSubmit)="onSubmit()">` |
| 31-34 | outlined field, label **"Correo electrónico"**, `formControlName="email"`; **no `mat-error`** (red outline only) |
| 36-39 | outlined field, label **"Pin"**, `type="text"`, `formControlName="pin"`; no `mat-error`; no mask, no length limit |
| 40-50 | `<re-captcha formControlName="recaptcha">` + `mat-error` **"(\*) Campo requerido."** when invalid and dirty/touched |
| 52-59 | submit button `.btn-primary-yellow.rounded-full`, full width, **disabled while the form is invalid or loading**; text `buttonText` |

### 4.2 Logic (`index.component.ts`)

| Line | Behaviour |
|---|---|
| 28 | `buttonText = 'ABRIR SOBRES'` |
| 31-32 | `@Output() userItemsEvent`, `@Input() token` |
| 44-52 | Form: `email` required + regex (`:45-46`, the same RFC-like pattern used by other Angular forms); `pin` required; `recaptcha` required |
| 54-80 | `onSubmit`: only when valid and not loading → `loading = true`, `buttonText = 'Procesando...'`, `authService.open(form.getRawValue(), token)` |
| 62-66 | success: `loading=false`, text back to "ABRIR SOBRES", emit the response |
| 67-77 | error: `status === 400` → `alertService.show(AppUtils.showErrors(err.error))`; otherwise `alertService.show('Error al procesar datos')`; then `loading=false`, text reset, `recaptcha` set to `null` (the widget itself is **not** reset, SE4) |

- Values are sent **as typed** (no trim, no lowercase) (SE5).
- `AppUtils.showErrors` (`@core/utils/index.ts:37-44`): returns
  `errors[firstKey][0]`. For `{"field": ["msg"]}` → `"msg"`; for
  `{"detail": "msg"}` → `"m"` (first character, SE2); for a non-object → `undefined`.
- `AlertService.show(message, title='Error')` (`@app/services/alert.service.ts:9-15`):
  MatSnackBar with action button "Error", **100 s** duration, top. plp-fend
  replaces it with `sonner` toasts (constitution decision #2, as 013/005).

### 4.3 Styles (`index.component.scss`)

- Card: white, radius 8 px, shadow `0 3px 12px rgba(0,0,0,.05)`, margin 15 px,
  width **572 px** from 768 px (`:2-12`), `z-index:101`.
- Inner padding `34px 24px` (≥576: `34px 50px`; ≥1200: `34px 83px`) (`:31-38`).
- Mask: radius 5 px, `rgba(255,255,255,.8)`, centred spinner (`:40-50`).
- Header padding-top 18 px; title padding `0 38px` (≥1200: 0), bold,
  `--black-two`, **22 px** (≥1200: **31 px**), centred, margin-bottom 15 px;
  info 16 px / 20 px, centred, `--gray`, margin-bottom 10 px (`:52-81`).
- Content padding-top 15 px; button 100 % wide, centred text (`:82-88`).
- `.btn-primary-yellow` (`@core/scss/components/_button.scss:131-144`):
  `.btn` + `body-large-m`, background `--bg-primary`, disabled `--bg-disable`.

## 5. Result view ("Ofertas recibidas")

### 5.1 Template (`ce/index.component.html:19-140`)

| Line | Element / copy |
|---|---|
| 22-44 | back control (`role="button"`, `(click)="back()"`): 24 px circle-arrow SVG + `<span>Regresar</span>` (span hidden below 992 px) |
| 45 | `<h3>Ofertas recibidas</h3>` (uppercase, 25 px) |
| 50 | `<h1>{{ item.name }}</h1>` (uppercase, 22 px) |
| 51-53 | `Precio base: {{ item.currency }} {{ item.base_price \| number }}` |
| 55-61 | `<swiper-container>` one slide per `item.media.images[]`, `<img [src]="banner.image">` (no alt) |
| 62-127 | prev/next buttons: 32 px yellow (`#ffea00`) circles with a dark (`#200e32`) chevron, 48×48 hit area, vertically centred at the left/right edge |
| 129-131 | `<h3>Resultado de ofertas recibidas</h3>` (uppercase, 18 px, centred, margin 15 px 0) |
| 132-137 | `<ul>` one `<li>` (margin 10 px 0) per `item.envelopes[]` → `<app-user-item-close-envelope>` |

No empty state: with `envelopes: []` only the heading shows (SE9).

### 5.2 Offer card (`ce/components/user-item/*`)

- Template (`index.component.html:1-26`): avatar `/assets/images/avatars/6.png`
  (40×40, alt ""); `item.user_full_name` (gray, medium, margin-bottom 5 px);
  `{{ item.user_code }} | {{ item.user_alias }}`; right column
  `{{ item.currency }} {{ item.amount | number }}` (bold 18 px, ≥992: 22 px);
  `Fecha: {{ item.created_at | date: 'dd/MM/yyyy' }}` and
  `<span>{{ item.created_at | date: 'HH:mm:ss a' }}</span>` stacked
  (12 px below 1200 px).
- Styles (`index.component.scss`): white card, radius 8 px, shadow
  `0 3px 12px rgb(0 0 0 / 20%)`, 5 px black left bar, padding `15px 10px`
  (≥992: `15px 24px`), flex space-between.
- `number` pipe with locale es-PE (`app.module.ts:52-54`): thousands `,`,
  decimal `.`, up to 3 decimals. `date` pipe uses the browser's time zone;
  `HH:mm:ss a` mixes 24 h with the day period (e.g. `15:04:05 p. m.`, SE3).

### 5.3 Result wrapper styles (`ce/index.component.scss:73-177`)

- Wrapper: max-width 572 px, centred, white, radius 8 px, shadow
  `0 3px 12px rgb(0 0 0 / 5%)`; margin 15 px from 992 px.
- Header: flex centred, padding `34px 0 15px`; back control absolute at
  left 24 px.
- Content padding `7px 24px 24px`.
- `.gallery-envelope` (global, `@core/scss/base/_components.scss:1334-1340`):
  relative, `img { width: 100% }`.

## 6. Carousel config (`@core/config/config-swiper.ts:229-242`)

`closedEnvelopSwiperConfig`: `a11y.enabled`, `speed: 800`, `effect: 'slide'`,
`loop: true`, `spaceBetween: 26`, `slidesPerView: 1`, navigation
`.x-swiper-button-next` / `.x-swiper-button-prev`. No pagination, no autoplay.

## 7. Backend

| Call | Where | Details |
|---|---|---|
| `POST {API}/sealed/{token}/open/` | `@app/services/api/api.service.ts:86-88` (`envelopen.params(uid)`), `@app/services/auth.service.ts:43-57` | body `{ email, pin, recaptcha }` (`form.getRawValue()`); success resolved after `delay(1000)` (errors are not delayed); `{token}` is the raw query value |

Inferred response (never observed, SQ2):

```
{
  name, currency, base_price,
  media: { images: [ { image } ] },
  envelopes: [ { user_full_name, user_code, user_alias, currency, amount, created_at } ]
}
```

Error shape: 400 with a DRF-style field map (assumed from `showErrors`);
anything else → generic message.

## 8. Legacy defects and oddities

- **SE1** No link anywhere in the app; reachable only by an external token link
  and the sitemap (which lists the bare URL, which redirects to `/`).
- **SE2** `showErrors` returns the first **character** when the 400 body's
  first value is a string (e.g. `detail`).
- **SE3** Time shown as `HH:mm:ss a` (24 h plus "a. m./p. m.").
- **SE4** After an error the reCAPTCHA control is set to `null` but the widget
  is not reset: it still looks solved while the button stays disabled until it
  expires or is solved again.
- **SE5** Email and PIN are sent untrimmed.
- **SE6** "Regresar" shows an empty form; the user must type everything and
  solve the reCAPTCHA again.
- **SE7** The carousel is initialised 1 s after the result renders.
- **SE8** `isDesktop` and the `.bg` element are unused.
- **SE9** No empty state for zero offers; no handling when `media.images` is
  missing (template error, blank carousel).
- **SE10** Error snackbar stays 100 s with an "Error" action.

## 9. Open questions (owner)

- **SQ1** Does the backend still send `/sobre-cerrado?token=…` links (to whom:
  seller/company?) and still issue PINs? If retired, the page is not needed.
- **SQ2** A QA token + PIN to capture the real success and error answers.
- **SQ3** Which token/PIN/email errors exist (expired token, wrong PIN, already
  opened, auction not closed yet) and their messages.
- **SQ4** Should the sitemap keep listing `/sobre-cerrado` (it only redirects
  home without a token)?
