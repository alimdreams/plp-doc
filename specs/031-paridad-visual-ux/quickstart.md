# Quickstart: validate visual and UX parity

Validation guide for 031. Harness contract: [contracts/capture-harness.md](./contracts/capture-harness.md);
record format: [contracts/parity-record.md](./contracts/parity-record.md); dialog checks:
[contracts/dialog-behavior.md](./contracts/dialog-behavior.md).

**Never** run the parity suite against production, never in CI. It never bids, pays, recharges, comments or
logs out; forms are submitted only when the owner lists them in `PARITY_ALLOW_SUBMIT` (research R5).

## 0. Always-on checks (every slice)

```bash
npm run lint            # zero warnings (Principle VIII)
npx tsc --noEmit
npm test                # Vitest: dialog behavior tests + harness pure modules
npm run test:coverage   # thresholds unchanged (80%)
```

Expected: all green; new dialog/component tests listed in the slice's parity file pass.

## 1. One-time owner setup (owner only)

The agent never types a password and never solves a captcha for login.

1. **Angular session** — the owner runs, logs in by hand in the window that opens, then closes it:

   ```bash
   mkdir -p "$HOME/.config/plp-fend" && chmod 700 "$HOME/.config/plp-fend"
   npx playwright open --save-storage="$HOME/.config/plp-fend/angular-qa-state.json" "$PARITY_ANGULAR_URL/auth/login"
   chmod 600 "$HOME/.config/plp-fend/angular-qa-state.json"
   ```

2. **Next session** — same, against the local production build (section 2 step 1 running):

   ```bash
   npx playwright open --save-storage="$HOME/.config/plp-fend/next-qa-state.json" "http://localhost:3100/auth/login"
   chmod 600 "$HOME/.config/plp-fend/next-qa-state.json"
   ```

   Alternative (029 quickstart §2.1 Option A): copy `plp_session` / `plp_signed_in` from the owner's
   Chrome into a storageState JSON by hand.

3. Owner provides `PARITY_CAPTCHA_PLACEHOLDER` (QA accepts any placeholder; research R5) and, per run,
   which form kinds may be submitted (`PARITY_ALLOW_SUBMIT`). Registration is decided (owner
   2026-11-03): allowed on QA with generated test data marked `PARIDAD-031 QA` (it creates QA-only
   accounts), and like every kind it is opt-in per run — submitted only when `register` is listed in
   `PARITY_ALLOW_SUBMIT`.

Typing without submitting is allowed in any scenario (search boxes, filled inputs, validation errors,
the D18 confirmation); the guards abort any network write that is not an allowed submit kind.

Sessions expire; when `owner` scenarios start redirecting to login, repeat 1–2.

## 2. Run the parity capture

```bash
# terminal 1 — local production build wired to QA (never `next dev`)
export NEXT_PUBLIC_API_URL=https://qa-api.pasalaposta.com/api
export NEXT_PUBLIC_SOCKET_URL=wss://qa-api.pasalaposta.com/ws
npm run build && npx next start -p 3100

# terminal 2 — settings.ts checks NEXT_PUBLIC_API_URL in the runner env too
export NEXT_PUBLIC_API_URL=https://qa-api.pasalaposta.com/api
E2E_PARITY=1 PARITY_ANGULAR_URL=https://qa.pasalaposta.com \
PARITY_ANGULAR_STATE="$HOME/.config/plp-fend/angular-qa-state.json" \
PARITY_NEXT_STATE="$HOME/.config/plp-fend/next-qa-state.json" \
PARITY_CAPTCHA_PLACEHOLDER=<from-owner> PARITY_ALLOW_SUBMIT= \
PARITY_AREA=dialogs \
  npx playwright test -c playwright.parity.config.ts
```

Expected: `specs/031-paridad-visual-ux/parity/captures/<area>/` holds `angular|next|diff` PNGs and
`metrics.json`; the run exits 0 unless a guard fired or a selector/storageState was missing. Pairs
above 1% are findings, not failures.

| # | Scenario | Expected |
| --- | --- | --- |
| Q1 | Run without `E2E_PARITY=1` | every parity test skipped |
| Q2 | `NEXT_PUBLIC_API_URL` not QA, or `PARITY_ANGULAR_URL` a production host | run refuses to start |
| Q3 | `owner` scenario without storageState | skipped, no login attempted |
| Q4 | A scenario clicks something that issues a non-allowlisted write | request aborted, test fails in `afterEach` |
| Q5 | `submit` scenario with its kind not in `PARITY_ALLOW_SUBMIT` | skipped |
| Q6 | Live room scenario | no `bid.create`/comment frame leaves; otherwise fails |

## 3. Calibration (before slice 1)

```bash
NEXT_PUBLIC_API_URL=https://qa-api.pasalaposta.com/api E2E_PARITY=1 \
PARITY_ANGULAR_URL=https://qa.pasalaposta.com \
  npx playwright test -c playwright.parity.config.ts calibration
```

Expected: `parity/calibration.md` filled with self-noise and cross ratios for the calibration routes at 4
widths; decision `threshold-ok` (self-noise ≤ 0.001 and cross ratio ≤ 0.01), or `escalate` with the
steps in research R6.

## 4. Per-slice close

1. Every item of the area appears in `specs/_source-maps/ui-parity.md` and `parity/<area>.md`.
2. `parity/<area>.md` header shows `0 open`.
3. Each `fixed` finding names a check file that fails on the pre-fix code (TDD) and passes now.
4. Re-run section 2 for the area: fixed pairs ≤1%.
5. Section 0 green.

## 5. Owner sign-off (SC-006)

The owner opens Angular QA and the local build side by side on ≥10 routes and all dialogs, using
`parity/README.md` as the checklist, and records "signed off" or new findings in the area files.
