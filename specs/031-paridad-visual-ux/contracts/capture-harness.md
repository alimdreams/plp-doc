# Contract: parity capture harness

The harness is an **opt-in** Playwright suite (never CI, never production) that captures the same scenario
in the Angular QA app and in the local Next build wired to the QA API, then compares the pair pixel by
pixel. Decisions and rationale: [research.md](../research.md) R1–R7. Entities:
[data-model.md](../data-model.md).

## Files

| Path | Role |
| --- | --- |
| `playwright.parity.config.ts` | Own config: `testDir: e2e/parity`, one `chromium` project, `workers: 1`, `retries: 0`, webServer `{ command: "npm run build && npx next start -p 3100", url: "http://localhost:3100", reuseExistingServer: true }` (`npm run start` alone would bind :3000; never `next dev`, research R2). |
| `e2e/parity/support/settings.ts` | Env parsing + opt-in gate (below). Pure; Vitest-tested. |
| `e2e/parity/support/capture.ts` | `captureScenario(page, app, scenario, width)` → PNG. |
| `e2e/parity/support/compare.ts` | `comparePngs(a, b, opts)` → `{ diffPixels, diffRatio, sizeMismatch, diffPng }` (pixelmatch). Pure; Vitest-tested with real PNG buffers. |
| `e2e/parity/support/guards.ts` | Network/socket guards (below). Rule tables are pure and Vitest-tested. |
| `e2e/parity/support/recaptcha-stub.ts` | The Google reCAPTCHA script stub (research R5). |
| `e2e/parity/scenarios/<area>.ts` | Declarative `CaptureScenario[]` per area. |
| `e2e/parity/<area>.parity.spec.ts` | One spec per area: for each scenario × width, capture both, compare, write PNGs + `metrics.json`. |
| `e2e/parity/calibration.parity.spec.ts` | Calibration (research R6). |

The suite is excluded from the default `playwright.config.ts` (`testIgnore: "**/parity/**"`) and from
Vitest's `e2e` exclusion already in place; only `e2e/parity/support/**` pure modules have unit tests under
`e2e/parity/support/__tests__/` run by a Vitest include added for them.

## Environment

| Variable | Required | Meaning |
| --- | --- | --- |
| `E2E_PARITY` | yes (`1`) | Opt-in gate; without it every parity test is skipped. |
| `PARITY_ANGULAR_URL` | yes | Angular QA origin (research R3). Must be `https:` and its host must not be the production host list in `settings.ts`. |
| `PARITY_NEXT_URL` | no | Default `http://localhost:3100`. Must be `localhost`/`127.0.0.1`. |
| `NEXT_PUBLIC_API_URL` | yes (build **and** runner) | Must be `https://qa-api.pasalaposta.com/api`. Exported both where the build runs and in the shell that runs `playwright test`: `settings.ts` checks the runner env and refuses any other value (also when the server is reused). |
| `NEXT_PUBLIC_SOCKET_URL` | yes (for the build) | `wss://qa-api.pasalaposta.com/ws` (research R2, R3). |
| `PARITY_ANGULAR_STATE` / `PARITY_NEXT_STATE` | for `owner` scenarios | Absolute paths to the owner's exported storageState files (research R4). Missing → `owner` scenarios skip, never fail, never log in. |
| `PARITY_CAPTCHA_PLACEHOLDER` | for `submit` scenarios | The placeholder token QA accepts (owner update, research R5). Missing → `submit` scenarios skip. Never hard-coded, never in app code. |
| `PARITY_AREA` / `PARITY_ONLY` | no | Filter by area / scenario id. |
| `PARITY_ALLOW_SUBMIT` | no | Comma list of `SubmitKind` the owner allows for this run; default empty → no form is submitted. `register` is allowed on QA with generated test data (owner decision 2026-11-03) but, like every kind, only when listed for the run. |
| `PARITY_REGISTER_EMAIL_DOMAIN` | no | Domain of the generated registration emails (`parity-031+<runId>@<domain>`); default `example.com`. Used only by `register` scenarios (tasks T105). |

Typing (`fill`) without submitting is allowed in any scenario (owner decision 2026-11-03, data-model
CaptureScenario `steps`); the guards below are what keeps writes from leaving.

