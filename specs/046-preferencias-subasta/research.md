# Research: Auction Preferences (046)

Phase 0 decisions. Each item: Decision / Rationale / Alternatives considered. Code references are `path:line` at the time of planning (2026-12-01).

## R1 — How the session stores "preferences missing"

**Decision**: Flag only. `CompletionField` (`core/auth/types.ts:13`) gains `"auctionPreferences"`; `ProfileCompletion.missing` (`core/auth/types.ts:17`) becomes `Record<CompletionField, boolean>` with the new key. The value fields (`cellPhone`, `birthDate`, `occupation`, all `string | null`, `core/auth/types.ts:18-20`) are unchanged and typed by a new `CompletionValueField = Exclude<CompletionField, "auctionPreferences">`. The login's `auction_preferences` ids are **not** stored.

**Rationale**:
- The backend contract says `missing_fields.auction_preferences === true` means the user has **no** preference (`docs/frontend-auction-preferences.md` §3), so there is nothing to pre-check in the modal; the spec's edge case allows "otherwise empty" (spec Edge Cases, "Login says missing…").
- Keeps every stored value `string | null`, so `decodeCompletion`'s strict value check (`core/auth/profile-completion.ts:57`) and `toCompletionView` (`:71-81`) need no array validation; the cookie stays small.
- `ProfileCompletionView` (`core/auth/types.ts:24-29`) only gains a possible `"auctionPreferences"` entry in `fields`; the client needs nothing else.

**Alternatives considered**:
- *Typed value (`auctionPreferences: number[]`) in `ProfileCompletion` and the view*: needs array decoding in the cookie, in `parseCompletionView` and in `completeFields`; useful only for the backend-inconsistency case, which the spec resolves as "start empty". Rejected.
- *Separate cookie or separate session key*: a second source of truth for the same login answer. Rejected.

## R2 — Old session cookies

