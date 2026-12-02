# Implementation Plan: Auth — login, session and logged-in header

**Branch**: `014-auth-login` | **Date**: 2026-09-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/014-auth-login/spec.md`

## Summary

Migrate Angular's `AuthModule` (login, forgot/reset password and their
thank-you pages) to standalone pages under `app/(standalone)/auth/*`, add
`core/auth` (httpOnly cookie session, API adapter with mock backend, session
view Route Handler, logout action, client hook), and the logged-in state of
the shared header as a Client Component island that keeps every page static.

- **Session** (research R3): Server Action `login` → `POST /auth/` →
  `plp_session` (httpOnly) + `plp_signed_in` (hint). `GET /api/auth/session`
  answers a token-free view with the live balance; 401/403 invalidates.
  Inline pre-paint script + hint cookie avoid a guest flash.
- **Guard**: `proxy.ts` sends a session away from the three auth forms.
- **Forms**: RHF + Zod, shared outlined fields, promoted `PasswordField`,
  `Recaptcha` + `RecaptchaError`, toast on failure, mask while sending.
- **Header**: `HeaderSession` (guest / skeleton / user), Base UI `Menu`
  dropdown, zero-balance tooltip, "Ingresar" → `/auth/login`.
- **Parity** vs production at 1440/1024/768/375 (logged-in header with a
  client-side fake session, R11).

## Technical Context

- **Language/Version**: TypeScript 5 strict, React 19.2, Next.js 16.3 (App
  Router, Turbopack). Docs read in `node_modules/next/dist/docs/01-app/`:
  `03-api-reference/04-functions/cookies.md` (async, set only in Server
  Functions/Route Handlers, reading opts the route into dynamic rendering),
  `02-guides/authentication.md` (stateless sessions, optimistic Proxy
  checks, DAL), `02-guides/public-static-pages.md` and
  `03-api-reference/05-config/01-next-config-js/cacheComponents.md` (PPR
  needs Cache Components — not enabled here),
  `02-guides/preventing-flash-before-hydration.md` (inline script pattern),
  `03-api-reference/03-file-conventions/proxy.md`,
  `03-api-reference/02-components/image.md` (`priority` deprecated →
  `preload`/`loading="eager"`), `02-guides/server-actions.md`.
- **Primary Dependencies**: none new (`@base-ui/react` Menu, TanStack Query,
  RHF + Zod, `sonner`, `zustand`).
- **Storage**: cookies `plp_session` (httpOnly) and `plp_signed_in`;
  `localStorage` only for the tooltip dismissal (UI preference).
- **Testing**: Vitest + RTL for `core/auth`, `features/auth`, the layout
  pieces, the Route Handler, `proxy.ts`, `next.config.ts` redirects, pages'
  metadata; Playwright `e2e/auth-login.spec.ts` (mock backend, reCAPTCHA
  stub) and the opt-in `e2e/auth-login-live.spec.ts`.
- **Target Platform**: modern browsers, 375–1440px+.
- **Performance Goals**: public pages stay static/ISR; `/auth/login`
  static; CLS ≤ 0.1 on logged-in hard loads.
- **Constraints**: the token never reaches client JS; no browser call to
  the API; no real auth request outside `AUTH_API_MODE=live`; parity ≤ 4px.
- **Scale/Scope**: 5 routes + 3 redirects + 1 Route Handler, 3 auth
  Server Actions + logout, ~14 new modules, 1 promoted shared component.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Fixed stack | Base UI menu (shadcn stack), RHF + Zod, TanStack Query for the session, `sonner`, Zustand for the previous-URL store. | ✅ |
| II. Features | `features/auth/` with `index.ts`; session primitives in `core/auth` (shared by layout and auth); PasswordField promoted to `shared/`. | ✅ |
| III. Server by default | Pages, layouts, thanks: Server Components. Client: forms, `HeaderSession`, `UserMenu`, tooltip, tracker. | ✅ |
| IV. Explicit states, 403 | `SessionView` union, action result unions, `httpClient` never throws; 401/403 on balance invalidates the session centrally in the Route Handler. | ✅ |
| V. Auth in httpOnly cookies | Token only in `plp_session` (httpOnly, Secure, SameSite=Lax); guest-only guard in `proxy.ts`; single `core/auth`; no auth data in `localStorage`. `/admin/*` guard deferred to the admin module (no admin routes yet). | ✅ (deferral noted) |
| VI. Next 16 | `proxy.ts`, async `cookies()`, awaited `searchParams`, no `"use cache"` on balance/session (`no-store`). | ✅ |
| VII. TDD ≥ 80 % | Tests first; coverage for `features/auth`, `core/auth`, layout; E2E. | ✅ |
| VIII. Aliases, zero warnings | `@core`, `@shared`, `@features`; lint clean. | ✅ |
| IX. SEO | Metadata on every page; forms canonical + OG; token/thanks pages noindex. | ✅ |
| Env variables | `AUTH_API_MODE` added to the table (PATCH) and empty in `.env.local`. | ✅ |

**Post-design re-check**: no violations.

## Project Structure

### Documentation

```text
specs/014-auth-login/
├── spec.md  plan.md  research.md  data-model.md  quickstart.md
├── contracts/{auth-api,auth-pages}.md
├── checklists/requirements.md
└── tasks.md            # includes the analyze and verification logs
```

### Source Code

```text
app/(standalone)/auth/login/page.tsx                       (+ __tests__)
app/(standalone)/auth/forgot-password/page.tsx             (+ __tests__)
app/(standalone)/auth/forgot-password/gracias/page.tsx     (+ __tests__)
app/(standalone)/auth/reset-password/page.tsx              (+ __tests__)
app/(standalone)/auth/reset-password/gracias/page.tsx      (+ __tests__)
app/api/auth/session/route.ts                              (+ __tests__)
app/providers.tsx                                          # + PreviousUrlTracker
next.config.ts                                             # + 3 redirects
proxy.ts                                                   # + guest-only guard
core/auth/
├── constants.ts  types.ts  mode.ts
├── session-cookie.ts        # codec, cookie options, token lifetime (pure)
├── session.ts               # server-only read/save/clear
├── api.ts  mock-backend.ts  # login/logout/balance (server-only)
├── session-view.ts          # builds SessionView (Route Handler)
├── actions.ts               # "use server" logout
├── use-session.ts           # client hook (TanStack Query)
├── return-url.ts            # previous-URL store + resolver
├── previous-url-tracker.tsx
└── __tests__/
features/auth/
├── index.ts  constants.ts  schemas.ts  types.ts  actions.ts
├── lib/password-reset-mock.ts
├── components/{auth-layout,auth-heading,form-mask,login-form,forgot-password-form,reset-password-form}.tsx
└── __tests__/
features/layout/
├── components/{header-session,user-menu,balance-tooltip,guest-links,inline-script}.tsx
├── lib/format-balance.ts
├── constants.ts (+ USER_MENU)  components/site-header.tsx (uses HeaderSession)
shared/components/fields/password-field.tsx   # promoted from features/register
public/images/auth/bg-auth-desktop.jpg  public/images/avatars/6.png
e2e/auth-login.spec.ts  e2e/auth-login-live.spec.ts
```

## Complexity Tracking

| Item | Why | Simpler alternative rejected because |
|---|---|---|
| Hint cookie + inline script | Avoid a guest flash on static pages | Server reads would make every public page dynamic; client-only would flash |
