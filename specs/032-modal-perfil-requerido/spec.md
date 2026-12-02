# Feature Specification: Profile-required modal ("Completa tus datos")

**Feature Branch**: `032-modal-perfil-requerido`

**Created**: 2026-11-11

**Status**: Draft

**Input**: User description: "Port the Angular `app-profile-required-modal` to plp-fend with strict
Angular parity (logic, copy, field names, behavior), adapted to Next.js. Only spec-approved deviations
allowed."

In the Angular site, a signed-in user whose account lacks a phone, a birth date or an occupation is
stopped by a dialog, "Completa tus datos", on every page that shows the site header, until they fill
in what is missing. The dialog cannot be dismissed; it closes only after the data is saved. plp-fend
does not have it yet: spec 014 left it out (`specs/014-auth-login/research.md:70-73`) and spec 031
raised it to the owner as a business gap (D36). This feature adds it.

Behaviour was taken from the Angular code at `feature/live` HEAD `9cffef03` (see
`specs/_source-maps/profile-required-modal.md`, cited as "map §n"; its legacy defects as "PR1–PR14";
its open questions as "PQ1–PQ4"). No production probe was made: the login response's missing-field
flags and the save answer were never observed (map §0, PQ2).

## Clarifications

### Session 2026-11-11

- Q: The occupation catalog cannot be read — error + "Reintentar" with saving blocked, port Angular's
  fake fallback list, or skip opening the dialog? → A: Error + "Reintentar" on the occupation field,
  saving blocked until the catalog loads; Angular's fallback list is not ported (DV8; FR-016, US3.6).
- Q: Are the deviations DV1–DV7 from Angular approved? → A: Yes, the owner confirmed all seven as
  written.
- Q: What does the real login answer carry (PQ2)? → A: Observed on QA 2026-11-11: `POST /auth/` returns
  a top-level `missing_fields` object with exactly `birth_date`, `occupation`, `cell_phone` as booleans
  (e.g. `{ "birth_date": false, "occupation": true, "cell_phone": false }`), plus top-level
  `birth_date` (`"YYYY-MM-DD"`), `cell_phone` (string), `occupation` (number id) and
  `occupation_other` (`null` when unset). This matches contracts/session.md §1; PQ2 is closed. The save
  answer (PQ3) is still unobserved.

### Inherited from 013/014/021/031 (final)

- Parity at 1440/1024/768/375; Spanish routes and copy, English identifiers.
- The session lives in httpOnly cookies, never in browser storage (constitution V); the browser never
  sees the session token. Account calls go through the site's server.
- An authorization rejection (401 or 403) from the backend ends the session centrally (014; constitution
  IV). Angular only did this for 403 (PR12).
- No mock backend and no `*_API_MODE` switch (constitution IV): the modal talks to the real API.
- Approved deviations that stay project-wide: accessibility improvements (an accessible dialog name,
  focus kept inside the dialog, visible focus) and documented fixes of legacy defects (031).
- Field validation messages are production's, verbatim (013, 021).

### Resolved while writing this spec (informed defaults)

- **Where it can appear**: on every page that shows the site header (public and admin pages), and
  never on pages without it (login and password pages, every "gracias"/error page, `/en-vivo/{uid}`,
  `/sala-subasta-multiple/{slug}`). This is exactly Angular's toolbar placement (map §1.3).
- **Re-opening**: while the user is signed in and any of the three flags is still set, the modal is
  shown on every page with the header, including after a reload or a new tab (Angular re-reads its
  stored user on every page, map §1.4). After a successful save it does not open again for that sign-in.
- **Source of the flags**: only the login answer sets them, and only a successful save in this modal
  clears them (parity, PR2, PR4): completing the same data on `/admin/perfil` does not clear them, and
  the modal also covers `/admin/perfil`.
- **Error text**: the backend's `detail` message, otherwise "No se pudieron actualizar los datos."
  (parity, PR7).
- **Rules**: the birth date and phone rules are the registration form's (strict `DD/MM/YYYY`, 18 years,
  9 digits), not the admin profile's (map §3.2, §8).

### Legacy defects fixed by this spec (approved deviations)

- **DV1** Only the three known flags (`cell_phone`, `birth_date`, `occupation`) open the modal; an
  unknown flag set to `true` alone does not open an empty dialog that can never be cleared (PR3).
