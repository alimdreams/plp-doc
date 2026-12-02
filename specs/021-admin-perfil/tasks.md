# Tasks: Mi perfil (`/admin/perfil`)

**Input**: `specs/021-admin-perfil/` (plan, spec, research, data-model, contracts, quickstart)

**Tests**: MANDATORY, strict TDD. Every implementation task is preceded by a test task that MUST be run and seen failing (red) before the implementation (green). Test files live in `__tests__/` next to the code.

**Format**: `- [ ] T### [P?] [US?] Description with file path`. `[P]` = different files, no dependency on an incomplete task.

**Rules**: no commits, no branches; servers only on `:3600` (stop by PID, never `pkill`); use `bat/rg/fd/sd/eza`, never `cat/grep/find/sed/ls`; English identifiers/comments/tests, Spanish UI copy verbatim from the source map.

## Phase 1: Setup

- [x] T001 Create the empty structure `features/profile/{lib,mocks,components,__tests__}`, `app/(admin)/admin/perfil/__tests__`, `app/api/auth/expired/__tests__`
- [x] T002 [P] Add 9 mock avatar SVGs `public/images/avatars/1.svg` .. `9.svg` (distinct flat colours, 128x128 viewBox)
- [x] T003 Extend the coverage `include` in `vitest.config.ts` with `features/profile/**/*.{ts,tsx}`, `"app/\\(admin\\)/**/*.{ts,tsx}"`, `app/api/auth/**/*.{ts,tsx}` and exclude `features/profile/index.ts`, `features/profile/server.ts`, `features/profile/mocks/fixtures.ts`

## Phase 2: Foundational (blocks all stories)

### Shared promotions

- [x] T004 [P] Move `features/register/__tests__/birth-date.test.ts` to `shared/lib/__tests__/birth-date.test.ts` (update import to `../birth-date`); run: red (module missing)
- [x] T005 Move `features/register/lib/birth-date.ts` to `shared/lib/birth-date.ts`; update every importer (`features/register/schemas.ts`, `lib/submit-payload.ts`, others found with `rg "lib/birth-date"`) to `@shared/lib/birth-date`; T004 green, register tests green
- [x] T006 [P] Move `features/register/__tests__/occupation.test.ts` to `shared/lib/__tests__/occupation.test.ts`; red
- [x] T007 Move `features/register/lib/occupation.ts` to `shared/lib/occupation.ts`; update importers (`rg "lib/occupation"`); T006 green, register tests green
- [x] T008 [P] Add a failing test in `shared/components/__tests__/outlined-select.test.tsx`: `disabled` renders a disabled trigger, keeps the floated label and value, and does not open
- [x] T009 Implement the optional `disabled` prop in `shared/components/fields/outlined-select.tsx` (Select `disabled`, muted colour `text-black/38`); T008 green

### core/auth

