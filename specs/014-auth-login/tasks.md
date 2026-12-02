---

description: "Task list for 014-auth-login"
---

# Tasks: Auth — login, session and logged-in header

**Input**: Design documents in `specs/014-auth-login/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md,
contracts/auth-api.md, contracts/auth-pages.md, quickstart.md

**Tests**: MANDATORY (Principle VII, Strict TDD). In every block the tests
are written first and must FAIL for the right reason before implementing.

**Inherited conventions**: parity against production; the browser never
calls `api.pasalaposta.com`; Spanish routes, English identifiers; arbitrary
`min-[768|992|1200|1400px]:` variants only; `vi.mock("server-only", () => ({}))`
where needed; no `loading.tsx`; features never import each other and
`shared/`/`core/` never import features; builds on port 3100 only.

**⚠️ Data safety**: `AUTH_API_MODE` defaults to the mock. Parity never logs
in to production (R11): the logged-in header is measured with a client-side
fake session, every non-GET aborted. Credentials are read only from the
environment by the opt-in live spec and never written anywhere.

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup

- [x] T001 [P] `vitest.config.ts`: add `features/auth/**/*.{ts,tsx}` to `coverage.include` and `features/auth/index.ts` to `coverage.exclude`.
- [x] T002 [P] Constitution env table: `AUTH_API_MODE` (PATCH 1.1.3 → 1.1.4 + Sync Impact); `AUTH_API_MODE=` in `.env.local`.
- [x] T003 [P] Copy `src/assets/images/auth/bg-auth-desktop.jpg` → `public/images/auth/` and `src/assets/images/avatars/6.png` → `public/images/avatars/`; verify SHA-256 equals production's files.
- [x] T004 Baseline: `npx vitest run` green (record counts).

## Phase 2: Foundational

- [x] T005 [P] Test first `shared/components/__tests__/password-field.test.tsx` (lock, eye toggle, `maxLength`, default `n/32` hint, custom hint format, error hides the eye); move `PasswordField` to `shared/components/fields/password-field.tsx`; `features/register` imports it; register tests unchanged and green.
- [x] T006 [P] Tests first `core/auth/__tests__/session-cookie.test.ts`: encode/decode round trip, rejects tampered/partial payloads, `tokenMaxAge` (JWT `exp` → seconds, expired → 0, non-JWT → 30 days), cookie options (httpOnly, sameSite lax, secure only in production); implement `constants.ts`, `types.ts`, `session-cookie.ts`.
- [x] T007 [P] Tests first `mode.test.ts` + `mock-backend.test.ts` (login scenarios, balance by token, logout); implement `mode.ts`, `mock-backend.ts`.
- [x] T008 Tests first `api.test.ts`: live mode posts `/auth/` / gets `/billing/balance/` and `/auth/logout/` with Bearer + `no-store`, maps 200/400/401/403/500/network; numeric-string balances; mock mode never calls `fetch`; implement `api.ts`.
- [x] T009 Tests first `session.test.ts` (read valid/invalid/missing, save sets both cookies with lifetime, clear deletes both) and `session-view.test.ts` (guest; authenticated + balance; 401/403 → cleared + guest; other failure → balance null; hint without session → cleared); implement `session.ts`, `session-view.ts`.
- [x] T010 Tests first `app/api/auth/session/__tests__/route.test.ts` (JSON view, `no-store`, never the token); implement the Route Handler.
- [x] T011 Tests first `actions.test.ts` (logout: live calls API with token, clears cookies even on failure, no session → just clears) ; implement `core/auth/actions.ts`.
- [x] T012 [P] Tests first `use-session.test.tsx` (fetches the endpoint, guest on failure, `setGuest`) and `return-url.test.ts` (safe paths only, `/auth/*` → `/`, tracker records previous pathname); implement `use-session.ts`, `return-url.ts`, `previous-url-tracker.tsx`; mount the tracker in `app/providers.tsx`.
- [x] T013 Regression checkpoint: `npx vitest run shared features/register core`, `tsc`, lint.

## Phase 3: US1 — log in (P1)

- [x] T014 [P] [US1] Tests first `features/auth/__tests__/schemas.test.ts` (login, forgot, reset rules and messages of data-model); implement `schemas.ts`, `constants.ts`, `types.ts`.
- [x] T015 [US1] Tests first `actions.test.ts` (`login`: invalid → unknown; success saves the session; 400 → first message; 500 → unknown); implement `login` in `actions.ts`.
- [x] T016 [US1] Tests first `auth-layout.test.tsx` (brand image desktop-only, logo link, children) + `login-form.test.tsx` (labels, hint `n / 32`, disabled until valid, red-only fields, reCAPTCHA required message, mask + "Procesando...", success → invalidates session + navigates to the resolved return URL, toasts + reCAPTCHA reset, double submit guard, links); implement components.
- [x] T017 [US1] Page `app/(standalone)/auth/login/page.tsx` + metadata/page tests.

## Phase 4: US2 + US3 — header and logout (P1)

- [x] T018 [P] [US2] Tests first `format-balance.test.ts`; implement `lib/format-balance.ts`; `USER_MENU` in `constants.ts`.
- [x] T019 [US2] Tests first `balance-tooltip.test.tsx` (copy, link, dismiss remembered, storage failures tolerated).
- [x] T020 [US2] Tests first `user-menu.test.tsx` (avatar fallback, `alias | code`, balance, opens the 7 links with paths, "Cerrar sesión" calls logout, sets guest, navigates `/`).
- [x] T021 [US2] Tests first `header-session.test.tsx` (pending → guest links + skeleton hidden/visible by hint, guest, authenticated, tooltip only for 0) + update `site-header.test.tsx` (query provider, "Ingresar" → `/auth/login`); implement `guest-links`, `inline-script`, `header-session`, `user-menu`, `balance-tooltip`; wire into `site-header.tsx`.

## Phase 5: US4 — forgot / reset (P2)

- [x] T022 [US4] Tests first actions `requestPasswordReset` / `confirmPasswordReset` + `password-reset-mock.test.ts`; implement.
- [x] T023 [US4] Tests first `forgot-password-form.test.tsx`, `reset-password-form.test.tsx`; implement.
- [x] T024 [US4] Pages forgot, reset, both thanks + metadata/page tests.

## Phase 6: US5 — guard and redirects (P3)

- [x] T025 [US5] Tests first `proxy.test.ts` additions (session → `/` on the three forms; guests pass; step guard unchanged); implement in `proxy.ts` + matcher.
- [x] T026 [US5] Tests first `app/__tests__/next-config.test.ts` additions (`/ingresar`, `/auth`, `/auth/:slug`); implement.

## Phase 7: Polish & verification

- [x] T027 E2E `e2e/auth-login.spec.ts` (quickstart §3) on `:3100`; opt-in `e2e/auth-login-live.spec.ts` (skipped without env).
- [x] T028 Gates: `npx vitest run` all green; coverage `features/auth`, `core/auth`, changed layout files ≥ 80 %; `tsc --noEmit`; lint 0; `next build` (routes static as SC-004).
- [x] T029 Visual parity vs production at 1440/1024/768/375: login, forgot, reset, thanks; logged-in header, open dropdown, zero-balance tooltip (client-side fake session on production); document deltas. Result 2026-09-24: login/forgot/reset/thanks and logged-in header/dropdown/zero-balance tooltip match at 1440/1024/768/375 (≤1px, thanks 0 px diff). One fix: resting label of prefixed (lock) fields was 1.3px high → `top-[29.3px]` in `shared/components/fields/outlined-field.tsx`; now exact on login and /registrarse. Accepted: counter box (prod leading space), label `px-1` box, `h1` vs prod `h2` (same styles).
- [x] T030 Lighthouse (mobile) on `:3100/auth/login`. Result 2026-09-24: local 95/96/100/100 (LCP 2.8 s, CLS 0, TBT 100 ms) vs production 51/90/77/83 (LCP 7.5 s).
- [x] T031 Full E2E suite (only known failures). Result 2026-09-24: 96 passed / 6 failed / 1 skipped on `:3100`. Known: home-account-activation ×2; parallel `goto` timeouts (contacto Corporativo, layout-navigation desktop + mobile — all pass with `--workers=1`). Pre-existing flake `como-participar.spec.ts:18` (2/5 with `--repeat-each`: generic `getByRole("tabpanel")` hit two panels during the exit animation) fixed by targeting panels by name; 40/40 with `--repeat-each=10`.
- [x] T032 Cleanup: stop `:3100`, remove scratch scripts, storage states and `test-results/`.

## Dependencies

Setup → Foundational (T005–T013) → US1 (T014–T017) and US2/US3 (T018–T021)
→ US4 (T022–T024) → US5 (T025–T026) → Polish. T005/T006/T007 parallel;
T018/T019 parallel.

## Analyze log (2026-09-24)

Run manually against the speckit-analyze checklist (the speckit skills carry
git hooks that can branch/commit, which this module must not do). Scope:
spec, plan, tasks, research, data-model, contracts.

| ID | Category | Severity | Finding | Resolution |
|---|---|---|---|---|
| A1 | Constitution | MEDIUM | Principle V asks for `/admin/*` protection in `proxy.ts`; no admin route exists yet. | Deferred to the admin module (plan Constitution Check V); the guest-only half is implemented (T025). |
| A2 | Consistency | MEDIUM | Brief/header said `/ingresar`; production uses `/auth/login`. | Research R1: production paths + `/ingresar` redirect (T026), header link fixed (T021). |
| A3 | Coverage | MEDIUM | US2-AS1 "no flash" had no automated check. | T021 unit (hint → skeleton) + T027 E2E asserts the guest buttons are hidden before the session resolves on a hard load. |
| A4 | Underspecification | LOW | Plan lists `auth-heading.tsx`, tasks only name the forms. | Covered by T016 (layout/heading shared by the three forms). |
| A5 | Ambiguity | LOW | "Mis estado de cuenta" looks like a typo. | Kept verbatim (production copy; brief says so). |
| A6 | Risk | MEDIUM | Real login unobservable (reCAPTCHA; R11). | Mock copy assumed; opt-in headed live spec (T027); open question in the report. |

Re-analysis: 0 CRITICAL, 0 HIGH, 0 open MEDIUM. Coverage: 15/15 FR mapped
to at least one task; 6/6 SC mapped to T027–T030.
