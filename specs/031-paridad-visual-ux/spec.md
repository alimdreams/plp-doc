# Feature Specification: Visual and UX parity with the Angular app

**Feature Branch**: `031-paridad-visual-ux` (derived from `030-subasta-en-vivo`)

**Created**: 2026-11-03

**Status**: Draft

**Input**: User description: "Visual/UX parity review of the whole plp-fend app against the legacy Angular app (/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend). Scope: every route already ported to Next.js. Audit and fix modals and dialogs (AlertDialog, terms, balance, result, confirmations, preoffer, sealed offer), shared visual components (buttons, inputs, forms, cards, tables, tabs, toasts, tooltips, loaders/skeletons, header, footer, menus) and page layouts so they look and behave like Angular: sizes and widths, spacing, typography, colors, icons/images, backdrop/blur, open/close/dismiss behavior (disableClose, Escape, outside press), copy verbatim, focus, responsive breakpoints at 1440/1024/768/375. Output: a per-route/per-component parity inventory with Angular file:line evidence, a defect list classified (visual, behavior, copy, responsive) and fixes; approved owner deviations (accessibility, documented spec fixes) stay. Verification by side-by-side screenshots of Angular vs Next at the four widths and component tests; no mocks of the HTTP layer. Work on one branch 031 derived from 030-subasta-en-vivo, sliced by area."

## Context

Specs 001–030 ported each Angular module to Next.js one at a time. Each spec checked its own module's
behavior, but the look and feel across the app was never reviewed as a whole: modals, buttons, forms and
layouts were rebuilt module by module and can drift from Angular and from each other. The owner wants the
Next.js app to look and feel like the Angular app a visitor already knows. This feature is a review-and-fix
pass over everything already ported; it adds no new pages or business behavior.

**Reference**: the Angular source (templates, styles, dialog configs) is the authority for what each
screen must look like; the running Angular app is the visual reference for screenshots.

**Approved deviations that stay** (not defects): accessibility improvements (visible focus, accessible
names, keyboard reach, reduced motion), fixes recorded as approved in specs 001–030 (each spec's
Clarifications and documented defect fixes), and the full-screen standalone layouts already agreed.

### Route inventory in scope

- **Public**: `/` (home), `/quienes-somos`, `/como-participar`, `/quiero-vender` (+ steps), `/contacto`,
  `/apoyo-social`, `/preguntas-frecuentes`, `/politica-de-privacidad`, `/terminos-y-condiciones`,
  `/libro-de-reclamaciones`, `/blog` and `/blog/{slug}`, `/registrarse`, `/subastas` and `/subastas/{uid}`,
  `/subastas-sobre-cerrado` and `/subastas-sobre-cerrado/{uid}`, `/subastas-multiples` and
  `/subastas-multiples/{uid}`, `/vehiculos-seminuevos`, `/vehiculos-siniestrados`, `/subastas-del-dia`.
- **Standalone**: `/auth/login`, `/auth/forgot-password` (+ gracias), `/auth/reset-password` (+ gracias),
  the "gracias" pages of contacto, libro de reclamaciones, quiero vender, registrarse and recargar saldo
  (+ error), `/sala-subasta-multiple/{slug}`, `/en-vivo/{uid}`.
- **Admin**: `/admin/perfil`, `/admin/estado-cuenta/listado`, `/admin/recargar-saldo` (+ checkout),
  `/admin/recuperar-saldo`, `/admin/historial-facturacion`, `/admin/mis-subastas`, `/admin/favoritos`.
- **Shared**: header, footer, menus, navigation drawer, and every dialog/modal, toast, tooltip, loader,
  skeleton, button, input, select, checkbox, table, tab set, pagination and card used by those routes.

## Clarifications

### Session 2026-11-03

- Q: Scope of the review? → A: The whole app (every route already ported), not only the auction rooms
  or only the dialogs.
- Q: Branching? → A: One branch `031-paridad-visual-ux` derived from `030-subasta-en-vivo`; work is
  sliced by area inside it (no slice branches).
- Q: Which Angular app is the reference for side-by-side captures? → A: The Angular QA environment
  (a copy of production); the Next app is compared against the same QA API.
- Q: When Angular itself is broken at a width, copy it or fix it? → A: Keep Angular's design without the
  breakage; fix it and record it as an approved deviation (no per-case owner decision needed).
- Q: How is a Next capture judged to match Angular? → A: Automated pixel-by-pixel comparison with a
  low tolerance (at most 1% of pixels different per capture).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Dialogs look and behave like Angular (Priority: P1)

A visitor who used the Angular site opens any dialog in the new app (terms and conditions, insufficient
balance, auction result, exit confirmation, pre-offer, sealed offer, alerts) and finds the same title,
text, buttons, width, backdrop and closing rules they knew.