- [x] T010 [P] Failing tests in `core/auth/__tests__/return-url.test.tsx` for `safeReturnUrl` (accepts `/admin/perfil`, `/admin/perfil?x=1#a`; rejects `""`, `null`, `https://x`, `//x`, `/\x`, `/auth`, `/auth/login`, `/auth?x`, values with control chars/newlines, length > 2048), `resolveLoginTarget(search, previous)` (safe `returnUrl` wins; unsafe/missing falls back to `resolveReturnUrl(previous)`), and `loginHref(path)` (`/auth/login?returnUrl=%2Fadmin%2Fperfil`; never nests an `/auth/*` path)
- [x] T011 Implement `safeReturnUrl`, `resolveLoginTarget`, `loginHref` in `core/auth/return-url.ts` and add `ADMIN_PATH_PREFIX = "/admin"`, `RETURN_URL_PARAM = "returnUrl"`, `EXPIRED_ENDPOINT = "/api/auth/expired"` to `core/auth/constants.ts`; T010 green
- [x] T012 [P] Failing tests in `features/auth/__tests__/login-form.test.tsx`: after a successful login with `?returnUrl=%2Fadmin%2Fperfil` in `window.location.search` the router pushes `/admin/perfil`; with an unsafe value it pushes the previous-URL fallback
- [x] T013 Update `features/auth/components/login-form.tsx` to call `resolveLoginTarget(window.location.search, previousUrl)` inside `onValid`; T012 green (login page stays static)
- [x] T014 [P] Failing tests in `core/auth/__tests__/use-session.test.tsx` for `setAvatar(url)`: updates only `user.avatarUrl` of an authenticated cached view, leaves a guest view untouched
- [x] T015 Implement `setAvatar` in `core/auth/use-session.ts`; T014 green
- [x] T016 [P] Failing tests `app/api/auth/expired/__tests__/route.test.ts`: GET clears both session cookies and answers a 307 to `/auth/login?returnUrl=<safe value>`; an unsafe `returnUrl` yields a plain `/auth/login`
- [x] T017 Implement `app/api/auth/expired/route.ts` (`dynamic = "force-dynamic"`, `clearSession()`, `NextResponse.redirect`); T016 green
- [x] T018 [P] Failing tests in `core/auth/__tests__/mock-backend.test.ts`: `empresa@pasalaposta.test` logs in with `MOCK_COMPANY_TOKEN`; `mockBalance(MOCK_COMPANY_TOKEN)` is 200 with the mock balance
- [x] T019 Add `MOCK_COMPANY_EMAIL = "empresa@pasalaposta.test"` and `MOCK_COMPANY_TOKEN = "mock-token-company"` to `core/auth/mock-backend.ts` (login map + balance); T018 green
- [x] T020 [P] Failing tests in `core/auth/__tests__/unauthorized.test.ts`: `isUnauthorizedStatus(401|403)` true, others false; `handleUnauthorized()` clears the session cookies
- [x] T021 Implement `core/auth/unauthorized.ts` (`"server-only"`): `isUnauthorizedStatus`, `handleUnauthorized`; T020 green

### features/profile foundations

- [x] T022 [P] Failing tests `features/profile/__tests__/mode.test.ts`: `live` only when `PROFILE_API_MODE=live` AND `AUTH_API_MODE=live` (else false, one warning when live is ignored)
- [x] T023 Implement `features/profile/mode.ts` (`isLiveProfileApi`); T022 green
- [x] T024 [P] Failing tests `features/profile/__tests__/profile-mapper.test.ts`: lenient mapping of a complete payload; missing fields; `occupation` as id / numeric string / name / free text; `birth_date` `1990-05-15` -> `15/05/1990`, an unexpected format -> `""`; `person_type` other than 2 -> 1; `avatar` empty -> `null`; `document_types` invalid items dropped; non-object -> `null`; avatar list mapper drops items without a positive id or non-empty image
- [x] T025 Implement `features/profile/types.ts` (data-model §2) and `features/profile/lib/profile-mapper.ts` (`mapProfile`, `mapAvatars`); T024 green
- [x] T026 [P] Failing tests `features/profile/__tests__/occupation-match.test.ts` (port of the legacy `applyOccupationMatch`): free text first -> "Otro" + text; id match; name match (normalised); otherwise "Otro" with the raw text; empty -> none; no "Otro" option -> null
- [x] T027 Implement `features/profile/lib/occupation-match.ts` (`resolveOccupation`); T026 green
- [x] T028 [P] Failing tests `features/profile/__tests__/schemas.test.ts`: personal schema rules exactly as data-model §4 (trimmed required names max 150; birth date required / strict `DD/MM/YYYY` / no age rule; phone non-empty digits only; email `EMAIL_PATTERN`; occupation positive id; occupationOther required only for other-ids; business fields required only for company, RUC digits; messages `(*) Campo requerido.` / `(*) Formato no válido (DD/MM/YYYY).` / `invalid-only` marker); account schema (old non-empty; new 6..32)
- [x] T029 Implement `features/profile/constants.ts` (paths, copy, limits, MESSAGES, tabs, hashes) and `features/profile/schemas.ts` (`createPersonalSchema`, `accountSchema`, defaults); T028 green
- [x] T030 [P] Failing tests `features/profile/__tests__/payloads.test.ts`: personal payload keys/order, `birth_date` `YYYY-MM-DD`, numeric occupation, `occupation_other` only for other, company keys `""` for natural, echoed disabled `document_type`/`document_number`; account payload `{user_code,user_alias,old_password,new_password}`; avatar payload `{avatar:id}`; email lowercased and texts trimmed
- [x] T031 Implement `features/profile/lib/payloads.ts`; T030 green
- [x] T032 [P] Failing tests `features/profile/__tests__/mock-backend.test.ts`: default and company fixtures, per-token isolation (`mock-token-u-x`), saves persist in memory, avatar change persists, reserved failures (`Rechazo` 400 message, `Error` 500, `incorrecta` 400 message, `error-servidor` 500), unknown/expired token 403, mock avatars are the 9 local SVGs
- [x] T033 Implement `features/profile/mocks/fixtures.ts` and `features/profile/mocks/mock-backend.ts`; T032 green
- [x] T034 [P] Failing tests `features/profile/__tests__/client.test.ts` (mock `@core/http-client` and the mode): `fetchProfile(token)` mock vs live paths, 401/403 -> `unauthorized`, failure/non-object -> `error`; `fetchAvatars()` success/empty/error with tag `profile-avatars`; Bearer header and `no-store` on private calls
- [x] T035 Implement `features/profile/lib/upstream.ts` (bearer, classification) and `features/profile/client.ts` (`fetchProfile`, `fetchAvatars`, `postProfileInfo`, `postProfileUser`); T034 green
- [x] T036 Amend the env table of `.specify/memory/constitution.md` with the `PROFILE_API_MODE` row (research R10), bump to 1.1.9 and update the Sync Impact Report; also add `PROFILE_API_MODE` mention to `env.example`

