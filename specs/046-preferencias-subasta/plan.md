# Implementation Plan: Auction Preferences

**Branch**: `046-preferencias-subasta` (spec folder only; work stays on `main`) | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/046-preferencias-subasta/spec.md`; backend contract [`docs/frontend-auction-preferences.md`](../../docs/frontend-auction-preferences.md) (authoritative).

## Summary

Users pick the kinds of auction they care about from an admin-managed catalog. The same "Preferencias de subasta" checkbox group (minimum 3, or the catalog size when smaller) appears in three places: the non-dismissible "profile required" modal (when the login reports `missing_fields.auction_preferences === true`), its own "Preferencias de subasta" tab of `/admin/perfil` (own save, since 2026-12-01) and the registration form `/registrarse`.

Technical approach:

1. **New feature `features/auction-preferences/`** owns everything about the catalog: types, the server-only upstream read (`GET /auction-preferences/`), pure rules (effective minimum, selection sanitizing, messages, backend error reading), the TanStack Query hook and the shared `AuctionPreferencesField` group. `index.ts` is client-safe; `server.ts` is the server-only entry (same two-entry precedent as `features/profile` and `features/auction-visits`).
2. **BFF Route Handler `GET /api/auction-preferences`** proxies the public catalog (pattern of `app/api/occupations/route.ts`), answering `200 { preferences: [] }` for an empty catalog (a valid state, FR-014) and `502` on failure (retry).
3. **Session flag, flag only**: `core/auth` gains `auctionPreferences` as a fourth `CompletionField`, stored as a boolean in `ProfileCompletion.missing` with **no stored value**. `decodeCompletion` treats an absent key as `false`, so old cookies stay valid (FR-006).
4. **Three integrations** reuse the field and the pure rules: `features/profile-required` (schema, payload, `saveProfileRequired`, gate/modal), `features/profile` (mapper, schema, payload, `updateProfile`, `PersonalForm`) and `features/register` (schema, payload, `submitRegistration`, `RegisterForm`). Each Server Action re-reads the catalog, re-validates the minimum and sends the sanitized ids. A `400 {"auction_preferences": [...]}` is mapped to the group.

## Technical Context

**Language/Version**: TypeScript 5 (`strict`), React 19, Next.js 16 App Router.

**Primary Dependencies**: `@tanstack/react-query` 5 (catalog read in the browser), `react-hook-form` 7 + `zod` 4 + `@hookform/resolvers` (the three forms), shared `CheckboxBox` (`shared/components/fields/checkbox-box.tsx`), `@/components/ui/skeleton`, `@/components/ui/button`. No new dependencies.

**Storage**: No browser storage. The "preferences missing" flag lives in the existing httpOnly session cookie (`core/auth/session-cookie.ts`). The catalog is cached server-side in the Next Data Cache (`revalidate: 3600`, tag `auction-preferences`) and client-side in the TanStack Query cache.

**Testing**: Vitest + React Testing Library (jsdom) for pure rules, mapper, schemas, payloads, Server Actions, Route Handler, hook and components; route/action/upstream tests use the real local HTTP server helper (`@core/__tests__/local-api`), no mocks of the API (constitution IV). Playwright opt-in live check extended in `e2e/profile-required-live.spec.ts` with `@axe-core/playwright` (SC-006). Strict TDD: tests are written first and fail before the code.

**Target Platform**: Web; 375 / 768 / 1440 px.

**Project Type**: Web application (single Next.js app).

**Performance Goals**: One small, cached catalog request per browser session (shared query key across the modal, the profile and registration). Server Actions read the catalog from the Data Cache (no extra upstream hit in the common case).

**Constraints**:
- `@` alias imports only, including `vi.mock` paths (Principle VIII); cross-feature imports only through `@features/<name>` / `@features/<name>/server` entries (Principle II).
- Session token never reaches the browser; all writes are Server Actions (Principle V, FR-017).
- Explicit state union for the catalog (`SectionState<AuctionPreference[]>`), no loose booleans (Principle IV).
- No `"use cache"` on session data; the catalog route is `force-dynamic` with `private, no-store` like occupations (Principle VI).
- FR-019: existing fields, validation and save behavior in the three forms stay as they are; `features/want-to-sell` is not touched.
- Spanish UI copy as in the spec; artifacts in English.

**Scale/Scope**: 1 new feature folder (~10 files + tests), 1 new Route Handler, edits in `core/auth` (types + profile-completion), `features/profile-required` (6 files), `features/profile` (6 files), `features/register` (5 files). No new env variables.

No `NEEDS CLARIFICATION` remains; decisions are in [research.md](./research.md).

## Constitution Check

*GATE: checked before Phase 0 and re-checked after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Fixed stack | RHF + Zod, TanStack Query, shared native checkbox, Tailwind; no new library | ✅ |
| II. Feature structure | New `features/auction-preferences/` with client-safe `index.ts` and server-only `server.ts`; consumers import only those entries (precedent: `profile-required` → `@features/register`, `@features/profile/server`). kebab-case files, `use*` hook | ✅ |
| III. Server by default | Only the group, the hook and the already-client forms are client code; the route handler and actions are server | ✅ |
| IV. Explicit states / typed client / no mocks | `SectionState<AuctionPreference[]>` (loading/empty/error/success); upstream via `httpClient`; 401/403 on saves keep the existing `handleUnauthorized` paths; tests use the real local HTTP server, no fixtures served by the app | ✅ |
| V. Auth in httpOnly cookies | New flag stored in the httpOnly cookie; writes in Server Actions that revalidate the session; catalog read needs no session (public) | ✅ |
| VI. Next 16 mechanics | Route Handler `force-dynamic`; no `"use cache"` on session data; Next docs for route handlers/server actions read before coding (AGENTS.md) | ✅ |
| VII. Testing (Strict TDD, ≥ 80 %) | Test list below written first; coverage measured on `features/auction-preferences` and on the edited modules | ✅ |
| VIII. Aliases + zero warnings | All imports `@…`; `pnpm eslint` zero warnings on touched paths | ✅ |
| IX. SEO | No new page; `/registrarse` and `/admin/perfil` metadata unchanged | ✅ |
| Env table | No new variable | ✅ |

**Post-design re-check** (after data-model and contracts): unchanged, all ✅. No violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/046-preferencias-subasta/
├── spec.md
├── plan.md                         # this file
├── research.md                     # R1–R12
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── bff.md                      # GET /api/auction-preferences + upstream calls
│   ├── server-actions.md           # saveProfileRequired, updateProfile, submitRegistration changes
│   ├── session.md                  # login flag, cookie decode, completion view
│   └── preferences-field-ui.md     # AuctionPreferencesField states, copy, a11y, per-form wiring
├── checklists/requirements.md
└── tasks.md                        # /speckit-tasks output (not created here)
```

