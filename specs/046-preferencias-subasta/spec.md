# Feature Specification: Auction Preferences

**Feature Branch**: `046-preferencias-subasta` (spec folder only; work stays on `main`)

**Created**: 2026-12-01

**Status**: Draft

**Input**: Owner (2026-12-01): "046 preferencias-subasta". Users choose the kinds of auction they are interested in ("preferencias de subasta") from a catalog managed by admins. Users without preferences are asked for them in the existing "profile required" modal after logging in; the profile page and the registration form also offer them. The backend contract is [`docs/frontend-auction-preferences.md`](../../docs/frontend-auction-preferences.md) (authoritative).

## Context

The backend now keeps, for each user, a set of auction preferences chosen from a public catalog (for example "Autos", "Inmuebles", "Maquinaria"). Admins manage the catalog; users cannot add entries. A user has zero or more preferences.

After logging in, the backend now reports whether the user has no preferences at all, next to the flags it already reports for cell phone, birth date and occupation. Today the site shows a non-dismissible "profile required" modal (spec 032) that asks only for the missing fields. This feature adds auction preferences to that modal, to the profile page (spec 021, its own tab since 2026-12-01) and to the registration form.

The owner wants every user to pick at least three preferences, wherever they are asked. The backend does not enforce any minimum, so the site does.

## Clarifications

### Session 2026-12-01

- Q: Single choice or multiple choice? → A: Multiple choice. Each catalog option is a checkbox.
- Q: How many preferences must the user choose? → A: At least 3, in the login modal, the profile page and the registration form. When the catalog has fewer than 3 options, the minimum is the number of options.
- Q: Who enforces the minimum? → A: The site. The backend accepts any number, including none.
- Q: What happens to saved preferences that are no longer in the catalog? → A: They are ignored: not shown, not counted toward the minimum and not sent again.
- Q: Are existing users without the new login flag prompted? → A: No. Only users whose login reports preferences as missing are prompted. Sessions created before this feature keep working and count as "not missing".

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Choose preferences after logging in (Priority: P1)

A user who has no auction preferences logs in. The existing "profile required" modal opens and, together with any other missing field, shows a "Preferencias de subasta" group with one checkbox per catalog option. The user checks at least three and saves. The modal closes and the user is not asked again.

**Why this priority**: This is how the existing user base gets preferences. Most users already exist and will never visit the registration form again.

**Independent Test**: Log in with a user whose login reports preferences as missing and every other field as present. The modal shows only the preferences group. Check three options and save: the modal closes; reloading or navigating does not reopen it; the profile shows the three preferences.

**Acceptance Scenarios**:

1. **Given** a login that reports preferences as missing, **When** the user lands on any page, **Then** the non-dismissible "profile required" modal shows the "Preferencias de subasta" group with the hint "Elige al menos 3 tipos de subasta que te interesan." and one checkbox per catalog option, in catalog order, none checked.
2. **Given** the login also reports other missing fields (cell phone, birth date or occupation), **When** the modal opens, **Then** it shows those fields and the preferences group together, and one save sends all of them.
3. **Given** fewer than the minimum are checked, **When** the user saves, **Then** nothing is sent and the group shows "Selecciona al menos 3 preferencias." under it.
4. **Given** at least the minimum are checked, **When** the user saves and the save succeeds, **Then** the chosen set replaces the user's preferences, the "preferences missing" state is cleared from the session, and the modal closes as it does for the other fields.
5. **Given** a login that reports preferences as present, **When** the user browses, **Then** the modal never shows the preferences group, and does not open at all if no other field is missing.

---

### User Story 2 - Edit preferences on the profile page (Priority: P1)

A logged-in user opens their profile (`/admin/perfil`, "Preferencias de subasta" tab) and sees a "Preferencias de subasta" group with the catalog as checkboxes, their current preferences already checked. They change the selection and save that tab; the new set replaces the old one.

**Why this priority**: Users must be able to change their interests at any time, and the profile is the only place to do it after the first choice.

