# Data Model: "Registrarse" page

All types live in `features/register/types.ts` / `schemas.ts` unless noted.

## RegisterContent (from `GET /register-page/1/`)

| Field | Type | Source | Notes |
|---|---|---|---|
| `title` | `string \| null` | `register_title` | trimmed; h1 falls back to `REGISTER_FALLBACK_TITLE` |
| `subtitle` | `string \| null` | `register_sub_title` | trimmed |
| `documentTypes` | `Option[]` | `document_types` | positive integer id + non-blank name, backend order; empty → `error` |
| `thanks.natural` | `ThanksCopy` | `thanks1_title`, `thanks1_description` | description sanitized (`sanitizeRichText`) |
| `thanks.legal` | `ThanksCopy` | `thanks2_title`, `thanks2_description` | idem |

`page_title`, `step*_*` and `register` (banner copy) arrive but are unused
(Angular never renders them on this page).

## Occupation (from `GET /occupations/`)

`Option` (`@shared/types/option`): `{ id: number; name: string }`. Backend
order kept (alphabetical today, "Docente" twice). No valid item → `empty`.

## RegisterFormInput / RegisterFormValues (`createRegisterSchema`)

| Field | Input type | Default |
|---|---|---|
| `firstName`, `lastName`, `documentNumber`, `email`, `birthDate`, `cellPhone`, `occupationOther`, `userAlias`, `password`, `confirmPassword`, `businessName`, `businessNumber`, `businessAddress`, `recaptcha` | `string` | `""` |
| `documentType`, `occupation` | `number \| null` | `null` |
| `isBusiness`, `terms` | `boolean` | `false` |

Rules and messages: research R6. Conditional rules via `superRefine`
(`occupationOther` when the occupation id is in `otherOccupationIds`;
business fields when `isBusiness`).

## RegisterPayload (`lib/submit-payload.ts`, body of `POST /users/`)

Ordered as Angular's `getRawValue()`: `first_name`, `last_name`,
`document_type` (number), `document_number`, `email` (lowercase),
`birth_date` (`YYYY-MM-DD`), `cell_phone`, `occupation` (number),
`occupation_other`? (only "Otro"), `user_alias` (lowercase), `password`,
`business_name`?, `business_number`?, `business_address`? (only company),
`terms_conditions: true`, `recaptcha`, `person_type` (1 | 2).

## RegisterSubmitResult

```ts
type RegisterSubmitResult =
  | { ok: true; personType: PersonType }          // "1" | "2"
  | { ok: false; kind: "validation"; message: string }
  | { ok: false; kind: "unknown" };
```

## State transitions

- Page: both fetches `success` → form; otherwise error + retry
  (`updateTag` both tags → `router.refresh()`).
- Form: idle → pending (button disabled, `aria-busy`) → success
  (`router.push`) | failure (toast, reCAPTCHA reset, back to idle).
- `isBusiness` false → business values cleared; occupation not "Otro" →
  `occupationOther` cleared.
