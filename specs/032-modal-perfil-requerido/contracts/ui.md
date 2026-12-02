# Contract: modal UI

Angular reference: `prm/index.component.html:1-70`, `prm/index.component.scss:1-31`,
`prm/index.component.ts:17-260`, `tb/index.component.ts:177-217` (`prm/` =
`src/app/layout/components/toolbar/profile-required-modal/`, `tb/` = `src/app/layout/components/toolbar/`,
repo `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend`). Decisions: research R4–R6, R10, R12.

## 1. Components (`features/profile-required/`)

| File | Kind | Role |
| --- | --- | --- |
| `components/profile-required-gate.tsx` | container, `"use client"` | Calls, unconditionally at the top (rules of hooks), `useSession()`, `useSessionActions()`, `useRouter()` and `useOccupations({ enabled: completion?.fields.includes("occupation") === true })` where `completion = data?.status === "authenticated" ? data.profileCompletion : null`; renders `<ProfileRequiredModal>` when `completion` is not `null`, otherwise `null`. Wires `saveProfileRequired`, `setProfileCompletion`, `setGuest`, `router.refresh()`. |
| `components/profile-required-modal.tsx` | presentational, `"use client"` | Props: `completion: ProfileCompletionView`, `occupations: OccupationsState \| null` (`null` when occupation is not shown), `onRetryOccupations(): void`, `onSubmit(input: ProfileRequiredSubmitInput): Promise<ProfileRequiredResult>`, `onSaved(view: ProfileCompletionView \| null): void`, `onUnauthenticated(): void`. Owns the RHF form, pending/error state. |
| `components/occupation-field.tsx` | presentational | Loading / error + "Reintentar" / `OutlinedSelect`. |
| `index.ts` | entry | `export { ProfileRequiredGate } from "./components/profile-required-gate";` only. |

Mount: `app/(public)/layout.tsx` and `app/(admin)/layout.tsx` render `<ProfileRequiredGate />` right after
`<SiteHeader />` (import from `@features/profile-required`).

## 2. Copy (verbatim; `features/profile-required/constants.ts`)

| Key | Text | Angular |
| --- | --- | --- |
| `title` | Completa tus datos | `prm/index.component.html:2` |
| `text` | Para continuar, completa los campos pendientes de tu perfil. | `:3` |
| `labels.cellPhone` | Teléfono | `:7` |
| `labels.birthDate` | Fecha de nacimiento | `:24` |
| `labels.occupation` | Ocupación | `:35` |
| `labels.occupationOther` | Especifica tu ocupación | `:52` |
| `birthDatePlaceholder` | DD/MM/YYYY | `:29` |
| `save` | Guardar | `:66` |
| `saving` | Guardando... | `:66` |
| `saveError` | No se pudieron actualizar los datos. | `prm/index.component.ts:186` |
| `catalogError` | No pudimos cargar las ocupaciones en este momento. | DV8 (013/021 pattern) |
| `retry` | Reintentar | 013/021 |
| `messages.required` | (*) Campo requerido. | `ERROR_REQUIRED` |
| `messages.phone` | (*) Ingresa un teléfono válido de 9 dígitos. | `ERROR_PHONE_DIGITS` |
| `messages.birthDateFormat` | (*) Formato no válido (DD/MM/YYYY). | `ERROR_BIRTH_DATE_FORMAT` |
| `messages.underAge` | (*) Debes ser mayor de 18 años. | `ERROR_UNDER_AGE` |

## 3. Structure and behaviour

```text
Dialog open onOpenChange={() => {}} disablePointerDismissal
└─ DialogContent showCloseButton={false} overlayClassName=OVERLAY initialFocus=<first field>
   └─ section.SECTION
      ├─ DialogTitle (h2.TITLE)        "Completa tus datos"
      ├─ DialogDescription (p.TEXT)    "Para continuar, …"
      └─ form noValidate autoComplete="off" aria-busy={pending} (FORM)
         ├─ [cellPhone]  OutlinedInput id="profile-required-cell-phone" type="tel" inputMode="numeric" (no native maxLength, see B6)
         ├─ [birthDate]  OutlinedField + IMaskInput id="profile-required-birth-date" mask "00/00/0000" placeholder "DD/MM/YYYY" inputMode="numeric"
         ├─ [occupation] OccupationField id="profile-required-occupation"
         ├─ [occupation && isOther] OutlinedInput id="profile-required-occupation-other" (no maxLength)
         ├─ [error] p role="alert" (ERROR)   server message
         └─ div (ACTIONS) › button type="submit" (BUTTON) disabled={pending}  "Guardar" | "Guardando..."
```

