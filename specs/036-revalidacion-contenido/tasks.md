---

description: "Task list for 036 On-Demand Content Revalidation"
---

# Tasks: On-Demand Content Revalidation

**Input**: Design documents from `specs/036-revalidacion-contenido/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ (revalidate-api.md, catalog.md, backend-integration.md), quickstart.md

**Tests**: REQUIRED. Constitution VII (Strict TDD, 80% coverage) and spec FR-019. Every test task comes before
the implementation task it covers and must fail first.

**Organization**: By user story. US1 and US2 are both P1 and ship together. US2 (the security gate) comes first
because US1's endpoint must never be reachable without it.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: parallelizable (different files, no dependency on an incomplete task)
- **[Story]**: US1–US4 from spec.md

Conventions for every task: `@` aliases across top-level folders (Principle VIII), kebab-case files, no
duplicated tag strings (import from the owning feature's `index.ts`), artifacts and comments in English.

---

## Phase 1: Setup

**Purpose**: Feature skeleton and tooling

- [X] T001 Create `features/revalidation/types.ts` with the types from data-model.md §2–§10 (`ContentId` union of the 17 identifiers, `ContentTarget`, `RevalidationNotification`, `CatalogEntry`, `ResolvedEntry`, `PageWarmResult` with `cacheStatus: "MISS" | "REVALIDATED" | "HIT" | "STALE" | "DYNAMIC" | null`, `EntryOutcome` with `outcome: "invalidated" | "regenerated" | "regeneration_failed" | "not_warmable" | "failed"`, `RevalidationResult` with `status: "success" | "partial" | "failure"`, ports `Invalidator`, `SelfInvalidator`, `PageFetcher`, `Clock`, `Logger`), plus `features/revalidation/index.ts` re-exporting only the types for now
- [X] T002 [P] Add `"features/revalidation/**/*.{ts,tsx}"` and `"shared/components/revalidate-on-visible.tsx"` to `coverage.include` in `vitest.config.ts`
- [X] T003 [P] Create `playwright.revalidation.config.ts` (testDir `./e2e/revalidation`, baseURL `http://127.0.0.1:3100`, webServer `npm run build && npm run start -- -p 3100` with env `REVALIDATE_SECRET` from `process.env` and `REVALIDATE_WARM_ORIGIN=http://127.0.0.1:3100`, `reuseExistingServer: false`, timeout 300 000 ms, `workers: 1`). Add the script `"test:e2e:revalidation": "playwright test -c playwright.revalidation.config.ts"` to `package.json`. Add `"**/revalidation/**"` to `testIgnore` in `playwright.config.ts` (the dev server cannot exercise ISR, research R9)

---

## Phase 2: Foundational (blocking)

**Purpose**: Tag ownership, catalog, paths, config and logging. Every story depends on these.

**⚠️ CRITICAL**: No user story work begins until this phase is complete.

