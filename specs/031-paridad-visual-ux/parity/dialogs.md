# Parity — Dialogs

Status: 1 item · 0 pairs · 0 match · 0 fixed · 0 deviations · 0 raised · 0 open
Captured: not yet captured (D01 needs the owner session) · Next 215e336 · Angular QA https://qa.pasalaposta.com

## D01 — Pre-offer terms gate (AppAlertDialog)

- Angular: `src/app/main/modules/front/auctions/pages/online/single/index.component.ts:423-451` (open `:435`, `disableClose: true`, `width: '375px'`) · Next: `features/auctions/components/online/preoffer-footer.tsx:65-70,129` (`AlertDialog`, dismissible, 400 px)
- Routes: `/subastas/{uid}` (online auction before its start)
- Scenario: `D01.terms-gate` (auth owner) in `e2e/parity/scenarios/calibration.ts`; skipped without the owner storageState.
- Masks: none (clip to `mat-dialog-container` / `[role="alertdialog"]`)

**Trigger (both apps, same state):** a signed-in, non-sanctioned user, before the auction starts, presses
"Haz tu pre-oferta" with the terms box unchecked → "Antes de realizar una preoferta debes aceptar los
términos y condiciones." Angular binds `offert()` only in the eligible footer
(`index.component.html:293-298`); a guest sees the guest card whose button calls `login()`
(`index.component.html:391`) and navigates to `/auth/login`, as Next does. The guest branch inside
`offert()` (`index.component.ts:439`, "…debes inciar sesión o crear una cuenta.") is unreachable dead
code, so its copy is not a Next gap. D01 is therefore an owner capture (T031): it needs the owner
session and an auction where the owner has **not** pre-offered (otherwise the box is already checked and
the press would send a pre-offer; the guards would abort it and fail the test).

| Scenario | 1440 | 1024 | 768 | 375 |
| --- | --- | --- | --- | --- |
| D01.terms-gate | owner | owner | owner | owner |

Target confirmation for S-1 (research R8): Angular 375 px + `disableClose` vs Next 400 px dismissible;
layout (line, centered text, stacked buttons). To be measured with the owner capture.
