# Parity — Calibration

Status: complete (T030). Measured: R-faq, R-quienes-somos, R-login at 1440, 1024, 768, 375. D01 moved to an owner capture (`D01.terms-gate`, skipped without the owner storageState; see [dialogs.md](./dialogs.md)).
Captured: 2026-11-03 · Next 215e336 + working tree (harness fixes below) · Angular QA https://qa.pasalaposta.com · Next local `next start -p 3100` with `NEXT_PUBLIC_API_URL=https://qa-api.pasalaposta.com/api`
Deployed QA commit: owner (T024) — Angular QA deploys branch `main` @ 0d0902b6, which contains `feature/live` @ 9cffef03 (15 commits ahead, 0 behind; `git diff origin/main feature/live -- src` is empty). Angular file:line references stay valid. The running QA app is the reference.

Method: [research R6](../research.md), with the gate below. Per route × width: Angular twice and Next
twice (self-noise), Angular vs Next (cross ratio), and Next again with Angular's Rubik TTF served for
every `next/font` file (cross ratio with the same font). pixelmatch `threshold: 0.1`, `includeAA: false`.
Calibration PNGs (both captures per app, the same-font Next capture and the cross diff) stay local in
the git-ignored `e2e/.parity-private/calibration/`; they are evidence for this gate, not part of the record.

## Gate

The gate proves the **harness is fair**, not that the calibration routes already match. The calibration
routes are real pages and can differ for real; those differences are findings of their area (below).

`threshold-ok` on a row when:

1. self-noise ≤ 0.001 in both apps (each app captured twice is pixel-stable), and
2. font share ≤ 0.01, where font share = cross ratio − cross ratio with the same font (the pixels the
   font source alone accounts for: Next `next/font/google` vs Angular's self-hosted
   `Rubik-VariableFont.ttf`, `ACORE scss/base/_fonts.scss:67-73`).

The 1% pair threshold of FR-014 is unchanged; nothing is raised. Compared with the original R6 rule the
gate no longer caps the raw cross ratio of the calibration routes, because a capped cross ratio cannot
tell harness noise from a real difference. Font/AA floor measured here: **0.00%** (font share on every
row), and the cross ratio on pages with identical layout is 0.00–0.03% (R-login). Implemented in
`e2e/parity/support/calibration.ts` (`decideCalibration`, `fontShare`).

## CalibrationResult

| Route | Width | selfNoiseAngular | selfNoiseNext | crossRatio | crossSameFont | fontShare | decision |
| --- | --- | --- | --- | --- | --- | --- | --- |
<!-- calibration:rows:start -->
| R-faq | 1440 | 0.00% | 0.00% | 0.06% | 0.06% | 0.00% | threshold-ok |
| R-faq | 1024 | 0.00% | 0.00% | 0.14% | 0.14% | 0.00% | threshold-ok |
| R-faq | 768 | 0.00% | 0.00% | 0.20% | 0.20% | 0.00% | threshold-ok |
| R-faq | 375 | 0.00% | 0.00% | 0.48% | 0.48% | 0.00% | threshold-ok |
| R-quienes-somos | 1440 | 0.00% | 0.00% | 18.44% | 18.44% | 0.00% | threshold-ok |
| R-quienes-somos | 1024 | 0.00% | 0.00% | 21.82% | 21.82% | 0.00% | threshold-ok |
| R-quienes-somos | 768 | 0.00% | 0.00% | 0.17% | 0.17% | 0.00% | threshold-ok |
| R-quienes-somos | 375 | 0.00% | 0.00% | 0.41% | 0.41% | 0.00% | threshold-ok |
| R-login | 1440 | 0.00% | 0.00% | 0.01% | 0.01% | 0.00% | threshold-ok |
| R-login | 1024 | 0.00% | 0.00% | 0.03% | 0.03% | 0.00% | threshold-ok |
| R-login | 768 | 0.00% | 0.00% | 0.00% | 0.00% | 0.00% | threshold-ok |
| R-login | 375 | 0.00% | 0.00% | 0.00% | 0.00% | 0.00% | threshold-ok |
<!-- calibration:rows:end -->

## Escalation steps (R6)

1. **Same conditions** — one Chromium build for both apps (one Playwright browser), `deviceScaleFactor: 1`,
   `reducedMotion: reduce`, same locale/timezone, fonts ready and every image settled before the
   capture, and `-webkit-font-smoothing: antialiased` in both (Angular `ACORE scss/base/_reset.scss:2,15`,
   Next `app/layout.tsx` `antialiased`). Self-noise 0.00% on every row.
2. **Font source** — the QA TTF is byte-identical to the Angular repo file (sha1 `80fbecd6…`). Serving it
   to Next in place of its `next/font/google` files was verified (font request fulfilled, `Rubik`
   loaded) and gives a **pixel-identical** render even at `threshold: 0` with AA counted (login hero,
   1440×400). No glyph-level difference, so T033–T034 (`next/font/local`) are not triggered.
3. **`threshold: 0.2`** — not needed: font share is 0.
4. **Owner escalation (T035)** — not triggered.

## What the earlier 3–6.5% on R-faq was

Harness artefacts, not font noise, fixed before the numbers above:

- **Masked-region leak (FAQ)**: Angular masked `.innerHtml` (answer bodies) and Next `.text-justify` (the
  whole accordion including the questions); the two magenta boxes had different shapes, which alone was
  most of the 3.12–6.50%. Both masks were removed: the answers come from the same QA API and stay
  collapsed. After the fix: 0.06–0.48%.
- **Masked-region leak (reCAPTCHA)**: `iframe[src*="recaptcha"]` also matched the hidden challenge
  `bframe`, which Angular QA lays out at (1,1) 766×150 at 768 px; masking it painted a band only Angular
  had (R-login 768 cross 16.62%). The mask is now the widget only (`[src*="/anchor"]`): 0.00%.

## Run hang (fixed)

The runs hung because `captureScenario` waited for every `<img>` to fire `load`/`error` with no bound,
and Next's `next/image` below the fold is `loading="lazy"` (`/images/banner-cta/whatsapp-group.png` on
every public page, `Imagen-45.png` on /quienes-somos): at 375 px it never starts loading, so the wait
never ended and each test sat until the 300 s test timeout (16 tests ≈ 40+ min). Network idle was
reached in 0.5–6 s in both apps (no websocket/polling issue). Fix (`e2e/parity/support/capture.ts`):
lazy images are switched to eager before the wait (`settleImages`) and every readiness wait is bounded
(`READINESS_TIMEOUTS`: fonts 10 s, network idle 15 s, images 15 s); a timeout fails the capture with a
labelled error. Full calibration now runs in about 4 minutes.

Also seen and handled: the reCAPTCHA iframe sends a CSP violation report
(`POST csp.withgoogle.com/csp/frame-ancestors/…`); it stays aborted and is now classed as a telemetry
beacon (not a violation), like the analytics beacons.

## Decision

**GATE T032 passed (`threshold-ok` on all 12 rows)** under the harness-fairness gate above. S1+ captures
may start. The remaining cross differences are real and recorded as findings:
R-quienes-somos at 1440/1024 ([public.md](./public.md) `R-quienes-somos-F1`), the header search
placeholder on every page ([shared.md](./shared.md) `C-header-F1`) and small footer text offsets at 375
(same entry). The gate change (no cap on the raw calibration cross ratio) is recorded here for the owner;
the FR-014 1% pair threshold is unchanged.
