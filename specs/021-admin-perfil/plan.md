# Implementation Plan: Mi perfil (`/admin/perfil`)

**Branch**: `021-admin-perfil` (no git branch is created) | **Date**: 2026-09-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/021-admin-perfil/spec.md`; source map `specs/_source-maps/admin-profile.md`.

## Summary

Migrate the legacy "Mi perfil" page: a private, server-guarded, `noindex` page with an avatar card and two tabs (personal data, credentials), an avatar dialog, and a minimal admin route group that reuses the site shell. All backend traffic is server-side (Server Component read, Server Actions for the three writes) behind a `PROFILE_API_MODE` switch with a stateful deterministic mock. The guard is an optimistic `proxy.ts` check plus an authoritative check in the page; login learns to honour a validated `returnUrl`.

## Technical Context

**Language/Version**: TypeScript strict, Next.js 16.3 (App Router, `proxy.ts`), React 19.2

**Primary Dependencies**: react-hook-form + zod (`@hookform/resolvers`), `react-imask`, `sonner`, Base UI dialog (`components/ui/dialog`), TanStack Query (session view), zustand (existing previous-URL store)

**Storage**: none new; the session stays in the httpOnly `plp_session` cookie (its `avatarUrl` is rewritten on avatar change); mock profile state lives in server memory keyed by token

**Testing**: vitest + Testing Library (unit/component), Playwright (`e2e/perfil.spec.ts`, run against `next start -p 3600` with mock env), Lighthouse mobile

**Target Platform**: web (desktop + mobile), Node server runtime

**Project Type**: web application (single Next.js app)

**Performance Goals**: LCP-equivalent of other pages; profile + occupations + avatars fetched in parallel on the server; no client waterfall

> **Changed 2026-11-25** (owner): the avatar list is no longer part of the page read; it is fetched when the dialog opens.

**Constraints**: browser never talks to the API and never sees the token; no CORS; only `:3600` for servers in this delivery; production accounts never touched

**Scale/Scope**: 1 page, 1 layout group, ~10 components, 3 Server Actions, 1 Route Handler, proxy guard, login amendment

No NEEDS CLARIFICATION remain (see [research.md](./research.md)).

## Constitution Check

| Principle | Status |
|---|---|
| I. Fixed stack | Pass: RHF + Zod, react-imask, sonner, Base UI dialog, TanStack Query (existing session query). |
| II. Feature folder with one public entry | Pass: `features/profile/index.ts` (client-safe) + `server.ts` (server-only, only `app/` imports it), as `features/auctions`. Cross-feature reuse only through `@features/register` public API (`fetchOccupations`) and `shared/`. |
| III. Server Components by default | Pass: page and card shell are server; `"use client"` only on the tabs container, forms, dialog. |
| IV. Explicit states, typed client, centralized 403 | Pass: `SectionState`/discriminated results; a 401/403 clears the session in one place (`core/auth` `handleUnauthorized`) and redirects to login. |
| V. httpOnly cookies, guard in `proxy.ts` for `/admin/*`, re-check in actions | Pass: exactly this design. |
| VI. Next 16 mechanics | Pass: `proxy.ts` matcher `/admin/:path*`; awaited `cookies()`; no `"use cache"` on session data (only the public catalogs use ISR). |
| Env table | Amendment: add `PROFILE_API_MODE` row (constitution 1.1.8 → 1.1.9), see research R10. |

Re-check after design: no violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/021-admin-perfil/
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
app/
├── (admin)/
│   ├── layout.tsx                      # site shell (header, footer, WhatsApp) for admin pages
│   └── admin/perfil/
│       ├── page.tsx                    # guard + load + <ProfilePage>, noindex metadata
│       ├── loading.tsx                 # <ProfileSkeleton>
│       └── __tests__/page.test.tsx
├── api/auth/expired/
│   ├── route.ts                        # clears cookies, redirects to login?returnUrl=
│   └── __tests__/route.test.ts
proxy.ts                                # + /admin/:path* guard (matcher extended)
__tests__/proxy.test.ts                 # + admin cases
core/auth/
├── constants.ts                        # + ADMIN_PATH_PREFIX, RETURN_URL_PARAM, EXPIRED_ENDPOINT
├── return-url.ts                       # + safeReturnUrl, resolveLoginTarget, loginHref
├── use-session.ts                      # + setAvatar
├── unauthorized.ts                     # handleUnauthorized (clearSession helper for actions)
├── mock-backend.ts                     # + company token/identifier; balance accepts it
features/auth/components/login-form.tsx # honours returnUrl (reads window.location.search)
features/profile/
├── index.ts                            # public, client-safe (components, constants, types, metadata)
├── server.ts                           # server-only (loadProfilePage)
├── client.ts                           # upstream reads (profile, avatars) + mappers use
├── actions.ts                          # "use server": updateProfile, changePassword, selectAvatar
├── constants.ts  types.ts  schemas.ts  mode.ts  metadata.ts
├── lib/
│   ├── profile-mapper.ts               # raw wire -> Profile (lenient)
│   ├── occupation-match.ts             # applyOccupationMatch port (pure)
│   ├── payloads.ts                     # form values -> POST bodies
│   └── upstream.ts                     # bearer helpers, status classification
├── mocks/
│   ├── mock-backend.ts                 # stateful per-token mock
│   └── fixtures.ts
├── components/
│   ├── profile-page.tsx                # server container: shell layout + states
│   ├── profile-workspace.tsx           # client container: tabs (hash), profile state, avatar state
│   ├── profile-card.tsx                # presentational: avatar, link, name
│   ├── profile-tabs.tsx                # presentational tablist
│   ├── personal-form.tsx               # client form (RHF)
│   ├── account-form.tsx                # client form (RHF)
│   ├── avatar-dialog.tsx               # client dialog
│   ├── profile-error.tsx  profile-skeleton.tsx  form-mask.tsx  profile-layout.ts
│   └── (tests in ../__tests__)
└── __tests__/
shared/lib/birth-date.ts  occupation.ts # promoted from features/register/lib (register imports updated)
shared/components/fields/outlined-select.tsx # + disabled
public/images/avatars/1..9.svg          # mock avatars
e2e/perfil.spec.ts
vitest.config.ts                        # coverage include: features/profile, app/(admin)
.specify/memory/constitution.md         # PROFILE_API_MODE row
```

**Structure Decision**: the `features/<name>/` layout of 013-020 (public `index.ts`, server-only `server.ts`, `actions.ts`, `client.ts`), one new route group `(admin)` so future admin pages inherit the shell, and small, tested amendments to `core/auth` and `shared/` instead of duplicating logic.

## Complexity Tracking

No violations to justify.