- **DV2** A stored occupation that matches no catalog option counts as "nothing selected" (required
  error) instead of being sent as `null` (PR6).
- **DV3** When the selected occupation is "Otro"/"Otros" the free text is always required, also when
  that occupation was pre-selected from the stored value (PR8).
- **DV4** A free text made only of spaces counts as empty, and the free text is sent trimmed (PR10;
  021 precedent).
- **DV5** A stored birth date that cannot be read starts the field empty, never as the text
  `Invalid date` (PR9).
- **DV6** The dialog is named by its title for assistive technology (PR13; 031 accessibility).
- **DV7** Both 401 and 403 on save end the session (PR12; 014 convention), see Inherited.
- **DV8** An unreadable occupation catalog shows the 013/021 error with "Reintentar" and blocks saving;
  Angular's local fallback list with ids unknown to the backend is not ported (PR5; clarified
  2026-11-11).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Complete the missing profile data after signing in (Priority: P1)

A user signs in. Their account is missing a phone, a birth date and/or an occupation. On the first
page with the header they see "Completa tus datos" with exactly the missing fields, fill them in,
press "Guardar", and the dialog closes. It does not appear again while they stay signed in.

**Why this priority**: This is the whole purpose of the feature: the business needs these data from
every bidder, and Angular enforces it.

**Independent Test**: Sign in with an account whose login answer flags some fields missing; check the
dialog shows only those fields, save valid values, check the dialog closes, then navigate and reload:
it does not come back.

**Acceptance Scenarios**:

1. **Given** a sign-in whose flags mark `cell_phone`, `birth_date` and `occupation` missing, **When** a
   page with the header loads, **Then** the dialog shows "Completa tus datos", "Para continuar,
   completa los campos pendientes de tu perfil.", the fields "Teléfono", "Fecha de nacimiento" and
   "Ocupación" in that order, and the button "Guardar".
2. **Given** only `occupation` is flagged, **When** the dialog opens, **Then** only "Ocupación" is shown.
3. **Given** no flag is `true` (or the flags are absent), **When** any page loads, **Then** no dialog
   is shown.
4. **Given** the dialog is open, **When** the user presses Escape or clicks outside it, **Then** it
   stays open; there is no close button and no cancel action.
5. **Given** valid values, **When** the user presses "Guardar", **Then** the button reads
   "Guardando..." and is disabled until the answer arrives; on success the dialog closes with no
   message.
6. **Given** a successful save, **When** the user navigates to other pages or reloads, **Then** the
   dialog does not open again during that sign-in.
7. **Given** the dialog was never saved, **When** the user reloads, opens another page with the header
   or a new tab, **Then** the dialog is shown again.
8. **Given** a page without the header (login, a "gracias" page, the live room, the multiple room),
   **When** a flagged user visits it, **Then** no dialog is shown there.
9. **Given** a guest, **When** any page loads, **Then** no dialog is shown.

---

### User Story 2 - Field rules and messages exactly as Angular (Priority: P1)

The user gets the same help Angular gives: the phone takes 9 digits only, the birth date is typed as
`DD/MM/YYYY` and must be a real date of someone at least 18 years old, and the occupation is required.

**Why this priority**: Wrong data blocks bidding or invoicing later; the messages are the copy users
know.

**Independent Test**: In the open dialog, try empty, short, malformed, under-age and valid values
in each field, press "Guardar" and compare each message with Angular's.

**Acceptance Scenarios**:

1. **Given** empty shown fields, **When** the user presses "Guardar", **Then** nothing is sent and each
   shown field displays "(*) Campo requerido.".
2. **Given** the phone field, **When** the user types or pastes letters, spaces or symbols, **Then** only
   digits remain, at most 9; **and** with 1–8 digits "Guardar" shows "(*) Ingresa un teléfono válido de
   9 dígitos.".
3. **Given** the birth date field, **When** the user types digits, **Then** the slashes are inserted
   (`DD/MM/YYYY`, placeholder "DD/MM/YYYY"); `31/02/2000`, `12/03` or `1/2/2000` show "(*) Formato no
   válido (DD/MM/YYYY)."; a real date less than 18 years ago or in the future shows "(*) Debes ser
   mayor de 18 años."; someone turning 18 today is accepted.
4. **Given** a field the user left after editing (touched) with an invalid value, **When** they move on,
   **Then** its message is shown without pressing "Guardar".
