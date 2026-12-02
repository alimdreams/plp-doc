---

description: "Task list for 032-modal-perfil-requerido"
---

# Tasks: Profile-required modal ("Completa tus datos")

**Input**: Design documents in `specs/032-modal-perfil-requerido/`

**Prerequisites**: plan.md (slices S1–S10), spec.md (US1–US5, FR-001–FR-026, DV1–DV8, SC-001–SC-006),
research.md (R1–R12), data-model.md (§1–§8), contracts/session.md, contracts/server.md, contracts/ui.md
(B1–B10, copy table, class table), quickstart.md, source map
`specs/_source-maps/profile-required-modal.md` ("map §n", "PR1–PR14", "PQ1–PQ4"), constitution 2.1.0.

**Angular source** (read-only reference): repo `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend`
(`feature/live` `9cffef03`). `prm/` = `src/app/layout/components/toolbar/profile-required-modal/`
(`index.component.ts`, `.html`, `.scss`); `tb/` = `src/app/layout/components/toolbar/index.component.ts`.

**Tests**: MANDATORY (constitution VII, Strict TDD). Every **RED** task writes tests that are run and fail
for the right reason (missing export / wrong behaviour, not a syntax error) before its **GREEN** task
writes the minimum code to pass, then refactors. Coverage ≥ 80 % statements/branches of
`features/profile-required/**`, `app/api/occupations/**` and `core/auth/profile-completion.ts`.
Nothing mocks `fetch`, `core/http-client` or the data layer: Route Handler, Server Action, login, session
view and hook tests run against `startLocalApi` (`core/__tests__/local-api.ts`; set
`process.env.NEXT_PUBLIC_API_URL = api.baseUrl` in `beforeEach`, restore in `afterEach`, exactly as
`core/auth/__tests__/api.test.ts:31-43`) with the cookie jar (`core/auth/__tests__/cookie-jar.ts`;
`vi.mock("next/headers", () => ({ cookies: async () => jar.store }))`, as `core/auth/__tests__/session.test.ts:9-10`)
and `vi.mock("server-only", () => ({}))`. Component tests may replace only the Server Action module
(`vi.mock("../actions", …)`) and `next/navigation`'s `useRouter`.

**Product-owner rule**: behaviour is exactly Angular's except DV1–DV8 (spec "Legacy defects fixed").
Copy is verbatim (contracts/ui.md §2). If a task needs a behavioural decision not in spec/contracts,
stop and ask.

**Execution rules for implementation agents** (Haiku, sequential, this branch only):
- Work on branch `032-modal-perfil-requerido`; no worktrees, no new branches.
- Read `AGENTS.md` and, before writing the Route Handler or the Server Action, the relevant guides under
  `node_modules/next/dist/docs/` (Route Handlers; Server Actions and `cookies()`).
- Use `codegraph_explore` (or `codegraph explore "<names>"`) before reading plp-fend code; shell tools
  `rg`/`fd`/`bat`/`eza` (never `grep`/`find`/`cat`/`ls`).
- Imports across top-level folders use `@core/*`, `@shared/*`, `@features/*`, `@/components/*`; never
  `../../`. Cross-feature imports only through `@features/register` (index) and
  `@features/profile/server`.
- Spanish copy, English identifiers. Zero ESLint warnings.
- One commit per slice, at its **Checkpoint**, with the exact message given (conventional commit, no AI
  attribution, no `Co-Authored-By`). Do not push.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task) — informational
  only; agents run sequentially.