**Independent Test**: Log in with a user who has preferences A, B and C. Open the profile: A, B and C are checked. Uncheck A, check D and save. Reload: B, C and D are checked.

**Acceptance Scenarios**:

1. **Given** a user with saved preferences, **When** the preferences tab loads, **Then** the "Preferencias de subasta" group lists every catalog option as a checkbox and checks exactly the saved preferences that exist in the catalog.
2. **Given** the user changes the selection to at least the minimum, **When** they save the profile, **Then** the full chosen set is sent with the profile and replaces the saved one; the section shows the saved set after the save.
3. **Given** the selection is below the minimum, **When** the user saves the profile, **Then** nothing is sent and the section shows the minimum message under the group.
4. **Given** a saved preference is no longer in the catalog, **When** the tab loads, **Then** it is not shown, not counted toward the minimum, and not sent on save.

---

### User Story 3 - Choose preferences when registering (Priority: P2)

A new visitor fills in the registration form (`/registrarse`). The form includes the "Preferencias de subasta" group; the visitor checks at least three options, and the choice is sent with the registration.

**Why this priority**: New users start with preferences and never see the login prompt. It ranks below P1 because existing users are covered by User Story 1.

**Independent Test**: Register a new user checking three options. Log in with that user: the modal does not ask for preferences, and the profile shows the three options checked.

**Acceptance Scenarios**:

1. **Given** the registration form, **When** it loads, **Then** it shows the "Preferencias de subasta" group with the hint and one unchecked checkbox per catalog option.
2. **Given** fewer than the minimum are checked, **When** the visitor submits, **Then** the registration is not sent and the group shows the minimum message, alongside any other field errors.
3. **Given** at least the minimum are checked and the rest of the form is valid, **When** the visitor submits, **Then** the chosen preferences are sent with the registration.

---

### User Story 4 - Clear feedback when the catalog or the save fails (Priority: P2)

The user always understands why the group cannot be used or saved, and can recover.

**Why this priority**: The group is required in all three places; a silent failure would block the user with no way forward.

**Independent Test**: Make the catalog unavailable and open each of the three places; then make the save reject the preferences and save.

**Acceptance Scenarios**:

1. **Given** the catalog cannot be loaded, **When** the group is shown, **Then** it shows "No pudimos cargar las preferencias." with a "Reintentar" action instead of the checkboxes, and the form cannot be submitted.
2. **Given** the catalog failed, **When** the user presses "Reintentar" and the catalog loads, **Then** the checkboxes appear (with saved preferences checked on the profile) and the form can be submitted again.
3. **Given** the backend rejects the preferences (unknown option or invalid value), **When** the save or registration answers with an error for preferences, **Then** the backend's message is shown under the group, and the entered data is kept.
4. **Given** the catalog is loading, **When** the group is shown, **Then** it shows a loading placeholder and the form cannot be submitted yet.

---

### Edge Cases

