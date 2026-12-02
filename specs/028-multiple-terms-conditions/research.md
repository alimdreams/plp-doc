# Research: Multiple auctions — company terms and conditions

Decisions for `plan.md`. Each: **Decision**, **Rationale**, **Alternatives**.
Evidence marked "verified" was observed on 2026-10-12 (GET/HEAD only);
"not verified" items become spike tasks (tasks T001+). Source map:
[`../_source-maps/multiple-terms-conditions.md`](../_source-maps/multiple-terms-conditions.md)
("map §n", "MT1–MT12").

## Sources read

- Angular repo at `feature/live` `9cffef03` (map §0–§6).
- Next.js 16 docs shipped in `node_modules/next/dist/docs` (App Router route
  handlers, dynamic segments); `AGENTS.md` requires reading them before
  coding — implementation tasks start with that read.
- plp-fend code: `features/auctions` (writes.ts, client.ts, mode.ts, hooks,
  dialogs, mocks), `core/auth`, `core/sanitize-rich-text.ts`,
  `components/ui/dialog.tsx` (Base UI), `next.config.ts`.
- Constitution v1.1.15 (principles III, V, VI, VII, VIII; env table).
- Production API and the terms PDF host (headers only).

## R1 — How the browser gets the terms PDF

**Decision (owner, 2026-10-12)**: direct download, as Angular. The browser
`fetch`es the `terms_pdf` address the backend returns; **no proxy route, no
allow-list**. Fixture PDFs (mock mode) are same-origin static files under
`public/mock/terms/`.

**Known limitation (verified, HEAD only)**: the PDF host
(`plp-statics.s3.amazonaws.com`) answers `Access-Control-Allow-Origin` only
for `https://www.pasalaposta.com`; with `Origin: http://localhost:3000` and
`Origin: https://qa.pasalaposta.com` there is no CORS header. So off
`www.pasalaposta.com` the real PDFs fail to load. The owner will ask the
backend team to lift this; until then a refusal is handled like any other
failed load: text fallback if the company has text, otherwise the message
"No se pudo cargar el documento." (spec FR-015). Real-PDF e2e therefore uses
the local fixtures; a manual check on `www.pasalaposta.com` (or after the
backend change) covers the real file.

**Alternatives rejected by the owner**: a same-origin streaming proxy with a
host allow-list (works on any origin, but adds a route, SSRF rules and size
limits); native `<iframe>/<object>` (cannot report "reached the end").

## R2 — PDF rendering

