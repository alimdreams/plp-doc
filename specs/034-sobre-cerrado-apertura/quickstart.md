# Quickstart: Sealed-envelope opening page

## Prerequisites

`npm install`; `.env.local` with `NEXT_PUBLIC_API_URL` (QA) for manual and e2e runs.

## 1. Unit and integration tests

```bash
npx vitest run features/sealed-envelope "app/(standalone)/sobre-cerrado"
npx vitest run --project tz-lima --project tz-tokyo --project tz-new-york   # format.test.ts under 3 zones
npm run test:coverage   # features/sealed-envelope/** and the route files ≥ 80 %
```

Expected: server contract rows ([contracts/server.md](./contracts/server.md)) and behaviours B1–B9
([contracts/ui.md](./contracts/ui.md)) all green.

## 2. Manual checks (dev server)

| # | Step | Expected |
| --- | --- | --- |
| M1 | open `/sobre-cerrado` | lands on `/` |
| M2 | open `/sobre-cerrado/x?token=ABC&utm=1` | lands on `/sobre-cerrado?token=ABC&utm=1`, form shown |
| M3 | form with empty fields | "ABRIR SOBRES" disabled; no header/footer/WhatsApp |
| M4 | valid data + reCAPTCHA, wrong token | "Procesando...", overlay, then toast with backend message; values kept; reCAPTCHA cleared |
| M5 | view source | `<meta name="robots" content="noindex, nofollow">`; `/sitemap.xml` has no `sobre-cerrado` entry |

## 3. E2E

```bash
npx playwright test e2e/sobre-cerrado.spec.ts            # redirects + form (no backend write)
E2E_SEALED_ENVELOPE_TOKEN=… E2E_SEALED_ENVELOPE_EMAIL=… E2E_SEALED_ENVELOPE_PIN=… \
  npx playwright test e2e/sobre-cerrado-live.spec.ts     # owner-gated, opt-in (O1)
```

The live spec is skipped without the three variables. With them it records the real success answer shape
(compare with [data-model.md](./data-model.md) §3) and one wrong-PIN 400 message; a mismatch is a spec
follow-up, not a silent code change.

## 4. Visual parity (031 harness)

Form state at 1440/1024/768/375 with any non-empty token vs Angular QA; loading state with a held request;
result state only with O1 credentials (owner sign-off O2).

## 5. Slice checkpoint

```bash
npm run lint -- --max-warnings=0 && npx tsc --noEmit && npx vitest run features/sealed-envelope "app/(standalone)/sobre-cerrado"
```
