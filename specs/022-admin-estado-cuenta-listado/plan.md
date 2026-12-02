# Implementation Plan: Mi estado de cuenta (`/admin/estado-cuenta/listado`)

**Branch**: `022-admin-estado-cuenta-listado` (no git branch is created) | **Date**: 2026-09-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/022-admin-estado-cuenta-listado/spec.md`; source map `specs/_source-maps/admin-status-account.md`.

## Summary

Migrate the legacy account statement list: a private, server-guarded, `noindex` page with a suspension bar, header, search, three balance chips, an operations table (>= 992px) or card list with "Ver más" (< 992px), and the recharge note. It reuses the `(admin)` route group, the `proxy.ts` guard, `/api/auth/expired` and the session handling of 021. Data is read on the server per request (URL `?page=&search=`), the mobile "Ver más" is a Server Action fetching page N+1 by number, and everything sits behind an `ACCOUNT_STATEMENT_API_MODE` switch with a deterministic mock.

## Technical Context

**Language/Version**: TypeScript strict, Next.js 16.3 (App Router, `proxy.ts`), React 19.2

**Primary Dependencies**: `sonner` (toasts), `sanitize-html` through `core/sanitize-rich-text` (server-only), existing UI kit (`components/ui/skeleton`, `button`), `next/navigation` (`useRouter`, `useTransition`); no new dependency

**Storage**: none; the session stays in the httpOnly `plp_session` cookie; the mock is stateless (deterministic fixtures)

**Testing**: vitest + Testing Library (unit/component), Playwright (`e2e/estado-cuenta.spec.ts`, run against `next start -p 3700` with mock env), Lighthouse mobile

**Target Platform**: web (desktop + mobile), Node server runtime

**Project Type**: web application (single Next.js app)

**Performance Goals**: balance and first operations page fetched in parallel on the server (no client waterfall); LCP comparable to 021

**Constraints**: browser never talks to the API and never sees the token; no CORS; only `:3700` for servers in this delivery; production accounts never touched

**Scale/Scope**: 1 page, ~10 components, 1 Server Action, 1 redirect rule set, mock backend, env row

No NEEDS CLARIFICATION remain (see [research.md](./research.md)).

## Constitution Check

| Principle | Status |
|---|---|
| I. Fixed stack | Pass: no new library; Base UI/Tailwind kit, `sonner`, `sanitize-html` (existing). |
| II. Feature folder with one public entry | Pass: `features/account-statement/index.ts` (client-safe) + `server.ts` (server-only, only `app/` imports it), as `features/profile`. Cross-feature reuse only through `core/` and `shared/`; the `bearer/toResponse/isSuccess` helpers are promoted from `features/profile/lib/upstream.ts` to `core/auth/upstream.ts`, and `useSessionExpired` to `shared/hooks/` (profile imports updated). |
| III. Server Components by default | Pass: page and the static parts (header, chips, note, sanction bar) are server components; `"use client"` only on the search box, the operations view (table/cards/pager, navigation, "Ver más") and the retry button. |
| IV. Explicit states, typed client, centralized 403 | Pass: `SectionState` for operations and the balance, discriminated results; a 401/403 clears the session through `core/auth` `handleUnauthorized` / `/api/auth/expired`. |
| V. httpOnly cookies, guard in `proxy.ts` for `/admin/*`, re-check in actions | Pass: exactly the 021 design; the Server Action re-reads the session. |
| VI. Next 16 mechanics | Pass: awaited `searchParams`/`cookies()`; no `"use cache"` on private data; every private fetch `cache: "no-store"`. |
| Env table | Amendment: add the `ACCOUNT_STATEMENT_API_MODE` row (constitution 1.1.9 → 1.1.10) and `env.example`. |

Re-check after design: no violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/022-admin-estado-cuenta-listado/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── pages.md
│   ├── api.md
│   └── actions.md
├── checklists/requirements.md
└── tasks.md            # /speckit-tasks
```

### Source Code (repository root)

```text
app/(admin)/admin/estado-cuenta/listado/
├── page.tsx                      # guard + load + <StatementPage>, noindex metadata
├── loading.tsx                   # <StatementSkeleton>
└── __tests__/page.test.tsx  loading.test.tsx
next.config.ts                    # + redirects /admin/estado-cuenta[/**] -> /listado
core/auth/upstream.ts             # promoted bearer/toResponse/isSuccess (from features/profile/lib)
shared/hooks/use-session-expired.ts # promoted from features/profile/components (client hook)
core/auth/__tests__/upstream.test.ts
features/account-statement/
├── index.ts                      # public, client-safe (StatementPage, StatementSkeleton, metadata, path)
├── server.ts                     # server-only (loadStatementPage)
├── client.ts                     # upstream reads (balance, operations) + mock switch
├── actions.ts                    # "use server": loadMoreOperations
├── constants.ts  types.ts  mode.ts  metadata.ts
├── lib/
│   ├── query.ts                  # parseStatementQuery, statementHref
│   ├── mappers.ts                # wire -> BalanceSummary / OperationsPage (lenient, sanitised)
│   ├── money.ts                  # formatUsd (es-PE, two decimals, "--")
│   └── range.ts                  # pager range label / totals
├── mocks/
│   ├── mock-backend.ts           # deterministic per-token mock
│   └── fixtures.ts
├── components/
│   ├── statement-page.tsx        # server container: bar, header, toolbar, view, note, banner
│   ├── sanction-bar.tsx  balance-chips.tsx  recharge-note.tsx  statement-error.tsx
│   ├── statement-skeleton.tsx  statement-layout.ts
│   ├── search-box.tsx            # client: debounced URL update
│   ├── statement-navigation.tsx  # client provider: pending + push/replace
│   ├── operations-view.tsx       # client container: states, table, cards, pager
│   ├── operations-table.tsx  operation-card.tsx  operations-cards.tsx  pager.tsx  list-pending.tsx
└── __tests__/
e2e/estado-cuenta.spec.ts
vitest.config.ts                  # coverage include: features/account-statement, app/(admin) already covered
.specify/memory/constitution.md   # ACCOUNT_STATEMENT_API_MODE row
env.example
```

**Structure Decision**: the `features/<name>/` layout of 013-021, the existing `(admin)` group, one tiny promotion to `core/auth` (upstream helpers) instead of cross-feature imports.
