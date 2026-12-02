---

description: "Task list for 028-multiple-terms-conditions"
---

# Tasks: Multiple auctions — company terms and conditions

**Input**: Design documents in `specs/028-multiple-terms-conditions/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R12), data-model.md,
contracts/api.md, contracts/pages.md, contracts/route-handlers.md,
quickstart.md, `specs/_source-maps/multiple-terms-conditions.md` ("map §n",
"MT1–MT12"); the shipped 015/017 foundation (`features/auctions`,
`app/(public)/subastas-multiples/**`, `app/api/auctions/**`).

**Tests**: MANDATORY (Principle VII, Strict TDD). In every task the tests
are written first and must FAIL for the right reason before implementing.
Coverage ≥ 80 % (target 100 %) for every new or changed file listed here and
for the new Route Handlers.

**Product-owner rule**: behaviour must be **exactly the Angular app's**
(`/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src`,
`feature/live` `9cffef03`). Never improve or "fix" a quirk. Known, approved
differences: only (1) the message "No se pudo cargar el documento." when the
PDF fails and no text exists (spec FR-015) and (2) the browser/Next.js
mechanics required by the stack. If a task seems to need a behavioural
decision not in the spec/contracts, stop and ask.

**Inherited conventions**: everything in 015/016/017 tasks.md "Inherited
conventions" — Spanish copy / English identifiers; feature imports only
through `@features/auctions` (client-safe) and `@features/auctions/server`
(`server-only`, imported **only** from `app/`); `vi.mock("server-only", () =>
({}))` where needed; `params` awaited; Tailwind `min-[768|992|1200px]:`
variants; zero ESLint warnings (no raw `<img>`, use `next/image`); builds
and E2E on port 3100 only; stop a server only by the PID on `:3100`
(`lsof -ti tcp:3100 | xargs kill`), **never `pkill` by name**; `vitest.config.ts`
`coverage.include` needs escaped parens for `app/(public)/…` globs. Read
the relevant guides under `node_modules/next/dist/docs/` before writing
Route Handlers (`AGENTS.md`).

**⚠️ Data safety**: the entry check (Bearer) and every write go to the
simulated backend unless `AUCTIONS_API_MODE=live` (production only, with
`AUTH_API_MODE=live`). The company read is a public GET (real, or fixtures
in `mock` mode). No automated test calls production for the company read,
the entry check or the PDFs (SC-006); production is GET/HEAD-only in every
manual step. `/sala-subasta-multiple/{slug}` is never navigated to against
production; tests assert the local not-found resolution only.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[US#]**: user story from spec.md (US1–US6)

**Execution order of the stories**: US3 (the dialog) first — US1, US4 and
US5 open it — then US1, US2, US4, US5, US6. Phase numbers follow spec
priority, not execution order; see "Dependencies".

---

## Phase 1: Setup

**Purpose**: prove the one new dependency, fixtures' PDFs, coverage scope, baseline.

- [X] T001 **Spike gate** — `npm i pdfjs-dist@6.4.299`; in a throwaway page `app/(public)/_pdf-spike/page.tsx` (never committed) render a PDF to a `<canvas>` through a dynamic `import("pdfjs-dist")` with the worker from `new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url)`; run `npx next build && npx next start -p 3100` and confirm: build passes, worker loads without console errors, page 1 paints, a scroll container reports its end. On failure try, in order, `pdfjs-dist/legacy/build/pdf.mjs`, then a 4.x/5.x pin (research R2); if all fail STOP and report. Delete the spike page; record the working import form and version in `research.md` R2 ("Result"). Depends on T002 for a fixture PDF (use any local PDF meanwhile, e.g. `public/mock/billing/factura-demo.pdf`).
- [X] T002 [P] **SUPERSEDED (T046)**: the product owner removed the mock backends and `public/mock/**`; the script, its test and the fixture PDFs were deleted, e2e serves a generated PDF through `page.route` (`e2e/fixtures/terms-stubs.ts`). Original text: Create `scripts/make-mock-terms-pdf.mjs` (no dependencies, writes minimal valid PDFs by hand: N pages with a visible "Página k de N" line each) and commit its outputs: `public/mock/terms/bases-administrativas.pdf` (6 pages), `public/mock/terms/terminos-cortos.pdf` (1 page). `public/mock/terms/no-existe.pdf` must **not** exist (404 fixture). Add a test `scripts/__tests__/make-mock-terms-pdf.test.ts` (or `features/auctions/__tests__/mock-terms-pdf.test.ts`) asserting each file starts with `%PDF-` and ends with `%%EOF`.
- [X] T003 [P] Edit `vitest.config.ts`: add to `coverage.include` the new files — `features/auctions/components/terms/**`, `features/auctions/lib/terms*.ts`, `features/auctions/hooks/use-company-terms.ts`, `features/auctions/hooks/use-participation.ts`, `app/api/auctions/company/**`, `app/api/auctions/multiple-rooms/**` — and exclude generated/fixture-only files (`features/auctions/mocks/**` as already excluded). Mirror the existing escaped-paren pattern.
- [X] T004 Baseline: run `npx vitest run features/auctions core/auth app shared`, `npx tsc --noEmit`, `npm run lint -- --max-warnings=0`; write the pass counts into the PR notes / task comment. Any pre-existing failure is reported, not fixed here.

**Checkpoint**: dependency approved (or feature stopped), fixtures PDFs exist, baseline known.

---

## Phase 2: Foundational (blocks every story)

**Purpose**: pure helpers, data layer, mocks, handlers, hooks shared by all stories. Tests first in every task.

- [X] T005 [P] `features/auctions/lib/terms.ts` + `features/auctions/__tests__/terms.test.ts`: `visibleText(html)` (strip tags with `/<[^>]*>/g`, replace `&nbsp;`/`&#160;` case-insensitively with a space, trim), `hasTerms(terms)` (`termsPdfUrl !== null || visibleText(termsHtml) !== ""`), `dialogTitle(terms)` (`termsTitle ?? "Términos y condiciones"`), `buttonLabel(terms)` (`termsTitle ?? "Ver términos y condiciones"`). Cases: tags only, `&nbsp;`, `&#160;`, mixed case entity, empty/undefined, PDF-only company, empty-string title treated as null (data-model §1).
- [X] T006 [P] `features/auctions/lib/terms-acceptance.ts` + `__tests__/terms-acceptance.test.ts`: `limaDate(now = new Date())` via `Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" })` → `YYYY-MM-DD`; `hasAcceptedToday(slug, now?)`; `recordAcceptance(slug, now?)`. Storage key **exactly** `pasalaposta-storage.multiple.${slug}`; value **exactly** `JSON.stringify(limaDate)` (e.g. `"2026-10-12"`); read tolerant of JSON string or bare `YYYY-MM-DD`; any exception on read → `false`, on write → swallowed (FR-012). Tests: key/value format, accepted today true, yesterday false, Lima-midnight boundary with browser TZ set to UTC and to Asia/Tokyo (mock `Date`/`TZ`), bare-string legacy value, corrupt JSON, `localStorage` getter throwing, `setItem` throwing (quota), empty slug → false.
- [X] T007 [P] `features/auctions/lib/terms-pdf-cache.ts` + `__tests__/terms-pdf-cache.test.ts`: module `Map<string, Promise<ArrayBuffer>>`; `prefetchTermsPdf(url?)` (no-op for empty, errors swallowed); `getTermsPdfData(url)` returns `new Uint8Array(buffer.slice(0))` (a fresh copy per caller); non-2xx throws `Terms PDF request failed (status)` and **evicts** the entry so the next call re-fetches; plain `fetch(url)` (no credentials, no proxy — research R1). Tests: single download for prefetch + getData, two callers get independent buffers, failure evicts and retry succeeds, prefetch failure silent.
- [X] T008 `features/auctions/types.ts`, `mappers.ts`, `detail-mappers.ts` + extend `__tests__/mappers.test.ts` and `detail-mappers` tests: add `CompanyTerms` (name, slug, logoUrl, description, `termsHtml` sanitised with `sanitizeDocumentHtml` and `""` when absent, `termsTitle` with empty string → `null`, `termsPdfUrl` — quote verbatim: "an `https:` URL as returned by the backend, or (fixtures only) a same-origin path starting with `/`; anything else, empty or absent → `null`"), `mapCompanyTerms(raw)`; `RawFilterOptions.companies[]` + `logo?`/`description?` → `FilterOptions.companies[]` + `logoUrl: string | null`, `description: string | null` (description is **plain text**, never HTML); `AuctionCompany` + `id: number | null`, `termsPdfUrl: string | null` read from the detail's `company.id` / `company.terms_pdf` (the detail's top-level `terms_pdf` is ignored). Existing 015/016/017 mapper tests must stay green.
- [X] T009 [P] `features/auctions/kinds.ts` (+ `__tests__/kinds.test.ts`): `AuctionKindConfig.companyHeader?: boolean`, `true` only for `multiple`. `features/auctions/constants.ts`: add `TERMS_COPY` exactly as `contracts/pages.md` §4 (dialogTitle, listButton, accept, submit, loadingPdf, close, noBalance{title,before,link,after}, failed, unavailable{title,body}, pdfFailed "No se pudo cargar el documento."); extend `__tests__/constants.test.ts`.
- [X] T010 [P] **SUPERSEDED (T046)**: `features/auctions/mocks/**`, `AUCTIONS_API_MODE=mock` and the mock handlers were removed by the product owner; e2e stubs the network with `page.route` and `e2e/fixtures/upstream-stub.mjs`. Original text: Mocks — `features/auctions/mocks/multiple-fixtures.ts` + `mock-backend.ts` + `__tests__/multiple-mock-backend.test.ts`: company terms table and reserved companies 64–71 and 9001 exactly as data-model §6 (company 62 text-only, 63 PDF + title `BASES ADMINISTRATIVAS` + `/mock/terms/bases-administrativas.pdf`, 64 no logo/no terms, 65 broken PDF `/mock/terms/no-existe.pdf` + text, 66 broken PDF no text, 67 short text, 68 `sin-saldo`, 69 `saldo-desconocido`, 70 `entrada-falla`, 71 `terminos-lentos` 800 ms, 9001 → HTTP 500; 60/61 like 62); reserved started auctions `…0000000000c1`–`c9` (c3 with empty `purchase_condition`, c4 with text `purchase_condition`); filter options list all companies with `logo`/`description`; detail fixtures carry `company.id` and `company.terms_pdf`. `mockCompany(id)` (404 unknown, 500 for 9001, 800 ms delay for 71) and `mockMultipleAllowed(slug, token)` (default `{allowed:true,has_balance:true}`; `sin-saldo` → `has_balance:false`; `saldo-desconocido` → `{allowed:true}`; `entrada-falla` → 500; no/invalid mock token → guest like the other Bearer mocks).
- [X] T011 `features/auctions/client.ts` + `__tests__/client.test.ts`: `fetchCompany(id)` → `SectionState<CompanyTerms>`: real `GET /company/{id}/` via `httpClient` with Data Cache `revalidate: 300`, tag `auctions:company:{id}` (add `auctionCompanyTag` to `constants.ts`), 8 s timeout; `AUCTIONS_API_MODE=mock` → `mockCompany`; 404 → `empty`; other failures → `error`; never throws.
- [X] T012 `app/api/auctions/company/[id]/route.ts` + `app/api/auctions/company/__tests__/route.test.ts`: contract `route-handlers.md` §1 (id must be a positive integer else 404 without upstream; 200 `CompanyTerms` JSON with `Cache-Control: public, s-maxage=300, stale-while-revalidate=60`; upstream 404 → 404; other failure → 502 `no-store`). `vi.mock("server-only")` as in sibling handler tests.
- [X] T013 [P] `features/auctions/hooks/use-company-terms.ts` + `__tests__/use-company-terms.test.tsx`: `useCompanyTerms(id)` → `useQuery` key `["auctions","company",id]`, `staleTime: 300_000`, `retry: false`, `enabled` when `id` is truthy, fetching `/api/auctions/company/${id}`; runtime shape guard; export `companyTermsQueryKey`. Tests: success, 404/502 → error, disabled when no id, per-id keys do not collide, cache shared between two consumers.
- [X] T014 `features/auctions/writes.ts` + `__tests__/writes.test.ts`: `fetchMultipleAllowed(slug)` → `{status:"ok", hasBalance:boolean} | {status:"guest"} | {status:"failed"}` using `callWithSession`; live → `GET /multiple/{slug}/allowed/` with Bearer, `cache:"no-store"`; otherwise `mockMultipleAllowed`; `hasBalance` is `true` **only** when `has_balance === true` (missing/non-boolean → `false`, MT3); `allowed`/`terms_enabled` parsed but ignored (MT4); 401/403 → `clearSession()` + guest.
- [X] T015 `app/api/auctions/multiple-rooms/[slug]/allowed/route.ts` + `__tests__/route.test.ts`: `dynamic = "force-dynamic"`, `Cache-Control: private, no-store`; slug must match `/^[a-z0-9][a-z0-9-]{0,99}$/` else 404 without upstream; responses per `route-handlers.md` §2 (guest 200, ok 200, 502 on failure); never includes the token. Tests: guest, ok true/false, missing field, upstream 500, 401 clears session, invalid slugs (`UPPER`, `a/b`, empty, 101 chars).
- [X] T016 Entry points: `features/auctions/index.ts` (client-safe exports: `CompanyHeader`, `CompanyTermsDialog`, `useCompanyTerms`, new types, `TERMS_COPY`) and `features/auctions/server.ts` (`fetchCompany`, `fetchMultipleAllowed`); update `__tests__/entry-points.test.ts` so no `server-only` module leaks into `index.ts`.

**Checkpoint**: helpers, data layer, mocks, two handlers, hooks green. `npx vitest run features/auctions app/api/auctions` passes; 015/016/017 suites unchanged.

---

## Phase 3: User Story 3 — Read and accept the terms document (P1) — build first

**Goal**: the dialog (read + accept modes) with PDF or text, end-of-document gating, failure message.

**Independent Test**: open the dialog (via a test harness / the list header later) for the PDF company, the text company, the broken-PDF-with-text, the broken-PDF-without-text, and the short-text company; verify spec US3 scenarios 1–8.

- [X] T017 [P] [US3] `features/auctions/components/terms/terms-pdf-viewer.tsx` + `__tests__/terms-pdf-viewer.test.tsx` (mock `pdfjs-dist` and `terms-pdf-cache`): props `{ url, onReady, onError, onReachedEnd(reached: boolean) }`; loads bytes with `getTermsPdfData(url)`, renders **all pages stacked as canvases scaled to the container width**, **no text layer**, in its own scroll container (the dialog body must not scroll — map §5); lazy page rendering with `IntersectionObserver`; `onReachedEnd(true)` when `scrollTop + clientHeight >= scrollHeight - 1` — evaluated after pages are initialised, on every scroll, and on resize; spinner overlay `role="status"` `aria-label="Cargando documento"` until the first page paints; any failure (fetch, CORS, parse) → `onError()` once; unmount cancels rendering/destroys the document. Use the import form recorded by T001. Tests: pages rendered per `numPages`, fit-to-width scale, `onReady`, scroll end true/false, short document → reached at once, error paths (bytes rejected, parse rejected), unmount cleanup.
- [X] T018 [P] [US3] `features/auctions/components/terms/company-terms-dialog.tsx` + `__tests__/company-terms-dialog.test.tsx`: Base UI dialog from `@/components/ui/dialog`; props `{ open, onOpenChange?, mode: "read" | "accept", title, termsHtml, pdfUrl, onResolve?(accepted: boolean) }`; width ≤ 900 px (`max-w-[95vw]`), `<h1>`-level title, close "X" (accessible name `TERMS_COPY.close`); **`accept` mode ignores the `escape-key` and `outside-press` reasons** in `onOpenChange` (Angular `disableClose`, MT12) and closes only via "X" (→ `onResolve(false)`) or "Aceptar" (→ `onResolve(true)` only if checked); `read` mode closes by "X", Esc and outside click and never calls `onResolve`. Body: PDF mode when `pdfUrl` and not failed (viewer from T017, reading area ~65 vh, neutral background); text mode (sanitised HTML in a scrollable body, scroll end evaluated after mount, on scroll and on fallback with `scrollTop + clientHeight >= scrollHeight - 1`) when no PDF or PDF failed **and** `visibleText(termsHtml) !== ""`; otherwise the failure area with `role="alert"` and `TERMS_COPY.pdfFailed` (FR-015). Footer only in `accept` mode (column, gap 12): checkbox "Acepto los términos y condiciones" (label 14 px) **disabled until the end of the document was reached**; "Aceptar" (centered) **disabled until the checkbox is ticked**; unticking disables "Aceptar" again; `canTick` re-evaluates on fallback. Focus moves into the dialog on open and returns to the opener on close (Base UI). Tests: every acceptance scenario of spec US3 (1–8) — PDF title/loader, text mode, gating (scroll mocks), tick/untick, fallback to text, failure message with only "X", Esc/outside ignored in `accept` and honoured in `read`, short document enables the checkbox at once, focus return, keyboard Tab order (X → checkbox → Aceptar), no footer in `read`.
- [ ] T019 [US3] Visual parity of the dialog against the Angular app at 1440/1024/768/375 (SC-005): footer layout, title, "X", 65 vh reading area, no horizontal scrollbar; adjust Tailwind classes only. Record the screenshot comparison paths in the task comment.

**Checkpoint**: US3 complete in isolation (`npx vitest run features/auctions/__tests__/company-terms-dialog.test.tsx features/auctions/__tests__/terms-pdf-viewer.test.tsx`).

---

## Phase 4: User Story 1 — Accept the terms before entering the live room (P1) 🎯 MVP

**Goal**: "Participar Ahora" runs session → balance → terms → room.

**Independent Test**: spec US1 scenarios 1–8 in mock mode with auctions `c1`/`c2` (quickstart §2 steps 1–5, 10, 11).

- [X] T020 [US1] `features/auctions/hooks/use-participation.ts` + `__tests__/use-participation.test.tsx`: `useParticipation({ companySlug, companyId, fallbackHtml, fallbackPdfUrl })` returning `{ busy, press, dialogs }` with the state machine of data-model §5.1. Flow on press (signed-in only; guests never reach the hook): set a `useRef` lock and `busy`; `useMutation` → `GET /api/auctions/multiple-rooms/${slug}/allowed`; `guest` → `useSessionActions().reset()` + `router.push(LOGIN_PATH)`; `hasBalance === false` → blocked (US2); then, if `!hasAcceptedToday(slug)`: obtain terms with `queryClient.fetchQuery(companyTerms)` (fall back to `fallbackHtml`/`fallbackPdfUrl` when the read fails or `companyId` is null — FR-007), compute `hasTerms`; none → blocked (US2); else open `CompanyTermsDialog` `mode="accept"` and **release `busy` when it opens** (Angular `onOpen`); on `onResolve(true)` → `recordAcceptance(slug)` then navigate; on `false` → idle, nothing recorded. Navigate with `router.push(\`/sala-subasta-multiple/${slug}\`)` **exactly once** (lock stays set after success). Presses while `checking`/`entering` are ignored. Tests: happy path with terms, accepted-today skips the dialog but still calls `allowed` (MT7), "X" records nothing and unlocks, double press → one `allowed` call/one dialog/one navigation, Lima-midnight re-ask, storage unavailable still enters (FR-012), guest answer resets session and goes to login.
- [X] T021 [US1] `features/auctions/components/multiple/participate-button.tsx` + extend `__tests__/participate-button.test.tsx`: props gain `companyId`, `fallbackHtml`, `fallbackPdfUrl`. Branches unchanged: session pending → placeholder; guest → `<Link href={LOGIN_PATH}>` with **no** request and no busy state (FR-001); signed-in without slug → inactive `aria-disabled` span (FR-010). Signed-in with slug → `<button type="button">` using `OFFER_BUTTON` classes; while `busy`: icon slot shows a 32×32 spinner (`stroke` brand primary), `aria-busy="true"`, `pointer-events-none`, `cursor-progress`, label unchanged; renders `dialogs` from the hook. Replaces the plain anchor of 017 (remove its `navigated` ref and update/replace its old tests accordingly).
- [X] T022 [US1] `features/auctions/components/multiple/multiple-card.tsx` + `multiple-detail-page.tsx` + `__tests__/multiple-card.test.tsx`, `multiple-detail-page.test.tsx`: pass `auction.company.id`, `auction.termsHtml`, `auction.company.termsPdfUrl` down to `ParticipateButton` (`MultipleCardAuction` in `components/online/right-card.tsx` gains `companyId`, `termsPdfUrl`, `termsHtml`); on mount call `prefetchTermsPdf(termsPdfUrl)` (silent, spec US6.1) regardless of session or start state (as Angular's `initAuction`). Keep 017's heart/countdown/flip tests green.
- [X] T023 [US1] Detail-page integration test `app/(public)/subastas-multiples/[uid]/__tests__/page.test.tsx`: the detail for a company with terms renders `ParticipateButton` with the company data once started; unchanged redirects/metadata.
- [X] T024 [US1] E2E in `e2e/subastas-multiples.spec.ts` (mode mock, port 3100): guest redirect (no `multiple-rooms` request); full accept flow on `c1` (text) and `c2` (PDF: real canvas render of `bases-administrativas.pdf`, checkbox only after the last page), storage key/value asserted, not-found at `/sala-subasta-multiple/pasa-la-posta`; second press skips the dialog while the `allowed` request is still made; stored date set to yesterday → dialog again; "X" without recording; double click → one navigation; keyboard-only completion; zero requests to `*.pasalaposta.com` other than S3 media (SC-006).

**Checkpoint**: MVP — the participation flow works end to end for funded accounts.

---

## Phase 5: User Story 2 — Be stopped with a clear message (P1)

**Goal**: no balance, unknown balance, failed validation and missing terms are handled.

**Independent Test**: auctions `c7`, `c8`, `c9`, `c3` (quickstart §2 steps 7, 9).

- [X] T025 [US2] Extend `use-participation.ts` blocked states + `__tests__/use-participation.test.tsx`: no/unknown balance → `AlertDialog` title `TERMS_COPY.noBalance.title`, body `noBalance.before` + `<a href={RECHARGE_PATH}>{noBalance.link}</a>` (bold) + `noBalance.after`, **only "Aceptar"** (MT5: plain anchor, full page load); `allowed` failure (502/network) or any thrown error → `AlertDialog` title "Mensaje", body `TERMS_COPY.failed`, only "Aceptar", button usable again; terms unavailable (`!hasTerms` after fallbacks) → `AlertDialog` title `unavailable.title`, body `unavailable.body`, **"Aceptar" and "Cancelar" both shown** (`showCancel`), nothing recorded, no navigation. Extend `AlertDialog` only if its API cannot express these (keep 015/016 behaviour unchanged). Tests per spec US2 scenarios 1–6, including company read failing with fallback content present (scenario 5) and session lost mid-flow (scenario 6).
- [X] T026 [US2] E2E additions in `e2e/subastas-multiples.spec.ts`: `c7`, `c8` (balance dialogs, link target `/admin/recargar-saldo`), `c9` (generic message, button recovers), `c3` (Advertencia with both buttons), `c4` (fallback content opens), `c5` (message "No se pudo cargar el documento.", only "X").

**Checkpoint**: all entry failures covered; US1 unaffected.

---

## Phase 6: User Story 4 — Company header on a company-filtered list (P1)

**Goal**: card with logo/name/description/terms button when the list is filtered by one company.

**Independent Test**: `/subastas-multiples?type=company&id=63|62|64|60` (quickstart §2 steps 12, 13, 16, 17).

- [X] T027 [US4] `features/auctions/components/terms/company-header.tsx` + `__tests__/company-header.test.tsx`: client island; props `{ companyId, initial: FilterCompany | null, children }` (`children` = the default heading block, the `<ng-content>` equivalent). Data: `useCompanyTerms(companyId)`; company = query data (wins) else `initial`; neither → render `children`. Layout per `contracts/pages.md` §1: single card, stacked on mobile, row with a 1 px logo divider from 768 px; logo via `next/image` hidden on `onError` or when absent (max 220×96, 260×120 from 992 px, `object-contain`); `<h2>` name; `<p>` description only if present; terms button shown when `isPending || hasTerms(data)`, label `buttonLabel`, press opens `CompanyTermsDialog mode="read"` when terms exist. Late answers for a previous id cannot overwrite (per-id query keys; key the island by `companyId`). Tests: card from `initial`, completed by the read (read wins), 404/error keeps `initial` and hides the button when there are no terms, no logo / failed logo, no description, no terms → no button, filter data absent → default children, label with and without title.
- [X] T028 [US4] `features/auctions/components/list/auction-list-page.tsx` + extend `__tests__/auction-list-page.test.tsx` and `list-pending-boundary.test.tsx`: when `auctionKindConfig(kind)?.companyHeader` is true **and** `query.filter?.type === "company"`, render `CompanyHeader` in place of the heading (initial = the matching company from `filters.data.companies` by id, else `null`); every other state keeps the 017 heading and intro unchanged (no filter, category, subcategory, price, date, or company filter on a kind without the flag — online/sealed untouched, FR-025). The skeleton fallback keeps the default header. Page title/description/canonical/JSON-LD unchanged (FR-024).
- [X] T029 [US4] Page integration test `app/(public)/subastas-multiples/__tests__/page.test.tsx`: company filter renders the island; no filter renders the heading; metadata unchanged.
- [ ] T030 [US4] Visual parity of the header against the Angular app at 1440/1024/768/375 for: with logo+description+PDF title, text-only, no logo, no terms, long name wrapping, extreme logo proportions (SC-005); adjust classes only.
- [X] T031 [US4] E2E additions: header states for companies 63, 62, 64, 60; default heading for category/no filter/`?date=`; grid, counts and infinite scroll unchanged with the header present; SEO tags identical with and without the company filter.

**Checkpoint**: US4 independent of US1/US2 (needs only US3's dialog for the button).

---

## Phase 7: User Story 5 — Read the terms from the header, even while loading (P2)

**Goal**: pending button while the company read is in flight; read-only dialog; failure handling.

**Independent Test**: companies 71 (delayed), 9001 (500) (quickstart §2 steps 14, 15).

- [X] T032 [US5] Extend `company-header.tsx` + tests: while `isPending` the button is visible; pressing sets `termsPending` → button `disabled`, `aria-busy="true"`, 16 px spinner (stroke primary-contrast), further presses ignored; when data arrives and `hasTerms` → open the read dialog and clear pending; when the read errors → clear pending, open nothing, hide the button if no terms (MT2: no message, parity); changing company while pending clears pending. Tests: pending → open on arrival, pending → error, press after load opens at once, no double dialog.
- [X] T033 [US5] Read-only dialog assertions in `company-terms-dialog.test.tsx` (if not complete from T018) and E2E in `e2e/subastas-multiples.spec.ts`: company 71 pending→opens, 9001 spinner clears with no dialog, read dialog dismissible by Esc/outside/"X" and never records anything (storage unchanged).

---

## Phase 8: User Story 6 — Terms open fast and survive transient failures (P3)

**Goal**: PDF prefetch at the right moments and retry after failure.

**Independent Test**: network log in the e2e / unit assertions (quickstart §4 US6).

- [X] T034 [US6] Prefetch call sites: ensure `MultipleCard` mount (T022) and `CompanyHeader` when the company read answers (`prefetchTermsPdf(data.termsPdfUrl)`, inside an effect, once per url) are covered by unit tests: exactly one download per url, none without a PDF, errors invisible, opening the dialog afterwards reuses the bytes (no second request).
- [X] T035 [US6] E2E: prefetched document → first page visible quickly after opening (SC-004 measured and logged, not asserted tightly); a first download forced to fail (route-abort) → no UI error until the dialog opens, then a fresh request is made (cache entry evicted).

---

## Phase 9: Polish & Cross-Cutting

- [X] T036 [P] Full regression: `npx vitest run features/auctions core/auth app shared features/home features/layout`; `npx tsc --noEmit`; `npm run lint -- --max-warnings=0`; `npx vitest run --coverage` ≥ 80 % (target 100 %) on every new/changed file of this feature.
- [X] T037 Build + E2E on port 3100: `npx next build && npx next start -p 3100`; run `e2e/subastas-multiples.spec.ts` with `PLAYWRIGHT_BASE_URL=http://localhost:3100`; stop only by PID on `:3100`. **Run list after the mock removal (T045)**: `e2e/subastas-multiples.spec.ts` only — the 028 describes (28 tests) pass with `NEXT_PUBLIC_API_URL=http://127.0.0.1:3199` (build and start) + `node e2e/fixtures/upstream-stub.mjs 3199` + `E2E_UPSTREAM_STUB=1`; the 017 describes are skipped unless `E2E_FIXTURE_UPSTREAM=1` (they need the removed fixtures). `e2e/subastas.spec.ts` and `e2e/subastas-sobre-cerrado.spec.ts` are **retired from the run list**: 70 of 74 tests fail without the removed mock backend (4 pass); they belong to specs 015/016 and were left untouched.
- [X] T038 [P] Accessibility (SC-008): add RTL role/label assertions and a keyboard-only Playwright pass for the accept flow (focus enters the dialog, Tab reaches "X", checkbox, "Aceptar", focus returns to the button). Do **not** add `@axe-core/playwright` unless the repo already depends on it (research R11).
- [ ] T039 Real-service read-only checks (quickstart §5, nothing automated): sampling GET for every company with a PDF to confirm host/path assumptions; compare the example detail `6cfd67f5-d229-4d34-a5c5-fe6740bd35a7` (BBVA) and `/subastas-multiples?type=company&id=315` side by side with the Angular app; with a sandbox account confirm `GET /multiple/{slug}/allowed/` returns `has_balance` for a funded and an unfunded account. Report results; fix spec/contracts if reality differs.
- [X] T040 Constitution PATCH in `.specify/memory/constitution.md`: bump 1.1.15 → 1.1.16, Sync Impact Report entry for `028-multiple-terms-conditions`, `AUCTIONS_API_MODE` row wording (company read real unless `mock`; entry check simulated unless `live`; fixtures for company/PDF in `mock`). No principle change. Note the follow-up for the future room spec about decision #6 (real guard in Angular) in the report, not in the constitution.
- [X] T041 Documentation: tick `checklists/requirements.md`, update this file's checkboxes, record the T001 spike result in `research.md` R2, and add the acceptance-record format (data-model §4) to `specs/_source-maps/multiple-terms-conditions.md` §6.1 as the contract for the future room module.
- [ ] T042 Run the full manual checklist of `quickstart.md` §2 (steps 1–17) in mock mode and tick it in the PR description.

---

## Dependencies & Execution Order

- **Phase 1** first; **T001 gates T017** (and everything that renders a PDF). If T001 fails, stop before Phase 3.
- **Phase 2** blocks all stories. Inside it: T005–T007, T009, T013 parallel; T008 before T010–T011; T010 before T011, T012, T014, T015; T011 before T012; T014 before T015; T016 last.
- **US3 (Phase 3)** next: T017 ∥ T018 (T018 imports T017's interface — mock it until merged), then T019.
- **US1 (Phase 4)** needs US3 and Phase 2. **US2 (Phase 5)** extends US1's hook. **US4 (Phase 6)** needs US3 + Phase 2 (not US1/US2). **US5 (Phase 7)** extends US4. **US6 (Phase 8)** needs T017–T022 and T027.
- **Polish** last.

```
Setup ─▶ Foundational ─▶ US3 ─┬─▶ US1 ─▶ US2
                              └─▶ US4 ─▶ US5
                         US1+US4 ─▶ US6 ─▶ Polish
```

## Parallel Examples

- After T008: T005, T006, T007, T009 together (distinct files); then T010 ∥ T013.
- US3: T017 ∥ T018. US1/US4 can proceed in parallel after US3 (different files: hook/button vs header/list page).

## Implementation Strategy

- **MVP**: Setup + Foundational + US3 + US1 (funded visitor accepts terms and enters).
- Then US2 (failure paths), US4 (header), US5 (pending), US6 (prefetch), Polish.
- One writer thread; commit per task (conventional commits, no AI attribution).

---

## Phase 10: Convergence

**Purpose**: remaining work found by `/speckit-converge`. Mocks, `AUCTIONS_API_MODE=mock` and fixtures were intentionally removed by the product owner; e2e must stub the network with Playwright `page.route` instead. Existing unchecked tasks (T019, T024, T026, T030, T031, T033, T035, T037–T042) stay as they are and are not duplicated here.

- [X] T043 Rewrite or delete the 017 test "logged-in press navigates once to the unmigrated room…" in `e2e/subastas-multiples.spec.ts` (it still asserts an `href` to `/sala-subasta-multiple/` and a single navigation, which contradicts the `<button>` balance → terms → navigate flow of T021) per FR-002/FR-009/US1 (contradicts)
- [X] T044 Add Playwright network-stub helpers (`page.route` for `/api/auctions/company/*`, `/api/auctions/multiple-rooms/*/allowed` and the terms PDF host, with a local PDF served from a test fixture) and use them to implement the 028 e2e scenarios of T024, T026, T031, T033 and T035 now that the mock backend no longer exists per SC-009 (missing)
- [X] T045 Re-base `e2e/subastas-multiples.spec.ts` fixtures (UID, TOTAL_MULTIPLE, mock login) and the T037 run list on stubs or a live test environment, or retire the suites that cannot run without the removed mock backends, then record which suites remain in T037 per plan: e2e regression (missing)
- [X] T046 Mark T002 and T010 as superseded in this file, and list in the PR notes the spec/quickstart clauses made obsolete by the mock removal (FR-027 mock clauses, FR-028, SC-006 wording, Data-safety paragraph, quickstart §2 mock steps and `AUCTIONS_API_MODE=mock`) for the product owner to amend in `spec.md`/`quickstart.md` per FR-028 (partial)
- [X] T047 Verify `features/auctions/components/terms/company-header.tsx` logo `next/image` against `next.config.ts` remote hosts: add `unoptimized` like the other auctions `<Image>` usages or validate the filter-option logo host in `features/auctions/mappers.ts` (`logoUrl` uses `toText`, the detail mapper uses `httpsUrlOf`), and add a test per FR-020/SC-005 (partial)
- [X] T048 Extract the duplicated `isCompanyTerms` and `fetchCompanyTerms` from `features/auctions/hooks/use-participation.ts` into the single copy in `features/auctions/hooks/use-company-terms.ts` and import it per plan: shared hooks (unrequested)
- [X] T049 Add a page-level assertion that the company header island renders for a company filter in `app/(public)/subastas-multiples/__tests__/page.test.tsx` per T029 (partial)
