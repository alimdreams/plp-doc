# Contract: Public Content in the Initial HTML

**Statement**: Public pages render their main content in the initial HTML shell. The shell is everything before the first streamed segment (`<div hidden id="S:`). A visitor without JavaScript, or a crawler that does not run scripts, reads that shell.

## Rules

| ID | Rule | How it is checked |
|---|---|---|
| C-001 | No `loading.tsx` exists under `app/(public)` | `no-loading.test.ts` in each route folder; `fd loading.tsx "app/(public)"` returns nothing |
| C-002 | The shell of each public route has 0 `data-slot="skeleton"` elements | `quickstart.md` scan (curl, cut at the first `<div hidden id="S:`) |
| C-003 | The shell of each public route with a page heading has its `<h1>` in the shell | Same scan, `<h1` count in the shell |
| C-004 | The want-to-sell steps render their forms in the server HTML: step 2 has the interests, the price and the message; step 3 has the name and email, and the business section for a legal entity | `features/want-to-sell/__tests__/no-js-render.test.tsx` (`renderToStaticMarkup`); curl with the progress cookie |
| C-005 | The server HTML and the first client render are identical for the want-to-sell steps (no hydration mismatch) | `no-js-render.test.tsx` (`hydrateRoot` with `onRecoverableError`) |
| C-006 | After hydration, the saved draft fills the form without a remount caused by the draft | `no-js-render.test.tsx` (values after hydration); browser check with a reload |
| C-007 | A visitor with no person type is sent to step 1 after hydration | `no-js-render.test.tsx` (`replace` called with `stepPath(1)`) |

## Exceptions

- `(admin)` and `(standalone)` loading files are private, logged-in or transactional pages. They keep their loading UI and are not covered by this contract.
- `WantToSellSkeleton` remains for the step page's "loading" content state, which the server does not render in the normal flow.
- Redirect routes (`/quiero-vender`, `/sobre-cerrado`) are checked through their final page.

## Out of scope

- Metadata for HTML-limited bots (`htmlLimitedBots`). The public pages' metadata is static.
- Heading structure of pages that have no `<h1>` in the shell today (the home, the lists, `/terminos-y-condiciones` does have one; see the scan table in `quickstart.md`). Missing `<h1>` elements are listed as a follow-up.
