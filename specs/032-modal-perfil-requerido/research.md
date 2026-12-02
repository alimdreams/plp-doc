# Research: Profile-required modal ("Completa tus datos")

**Feature**: `032-modal-perfil-requerido` | **Date**: 2026-11-11 | **Spec**: [spec.md](./spec.md)

Sources: the spec (US1–US5, FR-001–FR-026, DV1–DV8), the source map
[`specs/_source-maps/profile-required-modal.md`](../_source-maps/profile-required-modal.md) ("map §n",
"PR1–PR14", "PQ1–PQ4"), constitution v2.1.0, plp-fend HEAD `c53fcf9` (read through CodeGraph), Angular
`feature/live` `9cffef03`.

Angular paths below use the map's abbreviations: **`prm/`** =
`src/app/layout/components/toolbar/profile-required-modal/`, **`tb/`** =
`src/app/layout/components/toolbar/`.

Next docs to read before coding (AGENTS.md): `node_modules/next/dist/docs/` — Route Handlers
(`route.ts`, `dynamic`), Server Actions / `"use server"` and `cookies()` (setting cookies only in Server
Actions and Route Handlers).

No NEEDS CLARIFICATION remained after the spec's clarification session; R1–R12 record the design choices.

---

## R1 — Where the flags and the stored values live

**Decision**: Extend the httpOnly session cookie (`plp_session`, `core/auth/session-cookie.ts`) with an
optional `profileCompletion` object, written by the login (`core/auth/api.ts` `toSession`) only when at
least one of the three known flags is exactly `true`. It holds the three flags and the three stored values
(`cell_phone`, `birth_date`, `occupation`) as the login answer carried them. The token-free session view
(`GET /api/auth/session`, `core/auth/session-view.ts`) exposes a reduced `profileCompletion` view (the
flagged fields in display order and their stored values) or `null`.

**Rationale**: FR-001 demands server-side storage with the session, never browser storage (constitution
V). The cookie already carries per-sign-in display data (`alias`, `code`, `avatarUrl`) and is rewritten by
Server Actions through `saveSession` (precedent: `selectAvatar`, `features/profile/actions.ts:109-127`).
The header island already asks the session view once per page load (`core/auth/use-session.ts:46-54`), so
the modal gets its trigger with no extra request. Storing nothing when no flag is set keeps the cookie and
the view unchanged for the common case and avoids keeping personal data that no screen needs.

**Alternatives considered**:
- Re-read `GET /profile/` on every page to detect missing data — rejected: the flags exist only in the
  login answer (map §2, PR2) and the spec keeps parity (FR-021, edge case `/admin/perfil`).
- A second cookie — rejected: two cookies must be kept in sync on login/logout/clear; the session cookie
  already has one lifecycle (`saveSession`/`clearSession`).
- Putting the fields into `SessionUser` — rejected: `SessionUser` is the header's display shape, decoded
  strictly (`toUser`); mixing personal data into it would leak it into every `UserMenu` prop.

## R2 — Cookie decoding stays backward compatible

**Decision**: `decodeSession` keeps today's strict rules for `token`/`user`. `profileCompletion` is decoded
separately: absent → no completion; present but malformed (not an object, non-boolean flags, non-string
non-null values, no flag `true`) → no completion. A malformed completion never invalidates the session.

**Rationale**: Sessions written before this feature have no `profileCompletion`; they must stay valid
(no forced logout on deploy). A broken completion is a display problem, not an auth problem: the safe
outcome is "no modal".

**Alternatives considered**: rejecting the whole cookie on any unexpected key — rejected (would log out
every user whose cookie predates the change if the decoder were made strict on the new key).

## R3 — Which login values count (DV1, edge case E3)

**Decision**: Only `missing_fields.cell_phone`, `missing_fields.birth_date`, `missing_fields.occupation`
are read, and only the value `true` counts (`"true"`, `1` do not). A missing or non-object
`missing_fields` means no flags. Stored values: `cell_phone` string, or finite number converted with
`String()`; `birth_date` non-empty string; `occupation` non-empty string, or finite number converted with
`String()`; anything else → `null`.

**Rationale**: `tb/index.component.ts:186-189` uses strict `=== true`; DV1 drops unknown keys (PR3).
Angular reads `user.cell_phone || ''` and `user.occupation || ''` (`prm/index.component.ts:51-73`), so a
numeric id or phone must survive as text.