**Checkpoint**: foundations green; stories can start.

## Phase 3: User Story 1 - See and edit my personal data (P1) MVP

**Goal**: signed-in visitor sees the card and the personal form and saves it.
**Independent test**: mock session, open `/admin/perfil`, change the first name, save, reload.

- [x] T037 [P] [US1] Failing tests `features/profile/__tests__/actions.test.ts` for `updateProfile`: no session -> `unauthenticated`; invalid input -> `unknown`; 400 -> `validation` with the first message; 401/403 -> clears session + `unauthenticated`; success returns names from the response (else submitted); payload sent as data-model §5
- [x] T038 [US1] Implement `updateProfile` in `features/profile/actions.ts` (`"use server"`); T037 green
- [x] T039 [P] [US1] Failing tests `features/profile/__tests__/load-profile-page.test.ts`: success (profile + occupations + avatars in parallel), profile 401 -> `unauthorized`, profile error -> `error`, occupations error/empty -> `error`, avatars error kept as `SectionState.error`
- [x] T040 [US1] Implement `features/profile/server.ts` (`"server-only"`, `loadProfilePage(token)`); T039 green
- [x] T041 [P] [US1] Failing tests `features/profile/__tests__/profile-card.test.tsx`: avatar `<img alt="">` 100px circle with default fallback, "Cambiar avatar" button, "Bienvenido", full name `h3`
- [x] T042 [US1] Implement `components/profile-card.tsx` and `components/profile-layout.ts`; T041 green
- [x] T043 [P] [US1] Failing tests `features/profile/__tests__/personal-form.test.tsx`: prefilled values (birth date masked, occupation resolved), document fields disabled, company block only for personType 2, "Otro" reveals/clears the free text, button disabled while invalid and label sequence "Guardar datos" -> "Procesando..." -> "Guardar cambios", birth date messages, lowercase email, digits-only phone/RUC, success toast "Datos actualizados" and card-name callback, 400 message toast, unknown toast "Error al procesar datos", `unauthenticated` -> router push to `loginHref`, double submit ignored, form mask while pending
- [x] T044 [US1] Implement `components/personal-form.tsx` and `components/form-mask.tsx`; T043 green
- [x] T045 [P] [US1] Failing tests `features/profile/__tests__/profile-error.test.tsx` and `profile-skeleton.test.tsx`: error message + retry button calls `router.refresh`; skeleton renders card + tabs + fields placeholders (aria-busy)
- [x] T046 [US1] Implement `components/profile-error.tsx`, `components/profile-skeleton.tsx`; T045 green
- [x] T047 [P] [US1] Failing tests `features/profile/__tests__/profile-workspace.test.tsx`: renders card + first tab; a saved name updates the card
- [x] T048 [US1] Implement `components/profile-workspace.tsx` (client container holding profile state) and `components/profile-page.tsx` (server container: layout, states, banner slot); T047 green
- [x] T049 [P] [US1] Failing tests `app/(admin)/admin/perfil/__tests__/page.test.tsx`: metadata (title, description, `robots {index:false, follow:false}`, no canonical/OG); no session -> redirect to `loginHref("/admin/perfil")`; `unauthorized` -> redirect to `/api/auth/expired?returnUrl=%2Fadmin%2Fperfil`; error -> error state; success -> workspace
- [x] T050 [US1] Implement `features/profile/metadata.ts`, `features/profile/index.ts`, `app/(admin)/layout.tsx`, `app/(admin)/admin/perfil/page.tsx`, `app/(admin)/admin/perfil/loading.tsx`; T049 green

