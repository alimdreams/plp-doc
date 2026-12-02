# Research: "Registrarse" page

**Feature**: `013-registrarse` | **Date**: 2026-09-24

Reuses what 003–011 already decided: server fetch with revalidation + tag,
retry with `updateTag` + `RetryButton`, `PageContainer`, `BannerCta`,
Angular's breakpoints as arbitrary variants, the shared reCAPTCHA wrapper
(`005` R7), the mock backend per env variable (`005` R4, `006` R7, `011` R6),
the replicated `mat-form-field outline` (`shared/components/fields`),
`focusFirstInvalid`, `firstErrorMessage`, `form-rules`, `RecaptchaError`,
`StandaloneHeader`, `serializeJsonLd`, `react-imask` (constitution decision
log #3). Only what is new or different is recorded here.

**Sources**:
- Angular: `src/app/main/modules/front/register/**`, `app-routing.module.ts`,
  `@core/components/thank-email/**`, `@core/utils/{date.validator,confirm-password,index}.ts`,
  the `appLowercase` directive, `@core/scss/base/_general.scss` (checkbox),
  `main/core/services/api/api.service.ts` (`register.uri()` =
  `${api}/register-page/1/`, `occupations.uri()` = `${api}/occupations/`,
  `user.uri()` = `${api}/users/`), `src/assets/images/email.svg`.
- Production survey (Playwright, 1440/1024/768/375, every non-GET to
  `api.pasalaposta.com` aborted; network log = `GET /register-page/1/`,
  `GET /occupations/`, 0 POST) in the session scratchpad
  (`reg/prod/facts.json`, `measure.mjs` output, screenshots).
- `GET https://api.pasalaposta.com/api/register-page/1/` and
  `/api/occupations/` read on 2026-09-24 (contracts/register-api.md).

## R1. Routes, names and what is not migrated

| Route | File | Export |
|---|---|---|
| `/registrarse` | `app/(public)/registrarse/page.tsx` | `RegisterPage` |
| `/registrarse/gracias/[type]` | `app/(standalone)/registrarse/gracias/[type]/page.tsx` | `RegisterThanksPage` |
| `/registrarse/paso/:step` | `next.config.ts` `redirects()` → `/registrarse`, `permanent: false` | — |

- Feature folder `features/register/` (Angular module `register`).
- **Dead code not migrated**: `component/form/account` and
  `component/form/personal-information` are declared in the module but no
  template uses them (the register template is a single form);
  `RegisterGuard` is exported but no route references it (the only step
  route is a `redirectTo`). Constitution V mentions `RegisterGuard` for
  wizard steps; since the steps no longer exist there is nothing to guard.
  `proxy.ts` stays untouched.
- **`paso/:step`**: a config redirect, not a page: it runs before the
  filesystem, needs no component and is testable by importing the config.
  307 because Angular's redirect is not permanent SEO-wise. Only one segment
  matches (`/registrarse/paso` and deeper paths 404, where Angular sent them
  to the home via its wildcard — negligible).
- **Route `n`**: absent from Angular's routing; production's `/n` is the
  wildcard → home. Nothing to do.
- **No `loading.tsx`** (lesson of `007`/`011`): static page with cached
  server fetches, prerendered with ISR.
- **No logged-in guard**: none in Angular; no session in Next yet.

## R2. Promotions to `shared/` (Foundational)

| Piece | Today | Becomes | Consumers |
|---|---|---|---|
| Checkbox box (24px, 8px radius, 2px `#d6d8e1`, blue + white tick when checked) | Inline in `want-to-sell/components/fields/asset-checkbox-list.tsx` | `shared/components/fields/checkbox-box.tsx` → `CheckboxBox(inputProps)` | want-to-sell interests, register business + terms |
| Invalid without message | Not possible: `error` drives both `aria-invalid` and the text | `invalid?: boolean` on `OutlinedField`/`OutlinedInput`/`OutlinedSelect` (defaults to `Boolean(error)`) | register (8 fields) |
| Prefix / suffix inside an outlined input | — | `prefix?`/`suffix?` on `OutlinedInput`: `pl-11` control, label resting at 47px (`left-[43px]`) until it floats back to 15px; the suffix hides while invalid (the red icon takes its place, as Material in production) | register passwords |
| Dark logo in the standalone header | `StandaloneHeader` always draws `plp-primary-logo.svg` | `logo?: "primary" \| "secondary"` (default primary) | complaints/contact/want-to-sell thanks (primary), register thanks (secondary) |

- **Not promoted**: the thank-you card. `011`'s `ComplaintsBookThanks` and
  this one share the frame but differ in logo, illustration, button color,
  description (plain vs CMS HTML) and text styles; a shared component would
  be all props. Kept per feature, both on `StandaloneHeader`.
- Each move: test first, then a regression checkpoint (`vitest` on
  want-to-sell, contact, complaints-book, shared; `tsc`; lint; E2E of
  `quiero-vender` and `libro-de-reclamaciones`).

## R3. Server data

- `fetchRegisterContent()` → `GET /register-page/1/`, `SectionState<RegisterContent>`:
  title/subtitle trimmed or `null`; `documentTypes` mapped like `011` R3
  (positive integer id, non-blank name, backend order); thanks copies with
  `sanitizeRichText`. `error` on HTTP failure, non-object body or no document
  types.
- `fetchOccupations()` → `GET /occupations/`, `SectionState<Option[]>`:
  same mapper; `error`/`empty` as `011`.
- Both `revalidate: 3600`, tags `register-content` / `register-occupations`;
  `retryRegisterContent()` expires both.
- The page renders the form only when both are `success`; otherwise
  `RegisterError` (alert "No pudimos cargar el formulario de registro en
  este momento." + Reintentar). The h1 falls back to production's current
  text when the CMS title is missing.

## R4. "Otro" occupation

Angular compares the selected occupation's label, trimmed, lowercased and
without accents, with `otro`/`otros`. Ported as `isOtherOccupation(name)`;
the form derives `otherOccupationIds` from the fetched list. The server
action re-fetches the (cached) occupations to rebuild the schema, so a
tampered `occupationOther` omission is rejected.

## R5. Form: React Hook Form + Zod

`createRegisterSchema(otherOccupationIds)` in `schemas.ts`; `mode:
"onTouched"`, `reValidateMode: "onChange"`, `shouldFocusError: false`, and
`focusFirstInvalid` after each attempt (as `011`). Invalid-only fields carry a marker message (`MESSAGES.invalidOnly`, never rendered): the field gets `invalid` and no text.

## R6. Rules and messages (production, verified)

| Field → payload | Rule | Message |
|---|---|---|
| `firstName` → `first_name` | required (trim), max 150 | — (red only) |
| `lastName` → `last_name` | required, max 150 | — |
| `documentType` → `document_type` (number) | positive integer | — |
| `documentNumber` → `document_number` | required, `DOCUMENT_NUMBER_PATTERN`, max 20 | — |
| `email` → `email` (lowercase) | required, `EMAIL_PATTERN`, max 150 | — |
| `birthDate` → `birth_date` (`YYYY-MM-DD`) | required; strict `DD/MM/YYYY`; age ≥ 18 | `(*) Campo requerido.` / `(*) Formato no válido (DD/MM/YYYY).` / `(*) Debes ser mayor de 18 años.` |
| `cellPhone` → `cell_phone` | required; `^\d{9}$` | `(*) Campo requerido.` / `(*) Ingresa un teléfono válido de 9 dígitos.` |
| `occupation` → `occupation` (number) | positive integer | `(*) Campo requerido.` |
| `occupationOther` → `occupation_other` (only if "Otro") | required if "Otro", max 150 | `(*) Campo requerido.` |
| `userAlias` → `user_alias` (lowercase) | required; `^[A-Za-z0-9ñÑáéíóúÁÉÍÓÚ ]+$`; max 150 | — |
| `password` → `password` | required; min 6; max 32 | `(*) Campo requerido.` / `La contraseña debe tener al menos 6 caracteres` |
| `confirmPassword` (not sent) | required; equal to password and ≥ 6 | `(*) Confirmar contraseña.` / `Las contraseñas no coinciden.` |
| `isBusiness` → `person_type` 1/2 | boolean | — |
| `businessName` → `business_name` (only company) | required if company, max 150 | — |
| `businessNumber` → `business_number` (only company) | required if company; `^\d{11}$` | `(*) Campo requerido.` / `(*) El RUC debe tener 11 dígitos numéricos.` |
| `businessAddress` → `business_address` (only company) | required if company, max 150 | — |
| `terms` → `terms_conditions: true` | must be `true` | `(*) Debes aceptar los términos y condiciones.` |
| `recaptcha` → `recaptcha` | non-empty | `(*) Debes completar el captcha.` |

> **Changed 2026-11-25** (owner): the document number follows the selected document type (matched by name, not id): DNI `^\d{8}$` (digits only, max 8); carnet de extranjería `^\d{9,12}$` (digits only, max 12); pasaporte `^[A-Z0-9]{6,12}$` (uppercase, max 12); otro `^[A-Za-z0-9-]{4,20}$` (max 20). Empty → `(*) Campo requerido.`; no type selected → required and max 20 only. Messages in `MESSAGES` (`features/register/constants.ts`). The server action uses the CMS types and falls back to required + max 20 if the CMS read fails.

- Age: full years between the birth date and today (moment's `diff(...,
  'years')`), computed by a pure `ageInYears(birth, today)`.
- Payload key order = Angular's `getRawValue()` order, then `person_type`.

## R7. Mock backend and submit

`REGISTER_SUBMIT_MODE === "live"` → `httpClient.post("/users/", payload, {
cache: "no-store" })`; anything else → `mockRegisterUser` (reserved emails as
`011`). 2xx → `{ ok: true, personType }`; 400 with a readable body →
`validation` + first message (`firstErrorMessage`); else `unknown`.

## R8. Layout (measured)

- Section: `PageContainer` + `pt-8 pb-14`; wrapper `max-w-[760px] mx-auto`.
- Header centered, `mb-6`; h1 45px/52px 500 `text-foreground`; subtitle
  `mt-2` 14px/21px `text-text-secondary`.
- Form `pt-6`; grid 1 column, 2 columns from 768px, `gap-4`; fields 78px
  (56 + 22 subscript), selects 79px.
- Business check `my-4`, box `pl-1.5`, text `ml-2.5` 14px/20.3px; terms
  `mt-3 mb-5`, text starts 34px from the box's left; the reCAPTCHA block
  `mt-2 mb-4` (block margins collapse as in production); terms error 12px
  `-mt-2 mb-2`; actions `mt-6` centered; button 45px, `px-[15px]`, pill,
  `bg-primary`, 14px/21px 500.
- Password: lock at 16px from the left, input text at 44px, eye 20px at
  right 16px/top 18px; counter `n/32` right-aligned 12px `text-terciary`.
- Birth date: placeholder `DD/MM/YYYY` visible only while focused (Material
  hides it with the label resting).

## R9. Thank-you page

Standalone (as `011`): lime band 383px, `StandaloneHeader logo="secondary"`,
white card max 650px, radius 8, shadow `0 3px 12px rgba(0,0,0,.12)`, padding
45/10 → 60/25 from 1200px; `email.svg` (80px → 120px wide, copied from
Angular, SHA-256 `94961806…d6`); h1 25px → 35px bold `text-foreground`,
`mb-[15px]`; description `mb-5`, `p` 14px → 16px (1200px), `text-text-secondary`;
button "Regresar a inicio" `bg-primary` pill 45px. CMS failure → the card
shows the retry error. Metadata: title "Registrarse | Pasa La Posta",
noindex.