## Capture settings (identical in both apps)

- Browser: bundled Playwright Chromium 1.63 (`chromium-1243`), headless, `deviceScaleFactor: 1`,
  `locale: "es-PE"`, `timezoneId: "America/Lima"`, `colorScheme: "light"`, `reducedMotion: "reduce"`.
- Viewport: width ∈ {1440, 1024, 768, 375}, height 900 (375 → 812). Full-page captures for pages; dialogs
  and components are clipped to their element.
- Before the shot: `document.fonts.ready`, network idle for 500 ms, every `<img>` `complete`; scroll to
  top. Volatile regions are **masked by default**. Only scenarios flagged `freezeClock` call
  `page.clock.setFixedTime(<same Lima instant in both apps>)` before navigation, so a countdown or date
  renders the same digits in both (Date only; timers keep running, so session/token logic is untouched).
- `page.screenshot({ animations: "disabled", caret: "hide", scale: "css", mask, maskColor: "#FF00FF" })`.
  Masks: the scenario's per-app selectors plus the global ones (cookie banners, chat widgets, GTM
  overlays). Swiper/carousels: stopped at slide 0 via a scenario `step` or masked.
- The Next build sets no dev overlay (production server; research R2).

## Guards (fail closed)

Installed on every page before navigation; a violation aborts the request and fails the test in
`afterEach`.

1. **Host guard**: any request to a host outside {Angular QA origin, `localhost:3100`,
   `qa-api.pasalaposta.com`, static/CDN hosts the apps already load (fonts, images, GTM/reCAPTCHA scripts
   by GET)} is aborted. `wss://` only to `qa-api.pasalaposta.com`.
2. **Write guard (browser → QA API, Angular)**: every non-`GET`/`HEAD`/`OPTIONS` request to
   `qa-api.pasalaposta.com` is aborted unless the scenario's `submit` kind is in `PARITY_ALLOW_SUBMIT` and
   the path is that kind's allowlisted endpoint (research R5 table), or the endpoint is in the read-style
   allowlist (a non-GET that only reads, such as a search fired while typing; each entry carries its
   Angular service `file:line`).
3. **Server Action guard (browser → Next)**: every `POST` carrying a `next-action` header is resolved
   against the build's `server-reference-manifest.json` (`exportedName`, `filename`). Allowed: the
   read-only actions allowlist (research R5) and, for an allowed `submit` scenario, that kind's action.
   Unknown ids, `logout`, favorites, sealed offer, visit reservation, recharge, recover-balance, profile
   writes and comments are aborted.
4. **Route Handler guard (browser → Next `/api/**`)**: non-`GET` requests are aborted except the
   read-style handlers in the allowlist (`allowed`, `channel`, `live-channel`, `viewer`, `visit` as the
   apps already call them on page view). `.../comment` is always aborted.
5. **Socket guard**: reuse `forbidBids` (e2e/support/live-auction.ts) and extend it to comment frames;
   any outbound frame other than the rooms' own subscribe/ping frames fails the test.
6. **Payments**: any request to `*.vnforapps.com` other than the checkout script `GET` is aborted; no
   scenario clicks the pay button.
7. **Analytics**: GA/GTM collection beacons are aborted (keeps QA analytics clean; scripts still load).

## Outputs

`specs/031-paridad-visual-ux/parity/captures/<area>/<scenarioId>@<width>.{angular,next,diff}.png` and
`.../<area>/metrics.json` (array of CapturePair). PNGs of authenticated screens are **not committed**
when they show personal data (name, DNI, balance, email): those scenarios set `private: true`, their PNGs
go to the git-ignored `e2e/.parity-private/<area>/` and only the metrics + a masked copy are committed:
`captures/<area>/<scenarioId>@<width>.{angular,next}.masked.png`, the same shot re-taken with the
scenario's `privateMasks` added (data-model CaptureScenario). Retention (research R7): full-page pairs
that match keep metrics only; PNGs are kept for pairs that differ or are fixed (before/after).

## Exit codes

A pair above 1% does **not** fail the parity run (it is a finding to classify); the run fails only on a
guard violation, a missing selector, a navigation error, or an unreadable storageState.
