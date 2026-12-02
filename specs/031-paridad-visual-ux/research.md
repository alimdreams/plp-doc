# Research: Visual and UX parity with the Angular app

Phase 0 of [plan.md](./plan.md). Every NEEDS CLARIFICATION of the Technical Context is resolved here.
Inventory evidence lives in [`specs/_source-maps/ui-parity.md`](../_source-maps/ui-parity.md) (routes,
dialogs, shared components, global styles, volatile regions).

## Sources read

- `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/devIndicators.md`
  (the dev indicator is drawn on screen; `false` hides it but errors still surface → capture against
  `next start`, not `next dev`).
- `node_modules/next/dist/docs/01-app/01-getting-started/13-fonts.md` (`next/font/google` self-hosts the
  font at build; no request to Google at runtime).
- Next build artifact: `.next/**/server-reference-manifest.json` maps each Server Action id to
  `{ exportedName, filename }` (inspected on the existing dev build, e.g.
  `addFavorite`/`submitSealedOffer` in `features/auctions/actions.ts`).
- `playwright.config.ts`, `e2e/support/live-auction.ts`, `e2e/support/room-live.ts` (opt-in live
  pattern, storageState loader, `forbidBids`, `guardQaChannel`), `specs/029-sala-subasta-multiple/quickstart.md`
  §2.1 and `specs/030-subasta-en-vivo/quickstart.md` §2 (owner session export).
- `env.example`, `env.local.example`, Angular `src/environments/environment.qa.ts:3,6-8`,
  `environment.prod.ts:3,7`, `angular.json:98-102`, Angular `package.json:59` (`ng-recaptcha` 13.2.1).
- `shared/components/recaptcha.tsx`, `features/*/schemas.ts` and `lib/submit-payload.ts` (captcha
  token path), `components/ui/dialog.tsx`, `features/auctions/components/dialogs/alert-dialog.tsx`.
- Specs 001–030 Clarifications and research (approved deviations, `ui-parity.md` §1–§4 cite them).

## R1 — Capture and comparison tool

- **Decision**: Playwright `@playwright/test` 1.63.0 (installed; Chromium `chromium-1243` already in
  `~/Library/Caches/ms-playwright`) captures both apps; **pixelmatch 7.2.0** + **pngjs 7.0.0** (+
  `@types/pngjs` 6.0.5) compare the PNGs in a small pure module (`e2e/parity/support/compare.ts`).
  New dev dependencies, exact versions pinned (no caret): `pixelmatch@7.2.0` (2026-04-29, ESM, ships
  types), `pngjs@7.0.0` (2023), `@types/pngjs@6.0.5`.
- **Rationale**: the spec needs the *measured* ratio for every pair (record cells, calibration, FR-015),
  not only pass/fail. Playwright's `toHaveScreenshot`/`toMatchSnapshot` uses the same pixelmatch
  algorithm internally but reports the ratio only on failure, its comparator is not exported
  (`playwright-core` exports only `.`, `./lib/bootstrap`, `./lib/coreBundle`, `./lib/utilsBundle`), and
  its baseline model (committed snapshot of the same app) does not fit a cross-app compare where the
  Angular capture of the same run is the baseline. pixelmatch is ~150 lines, zero runtime deps beyond
  pngjs, and its options (`threshold`, `includeAA`) are the ones Playwright uses. 7.2.0 is chosen over
  8.0.0 (2026-10-06, new major) to avoid an untested major.
- **Alternatives**: `toHaveScreenshot` with a shared `snapshotPathTemplate` (Angular run writes
  baselines, Next run asserts) — rejected: no ratio on pass, needs two runs, baselines drift with QA
  data. `odiff-bin` — rejected: native binary download, no gain at this size. Manual visual review —
  rejected by Clarification (automated, ≤1%).

## R2 — Which Next build is captured

- **Decision**: `npm run build && npx next start -p 3100` with `NEXT_PUBLIC_API_URL` and
  `NEXT_PUBLIC_SOCKET_URL` exported to the QA values (as `env.example:2,20`). Own config
  `playwright.parity.config.ts` (webServer = that command, `reuseExistingServer: true`, `workers: 1`).
  The default `playwright.config.ts` gets `testIgnore: "**/parity/**"`.