### Source Code (repository root)

```text
app/api/auction-preferences/
├── route.ts                                   # GET → fetchAuctionPreferences() (new)
└── __tests__/route.test.ts                    # (new)

features/auction-preferences/                  # (new)
├── index.ts                                   # client-safe: AuctionPreferencesField, useAuctionPreferences, rules, types
├── server.ts                                  # server-only: fetchAuctionPreferences, AUCTION_PREFERENCES_TAG
├── client.ts                                  # "server-only" upstream adapter (httpClient)
├── constants.ts                               # copy (Spanish), MIN_PREFERENCES = 3, endpoint, query key, tag, revalidate
├── types.ts                                   # AuctionPreference, AuctionPreferencesState
├── lib/
│   ├── rules.ts                               # effectiveMinimum, sanitizeSelection, preferencesIssue, hintText, minimumMessage
│   ├── catalog-mapper.ts                      # wire → AuctionPreference[] (lenient), readPreferenceIds (profile/login)
│   └── backend-error.ts                       # preferencesErrorOf(body) for 400 {"auction_preferences": [...]}
├── hooks/
│   └── use-auction-preferences.ts             # TanStack Query → { state, retry }
├── components/
│   └── auction-preferences-field.tsx          # fieldset group: loading | error+Reintentar | checkboxes | null (empty)
└── __tests__/                                 # rules, catalog-mapper, backend-error, client, hook, field, entry-points

core/auth/types.ts                             # CompletionField += "auctionPreferences"; CompletionValueField (edit)
core/auth/profile-completion.ts                # COMPLETION_FIELDS, readLoginCompletion, decodeCompletion, toCompletionView, completeFields (edit)

features/profile-required/types.ts             # form values + submit input + result fieldErrors (edit)
features/profile-required/schemas.ts           # preferenceIds option, min rule (edit)
features/profile-required/lib/payload.ts       # pickShownValues, buildProfileInfoPayload (edit)
features/profile-required/actions.ts           # matchesFlags, catalog read, flag clear, 400 mapping (edit)
features/profile-required/components/profile-required-gate.tsx   # enable catalog query, empty-only rule (edit)
features/profile-required/components/profile-required-modal.tsx  # render group, submit guard, initial focus (edit)

features/profile/types.ts                      # Profile.auctionPreferences; UpdateProfileResult field error (edit)
features/profile/lib/profile-mapper.ts         # map auction_preferences (edit)
features/profile/schemas.ts                    # auctionPreferences + preferenceIds option (edit)
features/profile/lib/payloads.ts               # auction_preferences in PersonalPayload (edit)
features/profile/actions.ts                    # catalog read, validation, 400 mapping (edit)
features/profile/components/personal-form.tsx  # no preferences (removed 2026-12-01) (edit)
features/profile/components/preferences-form.tsx  # own tab "Preferencias de subasta", own save (new, 2026-12-01)

features/register/schemas.ts                   # auctionPreferences + preferenceIds (edit)
features/register/types.ts                     # RegisterSubmitResult field (edit)
features/register/lib/submit-payload.ts        # auction_preferences (edit)
features/register/actions.ts                   # catalog read, validation, 400 mapping (edit)
features/register/components/register-form.tsx # group before reCAPTCHA (~line 416), submit guard (edit)

e2e/profile-required-live.spec.ts              # opt-in: preferences group + axe (edit)
```