## Phase 4: User Story 2 - Guests are sent to login and come back (P1)

**Goal**: guard for every `/admin/*` path and honoured `returnUrl`.
**Independent test**: no cookies, open `/admin/perfil`, log in, land on the page.

- [x] T051 [P] [US2] Failing tests in `__tests__/proxy.test.ts`: `/admin/perfil` and `/admin/x?y=1` without cookie -> 307 to `/auth/login?returnUrl=<encoded path+query>`; with cookie -> next; matcher includes `/admin/:path*`; existing cases unchanged
- [x] T052 [US2] Extend `proxy.ts` (admin guard using `loginHref`, matcher) ; T051 green
- [x] T053 [P] [US2] Failing tests in `app/__tests__/sitemap.test.ts` (and `app/__tests__/robots.test.ts` if absent): no `/admin` entry in the sitemap; robots disallows `/admin`
- [x] T054 [US2] Adjust `app/sitemap.ts`/`app/robots.ts` only if T053 fails for a reason other than a missing test; otherwise T053 passes as a regression guard

## Phase 5: User Story 3 - Change my password (P2)

**Goal**: credentials tab.
**Independent test**: change password with mock reserved values.

- [x] T055 [P] [US3] Failing tests in `features/profile/__tests__/actions.test.ts` for `changePassword` (same matrix as T037; payload data-model §5)
- [x] T056 [US3] Implement `changePassword` in `features/profile/actions.ts`; T055 green
- [x] T057 [P] [US3] Failing tests `features/profile/__tests__/account-form.test.tsx`: code/alias disabled and prefilled; both password fields empty; button disabled until old non-empty and new 6..32; eye toggles; `n / 32` counter; label sequence; success toast + fields cleared; 400 message; unknown; unauthenticated redirect; red-only errors (no message)
- [x] T058 [US3] Implement `components/account-form.tsx` (PasswordField with `counterSeparator=" / "`, `autoComplete` current/new); T057 green

## Phase 6: User Story 4 - Change my avatar (P2)

**Goal**: avatar dialog with optimistic update and rollback.
**Independent test**: pick an avatar; card and header change; reload keeps it.

- [x] T059 [P] [US4] Failing tests in `features/profile/__tests__/actions.test.ts` for `selectAvatar`: invalid id / not in list -> `unknown`; success rewrites the session cookie `avatarUrl` and returns it (response `avatar` else catalog image); failures as T037
- [x] T060 [US4] Implement `selectAvatar` in `features/profile/actions.ts`; T059 green
- [x] T061 [P] [US4] Failing tests `features/profile/__tests__/avatar-dialog.test.tsx`: title "Avatars", grid of images (2/3 per row classes), pick closes and calls back, X/Escape/backdrop close, error state when the list failed/empty
- [x] T062 [US4] Implement `components/avatar-dialog.tsx` (Base UI dialog, `unoptimized` images, 450px width); T061 green
- [x] T063 [P] [US4] Failing tests in `profile-workspace.test.tsx`: picking an avatar updates the card at once, calls `selectAvatar`, then `setAvatar` on the session; failure restores the previous avatar and shows an error toast; unauthenticated redirects
- [x] T064 [US4] Wire the dialog in `components/profile-workspace.tsx`; T063 green