- **Rationale**: `next dev` draws the dev indicator and may show the error overlay (devIndicators doc),
  compiles routes lazily (first capture slower/unstable) and serves unminified CSS; the production server
  is what the owner compares in QA. Port 3100 keeps the developer's `next dev` on 3000 untouched.
- **Alternatives**: `devIndicators: false` in `next.config.ts` — rejected: changes app config for a test
  concern and the overlay still appears on errors.

## R3 — Reference URLs

- **Decision**: Angular reference = `https://qa.pasalaposta.com` (the Angular QA frontend, a copy of
  production per Clarification); Next data = `https://qa-api.pasalaposta.com/api` and
  `wss://qa-api.pasalaposta.com/ws`, the same API Angular QA calls (`environment.qa.ts:3,8`). Supplied as
  `PARITY_ANGULAR_URL` (not hard-coded); the harness refuses production hosts (`www.pasalaposta.com`,
  `pasalaposta.com`, `api.pasalaposta.com`, from `environment.prod.ts:3,7` and `index.html:16`).
- **Evidence**: the Angular repo has no frontend host config (no deploy files; only API URLs). The QA
  frontend host appears in this repo's earlier live comparisons: `specs/001-pagina-inicio/research.md:152`,
  `specs/002-layout-compartido/research.md:258,354`, `specs/028-multiple-terms-conditions/research.md:31`,
  `app/globals.css:8`, `features/layout/components/nav-menu.tsx:15`.
- **Owner action**: the owner confirmed `https://qa.pasalaposta.com` is the Angular QA app (2026-11-03);
  which branch it runs is still to confirm. The local Angular checkout is `feature/live` @ `9cffef03` (2026-10-12); if QA runs another
  commit, the **running QA app wins** for captures and the source file:line is re-checked against it
  (risk K1 in plan).

## R4 — Authenticated captures without the agent typing passwords

