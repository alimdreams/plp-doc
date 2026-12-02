---

description: "Task list for 031 — visual and UX parity with the Angular app"
---

# Tasks: Visual and UX parity with the Angular app

**Input**: Design documents from `specs/031-paridad-visual-ux/` (spec, plan, research R1–R10, data-model,
quickstart, contracts/{capture-harness,dialog-behavior,parity-record}.md) and the inventory
`specs/_source-maps/ui-parity.md` (routes `R-*`, dialogs `D01–D39` without D14, shared components `C-*`,
global styles §4, volatile regions §5).

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md.

**Tests**: REQUIRED. Strict TDD (constitution VII, FR-013): every fix task is preceded by a RED task that
writes a Vitest + React Testing Library test which **fails on the current code** for the finding it locks
(dialogs: checks B1–B10 of [contracts/dialog-behavior.md](./contracts/dialog-behavior.md)). No mocks of the
HTTP client, `fetch` or the server data layer; dialog tests pass the already-shaped props the parent would
pass (pattern: `features/recharge-balance/__tests__/confirm-dialog.test.tsx`). The only stub allowed is the
Google reCAPTCHA browser script, in parity `submit` scenarios only (research R5).

**Organization**: one phase per slice of plan.md "Slices" (S0–S7), all on the single branch
`031-paridad-visual-ux` (no slice branches, no worktrees). Slices map to user stories: S1 → US1 (dialogs),
S2 → US2 (shared components), S3–S6 → US3 (pages by area), S7 → US4 (record close + sign-off). Every slice
also writes its own area file of the parity record (US4 format).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task). Haiku agents run
  sequentially on this branch, so `[P]` only means "order inside the group does not matter".
- **[Story]**: US1–US4 (spec.md). Setup/Foundational (S0) tasks carry no story label.
- **OWNER**: a task only the owner can do (session export, QA confirmation, decisions, sign-off). An agent
  never performs it, never types a password, never solves a captcha; it stops and asks when a task depends
  on an OWNER task that is not done.
- **RED** / **GREEN**: TDD pair. RED = write the failing test and run it to see it fail for the stated
  reason; GREEN = minimal fix that makes it pass without breaking other tests.
- **GATE**: a stop point; later tasks must not start until it passes.

## Conventions for every task

- Read the relevant guide in `node_modules/next/dist/docs/` before touching app code (AGENTS.md); fonts:
  `01-app/01-getting-started/13-fonts.md`.
- Shell: `rg`, `fd`, `bat`, `eza` (never `cat/grep/find/sed/ls`). Never read `.env*` files.
- Angular repo root (read-only reference): `/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend`
  (`A/` = its `src/`, `A/m/` = `src/app/main/modules/`, `ACORE` = `src/@core/`). Quote Angular copy verbatim
  in Spanish, typos included (FR-006), unless an earlier spec approved a correction.
- Parity runs: `NEXT_PUBLIC_API_URL=https://qa-api.pasalaposta.com/api E2E_PARITY=1
  PARITY_ANGULAR_URL=https://qa.pasalaposta.com PARITY_AREA=<area> npx playwright test -c
  playwright.parity.config.ts` against `next start -p 3100` built with the QA API (quickstart §2; the
  runner env needs `NEXT_PUBLIC_API_URL` too). Never production, never CI, never `next dev`.
- Typing (`fill`) without submitting is allowed in any scenario (owner decision 2026-11-03): search
  boxes, filled inputs, validation errors and confirmations opened before any write (D18) are captured
  live, not component-rendered; network writes stay blocked by the fail-closed guards.
- Never sent by any scenario: bids, sealed offers, pre-offers, payments, recharges, recover-balance
  requests, live/result comments, profile writes, favorites, visit reservations, logout (FR-011, research R5).
  Forms are submitted only for the kinds in `PARITY_ALLOW_SUBMIT`.
- Findings go to `specs/031-paridad-visual-ux/parity/<area>.md` in the format of
  [contracts/parity-record.md](./contracts/parity-record.md): item section (Angular/Next `file:line`, routes,
  masks), scenario × width ratio table (`0.42% ✓`, fixed pairs `1.90% ✗→0.51% ✓`), findings table
  (`<itemId>-F<n>`, class visual|behavior|copy|responsive, Angular evidence, status, fix/approval, check
  file). An approved deviation always names its basis (`accessibility`, `earlier-spec`, `angular-breakage`,
  `standalone-layout`, `owner-decision`) and reference. `open` is never a slice-close state.
- Slice checkpoint (quickstart §0 + §4), run at the end of every slice:
  `npx vitest run <test files touched in the slice>` → `npx tsc --noEmit` →
  `npm run lint -- --max-warnings=0` → `npm test` (full suite, all projects) — all green.
- Commits (by the implementing agent, per slice-part): conventional commits, tests with their fix, no AI
  attribution lines (user CLAUDE.md). Private captures never committed (`e2e/.parity-private/`).

---

## Phase 1: Setup — S0 (harness tooling)

**Purpose**: dev dependencies and configs for the opt-in parity suite (research R1, R2, R10).

- [X] T001 Install exact-pinned dev dependencies `pixelmatch@7.2.0`, `pngjs@7.0.0`, `@types/pngjs@6.0.5` with `npm install --save-dev --save-exact` (no caret) in `package.json` / `package-lock.json`; no runtime dependency added (plan "Primary Dependencies")
- [X] T002 [P] Add `e2e/.parity-private/` to `.gitignore` (next to the existing `e2e/.auth/` entry)
- [X] T003 [P] Add `testIgnore: "**/parity/**"` to `playwright.config.ts` so the default E2E run never picks the parity suite
- [X] T004 Add a Vitest project `parity-harness` to `vitest.config.ts`: `extends: true`, `name: "parity-harness"`, `include: ["e2e/parity/support/__tests__/**/*.test.ts"]`, `exclude: ["node_modules", ".next"]` (the root/unit `exclude` contains `"e2e"`, so this project must override it), `environment: "node"`; do not add `e2e/**` to coverage `include` (thresholds unchanged)
- [X] T005 Create `playwright.parity.config.ts` per contracts/capture-harness.md "Files" + "Capture settings": `testDir: "./e2e/parity"`, `testMatch: "**/*.parity.spec.ts"`, one `chromium` project (bundled Chromium, headless, `deviceScaleFactor: 1`, `locale: "es-PE"`, `timezoneId: "America/Lima"`, `colorScheme: "light"`, `reducedMotion: "reduce"`), `workers: 1`, `retries: 0`, `fullyParallel: false`, `reporter: "list"`, `webServer: { command: "npm run build && npx next start -p 3100", url: "http://localhost:3100", reuseExistingServer: true, timeout: 600_000 }` (research R2, contracts/capture-harness.md "Files")

---

## Phase 2: Foundational — S0 (harness modules, record skeleton, calibration gate)

**Purpose**: the capture/compare harness, its guards and the calibration that every later capture task
depends on. ⚠️ No S1+ capture or compare task may start before GATE T032 passes.

### Harness pure modules (TDD, project `parity-harness`)