5. **Given** a field that is not flagged missing, **When** the dialog is open, **Then** it is not shown,
   not validated and not sent.

---

### User Story 3 - Occupation catalog and "Otro" (Priority: P2)

The occupation list is the backend's catalog. Choosing "Otro" asks for "Especifica tu ocupación". If
the account already had an occupation (by id or by name), it is pre-selected.

**Why this priority**: The occupation is stored by id; a wrong id corrupts the user's record.

**Independent Test**: Open the dialog for a user flagged on occupation; check the options equal the
catalog; choose "Otro", leave the text empty and save; switch to another option and check the text is
cleared and not sent.

**Acceptance Scenarios**:

1. **Given** the occupation field, **When** the dialog opens, **Then** its options are the backend's
   occupation catalog, in the backend's order, labelled by name.
2. **Given** the user selects "Otro" (or "Otros"; case, spaces and accents ignored), **When** the
   selection changes, **Then** "Especifica tu ocupación" appears below and is required ("(*) Campo
   requerido."); a text of only spaces counts as empty (DV4).
3. **Given** "Otro" with a text, **When** the user switches to another option, **Then** the text field
   disappears, its value is emptied and it is not sent.
4. **Given** the stored occupation is a catalog id or a catalog name (case, spaces and accents
   ignored), **When** the catalog arrives, **Then** that option is pre-selected; otherwise nothing is
   selected (DV2).
5. **Given** the pre-selected option is "Otro", **When** the user saves without a text, **Then**
   "(*) Campo requerido." is shown on the text field (DV3).
6. **Given** the occupation catalog cannot be read, **When** the dialog needs the occupation field,
   **Then** the occupation field shows the catalog error with a "Reintentar" action (same copy and
   behavior as 013/021), "Guardar" sends nothing while the catalog is missing, and a successful
   "Reintentar" loads the options and unblocks saving; Angular's local fallback list (PR5) is never
   used (DV8).

---

### User Story 4 - Save failures and session expiry (Priority: P2)

If the save fails, the user sees why and can try again without losing what they typed. If the session
is no longer valid, they are signed out like everywhere else in the site.

**Why this priority**: A blocking dialog that fails silently would lock the user out of the site.

**Independent Test**: Make the save fail with a `detail` message, with a field-error map and with a
network error; check the message, the kept values and that "Guardar" works again. Make it fail with
401/403 and check the sign-out.

**Acceptance Scenarios**:

1. **Given** the backend rejects the save with a `detail` message, **When** the answer arrives,
   **Then** that message is shown above the button in red, the dialog stays open with the typed
   values and "Guardar" is enabled again.
2. **Given** any other failure (field-error map, server error, no answer), **When** it happens,
   **Then** "No se pudieron actualizar los datos." is shown the same way.
3. **Given** a previous error, **When** the user presses "Guardar" again, **Then** the message is
   cleared first.
4. **Given** the backend answers 401 or 403, **When** the save returns, **Then** the session ends the
   site's usual way (header back to guest, dialog gone) (DV7).
5. **Given** "Guardar" was pressed, **When** the user presses it again before the answer, **Then** no
   second save is sent.

---

### User Story 5 - Looks like Angular (Priority: P3)

The dialog has Angular's size, backdrop, typography, spacing and button at the four reference widths.

**Why this priority**: Visual parity is the project's rule (031), but the behavior above matters more.

**Independent Test**: Capture the dialog in Angular QA and in plp-fend at 1440/1024/768/375 with the
same flags and compare with the 031 harness.

**Acceptance Scenarios**:

1. **Given** the dialog at 1440, 1024 or 768 px, **When** it opens, **Then** it is 480 px wide, centered,
   over a 60 % black backdrop without blur.
2. **Given** a 375 px viewport, **When** it opens, **Then** it is 80 % of the viewport wide (Angular's
   default maximum) and still centered.
3. **Given** the dialog, **When** inspected, **Then** the title is 24 px bold with 8 px below, the text
   has 16 px below, the fields are full width, outlined, 8 px apart, the server error is 13 px
   `#cc2e2e`, and "Guardar" is the site's primary pill button aligned right (map §6).

### Edge Cases

- A flag value that is not exactly `true` (`"true"`, `1`) does not count (map §1.2, E3).
- Only an unknown flag is `true`: no dialog (DV1; Angular opened an empty one, PR3).
- The session ends in another tab while the dialog is open: the next session check shows the guest
  header and the dialog is no longer shown; a save attempt ends the session (US4.4).
- The account completes the same data on `/admin/perfil`: the dialog still appears until saved here
  (parity, PR4).
- The save answer carries extra user fields: only the flags of the saved fields are cleared; the
  header keeps working with its existing data.
- The stored phone or birth date pre-fills the field when present (normally empty, since flagged);
  an unreadable stored birth date starts empty (DV5).
- A user who signs out and signs in again gets the flags of the new login answer.
- Very long free occupation text: accepted as typed (Angular sets no limit).

## Requirements *(mandatory)*

### Functional Requirements

**Trigger and placement**

- **FR-001**: The system MUST keep, for the current sign-in, the login answer's `missing_fields`
  flags and the stored `cell_phone`, `birth_date` and `occupation` values, server-side with the
  session and never in browser storage (map §2, §8; constitution V).
- **FR-002**: The system MUST show the modal when the visitor is signed in and at least one of
  `missing_fields.cell_phone`, `missing_fields.birth_date`, `missing_fields.occupation` is exactly
  `true` (map §1.2; DV1).
- **FR-003**: The modal MUST be available on every page that shows the site header and on no page
  without it (map §1.3).
- **FR-004**: Until a successful save, the modal MUST be shown again on every page with the header,
  after reloads and in new tabs of the same sign-in (map §1.4).
- **FR-005**: The modal MUST NOT be dismissible: no close button, no cancel action, and Escape or a
  press outside does nothing (map §1.2 `disableClose`, §6.1).
- **FR-006**: A guest MUST never see the modal; signing out MUST remove it (map §1.4).

**Content and fields**

- **FR-007**: The modal MUST show the title "Completa tus datos", the text "Para continuar, completa
  los campos pendientes de tu perfil.", and then, only for the flagged fields and in this order:
  "Teléfono", "Fecha de nacimiento", "Ocupación", and "Especifica tu ocupación" when FR-014 applies
  (map §4).
- **FR-008**: Fields that are not flagged MUST NOT be shown, validated or sent (map §3, §5).
- **FR-009**: Each shown field MUST start with the stored value when there is one (phone as stored;
  birth date converted to `DD/MM/YYYY`, empty when unreadable; occupation per FR-013) (map §3; DV5).

**Validation**

- **FR-010**: "Teléfono" MUST accept digits only (others removed as typed or pasted), at most 9; it is
  required ("(*) Campo requerido.") and must have exactly 9 digits ("(*) Ingresa un teléfono válido
  de 9 dígitos.") (map §3, §3.1, §4).
- **FR-011**: "Fecha de nacimiento" MUST use a `DD/MM/YYYY` input mask with placeholder "DD/MM/YYYY"
  and report, in this priority: empty → "(*) Campo requerido."; not a strict real `DD/MM/YYYY` date →
  "(*) Formato no válido (DD/MM/YYYY)."; fewer than 18 whole years before today (local date, a birthday
  today counts) → "(*) Debes ser mayor de 18 años." (map §3.2).
- **FR-012**: "Ocupación" MUST be required ("(*) Campo requerido.") (map §4).
- **FR-013**: The occupation options MUST be the backend catalog in its order; the stored occupation
  MUST be pre-selected by id, else by name compared trimmed, lowercased and without accents; with no
  match nothing is selected (map §3.3; DV2).
- **FR-014**: When the selected option's name is "otro" or "otros" (trimmed, lowercased, without
  accents), "Especifica tu ocupación" MUST be shown and required ("(*) Campo requerido."; spaces only
  count as empty); choosing any other option MUST hide it and empty it (map §3 `:77-89`, §3.3; DV3,
  DV4).
- **FR-015**: Field messages MUST appear once a field was left after editing or after "Guardar" was
  pressed; pressing "Guardar" with an invalid form MUST send nothing and reveal every message (map
  §4, §5).
- **FR-016**: If the occupation catalog cannot be read, the modal MUST still open, show in the
  occupation field's place "No pudimos cargar las ocupaciones en este momento." with a "Reintentar"
  action (the 013/021 catalog-error pattern), and block saving until the catalog loads; it MUST NOT fall
  back to Angular's local list (US3.6, DV8, PR5).
- **FR-017**: The free text MUST NOT have a length limit other than the backend's (map §4).

**Saving**

- **FR-018**: "Guardar" MUST send `POST /profile/info/` through the site's server with the session's
  credentials and a body made only of the shown fields: `cell_phone` (the 9 digits), `birth_date`
  (`YYYY-MM-DD`), `occupation` (the option id as a number) and, only when FR-014 applies,
  `occupation_other` (trimmed) (map §5; DV4).
- **FR-019**: The site's server MUST re-validate the request with the same rules before calling the
  backend, and MUST NOT accept fields that are not flagged for the current sign-in (map §5;
  constitution).
- **FR-020**: While saving, the button MUST read "Guardando..." and be disabled, and a second save
  MUST NOT be sent; otherwise it reads "Guardar" and is enabled (map §4, §5).
- **FR-021**: On success, the modal MUST close without any message, and the stored flags of the saved
  fields MUST become `false` for the rest of the sign-in (survives reloads and new tabs) together with
  the saved values; flags of fields not shown MUST stay as they were (map §1.2 `:202-216`, §5).
- **FR-022**: On failure, the modal MUST stay open with the typed values and show, above the button,
  the backend's `detail` message or else "No se pudieron actualizar los datos."; a new attempt MUST
  clear the previous message first (map §5; PR7).
- **FR-023**: A 401 or 403 answer MUST end the session centrally, the site's usual way, and the modal
  MUST disappear with it (map §5 step 7; DV7).

**Look and accessibility**

- **FR-024**: The modal MUST be 480 px wide, at most 80 % of the viewport width, centered, over a
  60 % black backdrop with no blur (map §6.1).
- **FR-025**: The modal MUST reproduce Angular's typography, spacing and button (title 24 px bold,
  margins, 8 px field gap, outlined full-width fields, 13 px `#cc2e2e` server error, primary pill
  button aligned right) at 1440/1024/768/375 (map §6.2).