- **Decision**: two Playwright storageState files produced **by the owner**, once per session lifetime:
  `npx playwright open --save-storage=<abs path> <origin>/auth/login` opens a headed browser, the owner
  logs in (and solves the captcha) by hand, closes the window, `chmod 600`. One file for Angular QA
  (its session lives in localStorage, captured under `origins`) and one for the local Next build
  (`plp_session`, `plp_signed_in` cookies). Paths in `PARITY_ANGULAR_STATE` / `PARITY_NEXT_STATE`,
  outside the repo (`$HOME/.config/plp-fend/`) or under the already git-ignored `e2e/.auth/`. Fallback:
  029 quickstart §2.1 Option A (copy cookies from the owner's Chrome by hand).
- **Rationale**: reuses the 029/030 decision and loader shape (`loadLiveStorageState` /
  `loadRoomStorageState`: read-only, fails loudly on a malformed file). The agent never sees or types a
  password; without the files `owner` scenarios **skip** and never attempt a login.
- **Alternatives**: driving the owner's live Chrome through the Chrome extension — rejected for the
  automated compare (different browser build, DPR and profile state than the Angular capture; breaks
  "same browser"); kept only for the owner's manual sign-off (SC-006). Test accounts for logged-in captures —
  rejected (the owner session is used); test accounts are created only by the QA registration flow
  (owner decision 2026-11-03).
- **Privacy**: authenticated captures (name, DNI, balance, email) are marked `private`; their PNGs stay in
  the git-ignored `e2e/.parity-private/` and only metrics + a masked copy are committed.

## R5 — Writes: what the harness may and may not send

### Environment assumption (owner update, 2026-11-03)

The QA backend has the **captcha check disabled**: any placeholder string sent as the `recaptcha` field
is accepted. The harness uses it to submit the form flows on QA and reach their success ("gracias") and
error states.

Guards on that assumption:

1. The placeholder comes **only** from the harness config `PARITY_CAPTCHA_PLACEHOLDER` (owner-provided).
   It is never hard-coded and never added to app code, env examples or committed files; without it
   every `submit` scenario skips.
2. App code is not changed: the token still flows through the real widget path.
   - Next: `shared/components/recaptcha.tsx` renders the v2 widget via
     `https://www.google.com/recaptcha/api.js?render=explicit&hl=es` and hands the token to the form
     through `onChange` → `setValue("recaptcha", token)` (`features/auth/components/login-form.tsx:108-112`,
     `features/register/components/register-form.tsx:387`, contact/complaints/want-to-sell forms) →
     Server Action payload (`features/contact/lib/submit-payload.ts:30`,
     `features/complaints-book/lib/submit-payload.ts:48`, `features/want-to-sell/lib/submit-payload.ts:55`,
     `features/register/lib/submit-payload.ts:63`, `core/auth/api.ts:44` `{ email, password, recaptcha }`).
   - Angular: `ng-recaptcha` 13.2.1 loads the same Google script with `render=explicit&onload=<cb>`.
   - **How the harness supplies it**: `page.route("https://www.google.com/recaptcha/api.js*")` fulfils a
     small stub script (`e2e/parity/support/recaptcha-stub.ts`) that defines `window.grecaptcha`
     (`ready`, `render`, `reset`, `getResponse`), calls the `onload` callback named in the query string
     when present (Angular), and invokes the widget `callback` with the placeholder when the scenario
     clicks the widget container. The stub is installed **only** in `submit` scenarios; read-only
     scenarios load the real widget and mask its iframe.
   - This replaces a third-party browser widget, not the app's HTTP client, `fetch` or server data
     layer: the real Server Action / Angular service still posts to the real QA API (constitution IV,
     VII hold).
3. Allowed form kinds are listed per run in `PARITY_ALLOW_SUBMIT` (default empty → nothing submitted):

   | SubmitKind | Next path (Server Action `exportedName` / file) | Angular endpoint (browser → QA API) | Notes |
   | --- | --- | --- | --- |
   | `contact` | `features/contact/actions.ts` | contact form POST | text fields carry `PARIDAD-031 QA` |
   | `complaint` | `features/complaints-book/actions.ts` | complaints POST | idem; creates a QA claim record |
   | `want-to-sell` | `features/want-to-sell/actions.ts` | want-to-sell POST | idem |
   | `login-error` | `features/auth/actions.ts` | `POST /auth/` | only with a non-existent email `parity-031@example.invalid`; success state comes from the owner session |
   | `forgot-password` | `features/auth/actions.ts` | forgot-password POST | error state with the invalid email; success state only with an owner-named address |
   | `reset-password` | `features/auth/actions.ts` | reset POST | error state (invalid token); success only with an owner-provided reset link |
   | `register` | `features/register/actions.ts` | register POST | allowed on QA with generated test data (owner decision 2026-11-03); creates a QA-only account; still opt-in per run via `PARITY_ALLOW_SUBMIT` |

   Exact endpoint paths and action names are filled in the harness task from the Angular services and the
   build manifest; the table above is the allowlist shape.
4. **Never sent, in any scenario**: bids (`bid.create` frames; sealed offer `submitSealedOffer`;
   pre-offer), payments and recharges (Visanet checkout, `features/recharge-balance/actions.ts`
   writes), recover-balance requests, live and result comments (`.../comment`), profile writes,
   favorites add/remove, visit reservations (`reserveVisit`), logout (`logout` would end the owner's
   session). Guards in [contracts/capture-harness.md](./contracts/capture-harness.md) "Guards" enforce this
   fail-closed: Angular non-GET to the QA API outside the allowlist is aborted; Next Server Action POSTs
   are resolved via `server-reference-manifest.json` and aborted unless `exportedName` is in the read
   allowlist (`retry*`, `loadMore*` and other reads, listed in the harness task) or the scenario's
   allowed SubmitKind; socket frames other than the rooms' subscribe/ping fail the test.
- **Rationale**: owner update permits reaching success/error states; FR-011 still forbids offers,
  payments, comments and messages to bidders. Contact/complaint/want-to-sell submissions are QA records
  the owner authorized; the marker lets QA staff discard them.

## R6 — Calibration and the 1% threshold

- **Decision**: before slice 1, `calibration.parity.spec.ts` captures **`/preguntas-frecuentes`** (text
  heavy, static), **`/quienes-somos`** (images + text) and **`/auth/login`** (standalone, form) at the four
  widths: (a) Angular twice, (b) Next twice, (c) Angular vs Next. pixelmatch options: `threshold: 0.1`,
  `includeAA: false` (antialiased pixels not counted), masks applied.
- **Pass rule** (`threshold-ok`): self-noise (a)/(b) must be ≤ 0.1% (0.001) and the cross ratio (c)
  ≤ 1% (0.01); (c) is also recorded as the baseline noise of the setup.
- **Escalation when the pass rule fails** (self-noise > 0.001, or cross ratio > 0.01 with text regions
  identical in content but rasterized differently), in order, each step recorded in
  `parity/calibration.md`:
  1. Prove same conditions: same Chromium build, `deviceScaleFactor: 1`, `document.fonts.check("16px
     Rubik")` true in both, no pending images, `reducedMotion`.
  2. Font source: Angular self-hosts the Rubik variable TTF (`@core/scss/base/_fonts.scss:65-80`), Next
     uses `next/font/google` (`app/layout.tsx:1,6-9`). A glyph-level difference is a real **visual
     finding** (C-fonts), fixed by self-hosting the same file in Next via `next/font/local` — not by
     tuning the threshold.
  3. If noise persists with identical font files: compare text-dense sections with `threshold: 0.2`
     (Playwright's default) and record the change.
  4. Still above 1%: stop and raise to the owner with the measured numbers (options: per-area threshold,
     or section-level clips). The threshold is never raised silently.
- **Alternatives**: SSIM/perceptual diff — rejected: the Clarification fixes "pixels different ≤ 1%".

## R7 — Records, captures and storage

- **Decision**: per [contracts/parity-record.md](./contracts/parity-record.md): inventory in
  `specs/_source-maps/ui-parity.md`; record in `specs/031-paridad-visual-ux/parity/<area>.md` (dialogs,
  shared, public, standalone, admin, rooms) + `README.md` + `calibration.md`; PNG triples and
  `metrics.json` under `parity/captures/<area>/`. PNGs are compressed by pngjs defaults; full-page
  captures at 1440 are kept only for fixed or deviating pairs (matching pairs keep metrics only) to bound
  repository size.
- **Rationale**: reuses the `_source-maps` convention of specs 015–030; one file per area = one slice.

## R8 — Initial dialog inventory (P1)

Full table D01–D39 with Angular open-call `file:line`, config (`width`, `maxWidth`, `disableClose`,
`panelClass`, `backdropClass`, `autoFocus`, `hasBackdrop`), Next component `file:line`, Next dismiss rules
and width: [`ui-parity.md` §2](../_source-maps/ui-parity.md#2-dialogs). Summary of what it shows (code
reading; captures confirm):

- 52 `MatDialog.open` call sites, 13 dead; 35 dialog entries (D01–D36 without D14: 33 with a Next
  dialog, D35 a toast, D36 not migrated) + 3 custom overlays (D37–D39) = 38 items. No
  `MAT_DIALOG_DEFAULT_OPTIONS`: Material defaults everywhere.
- **Systemic, primitive-level** (fix once, every user re-checked):
  - S-1 `AlertDialog` defaults `width=400`, `dismissible=true`
    (`features/auctions/components/dialogs/alert-dialog.tsx:45-47`), but almost every Angular
    `AppAlertDialog` call is `width: '375px', disableClose: true` (e.g.
    `A/m/front/auctions/pages/online/single/index.component.ts:435-437`, verified). Affects D01–D04,
    D07, D08, D11.
  - S-2 `AlertDialog` layout differs from `ACORE components/alert-dialog/`: Angular has a 30×5 `.line`
    in `--bg-brand2`, centered `--txt-secondary` body and full-width stacked buttons; Next has no line,
    left-aligned body, inline right-aligned pills (`alert-dialog.tsx:72-89`). Affects every AlertDialog
    user.
  - S-3 Base UI `DialogOverlay` default is `bg-black/10` + `backdrop-blur-xs`
    (`components/ui/dialog.tsx:33`); Angular forces `rgba(0,0,0,.6)` with no blur
    (`ACORE scss/base/_global.scss:850-852`, verified). Affects D15, D17–D19, D34 and any dialog without
    `overlayClassName`; D16 (.32), D23/D24 (.32), D28 (.7) differ explicitly.
  - S-4 `DialogContent` close button accessible name is English "Close" (`components/ui/dialog.tsx:77`).
    Copy finding; Spanish "Cerrar" (approved accessibility deviation keeps the name, copy must be
    Spanish).
  - S-5 Angular `.cdk-overlay-pane { margin-top: 8px }` (`ACORE scss/base/_general.scss:13-15`) shifts
    every dialog 8px down; Next has none.
  - S-6 panelClass responsive rules (`social-support-modal`, `modal-reservation`,
    `modal-live-full-width`, `modal-full-swiper`, `sw-socket`) make several dialogs full screen or
    centered-title below a breakpoint; Next mostly keeps a centered card (D05, D06, D09, D22, D32).
- **Per-dialog suspects**: D04 and D07 lack Angular's "Cancelar"; D05 width 900 vs 700; D10 375 vs 500;
  D31 500 vs 400 and centered title; D34 800 vs 768; D01 guest copy "Antes de realizar una preoferta
  debes inciar sesión o crear una cuenta." (typo kept verbatim, FR-006) not found in Next.
- **Approved / not to change**: D35 register error is a toast (013 spec US3.4); sealed "Confirmar
  oferta" and sealed alerts replacing `window.alert` (016 FR-024); focus trap/Escape added on D37/D38
  panels (029/030 accessibility); D30/D29/D21 already match (`multiple-auction-room.md:478,481`).
- **Raise to owner**: D36 `ProfileRequiredModal` ("Completa tus datos", shown after login when
  `missing_fields`) is not migrated (`specs/014-auth-login/research.md:70-73`) — a business-behavior
  gap (FR-010), not fixed by this feature.
- **Decision for the fix shape**: change the `AlertDialog` defaults to Angular's dominant config
  (`width=375`, non-dismissible) and its layout to the `AppAlertDialog` template, and pass the exceptions
  explicitly (D31 500 dismissible, D33 400 dismissible, D20 500 blur, D27 300). Change the
  `DialogOverlay` default to `bg-black/60` without blur, keeping `overlayClassName` for the explicit
  exceptions. Each change is locked by dialog tests B1–B10 ([contracts/dialog-behavior.md](./contracts/dialog-behavior.md))
  written first; the D01 capture at calibration confirms the target before the default changes
  (015 research called 400 "production's", so the live QA capture arbitrates).

## R9 — Breakpoints, fonts and other systemic suspects

From `ui-parity.md` §4 (code reading, captures confirm):

- Tailwind default breakpoints (640/1024/1280) vs Angular's (576/992/1200/1400). Components using plain
  `sm:`/`lg:`/`xl:` switch layout at different widths; the four capture widths (1440/1024/768/375) hit
  1024 exactly, where Tailwind `lg` turns on and Angular `lg` (992) is already on — expect responsive
  findings at 1024. Fix per component with arbitrary `min-[992px]:` (pattern already used, e.g. 027), not
  by redefining global breakpoints (would shift every ported page at once).
- Axiforma not loaded in Next (Angular search `A/app/layout/components/search/index.component.scss:13`).
- Angular rem base 14px vs Tailwind 16px: sizes copied as rem may be 14% off.
- Toasts: Angular snackbar top-center dark vs sonner top-right `richColors` (`app/providers.tsx:16`).
- Angular top-bar countdown strip not ported (approved, 002): Angular desktop pages are taller; the strip
  is masked and the record notes the vertical offset as approved.

## R10 — Regression locks

- **Decision**: every fix gets a Vitest + RTL test written first (constitution VII): dialog behavior per
  [contracts/dialog-behavior.md](./contracts/dialog-behavior.md); shared components assert classes/tokens,
  copy and state rendering; width-dependent JS branches via `useMediaQuery`. Pixel parity stays an
  **opt-in** suite (needs QA and the owner's session), re-runnable per area; it is never a CI gate.
  SC-004 (no horizontal scroll at 375) is asserted inside each route capture.
- Harness pure modules (`settings`, `compare`, guard rule tables, recaptcha stub URL parsing) get Vitest
  tests in a new Vitest project `parity-harness` (`include: ["e2e/parity/support/__tests__/**"]`,
  `environment: "node"`), since the default projects exclude `e2e`.
- **Alternatives**: committed `toHaveScreenshot` baselines of Next alone — rejected (QA data drift; no
  Angular reference in CI).
