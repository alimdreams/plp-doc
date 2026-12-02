# Parity — Public pages

Status: 2 items · 8 pairs · 6 match · 0 fixed · 0 deviations · 0 raised · 1 open
Captured: 2026-11-03 (calibration, T030) · Next 215e336 + harness fixes · Angular QA https://qa.pasalaposta.com

Pairs below come from the calibration run ([calibration.md](./calibration.md)); their PNGs are local
(`e2e/.parity-private/calibration/`). The public slice re-captures them through the area spec.

## R-faq — Preguntas frecuentes

- Angular: `src/app/main/modules/front/faq/` · Next: `app/(public)/preguntas-frecuentes/page.tsx`
- Routes: `/preguntas-frecuentes`
- Masks: angular `app-swiper-top-bar` (countdown) · next none. FAQ answers not masked (same QA API, collapsed).

| Scenario | 1440 | 1024 | 768 | 375 |
| --- | --- | --- | --- | --- |
| R-faq.default | 0.06% ✓ | 0.14% ✓ | 0.20% ✓ | 0.48% ✓ |

Remaining pixels are the shared header search placeholder and footer links ([shared.md](./shared.md)).

## R-quienes-somos — Quiénes somos

- Angular: `src/app/main/modules/front/about/index.component.html:64-67` (`app-caption-with-text`, philosophy) · Next: `features/about/components/about-philosophy.tsx:28-41`
- Routes: `/quienes-somos`
- Masks: angular `app-swiper-top-bar` (countdown) · next none

| Scenario | 1440 | 1024 | 768 | 375 |
| --- | --- | --- | --- | --- |
| R-quienes-somos.default | 18.44% ✗ | 21.82% ✗ | 0.17% ✓ | 0.41% ✓ |

| Finding | Class | Description | Angular evidence | Status | Fix / approval | Check |
| --- | --- | --- | --- | --- | --- | --- |
| R-quienes-somos-F1 | visual | At ≥992 px the "Nuestro Propósito" section is ~234 px taller in Next (2538 px vs 2304 px page at 1440), shifting the WhatsApp banner and footer; that offset is the whole 18–22%. Cause: QA's `philosophy_photo` (`/media/page/aboutus/Imagen-45.png`) returns 404; Next's `<Image width={500} height={424}>` keeps a 500×424 box for the broken image, Angular's `<img>` has no size attributes and collapses to the broken-image icon. With a valid photo both columns would be ~424 px tall, so the difference is data-dependent. The top hero image is also 404 on QA and broken in both apps. | `front/about/index.component.html:64-67`; QA 404 checked 2026-11-03 | open | public slice: decide with a working photo (re-capture) or keep Next's reserved box as an approved deviation | — |