- **[US#]**: user story from spec.md.
- **OWNER**: done by the product owner by hand.

---

## Phase 1: Setup

### Slice S1 — part 1

- [x] T001 Baseline before any change (no edits): `npx vitest run`, `npx tsc --noEmit`,
  `npm run lint -- --max-warnings=0`. Record file/test counts and any pre-existing failure as an indented
  note under this task in `specs/032-modal-perfil-requerido/tasks.md` (report, do not fix).
  - Baseline (2026-11-11, before S1): vitest `429` files passed, `3331` tests passed, 0 failures; `tsc --noEmit` clean; `lint --max-warnings=0` clean.
- [x] T002 Edit `vitest.config.ts`: in `coverage.include` add, after the 030 block, a comment
  `// 032 T002: profile-required modal (feature, occupations handler).` and the globs
  `"features/profile-required/**/*.{ts,tsx}"`, `"app/api/occupations/**/*.ts"`; in `coverage.exclude` add
  `"features/profile-required/index.ts"` and `"features/profile-required/**/__tests__/**"`. (`core/**` and
  `shared/**` are already included.)

---

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: the session carries the flags (FR-001, FR-002, FR-004, FR-021), shared rules, the
feature's pure rules, the catalog route and the save action. No user-story UI before T028.

### Slice S1 — session keeps the flags (contracts/session.md)

- [x] T003 RED `core/auth/__tests__/profile-completion.test.ts` for the new pure module
  `core/auth/profile-completion.ts` (no `server-only`). Cover:
  - `COMPLETION_FIELDS` equals `["cellPhone", "birthDate", "occupation"]`.
  - `readLoginCompletion(body)` — every row of contracts/session.md §1 table: `missing_fields`
    absent/`null`/array/string → `undefined`; `{ cell_phone: true }` → `{ missing: { cellPhone: true,
    birthDate: false, occupation: false }, cellPhone: null, birthDate: null, occupation: null }` (with
    no values in the body); strict `=== true` (`"true"`, `1` → not flagged, map §1.2 E3,
    `tb/index.component.ts:187-189`); only unknown key `document_number: true` → `undefined` (DV1, PR3);
    `cell_phone: 987654321` → `"987654321"`; `occupation: 3` → `"3"`, `"Docente"` → `"Docente"`, `""`
    → `null`, `null` → `null`; `birth_date: "1990-05-10"` → kept, `""` → `null`, `123` → `null`.
  - `decodeCompletion(value)` — valid object round-trips; `undefined` for: non-object, array, `missing`
    missing or with a non-boolean, a value that is a number, all three flags `false`.
  - `toCompletionView(stored)` — `undefined` → `null`; `{ missing: { cellPhone: true, birthDate: false,
    occupation: true }, cellPhone: null, birthDate: null, occupation: "Docente" }` →
    `{ fields: ["cellPhone", "occupation"], cellPhone: "", birthDate: "", occupation: "Docente" }`
    (fields always in `COMPLETION_FIELDS` order).
  - `parseCompletionView(value)` — the view above round-trips; `null` for: `null`, empty `fields`,
    unknown field name, duplicate field, a non-string value; `fields` given out of order are returned in
    `COMPLETION_FIELDS` order.
  - `completeFields(stored, saved)` — saving `{ cellPhone: "987654321" }` on a stored object flagging
    `cellPhone` and `occupation` → `cellPhone` flag `false`, value replaced, `occupation` still `true`;
    saving every flagged field → `undefined`.
- [x] T004 GREEN `core/auth/types.ts`: add `export type CompletionField = "cellPhone" | "birthDate" |
  "occupation";`, `export interface ProfileCompletion { missing: Record<CompletionField, boolean>;
  cellPhone: string | null; birthDate: string | null; occupation: string | null }`, `export interface
  ProfileCompletionView { fields: CompletionField[]; cellPhone: string; birthDate: string; occupation:
  string }`; `StoredSession` gains `profileCompletion?: ProfileCompletion`; the authenticated
  `SessionView` branch gains `profileCompletion: ProfileCompletionView | null`. Create
  `core/auth/profile-completion.ts` with `COMPLETION_FIELDS` (`as const`), `readLoginCompletion`,
  `decodeCompletion`, `toCompletionView`, `parseCompletionView`, `completeFields` per
  data-model.md §2–§3. Wire keys: `missing_fields.cell_phone|birth_date|occupation`,
  `cell_phone`, `birth_date`, `occupation`. Run T003 green.
- [x] T005 RED extend `core/auth/__tests__/session-cookie.test.ts`: `decodeSession(encodeSession(s))`
  keeps a valid `profileCompletion`; a cookie whose `profileCompletion` is malformed (e.g. `{ missing:
  "x" }`) decodes to `{ token, user }` with **no** `profileCompletion` key (session NOT dropped, research
  R2); a cookie without the key decodes exactly as today. Extend `core/auth/__tests__/api.test.ts`
  (`loginWithApi`, real local server): a login body with `missing_fields: { cell_phone: true,
  birth_date: false, occupation: true }, cell_phone: "", birth_date: null, occupation: "Docente"` →
  `result.session.profileCompletion` equals `{ missing: { cellPhone: true, birthDate: false,
  occupation: true }, cellPhone: null, birthDate: null, occupation: "Docente" }`; the existing
  `LOGIN_BODY` (no `missing_fields`) → `session` has no `profileCompletion` key (`toEqual` the current
  expectation).
- [x] T006 GREEN `core/auth/session-cookie.ts` `decodeSession` (lines 26-37): after building `user`,
  `const profileCompletion = decodeCompletion(parsed.profileCompletion);` and return `{ token, user,
  ...(profileCompletion ? { profileCompletion } : {}) }`. `core/auth/api.ts` `toSession` (lines 33-42):
  `const profileCompletion = readLoginCompletion(body);` and spread it the same way. Run T005 green.
- [x] T007 RED new `core/auth/__tests__/session-view.test.ts` (`getSessionView`, cookie jar +
  `startLocalApi` route `"/api/billing/balance/"` → `[200, { available: "10.00", is_sanctioned: false,
  sanction_end: null }]`): a session cookie with a completion → `profileCompletion` equals its
  `toCompletionView`; without → `profileCompletion: null`; no cookie → `{ status: "guest" }` (no
  `profileCompletion` key). New `core/auth/__tests__/use-session-completion.test.tsx`: the pure
  `toSessionView(body: unknown): SessionView` (exported from `core/auth/use-session.ts`) returns guest for
  non-views (as `isSessionView` today); an authenticated body with a valid `profileCompletion` keeps it;
  with a malformed or missing `profileCompletion` stays **authenticated** with `profileCompletion: null`;
  `useSessionActions().setProfileCompletion(view)` patches only `profileCompletion` of an authenticated
  cached view and leaves a guest view untouched; `setProfileCompletion(null)` sets it to `null` (pattern:
  `core/auth/__tests__/use-session-avatar.test.tsx`).
- [x] T008 GREEN `core/auth/session-view.ts` (line 26-30): add
  `profileCompletion: toCompletionView(session.profileCompletion)`. `core/auth/use-session.ts`: export
  `toSessionView(body)` = `isSessionView(body) ? (body.status === "authenticated" ? { ...body,
  profileCompletion: parseCompletionView((body as Record<string, unknown>).profileCompletion) } : body) :
  GUEST`; `fetchSessionView` returns `toSessionView(await response.json())`; add `setProfileCompletion:
  (profileCompletion: ProfileCompletionView | null) => queryClient.setQueryData<SessionView>(
  SESSION_QUERY_KEY, (view) => view?.status === "authenticated" ? { ...view, profileCompletion } : view)`.
  Fix every test fixture / object literal that now misses `profileCompletion` on an authenticated view
  (`npx tsc --noEmit` lists them; add `profileCompletion: null`). Run T007 green.
- [x] T009 RED new `features/profile/__tests__/select-avatar.test.ts` (`selectAvatar` from
  `features/profile/actions.ts`; cookie jar holding a session **with** a `profileCompletion`;
  `startLocalApi` routes `"/api/avatars/"` → `[200, [{ id: 4, image: "/a/4.png" }]]` (the raw shape
  `mapAvatars` reads, `features/profile/lib/profile-mapper.ts:75-83`) and
  `"/api/profile/info/"` → `[200, { avatar: "/a/4.png" }]`): after `selectAvatar(4)` the rewritten
  session cookie (decode `jar.values.get("plp_session")` with `decodeSession`) still has the same
  `profileCompletion` and the new `avatarUrl` (contracts/session.md §6).
- [x] T010 GREEN `features/profile/actions.ts:124`: `const next: StoredSession = { ...session, user: {
  ...session.user, avatarUrl } };`. Run T009 green.
- [x] T011 **Checkpoint S1**: `npx vitest run core/auth app/api/auth features/profile features/auth
  features/layout` green; `npx tsc --noEmit` exit 0; `npm run lint -- --max-warnings=0` exit 0. Commit:
  `feat(auth): keep the profile-required flags in the session`

### Slice S2 — shared rules (research R7)

- [x] T012 [P] RED extend `shared/lib/__tests__/form-rules.test.ts`: `ERROR_BIRTH_DATE_FORMAT` is
  `"(*) Formato no válido (DD/MM/YYYY)."`, `ERROR_UNDER_AGE` is `"(*) Debes ser mayor de 18 años."`,
  `ERROR_PHONE_DIGITS` is `"(*) Ingresa un teléfono válido de 9 dígitos."` (`prm/index.component.html:19`,
  `prm/index.component.ts:109-126`). Extend `shared/lib/__tests__/birth-date.test.ts`: `fromIsoDate`
  `"1990-05-10"` → `"10/05/1990"`; `"1990-05-10T00:00:00Z"` → `"10/05/1990"` (only the leading
  `YYYY-MM-DD` is read); `"1990-02-31"`, `"10/05/1990"`, `"Invalid date"`, `""` → `""` (DV5, PR9; the
  result must pass `parseBirthDate`). Extend `shared/lib/__tests__/occupation.test.ts`:
  `normalizeOccupationName("  Médico ")` → `"medico"`; `isOtherOccupation` unchanged.
- [x] T013 GREEN `shared/lib/form-rules.ts`: add the three constants (exact strings above).
  `shared/lib/birth-date.ts`: add `export function fromIsoDate(value: string): string` (regex
  `^(\d{4})-(\d{2})-(\d{2})`, build `DD/MM/YYYY`, return it only if `parseBirthDate` accepts it, else
  `""`). `shared/lib/occupation.ts`: export `normalizeOccupationName(name: string)` (trim, lowercase,
  NFD, strip `[̀-ͯ]`) and use it inside `isOtherOccupation`. `features/register/constants.ts:72-88`
  `MESSAGES`: `birthDateFormat: ERROR_BIRTH_DATE_FORMAT`, `underAge: ERROR_UNDER_AGE`, `phone:
  ERROR_PHONE_DIGITS` (import from `@shared/lib/form-rules`; values unchanged).
  `features/profile/constants.ts:89`: `birthDateFormat: ERROR_BIRTH_DATE_FORMAT`. Run T012 green.
- [x] T014 **Checkpoint S2**: `npx vitest run shared features/register features/profile` green; tsc 0;
  lint 0. Commit: `refactor(forms): share the birth date, phone and occupation rules`
  - Result (2026-11-11): `vitest run shared features/register features/profile` 38 files, 221 tests passed; tsc 0; lint 0.

### Slice S3 — feature rules and payload (data-model §5–§8)

- [x] T015 [P] RED `features/profile-required/__tests__/constants.test.ts`: `PROFILE_REQUIRED_COPY`
  equals exactly `{ title: "Completa tus datos", text: "Para continuar, completa los campos pendientes de
  tu perfil.", save: "Guardar", saving: "Guardando...", saveError: "No se pudieron actualizar los
  datos.", catalogError: "No pudimos cargar las ocupaciones en este momento.", retry: "Reintentar" }`;
  `FIELD_LABELS` equals `{ cellPhone: "Teléfono", birthDate: "Fecha de nacimiento", occupation:
  "Ocupación", occupationOther: "Especifica tu ocupación" }`; `MESSAGES` equals `{ required: "(*) Campo
  requerido.", phone: "(*) Ingresa un teléfono válido de 9 dígitos.", birthDateFormat: "(*) Formato no
  válido (DD/MM/YYYY).", underAge: "(*) Debes ser mayor de 18 años." }`; `PHONE_LENGTH` 9; `MIN_AGE` 18;
  `BIRTH_DATE_MASK` `"00/00/0000"`; `BIRTH_DATE_PLACEHOLDER` `"DD/MM/YYYY"`; `OCCUPATIONS_ENDPOINT`
  `"/api/occupations"`; `OCCUPATIONS_QUERY_KEY` `["profile-required", "occupations"]`. Sources:
  `prm/index.component.html:2-3,7,24,29,35,52,66`, `prm/index.component.ts:186`, contracts/ui.md §2.
- [x] T016 GREEN `features/profile-required/constants.ts` (MESSAGES built from `ERROR_REQUIRED`,
  `ERROR_PHONE_DIGITS`, `ERROR_BIRTH_DATE_FORMAT`, `ERROR_UNDER_AGE` of `@shared/lib/form-rules`) and
  `features/profile-required/types.ts`: `ProfileRequiredFormValues { cellPhone: string; birthDate: string;
  occupation: number | null; occupationOther: string }`, `ProfileRequiredSubmitInput =
  Partial<ProfileRequiredFormValues>`, `OccupationsState`, `ProfileRequiredResult` (data-model §4, §6,
  §8); re-export `CompletionField`, `ProfileCompletionView` types from `@core/auth/types`. Run T015 green.
- [x] T017 [P] RED `features/profile-required/__tests__/schemas.test.ts` for
  `createProfileRequiredSchema({ fields, otherOccupationIds, occupationIds })` (a Zod object over
  `ProfileRequiredFormValues`; rules in one `superRefine`, only for `fields`; first message per field):
  - every shown field empty → `MESSAGES.required` on each; unshown fields never error even when empty or
    invalid (FR-008);
  - `cellPhone` `"98765432"` → `MESSAGES.phone`; `"987654321"` ok (`prm/index.component.ts:51-57`);
  - `birthDate` `"  "` → required; `"31/02/2000"`, `"12/03"`, `"1/2/2000"` → `MESSAGES.birthDateFormat`;
    a real date 17 years ago and a future date → `MESSAGES.underAge`; exactly 18 years ago today → ok
    (fake `Date` with `vi.useFakeTimers({ toFake: ["Date"] })` + `vi.setSystemTime(new Date(2026, 10,
    11))`; `"11/11/2008"` ok, `"12/11/2008"` under age) (FR-011, `@core/utils/date.validator.ts` per
    map §3.2);
  - `occupation` `null` → required; an id not in `occupationIds` → required (DV2);
  - with an "Otro" id selected: `occupationOther` `""` and `"   "` → required (DV3, DV4); `"Chef"` ok;
    with another id: `occupationOther` ignored.
- [x] T018 GREEN `features/profile-required/schemas.ts` using `parseBirthDate`/`ageInYears` from
  `@shared/lib/birth-date`, `MIN_AGE`, `PHONE_LENGTH`, `MESSAGES` (register's `birthDateMessage`
  pattern, `features/register/schemas.ts:48-54`). Export `createProfileRequiredSchema` and
  `PROFILE_REQUIRED_DEFAULTS = { cellPhone: "", birthDate: "", occupation: null, occupationOther: "" }`.
  Run T017 green.
- [x] T019 [P] RED `features/profile-required/lib/__tests__/occupation-match.test.ts`
  (`matchStoredOccupation(raw, options)` — options `[{ id: 1, name: "Arquitecto" }, { id: 3, name:
  "Otro" }, { id: 7, name: "Médico" }]`: `"7"` → 7; `" medico "` → 7; `"MÉDICO"` → 7; `"Chef"` → `null`;
  `""` → `null`; `"999"` → `null`; never falls back to "Otro" (map §3.3; unlike
  `features/profile/lib/occupation-match.ts`)), `features/profile-required/lib/__tests__/payload.test.ts`
  (`pickShownValues(values, fields)` keeps only the shown keys, adding `occupationOther` only when
  `occupation` is shown; `buildProfileInfoPayload(values, fields, otherIds)` → `{ cell_phone:
  "987654321" }` / `{ birth_date: "1990-05-10" }` from `"10/05/1990"` / `{ occupation: 7 }` /
  `{ occupation: 3, occupation_other: "Chef" }` from `occupationOther: "  Chef "` (trimmed, DV4) /
  `occupation_other` absent for a non-"Otro" id even if text is present; never any other key
  (data-model §7, `prm/index.component.ts:128-156`)), and
  `features/profile-required/lib/__tests__/save-error.test.ts` (`saveErrorMessage(body)`: `{ detail:
  "Ya existe" }` → `"Ya existe"`; `{ detail: "  " }`, `{ cell_phone: ["x"] }`, `"oops"`, `undefined` →
  `"No se pudieron actualizar los datos."` (`prm/index.component.ts:185-186`, PR7)).
- [x] T020 GREEN `features/profile-required/lib/occupation-match.ts` (uses `normalizeOccupationName`),
  `features/profile-required/lib/payload.ts` (uses `toIsoDate`), `features/profile-required/lib/save-error.ts`.
  Run T019 green.
- [x] T021 **Checkpoint S3**: `npx vitest run features/profile-required shared` green; tsc 0; lint 0.
  Commit: `feat(profile-required): add the form rules and the profile info payload`
  - Result (2026-11-11): `vitest run features/profile-required shared` 31 files, 159 tests passed; tsc 0; lint 0.

### Slice S4 — occupations route and save action (contracts/server.md)

- [x] T022 [P] RED `app/api/occupations/__tests__/route.test.ts` (`startLocalApi` route
  `"/api/occupations/"` with a mutable answer): `[200, [{ id: 3, name: "Otro" }, { id: 1, name:
  "Arquitecto" }]]` → status 200, body `{ occupations: [{ id: 3, name: "Otro" }, { id: 1, name:
  "Arquitecto" }] }` (backend order kept); `[500, {}]` → 502 `{ error: "upstream" }`; `[200, []]` → 502;
  every answer has `Cache-Control: private, no-store`; `dynamic === "force-dynamic"`.
- [x] T023 GREEN `app/api/occupations/route.ts`: `export const dynamic = "force-dynamic";` `GET()` calls
  `fetchOccupations()` from `@features/register` and answers per contracts/server.md §1. Run T022 green.
- [x] T024 [P] RED `features/profile-required/hooks/__tests__/use-occupations.test.tsx` (`renderHook`
  inside a fresh `QueryClientProvider`; a `startLocalApi` server with the route `"/api/catalog"` and a
  mutable answer; `endpoint` = `` `${api.baseUrl}/catalog` `` — `baseUrl` already ends in `/api`): 200 `{ occupations: […] }` → `state` goes `loading` →
  `{ status: "success", data }`; 502 → `{ status: "error" }`; 200 with `{ occupations: [{ id: "x" }] }`
  → error; `enabled: false` → no request recorded and `state.status === "loading"`; after an error,
  switching the server to 200 and calling `retry()` → success.
- [x] T025 GREEN `features/profile-required/hooks/use-occupations.ts` (`"use client"`; contracts/server.md
  §2; `queryKey: OCCUPATIONS_QUERY_KEY`). Run T024 green.
- [x] T026 RED `features/profile-required/__tests__/actions.test.ts` (`saveProfileRequired`, cookie jar +
  `startLocalApi` routes `"/api/occupations/"` → `[200, [{ id: 3, name: "Otro" }, { id: 7, name: "Médico"
  }]]` and `"/api/profile/info/"` with a mutable `[status, body]`, recording requests). One test per row
  of contracts/server.md §3: (1) no cookie → `unauthenticated`, no request; (2) session without
  completion → `{ ok: true, profileCompletion: null }`, no request; (3) completion flags only
  `cellPhone` and input `{ cellPhone: "987654321", birthDate: "10/05/1990" }` → `failed` with
  `"No se pudieron actualizar los datos."`, no request; same for input `{}` (flagged field missing), for
  `{ cellPhone: "987654321", email: "x@y.z" }` (unknown key) and for `{ cellPhone: "987654321",
  occupationOther: "x" }` (`occupationOther` without a flagged `occupation`); (4) flags `occupation`, `/api/occupations/` → 500 → `failed` generic; (5) invalid
  `cellPhone: "123"` → `failed` generic, no request; (6c) flags `cellPhone`+`occupation`, input
  `{ cellPhone: "987654321", occupation: 3, occupationOther: " Chef " }`, upstream `[200, {}]` → the
  recorded request is `POST /api/profile/info/` with header `authorization: Bearer <token>` and JSON body
  exactly `{ cell_phone: "987654321", occupation: 3, occupation_other: "Chef" }`; result `{ ok: true,
  profileCompletion: null }`; the rewritten cookie has no `profileCompletion` and the same token/user;
  (6c-date) flags `birthDate` only, input `{ birthDate: "10/05/1990" }` → body
  `{ birth_date: "1990-05-10" }`; (6c-keep) flags `cellPhone` only with a stored `occupation: "Docente"`
  value → after success the cookie has no `profileCompletion` (no flag left), i.e. `completeFields`
  is applied, not a re-read of the login; (6a) upstream 401 and 403 → `unauthenticated` and both
  `plp_session` and `plp_signed_in` deleted (DV7); (6b) upstream `[400, { detail: "Teléfono ya
  registrado" }]` → `failed` with that message, cookie unchanged; `[400, { cell_phone: ["x"] }]` and
  `[500, "boom"]` → generic.
- [x] T027 GREEN `features/profile/server.ts`: add `export { postProfileInfo } from "./client";`.
  `features/profile-required/actions.ts` (`"use server"`): implement contracts/server.md §3 with
  `readSession`/`saveSession` (`@core/auth/session`), `handleUnauthorized`/`isUnauthorizedStatus`
  (`@core/auth/unauthorized`), `isSuccess` (`@core/auth/upstream`), `completeFields`/`toCompletionView`
  (`@core/auth/profile-completion`), `fetchOccupations` (`@features/register`), `otherOccupationIds`
  (`@shared/lib/occupation`), `postProfileInfo` (`@features/profile/server`), `createProfileRequiredSchema`,
  `buildProfileInfoPayload`, `saveErrorMessage`. Stored values after success: `cellPhone` → the digits,
  `birthDate` → `toIsoDate(value)`, `occupation` → `String(id)`. Run T026 green.
- [x] T028 **Checkpoint S4**: `npx vitest run app/api/occupations features/profile-required
  features/profile core/auth` green; tsc 0; lint 0. Commit:
  `feat(profile-required): add the occupations route and the save action`
  - Result (2026-11-11): `vitest run app/api/occupations features/profile-required features/profile core/auth` 28 files, 265 tests passed; tsc 0; lint 0.

**Checkpoint (Foundational)**: the session carries the flags end to end and the server pieces are done.

---

## Phase 3: User Story 1 — Complete the missing data after signing in (Priority: P1) 🎯 MVP

**Goal**: flagged signed-in users see the non-dismissible "Completa tus datos" with only their missing
fields on every page with the header; a valid save closes it for the rest of the sign-in.

**Independent Test**: spec US1 "Independent Test"; quickstart §2 M1, M2, M7–M9.

### Slice S5 — modal on pages with the header

- [x] T029 [US1] RED `features/profile-required/__tests__/profile-required-modal.test.tsx`
  (`ProfileRequiredModal` with props per contracts/ui.md §1; `occupations` =
  `{ status: "success", data: [{ id: 3, name: "Otro" }, { id: 7, name: "Médico" }] }`; `onSubmit` a
  `vi.fn` returning a controllable promise):
  - all three fields flagged → `getByRole("dialog", { name: "Completa tus datos" })` (DV6), the text
    "Para continuar, completa los campos pendientes de tu perfil.", labels "Teléfono", "Fecha de
    nacimiento", "Ocupación" in this DOM order, button "Guardar" (US1.1, `prm/index.component.html:1-70`);
  - only `occupation` flagged → only "Ocupación" (US1.2);
  - no button named "Close"/"Cerrar"; `userEvent.keyboard("{Escape}")` and a click on the element with
    `data-slot="dialog-overlay"` leave the dialog in the document (US1.4, FR-005);
  - on open the phone input has focus (`document.activeElement`); after `userEvent.tab()` past the
    "Guardar" button the focused element is still inside the dialog (FR-026);
  - only `cellPhone` flagged, type `987654321`, click "Guardar" → `onSubmit` called once with
    `{ cellPhone: "987654321" }`; while the promise is pending the button reads "Guardando..." and is
    disabled, a second click does not call `onSubmit` again (US1.5, US4.5); resolve with `{ ok: true,
    profileCompletion: null }` → `onSaved(null)` called; no `sonner` toast rendered.
- [x] T030 [US1] GREEN `features/profile-required/components/profile-required-modal.tsx` (`"use client"`)
  and `features/profile-required/components/layout.ts` exporting only `OVERLAY` and `CONTENT` with the
  exact values of contracts/ui.md §4 (the dialog needs them now; the typography/spacing constants are
  added in S9, T047). React Hook Form + `zodResolver(createProfileRequiredSchema({ fields:
  completion.fields, otherOccupationIds: otherOccupationIds(catalog), occupationIds: catalog ids }))`,
  `mode: "onTouched"`, `defaultValues` from `completion` (data-model §5). Dialog wiring exactly:
  `<Dialog open onOpenChange={() => {}} disablePointerDismissal>` +
  `<DialogContent showCloseButton={false} overlayClassName={OVERLAY} className={CONTENT}
  initialFocus={…first field…}>` (pattern `features/recover-balance/components/success-dialog.tsx:18-19`);
  `DialogTitle` for the title, `DialogDescription` for the text. Fields: phone `OutlinedInput`
  (`id="profile-required-cell-phone"`), birth date `OutlinedField` + `IMaskInput`
  (`id="profile-required-birth-date"`, mask `BIRTH_DATE_MASK`, placeholder `BIRTH_DATE_PLACEHOLDER`;
  copy the register pattern `features/register/components/register-form.tsx:225-250`), occupation
  `OutlinedSelect` (`id="profile-required-occupation"`, disabled with no options unless `success`), and
  "Especifica tu ocupación" `OutlinedInput` (`id="profile-required-occupation-other"`) when the selected
  id is in `otherOccupationIds`. Submit per contracts/ui.md B4–B5 (ok branch only for now; the
  `useRef` double-submit guard as `features/profile/components/personal-form.tsx:60-100`). Run T029 green.
- [x] T031 [US1] RED `features/profile-required/__tests__/profile-required-gate.test.tsx`
  (`QueryClientProvider` with `SESSION_QUERY_KEY` pre-set via `setQueryData`, and
  `OCCUPATIONS_QUERY_KEY` pre-set to the catalog array so no request is made;
  `vi.mock("../actions", () => ({ saveProfileRequired: vi.fn() }))`; `vi.mock("next/navigation", …)` for
  `useRouter`): guest view → no dialog (US1.9); authenticated with `profileCompletion: null` → no dialog
  (US1.3); with `{ fields: ["cellPhone"], … }` → dialog; a successful save
  (`saveProfileRequired` resolves `{ ok: true, profileCompletion: null }`) → the cached view's
  `profileCompletion` becomes `null` and the dialog disappears (US1.6, FR-021); switching the cache to
  guest (`setGuest`) removes the dialog (FR-006). Also
  `features/profile-required/__tests__/entry-points.test.ts` (source-text check like
  `features/live-auction/__tests__/entry-points.test.ts`): `index.ts` exports `ProfileRequiredGate` and
  never mentions `server-only`.
- [x] T032 [US1] GREEN `features/profile-required/components/profile-required-gate.tsx` (`"use client"`,
  contracts/ui.md §1: every hook called unconditionally at the top — `useSession()`,
  `useSessionActions()`, `useRouter()`, `useOccupations({ enabled: completion?.fields.includes("occupation")
  === true })` — then `return null` when there is no completion; `onSubmit = saveProfileRequired`,
  `onSaved = setProfileCompletion`, `occupations` prop = the hook's state when `occupation` is shown,
  else `null`) and
  `features/profile-required/index.ts` (`export { ProfileRequiredGate } from
  "./components/profile-required-gate";` only). Run T031 green.
- [x] T033 [US1] RED `app/__tests__/site-layouts.test.tsx`: with `vi.mock("@/features/layout", …)`
  (stub `SiteHeader`, `SiteFooter`, `WhatsappWidget` as `<header data-testid="site-header" />` etc.)
  and `vi.mock("@features/profile-required", () => ({ ProfileRequiredGate: () => <div
  data-testid="profile-required-gate" /> }))`, rendering `app/(public)/layout.tsx` and
  `app/(admin)/layout.tsx` each shows the gate immediately after the header (FR-003); a source scan of
  every `*.tsx` under `app/(standalone)/` (`fs.readdirSync` recursive) finds no `profile-required`
  import (US1.8, map §1.3).
- [x] T034 [US1] GREEN `app/(public)/layout.tsx` and `app/(admin)/layout.tsx`: import
  `{ ProfileRequiredGate } from "@features/profile-required"` and render `<ProfileRequiredGate />` right
  after `<SiteHeader />`; update each layout's doc comment with one line citing spec 032. Run T033 green.
- [x] T035 [US1] **Checkpoint S5**: `npx vitest run features/profile-required app/__tests__ core/auth`
  green; tsc 0; lint 0. Commit:
  `feat(profile-required): show the profile-required modal on pages with the header`

---

## Phase 4: User Story 2 — Field rules and messages exactly as Angular (Priority: P1)

**Goal**: phone digits only (9), birth date mask and 18-year rule, required occupation, messages on
touch or on "Guardar".

**Independent Test**: spec US2; quickstart M3–M5.

### Slice S6 — field input rules

- [x] T036 [US2] RED extend `features/profile-required/__tests__/profile-required-modal.test.tsx`:
  - all fields flagged, click "Guardar" empty → `"(*) Campo requerido."` under each shown field,
    `onSubmit` not called (US2.1);
  - phone: type `ab12 3-4`, paste `"98a7654321999"` → value `987654321` (digits only, max 9; B6,
    `prm/index.component.ts:92-107`); with `98765432` + "Guardar" → `"(*) Ingresa un teléfono válido de 9
    dígitos."` (US2.2);
  - birth date: typing `01022000` shows `01/02/2000`; placeholder attribute `DD/MM/YYYY`; `31/02/2000` →
    `"(*) Formato no válido (DD/MM/YYYY)."`; with fake `Date` 2026-11-11, `12/11/2008` → `"(*) Debes ser
    mayor de 18 años."` and `11/11/2008` accepted (US2.3);
  - type an invalid phone and tab away (blur) → its message shows without "Guardar" (US2.4, FR-015);
  - only `birthDate` flagged → no phone/occupation inputs; submit sends `{ birthDate: "…" }` only (US2.5);
  - initial values: `completion.cellPhone: "912345678"` pre-fills the phone; `completion.birthDate:
    "1990-05-10"` pre-fills `10/05/1990`; `"Invalid date"` pre-fills empty (FR-009, DV5).
- [x] T037 [US2] GREEN `features/profile-required/components/profile-required-modal.tsx`: digit filter on
  the phone `onChange` (`value.replace(/\D/g, "").slice(0, PHONE_LENGTH)`, `inputMode="numeric"`,
  `type="tel"`; **no native `maxLength`**: decision recorded in S8, contracts/ui.md B6. Angular's maskito
  writes the value programmatically, bypassing `maxlength`, so a pasted "987-654-321" must reach the digit
  filter intact and becomes "987654321"; the filter alone caps at nine), field error props via a `fieldState(error)` helper like
  `features/register/components/register-form.tsx` (message under the field, `aria-invalid`,
  `aria-describedby`), `fromIsoDate` for the initial birth date. Run T036 green.
- [x] T038 [US2] **Checkpoint S6**: `npx vitest run features/profile-required` green; tsc 0; lint 0.
  Commit: `feat(profile-required): apply Angular's field input rules`

---

## Phase 5: User Story 3 — Occupation catalog and "Otro" (Priority: P2)

**Goal**: the backend catalog in order, pre-selection by id or name, "Otro" free text, catalog error
with "Reintentar" that blocks saving (DV2, DV3, DV4, DV8).

**Independent Test**: spec US3; quickstart M6, M10.

### Slice S7 — occupation catalog with retry

- [x] T039 [P] [US3] RED `features/profile-required/__tests__/occupation-field.test.tsx`
  (`OccupationField` props: `id`, `label`, `state: OccupationsState`, `value`, `onChange`, `onBlur`,
  `error?`, `onRetry`): `loading` → a disabled combobox labelled "Ocupación" with no options; `error` →
  `role="alert"` containing "No pudimos cargar las ocupaciones en este momento." and a button
  "Reintentar" whose click calls `onRetry`, no combobox; `success` → options in the given order with
  their names (US3.1, B9).
- [x] T040 [US3] RED extend `features/profile-required/__tests__/profile-required-modal.test.tsx`:
  - catalog `error`, all fields valid otherwise, click "Guardar" → `onSubmit` not called and the other
    fields' messages are revealed; click "Reintentar" → `onRetryOccupations` called; rerender with
    `success` → the select appears and saving works (US3.6, FR-016);
  - `completion.occupation: "7"` and catalog arriving later (rerender `loading` → `success`) → "Médico"
    pre-selected; `" médico "` → pre-selected; `"Chef"` → nothing selected and "Guardar" shows
    `"(*) Campo requerido."` (US3.4, DV2); a user choice made before the catalog arrives is not
    overwritten (B8);
  - choose "Otro" → "Especifica tu ocupación" appears with no `maxlength` attribute (FR-017); "Guardar" with empty or `"   "` →
    `"(*) Campo requerido."` under it (US3.2, DV4); type "Chef", switch to "Médico" → the field
    disappears; switch back to "Otro" → it is empty; submit with "Médico" sends no `occupationOther`
    (US3.3, B7, `prm/index.component.ts:77-89`);
  - `completion.occupation: "3"` (pre-selected "Otro") + "Guardar" with no text → `"(*) Campo
    requerido."` under "Especifica tu ocupación" (US3.5, DV3).
- [x] T041 [US3] GREEN `features/profile-required/components/occupation-field.tsx` (contracts/ui.md B9;
  error block: `<div role="alert" className="flex flex-col items-start gap-2"><p className="text-sm
  text-text-secondary">…</p><Button type="button" variant="outline" onClick={onRetry}>Reintentar</Button></div>`
  — 021 `features/profile/components/profile-error.tsx` pattern) and the modal: use `OccupationField`;
  B4 catalog guard (`await trigger()` then return when the catalog is not `success`); B8 pre-selection
  in a `useEffect` on `occupations.status === "success"` with `getFieldState("occupation").isDirty`
  false → `setValue("occupation", matchStoredOccupation(completion.occupation, data))`; B7 on change.
  Run T039–T040 green.
- [x] T042 [US3] **Checkpoint S7**: `npx vitest run features/profile-required` green; tsc 0; lint 0.
  Commit: `feat(profile-required): load the occupation catalog with retry`

---

## Phase 6: User Story 4 — Save failures and session expiry (Priority: P2)

**Goal**: failures shown above the button with values kept; 401/403 end the session (DV7).

**Independent Test**: spec US4; action table rows 6a/6b already covered by T026.

### Slice S8 — save failures

- [x] T043 [US4] RED extend `features/profile-required/__tests__/profile-required-modal.test.tsx`:
  `onSubmit` resolves `{ ok: false, kind: "failed", message: "Teléfono ya registrado" }` → `role="alert"`
  with that text rendered before the "Guardar" button (DOM order), the typed phone kept, the button
  enabled and reading "Guardar" (US4.1–4.2); clicking "Guardar" again removes the message before the new
  answer arrives (US4.3); `{ ok: false, kind: "unauthenticated" }` → `onUnauthenticated` called (US4.4).
  Extend `features/profile-required/__tests__/profile-required-gate.test.tsx`: `saveProfileRequired`
  resolving `unauthenticated` → the cached session view becomes `{ status: "guest" }`, the dialog is gone
  and the mocked `router.refresh` is called once (R10, DV7).
- [x] T044 [US4] GREEN modal (failed + unauthenticated branches; server error `<p role="alert">` placed
  right before the button's wrapper, `prm/index.component.html:59`; its classes come in S9) and gate
  (`onUnauthenticated = () => { setGuest(); router.refresh(); }`). Run T043 green.
- [x] T045 [US4] **Checkpoint S8**: `npx vitest run features/profile-required` green; tsc 0; lint 0.
  Commit: `feat(profile-required): show save failures and end rejected sessions`
  - S8 extras (2026-11-11): (a) gate test "requests the occupation catalog again when Reintentar is pressed"
    (pass-through `fetch` spy, no mock; the catalog request is observed, not stubbed); (b) modal test "shows the
    generic message and keeps the modal open when the save never answers" (a thrown action is caught and shown
    as `saveError`); (c) phone decision recorded in contracts/ui.md B6 and T037, test "keeps the digits of a
    dashed pasted number and sets no native maxLength" (passes on the first run: the behaviour already existed,
    the RED step was a test fix only).
  - Result (2026-11-11): `vitest run features/profile-required` 11 files, 87 tests passed; tsc 0; lint 0.

