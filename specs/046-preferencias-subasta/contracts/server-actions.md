# Contract: Server Actions (046)

Every action re-reads the session (Principle V), re-reads the catalog with `fetchAuctionPreferences()` (Data Cache) and re-validates; the client's ids are never trusted. Ids sent upstream always pass `sanitizeSelection(ids, catalog)`.

## 1. `saveProfileRequired(input)` — `features/profile-required/actions.ts:53-92`

Input: `ProfileRequiredSubmitInput` = `Partial<ProfileRequiredFormValues>`, now possibly with `auctionPreferences: number[]`.

Steps (changes in **bold**):

1. No session → `{ ok: false, kind: "unauthenticated" }`. No completion → `{ ok: true, profileCompletion: null }`.
2. `fields` = flagged fields (now up to four).
3. `matchesFlags` (`:25-33`): every input key must be allowed; **`auctionPreferences` is allowed when flagged but not required**; the value fields stay required as today. Mismatch → `FAILED`.
4. Occupation catalog as today (`:63-70`).
5. **If `auctionPreferences` is flagged: read the preferences catalog. `error` → `FAILED`. `empty` → preferences ignored (not validated, not sent, flag kept). `success` → passed to the schema.**
6. Schema `createProfileRequiredSchema({ fields, otherOccupationIds, occupationIds, preferences })` → invalid → `FAILED` (the client already showed the message).
7. Payload `buildProfileInfoPayload(…)` **adds `auction_preferences: sanitizeSelection(…)` when flagged and the catalog is non-empty**.
8. `postProfileInfo` → 401/403 → `handleUnauthorized()` + `unauthenticated`.
9. **400 with `auction_preferences` → `{ ok: false, kind: "failed", message, field: "auctionPreferences" }`.** Other failures → `{ ok: false, kind: "failed", message: saveErrorMessage(body) }` (unchanged).
10. Success → `completeFields(completion, savedValues(…), sentPreferences ? ["auctionPreferences"] : [])`, `saveSession`, `{ ok: true, profileCompletion: toCompletionView(next) }`.

## 2. `updateProfile(input)` — `features/profile/actions.ts`

Input: `PersonalFormInput`. **It carries no preferences (owner decision 2026-12-01): the preferences have their own tab and their own save (§2b), so the personal save is never blocked by the minimum and never sends `auction_preferences`.**

1. No session → `unauthenticated`.
2. `Promise.all([fetchProfile, fetchProfileOccupations])`. Profile 401 → `rejected()`. Profile/occupations not `success` → `unknown`. **The preferences catalog is not read.**
3. Schema `createPersonalSchema({ otherOccupationIds, isCompany })` → invalid → `unknown`.
4. Payload `buildPersonalPayload(values, profile, otherIds)`: **no `auction_preferences` key**, so the backend's partial update keeps the saved set.
5. `postProfileInfo` → 401/403 → `rejected()`.
6. Other failures → `failureOf` (first message of a 400, no `field`).
7. Success → `{ ok: true, firstName, lastName }` (unchanged). Session completion untouched.

## 2b. `updateAuctionPreferences(input)` — `features/profile/actions.ts` (owner decision 2026-12-01)

Input: `AuctionPreferencesFormInput` = `{ auctionPreferences: number[] }`. Used by the profile's "Preferencias de subasta" tab (`features/profile/components/preferences-form.tsx`).

1. **Untrusted input is validated before any session read**: it must be an object whose `auctionPreferences` is an array of positive integers. Anything else → `unknown`, with no session read and no upstream call.
2. No session → `unauthenticated`.
3. `fetchAuctionPreferences()` (server, Data Cache) → `error` → `unknown`. `empty` → rule skipped, `auction_preferences: []` (046 R8).
4. Schema `createAuctionPreferencesSchema(catalog)` → below the minimum (`effectiveMinimum`) → `unknown`. Stale ids are not counted.
5. Payload `buildAuctionPreferencesPayload(sanitizeSelection(ids, catalog))` = **`{ "auction_preferences": [...] }` and nothing else**, so only the set is replaced.
6. `postProfileInfo` → 401/403 → `rejected()`.
7. 400 with `auction_preferences` → `{ ok: false, kind: "validation", message, field: "auctionPreferences" }`; other failures → `failureOf` (`unknown` without a message).
8. Success → `{ ok: true }`.

## 3. `submitRegistration(input)` — `features/register/actions.ts:27-44`

Input: `RegisterFormValues` + `auctionPreferences: number[]`.

1. **`Promise.all([fetchOccupations, fetchRegisterContent, fetchAuctionPreferences])`.** Occupations not `success` → `unknown` (unchanged). **Preferences `error` → `unknown`; `empty` → rule skipped, `auction_preferences: []`.**
2. Schema `createRegisterSchema(otherIds, documentTypes, preferences)` → invalid → `unknown`.
3. Payload `buildRegisterPayload(values, otherIds, preferences)` **adds `auction_preferences`** (sanitized).
4. `POST /users/` → 2xx → `{ ok: true, personType }`.
5. **400 with `auction_preferences` → `{ ok: false, kind: "validation", message, field: "auctionPreferences" }`** before `toFailure` (`:51-57`); other failures unchanged.

## 4. Client handling of the results

| Result | Modal | Profile (preferences tab) | Register |
|---|---|---|---|
| `field: "auctionPreferences"` | `setError("auctionPreferences", { message })`; no banner; values kept | `setError(…)`; no toast; values kept | `setError(…)`; reCAPTCHA reset as today; no toast; values kept |
| other failure | unchanged (banner above "Guardar") | unchanged (toast) | unchanged (toast) |
| `unauthenticated` | unchanged | unchanged (`useSessionExpired`) | n/a |

Double submit: every form keeps its `submitting` ref guard (`profile-required-modal.tsx:128-129`, `preferences-form.tsx`, `personal-form.tsx`, `register-form.tsx:152-153`).
