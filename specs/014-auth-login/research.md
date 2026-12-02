# Research: Auth — login, session and logged-in header

**Feature**: `014-auth-login` | **Date**: 2026-09-24

Reuses what 005–013 already decided: the replicated `mat-form-field
outline` (`shared/components/fields`), the shared reCAPTCHA wrapper and its
E2E stub, `RecaptchaError`, `firstErrorMessage`, `form-rules`, the `sonner`
toast for Angular's `AlertService`, the mock backend per env variable
(`*_SUBMIT_MODE`), `StandaloneHeader`/`Thanks` for thank-you pages, Angular's
breakpoints as arbitrary `min-[…px]:` variants, no `loading.tsx`, builds on
port 3100 only. Only what is new or different is recorded here.

**Sources**:
- Angular (`/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend`):
  `app-routing.module.ts` (`auth` lazy route),
  `main/modules/front/auth/**` (`index.module.ts`, `login`, `forgot-password`,
  `reset-password`, their `thank` pages and `components/form/**`),
  `main/core/services/{auth,common,url}.service.ts`,
  `main/core/interceptors/http.token.interceptor.ts`,
  `main/core/guards/{auth,no-auth}.guard.ts`,
  `main/core/services/api/api.service.ts` (`login` = `${api}/auth/`,
  `logout` = `${api}/auth/logout/`, `billing` = `${api}/billing/`,
  `forgotPassword` = `${api}/password_reset/`, `changePassword` =
  `${api}/password_reset/confirm/`), `layout/components/toolbar/**`
  (logged-in block, `USER_MENU`, zero-balance tooltip), `layout/components/menu-mobile/**`,
  `@core/utils/{index,confirm-password}.ts`, `@core/scss/**` (buttons,
  typography, `.tooltip`, `.mat-mdc-menu-panel`), `app.module.ts`
  (`LOCALE_ID = es-PE`), `core.module.ts` (`ngx-webstorage` prefix
  `pasalaposta-storage.`).
- Production survey (Playwright, 1440/1024/768/375; every non-GET request
  aborted): `/auth/login`, `/auth/forgot-password`,
  `/auth/reset-password?token=abc`, both `gracias` pages; the home page
  with a **client-side fake session** (see R11) to measure the logged-in
  header, the open dropdown and the zero-balance tooltip.

## R1. Routes (production paths, not `/ingresar`)

