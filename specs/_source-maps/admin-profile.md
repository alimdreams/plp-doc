# Source map — legacy Angular "Mi perfil" (`/admin/perfil`)

> Purpose: self-contained reference for writing speckit spec 021 (`021-admin-perfil`).
> Written 2026-09-25. Legacy repo: `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend` (paths relative to `src/`).
> Production survey: www.pasalaposta.com, headless Playwright, GET only (every non-GET aborted); API checked with unauthenticated `curl` GET. No login, nothing submitted. The authenticated page could not be observed (no credentials, and none must be used), so the authenticated behaviour below comes from the legacy source, not from a live capture.
> Path aliases in the legacy repo: `@app/*` = `src/app/main/core/*`, `@core/*` = `src/@core/*`.
> Companion maps: `auctions.md`, `vehicles-and-daily.md`.

---

## 0. TL;DR

- One page, two tabs, no admin sidebar. The "admin shell" of the legacy is only the public toolbar + footer + mobile menu around the page; the only navigation into the admin area is the toolbar's user dropdown (already migrated in plp-fend: `features/layout/constants.ts` `USER_MENU`, first item "Mi perfil" → `/admin/perfil`).
- Layout: left card (avatar, "Cambiar avatar", "Bienvenido", full name) + right column (tabs "Datos personales" / "Usuario y contraseña" + the active form). Then the community banner (`<app-banner-cta type="community">`) and the footer.
- Five endpoints (all under `environment.api`, Bearer token added by an interceptor): `GET /profile/`, `POST /profile/info/`, `POST /profile/user/`, `GET /avatars/`, `GET /occupations/`.
- Guard: `AuthGuard` on every `/admin/*` route. **Legacy bug**: it navigates to `/login?return=<url>`, but `/login` is not a route, so the app-level `'**' → ''` sends a guest to the home page (verified on production: `/admin/perfil` ends at `https://www.pasalaposta.com/?return=%2Fadmin%2Fperfil`). The `return` param is never read (login uses the previous URL, see plp-fend 014).
- The form quirks that matter for parity: company block only for `person_type === 2`; the "Otro/Otros" occupation asks for a free text; the document type and number and the user code and alias are disabled but still sent (`getRawValue()`); birth date is `DD/MM/YYYY` masked and sent as `YYYY-MM-DD`; the submit is disabled while the form is invalid.

---

## 1. Routing, guard, SEO, shell

`app/app-routing.module.ts:199-202`: `admin` → lazy `main/modules/admin/admin.module`. `admin.module.ts` (lines 8-20) declares seven children, every one with `canActivate: [AuthGuard]`:

| Path | Title | Status in plp-fend |
|---|---|---|
| `perfil` | `Perfil \| Pasa La Posta` | **this module (021)** |
| `historial-facturacion` | `Historial de facturación \| Pasa La Posta` | unmigrated (menu link only) |
| `recargar-saldo` | `Recargar saldo \| Pasa La Posta` | unmigrated |
| `estado-cuenta` | `Estado de cuenta \| Pasa La Posta` | unmigrated |
| `favoritos` | `Favoritos \| Pasa La Posta` | unmigrated |
| `mis-subastas` | `Mis subastas \| Pasa La Posta` | unmigrated |
| `recuperar-saldo` | `Recargar saldo \| Pasa La Posta` | unmigrated |

Description of all of them: `Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.` (route `data`, applied client-side by `AppComponent.initSeoMeta()`). There is no robots meta; the migrated site's `app/robots.ts` already has `disallow: /admin`.

Inside the profile module (`profile/index.module.ts`): `'' → AdminProfileComponent` (resolver `UserProfileService`, which resolves nothing) and `'**' → redirect 'editar'` (a redirect to a path that itself matches `'**'`: dead/looping route; unknown sub-paths such as `/admin/perfil/x` are not a feature to migrate).

`AuthGuard` (`main/core/guards/auth.guard.ts`): `commonService.isLogged()` = `!!localStorage token`; if not, `router.navigate(['/login'], { queryParams: { return: state.url } })` and `false`. Auth in the legacy lives in `localStorage` (`token`, `user`); plp-fend keeps it in httpOnly cookies (014).