- [X] T004 Move `HOME_LISTINGS_TAG = "home-listings"` from `features/home/client.ts:15` to a new `features/home/constants.ts`, import it back in `features/home/client.ts`, and export it from `features/home/index.ts` (no behavior change; the existing home tests must stay green)
- [X] T005 [P] Export the existing tag constants from each feature entry point without changing their values: `ABOUT_CONTENT_TAG` (`features/about/index.ts`), `TERMS_CONTENT_TAG` (`features/terms-conditions/index.ts`), `PARTICIPATE_CONTENT_TAG` (`features/participate/index.ts`), `SOCIAL_SUPPORT_CONTENT_TAG` (`features/social-support/index.ts`), `CONTACT_CONTENT_TAG` (`features/contact/index.ts`), `REGISTER_CONTENT_TAG` and `REGISTER_OCCUPATIONS_TAG` (`features/register/index.ts`), `WANT_TO_SELL_CONTENT_TAG` (`features/want-to-sell/index.ts`), `COMPLAINT_OPTIONS_TAG` (`features/complaints-book/index.ts`), `PARTNER_LOGOS_TAG` (`features/blog/index.ts`), `PROFILE_AVATARS_TAG` (`features/profile/index.ts`; reverted, owner excluded `/admin` and `profile-avatars` on 2026-11-24, features/profile untouched)
- [X] T006 [P] Export `auctionListTag`, `auctionFiltersTag`, `auctionDetailTag`, `AUCTION_COMMENTS_TAG`, `auctionCollectionTag`, `auctionCompanyTag` from `features/auctions/index.ts` (client-safe constants module; do not export from `server.ts`)
- [X] T007 [P] Write failing tests in `features/revalidation/__tests__/paths.test.ts`: accepts the 17 fixed paths from contracts/catalog.md § Allowed pages and the 3 detail patterns with a lowercase UUID; strips one trailing slash (not on `/`); rejects paths not starting with `/`, containing `//`, `..`, `%`, `?`, `#`, `\`, whitespace or uppercase, longer than 200, starting with `/admin`, `/api` or `/auth`, absolute URLs, `/blog/{slug}`, and uppercase UUIDs
- [X] T008 [P] Write failing tests in `features/revalidation/__tests__/catalog.test.ts`: for every identifier in contracts/catalog.md, `tags(params)` equals the value built from the owning feature's exported constant/helper (parity, e.g. `auction-detail` online+uid → `auctionDetailTag("online", uid)`); `fixedPages` and `families` match the table exactly (e.g. `home-listings` → the 7 listed paths; `auction-list` family `sealed` → `/subastas-sobre-cerrado` + `/sitemap.xml`; `auction-testimonials`, `want-to-sell`, `auction-company` → no fixed pages); the catalog has exactly 17 identifiers; no fixed page starts with `/admin`, `/api` or `/auth`
- [X] T009 [P] Write failing tests in `features/revalidation/__tests__/config.test.ts`: `REVALIDATE_SECRET` missing or `length < 32` → misconfigured; `REVALIDATE_WARM_ORIGIN` unset → `http://127.0.0.1:${PORT ?? 3000}`; set → must be `http:`/`https:` with pathname `/` and no search, hash or credentials, otherwise misconfigured
- [X] T010 [P] Write failing tests in `features/revalidation/__tests__/log.test.ts`: `logEntry`/`logRequest`/`logRejected` emit exactly one `console.info` call each with a single-line JSON string containing `event`, `requestId` and the outcome fields from contracts/revalidate-api.md § Log lines; given a context that holds the secret, the serialized output never contains it
- [X] T011 Implement `features/revalidation/paths.ts` (`normalizePage(raw): { ok: true; path } | { ok: false; message }`, `FIXED_PUBLIC_PATHS`, `detailPathFor(family, uid)` reusing `auctionDetailUrl` from `@features/auctions`) until T007 passes
- [X] T012 Implement `features/revalidation/catalog.ts` (`CATALOG: Record<ContentId, CatalogEntry>`, `resolveTarget(target): ResolvedEntry`, `resolvePage(path): ResolvedEntry`), importing every tag from `@features/<name>` only, until T008 passes
- [X] T013 Implement `features/revalidation/config.ts` (`import "server-only"`, `readRevalidationConfig(env = process.env): { ok: true; secret; warmOrigin } | { ok: false; reason }`) until T009 passes
- [X] T014 Implement `features/revalidation/log.ts` until T010 passes

**Checkpoint**: `npx vitest run features/revalidation` green; `npm run lint` zero warnings.

---

## Phase 3: User Story 2: Only the trusted backend can trigger invalidation (P1)

**Goal**: Every unauthenticated, misconfigured, oversized, malformed or out-of-catalog request is rejected
before anything is invalidated (FR-001–FR-006).

**Independent Test**: Send no credential, a wrong credential, an unknown identifier, 51 items, unknown fields
and a GET. Each gets its contract status, and the `Invalidator` port is never called.

### Tests for User Story 2 ⚠️ write first, must fail