Production's "Ingresar" button links to **`/auth/login`**; `/ingresar` does
not exist there (it falls into Angular's wildcard and lands on the home).
The Next header's `/ingresar` (module `002`) was an assumption. Every other
place that sends people to the login keeps the Angular paths: the auctions
redirect to `/auth/login`, the FAQ links `/auth/forgot-password` (module
`008`) and the backend's password-reset email links
`/auth/reset-password?token=…`. So the routes are production's:

| Route | File | Notes |
|---|---|---|
| `/auth/login` | `app/(standalone)/auth/login/page.tsx` | Login |
| `/auth/forgot-password` | `app/(standalone)/auth/forgot-password/page.tsx` | Same Angular module (see R2) |
| `/auth/forgot-password/gracias` | `app/(standalone)/auth/forgot-password/gracias/page.tsx` | `Thanks` |
| `/auth/reset-password` | `app/(standalone)/auth/reset-password/page.tsx` | `?token=` from the email |
| `/auth/reset-password/gracias` | `app/(standalone)/auth/reset-password/gracias/page.tsx` | `Thanks` |
| `/auth`, `/auth/<unknown>` | `next.config.ts` → `/auth/login` (307) | Angular's child `**` → `login` |
| `/ingresar` | `next.config.ts` → `/auth/login` (307) | Compatibility for the old Next link |

- The header's "Ingresar" now links `/auth/login`.
- The pages are **standalone** in production (no site header, footer or
  WhatsApp widget): `app/(standalone)`.
- Deeper unknown paths (`/auth/login/x`) 404 instead of going to the login
  (negligible, as `013` R1).

## R2. Scope: the whole Angular `AuthModule`

`forgot-password` and `reset-password` (with their thank-you pages) are
declared in the **same** Angular module as `login` (`auth/index.module.ts`),
so they are migrated here, as the brief asks. `AuthenticationService`
(`core/auth/authentication.service.ts`) is an empty stub — nothing to port.

Out of scope, recorded as follow-ups:
- The **profile-required modal** (`toolbar/profile-required-modal`): opens
  after login when `missing_fields` has a `true` and **submits profile
  data** — a profile-edit form that belongs to the admin/profile module.
- `/admin/*` pages (the dropdown targets) and their `AuthGuard`: the links
  keep production's paths; the pages 404 until the admin module exists.
- Live auction/sealed-envelope flows that call `/auth/login` on 401.

## R3. Session design (Next 16, no Cache Components)

The project does not enable `cacheComponents`; every page is static or ISR.
Reading `cookies()` anywhere in a layout or page opts the **whole route**
into dynamic rendering (`node_modules/next/dist/docs/01-app/03-api-reference/04-functions/cookies.md`),
and without Cache Components a `<Suspense>` boundary does not keep the rest
prerendered (Partial Prerendering needs Cache Components —
`02-guides/public-static-pages.md`). Turning `cacheComponents` on is a
cross-module change (segment `revalidate` configs, every `loading.tsx`), not
this module's call. Therefore:

1. **Token storage** (constitution V): the API's `access_token` lives in an
   `httpOnly`, `Secure` (production builds), `SameSite=Lax`, `Path=/`
   cookie **`plp_session`**, together with the three display fields the
   header needs (`user_alias`, `user_code`, `avatar`) — base64url JSON.
   Never readable by client JS; never sent to the browser in a response body.
2. **Hint cookie** **`plp_signed_in=1`**: readable, no data, same lifetime.
   Only used to avoid a guest-button flash (point 5).
3. **Writes** happen only in Server Actions (`login`, `logout`), the only
   place Next lets code set cookies besides Route Handlers.
4. **Reads for the header**: a Route Handler `GET /api/auth/session` reads
   the cookie on the server, fetches the balance (`GET /billing/balance/`
   with `Authorization: Bearer`, `cache: "no-store"` — constitution VI
   forbids caching balance) and answers a **view** without the token:
   `{ status: "guest" }` or `{ status: "authenticated", user, balance }`.
   The header is a Client Component island (`HeaderSession`) that queries it
   with TanStack Query (constitution I/IV). Pages stay static.
5. **No flash**: static HTML always contains the guest buttons. A tiny
   inline script placed right after the session container (the
   "preventing flash before hydration" pattern,
   `02-guides/preventing-flash-before-hydration.md`) marks it
   `data-signed-in` when the hint cookie exists, before first paint; CSS then
   hides the guest buttons and shows a skeleton of the user block until the
   query resolves. Client-side navigations read the cookie synchronously
   (`useSyncExternalStore`, server snapshot `false`).
6. **Expiry**: Angular keeps the token until logout or a 403. The token
   format is not documented (a JWT is assumed only if it decodes): the cookie
   lives until the JWT's `exp` when present, otherwise 30 days. A 401/403 on
   the balance request (Angular's `HttpTokenInterceptor` →
   `failedRequestCode()`) **invalidates the session**: the Route Handler
   deletes both cookies and answers `guest` (constitution IV). The API
   exposes no refresh endpoint, so there is no refresh.
7. **Logout** (`toolbar.closeSession`): a Server Action calls
   `GET /auth/logout/` with the Bearer token (errors ignored, as Angular's
   `.catch(() => this.logout())`), deletes both cookies; the client sets the
   session query to `guest` and navigates to `/`.
8. **Guest-only guard** (constitution V, "invertida para `/(public)/auth`"):
   `proxy.ts` redirects `/auth/login`, `/auth/forgot-password` and
   `/auth/reset-password` to `/` when `plp_session` exists (an optimistic
   cookie check, as the Next auth guide recommends for Proxy). Angular
   defines `NoAuthGuard` (→ `/admin/perfil`) but never applies it; the
   target is `/` because `/admin/perfil` is not migrated yet (open question).
   The thank-you pages stay open.

Rejected: token in `localStorage` (constitution V); reading `cookies()` in
`app/(public)/layout.tsx` (every public page dynamic, ISR lost); enabling
Cache Components (cross-module); a readable cookie with the token.

## R4. Where the code lives

- **`core/auth/`** (constitution V/II: `core/` hosts auth, and
  `features/layout` and `features/auth` cannot import each other): cookie
  names and codec, server-only session read/write, the API adapter for
  login/logout/balance with its mock backend, the mode switch, the session
  view builder used by the Route Handler, the `logout` Server Action, the
  client `useSession` hook and the return-URL tracker.
- **`features/auth/`**: pages' components (split layout, login, forgot and
  reset forms), schemas, constants and the Server Actions `login`,
  `requestPasswordReset`, `confirmPasswordReset`.