**Decision**: `decodeCompletion` (`core/auth/profile-completion.ts:50-68`) reads `missing.auctionPreferences` as: absent (`undefined`) → `false`; boolean → as is; any other type → the whole completion is `undefined` (today's strict rule). The "at least one flag" check (`:61`) runs over all four flags. `parseCompletionView` (`:84-98`) accepts `"auctionPreferences"` through the extended `COMPLETION_FIELDS`.

**Rationale**: FR-006 and the owner decision: a cookie written before the deploy has only the three keys and must decode as "not missing" without logging the user out. `decodeSession` (`core/auth/session-cookie.ts:38`) already drops only the completion, never the session, on a malformed completion.

**Alternatives considered**: *Treat a malformed new key as `false`*: would hide tampering/corruption; the existing decoder treats any malformed field as "no completion". Rejected for consistency.

## R3 — Where the catalog code lives

**Decision**: New feature `features/auction-preferences/` with `index.ts` (client-safe: field, hook, rules, types, constants) and `server.ts` (server-only: `fetchAuctionPreferences`, tag). Consumers: `features/profile-required`, `features/profile`, `features/register`, `app/api/auction-preferences/route.ts`.

**Rationale**:
- Screaming architecture: the domain concept is visible at the top level, like `features/auction-visits`.
- Principle II reserves `core/` for infrastructure (HTTP client, auth, env) and `shared/` for UI without domain logic. The group carries domain copy and rules ("Preferencias de subasta", minimum 3), so it is not `shared/`.
- Cross-feature imports through public entries already exist: `features/profile-required/actions.ts:10,16` imports `@features/profile/server` and `@features/register`; `features/profile/client.ts:9` imports `@features/register`.
- Two entries (client-safe + server-only) follow `features/profile/index.ts` / `server.ts` and `features/auction-visits`.

**Alternatives considered**:
- *`core/auction-preferences`*: domain data in infrastructure. Rejected.
- *Inside `features/profile`*: registration and the modal would depend on the profile page feature for an unrelated catalog. Rejected.
- *Inside `features/register` (like occupations)*: the occupations precedent (`features/register/client.ts:77`) couples the modal and profile to registration; not repeated.

## R4 — BFF route for the public catalog

**Decision**: `app/api/auction-preferences/route.ts`, `GET` only, `dynamic = "force-dynamic"`, `Cache-Control: private, no-store`, calling `fetchAuctionPreferences()` (Data Cache inside, `revalidate: 3600`, tag `auction-preferences`). Answers `200 { preferences: AuctionPreference[] }` for success **and** for an empty catalog, `502 { error: "upstream" }` on failure.

**Rationale**:
- Same shape and headers as `app/api/occupations/route.ts` (`GET` → `{ occupations }`, 502 on failure), so the client hook mirrors `features/profile-required/hooks/use-occupations.ts`.
- Unlike occupations (where empty is an error, `route.ts` 502 on `status !== "success"`), an empty preferences catalog is a valid state that hides the group (FR-014), so it must not look like a failure.
- The browser never calls the backend directly; the API base URL stays server-side (Principle IV, single typed client).

**Alternatives considered**:
- *Browser fetches `NEXT_PUBLIC_API_URL/auction-preferences/` directly*: bypasses the typed client and the Data Cache; CORS unknown. Rejected.
- *Server Action for the read*: Next docs reserve actions for mutations and serialize them. Rejected (same reasoning as 044 R2).
- *Read only on the server and pass as props*: see R6.

## R5 — Checkbox group component

**Decision**: New `features/auction-preferences/components/auction-preferences-field.tsx` built on the shared `CheckboxBox` (`shared/components/fields/checkbox-box.tsx`). `AssetCheckboxList` (`features/want-to-sell/components/fields/asset-checkbox-list.tsx:22-52`) stays where it is, unchanged.

**Rationale**:
- `AssetCheckboxList` has no `fieldset`/`legend`, hint, `aria-describedby`, `role="alert"` error or loading/error states, all required by FR-013/FR-016. Adding them changes its markup and the want-to-sell tests (`features/want-to-sell/__tests__/asset-checkbox-list.test.tsx`), which FR-019's spirit and the 006 decision ("`asset-checkbox-list.tsx` se queda en la feature", `specs/006-contacto/research.md:47`) argue against.
- The shared primitive (`CheckboxBox`) is already lifted (013 R-table); the toggle logic is three lines and does not justify a shared abstraction with one more consumer.
- Same visual language: 24 px box, 1 column < 480 px, 2 columns from 480 px (`asset-checkbox-list.tsx:13`).

**Alternatives considered**:
- *Lift `AssetCheckboxList` to `shared/components/fields/checkbox-list.tsx`*: forces want-to-sell edits and the Material error strut onto the new forms. Rejected.
- *New generic `shared/components/fields/checkbox-group.tsx` + thin domain wrapper*: valid, but a second consumer does not exist yet. Revisit if want-to-sell adopts the accessible group later.

## R6 — Where the catalog is read

**Decision**: In the browser, through one hook `useAuctionPreferences({ enabled })` (query key `["auction-preferences"]`, `retry: false`, `staleTime: 5 min`, `refetchOnWindowFocus: false`), in all three places. Each Server Action reads the catalog again on the server (`fetchAuctionPreferences`) to validate ids and the minimum.

**Rationale**:
- FR-013/FR-018 require the same loading/error/"Reintentar" states in the three places. A client read gives the group its own retry without failing the whole page (today `loadProfilePage` returns `error` when occupations fail, `features/profile/server.ts:19`; `RegisterSection` fails when occupations fail).
- One cached query shared by the modal, the profile and registration.
- Server-side re-validation is required because a Server Action is a public POST endpoint (`features/register/actions.ts:20-26`).

**Alternatives considered**:
- *Server read in `loadProfilePage`/`RegisterSection` passed as props*: a failed read would need its own retry path (server action + `router.refresh`, `shared/components/retry-button.tsx`) and the modal would still need the client path; two code paths for one group. Rejected.
- *Server read as `initialData` + client fallback*: removes the loading flash but doubles the paths to test. Deferred; can be added later without contract changes.

## R7 — Minimum and selection rules

**Decision** (`features/auction-preferences/lib/rules.ts`, pure):
- `effectiveMinimum(catalogSize) = Math.min(MIN_PREFERENCES /* 3 */, catalogSize)`; `0` means "not required" (empty catalog).
- `sanitizeSelection(ids, catalog)`: keeps ids present in the catalog, removes duplicates, returns them in catalog order.
- `preferencesIssue(ids, catalog): string | null`: `null` when the catalog is empty or `sanitizeSelection(ids).length >= effectiveMinimum`; else `minimumMessage(min)`.
- `minimumMessage(n)`: `"Selecciona al menos {n} preferencias."`, `"Selecciona al menos 1 preferencia."` for 1. `hintText(n)`: `"Elige al menos {n} tipos de subasta que te interesan."`, `"Elige al menos 1 tipo de subasta que te interesa."` for 1.

**Rationale**: FR-003/FR-004/FR-005/FR-011 in one place; every schema calls `preferencesIssue` inside its existing single `superRefine` (`features/profile-required/schemas.ts:45`, `features/profile/schemas.ts:51`, `features/register/schemas.ts`), so the three forms report the same message (FR-018).

**Alternatives considered**: *A shared zod sub-schema*: the forms already use one `superRefine` per form with a `fail()` helper; a function returning the message fits that pattern. Rejected.

## R8 — Modal save with preferences

**Decision** (`features/profile-required/actions.ts`):
- `matchesFlags` (`:25-33`): `auctionPreferences` is an allowed key when flagged, but not a required key (the server decides with the catalog).
- When flagged, the action reads the catalog. Catalog `error` → `FAILED`. Catalog `empty` → preferences not required, not sent, flag kept. Catalog `success` → schema requires the minimum; payload carries `auction_preferences: sanitizeSelection(...)`.
- On success, `completeFields` clears `auctionPreferences` only when preferences were sent. Its signature becomes `completeFields(stored, saved, cleared: CompletionField[] = [])`, where `cleared` lists flag-only fields to clear.
- `400` with `auction_preferences` → `{ ok: false, kind: "failed", message, field: "auctionPreferences" }`; the modal shows it under the group and keeps the values. Other failures keep `saveErrorMessage` (`features/profile-required/lib/save-error.ts`).

**Rationale**: FR-008 (one save with the other fields, flag cleared on success), FR-014 (empty catalog not required), FR-015 (backend message under the group). Keeping the flag on an empty catalog means the user is asked once admins add options.

**Alternatives considered**: *Clear the flag on an empty catalog*: the user would never be asked later. Rejected.

## R9 — Gate behavior

**Decision** (`features/profile-required/components/profile-required-gate.tsx:14-38`):
- `useAuctionPreferences({ enabled: completion?.fields.includes("auctionPreferences") === true })`.
- Preferences flagged **with other fields**: the modal opens at once; the group shows its own state.
- Preferences the **only** flagged field: the gate renders nothing while the catalog is `loading`; on `empty` it renders nothing; on `error` or `success` it opens the modal.
- The modal receives `preferences: AuctionPreferencesState | null` (`null` when not flagged) and `onRetryPreferences`, like `occupations` (`profile-required-modal.tsx:46-48`).

**Rationale**: FR-014 ("a modal whose only missing field is preferences MUST NOT open") without an open-then-close flash. Error still opens, so the user sees "No pudimos cargar las preferencias." with "Reintentar" (FR-013).

**Alternatives considered**: *Always open and close on empty*: visible flash of a non-dismissible dialog. Rejected.

## R10 — Backend 400 for preferences

**Decision**: `preferencesErrorOf(body)` returns the first message of `body.auction_preferences` (array of strings or a string), else `null`. Each action checks it before its generic mapping and returns a field-tagged failure. Forms call `setError("auctionPreferences", { message })` and keep values.

**Rationale**: FR-015 and the error table in `docs/frontend-auction-preferences.md` ("Errores"). The generic `firstErrorMessage` (`shared/lib/submit-errors.ts`) picks the first key of the body, which may be another field; the preference message must land under the group.

**Alternatives considered**: *Toast only (current profile/register behavior)*: the spec asks for the message under the group. Rejected for this field only; other fields keep the toast (FR-019).

## R11 — Profile form specifics

**Decision**:
- `mapProfile` (`features/profile/lib/profile-mapper.ts:50-72`) adds `auctionPreferences: readPreferenceIds(body.auction_preferences)` (positive integers, deduped; anything else `[]`).
- `PersonalForm` (`features/profile/components/personal-form.tsx:60`) adds a section titled "Preferencias de subasta" before the footer (`:307`), controlled by RHF `auctionPreferences: number[]`, default `profile.auctionPreferences`. When the catalog arrives, `setValue("auctionPreferences", sanitizeSelection(profileIds, catalog))` unless the user already touched the group (same pattern as the modal's occupation pre-selection, `profile-required-modal.tsx:120-125`).
- Submit stays `disabled={!isValid || isPending}` (`:308`), and is also disabled while the catalog is `loading` or `error` (FR-013).
- `updateProfile` (`features/profile/actions.ts:61-87`) reads profile, occupations and the preferences catalog in parallel; `PersonalPayload` gains `auction_preferences: number[]` (sanitized; `[]` when the catalog is empty).

**Rationale**: FR-010/FR-011 and the assumption "saved with the personal tab". Keeping the disabled button respects FR-019; the hint always states the minimum (open question 1).

**Alternatives considered**: *Separate save for preferences*: contradicts the owner decision. Rejected.

## R12 — Registration specifics

**Decision**:
- `RegisterFormValues` (`features/register/schemas.ts:24-43`) gains `auctionPreferences: number[]` (default `[]`). `createRegisterSchema(otherIds, documentTypes, preferences)` takes the catalog (`AuctionPreference[] | null`; `null` while not loaded → not validated client-side, but submit is guarded).
- The group sits after the company block and before the reCAPTCHA (`features/register/components/register-form.tsx:414-416`).
- Submit guard: while the catalog is `loading`/`error`, `onSubmit` prevents the call and reveals errors (as the modal does for occupations, `profile-required-modal.tsx:152-160`).
- `RegisterPayload` (`features/register/lib/submit-payload.ts:9-33`) gains `auction_preferences: number[]` (sanitized; `[]` for an empty catalog).
- `submitRegistration` (`features/register/actions.ts:27-44`) reads the catalog with occupations and content; catalog `error` → `{ ok: false, kind: "unknown" }`.
- A preferences 400 → `{ ok: false, kind: "validation", message, field: "auctionPreferences" }`; the form sets the field error, resets the reCAPTCHA as today (`:162-165`) and shows no toast for that case.

**Rationale**: FR-012, FR-015, FR-019. `auction_preferences` is optional upstream (`docs/frontend-auction-preferences.md` §2); the site enforces the minimum.

**Alternatives considered**: *Fetch the catalog in `RegisterSection` on the server*: see R6.