- [X] T015 [P] [US2] Write `features/revalidation/__tests__/auth.test.ts`: missing header, non-Bearer scheme, empty token, wrong token of the same and a different length → `false`; correct token → `true`; spy on `crypto.timingSafeEqual` to assert it is called with two 32-byte SHA-256 digests (never the raw strings)
- [X] T016 [P] [US2] Write `features/revalidation/__tests__/body.test.ts`: `Content-Length` > 16 384 → `too_large` without reading the stream; chunked stream exceeding 16 384 bytes → `too_large`; Content-Type other than `application/json` (parameters like `; charset=utf-8` allowed) → `unsupported`; invalid JSON → `invalid_json`; valid body → parsed value
- [X] T017 [P] [US2] Write `features/revalidation/__tests__/schema.test.ts` covering data-model.md §2–§4 verbatim: unknown top-level or item field rejected; `targets` and `pages` both missing or empty rejected; unknown `content` rejected with issue path `targets.<i>.content`; `family` must be `"online" | "sealed" | "multiple"`; `uid` must match `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`; `collection` must be `"seminuevos" | "siniestrados" | "today"`; `companyId` integer 1 ≤ n ≤ `Number.MAX_SAFE_INTEGER`; parameterless identifiers reject any param; `pages` validated via `normalizePage`; `warm` defaults to `false` and must be boolean; duplicates merged by canonical key; more than 50 unique items rejected; exactly 50 accepted
- [X] T018 [P] [US2] Write `features/revalidation/__tests__/handler.rejections.test.ts` for `handleRevalidationRequest(request, deps)` with an injected spy `Invalidator`: misconfigured → 500 `misconfigured` (checked before auth); bad or missing Bearer → 401 `unauthorized` + `WWW-Authenticate: Bearer`, body has no catalog words; auth is checked before the body is read (a body stream that throws is never consumed on 401); 413 `payload_too_large` with `limitBytes: 16384`; 400 `invalid_request` with `issues[].path`; every response has `requestId`, ISO `timestamp`, `X-Request-Id`, `Cache-Control: no-store`; one `revalidation.rejected` log line; the spy `Invalidator` is never called in any of these cases
- [X] T019 [P] [US2] Write `app/api/revalidate/__tests__/route.test.ts`: `GET`, `PUT`, `PATCH`, `DELETE`, `OPTIONS` return 405 `method_not_allowed` with `Allow: POST`; `POST` delegates to the handler; `dynamic === "force-dynamic"`

### Implementation for User Story 2

- [X] T020 [P] [US2] Implement `features/revalidation/auth.ts` (`isAuthorized(header: string | null, secret: string): boolean` via SHA-256 + `timingSafeEqual`) until T015 passes
- [X] T021 [P] [US2] Implement `features/revalidation/body.ts` (`readJsonBody(request, limitBytes = 16_384)`) until T016 passes
- [X] T022 [US2] Implement `features/revalidation/schema.ts` (Zod 4 `z.strictObject` + `z.discriminatedUnion("content", …)`, using `normalizePage` from `./paths`, returning `{ ok, notification } | { ok: false, issues }` with de-duplicated items) until T017 passes
- [X] T023 [US2] Implement the pre-processing pipeline in `features/revalidation/handler.ts` (order: config → auth → body → schema, contracts/revalidate-api.md § Processing order; error bodies per § Responses; `requestId = crypto.randomUUID()`; catch-all → 500 `internal_error` without leaking the message) until T018 passes; export `handleRevalidationRequest` and `methodNotAllowed` from `features/revalidation/index.ts`
- [X] T024 [US2] Create `app/api/revalidate/route.ts`: `export const dynamic = "force-dynamic"`; `POST` calls `handleRevalidationRequest(request)`; `GET`/`PUT`/`PATCH`/`DELETE`/`OPTIONS` = `methodNotAllowed`. No other logic. Run until T019 passes

**Checkpoint**: The endpoint rejects everything invalid. Valid requests reach a service stub (next phase).

---

## Phase 4: User Story 1: Backend invalidates updated content on publish (P1) 🎯 MVP

**Goal**: A valid notification expires exactly the named tags and pages, and each entry is reported
individually with full, partial or failed status (FR-007–FR-009, FR-011 invalidation outcomes).

**Independent Test**: Notify `terms`. Its page re-renders fresh (`MISS`) while `/quienes-somos` stays `HIT`.

### Tests for User Story 1 ⚠️ write first, must fail

- [X] T025 [P] [US1] Write `features/revalidation/__tests__/invalidator.test.ts` with `vi.mock("next/cache")`: each tag → `revalidateTag(tag, { expire: 0 })` (never single-argument, never `"max"`, research R1); each page path → `revalidatePath(path)` with no `type`; an error thrown by `next/cache` propagates to the caller
- [X] T026 [P] [US1] Write `features/revalidation/__tests__/service.invalidate.test.ts` (warm `false`): entries reported in request order (targets, then pages) with `tags` and `durationMs`; each entry is `invalidated`; a throwing `Invalidator` for one entry → that entry `failed` (`reason: "invalidate_error"`) and the others still processed; result `status` is `success`, `partial` or `failure` per data-model.md §9; shared tags across entries are still reported per entry
- [X] T027 [P] [US1] Write `features/revalidation/__tests__/handler.success.test.ts`: valid notification → 200 `success`; some failed → 207 `partial`; all failed → 500 `invalidation_failed` with `entries`; one `revalidation.entry` log line per entry plus one `revalidation.request` line, all sharing the response `requestId`