**Why this priority**: Dialogs gate money-related actions (offers, terms, balance). A dialog that closes
when Angular's did not, or that hides a button, changes what a bidder can do.

**Independent Test**: Open each dialog in both apps at the four widths and compare screenshots, then try
Escape, a press outside, and each button; every difference is either fixed or listed as an approved
deviation.

**Acceptance Scenarios**:

1. **Given** a dialog that Angular opens with closing disabled, **When** the visitor presses Escape or
   outside it, **Then** it stays open in the new app.
2. **Given** any dialog, **When** it opens at 1440, 1024, 768 and 375 px, **Then** its width, title,
   body text, buttons (labels and order) and backdrop match Angular.
3. **Given** a dialog that Angular closes after an action (accept, cancel, timeout), **When** the visitor
   takes that action, **Then** the new app closes it and continues the same way.

---

### User Story 2 - Shared components match Angular (Priority: P1)

A visitor sees the same header, footer, menus, buttons, form fields, cards, tables, tabs, pagination,
toasts, tooltips and loaders across the app as in Angular.

**Why this priority**: These appear on every page; one drift repeats everywhere and makes the whole
site feel different.

**Independent Test**: Render each shared component's states (default, hover, focus, disabled, error,
loading, empty) in both apps and compare; check fonts, sizes, colors, spacing, icons and copy.

**Acceptance Scenarios**:

1. **Given** a form field with a validation error, **When** it is shown, **Then** its border, message
   text, message position and color match Angular.
2. **Given** the header and footer, **When** shown at each of the four widths, **Then** links, logos,
   order, spacing and the mobile menu match Angular.
3. **Given** a loading or empty state Angular shows, **When** the same state happens, **Then** the new app
   shows the equivalent loader, skeleton or empty message (or an approved improvement).

---

### User Story 3 - Pages match Angular at every width (Priority: P2)

A visitor opening any in-scope route sees the same layout as in Angular at desktop, laptop, tablet and
phone widths.

**Why this priority**: Layout differences are visible but rarely block a task; they come after dialogs
and shared components, which most pages reuse.

**Independent Test**: Capture each route in both apps at 1440, 1024, 768 and 375 px with the same data
and compare section by section.

**Acceptance Scenarios**:

1. **Given** an in-scope route, **When** captured at the four widths in both apps, **Then** section order,
   column count, image sizes, spacing and text match, or the difference is listed as approved.
2. **Given** a phone width of 375 px, **When** any in-scope page is shown, **Then** nothing scrolls
   horizontally, even where Angular does (an Angular breakage is fixed and recorded).

---

### User Story 4 - The owner has a parity record (Priority: P2)

The owner can read, per route and per component, what was compared, what differed, what was fixed and
what was kept on purpose, with a pointer to the Angular source for each item.

**Why this priority**: The owner signs off parity in QA; without a record they must re-check everything.

**Independent Test**: Pick any route or dialog from the record and confirm its Angular evidence, its
status and, for fixed items, the before/after captures.

**Acceptance Scenarios**:

1. **Given** the parity record, **When** the owner looks up a dialog, **Then** they see its Angular source
   location, its findings classified as visual, behavior, copy or responsive, and the status of each.
2. **Given** an item kept as an approved deviation, **When** the owner reads it, **Then** it names the
   spec or decision that approved it.

### Edge Cases

- Angular itself is broken at a width (overflow, overlapping text, clipped button): the Next app keeps
  Angular's design without the breakage, and the record lists it as an approved deviation of class
  "Angular breakage" with its Angular evidence.
- A screen needs a session, a balance or a live auction to appear (admin pages, result modal, balance
  dialog): it is captured with the owner's session in QA, or from a component-level render with the same
  copy and sizes when it cannot be reproduced live; no real bid, payment or message is sent.
- Copy differs only in whitespace, accents or typos already present in Angular: copy stays verbatim to
  Angular unless an earlier spec approved a correction.
- Fonts or images are missing in the Next app: treated as a visual defect.
- A dialog is shared by several routes: fixed once; every route using it is re-checked.
- Content comes from the API (blog bodies, terms HTML): only the frame around it is compared, not the
  content itself; the content region is masked in the pixel comparison.
- Parts that change on their own (countdowns, clocks, dates, carousels, live counters, animations):
  masked or frozen in both apps before capture so the pixel comparison is fair.
- Font rendering differs slightly between the two apps' captures: both are captured with the same
  browser, size and device scale so only real differences count against the 1% threshold.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The review MUST cover every route in the route inventory and every dialog and shared
  component used by them.
- **FR-002**: Each reviewed item MUST be compared at 1440, 1024, 768 and 375 px wide.
- **FR-003**: Every dialog MUST match Angular in title, body copy, button labels and order, width,
  backdrop (including blur), and closing rules (Escape, press outside, close button, closing after an
  action).
