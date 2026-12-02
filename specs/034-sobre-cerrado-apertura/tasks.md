---

description: "Task list for 034-sobre-cerrado-apertura"
---

# Tasks: Sealed-envelope opening page (`/sobre-cerrado`)

**Input**: Design documents in `specs/034-sobre-cerrado-apertura/`

**Prerequisites**: plan.md (slices S1–S6), spec.md (US1–US4, FR-001–FR-016, DV1–DV6, SC-001–SC-005),
research.md (R1–R12), data-model.md (§1–§7), contracts/server.md, contracts/ui.md (§1 routes, §3 copy,
§4 B1–B9, §5 classes), quickstart.md, source map `specs/_source-maps/sealed-envelope-opening.md`
("map §n", "SE1–SE10", "SQ1–SQ4"), constitution 2.1.0.

**Angular source** (read-only): `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend`
(`feature/live` `9cffef03`). `ce/` = `src/app/main/modules/closed-envelope/`.

**Tests**: MANDATORY (constitution VII, Strict TDD). Every **RED** task writes tests that run and fail for
the right reason before its **GREEN** task writes the minimum code. Coverage ≥ 80 % of
`features/sealed-envelope/**` and `app/(standalone)/sobre-cerrado/**`. Nothing mocks `fetch`,
`core/http-client` or the data layer: the Server Action test runs against `startLocalApi`
(`core/__tests__/local-api.ts`; set `process.env.NEXT_PUBLIC_API_URL = api.baseUrl` in `beforeEach`,
restore in `afterEach`, as `core/auth/__tests__/api.test.ts`) with `vi.mock("server-only", () => ({}))`.
Component tests may replace only `../actions` (or `../hooks/use-open-envelopes` in container tests),
`next/navigation`, and `@shared/components/recaptcha` (a stub that exposes a "solve" button and a `reset`
handle). Route tests mock `next/navigation` `redirect` to throw a tagged error.

**Product-owner rule**: behaviour is exactly Angular's except DV1–DV6. Copy is verbatim
(contracts/ui.md §3). If a task needs a behavioural decision not in spec/contracts, stop and ask.

**Parallel-work rules** (another implementer works on 033 at the same time on `main`; 035 is also being
implemented):
- Work on `main`; no branches, no worktrees. Commit only the files listed in this file
  (`git add <paths>`, never `git add -A`/`.`), one commit per slice with the exact message; no AI
  attribution; do not push.
- **Files 034 owns** (no other spec touches them): `features/sealed-envelope/**`,
  `app/(standalone)/sobre-cerrado/**`, `e2e/sobre-cerrado.spec.ts`, `e2e/sobre-cerrado-live.spec.ts`.
- **Shared file**: `vitest.config.ts` — 034 adds lines (T002); 033's plan keeps its code under `core/**`
  (already covered) so it must not need this file. If a conflict appears, re-apply only the 034 lines.
- **Never touch**: `next.config.ts`, `app/__tests__/next-config.test.ts` (035); `app/layout.tsx`,
  `app/providers.tsx`, `.env.example`, `core/analytics/**`, `app/(standalone)/registrarse/**`,
  `.specify/memory/constitution.md` (033); `app/sitemap.ts`; any `@features/auctions` or
  `@features/layout` file (import only through their `index.ts`).
- Read `AGENTS.md` and `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md`,
  `.../04-functions/redirect.md`, `.../01-directives/use-server.md` before writing routes/actions. Use
  `codegraph_explore` before reading code; `rg`/`fd`/`bat`/`eza` only. `@` aliases across top-level
  folders. Zero ESLint warnings.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: different files, no dependency on an unfinished task.
