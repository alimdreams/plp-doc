# Research: "Libro de reclamaciones" page

**Feature**: `011-libro-de-reclamaciones` | **Date**: 2026-09-24

Reuses what 003–010 already decided: server fetch with revalidation + tag,
retry with `updateTag` + `RetryButton`, `PageContainer`, `BannerCta`,
Angular's breakpoints as arbitrary variants, the shared reCAPTCHA wrapper
(`005` R7), the mock backend per env variable (`005` R4, `006` R7), the
replicated `mat-form-field outline` (`shared/components/fields`, `006` R2),
`focusFirstInvalid`, `firstErrorMessage`, `form-rules` and
`serializeJsonLd`. Only what is new or different is recorded here.

**Sources**:
- Angular: `src/app/main/modules/front/complaints-book/**`,
  `app-routing.module.ts`, `@core/services/schema.service.ts`,
  `@core/utils/index.ts` (`AppUtils.showErrors`),
  `main/core/services/api/api.service.ts` (`book.uri()` =
  `${api}/complaint-book/`), `src/assets/images/email-book.svg`.
- Production survey (Playwright, 1440/1024/768/375, every non-GET to
  `api.pasalaposta.com` aborted; network log = 4× `GET /complaint-book/option/`,
  0 POST): `…/62a35024-…/scratchpad/reclamaciones/` (`facts.md`, screenshots,
  computed styles, error lists, select panels, thank-you DOM). Copied and
  re-verified on 2026-09-24 into
  `…/e1b9c912-…/scratchpad/reclamaciones/` (`facts-2026-09-24.md`,
  `options-get.json`, `email-book.prod.svg`; the SVG's SHA-256 equals the
  Angular asset's).
- Payloads and the served-HTML contract: `contracts/complaints-book-api.md`
  and `contracts/complaints-book-pages.md`.

## R1. Routes and names

- **Decision**:

  | Route | File | Export |
  |---|---|---|
  | `/libro-de-reclamaciones` | `app/(public)/libro-de-reclamaciones/page.tsx` | `ComplaintsBookPage` |
  | `/libro-de-reclamaciones/gracias` | `app/(standalone)/libro-de-reclamaciones/gracias/page.tsx` | `ComplaintsBookThanksPage` |

  Feature folder `features/complaints-book/` (Angular module
  `complaints-book`). No dynamic segments, no guard, `proxy.ts` untouched.
- **No `loading.tsx`** (lesson of `007`, as `009`/`010`): the page is static
  (fixed texts + a cached server fetch of the options), prerendered with ISR,
  so there is no loading phase to show; a route Suspense boundary would only
  risk streaming the form behind a fallback.
- **Alternative rejected**: thank-you page inside `(public)` with the chrome
  hidden by CSS. Production renders it standalone; `(standalone)` already
  exists for that (`005`, `006`).

## R2. Promotions to `shared/` (Foundational)

`006` promoted the outlined fields, `Option`, `focusFirstInvalid`,
`firstErrorMessage`, `form-rules` and `Thanks`. This page is the third form,
and it repeats four more pieces. They move without changing the other pages
(FR-019, SC-008):

| Piece | Today | Becomes | Consumers |
|---|---|---|---|
| Textarea height | `OutlinedTextarea` hardcodes `h-[104px]` (3 rows) | `OutlinedTextarea` derives its height from `rows` (`rows × 24 + 32` px, default `rows = 3` → 104px, unchanged) | contact (3), want-to-sell (3), complaints (5 → 152px) |
| reCAPTCHA error line | Same 5-line markup inlined in `contact-form.tsx` and `want-to-sell/contact-step.tsx` (strut + Material's leading space, `#f44336`) | `shared/components/fields/recaptcha-error.tsx` → `RecaptchaError({ message })` | contact, want-to-sell, complaints |
| Standalone header (logo → `/`, "Visítanos", socials slot hidden < 992px) | Inside `shared/components/thanks.tsx` | `shared/components/standalone-header.tsx` → `StandaloneHeader({ socials })`, used by `Thanks` | contact + want-to-sell thanks (via `Thanks`), complaints thanks |
| Document types (DNI 1, Pasaporte 3, Carnet de extranjería 4, Otros 5) | `features/contact/constants.ts` | `shared/lib/document-types.ts` → `DOCUMENT_TYPE_OPTIONS` | contact, complaints (features cannot import each other) |

- `features/want-to-sell` keeps its own backend-driven document types
  ("Otro"); only contact's fixed Angular list moves.
- Each move has its test first (new or moved), then a regression checkpoint
  (`npx vitest run features/contact features/want-to-sell shared`, same
  counts plus the new tests; `rg "@features" shared` empty; `tsc`, lint).
- **Not promoted**: the in-button spinner (only this page uses it), the
  mock-backend helper (one small function per feature, own reserved emails
  and own env variable — decoupling by design, `006` R7), and the section
  layout classes (page-specific).
- **Alternative rejected**: copy the textarea/reCAPTCHA/header markup into
  the feature. It would be the third copy of parity-tuned markup that has to
  evolve together (`006` found two Material details that fixed both forms at
  once).

## R3. "Tipo de reclamo" options from the server

- **Decision**: `fetchComplaintOptions()` in `features/complaints-book/client.ts`
  does `httpClient.get("/complaint-book/option/", { next: { revalidate: 3600, tags: ["complaints-book-options"] } })`
  and returns `SectionState<Option[]>`; it never throws.
- **Mapper**: keeps items that are objects with a finite positive integer
  `id` and a non-empty string `name` (trimmed), in the backend's order; drops
  anything else.
- **States**: `error` if HTTP fails or the body is not an array; `empty` if
  no valid option remains; `success` otherwise.
- **Why server-side**: Angular fetches it from the browser on `ngOnInit`;
  here the browser never calls the API (CORS and constitution IV). The page
  is prerendered with the options already in the HTML.
- **Why not hardcoded** (`[Reclamo=1, Queja=2]`): the ids are backend foreign
  keys; the business can rename or add options from the admin.

## R4. Options unavailable: header stays, form replaced by an error

- **Decision**: `ComplaintsBookSection` always renders the header (title +
  intro). With `success` it renders `ComplaintsBookForm options={…}`; with
  `error` or `empty` it renders `ComplaintsBookError` in the form column:
  `p[role=alert]` "No pudimos cargar el formulario del libro de reclamaciones
  en este momento." + `RetryButton onRetry={retryComplaintOptions}`
  (`updateTag("complaints-book-options")`, then `router.refresh()`).
- **Rationale**: without options the required select can never be satisfied
  (production silently shows an empty select). Unlike `006` R4 (the contact
  form is independent of the CMS), here the form depends on the list; but
  the intro text with `info@pasalaposta.com` stays, so the visitor keeps an
  alternative channel. `empty` gets the same treatment: an empty catalog is
  a backend misconfiguration, and retry is harmless.
- **No hardcoded fallback**: sending a stale id could create a complaint with
  the wrong type; failing visibly is safer.

## R5. Form: React Hook Form + Zod

- **Decision**: `complaintsBookFormSchema` in `features/complaints-book/schemas.ts`
  with messages and patterns from `@shared/lib/form-rules`:

  | Field (form → payload) | Rule | Messages |
  |---|---|---|
  | `code` → `code` | required (trim), max 150 | `(*) Campo requerido.` |
  | `complaintOption` → `complaint_book_option` | positive integer, not `null` | `(*) Campo requerido.` |
  | `name` → `name` | required (trim), max 150 | `(*) Campo requerido.` |
  | `lastName` → `last_name` | required (trim), max 150 | `(*) Campo requerido.` |
  | `documentType` → `document_type` | one of `1, 3, 4, 5`, not `null` | `(*) Campo requerido.` |
  | `documentNumber` → `document_number` | required (trim), `DOCUMENT_NUMBER_PATTERN`, max 20 | `(*) Campo requerido` / `(*) Solo números` |
  | `phone` → `phone` | required (trim), `DIGITS_ONLY`, max 20 | `(*) Campo requerido.` / `(*) Solo números` |
  | `email` → `email` | required (trim), `EMAIL_PATTERN`, max 150 | `(*) Campo requerido` / `(*) No es un correo válido` |
  | `businessNumber` → `business_number` | optional; if non-blank, `DIGITS_ONLY`, max 11 | `(*) Solo números` |
  | `businessName` → `business_name` | optional, max 150 | — |
  | `department` → `department` | required (trim), max 150 | `(*) Campo requerido.` |
  | `province` → `province` | required (trim), max 150 | `(*) Campo requerido.` |
  | `district` → `district` | required (trim), max 150 | `(*) Campo requerido.` |
  | `detail` → `detail` | required (trim), max 2000 | `(*) Campo requerido.` |
  | `recaptcha` → `recaptcha` | non-empty string | `(*) Campo requerido.` |

  The limits are also the inputs' `maxLength`, so no length error is ever
  visible; Zod is the server's barrier.
- **Limits** (Clarification): the backend exposes no lengths (`OPTIONS` has
  no `actions`); 150 matches the other forms' DRF limits, 20 fits any phone
  with country code, 11 is the RUC length, 2000 is a generous comment
  without a counter (production has none). A stricter backend limit comes
  back as a 400 whose first message is shown (R8).
- **Complaint option**: the schema accepts any positive integer (it cannot
  know the catalog); the select only offers the fetched ids and the backend
  validates the foreign key.
- **Visible errors**: `mode: "onTouched"` + `reValidateMode: "onChange"`
  (Material's `ErrorStateMatcher`), `shouldFocusError: false` +
  `focusFirstInvalid` after each attempt (the `006` idiom: a `useEffect` on
  `submitCount`), scrolling to the reCAPTCHA box when it is the only missing
  value.
- **Email**: no lowercase transform (Angular has no `appLowercase` here).
- **Phone / RUC**: `type="tel"` / `type="text"` with `inputMode="numeric"`
  (not Angular's `type="number"`, which accepts `e`, `.`, `-` and spins).
- **Autocomplete**: `given-name`, `family-name`, `tel`, `email`,
  `organization` (business name), `address-level1/2/3`
  (department/province/district) instead of Angular's empty attribute
  (invisible improvement).
- **Ids**: `complaints-book-<field>` (kebab-case).

## R6. Submission: Server Action + mock backend outside production

- **Decision**: `submitComplaint(input)` in `features/complaints-book/actions.ts`
  (`"use server"`):
  1. Validates `input` with `complaintsBookFormSchema`; on failure
     `{ ok: false, kind: "unknown" }` without sending.
  2. Builds the payload with `buildComplaintPayload(values)`
     (contracts API §2).
  3. If `process.env.COMPLAINTS_BOOK_SUBMIT_MODE === "live"`:
     `httpClient.post("/complaint-book/", payload, { cache: "no-store" })`.
     Any other value, or none: `mockSubmitComplaint(payload)`.
  4. Maps the response (R8) to `ComplaintSubmitResult`.
- **Mock backend** (`lib/mock-backend.ts`), deterministic, token not
  verified: `rechazo@pasalaposta.test` → 400
  `{ "email": ["Introduzca una dirección de correo electrónico válida."] }`;
  `error@pasalaposta.test` → 500; anything else → 201 `{}`. Own constants
  (same values as `005`/`006`, not imported: features stay decoupled).
- **Own variable** `COMPLAINTS_BOOK_SUBMIT_MODE` (not a shared one): each form
  goes live independently. Added to the constitution's env table and empty in
  `.env.local`. Must be `live` only in production (PR note, quickstart).
- **No session**: no `Authorization` header (Angular only adds it when a
  session exists; the backend does not require it). A 403 falls into
  `unknown` (no session to invalidate yet; `core/auth` will own that).
- **Alternative rejected**: Route Handler + TanStack Query — a Server Action
  is simpler and exposes no extra endpoint (same as `005`/`006`).

## R7. Payload shape

- **Decision** (contracts API §2): Angular's `form.getRawValue()` keys, all
  trimmed:
  - `complaint_book_option`: number (the option id, as Angular's `mat-select`
    value);
  - `document_type`: string (`"1"`, `"3"`, `"4"`, `"5"`, as Angular's
    template values);
  - `phone`: digit string; `business_number`: digit string or `""`;
    `business_name`: string or `""` (Angular sends `""` for untouched
    optional fields);
  - `recaptcha`: the token.
- **Risk**: Angular sends `phone`/`business_number` as numbers
  (`type="number"`). DRF `CharField` and `IntegerField` both accept digit
  strings, and `""` for `business_number` is exactly what Angular sends when
  untouched, so production already accepts it. If the backend ever rejects
  it, its 400 message is shown (R8) and the fix is local to
  `buildComplaintPayload`.

## R8. Submission error messages

| Response | `ComplaintSubmitResult` | Toast |
|---|---|---|
| 2xx | `{ ok: true }` | — (navigates) |
| 400 with `{ field: [msg] \| msg }` | `{ ok: false, kind: "validation", message }` (`firstErrorMessage`) | `message` |
| 400 unreadable, 401, 403, other status, network | `{ ok: false, kind: "unknown" }` | "Error al procesar datos" |

- Angular calls `AppUtils.showErrors(err.error)`: the first message of the
  first field for objects, `undefined` otherwise (and the first *character*
  for a `{ detail: "…" }` string body). The port keeps the useful part and
  replaces the rest with the shared generic message.
- **In the client**: `toast.error(...)`, `recaptchaRef.current?.reset()`,
  `setValue("recaptcha", "")`, button back to "Enviar solicitud", other
  values intact.

## R9. Pending state and double submission

- **Decision**: `useTransition` + a `submitting` ref (as `006`). While
  pending the button is `disabled`, shows a gray spinning circle (Angular's
  `svg.spinner.gray`, 50×50 viewBox, `r=20`, stroke 3) before the text
  "Procesando...", with `gap-3`; the form has `aria-busy="true"` and an
  `aria-live="polite"` region announces "Procesando...". No overlay (parity:
  Angular has no mask here).
- Button label: "Enviar solicitud"; "Procesando..." while pending; back to
  "Enviar solicitud" after a failure. Angular's post-success
  "ENVIAR SOLICITUD" is never visible (the page navigates away) and is not
  ported.

## R10. Thank-you page

- **Decision**: `ComplaintsBookThanks` (Server Component, fixed texts) in
  `features/complaints-book/components/complaints-book-thanks.tsx`, rendered
  by `ComplaintsBookThanksPage` with `socials={<SocialNetworks />}`. It is a
  slot because a feature cannot import another feature (`features/layout`);
  the `app/` page composes them, as `006` does with `Thanks`.
- **Layout** (measured, `facts` §Gracias):
  - lime band: absolute, full width, 383px, `bg-accent` (`#e1fe2f`), behind
    everything; rest white;
  - `StandaloneHeader` (R2) on top (`z-[1]`);
  - content: `px-[15px] pt-[30px] pb-[150px]`, flex center, `flex-1`;
  - card: white, `max-w-[650px] w-full rounded-lg`, `px-2.5 py-[45px]`
    (`min-[1200px]:px-[25px] py-[60px]`), `shadow-[0_3px_12px_rgba(0,0,0,0.12)]`,
    centered text;
  - illustration `next/image` `/images/complaints-book/email-book.svg`,
    `alt=""`, `w-20` (`min-[1200px]:w-[120px]`), `mx-auto mb-5`;
  - `h1` "MUCHAS GRACIAS POR ESCRIBIRNOS": 25px (`min-[1200px]:` 35px),
    bold, `leading-[normal]`, `rgb(35,37,46)`, `mb-[15px]`;
  - `p`: 16px/26px, `rgb(35,37,46)` at opacity .8, `mb-[30px]`;
  - link "Regresar a inicio" → `/`: `bg-[#212121]` white, 14px/21px 500,
    `px-[15px] py-[11px]`, `rounded-full` (143×45).
  - Reference boxes: 1440 card 650×474 at (395,217); 1024/768 650×353;
    375 345×408 at x=15.
- **Scrolling**: Angular fixes the host at `100vh` with `overflow: hidden` and
  scrolls an inner section. The port uses normal document scrolling
  (`min-h-dvh flex flex-col`): identical at rest, no nested scroll container.
- **Asset**: `public/images/complaints-book/email-book.svg` (3,472 bytes,
  same SHA-256 as Angular's asset).
- **No guard** (parity): opened directly it renders the same.
- **Navigation**: `router.push("/libro-de-reclamaciones/gracias")` after
  `{ ok: true }` (constant `COMPLAINTS_BOOK_THANKS_PATH`); the form is not
  reset (the page is left).

## R11. Deliberate differences from Angular

| Angular | Next | Reason |
|---|---|---|
| Canonical → home, global OG | Own canonical and OG | production bug (R12) |
| JSON-LD URL `/libro-reclamaciones` | `/libro-de-reclamaciones` | production bug |
| Options fetched by the browser; empty select forever on failure | Server fetch; error + retry replacing the form | constitution IV, R4 |
| Error alert = first field message or `undefined` | first message or "Error al procesar datos" | R8 |
| reCAPTCHA value cleared but box left ticked after an error | widget reset | the next attempt would fail silently |
| Phone/RUC `type=number` (accepts `e`, `.`, `-`; sent as numbers) | digits only, sent as strings | R5, R7 |
| No length limits | 150/20/20/11/2000 | server barrier; invisible in normal use |
| Whitespace-only is valid | counts as empty | same as `005`/`006` |
| `autocomplete=""` | per-field `autoComplete` | accessibility, no visual change |
| Snackbar alert | site toast (`sonner`) | constitution I |
| Intro as one `p` with `<br/><br/>` | two `p` with a one-line gap | semantics, same rendering |
| Thank-you host `100vh` + inner scroll | document scroll | R10 |

Kept on purpose: the lax document-number pattern, the messages with and
without the final dot, "Otros", "Código de usuario" required without
explanation, the mailbox as plain text, the thank-you page without guard.

## R12. SEO

- **`/libro-de-reclamaciones`** (`export const metadata`): title
  "Libro de reclamaciones | Pasa La Posta"; description "Subasta online en
  Perú de carros, camiones, chatarra, maquinaria pesada, etc.";
  `alternates.canonical` `${SITE_URL}/libro-de-reclamaciones`; `openGraph`
  `{ title, description, url, siteName: "Pasa la Posta", locale: "es_PE", type: "website" }`
  (the `009`/`010` convention).
- **JSON-LD**: `buildComplaintsBookJsonLd()` →
  `{ "@context": "https://schema.org", "@type": "ContactPage", "name": "Libro de Reclamaciones", "url": "${SITE_URL}/libro-de-reclamaciones" }`
  (Angular's object with the URL fixed), serialized with `serializeJsonLd`,
  one `script` rendered in every state.
- **Sitemap**: `/libro-de-reclamaciones`, `yearly`, `0.3` (legal channel that
  barely changes, like `009`/`010`).
- **`/libro-de-reclamaciones/gracias`**: title "Libro de reclamaciones | Pasa
  La Posta", `robots: { index: false, follow: false }`, not in the sitemap.

## R13. Layout and styles (measured in production)

- **Section** (`.section-book` = `%section__wrapper`, inside `PageContainer`:
  side padding 16 → 24 from 768 → 48 from 1200, max 1440).
- **Wrapper**: `pt-8 pb-6`; `min-[992px]:` `mx-auto max-w-[1116px] flex
  gap-10 pt-20 pb-14`; `min-[1200px]:gap-[100px]`; `min-[1400px]:gap-[138px]`.
- **Header (`aside`)**: `pb-6`; `min-[992px]:flex-1 pb-0`.
  - `h1`: 28px/35.84px, 500, `tracking-[-0.25px]`, `rgb(35,37,46)`;
    `min-[992px]:` 32px/40px.
  - intro: `pt-2` (`min-[992px]:pt-4`), 14px/19.88px, `text-text-secondary`
    (`rgb(84,92,117)`), `text-justify`; second paragraph `mt-[1lh]`.
- **Content column**: `min-[992px]:w-[59%]`, `min-[1200px]:w-[49%]`
  (546.8px at 1440, 575.8px at 1024).
- **Rows**:
  - "divided": stacked below 992; `min-[992px]:grid grid-cols-2 gap-x-6 pb-1`;
  - "three": stacked below 992; `min-[992px]:flex gap-6 pb-1`, each field
    `min-[992px]:w-[30.5%]`;
  - "single" (comment): `min-[992px]:pb-1`.
- **Fields**: shared outlined fields (78px row = 56 + 22 subscript); comment
  `rows={5}` → 152px control + 22 = 174px (178 with `pb-1` from 992).
- **reCAPTCHA** block 78px (98 with the error line) via `RecaptchaError`.
- **Note**: 12px/15.96px, `rgb(136,144,168)`, `py-6`
  (`min-[992px]:pt-5 pb-4`); two lines separated by `<br>`.
- **Button**: `h-[45px] rounded-full bg-primary` (`rgb(37,86,240)`) white
  14px/21px 500, `px-[15px]`, `gap-3`; `w-full` below 768, `min-[768px]:w-auto`
  (136×45); disabled look = the site's `disabled` token.
- **Select panel**: the shared `OutlinedSelect` panel (white, `0 0 4px 4px`,
  elevation 8, 48px options) already matches.
- **Section heights** (reference): 1440 1015; 1024 1015; 768 1632; 375 1795.
- **Banner**: `BannerCta variant="community"` after the section.
- The parity task measures 1440, 1024, 768 and 375 and adjusts to ≤4px.

## R14. Parity harness and data safety

- Adapt `…/62a35024-…/scratchpad/contacto/ct-parity.mjs` into
  `…/e1b9c912-…/scratchpad/reclamaciones/lr-parity.mjs` (same measuring
  approach: rects relative to the `h1`, glyph-to-glyph text boxes, computed
  styles, side-by-side screenshots).
- **Safety**: on both sides, before any interaction,
  `page.route("**/complaint-book/**", r => r.request().method() === "GET" ? r.continue() : r.abort())`
  and a request log that must end with 0 POSTs. "Enviar solicitud" is only
  clicked with an invalid form (empty, or pattern errors).
- States: initial, focus + floating label, typing, empty submit → errors,
  pattern errors, both selects open, option selected, reCAPTCHA error,
  pending button (local only), thank-you page.
- Local build on port 3100 (`npx next start -p 3100`); port 3000 is the
  user's dev server and is never touched. Only the 3100 process is killed at
  the end. If Playwright rewrites `test-results/`, restore it with
  `git checkout -- test-results`.
