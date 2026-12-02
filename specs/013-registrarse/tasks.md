---

description: "Task list for 013-registrarse"
---

# Tasks: "Registrarse" page

**Input**: Design documents in `specs/013-registrarse/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md,
contracts/register-api.md, contracts/register-pages.md, quickstart.md

**Tests**: MANDATORY (Principle VII, Strict TDD). In every block the tests
are written first and must FAIL for the right reason before implementing.

**Inherited conventions**: parity against production; the browser never
calls `api.pasalaposta.com`; Spanish routes, English identifiers; arbitrary
`min-[768|992|1200px]:` variants only; `vi.mock("server-only", () => ({}))`
where needed; no `loading.tsx`; features never import each other and
`shared/`/`core/` never import features; builds on port 3100 only.

**⚠️ Data safety**: no task creates a real account. `REGISTER_SUBMIT_MODE`
defaults to the mock; parity aborts every non-GET to the API and never
solves the reCAPTCHA.

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup

- [x] T001 [P] `vitest.config.ts`: add `features/register/**/*.{ts,tsx}` to `coverage.include` and `features/register/index.ts` to `coverage.exclude`.
- [x] T002 [P] Add `REGISTER_SUBMIT_MODE` to the constitution's environment table (PATCH bump + Sync Impact line) and `REGISTER_SUBMIT_MODE=` to `.env.local`.
- [x] T003 [P] Copy Angular's `src/assets/images/email.svg` to `public/images/register/email.svg`; verify SHA-256 `94961806ff6538ec67abdfa751e7bd56428f2a8c2a9f2a3eceb45d50bade38d6`.
- [x] T004 Baseline: `npx vitest run` green (record counts) before touching `shared/`.

## Phase 2: Foundational (shared promotions, research R2)

- [x] T005 [P] Test first `shared/components/__tests__/checkbox-box.test.tsx` (checkbox role, forwards props/ref, tick only when checked via `peer-checked`, `aria-invalid`); implement `shared/components/fields/checkbox-box.tsx`.
- [x] T006 Refactor `features/want-to-sell/components/fields/asset-checkbox-list.tsx` to `CheckboxBox`; want-to-sell tests unchanged and green.
- [x] T007 [P] Tests first in `shared/components/__tests__/outlined-field.test.tsx`: `invalid` without `error` sets `aria-invalid`, the red icon and no message; `prefix`/`suffix` render, label rests at `left-[43px]` with a prefix, the suffix hides while invalid; implement in `outlined-field.tsx`.
- [x] T008 [P] Test first `outlined-select.test.tsx`: `invalid` without `error`; implement.
- [x] T009 [P] Test first `standalone-header.test.tsx`: `logo="secondary"` draws `plp-secondary-logo.svg`, default unchanged; implement.
- [x] T010 Regression checkpoint: `npx vitest run shared features/want-to-sell features/contact features/complaints-book`, `tsc`, lint.

## Phase 3: US1 + US2 — register (P1)

- [x] T011 [P] [US1] Tests first `features/register/__tests__/birth-date.test.ts`: `parseBirthDate` strict `DD/MM/YYYY` (rejects `31/02/2000`, partial, `00/..`), `ageInYears` full years around the birthday, `toIsoDate`.
- [x] T012 [P] [US1] Tests first `occupation.test.ts`: `isOtherOccupation` (`Otro`, ` OTROS `, `ótro`; not `Otra cosa`), `otherOccupationIds`.
- [x] T013 [US1] Tests first `schemas.test.ts`: every rule/message of research R6, whitespace = empty, conditional "Otro" and company rules, invalid-only fields carry the hidden marker; implement `schemas.ts`, `constants.ts`, `lib/birth-date.ts`, `lib/occupation.ts`.
- [x] T014 [P] [US1] Tests first `client.test.ts`: `fetchRegisterContent` (success mapping, sanitized thanks, trimmed/null texts, malformed document types dropped, error on HTTP/shape/no document types, revalidate + tag) and `fetchOccupations` (success/empty/error); implement `client.ts`, `types.ts`.
- [x] T015 [P] [US1] Tests first `submit-payload.test.ts` (key order, numbers, lowercase, ISO date, "Otro" only, company only, `person_type`) and `mock-backend.test.ts`; implement `lib/submit-payload.ts`, `lib/mock-backend.ts`.
- [x] T016 [US1] Tests first `actions.test.ts`: invalid input → unknown; mock success → `{ ok, personType }`; 400 → first message; 500/unreadable → unknown; live mode posts `/users/` with `no-store` and maps 201/400/500; occupations fetch failure → unknown; `retryRegisterContent` expires both tags; implement `actions.ts`.
- [x] T017 [US1] Tests first `password-field.test.tsx`: lock prefix, eye toggle with accessible name and `type` switch, `n/32` counter, max 32, error/invalid hide the eye; implement `components/fields/password-field.tsx`.
- [x] T018 [US1] Tests first `register-form.test.tsx`: labels in order; lowercase email/alias; birth mask; digits-only phone/RUC; "Otro" field appears/clears; company fields appear/clear (Dirección full row); empty submit → 7 messages in order + focus Nombres; partial values messages; valid submit calls the action with the values and pushes `/registrarse/gracias/{1|2}`; double submit guarded; 400/unknown toasts + reCAPTCHA reset; terms link new tab; implement `components/register-form.tsx`, `register-layout.ts`.
- [x] T019 [P] [US1] Tests first `register-section.test.tsx` + `register-error.test.tsx`: header from CMS (fallback title), form on success, error + retry otherwise; implement.
- [x] T020 [US1] `json-ld.test.ts` + `json-ld.ts`; `index.ts`; page `app/(public)/registrarse/page.tsx` with tests `__tests__/metadata.test.ts`, `__tests__/page.test.tsx`; sitemap entry + test.

## Phase 4: US3 — validation & failures (P2)

- [x] T021 [US3] Covered by T013/T016/T018 tests (messages, toasts, retry); E2E in T025.

## Phase 5: US4 — thank-you & redirect (P3)

- [x] T022 [P] [US4] Tests first `register-thanks.test.tsx` + `registration-pixel.test.tsx`; implement both.
- [x] T023 [US4] Page `app/(standalone)/registrarse/gracias/[type]/page.tsx` with tests (copy by type, error state, noindex).
- [x] T024 [US4] Test first `app/__tests__/next-config.test.ts` (`/registrarse/paso/:step` → `/registrarse`, 307); implement `redirects()`.

## Phase 6: Polish & verification

- [x] T025 E2E `e2e/registrarse.spec.ts` (quickstart §4) on `:3100`; regression `quiero-vender`, `libro-de-reclamaciones`.
- [x] T026 Gates: `npx vitest run` all green; coverage `features/register` ≥ 80%; `tsc --noEmit`; lint 0; `next build`.
- [x] T027 Visual parity vs production at 1440/1024/768/375 (empty, errors, company, thanks); document deltas below.
- [x] T028 Lighthouse (mobile) on `:3100/registrarse`; note scores.
- [x] T029 Cleanup: stop `:3100`, remove scratch artifacts and `test-results/` changes.

## Dependencies

Setup → Foundational (T005–T010) → US1/US2 (T011–T020) → US4 (T022–T024)
→ Polish. T011/T012/T014/T015 are parallel.

## Analyze log (2026-09-24)

Run manually against the speckit-analyze checklist (the speckit skills carry git hooks that can branch/commit, which this module must not do). Scope: spec, plan, tasks, research, data-model, contracts.

| ID | Category | Severity | Finding | Resolution |
|---|---|---|---|---|
| A1 | Coverage | MEDIUM | FR-011 (redirect) had no task. | Added T024. |
| A2 | Consistency | MEDIUM | Spec said "no route-level guard"; constitution V names `RegisterGuard`. | Research R1 records it as dead code (no route uses it); plan Constitution Check V updated. |
| A3 | Ambiguity | LOW | "Invalid-only" fields undefined in data model. | Data model + research R5: hidden marker message, `invalid` prop. |
| A4 | Underspecification | MEDIUM | Server re-validation of the "Otro" rule needs the occupations list. | Research R4: the action re-fetches the cached occupations; T016 tests the failure path. |
| A5 | Duplication | LOW | T021 only points to other tasks. | Kept as a traceability row for US3. |
| A6 | Consistency | LOW | Document types: shared fixed list ("Otros") vs CMS ("Otro"). | Spec Edge Cases + research R3: CMS list, as production. |

Re-analysis: 0 CRITICAL, 0 HIGH, 0 open MEDIUM. Coverage: 13/13 FR mapped to at least one task; 6/6 SC mapped to T025–T028.

## Verification log (2026-09-24)

- Unit: 173 files / 901 tests green (baseline 154 / 789). `features/register`
  100% statements, branches, functions and lines; global 97.4 / 92.2 / 98.4 / 98.5.
- `tsc --noEmit` clean; `eslint --max-warnings=0` clean; `next build` OK
  (`/registrarse` static, ISR 1 h; `/registrarse/gracias/[type]` dynamic).
- E2E on `:3100`: `e2e/registrarse.spec.ts` 8/8. Full suite 78 passed, 3
  failed = known pre-existing `home-account-activation` ×2 and the flaky
  `como-participar` case (4/4 when re-run alone).
- Parity (boxes of h1, subtitle, 11 fields, company check, reCAPTCHA block,
  terms, button, page height; thank-you card, image, h1, description,
  button, logo) identical to production at 1440/1024/768/375; page height
  1px taller at 768 (2128 vs 2127). Deltas by design: single phone message,
  format message for impossible dates, error + retry instead of a blank
  form / wrong-id occupation fallback, toast instead of dialog.
- Lighthouse mobile (local, `/registrarse`): performance 89, accessibility
  95, best practices 92, SEO 92 (FCP 1.2 s, LCP 3.5 s, TBT 160 ms, CLS 0).
  Findings: `n/32` hint contrast (`#8890a8`, production's color);
  heading order and "Click aquí" link text of the shared `BannerCta`;
  404 of the header's `/ingresar` prefetch (unmigrated route); Google's
  reCAPTCHA CSP report — none introduced by this module's own markup.