- **Catalog smaller than 3**: the minimum is the number of options, and the message becomes "Selecciona al menos {n} preferencias." ("Selecciona al menos 1 preferencia." when it is 1).
- **Empty catalog**: the group is not shown and is not required anywhere. If preferences were the only missing field after login, the modal does not open for them.
- **User checks every option**: allowed; there is no maximum.
- **Profile with fewer valid preferences than the minimum** (for example, options removed from the catalog): the section shows the remaining valid ones checked, and the profile cannot be saved until the user reaches the minimum.
- **Duplicate or stale ids**: the set sent never contains repeated ids or ids absent from the loaded catalog.
- **Old sessions**: a session created before this feature, without the new flag, counts as "preferences not missing"; the user is not logged out and not prompted.
- **Login says missing but the user already has preferences in the profile** (backend inconsistency): the login flag wins for the modal; the group starts with the profile's valid preferences checked when they are known, otherwise empty.
- **Double submit**: one save or registration is sent.
- **Session expired while saving**: handled as the modal and the profile page handle it today.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The site MUST read the auction preference catalog (identifier and name) from the public catalog and show the options in the order received (alphabetical by name). Reading it MUST NOT require a session.
- **FR-002**: Wherever preferences are asked, the site MUST show a group titled "Preferencias de subasta" with the hint "Elige al menos 3 tipos de subasta que te interesan." and one checkbox per catalog option, labelled with the option's name. Any number of options may be checked.
- **FR-003**: The minimum number of checked options MUST be 3, or the catalog size when the catalog has fewer than 3 options. It MUST apply in the login modal, the profile page and the registration form. The hint and the message MUST state the effective minimum.
- **FR-004**: Submitting with fewer than the minimum MUST NOT send anything and MUST show "Selecciona al menos 3 preferencias." (or "Selecciona al menos {n} …" for a smaller minimum) under the group, together with the form's other field errors.
- **FR-005**: The preferences sent MUST be the complete chosen set, as a list of catalog identifiers, without duplicates and without identifiers missing from the loaded catalog. A save MUST replace the user's whole set.
- **FR-006**: The login outcome MUST record whether the user's preferences are missing, in the server-side session, next to the existing missing-field flags. A session without this flag MUST be read as "not missing" and MUST stay valid.
- **FR-007**: When the session records preferences as missing, the existing "profile required" modal MUST include the preferences group in addition to the other missing fields, and remain non-dismissible until saved.
- **FR-008**: Saving the modal MUST send the preferences in the same save as the other missing fields. On success the "preferences missing" state MUST be cleared from the session and the modal MUST close, as it does for the other fields.
- **FR-009**: Users whose session records preferences as not missing MUST never see the preferences group in the modal.
- **FR-010**: The profile page MUST show a "Preferencias de subasta" tab, after "Usuario y contraseña", with the catalog as checkboxes, pre-checked with the user's saved preferences that exist in the catalog. Saving that tab MUST send only the chosen set, in its own save; the personal data save MUST NOT carry or validate preferences (owner decision 2026-12-01).
- **FR-011**: Saved preference identifiers that are not in the catalog MUST NOT be shown, counted toward the minimum, or sent again.
- **FR-012**: The registration form MUST include the preferences group, apply the minimum, and send the chosen set with the registration.
- **FR-013**: While the catalog loads, the group MUST show a loading placeholder. If it fails, the group MUST show "No pudimos cargar las preferencias." with a "Reintentar" action that loads it again. While the group is required and the catalog is not loaded, the form MUST NOT be submittable.
- **FR-014**: When the catalog loads empty, the group MUST NOT be shown and MUST NOT be required; a modal whose only missing field is preferences MUST NOT open.
- **FR-015**: When the backend rejects the preferences, its message MUST be shown under the group, and the values entered in the form MUST be kept.
- **FR-016**: The group MUST be accessible: the checkboxes are grouped under a visible group label; each checkbox has a visible label and is operable with the keyboard; the hint and the error are tied to the group and the error is announced; the loading and error states are announced; text contrast meets WCAG 2.1 AA.
- **FR-017**: The user's session credential MUST never be exposed to the browser (constitution Principle V); saving preferences happens on the user's behalf on the server.
- **FR-018**: All three places MUST use the same preferences group (same labels, order, minimum rule, messages and states).
- **FR-019**: Nothing else MUST change in the modal, the profile page or the registration form: existing fields, their validation and their save behavior stay as they are.

### Key Entities

- **Auction preference (catalog option)**: a kind of auction a user may be interested in. It has an identifier and a name. Managed by admins; read-only for the site.
- **User preferences**: the set of catalog identifiers chosen by a user; zero or more; replaced as a whole on each save.
- **Missing fields (session)**: the login's report of which profile data the user lacks: cell phone, birth date, occupation and, now, auction preferences. Absent flags mean "not missing".
- **Effective minimum**: 3, or the catalog size when smaller.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user prompted after login can choose three preferences and close the modal in under 30 seconds and at most 4 interactions (three checks and save).
- **SC-002**: 100% of saves and registrations accepted by the site carry at least the effective minimum of preferences, all of them present in the catalog.
- **SC-003**: Users whose login reports preferences as present, and users with sessions created before this feature, are never shown the preferences group in the modal.
- **SC-004**: After a successful modal save, the modal does not reappear in the same session for preferences.
- **SC-005**: Every failure state (catalog failure, backend rejection, below minimum) shows a visible message; none leaves the form blank, stuck in a busy state, or blocked without an explanation.
- **SC-006**: An automated accessibility check of the preferences group in each state (loading, error, unchecked, with error message) reports no serious or critical violations, in the modal, the profile page and the registration form.