## Phase 7: User Story 5 - Tabs, deep links and layout (P3)

**Goal**: fragments and legacy geometry.
**Independent test**: `#contrasenia` opens tab 2; back button switches.

- [x] T065 [P] [US5] Failing tests `features/profile/__tests__/profile-tabs.test.tsx`: `role="tablist"`/`tab`, `aria-selected`, keyboard arrows, click calls back
- [x] T066 [US5] Implement `components/profile-tabs.tsx` (legacy geometry: `#ecedf2` bottom border, 14px/500, `#545c75`, active `#2556f0` with 3px pill underline from 992px); T065 green
- [x] T067 [P] [US5] Failing tests in `profile-workspace.test.tsx`: `#contrasenia` selects the second tab, other/no hash the first; clicking a tab sets `location.hash`; `hashchange` (back) switches tabs; only the active form is mounted
- [x] T068 [US5] Implement the hash-driven tab state (`useSyncExternalStore`) in `components/profile-workspace.tsx`; T067 green
- [x] T069 [US5] Layout review against source map §2 (content max 888, paddings 24/80 from 992, card 227 from 992, 48px rhythm to the banner, form grid 2 cols from 768) in `components/profile-layout.ts`; add layout-class assertions to `profile-page` tests first (red), then adjust

## Phase 8: E2E, polish and gates

- [x] T070 [P] Write `e2e/perfil.spec.ts` (red until built): guest redirect and return; noindex meta; personal save and reload persistence (per-user token); reserved failures; company block; password change and wrong password; avatar change reflected in header and after reload; tabs/hash/back; browser never calls `api.pasalaposta.com`; no horizontal scroll at 375
- [x] T071 Run the whole vitest suite (`npx vitest run`) and fix regressions (register tests after the promotions included)
- [x] T072 Coverage: `npx vitest run --coverage`; every new/changed file >= 80% (statements/branches/functions/lines); add tests where short
- [x] T073 `npx tsc --noEmit` clean
- [x] T074 `npm run lint -- --max-warnings=0` clean
- [x] T075 Mock production build: `AUTH_API_MODE= PROFILE_API_MODE= npx next build`
- [x] T076 Start `next start -p 3600` (record the PID by `lsof -ti tcp:3600`), run `PLAYWRIGHT_BASE_URL=http://localhost:3600 npx playwright test e2e/perfil.spec.ts --repeat-each=3` with a scratch config that has no `webServer`
- [x] T077 Regression: run all existing e2e specs against `:3600` (same scratch config)
- [x] T078 Parity (GET only) at 1440/1024/768/375: production guest redirect and shell vs local; local authenticated page measured against the legacy SCSS numbers (source map §2); save comparison notes in the scratchpad, fix deltas
- [x] T079 Lighthouse mobile on `/admin/perfil` (authenticated cookie) and on the login redirect; record scores in `.lighthouse/perfil.json`
- [x] T080 Stop the `:3600` server by PID; clean scratch files, `coverage/`, `.lighthouse` extras not meant to stay, and restore `test-results/` to its original state (`git status` review); mark all tasks `[x]`

## Dependencies and order

- Phase 1 -> Phase 2 -> stories. Within Phase 2: T004-T009 (shared), T010-T021 (core/auth), T022-T036 (profile foundations) are mutually parallel groups except that T035 needs T023/T025/T033.
- US1 needs Phase 2. US2 needs T010-T013 only (independent of US1 code). US3, US4, US5 need US1's `profile-workspace` (T048); US3 and US4 are independent of each other; US5 refines the workspace.
- Every implementation task depends on its preceding test task. E2E (T070) can be written after US1 and finished after US5.

## Parallel examples

- Phase 2: T004, T006, T008, T010, T012, T014, T016, T018, T020, T022, T024, T026, T028, T030, T032 can be written in parallel (different test files); their implementations follow.
- US1: T037, T039, T041, T043, T045, T047, T049 (tests) in parallel; then implementations in dependency order.

## Implementation strategy

MVP = Phase 1 + 2 + US1 + US2 (a guarded page where the data can be edited). Then US3, US4, US5, then Phase 8 gates. Each story is verified with its independent test before moving on.
