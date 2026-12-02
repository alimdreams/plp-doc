# Implementation Plan: "Libro de reclamaciones" page

**Branch**: `011-libro-de-reclamaciones` | **Date**: 2026-09-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/011-libro-de-reclamaciones/spec.md`

## Summary

Migrate the public complaints book `/libro-de-reclamaciones` (single-step
form) and its standalone thank-you page `/libro-de-reclamaciones/gracias`
(Angular `front/complaints-book`). It is the third form with a submission,
so it first promotes to `shared/` the four pieces it would otherwise copy
from "Contacto"/"Quiero vender".

- **Foundational refactor** (research R2): `OutlinedTextarea` gets a
  `rows`-driven height (default unchanged), `RecaptchaError` and
  `StandaloneHeader` are extracted, and `DOCUMENT_TYPE_OPTIONS` moves to
  `shared/lib/document-types.ts`. "Contacto" and "Quiero vender" keep their
  behavior and look (FR-019, SC-008), checked by unit tests, E2E and a
  before/after measurement.
- **Options**: `GET /complaint-book/option/` from the server, 1 h
  revalidation, tag `complaints-book-options`; `SectionState<Option[]>`;
  error/empty replace the form with an alert + `RetryButton` (`updateTag`),
  keeping the intro text (R3, R4).
- **Form**: React Hook Form + Zod with the shared outlined fields,
  `OutlinedSelect`, `Recaptcha` and `RecaptchaError`; production's 14 fields,
  exact messages, focus to the first invalid field (R5).
- **Submission**: Server Action that re-validates, builds Angular's payload
  and **only with `COMPLAINTS_BOOK_SUBMIT_MODE=live`** calls
  `POST /complaint-book/`; otherwise a deterministic mock (R6, R7). Toasts on
  failure (R8); in-button spinner + "Procesando..." while pending (R9).
- **Thank-you**: new `ComplaintsBookThanks` (fixed copy, envelope SVG, lime
  band, card) under `app/(standalone)` (R10).
- **SEO**: own canonical/OG, `ContactPage` JSON-LD with the real URL, sitemap
  `yearly`/`0.3`; thank-you `noindex` (R12).
- **Parity** against production at 1440/1024/768/375, never submitting
  (R13, R14).

## Technical Context

- **Language/Version**: TypeScript 5 (strict), React 19.2, Next.js 16.3 (App
  Router, Turbopack). This Next version has breaking changes: before writing
  code, read in `node_modules/next/dist/docs/01-app/`:
  - `02-guides/forms.md` and `02-guides/server-actions.md` (submission);
  - `03-api-reference/04-functions/fetch.md` (`next.revalidate`, `next.tags`)
    and `03-api-reference/04-functions/updateTag.md` (retry);
  - `03-api-reference/04-functions/use-router.md` (`router.push`,
    `router.refresh`);
  - `03-api-reference/02-components/image.md` (`priority` is deprecated:
    `loading="eager"`/`fetchPriority="high"`);
  - `03-api-reference/04-functions/generate-metadata.md`,
    `03-api-reference/03-file-conventions/01-metadata/sitemap.md`,
    `02-guides/json-ld.md`;
  - `03-api-reference/03-file-conventions/route-groups.md` and
    `03-api-reference/03-file-conventions/loading.md` (why there is none).
- **Primary Dependencies**: none new. Already installed: `react-hook-form`,
  `zod`, `@hookform/resolvers`, `sonner`, `components/ui/select`
  (shadcn/base-ui), Tailwind 4.
- **Storage**: none. Next Data Cache for the options (tag
  `complaints-book-options`). No cookies, no `localStorage`.
- **Testing**: Vitest + RTL (client, schema, payload, mock, action, form,
  section, error, thanks, JSON-LD, metadata, sitemap, promoted `shared/`
  pieces) and Playwright `e2e/libro-de-reclamaciones.spec.ts` with the mock
  backend and the reCAPTCHA stub; regression with `e2e/contacto.spec.ts` and
  `e2e/quiero-vender.spec.ts`.
- **Target Platform**: modern browsers, 375 to 1440px and wider.
- **Project Type**: web app (Next.js, single project).
- **Performance Goals**: `/libro-de-reclamaciones` prerendered (ISR 1 h), no
  images above the fold; CLS ≤ 0.1.
- **Constraints**:
  - never a real submission outside production, and never during parity;
  - the browser never calls `api.pasalaposta.com`;
  - "Contacto" and "Quiero vender" unchanged after the refactor;
  - parity ≤ 4px; arbitrary variants `min-[768|992|1200|1400px]:` only;
  - `shared/` and `core/` never import `features/`; features never import
    each other.
- **Scale/Scope**: 2 routes, 2 endpoints, 2 Server Actions, ~6 new feature
  components/modules plus `lib/`, 2 new `shared/` components, 1 new
  `shared/lib` module, 1 modified shared field, 1 static asset.

## Constitution Check

*GATE: evaluated before Phase 0 and again after Phase 1.*

| Principle | Compliance | Status |
|---|---|---|
| I. Fixed stack | RHF + Zod, `sonner` toasts, shadcn/base-ui select, the shared reCAPTCHA wrapper (deviation from Log #7 already tracked by `006`). No new dependencies. | ✅ (see Complexity Tracking) |
| II. Features | `features/complaints-book/` (1:1 with the Angular module) with `index.ts`. What three features now use moves to `shared/` (R2); `shared/` imports no feature (`StandaloneHeader` takes `socials` as a slot). | ✅ |
| III. Server by default | Page, section, header, error wrapper, thanks and both routes are Server Components. Client: only `ComplaintsBookForm` (RHF, reCAPTCHA, toasts, router) and the existing `RetryButton`. | ✅ |
| IV. Explicit states, typed client | `SectionState<Option[]>` (success/empty/error); `ComplaintSubmitResult` union; `httpClient` never throws. 403 → `unknown` (no session exists yet; `core/auth` will own invalidation). | ✅ |
| V. Auth | No session, no guard: both pages are public and unguarded in Angular. Nothing in `localStorage`. | ✅ N/A |
| VI. Next 16 mechanics | No dynamic params; `proxy.ts` untouched; fetch `revalidate` + `tags`, `updateTag` in a Server Action; docs above read before coding. | ✅ |
| VII. TDD ≥80% | Tests first for every new and promoted module; ≥80% in `features/complaints-book/**` and still ≥80% in `shared/**`, `features/contact/**`, `features/want-to-sell/**`; E2E mandatory (full submission flow). | ✅ |
| VIII. `@` aliases, zero warnings | `@core`, `@shared`, `@features`; lint `--max-warnings=0`. | ✅ |
| IX. SEO | Title, description, canonical, OG, JSON-LD, sitemap; thank-you `noindex`. | ✅ |
| Environment variables | `COMPLAINTS_BOOK_SUBMIT_MODE` added to the constitution's table and empty in `.env.local`. | ✅ |

**Post-design re-check**: no principle violations. The only deviation is the
inherited reCAPTCHA wrapper (Complexity Tracking).

## Project Structure

### Documentation (this feature)

```text
specs/011-libro-de-reclamaciones/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── complaints-book-api.md
│   └── complaints-book-pages.md
├── checklists/requirements.md
└── tasks.md            # includes the analyze log
```

### Source Code (repository root)

```text
app/(public)/libro-de-reclamaciones/
├── page.tsx                                  # ComplaintsBookPage: metadata, JSON-LD, section, BannerCta (no loading.tsx)
└── __tests__/{metadata,page}.test.ts(x)

app/(standalone)/libro-de-reclamaciones/gracias/
├── page.tsx                                  # ComplaintsBookThanksPage: noindex, ComplaintsBookThanks + <SocialNetworks/>
└── __tests__/{metadata,page}.test.ts(x)

app/sitemap.ts, app/__tests__/sitemap.test.ts # + /libro-de-reclamaciones (yearly, 0.3)

features/complaints-book/
├── index.ts
├── types.ts                                  # ComplaintSubmitInput, ComplaintSubmitResult
├── constants.ts                              # paths, tag, revalidate, limits, copy, mock emails
├── client.ts                                 # fetchComplaintOptions (server)
├── schemas.ts                                # complaintsBookFormSchema + defaults
├── actions.ts                                # "use server": submitComplaint, retryComplaintOptions
├── json-ld.ts                                # buildComplaintsBookJsonLd
├── lib/
│   ├── submit-payload.ts                     # buildComplaintPayload
│   └── mock-backend.ts                       # mockSubmitComplaint
├── components/
│   ├── complaints-book-layout.ts             # section/row/field class names (R13)
│   ├── complaints-book-section.tsx           # Server: header + form | error
│   ├── complaints-book-form.tsx              # "use client"
│   ├── complaints-book-error.tsx             # alert + RetryButton
│   └── complaints-book-thanks.tsx            # Server: card on lime band (socials slot)
└── __tests__/…

shared/
├── components/fields/outlined-field.tsx      # MODIFIED: OutlinedTextarea height from `rows`
├── components/fields/recaptcha-error.tsx     # NEW (from contact-form / contact-step)
├── components/standalone-header.tsx          # NEW (from thanks.tsx)
├── components/thanks.tsx                     # MODIFIED: uses StandaloneHeader
├── lib/document-types.ts                     # NEW (from features/contact/constants.ts)
└── components|lib/__tests__/…

features/contact/                             # MODIFIED: imports only (document types, RecaptchaError)
features/want-to-sell/components/contact-step.tsx  # MODIFIED: RecaptchaError

public/images/complaints-book/email-book.svg  # from Angular's assets (same SHA-256)
.specify/memory/constitution.md               # + COMPLAINTS_BOOK_SUBMIT_MODE
.env.local                                    # + COMPLAINTS_BOOK_SUBMIT_MODE= (empty)
vitest.config.ts                              # coverage += features/complaints-book/**
e2e/libro-de-reclamaciones.spec.ts
```

**Structure Decision**: same pattern as `006` (app = routes, one feature
entry point, Foundational promotion to `shared/` with the other forms green
before the new page starts) plus `010`'s JSON-LD and no-`loading.tsx`
conventions.

No agent-context update script exists in `.specify/scripts/bash/` (spec-kit
1.0.6); no agent file is touched.

## Complexity Tracking

| Deviation | Why | Rejected alternative |
|---|---|---|
| Constitution Decision Log #7 says "reCAPTCHA v2 via `react-google-recaptcha`"; this page reuses `shared/components/recaptcha.tsx` (`005` R7) | Already audited for Turbopack, tested and used by two forms; this feature adds no dependency | A second reCAPTCHA implementation on the same site |

The PATCH amendment follow-up opened by `006` stays open (not done here).

## Risks and follow-up

- **Shared refactor** can shift "Contacto"/"Quiero vender". Mitigation:
  default `rows = 3` keeps 104px; extractions move markup verbatim; tests
  move first; regression checkpoint before the new page, and again at the
  end with both E2E specs and a ≤1px before/after measurement of
  `/contacto`, `/contacto/gracias`, `/quiero-vender/paso/3` and
  `/quiero-vender/gracias/1` at 1440 and 375.
- **Real submission**: the mode defaults to mock, so a deploy without the
  variable sends nothing. It must be in the production deploy checklist
  (`COMPLAINTS_BOOK_SUBMIT_MODE=live`) and in the PR notes. This is a legal
  channel: forgetting it in production silently drops complaints — call it
  out explicitly.
- **Unverified backend contract**: field types/lengths and the 400 shape are
  assumed (no `OPTIONS` actions, no real POST allowed). String phone/RUC and
  the chosen limits are the main risk; a rejection shows the backend's
  message and the fix is local to `buildComplaintPayload`/`constants.ts`.
  Ask backend to confirm (same open item as the reCAPTCHA verification).
- **Options unavailable at build time**: the page prerenders with the error
  state; the retry (or the 1 h revalidation) recovers it, as `003`/`010`.
- **Parity without submitting**: every non-GET to `*/complaint-book/*` is
  aborted on both sides and a request log must show 0 POSTs.
- **Regulatory scope**: production lacks fields that Peru's virtual
  complaints-book rules may require; out of scope (spec Assumptions), flagged
  for business/legal.