## Assumptions

- Spanish copy is **proposed** and the owner may adjust it: title "Preferencias de subasta"; hint "Elige al menos 3 tipos de subasta que te interesan."; minimum message "Selecciona al menos 3 preferencias." (or "Selecciona al menos {n} preferencias." / "… 1 preferencia." for a smaller catalog); load error "No pudimos cargar las preferencias."; retry "Reintentar". When the minimum is below 3, the hint uses the same number.
- The catalog is small (a handful of options), so all options are shown at once without search or pagination.
- The catalog order from the backend (alphabetical) is kept as is.
- The profile page saves preferences in their own tab and their own save, never with the personal data (owner decision 2026-12-01; this replaces the earlier "same save" assumption).
- Saving preferences from the profile page does not need to touch the login missing-field state: the modal is non-dismissible, so a user who reaches the profile with preferences missing has already been prompted.
- When the login reports preferences as missing, the user has none; the modal group therefore starts unchecked unless the profile's preferences are already known.
- Current code that this feature extends (for planning, not requirements): the login missing-field flags are parsed and kept in the httpOnly session cookie with a strict decoder (`core/auth/profile-completion.ts`); the modal lives in `features/profile-required` (form validation library plus a Server Action that saves to the profile info endpoint); the profile page in `features/profile` (personal form and profile update Server Action); registration in `features/register`; a reusable multi-checkbox list exists at `features/want-to-sell/components/fields/asset-checkbox-list.tsx`; the occupations catalog is already proxied by the site's server (`app/api/occupations/route.ts`), a pattern the preferences catalog can follow.

## Dependencies

- Backend contract [`docs/frontend-auction-preferences.md`](../../docs/frontend-auction-preferences.md): catalog `GET /api/auction-preferences/` (public, unpaginated, alphabetical); registration `POST /api/users/` with `auction_preferences: number[]`; login `POST /api/auth/` with `missing_fields.auction_preferences` and `auction_preferences`; profile `GET /api/profile/` with `auction_preferences`; save `POST /api/profile/info/` with `auction_preferences` (replaces the set; in `multipart/form-data` the key is repeated per id); errors `400 {"auction_preferences": ["…"]}`. `/api/profile/user/` does not handle preferences.
- Spec 032 (`features/profile-required`): the non-dismissible "profile required" modal and its missing-field flags.
- Spec 021 (`features/profile`): the profile page and its own "Preferencias de subasta" tab and save (the personal tab carries no preferences since 2026-12-01).
- The registration form (`/registrarse`, `features/register`).
- Constitution: Principle IV (explicit loading/empty/error/success states, typed HTTP client, no mocks); Principle V (session in httpOnly cookies); Principle VII (tests first).

## Change log

