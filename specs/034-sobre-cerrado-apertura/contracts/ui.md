# Contract: `/sobre-cerrado` routes and UI

## 1. Routes

| Request | Behaviour |
| --- | --- |
| `/sobre-cerrado` (no `token`, `token=`) | `redirect("/")` (307) |
| `/sobre-cerrado?token=ABC` | 200, page below |
| `/sobre-cerrado/x?token=ABC`, `/sobre-cerrado/x/y?token=ABC` | `redirect("/sobre-cerrado?token=ABC")` (307), all query keys kept |

Metadata (`page.tsx`): `title: "Sobre cerrado | Pasa La Posta"`, `description: "Subasta online en Perú de
carros, camiones, chatarra, maquinaria pesada, etc."`, `robots: { index: false, follow: false }`. Not in
`app/sitemap.ts`. Standalone: no site header, footer, mobile menu or WhatsApp button (`(standalone)` group).

## 2. Components (`features/sealed-envelope/components/`)

| Component | Kind | Props | Role |
| --- | --- | --- | --- |
| `SealedEnvelopeView` | client container | `token`, `socials: ReactNode` | band + `StandaloneHeader` + form or result (owns `useOpenEnvelopes`) |
| `OpenEnvelopesForm` | client | `sending`, `onSubmit(values)`, `ref` to reset reCAPTCHA | heading, intro, fields, reCAPTCHA, button, overlay |
| `OffersResult` | presentational | `lot`, `onBack` | back control, headings, name, base price, carousel, offers list / empty |
| `OfferCard` | presentational | `offer` | avatar, name, code \| alias, amount, date/time |
| `LotCarousel` | client | `images` | Swiper; nothing when empty |

Exported from `features/sealed-envelope/index.ts`: `SealedEnvelopeView`, `SEALED_ENVELOPE_METADATA`.

## 3. Copy (verbatim, `constants.ts`)

| Key | Text |
| --- | --- |
| form title | `ABRIR SUBASTAS A SOBRE CERRADO` |
| intro | `Para iniciar con el proceso, es necesario que ingrese un correo electrónico válido y un pin.` |
| email label | `Correo electrónico` |
| pin label | `Pin` |
| submit / sending | `ABRIR SOBRES` / `Procesando...` |
| recaptcha error | `(*) Campo requerido.` (shared `ERROR_REQUIRED`) |
| back | `Regresar` |
| result heading | `Ofertas recibidas` |
| base price | `Precio base: {currency} {amount}` |
| offers heading | `Resultado de ofertas recibidas` |
| empty offers | `No hay resultados` (DV4) |
| offer date | `Fecha: dd/MM/yyyy`, time line `HH:mm:ss a. m.` / `p. m.` |
| unknown error | `Error al procesar datos` (shared `ERROR_SUBMIT_UNKNOWN`) |
| carousel buttons (a11y) | `Imagen anterior` / `Imagen siguiente` |

## 4. Behaviour

- B1 Button disabled while the form is invalid or `sending`; `aria-busy` while sending.
- B2 While sending: label "Procesando...", white 80 % overlay (radius 5 px) with centred spinner over the card.
- B3 Enter or a second press while sending sends nothing.
- B4 Success: overlay stays 1000 ms, then the result replaces the form; focus moves to the "Ofertas recibidas" heading.
- B5 Failure: toast (validation message or unknown), values kept, reCAPTCHA widget reset, button back to "ABRIR SOBRES".
- B6 "Regresar": empty form, new reCAPTCHA widget.
- B7 Carousel: one image, loop (≥ 2 images), 800 ms slide, 26 px gap; arrows move one image.
- B8 Zero images: no carousel; zero offers: empty message.
- B9 Missing offer fields render empty text, never "undefined"/"NaN".

## 5. Layout classes (parity, map §3–§5)

- Page: `relative min-h-dvh overflow-y-auto`; band `absolute inset-x-0 top-0 h-[383px] bg-primary z-[1]`.
- Header: shared `StandaloneHeader` (75×74 → 110×110 from 1200 px).
- Form card: `relative z-[101] mx-[15px] md:mx-auto md:w-[572px] rounded-lg bg-white shadow-[0_3px_12px_rgba(0,0,0,.05)]`;
  inner `px-6 py-[34px] min-[576px]:px-[50px] min-[1200px]:px-[83px]`; header `pt-[18px]`; title
  `px-[38px] min-[1200px]:px-0 text-[22px] min-[1200px]:text-[31px] font-bold text-center mb-[15px]`;
  intro `text-base leading-5 text-center text-gray mb-2.5`; content `pt-[15px]`; button full width
  `btn-primary-yellow rounded-full` equivalent.
- Result card: `max-w-[572px] mx-auto min-[992px]:m-[15px] rounded-lg bg-white shadow-[0_3px_12px_rgb(0_0_0/5%)]`;
  header `flex justify-center pt-[34px] pb-[15px]`, back `absolute left-6` (label `max-[991px]:sr-only`);
  heading 25 px uppercase; name 22 px uppercase; content `px-6 pt-[7px] pb-6`; offers heading 18 px
  uppercase centred `my-[15px]`; list items `my-2.5`.
- Offer card: white, radius 8 px, `shadow-[0_3px_12px_rgb(0_0_0/20%)]`, `border-l-[5px] border-black`,
  `px-2.5 py-[15px] min-[992px]:px-6`, flex between; avatar 40×40 `/images/avatars/6.png` `alt=""`; amount
  bold 18 px (22 px from 992 px); date/time 12 px below 1200 px.
- Carousel arrows: 32 px `#ffea00` circles, `#200e32` chevron, 48×48 hit area, vertically centred at the edges.