---

## Phase 7: User Story 5 — Looks like Angular (Priority: P3)

**Goal**: 480 px / 80vw, centred, 60 % black backdrop without blur, Angular typography and spacing.

**Independent Test**: spec US5; quickstart §5.

### Slice S9 — visual parity

- [x] T046 [US5] RED `features/profile-required/__tests__/layout-classes.test.tsx`: `layout.ts` constants
  equal contracts/ui.md §4 exactly; rendered modal: `[data-slot="dialog-content"]` has `w-[480px]`,
  `max-w-[80vw]`, `sm:max-w-[80vw]`, `p-0` and not `sm:max-w-sm`; `[data-slot="dialog-overlay"]` has
  `bg-black/60` and `supports-backdrop-filter:backdrop-blur-none` and not `bg-black/10`; the title has
  `text-2xl` and `font-bold`; the actions wrapper has `justify-end`; the button carries `rounded-full`
  and `bg-primary` (FR-024, FR-025; `prm/index.component.scss:1-31`, `_global.scss:850-852`).
- [x] T047 [US5] GREEN `features/profile-required/components/layout.ts`: add `SECTION`, `TITLE`, `TEXT`,
  `FORM`, `ERROR`, `ACTIONS`, `BUTTON` with the exact values of contracts/ui.md §4 and apply them in the
  modal (section wrapper, `DialogTitle`, `DialogDescription`, form, server error, actions div, submit
  button; fields `className="w-full"`). Run T046 green.
