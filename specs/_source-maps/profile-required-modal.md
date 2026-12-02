# Source map — legacy Angular "profile required" modal (`app-profile-required-modal`)

Feeds spec `specs/032-modal-perfil-requerido`. Cite it as "map §n". Legacy
defects and oddities are numbered **PR1–PR14** (§9). Open questions are
**PQ1–PQ4** (§10).

> Legacy repo: `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend`,
> branch `feature/live`, HEAD `9cffef03` (2026-10-12), clean. Paths below are
> relative to `src/`. The modal folder
> `app/layout/components/toolbar/profile-required-modal/` is abbreviated
> **`prm/`**; the toolbar folder `app/layout/components/toolbar/` is **`tb/`**.
> Path aliases: `@app/*` = `src/app/main/core/*`, `@core/*` = `src/@core/*`.
> Commits: `e432a441` (2026-05-06, "modal de datos obligatorios para usuarios
> logueados"), `5a68c45e` (2026-05-06), `e771005b` (2026-06-02, "improve modal
> opening conditions").
> plp-fend reference: HEAD `1735e8d` (branch `032-modal-perfil-requerido`),
> CodeGraph index used for every plp-fend claim.
> No production probe: the login response's `missing_fields` and the
> authenticated `POST /profile/info/` answer were never observed (no
> credentials may be used). Everything below comes from code.
> Written 2026-11-11.

---

## 0. TL;DR

- A blocking dialog "Completa tus datos" that the **site toolbar** opens for a
  signed-in user whose stored `user.missing_fields` has **any** value `=== true`.
- It shows only the fields flagged missing among three: **Teléfono**
  (`cell_phone`), **Fecha de nacimiento** (`birth_date`), **Ocupación**
  (`occupation`, + "Especifica tu ocupación" `occupation_other` when the
  chosen option is "Otro/Otros").
- It cannot be dismissed (`disableClose: true`, no close button, no cancel).
  It closes **only** after a successful `POST /profile/info/`.
- After closing, the toolbar merges the response + the sent payload + the
  flags (the shown ones set to `false`) into the stored user (`localStorage.user`)
  so it does not open again for that login.
- `missing_fields` exists **only** in the login response (`POST /auth/`). No
  other call refreshes it.
- Width 480 px, dark backdrop 60 % black, Material 16 dialog defaults.
- plp-fend: nothing of this exists. The session cookie keeps only
  `alias`/`code`/`avatarUrl`; login discards `missing_fields`,
  `birth_date`, `cell_phone`, `occupation` (§8).

---

## 1. Trigger (toolbar)

### 1.1 Wiring

- `tb/index.module.ts:20,23`: `ProfileRequiredModalComponent` is declared in
  the toolbar module (with `MatDialogModule` `:4` and `MaskitoDirective`
  `:17,38`). The modal has no route; only the toolbar opens it.
- `tb/index.component.ts:45-46`: fields `profileModalRef` and
  `profileModalOpened = false` (**per toolbar instance**, not a service).
- `tb/index.component.ts:105-112` (`ngOnInit`):
  `commonService.init()` (pushes the stored user into the `user`
  `BehaviorSubject`), then subscribes to `commonService.user`:
  `this.user = !AppUtils.isEmpty(user) ? user : null;` and calls
  `openProfileRequiredModalIfNeeded()` on **every** emission.

### 1.2 `openProfileRequiredModalIfNeeded()` (`tb/index.component.ts:177-217`)

| Line | Rule |
|---|---|
| 178-184 | Return when `!commonService.isLogged()` (no `token` in localStorage), or `!this.user`, or `this.profileModalOpened` |
| 186 | `missingFields = this.user?.missing_fields \|\| {}` |
| 187-189 | `shouldOpen = Object.values(missingFields).some(v => v === true)` — **any key**, not only the three the modal knows; strict `=== true` (`"true"`, `1` do not count) |
| 191-193 | Return when nothing is `true` |
| 195 | `profileModalOpened = true` (set **before** opening; never reset in this instance) |
| 196-200 | `matDialog.open(ProfileRequiredModalComponent, { disableClose: true, width: '480px', data: { user: this.user } })` |
| 202-216 | `afterClosed()`: when the result is truthy → `mergedMissingFields = {...user.missing_fields, ...response.missing_fields}`; `nextUser = {...user, ...response, missing_fields: mergedMissingFields}`; `commonService.setUser(nextUser)` (localStorage) and `commonService.user = nextUser` (re-emits → guard already `true` → no reopen). Falsy result (closed by navigation) → nothing |

### 1.3 Where the toolbar exists (where the modal can appear)

`<app-toolbar>` is placed **per page template** (not in a shell). Pages that
render it (rg `app-toolbar` in `*.html`): home, `subastas` (list + single),
`subastas-sobre-cerrado` (list + single), `subastas-multiples` (list +
single), `contacto`, `quienes-somos`, `como-participar`, `apoyo-social`,
`sustentabilidad`, `registrarse`, `quiero-vender`, `libro-de-reclamaciones`,
`terminos-y-condiciones`, `politica-de-privacidad`, `preguntas-frecuentes`,
`blog` (list + detail), `vehiculos-seminuevos`/`vehiculos-siniestrados`
(`vehicles-page`), and every `/admin/*` page (perfil, favoritos, billing,
status-account, up-balance + checkout, recover-balance, auction =
mis-subastas).

Pages **without** the toolbar (so the modal never appears there): all of
`/auth/*` (login, forgot/reset password and their thanks), every "thank" page
(contact, complaints book, register, want-to-sell, up-balance thank/error),
`/en-vivo/:id` (`front/live/index.component.html`), the multiple room
`/sala-subasta-multiple/:slug` and its result modal.

### 1.4 Consequences of the per-page toolbar

- Each navigation destroys the toolbar and creates a new one →
  `profileModalOpened` starts `false` again → the modal re-opens on the next
  page **while the stored flags still have a `true`**.
- MatDialog's default `closeOnNavigation: true` closes the modal (result
  `undefined`, so no merge) when the browser navigates (back/forward); the next
  page's toolbar re-opens it. Net effect: **until a successful save, every
  page with the toolbar shows the modal**.
