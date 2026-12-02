# Implementation Plan: Multiple auctions — company terms and conditions

**Branch**: `028-multiple-terms-conditions` | **Date**: 2026-10-12 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/028-multiple-terms-conditions/spec.md`

## Summary

Bring `/subastas-multiples` and `/subastas-multiples/[uid]` to parity with
the Angular app's October 2026 terms-and-conditions work (`feature/live`
`9cffef03`, source map `specs/_source-maps/multiple-terms-conditions.md`),
as an extension of `features/auctions` (015/017) — no new feature folder.

- **Detail — "Participar Ahora"** becomes a checked flow: session →
  `allowed` (balance) → terms acceptance (once per company per Lima day,
  stored exactly like Angular) → room URL. A `useParticipation` hook owns
  the state machine, double-press lock and dialogs; `ParticipateButton`
  renders the busy state.
- **Terms dialog** `CompanyTermsDialog` (Base UI), `read` and `accept`
  modes; PDF rendered with `pdfjs-dist` through a small `TermsPdfViewer`
  (canvas pages, fit-to-width, scroll-end detection), text fallback exactly
  as Angular, except that a failed PDF with no text shows a message
  instead of Angular's empty area (owner decision).
- **List — company header**: when filtered by one company, a client island
  `CompanyHeader` replaces the heading (logo, name, description, terms
  button with the pending-while-loading behaviour).
- **Server layer**: two new Route Handlers — `company/[id]` (public,
  cached) and `multiple-rooms/[slug]/allowed` (Bearer, never cached). The
  PDF is downloaded **directly** from the backend's address, like Angular
  (research R1): the bucket's CORS only admits `www.pasalaposta.com`, a
  refusal is handled as a failed load and the owner asks the backend team to
  lift it. Fixtures and local PDFs for every state. No new environment variable.
- **Gate**: the PDF library is added only after spike T001 proves it builds
  and renders under Next 16 + Turbopack (constitution VI).

## Technical Context

- **Language/Version**: TypeScript 5 strict, React 19.2.8, Next.js 16.3.6
  (App Router, Turbopack, `cacheComponents` off, as 015–018). The Next docs
  in `node_modules/next/dist/docs` are read at the start of implementation
  (`AGENTS.md`). Node v24.21.0.
- **Primary Dependencies**: existing — `@base-ui/react` (Dialog, AlertDialog),
  `@tanstack/react-query`, `sonner`, `sanitize-html` (via
  `core/sanitize-rich-text`), `next/image`. **New**: `pdfjs-dist@6.4.299`
  (current `latest`; `engines.node >=22.13 || >=24` ✓), pending spike T001.
- **Storage**: browser `localStorage` for the acceptance record only
  (data-model §4); no cookies, no server state. Next Data Cache for the
  company read (300 s). Nothing for balance (never cached).
- **Testing**: Vitest + RTL (TDD, coverage ≥ 80 %, target 100 % on new and
  changed files), `pdfjs-dist` mocked in jsdom; Playwright
  `e2e/subastas-multiples.spec.ts` extended (mode `AUCTIONS_API_MODE=mock`,
  port 3100) + regression of `e2e/subastas.spec.ts` and
  `e2e/subastas-sobre-cerrado.spec.ts`.
- **Target Platform**: modern browsers 375–1440 px+; Node server.
- **Project Type**: web app (single Next.js project).
- **Performance Goals**: first PDF page visible ≤ 1 s after opening when
  prefetched (SC-004); company read never delays the list's first results
  (SC-010); detail stays ISR.
- **Constraints**: browser requests only same-origin, plus the existing S3
  media and, as in Angular, the terms PDF address returned by the backend; no write or Bearer call outside `AUCTIONS_API_MODE=live`; session
  token never reaches the browser; production GET/HEAD-only in every
  automated or parity step; `/sala-subasta-multiple/{slug}` linked verbatim
  and resolving to not-found (017 FR-014); behaviour identical to Angular
  (spec Clarifications — product-owner rule).
- **Scale/Scope**: 0 new routes/pages, 2 new Route Handlers, 1 new hook pair
  (`use-company-terms`, `use-participation`), ~6 new components in
  `components/terms/`, 3 small client libs (`terms-acceptance`,
  `terms-pdf-cache`, `terms` helpers), ~8 small edits to shipped 015/017
  modules (mappers, types, kinds, list page, participate button, card,
  fixtures, copy), 3 mock PDFs, 1 dependency, 0 env variables.

## Constitution Check

*GATE: evaluated before Phase 0 and again after Phase 1.*

| Principle | Compliance | Status |
|---|---|---|
| I. Fixed stack | UI on Base UI/shadcn dialog + Tailwind; client fetching through TanStack Query (`useQuery` company, `useMutation` allowed); toasts/dialogs through the existing system; **one new dependency** (`pdfjs-dist`) for a capability the stack lacks (PDF rendering) — not a replacement of any fixed choice. | ✅ (new dependency noted, gated by T001) |
| II. Features | No new folder: lives in `features/auctions` (inherited two entry points `index.ts` + `server.ts`, 015 T028); terms components in `components/terms/`. | ⚠ inherited deviation (unchanged) |
| III. Server by default | Pages and list shell stay Server Components. Client islands only where state/browser APIs are needed: `CompanyHeader`, `CompanyTermsDialog`, `TermsPdfViewer`, `ParticipateButton`/`useParticipation`. `localStorage` is touched only inside `lib/terms-acceptance.ts` (called from client code). | ✅ |
| IV. Explicit states, 403 | `SectionState`/discriminated unions for company read (`ok/empty/error`), entry check (`ok/guest`), PDF (`loading/ready/failed`); `httpClient` never throws; 401/403 on the Bearer read → `clearSession()` + guest shape (+ client `reset()`). | ✅ |
| V. httpOnly auth | Bearer only server-side; the browser gets `hasBalance` only. `localStorage` holds a **calendar date per company**, not session/auth data (the DoD rule targets session/auth storage) — documented in research R4. | ✅ (note) |
| VI. Next 16 | `params` awaited; `force-dynamic` + `no-store` for balance; Data Cache only for the public company read; no `"use cache"` on balance/session data; `pdfjs-dist` audited for Turbopack **before** use (T001 gate); no `proxy.ts` change. | ✅ (gate) |
| VII. TDD ≥ 80 % | Tests first per module; coverage `include` += new files; Route Handlers tested for success/error/authorization; e2e for US1–US4. | ✅ |
| VIII. Aliases, zero warnings | `@core`, `@shared`, `@features`, `@app`; `@/components/ui` per shadcn convention; `lint --max-warnings=0` (logo via `next/image`, no raw `<img>`). | ✅ |
| IX. SEO | No route/metadata change (017 stays). | ✅ |
| Env variables | None new; `AUCTIONS_API_MODE` row wording PATCH as a DoD task. | ✅ (DoD task) |
| Decision #6 / V (`MultipleAuctionsGuard` always `true`) | Angular now enforces a real guard on the **room** (map §6.1). The room is out of scope here; its future spec must amend this decision. Recorded, not edited. | ⚠ follow-up |

**Post-design re-check** (after data-model and contracts): no new
violations. The two ⚠ rows are inherited/forward-looking and unchanged in
scope.

## Project Structure

### Documentation (this feature)

```text
specs/028-multiple-terms-conditions/
├── spec.md
├── plan.md                  # this file
├── research.md              # R1–R12
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── api.md               # upstream endpoints + mock behaviour
│   ├── pages.md             # UI behaviour, dialogs, copy
│   └── route-handlers.md    # 3 new internal handlers + query keys
├── checklists/requirements.md
└── tasks.md                 # /speckit-tasks
```

### Source Code (repository root)

```text
app/api/auctions/
├── company/[id]/route.ts                        # new — public company terms (cached 300 s)
├── multiple-rooms/[slug]/allowed/route.ts       # new — Bearer entry check, no-store

