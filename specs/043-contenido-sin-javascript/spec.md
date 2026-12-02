# Feature Specification: Public Content in the Initial HTML (No JavaScript)

**Feature Branch**: `043-contenido-sin-javascript` (spec folder only; work stays on `main`)

**Created**: 2026-11-25

**Status**: Implemented

**Input**: Owner (2026-11-25): "With JavaScript disabled, pages like /contacto and /quiero-vender show only skeletons. For SEO and resilience, the real content must be visible in the initial HTML without JS."

## Context

Several public pages showed only loading skeletons to a visitor without JavaScript, and to any crawler that does not run scripts:

- Route-level `loading.tsx` files (`/contacto`, `/como-participar`, `/quienes-somos`, `/quiero-vender/paso/[step]`) made Next.js wrap each page in a Suspense boundary whose fallback was the skeleton. The skeleton is what the initial HTML contains. The real content streams afterwards in a hidden segment that an inline script swaps in, so without JavaScript the skeleton stays.
- The want-to-sell steps rendered a placeholder until the persisted draft (zustand, `localStorage`) had loaded on the client. Without JavaScript the form never appeared: the HTML of `/quiero-vender/paso/1` had no form.

The owner wants the main content of public pages in the first HTML response, so it is visible and indexable without JavaScript, and still works with JavaScript as before.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Public pages show their content without JavaScript (Priority: P1)

A visitor with JavaScript disabled, or a crawler that does not run it, opens `/contacto`, `/como-participar`, `/quienes-somos` or `/quiero-vender` and reads the page: headings, copy, the contact form and the steps.

**Independent Test**: Load each page with JavaScript disabled. The heading, the copy and the form fields are visible; no skeleton is shown.

**Acceptance Scenarios**:

1. **Given** JavaScript is disabled, **When** the visitor opens `/contacto`, **Then** the heading "¡Contáctanos! Estamos para ayudarte" and the contact form are visible, with no skeleton.
2. **Given** JavaScript is disabled, **When** the visitor opens `/como-participar` or `/quienes-somos`, **Then** the page heading and its content are visible, with no skeleton.
3. **Given** JavaScript is disabled, **When** the visitor opens `/quiero-vender/paso/1`, **Then** the stepper, the step title and the two person-type options are visible.
4. **Given** JavaScript is disabled and the progress cookie allows it, **When** the visitor opens `/quiero-vender/paso/2` or `/quiero-vender/paso/3`, **Then** the interests, the price and the message (step 2), or the contact fields (step 3) are in the HTML.

### User Story 2 - The want-to-sell forms render at once and keep the draft (Priority: P1)

A visitor with JavaScript enabled sees the real form on first paint. Once the browser has loaded the saved draft, the saved values fill the form in place. Reloading a step keeps what the visitor saved.

**Independent Test**: Fill step 2, go to step 3, fill the name and go back ("Anterior"); reload step 2 and step 3: the values are back. Choose "Persona Jurídica" in step 1 and reload step 3: the business section is shown.

**Acceptance Scenarios**:

1. **Given** a draft saved on step 2, **When** the visitor reloads step 2, **Then** the message, the price and the checked interests are restored.
2. **Given** a draft with a legal-entity person type, **When** the visitor reloads step 3, **Then** the business section (razón social, RUC, rubro, dirección) is shown, and the saved name is restored.
3. **Given** the server HTML and the first client render, **When** React hydrates them, **Then** there is no hydration mismatch.
4. **Given** no person type in the draft and no progress for step 1, **When** the visitor opens step 3 with JavaScript, **Then** the visitor is sent back to step 1 (unchanged rule).

### User Story 3 - Every other public page keeps its content in the shell (Priority: P2)

The same problem must not exist on other public routes. A scan of every public route checks that the main content is in the initial HTML.

**Acceptance Scenarios**:

1. **Given** the public routes listed in `quickstart.md`, **When** each one is fetched without JavaScript, **Then** none has a skeleton in the shell, and each shows its heading or main content in the shell.
2. **Given** a route with no skeleton and no streamed segment, **When** it is scanned, **Then** it is recorded as passing, not as a follow-up.

### Edge Cases