- **`features/layout/`**: `HeaderSession` (guest / skeleton / user),
  `UserMenu` (dropdown), `BalanceTooltip`, balance formatter, `USER_MENU`.
- **`app/api/auth/session/route.ts`**: the Route Handler (routes only).
- **`shared/components/fields/password-field.tsx`**: the password field is
  promoted from `features/register` (second consumer), with `maxLength`
  (32 login/register, 10 reset) and a hint format (`n/32` register,
  `n / 32` login and reset, as each production form prints it).

## R5. Mock backend and `AUTH_API_MODE`

Outside production nothing reaches the real auth API: only
`AUTH_API_MODE=live` sends login, logout, balance and password-reset
requests to `api.pasalaposta.com`; any other value (or none) uses a
deterministic server-side mock. The E2E and the user's dev server therefore
log in with any credentials and see a fake user (`postor | 100001`,
`Saldo USD 1,234.5`). Reserved identifiers (same `.test` domain as
005/006/011/013):

| Identifier | Login | Forgot password |
|---|---|---|
| `rechazo@pasalaposta.test` | 400 `{ non_field_errors: ["No puede iniciar sesión con las credenciales proporcionadas."] }` | 400 `{ email: [...] }` → thanks (no info leak, as Angular) |
| `error@pasalaposta.test` | 500 | 500 |
| `bloqueado@pasalaposta.test` | — | 400 `{ message: "Demasiados intentos. Intenta más tarde." }` → toast |
| `saldo-cero@pasalaposta.test` | ok, balance 0 (tooltip) | — |
| `sesion-expirada@pasalaposta.test` | ok, balance answers 403 (invalidation) | — |
| anything else | ok, balance 1234.5 | 200 |

Reset confirm: token `token-invalido` → 400 `{ token: ["El enlace ya no es válido."] }`;
`token-error` → 500; any other → 200. The reCAPTCHA token is not verified by
the mock. The 400 copy for bad credentials is an assumption (DRF's Spanish
default); the real one could not be observed (R11).

## R6. Login form (production behavior)

- Fields: "Seudónimo / correo electrónico" (`email`, required, **no** email
  pattern, **not** lowercased) and "Contraseña" (required, max 32, lock
  prefix, eye toggle, hint `n / 32`), reCAPTCHA (required).
- No field message: an empty touched field only turns red (Material
  outline). The reCAPTCHA shows "(*) Campo requerido." once touched and
  empty (after expiry or a reset).
- The submit is **disabled until the form is valid** (`[disabled]="!form.valid || loading"`),
  so there is no "empty submit" flow. While sending: "Procesando..." and a
  white 80 % mask with a 40px spinner over the form.
- Success: navigate to the previous in-app URL (Angular's `UrlService`
  `previousUrl`), `/` when there is none; `/auth/forgot-password` maps to `/`
  (and here any `/auth/*` page, to avoid bouncing into the guard). The
  `?returnUrl=` query some auction pages add is ignored, as Angular does
  (also avoids an open redirect). The previous URL is tracked client-side by
  a tiny store fed from `app/providers.tsx`; only same-origin paths starting
  with a single `/` are accepted.