features/auctions/
├── index.ts / server.ts          # + exports (CompanyHeader, types) / (fetchCompany, fetchMultipleAllowed)
├── types.ts                      # + CompanyTerms, MultipleEntryCheck; FilterOptions.companies logo/description; AuctionCompany id/termsPdfUrl
├── mappers.ts, detail-mappers.ts # + company id/terms_pdf; filter company logo/description; mapCompanyTerms
├── kinds.ts                      # + companyHeader flag (multiple only)
├── constants.ts                  # + TERMS_COPY
├── client.ts                     # + fetchCompany(id) (Data Cache 300 s, mock-aware)
├── writes.ts                     # + fetchMultipleAllowed(slug)
├── lib/
│   ├── terms.ts                  # visibleText, hasTerms, dialogTitle, buttonLabel (pure)
│   ├── terms-acceptance.ts       # localStorage record, Lima date (client)
│   └── terms-pdf-cache.ts        # prefetch/getData/evict-on-failure (client, direct fetch)
├── hooks/
│   ├── use-company-terms.ts      # useQuery over /api/auctions/company/[id]
│   └── use-participation.ts      # state machine + lock + dialogs wiring
├── mocks/
│   ├── multiple-fixtures.ts      # + company terms table, reserved companies/auctions
│   └── mock-backend.ts           # + mockCompany, mockMultipleAllowed
└── components/
    ├── list/auction-list-page.tsx        # + CompanyHeader when kind config allows and filter is a company
    ├── terms/
    │   ├── company-header.tsx            # "use client" island
    │   ├── company-terms-dialog.tsx      # "use client" Base UI dialog, read/accept
    │   └── terms-pdf-viewer.tsx          # "use client" pdf.js canvas pages
    └── multiple/
        ├── participate-button.tsx        # busy state + useParticipation (guest/disabled branches unchanged)
        └── multiple-card.tsx             # + company id/slug/termsPdf props, prefetch on mount

