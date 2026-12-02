# Implementation Plan: Recargar saldo (`/admin/recargar-saldo`)

**Branch**: `023-admin-recargar-saldo` (no git branch is created) | **Date**: 2026-09-26 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/023-admin-recargar-saldo/spec.md`; source map `specs/_source-maps/admin-recharge-balance.md`.

## Summary

Migrate the legacy four-step top-up flow: form (notice modal, twelve USD packages, confirm dialog) -> checkout (Niubiz/Visanet gateway script inside a form that posts to the API) -> `gracias/[id]` or `error/[id]` result pages. It reuses the `(admin)` group and the `(standalone)` group, the `proxy.ts` guard, `/api/auth/expired`, `core/auth/upstream` (021/022). The amount is decided on the server (a Server Action validates it against the twelve packages, creates the order, checks the returned total and stores `{id, session, total}` in a short-lived httpOnly cookie); the checkout reads that cookie, never the URL; the result pages ask the API for the real outcome and redirect to the page that matches it. Everything sits behind `RECHARGE_API_MODE` with a stateful per-token mock whose gateway is simulated locally (no external call).

## Technical Context

**Language/Version**: TypeScript strict, Next.js 16.3 (App Router, `proxy.ts`), React 19.2

**Primary Dependencies**: `zod` (amount and id validation), `@base-ui/react` Dialog through `components/ui/dialog` (notice and confirm dialogs), `next/image`, existing UI kit; no new dependency

**Storage**: none server-side except the httpOnly order cookie (`plp_recharge_order`) and the in-memory mock (per session token)

**Testing**: vitest + Testing Library, Playwright (`e2e/recargar-saldo.spec.ts`, against `next start -p 3800` with mock env), Lighthouse mobile

**Target Platform**: web (desktop + mobile), Node server runtime

**Project Type**: web application (single Next.js app)

**Performance Goals**: the form is a static-ish server render with one client workspace; the result pages do one server read; LCP comparable to 021/022

**Constraints**: the browser never talks to the API for orders and never sees the session token; the only card handling is inside the gateway's own window; no external request in mock mode; only `:3800` for servers in this delivery; real accounts and payments never touched

**Scale/Scope**: 4 routes, ~20 components, 1 Server Action, 1 mock Route Handler, mock backend, env rows, constitution amendment

No NEEDS CLARIFICATION remain (see [research.md](./research.md)).

## Constitution Check

| Principle | Status |
|---|---|
| I. Fixed stack | Pass: no new library (Base UI dialog, Tailwind, zod, `next/image`). |
| II. Feature folder with one public entry | Pass: `features/recharge-balance/index.ts` (client-safe) + `server.ts` (server-only; `app/` imports it, including the mock Route Handler). Social links come through a `socials` slot (the `shared/Thanks` precedent), so no cross-feature import. |
| III. Server Components by default | Pass: pages, headers, result cards, accepted-cards block are server components; `"use client"` only on the workspace (selection, dialogs, action call), the gateway loader, the mock gateway window and the refresh button. |
| IV. Explicit states, typed client, centralized 403 | Pass: discriminated results for the order, the checkout and the status; 401/403 through `handleUnauthorized` / `/api/auth/expired`; no silent failures (inline error, gateway error, status error state). |
| V. httpOnly cookies, guard in `proxy.ts`, re-check in actions | Pass: 021 design; the Server Action and the mock Route Handler re-read the session; the order cookie is httpOnly, `SameSite=Lax`, path-scoped. |
| VI. Next 16 mechanics | Pass: awaited `params`/`searchParams`/`cookies()`; no `"use cache"` on private data; private fetches `cache: "no-store"`. |
| VII. Testing | Pass: strict TDD, coverage >= 80% on new files (vitest include added). |
| Env table | Amendment: rows `RECHARGE_API_MODE`, `VISANET_MERCHANT_ID`, `VISANET_SCRIPT_URL` (constitution 1.1.10 -> 1.1.11) and `env.example`. |

Re-check after design: no violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/023-admin-recargar-saldo/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/{pages,api,actions}.md
├── checklists/requirements.md
└── tasks.md            # /speckit-tasks
```

### Source Code (repository root)

```text
app/(admin)/admin/recargar-saldo/
├── page.tsx  loading.tsx                 # form: guard + <RechargePage>, noindex
└── checkout/page.tsx  loading.tsx        # guard + order cookie + <CheckoutPage>
app/(standalone)/admin/recargar-saldo/
├── gracias/[id]/page.tsx  loading.tsx    # result (success | pending), redirect on mismatch
└── error/[id]/page.tsx  loading.tsx      # result (failed | pending), redirect on mismatch
app/api/recharge/mock-gateway/[id]/route.ts   # POST, mock mode only, 303 to the result page
features/recharge-balance/
├── index.ts                  # public, client-safe (pages, skeletons, metadata, paths)
├── server.ts                 # server-only (loadCheckout, loadPaymentResult, completeMockPayment)
├── client.ts                 # upstream calls (create order, payment status) + mock switch
├── actions.ts                # "use server": createRechargeOrder
├── constants.ts  types.ts  schemas.ts  mode.ts  metadata.ts
├── lib/{money,mappers,order-cookie,gateway-config,in-flight,card-mask}.ts
├── mocks/{mock-backend,fixtures}.ts
├── components/               # recharge-page, recharge-workspace, package-card, total-bar,
│                             # notice-dialog, confirm-dialog, form-mask, money-bag-icon,
│                             # checkout-page, gateway-loader, mock-gateway-window, accepted-cards,
│                             # result-page, result-rows, pending-actions, result-error,
│                             # recharge-skeleton, checkout-skeleton, result-skeleton, layout classes
└── __tests__/
core/auth/mock-backend.ts     # + reserved login recarga-error@pasalaposta.test
core/auth/__tests__/mock-backend.test.ts
e2e/recargar-saldo.spec.ts
playwright.config.ts          # webServer url follows PLAYWRIGHT_BASE_URL
vitest.config.ts              # coverage include/exclude for the feature and the new app routes
.specify/memory/constitution.md  env.example
```

**Structure Decision**: the `features/<name>/` layout of 013-022, the `(admin)` and `(standalone)` groups, and a single Route Handler only for the mock gateway (the live gateway posts straight to the API).