Rules:

- B1 Only the fields in `completion.fields` render, in that order (FR-007, FR-008).
- B2 Escape, outside press: nothing happens; there is no close button (FR-005).
- B3 Errors show on blur after editing (`mode: "onTouched"`) or after "Guardar" (FR-015).
- B4 "Guardar": clear the server error; if the occupation is shown and `occupations.status !== "success"`
  → trigger validation of every field (reveal messages) and send nothing; if invalid → send nothing; else
  `onSubmit(pickShownValues(values, fields))` once (a `useRef` guard ignores clicks while pending).
- B5 Result `ok` → `onSaved(result.profileCompletion)` (no toast); `unauthenticated` →
  `onUnauthenticated()`; `failed` → show `result.message` above the button, keep values, re-enable.
- B6 Phone: on every change keep only digits, max 9 (paste included). **Decision (S8): no native
  `maxLength`.** Angular's maskito writes the value programmatically, which bypasses `maxlength`; a native
  attribute would cut a pasted "987-654-321" to nine characters before the filter (giving "98765432") and
  lose the digit. The digit filter alone caps the value at nine, so "987-654-321" becomes "987654321".
  Covered by `profile-required-modal.test.tsx` ("keeps the digits of a dashed pasted number…").
- B7 Choosing a non-"Otro" option empties `occupationOther` and clears its error.
- B8 When `occupations` becomes `success` and the occupation field is not dirty, set it to
  `matchStoredOccupation(completion.occupation, data)` without validating.
- B9 Occupation field states: `loading` → `OutlinedSelect` disabled with no options; `error` → a
  `div role="alert"` with `catalogError` text and an outline `Button` "Reintentar" calling
  `onRetryOccupations`, in place of the select; `success` → `OutlinedSelect` with the catalog.
- B10 On open, focus goes to the first shown field's control (FR-026); focus stays inside (Base UI modal).

## 4. Classes (map §6; constants in `features/profile-required/components/layout.ts`)

| Constant | Classes | Angular |
| --- | --- | --- |
| `OVERLAY` | `bg-black/60 supports-backdrop-filter:backdrop-blur-none` | `_global.scss:850-852` |
| `CONTENT` | `w-[480px] max-w-[80vw] sm:max-w-[80vw] gap-0 rounded-[4px] bg-white p-0 text-sm text-black ring-0 shadow-[0_11px_15px_-7px_rgba(0,0,0,0.2),0_24px_38px_3px_rgba(0,0,0,0.14),0_9px_46px_8px_rgba(0,0,0,0.12)]` | Material 16 MDC surface: no padding of its own (map §6.1), 4 px radius, elevation 24; PQ4 confirms by capture |
| `SECTION` | `px-1 py-2` | `.profile-required-modal { padding: 8px 4px }` |
| `TITLE` | `m-0 mb-2 text-2xl leading-normal font-bold` | `h2 { margin: 0 0 8px; font-size: 24px; font-weight: 700 }` |
| `TEXT` | `m-0 mb-4 text-sm text-black` | `p { margin: 0 0 16px }` |
| `FORM` | `flex flex-col gap-2` | `form { …; gap: 8px }` |
| `ERROR` | `m-0 mb-2 text-[13px] text-[#cc2e2e]` | `.error` |
| `ACTIONS` | `mt-2 flex justify-end` | `.actions` |
| `BUTTON` | `inline-flex h-[45px] items-center justify-center rounded-full border border-transparent bg-primary px-[15px] text-sm leading-[21px] font-medium text-white disabled:pointer-events-none disabled:bg-disabled` | `.btn-primary.rounded-full` (same as register `SUBMIT_CLASS`) |

Fields: `OutlinedInput` / `OutlinedField` / `OutlinedSelect` from `@shared/components/fields/*`, full
width (`className="w-full"`).