- **FR-026**: On open, focus MUST go to the first field (or the button when there are no fields) and
  stay inside the modal; the modal MUST be named by its title (map §6.1; DV6).

### Key Entities

- **Missing-field flags**: per sign-in, three booleans `cell_phone`, `birth_date`, `occupation` (other
  keys ignored); set by the login answer, cleared per field by a successful save.
- **Profile completion values**: the stored phone (9 digits), birth date (calendar date) and occupation
  (catalog id, possibly with a free text when the occupation is "Otro").
- **Occupation catalog**: backend list of `{id, name}`; "Otro"/"Otros" asks for a free text.
- **Profile completion request**: the partial body sent to `POST /profile/info/` (FR-018).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100 % of signed-in users whose login flags any of the three fields see the modal on their
  first page with the header, and 0 % of guests or unflagged users ever see it.
- **SC-002**: After a successful save, the modal reappears in 0 of 10 consecutive navigations and
  reloads within the same sign-in.
- **SC-003**: Every message in US2 and US4 matches Angular's text character for character (5 fixed
  texts, plus the backend's `detail` shown unchanged).
- **SC-004**: For each scenario in the map's edge-case table (map §7), plp-fend behaves as Angular or
  as the listed deviation (DV1–DV8); no other difference.
- **SC-005**: Side-by-side captures at 1440/1024/768/375 differ from Angular by at most 1 % of pixels
  (031 threshold), with the same flags.
- **SC-006**: A user with all three fields missing can complete and save the modal in under one
  minute.

## Assumptions

- The login answer carries `missing_fields` as an object of booleans and the stored values as Angular
  reads them (map §2); never observed (PQ2). A missing or non-object value means "no flags": no modal.
- The backend accepts a partial `POST /profile/info/` with only the missing keys, as Angular sends it
  (PQ3); the answer is not needed beyond success/failure.
- The occupation catalog is the same public `GET /occupations/` the register and profile pages already
  read through the site's server (map §8).
- The header's session check is the moment the site learns the visitor is signed in; the modal may
  appear right after the header shows the user, not before.
- "Today" for the 18-year rule is the visitor's local date, as Angular.
- Out of scope: refreshing the flags from any source other than login and this modal; clearing them
  when `/admin/perfil` saves; changes to the admin profile or register forms; the Angular toolbar's
  other behaviors (already ported).