**Structure Decision**: The catalog is domain data used by three features, so it gets its own feature folder (screaming architecture: "auction preferences" is visible at the top level) rather than `core/` (reserved for cross-cutting infrastructure: HTTP, auth, env) or `shared/` (UI without domain logic, Principle II). `core/auth` only learns the boolean flag, which is part of the login answer it already parses. `features/want-to-sell` keeps `AssetCheckboxList` untouched (research R5).

## Key Design Decisions (details in research.md)

- **R1** Session stores the flag only (`missing.auctionPreferences: boolean`), no ids; `CompletionValueField` keeps value fields `string | null`.
- **R2** `decodeCompletion` accepts an absent `auctionPreferences` key as `false`; a present non-boolean still rejects the completion (strict, as today).
- **R3** New `features/auction-preferences` module with `index.ts` + `server.ts` entries.
- **R4** One BFF route `GET /api/auction-preferences`; empty catalog is `200 []`, failure `502`.
- **R5** New `AuctionPreferencesField` in the new feature, built on the shared `CheckboxBox`; `AssetCheckboxList` is not lifted.
- **R6** The catalog is read in the browser in all three places (one hook, same states, FR-018); Server Actions read it again on the server to validate.
- **R7** Pure rules: `effectiveMinimum = min(3, size)`; sanitize = dedupe + keep only catalog ids, in catalog order.
- **R8** Modal: preferences are allowed but not key-required by `matchesFlags`; the server decides with the catalog; success clears the flag; empty catalog keeps the flag and the gate hides the modal.
- **R9** Gate: when preferences are the only flagged field, the modal waits for the catalog (no open-then-close flash).
- **R10** Backend `400 {"auction_preferences": [...]}` → field error under the group in all three forms; other errors unchanged.
- **R11** Profile keeps "submit disabled while invalid" (FR-019); the group's error appears once touched (open question 1).
- **R12** Registration sends `auction_preferences` (sanitized ids) and omits nothing else; empty catalog sends `[]`.

## Component Tree