- **2026-12-01** (owner): Spec created. Owner decisions: multiple choice with one checkbox per option; minimum 3 preferences in the login modal, the profile page and the registration form, or the catalog size when it has fewer than 3 options; the site enforces the minimum because the backend does not; backend preference errors are shown under the group with the backend's message; a catalog load failure shows an error with "Reintentar" and blocks submitting while the group is required; saved ids missing from the catalog are ignored (not shown, not resent); only users whose login reports preferences as missing are prompted, and sessions without the new flag count as "not missing". Spanish copy is proposed and may be adjusted by the owner.
- **2026-12-01** (plan): Plan created (`plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`). Design: the session stores only the "preferences missing" flag (old cookies read as not missing); a new `features/auction-preferences` module owns the catalog, rules, hook and the shared checkbox group; the catalog is proxied by `GET /api/auction-preferences`. No requirement changed. Open questions for the owner are listed in `plan.md`.
- **2026-12-01** (owner): The profile "Guardar" button stays disabled while the form is invalid (FR-019), including below the preferences minimum. US2-3 is met when the group is touched: the minimum message shows under the group, and the hint always states the minimum.
- **2026-12-01** (tasks): Tasks created (`tasks.md`, T001–T076), ordered by user story (US1 modal as MVP, US2 profile, US3 registration, US4 error/retry). No requirement changed.
- **2026-12-01** (implementation): Implemented T001–T068 and T070–T074 (`tasks.md`), Strict TDD (each test file run red before its implementation, except the profile backend-400 mapping of T059/T065, written together with its implementation). New: `features/auction-preferences/` (constants, types, `lib/rules`, `lib/catalog-mapper`, `lib/backend-error`, `client`, `server`, hook, `AuctionPreferencesField`, barrels) and `app/api/auction-preferences/route.ts`. Changed: `core/auth` (flag `auctionPreferences`, `completeFields` cleared list), `features/profile-required`, `features/profile` and `features/register` (schemas, payloads, actions, modal/gate/forms). `features/want-to-sell` untouched. Deviations: (1) exact-shape assertions in `core/auth`, profile and register tests gained the `auctionPreferences` / `auction_preferences` keys (contract change, no behavior change); (2) the register valid-submit test stubs reCAPTCHA; (3) the profile section shows an `h2` and the group legend, both "Preferencias de subasta" (visual check); (4) `focusFirstInvalid` lands on the group's fieldset when it is the first invalid field (not focusable), not on the first checkbox, because the contract puts `aria-invalid` on the fieldset. Verification: `pnpm vitest run` 588 files / 4856 tests passed; `pnpm tsc --noEmit` 0 errors; `pnpm eslint .` 0 errors, 0 warnings; coverage of `features/auction-preferences` 99.07% statements, 97.08% branches. Left for the owner: T069 (opt-in e2e with axe written and lint/tsc clean, not run) and T075 (quickstart Q1–Q16 walk against a backend with ≥ 4 options).
- **2026-12-01** (review): The profile section already shows the "Preferencias de subasta" title (h2), so the group legend there is kept for screen readers only (`hideLegend` on `AuctionPreferencesField`). The modal and registration keep the visible legend. Files: features/auction-preferences/components/auction-preferences-field.tsx, features/auction-preferences/__tests__/auction-preferences-field.test.tsx, features/profile/components/personal-form.tsx.
- **2026-12-01** (owner): On the profile, "Preferencias de subasta" is now its own labelled section, clearly apart from the personal data: a top divider with more spacing, the checkboxes inside a light bordered panel, and more space before "Guardar datos". Files: features/profile/components/personal-form.tsx, features/profile/__tests__/personal-form.test.tsx.
- **2026-12-01** (owner): The "Preferencias de subasta" group leaves the personal tab of the profile page and becomes its own third tab ("Preferencias de subasta", after "Usuario y contraseña") with its own form and its own "Guardar cambios" button. Updating personal data is never blocked by the preferences minimum, and saving preferences never sends or validates the personal data. The personal save posts no `auction_preferences` key (the backend keeps the saved set); the preferences save posts only `{auction_preferences}` (replaces the set). This supersedes the assumption "saved together with the personal tab, in the same save" and the profile part of the 2026-12-01 disabled-button note (the button stays disabled while invalid, on the preferences tab). Files: features/profile/components/preferences-form.tsx (new), features/profile/components/profile-workspace.tsx, features/profile/components/personal-form.tsx, features/profile/actions.ts, features/profile/schemas.ts, features/profile/lib/payloads.ts, features/profile/constants.ts, features/profile/types.ts, and their tests. Contracts: contracts/server-actions.md, contracts/preferences-field-ui.md §5.