- Client navigation: without `loading.tsx`, a navigation to one of these pages keeps the previous page on screen until the new page is ready. This is accepted: the data is cached and the page is fast.
- The draft is applied after hydration with `reset`, which overwrites what is in the form. The draft loads right after hydration, before a visitor can normally type; a value typed in that short window is replaced.
- Step 3 without a person-type cookie (for example another browser): the server renders the individual form; with JavaScript the draft decides, and the visitor goes back to step 1 when there is no person type.
- A successful submit resets the draft. The form keeps the person type it opened with, so the visitor does not go back to step 1 on the way to the thanks page.
- Step 3 with a legal-entity cookie but an individual draft (stale cookie): the draft's type wins after hydration; the form is remounted with the draft's type.
- Routes that are redirects (`/quiero-vender` to `/quiero-vender/paso/1`, `/sobre-cerrado` to `/`) are checked through their final page.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The route-level `loading.tsx` files of `app/(public)/contacto`, `app/(public)/como-participar`, `app/(public)/quienes-somos` and `app/(public)/quiero-vender/paso/[step]` MUST NOT exist.
- **FR-002**: The `(admin)` and `(standalone)` loading files MUST NOT change. They are private, logged-in pages.
- **FR-003**: The want-to-sell steps (person type, assets, contact) MUST render their real content on the server and on the first client render, with empty or cookie-hinted default values, and MUST NOT render a placeholder before the draft loads.
- **FR-004**: After the draft has loaded on the client, the saved values MUST be applied to the form in place (`reset`), without a remount caused by the draft alone.
- **FR-005**: The server HTML and the first client render MUST be identical (no hydration mismatch).
- **FR-006**: Validation, the server actions, the double-submit guard, the reCAPTCHA reset after a failed submit, the "Anterior" behavior and the step redirect rules MUST keep working.
- **FR-007**: Placeholder helpers and skeleton components that only the removed loading files or the removed placeholders used MUST be deleted. `WantToSellSkeleton` stays: the step page renders it while its content state is "loading".
- **FR-008**: Every public route MUST keep its main content in the initial HTML: no `data-slot="skeleton"` before the first streamed segment.
- **FR-009**: Nothing else changes: routes, data, cache tags, the revalidation catalog and the other pages' markup.

## Success Criteria *(mandatory)*

- **SC-001**: With JavaScript disabled, `/contacto`, `/como-participar`, `/quienes-somos` and `/quiero-vender/paso/1` show their real content: 0 skeletons in the shell (before: 15, 10, 8 and 10).
- **SC-002**: With JavaScript disabled and the progress cookie set, `/quiero-vender/paso/2` and `/quiero-vender/paso/3` contain their forms in the initial HTML.
- **SC-003**: The unit tests for the want-to-sell steps cover the server markup, the hydration without mismatch and the draft applied after hydration. Type checking and lint pass.
- **SC-004**: The public-route scan shows no skeleton in any shell, and the browser check with JavaScript enabled restores the draft after a reload.

## Assumptions

- The public pages' content comes from cached server fetches that are fast enough to render in the first response, as they did for the streamed segment.
- Without `loading.tsx`, a slow upstream read delays the first byte of these pages. The reads are cached (Data Cache with tags), so this is accepted for cached content.
- The want-to-sell draft stays in `localStorage` (Principle V); the progress and person-type cookies stay httpOnly.

## Change log

- **2026-11-25**: Spec created and implemented.
  - The four public `loading.tsx` files are removed; their content now renders in the initial HTML.
  - The want-to-sell steps render their forms on the server and on the first client render, and apply the draft after hydration.
  - Deleted the placeholder helpers and the skeletons that only those files used (`ContactSkeleton`, `ParticipateSkeleton`, `AboutSkeleton`, `FieldSkeleton`, `StepFormPlaceholder`, `AssetCheckboxListSkeleton`).
  - Files: `app/(public)/{contacto,como-participar,quienes-somos,quiero-vender/paso/[step]}/loading.tsx` (deleted), `features/want-to-sell/components/{contact-step,assets-step,step-form-layout}.tsx`, `features/want-to-sell/components/fields/asset-checkbox-list.tsx`, `features/contact|participate|about/index.ts`, and their tests.