### Implementation for User Story 1

- [X] T028 [P] [US1] Implement `features/revalidation/invalidator.ts` (`nextInvalidator: Invalidator`) until T025 passes
- [X] T029 [US1] Implement the invalidation path of `features/revalidation/service.ts` (`runRevalidation(notification, deps)`: resolve via catalog, invalidate per entry inside try/catch, build `EntryOutcome[]` and `RevalidationResult`) until T026 passes
- [X] T030 [US1] Wire `handler.ts` to `runRevalidation` with production deps (`nextInvalidator`, `Date.now`, console logger), map status per contracts/revalidate-api.md § Status summary, and export `runRevalidation` from `features/revalidation/index.ts`, until T027 passes
- [X] T031 [US1] Write `e2e/revalidation/revalidation.prod.spec.ts` (US1 + US2 part): `beforeAll` skips with a clear message when `GET /terminos-y-condiciones` does not return 200 (backend unreachable) or `REVALIDATE_SECRET` is unset; prime `/terminos-y-condiciones` and `/quienes-somos` until `x-nextjs-cache: HIT`; POST `{ targets: [{ content: "terms" }] }` → 200 with outcome `invalidated`; next GET terms → `MISS`, GET about → `HIT` (SC-003); 401 (no or wrong Bearer), 400 (unknown identifier, `/admin/perfil`), 405 (GET), 413 (17 KB body) each leave `/quienes-somos` at `HIT`

**Checkpoint**: MVP. With US2, the backend can invalidate content and visitors see it on the next request.

---

## Phase 5: User Story 3: Operators can tell "invalidated" from "regenerated" (P2)

**Goal**: With `warm: true`, fixed pages are rebuilt (concurrency 3, 10 s per page, 25 s total) and
reported as `regenerated` only when a fresh render is proven (FR-010, FR-011; research R2, R3).

**Independent Test**: Warm `about` → `regenerated` with `cacheStatus: "MISS"`, then the page answers `HIT`.
Warm `auction-testimonials` → `not_warmable`.

### Tests for User Story 3 ⚠️ write first, must fail

- [X] T032 [P] [US3] Write `features/revalidation/__tests__/warm.test.ts` with an injected `PageFetcher` and fake timers: the classification table in research.md R3 row by row (`MISS`/`REVALIDATED` → regenerated; no header + 2xx → regenerated `DYNAMIC`; `HIT` → `served_from_cache`; `STALE` → `served_stale`; 3xx/4xx/5xx → `http_<n>`; per-page abort → `timeout`; total abort → `deadline_exceeded`; rejection → `network_error`); never more than 3 in flight; per-page limit 10 000 ms; overall limit 25 000 ms, with pages not started before the deadline reported `deadline_exceeded`; each unique path fetched once; requests use `cache: "no-store"`, `redirect: "manual"`, URL = `warmOrigin + path`
- [X] T033 [P] [US3] Write `features/revalidation/__tests__/self-invalidate.test.ts`: POSTs `{ ...notification, warm: false }` to `${warmOrigin}/api/revalidate` with the same `Authorization`, `Content-Type: application/json`, `X-Revalidate-Parent-Id: <requestId>`, `cache: "no-store"`, 10 s timeout; returns the inner `entries` on 200/207; throws `loopback_failed` on network error, timeout, 401, 4xx, 5xx or a malformed body
- [X] T034 [P] [US3] Write `features/revalidation/__tests__/service.warm.test.ts`: warm `true` uses `SelfInvalidator` and never calls the in-process `Invalidator`; all fixed pages regenerated → `regenerated` with `pages[]`; any page failed → `regeneration_failed` with the first failing reason; entry without fixed pages → `not_warmable` with `notWarmable` families; entry with both lists both; a path shared by two entries is warmed once and attached to both; loopback failure → in-process invalidation, every entry `invalidated` with `warmSkipped: "loopback_failed"`, no page fetched; `regeneration_failed`/`not_warmable` keep `status: "success"`; inner `failed` entries stay `failed` and are not warmed
- [X] T035 [P] [US3] Write `features/revalidation/__tests__/handler.warm.test.ts`: a request carrying a valid `X-Revalidate-Parent-Id` logs `parentRequestId`; a request with `warm: true` and a parent id is rejected with 400 (loopback recursion guard); an invalid parent-id format is ignored

