# Data Model: Profile-required modal

Types live in `core/auth/types.ts` (session side) and `features/profile-required/types.ts` (form side).
Wire names are the backend's (`snake_case`); code names are camelCase. Contracts:
[session](./contracts/session.md), [server](./contracts/server.md), [ui](./contracts/ui.md).

## 1. CompletionField

`"cellPhone" | "birthDate" | "occupation"` — the three fields the modal knows, in display order
(`COMPLETION_FIELDS = ["cellPhone", "birthDate", "occupation"] as const`, `core/auth/profile-completion.ts`).

| Field | Login flag (wire) | Stored value (wire) | Form label |
| --- | --- | --- | --- |
| `cellPhone` | `missing_fields.cell_phone` | `cell_phone` | "Teléfono" |
| `birthDate` | `missing_fields.birth_date` | `birth_date` | "Fecha de nacimiento" |
| `occupation` | `missing_fields.occupation` | `occupation` | "Ocupación" (+ "Especifica tu ocupación") |

Any other key of `missing_fields` is ignored (DV1).

## 2. ProfileCompletion (stored, server only)

Optional key `profileCompletion` of `StoredSession` (`{ token, user, profileCompletion? }`), inside the
httpOnly `plp_session` cookie. Present **only** while at least one flag is `true`.

| Field | Type | Rule |
| --- | --- | --- |
| `missing.cellPhone` | boolean | `true` only when the login's `missing_fields.cell_phone === true` (strict). |
| `missing.birthDate` | boolean | Same for `birth_date`. |
| `missing.occupation` | boolean | Same for `occupation`. |
| `cellPhone` | string \| null | Login `cell_phone`: non-empty string as is; finite number → `String(n)`; else `null`. |
| `birthDate` | string \| null | Login `birth_date`: non-empty string as is (expected `YYYY-MM-DD`); else `null`. After a save: the sent `YYYY-MM-DD`. |
| `occupation` | string \| null | Login `occupation`: non-empty string as is (id or name); finite number → `String(n)`; else `null`. After a save: the sent id as text. |

**Invariants**: at least one `missing.*` is `true` (otherwise the key is omitted); decode of a malformed
object yields "absent" and never invalidates the session (research R2).

**Transitions**:

```text
login answer ──(any known flag true)──▶ ProfileCompletion stored
login answer ──(no known flag true)───▶ key omitted
successful save of fields F ──▶ missing[f] = false for f ∈ F, values of F replaced
                              ──▶ key omitted when no flag remains true
logout / 401 / 403 ──▶ whole session cleared (clearSession)
new login ──▶ replaced by the new answer's flags
```

Nothing else writes it: `/admin/perfil` saves leave it untouched (PR4 parity); `selectAvatar` must
preserve it (`{ ...session, user }`).

## 3. ProfileCompletionView (token-free, in `GET /api/auth/session`)

`SessionView` authenticated branch gains `profileCompletion: ProfileCompletionView | null`.

| Field | Type | Rule |
| --- | --- | --- |
| `fields` | `CompletionField[]` | The fields whose flag is `true`, in `COMPLETION_FIELDS` order; never empty. |
| `cellPhone` | string | Stored value or `""`. |
| `birthDate` | string | Stored value as stored (`YYYY-MM-DD` expected) or `""`; the client converts it (§5). |
| `occupation` | string | Stored value (id or name) or `""`. |

`null` when no completion is stored. The client validates this object (`parseCompletionView`): anything
malformed becomes `null` and never turns the header into a guest.

## 4. OccupationsState (client)

`{ status: "loading" } | { status: "error" } | { status: "success"; data: Option[] }`
(`Option = { id: number; name: string }`, `shared/types/option.ts`), produced by `useOccupations`. Only
read when `occupation` is a shown field. `success` data is the backend catalog in its order (never empty:
`/api/occupations` answers 502 on an empty catalog).

## 5. ProfileRequiredFormValues (client form, React Hook Form)

| Field | Type | Initial value | Rules (only when the field is shown) |
| --- | --- | --- | --- |
| `cellPhone` | string | view `cellPhone` | non-digits removed on input; max 9; empty → "(*) Campo requerido."; not `^\d{9}$` → "(*) Ingresa un teléfono válido de 9 dígitos." |
| `birthDate` | string (`DD/MM/YYYY`) | `fromIsoDate(view.birthDate)` (`""` when unreadable, DV5) | empty (after trim) → "(*) Campo requerido."; `parseBirthDate` null → "(*) Formato no válido (DD/MM/YYYY)."; `ageInYears(date, new Date()) < 18` → "(*) Debes ser mayor de 18 años." |
| `occupation` | number \| null | `null`; when the catalog arrives and the field is untouched: `matchStoredOccupation(view.occupation, data)` | `null` → "(*) Campo requerido."; an id not in the catalog → "(*) Campo requerido." (DV2) |
| `occupationOther` | string | `""` | only when the selected option's name `isOtherOccupation`: `trim()` empty → "(*) Campo requerido." (DV3, DV4); no length limit (FR-017). Emptied when another option is chosen. |

`matchStoredOccupation(raw, options)`: `raw.trim()` empty → `null`; an option whose `id === Number(raw)`
→ its id; else an option whose `normalizeOccupationName(name) === normalizeOccupationName(raw)` → its id;
else `null` (map §3.3, DV2). It does **not** do 021's "free text → Otro" step.

## 6. ProfileRequiredSubmitInput (client → Server Action)

Only the shown fields' keys: `{ cellPhone?: string; birthDate?: string; occupation?: number | null;
occupationOther?: string }` (`occupationOther` only when `occupation` is shown). Built by
`pickShownValues(values, fields)`.

## 7. Profile completion request (Server Action → `POST /profile/info/`)

| Key | Type | When | Value |
| --- | --- | --- | --- |
| `cell_phone` | string | `cellPhone` flagged | the 9 digits |
| `birth_date` | string | `birthDate` flagged | `toIsoDate(birthDate)` → `YYYY-MM-DD` |
| `occupation` | number | `occupation` flagged | the catalog id |
| `occupation_other` | string | `occupation` flagged **and** the id is an "Otro/Otros" id | `occupationOther.trim()` |

No other key is ever sent (FR-008, FR-018).

## 8. ProfileRequiredResult (Server Action → client)

```ts
type ProfileRequiredResult =
  | { ok: true; profileCompletion: ProfileCompletionView | null }
  | { ok: false; kind: "unauthenticated" }
  | { ok: false; kind: "failed"; message: string };
```

`message` = the backend body's `detail` when it is a non-blank string, else
"No se pudieron actualizar los datos." (FR-022). In practice `profileCompletion` is `null` after a
successful save, because the shown fields are all the flagged fields.