- Failure: 400 → first field message (Angular `AppUtils.showErrors`);
  anything else → "Error al procesar datos". Toast (`sonner`) instead of the
  snackbar; the data stays, the reCAPTCHA resets.
- Links: "¿Olvidaste tu contraseña?" → `/auth/forgot-password`; "¿No tienes
  una cuenta? Regístrate" → `/registrarse`.

## R7. Forgot and reset (production behavior)

- Forgot: "Recuperar contraseña"; one field (same label) lowercased, required
  + Angular's email regex; messages "(*) Campo requerido" / "(*) No es un
  correo válido" (no final dot); button "Enviar" disabled until valid;
  success **or** a 400 carrying `email` → `/auth/forgot-password/gracias`;
  another 400 → its `message` (fallback generic); else generic toast. Link
  "Iniciar sesión".
- Reset: "Cambiar contraseña"; token from `?token=` (form invalid without
  it, as Angular — the button never enables); "Nueva contraseña" (required,
  min 6, max 10; "(*) Campo requerido." / "La contraseña debe tener al menos
  6 caracteres") and "Confirmar contraseña" (required → "(*) Confirmar
  contraseña.", shorter than 6 or different → "Las contraseñas no
  coinciden."); hints `n / 10`; button "Guardar cambios"; payload
  `{ token, password, confirm_password }`; success →
  `/auth/reset-password/gracias`; 400 → first message; else generic.
- Thank-you copy (static in Angular): "GRACIAS" +
  forgot: "Si existe una cuenta registrada con tu correo, te hemos enviado un
  enlace para cambiar tu contraseña. Revisa tu bandeja de entrada o la
  carpeta de spam." / reset: "El cambio de tu contraseña se realizó con
  éxito. Ya puedes iniciar sesión." — rendered by the shared `Thanks`.

## R8. Layout measurements (production)

Split layout `.auth-layout`: content column `flex:1`, `min-height:100vh`,
padding 16px (from 992px `padding-left:40px`); brand column `display:none`
until 992px, then 49 % wide with `bg-auth-desktop.jpg` `object-fit:cover`.
The form column is 432px max, centered with `margin:auto` (vertically too).

| Piece | <992 | 992–1199 | 1200–1399 | ≥1400 |
|---|---|---|---|---|
| Logo | 74px, +16px below (+4px line gap) | 74 | 90 | 90, +24px below |
| Title (`h1`, Angular `h2`) | 28px/35.84 500, −0.25px | 28 | 36px/1.222 500 | 45px/52px 500 |
| Header padding-bottom | 24 | 24 | 24 | 32 |
| Subtitle | 14px/1.42 `#545c75`, 8px top | 14px/21px | 14/21 | 14/21 |
| reCAPTCHA top padding | 4px | 0 | 0 | 0 |
| Login footer top | 24 | 24 | 24 | 32 |

Login footer: button 45px (pill, `#2556f0`, disabled `#d6d8e1`), 12px gaps,
"¿Olvidaste…" a 45px `btn-link` (14px/21px 500 blue, underline offset 3),
account line 14px/19.88. Forgot footer: 20px top, 16px gap. Reset footer:
4px top (20px from 992px), 16px gap. Fields are the shared outlined fields
(56px + 22px subscript). Only the desktop image is copied: the mobile one is
never visible (the brand column is hidden below 992px).

## R9. Logged-in header (production, measured)

- Right area (all widths): 40px round avatar (API `avatar`, fallback
  `/images/avatars/6.png`), 16px gap, a text column (name
  `"<alias> | <code>"` 14px/21px 500 `#23252e`; "Saldo USD <n>" 12px/15.96
  `#545c75`), 16px gap, a 30×31 round chevron (1px `#ecedf2` border, 4px
  padding, 20×21 icon `#324054`). The whole block is the trigger.
- Balance format: Angular `number` pipe, `es-PE` → `Intl.NumberFormat("es-PE", { maximumFractionDigits: 3 })`
  (`1,234.5`, `1,234,567.891`, `0`). DRF decimals may come as strings.
- Dropdown (Material `mat-menu`): opens 8px below the trigger, aligned to
  its left edge; 200px min / 280px max, 16px radius, white, Material
  elevation-8 shadow, 20px padding; seven links 40px tall (8px + 24px line,
  14px, 0.5px tracking, black) and a 40px blue pill "Cerrar sesión" (5px top
  margin). The decorative `.up` triangle is white on white inside the panel —
  invisible, not ported. Items and routes (`toolbar/data.ts`, copy as is):
  Mi perfil `/admin/perfil`, Mis estado de cuenta `/admin/estado-cuenta/listado`,
  Recargar saldo `/admin/recargar-saldo`, Recuperar saldo `/admin/recuperar-saldo`,
  Facturación `/admin/historial-facturacion`, Mis subastas `/admin/mis-subastas`,
  Mis favoritos `/admin/favoritos`.
- Zero-balance tooltip: when the fetched balance is exactly 0 and the
  visitor has not dismissed it: a 200px blue (`#2556f0`) box, 10px 25px
  padding, 5px radius, centered under the block (top `100% + 5px`, then
  `translateY(0.5em)`), a 10px triangle on top, "No tienes saldo. / Recarga
  aquí." with "aquí." lime (`#e1fe2f`) linking `/admin/recargar-saldo`, and
  a lime 15px close icon (top/right 5px). The dismissal is remembered in
  `localStorage` (a UI preference, not session data — constitution V only
  bans auth data there).
- Mobile menu: Angular's `app-menu-mobile` has **no** session entries; the
  mobile header shows the same right block. So the logged-in state on
  mobile is the header's right area (guest buttons, including "¡Regístrate
  ya!", replaced by the user block), and the hamburger overlay is unchanged.

## R10. Accessibility and semantics

- The page title is an `h1` (Angular uses `h2` with no `h1`); same styles.
- The dropdown uses Base UI `Menu` (the project's shadcn/Base UI stack):
  keyboard, focus return, Escape and outside click, as `mat-menu`.
- The tooltip's close is a `<button aria-label="Cerrar aviso">` placed
  beside (not inside) the menu trigger (no nested interactive content).

## R11. Production login could not be exercised

The API rejects a login without a valid reCAPTCHA token
(`POST /auth/` → 400 `{"recaptcha":["Este campo es requerido."]}`, one
attempt, no session created). A headless browser cannot solve the widget,
and further automated attempts with the test credentials were blocked by the
environment's permission policy. Consequences:
- The logged-in header and dropdown were measured on production with a
  **client-side fake session**: Playwright seeded Angular's
  `localStorage` (`pasalaposta-storage.token`/`.user`, fake values, no real
  token), answered `GET /billing/balance/` locally, stripped the fake
  `Authorization` header from every other request and aborted every non-GET.
  Nothing reached the account; the rendering is production's own code.
- The real login response shape and the bad-credentials copy are taken from
  the Angular code (`authentication/index.component.ts`) and assumed for the
  mock (R5). Token format/expiry unknown (R3.6).
- The opt-in real-login E2E (`e2e/auth-login-live.spec.ts`) is skipped unless
  `E2E_LOGIN_EMAIL`, `E2E_LOGIN_PASSWORD` **and** `E2E_LIVE_LOGIN=1` are
  set; it runs headed and waits for a human to solve the reCAPTCHA, then
  only checks the header and logs out.

## R12. `home-account-activation` E2E (pre-existing failures)

It belongs to `001` (home `?activated=<token>`), not to login: the
activation is a **Server Action** (`features/home/actions.ts` →
`POST /activate` from the server), but the spec mocks `**/activate` with
`page.route`, which only intercepts browser requests. Fixing it needs a
server-side mock mode for the activation (a `001` change). Left as is.