- A reload re-reads `localStorage.user` → same flags → re-opens.
- After a successful save the stored flags of the shown fields are `false`
  → it never re-opens for that login (unless another key is still `true`,
  PR3).
- Logout (`tb/index.component.ts:166-170`): `commonService.user = {}` → user
  `null` → no open. A new login stores a fresh `missing_fields`.

---

## 2. Where `missing_fields` and the user come from

- `front/auth/components/form/authentication/index.component.ts:93-121`
  (`onSubmit` success): destructures `access_token, email, first_name, avatar,
  last_name, user_alias, user_code, birth_date, cell_phone, occupation,
  missing_fields` from the `POST /auth/` response; `setToken(access_token)`;
  `setUser({email, first_name, last_name, avatar, available: 0, user_alias,
  user_code, birth_date, cell_phone, occupation, missing_fields})`
  (localStorage `user`); `commonService.user = response` (raw response);
  `router.navigateByUrl(returnUrl)`.
- `@app/services/common.service.ts`: `init()` `:25-27` pushes
  `getUser()`; `user` setter/getter `:28-33` (BehaviorSubject); `setUser`
  `:63-65` → `storage.store('user', user)`; `getUser` `:66-68` → stored or
  `''`; `isLogged` `:87-89` → `!!storage.retrieve('token')`;
  `failedRequestCode` `:76-85` (`GET /auth/logout/` then `close()`);
  `close` `:70-75` (`storage.clear()`, `window.location.href = '/'` after 300 ms).
- No other code reads or writes `missing_fields` (rg over `src/`: only the
  modal, the toolbar and the login). The flags are **never refreshed** after
  login: saving the same data on `/admin/perfil` leaves them `true` (PR4).
- Expected shape (from usage only): `{ cell_phone?: boolean, birth_date?:
  boolean, occupation?: boolean, …unknown keys }`. 014's contract
  (`specs/014-auth-login/contracts/auth-api.md:16`) lists it among the fields
  Angular reads; never observed.

---

## 3. Modal component — state and form (`prm/index.component.ts`)

