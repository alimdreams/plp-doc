---

description: "Task list for 046 Auction Preferences"

---

# Tasks: Auction Preferences

**Input**: Design documents from `specs/046-preferencias-subasta/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R12), data-model.md (§1–§8), contracts/ (`bff.md`, `server-actions.md`, `session.md`, `preferences-field-ui.md`), quickstart.md; backend contract `docs/frontend-auction-preferences.md` (authoritative).

**Tests**: Required (Strict TDD, constitution VII, owner rule). Every implementation task is preceded by its test task: write the test, run it and see it fail (red), then implement until it passes (green). Vitest + RTL (jsdom), colocated `__tests__/`; upstream/route/action tests use the real local HTTP server helper `@core/__tests__/local-api` where the existing file already does, never fixtures served by the app (constitution IV). All imports and every `vi.mock` path use `@` aliases (`@features/*`, `@shared/*`, `@core/*`, `@app/*`, `@/*`), never relative (constitution VIII).

**Organization**: By user story in spec priority order. US1 (P1) login modal (MVP). US2 (P1) profile page. US3 (P2) registration. US4 (P2) catalog/save error and retry states in the three places. The catalog module `features/auction-preferences`, the BFF route and the session flag are foundational because every story reads through them.

**Owner decisions (2026-12-01, already recorded in plan.md/spec.md)**: minimum 3 everywhere, or the catalog size when it has fewer than 3 options; the profile "Guardar" button stays disabled while the form is invalid (the hint always states the minimum; the minimum message shows under the group once it is touched); singular/plural hint wording as proposed in plan.md open question 2.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US4 from spec.md

---

## Phase 1: Setup

**Purpose**: Docs, folder, constants and types.

- [x] T001 Read the Next 16 docs this feature relies on: `node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md`, `.../03-api-reference/03-file-conventions/route.md`, `.../02-guides/server-actions.md`, `.../01-getting-started/07-mutating-data.md`, `.../03-api-reference/01-directives/use-server.md`. Confirm research.md R4/R6 (route `GET` uncached with `force-dynamic`; actions are public POST entries that must re-validate). Record any deviation in research.md.
- [x] T002 Create `features/auction-preferences/` with `index.ts` (empty client-safe barrel, JSDoc header naming it the single client entry), `server.ts` (`import "server-only"` + JSDoc naming it the server-only entry) and `__tests__/`, `hooks/__tests__/`, `lib/`, `components/`.
- [x] T003 [P] Create `features/auction-preferences/constants.ts`: `MIN_PREFERENCES = 3`; `AUCTION_PREFERENCES_COPY` with the exact Spanish strings of `contracts/preferences-field-ui.md` §4 (`title` "Preferencias de subasta", `loadError` "No pudimos cargar las preferencias.", `retry` "Reintentar", `loading` "Cargando preferencias…"); `AUCTION_PREFERENCES_ENDPOINT = "/api/auction-preferences"`; `AUCTION_PREFERENCES_UPSTREAM_PATH = "/auction-preferences/"`; `AUCTION_PREFERENCES_QUERY_KEY = ["auction-preferences"] as const`; `AUCTION_PREFERENCES_TAG = "auction-preferences"`; `AUCTION_PREFERENCES_REVALIDATE = 3600`; `AUCTION_PREFERENCES_STALE_TIME = 5 * 60 * 1000`.
- [x] T004 [P] Create `features/auction-preferences/types.ts` per data-model.md §1–§2: `AuctionPreference` as a type alias of `Option` from `@shared/types/option` (`id: number; // positive integer`, `name: string; // trimmed, non-blank`); `AuctionPreferencesState = SectionState<AuctionPreference[]>` from `@core/section-state` (`{ status: "loading" } | { status: "empty" } | { status: "error"; error: string } | { status: "success"; data: AuctionPreference[] }`, "`success.data` is never empty").

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Pure rules, catalog mapping, backend error reading, server-only upstream read, BFF route, client hook, the shared `AuctionPreferencesField`, entry points, and the session flag in `core/auth`. Every story depends on these.

**⚠️ CRITICAL**: No user story work can begin until this phase is green.

### Tests first (red)

- [x] T005 [P] Write `features/auction-preferences/__tests__/rules.test.ts` per data-model.md §3: `effectiveMinimum(size)` is "`Math.min(3, size)`; `0` → group not shown and not required" (sizes 0, 1, 2, 3, 10); `sanitizeSelection(ids, catalog)` keeps "ids in the catalog, no duplicates, catalog order" (duplicates, stale ids, reversed input order); `preferencesIssue(ids, catalog)` is "`null` if catalog empty or `sanitizeSelection(ids, catalog).length >= effectiveMinimum`; else `minimumMessage(min)`" (stale ids never count, no maximum); `minimumMessage(1)` = "Selecciona al menos 1 preferencia.", `minimumMessage(2|3)` = "Selecciona al menos {n} preferencias."; `hintText(1)` = "Elige al menos 1 tipo de subasta que te interesa.", `hintText(2|3)` = "Elige al menos {n} tipos de subasta que te interesan.". Run: red.
- [x] T006 [P] Write `features/auction-preferences/__tests__/catalog-mapper.test.ts`: `mapCatalog(raw)` per data-model.md §1 "items that are not objects, have a non-positive/non-integer `id` or a blank `name` are dropped; duplicates by `id` keep the first. Order kept as received"; names trimmed; only `id` and `name` kept (extra backend fields dropped); `readPreferenceIds(raw)` per §4 "array → positive integers (numbers or numeric strings), deduped, original order; anything else → `[]`" (non-array, strings, negatives, zero, floats, duplicates). Run: red.
- [x] T007 [P] Write `features/auction-preferences/__tests__/backend-error.test.ts`: `preferencesErrorOf(body)` returns the first message of `body.auction_preferences` for `{"auction_preferences": ["…"]}` and for the string form; `null` for other fields only (`{"cell_phone": [...]}`), empty array, non-string entries, `null`, arrays and non-objects. Run: red.
- [x] T008 [P] Write `features/auction-preferences/__tests__/client.test.ts` with `@core/__tests__/local-api` (`vi.mock("server-only", () => ({}))`): `fetchAuctionPreferences()` calls `GET /auction-preferences/`; 200 list → `{ status: "success", data }` in received order; 200 `[]` or all-invalid items → `{ status: "empty" }`; non-2xx → `{ status: "error" }`; body not an array → `error`; never throws. Run: red.
- [x] T009 [P] Write `features/auction-preferences/hooks/__tests__/use-auction-preferences.test.tsx` (QueryClient wrapper, stubbed `fetch`): `enabled: false` → `loading` and no request; enabled → `GET /api/auction-preferences` with `cache: "no-store"`, `credentials: "same-origin"`, key `["auction-preferences"]`; 200 `{ preferences: [...] }` → `success`; `{ preferences: [] }` → `empty`; non-OK, network error, body without an array `preferences`, or items without valid `id`/`name` → `error`; `retry: false`; `retry()` refetches and moves `error` → `loading` → `success`; two hooks share one request. Run: red.
- [x] T010 [P] Write `features/auction-preferences/__tests__/auction-preferences-field.test.tsx` per `contracts/preferences-field-ui.md` §2–§3: `empty` renders nothing; `loading` renders the `group` named "Preferencias de subasta" with the hint, `aria-busy="true"` and an sr-only `status` "Cargando preferencias…"; `error` renders an `alert` with "No pudimos cargar las preferencias." and a `button` "Reintentar" (`type="button"`) that calls `onRetry`; `success` renders one `checkbox` per option labelled with its name in catalog order, the hint `hintText(effectiveMinimum(size))` (size 2 → "al menos 2", size 1 → singular), only ids present in `state.data` checked (stale ids ignored); toggling calls `onChange` with the new array in catalog order; `onBlur` forwarded; `error` prop renders `<p id="{id}-error" role="alert">` under the list and the fieldset gets `aria-invalid="true"` and `aria-describedby="{id}-hint {id}-error"`; `disabled` disables every checkbox; keyboard Tab + Space toggles. Run: red.
- [x] T011 [P] Write `features/auction-preferences/__tests__/entry-points.test.ts` (same approach as `features/profile-required/__tests__/entry-points.test.ts`): `index.ts` exports `AuctionPreferencesField`, `useAuctionPreferences`, the rules, `readPreferenceIds`, `preferencesErrorOf`, the types/constants and never imports `server-only` (directly or transitively through `client.ts`); `server.ts` imports `server-only` and exports `fetchAuctionPreferences` and `AUCTION_PREFERENCES_TAG`. Run: red.
- [x] T012 [P] Write `app/api/auction-preferences/__tests__/route.test.ts` with `@core/__tests__/local-api` (pattern of `app/api/occupations/__tests__/route.test.ts`): `success` → 200 `{ "preferences": [{ "id": 3, "name": "Autos" }, …] }`; `empty` → 200 `{ "preferences": [] }`; upstream failure → 502 `{ "error": "upstream" }`; every answer has `Cache-Control: private, no-store`; `dynamic === "force-dynamic"`; only `GET` exported; no cookie read; the body never carries fields beyond `id` and `name`. Run: red.
- [x] T013 [P] Extend `core/auth/__tests__/profile-completion.test.ts` per `contracts/session.md`: `readLoginCompletion` sets `auctionPreferences: flags.auction_preferences === true` (`false`, absent, non-boolean → `false`) and returns a completion when preferences are the only `true` flag; login `auction_preferences` ids ignored; `decodeCompletion`: key absent → `false` (old cookie, FR-006), `true`/`false` as is, any other type → `undefined`, all four flags `false` → `undefined`; `toCompletionView` lists `"auctionPreferences"` last (`COMPLETION_FIELDS` order) with no preferences value; `parseCompletionView` accepts `"auctionPreferences"`, still rejects duplicates and unknown names; `completeFields(stored, saved, ["auctionPreferences"])` clears the flag, `completeFields(stored, saved)` keeps it, and returns `undefined` when no flag remains. Run: red.
- [x] T014 [P] Extend `core/auth/__tests__/session-cookie.test.ts`: a cookie written before 046 (three `missing` keys only) decodes with `missing.auctionPreferences === false` and the session stays valid; a non-boolean `auctionPreferences` drops only the completion, never the session. Run: red.
- [x] T015 [P] Extend `core/auth/__tests__/session-view.test.ts`: the view `fields` includes `"auctionPreferences"` when flagged and the view carries no preferences value and no token. Run: red.

### Implementation

- [x] T016 [P] Implement `features/auction-preferences/lib/rules.ts` (`effectiveMinimum`, `sanitizeSelection`, `preferencesIssue`, `minimumMessage`, `hintText`; pure) (T005 green).
- [x] T017 [P] Implement `features/auction-preferences/lib/catalog-mapper.ts` (`mapCatalog`, `readPreferenceIds`; pure, lenient) (T006 green).
- [x] T018 [P] Implement `features/auction-preferences/lib/backend-error.ts` `preferencesErrorOf(body)` (T007 green).
- [x] T019 Implement `features/auction-preferences/client.ts` (`import "server-only"`): `fetchAuctionPreferences(): Promise<SectionState<AuctionPreference[]>>` via `httpClient.get<unknown>("/auction-preferences/", { next: { revalidate: 3600, tags: ["auction-preferences"] } })` from `@core/http-client`, mapped with `mapCatalog`; never throws (T008 green; after T017).
- [x] T020 Export `fetchAuctionPreferences` and `AUCTION_PREFERENCES_TAG` from `features/auction-preferences/server.ts` (after T019).
- [x] T021 Implement `app/api/auction-preferences/route.ts`: `export const dynamic = "force-dynamic"`, `GET` only, `Cache-Control: private, no-store`, delegates to `fetchAuctionPreferences` from `@features/auction-preferences/server`; `success`/`empty` → 200 `{ preferences }`, `error` → 502 `{ error: "upstream" }` (T012 green; after T020).
- [x] T022 [P] Implement `features/auction-preferences/hooks/use-auction-preferences.ts` (`"use client"`): `useAuctionPreferences({ enabled, endpoint? })` → `{ state: AuctionPreferencesState, retry }` per `contracts/bff.md` §4 (TanStack Query, `retry: false`, `staleTime: 5 * 60 * 1000`, `refetchOnWindowFocus: false`, `signal` forwarded; body validated with `mapCatalog`; disabled → `loading`) (T009 green; after T017).
- [x] T023 [P] Implement `features/auction-preferences/components/auction-preferences-field.tsx` (`"use client"`) per `contracts/preferences-field-ui.md` §1–§3 on `CheckboxBox` from `@shared/components/fields/checkbox-box` and `Skeleton` from `@/components/ui/skeleton`, `Button` from `@/components/ui/button`; grid 1 column below 480 px, 2 columns from 480 px; `AssetCheckboxList` in `features/want-to-sell` is not touched (T010 green; after T016).
- [x] T024 Fill `features/auction-preferences/index.ts` with the client-safe exports (field, hook, rules, `readPreferenceIds`, `mapCatalog`, `preferencesErrorOf`, constants, types) (T011 green; after T016–T023).
- [x] T025 Edit `core/auth/types.ts` per data-model.md §5: `type CompletionField = "cellPhone" | "birthDate" | "occupation" | "auctionPreferences"`; `type CompletionValueField = Exclude<CompletionField, "auctionPreferences">`; `ProfileCompletion.missing: Record<CompletionField, boolean>`; value fields stay `string | null` ("no value for auctionPreferences (flag only)"); `ProfileCompletionView` shape unchanged.
- [x] T026 Edit `core/auth/profile-completion.ts`: `COMPLETION_FIELDS = ["cellPhone", "birthDate", "occupation", "auctionPreferences"]`; `readLoginCompletion` reads `missing_fields.auction_preferences === true`; `decodeCompletion` treats an absent key as `false` and a present non-boolean as invalid; "at least one flag" over four flags; `toCompletionView`/`parseCompletionView` via the extended list; `completeFields(stored, saved, cleared: CompletionField[] = [])` with `saved: Partial<Record<CompletionValueField, string>>`. Fix any type fallout in `core/auth/session-view.ts` and `core/auth/use-session.ts` without behavior changes (T013–T015 green; after T025).

**Checkpoint**: `pnpm vitest run features/auction-preferences app/api/auction-preferences core/auth/__tests__` green; existing `core/auth` tests unchanged and green.

---

## Phase 3: User Story 1 - Choose preferences after logging in (Priority: P1) 🎯 MVP

**Goal**: A user whose login reports preferences as missing sees the "Preferencias de subasta" group in the non-dismissible "profile required" modal (alone or with the other missing fields), checks at least the minimum and saves; the flag is cleared and the modal closes.

**Independent Test**: quickstart Q2–Q7: log in as A → modal with only the group, hint "Elige al menos 3 tipos de subasta que te interesan.", focus on the first checkbox; check 2 → "Selecciona al menos 3 preferencias.", nothing sent; check 3 → modal closes and does not reopen; C → cell phone and preferences in one `POST /profile/info/`; B and old sessions → no group.

### Tests for User Story 1 (red first)

- [x] T027 [P] [US1] Extend `features/profile-required/__tests__/schemas.test.ts`: `createProfileRequiredSchema({ …, preferences })` with `auctionPreferences` flagged and catalog sizes 0 (rule skipped), 2 (minimum 2) and 5 (minimum 3, message "Selecciona al menos 3 preferencias." at path `auctionPreferences`); stale ids do not count; not flagged → never validated even with a catalog; existing field rules unchanged (FR-019). Run: red.
- [x] T028 [P] [US1] Extend `features/profile-required/lib/__tests__/payload.test.ts`: `pickShownValues` keeps `auctionPreferences` only when flagged; `buildProfileInfoPayload` adds `auction_preferences: sanitizeSelection(…)` (deduped, catalog order, stale ids dropped) only when flagged and the catalog is non-empty; omitted otherwise; other keys unchanged. Run: red.
- [x] T029 [P] [US1] Extend `features/profile-required/__tests__/actions.test.ts` (local API; mock paths via `@` aliases): prefs-only save with ≥ minimum → one `POST /profile/info/` carrying `auction_preferences`, `completeFields` clears `auctionPreferences`, result `profileCompletion` without it (or `null`); mixed save (cell phone + preferences) → one request with both; `auctionPreferences` key allowed when flagged but not required by `matchesFlags`, rejected when not flagged; below minimum → `failed` and no upstream call; catalog `error` → `failed`; catalog `empty` → preferences not validated, not sent, flag kept; client ids not in the catalog never sent. Run: red.
- [x] T030 [P] [US1] Extend `features/profile-required/__tests__/profile-required-gate.test.tsx` per research R9: not flagged → the catalog is never queried (no `fetch` to `/api/auction-preferences`); preferences the only flagged field → renders nothing while `loading`, nothing on `empty`, opens the modal on `success` (and on `error`); preferences with other fields → the modal opens at once; the modal receives `preferences` and `onRetryPreferences`. Run: red.
- [x] T031 [P] [US1] Extend `features/profile-required/__tests__/profile-required-modal.test.tsx`: with `auctionPreferences` flagged and a `success` catalog the `group` "Preferencias de subasta" renders after the occupation fields with the hint and every option unchecked in catalog order; with other flagged fields they render together; not flagged → no group; submit below the minimum → `saveProfileRequired` not called and "Selecciona al menos 3 preferencias." under the group; ≥ minimum → called once with `auctionPreferences` (double click sends once); initial focus on the first checkbox when preferences are the only field; `empty` catalog → no group. Run: red.

### Implementation for User Story 1

- [x] T032 [US1] Edit `features/profile-required/types.ts`: `ProfileRequiredFormValues` gains `auctionPreferences: number[]` (default `[]`); `ProfileRequiredSubmitInput` may carry it (data-model.md §6–§7).
- [x] T033 [US1] Edit `features/profile-required/schemas.ts`: `createProfileRequiredSchema` takes `preferences: AuctionPreference[]`; inside the existing `superRefine`, when `auctionPreferences` is flagged call `preferencesIssue(values.auctionPreferences, preferences)` from `@features/auction-preferences` and `fail()` at `auctionPreferences`; empty array skips the rule (T027 green; after T032).
- [x] T034 [US1] Edit `features/profile-required/lib/payload.ts`: `pickShownValues` and `buildProfileInfoPayload` per T028; `ProfileInfoPayload` gains `auction_preferences?: number[]` (T028 green; after T032).
- [x] T035 [US1] Edit `features/profile-required/actions.ts` per `contracts/server-actions.md` §1 steps 3, 5, 6, 7, 10: `matchesFlags` allows-but-does-not-require `auctionPreferences`; when flagged read `fetchAuctionPreferences` from `@features/auction-preferences/server` (`error` → `FAILED`, `empty` → ignored and flag kept, `success` → schema + payload); success → `completeFields(completion, savedValues(…), sentPreferences ? ["auctionPreferences"] : [])` (T029 green; after T033–T034).
- [x] T036 [US1] Edit `features/profile-required/components/profile-required-gate.tsx`: `useAuctionPreferences({ enabled: completion?.fields.includes("auctionPreferences") === true })`; prefs-only waits for the catalog and renders nothing on `loading`/`empty`; passes `preferences: AuctionPreferencesState | null` and `onRetryPreferences` to the modal (T030 green).
- [x] T037 [US1] Edit `features/profile-required/components/profile-required-modal.tsx`: `Controller name="auctionPreferences"` rendering `AuctionPreferencesField` (id `profile-required-auction-preferences`) after the occupation fields and before the server error, shown when `shows("auctionPreferences")` and `preferences.status !== "empty"`; schema receives the catalog when `success`; initial focus on the first checkbox (else "Reintentar") when preferences are the only field; the `submitting` ref guard kept (T031 green; after T033, T036).

**Checkpoint**: `pnpm vitest run features/profile-required` green; quickstart Q2–Q7 pass against a backend with ≥ 4 catalog options.

---

## Phase 4: User Story 2 - Edit preferences on the profile page (Priority: P1)

**Goal**: The personal tab of `/admin/perfil` shows a "Preferencias de subasta" section pre-checked with the saved preferences that exist in the catalog; saving the tab sends the full chosen set, which replaces the old one.

**Independent Test**: quickstart Q8–Q9: as B, uncheck one, check another, save, reload → new set checked; uncheck until 2 remain → minimum message under the group once touched, "Guardar" disabled, hint always states the minimum.

### Tests for User Story 2 (red first)

- [x] T038 [P] [US2] Extend `features/profile/__tests__/profile-mapper.test.ts`: `mapProfile` sets `auctionPreferences: readPreferenceIds(body.auction_preferences)`; missing key → `[]`; strings/negatives/duplicates handled per data-model.md §4. Run: red.
- [x] T039 [P] [US2] Extend `features/profile/__tests__/schemas.test.ts`: `createPersonalSchema({ …, preferences })` requires the effective minimum at path `auctionPreferences`; stale ids not counted; empty catalog skips the rule; existing rules unchanged. Run: red.
- [x] T040 [P] [US2] Extend `features/profile/__tests__/payloads.test.ts`: `buildPersonalPayload(values, profile, otherIds, preferences)` adds `auction_preferences` sanitized (deduped, catalog order, stale ids dropped) and `[]` for an empty catalog; other keys unchanged. Run: red.
- [x] T041 [P] [US2] Write `features/profile/__tests__/update-profile.test.ts` (new; local API, `vi.mock("server-only", () => ({}))`, `next/headers` cookie jar as in `features/profile-required/__tests__/actions.test.ts`): `updateProfile` reads profile, occupations and the catalog in parallel; ≥ minimum → `POST /profile/info/` with `auction_preferences` and `{ ok: true, firstName, lastName }`; below minimum → `unknown` with no upstream save; catalog `error` → `unknown`; catalog `empty` → `auction_preferences: []`; 401 → `rejected()` path; session completion untouched. Run: red.
- [x] T042 [P] [US2] Write `features/profile/__tests__/personal-form.test.tsx` (new; QueryClient wrapper, stubbed `fetch` for `/api/auction-preferences`, `vi.mock("@features/profile/actions", …)`): the section "Preferencias de subasta" renders before the footer with the hint always visible; saved ids present in the catalog are checked, stale ids not shown; the catalog arriving after mount re-sets the sanitized ids unless the group was touched; below the minimum "Guardar" is disabled and, once the group is touched, "Selecciona al menos 3 preferencias." shows under the group; ≥ minimum and valid → `updateProfile` called once with `auctionPreferences`. Run: red.

### Implementation for User Story 2

- [x] T043 [US2] Edit `features/profile/types.ts`: `Profile` gains `auctionPreferences: number[]` (data-model.md §4).
- [x] T044 [US2] Edit `features/profile/lib/profile-mapper.ts` to map `auction_preferences` via `readPreferenceIds` from `@features/auction-preferences` (T038 green; after T043).
- [x] T045 [P] [US2] Edit `features/profile/schemas.ts`: `PersonalFormInput/Values` gain `auctionPreferences: number[]`; `createPersonalSchema` takes `preferences` and calls `preferencesIssue` in the existing `superRefine` (T039 green).
- [x] T046 [P] [US2] Edit `features/profile/lib/payloads.ts`: `PersonalPayload` gains `auction_preferences: number[]` built with `sanitizeSelection` (T040 green).
- [x] T047 [US2] Edit `features/profile/actions.ts` `updateProfile` per `contracts/server-actions.md` §2 steps 2–4: `Promise.all([fetchProfile, fetchProfileOccupations, fetchAuctionPreferences])`, preferences `error` → `unknown`, `empty` → rule skipped and `[]` (T041 green; after T044–T046).
- [x] T048 [US2] Edit `features/profile/components/personal-form.tsx`: new block with the `STEP_TITLE_CLASS` heading before the footer, `Controller name="auctionPreferences"` rendering `AuctionPreferencesField` (id `profile-auction-preferences`) fed by `useAuctionPreferences({ enabled: true })`; default `profile.auctionPreferences`, `setValue("auctionPreferences", sanitizeSelection(profileIds, catalog))` when the catalog loads unless touched; schema receives the catalog when `success`; button stays `disabled={!isValid || isPending}` (owner decision) and is also disabled while the catalog is `loading` or `error`; the `submitting` ref guard kept (T042 green; after T045, T047).

**Checkpoint**: `pnpm vitest run features/profile` green; quickstart Q8–Q9 pass.

---

## Phase 5: User Story 3 - Choose preferences when registering (Priority: P2)

**Goal**: `/registrarse` shows the group after the company block and before the reCAPTCHA; the minimum applies with the other field errors; the chosen set is sent with the registration.

**Independent Test**: quickstart Q10–Q11: register checking 3 → success, then logging in shows no preferences prompt and the profile shows the 3; submit with 1 checked → not sent, minimum message with the other errors, focus on the first invalid field.

### Tests for User Story 3 (red first)

- [x] T049 [P] [US3] Extend `features/register/__tests__/schemas.test.ts`: `createRegisterSchema(otherIds, documentTypes, preferences)` requires the effective minimum at `auctionPreferences` (sizes 2 and 5), stale ids not counted, `null`/empty catalog skips the rule; existing rules unchanged. Run: red.
- [x] T050 [P] [US3] Extend `features/register/__tests__/submit-payload.test.ts`: `buildRegisterPayload(values, otherIds, preferences)` adds `auction_preferences` sanitized and `[]` for an empty catalog; nothing else omitted. Run: red.
- [x] T051 [P] [US3] Extend `features/register/__tests__/actions.test.ts` (add `vi.mock("@features/auction-preferences/server", () => ({ fetchAuctionPreferences: vi.fn() }))`): `submitRegistration` reads occupations, content and the catalog in parallel; ≥ minimum → `POST /users/` body carries `auction_preferences`; below minimum → `unknown` with no POST; catalog `error` → `unknown`; catalog `empty` → `auction_preferences: []`. Run: red.
- [x] T052 [P] [US3] Extend `features/register/__tests__/register-form.test.tsx` (QueryClient wrapper, stubbed `fetch` for `/api/auction-preferences`): the group renders after the company block and before the reCAPTCHA with the hint and every option unchecked; submit below the minimum → `submitRegistration` not called, "Selecciona al menos 3 preferencias." under the group alongside other field errors, focus on the first invalid field (first checkbox when it is the first invalid); ≥ minimum and valid → called once with `auctionPreferences`. Run: red.

### Implementation for User Story 3

- [x] T053 [P] [US3] Edit `features/register/schemas.ts`: `RegisterFormInput/Values` gain `auctionPreferences: number[]` (default `[]`); `createRegisterSchema(otherIds, documentTypes, preferences: AuctionPreference[] | null)` calls `preferencesIssue` (T049 green).
- [x] T054 [P] [US3] Edit `features/register/lib/submit-payload.ts`: `RegisterPayload` gains `auction_preferences: number[]` via `sanitizeSelection` (T050 green).
- [x] T055 [US3] Edit `features/register/actions.ts` `submitRegistration` per `contracts/server-actions.md` §3 steps 1–3 (T051 green; after T053–T054).
- [x] T056 [US3] Edit `features/register/components/register-form.tsx`: `Controller name="auctionPreferences"` rendering `AuctionPreferencesField` (id `register-auction-preferences`) after the company block and before the reCAPTCHA, fed by `useAuctionPreferences({ enabled: true })`; schema receives the catalog when `success`; `focusFirstInvalid` reaches the first checkbox; the `submitting` ref guard kept (T052 green; after T053).

**Checkpoint**: `pnpm vitest run features/register` green; quickstart Q10–Q11 pass.

---

## Phase 6: User Story 4 - Clear feedback when the catalog or the save fails (Priority: P2)

**Goal**: In the three places, catalog loading/error blocks submitting and shows the loading placeholder or "No pudimos cargar las preferencias." + "Reintentar"; a backend `400 {"auction_preferences": [...]}` shows its message under the group and keeps the entered values.

**Independent Test**: quickstart Q12–Q13: block `/api/auction-preferences` and open each place → error + "Reintentar", form not submittable; unblock and retry → checkboxes (saved ones checked on the profile). Action tests cover the backend rejection.

### Tests for User Story 4 (red first)

- [x] T057 [P] [US4] Extend `features/profile-required/__tests__/actions.test.ts`: upstream `400 {"auction_preferences": ["…"]}` → `{ ok: false, kind: "failed", message: "…", field: "auctionPreferences" }`; other 400 bodies keep `saveErrorMessage` without `field`; flag not cleared on failure. Run: red.
- [x] T058 [P] [US4] Extend `features/profile-required/__tests__/profile-required-modal.test.tsx`: catalog `loading` → placeholder and submit prevented (`trigger()` called, no save); `error` → `alert` + "Reintentar" calls `onRetryPreferences`, submit prevented; after retry → checkboxes and submit works; a `field: "auctionPreferences"` result → message under the group via `setError`, no banner, values kept. Run: red.
- [x] T059 [P] [US4] Extend `features/profile/__tests__/update-profile.test.ts`: `400 {"auction_preferences": ["…"]}` → `{ ok: false, kind: "validation", message, field: "auctionPreferences" }` before `failureOf`; other failures unchanged. Run: red.
- [x] T060 [P] [US4] Extend `features/profile/__tests__/personal-form.test.tsx`: catalog `loading`/`error` → "Guardar" disabled; `error` → "No pudimos cargar las preferencias." + "Reintentar"; retry → checkboxes with the saved ids checked; a `field: "auctionPreferences"` result → message under the group, no toast, values kept. Run: red.
- [x] T061 [P] [US4] Extend `features/register/__tests__/actions.test.ts`: `400 {"auction_preferences": ["…"]}` → `{ ok: false, kind: "validation", message, field: "auctionPreferences" }` before `toFailure`; other failures unchanged. Run: red.
- [x] T062 [P] [US4] Extend `features/register/__tests__/register-form.test.tsx`: catalog `loading`/`error` → submit prevented and errors revealed (`trigger()`), `submitRegistration` not called; retry → checkboxes; a `field: "auctionPreferences"` result → message under the group, reCAPTCHA reset as today, no toast, values kept. Run: red.

### Implementation for User Story 4

- [x] T063 [P] [US4] Edit `features/profile-required/types.ts` and `features/profile-required/actions.ts`: `ProfileRequiredResult` failure gains `field?: "auctionPreferences"` (data-model.md §8); check `preferencesErrorOf(body)` before `saveErrorMessage` (T057 green).
- [x] T064 [US4] Edit `features/profile-required/components/profile-required-modal.tsx`: `onFormSubmit` prevents and `trigger()`s when the group is shown and the catalog is not `success`; `field: "auctionPreferences"` → `setError("auctionPreferences", { message })` with no banner (T058 green; after T063).
- [x] T065 [P] [US4] Edit `features/profile/types.ts` and `features/profile/actions.ts`: `ProfileActionFailure` `validation` gains `field?: "auctionPreferences"`; check `preferencesErrorOf(body)` before `failureOf` (T059 green).
- [x] T066 [US4] Edit `features/profile/components/personal-form.tsx`: `field: "auctionPreferences"` → `setError` with no toast; error state and retry wired through `useAuctionPreferences().retry` (T060 green; after T065).
- [x] T067 [P] [US4] Edit `features/register/types.ts` and `features/register/actions.ts`: `RegisterSubmitResult` `validation` gains `field?: "auctionPreferences"`; check `preferencesErrorOf(body)` before `toFailure` (T061 green).
- [x] T068 [US4] Edit `features/register/components/register-form.tsx`: `onSubmit` prevents and `trigger()`s while the catalog is `loading`/`error`; `field: "auctionPreferences"` → `setError`, reCAPTCHA reset, no toast; retry wired (T062 green; after T067).

**Checkpoint**: `pnpm vitest run features/profile-required features/profile features/register` green; quickstart Q12–Q13 pass.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T069 (LEFT FOR OWNER: spec written, lint/tsc clean; run not done) [P] Extend `e2e/profile-required-live.spec.ts` (opt-in, skipped without its env vars): for a flagged account the "Preferencias de subasta" group is visible in the modal; `@axe-core/playwright` reports no serious/critical violations in the loading, unchecked and error-message states (SC-006); check 375/768/1440 px (no horizontal scroll, 1 column below 480 px).
- [x] T070 Run `pnpm vitest run --coverage features/auction-preferences` → ≥ 80 % statements/branches; add missing behavior tests if below.
- [x] T071 Confirm FR-019 scope: `git diff --stat -- features/want-to-sell` is empty and existing tests of the modal, profile and register stay green without edits to their unrelated assertions.
- [x] T072 Run the full suite `pnpm vitest run` → green.
- [x] T073 Run `pnpm tsc --noEmit` → zero errors.
- [x] T074 Run `pnpm eslint .` → zero errors and zero warnings (all imports and `vi.mock` paths `@` aliases).
- [ ] T075 (LEFT FOR OWNER: manual walk not done) Walk quickstart.md Q1–Q16 against a backend with ≥ 4 catalog options and accounts A, B, C; record results.
- [x] T076 Add a dated Change log entry (implementation done, any deviations) to `specs/046-preferencias-subasta/spec.md` and `specs/046-preferencias-subasta/plan.md` before committing.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none.
- **Foundational (Phase 2)**: needs Setup. Blocks every story.
- **US1 (Phase 3)**: needs Foundational. MVP.
- **US2 (Phase 4)**: needs Foundational only; independent of US1 (different feature folder).
- **US3 (Phase 5)**: needs Foundational only; independent of US1/US2.
- **US4 (Phase 6)**: needs the matching story's form wiring: modal tasks after US1 (T035, T037), profile tasks after US2 (T047, T048), register tasks after US3 (T055, T056). The three US4 tracks are independent of each other.
- **Polish (Phase 7)**: after all stories.

### Within each phase

- Test task first, run red, then the matching implementation task makes it green.
- Constants/types → pure rules and mapper → server-only client → `server.ts` → route; hook and field after the rules; `index.ts` last.
- `core/auth/types.ts` → `core/auth/profile-completion.ts`.
- Per form: types → schema and payload → Server Action → component.

### Parallel Opportunities

- Phase 1: T003, T004.
- Phase 2 tests: T005–T015 all in parallel. Implementation: T016–T018 in parallel; T019 after T017; T020 after T019; T021 after T020; T022 after T017 and T023 after T016 (both parallel with T019–T021); T024 after T016–T023; T025–T026 in parallel with the catalog track.
- After Phase 2, US1, US2 and US3 can run in parallel (separate folders: `features/profile-required`, `features/profile`, `features/register`).
- US1 tests T027–T031 in parallel. US2 tests T038–T042 in parallel; T045, T046 in parallel. US3 tests T049–T052 in parallel; T053, T054 in parallel.
- US4 tests T057–T062 in parallel; T063, T065, T067 in parallel.

---

## Parallel Example: Foundational and User Story 1

```bash
# Foundational tests (red) together:
T005 rules.test.ts   T006 catalog-mapper.test.ts   T007 backend-error.test.ts   T008 client.test.ts
T009 use-auction-preferences.test.tsx   T010 auction-preferences-field.test.tsx   T011 entry-points.test.ts
T012 app/api/auction-preferences route.test.ts   T013 profile-completion.test.ts   T014 session-cookie.test.ts   T015 session-view.test.ts

# US1 tests (red) together:
T027 schemas.test.ts   T028 payload.test.ts   T029 actions.test.ts   T030 profile-required-gate.test.tsx   T031 profile-required-modal.test.tsx
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1 + Phase 2 (catalog module, BFF route and session flag fully tested).
2. Phase 3 (US1) → validate quickstart Q2–Q7. Stop and demo: the existing user base can be prompted after login.

### Incremental Delivery

1. US2 (profile edit, also P1) → Q8–Q9.
2. US3 (registration) → Q10–Q11.
3. US4 (error/retry states and backend rejection in the three places) → Q12–Q13.
4. Polish: E2E + axe, coverage, full suite, `tsc`, `eslint`, quickstart walk, change log.

---

## Notes

- `[P]` = different files, no dependency on an incomplete task.
- Strict TDD: never write an implementation task's code before its test task is red.
- No new dependencies and no new env variables. Do not run `next build`; do not run `prettier --write` on whole files.
- `features/want-to-sell` (`AssetCheckboxList`) is not touched (research R5, FR-019).
- Work stays on `main`; record a dated change note in this module before each commit.