- [X] T006 [P] RED settings test in `e2e/parity/support/__tests__/settings.test.ts`: without `E2E_PARITY=1` → `enabled: false`; `PARITY_ANGULAR_URL` must be `https:` and its host not in the production list `www.pasalaposta.com`, `pasalaposta.com`, `api.pasalaposta.com` (research R3) → throws; `NEXT_PUBLIC_API_URL` must equal `https://qa-api.pasalaposta.com/api` → otherwise throws; `PARITY_NEXT_URL` defaults to `http://localhost:3100` and must be `localhost`/`127.0.0.1`; `PARITY_ANGULAR_STATE`/`PARITY_NEXT_STATE` absent → `ownerAvailable: false` (never throws); `PARITY_CAPTCHA_PLACEHOLDER` absent → `submitAvailable: false`; `PARITY_ALLOW_SUBMIT` parsed as a set of `SubmitKind` (`contact`, `complaint`, `want-to-sell`, `login-error`, `forgot-password`, `reset-password`, `register`), unknown kind → throws, empty → empty set; `PARITY_AREA` ∈ `dialogs|shared|public|standalone|admin|rooms|calibration`; `PARITY_ONLY` scenario-id filter; exported `WIDTHS = [1440, 1024, 768, 375]` and viewport height 900 (812 at 375)
- [X] T007 GREEN `e2e/parity/support/settings.ts` (pure `parseParitySettings(env)`; no hard-coded placeholder or credentials) until T006 passes
- [X] T008 [P] RED compare test in `e2e/parity/support/__tests__/compare.test.ts` using real PNG buffers built with `pngjs`: identical images → `diffPixels 0`, `diffRatio 0`; N known differing pixels → `diffRatio = N/(w*h)` rounded to 4 decimals; different heights → compared on the common top area and `sizeMismatch: { angular: [w,h], next: [w,h] }` reported; `verdict` is `match` iff `diffRatio <= 0.01` and `sizeMismatch === null` (FR-014, data-model CapturePair); regions painted `#FF00FF` in both images (masks) do not count; default pixelmatch options `threshold: 0.1`, `includeAA: false` (research R6) and overridable; returns a `diffPng` buffer
- [X] T009 GREEN `e2e/parity/support/compare.ts` (`comparePngs(a, b, opts)` over `pixelmatch` + `pngjs`) until T008 passes
- [X] T010 [P] RED scenario model test in `e2e/parity/support/__tests__/scenario.test.ts` for `validateScenario` (data-model CaptureScenario): `id` matches `<itemId>.<state>` with `itemId` ∈ `R-*`/`D<nn>`/`C-*`; `widths` ⊆ `WIDTHS` (default all four); steps only `goto|click|fill|press|waitFor|hover|focus|scroll`; `fill` is accepted with `submit === null` (typing without submitting is allowed in any scenario, owner decision 2026-11-03); `submit` is a `SubmitKind` or `null`; `private: true` scenarios must be `auth: "owner"` and have non-empty `privateMasks.angular` and `privateMasks.next`; non-private scenarios have `privateMasks: null`; `masks` has both `angular` and `next` arrays
- [X] T011 GREEN `e2e/parity/support/types.ts` (ParityItem, CaptureScenario, CapturePair, Finding, ApprovedDeviation, CalibrationResult exactly as data-model.md, quoting its constraints: `diffRatio` 4 decimals, `verdict` rule, `Finding.class` exactly one of four, `ApprovedDeviation.reference` never empty) and `e2e/parity/support/scenario.ts` until T010 passes
- [X] T012 [P] RED guard rule-table tests in `e2e/parity/support/__tests__/guards.test.ts` (pure functions over request descriptors; contracts/capture-harness.md "Guards" 1–7): host outside {Angular QA origin, `localhost:3100`, `qa-api.pasalaposta.com`, listed static/CDN GET hosts} → abort; `wss://` only to `qa-api.pasalaposta.com`; Angular non-GET/HEAD/OPTIONS to `qa-api.pasalaposta.com` → abort unless the scenario's allowed `SubmitKind` endpoint; Next POST with `next-action` resolved through a fixture `server-reference-manifest.json` object → allowed only for the read-only allowlist or the scenario's allowed kind; `logout`, favorites, `submitSealedOffer`, `reserveVisit`, recharge, recover-balance, profile writes, comments, unknown ids → abort; `/api/**` non-GET aborted except `allowed`, `channel`, `live-channel`, `viewer`, `visit`; any `.../comment` → abort; `*.vnforapps.com` non-script → abort; GA/GTM collect beacons → abort; outbound socket frames other than subscribe/ping (incl. `bid.create` and comment frames) → violation
- [X] T013 GREEN `e2e/parity/support/guards.ts`: pure rule tables + `installGuards(page, ctx)` (page.route + `page.on("websocket")`, violations collected and asserted in an `afterEach` helper); reuse `forbidBids` from `e2e/support/live-auction.ts` and extend it to comment frames; fill the Angular endpoint paths and the read-only Server Action `exportedName` allowlist from the Angular services and a local `npm run build` manifest (`.next/**/server-reference-manifest.json`), each entry with a source comment; since typing is allowed in any scenario, any non-GET call that only reads (e.g. a search fired while typing) goes to the read-style allowlist with its Angular service / Next action `file:line` — everything else stays aborted; until T012 passes
- [X] T014 [P] RED reCAPTCHA stub test in `e2e/parity/support/__tests__/recaptcha-stub.test.ts`: `onload` callback name parsed from the script URL query (Angular `render=explicit&onload=<cb>`), absent for Next (`render=explicit&hl=es`); generated script defines `window.grecaptcha.{ready,render,reset,getResponse}` and invokes the widget `callback` with the placeholder passed in; building the stub without a placeholder throws (never a default value)
- [X] T015 GREEN `e2e/parity/support/recaptcha-stub.ts` (`buildRecaptchaStub(placeholder, url)` + `installRecaptchaStub(page, placeholder)` routing `https://www.google.com/recaptcha/api.js*`, used only by `submit` scenarios) until T014 passes
- [X] T016 [P] RED record helpers test in `e2e/parity/support/__tests__/record.test.ts`: `pairPaths(area, scenarioId, width, private)` → `specs/031-paridad-visual-ux/parity/captures/<area>/<scenarioId>@<width>.{angular,next,diff}.png`, or under `e2e/.parity-private/<area>/` when `private`; `formatCell(before?, after)` → `0.42% ✓`, `1.90% ✗`, `1.90% ✗→0.51% ✓`; `appendMetrics` merges CapturePair entries into `metrics.json` keyed by `scenarioId`+`width` (re-capture replaces, keeps `before`)
- [X] T017 GREEN `e2e/parity/support/record.ts` until T016 passes
- [X] T018 Implement `e2e/parity/support/capture.ts` `captureScenario(page, app, scenario, width)`: viewport per settings, `page.clock.setFixedTime(<same Lima instant>)` before navigation only when `freezeClock`, declarative steps, then `document.fonts.ready`, network idle 500 ms, every `<img>` complete, scroll to top, `page.screenshot({ animations: "disabled", caret: "hide", scale: "css", mask, maskColor: "#FF00FF", fullPage | clip })` with scenario masks + global masks (cookie banners, chat widgets, GTM overlays, reCAPTCHA iframe in read-only scenarios); returns PNG + `scrollWidth <= innerWidth` flag for SC-004
- [X] T019 Implement `e2e/parity/support/run-area.ts` `defineAreaSpec(area, scenarios)`: skips everything without `E2E_PARITY=1` (Q1); per scenario × width opens an Angular and a Next context (storageState from `PARITY_*_STATE` for `owner`; `owner` without files → `test.skip`, never logs in — Q3), installs guards (+ stub for allowed `submit`; kind not allowed → skip — Q5), captures Angular then Next back-to-back (risk K3), compares, writes PNGs/metrics via `record.ts`; for `private` scenarios also re-takes each shot with `privateMasks` added and writes the committed masked copy `<scenarioId>@<width>.{angular,next}.masked.png` (contract "Outputs"); applies research R7 retention (matching full-page pairs keep metrics only, PNG paths `null`); pairs >1% never fail the run (contract "Exit codes")
- [X] T020 Harness checkpoint: `npx vitest run --project parity-harness`, `npx tsc --noEmit`, `npm run lint -- --max-warnings=0` green

### Record skeleton, inventory and owner inputs