public/mock/terms/                         # bases-administrativas.pdf (6 pp), … generated
scripts/make-mock-terms-pdf.mjs            # dependency-free generator for the fixtures
e2e/subastas-multiples.spec.ts             # + terms scenarios
vitest.config.ts                           # coverage include += new route handlers/files
package.json                               # + pdfjs-dist (after T001)
.specify/memory/constitution.md            # AUCTIONS_API_MODE row wording PATCH (DoD)
```

**Structure Decision**: same pattern as 015–018 (app = routes/handlers;
one domain module keyed by `AuctionKind`; per-user data through Route
Handlers reading `core/auth`). Terms UI lives in `components/terms/` because
it is shared by the list header and the detail flow and is meant to be
adopted later by online/sealed (FR-025) without moving files. Client-only
browser concerns (storage, PDF cache, pdf.js) are isolated in `lib/` and one
viewer component so the server bundle never imports them.

### Rendering per surface

| Surface | Mode | Server work | Client islands |
|---|---|---|---|
| `/subastas-multiples` | dynamic (searchParams, unchanged) | filters now carry logo/description | `CompanyHeader` (+ `CompanyTermsDialog`/`TermsPdfViewer` on demand) |
| `/subastas-multiples/[uid]` | ISR 60 s (unchanged) | detail now exposes company id + PDF url | `MultipleCard` → `ParticipateButton` (+ dialogs) |
| `/api/auctions/company/[id]` | public, CDN-cacheable | upstream read + sanitise | — |
| `/api/auctions/multiple-rooms/[slug]/allowed` | dynamic, no-store | Bearer read | — |

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|---|---|---|
| New dependency `pdfjs-dist` | The spec requires all pages, fit-to-width, and "scrolled to the end" detection (FR-014, FR-016); nothing in the stack renders PDFs | Native `<iframe>/<object>` cannot report scroll position or fit width consistently (research R2) |
| Spike gate T001 before any PDF UI | Constitution VI requires auditing third-party libs for Turbopack; the library's v6 line was not verified here | Building the dialog first risks a late dead end |
| Route prefix `multiple-rooms/[slug]` | Next rejects `[uid]` and `[slug]` at the same level under `multiple/`; the value is a company slug | Reusing `[uid]` would mislead readers (research R6) |
| Inherited: two entry points of `features/auctions` | 015 T028 (server-only boundary) | Single entry breaks `next build` — still pending the user's amendment |
| Parity quirks kept (MT5 plain-anchor reload, MT6 per-browser record); one deliberate difference: failure message instead of MT1's empty area | Product-owner rule: behave exactly as Angular, plus the failure message he asked for | Fixing the other quirks would diverge from the requested parity |

## Risks and follow-up

- **pdf.js v6 + Turbopack** unverified → T001 gate; fallbacks in research R2.
- **`allowed` payload** unverified (needs a session) → parsed defensively;
  manual check in quickstart §4 against a real session before release.
- **PDF CORS**: off `www.pasalaposta.com` real PDFs fail (verified) →
  failure message / text fallback; the owner talks to the backend team.
  Real-PDF e2e uses local fixtures.
- **Deployed Angular** may lag `feature/live`; differences found later are
  spec corrections (spec Assumptions).
- **Shared default terms text** across six companies (map §7) looks like a
  fallback; nothing to do, but the dialogs must cope with ~40 KB of HTML.
- **Room module** (out of scope) must honour the acceptance record
  (data-model §4) and amend constitution decision #6.