```text
RootLayout → AppProviders (QueryClient)
├── (public)|(admin) layout → ProfileRequiredGate (client)
│   ├── useSession → completion.fields
│   ├── useOccupations({ enabled: occupation flagged })
│   ├── useAuctionPreferences({ enabled: auctionPreferences flagged })
│   └── ProfileRequiredModal
│       ├── cellPhone / birthDate / occupation (+ other)       [unchanged]
│       └── AuctionPreferencesField (Controller "auctionPreferences")   [when flagged and catalog not empty]
├── /admin/perfil → ProfileWorkspace → PersonalForm | PreferencesForm (own tab, 2026-12-01)
│   ├── existing sections                                        [unchanged]
│   └── AuctionPreferencesField (useAuctionPreferences({ enabled: true }))  [before the footer]
└── /registrarse → RegisterSection → RegisterForm
    ├── existing fields + company block                          [unchanged]
    ├── AuctionPreferencesField                                  [before reCAPTCHA]
    └── reCAPTCHA, terms, submit                                 [unchanged]
```

Data flow: `AuctionPreferencesField` ← `useAuctionPreferences` ← `GET /api/auction-preferences` ← `fetchAuctionPreferences` ← upstream `GET /auction-preferences/`. Saves: form → Server Action (`saveProfileRequired` | `updateProfile` | `submitRegistration`) → `fetchAuctionPreferences` (validate) → `POST /profile/info/` or `POST /users/` with `auction_preferences: number[]`.

## Tests (Strict TDD — written first, red before green)

| Test file | Covers |
|---|---|
| `features/auction-preferences/__tests__/rules.test.ts` | `effectiveMinimum` (0, 1, 2, 3, 10), `sanitizeSelection` (duplicates, stale ids, order), `preferencesIssue`, `hintText`/`minimumMessage` singular/plural |
| `features/auction-preferences/__tests__/catalog-mapper.test.ts` | lenient catalog mapping; `readPreferenceIds` (non-array, strings, negatives, duplicates) |
| `features/auction-preferences/__tests__/backend-error.test.ts` | `{"auction_preferences": ["…"]}`, string form, other fields, non-object |
| `features/auction-preferences/__tests__/client.test.ts` | upstream success/empty/error/malformed via local API |
| `features/auction-preferences/hooks/__tests__/use-auction-preferences.test.tsx` | loading → success/empty/error; retry; disabled; malformed body |
| `features/auction-preferences/__tests__/auction-preferences-field.test.tsx` | every state, toggle, legend/hint/error wiring, `role="alert"`, keyboard, empty renders nothing |
| `features/auction-preferences/__tests__/entry-points.test.ts` | `index.ts` never imports `server-only`; `server.ts` does |
| `app/api/auction-preferences/__tests__/route.test.ts` | 200 list, 200 empty, 502 upstream failure, headers, `dynamic` |
| `core/auth/__tests__/profile-completion.test.ts` (extend) | login flag parsing, old cookie without key, malformed key, view, `completeFields` clearing the flag |
| `core/auth/__tests__/session-cookie.test.ts` (extend) | old cookie decodes with `auctionPreferences: false` |
| `core/auth/__tests__/session-view.test.ts` (extend) | view `fields` includes `auctionPreferences` |
| `features/profile-required/__tests__/schemas.test.ts` (extend) | min rule with catalog sizes 0/2/5; not validated when not flagged |
| `features/profile-required/lib/__tests__/payload.test.ts` (extend) | `auction_preferences` only when flagged; sanitized |
| `features/profile-required/__tests__/actions.test.ts` (extend) | prefs-only save, mixed save, below minimum → failed, catalog error → failed, empty catalog, 400 field error, flag cleared |
| `features/profile-required/__tests__/profile-required-gate.test.tsx` (extend) | prefs-only waits for catalog, empty catalog renders nothing, not flagged never queries |
| `features/profile-required/__tests__/profile-required-modal.test.tsx` (extend) | group rendered with other fields, submit blocked while loading/error, min message, server field error, double submit |
| `features/profile/__tests__/profile-mapper.test.ts` (extend) | `auctionPreferences` mapping |
| `features/profile/__tests__/schemas.test.ts` (extend) | min rule, stale ids not counted |
| `features/profile/__tests__/payloads.test.ts` (extend) | `auction_preferences` sanitized |
| `features/profile/__tests__/update-profile.test.ts` (new) | `updateProfile` with preferences: success, below min, catalog error, 400 field error, 401 |
| `features/profile/__tests__/preferences-form.test.tsx` (new) | tab pre-checked with valid saved ids, stale ids hidden, disabled submit below min, error under group |
| `features/register/__tests__/schemas.test.ts`, `submit-payload.test.ts`, `actions.test.ts`, `register-form.test.tsx` (extend) | min rule, payload, 400 field error, group placement and submit guard |
| `e2e/profile-required-live.spec.ts` (extend, opt-in) | group visible for a flagged account; axe on loading/unchecked/error states |

