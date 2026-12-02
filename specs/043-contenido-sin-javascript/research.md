# Research: Public Content in the Initial HTML (No JavaScript)

**Date**: 2026-11-25

**Context**: With JavaScript disabled, `/contacto` and `/quiero-vender` showed only skeletons. The owner wants the real content in the initial HTML, for SEO and resilience.

## R1 — Streaming, Suspense and what a visitor without JavaScript gets

Next.js streams the page in chunks aligned with `<Suspense>` boundaries (`node_modules/next/dist/docs/01-app/02-guides/streaming.md`). The static shell, which includes each boundary's fallback, is sent immediately. When a boundary's content is ready, React streams its HTML inside a hidden `<div hidden id="S:n">` together with an inline script that swaps it in for the fallback.

Consequences for a visitor without JavaScript:

- The shell is what they get. If the fallback is a skeleton, the skeleton is what they see, forever. The swap script never runs.
- The streamed segment does reach the HTML, but it is hidden and not placed in the DOM by anything but that script.

Measured on the dev server (before): `/contacto` had 15 skeletons in the shell, `/como-participar` 10, `/quienes-somos` 8, `/quiero-vender/paso/1` 10, and none of the streamed segments were in the shell.

**Decision**: a page's main content must not be inside a Suspense boundary whose fallback is a skeleton. Streaming stays for the parts that really are slow; the public pages here do not need it.

## R2 — `loading.tsx` and why it was removed

`loading.js` wraps the page in a `<Suspense>` boundary with the loading component as the fallback (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/loading.md`). For public pages it has one effect only: the skeleton becomes the shell. The page's own data is cached, so the skeleton shows for a moment only to JavaScript visitors, and the page would be just as fast without it.

Removed: `app/(public)/contacto/loading.tsx`, `app/(public)/como-participar/loading.tsx`, `app/(public)/quienes-somos/loading.tsx`, `app/(public)/quiero-vender/paso/[step]/loading.tsx`.

Kept: all `(admin)` and `(standalone)` loading files. They are logged-in or transactional pages, out of scope for the owner's request.

Trade-off: during client navigation, React keeps the previous page on screen until the new page is ready, instead of showing the skeleton. For cached content this is acceptable. The `/quiero-vender/paso/[step]` page reads cookies on step 3, so that step renders dynamically; that step is still served in one response.

## R3 — `htmlLimitedBots` and the SEO question

Next.js treats some crawlers as HTML-limited bots (for example Bingbot, Twitterbot, Slackbot, and Google's non-rendering crawlers). They get blocking metadata: the server waits for `generateMetadata` and sends the page in one piece instead of streaming (`node_modules/next/dist/docs/01-app/02-guides/streaming.md`, "Bots and crawlers"; `htmlLimitedBots` config docs).

This does not change the result for this feature. The skeleton problem exists for every visitor who does not run the swap script, humans with JavaScript disabled included. Removing the loading UI makes the content present in the first response for all of them. We did not change `htmlLimitedBots`: the public pages' metadata is static and already in the shell.

## R4 — The hydration placeholder pattern and why it hid the form

The want-to-sell steps read the persisted draft from `localStorage` (zustand `persist`). The server has no draft, so the first client render must match the server HTML. The previous code returned a placeholder until `useDraftHydrated()` was true, and mounted the form (with the draft as `defaultValues`) afterwards. That is correct for hydration, but without JavaScript the form never mounts, so the HTML of `/quiero-vender/paso/1` had no form at all.

**Decision**: render the real form on the server and on the first client render with empty defaults. Apply the draft after hydration with `reset(...)` in an effect that runs once `useDraftHydrated()` is true.

Why `reset` in an effect and not `defaultValues` from the store: `useForm`'s `defaultValues` is read on mount. Reading the store during the first render would differ from the server HTML (hydration mismatch). `useDraftHydrated()` is `false` during the hydration pass (React uses the server snapshot), so the effect runs after hydration; the first render stays identical to the server's.

Why not `useLayoutEffect`: the draft is applied before the visitor can interact, so the single frame of empty values on a reload is acceptable and an effect keeps the server and client code paths the same.

## R5 — Person type for step 3 without the draft

Step 3 needs the person type to know which fields exist (a legal entity has the business section). The server cannot read the draft, but it can read the httpOnly `wts_person` cookie that step 1 sets (`features/want-to-sell/actions.ts`, `parsePersonTypeHint`). The step page already read it for placeholder sizing; now it chooses the form the server renders.

Resolution order, after hydration: the draft's `personType` (when present) > the cookie hint > individual ("1") as the default.

A `ContactForm` keyed by its person type remounts when the type changes after hydration, so the legal-entity schema and fields are not mixed with the individual ones. The draft values are applied by the form's own effect on that mount.

## R6 — The redirect rule

Before: with a hydrated draft and no person type (and no submit in this mount), step 3 replaced the URL with step 1. Kept as is, after hydration. While the redirect is pending the step renders nothing, so the visitor cannot submit an incomplete step.

Without JavaScript, step 3 renders the individual form and does not redirect. The proxy's step guard (`proxy.ts`, progress cookie) already prevents reaching step 3 without completing step 2, so this is the only gap, and the server action re-validates everything on submit.

## R7 — Removing dead placeholder and skeleton code

Deleted, because nothing else used them:

- `features/want-to-sell/components/step-form-layout.tsx`: `FieldSkeleton`, `StepFormPlaceholder`.
- `features/want-to-sell/components/fields/asset-checkbox-list.tsx`: `AssetCheckboxListSkeleton`.
- `features/contact/components/contact-skeleton.tsx`, `features/participate/components/participate-skeleton.tsx`, `features/about/components/about-skeleton.tsx`, each with its test and its index export. They were only used by the deleted loading files.

Kept: `WantToSellSkeleton`. The step page renders it when the content state is "loading".

## R8 — Scan method

The scan fetches each public route with `curl`-equivalent HTTP requests (no JavaScript), cuts the HTML at the first `<div hidden id="S:` (the first streamed segment), and counts `data-slot="skeleton"` in what remains. It also counts `<h1>` and `<form>` in the shell. The script lives in the session scratchpad and the steps to repeat it are in `quickstart.md`.

Redirects are followed: `/quiero-vender` and `/quiero-vender/paso/1` end on the same page; `/sobre-cerrado` ends on `/`. Steps 2 and 3 need the progress cookie (`wts_progress`), so they were scanned with cookies.

## R9 — Alternatives considered

- **Keep `loading.tsx`, add a no-JS fallback** (a `<noscript>` copy of the content). Rejected: duplicates the content, and the skeleton remains the shell for JavaScript visitors.
- **Move the content out of the Suspense boundary but keep `loading.tsx`.** Not possible: the file itself makes Next.js wrap the whole page.
- **Server-render the draft.** Rejected: the draft is client data (`localStorage`, Principle V); the cookie hint is the only server-readable piece and is enough for the layout.
- **`useLayoutEffect` for the draft.** Rejected (R4).
