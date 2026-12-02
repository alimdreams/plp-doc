# Parity — Shared components

Status: 2 items · 0 pairs · 0 match · 0 fixed · 0 deviations · 0 raised · 2 open
Captured: 2026-11-03 (seen in the calibration route pairs) · Next 215e336 + harness fixes · Angular QA https://qa.pasalaposta.com

## C-header — Header / toolbar

- Angular: `src/app/layout/components/search/index.component.html:4` · Next: `features/layout/components/header-search.tsx:53`
- Routes: every public page (seen on `/preguntas-frecuentes`, `/quienes-somos` at all widths)

| Finding | Class | Description | Angular evidence | Status | Fix / approval | Check |
| --- | --- | --- | --- | --- | --- | --- |
| C-header-F1 | visual | Search placeholder "Buscar subastas por categoría o empresa" renders larger in Next (text ~10 px wider at 1440) and in a slightly different grey. Same Rubik file in both (calibration font share 0), so it is font-size/colour CSS, not the font source. | `layout/components/search/index.component.html:4` (+ its scss) | open | shared slice | — |

## C-footer — Footer

- Angular: `src/app/layout/components/footer/` · Next: `features/layout/components/site-footer.tsx:20`
- Routes: every public page (seen on `/preguntas-frecuentes` at 375)

| Finding | Class | Description | Angular evidence | Status | Fix / approval | Check |
| --- | --- | --- | --- | --- | --- | --- |
| C-footer-F1 | visual | At 375 the stacked footer links ("Inicio", "Quiénes somos", …, "Blog") are black and heavier in Angular, slate grey and lighter in Next; the RUC/legal lines also differ slightly. | `layout/components/footer/` | open | shared slice | — |
