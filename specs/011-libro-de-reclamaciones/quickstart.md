# Quickstart: validate "Libro de reclamaciones"

## Prerequisites

- `.env.local`:
  - `NEXT_PUBLIC_API_URL=https://api.pasalaposta.com/api` (the server reads
    `GET /complaint-book/option/`);
  - `COMPLAINTS_BOOK_SUBMIT_MODE=` **empty** (or `mock`), so no real
    complaint is ever filed; same for `CONTACT_SUBMIT_MODE` and
    `WANT_TO_SELL_SUBMIT_MODE`;
  - `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` optional (production key by default).
- `npm install` (no new dependencies).
- Port 3000 belongs to the user's dev server: build checks use **3100**, and
  only that process is stopped at the end.
- If Playwright rewrites `test-results/`, restore it with
  `git checkout -- test-results`. No helper scripts in the repo root: scratch
  scripts live in the session scratchpad (`…/scratchpad/reclamaciones/`).

## 1. Tests, lint and typecheck

```bash
npx vitest run --coverage        # ≥80% in features/complaints-book/**; shared/**, contact, want-to-sell stay ≥80%
npm run lint -- --max-warnings=0
npx tsc --noEmit -p .
```

## 2. Regression of the shared refactor

```bash
npx vitest run features/contact features/want-to-sell shared
```

With the build from step 3 running:

```bash
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/contacto.spec.ts e2e/quiero-vender.spec.ts --workers=1
```

All green without touching their assertions (SC-008).

## 3. Build and served HTML, no browser

```bash
npx next build          # ○ /libro-de-reclamaciones (Revalidate 1h) and ○ /libro-de-reclamaciones/gracias
npx next start -p 3100
```

```bash
URL=http://localhost:3100/libro-de-reclamaciones
curl -s $URL | rg -o '<title>[^<]*</title>|rel="canonical"[^>]*|property="og:url"[^>]*|"@type":"ContactPage"|"url":"[^"]*libro[^"]*"'
#   → Libro de reclamaciones | Pasa La Posta · canonical/og:url/JSON-LD url = https://www.pasalaposta.com/libro-de-reclamaciones
curl -s $URL | rg -o 'Libro de reclamaciones Virtual|Código de usuario|Tipo de reclamo|Razón social|Comentario|Enviar solicitud|30 \(treinta\) días hábiles' | sort -u
curl -s $URL | rg -o 'Reclamo|Queja' | sort -u         # options already in the HTML
curl -s $URL | rg -c 'api\.pasalaposta\.com'           # → 0
curl -s http://localhost:3100/libro-de-reclamaciones/gracias | rg -o 'noindex|MUCHAS GRACIAS POR ESCRIBIRNOS|Regresar a inicio|email-book\.svg' | sort -u
curl -s http://localhost:3100/libro-de-reclamaciones/gracias | rg -c '<header|<footer'   # → no match (standalone)
curl -s http://localhost:3100/sitemap.xml | rg -o '<loc>[^<]*libro[^<]*</loc>'           # → only /libro-de-reclamaciones
```

## 4. Full flow (E2E with the mock backend)

```bash
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/libro-de-reclamaciones.spec.ts --workers=1
```

Covers:
- **Valid submission**: fills the 12 required fields (+ optional RUC),
  picks "Reclamo" and "DNI", solves the stubbed reCAPTCHA, sends and lands on
  `/libro-de-reclamaciones/gracias` with "MUCHAS GRACIAS POR ESCRIBIRNOS".
- **Empty submission**: exactly the 13 messages of contracts API §4 and
  focus on "Código de usuario"; nothing sent (reCAPTCHA stub that never
  solves).
- **Formats**: document "abc", phone "98-76", RUC "20a" → "(*) Solo números";
  email "foo@" → "(*) No es un correo válido".
- **Rejection** (`rechazo@pasalaposta.test`): toast "Introduzca una
  dirección de correo electrónico válida.", data kept, button "Enviar
  solicitud".
- **General error** (`error@pasalaposta.test`): toast "Error al procesar
  datos", data kept.
- **Thank-you directly**: no header, footer or widget.
- **Navigation**: the footer link "Libro de reclamaciones" leads here; the
  community banner is visible.
- **Safety**: an `afterEach` fails if the browser requested
  `api.pasalaposta.com` or `/complaint-book/`.

The reCAPTCHA is stubbed by intercepting `**/recaptcha/api.js*` (same stub as
`e2e/contacto.spec.ts`). The options error state is covered by unit tests
(the fetch runs on the Next server and the route is prerendered).

## 5. Parity against production

Harness: `…/scratchpad/reclamaciones/lr-parity.mjs` (adapted from
`…/scratchpad/contacto/ct-parity.mjs`). Compare
`https://www.pasalaposta.com/libro-de-reclamaciones` and `/gracias` against
`http://localhost:3100` at 1440, 1024, 768 and 375px. **Never submit on
production**: before any interaction, on both sides,

```js
await page.route("**/complaint-book/**", (route) =>
  route.request().method() === "GET" ? route.continue() : route.abort(),
);
```

and log every request; the POST count must be 0. "Enviar solicitud" is only
clicked with an invalid form. Tolerance: ≤4px per block (SC-005).
Production reference captures: `…/62a35024-…/scratchpad/reclamaciones/`
(`lr-{w}-*.png`, `styles-{w}-*.txt`, `errors-*.json`, `gracias-*`).

## 6. Lighthouse

```bash
npx lighthouse http://localhost:3100/libro-de-reclamaciones --preset=desktop --quiet --chrome-flags=--headless --output=json --output-path=<scratchpad>/lh-local-desktop.json
npx lighthouse http://localhost:3100/libro-de-reclamaciones --quiet --chrome-flags=--headless --output=json --output-path=<scratchpad>/lh-local-mobile.json
```

Same for production. CLS ≤ 0.1; no own accessibility failures (labels,
`heading-order`); SEO with no missing metadata.

## Notes for the PR

- **Production needs `COMPLAINTS_BOOK_SUBMIT_MODE=live`.** Unset (or any other
  value) → mock backend: **no complaint reaches the business**. Preview and
  staging must keep it unset. This is a legal channel: add it to the
  production deploy checklist.
- `POST https://api.pasalaposta.com/api/complaint-book/` was never called:
  unit tests mock `httpClient.post` (`live` only via `vi.stubEnv` + mock),
  E2E runs against the build with the mode unset (the mock accepts
  `test-token`), and the parity aborts every non-GET to `/complaint-book/`.
- Shared refactor touching "Contacto" and "Quiero vender": `OutlinedTextarea`
  `rows`, `RecaptchaError`, `StandaloneHeader`, `DOCUMENT_TYPE_OPTIONS`.
  Measured unchanged.
- Open with backend: confirm field types/lengths of `POST /complaint-book/`,
  the 400 shape and reCAPTCHA verification.
