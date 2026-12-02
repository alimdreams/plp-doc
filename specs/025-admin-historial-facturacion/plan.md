# Implementation Plan: Historial de facturación (`/admin/historial-facturacion`)

**Branch**: `025-admin-historial-facturacion` (no git branch is created) | **Date**: 2026-09-26 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/025-admin-historial-facturacion/spec.md`; source map `specs/_source-maps/admin-billing-history.md`.

## Summary

Migrate the legacy billing history: a private, server-guarded, `noindex` page with header, search, an invoices table (>= 992px) or card list with "Ver más" (< 992px), and safe document links. It reuses the `(admin)` route group, the `proxy.ts` guard, `/api/auth/expired` and the session handling of 021, and the list mechanics designed in 022 (copied into a new `features/billing-history`, not imported across features). Data is read on the server per request (URL `?page=&search=`), the mobile "Ver más" is a Server Action fetching page N+1 by number, document URLs are validated in the server mapper, and everything sits behind a `BILLING_API_MODE` switch with a deterministic mock that serves local fixture PDFs.

## Technical Context

**Language/Version**: TypeScript strict, Next.js 16.3 (App Router, `proxy.ts`), React 19.2

**Primary Dependencies**: `sonner`, `sanitize-html` through `core/sanitize-rich-text` (server-only), existing UI kit (`components/ui/skeleton`, `button`), `next/navigation`; no new dependency

**Storage**: none; session in the httpOnly `plp_session` cookie; the mock is stateless (read-only feature, deterministic fixtures)

**Testing**: vitest + Testing Library, Playwright (`e2e/historial-facturacion.spec.ts`, against `next start -p 4000` with mock env), Lighthouse mobile

**Target Platform**: web (desktop + mobile), Node server runtime

**Project Type**: web application (single Next.js app)

**Performance Goals**: one server read per navigation, no client waterfall

**Constraints**: browser never talks to the API and never sees the token; only `:4000` for servers in this delivery; production accounts and documents never touched

**Scale/Scope**: 1 page, ~9 components, 1 Server Action, 1 redirect rule, mock backend with 2 fixture PDFs, env row

No NEEDS CLARIFICATION remain (see [research.md](./research.md)).

## Constitution Check

| Principle | Status |
|---|---|
| I. Fixed stack | Pass: no new library. |
| II. Feature folder with one public entry | Pass: `features/billing-history/index.ts` (client-safe) + `server.ts` (server-only, only `app/` imports it). Shared helpers come from `core/auth/upstream.ts`, `shared/hooks/use-session-expired.ts`, `core/sanitize-rich-text`. Nothing is imported from `features/account-statement` internals (its list pieces are re-implemented, the ~10 lines of overlap being cheaper than a premature shared abstraction). |
| III. Server Components by default | Pass: page and header are server components; `"use client"` only on the search box, the invoices view (table/cards/pager, navigation, "Ver más") and the retry button. |
| IV. Explicit states, typed client, centralized 403 | Pass: `SectionState`, discriminated results, `handleUnauthorized` / `/api/auth/expired`. |
| V. httpOnly cookies, guard in `proxy.ts` for `/admin/*`, re-check in actions | Pass: 021 design; the Server Action re-reads the session. |
| VI. Next 16 mechanics | Pass: awaited `searchParams`/`cookies()`; no `"use cache"` on private data; every private fetch `no-store`. |
| Env table | Amendment: `BILLING_API_MODE` row (constitution 1.1.12 -> 1.1.13) and `env.example`, appended after 024's entries. |

Re-check after design: no violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/025-admin-historial-facturacion/
├── plan.md  research.md  data-model.md  quickstart.md  tasks.md
├── contracts/ pages.md api.md actions.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
app/(admin)/admin/historial-facturacion/
├── page.tsx                      # guard + load + <BillingPage>, noindex metadata
├── loading.tsx                   # <BillingSkeleton>
└── __tests__/page.test.tsx  loading.test.tsx
next.config.ts                    # + redirect /admin/historial-facturacion/:rest+
public/mock/billing/              # two tiny fixture PDFs (mock documents)
features/billing-history/
├── index.ts  server.ts  client.ts  actions.ts  constants.ts  types.ts  mode.ts  metadata.ts
├── lib/ query.ts  mappers.ts  document-url.ts  money.ts  range.ts
├── mocks/ fixtures.ts  mock-backend.ts
├── components/
│   ├── billing-page.tsx  billing-skeleton.tsx  billing-layout.ts  billing-error.tsx
│   ├── search-box.tsx  billing-navigation.tsx  invoices-view.tsx
│   ├── invoices-table.tsx  invoice-card.tsx  invoices-cards.tsx  document-link.tsx  pager.tsx  list-pending.tsx
└── __tests__/
e2e/historial-facturacion.spec.ts
.lighthouse/historial-facturacion.json
vitest.config.ts                  # coverage include: + features/billing-history (additive)
.specify/memory/constitution.md   # BILLING_API_MODE row (additive)
env.example                       # BILLING_API_MODE (additive)
```

**Structure Decision**: the `features/<name>/` layout of 013-024 and the existing `(admin)` group.