- **[US#]**: user story from spec.md. **OWNER**: done by the product owner.

---

## Phase 1: Setup (Slice S1 — part 1)

- [x] T001 Create the folders `features/sealed-envelope/{components,hooks,lib,__tests__}` and
  `app/(standalone)/sobre-cerrado/__tests__` (no files yet besides tests that follow).
- [x] T002 Edit `vitest.config.ts` (034-owned lines only, marked with a `// 034 T002:` comment):
  coverage `include` += `"features/sealed-envelope/**/*.{ts,tsx}"`,
  `"app/\\(standalone\\)/sobre-cerrado/**/*.{ts,tsx}"`; coverage `exclude` +=
  `"features/sealed-envelope/index.ts"`, `"features/sealed-envelope/**/__tests__/**"`; tz projects `include`
  += `"features/sealed-envelope/__tests__/format.test.ts"`; unit project `exclude` +=
  `"**/sealed-envelope/__tests__/format.test.ts"` (so it runs only in the tz projects, like `lima-time.test.ts`).

---

## Phase 2: Foundational (Slice S1 — part 2: rules, mapping, formatting, action)

**Purpose**: everything the stories need that has no UI.

- [x] T003 [P] RED `features/sealed-envelope/__tests__/schemas.test.ts`: `openFormSchema` — `email`
  "required; `EMAIL_PATTERN`; sent as typed" (no trim: `" a@b.pe"` fails the pattern, `"A@B.PE"` passes
  unchanged); `pin` "required; any characters" (`"x"`, `"  1 "` pass and stay unchanged; `""` fails);
  `recaptcha` "required (token)" (`""` fails with `ERROR_REQUIRED`); `OPEN_FORM_DEFAULTS` all `""`.
- [x] T004 [P] RED `features/sealed-envelope/__tests__/mappers.test.ts`: `mapOpenedLot(body: unknown)` per
  data-model §4–§5 — full answer; numeric strings for `base_price`/`amount`; numeric `user_code` → string;
  missing `media`/`images`/`envelopes` → `[]`; non-string/empty `image` dropped; non-object envelopes
  dropped; missing fields → `""`/`null`; non-object body (`null`, array, string) → `null`.
- [x] T005 [P] RED `features/sealed-envelope/__tests__/format.test.ts` (runs in tz-lima/tokyo/new-york):
  `formatMoney("USD", 1234567.8915)` → `"USD 1,234,567.892"`; `formatMoney("PEN", 3200)` → `"PEN 3,200"`;
  `formatMoney(null|"", 5)` → `"5"`; `formatMoney("USD", null|NaN)` → `"USD"`; never contains `undefined`/`NaN`.
  `formatOfferDate`/`formatOfferTime`: naive `"2024-11-03 15:04:05"` and `"2024-11-03T15:04:05.123456"` →
  `"03/11/2024"` / `"15:04:05 p. m."`; ISO `"2024-11-03T20:04:05Z"` and `"2024-11-03T15:04:05-05:00"` → same;
  `"2024-11-03 09:00:00"` → `"09:00:00 a. m."`; `null`/garbage → `""`. Same output in all three zones.
- [x] T006 RED `features/sealed-envelope/__tests__/actions.test.ts` against `startLocalApi`, one case per row
  of contracts/server.md §1 and §3: invalid token/input → `unknown`, no request recorded; success → `POST
  /sealed/{encodeURIComponent(token)}/open/` (token with `+`/`=` characters), body exactly `{ email, pin,
  recaptcha }` as typed, no `authorization` header, one request, `{ ok: true, lot }`; 2xx non-object →
  `unknown`; 400 field map → first message; 400 `{detail: "Token inválido"}` → whole text; 400 `{}` →
  `unknown`; 403, 500 → `unknown`; network failure (closed port) → `unknown`. Spy on `console.*`: no call
  contains the PIN, email or token.
- [x] T007 [P] GREEN `features/sealed-envelope/constants.ts`: copy table of contracts/ui.md §3 (re-export
  `ERROR_REQUIRED`, `ERROR_SUBMIT_UNKNOWN` from `@shared/lib/form-rules`), `SEALED_ENVELOPE_METADATA`
  (title "Sobre cerrado | Pasa La Posta", description "Subasta online en Perú de carros, camiones, chatarra,
  maquinaria pesada, etc.", `robots: { index: false, follow: false }`), `SUCCESS_DELAY_MS = 1000`,
  `TOKEN_MAX_LENGTH = 512`, `CAROUSEL = { speed: 800, spaceBetween: 26 }`, `AVATAR_SRC = "/images/avatars/6.png"`.
- [x] T008 [P] GREEN `features/sealed-envelope/types.ts`: `OpenFormValues`, `OpenedLot`, `ReceivedOffer`,
  `OpenResult`, `OpenView` exactly as data-model §2, §4–§7.
- [x] T009 GREEN `features/sealed-envelope/schemas.ts` (`openFormSchema`, `OPEN_FORM_DEFAULTS`) → T003 green.
- [x] T010 GREEN `features/sealed-envelope/mappers.ts` (`mapOpenedLot`) → T004 green.
- [x] T011 GREEN `features/sealed-envelope/lib/format.ts` (`formatMoney`, `formatOfferDate`,
  `formatOfferTime`; es-PE `maximumFractionDigits: 3`; naive values via `parseLimaDateTime` from
  `@features/auctions`, offset/`Z` values via `Date.parse`; Lima parts via `Intl.DateTimeFormat("en-US",
  { timeZone: "America/Lima", hourCycle: "h23", … second })`) → T005 green.
- [x] T012 GREEN `features/sealed-envelope/actions.ts` (`"use server"`, `openSealedEnvelopes(token, input)`
  per contracts/server.md; failures via `firstErrorMessage` from `@shared/lib/submit-errors`; log only the
  status) → T006 green.

**Checkpoint S1**: `npx vitest run features/sealed-envelope` + tz projects green; lint 0 warnings; commit
`feat(sealed-envelope): add the opening action and the result mapping` (T001–T012 files + `vitest.config.ts`).

---

## Phase 3: User Story 3 — No token / broken link (P2, done first: the route gate hosts US1) (Slice S2 — part 1)

**Goal**: `/sobre-cerrado` without token → `/`; `/sobre-cerrado/x?…` → `/sobre-cerrado?…`.
**Independent test**: route tests + quickstart M1–M2.

- [x] T013 [P] [US3] RED `app/(standalone)/sobre-cerrado/__tests__/page.test.tsx`: `searchParams` Promise with
  no `token`, `token: ""`, `token: ["", "x"]` → `redirect("/")`; `token: "ABC"` → renders
  `SealedEnvelopeView` with `token="ABC"` (mock `@features/sealed-envelope` view to a probe); `metadata`
  equals `SEALED_ENVELOPE_METADATA` (robots noindex/nofollow).
- [x] T014 [P] [US3] RED `app/(standalone)/sobre-cerrado/__tests__/rest-page.test.tsx`: `[...rest]` page →
  `redirect("/sobre-cerrado?token=ABC&utm=1")` for `{token:"ABC", utm:"1"}`; repeated keys kept
  (`a=1&a=2`); no query → `redirect("/sobre-cerrado")`.
- [x] T015 [US3] GREEN `app/(standalone)/sobre-cerrado/page.tsx` (Server Component; `await searchParams`;
  first non-array value; `redirect("/")` when empty; renders `<main className="flex-1"><SealedEnvelopeView
  token={token} socials={<SocialNetworks />} /></main>`; `export const metadata = SEALED_ENVELOPE_METADATA`)
  and `features/sealed-envelope/index.ts` exporting `SealedEnvelopeView`, `SEALED_ENVELOPE_METADATA` → T013
  green (the view may be a placeholder until T020).
- [x] T016 [US3] GREEN `app/(standalone)/sobre-cerrado/[...rest]/page.tsx` (rebuild query with
  `URLSearchParams`, `redirect(\`/sobre-cerrado${qs ? \`?${qs}\` : ""}\`)`) → T014 green.

---

## Phase 4: User Story 1 — Open the sealed offers (P1) 🎯 MVP (Slices S2 part 2, S3)

**Goal**: form → request → 1 s → "Ofertas recibidas" with lot, carousel, offers; "Regresar".
**Independent test**: component tests + quickstart M3; result with O1 credentials.

### Form (S2 part 2)

- [x] T017 [P] [US1] RED `features/sealed-envelope/__tests__/use-open-envelopes.test.ts` (fake timers; mock
  `../actions`): initial `form`; `submit(values)` → `sending` and one action call with `(token, values)`;
  second `submit` while sending → no call; success → still `sending` at 999 ms, `result` with `lot` at
  1000 ms; failure (`validation`/`unknown`/thrown) → `form` immediately and `onFailure` callback receives the
  message to toast (`message` or `ERROR_SUBMIT_UNKNOWN`); `back()` → `form` and `formKey` incremented.
- [x] T018 [P] [US1] RED `features/sealed-envelope/__tests__/open-envelopes-form.test.tsx`: copy (title,
  intro, labels "Correo electrónico"/"Pin", button "ABRIR SOBRES"); button disabled while empty, invalid
  email, or reCAPTCHA unsolved; enabled once all valid; invalid email after blur shows `aria-invalid` and no
  message; touched+expired reCAPTCHA shows "(*) Campo requerido."; `sending` → "Procesando...",
  `aria-busy`, overlay (`data-testid="envelope-mask"`) visible, Enter submits nothing; submit passes
  values untrimmed; the imperative `resetRecaptcha()` calls the reCAPTCHA handle's `reset`.
- [x] T019 [US1] GREEN `features/sealed-envelope/hooks/use-open-envelopes.ts` (`"use client"`; ref
  in-flight guard; `setTimeout(SUCCESS_DELAY_MS)` cleared on unmount) → T017 green.
- [x] T020 [US1] GREEN `features/sealed-envelope/components/open-envelopes-form.tsx` (RHF `mode:
  "onTouched"` + `zodResolver(openFormSchema)`; `OutlinedInput` with `invalid` and no `error` for email/pin,
  `autoComplete="off"`, PIN `type="text"`; `Recaptcha` + `RecaptchaError`; overlay + spinner; button
  disabled `!isValid || sending`) → T018 green.

### Result (S3)

- [x] T021 [P] [US1] RED `features/sealed-envelope/__tests__/offer-card.test.tsx`: avatar `alt=""` src
  `/images/avatars/6.png`; full name; `"{code} | {alias}"`; `formatMoney`; `Fecha: 03/11/2024` and time
  line; missing fields render empty (no "undefined"/"NaN").
- [x] T022 [P] [US1] RED `features/sealed-envelope/__tests__/lot-carousel.test.tsx`: 0 images → nothing; 1
  image → one slide, no loop; 3 images → 3 slides, `loop`, buttons named "Imagen anterior"/"Imagen
  siguiente", images `alt=""` (assert Swiper props via the rendered DOM classes `swiper`, `swiper-slide`).
- [x] T023 [P] [US1] RED `features/sealed-envelope/__tests__/offers-result.test.tsx`: "Regresar" is a
  `button` with that accessible name and calls `onBack`; headings "Ofertas recibidas" and "Resultado de
  ofertas recibidas"; lot name rendered (uppercase via class); "Precio base: USD 3,200"; one `listitem` per
  offer; zero offers → "No hay resultados"; zero images → no carousel.
- [x] T024 [P] [US1] GREEN `features/sealed-envelope/components/offer-card.tsx` → T021 green.
- [x] T025 [P] [US1] GREEN `features/sealed-envelope/components/lot-carousel.tsx` (`"use client"`;
  `swiper/react`, `Navigation` + `A11y` at module level; `CAROUSEL`; `loop={images.length > 1}`; external
  buttons via state refs as `features/auctions/components/detail/gallery.tsx`; import Swiper CSS the same
  way that file's consumers do) → T022 green.
- [x] T026 [US1] GREEN `features/sealed-envelope/components/offers-result.tsx` (focus the
  "Ofertas recibidas" heading on mount, B4) → T023 green.
- [x] T027 [US1] RED `features/sealed-envelope/__tests__/sealed-envelope-view.test.tsx` (mock `../actions`,
  fake timers, reCAPTCHA stub): socials slot and `StandaloneHeader` logo link to `/`; no site header/footer;
  full flow form → sending → (1000 ms) → result; "Regresar" → empty form with a new reCAPTCHA instance.
- [x] T028 [US1] GREEN `features/sealed-envelope/components/sealed-envelope-view.tsx` (`"use client"`;
  band + `StandaloneHeader` from `@shared/components/standalone-header`; form keyed by `formKey`; toasts
  via `toast.error` from `sonner`) → T027 green; replace the T015 placeholder.

**Checkpoint S2** (after T020 with T013–T016): commit `feat(sealed-envelope): add the /sobre-cerrado opening
form`. **Checkpoint S3** (after T028): commit `feat(sealed-envelope): show the received offers`.

---

## Phase 5: User Story 2 — Wrong data or a failed request (P1) (Slice S4)

**Goal**: toast with backend message (DV1) or generic; values kept; reCAPTCHA reset (DV2); no double submit.
**Independent test**: view test below + quickstart M4.

- [x] T029 [US2] RED extend `features/sealed-envelope/__tests__/sealed-envelope-view.test.tsx`: action
  resolves `{ok:false, kind:"validation", message:"El pin es incorrecto."}` → `toast.error` called with that
  text (spy on `sonner`), button back to "ABRIR SOBRES", email/PIN inputs keep their values, reCAPTCHA stub
  `reset` called once, button disabled until solved again; `kind:"unknown"` and a rejected promise →
  "Error al procesar datos"; double click and Enter during sending → one action call.
- [x] T030 [US2] GREEN wire the failure path in `features/sealed-envelope/components/sealed-envelope-view.tsx`
  and `features/sealed-envelope/components/open-envelopes-form.tsx` (reset handle) → T029 green.

**Checkpoint S4**: commit `feat(sealed-envelope): show opening failures and reset the reCAPTCHA`.

---

## Phase 6: User Story 4 — Looks like Angular (P3) (Slice S5)

**Goal**: map §3–§5 sizes at 1440/1024/768/375. **Independent test**: 031 harness on the form state.

- [x] T031 [US4] Apply contracts/ui.md §5 classes in `features/sealed-envelope/components/sealed-envelope-view.tsx`,
  `open-envelopes-form.tsx`, `offers-result.tsx`, `offer-card.tsx`, `lot-carousel.tsx` (all under
  `features/sealed-envelope/components/`); compare with Angular `ce/**/*.scss` (map §3–§5); keep all tests green.
- [ ] T032 [US4] Run the 031 harness for the form state (`/sobre-cerrado?token=parity`) vs Angular QA at
  1440/1024/768/375 and the loading state with a held request; fix deviations in the same files as T031;
  record results in `specs/034-sobre-cerrado-apertura/quickstart.md` §4 (append a dated line).

**Checkpoint S5**: commit `style(sealed-envelope): match the Angular layout`.

---

## Phase 7: Polish & cross-cutting (Slice S6)

- [x] T033 [P] `e2e/sobre-cerrado.spec.ts` (Playwright, no backend write): `/sobre-cerrado` → URL `/`;
  `/sobre-cerrado/x?token=ABC&utm=1` → `/sobre-cerrado?token=ABC&utm=1`; form copy visible; no site
  header/footer/WhatsApp; button disabled until email+PIN+reCAPTCHA (use
  `e2e/parity/support/recaptcha-stub.ts` route); `meta[name=robots]` = `noindex, nofollow`.
- [ ] T034 [P] `e2e/sobre-cerrado-live.spec.ts` (opt-in): `test.skip` unless `E2E_SEALED_ENVELOPE_TOKEN`,
  `E2E_SEALED_ENVELOPE_EMAIL`, `E2E_SEALED_ENVELOPE_PIN` are set (pattern of
  `e2e/profile-required-live.spec.ts`); wrong PIN → toast text non-empty and > 1 char; correct data →
  "Ofertas recibidas", base price, ≥ 0 offer cards; attach the raw upstream answer shape (keys only, no
  values) as a test attachment.
- [ ] T035 Run `npm run test:coverage`; `features/sealed-envelope/**` and `app/(standalone)/sobre-cerrado/**`
  ≥ 80 % statements/branches; `npm run lint -- --max-warnings=0`; `npx tsc --noEmit`; `rg -n "sobre-cerrado"
  app/sitemap.ts` returns nothing (FR-004).
- [x] T036 Update `specs/_source-maps/ui-parity.md` row for `/sobre-cerrado` (line ~68) to "ported by 034".
  (034-owned edit of a shared record; 033 does not touch this file.)
- [ ] T037 OWNER (deferred, owner-gated) Provide QA `E2E_SEALED_ENVELOPE_TOKEN/EMAIL/PIN` and run T034;
  if the answer shape differs from data-model §3, open a spec follow-up (do not change code silently).
- [ ] T038 OWNER Side-by-side visual sign-off of the result state at 1440/1024/768/375 (SC-005, plan O2).

**Checkpoint S6**: commit `test(sealed-envelope): add the e2e and record parity` (T033, T034, T036 files).

---

## Dependencies & execution order

- Setup (T001–T002) → Foundational (T003–T012) → US3 (T013–T016) → US1 (T017–T028) → US2 (T029–T030) →
  US4 (T031–T032) → Polish (T033–T038).
- US3 first: it creates the route that hosts every other story (small, independent).
- Within a phase, RED before its GREEN: T003→T009, T004→T010, T005→T011, T006→T012, T013→T015, T014→T016,
  T017→T019, T018→T020, T021→T024, T022→T025, T023→T026, T027→T028, T029→T030.
- T007/T008 before T009–T012 (types and constants).

## Parallel examples

- Foundational: T003, T004, T005 together (different test files); then T007, T008 together.
- US1: T017 + T018; then T021 + T022 + T023; then T024 + T025.
- Polish: T033 + T034.
- Against 033: every 034 task touches only 034-owned files; the only shared file is `vitest.config.ts`
  (T002), edited once at the start.

## Implementation strategy

MVP = Setup + Foundational + US3 + US1 (form → result). Then US2 (failures), US4 (visual), Polish. Each
checkpoint leaves `main` green.
