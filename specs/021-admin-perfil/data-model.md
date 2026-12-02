# Data Model: Mi perfil

## 1. Wire shapes (upstream, lenient)

`GET /profile/` (Bearer) — every field optional/nullable when read:

| Wire field | Notes |
|---|---|
| `first_name`, `last_name` | strings |
| `document_type` (id), `document_number` | read-only in the UI; sent back unchanged |
| `document_types` | `[{id, name}]` select options |
| `birth_date` | `YYYY-MM-DD` expected; anything else -> empty |
| `cell_phone`, `email` | strings |
| `occupation` | id (number/numeric string), name, or free text |
| `occupation_other` | free text |
| `person_type` | `1` natural, `2` company (anything else = natural) |
| `business_name`, `business_number`, `business_address` | company block |
| `user_code`, `user_alias` | read-only |
| `avatar` | URL or empty |

`GET /avatars/` -> `[{id, name, image}]`; `GET /occupations/` -> `[{id, name}]` (reuses register's `fetchOccupations`).

## 2. Domain types (`features/profile/types.ts`)

- `Profile` `{ firstName, lastName, documentTypeId: number|null, documentNumber, documentTypes: Option[], birthDate: string (DD/MM/YYYY or ""), cellPhone, email, occupationId: number|null, occupationOther, personType: 1|2, businessName, businessNumber, businessAddress, userCode, userAlias, avatarUrl: string|null }`
- `Avatar` `{ id: number, image: string }`
- `ProfilePageData` `{ profile: Profile, occupations: Option[], avatars: SectionState<Avatar[]> }`
- `ProfileLoadResult` = `{ status: "success"; data: ProfilePageData } | { status: "error" } | { status: "unauthorized" }`
- Action results: `ProfileActionResult` = `{ok:true; ...payload} | {ok:false; kind:"validation"; message} | {ok:false; kind:"unauthenticated"} | {ok:false; kind:"unknown"}`.

> **Changed 2026-11-25** (owner): `avatars` was removed from the page data; the dialog loads `Avatar[]` itself through the `listAvatars` action when it opens. The `ProfilePageData` line above describes the earlier shape.

## 3. Form values

Personal (`PersonalFormValues`): `firstName, lastName, birthDate, cellPhone, email (lowercased), occupation: number|null, occupationOther, businessName, businessNumber, businessAddress`. Disabled/echoed values (`documentType`, `documentNumber`) are not form fields: they come from `Profile`.

Account (`AccountFormValues`): `oldPassword, newPassword`; `userCode`/`userAlias` displayed from `Profile`.

## 4. Validation summary

| Field | Rule (message) |
|---|---|
| firstName, lastName | trimmed non-empty (red only); max 150 |
| birthDate | non-empty ("(*) Campo requerido."), strict real `DD/MM/YYYY` ("(*) Formato no válido (DD/MM/YYYY).") |
| cellPhone | non-empty digits (red only) |
| email | non-empty + `EMAIL_PATTERN` (red only) |
| occupation | non-null positive id ("(*) Campo requerido.") |
| occupationOther | required only when the occupation is "otro/otros" ("(*) Campo requerido.") |
| business* | required only when `personType === 2`; RUC digits (red only) |
| oldPassword | non-empty (red only) |
| newPassword | 6..32 (red only) |

## 5. Payloads

- `POST /profile/info/` (personal): `{ first_name, last_name, document_type, document_number, birth_date: "YYYY-MM-DD", cell_phone, occupation: number, occupation_other?: string, email, business_name, business_number, business_address }` (company keys are sent as `""` for a natural person, as the legacy's empty controls; `occupation_other` only for "otro").
- `POST /profile/info/` (avatar): `{ avatar: id }`.
- `POST /profile/user/`: `{ user_code, user_alias, old_password, new_password }`.

## 6. State transitions

Personal/account form: `idle -> pending -> idle` (label "Procesando..." while pending; after the first save the label is "Guardar cambios"). Avatar: `current -> optimistic(new) -> confirmed | rolled back`. Session: `authenticated -> unauthenticated` on 401/403.

## 7. Mock state (`mocks/`)

`ProfileState` per token = `Profile` (the mock accepts any current password except the reserved wrong ones). Reserved: `lastName === "Rechazo"` -> 400 `{last_name:["Este apellido no está permitido."]}`; `firstName === "Error"` -> 500; `oldPassword === "incorrecta"` -> 400 `{old_password:["La contraseña actual es incorrecta."]}`; `oldPassword === "error-servidor"` -> 500; unknown/expired token -> 403.
