# Implementation Plan: Recuperar saldo (`/admin/recuperar-saldo`)

**Branch**: `024-admin-recuperar-saldo` (no git branch is created) | **Date**: 2026-09-26 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/024-admin-recuperar-saldo/spec.md`; source map `specs/_source-maps/admin-recover-balance.md` ("map").

## Summary

Migrate the legacy single-form refund request: account type, currency (Soles only for BCP), bank with hint, account number, CCI and a USD amount, confirm dialog, success dialog plus reset, error toasts. It reuses the `(admin)` group, the `proxy.ts` guard, `/api/auth/expired`, `useSessionExpired`-style hand-over and `core/auth` helpers (021-023). Submitting is one Server Action that re-validates every field with the same zod schema the form uses, maps the bank id to its name, pre-checks the available balance, deduplicates (in-flight lock + 30 s window) and posts `POST /recover-balance/`; a business message from the backend (401 `{message}` without `detail`, or a 400 field message) is shown, anything else is generic, a rejected session hands over to `/api/auth/expired`. Everything sits behind `RECOVER_API_MODE` with a stateful per-token mock (no external call).

## Technical Context

**Language/Version**: TypeScript strict, Next.js 16.3 (App Router, `proxy.ts`), React 19.2

**Primary Dependencies**: `react-hook-form` + `zod` + `@hookform/resolvers`, `sonner` (toasts), `@base-ui/react` Dialog via `components/ui/dialog`, shared `OutlinedInput`/`OutlinedSelect`; no new dependency

**Storage**: none (no cookie, no browser storage); in-memory mock and dedupe maps on the server

**Testing**: vitest + Testing Library, Playwright (`e2e/recuperar-saldo.spec.ts`, against `next start -p 3900` with the mock env), Lighthouse mobile

**Target Platform**: web (desktop + mobile), Node runtime

**Project Type**: single Next.js web app

**Performance Goals**: static-like server render with one client form; comparable to 021/022

**Constraints**: the browser never calls the API or sees the token; no sensitive value logged, stored or put in a URL; no external request in mock mode; servers only on `:3900`; real accounts never touched

**Scale/Scope**: 1 route, ~10 components, 1 Server Action, mock backend, shared field extension (`hintClassName`), env row + constitution amendment

No NEEDS CLARIFICATION remain (see [research.md](./research.md)).

## Constitution Check

| Principle | Status |
|---|---|
| I. Fixed stack | Pass: no new library. |
| II. Feature folder with one public entry | Pass: `features/recover-balance/index.ts` (client-safe); `actions.ts` for the Server Action. No `server.ts`: the page needs no server data (the guard reads the session in `app/`). |
| III. Server Components by default | Pass: page and container are server components; `"use client"` only on the form, dialogs, radios and fields. |
| IV. Explicit states, typed client, centralized 403 | Pass: discriminated results; 401/403 through `/api/auth/expired`; failures never silent (toast). |
| V. httpOnly cookies, guard in `proxy.ts`, re-check in actions | Pass: reused; the action re-reads the session. |
| VI. Next 16 mechanics | Pass: awaited `cookies()`; private fetches `cache: "no-store"`. |
| VII. Testing | Pass: strict TDD, coverage >= 80% on new files. |
| Env table | Amendment: `RECOVER_API_MODE` (constitution 1.1.11 -> 1.1.12) and `env.example`. |

Re-check after design: no violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/024-admin-recuperar-saldo/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/{pages,api,actions}.md
├── checklists/requirements.md
└── tasks.md            # /speckit-tasks
```

### Source Code (repository root)

```text
app/(admin)/admin/recuperar-saldo/
├── page.tsx  loading.tsx              # guard + <RecoverPage>, noindex
└── __tests__/{page,loading}.test.tsx
features/recover-balance/
├── index.ts                  # public, client-safe (page, skeleton, metadata, path)
├── client.ts                 # upstream call (POST /recover-balance/) + mock switch, server-only
├── actions.ts                # "use server": requestBalanceRecovery
├── constants.ts  types.ts  schemas.ts  mode.ts  metadata.ts
├── lib/{money,payload,failure,dedupe,account-mask,session-handoff}.ts
├── mocks/{mock-backend,fixtures}.ts
├── components/               # recover-page, recover-form, currency-radios, confirm-dialog,
│                             # success-dialog, form-mask, recover-skeleton, recover-layout.ts
└── __tests__/
shared/components/fields/outlined-field.tsx, outlined-select.tsx   # + optional hintClassName / hint on the select
e2e/recuperar-saldo.spec.ts
vitest.config.ts              # coverage include/exclude
.specify/memory/constitution.md  env.example
```

**Structure Decision**: the `features/<name>/` layout of 013-023 and the `(admin)` group; no Route Handler, no cookie.
