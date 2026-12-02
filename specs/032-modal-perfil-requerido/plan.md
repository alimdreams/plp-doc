# Implementation Plan: Profile-required modal ("Completa tus datos")

**Branch**: `032-modal-perfil-requerido` | **Date**: 2026-11-11 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/032-modal-perfil-requerido/spec.md`

## Summary

Port Angular's `app-profile-required-modal` (`feature/live` `9cffef03`; source map
[`profile-required-modal.md`](../_source-maps/profile-required-modal.md)): a blocking "Completa tus datos"
dialog on every page with the site header for a signed-in user whose login flagged a missing phone, birth
date or occupation, closed only by a successful `POST /profile/info/`. Only DV1–DV8 differ from Angular.

- **Session** (research R1–R3, [contracts/session.md](./contracts/session.md)): the login keeps the three
  strict flags and stored values in the httpOnly session cookie (`profileCompletion`, only when a flag is
  `true`); the token-free `GET /api/auth/session` view exposes the flagged fields and their values; a
  malformed or absent completion never ends the session.
- **Server** (R8–R9, [contracts/server.md](./contracts/server.md)): `GET /api/occupations` wraps the cached
  catalog read; the Server Action `saveProfileRequired` re-validates against the session's flags and the
  catalog, posts only the flagged fields through `postProfileInfo`, clears the saved flags in the cookie,
  and ends the session centrally on 401/403.
- **UI** (R4–R6, R10, R12, [contracts/ui.md](./contracts/ui.md)): new feature `features/profile-required/`
  with a container `ProfileRequiredGate` (reads the header's `useSession()` cache) mounted next to
  `<SiteHeader />` in `app/(public)/layout.tsx` and `app/(admin)/layout.tsx`, and a presentational
  `ProfileRequiredModal` on the shared Base UI `Dialog`, non-dismissible, 480 px / 80vw, 60 % black backdrop
  without blur.
- **Reuse** (R7): register's birth date / phone messages promoted to `shared/lib/form-rules.ts`;
  `shared/lib/birth-date.ts`, `shared/lib/occupation.ts`, `OutlinedInput`/`OutlinedSelect`,
  `react-imask`, `fetchOccupations`, `postProfileInfo`.

## Technical Context

- **Language/Version**: TypeScript 5 strict, React 19.2, Next.js 16.3.6 (App Router, Turbopack), Node 24.
  Next docs to read before coding: `node_modules/next/dist/docs/` Route Handlers and Server Actions /
  `cookies()` (AGENTS.md).
- **Primary Dependencies** (all existing): `@base-ui/react` 1.8.0 (Dialog), React Hook Form 7.88 +
  `@hookform/resolvers` + Zod 4.6, `react-imask` 7.6, `@tanstack/react-query` 5.103, Tailwind v4. No new
  dependency.
- **Storage**: the existing httpOnly `plp_session` cookie (one optional key added); no browser storage.
- **Testing**: Vitest + RTL (unit project); Route Handler, Server Action, login and hook tests against
  `startLocalApi` with the cookie jar; one opt-in read-only Playwright spec. No mock of `fetch`,
  `core/http-client` or the data layer.
- **Target Platform**: desktop and mobile browsers (1440/1024/768/375).
- **Project Type**: web application (Next.js frontend over the external REST API).
- **Performance Goals**: no extra request for visitors without flags (the trigger rides on the existing
  session view); the catalog is read only when `occupation` is flagged (Data Cache 1 h server-side).
- **Constraints**: copy verbatim (SC-003); FR-019 server re-validation; cookie ≤ 4 KB (adds ≈ 200 bytes at
  most); zero ESLint warnings; ≥ 80 % coverage of the new feature.
- **Scale/Scope**: 1 new feature folder (~10 files), 1 Route Handler, 6 edited `core/auth` files, 3 shared
  lib edits, 2 layouts, 2 profile/register constant edits.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.* Constitution v2.1.0.

| Principle | Status | Notes |
| --- | --- | --- |
| I. Fixed stack | ✅ | Base UI dialog (the project's dialog system), RHF + Zod, `react-imask`, TanStack Query. No toast on success (Angular shows none). |
| II. Feature structure | ✅ | New `features/profile-required/` with one client-safe `index.ts`; cross-feature imports only through entry points (`@features/register`, `@features/profile/server`); shared rules moved to `shared/lib`; kebab-case files. |
| III. Server Components default | ✅ | Layouts stay Server Components; `"use client"` only in the gate, modal and field files. |
| IV. Typed client, explicit states, no silent 403, no mocks | ✅ | Upstream calls via `httpClient` (`postProfileInfo`, `fetchOccupations`); catalog state is a `loading/error/success` union; 401 **and** 403 clear the session centrally (`handleUnauthorized`); no mock backend, no `*_API_MODE`. |
| V. Auth in httpOnly cookies | ✅ | Flags and values only in the httpOnly cookie; the view never carries the token; nothing in `localStorage`. |
| VI. Next 16 mechanics | ✅ | Cookies written only in the Server Action; Route Handler `dynamic = "force-dynamic"`; no `"use cache"` on session data. |
| VII. Testing, Strict TDD | ✅ | Every GREEN task preceded by its RED test; ≥ 80 % coverage of `features/profile-required/**`, the Route Handler and the new `core/auth` module. Opt-in Playwright E2E covers open/non-dismissible/validation/placement on QA read-only; the final save is an owner-manual check (quickstart M9) because it permanently completes the QA account, the same owner-manual pattern 030 uses for bids. The save path itself is covered end to end by the Server Action test against `startLocalApi`. |
| VIII. `@` imports, zero warnings | ✅ | Aliases only across top-level folders; `npm run lint -- --max-warnings=0` per slice. |
| IX. SEO | ✅ | No route or metadata change. |
| Env vars table | ✅ | `E2E_PROFILE_REQUIRED_STORAGE_STATE` is test-only (like `E2E_LIVE_*`); no app variable. |
| Decision Log | ✅ | #2 (one dialog system) kept. |

**Result: PASS, no violations.** Post-design re-check (after data-model, contracts, quickstart): PASS —
no new dependency, no mock, no browser storage, server re-validation in place.

## Project Structure

### Documentation (this feature)

```text
specs/032-modal-perfil-requerido/
├── spec.md
├── plan.md              # this file
├── research.md          # R1–R12
├── data-model.md        # CompletionField, ProfileCompletion, view, form values, payload, result
├── quickstart.md        # tests, manual QA check, opt-in e2e, slice checkpoint, visual sign-off
├── contracts/
│   ├── session.md       # login → cookie → view → client cache
│   ├── server.md        # GET /api/occupations, useOccupations, saveProfileRequired
│   └── ui.md            # components, copy, behaviour B1–B10, classes
├── checklists/
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
core/auth/
├── profile-completion.ts            # NEW pure: COMPLETION_FIELDS, readLoginCompletion, decodeCompletion,
│                                    #   toCompletionView, parseCompletionView, completeFields
├── types.ts                         # + CompletionField, ProfileCompletion, ProfileCompletionView; StoredSession/SessionView
├── api.ts                           # toSession keeps the completion
├── session-cookie.ts                # decodeSession keeps a valid completion
├── session-view.ts                  # view carries profileCompletion
└── use-session.ts                   # parse view; setProfileCompletion
shared/lib/
├── form-rules.ts                    # + ERROR_BIRTH_DATE_FORMAT, ERROR_UNDER_AGE, ERROR_PHONE_DIGITS
├── birth-date.ts                    # + fromIsoDate
└── occupation.ts                    # + normalizeOccupationName (exported)
features/register/constants.ts       # MESSAGES point to the shared constants (values unchanged)
features/profile/constants.ts        # MESSAGES.birthDateFormat → shared constant
features/profile/actions.ts          # selectAvatar spreads the session
features/profile/server.ts           # + export postProfileInfo
features/profile-required/           # NEW
├── index.ts                         # ProfileRequiredGate only
├── constants.ts  types.ts  schemas.ts  actions.ts
├── lib/{occupation-match,payload,save-error}.ts
├── hooks/use-occupations.ts
├── components/{profile-required-gate,profile-required-modal,occupation-field,layout}.ts(x)
└── __tests__/…
app/api/occupations/route.ts         # NEW
app/(public)/layout.tsx  app/(admin)/layout.tsx   # mount the gate
vitest.config.ts                     # coverage include/exclude
e2e/profile-required-live.spec.ts    # NEW opt-in, read-only
specs/_source-maps/ui-parity.md      # row D36 → ported by 032
```

**Structure Decision**: single Next.js app (existing layout). One new feature folder, one Route Handler;
everything else is an additive edit of existing modules.

## Slices (single branch `032-modal-perfil-requerido`, sequential, one commit per slice)

| # | Slice | Story | Commit message |
| --- | --- | --- | --- |
| S1 | Session keeps the flags | Found. | `feat(auth): keep the profile-required flags in the session` |
| S2 | Shared rules | Found. | `refactor(forms): share the birth date, phone and occupation rules` |
| S3 | Feature rules and payload | Found. | `feat(profile-required): add the form rules and the profile info payload` |
| S4 | Occupations route + save action | Found. | `feat(profile-required): add the occupations route and the save action` |
| S5 | Modal on pages with the header | US1 | `feat(profile-required): show the profile-required modal on pages with the header` |
| S6 | Field input rules | US2 | `feat(profile-required): apply Angular's field input rules` |
| S7 | Occupation catalog and "Otro" | US3 | `feat(profile-required): load the occupation catalog with retry` |
| S8 | Save failures | US4 | `feat(profile-required): show save failures and end rejected sessions` |
| S9 | Visual parity | US5 | `style(profile-required): match the Angular dialog layout` |
| S10 | E2E + records | Polish | `test(profile-required): add the opt-in live e2e and record parity` |

Each slice ends with the quickstart §4 checkpoint. Implementation agents work sequentially on this branch
(no worktrees, no slice branches).

## Review-size forecast

S1 ≈ 300 lines (pure module + tests + 5 edits); S2 ≈ 80; S3 ≈ 350; S4 ≈ 400; S5 ≈ 350; S6–S9 ≈ 150 each;
S10 ≈ 120. Total ≈ 2 000 lines, about half tests.

## Complexity Tracking

No constitution violations to justify.

## Risks and owner actions

| ID | Risk / action | Mitigation |
| --- | --- | --- |
| K1 | `missing_fields` shape never observed (PQ2) | Strict, defensive decode (no flag → no modal); owner checks one real QA login answer during quickstart §2 M1; a shape mismatch is a spec follow-up, not a silent change |
| K2 | Partial `POST /profile/info/` not accepted by the backend (PQ3) | The failure is shown (`detail` or generic) and the modal stays usable; found in quickstart M9 |
| K3 | A cookie rewrite elsewhere drops the completion | Contract session §6 (spread rule) + `selectAvatar` test |
| K4 | Material surface padding/radius (PQ4) | Capture in quickstart §5; fix in S9 |
| O1 | Owner: a flagged QA account and its storageState for the opt-in E2E and M1–M10 | before S10 / final sign-off |
| O2 | Owner: side-by-side visual sign-off at 4 widths (SC-005) | after S9 |
