# Parity — Standalone pages

Status: 1 item · 4 pairs · 4 match · 0 fixed · 0 deviations · 0 raised · 0 open
Captured: 2026-11-03 (calibration, T030) · Next 215e336 + harness fixes · Angular QA https://qa.pasalaposta.com

## R-login — Iniciar sesión

- Angular: `src/app/main/modules/front/auth/login/` · Next: `app/(standalone)/auth/login/page.tsx`
- Routes: `/auth/login`
- Masks: angular `app-swiper-top-bar` (countdown) · both the reCAPTCHA widget iframe (`[src*="/anchor"]`)

| Scenario | 1440 | 1024 | 768 | 375 |
| --- | --- | --- | --- | --- |
| R-login.default | 0.01% ✓ | 0.03% ✓ | 0.00% ✓ | 0.00% ✓ |

No finding. The earlier 16.62% at 768 was a mask leak (hidden reCAPTCHA bframe), see
[calibration.md](./calibration.md).
