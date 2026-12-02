# Research: On-Demand Content Revalidation

**Feature**: 036-revalidacion-contenido | **Date**: 2026-11-24

Sources are cited as repository paths. `docs/` means `node_modules/next/dist/docs/01-app/` (Next.js
16.3.6, the installed version).

---

## R1. `revalidateTag` signature and semantics in Next.js 16.3.6

**Decision**: Use `revalidateTag(tag, { expire: 0 })` for every catalog tag and `revalidatePath(path)`
(literal path, no `type`) for every named page.

**Findings**:

- Signature: `revalidateTag(tag: string, profile: string | { expire?: number }): void`
  (`docs/03-api-reference/04-functions/revalidateTag.md`, "Parameters"). The single-argument form is
  deprecated and logs a warning (`node_modules/next/dist/server/web/spec-extension/revalidate.js:43-44`).
- `profile: "max"` is stale-while-revalidate. The next request is **served stale** while a background
  revalidation runs (`revalidateTag.md`, "Revalidation Behavior").
- `{ expire: 0 }`: "Stale content is never served, so the next request is a blocking revalidate/cache
  miss. Use it when the caller needs the data gone immediately and you cannot use `updateTag`." The
  same page says this is the form to use when the invalidation comes from a webhook or another service
  calling a Route Handler (`revalidateTag.md`, last example).
- `updateTag(tag)` expires immediately, but it "can **only** be called from within Server Actions"
  and throws in Route Handlers (`docs/03-api-reference/04-functions/updateTag.md`;
  `revalidate.js:59`). The existing `features/*/actions.ts` (about, terms, participate,
  social-support) use `updateTag` for their error-state retry. None of them calls `revalidateTag`, so
  there is no existing Route Handler call to reuse, only the tag constants.
- `revalidatePath(path)` without `type` maps to the soft tag `_N_T_<path>` with no profile, which
  means immediate expiry (`revalidate.js:86-105`, `revalidation-utils.js:125-131`: no profile → no
  durations → immediate expiration). In a Route Handler it "marks the path for revalidation … done on
  the next visit" (`revalidatePath.md`, "Good to know").
- Tags longer than 256 characters are silently ignored (`revalidateTag.md`). The longest catalog tag
  is `auction:multiple:<uuid>` (53 characters).
- With the default file-system cache, `FileSystemCache.revalidateTag` writes `{ stale: now, expired:
  now + expire*1000 }` into the in-memory `tagsManifest`
  (`node_modules/next/dist/server/lib/incremental-cache/file-system-cache.js:43-67`). ISR page
  entries remember the fetch tags they used, so expiring a fetch tag also expires every page entry
  built from it. This is what FR-007 needs (shared data such as `home-listings` on 7 pages).

**Rationale**: SC-001 requires the *next* visitor to see the new content. With `"max"`, the first
visitor after a publish still gets the old page, and the second one may too while the background
render runs. `{ expire: 0 }` gives the next visitor (or the warmer, R3) a blocking fresh render. The
cost is that one request pays the render time, which warming removes (SC-002).

**Alternatives considered**: `"max"`, rejected because it violates SC-001 and makes `regenerated`
impossible to prove (the warm request would get `STALE`). `updateTag`, not available in Route
Handlers. A custom `cacheLife` profile, unnecessary because only `expire` is read.

---

## R2. When does a Route Handler's invalidation take effect? (blocking finding for warming)

**Decision**: Warming never runs in the same handler invocation that calls `revalidateTag`. For
`warm: true`, the handler first performs the invalidation through a **loopback request to its own
endpoint with `warm: false`** and warms only after that inner response is back.

**Findings** (runtime source, Next 16.3.6):

- `revalidateTag`/`revalidatePath` only push into `workStore.pendingRevalidatedTags`
  (`revalidate.js:187-214`). Nothing touches the cache yet.
- The App Route module applies them in `resolvePendingRevalidations()` → `executeRevalidates(workStore)`
  **after the user handler has returned**
  (`node_modules/next/dist/server/route-modules/app-route/module.js:241-250`). The promise is handed to
  `waitUntil` (`build/templates/app-route.js:223-230`), so it is not awaited before the response is
  streamed.
- `executeRevalidates` → `revalidateTags` → `incrementalCache.revalidateTag` → `FileSystemCache`
  update the in-memory manifest synchronously, before their first `await`
  (`revalidation-utils.js:67-138`, `file-system-cache.js:43-67`). So by the time the inner (loopback)
  response leaves the server, its invalidation has been applied.

