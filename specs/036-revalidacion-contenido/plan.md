# Implementation Plan: On-Demand Content Revalidation

**Branch**: `036-revalidacion-contenido` (spec folder only; work stays on the current branch) | **Date**: 2026-11-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/036-revalidacion-contenido/spec.md`

## Summary

The backend notifies the site after publishing content through one authenticated endpoint,
`POST /api/revalidate`. The site validates the notification against a typed catalog of content
identifiers built from the **existing** `fetch(..., { next: { tags } })` tags in `features/*/client.ts`,
expires exactly those tags (`revalidateTag(tag, { expire: 0 })`) and any named page
(`revalidatePath(path)`), and reports one outcome per entry: `invalidated`, `regenerated`,
`regeneration_failed`, `not_warmable` or `failed`.

Two Next.js 16.3.6 facts drive the design (research R1, R2):

1. `revalidateTag(tag, "max")` is stale-while-revalidate: the next visitor still gets the old page. The
   endpoint uses `{ expire: 0 }`, so the next request blocks on a fresh render.
2. Inside a Route Handler, `revalidateTag`/`revalidatePath` only queue the invalidation. Next applies it
   **after the handler returns** (`executeRevalidates` in
   `node_modules/next/dist/server/route-modules/app-route/module.js:242`). Warming inside that same
   handler would read the old cache. So when `warm: true`, the handler first runs the invalidation as a
   **loopback call to itself with `warm: false`**. Once that inner response is back, the invalidation
   has been applied, and the handler can warm the fixed pages. A page counts as `regenerated` only when
   it answers 2xx **and** its `x-nextjs-cache` header shows a fresh render (`MISS`/`REVALIDATED`), or
   when the page is dynamic and has no ISR entry.

The logic lives in a new `features/revalidation/` folder (single `index.ts` entry), and the route file
stays thin. FR-018 is met by mounting the existing `useRevalidateOnVisible` behavior on every public
page that reads catalog content and still lacks it.

## Technical Context

**Language/Version**: TypeScript 5 (`strict`), Node.js 22 (standalone server in Docker)

**Primary Dependencies**: Next.js 16.3.6 (App Router, `output: "standalone"`, no `cacheHandler`, no
`cacheComponents`), React 19, Zod 4 (`zod@^4.6.5`, already a dependency), Node `crypto`
(`timingSafeEqual`, `createHash`, `randomUUID`). No new dependencies.

**Storage**: Next.js default cache. ISR and Data Cache entries are on local disk (`.next/cache`), and
the tag manifest is held in memory (`file-system-cache.js` → `tagsManifest`). The feature adds no storage.

**Testing**: Vitest + React Testing Library (unit: schema, auth, body reader, catalog, warm classifier,
service, handler, client wrapper); Playwright with a dedicated production-mode config
(`next build && next start`) for the end-to-end flow (research R9).

**Target Platform**: One Linux container (`node server.js`, `HOSTNAME=0.0.0.0`, `PORT=3000`), no CDN
(owner, 2026-11-24).

**Project Type**: Web application (Next.js App Router, feature folders)

**Performance Goals**: Invalidation-only notification answers in < 1 s. A warm notification is capped
at 25 s overall, 10 s per page and 3 concurrent renders (FR-010). SC-001: the next visitor sees new
content within 5 s of the notification.

**Constraints**: Fail closed without the secret. Authentication runs before parsing. Body ≤ 16 KB,
≤ 50 entries. The secret never appears in a log. Per-visitor or live data is never a target (FR-013).
Zero ESLint warnings, `@` aliases, ≥ 80% coverage for `features/revalidation`.

**Scale/Scope**: 17 catalog identifiers ([contracts/catalog.md](./contracts/catalog.md)), 17 fixed
warmable paths, 1 Route Handler, 1 shared client wrapper mounted on 13 pages, plus the existing
`VisibilityRefresh` added to the 3 collection pages.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Status |
|---|---|---|
| I. Fixed stack | Zod for validation, no new libraries; native `fetch` and `crypto` | PASS |
| II. Feature folders, single entry | New `features/revalidation/index.ts`; `app/api/revalidate/route.ts` only delegates; the catalog imports tag constants through each feature's `index.ts` (new exports added, strings never duplicated) | PASS |
| III. Server Components by default | No new UI. The FR-018 wrapper is a leaf `"use client"` component returning `null`, mounted from Server Component pages | PASS |
| IV. Typed HTTP client, no mock backends | Warm and loopback calls are requests to the site itself, not to the backend, so they go through native `fetch`, not `core/http-client.ts`, which targets `NEXT_PUBLIC_API_URL`. The e2e runs against the real configured backend and asserts cache headers, not content (R9). Unit tests use `vi.mock` test doubles only (same practice as `features/*/__tests__/actions.test.ts`) | PASS (justified below) |
| V. Auth in httpOnly cookies | Not a visitor auth flow. Machine-to-machine Bearer secret, checked in the handler. `proxy.ts` matcher unchanged | PASS |
| VI. Next 16 mechanics | Uses the two-argument `revalidateTag` (single-argument form is deprecated). `updateTag` is not usable in Route Handlers (docs). Behavior is verified against `node_modules/next/dist/docs` and the runtime source (R1, R2) | PASS |
| VII. TDD, 80% coverage, e2e | tasks.md orders tests before implementation; `features/revalidation/**` added to coverage `include`; Playwright revalidation suite | PASS |
| VIII. `@` aliases, zero warnings | Enforced in tasks (lint task per phase) | PASS |
| IX. SEO | No new public page. `/api/*` is not indexed (route handler, JSON) | PASS (N/A) |
| Env table | `REVALIDATE_SECRET`, `REVALIDATE_WARM_ORIGIN` added to the constitution's environment table (PATCH amendment, task) | PASS (task) |

**Post-design re-check (after Phase 1)**: still PASS. The design adds one port, `Invalidator`, with a
Next.js adapter. That port is the extension point the spec asks for (multi-instance or CDN later), not
speculative layering.

## Project Structure

### Documentation (this feature)

```text
specs/036-revalidacion-contenido/
├── plan.md                         # This file
├── research.md                     # Phase 0 (R1–R12 + Reference reuse)
├── data-model.md                   # Phase 1
├── quickstart.md                   # Phase 1
├── contracts/
│   ├── revalidate-api.md           # HTTP contract: request, responses, statuses, curl
│   ├── catalog.md                  # Content identifiers → tags → pages (FR-014)
│   └── backend-integration.md      # Django caller rules + Python example (FR-015)
└── tasks.md                        # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
app/api/revalidate/route.ts               # thin: POST + 405 handlers, force-dynamic, nodejs runtime

features/revalidation/
├── index.ts                              # single public entry
├── types.ts                              # Notification, CatalogEntry, EntryOutcome, ...
├── catalog.ts                            # identifiers → tags + fixed pages + families (imports tags from features)
├── paths.ts                              # page normalization + allow-list (fixed paths, detail patterns)
├── schema.ts                             # Zod strict schema + dedupe + 50-entry cap
├── config.ts                             # REVALIDATE_SECRET / REVALIDATE_WARM_ORIGIN reading (server-only)
├── auth.ts                               # Bearer parsing + SHA-256 + timingSafeEqual
├── body.ts                               # bounded body reader (16 KB, Content-Type)
├── invalidator.ts                        # Invalidator port + Next adapter (revalidateTag {expire:0}, revalidatePath)
├── self-invalidate.ts                    # loopback client (warm:false call to own origin)
├── warm.ts                               # pool (3), per-page 10 s, total 25 s, x-nextjs-cache classification
├── service.ts                            # expands entries, runs invalidation/warm, aggregates outcomes
├── log.ts                                # one JSON line per entry (requestId, no secret)
├── handler.ts                            # Request → Response pipeline (status mapping)
└── __tests__/                            # Vitest unit tests per module

shared/components/revalidate-on-visible.tsx   # "use client" wrapper over useRevalidateOnVisible (FR-018)

features/{about,terms-conditions,participate,social-support,contact,register,want-to-sell,
          complaints-book,blog,profile,home,auctions}/index.ts   # export existing tag constants/helpers
features/home/constants.ts                # HOME_LISTINGS_TAG moved out of client.ts (now exported)
features/auctions/components/collection/collection-list-page.tsx  # mounts VisibilityRefresh (FR-018)
app/(public)/**/page.tsx, app/(standalone)/{contacto,registrarse,quiero-vender}/gracias/**  # mount wrapper

e2e/revalidation/revalidation.prod.spec.ts    # production-mode flow (opt-in)
playwright.revalidation.config.ts             # webServer: next build && next start on :3100
```

**Structure Decision**: This is a single Next.js app. The endpoint is a thin App Router Route Handler,
and the logic sits in `features/revalidation/` behind `index.ts` (Principle II). Tag strings stay owned
by their features. The revalidation catalog only imports them, so a tag rename can never desync
invalidation from the fetch that sets it.

## Complexity Tracking

| Decision | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Loopback self-call (`warm: false`) before warming | Next applies a Route Handler's `revalidateTag` only after the handler returns (R2), so warming in the same invocation renders against the old cache | Warming in the same handler would report `regenerated` for a stale page (false success). Warming in `after()` cannot report outcomes in the response (FR-011). Calling the internal `incrementalCache` is a private API |
| Native `fetch` for warm/loopback instead of `core/http-client.ts` | Targets the site's own origin with `cache: "no-store"`, reads response headers (`x-nextjs-cache`), and uses its own AbortSignals | `httpClient` is bound to `NEXT_PUBLIC_API_URL` and maps responses to the backend's JSON shape |
