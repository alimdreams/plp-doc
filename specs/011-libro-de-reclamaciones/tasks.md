---

description: "Task list for 011-libro-de-reclamaciones"
---

# Tasks: "Libro de reclamaciones" page

**Input**: Design documents in `specs/011-libro-de-reclamaciones/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md,
contracts/complaints-book-api.md, contracts/complaints-book-pages.md,
quickstart.md

**Tests**: MANDATORY (Principle VII, Strict TDD). In every block the tests
are written first and must FAIL for the right reason before implementing; a
test that passes at once is proven by a temporary mutation. For moves to
`shared/`, the test is written (or moved) first against the new path and
fails until the module moves.

**Inherited conventions**:
- Parity is measured against production.
- The browser never calls `api.pasalaposta.com`; the options are fetched on
  the server (`httpClient`), submission and retry are Server Actions.
- Route in Spanish; identifiers and the feature folder in English
  (`features/complaints-book`, the Angular module's name).
- Arbitrary variants `min-[768|992|1200|1400px]:` only, never
  `sm:`/`md:`/`lg:`/`xl:`.
- In tests importing `server-only` code: `vi.mock("server-only", () => ({}))`.
- Next 16 has breaking changes: before writing the client, actions, pages,
  images, metadata or sitemap, read the guides of
  `node_modules/next/dist/docs/` listed in `plan.md` (Technical Context).
- No `loading.tsx` on the route (lesson of `007`); `proxy.ts` untouched (no
  guard, research R1).
- Features never import each other; `shared/`/`core/` never import
  `features/`.
- Port 3000 is the user's dev server: builds run on 3100 and only that
  process is killed. Restore `test-results/` with `git checkout --
  test-results` if Playwright rewrites it. No scripts in the repo root.

**⚠️ Data safety**: no task files a real complaint. The default of
`COMPLAINTS_BOOK_SUBMIT_MODE` is the mock, and the parity aborts every
non-GET to `/complaint-book/`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: parallelizable (different files, no pending dependency).
- **[Story]**: US1–US4 from `spec.md`.

---

## Phase 1: Setup

- [x] T001 [P] In `vitest.config.ts`, add `"features/complaints-book/**/*.{ts,tsx}"` to `coverage.include` and `"features/complaints-book/index.ts"` to `coverage.exclude`.
- [x] T002 [P] Add `COMPLAINTS_BOOK_SUBMIT_MODE` to the "Variables de Entorno" table of `.specify/memory/constitution.md` ("`live` solo en producción: el libro de reclamaciones envía a la API real. Vacío u otro valor: backend simulado (`011-libro-de-reclamaciones`)") and `COMPLAINTS_BOOK_SUBMIT_MODE=` (empty) to `.env.local` with a comment like `CONTACT_SUBMIT_MODE`'s. Follow the constitution's amendment procedure (PATCH bump + Sync Impact Report line), as `006` did.
- [x] T003 [P] Copy Angular's `src/assets/images/email-book.svg` to `public/images/complaints-book/email-book.svg`; verify 3,472 bytes and SHA-256 `6a8463cb51a999cb479e388c4c75d0a05913ae6f901cab8a4e9f4654f2e81fc2` (research R10).
- [x] T004 Baseline before the refactor: `npx vitest run features/contact features/want-to-sell shared` green (write down test/file counts), `PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/contacto.spec.ts e2e/quiero-vender.spec.ts --workers=1` green on a fresh build, and box measurements (fields, textarea, reCAPTCHA error, thanks header/logo) of `/contacto`, `/contacto/gracias`, `/quiero-vender/paso/3` and `/quiero-vender/gracias/1` at 1440 and 375 saved in the scratchpad for T060.

---

## Phase 2: Foundational (blocking)

**Purpose**: promote to `shared/` what three features use (research R2)
without changing "Contacto"/"Quiero vender", then the base of
`features/complaints-book`.

**⚠️ CRITICAL**: no story starts before this phase ends.

### Promotions to `shared/`

- [x] T005 [P] Extend `shared/components/__tests__/outlined-field.test.tsx`: `OutlinedTextarea` without `rows` has height 104px (inline style or class, asserted on the element) and `rows={3}`; with `rows={5}` its height is 152px (`rows × 24 + 32`) and the `rows` attribute is 5. Must fail.
- [x] T006 Make `OutlinedTextarea` in `shared/components/fields/outlined-field.tsx` derive its height from `rows` (default 3 → 104px, unchanged for contact and want-to-sell); update the doc comment. Depends on T005.
- [x] T007 [P] Test `shared/components/__tests__/recaptcha-error.test.tsx`: `RecaptchaError` renders nothing without `message`; with `message="(*) Campo requerido."` renders a `p` (`h-5 text-sm leading-5 text-[#f44336]`, the 16px strut `before:`) whose text content is the message and whose inner `span` carries the preserved leading space `before:content-['_']`; accepts an `id`. Must fail.
- [x] T008 Create `shared/components/fields/recaptcha-error.tsx` by moving the markup verbatim from `features/contact/components/contact-form.tsx`, and use it there and in `features/want-to-sell/components/contact-step.tsx`. Depends on T007.
- [x] T009 [P] Test `shared/components/__tests__/standalone-header.test.tsx`: link to `/` named "Ir al inicio" with the logo image (`alt="Pasa la Posta"`), the text "Visítanos", and a `socials` slot rendered inside a container with `hidden min-[992px]:flex`; without `socials`, "Visítanos" still shows. Keep `shared/components/__tests__/thanks.test.tsx` green unchanged. Must fail.
- [x] T010 Extract `shared/components/standalone-header.tsx` (`StandaloneHeader({ socials })`) from `shared/components/thanks.tsx` verbatim and make `Thanks` render it. Depends on T009.
- [x] T011 [P] Test `shared/lib/__tests__/document-types.test.ts`: `DOCUMENT_TYPE_OPTIONS` equals `[{1,"DNI"},{3,"Pasaporte"},{4,"Carnet de extranjería"},{5,"Otros"}]` in that order. Must fail.
- [x] T012 Move `DOCUMENT_TYPE_OPTIONS` from `features/contact/constants.ts` to `shared/lib/document-types.ts` and update `features/contact/{constants,schemas}.ts` and `components/contact-form.tsx` imports (contact tests unchanged). Depends on T011.
- [x] T013 Refactor checkpoint: `npx vitest run features/contact features/want-to-sell shared` = T004 counts + the new tests, all green; `rg -n "@features" shared` empty; `npx tsc --noEmit -p .`; `npm run lint -- --max-warnings=0`. Depends on T005–T012.

### Base of `features/complaints-book`

- [x] T014 [P] Create `features/complaints-book/constants.ts` with every constant of `data-model.md` (paths, `COMPLAINT_OPTIONS_TAG`, `REVALIDATE_SECONDS`, limits, `DETAIL_ROWS`, fixed copy, labels, mock emails/message) and `features/complaints-book/types.ts` (`ComplaintSubmitInput`, `ComplaintSubmitResult`).
- [x] T015 [P] Test `features/complaints-book/__tests__/client.test.ts` (mocks: `server-only`, `@core/http-client`; fixture = contracts API §1):
  - calls `get("/complaint-book/option/", { next: { revalidate: 3600, tags: ["complaints-book-options"] } })`;
  - `success` with `[{ id: 1, name: "Reclamo" }, { id: 2, name: "Queja" }]` in order; names trimmed;
  - drops items with non-integer/≤0/missing `id` or blank/non-string `name`;
  - `empty` for `[]` and for only-invalid items;
  - `error` on HTTP failure (message propagated) and on non-array bodies (`null`, object, string).
  Must fail.
- [x] T016 Implement `features/complaints-book/client.ts#fetchComplaintOptions(): Promise<SectionState<Option[]>>` (research R3; never throws). Depends on T014 and T015.
- [x] T017 [P] Test `features/complaints-book/__tests__/schemas.test.ts` (`complaintsBookFormSchema`, defaults = `COMPLAINTS_BOOK_FORM_DEFAULTS`):
  - all empty → the 13 required messages per field (no-dot for `documentNumber` and `email`), none for `businessNumber`/`businessName`;
  - whitespace-only counts as empty; parsed values are trimmed;
  - `documentNumber` "abc" → "(*) Solo números", "1e5" valid; `phone` "98-76" → "(*) Solo números"; `businessNumber` "20a" → "(*) Solo números", `""` valid; `email` "foo@" → "(*) No es un correo válido", mixed case kept as typed;
  - `complaintOption` `null`/0/-1/1.5 invalid, 2 valid; `documentType` outside `1,3,4,5` invalid;
  - limits: 151 chars in each short text, 21 in `documentNumber`/`phone`, 12 in `businessNumber`, 2001 in `detail` → invalid; at the limit → valid;
  - a complete valid form passes.
  Must fail.
- [x] T018 Implement `features/complaints-book/schemas.ts` (schema, `ComplaintsBookFormInput`/`Values`, defaults) with `@shared/lib/form-rules` and the constants (research R5). Depends on T014 and T017.
- [x] T019 [P] Create `features/complaints-book/index.ts` as the single entry point (grows with each export).

**Checkpoint**: refactor green; `npx vitest run features/complaints-book` green.

---

## Phase 3: User Story 1 - File a claim or complaint (P1) 🎯 MVP

**Goal**: fill the form and reach `/libro-de-reclamaciones/gracias` with the
mock backend.

**Independent test**: with `COMPLAINTS_BOOK_SUBMIT_MODE` unset, send a valid
form and see "MUCHAS GRACIAS POR ESCRIBIRNOS".

### Tests ⚠️

- [x] T020 [P] [US1] Test `features/complaints-book/__tests__/submit-payload.test.ts`: `buildComplaintPayload(values)` returns exactly the 15 keys of contracts API §2 — `complaint_book_option` number, `document_type` string (`1` → `"1"`), `phone`/`business_number` strings (`""` when empty), `business_name` `""` when empty, `last_name` from `lastName`, email as typed, `recaptcha` as-is — and nothing else. Must fail.
- [x] T021 [P] [US1] Test `features/complaints-book/__tests__/mock-backend.test.ts`: `rechazo@pasalaposta.test` → 400 with `{ email: ["Introduzca una dirección de correo electrónico válida."] }`; `error@pasalaposta.test` → 500; anything else → 201 `{}`. Must fail.
- [x] T022 [P] [US1] Test `features/complaints-book/__tests__/actions.test.ts` (mocks: `server-only`, `@core/http-client`, `next/cache`; `vi.stubEnv`):
  - mode unset and `"mock"`: never calls `httpClient.post`, returns `{ ok: true }`;
  - `"live"`: `post("/complaint-book/", payload, { cache: "no-store" })` with `buildComplaintPayload`'s output; ok → `{ ok: true }`;
  - invalid input → `{ ok: false, kind: "unknown" }` with neither mock nor live called.
  Must fail.
- [x] T023 [P] [US1] Test `features/complaints-book/__tests__/complaints-book-form.test.tsx` (mocks: `next/navigation`, `../actions`, `sonner`, `@shared/components/recaptcha` with a "resolver" button calling `onChange("tok")` and a spied `reset`; `options=[Reclamo 1, Queja 2]`):
  - labels in order "Código de usuario", "Tipo de reclamo", "Nombres", "Apellidos", "Tipo de documento", "Nro. de documento", "Teléfono", "Correo electrónico", "RUC", "Razón social", "Departamento", "Provincia", "Distrito", "Comentario"; no visible placeholder; the two note lines; button "Enviar solicitud";
  - "Tipo de reclamo" offers "Reclamo", "Queja" (from props); "Tipo de documento" offers "DNI", "Pasaporte", "Carnet de extranjería", "Otros";
  - `maxLength` 150/20/20/11/2000 on the matching inputs; "Comentario" has `rows=5`; email not lowercased while typing;
  - all valid + reCAPTCHA solved, double click → `submitComplaint` called **once** with the values; while pending the button is disabled and reads "Procesando..." with the spinner, the form has `aria-busy="true"`; no overlay;
  - `{ ok: true }` → `router.push("/libro-de-reclamaciones/gracias")`.
  Must fail.
- [x] T024 [P] [US1] Test `features/complaints-book/__tests__/complaints-book-section.test.tsx` (real form, same mocks): `success` renders `h1#complaints-book-title` "Libro de reclamaciones Virtual", a `region` named by it, both intro paragraphs verbatim (mailbox as text, no link) and the form with the options. Must fail.
- [x] T025 [P] [US1] Test `features/complaints-book/__tests__/complaints-book-thanks.test.tsx`: `h1` "MUCHAS GRACIAS POR ESCRIBIRNOS", the description verbatim, `img` with `alt=""` and `src` containing `email-book.svg`, link "Regresar a inicio" to `/`, the `StandaloneHeader` ("Ir al inicio", "Visítanos") and the `socials` slot. Also `app/(standalone)/libro-de-reclamaciones/gracias/__tests__/page.test.tsx`: the page renders that copy, "Regresar a inicio" and `SocialNetworks` in the slot (mock `@features/layout`). Must fail.
- [x] T026 [P] [US1] Create `e2e/libro-de-reclamaciones.spec.ts` with the reCAPTCHA stub (`page.route("**/recaptcha/api.js*")`, as `e2e/contacto.spec.ts`), the `afterEach` that fails if the browser requested `api.pasalaposta.com` or `/complaint-book/`, and the happy path (fill, pick "Reclamo" and "DNI", solve, send → `/libro-de-reclamaciones/gracias` with the title). Must fail (route missing on the current 3100 build).

### Implementation

- [x] T027 [P] [US1] Implement `features/complaints-book/lib/submit-payload.ts` (`ComplaintPayload`, `buildComplaintPayload`). Depends on T018 and T020.
- [x] T028 [P] [US1] Implement `features/complaints-book/lib/mock-backend.ts` (`MockResponse`, `mockSubmitComplaint`). Depends on T014 and T021.
- [x] T029 [US1] Implement `features/complaints-book/actions.ts` (`"use server"`): `submitComplaint` (validate, payload, live only if `process.env.COMPLAINTS_BOOK_SUBMIT_MODE === "live"`, else mock; 2xx → `{ ok: true }`, anything else → `unknown` for now). Read `02-guides/server-actions.md` first. Depends on T018, T022, T027 and T028.
- [x] T030 [US1] Implement `features/complaints-book/components/complaints-book-layout.ts` (wrapper, header, content, divided/three/single row, note, actions classes from research R13) and `components/complaints-book-form.tsx` (`"use client"`; RHF + `zodResolver`, `mode: "onTouched"`, `reValidateMode: "onChange"`, `shouldFocusError: false`; ids `complaints-book-*`; `OutlinedInput`/`OutlinedSelect`/`OutlinedTextarea rows={DETAIL_ROWS}`; `DOCUMENT_TYPE_OPTIONS` from `@shared/lib/document-types`; `autoComplete` per research R5; phone/RUC `inputMode="numeric"`; `Recaptcha` + `RecaptchaError`; note; submit button with gray spinner + "Procesando..." while pending, `useTransition` + `submitting` ref, `aria-busy`, `aria-live` status; `{ ok: true }` → `router.push(COMPLAINTS_BOOK_THANKS_PATH)`). Depends on T006, T008, T012, T023 and T029.
- [x] T031 [US1] Implement `features/complaints-book/components/complaints-book-section.tsx` (Server Component: `section[aria-labelledby]`, `aside` with `h1` + two `p`, content column with the form for `success`); export it. Depends on T024 and T030.
- [x] T032 [US1] Implement `features/complaints-book/components/complaints-book-thanks.tsx` (Server Component, research R10: lime band, `StandaloneHeader socials`, card, `next/image` illustration, `h1`, `p`, link); export it. Depends on T003, T010 and T025.
- [x] T033 [US1] Create `app/(public)/libro-de-reclamaciones/page.tsx` (`ComplaintsBookPage`, async Server Component, no `loading.tsx`): `PageContainer` > `ComplaintsBookSection state={await fetchComplaintOptions()}` + `BannerCta variant="community"` (FR-016). Depends on T016 and T031.
- [x] T034 [US1] Create `app/(standalone)/libro-de-reclamaciones/gracias/page.tsx` (`ComplaintsBookThanksPage`): `<main>` with `ComplaintsBookThanks socials={<SocialNetworks />}` (from `@features/layout`); no guard. Depends on T025 and T032.
- [x] T035 [US1] `npx next build` (`○ /libro-de-reclamaciones` with Revalidate 1h, `○ /libro-de-reclamaciones/gracias`), `npx next start -p 3100`, T026 green. Depends on T033 and T034.

**Checkpoint**: with the mock mode, a valid submission reaches the thank-you page.

---

## Phase 4: User Story 2 - Validation and submission errors (P2)

**Goal**: production's exact messages, focus on the first invalid field,
alerts on rejections.

**Independent test**: empty submit (13 messages, focus on "Código de
usuario") and `rechazo@…`/`error@…`.

- [x] T036 [P] [US2] Extend `features/complaints-book/__tests__/actions.test.ts`: mock `rechazo@…` → `{ ok: false, kind: "validation", message: "Introduzca una dirección de correo electrónico válida." }`; mock `error@…` → `unknown`; live 400 `{ code: ["x"] }` → `validation` "x"; live 400 `{ detail: "y" }` → `validation` "y"; live 400 unreadable (`[]`, `null`) → `unknown`; live 401, 403, 500 and `reason: "network"` → `unknown`. Must fail where not yet mapped.
- [x] T037 [US2] Complete the response mapping in `features/complaints-book/actions.ts` with `firstErrorMessage` from `@shared/lib/submit-errors` (research R8). Depends on T029 and T036.
- [x] T038 [P] [US2] Extend `features/complaints-book/__tests__/complaints-book-form.test.tsx`:
  - empty "Enviar solicitud" → `submitComplaint` not called; error texts in DOM order exactly as contracts API §4 (13 items); focus on "Código de usuario";
  - document "abc", phone "98-76", RUC "20a" → "(*) Solo números"; email "foo@" → "(*) No es un correo válido"; RUC and Razón social empty → no error;
  - a touched then emptied field shows its error without submitting (`onTouched`);
  - reCAPTCHA solved then expired (`onChange(null)`) → on submit "(*) Campo requerido." under the reCAPTCHA and no call; when it is the only missing value, its box is scrolled into view;
  - `validation` → `toast.error(message)`; `unknown` → `toast.error("Error al procesar datos")`; both: `reset()` called, reCAPTCHA required again, other values kept, button back to "Enviar solicitud" and enabled.
  Must fail where not yet implemented.
- [x] T039 [US2] Complete `complaints-book-form.tsx`: `useEffect` on `submitCount` → `focusFirstInvalid(formRef.current)` or scroll the reCAPTCHA box (`006` idiom); failure handling with `toast.error`, `recaptchaRef.current?.reset()`, `setValue("recaptcha", "")`, `submitting.current = false`. Depends on T037 and T038.

---

## Phase 5: User Story 3 - Complaint types unavailable (P2)

**Goal**: FR-014, SC-007.

**Independent test**: unit tests with the options service failing/empty
(research R4).

- [x] T040 [P] [US3] Tests:
  - `features/complaints-book/__tests__/actions.test.ts`: `retryComplaintOptions` calls `updateTag("complaints-book-options")` once;
  - `features/complaints-book/__tests__/complaints-book-error.test.tsx` (mocks `next/navigation`, `../actions`): `alert` "No pudimos cargar el formulario del libro de reclamaciones en este momento." and a "Reintentar" button that runs `retryComplaintOptions` then `router.refresh()`, with no browser `fetch`;
  - extend `complaints-book-section.test.tsx`: with `error`, `empty` (and `loading`) the `h1` and both intro paragraphs (with `info@pasalaposta.com`) remain, the error and button show, and there is no form, no "Enviar solicitud".
  Must fail.
- [x] T041 [US3] Implement `retryComplaintOptions` in `actions.ts` (read `03-api-reference/04-functions/updateTag.md`), `components/complaints-book-error.tsx` (`RetryButton onRetry={retryComplaintOptions}`, `flex flex-col items-start gap-4`) and the non-success branch of `complaints-book-section.tsx`. Depends on T031 and T040.
- [x] T042 [US3] Page test `app/(public)/libro-de-reclamaciones/__tests__/page.test.tsx` (mocks `server-only`, `next/navigation`, `@core/http-client`; `render(await ComplaintsBookPage())`): with the options fixture → form with "Reclamo"/"Queja" and the community banner after the section; with `httpClient` failing → `h1`, alert, "Reintentar" and the banner; filesystem assertion that `app/(public)/libro-de-reclamaciones/loading.tsx` does not exist. Must fail first on the error case, then pass after T041. Depends on T033.

---

## Phase 6: User Story 4 - SEO (P3)

**Goal**: FR-017 (contracts pages §4–§5).

- [x] T043 [P] [US4] Test `features/complaints-book/__tests__/json-ld.test.ts`: `buildComplaintsBookJsonLd()` equals contracts pages §4 (with `SITE_URL`); `serializeJsonLd` of it contains no `</`. Must fail.
- [x] T044 [P] [US4] Metadata tests: `app/(public)/libro-de-reclamaciones/__tests__/metadata.test.ts` (title, description, `alternates.canonical`, `openGraph` `title`/`description`/`url`/`siteName`/`locale: "es_PE"`/`type: "website"`) and `app/(standalone)/libro-de-reclamaciones/gracias/__tests__/metadata.test.ts` (title, `robots: { index: false, follow: false }`). Must fail.
- [x] T045 [US4] Extend `app/(public)/libro-de-reclamaciones/__tests__/page.test.tsx`: exactly one `script[type="application/ld+json"]` with `@type` `ContactPage` and the real URL, in success and error states. Depends on T042 (same file, serial). Must fail.
- [x] T046 [P] [US4] Extend `app/__tests__/sitemap.test.ts`: includes `${SITE_URL}/libro-de-reclamaciones` (`yearly`, `0.3`) and not `/libro-de-reclamaciones/gracias`. Must fail.
- [x] T047 [US4] Implement `features/complaints-book/json-ld.ts` and export it; add `export const metadata` + the JSON-LD `script` (outside the state branch) to `app/(public)/libro-de-reclamaciones/page.tsx`, `metadata` to the thanks page, and the sitemap entry. Read `generate-metadata.md`, `sitemap.md` and `02-guides/json-ld.md`. Depends on T043–T046.

---

## Phase 7: Polish & cross-cutting

- [x] T048 Complete `e2e/libro-de-reclamaciones.spec.ts` (quickstart §4; wait for `load`, not `networkidle`):
  - valid submission reaching the thank-you page (the pending "Procesando..." state is asserted in the unit test T023: the mock answers too fast to observe it reliably);
  - empty submission with a never-solving reCAPTCHA stub → 13 exact messages, focus on "Código de usuario";
  - formats (document, phone, RUC, email);
  - `rechazo@pasalaposta.test` → toast with the mock message, values kept, button "Enviar solicitud";
  - `error@pasalaposta.test` → toast "Error al procesar datos";
  - `/libro-de-reclamaciones/gracias` directly: no site `header`/`footer`/widget;
  - from `/`, the footer link "Libro de reclamaciones" leads here (FR-001); community banner visible (FR-016);
  - at 375px, `scrollWidth ≤ innerWidth`;
  - the `afterEach` safety guard of T026.
- [x] T049 Visual parity (T-parity) with `…/scratchpad/reclamaciones/lr-parity.mjs` (adapted from `…/scratchpad/contacto/ct-parity.mjs`) against `https://www.pasalaposta.com/libro-de-reclamaciones` and `/gracias` at **1440, 1024, 768 and 375px**, **never submitting**: on both sides `page.route("**/complaint-book/**", …)` aborts non-GET before any interaction and the request log ends with 0 POSTs. States: initial, focus + floating label, typing, empty submit → 13 errors, pattern errors, both selects open, option selected, reCAPTCHA error, pending button (local only), thank-you page. Blocks: section/wrapper paddings and gap (incl. 1400px gap 138), header column (h1, intro, justify), content width (59%/49%), each row (2-col grid, 3-col 30.5%), outlines/labels/errors/icons, textarea 174px, reCAPTCHA 78/98px, note, button (136×45 / full width < 768), banner, section height (1015/1015/1632/1795), thank-you band/header/card/illustration/title/text/link. Adjust to ≤4px (SC-005) with arbitrary variants; side-by-side screenshots inspected. Record the results below.
- [x] T050 Regression of the shared refactor (SC-008, FR-019): `npx vitest run features/contact features/want-to-sell shared`; `e2e/contacto.spec.ts` and `e2e/quiero-vender.spec.ts` with `--workers=1` on the 3100 build; re-measure the T004 boxes of `/contacto`, `/contacto/gracias`, `/quiero-vender/paso/3` and `/quiero-vender/gracias/1` at 1440 and 375 (≤1px vs baseline).
- [x] T051 Regression of the rest of the site: full `npx vitest run` and all E2E specs together against 3100 (report known pre-existing failures separately: `home-account-activation` ×2, parallel `goto('/')` timeouts of `contacto` "Corporativo"/`layout-navigation`, flaky `004`); confirm with `git status` that nothing outside the plan's file list changed.
- [x] T052 Gates: `npm run lint -- --max-warnings=0`, `npx tsc --noEmit -p .`, `npx vitest run --coverage` (≥80% statements/branches/functions/lines in `features/complaints-book/**`, and still ≥80% in `shared/**`, `features/contact/**`, `features/want-to-sell/**`; flag coverage-only tests), `npx next build`, and quickstart §3 with `curl`. Confirm `proxy.ts` did not change.
- [x] T053 Lighthouse mobile and desktop on the 3100 build and on production (quickstart §6): CLS ≤ 0.1; no own accessibility failures (form labels, `heading-order`, `button-name`); SEO without missing metadata. Record results below.
- [x] T054 Data-safety verification: `POST https://api.pasalaposta.com/api/complaint-book/` never called — unit tests with `httpClient.post` mocked and the mode unset except the stubbed `live` cases; E2E with the mode unset and the T026 guard; parity request logs with 0 POSTs. Write the PR note (quickstart "Notes for the PR"): production needs `COMPLAINTS_BOOK_SUBMIT_MODE=live`, preview/staging unset; open backend questions.
- [x] T055 Stop the 3100 server (only that PID), restore `test-results/` if changed, remove nothing from the scratchpad needed for the record.

---

## Dependencies & Execution Order

- **Setup (T001–T004)** → **Foundational (T005–T019)** → stories.
  - The refactor block (T005–T012) closes with the T013 checkpoint before
    any complaints-book component uses `shared/`.
- **US1 (T020–T035)**: MVP. Depends on Foundational.
- **US2 (T036–T039)**: extends `actions.ts` and the form of US1.
- **US3 (T040–T042)**: extends the section and actions of US1; can run in
  parallel with US2 (different files, except `actions.test.ts`: T036 and
  T040 edit it serially).
- **US4 (T043–T047)**: depends on the pages (T033, T034); T045 after T042
  (same file).
- **Polish (T048–T055)**: at the end; T048–T053 need the 3100 build.

### Within each story

Tests (fail) → lib/client/action → component → exports → page → build.

## Parallel Example

```text
# Foundational:
T005 textarea test | T007 recaptcha-error test | T009 header test | T011 doc types test | T014 constants/types | T015 client test | T017 schema test | T019 index

# US1 tests together:
T020 | T021 | T022 | T023 | T024 | T025 | T026

# After US1:
US2 (T036 → T037, T038 → T039) | US3 (T040 → T041 → T042) | US4 (T043, T044, T046 → T047; T045 after T042)
```

## Implementation Strategy

1. Refactor to `shared/` with "Contacto" and "Quiero vender" green (T004 → T013).
2. MVP: base + US1 (mock submission to the thank-you page).
3. US2 (errors) and US3 (options unavailable) in parallel.
4. US4 (SEO).
5. Polish: E2E, parity (longest task), regressions, gates, Lighthouse, data
   safety.

## Notes

- Commit per task or logical group with conventional commits, only when the
  user asks.
- No task writes to the API; the parity aborts every non-GET.
- Follow-ups out of scope: regulatory fields production lacks (business/
  legal), backend confirmation of payload types/lengths and reCAPTCHA
  verification, constitution Log #7 PATCH amendment (open since `006`).

---

## Analyze log (2026-09-24)

`/speckit-analyze` was run over spec, plan and tasks (with research,
data-model, contracts, quickstart and the constitution). The user delegated
every decision, so all remediations were applied. Re-analysis: 0 CRITICAL,
0 HIGH; 19/19 FR and 8/8 SC with at least one task (SC-001 is an outcome
metric, validated by the E2E, not by a task of its own); 55 tasks, none
without a requirement or story; zero unresolved markers.

| ID | Severity | Finding | Remediation applied |
|---|---|---|---|
| T1 | HIGH | The thank-you page test (ex-T048, Polish) was written after the page (T034): Strict TDD violation (Principle VII) | Folded into T025 (US1 tests); T034 now depends on T025; Polish renumbered T048–T055 |
| U1 | MEDIUM | The E2E asserted "Procesando..." on the disabled button, but the mock answers instantly (flaky, not observable) | T048/quickstart §4: pending state asserted only in the unit test T023 (controlled pending promise) |
| I1 | MEDIUM | FR-010 said "in the shape the backend receives from Angular", while research R7 sends phone/RUC as strings | spec FR-010: "under the same keys Angular sends"; types documented in contracts API §2 and the risk in plan |
| I2 | LOW | quickstart §4 said "13 required fields"; there are 12 fields + the reCAPTCHA (13 messages) | quickstart corrected |
| K1 | LOW | T002 asks for a PATCH bump when adding the env row; `006` added its row without one | Kept: the constitution's amendment procedure applies to any change; noted as the stricter reading |
| K2 | LOW | Principle I (shadcn/Radix): `OutlinedSelect`/`RetryButton` use base-ui primitives (deviation registered in `007`/`008`); reCAPTCHA wrapper vs Log #7 | No change: no new primitives; plan Complexity Tracking keeps the open `006` follow-up |
| K3 | LOW | Principle IX targets `app/(public)/**`; the thank-you page lives in `(standalone)` | Same as `005`/`006`: title + `noindex`, no canonical (not meant to be indexed) |
| A1 | LOW | Story 3 scenario 3 (retry shows the form) is not E2E-verifiable: the fetch runs on the Next server and the route is prerendered | Accepted (as `003`/`010`): T040 (`updateTag`), T040 error component (action + `refresh`, no browser fetch) and T042 cover it |
| A2 | LOW | Backend field types, lengths and 400 shape are assumptions (no `OPTIONS` actions; real POST forbidden) | Accepted: plan Risks + PR note ask backend to confirm; a rejection shows the backend message |

Requirement coverage: FR-001 T048 · FR-002 T024/T031 · FR-003
T023/T030 · FR-004 T015/T016/T042 · FR-005 T011/T012/T023 · FR-006
T017/T018/T038 · FR-007 T017/T023 · FR-008 T030/T048 · FR-009 T038/T039/T048 ·
FR-010 T020/T022/T027/T029 · FR-011 T023/T030 · FR-012 T023/T026 · FR-013
T036–T039/T048 · FR-014 T040–T042 · FR-015 T025/T032/T034/T048 · FR-016
T033/T042/T048 · FR-017 T043–T047/T052 · FR-018 T049 · FR-019
T004–T013/T050. SC-001 T048 · SC-002 T038/T048 · SC-003 T054 · SC-004 T023 ·
SC-005 T049 · SC-006 T038/T048 · SC-007 T040–T042 · SC-008 T013/T050.

---

## Parity results (T049, 2026-09-24)

Harness: `…/scratchpad/reclamaciones/lr-parity.mjs` + `lr-diff.mjs` (run `r2`),
prod `https://www.pasalaposta.com` vs the 3100 build, 1440/1024/768/375,
states initial, focus, typing, pattern errors, empty submit (13 errors incl.
reCAPTCHA), both selects open, option selected, pending (local only), thank-you.
Request log: **0 POSTs to `/complaint-book/` or `api.pasalaposta.com`** on
both sides (only GA/doubleclick beacons were aborted).

| Block | 1440 | 1024 | 768 | 375 |
|---|---|---|---|---|
| Section height (prod = local) | 1014.9 | 1014.9 | 1632.1 | 1795.3 |
| Section height with errors | 1034.9 | 1034.9 | 1652.1 | 1815.3 |
| Wrapper gap | 138 | 40 | — | — |
| Content width | 546.8 | 575.8 | 720 | 343 |
| Textarea row / reCAPTCHA row (error) | 178 / 78 (98) | 178 / 78 (98) | 174 / 78 (98) | 174 / 78 (98) |
| Button idle (prod = local) | 135.8×45 | 135.8×45 | 135.8×45 | 343×45 |
| Thank-you card / img / h1 / link y | 217 / 277.3 / 405.7 / 586.7 | 260 / 304.9 / 397.1 / 523.1 | same as 1024 | 232 / 277.4 / 369.6 / 550.6 |

- 2316 boxes compared; every box of header column, rows, outlines, labels,
  errors, reCAPTCHA error, note, button, banner and select panel/options is
  within ≤1px. The 208 flagged boxes are harness artifacts, checked on the
  side-by-side screenshots: production's CDK scroll-block shifts the whole
  document by 161px while the "Tipo de documento" panel is open at 768/375
  (panel-to-trigger offset identical, 8px); empty/1px select-value text
  nodes; Material's suffix icon not reachable by selector (icons coincide
  visually); the textarea content box in error state is 32px narrower
  locally (the shared `aria-invalid:pr-12`), invisible because the field is
  only invalid when empty.
- Fix applied: the thank-you card is now vertically centered like
  production (`items-center`), closing the 58px (1440) / 137px (1024, 768) /
  109px (375) gap noted in US1.
- Pending (local only; production is never submitted): disabled gray
  button "Procesando..." with the 40px spinner, 45px tall, 175.5px wide
  (≥768) / 343px (375).
- Whole-page screenshot diffs: <1% of pixels on the form states (text
  antialiasing and the site header), ≤0.12% on the thank-you page.

## Regression results (T050, 2026-09-24)

- `npx vitest run features/contact features/want-to-sell shared`: 39 files,
  225 tests green (same as the T013 checkpoint).
- `e2e/contacto.spec.ts` + `e2e/quiero-vender.spec.ts`, `--workers=1`, 3100
  build: 13/13 passed.
- T004 boxes re-measured (`boxes-T050.json` vs `boxes-baseline.json`, 218
  boxes at 1440/375): every error-state box and every thank-you box within
  ≤1px. The 27 flagged are baseline timing artifacts, not layout changes:
  `/contacto` initial was measured in T004 before the reCAPTCHA stub drew its
  78px box (form 478 → 556 = +78; the errors state, where the stub is always
  drawn, is identical: 576 = 556 + the 20px error line; the 1440 column is
  vertically centered, hence −39 on the fields above); `/quiero-vender/paso/3`
  header boxes at negative y differ by the scroll offset at capture, and
  base-ui's hidden-input ids (`_r_0_`/`_r_3_`) are React `useId` values.

## Site regression (T051, 2026-09-24)

- Full `npx vitest run`: 134 files, 697 tests green.
- All E2E specs together against 3100: 60 passed, 4 failed — all known and
  pre-existing: `home-account-activation` ×2 (fails even alone), and the
  parallel `goto('/')` timeouts of `contacto` "Corporativo" and
  `layout-navigation` mobile. `libro-de-reclamaciones` 8/8 (also 8/8 alone
  with `--workers=1`).
- `git status`: only the plan's files changed for 011 (plus the earlier
  features' uncommitted work already present); `test-results/` restored.

## Gates (T052, 2026-09-24)

- `npm run lint -- --max-warnings=0`: clean. `npx tsc --noEmit -p .`: clean.
- `npx vitest run --coverage`: 697 tests; `features/complaints-book/**`
  99.2% statements / 98.6% branches / 100% functions / 100% lines; `shared/**`
  99.1/95.9/100/100; `features/contact/**` 99.2/94.5/100/100;
  `features/want-to-sell/**` 98.1/93.8/98.9/100 (all files 96.66/89.62/97.89/97.98).
  No coverage-only tests were added: every new test asserts a spec behavior.
- `npx next build`: `○ /libro-de-reclamaciones` (Revalidate 1h) and
  `○ /libro-de-reclamaciones/gracias`.
- Quickstart §3 (`curl`): title, canonical, `og:url` and JSON-LD `url` =
  `https://www.pasalaposta.com/libro-de-reclamaciones`, `ContactPage`; the
  form copy and both options ("Reclamo", "Queja") are in the served HTML; 0
  `api.pasalaposta.com` references; thanks page `noindex` with its copy and
  no `<header>`/`<footer>`; sitemap lists only `/libro-de-reclamaciones`.
- `proxy.ts`: unchanged.

## Lighthouse (T053, 2026-09-24)

| Run | Perf | A11y | Best pr. | SEO | CLS | LCP (ms) | TBT (ms) |
|---|---|---|---|---|---|---|---|
| 3100 desktop | 99 | 95 | 96 | 92 | 0.001 | 837 | 0 |
| prod desktop | 75 | 91 | 77 | 69 | 0.001 | 2869 | 52 |
| 3100 mobile | 95 | 95 | 96 | 92 | 0.000 | 2789 | 98 |
| prod mobile | 50 | 87 | 77 | 67 | 0.000 | 7910 | 410 |

- CLS ≤ 0.1 on both sides. Form labels (`label`) and `button-name` pass.
- Remaining local failures are not the page's own and match production:
  `heading-order` is the shared community `BannerCta` `h3` (production has
  the same `h3.cta__body__title`); `color-contrast` is the note under the
  reCAPTCHA, kept in production's `rgb(136,144,168)` at 12px for parity
  (production fails on the same `div.complaints__note`); SEO `link-text` is
  the banner's "Click aquí" (shared, same in production).
- Production additionally fails `canonical` (points to the home),
  `robots-txt`, `crawlable-anchors`, `link-name`, `landmark-one-main`; all
  fixed locally.

## Data safety (T054, 2026-09-24)

`POST https://api.pasalaposta.com/api/complaint-book/` was never called:

- Unit: the only files reaching `@core/http-client` (`actions.test.ts`,
  `client.test.ts`, the page test) mock it; `COMPLAINTS_BOOK_SUBMIT_MODE` is
  only set through `vi.stubEnv` (unset/`mock`, and `live` against the mocked
  `post`), and `unstubAllEnvs` runs after each test.
- E2E: the 3100 build runs with `COMPLAINTS_BOOK_SUBMIT_MODE=` (empty →
  mock); the `afterEach` guard (no browser request to `api.pasalaposta.com`
  or `/complaint-book/`) passed in all 8 tests.
- Parity: every non-GET aborted before any interaction on both sides; the
  request log recorded 0 POSTs to `/complaint-book/` or
  `api.pasalaposta.com` (only GA/doubleclick beacons were aborted). The
  production form was only ever submitted empty (invalid; Angular returns
  before posting).

### PR note

- **Production needs `COMPLAINTS_BOOK_SUBMIT_MODE=live`.** Unset (or any
  other value) → mock backend: **no complaint reaches the business**. Preview
  and staging must keep it unset. This is a legal channel: add it to the
  production deploy checklist.
- Shared refactor touching "Contacto" and "Quiero vender" (`OutlinedTextarea`
  `rows`, `RecaptchaError`, `StandaloneHeader`, `DOCUMENT_TYPE_OPTIONS`):
  measured unchanged (T050).
- Open with backend: confirm field types/lengths of `POST /complaint-book/`
  (phone/RUC sent as strings), the 400 shape and the reCAPTCHA verification;
  regulatory fields production lacks (business/legal follow-up).