## Risks

| Risk | Mitigation |
|---|---|
| Strict cookie decoder drops completions written before the deploy | R2: absent key reads as `false`; dedicated old-cookie test |
| Backend returns the login flag but the catalog is empty | R8/R9: gate hides the modal; flag kept so a later catalog asks |
| Profile response omits `auction_preferences` | Mapper defaults to `[]`; the user must choose the minimum before saving (spec edge case) |
| Multipart vs JSON for `/profile/info/` | Both saves post JSON via `httpClient.post` (`core/http-client.ts:72`), so the array is sent as is; no multipart path in this feature |
| Catalog read twice on save (client + action) | Server read hits the Data Cache (1 h, tag `auction-preferences`) |
| Profile "disabled while invalid" hides the min message until touched | Hint always visible with the minimum; open question 1 |

## Open Questions for the Owner

1. **Resolved 2026-12-01 (owner): keep the disabled button.** ~~Profile save button~~: today it is disabled while the form is invalid (FR-019). With the minimum, a user below it cannot press "Guardar", so the message appears once the group is touched rather than on press (spec US2-3 says "on save"). Plan keeps the disabled button. Confirm, or enable it to show the message on press.
2. **Resolved 2026-12-01 (default accepted)**: hint wording for a minimum of 1: proposed "Elige al menos 1 tipo de subasta que te interesa." (singular). Plural for 2: "Elige al menos 2 tipos de subasta que te interesan." Confirm.

## Complexity Tracking

No constitution violations.

## Change log

- **2026-12-01** (plan): Plan created. Decisions: flag-only session storage with backward-compatible decoding; new `features/auction-preferences` module (client-safe `index.ts`, server-only `server.ts`); BFF route `GET /api/auction-preferences` (empty catalog = 200 `[]`); new `AuctionPreferencesField` on the shared `CheckboxBox` instead of lifting `AssetCheckboxList`; catalog read in the browser in all three places and re-read by each Server Action; backend `auction_preferences` errors shown under the group. Two open questions for the owner.
- **2026-12-01** (owner): Open question 1 resolved: the profile "Guardar" button stays disabled while the form is invalid, including below the preferences minimum; the minimum message shows once the group is touched and the hint always states the minimum. Open question 2 takes the proposed singular/plural wording.
- **2026-12-01** (tasks): Tasks created (`tasks.md`, T001–T076): Setup, Foundational (catalog module, BFF route, session flag), US1 modal (MVP), US2 profile, US3 registration, US4 error/retry states, Polish. Strict TDD: every implementation task follows its failing test task.
- **2026-12-01** (implementation): Code written for the planned design; details, verification and deviations are in the spec change log (2026-12-01, implementation). One deviation from the plan: `focusFirstInvalid` lands on the group fieldset when the group is the first invalid field, because the fieldset carries `aria-invalid`.
- **2026-12-01** (owner): Decision: the preferences have their own profile tab ("Preferencias de subasta") and their own save. Supersedes "saved together with the personal tab" (plan Summary and Risks) and the profile part of the disabled-button note: the button stays disabled while invalid, now on the preferences tab. Design change: `features/profile/components/preferences-form.tsx` (new, `updateAuctionPreferences` Server Action, `{auction_preferences}` only); `PersonalForm` and `updateProfile` no longer read or send preferences; the personal schema has no preferences field. Strict TDD: tests written and seen red first. Change details in the spec change log (2026-12-01, owner).