### Implementation for User Story 3

- [X] T036 [P] [US3] Implement `features/revalidation/warm.ts` (`warmPages(paths, { origin, fetcher, perPageMs = 10_000, totalMs = 25_000, concurrency = 3 })` using `AbortSignal.timeout` + `AbortSignal.any`, small in-file promise pool, no new dependency) until T032 passes
- [X] T037 [P] [US3] Implement `features/revalidation/self-invalidate.ts` (`createSelfInvalidator(origin, fetcher)`) until T033 passes
- [X] T038 [US3] Extend `features/revalidation/service.ts` with the warm branch per the data-model.md §8 state machine until T034 passes
- [X] T039 [US3] Extend `features/revalidation/handler.ts` with parent-id handling, the recursion guard and production deps for `SelfInvalidator`/`PageFetcher` (global `fetch`, origin from `readRevalidationConfig`) until T035 passes
- [X] T040 [US3] Extend `e2e/revalidation/revalidation.prod.spec.ts`: POST `{ targets: [{ content: "about" }], warm: true }` → entry `regenerated`, `pages[0].cacheStatus` ∈ {`MISS`, `REVALIDATED`}, then GET `/quienes-somos` → `HIT` (SC-002; also guards the research R2 ordering); POST `{ targets: [{ content: "auction-testimonials" }], warm: true }` → `not_warmable`; response time < 25 s

**Checkpoint**: Response and logs alone tell invalidated from regenerated (SC-006).

---

## Phase 6: User Story 4: Visitors with the page already open see the new content (P3)

**Goal**: Every public page that reads catalog content refreshes in place after the tab was hidden for
≥ 60 s (FR-017, FR-018; research R10).

**Independent Test**: On `/terminos-y-condiciones`, hide the tab for more than 60 s and return.
`router.refresh()` runs once and typed input survives.

### Tests for User Story 4 ⚠️ write first, must fail

- [X] T041 [P] [US4] Write `shared/components/__tests__/revalidate-on-visible.test.tsx` (mock `next/navigation`): renders nothing; calls `router.refresh()` once after hidden ≥ 60 000 ms then visible; no refresh under 60 000 ms; a controlled input's value in a sibling is preserved across the refresh
- [X] T042 [P] [US4] Write a failing test in `features/auctions/components/collection/__tests__/collection-list-page.visibility.test.tsx`: `CollectionListPage` mounts `VisibilityRefresh` (refresh + `["auctions"]` query invalidation after ≥ 60 s hidden)

### Implementation for User Story 4

- [X] T043 [P] [US4] Create `shared/components/revalidate-on-visible.tsx` (`"use client"`, `export function RevalidateOnVisible()`, calls `useRevalidateOnVisible()`, returns `null`) until T041 passes
- [X] T044 [P] [US4] Mount the existing `VisibilityRefresh` in `features/auctions/components/collection/collection-list-page.tsx` (covers `/subastas-del-dia`, `/vehiculos-seminuevos`, `/vehiculos-siniestrados`) until T042 passes
- [X] T045 [US4] Mount `<RevalidateOnVisible />` (from `@shared/components/revalidate-on-visible`) in `app/(public)/quienes-somos/page.tsx`, `app/(public)/terminos-y-condiciones/page.tsx`, `app/(public)/como-participar/page.tsx`, `app/(public)/apoyo-social/page.tsx`, `app/(public)/contacto/page.tsx`, `app/(public)/registrarse/page.tsx`, `app/(public)/libro-de-reclamaciones/page.tsx`, `app/(public)/blog/page.tsx`, `app/(public)/blog/[slug]/page.tsx`, `app/(public)/quiero-vender/paso/[step]/page.tsx`; do not mount it where a refresh already exists (`/`, list and detail pages) or in `app/(public)/layout.tsx`; update any existing page test that snapshots children
- [X] T046 [US4] Mount `<RevalidateOnVisible />` in `app/(standalone)/contacto/gracias/page.tsx`, `app/(standalone)/registrarse/gracias/[type]/page.tsx`, `app/(standalone)/quiero-vender/gracias/[type]/page.tsx` (never in the standalone layout: `/en-vivo` and the multiple room must not refresh)