Shell (`profile/index.component.html`): `<app-toolbar>` → `<section class="profile-edit">` → `<app-banner-cta type="community">` → `<app-footer>` → `<app-menu-mobile>`. Same shell as any public page: plp-fend's `SiteHeader` / `SiteFooter` / `WhatsappWidget` and `BannerCta variant="community"`. No sidebar, no breadcrumb, no countdown (the commented `app-countdown` is dead).

Entry points: toolbar user dropdown "Mi perfil" (desktop and mobile), already migrated. The other six dropdown links stay unmigrated: they keep pointing to `/admin/...` (404 today).

---

## 2. Page structure and copy (Spanish, verbatim)

```
profile-edit  (%section__wrapper, min-height 70vh, display flex)
└─ __content  (max-width 888, margin-inline auto, padding-top/bottom 24 → 80 at lg; flex + gap 24 at lg)
   ├─ .left   (mb 24; at lg: width/min-width 227, mb auto)
   │  └─ profile-sidebar card
   └─ .right  (flex 1 at lg)
      ├─ ul.ngx-tabs      → "Datos personales" | "Usuario y contraseña"
      └─ .right__forms    (padding-top 32) → form of the active tab
```

### 2.1 Sidebar card (`components/sidebar`)

- Card: radius 16, `1px solid #ecedf2` (`--brd-primary-on`), padding `32px 13px` (24px 13px from lg), text centered.
- Avatar `<img>` 100×100, circle, background `--black` (#212121), `alt=""`, margin-bottom 7. While the profile is loading: a 100px circular skeleton.
- Link-like `role="button"` "Cambiar avatar": 12px/133%, colour `#2556f0`, underline, pointer, margin-bottom 32. Opens the avatar dialog.
- "Bienvenido": 12px/133%, margin-bottom 4.
- Full name `h3` (`first_name last_name`): 14px/150%, weight 500. While loading: a 20px-high full-width skeleton.
- Default avatar when the profile has none: `/assets/images/avatar.png` (plp-fend: `/images/avatars/avatar.png`).

### 2.2 Tabs (`ul.ngx-tabs`, global `_components.scss:240-278`)

- Flex row, `border-bottom: 1px solid #ecedf2`, `overflow: auto`. Each tab: 14px/150% weight 500, `#545c75`, padding `8px 16px`, pointer; the active one `#2556f0` with a 3px pill underline at the bottom (the underline is transparent below `lg`).
- Titles: `Datos personales` (id 1, fragment `#datos`), `Usuario y contraseña` (id 2, fragment `#contrasenia`).
- The tab is stored in the URL fragment: clicking navigates to `#datos` / `#contrasenia` (a history entry); on init and on every fragment change: `#contrasenia` → tab 2, anything else → tab 1.
- Forms are mounted with `*ngIf` (the inactive form is destroyed, so its typed values are lost when switching tabs).

### 2.3 Tab 1 — `app-profile-edit-form` ("Datos personales")

Wrapper `.steps-form` blocks (global styles: header padding-bottom 24; title `headline-small-m` 18px/133% weight 500, from lg `headline-medium` 28px/128.5% -0.25px; subtitle `body-small` 12px `#545c75` justified, from lg `body-medium` 14px/142%; footer padding-top 24 → 40 at lg; `.divided-field` is a 2-column grid (gap 16, 24 from lg, padding-bottom 4) from `md` and stacked below).

Block 1 — title "Ingresa tus datos", subtitle "Esta información será almacenada en la base de datos de Pasa La Posta."

| Row | Left | Right |
|---|---|---|
| 1 | Nombres (`first_name`) | Apellidos (`last_name`) |
| 2 | Tipo de documento (`document_type`, select, **disabled**) | Nro. Documento (`document_number`, `type=number`, **disabled**) |
| 3 | Fecha de nacimiento (`birth_date`, mask `00/00/0000`, placeholder `dd/mm/yyyy`, label always floated) | Teléfono (`cell_phone`, `type=number`) |
| 4 | Correo electrónico (`email`, lowercased as typed via `appLowercase`) | Ocupación (`occupation`, select) |
| 5 (only when the occupation is "Otro/Otros") | Especifica tu ocupación (`occupation_other`) | — |

Block 2 (only when `user.person_type === 2`) — title "Información de la empresa", subtitle "Registra los datos de la empresa."

| Row | Left | Right |
|---|---|---|
| 1 | Razón Social (`business_name`) | RUC (`business_number`, `type=number`) |
| 2 (single field, full width) | Dirección (`business_address`) | — |

Footer: one pill button `btn-primary rounded-full` (padding-inline 23; from `< lg` pushed right with `margin-left: auto`; padding-top 12 extra from the component). Initial label "Guardar datos"; while sending "Procesando..."; afterwards (success or failure) "Guardar cambios". `disabled` when `!form.valid || loading`. A full-form spinner mask (`.mask-loader`) covers the form while `loading`.

Validations (Angular `Validators`), and messages actually rendered:

| Field | Rules | Message shown |
|---|---|---|
| `first_name`, `last_name` | required | none (field turns red when touched) |
| `document_type`, `document_number` | disabled → never invalid | — |
| `birth_date` | required + `DateValidator.dateVaidator` = `moment(v, 'DD/MM/YYYY', true).isValid()` (strict; empty passes this validator) | shown only when invalid AND touched: `(*) Campo requerido.` (required) / `(*) Formato no válido (DD/MM/YYYY).` (format). **No age rule** (`ageValidator` exists but is not used here) |
| `cell_phone` | required | none |
| `occupation` | required | `(*) Campo requerido.` |
| `occupation_other` | required only while the selected occupation is "otro"/"otros" (normalised: trim, lowercase, accents stripped); cleared and emptied otherwise | `(*) Campo requerido.` |
| `email` | required + `AppUtils.emailRegex()` (same regex as `shared/lib/form-rules` `EMAIL_PATTERN`) | none |
| `business_name`, `business_number`, `business_address` | required only when `person_type === 2` (validators added in `ngOnChanges`) | none |

Occupation options: `GET /occupations/` mapped `{label: name|label|occupation, value: Number(id|value)}`; entries without label or numeric value are dropped; if the list is empty or the call fails the component **keeps a hard-coded fallback** (Estudiante 1, Empleado 2, Independiente 3, Comerciante 4, Hogar 5, Otros 999999 — ids that do not exist in the backend; production returns 15 occupations, "Otro" is id 3).

Loading the user into the form (`ngOnChanges`): `birth_date` → `moment(v).format('DD/MM/YYYY')`; then the occupation is resolved by `applyOccupationMatch()`, in this order:
1. `occupation_other` non-blank → select the "Otro/Otros" option (if any) and fill `occupation_other`.
2. `occupation` is a number matching an option id → that option.
3. `occupation` is a string equal (normalised) to an option's label → that option.
4. Otherwise → select "Otro/Otros" and put the raw value in `occupation_other`.
It re-runs when the occupations arrive. Empty/null raw occupation → nothing selected.

Submit (`save()`), when valid and not loading:
- payload = `form.getRawValue()` (so the disabled `document_type` and `document_number` **are sent**, plus `first_name, last_name, birth_date, cell_phone, occupation, occupation_other, email, business_name, business_number, business_address`);
- `birth_date` → `YYYY-MM-DD`; `occupation` → `Number`; `occupation_other` removed unless the occupation is "otro";
- `POST /profile/info/` with that JSON.
- Success: `userEvent.emit(response)` → the page updates only `first_name` and `last_name` (sidebar name); snackbar `Datos actualizados` with action `OK`.
- Error: HTTP 400 → `AppUtils.showErrors(err.error)` = first message of the first field; otherwise the snackbar `Error al activar cuenta.` (copy-paste from another form; nonsensical here).
- Snackbar (`AlertService.show(message, title='Error')`): Material snackbar, top, duration 100000 ms, action button = `title`.

### 2.4 Tab 2 — `app-profile-edit-account` ("Usuario y contraseña")

One `.steps-form` block. Title "Usuario y contraseña", subtitle "Esta información será almacenada en la base de datos de Pasa La Posta. En caso de ser una empresa, registrar la información de la persona de contacto."

| Row | Left | Right |
|---|---|---|
| 1 | Código de usuario (`user_code`, **disabled**) | Seudónimo (`user_alias`, **disabled**) |
| 2 | Contraseña actual (`old_password`) | Nueva contraseña (`new_password`) |

Password fields: type toggled by an eye suffix (same icons as `shared/components/fields/password-field`), lock prefix, `maxlength=32`, hint `{n} / 32` (with spaces). Validators: `old_password` required; `new_password` required, min 6, max 32. No `mat-error` is rendered for either (they only turn red). `user_code`/`user_alias` are required-but-disabled.

Footer button "Guardar cambios"; while sending "Procesando..."; disabled when `!form.valid || loading`; spinner mask while loading.

Submit: `POST /profile/user/` with `form.getRawValue()` = `{ user_code, user_alias, old_password, new_password }` (disabled fields are included). Success: snackbar `Datos actualizados` / `OK`; **the password fields are not cleared**. Error: 400 → first message of the first field; else `Error al activar cuenta.`.

### 2.5 Avatar dialog (`components/modal`)

- `MatDialog`, width 450px, `panelClass app-profile-avatar-dialog`. Header row: `h1` "Avatars" (18px/133% weight 500) and a round close icon (24px SVG; closes with `false`). Content: `ul.list-avatar`: flex-wrap of items with 5px padding, 2 per row (`flex: 1 1 50%`) and 3 per row from `sm`; each item is a button-like box with 2px border `rgba(145,139,139,.5)` (dark `#212121` on hover), radius 8, background `#212121`, image min 122×122.
- On open: `GET /avatars/` with an artificial `delay(500)`; while loading, 9 square skeletons 117×117 are shown.
- Picking an avatar closes the dialog returning `{id, image, name}`. The sidebar then (a) sets the new image immediately (optimistic), (b) `POST /profile/info/` with `{ avatar: id }`, and (c) on success reads `{avatar}` from the response and writes it into the stored `user` (`localStorage.user.avatar`), which the toolbar reads. **A failure is silent** (unhandled rejection) and leaves the optimistic image.

---

## 3. Data layer

Base URL `environment.api` (`https://api.pasalaposta.com/api`); `ApiService` (`main/core/services/api/api.service.ts`): `profile.uri()` = `/profile/`, `avatars.uri()` = `/avatars/`, `occupations.uri()` = `/occupations/`. Every request carries `Authorization: Bearer <token>` (interceptor); an interceptor 403 → logout (014 R10, already modelled in `core/auth`).

| Call | Verb / URL | Body / query | Response (legacy `User` model + observations) |
|---|---|---|---|
| `info()` | `GET /profile/` | — | object: `avatar` (URL or missing), `birth_date` (parsed by `moment(v)`; ISO `YYYY-MM-DD` assumed), `business_address`, `business_name`, `business_number`, `cell_phone`, `occupation` (id, label or free text — the legacy tolerates all three), `occupation_other`, `document_number`, `document_type` (id), `document_types` (`[{id,name}]`, the select's options), `email`, `first_name`, `last_name`, `person_type` (1 natural / 2 company), `user_alias`, `user_code` |
| `update(data)` | `POST /profile/info/` | tab-1 payload (§2.3) or `{avatar: id}` | success returns at least `first_name`, `last_name` (tab 1) or `avatar` (avatar) — used by the client |
| `account(data)` | `POST /profile/user/` | `{user_code, user_alias, old_password, new_password}` | response ignored |
| `avatars()` | `GET /avatars/` | — | public; verified 2026-09-25: `[{"id":1,"name":"1","image":"https://plp-statics.s3.amazonaws.com/avatars/1.jpg"}, …]` (2326 bytes, nginx, `content-type: application/json`) |
| `occupations()` | `GET /occupations/` | — | public; verified: `[{"id":7,"name":"Administrador"}, … {"id":3,"name":"Otro"} …]` (15 items; duplicates in name exist: "Docente" ids 10 and 11) |

`GET /profile/` without a token: `403 {"detail":"Las credenciales de autenticación no se proveyeron."}` (verified). Error bodies of the two POSTs are DRF field maps (`{field: [message]}`), first message shown (same as `firstErrorMessage` in `shared/lib/submit-errors`).

Local persistence: none besides the token/user in `localStorage` (the avatar write-back above).

---

## 4. Migration mapping (existing plp-fend pieces)

| Legacy | plp-fend |
|---|---|
| toolbar / footer / mobile menu | `features/layout` (`SiteHeader`, `SiteFooter`, `WhatsappWidget`), already migrated |
| `app-banner-cta type="community"` | `shared/components/banner-cta` `variant="community"` |
| `mat-form-field outline` input/select/password | `shared/components/fields/outlined-field`, `outlined-select` (needs a `disabled` option), `password-field` (the reset page already prints `n / 32` via `counterSeparator`) |
| `AlertService` snackbar | `sonner` `toast` (as 013/014) |
| `MatDialog` | `components/ui/dialog` (Base UI) |
| `ngx-skeleton-loader` | `components/ui/skeleton` |
| maskito date mask | `react-imask` (`features/register` birth date) |
| `DateValidator`, occupation "otro" match | `features/register/lib/birth-date.ts`, `lib/occupation.ts` (same rules) |
| `AuthGuard` + `localStorage token` | httpOnly cookie session (`core/auth`), guarded by `proxy.ts` (optimistic) and by the page (authoritative) |
| `localStorage.user.avatar` write-back | `saveSession` with the new `avatarUrl` (Server Action) + header session query update |
| API modes | `AUTH_API_MODE=live` gates the real API (a mock token must never reach it); this module adds `PROFILE_API_MODE` following the `AUCTIONS_API_MODE` pattern |

---

## 5. Unknowns, risks, legacy bugs

1. **Authenticated payloads were not observed** (no credentials). Response shapes of `GET /profile/` and of the two POSTs are inferred from the legacy code; the mapper must be lenient (missing fields, `occupation` as id/label/free text, `birth_date` in another format, `avatar` null). Before enabling `PROFILE_API_MODE=live` a maintainer must compare one real response.
2. `POST /profile/info/` accepts both the full form and `{avatar}`; whether the backend tolerates the full payload **including the disabled `document_type`/`document_number`** is assumed from the legacy (it sends them). Keep the same keys.
3. **Guest redirect bug** (§0/§1): legacy sends guests to the home page. plp-fend redirects to `/auth/login?returnUrl=<path>`; that needs the login to honour a validated `returnUrl` (014 ignored the query, as Angular; amendment required and open-redirect safe).
4. `Error al activar cuenta.` is a wrong message for a profile save; `ocupation` fallback list has ids that do not exist in the backend (saving one would corrupt data); the password fields keep their values after a successful change; the avatar failure is silent; the price of an extra 500 ms `delay()` on `/avatars/` is artificial. Decisions on each go to the spec's Clarifications.
5. `type=number` on phone/document/RUC lets `e`, `.`, `-` through and drops leading zeros; parity vs correctness is a spec decision.
6. Tab persistence: fragments `#datos` / `#contrasenia`; not shareable to the server (fragment) — the page must be a client-driven tab over server-loaded data.
7. Snackbar duration 100000 ms and an action button "OK"/"Error" as the label (an "Error" button on error): not reproduced literally.
8. `/admin/*` children other than `perfil` are unmigrated: the toolbar links stay and 404 (already true today). With the new guard, guests hitting them are redirected to login first.
9. The avatar images are on `plp-statics.s3.amazonaws.com` (not in `next.config` `images.remotePatterns`): render with `unoptimized` as the header does, or add the host.
10. Parity at 1440/1024/768/375 against production is possible only for the guest redirect and for the shell; the authenticated page can only be checked against the legacy SCSS numbers recorded above.