- **FR-004**: Shared components MUST match Angular in typography, colors, sizes, spacing, icons, images
  and copy for each of their states (default, hover, focus, disabled, error, loading, empty).
- **FR-005**: Page layouts MUST match Angular in section order, column count per width, spacing and image
  sizes.
- **FR-006**: User-visible copy MUST be verbatim to Angular, except corrections approved in an earlier
  spec.
- **FR-007**: Each difference found MUST be classified as visual, behavior, copy or responsive, with the
  Angular source location as evidence.
- **FR-008**: Each difference MUST end as fixed, or kept as an approved deviation naming its approval;
  nothing may stay unclassified.
- **FR-009**: Approved deviations (accessibility improvements, fixes approved in specs 001–030, agreed
  standalone layouts) MUST NOT be reverted by this review.
- **FR-010**: Fixes MUST NOT change business behavior beyond what is needed to match Angular's look and
  dialog behavior; any business-behavior gap found is recorded and raised to the owner instead.
- **FR-011**: The review MUST NOT send real offers, payments, comments or messages in either app.
- **FR-012**: The parity record MUST list, per route and per component, what was compared, the
  findings, their class and status, and before/after captures for fixed items.
- **FR-013**: Each fix MUST be covered by an automated check of the corrected look or behavior (for
  example dialog closing rules, copy, presence of elements per width) so it cannot regress silently.
- **FR-014**: Each capture pair (same route or component, same state, same width, same data) MUST be
  compared automatically pixel by pixel; a pair matches when at most 1% of its pixels differ. Regions
  whose content changes on its own (countdowns, clocks, current dates, carousels, live counters, API
  content) are masked in both captures before comparing, and each mask is listed in the record.
- **FR-015**: A pair above the 1% threshold MUST be either fixed until it passes, or recorded as an
  approved deviation (approved earlier, accessibility, or Angular breakage) with the measured difference.
- **FR-016**: The work MUST be delivered on one branch `031-paridad-visual-ux`, in slices by area
  (dialogs, shared components, public pages, standalone pages, admin pages, auction rooms).

### Key Entities

- **Parity item**: a route, dialog or shared component under review; has its Angular source location,
  its Next location, the widths captured and its findings.
- **Finding**: one difference on a parity item; has a class (visual, behavior, copy, responsive), a
  description, evidence (Angular file:line and captures) and a status (fixed, approved deviation, raised
  to owner).
- **Approved deviation**: a difference kept on purpose; names the spec or owner decision approving it.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of in-scope routes, dialogs and shared components appear in the parity record with
  captures at the four widths.
- **SC-002**: 100% of findings end as fixed or approved deviation; zero remain unclassified.
- **SC-003**: Every dialog keeps or releases the visitor exactly as Angular does on Escape, press outside
  and each button (100% of dialogs checked).
- **SC-004**: At 375 px, no in-scope page scrolls horizontally (Angular breakages are fixed, not copied).
- **SC-005**: 100% of capture pairs either differ by at most 1% of pixels or are recorded as approved
  deviations with their measured difference.
- **SC-006**: The owner, comparing both apps side by side in QA, finds no unrecorded visual difference on
  a sample of at least 10 routes and all dialogs.
- **SC-007**: Every fix has an automated check, and the existing automated checks stay green.

## Assumptions

- The Angular QA environment (a copy of production) is the live reference for side-by-side captures,
  with the Next app pointed at the same QA API so both show the same data; where a state cannot be
  reached live, the Angular template and styles are the reference.
- Screens that need a session are captured with the owner's session. The registration form may be submitted on QA with generated test data (marked `PARIDAD-031 QA`) to capture its success and server-error states; this creates QA-only accounts (owner decision 2026-11-03). Generated test credentials live in the harness config, never in app code or chat.
- Business behavior of each module was already verified in specs 001–030; this feature only fixes look
  and dialog behavior, and raises any business gap it finds.
- Accessibility improvements already in the Next app are approved deviations.
- Content that comes from the API is not part of the comparison, only the frame that shows it.
- The live auction (`/en-vivo/{uid}`) and the multiple auction room keep their own owner-pending QA items
  from specs 029 and 030; this review includes their visual parity.

## Change log

- **2026-11-25** (owner): every button shows the pointer cursor app-wide. Global rule in the base layer of
  `app/globals.css` (Tailwind v4's preflight resets buttons to `cursor: default`): enabled `button`,
  `[role="button"]` and `input[type=button|submit|reset]` get `cursor: pointer`, disabled ones
  `cursor: not-allowed`; per-component `cursor-*` utilities still win. Files: app/globals.css,
  app/__tests__/button-cursor.test.ts.