**Consequence**: A naive "invalidate then fetch the page" in one handler renders against the
**un-invalidated** cache and returns `HIT` with old content. The sandro reference cannot hit this
because it never warms. The e2e test (R9) guards this ordering in case a future Next.js upgrade
changes the internals.

**Fallback**: If the loopback call fails (network error, non-2xx, timeout), the outer handler
invalidates in-process (still applied after it returns) and reports each affected entry as
`invalidated` with `warmSkipped: "loopback_failed"`. No warming is attempted, because warming could
not be trusted. The invalidation still stands (FR-010 "Warming MUST NOT change the invalidation
outcome").

**Alternatives considered**:
- Warm inside `after()`: the response could not report `regenerated` (FR-011, SC-006).
- Call `workStore.incrementalCache.revalidateTag` directly: private, unversioned API.
- A second public endpoint (`/api/revalidate/invalidate`): same race as the loopback, plus more
  surface. Reusing the same endpoint with `warm: false` needs no new route.
- Have the backend make two calls (invalidate, then warm): pushes framework internals onto the
  backend team.

---

## R3. How "regenerated" is determined truthfully

**Decision**: A warm request is `GET <origin><path>` with `cache: "no-store"`, `redirect: "manual"`,
`AbortSignal.any([AbortSignal.timeout(10_000), totalDeadlineSignal])`. It is classified as follows.

| Response | Page outcome | Reason |
|---|---|---|
| 2xx and `x-nextjs-cache` ∈ {`MISS`, `REVALIDATED`} | `regenerated` | Next rendered it now and stored the new entry |
| 2xx and no `x-nextjs-cache` header | `regenerated` (`cacheStatus: "DYNAMIC"`) | Dynamic page (e.g. `/subastas` reads `searchParams`). No page cache exists; the render refetched and re-stored its tagged Data Cache entries |
| 2xx and `x-nextjs-cache: HIT` | `regeneration_failed` (`served_from_cache`) | Cannot prove the entry is newer than the invalidation. Conservative: a concurrent visitor may have regenerated it, but the site will not claim what it cannot prove |
| 2xx and `x-nextjs-cache: STALE` | `regeneration_failed` (`served_stale`) | Invalidation not applied (should not happen with `expire: 0`) |
| 3xx / 4xx / 5xx | `regeneration_failed` (`http_<status>`) | |
| Timeout / abort / network | `regeneration_failed` (`timeout` / `deadline_exceeded` / `network_error`) | |

Header values come from `docs/02-guides/incremental-static-regeneration.md:584` (`HIT`, `STALE`,
`MISS`, `REVALIDATED`).

**Known limit, documented in the contract**: `regenerated` means "rendered fresh and stored", not
"rendered the *happy* state". Content features never throw on backend errors. They render an error
state (`SectionState` `error`), and that render is cached like any other. A warm while the backend is
down therefore yields HTTP 200 + `MISS` holding the error state. This is not new: the first visitor
would cache the same render today. The contract tells the backend to notify only after its commit and
read path are healthy (contracts/backend-integration.md). Detecting error-state renders would need
page markers. That is out of scope and noted as an open risk.

**Rationale**: This matches SC-006 (operator can tell invalidated from regenerated) using only signals
Next itself emits. It needs no content knowledge and no mock backend.

---

## R4. Warm origin

**Decision**: `REVALIDATE_WARM_ORIGIN`, optional. Default `http://127.0.0.1:${PORT ?? 3000}`. It must
parse as an `http:`/`https:` URL with no path, query or credentials, otherwise the endpoint is treated
as misconfigured (500, fail closed). The loopback self-call (R2) uses the same origin.

**Rationale**: The ISR cache is per process (single container, no CDN, `docs/02-guides/self-hosting.md`
§ Caching and ISR). Warming must hit **this** process. The `Dockerfile` sets `HOSTNAME=0.0.0.0` and
`PORT=3000`, so `127.0.0.1:3000` reaches the same server without DNS, TLS or a load balancer. Using
`NEXT_PUBLIC_SITE_URL` would route through the public edge. That is slower, can hit a different
instance if one is added later, and can loop through the WAF. The override exists for local runs on a
non-default port and for the e2e (`:3100`). `proxy.ts` matches only `/admin/*`, the wizard steps and
`/auth/*` (`proxy.ts:54`), so warm requests to catalog pages are never redirected.

**Alternatives considered**: `NEXT_PUBLIC_SITE_URL` (above). Deriving it from the incoming request's
`Host`: spoofable and points at the public host.

---

## R5. Authentication

**Decision**: `Authorization: Bearer <secret>`. Compare `sha256(provided)` with `sha256(expected)`
using `crypto.timingSafeEqual`. Both digests are 32 bytes, so the lengths are always equal and the
comparison never throws or leaks length. `REVALIDATE_SECRET` must be ≥ 32 characters; a shorter or
missing value means misconfigured (500, nothing invalidated, FR-003).

**Order in the handler** (FR-004): method → configuration → authentication → body size and
Content-Type → JSON parse → schema. A 401 body is generic (`{"error":"unauthorized"}`) and never
mentions the catalog.

**Alternatives considered**: Secret in the body (sandro reference), rejected because the body is parsed
before auth and ends up in proxy logs. HMAC request signing is stronger against replay, but every
action here is idempotent and replay only causes an extra render, so it is not worth the backend
complexity now. It is listed as a follow-up.

---

## R6. Input validation (Zod 4)

**Decision**: `z.strictObject` at every level, with a discriminated union on `content`:

- `targets`: array of `{ content: <identifier>, …required params }`. Params: `family` ∈ `online` |
  `sealed` | `multiple` (the existing `AuctionSlug`), `uid` matching lowercase UUID (lowercase-only
  variant of `AUCTION_UID_PATTERN`, because tags embed the uid verbatim), `collection` ∈ `seminuevos` |
  `siniestrados` | `today` (`CollectionSlug`), `companyId` positive safe integer.
- `pages`: array of strings, validated by `paths.ts`. Must start with `/` and contain no `//`, `..`,
  `%`, `?`, `#`, `\` or uppercase characters. A single trailing slash is stripped, then the path must
  equal a catalog fixed path or match a detail pattern (`/subastas/{uid}`,
  `/subastas-sobre-cerrado/{uid}`, `/subastas-multiples/{uid}`). `/admin…`, `/api…` and `/auth…` are
  always rejected.
- `warm`: boolean, default `false`.
- At least one of `targets`/`pages` non-empty. Total after de-duplication ≤ 50. Duplicates are merged
  by canonical key (edge case "same item twice").
- Errors return 400 `{ error: "invalid_request", issues: [{ path, message }] }`, naming the offending
  index (FR-006).

**Rationale**: `zod@^4.6.5` is already the project's validation library (Principle I). Strict objects
satisfy "unknown fields rejected".

---

## R7. Body limits and methods

**Decision**: Reject with 413 when `Content-Length` > 16 384. Otherwise read the stream with a running
byte counter and abort at 16 385 bytes (covers chunked bodies without `Content-Length`). Require
`Content-Type: application/json` (400 otherwise). Export explicit `GET`, `PUT`, `PATCH`, `DELETE` and
`OPTIONS` handlers that return 405 with `Allow: POST`. (Next auto-implements `OPTIONS` as 204 and
`HEAD` from `GET`: `server/route-modules/app-route/helpers/auto-implement-methods.js`. Explicit
handlers make US2-AS5 deterministic.) Route config: `dynamic = "force-dynamic"`, matching every
other `app/api/**` route here. The Node runtime is the default and is required for `crypto`.

---

## R8. Catalog, tag ownership and the tag → page map

**Decision**: The catalog ([contracts/catalog.md](./contracts/catalog.md)) is built from tag constants
imported from each feature's `index.ts`. Missing exports are added. `HOME_LISTINGS_TAG` is currently a
private `const` in `features/home/client.ts:15` and moves to `features/home/constants.ts`.

**Evidence** (all tagged reads, from `features/*/client.ts` and their page call sites):

| Tag | Read by | Window | Pages |
|---|---|---|---|
| `about-content` | `fetchAboutContent` | 3600 | `/quienes-somos` |
| `terms-content` | `fetchTermsContent` | 3600 | `/terminos-y-condiciones` |
| `participate-content` | `fetchParticipateContent` | 3600 | `/como-participar` |
| `social-support-content` | `fetchSocialSupportContent` | 3600 | `/apoyo-social` |
| `contact-content` | `fetchContactContent` | 3600 | `/contacto`, `/contacto/gracias` |
| `register-content` | `fetchRegisterContent` | 3600 | `/registrarse`, `/registrarse/gracias/[type]` |
| `register-occupations` | `fetchOccupations` | 3600 | `/registrarse`, `/api/occupations` (dynamic) |
| `want-to-sell-content` | `fetchWantToSellContent` | 3600 | `/quiero-vender/paso/[step]` (proxy-guarded), `/quiero-vender/gracias/[type]` |
| `complaints-book-options` | `fetchComplaintOptions` | 3600 | `/libro-de-reclamaciones` |
| `blog-partner-logos` | `fetchPartnerLogos` | 3600 | `/blog`, `/blog/[slug]` |
| `profile-avatars` | `fetchAvatars` | 3600 | `/admin/perfil` only (private, dynamic) |
| `home-listings` | `fetchHomeData`, `fetchHomeCta` | 60 | `/`, `/subastas`, `/subastas-sobre-cerrado`, `/subastas-multiples`, `/subastas-del-dia`, `/vehiculos-seminuevos`, `/vehiculos-siniestrados` |
| `auctions:{slug}:list` | `fetchAuctionPage` (+ sitemap at 3600) | 60 | list page of the family, `/sitemap.xml` |
| `auctions:{slug}:filters` | `fetchFilterOptions` | 60 | list page of the family |
| `auction:{slug}:{uid}` | `fetchAuctionDetail`, `multiple-auction-room/server/room-reads.ts` | 60 | detail page; multiple room (private, dynamic) |
| `auctions:comments` | `fetchTestimonials` | 3600 | every auction detail page |
| `auctions:collection:{slug}` | `fetchAuctionCollection` | 60 | `/subastas-del-dia`, `/vehiculos-seminuevos`, `/vehiculos-siniestrados` |
| `auctions:company:{id}` | `fetchCompany` | 300 | `/api/auctions/company/[id]` (dynamic route handler) |

ISR vs dynamic is confirmed from `.next/prerender-manifest.json` (last build). ISR routes are `/`,
`/apoyo-social`, `/blog`, `/blog/*`, `/como-participar`, `/contacto`, `/contacto/gracias`,
`/libro-de-reclamaciones`, `/quienes-somos`, `/registrarse`, `/sitemap.xml` and
`/terminos-y-condiciones`, plus dynamic ISR detail routes. The list and collection pages read
`searchParams` and are dynamic.

**Warmability rule**: a page is warmable when it is public, has a fixed path (or a fixed path once the
entry's params are known, e.g. a detail uid), and is not behind `proxy.ts`. Families (`/blog/[slug]`,
`/registrarse/gracias/[type]`, `/quiero-vender/**`, "every auction detail") and private or dynamic
API consumers are `not_warmable`. Filtered list URLs (`/subastas?company=…`) use different fetch keys
and are covered by tag invalidation but cannot be warmed.

**Blog posts** are repository content (`getAllPostSlugs`, `dynamicParams = false`) and change only on
deploy. `/blog/{slug}` is therefore not accepted in `pages`. Partner logos on those pages are covered
by the `blog-partner-logos` tag.

---

## R9. End-to-end strategy without mock backends

**Decision**: An opt-in Playwright suite with its own config (`playwright.revalidation.config.ts`). The
`webServer` runs `npm run build && npm run start -- -p 3100` with `REVALIDATE_SECRET` (test value
injected from the environment) and `REVALIDATE_WARM_ORIGIN=http://127.0.0.1:3100`. It runs against the
real backend configured in `NEXT_PUBLIC_API_URL` (constitution IV: no mock backends). The default
`playwright.config.ts` uses `npm run dev`, where ISR does not cache, so it cannot prove this feature.

**Assertions use cache signals, not content changes** (the test cannot edit backend content):

1. Prime `/terminos-y-condiciones` and `/quienes-somos` until both answer `x-nextjs-cache: HIT`.
2. `POST /api/revalidate { targets: [{ content: "terms" }] }` → 200, entry `invalidated`.
3. `GET /terminos-y-condiciones` → `MISS` (blocking fresh render, proving `expire: 0`).
   `GET /quienes-somos` → still `HIT` (SC-003: unaffected page keeps its cache).
4. `POST … { targets: [{ content: "about" }], warm: true }` → entry `regenerated`, page
   `cacheStatus: "MISS"`. Then `GET /quienes-somos` → `HIT` (the warmed entry serves the visitor,
   SC-002). This step also guards R2's ordering.
5. Auth and validation rejections (401, 400, 405, 413) against the running server.

The suite skips with a clear message when the backend is unreachable, so it is never a false pass.
Unit tests cover every branch with test doubles (`vi.mock("next/cache")`, injected `fetch`).

---

## R10. Visitors with the page open (FR-018)

**Decision**: Add `shared/components/revalidate-on-visible.tsx` (`"use client"`, renders `null`,
calls `useRevalidateOnVisible()`). Mount it on each catalog-reading page that lacks a refresh today.

| Already covered | Gets the wrapper |
|---|---|
| `/` (`HomeVisibilityRevalidation`), `/subastas`, `/subastas-sobre-cerrado`, `/subastas-multiples` (`AuctionListPage` → `VisibilityRefresh`), the 3 detail pages (`AuctionDetailShell` → `VisibilityRefresh`) | `/quienes-somos`, `/terminos-y-condiciones`, `/como-participar`, `/apoyo-social`, `/contacto`, `/registrarse`, `/libro-de-reclamaciones`, `/blog`, `/blog/[slug]`, `/quiero-vender/paso/[step]`, `/contacto/gracias`, `/registrarse/gracias/[type]`, `/quiero-vender/gracias/[type]` |
| | Collections `/subastas-del-dia`, `/vehiculos-seminuevos`, `/vehiculos-siniestrados`: `CollectionListPage` mounts the existing `VisibilityRefresh` (also refetches the auctions queries, like the list page) |

It is mounted per page, not in `app/(public)/layout.tsx`, because pages that already refresh would
then refresh twice, and the standalone layout hosts `/en-vivo` and the multiple room, where a router
refresh is unwanted. `router.refresh()` re-renders Server Components without remounting client state,
so form input in progress survives (US4-AS2). The existing hook test already proves the threshold
behavior.

---

## R11. Periodic windows (FR-012)

**Decision**: Do not change any window in the core delivery. Recommend, as an owner-gated optional
task, raising the editorial windows (`about`, `terms`, `participate`, `social-support`, `contact`,
`register`, `want-to-sell`, `complaints-book`, `blog-partner-logos`, `profile-avatars`,
`register-occupations`, `auctions:comments`) from 3600 s to **21600 s (6 h)** once notifications have
run reliably in production for a few weeks.

**Rationale**: Today a missed notification costs at most 1 h of staleness. At 6 h, editorial reads drop
6× while a missed notification is still corrected within half a working day. 24 h (the spec ceiling)
is the next step only if the backend's notification success rate is shown to be high. Lengthening
before the backend integration is live would make the current situation worse (the spec's own
warning). Auction, listing and company windows stay at 60 s / 300 s (FR-012), and so does the sitemap
(3600 s, it lists auctions).

---

## R12. Logging and request ids

**Decision**: `requestId = crypto.randomUUID()` is returned in the body and in the `X-Request-Id`
header. One `console.info(JSON.stringify(...))` line per entry: `{ event: "revalidation.entry",
requestId, key, outcome, reason?, tags, pages?, durationMs }`. One summary line, `revalidation.request`,
records status and counts. Rejections log `revalidation.rejected` with `status` and `reason`, without
the body. The Authorization header and secret are never logged (a unit test asserts the secret string
is absent from every log call). A loopback inner call carries `X-Revalidate-Parent-Id` and logs with
the outer `requestId` as `parentRequestId`, so both lines correlate.

---

## Reference reuse (sandro-fend-nextjs `src/app/api/revalidate/route.ts`)

| Aspect | Reference | This feature | Kept / Changed | Reason |
|---|---|---|---|---|
| Method & path | `POST /api/revalidate` | same | Kept | Same backend mental model; Django side already knows the shape |
| Per-entry results | `results[]` with `revalidated` + `error` | `entries[]` with 5-value `outcome` + `reason` | Changed | FR-011 must separate invalidated from regenerated |
| Partial success | 207 when any path fails | 207 when some entries `failed` | Kept | Same semantics; `regeneration_failed` does not degrade status (FR-010) |
| Continue after failure | try/catch per path | per entry, plus per-page warm isolation | Kept | FR-009 |
| Secret location | JSON body `secret` | `Authorization: Bearer` header | Changed | FR-002; body is parsed only after auth (FR-004) |
| Secret comparison | `!==` | SHA-256 + `timingSafeEqual` | Changed | Timing-safe (FR-002) |
| Missing secret | 500 | 500, checked before anything else | Kept | Fail closed (FR-003) |
| Target model | any `paths[]`, auto-prefixed `/` | catalog identifiers → tags (primary) + allow-listed `pages` | Changed | Data shared across pages (`home-listings` on 7 pages) can only be invalidated by tag; arbitrary paths are a DoS lever |
| Invalidation call | `revalidatePath(path)` | `revalidateTag(tag, { expire: 0 })` + `revalidatePath(path)` | Changed | Next 16 two-arg API; immediate expiry needed for SC-001 (R1) |
| Validation | non-empty array only | Zod strict, 50 entries, 16 KB, normalized paths | Changed | FR-006 |
| Warming | none | optional, bounded, header-verified | Changed (new) | US3; needs the loopback ordering (R2) |
| Logging | emoji `console.log` per path | one JSON line per entry with `requestId` | Changed | FR-011 structured, correlatable |
| Error 500 on exceptions | catch-all 500 | catch-all 500 with `requestId`, no message leak | Kept (hardened) | Do not leak internals |
| Response `timestamp` | `Date.now()` number | ISO-8601 `timestamp` | Changed | Readable in Django logs |
