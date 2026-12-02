# Implementation Plan: "Registrarse" page

**Branch**: `013-registrarse` | **Date**: 2026-09-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/013-registrarse/spec.md`

## Summary

Migrate the public registration `/registrarse` (single-page form, Angular
`front/register`), its standalone thank-you page
`/registrarse/gracias/[type]` and the legacy `/registrarse/paso/:step`
redirect.

- **Foundational refactor** (research R2): `CheckboxBox` extracted from
  want-to-sell; outlined fields gain `invalid` (red without message) and
  `prefix`/`suffix`; `StandaloneHeader` gains the dark logo. Existing pages
  unchanged (FR-013, SC-006).
- **Data**: `GET /register-page/1/` and `GET /occupations/` from the server,
  1 h revalidation, tags; `SectionState`; error replaces the form with an
  alert + `RetryButton` (R3).
- **Form**: RHF + Zod (`createRegisterSchema(otherOccupationIds)`), the
  shared outlined fields, `OutlinedSelect`, `IMaskInput` for the birth date,
  a `PasswordField` (lock, eye toggle, counter), two `CheckboxBox`es,
  `Recaptcha` + `RecaptchaError`; production's messages (R5, R6).
- **Submission**: server action `submitRegistration` re-validates (rebuilding
  the schema from cached occupations), builds Angular's payload and **only
  with `REGISTER_SUBMIT_MODE=live`** calls `POST /users/`; otherwise the
  mock (R7). Toast on failure; `router.push` to the thanks on success.
- **Thank-you**: `RegisterThanks` (CMS copy, `email.svg`, dark logo) under
  `app/(standalone)`, plus `RegistrationPixel` (R9).
- **SEO**: metadata, canonical/OG, `WebPage` JSON-LD, sitemap entry;
  thanks `noindex`.
- **Parity** against production at 1440/1024/768/375, never submitting.

## Technical Context

- **Language/Version**: TypeScript 5 (strict), React 19.2, Next.js 16.3 (App
  Router, Turbopack). Breaking changes: read in
  `node_modules/next/dist/docs/01-app/` before coding:
  `02-guides/forms.md`, `02-guides/server-actions.md`,
  `03-api-reference/04-functions/updateTag.md`,
  `03-api-reference/05-config/01-next-config-js/redirects.md`,
  `03-api-reference/02-components/image.md` (`priority` deprecated →
  `loading="eager"`), `03-api-reference/03-file-conventions/dynamic-routes.md`
  (`params` is a `Promise`).
- **Primary Dependencies**: none new (`react-hook-form`, `zod`,
  `@hookform/resolvers`, `sonner`, `react-imask`, shadcn select, Tailwind 4).
- **Storage**: none. Next Data Cache (tags `register-content`,
  `register-occupations`). No cookies, no `localStorage`.
- **Testing**: Vitest + RTL (client, schema, date/age helpers, payload,
  mock, actions, form, password field, section, error, thanks, pixel,
  JSON-LD, pages metadata, sitemap, next.config redirect, promoted shared
  pieces) and Playwright `e2e/registrarse.spec.ts` with the mock backend and
  the reCAPTCHA stub; regression E2E `quiero-vender`, `libro-de-reclamaciones`.
- **Target Platform**: modern browsers, 375–1440px+.
- **Performance Goals**: `/registrarse` prerendered (ISR 1 h), CLS ≤ 0.1.
- **Constraints**: no real registration ever outside production (and never
  during parity); the browser never calls `api.pasalaposta.com`; parity ≤ 4px;
  arbitrary `min-[…px]:` variants only; `shared/`/`core/` never import
  features; features never import each other.
- **Scale/Scope**: 2 routes + 1 redirect, 3 endpoints, 2 server actions,
  ~9 feature modules, 1 new shared component, 3 modified shared components,
  1 asset.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I. Fixed stack | RHF + Zod, `sonner`, shadcn select, `react-imask` (log #3). No new deps. | ✅ |
| II. Features | `features/register/` with `index.ts`; the checkbox box moves to `shared/` (second consumer). | ✅ |
| III. Server by default | Page, section, header, error wrapper, thanks: Server Components. Client: `RegisterForm`, `PasswordField`, `RegistrationPixel`, existing `RetryButton`. | ✅ |
| IV. Explicit states | `SectionState` for both fetches; `RegisterSubmitResult` union; `httpClient` never throws. | ✅ |
| V. Auth | No session; `RegisterGuard` is dead code (research R1) — the steps it guarded no longer exist. Nothing in `localStorage`. | ✅ N/A |
| VI. Next 16 | `params` awaited; redirect in config; `proxy.ts` untouched; `updateTag`; docs read. | ✅ |
| VII. TDD ≥80% | Tests first; ≥80% (target 100%) in `features/register/**`; shared still ≥80%; E2E. | ✅ |
| VIII. Aliases, zero warnings | `@core`, `@shared`, `@features`; lint clean. | ✅ |
| IX. SEO | title, description, canonical, OG, JSON-LD, sitemap; thanks noindex. | ✅ |
| Env variables | `REGISTER_SUBMIT_MODE` added to the table and empty in `.env.local`. | ✅ |

**Post-design re-check**: no violations. The shared reCAPTCHA wrapper
deviation (log #7) is inherited from `005`/`006`.

## Project Structure

### Documentation

```text
specs/013-registrarse/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── register-api.md
│   └── register-pages.md
├── checklists/requirements.md
└── tasks.md            # includes the analyze log
```

### Source Code

```text
app/(public)/registrarse/page.tsx                       # RegisterPage (+ __tests__)
app/(standalone)/registrarse/gracias/[type]/page.tsx    # RegisterThanksPage (+ __tests__)
app/sitemap.ts                                          # + /registrarse
next.config.ts                                          # + redirects() (+ app/__tests__/next-config.test.ts)
features/register/
├── index.ts
├── constants.ts  types.ts  schemas.ts  client.ts  actions.ts  json-ld.ts
├── lib/{birth-date,occupation,submit-payload,mock-backend}.ts
├── components/{register-section,register-form,register-error,register-thanks,registration-pixel}.tsx
├── components/fields/password-field.tsx
├── components/register-layout.ts
└── __tests__/
shared/components/fields/{checkbox-box.tsx (new), outlined-field.tsx, outlined-select.tsx}
shared/components/standalone-header.tsx
features/want-to-sell/components/fields/asset-checkbox-list.tsx  # uses CheckboxBox
public/images/register/email.svg
e2e/registrarse.spec.ts
```

## Complexity Tracking

None beyond the inherited reCAPTCHA wrapper.
