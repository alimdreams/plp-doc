# Quickstart: Site analytics (GTM)

## 1. Unit tests

```bash
npx vitest run core/analytics app/__tests__/root-layout.test.tsx "app/(standalone)/registrarse/gracias"
npm run test:coverage   # core/analytics/** ≥ 80 %
```

Covers [contracts/gtm-loading.md](./contracts/gtm-loading.md) A1–A8 and
[contracts/data-layer.md](./contracts/data-layer.md) P1–P8, R1–R4.

## 2. Non-production checks (SC-007)

```bash
npm run dev    # NODE_ENV=development
```

Open any page: no `gtm-loader` script, no `googletagmanager.com` request, `window.dataLayer` is
`undefined`; register flow thank-you page pushes nothing. View source shows
`<meta name="facebook-domain-verification" …>`.

## 3. Production-build checks

```bash
NEXT_PUBLIC_GTM_ID=GTM-TEST000 npm run build && NEXT_PUBLIC_GTM_ID=GTM-TEST000 npm run start
E2E_ANALYTICS=1 PLAYWRIGHT_BASE_URL=http://localhost:3000 npx playwright test e2e/analytics.spec.ts
```

Manual (DevTools → Network filtered `googletagmanager`): no request for 3.5 s without interaction; one
`gtm.js?id=GTM-TEST000` after the first click; none on later client navigations; `dataLayer` gains one
`pageview` per navigation; `/registrarse/gracias/1` adds one `custom`/`user-registration`. Build without
the variable: nothing emitted.

Static check (SC-008): `rg -n "fbq|fbevents|gtag/js|UA-[0-9]" app core features shared` → no hits (comments
in `env.example` aside).

## 4. Owner checks (production, GTM Preview / Events Manager)

O1 container configured; O2 `NEXT_PUBLIC_GTM_ID=GTM-NRCGKLM` set only for the production build; then
SC-001, SC-002, SC-006 in GTM Preview, GA4 DebugView and Meta Events Manager.

## 5. Slice checkpoint

```bash
npm run lint -- --max-warnings=0 && npx tsc --noEmit && npx vitest run core/analytics
```

## 6. Dated results (2026-11-11)

- §3 production build with `NEXT_PUBLIC_GTM_ID=GTM-TEST000` (`npm run build`, `npm run start`): verification meta present on `/`, `/subastas`, `/auth/login`, `/registrarse/gracias/1` (T013). The inert `avivalazyloadscript` snippet and the `GTMLoader` script are both in `<head>`, and `ns.html?id=GTM-TEST000` is in the body; no `fbq`, `fbevents`, `gtag/js` or `UA-` id in the served HTML.
- DOM check in Chromium: no `gtm.js` request before the first click; one `gtm.js?id=GTM-TEST000` request after it.
- Opt-in e2e `E2E_ANALYTICS=1 npx playwright test e2e/analytics.spec.ts`: 5 of 5 passed.
- §2 (dev, no loader) is covered by the unit tests for the production-only gate (`core/analytics/__tests__/config.test.ts`); it was not run against a live `next dev` server, which shares `.next` with the production build.