**Decision**: `pdfjs-dist` (the engine behind Angular's `ng2-pdf-viewer`)
behind one client component `TermsPdfViewer`: dynamic `import()` (never in
the server bundle), all pages stacked as canvases scaled to the container
width, **no text layer** (Angular passes `render-text=false`), its own
scroll container, lazy page rendering with `IntersectionObserver` (PDFs of
hundreds of pages, spec edge case), and an `onReachedEnd(boolean)` callback
fed by the container's scroll position. The worker is loaded through
`new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url)`.

**Facts**: `pdfjs-dist@6.4.299` is the current `latest` (verified with
`npm view`), ESM (`build/pdf.mjs`), `engines.node >=22.13 || >=24`
(this repo runs Node v24.21.0 ✓). **Not verified**: that it builds and runs
under Next 16 + Turbopack and works in the browser matrix we support —
constitution VI requires auditing any third-party library for Turbopack
**before** use. Therefore **T001 is a spike gate** (add the dependency,
render the fixture PDF in a throwaway page, `next build` + `next start`,
check the worker loads). Fallbacks, in order: `pdfjs-dist/legacy/build/…`
(for older browsers), then pinning a 4.x/5.x release. If all fail the
feature stops at the gate (no half-built dialog).

**Result (T001, 2026-10-12)**: **PASS** on the first rung — no fallback needed.
`pdfjs-dist@6.4.299` (installed with pnpm 10.18.1) builds and runs under Next
16.3.6 + Turbopack (`next build` exit 0, `AUCTIONS_API_MODE=mock`,
`next start -p 3100`). Working form: a `"use client"` component with a
**dynamic** `await import("pdfjs-dist")` and
`pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString()`;
Turbopack emitted the worker as `/_next/static/media/pdf.worker.min.<hash>.mjs`
(HTTP 200) and `page.render({ canvas, viewport })` (v6 requires the `canvas`
field; `canvasContext` is deprecated) painted all 6 fixture pages — page 1 had
1541 non-white pixels out of 761892, in a Chromium check with no console
errors, no 404 and no page errors, and the scroll container reported
`scrollTop + clientHeight >= scrollHeight - 1` at its end.

Environment notes hit during the spike (not pdf.js issues, but the feature's
build tasks will meet them): the worktree's `node_modules` was a symlink out of
the project root, which makes Turbopack abort with
`Symlink [project]/node_modules is invalid, it points out of the filesystem
root` — it was replaced with a real (git-ignored) `node_modules`; and an
underscore folder (`_pdf-spike`) is opted out of App Router routing, so the
route needs the `%5F`-encoded folder name.

**jsdom**: no canvas → unit tests mock the `pdfjs-dist` module and test the
viewer's own logic (page list, scroll → `onReachedEnd`, error → `onError`);
real rendering is covered by Playwright against the fixture PDFs.

**Alternatives**: `react-pdf` (extra wrapper + CSS for layers we don't use,
unverified with React 19 / Turbopack, same pdf.js underneath); rasterising
server-side (heavy, new infrastructure).

## R3 — The terms dialog component

**Decision**: one new client component `CompanyTermsDialog` on the project's
Base UI dialog (`@/components/ui/dialog`), with `mode: "read" | "accept"`.
In `accept` mode the root's `onOpenChange` **ignores** the reasons
`escape-key` and `outside-press` (Base UI exposes them as `REASONS`), so the
only exits are the "X" and "Aceptar" — the same as Angular's `disableClose`
(map §5, MT12). In `read` mode all dismissals work (FR-023). Focus trap,
`aria-labelledby` (title) and focus return come from Base UI (FR-018).
The existing read-only `TermsDialog` (HTML only, online/sealed) is left
untouched (spec out of scope); the two share only `RichText`.

**Alternatives**: extend `TermsDialog` — it has a fixed 700 px layout, no
footer and is used by other kinds; changing it would touch 015/016 behaviour.

## R4 — Acceptance record (Q1 = parity)

**Decision**: a small client-only module `lib/terms-acceptance.ts` using
`window.localStorage` with **exactly Angular's key and value**:
key `pasalaposta-storage.multiple.{slug}` (prefix `pasalaposta-storage`,
separator `.` from `core.module.ts`), value the **JSON string** of the Lima
date, e.g. `"2026-10-12"` (`JSON.stringify`). Reading accepts the JSON form
and a bare `YYYY-MM-DD` (tolerant). Today's Lima date comes from
`Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" })` (`YYYY-MM-DD`),
independent of the browser zone. Every access is in `try/catch`; a failure
to read means "not accepted", a failure to write is ignored (FR-012).

**Why the same key**: Next.js will replace Angular on the same origin, so a
visitor who accepted today in the old app is not asked again at cutover, and
the future room module and Angular's room guard (map §6.1) read the same
record. This is a **deliberate parity**, not a choice about security.

**Constitution fit**: principle V and the Definition of Done forbid
`localStorage` for **session/auth** data; this record holds neither
credentials nor user data (a calendar date per company), so it is not in
scope of that rule. Recorded as a Constitution Check note, not a deviation.
Principle III: the `"use client"` boundary is the hook/lib that touches
`window`, never a layout. MT6 (not per account) is reproduced as decided.

## R5 — Company read (terms, title, PDF, header data)

**Decision**: `GET {api}/company/{id}/` is a **public** read. Server side:
`fetchCompany(id)` in `client.ts` (Data Cache `revalidate: 300`, tag
`auctions:company:{id}`; fixtures when `AUCTIONS_API_MODE=mock`), terms HTML
sanitised with the existing `sanitizeDocumentHtml`. Client side:
`GET /api/auctions/company/[id]` Route Handler (public, `Cache-Control:
public, s-maxage=300, stale-while-revalidate=60`) consumed through TanStack
Query (`useCompanyTerms(id)`, `staleTime` 5 min, `retry: false`). The header
and the participation flow share the query key, so a header visit warms the
cache for the dialog and vice-versa.

**Why a Route Handler and not a server render of the header**: Angular shows
the header immediately from the filter options and *completes it later*;
the button is visible while loading and a press while loading waits (US5,
FR-022). That is a client-observable state machine; rendering it from the
server would either block the page on the slower read or hide the states.

**Mode (spec FR-027)**: public read → real unless `mock`; unlike
Bearer reads it is **not** simulated in the default mode (same rule as the
list/detail reads in `mode.ts`).

**Alternatives**: put terms in the filter options (the API does not
return them there — verified: companies in `categories-filter/multiple/`
have no terms fields).

## R6 — Entry check ("allowed")

**Decision**: `GET /api/auctions/multiple-rooms/[slug]/allowed` Route Handler
(`force-dynamic`, `private, no-store`), implemented by
`fetchMultipleAllowed(slug)` in `writes.ts` with the existing
`callWithSession` (Bearer; 401/403 → `clearSession()` + guest). Live →
`GET /multiple/{slug}/allowed/`; otherwise `mockMultipleAllowed(slug, token)`.
Response: `{status:"ok", hasBalance:boolean}` (a missing/non-boolean
`has_balance` becomes `false`, MT3) | `{status:"guest"}` | 502
`{error:"upstream"}`. The browser never sees the token and the balance is
never cached (constitution VI: no cache for balance/session data).

**Route naming**: `app/api/auctions/multiple/[uid]/viewer` already owns the
dynamic segment name `uid` under `multiple/`; Next refuses two different
names for the same segment (`uid` vs `slug`), and the value here is a
**company slug**, not an auction uid. Hence the sibling prefix
`multiple-rooms/[slug]/allowed`.

**Not verified**: the upstream `allowed` response (needs a session). The
shape comes from Angular's `Allowed` interface and is parsed defensively;
a real session check is a quickstart manual step.

**Alternatives**: a Server Action — the existing viewer/favorites reads are
Route Handlers; keeping one style.

## R7 — Orchestration of "Participar Ahora"

**Decision**: a hook `useParticipation({ companySlug, companyId, fallback })`
owns the flow of map §3.2 as a small state machine
(`idle → checking → (blocked | terms | entering)`), using TanStack
`useMutation` for the imperative calls. A `useRef` lock makes presses
idempotent while `checking`/`entering`; the lock releases when the terms
dialog is shown (Angular's `onOpen`), on any dialog dismissal and on
errors. Order: session (header session) → `allowed` → terms → `router.push`.
- Guest → render the existing `<Link href=LOGIN_PATH>` (no state, no
  requests) — unchanged from 017.
- Session lost during the flow (`allowed` answers guest) →
  `useSessionActions().reset()` then `router.push(LOGIN_PATH)`.
- Terms content = `useCompanyTerms` result (fetchQuery); on failure fall
  back to the detail's `termsHtml` and `termsPdfUrl` (FR-007).
- "Visible text" helper shared with the dialog: strip tags, `&nbsp;`/
  `&#160;` → space, trim (map §4 step 3).
- Dialogs: `AlertDialog` (existing) for "Saldo insuficiente" (title
  "Saldo insuficiente", only "Aceptar", body with the plain
  `/admin/recargar-saldo` anchor — MT5), for the generic error (title
  "Mensaje", only "Aceptar") and for "Advertencia" (**both** "Aceptar" and
  "Cancelar", as Angular's `hide` is unset); `CompanyTermsDialog` in
  `accept` mode for the terms.
- Navigation: `router.push("/sala-subasta-multiple/{slug}")` once (the lock
  stays set after success). The route does not exist (017 FR-014) → the
  site's not-found page.

**Alternatives**: keep the anchor of 017 and add checks in `onClick` — loses
the busy state and double-press guarantees (SC-003).

## R8 — Prefetching the PDF

**Decision**: `lib/terms-pdf-cache.ts` — module-level `Map<url,
Promise<ArrayBuffer>>` (plain `fetch(url)`, no credentials); `prefetchTermsPdf(url)` (errors swallowed),
`getTermsPdfData(url)` returns a **copy** (`new Uint8Array(buffer.slice(0))`,
pdf.js transfers the buffer to its worker), failure evicts the entry so the
next call retries (FR-026). Call sites: `MultipleCard` on mount
when `termsPdfUrl` exists (detail load, as Angular's `initAuction`), and
`CompanyHeader` when the company read answers.

## R9 — Header data and UI

**Decision**: `FilterOptions.companies` gains `logoUrl` and `description`
(both optional; the filter payload already carries them — verified:
`companies[]` has `description, id, logo, menu_type, name, qty, slug`).
`AuctionListPage` renders `CompanyHeader` (client island) in place of the
heading **only** for kinds whose config sets `companyHeader: true` (multiple
now; online/sealed untouched, FR-025) **and** when `query.filter` is a
company. The island receives the filter-option company as `initial`, runs
`useCompanyTerms(id)` and applies the rules of map §2.2 (including: the
read's data wins; failure keeps `initial`; late answers cannot overwrite
because each id has its own query key). Without a resolvable company it
renders the default heading/intro it was given as children (parity with
`<ng-content>`).
Logo: `next/image` (remote pattern for the S3 media host exists) with
`onError` hiding it and CSS max sizes (220×96, 260×120 from `lg`),
`object-contain`. Styles ported from map §6.2 to Tailwind using the
project's tokens; pixel parity is checked against Angular (SC-005).

## R10 — Fixtures

**Decision**: extend `features/auctions/mocks/multiple-fixtures.ts` (data
model §5): companies with terms variants and four reserved ids/slugs for
failures, plus local PDFs in `public/mock/terms/` (one valid multi-page, one
short single-page, one deliberately missing). `mockMultipleAllowed(slug,
token)` answers by reserved slug. A tiny Node script
(`scripts/make-mock-terms-pdf.mjs`, no dependency, hand-written minimal PDF
objects) generates the valid fixtures; the generated files are committed.

## R11 — Tests

Vitest + RTL first (TDD, constitution VII), pdf.js mocked. Playwright adds
`e2e/subastas-multiples.spec.ts` scenarios (mock mode, port 3100): real PDF
render, scroll-to-end gating, accept → record → not-found destination,
second press skips terms, balance dialog, header with/without logo and
terms, pending state with a delayed company read. Accessibility via
`@axe-core/playwright` **if** already present; otherwise keyboard-only e2e
plus RTL role queries (no new dependency just for SC-008 — recorded as a
decision, revisit if the repo adds axe).

## R12 — Constitution follow-ups (not blockers)

- Decision #6 / principle V say `MultipleAuctionsGuard` "always returns
  `true`" and must not be reactivated. Angular **did** reactivate a real
  guard (map §6.1). This feature does not build the room or its guard, so no
  violation here; the **room's** spec must amend that decision. Flagged,
  not edited.
- Env table: no new variable. Wording PATCH of `AUCTIONS_API_MODE`
  (the company read real unless `mock`; the entry check simulated
  unless `live`) as a Definition-of-Done task.

## Unknowns closed

| Technical-context item | Result |
| ---------------------- | ------ |
| PDF delivery | R1 |
| PDF rendering library | R2 (gate T001) |
| Dialog behaviours | R3 |
| Where the acceptance lives | R4 |
| Company data path / mode | R5 |
| Entry check path / naming conflict | R6 |
| Press flow, double press | R7 |
| Prefetch | R8 |
| Header data | R9 |
| Fixtures | R10 |