| Line | Behaviour |
|---|---|
| 17-23 | `form`, `loading=false`, `submitted=false`, `errorMessage=''`, `showCellPhone`, `showBirthDate`, `showOccupation` |
| 24-31 | **Fallback occupations**: Estudiante 1, Empleado 2, Independiente 3, Comerciante 4, Hogar 5, Otros 999999 (ids do not exist in the backend: production `/occupations/` has 15 items, "Otro" is id 3 — `admin-profile.md` §3) |
| 32-34 | Date mask `00/00/0000` (maskito: `\d\d/\d\d/\d\d\d\d`, slashes inserted) |
| 35-37 | Phone mask: 9 digits |
| 46-49 | `missingFields = data?.user?.missing_fields \|\| {}`; each `show*` = `missingFields.<key> === true` |
| 51-57 | `cell_phone`: initial `user.cell_phone \|\| ''`; validators only when shown: `required`, `pattern(/^\d{9}$/)` |
| 58-69 | `birth_date`: initial `user.birth_date ? moment(user.birth_date).format('DD/MM/YYYY') : ''` (an unparseable value becomes the text `Invalid date`, PR9); validators only when shown: `required`, `DateValidator.dateVaidator`, `DateValidator.ageValidator` |
| 70-73 | `occupation`: initial `user.occupation \|\| ''` (whatever the login returned: id, name or text); `required` only when shown |
| 74 | `occupation_other`: `''`, no validators initially |
| 77-89 | Only when `showOccupation`: `retrieveOccupations()`; on every `occupation` **valueChanges**: if the selected option is "otro/otros" → `occupation_other` required; else clear validators **and empty it** (`setValue('')`); `updateValueAndValidity()` |

Hidden fields stay in the form without validators: they never block the save
and are never sent (§5).

### 3.1 Digits-only input (`:92-107`)

`onDigitsOnlyInput(control, maxLength)`: strips non-digits and truncates to
`maxLength`; `setValue(..., {emitEvent:false})` only when it changed. Used by
the phone input with `9` (plus `maxlength="9"`, `inputmode="numeric"` and the
9-digit mask).

### 3.2 Birth date validators (`@core/utils/date.validator.ts`)

- `dateVaidator` `:5-14`: `moment(value, 'DD/MM/YYYY', true).isValid()`
  (**strict**: two-digit day, two-digit month, four-digit year, real calendar
  day); empty passes (left to `required`); error key `dateVaidator`.
- `ageValidator` `:16-26`: empty passes; `moment(value, 'DD/MM/YYYY')`
  (**non-strict**) and `moment().diff(birth, 'years') >= 18` else `{underAge:
  true}` — whole years in local time; a birthday today counts as having the
  age; future dates are negative → under age. An invalid/partial value also
  yields `underAge` (NaN), hidden by the message priority below.
- `getBirthDateError()` `:109-126` priority: `required` → `"(*) Campo
  requerido."`; `dateVaidator` → `"(*) Formato no válido (DD/MM/YYYY)."`;
  `underAge` → `"(*) Debes ser mayor de 18 años."`.
- Note: the **admin profile** form uses `dateVaidator` only, **no age rule**
  (`admin-profile.md` §2.3); the **register** form uses both. This modal
  follows register's rules.

### 3.3 Occupation catalog (`retrieveOccupations`, `:195-249`)

1. `GET apiService.occupations.uri()` = `${environment.api}/occupations/`
   (`@app/services/api/api.service.ts:114-115`), Bearer added by the
   interceptor.
2. Map each item: `label = item.name || item.label || item.occupation || ''`,
   `value = Number(item.id ?? item.value)`; drop items without label or with
   `NaN` value (`:198-209`).
3. If the mapped list is **non-empty** → replace the fallback (`:211-212`);
   empty list → keep the fallback.