**Checkpoint**: All four stories work independently.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T047 Amend `.specify/memory/constitution.md` (PATCH 2.1.0 → 2.1.1, Sync Impact Report entry citing `036-revalidacion-contenido` FR-016): add rows `REVALIDATE_SECRET` (shared secret for `POST /api/revalidate`, **server only**, ≥ 32 random characters, never `NEXT_PUBLIC_`, never committed; missing → endpoint answers 500 and invalidates nothing) and `REVALIDATE_WARM_ORIGIN` (optional origin for warming and the loopback self-call; default `http://127.0.0.1:${PORT}`; must be this same instance, not the public URL)
- [X] T048 [P] Write `features/revalidation/__tests__/boundary.test.ts`: `features/revalidation/config.ts` imports `"server-only"`, and no file under `shared/`, `features/*/components/` or any `"use client"` module imports `@features/revalidation` (the secret can never reach a client bundle, FR-016)
- [X] T049 Run `npx vitest run --coverage` (≥ 80% statements and branches for `features/revalidation/**` and `shared/components/revalidate-on-visible.tsx`), `npx tsc --noEmit`, and `npm run lint` (zero warnings); fix until all pass
- [X] T050 Run quickstart.md §2–§5 against `npm run build && npm run start` and record the observed `x-nextjs-cache` values and one sample log line in the PR description
  - Status (2026-11-24): partly covered. `test:e2e:revalidation` ran 4/4 against `pnpm build && next start` (cache headers, warm, rejections); the manual curl steps and a sample server log line were not captured, so the item stays open.
- [ ] T051 [DEFERRED by owner 2026-11-24: keep 3600 s for now; revisit once the backend integration runs reliably in production] [OPTIONAL, research R11] Raise the editorial windows from 3600 to 21600 s in `features/about/constants.ts`, `features/terms-conditions/constants.ts`, `features/participate/constants.ts`, `features/social-support/constants.ts`, `features/contact/constants.ts`, `features/register/constants.ts`, `features/want-to-sell/constants.ts`, `features/complaints-book/constants.ts`, `features/blog/constants.ts`, `features/profile/constants.ts` and `COMMENTS_REVALIDATE_SECONDS` in `features/auctions/constants.ts`; never above 86400 (FR-012); listing, detail, company and sitemap windows unchanged. Do it only after the backend integration has run reliably in production
  - SKIPPED: needs owner approval (research R11), per the implementation brief. Left unchecked on purpose.

---

## Dependencies & Execution Order

- **Setup (T001–T003)** → **Foundational (T004–T014)** → **US2 (T015–T024)** → **US1 (T025–T031)** → **US3 (T032–T040)**
- **US4 (T041–T046)** depends only on Setup and can run in parallel with US2/US1/US3 (different files)
- **Polish**: T047 any time after T013; T049–T050 last; T051 is gated on the owner
- Within each phase: test tasks → implementation tasks; `service.ts` and `handler.ts` are edited sequentially (T029 → T030 → T038 → T039)

### Story dependencies

- US2: Foundational only
- US1: US2 (shares `handler.ts`; the endpoint must never exist without auth)
- US3: US1 (`service.ts` invalidation path)
- US4: independent

## Parallel Examples

```text
# Foundational, tests together:
T007 paths.test.ts | T008 catalog.test.ts | T009 config.test.ts | T010 log.test.ts
# Foundational, exports together:
T005 feature index exports | T006 auctions index exports

# US2 tests together:
T015 auth | T016 body | T017 schema | T018 handler rejections | T019 route
# US2 impl:
T020 auth.ts | T021 body.ts   (then T022 → T023 → T024)

# US3 tests together:
T032 warm | T033 self-invalidate | T034 service.warm | T035 handler.warm
# US3 impl:
T036 warm.ts | T037 self-invalidate.ts   (then T038 → T039)

# US4 alongside any of the above:
T041 + T042, then T043 | T044, then T045, T046
```

## Implementation Strategy

1. **MVP = Setup + Foundational + US2 + US1** (T001–T031): secure, catalog-driven invalidation. The backend
   can integrate (contracts/backend-integration.md) with `warm: false`.
2. **US3** (T032–T040): warming and truthful `regenerated` reporting. The backend starts sending
   `warm: true` for editorial content.
3. **US4** (T041–T046): ship independently at any point.
4. **Polish** (T047–T050); **T051** only after owner approval and production evidence.

Total: 51 tasks (Setup 3, Foundational 11, US2 10, US1 7, US3 9, US4 6, Polish 5).
