# Implementation Plan: Public Content in the Initial HTML (No JavaScript)

**Branch**: `043-contenido-sin-javascript` (spec folder only; work on `main`) | **Date**: 2026-11-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/043-contenido-sin-javascript/spec.md`

## Summary

Public pages must show their main content in the first HTML response, not a skeleton that JavaScript later replaces.

1. Delete the four public route-level `loading.tsx` files. Without them, the page content is not wrapped in a Suspense boundary with a skeleton fallback, so it is part of the shell.
2. Want-to-sell steps render their real forms on the server and on the first client render, with empty values (and the progress cookie's person-type hint for step 3). The persisted draft is applied after hydration with `reset`, in an effect, without a placeholder.
3. Delete the placeholder helpers and the skeleton components that only the removed files used.
4. Scan every public route for skeletons in the shell and record the results.

No route, data, cache tag, action or revalidation change.

## Technical Context

**Language/Version**: TypeScript 5, React 19.2, Next.js 16.3 App Router.

**Primary Dependencies**: react-hook-form 7.88 (`reset`), zustand 5 (`persist`, `createJSONStorage`), zod, Zod resolvers.

**Storage**: `localStorage` for the want-to-sell draft (unchanged); httpOnly cookies `wts_progress` and `wts_person` (unchanged).

**Testing**: Vitest + Testing Library (jsdom). The hydration test uses `react-dom/client` `hydrateRoot` and `react-dom/server` `renderToStaticMarkup`. Playwright (Chrome channel) for the browser check, with and without JavaScript.

**Target Platform**: Web, all viewports.

**Project Type**: Web application (single Next.js app).

**Performance Goals**: The public pages render their cached content in the first response. No additional upstream requests.

**Constraints**:
- No `next build` (it would clobber the running dev server's `.next`).
- Alias imports only (`@features`, `@shared`, `@core`, `@app`, `@/`).
- Admin and standalone loading files are out of scope.

**Scale/Scope**: 4 loading files deleted; 3 want-to-sell step components changed; 1 shared placeholder module and 1 field module trimmed; 3 feature skeletons deleted; tests added and updated; spec modules updated.

## Constitution Check

- **Feature-first structure**: the changes stay in `features/want-to-sell`, the three removed skeleton features, and the route folders. ✅
- **Path aliases only**: every import and `vi.mock` path uses an alias. ✅
- **Strict TDD**: the route and markup tests were written first and seen to fail (loading files present, placeholder in the markup). ✅
- **Draft stays on the client**: `localStorage` for form data, httpOnly cookies for guards (Principle V unchanged). ✅
- **No new dependencies**. ✅

## Project Structure

### Documentation (this feature)

```text
specs/043-contenido-sin-javascript/
├── spec.md
├── plan.md               # this file
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── no-js-rendering.md
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
app/(public)/contacto/loading.tsx                     # deleted
app/(public)/como-participar/loading.tsx              # deleted
app/(public)/quienes-somos/loading.tsx                # deleted
app/(public)/quiero-vender/paso/[step]/loading.tsx    # deleted
app/(public)/{contacto,como-participar,quienes-somos}/__tests__/no-loading.test.ts     # new
app/(public)/quiero-vender/paso/[step]/__tests__/no-loading.test.ts                    # new

features/want-to-sell/components/contact-step.tsx     # no placeholder; draft applied after hydration
features/want-to-sell/components/assets-step.tsx      # no placeholder; draft applied after hydration
features/want-to-sell/components/step-form-layout.tsx # FieldSkeleton, StepFormPlaceholder removed
features/want-to-sell/components/fields/asset-checkbox-list.tsx  # AssetCheckboxListSkeleton removed
features/want-to-sell/__tests__/no-js-render.test.tsx # new: server markup, hydration, draft after hydration

features/contact/components/contact-skeleton.tsx      # deleted (+ its test, + index export)
features/participate/components/participate-skeleton.tsx  # deleted (+ its test, + index export)
features/about/components/about-skeleton.tsx          # deleted (+ its test, + index export)

specs/003-quienes-somos/spec.md, specs/004-como-participar/spec.md,
specs/005-quiero-vender/spec.md, specs/006-contacto/spec.md   # dated Change log entries
```

## Key Design Decisions (details in research.md)

1. **No route-level loading UI on public pages.** Removing `loading.tsx` removes the Suspense fallback that became the shell. Content renders in the first response.
2. **Neutral first render, draft after hydration.** Every want-to-sell form uses empty defaults (the module's `EMPTY_DRAFT`) on the server and in the hydration pass. The draft is applied with `reset` in an effect once `useDraftHydrated()` is true.
3. **Type from the cookie, then the draft.** Step 3 renders the cookie's person type (`personTypeHint`), falling back to the individual form. After hydration the draft's type wins; the form is keyed by its type so the legal-entity schema and fields remount cleanly.
4. **Redirect rule kept.** After hydration, a visitor with no person type (no draft, no submitted type on this mount) is sent to step 1. The form renders nothing while that redirect is pending.
5. **Delete what is dead.** Placeholder helpers and the skeletons that only the removed files used are deleted with their tests. `WantToSellSkeleton` stays for the step page's "loading" branch.

## Risks

- **Latency of the first response.** Without a skeleton, a page waits for its cached reads before the first byte of content. The reads are the same ones the streamed segment already waited for; accepted.
- **Draft flash.** The first client paint shows empty values and the draft fills them in an effect. The draft is in `localStorage`, so the fill happens before the visitor can act; accepted.
- **Stale person-type cookie.** A cookie of "2" with an individual draft remounts the form as individual after hydration; covered by the keyed remount.

## Complexity Tracking

None. One effect per step, one key on the contact form, and deletions.