## R4 — Mount point and visibility

**Decision**: A new feature `features/profile-required/` exports one Client Component,
`ProfileRequiredGate`, mounted in `app/(public)/layout.tsx` and `app/(admin)/layout.tsx` right after
`<SiteHeader />`. The gate reads `useSession()` (the header's query, shared cache) and renders the modal
only when the view is `authenticated` and `profileCompletion` is not `null`.

**Rationale**: Those two layouts are exactly the pages with the header; every page without it lives in
`app/(standalone)` (map §1.3, §8), so FR-003 holds by construction. Layouts persist across client
navigations, so the open modal stays open while the user navigates (it cannot be closed anyway); a reload
or a new tab refetches the view and re-opens it (FR-004). Using the same query as the header means the
modal appears right after the header shows the user (spec Assumptions) and disappears with it on logout
(`setGuest`, FR-006).

**Alternatives considered**:
- Mounting inside `SiteHeader` (`features/layout`) — rejected: it would make the layout feature depend on
  a profile feature and on Server Actions; `app/` composing features is the constitution II pattern.
- One mount in the root layout with a path allow-list — rejected: duplicates the route split the layouts
  already encode.

## R5 — Dialog primitive configuration (FR-005, FR-024, FR-026, DV6)

**Decision**: Reuse `components/ui/dialog.tsx` (Base UI 1.8.0) exactly like the existing non-dismissible
dialogs (`features/recover-balance/components/success-dialog.tsx:18-19`):
`<Dialog open onOpenChange={() => {}} disablePointerDismissal>` and
`<DialogContent showCloseButton={false} overlayClassName="bg-black/60 supports-backdrop-filter:backdrop-blur-none" initialFocus={…}>`.
Width `w-[480px] max-w-[80vw] sm:max-w-[80vw]` (the primitive's `sm:max-w-sm` must be overridden).
`DialogTitle` renders the `h2` "Completa tus datos" (Base UI wires `aria-labelledby`, DV6) and
`DialogDescription` the text. `initialFocus` targets the first shown field (FR-026).

**Rationale**: `onOpenChange={() => {}}` ignores Escape and every other close reason; Base UI's
`disablePointerDismissal` ignores outside presses; `showCloseButton={false}` removes the X (Angular has
none, `prm/index.component.html:1-70`). 031 S-3 (overlay default `bg-black/60` without blur) has not
landed at this HEAD, so the overlay class is passed explicitly, as five existing dialogs already do
(`features/auctions/components/terms/company-terms-dialog.tsx:78`). Angular's `width: '480px'` with no
`maxWidth` gets Material's `max-width: 80vw` (map §6.1).

**Alternatives considered**: a custom overlay — rejected (constitution I: one dialog system).

## R6 — Form stack and validation timing (FR-010–FR-015)

**Decision**: React Hook Form 7.88 + Zod 4 (`zodResolver`), `mode: "onTouched"`, one schema factory
`createProfileRequiredSchema({ fields, otherOccupationIds, occupationIds })` shared by the client form
and the Server Action. Rules run only for the flagged fields. Message priority for the birth date:
required → format → under age (`prm/index.component.ts:109-126`). The phone input strips non-digits on
every change and caps at 9 (`prm/index.component.ts:92-107`, `maxLength={9}`, `inputMode="numeric"`), the
birth date uses `react-imask` with mask `00/00/0000` and placeholder `DD/MM/YYYY` (Angular,
`prm/index.component.html:23-33`), as `features/register/components/register-form.tsx` already does.

**Rationale**: `onTouched` is Material's `ErrorStateMatcher` (touched or submitted), the same choice as
021 (`features/profile/components/personal-form.tsx`). Validating the "Otro" free text in the schema
(not on a change event) fixes PR8 (DV3) by construction; trimming in the rule fixes PR10 (DV4). The
submit button is disabled only while saving (Angular `[disabled]="loading"`), never by invalidity.

## R7 — Reusing the register rules and messages (FR-010, FR-011, SC-003)

**Decision**: Promote the three register messages the modal shares to `shared/lib/form-rules.ts`
(`ERROR_BIRTH_DATE_FORMAT` "(*) Formato no válido (DD/MM/YYYY).", `ERROR_UNDER_AGE` "(*) Debes ser mayor de
18 años.", `ERROR_PHONE_DIGITS` "(*) Ingresa un teléfono válido de 9 dígitos.") and make
`features/register/constants.ts` `MESSAGES` point to them (values unchanged, existing register tests keep
guarding them). Reuse `shared/lib/birth-date.ts` (`parseBirthDate`, `ageInYears`, `toIsoDate`) and add
`fromIsoDate` there; reuse `shared/lib/occupation.ts` (`isOtherOccupation`, `otherOccupationIds`) and
export its name normaliser `normalizeOccupationName`.

**Rationale**: The copy is identical to register's (map §8) and must not drift (SC-003). Constitution II
forbids deep imports into `features/register/*`; `shared/` is the place for rules used by more than one
feature, as `ERROR_REQUIRED` already is. The admin profile's rules are not reused: they have no age rule
and accept any phone length (map §3.2, §8).

**Alternatives considered**: re-exporting `MESSAGES` from `features/register/index.ts` — rejected: the
register barrel also exports Server Component and server fetch code, which a Client Component should not
pull into its graph.

## R8 — Occupation catalog in the browser (FR-013, FR-016, DV2, DV8)

**Decision**: A Route Handler `GET /api/occupations` answers `{ occupations: Option[] }` (200) from the
existing server read `fetchOccupations()` (`features/register/client.ts:77-89`, Data Cache 1 h, tag
`register-occupations`), or `{ error: "upstream" }` with 502 when the read is `error` or `empty`. The
modal reads it with a TanStack Query hook `useOccupations({ enabled, endpoint })`, enabled only when `occupation` is flagged
(`retry: false`, `staleTime: Infinity`). States: loading (select disabled, no options), error (the
catalog error with "Reintentar" in the occupation field's place; "Reintentar" calls `refetch()`), success
(options in backend order). Pre-selection by id, then by normalised name, else nothing (DV2), applied once
when the catalog arrives and only if the user has not chosen an option yet.

**Copy**: "No pudimos cargar las ocupaciones en este momento." + "Reintentar" — the 013/021 catalog-error
pattern ("No pudimos cargar … en este momento." + outline "Reintentar" button,
`features/register/constants.ts:39`, `features/profile/constants.ts:81-82`,
`features/profile/components/profile-error.tsx`) applied to the occupation catalog. Spec FR-016 quotes it.

**Rationale**: The browser never calls the API directly (constitution IV); the catalog is public and
already cached server-side. A Server Action is the wrong tool for a read (POST, serialised); a Route
Handler is the pattern used by every other client read (`features/auctions/hooks/use-visit-info.ts`).
Saving is blocked while the catalog is not `success` (FR-016) because an occupation id cannot be chosen;
Angular's fallback list (`prm/index.component.ts:24-31`) is not ported (PR5).

**Alternatives considered**: reading the catalog in the layouts (Server Component) — rejected: it would
add an API dependency to every public page render for a modal most visitors never see.

## R9 — The save Server Action (FR-018–FR-023)

**Decision**: `saveProfileRequired(input)` in `features/profile-required/actions.ts` (`"use server"`):
1. `readSession()`; none → `{ ok: false, kind: "unauthenticated" }`.
2. No stored completion (nothing flagged any more) → `{ ok: true, profileCompletion: null }`, nothing sent
   (a second tab that already saved simply closes).
3. Reject any input key whose field is not flagged, and any flagged field missing from the input →
   `{ ok: false, kind: "failed", message: "No se pudieron actualizar los datos." }` (FR-019).
4. When `occupation` is flagged, read the catalog (`fetchOccupations()`); not `success` → the same
   generic failure. Re-validate with `createProfileRequiredSchema` (same rules; occupation must be a
   catalog id).
5. Build the payload only from the flagged fields: `cell_phone` (9 digits), `birth_date`
   (`toIsoDate`, `YYYY-MM-DD`), `occupation` (number), `occupation_other` (trimmed, only when the occupation
   is "Otro/Otros") and call `postProfileInfo(token, payload)` (`features/profile/client.ts:51-53`, exposed
   through `@features/profile/server`).
6. 401/403 → `handleUnauthorized()` (clears the session) → `{ ok: false, kind: "unauthenticated" }`
   (DV7).
7. Other non-2xx or no answer → `{ ok: false, kind: "failed", message }` with the body's `detail` when it
   is a non-blank string, else "No se pudieron actualizar los datos." (PR7 parity).
8. 2xx → mark the sent fields `false`, store the sent values (`birth_date` as `YYYY-MM-DD`, occupation id
   as text) and `saveSession({ ...session, profileCompletion })` (omitted when no flag remains); answer
   `{ ok: true, profileCompletion: view | null }`.

**Rationale**: Mirrors `features/profile/actions.ts` (re-validate, token from cookie only, central 401/403)
and Angular's `save()` (`prm/index.component.ts:128-189`). The response body is not merged into the
session (Angular merged it into `localStorage.user`; nothing in plp-fend reads those fields).

**Alternatives considered**: reusing `updateProfile` (021) — rejected: it posts the full personal tab and
reads `GET /profile/` first (map §8).

## R10 — Client behaviour after the action answers

**Decision**: `ok: true` → `useSessionActions().setProfileCompletion(result.profileCompletion)` patches
the cached view (same technique as `setAvatar`, `core/auth/use-session.ts:62-65`); the gate stops
rendering the modal, no toast. `unauthenticated` → `setGuest()` then `router.refresh()`: the header turns
guest, the modal disappears, and an `/admin/*` page re-renders on the server, finds no session and sends
the visitor to the login like every admin page (021). `failed` → the message above the button
(`role="alert"`, 13 px `#cc2e2e`), values kept, "Guardar" enabled; a new attempt clears it first.
Double submit is blocked by a `useRef` guard plus the pending state.

**Rationale**: US4.4 ("header back to guest, dialog gone"); DV7; the 014 header convention (`setGuest`
after logout) plus the 021 admin convention (pages are the authoritative guard).

## R11 — Testing without mocks (constitution IV, VII)

**Decision**: Pure modules (`core/auth/profile-completion.ts`, schema, payload, occupation match, shared
helpers) get plain Vitest tests. The cookie/session/view changes extend the existing tests
(`core/auth/__tests__/session-cookie.test.ts`, `session.test.ts` with `cookie-jar.ts`, `api.test.ts` with
`startLocalApi`). The Server Action and the Route Handler run against `startLocalApi`
(`core/__tests__/local-api.ts`) with the cookie jar mocking only `next/headers`; `server-only` is shimmed
(`vi.mock("server-only", () => ({}))`). Components use RTL with a `QueryClientProvider`; the Server Action
module is the only thing replaced in component tests (as in `features/profile/__tests__`), never
`fetch`/`httpClient`. Container-presentational split: `ProfileRequiredModal` (presentational) receives
the session's completion view and the catalog state as props, so its tests need no network; the
container `ProfileRequiredGate` wires `useSession()` and `useOccupations()`. `useOccupations({ enabled,
endpoint })` defaults `endpoint` to `/api/occupations`; its test passes the absolute URL of a
`startLocalApi` route (jsdom cannot resolve a relative URL), so the real `fetch` runs. E2E: one opt-in, read-only Playwright spec `e2e/profile-required-live.spec.ts` gated by
`E2E_PROFILE_REQUIRED_STORAGE_STATE` (owner-made storageState of a flagged QA account); it never presses
"Guardar" with valid data.

**Rationale**: Same rules as 029/030 (tasks headers) and the constitution's "real HTTP server or skip".

## R12 — Visual parity (US5, FR-024, FR-025, PQ4)

**Decision**: Component classes reproduce map §6: surface white, 4 px radius, Material elevation-24
shadow; `section` padding `8px 4px`; `h2` 24 px bold, margin `0 0 8px`; text margin `0 0 16px`, site body
14 px; form `flex flex-col gap-2`; error `text-[13px] text-[#cc2e2e] mb-2`; actions `mt-2 flex
justify-end`; the button reuses register's pill (`SUBMIT_CLASS` values:
`h-[45px] rounded-full bg-primary px-[15px] text-sm font-medium text-white disabled:bg-disabled`).
Fields reuse `OutlinedInput`/`OutlinedField`/`OutlinedSelect` (`shared/components/fields/`), full width.
A Vitest test locks the structural classes. The pixel comparison against Angular QA (SC-005) uses the 031
harness once its dialog scenarios exist (031 S1); until then it is an owner sign-off item (quickstart §5).
PQ4 (Material surface padding/radius) is confirmed by that capture; a mismatch is fixed in the same
slice.

**Rationale**: The 031 harness has only calibration scenarios at this HEAD (`e2e/parity/scenarios/`), so
this feature cannot depend on its dialog suite.