4. Re-match the current occupation value (`:213-242`), only when truthy:
   - **by id**: an option whose value `=== Number(current)` → patch it
     (`emitEvent:false`);
   - **by name**: an option whose label, trimmed + lowercased + accents
     stripped (NFD, `̀-ͯ`), equals the current value trimmed +
     lowercased + accents stripped → patch (`emitEvent:false`);
   - no match → the raw value stays in the control (PR6).
   No "free text → Otro" step and no `occupation_other` prefill (unlike the
   admin profile's `applyOccupationMatch`, `admin-profile.md` §2.3).
5. Error → keep the fallback silently (`:245-247`).

`isOtherOccupationValue(value)` `:251-260`: finds the option by
`Number(value)` in the **current** list; its label normalised (trim,
lowercase, NFD, strip accents) is `otro` or `otros`. The template getter
`isOtherOccupation` `:191-193` uses it for the extra field.

---

## 4. Template and copy (`prm/index.component.html`, verbatim)

```
section.profile-required-modal
├─ h2  "Completa tus datos"
├─ p   "Para continuar, completa los campos pendientes de tu perfil."
└─ form (ngSubmit → save(), autocomplete="off")
   ├─ [showCellPhone]  mat-form-field outline w-100
   │    label "Teléfono"; input mask 9 digits, maxlength 9, inputmode numeric
   │    errors: required → "(*) Campo requerido."
   │            pattern  → "(*) Ingresa un teléfono válido de 9 dígitos."
   ├─ [showBirthDate]  mat-form-field outline w-100
   │    label "Fecha de nacimiento"; input mask DD/MM/YYYY; placeholder "DD/MM/YYYY"
   │    error (when invalid): getBirthDateError() (§3.2)
   ├─ [showOccupation] mat-form-field outline w-100
   │    label "Ocupación"; mat-select, one mat-option per catalog item (label)
   │    error: required → "(*) Campo requerido."
   ├─ [showOccupation && isOtherOccupation] mat-form-field outline w-100
   │    label "Especifica tu ocupación"; input (no max length)
   │    error: required → "(*) Campo requerido."
   ├─ p.error [errorMessage]  → the server message (§5)
   └─ div.actions
        button[type=submit].btn-primary.rounded-full [disabled]=loading
          "Guardar"  /  while loading "Guardando..."
```

Lines: h2/p `:2-3`; form `:5`; phone `:6-21`; birth date `:23-33`; occupation
`:34-46`; other `:48-57`; error `:59`; button `:61-68`.

- Field order is fixed: phone, birth date, occupation, other.
- `mat-error` shows when the control is invalid and (touched or the form was
  submitted) — Material's default `ErrorStateMatcher`.
- Field order of fields that are not missing: absent from the DOM (`*ngIf`).
- If `missing_fields` has a `true` only on an unknown key, the modal opens
  with **no fields**: title, text and "Guardar" only (PR3).

---

## 5. Submit (`save()`, `:128-189`)

1. `submitted = true`, `errorMessage = ''`.
2. If `form.invalid || loading` → `markAllAsTouched()` and return (errors
   appear; nothing is sent). The button is **not** disabled by invalidity,
   only by `loading`.
3. `loading = true`; `values = form.getRawValue()`; payload built **only from
   shown fields**:
   - `cell_phone: values.cell_phone` (string as typed, 9 digits);
   - `birth_date: moment(values.birth_date, 'DD/MM/YYYY').format('YYYY-MM-DD')`;
   - `occupation: Number(values.occupation)`; plus
     `occupation_other: values.occupation_other` **only** when the selected
     option is "otro/otros" (raw, not trimmed).
4. `POST ${apiService.profile.uri()}info/` = `${environment.api}/profile/info/`
   (`api.service.ts:184-185`) with that JSON (same endpoint as the admin
   profile's personal tab and avatar change).
5. Success (`:160-182`): `loading = false`; `nextMissingFields =
   {...user.missing_fields}` with each **shown** key set to `false`;
   `dialogRef.close({...(response || {}), ...payload, missing_fields:
   nextMissingFields})` (the payload wins over the response; `birth_date` is
   then stored as `YYYY-MM-DD`). No toast, no message.
6. Error (`:183-187`): `loading = false`; `errorMessage =
   error?.error?.detail || 'No se pudieron actualizar los datos.'`. DRF field
   maps (`{field: [msg]}`) are **not** shown — only `detail` (PR7). The modal
   stays open; values are kept.
7. Interceptor (`@app/interceptors/http.token.interceptor.ts:24-31`): Bearer
   from localStorage; `:38-42` a **403** → `commonService.failedRequestCode()`
   → logout call, storage cleared, hard redirect to `/` after 300 ms. A 401
   only shows the message.

Double submit: guarded by `loading` (button disabled + early return).

---

## 6. Styles

### 6.1 Dialog (MatDialog, Angular Material 16.2.14, MDC)

- `width: '480px'`, no `maxWidth` → Material default `max-width: 80vw` (at
  375 px the panel is 300 px wide).
- No `panelClass`, no `backdropClass`: default `cdk-overlay-dark-backdrop`,
  overridden globally to `background: rgba(0,0,0,.6) !important`
  (`@core/scss/base/_global.scss:850-852`); no blur.
- No unscoped `.mat-mdc-dialog-container` override found in `_global.scss`
  (every rule there is under a panel class) → Material 16 defaults: white
  surface, 4 px radius, elevation shadow, centred; content padding comes only
  from the component (§6.2). `autoFocus` default → focus on the first
  tabbable element (the first input/select). `disableClose` → Escape and
  backdrop clicks do nothing.
- No title id / `aria-labelledby` (no `mat-dialog-title`).

### 6.2 Component (`prm/index.component.scss:1-31`)

| Selector | Rules |
|---|---|
| `.profile-required-modal` | `padding: 8px 4px` |
| `h2` | `margin: 0 0 8px; font-size: 24px; font-weight: 700` |
| `p` | `margin: 0 0 16px` |
| `form` | `display: flex; flex-direction: column; gap: 8px` |
| `.error` | `color: #cc2e2e; font-size: 13px; margin: 0 0 8px` |
| `.actions` | `margin-top: 8px; display: flex; justify-content: flex-end` |

Button: global `.btn-primary` (`@core/scss/components/_button.scss:65-92`,
extends `.btn` `:1-13`: `body-large-m`, padding `11px 15px`, inline-flex,
white text on `--bg-brand1`, disabled `--bg-disable`) + `rounded-full`.
Fields: Material `outline` appearance, full width (`w-100`).

---

## 7. Edge cases (as Angular behaves)

| # | Case | Angular |
|---|---|---|
| E1 | Logged user, all flags `false`/absent | No modal |
| E2 | Flags with only `occupation: true` | Only "Ocupación" (+ "Especifica…" on Otro) |
| E3 | Flag value `"true"` / `1` | Ignored (strict `=== true`) |
| E4 | Unknown key `true` (e.g. `document_number`) | Modal with no fields; "Guardar" posts `{}`; on success closes; stored flag stays `true` → re-opens on the next page (PR3) |
| E5 | Occupation catalog fails or is empty | Fallback list with fake ids (PR5) |
| E6 | User picks a fallback option before the catalog arrives | Value kept after the list swap; may be an id the new list lacks → select looks empty but `required` passes; sent as that id (PR5) |
| E7 | Stored occupation is a name ("Docente") | Matched by normalised name after the catalog loads; with the fallback list, never matched |
| E8 | Stored occupation unmatched text | Raw text stays in the control; select looks empty; `required` passes; payload `occupation: Number("text")` = `NaN` → JSON `null` (PR6) |
| E9 | Stored occupation already "Otro" | Free-text field visible but **not required** (no valueChanges emission, PR8) |
| E10 | Switch from Otro to another option | `occupation_other` cleared to `''` and not sent |
| E11 | Birth date `31/02/2000`, `1/2/2000`, `12/03` | Format error |
| E12 | Birth date < 18 years ago or in the future | "(*) Debes ser mayor de 18 años." |
| E13 | Turning 18 today | Accepted |
| E14 | Phone with letters/spaces pasted | Stripped to digits, max 9 |
| E15 | Phone with 8 digits | Pattern error |
| E16 | Server error with `detail` | Shows `detail` |
| E17 | Server 400 field map / network error | "No se pudieron actualizar los datos." |
| E18 | 403 on save | Logout + redirect `/` |
| E19 | Escape / backdrop click | Nothing |
| E20 | Reload / next page before saving | Re-opens |
| E21 | After save, navigate / reload | Does not re-open (same login) |
| E22 | Completed the same data in `/admin/perfil` | Still opens (flags never refreshed, PR4) — also opens **on** `/admin/perfil` itself |
| E23 | Guest | Never |
| E24 | Pages without the toolbar (§1.3) | Never |
| E25 | `occupation_other` whitespace only | Passes `required`; sent untrimmed (PR10) |
| E26 | Stored `birth_date` unparseable but not missing | Field hidden, irrelevant; if missing and unparseable → shows `Invalid date` (PR9) |

---

## 8. plp-fend mapping (reuse survey, HEAD `1735e8d`)

| Angular | plp-fend today | Gap / note |
|---|---|---|
| `localStorage.user` (+ `missing_fields`, `birth_date`, `cell_phone`, `occupation`) | `core/auth/types.ts:6-16` `SessionUser {alias, code, avatarUrl}` in the httpOnly cookie (`core/auth/session.ts`, `session-cookie.ts:18-37` strict decode) | **Missing**: `core/auth/api.ts:33-42` `toSession` keeps only `access_token`, `user_alias`, `user_code`, `avatar`; the flags and the three values are dropped. Must be retained server-side (constitution V: never localStorage) |
| `commonService.user` stream → toolbar | `GET /api/auth/session` (`app/api/auth/session/route.ts`, `core/auth/session-view.ts:13-31`) → `useSession()` TanStack query (`core/auth/use-session.ts:46-54`, `staleTime: Infinity`, once per page load); `SessionView` has no flags | Session view (or a sibling token-free read) must expose whether the modal is needed and which fields; `useSessionActions` (`:56-72`) already patches the cached view (`setAvatar` precedent) |
| `<app-toolbar>` per page | `features/layout/components/site-header.tsx:32` `SiteHeader`, rendered by `app/(public)/layout.tsx` and `app/(admin)/layout.tsx`; session island `header-session.tsx:38`. `(standalone)` routes (auth, thanks pages, `/en-vivo`, `/sala-subasta-multiple`) have no header | The route split already matches §1.3. Layouts persist across client navigations (the Angular per-page reset does not exist; outcome is the same: open until saved) |
| `MatDialog` | `components/ui/dialog.tsx` (Base UI). `DialogContent` defaults: `showCloseButton = true`, `sm:max-w-sm`, `p-4`, `rounded-xl`; `DialogOverlay` default **`bg-black/10` + `backdrop-blur-xs`** (`:25-39`); `overlayClassName` per dialog | Needs: no close button, non-dismissible (Escape / outside press), 480 px / 80vw, overlay 60 % black no blur. 031 decided the overlay default should become `bg-black/60` without blur (`specs/031-paridad-visual-ux/research.md:226-230`); not landed at this HEAD → pass it explicitly. 031 lists this modal as D36 "not migrated → raise to owner" (`specs/_source-maps/ui-parity.md:119`) |
| `POST /profile/info/` | `features/profile/client.ts:51-53` `postProfileInfo(token, body)` (server-only, `toResponse`) | Reusable as is. `features/profile/actions.ts:59-85` `updateProfile` is **not** reusable: it posts the full personal tab (names, email, document…) and reads `GET /profile/` first |
| `GET /occupations/` | `features/register/client.ts:77-89` `fetchOccupations()` (server, cached 1 h, tag), re-exported as `features/profile/client.ts:46-48` | Stricter mapper (`toOption` `:16-22`: integer `id > 0`, non-blank `name`) than Angular's (`name\|label\|occupation`, `Number(id ?? value)`); equivalent for production's `{id, name}` shape. No fallback list in plp-fend (013 and 021 deliberately did not port it: `specs/013-registrarse/spec.md:68-74`, `specs/021-admin-perfil/spec.md:18,118`) |
| `isOtherOccupationValue` | `shared/lib/occupation.ts:7-17` `isOtherOccupation`, `otherOccupationIds` | Same rule (trim, lowercase, NFD, otro/otros) |
| occupation re-match | `features/profile/lib/occupation-match.ts:17-35` `resolveOccupation` | **Different**: 4 steps incl. free text → Otro and `occupation_other` prefill. The modal only does id → normalised name (§3.3); reuse the `normalize` idea, not the function as is |
| `DateValidator` | `shared/lib/birth-date.ts`: `parseBirthDate` (strict `DD/MM/YYYY`, real day, `:15-23`), `ageInYears` (`:26-31`, whole years like moment), `toIsoDate` (`:34-37`) | Reusable. `features/register/schemas.ts:54` applies the 18-year rule (`MIN_AGE`) |
| Messages | `features/register/constants.ts:72-87` `MESSAGES`: `required`, `birthDateFormat`, `underAge` "(*) Debes ser mayor de 18 años.", `phone` "(*) Ingresa un teléfono válido de 9 dígitos." — identical to the modal | `features/profile/constants.ts:87-92` `MESSAGES` has **no** `underAge`/`phone`, and its schema (`features/profile/schemas.ts:28-32,60`) has **no age rule** and accepts any digit count for the phone with no message (`invalidOnly`). The modal must follow register's rules, not the admin profile's |
| `DD/MM/YYYY` mask, 9-digit phone | `react-imask` in `features/register` and `features/profile/components/personal-form.tsx` (`BIRTH_DATE_MASK`, `digits`) | Reusable pattern |
| `mat-form-field outline`, `mat-select` | `shared/components/fields/outlined-field.tsx`, `outlined-select.tsx` | Reusable |
| `.btn-primary rounded-full` | Existing primary pill buttons in ported forms | Reusable |
| 403 → logout | `core/auth/unauthorized.ts` `isUnauthorizedStatus` (401 **and** 403), `handleUnauthorized`; client `shared/hooks/use-session-expired` | Project convention since 014: both 401/403 end the session centrally |
| Server Action conventions | `features/profile/actions.ts`: `"use server"`, re-validate with Zod, token from cookie only, `firstErrorMessage`, `saveSession` to rewrite the cookie | Pattern for the modal's save action. No BFF Route Handler needed beyond `/api/auth/session` |
| API mode env (`PROFILE_API_MODE`, `AUTH_API_MODE`) | **Do not exist.** Constitution IV (`.specify/memory/constitution.md:193-212`) forbids mock backends and `*_API_MODE` switches | Nothing to add; live API only |

---

## 9. Legacy defects and oddities

- **PR1** Guard is per toolbar instance; re-opens on every page until saved
  (harmless; outcome = "open until saved").
- **PR2** `missing_fields` only from login; never re-read.
- **PR3** Any `true` key opens the modal, even keys it has no field for →
  empty modal, `{}` posted, flag never cleared, re-opens on every page.
- **PR4** Saving the same data on `/admin/perfil` does not clear the flags;
  the modal also covers `/admin/perfil`.
- **PR5** Fallback occupation ids (1–5, 999999) do not exist in the backend
  (would store a wrong occupation); a fallback value can survive the swap to
  the real list.
- **PR6** An unmatched stored occupation text passes `required` and is sent
  as `null` (`Number(text)` = NaN).
- **PR7** Only `detail` is shown on errors; DRF field messages are hidden
  behind the generic text.
- **PR8** A stored "Otro" occupation shows the free-text field without
  making it required.
- **PR9** `moment(invalid).format()` writes `Invalid date` into the field.
- **PR10** Whitespace-only `occupation_other` passes and is sent untrimmed.
- **PR11** `ageValidator` is non-strict and also fires on invalid formats
  (hidden by message priority).
- **PR12** 403 → hard reload to `/`; 401 only shows the message.
- **PR13** No accessible dialog name (no `mat-dialog-title`).
- **PR14** `submitted` is set but never read.

## 10. Open questions

- **PQ1** Occupation catalog unavailable: port the fake fallback list
  (parity) or replace it (013/021 precedent)? The modal cannot be dismissed,
  so the answer decides whether the user is blocked.
  - Answered by DV8 (spec 032): no fake list; the catalog error shows "Reintentar" and blocks saving.
- **PQ2** Exact `missing_fields` shape and the `POST /profile/info/` answer
  for a partial payload (never observed): a maintainer must compare one real
  login response before release.
  - Open until quickstart §2 (T054, owner).
- **PQ3** Whether the backend accepts a partial `POST /profile/info/` (only
  the missing keys) — assumed from the legacy.
  - Open until quickstart §2 M9 (T054, owner).
- **PQ4** Material 16 surface padding/radius at 480 px: confirm by a capture
  of the Angular QA app (031 harness).
  - Open until quickstart §5 (T049, owner).