- [X] T021 [P] Create the parity record skeleton per contracts/parity-record.md: `specs/031-paridad-visual-ux/parity/README.md` (how to read, status legend, per-area totals table, sign-off checklist placeholder, "Harness validation" section), `calibration.md` (CalibrationResult table header), and `dialogs.md`, `shared.md`, `public.md`, `standalone.md`, `admin.md`, `rooms.md` with the `# Parity — <Area>` header and the `Status:` / `Captured:` lines
- [X] T022 [P] Verify every `file:line` in `specs/_source-maps/ui-parity.md` §1–§5 (Next side with `rg -n` in this repo, Angular side in the Angular repo); correct stale lines in place; add a `Verified: <date>` line under "Path roots"
- [X] T023 [P] Align the design docs before calibration (doc-only): `data-model.md` CalibrationResult `decision` rule says self-noise > 0.005 but research R6 pass rule is self-noise ≤ 0.001 — set data-model to research R6 (`escalate` when self-noise > 0.001 or text-only cross ratio > 0.01); in `contracts/capture-harness.md` change the webServer to `npm run build && npx next start -p 3100`; in `plan.md` O3 and quickstart §1.3 note that `register` is already allowed by the owner (2026-11-03)
- [X] T024 OWNER Confirm which branch/commit is deployed on `https://qa.pasalaposta.com` (plan O1, risk K1); the agent records the answer in `parity/calibration.md` header and in `ui-parity.md` "Path roots" (if it differs from `feature/live` @ `9cffef03`, the running QA app wins and Angular `file:line` is re-checked when they disagree)
- [ ] T025 OWNER Produce the two storageState files by logging in by hand (quickstart §1.1–1.2): `$HOME/.config/plp-fend/angular-qa-state.json` (Angular QA) and `$HOME/.config/plp-fend/next-qa-state.json` (local build on :3100), `chmod 600`; tell the agent only the paths. Blocks only `owner` capture tasks (T080, T094, T122, T130, T139), nothing else
- [ ] T026 OWNER Export `PARITY_CAPTCHA_PLACEHOLDER` in the shell that runs the parity suite (QA captcha disabled; value never committed, never in app code/env examples/chat); blocks only `submit` capture tasks (T112, T121)
- [X] T027 [P] Create calibration scenarios in `e2e/parity/scenarios/calibration.ts`: `R-faq.default` (`/preguntas-frecuentes`), `R-quienes-somos.default` (`/quienes-somos`), `R-login.default` (`/auth/login`) — full page, guest, masks from ui-parity.md §5 (Angular top-bar countdown, reCAPTCHA iframe, FAQ answers API HTML); plus `D01.guest-gate` (guest clicks the pre-offer button on a QA `/subastas/{uid}`, clip to the dialog panel; read-only)
- [X] T028 Create `e2e/parity/calibration.parity.spec.ts` (research R6): per route × width capture (a) Angular twice, (b) Next twice, (c) Angular vs Next with `threshold: 0.1`, `includeAA: false`; write the CalibrationResult rows (`selfNoiseAngular`, `selfNoiseNext`, `crossRatio`, `decision`) into `specs/031-paridad-visual-ux/parity/calibration.md`; D01 captured once as a normal pair
- [X] T029 Harness smoke (quickstart §2 Q1–Q3, Q5): run without `E2E_PARITY` (all skipped), with `PARITY_ANGULAR_URL=https://www.pasalaposta.com` (refuses to start), an `owner` scenario without state files (skipped, no login), a `submit` scenario with its kind not allowed (skipped); record results in `parity/README.md` "Harness validation"
- [X] T030 Run calibration (quickstart §3) on `/preguntas-frecuentes`, `/quienes-somos`, `/auth/login` at 1440/1024/768/375 (depends on T024); fill `parity/calibration.md`
- [ ] T031 Record the `D01.guest-gate` calibration pair in `parity/dialogs.md` D01 section as the target confirmation for S-1 (Angular 375px + `disableClose` vs Next 400px dismissible; research R8 "Decision for the fix shape") — OWNER: D01 is not reachable as a guest (dead branch in Angular `offert()`); scenario is now `D01.terms-gate` (auth owner, terms unchecked, auction without the owner's pre-offer); trigger recorded in `parity/dialogs.md` D01, capture pending the owner storageState
- [X] T032 GATE Calibration decision in `parity/calibration.md`: `threshold-ok` when self-noise ≤ 0.001 and cross ratio ≤ 0.01 on every calibration pair → S1+ captures may start. Otherwise walk research R6 escalation steps 1 (same conditions: Chromium build, DPR 1, `document.fonts.check("16px Rubik")` true in both, no pending images, reduced motion) and 3 (`threshold: 0.2` on text-dense sections), recording each step's numbers; step 2 runs only through T033–T034 — passed 2026-11-03 under the harness-fairness gate recorded in `parity/calibration.md` (self-noise ≤ 0.001, font share ≤ 0.01; raw cross ratio no longer capped; real differences recorded as findings)
- [ ] T033 [conditional: calibration step 2 shows glyph-level font difference — NOT triggered 2026-11-03: Angular's TTF served to Next renders pixel-identical, font share 0.00%] RED test in `app/__tests__/layout-fonts.test.tsx` asserting the root layout loads Rubik through `next/font/local` from the same variable TTF Angular self-hosts (`ACORE scss/base/_fonts.scss:65-80`), exposing `--font-sans`; record finding `C-fonts-F1` (visual) in `parity/shared.md`
- [ ] T034 [conditional: T033] GREEN switch `app/layout.tsx` (`:1,6-9`) from `next/font/google` to `next/font/local` with the Angular Rubik file copied into `app/fonts/`; re-run T030 and update `calibration.md`
- [ ] T035 OWNER ESCALATION STOP — only if noise is still > 1% after R6 steps 1–3: the agent records the measured numbers and the options (per-area threshold, or section-level clips) in `parity/calibration.md` and stops; the owner decides; the threshold is never raised silently. No S1+ capture/compare task starts until the owner's decision is recorded
- [ ] T036 S0 checkpoint (see Conventions) + `npx vitest run --project parity-harness`

**Checkpoint**: harness tested, record skeleton in place, calibration `threshold-ok` (or owner decision recorded) → S1 can start.

---

## Phase 3: User Story 1 — Dialogs look and behave like Angular (P1) 🎯 MVP — S1

**Goal**: every dialog D01–D34 (+ D35/D36 records) matches Angular in title, body copy, buttons and order,
width, backdrop and closing rules (FR-003, SC-003).

**Independent Test**: `npx vitest run` on the dialog test files (B1–B10) and `PARITY_AREA=dialogs` captures
at 4 widths; `parity/dialogs.md` shows `0 open`.

### Primitives first (research R8 S-1…S-5; risk K7)

- [ ] T037 [P] [US1] RED `components/ui/__tests__/dialog.test.tsx`: (S-3/B9) `DialogContent` default overlay has `bg-black/60` and no `backdrop-blur*` class (Angular `.cdk-overlay-dark-backdrop` rgba(0,0,0,.6), `ACORE scss/base/_global.scss:850-852`); `overlayClassName` still overrides; (S-4/B6) close button accessible name is "Cerrar" (`dialog.tsx:77` is English "Close"); (S-5) popup carries the 8px pane offset equivalent of `.cdk-overlay-pane { margin-top: 8px }` (`ACORE scss/base/_general.scss:13-15`), asserted as a class/style token
- [ ] T038 [US1] GREEN `components/ui/dialog.tsx` (`DialogOverlay` default, sr-only "Cerrar", pane offset) until T037 passes; run every existing `*dialog*.test.tsx` and fix only expectations that encoded the old primitive default, noting each in `parity/dialogs.md` under "S-3/S-4/S-5"
- [ ] T039 [P] [US1] RED lock the explicit AlertDialog exceptions before the default changes, in `features/auctions/__tests__/participation-dialogs.test.tsx` (render through the participate flow as `features/auctions/__tests__/participate-button.test.tsx` does, already-shaped props, no HTTP mocks): D31 "Saldo insuficiente" multiple access (`A/m/front/multiple-auction/multiple-access.service.ts:51`) width 500, dismissible, `sw-socket` centered title (`ACORE scss/base/_global.scss:2041-2048`), no "Cancelar"; D33 "Advertencia" (`multiple-access.service.ts:134`) width 400, dismissible
- [ ] T040 [P] [US1] RED extend `features/auctions/__tests__/alert-dialog.test.tsx` for the `AppAlertDialog` template (`ACORE components/alert-dialog/index.component.{html,scss}`): defaults `width=375` and non-dismissible (B4: Escape and outside press keep it open); `dismissible` true closes (B5); default title "Mensaje"; 30×5 `.line` in `--bg-brand2` under the title; centered description in `--txt-secondary`; full-width stacked buttons, "Aceptar" and "Cancelar" in Angular's DOM order (B3); `showCancel=false` hides "Cancelar"; `backdrop="blur"` keeps `.overlay-blur` (D20); `hideTitle` (D27)
- [ ] T041 [US1] GREEN `features/auctions/components/dialogs/alert-dialog.tsx` (defaults `:45-47`, layout `:72-89`) and pass the exceptions explicitly at `features/auctions/hooks/use-participation.ts:224` (D31: `width={500}`, `dismissible`, centered title) and `:111` (D33: `width={400}`, `dismissible`) until T039–T040 pass
- [ ] T042 [US1] Run all AlertDialog users' tests (`preoffer-footer`, `sealed-offer-form`, `no-credit-dialog`, `exit-confirm`, `offer-error-alert`, `live-*`, `participate-button`); update only expectations that encoded the old 400/dismissible defaults where Angular's config is `disableClose: true, width: '375px'` (D01–D04, D07, D08, D11), listing each in `parity/dialogs.md` under "S-1/S-2"

### Per-dialog locks and fixes (B1–B10; Angular file:line from ui-parity.md §2)

- [ ] T043 [P] [US1] RED D01/D02 in `features/auctions/__tests__/preoffer-footer.test.tsx`: D01 guest copy verbatim "Antes de realizar una preoferta debes inciar sesión o crear una cuenta." (sic, `A/m/front/auctions/pages/online/single/index.component.ts:435`), title/buttons from that call, 375, non-dismissible; D02 pre-offer error (`:362`) 375, non-dismissible, no "Cancelar"
- [ ] T044 [US1] GREEN `features/auctions/components/online/preoffer-footer.tsx` (`:129`, `:137`) and its copy constant until T043 passes
- [ ] T045 [P] [US1] RED D03 in `features/auctions/__tests__/no-credit-dialog.test.tsx` (`ACORE components/alert-dialog-no-credit/`): "Saldo insuficiente", `dollar.png` at 120×81, "Ir a recargar saldo.", only "Aceptar", 375, non-dismissible
- [ ] T046 [US1] GREEN `features/auctions/components/dialogs/no-credit-dialog.tsx` until T045 passes
- [ ] T047 [P] [US1] RED D04 in new `features/auctions/__tests__/online-card.test.tsx`: "CUENTA SUSPENDIDA" alert (`online/single/index.component.ts:410`) shows "Cancelar" and "Aceptar" in Angular order, 375, non-dismissible
- [ ] T048 [US1] GREEN `features/auctions/components/online/online-card.tsx` (`:87`) until T047 passes
- [ ] T049 [P] [US1] RED D05 in `features/auctions/__tests__/terms-dialog.test.tsx`: width 900 (not 700; 028 research R3 vs `online/single:455`, `closed/single:405`), non-dismissible, `social-support-modal` full screen below `sm` (`ACORE scss/base/_components.scss:1315-1326`) as class tokens, B6 close button per Angular template
- [ ] T050 [US1] GREEN `features/auctions/components/dialogs/terms-dialog.tsx` (`:18`) until T049 passes
- [ ] T051 [P] [US1] RED D06/D22/D32 in new `features/auctions/components/terms/__tests__/company-terms-dialog.test.tsx`: read mode (D06, `A/m/front/auctions/components/company-header/index.component.ts:55`) 900, dismissible, first focus on the dialog (B10); accept mode (D22 live `:508`, D32 `multiple-access.service.ts:110`) Escape/outside ignored; full screen below `sm` (`social-support-modal`)
- [ ] T052 [US1] GREEN `features/auctions/components/terms/company-terms-dialog.tsx` (`:75`) until T051 passes
- [ ] T053 [P] [US1] RED D07 in `features/auctions/__tests__/sealed-offer-form.test.tsx`: terms-not-accepted alert (`closed/single/index.component.ts:302`) shows "Cancelar", 375, non-dismissible; keep the Next-only "Confirmar oferta" dialog (approved 016 research 360-369) asserted unchanged
- [ ] T054 [US1] GREEN `features/auctions/components/sealed/sealed-offer-form.tsx` (`:169`) until T053 passes
- [ ] T055 [P] [US1] RED D08/D09/D11: new `features/auctions/__tests__/book-visit-button.test.tsx` (D08 guest alert `closed:378`, 375, non-dismissible, no "Cancelar") and new `features/auctions/__tests__/visit-reservation-dialog.test.tsx` (D09 "AGENDA PARA LAS VISITAS" `closed:344` non-dismissible, 500 ≥992, full height below `xl`, radius 0 below `sm` per `modal-reservation` `ACORE scss/base/_global.scss:832-848`; D11 "¿Estás seguro de registrar en este horario?" `modal-map:81` 375 non-dismissible — the test never clicks the accept that reserves)
- [ ] T056 [US1] GREEN `features/auctions/components/sealed/book-visit-button.tsx` (`:54`) and `visit-reservation-dialog.tsx` (`:111`, `:131`, `:143`) until T055 passes
- [ ] T057 [P] [US1] RED D10 in `features/auctions/__tests__/requirements-dialog.test.tsx`: "REQUERIMIENTOS" (`A/m/front/auctions/components/modal-map/index.component.ts:59`) width 375 (not 500), `max-height: 80vh`, non-dismissible
- [ ] T058 [US1] GREEN `features/auctions/components/dialogs/requirements-dialog.tsx` (`:16`) until T057 passes
- [ ] T059 [P] [US1] Lock D12 in `features/participate/__tests__/video-dialog.test.tsx` (750, max 95vw, dismissible; 004 R8) and D13 in `features/social-support/__tests__/support-item-dialog.test.tsx` (650 / 80vw, `social-support-modal`; 007 R9) with B1–B10; expected green — any failing assertion becomes a finding handled by T085–T086
- [ ] T060 [P] [US1] RED D15/D16/D17 backdrop and rules: `features/profile/__tests__/avatar-dialog.test.tsx` (D15 450, overlay rgba(0,0,0,.6) no blur), `features/recharge-balance/__tests__/notice-dialog.test.tsx` (D16 non-dismissible, X only, 580 / 80vw, overlay .6 not .32), `features/recharge-balance/__tests__/confirm-dialog.test.tsx` (D17 375, non-dismissible, overlay .6 no blur, never confirms a recharge in the test)
- [ ] T061 [US1] GREEN `features/profile/components/avatar-dialog.tsx`, `features/recharge-balance/components/notice-dialog.tsx`, `features/recharge-balance/components/confirm-dialog.tsx` until T060 passes
- [ ] T062 [P] [US1] RED D18/D19 in `features/recover-balance/__tests__/confirm-dialog.test.tsx` ("¿Está seguro de enviar la información?", `A/m/admin/recover-balance/components/form/index.component.ts:131`) and `success-dialog.test.tsx` ("Tu datos fueron enviados exitosamente" sic, `:176`, no "Cancelar"): 375, non-dismissible, overlay .6 no blur, stacked AppConfirm/AppAlert layout
- [ ] T063 [US1] GREEN `features/recover-balance/components/confirm-dialog.tsx`, `success-dialog.tsx` until T062 passes
- [ ] T064 [P] [US1] RED D20/D21: `features/live-auction/components/__tests__/balance-dialog.test.tsx` (D20 `A/m/front/live/index.component.ts:406` 500, non-dismissible, `overlay-blur`, `sw-socket` centered title + line `ACORE scss/base/_global.scss:2041-2048`) and new `features/live-auction/components/__tests__/live-terms.test.tsx` (D21 terms load error `live:424`, 375, non-dismissible, no "Cancelar")
- [ ] T065 [US1] GREEN `features/live-auction/components/balance-dialog.tsx` (`:19`), `live-terms.tsx` (`:34`) until T064 passes
- [ ] T066 [P] [US1] RED D23/D24 in `features/auctions/components/result/__tests__/result-modal.test.tsx`, `features/live-auction/components/__tests__/live-result-modal.test.tsx` and `features/multiple-auction-room/components/__tests__/result-modal.test.tsx`: `modal-live-full-width` (`ACORE scss/base/_components.scss:1270-1291`) 604 ≥1200 / full width below 1200, radius and backdrop opacity as Angular declares there (verify exact values in the SCSS before asserting), kept open (Escape/outside ignored)
- [ ] T067 [US1] GREEN `features/auctions/components/result/result-modal.tsx` (`:32`), `features/live-auction/components/live-result-modal.tsx`, `features/multiple-auction-room/components/result-modal.tsx` until T066 passes
- [ ] T068 [P] [US1] RED room dialogs D25–D30 in `features/multiple-auction-room/components/__tests__/`: new `companion-popup.test.tsx` (D25 350, non-modal, X), `connected-users-popup.test.tsx` (D26 "Usuarios en la sala" 350, max-height 350), `exit-confirm.test.tsx` (D27 300, hidden title, Angular button layout `multiple:143`), `gallery-carousel.test.tsx` (D28 781, `auction-swiper-modal` backdrop per `ACORE scss/base/_general.scss:251-256`), lock `offer-error-alert.test.tsx` (D29) and `processing-loader.test.tsx` (D30 "Procesando..." 160×160, no close)
- [ ] T069 [US1] GREEN the failing ones among `companion-popup.tsx`, `connected-users-popup.tsx`, `exit-confirm.tsx`, `gallery-carousel.tsx` (D29/D30 expected already green, `multiple-auction-room.md:478,481`) until T068 passes
- [ ] T070 [P] [US1] RED D34 in `features/my-auctions/__tests__/gallery-trigger.test.tsx`: width 800 (not `max-w-3xl` 768), `modal-full-swiper` (`ACORE scss/base/_components.scss:1293-1313`) below its breakpoint, backdrop .6 (blur only if Angular declares it)
- [ ] T071 [US1] GREEN `features/my-auctions/components/gallery-trigger.tsx` (`:41`) until T070 passes
- [ ] T072 [US1] Record in `parity/dialogs.md`: D35 register error toast as `approved-deviation (earlier-spec)` → `specs/013-*/spec.md` US3.4; Next-only sealed "Confirmar oferta" and sealed result/error alerts as `approved-deviation (earlier-spec)` → 016 FR-024; D36 `ProfileRequiredModal` as `raised-to-owner` (FR-010, `specs/014-auth-login/research.md:70-73`)
- [ ] T073 OWNER [US1] Decide the D36 business gap (`ProfileRequiredModal` "Completa tus datos", `A/app/layout/components/toolbar/index.component.ts:196`): port in a follow-up spec, or accept its absence; the agent records the answer in `parity/dialogs.md` D36 (not implemented in 031)

### Dialog captures (after GATE T032)

- [ ] T074 [US1] Create guest dialog scenarios in `e2e/parity/scenarios/dialogs.ts` (clip to the dialog panel, read-only clicks only, never the accept that writes): D01 (`/subastas/{uid}`), D05 (`/subastas/{uid}` and `/subastas-sobre-cerrado/{uid}` terms link), D06 (`/subastas`, `/subastas-multiples` company header), D08 (`/subastas-sobre-cerrado/{uid}` schedule as guest), D12 (`/como-participar`), D13 (`/apoyo-social`); `{uid}` resolved at run time from the QA list so both apps open the same auction
- [ ] T075 [US1] Add owner dialog scenarios (`auth: "owner"`, `private` where personal data shows) to `e2e/parity/scenarios/dialogs.ts`: D07, D09, D10, D11 (open, then "Cancelar"), D15 (`/admin/perfil`), D16 and D17 (`/admin/recargar-saldo`; open, cancel, never confirm), D18 (`/admin/recuperar-saldo`: `fill` the form with `PARIDAD-031 QA` values, click the form's send button — it only opens the confirmation client-side, `recover-form.tsx:139` — capture, then "Cancelar"; never accept; the guard aborts any write), D31 and D32 (`/subastas-multiples/{uid}`; never accept terms), D34 (`/admin/mis-subastas`), D03 only if the owner's QA balance triggers it; mark `componentRender: true` in the record for D02, D03 (if not reachable), D04, D19, D33 (states that need a write or a server error). Room dialogs D20–D30 are captured in S6 (T139) because they need a live QA room (risk K6)
- [ ] T076 [US1] Create `e2e/parity/dialogs.parity.spec.ts` with `defineAreaSpec("dialogs", dialogScenarios)`
- [ ] T077 [US1] Run `PARITY_AREA=dialogs` guest scenarios (T074) at 4 widths; fill ratio tables in `parity/dialogs.md` per item (D01, D05, D06, D08, D12, D13)
- [ ] T078 [US1] For every `componentRender` dialog (D02, D04, D19, D33, D03 if unreachable) write its `parity/dialogs.md` section with `componentRender: true`, the Angular template/SCSS reference and the Vitest file from T043–T063 as evidence
- [ ] T079 [US1] Classify every pair >1% and every observed difference of T077 into findings in `parity/dialogs.md` (class, Angular `file:line`, status); confirm or dismiss the "Suspected mismatch" column of ui-parity.md §2
- [ ] T080 [US1] Run owner dialog scenarios (T075; depends on T025) and classify their findings in `parity/dialogs.md` as in T079
- [ ] T081 [US1] Re-check every route listed for a changed primitive (edge case "fixed once, re-checked everywhere"): re-run captures of dialogs using `AlertDialog`/`DialogOverlay` after T038/T041; update `before→after` cells

### Findings not covered above (TDD loop)

- [ ] T082 [US1] RED for each remaining `open` dialog finding from T079/T080: one failing test per finding in that dialog's `__tests__` file (B1–B10 row that locks it), test path written in the finding's `Check` cell
- [ ] T083 [US1] GREEN fix each finding of T082 in its component; set status `fixed` with commit scope `fix(dialogs): …`
- [ ] T084 [US1] Re-capture fixed pairs (`PARITY_AREA=dialogs PARITY_ONLY=<ids>`), write `before→after`; any pair still >1% becomes `fixed` only at ≤1%, else an approved deviation with `measuredRatio`; update ui-parity.md §2 "Next dismiss" / "Next width" columns; `parity/dialogs.md` header `0 open`
- [ ] T085 [US1] RED for any D12/D13 lock assertion that failed in T059 (if none, mark this task N/A in the record)
- [ ] T086 [US1] GREEN for T085 (N/A if T085 is N/A)
- [ ] T087 [US1] S1 checkpoint (Conventions) — focused: every dialog test file touched in T037–T086

**Checkpoint**: US1 done — dialogs locked by B1–B10, `parity/dialogs.md` `0 open` (D36 `raised-to-owner` allowed).

---

## Phase 4: User Story 2 — Shared components match Angular (P1) — S2

**Goal**: header, nav, mobile menu (D39), search, footer, standalone header, buttons, fields, select,
checkbox, error line, cards, tables, tabs, pagination, toasts, tooltips, loaders, skeletons and banners match
Angular in every state (FR-004).

**Independent Test**: `PARITY_AREA=shared` captures of each `C-*` state at 4 widths + component tests;
`parity/shared.md` `0 open`.

- [ ] T088 [US2] Create guest shared scenarios in `e2e/parity/scenarios/shared.ts` (clip to the component): C-header guest (`/`), C-nav closed/hover/open (`/`), C-mobile-menu + D39 overlay open at 375/768 (`/`), C-search empty/focus/results (`/`; results: `fill` a query QA answers, wait for the list, never submit a write), C-footer + WhatsApp (`/`), C-standalone (`/auth/login`, `/contacto/gracias`), C-button default/hover/focus/disabled (`/auth/login` submit), C-input default/focus/filled/error (error via focus + Tab on an empty required field or `fill` with an invalid value, never submitted; `/auth/login`, `/contacto`), C-select closed/open (`/libro-de-reclamaciones`), C-checkbox off/focus (`/registrarse`), C-error (`/contacto`), C-auction-card default/hover (`/subastas`, `/subastas-sobre-cerrado`, `/subastas-multiples`, `/vehiculos-seminuevos`), C-cards (`/blog` post cards), C-tabs (`/` category tabs, `/como-participar` step tabs), C-banner (`/quienes-somos`, `/`); C-topbar masked (approved, `specs/002-layout-compartido/spec.md:30-34`)
- [ ] T089 [US2] Add owner shared scenarios (`private: true`): C-header signed in + user menu open, C-tooltip balance (`balance-tooltip.tsx:41`), C-table rows + C-pagination first/middle/last (`/admin/historial-facturacion`, `/admin/estado-cuenta/listado`), C-cards favorite/my-auction (`/admin/favoritos`, `/admin/mis-subastas`); typed states are guest scenarios of T088; states not reachable live (C-toast error/success, C-tooltip bid error, C-loader, C-skeleton, C-search loading, C-table empty/loading) are `componentRender: true`, evidence = their Vitest tests
- [ ] T090 [US2] Create `e2e/parity/shared.parity.spec.ts` with `defineAreaSpec("shared", sharedScenarios)`
- [ ] T091 [US2] Run guest shared captures; fill `parity/shared.md` per `C-*` item
- [ ] T092 [US2] Classify findings in `parity/shared.md`, including the global facts of ui-parity.md §4: fonts (Axiforma missing, R9), rem base 14 vs 16, palette names inverted, error red, breakpoints at 1024 (Tailwind `lg` vs Angular 992), toast position/colors (Angular `MatSnackBar` top dark `_material-theme.scss:41-45` vs sonner top-right `richColors` `app/providers.tsx:16`), top-bar offset (approved)
- [ ] T093 [US2] For every `componentRender` C-* state write its section with the Angular template/SCSS reference and the Vitest evidence
- [ ] T094 [US2] Run owner shared captures (T089; depends on T025) and classify their findings in `parity/shared.md`
- [ ] T095 [P] [US2] RED (if T092 confirms C-search font finding) in `features/layout/__tests__/header-search.test.tsx`: the search input uses the Axiforma font variable (`A/app/layout/components/search/index.component.scss:13`)
- [ ] T096 [US2] GREEN self-host Axiforma via `next/font/local` in `app/layout.tsx` (files copied from the Angular fonts referenced by `ACORE scss/base/_fonts.scss:1-63` into `app/fonts/`, exposed as a CSS variable) and apply it in `features/layout/components/header-search.tsx` until T095 passes
- [ ] T097 [P] [US2] RED (if T092 confirms the toast finding and no earlier spec approved sonner's look — check 002/013 Clarifications first; if approved, record `approved-deviation (earlier-spec)` and mark T097–T098 N/A) in `app/__tests__/providers.test.tsx`: `Toaster` position and theme match Angular (top-center, dark `--bg-black`, `A/app/main/core/services/alert.service.ts:10`)
- [ ] T098 [US2] GREEN `app/providers.tsx` (`:16`) until T097 passes
- [ ] T099 [P] [US2] RED responsive findings at 1024 (and 576/1200): for each component of T092 that switches at a Tailwind breakpoint where Angular switches at 992 (or 576/1200), a test in that component's `__tests__` file asserting the `min-[992px]:` (`min-[576px]:`, `min-[1200px]:`) class tokens (research R9; never redefine global breakpoints)
- [ ] T100 [US2] GREEN replace the breakpoint utilities in exactly those components until T099 passes
- [ ] T101 [P] [US2] RED for each other `open` shared finding (C-header, C-nav, C-mobile-menu/D39, C-footer, C-standalone, C-button, C-input, C-select, C-checkbox, C-error, C-auction-card, C-cards, C-table, C-tabs, C-pagination, C-tooltip, C-loader, C-skeleton, C-banner): one failing test per finding in the existing `__tests__` file of that component (e.g. `features/layout/__tests__/mobile-menu.test.tsx`, `shared/components/__tests__/outlined-field.test.tsx`, `features/auctions/__tests__/auction-card.test.tsx`), path in the finding's `Check` cell
- [ ] T102 [US2] GREEN fix each finding of T101 in its component (`features/layout/components/**`, `shared/components/**`, `components/ui/**`, feature card/table/pager files), status `fixed`
- [ ] T103 [US2] Re-capture fixed shared pairs, write `before→after`; re-run `PARITY_AREA=dialogs` for dialogs whose buttons/fields changed; update ui-parity.md §3/§4; `parity/shared.md` header `0 open`
- [ ] T104 [US2] S2 checkpoint (Conventions) — focused: every test file touched in T095–T103

**Checkpoint**: US2 done — shared components settled; pages can be compared without re-capturing.

---

## Phase 5: User Story 3 — Public pages match Angular at every width (P2) — S3

**Goal**: the 22 public route entries of ui-parity.md §1 match Angular at 1440/1024/768/375 (FR-005) and
nothing scrolls horizontally at 375 (SC-004).

**Independent Test**: `PARITY_AREA=public` captures + SC-004 assertion; `parity/public.md` `0 open`.

- [ ] T105 [P] [US3] RED test-data generator test in `e2e/parity/support/__tests__/test-data.test.ts`: `generateRegisterData(runId)` returns names containing the marker `PARIDAD-031 QA`, an email `parity-031+<runId>@<PARITY_REGISTER_EMAIL_DOMAIN or example.com>`, an 8-digit document number, a 9-digit phone starting with 9, and a password that satisfies `features/register/schemas.ts`; unique per `runId`; the password is never part of any string returned for logging
- [ ] T106 [US3] GREEN `e2e/parity/support/test-data.ts` until T105 passes (generated data lives only in harness config/runtime, never in app code, committed files or chat)
- [ ] T107 [US3] Create content-page scenarios in `e2e/parity/scenarios/public.ts` (full page, guest, masks from ui-parity.md §5): R-home (hero carousel, brands marquee, card dates), R-quienes-somos, R-como-participar (video carousel), R-quiero-vender (each `/quiero-vender/paso/[step]`, reached by `fill` + the step's next button without the final submit; any write is aborted by the guard), R-contacto, R-apoyo-social, R-faq, R-privacidad, R-terminos (API HTML masked, frame compared), R-reclamaciones, R-blog, R-blog-post (post body masked; slug from the QA list), R-registrarse
- [ ] T108 [US3] Add auction-page scenarios to `e2e/parity/scenarios/public.ts`: R-subastas, R-subasta, R-sobre-cerrado, R-sobre-cerrado-uid, R-multiples, R-multiples-uid, R-seminuevos, R-siniestrados, R-del-dia; `{uid}` from the QA lists, countdowns via `freezeClock` or mask, relative-time badges, galleries and promotions masked (§5)
- [ ] T109 [US3] Add `submit` scenarios to `e2e/parity/scenarios/public.ts` (stub + `PARITY_CAPTCHA_PLACEHOLDER`; text fields carry `PARIDAD-031 QA`): `contact` (R-contacto success/error), `complaint` (R-reclamaciones), `want-to-sell` (R-quiero-vender last step), `register` (R-registrarse server-error state by re-submitting the same generated data, and success state) using T106 data
- [ ] T110 [US3] Create `e2e/parity/public.parity.spec.ts` (`defineAreaSpec("public", …)`) asserting `scrollWidth <= innerWidth` at 375 on every route capture (SC-004; a failure is recorded as a `responsive` finding, not a crash)
- [ ] T111 [US3] Run read-only public captures (`PARITY_ALLOW_SUBMIT` empty); fill `parity/public.md` per R-* item
- [ ] T112 [US3] Run submit captures with `PARITY_ALLOW_SUBMIT=contact,complaint,want-to-sell,register` (depends on T026); record the scenario ids and the created QA records' marker in `parity/public.md`
- [ ] T113 [US3] Classify public findings (section order, column count per width, spacing, image sizes, copy, 375 overflow); Angular breakages at a width → `approved-deviation (angular-breakage)` with Angular evidence and `measuredRatio`
- [ ] T114 [P] [US3] RED for each `open` public finding: one failing test per finding in the page's feature `__tests__` (e.g. `features/home/__tests__/`, `features/contact/__tests__/`, `features/auctions/__tests__/`), asserting copy, element presence per width (`useMediaQuery` branches) or class tokens; path in `Check`
- [ ] T115 [US3] GREEN fix each finding of T114 in `features/<module>/components/**` or `app/(public)/**`, no business-behavior change (FR-010; a business gap → `raised-to-owner`)
- [ ] T116 [US3] Re-capture fixed public pairs, `before→after`; SC-004 green at 375 on every public route; `parity/public.md` header `0 open`
- [ ] T117 [US3] S3 checkpoint (Conventions)

**Checkpoint**: public pages done.

---

## Phase 6: User Story 3 — Standalone pages (P2) — S4

**Goal**: auth pages, "gracias" pages and recharge result pages match Angular (the agreed full-screen
standalone layouts stay, FR-009).

**Independent Test**: `PARITY_AREA=standalone`; `parity/standalone.md` `0 open`.

- [ ] T118 [US3] Create scenarios in `e2e/parity/scenarios/standalone.ts`: R-login (default, focus, error via `login-error` with `parity-031@example.invalid`), R-forgot (form, error via `forgot-password` with the invalid email, `/gracias`), R-reset (form, error via `reset-password` invalid token, `/gracias`), R-contacto-gracias, R-reclamaciones-gracias, R-quiero-vender-gracias (each `[type]`), R-registrarse-gracias (each `[type]`), R-recargar-resultado `gracias`/`error` (owner, `private`), C-standalone header on each
- [ ] T119 OWNER (optional) [US3] Provide an address for a forgot-password success capture and a reset link for a reset success capture; without them those states are `componentRender: true`
- [ ] T120 [US3] Create `e2e/parity/standalone.parity.spec.ts` (with the SC-004 assertion)
- [ ] T121 [US3] Run guest + submit standalone captures with `PARITY_ALLOW_SUBMIT=login-error,forgot-password,reset-password` (submit part depends on T026); fill `parity/standalone.md`
- [ ] T122 [US3] Run owner standalone captures (R-recargar-resultado; depends on T025) and fill `parity/standalone.md`
- [ ] T123 [US3] Classify standalone findings; layout differences covered by the agreed standalone layouts → `approved-deviation (standalone-layout)` with the spec reference
- [ ] T124 [P] [US3] RED for each `open` standalone finding in its `__tests__` file (e.g. `features/auth/__tests__/`, `shared/components/__tests__/thanks.test.tsx`, `features/complaints-book/__tests__/complaints-book-thanks.test.tsx`, `features/recharge-balance/__tests__/`)
- [ ] T125 [US3] GREEN fix each finding of T124 in `features/auth/components/**`, `shared/components/thanks.tsx`, `shared/components/standalone-header.tsx`, `app/(standalone)/**`
- [ ] T126 [US3] Re-capture fixed standalone pairs; `parity/standalone.md` header `0 open`
- [ ] T127 [US3] S4 checkpoint (Conventions)

**Checkpoint**: standalone pages done.

---

## Phase 7: User Story 3 — Admin pages (P2) — S5

**Goal**: the 7 admin routes (+ checkout) match Angular with the owner's session; no write leaves.

**Independent Test**: `PARITY_AREA=admin` (owner); `parity/admin.md` `0 open`.

- [ ] T128 [US3] Create owner scenarios (`private: true`) in `e2e/parity/scenarios/admin.ts`: R-perfil (tabs, avatar trigger not opened), R-estado-cuenta (table, pager), R-recargar and `/checkout` (never click pay; Visanet guard), R-recuperar (empty form; error via focus + Tab; filled form via `fill` without sending — D18 itself is captured in S1, T075), R-facturacion (table, pager), R-mis-subastas, R-favoritos (no add/remove); admin live data masked (§5)
- [ ] T129 [US3] Create `e2e/parity/admin.parity.spec.ts` (with the SC-004 assertion)
- [ ] T130 [US3] Run admin captures (depends on T025); committed artifacts are metrics + masked copies only; fill `parity/admin.md`
- [ ] T131 [US3] Classify admin findings in `parity/admin.md`
- [ ] T132 [P] [US3] RED for each `open` admin finding in the module's `__tests__` (`features/profile/`, `features/account-statement/`, `features/recharge-balance/`, `features/recover-balance/`, `features/billing-history/`, `features/my-auctions/`, `features/favorites/`)
- [ ] T133 [US3] GREEN fix each finding of T132 in those modules' components or `app/(admin)/**`
- [ ] T134 [US3] Re-capture fixed admin pairs; `parity/admin.md` header `0 open`
- [ ] T135 [US3] S5 checkpoint (Conventions)

**Checkpoint**: admin pages done.

---

## Phase 8: User Story 3 — Auction rooms (P2) — S6

**Goal**: `/sala-subasta-multiple/{slug}` and `/en-vivo/{uid}` and their dialogs/overlays (D20–D30, D37,
D38) match Angular in the states reachable on QA; component-level renders otherwise (risk K6).

**Independent Test**: `PARITY_AREA=rooms` + room component tests; `parity/rooms.md` `0 open`.

- [ ] T136 OWNER [US3] Provide a QA multiple-room slug and an online auction uid in the needed states (pre-start, live, finished), or confirm none is available (then those states are `componentRender: true`)
- [ ] T137 [US3] Create scenarios in `e2e/parity/scenarios/rooms.ts` (owner; `freezeClock` for countdowns; masks for counters, ranking, lots, gallery per §5): R-sala-multiple (pre-start, live, drawer D37 open, users D26 open, companion D25, gallery D28, exit confirm D27 opened then cancelled), R-en-vivo (pre-start, live, users panel D38, terms D22 shown, never accept); socket guard active (no `bid.create`, no comment frames)
- [ ] T138 [US3] Create `e2e/parity/rooms.parity.spec.ts` (with the SC-004 assertion `scrollWidth <= innerWidth` at 375 on every room capture)
- [ ] T139 [US3] Run room captures (depends on T025, T136); fill `parity/rooms.md`
- [ ] T140 [US3] Record the room dialogs not reachable live (D20, D21, D23, D24, D29, D30 and any state of T136 not available) as `componentRender: true` with the Angular template/SCSS reference and the Vitest evidence from T064–T069
- [ ] T141 [US3] Classify room findings; focus trap/Escape on D37/D38 stay `approved-deviation (accessibility)` (029/030); 029/030 owner-pending QA items are referenced, not duplicated
- [ ] T142 [P] [US3] RED D37/D38 locks and every `open` room finding: `features/multiple-auction-room/components/__tests__/lot-drawer.test.tsx` (D37 478px, backdrop .7 per `ACORE components/auction-modal/`), `features/live-auction/components/__tests__/users-panel.test.tsx` (D38 `A/m/front/live/index.component.html:485`), plus one failing test per other finding in the room's `__tests__`
- [ ] T143 [US3] GREEN fix each finding of T142 in `features/multiple-auction-room/components/**` or `features/live-auction/components/**`
- [ ] T144 [US3] Re-capture fixed room pairs; `parity/rooms.md` header `0 open`
- [ ] T145 [US3] S6 checkpoint (Conventions)

**Checkpoint**: all US3 areas done.

---

## Phase 9: User Story 4 — Parity record close and owner sign-off (P2) — S7

**Goal**: the owner can look up any route, dialog or component and see what was compared, found, fixed or
kept (FR-012, SC-001, SC-002, SC-005–SC-007).

**Independent Test**: pick any item in `parity/README.md`, follow it to its area file, Angular evidence,
status and (if fixed) before/after captures and check file.

- [ ] T146 [US4] Fill `specs/031-paridad-visual-ux/parity/README.md` totals per area (items, pairs, match, fixed, deviations, raised, `0 open`) from the six area headers, plus the sign-off checklist (≥10 routes across areas + all dialogs)
- [ ] T147 [US4] SC-001 cross-check: every `R-*`, `D01–D39` (without D14) and `C-*` id in `specs/_source-maps/ui-parity.md` appears in an area file with 4-width rows or `componentRender: true` (list missing ids with `rg`; fill any gap)
- [ ] T148 [US4] SC-002/SC-005 cross-check: no `open` finding anywhere; every pair >1% is `fixed` (≤1% after) or an approved deviation with `measuredRatio` and a non-empty reference; every `fixed` finding names an existing check file
- [ ] T149 [US4] Update `specs/_source-maps/ui-parity.md` §2 "Suspected mismatch" column to the final status per dialog and §3/§4 to the final state
- [ ] T150 [US4] Quickstart validation Q1–Q6 (quickstart §2) re-run on the final branch; record in `parity/README.md` "Harness validation"
- [ ] T151 [US4] Full quality gate: `npm run lint -- --max-warnings=0`, `npx tsc --noEmit`, `npm test`, `npm run test:coverage` (thresholds unchanged at 80%, SC-007)
- [ ] T152 OWNER [US4] Sign-off SC-006: compare Angular QA and the local build side by side on ≥10 routes and all dialogs using `parity/README.md`; the agent records "signed off" or each new finding in the area files (new findings reopen that area's TDD loop)
- [ ] T153 [US4] Record the final D36 owner decision (T073) and any other `raised-to-owner` item in `parity/README.md` "Owner items"

**Checkpoint**: 031 complete.

---

## Dependencies & Execution Order

### Phase dependencies

- **S0 Setup (T001–T005)** → **S0 Foundational (T006–T036)** → GATE T032 (and T035 if escalated) blocks
  every S1+ capture/compare task. S1 Vitest locks (T037–T073) need only T020 (harness not involved) but run
  in plan order after S0.
- **S1 (US1)** → **S2 (US2)** (dialog-based shared components and buttons inside dialogs) → **S3, S4, S5**
  (pages compared after shared components settle) → **S6** (needs S1 + S2) → **S7 (US4)**.
- Inside each slice: scenarios → spec → captures → classification → RED → GREEN → re-capture → checkpoint.

### Owner dependencies (only the listed tasks wait)

| OWNER task | Blocks only |
| --- | --- |
| T024 QA branch | T030 calibration run |
| T025 storageState files | owner captures T080, T094, T122, T130, T139 |
| T026 captcha placeholder | submit captures T112, T121 |
| T035 escalation decision (only if triggered) | every S1+ capture task |
| T073 D36 decision | T153 record (not S1 close) |
| T119 forgot/reset success inputs (optional) | success-state captures in T121 |
| T136 QA room/auction states | T139 |
| T152 sign-off | feature close |

Guest captures (T077, T091, T111, T121 read-only part) never wait for T025.

### Within each RED/GREEN pair

RED must fail on the current code for the stated reason before GREEN starts; assertions that already pass
are kept as locks (contracts/dialog-behavior.md). A GREEN that breaks another test is not done.

---

## Parallel Example: User Story 1

```bash
# RED tests touch different files and can be written in any order:
Task: "T043 RED D01/D02 in features/auctions/__tests__/preoffer-footer.test.tsx"
Task: "T045 RED D03 in features/auctions/__tests__/no-credit-dialog.test.tsx"
Task: "T049 RED D05 in features/auctions/__tests__/terms-dialog.test.tsx"
Task: "T060 RED D15/D16/D17 backdrop tests"
```

---

## PR slices / execution plan (single branch `031-paridad-visual-ux`)

No slice branches and no worktrees (spec Clarification, FR-016). One Haiku agent at a time executes one
chunk, commits it as work units (tests with code, conventional commits), runs the chunk's checkpoint and
hands off. A chunk never starts while an OWNER task it depends on is pending; the agent stops and reports.

| Chunk | Slice | Tasks | ~Lines | Gate / owner | Depends on |
| --- | --- | --- | --- | --- | --- |
| C01 | S0 setup + pure modules | T001–T013 | 450 | — | — |
| C02 | S0 harness runtime | T014–T020 | 350 | — | C01 |
| C03 | S0 record, calibration | T021–T036 | docs + 200 | **GATE T032**; OWNER T024–T026, T035? | C02 |
| C04 | S1 primitives | T037–T042 | 250 | — | C03 (T020) |
| C05 | S1 dialogs A | T043–T058 | 400 | — | C04 |
| C06 | S1 dialogs B | T059–T073 | 400 | OWNER T073 (record only) | C05 |
| C07 | S1 captures + close | T074–T087 | 250 + docs | GATE T032; OWNER T025 for T080 | C06 |
| C08 | S2 captures + suspects | T088–T100 | 300 + docs | OWNER T025 for T094 | C07 |
| C09 | S2 findings + close | T101–T104 | per findings | — | C08 |
| C10 | S3 public | T105–T117 | 300 + docs | OWNER T026 for T112 | C09 |
| C11 | S4 standalone | T118–T127 | 200 + docs | OWNER T025/T026, T119 optional | C09 |
| C12 | S5 admin | T128–T135 | 200 + docs | OWNER T025 | C09 |
| C13 | S6 rooms | T136–T145 | 250 + docs | OWNER T025, T136 | C07, C09 |
| C14 | S7 close + sign-off | T146–T153 | docs | OWNER T152 | C10–C13 |

Run order: C01 → C02 → C03 → C04 → C05 → C06 → C07 → C08 → C09 → C10 → C11 → C12 → C13 → C14.

---

## Implementation Strategy

### MVP first (US1)

1. C01–C03: harness, record skeleton, calibration `threshold-ok` (GATE T032).
2. C04–C07: dialog primitives and per-dialog fixes locked by B1–B10, captures, `parity/dialogs.md` `0 open`.
3. **Stop and validate**: dialogs behave like Angular (SC-003) — the highest-risk drift (money-related gates).

### Incremental delivery

S2 shared components → S3 public → S4 standalone → S5 admin → S6 rooms → S7 record close; each slice ends
green (checkpoint) with its area file at `0 open`.

---

## Notes

- `[P]` = different files, no dependency on an incomplete task; agents still run sequentially.
- Findings beyond the suspects are unknown until captured: the "RED for each open finding" / "GREEN fix
  each finding" tasks are executed once per finding, each finding getting its own failing test first.
- A business-behavior gap found during any slice is `raised-to-owner`, never fixed here (FR-010).
- Approved deviations (accessibility, specs 001–030 approvals, standalone layouts) are never reverted
  (FR-009).
