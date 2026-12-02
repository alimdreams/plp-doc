# Implementation Plan: Sealed-envelope opening page (`/sobre-cerrado`)

**Branch**: `034-sobre-cerrado-apertura` (spec folder only; work stays on `main`) | **Date**: 2026-11-11 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/034-sobre-cerrado-apertura/spec.md`

## Summary

Port Angular's `closed-envelope` module (map [`sealed-envelope-opening.md`](../_source-maps/sealed-envelope-opening.md))
with exact parity except DV1–DV6:

- **Route** (research R1–R2, [contracts/ui.md](./contracts/ui.md) §1): `app/(standalone)/sobre-cerrado/page.tsx`
  (Server Component; awaits `searchParams`; no/empty `token` → `redirect("/")`; metadata title/description +
  `robots: noindex`), and `app/(standalone)/sobre-cerrado/[...rest]/page.tsx` that redirects to
  `/sobre-cerrado` keeping the query string. No `next.config.ts` change (R2), no sitemap entry (DV5).
- **Server** (R3–R5, [contracts/server.md](./contracts/server.md)): Server Action `openSealedEnvelopes(token,
  input)` re-validates with Zod, posts `{email, pin, recaptcha}` as typed to `POST /sealed/{token}/open/`
  through `httpClient` (no session header, `no-store`), maps the answer defensively into `OpenedLot`, and
  maps failures with the shared `firstErrorMessage` (DV1) or "Error al procesar datos". The PIN is never
  logged.
- **UI** (R6–R10, [contracts/ui.md](./contracts/ui.md)): new feature `features/sealed-envelope/` — client
  container `SealedEnvelopeView` (form ↔ result; "Regresar" remounts the form), presentational
  `OpenEnvelopesForm` (RHF + Zod, shared `OutlinedInput`, `Recaptcha`, `RecaptchaError`, `sonner` toast),
  `OffersResult`, `OfferCard`, `LotCarousel` (Swiper: loop, 800 ms, 26 px, Navigation + A11y), inside the
  shared `StandaloneHeader` with `<SocialNetworks />` and a 383 px yellow band.
- **Reuse**: `StandaloneHeader`, `SocialNetworks` (`@features/layout`), `Recaptcha`, `RecaptchaError`,
  `OutlinedInput`, `firstErrorMessage`, `EMAIL_PATTERN` / `ERROR_REQUIRED` / `ERROR_SUBMIT_UNKNOWN`,
  `parseLimaDateTime` (`@features/auctions`), Swiper (already a dependency).

## Technical Context

- **Language/Version**: TypeScript 5 strict, React 19.2, Next.js 16.3.6 (App Router, Turbopack), Node 24.
  Next docs to read before coding: `node_modules/next/dist/docs/01-app/` — `page.md` (`searchParams` as a
  Promise), `redirect.md`, Server Actions (`"use server"`), Metadata `robots` (AGENTS.md).
- **Primary Dependencies** (all existing): React Hook Form + `@hookform/resolvers` + Zod, `sonner`, Swiper
  (`swiper/react`, `swiper/modules`), `next/image`, Tailwind v4. No new dependency.
- **Storage**: none (the result lives only in component state; a reload shows the form again).
- **Testing**: Vitest + RTL (unit project); Server Action tests against `startLocalApi`
  (`core/__tests__/local-api.ts`), no `fetch`/`httpClient` mock; one Playwright spec for the redirects and
  the form (no backend write); one opt-in live spec gated by owner-provided QA credentials (deferred,
  owner-gated); 031 parity harness for the form state, owner sign-off for the result state.
- **Target Platform**: desktop and mobile browsers (1440/1024/768/375).
- **Project Type**: web application (Next.js frontend over the external REST API).
- **Performance Goals**: one request per submit; page is dynamic (`searchParams`), no Data Cache.
- **Constraints**: Angular copy verbatim; 1 s success pause (parity); no double submit; PIN never logged;
  zero ESLint warnings; ≥ 80 % coverage of `features/sealed-envelope/**` and the two route files.
- **Scale/Scope**: 1 new feature folder (~14 files), 2 route files, 1 `vitest.config.ts` coverage edit,
  2 Playwright specs.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.* Constitution v2.1.0.

| Principle | Status | Notes |
| --- | --- | --- |
| I. Fixed stack | ✅ | RHF + Zod, `sonner` toast (decision #2), shared reCAPTCHA v2 wrapper (decision #7 as implemented in 005), Tailwind. |
| II. Feature structure | ✅ | New `features/sealed-envelope/` with one `index.ts`; cross-feature imports only via `@features/layout` and `@features/auctions`; kebab-case files. |
| III. Server Components default | ✅ | Page and redirect route are Server Components; `"use client"` only in the view, form, result, carousel and hook. |
| IV. Typed client, explicit states, no mocks | ✅ | `httpClient.post`; view state is a discriminated union (`form` / `sending` / `result`), result has `empty` offers handling; no mock backend, tests use `startLocalApi`. 403 here is a page-level failure (FR spec edge case): the call carries no session, so there is no session to invalidate. |
| V. Auth in httpOnly cookies | ✅ | No session read or sent (FR-003); nothing in browser storage. |
| VI. Next 16 mechanics | ✅ | `await searchParams`; no `proxy.ts` change (not a protected route); no `"use cache"`. Swiper already audited for Turbopack (015 gallery). |
| VII. Testing, Strict TDD | ✅ | Every implementation task preceded by its RED test; ≥ 80 % coverage; Playwright for the redirects and form; live result path is an owner-gated opt-in spec. |
| VIII. `@` imports, zero warnings | ✅ | Aliases across top-level folders; `npm run lint -- --max-warnings=0`. |
| IX. SEO | ✅ (justified) | Public route with `title` + `description` and `robots: { index: false, follow: false }`, no sitemap entry (DV5: private data / redirect-only without token). No `openGraph`/`canonical`, following the noindex standalone thank-you pages (005/006/013). |
| Env vars table | ✅ | No app variable. Test-only `E2E_SEALED_ENVELOPE_*` (like `E2E_LIVE_*`). |
| Decision Log | ✅ | #2 toast, #7 reCAPTCHA kept. |

**Result: PASS, no violations.** Post-design re-check (after data-model, contracts, quickstart): PASS.

## Project Structure

### Documentation (this feature)

```text
specs/034-sobre-cerrado-apertura/
├── spec.md
├── plan.md              # this file
├── research.md          # R1–R12
├── data-model.md        # token, form values, payload, OpenedLot, ReceivedOffer, result, view state
├── quickstart.md        # tests, e2e, parity, owner-gated live capture
├── contracts/
│   ├── server.md        # Server Action ↔ POST /sealed/{token}/open/
│   └── ui.md            # routes, components, copy, behaviour, classes
├── checklists/
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
app/(standalone)/sobre-cerrado/
├── page.tsx                         # NEW Server Component: token gate, metadata, <SealedEnvelopeView>
├── [...rest]/page.tsx               # NEW redirect to /sobre-cerrado keeping the query
└── __tests__/{page,rest-page}.test.tsx
features/sealed-envelope/            # NEW
├── index.ts                         # SealedEnvelopeView, SEALED_ENVELOPE_METADATA
├── constants.ts                     # copy, metadata, SUCCESS_DELAY_MS, carousel config, assets
├── types.ts                         # OpenFormValues, OpenedLot, ReceivedOffer, OpenResult
├── schemas.ts                       # openFormSchema
├── mappers.ts                       # mapOpenedLot (defensive)
├── actions.ts                       # "use server" openSealedEnvelopes
├── lib/format.ts                    # formatMoney, formatOfferDate, formatOfferTime
├── hooks/use-open-envelopes.ts      # view state machine, in-flight guard, 1 s pause
├── components/
│   ├── sealed-envelope-view.tsx     # container: band + header + form|result
│   ├── open-envelopes-form.tsx
│   ├── offers-result.tsx
│   ├── offer-card.tsx
│   └── lot-carousel.tsx
└── __tests__/…
vitest.config.ts                     # coverage include/exclude for the feature and route (034-owned lines)
e2e/sobre-cerrado.spec.ts            # NEW redirects + form (no submit to the backend)
e2e/sobre-cerrado-live.spec.ts       # NEW opt-in, owner-gated (QA token/email/PIN)
```

**Structure Decision**: single Next.js app (existing layout). One new feature folder and one route folder
in `(standalone)`; the only edit to an existing file is `vitest.config.ts` (coverage lists).

**Parallel-work boundary (with 035 and 033)**: 034 never edits `next.config.ts`,
`app/__tests__/next-config.test.ts` (035) or `app/layout.tsx`, `.env.example`, `core/analytics/**`,
`app/(standalone)/registrarse/**`, the constitution env table (033). The single file 034 shares with any other
spec is `vitest.config.ts`; 033 is planned not to touch it (its code lives under the already-covered `core/**`).

## Slices (on `main`, sequential, one commit per slice)

| # | Slice | Story | Commit message |
| --- | --- | --- | --- |
| S1 | Rules, mapping, formatting, action | Found. | `feat(sealed-envelope): add the opening action and the result mapping` |
| S2 | Route, token gate and form | US1, US3 | `feat(sealed-envelope): add the /sobre-cerrado opening form` |
| S3 | Result view and carousel | US1 | `feat(sealed-envelope): show the received offers` |
| S4 | Failures and retry | US2 | `feat(sealed-envelope): show opening failures and reset the reCAPTCHA` |
| S5 | Visual parity | US4 | `style(sealed-envelope): match the Angular layout` |
| S6 | E2E + records | Polish | `test(sealed-envelope): add the e2e and record parity` |

## Complexity Tracking

No constitution violations to justify.

## Risks and owner actions

| ID | Risk / action | Mitigation |
| --- | --- | --- |
| K1 | Success shape never observed (SQ2) | Defensive mapper (missing fields → empty, never "undefined"/"NaN"); owner-gated live spec O1 confirms; mismatch → spec follow-up |
| K2 | `created_at` format unknown (naive Lima vs ISO with offset) | Formatter accepts both (R8), tested under 3 time zones |
| K3 | Opening may be one-shot server-side (token consumed) | Live spec is opt-in and run only with owner-provided credentials (O1) |
| O1 | Owner: QA token + email + PIN for `E2E_SEALED_ENVELOPE_*` (success and one wrong PIN) | deferred task, before final sign-off |
| O2 | Owner: side-by-side visual sign-off of the result state at 4 widths (SC-005) | after S5 / O1 |