- [x] T048 [US5] **Checkpoint S9**: `npx vitest run features/profile-required` green; tsc 0; lint 0.
  Commit: `style(profile-required): match the Angular dialog layout`
  - Result (2026-11-11): `vitest run features/profile-required` 12 files, 93 tests passed; tsc 0; lint 0
    (`import/order` warning in the new test fixed before the commit).
- [ ] T049 OWNER [US5] Visual sign-off per quickstart §5 at 1440/1024/768/375 (SC-005) with the same
  flags in Angular QA and the local production build; answer PQ4 (surface padding/radius). Any
  difference becomes a follow-up task under this one, fixed with a RED-first class test.
  - Left for the owner: visual sign-off needs the browser and the Angular QA reference.

---

## Phase 8: Polish & cross-cutting

### Slice S10 — e2e and records

- [x] T050 [P] `e2e/profile-required-live.spec.ts` (opt-in, read-only; pattern of
  `e2e/en-vivo-live.spec.ts` env gating): `test.skip(!process.env.E2E_PROFILE_REQUIRED_STORAGE_STATE)`;
  `test.use({ storageState: process.env.E2E_PROFILE_REQUIRED_STORAGE_STATE })`; on `/` the dialog
  "Completa tus datos" is visible; Escape keeps it; "Guardar" empty shows "(*) Campo requerido.";
  `/preguntas-frecuentes` and `/admin/perfil` show it; `/auth/login` is not checked (a signed-in visitor
  is redirected); `/contacto/gracias` shows no dialog. Never fills valid data, never clicks "Guardar"
  with values (quickstart §3).
  - Note (2026-11-11): skipped by default (`E2E_PROFILE_REQUIRED_STORAGE_STATE` unset); `npx playwright test
    e2e/profile-required-live.spec.ts --list` lists 4 tests. Not run against QA (needs the owner's account).
    A pre-click guard skips the empty-save check when a flagged input already holds a value, so "Guardar"
    never saves data. A `profile/info` write fails the run in `afterEach`.
- [x] T051 [P] Docs: `specs/_source-maps/ui-parity.md:119` row D36 → status "ported by
  `specs/032-modal-perfil-requerido`" (keep the Angular reference); append to
  `specs/_source-maps/profile-required-modal.md` §10 one line per PQ: PQ1 answered by DV8, PQ2–PQ4 open
  until quickstart §2/§5.
- [x] T052 Coverage: `npx vitest run --coverage`; `features/profile-required/**`,
  `app/api/occupations/**` and `core/auth/profile-completion.ts` each ≥ 80 % statements and branches.
  Add RED-first tests for any uncovered branch (no code change unless a test exposes a bug).
  - Result (2026-11-11), per file (json-summary, statements / branches): `app/api/occupations/route.ts` 100 / 100;
    `core/auth/profile-completion.ts` 96.9 / 95.3; `profile-required/actions.ts`, `constants.ts`, `schemas.ts`,
    `types.ts`, `components/layout.ts`, `occupation-field.tsx`, `profile-required-gate.tsx` 100 / 100;
    `components/profile-required-modal.tsx` 98.5 / 92.6; `hooks/use-occupations.ts` 95.7 / 91.7;
    `lib/occupation-match.ts` 100 / 87.5; `lib/payload.ts` 100 / 95.5; `lib/save-error.ts` 100 / 100. No new test needed.
  - The project-wide `--coverage` run still fails its global 80 % threshold (66.8 % statements over all included
    files, app pages and other features). That predates this feature; the T052 scope is met per glob.
- [x] T053 **Checkpoint S10**: full `npx vitest run` green; `npx tsc --noEmit` 0;
  `npm run lint -- --max-warnings=0` 0; compare counts with the T001 baseline in a note under this task.
  Commit: `test(profile-required): add the opt-in live e2e and record parity`
  - Result (2026-11-11): `npx vitest run` 447 files, 3483 tests passed (T001 baseline 429 / 3331: +18 files,
    +152 tests from S1–S10). `npx tsc --noEmit` 0; `npm run lint -- --max-warnings=0` 0; `npm run build` 0.
  - Deviation: `app/(admin)/__tests__/layout.test.tsx` failed in the full run since S5 (the gate's action module
    pulls `server-only` in). It now stubs `@features/profile-required` as `site-layouts.test.tsx` does. The S5
    checkpoint did not cover that folder; S10 caught it.
- [ ] T054 OWNER Manual QA checks M1–M10 of quickstart §2 on the local app against QA (M9 last), and
  one look at the real login answer's `missing_fields` shape (PQ2); record results as notes under this
  task.
  - Left for the owner: needs the QA account and a live backend.

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 (S1 → S2 → S3 → S4) → US1 (S5) → US2 (S6) → US3 (S7) → US4 (S8) → US5 (S9) → Polish
  (S10). Strictly sequential (single branch, one agent at a time).
- S3 needs S2 (shared messages, `fromIsoDate`, `normalizeOccupationName`); S4 needs S1 (session types,
  `completeFields`) and S3 (schema, payload); S5 needs S1 (`setProfileCompletion`, view) and S4 (action,
  hook); S6–S9 edit the modal created in S5.
- Within each slice: RED before GREEN; the checkpoint closes the slice.

## Parallel examples (informational; agents run sequentially)

- S2: T012 tests in three different files.
- S3: T015, T017, T019 (different test files) before their GREEN tasks.
- S4: T022 and T024 (route vs hook).
- S10: T050 and T051.

## Implementation Strategy

- **MVP** = Phase 2 + US1 (through T035): the modal opens for flagged users, cannot be dismissed, saves
  and never re-opens. US2 and US3 complete Angular's rules and catalog behaviour (needed before release:
  without S7 the catalog error state is a bare disabled select); US4 and US5 finish failure handling and
  visuals.
- Release only after S10 and the owner items T049, T054.

## Notes

- Requirement coverage: FR-001 T003–T008; FR-002 T003, T031; FR-003 T033–T034; FR-004 T007, T031; FR-005
  T029; FR-006 T031; FR-007 T029; FR-008 T017, T019, T036; FR-009 T036; FR-010 T017, T036; FR-011 T017,
  T036; FR-012 T017, T040; FR-013 T019, T040; FR-014 T017, T040; FR-015 T036; FR-016 T022–T025, T039–T041;
  FR-017 T017 (no length rule), T040 (no `maxlength` on the free text); FR-018 T019, T026; FR-019 T026;
  FR-020 T029; FR-021 T026, T031; FR-022 T019, T026, T043; FR-023 T026, T043; FR-024 T046; FR-025 T046,
  T049; FR-026 T029 (focus on open, focus kept inside). SC-001 T031; SC-002 T031, T054 (M9); SC-003 T015, T012; SC-004 the DV/edge tests
  above; SC-005 T049; SC-006 T054.
