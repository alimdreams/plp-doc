# Data Model: On-Demand Content Revalidation

No persistent storage. These are the in-memory types of `features/revalidation/types.ts`, plus the
validation rules (FR-005, FR-006) and the outcome state machine (FR-011).

## 1. RevalidationConfig

Read once per request from `process.env` (`config.ts`, `server-only`).

| Field | Source | Rule |
|---|---|---|
| `secret` | `REVALIDATE_SECRET` | Required, length ≥ 32. Missing or short → `misconfigured` (HTTP 500) |
| `warmOrigin` | `REVALIDATE_WARM_ORIGIN` | Optional. Default `http://127.0.0.1:${PORT ?? 3000}`. Must be `http:`/`https:`, pathname `/`, no search, hash or credentials. Invalid → `misconfigured` |

## 2. ContentTarget (request item, discriminated on `content`)

| `content` | Required params | Param rules |
|---|---|---|
| `about`, `terms`, `participate`, `social-support`, `contact`, `register`, `register-occupations`, `want-to-sell`, `complaints-book`, `blog-partner-logos`, `home-listings`, `auction-testimonials` | none | No extra fields allowed |
| `auction-list`, `auction-filters` | `family` | `"online" \| "sealed" \| "multiple"` (`AuctionSlug`) |
| `auction-detail` | `family`, `uid` | `uid`: lowercase UUID `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$` |
| `auction-collection` | `collection` | `"seminuevos" \| "siniestrados" \| "today"` (`CollectionSlug`) |
| `auction-company` | `companyId` | integer, 1 ≤ n ≤ `Number.MAX_SAFE_INTEGER` |

**Canonical key** (dedupe, logs, response): `content` plus params in fixed order, joined by `:`. For
example `terms`, `auction-detail:online:3f0c…`, `auction-company:42`.

## 3. PageTarget (request item)

A string that, after normalization (strip one trailing slash, except for `/`), equals a catalog
**fixed path** or matches a **detail pattern** (`/subastas/{uid}`, `/subastas-sobre-cerrado/{uid}`,
`/subastas-multiples/{uid}`).

Rejected before normalization: not starting with `/`; containing `//`, `..`, `%`, `?`, `#`, `\`,
whitespace or uppercase; length > 200; prefixes `/admin`, `/api`, `/auth`. Canonical key:
`page:<normalized path>`.

## 4. RevalidationNotification (validated body)

```ts
{ targets: ContentTarget[]; pages: string[]; warm: boolean }
```

| Rule | Error |
|---|---|
| Unknown top-level or item field | 400 `invalid_request` with `issues[].path` |
| `targets` and `pages` both missing or empty | 400 |
| Item fails §2/§3 | 400, issue names the index (e.g. `targets.2.uid`) |
| More than 50 unique items (after dedupe by canonical key) | 400 |
| Body > 16 384 bytes | 413 `payload_too_large` |
| Not `application/json` or not parseable | 400 |

Duplicates (same canonical key) are merged silently and reported once.

## 5. CatalogEntry (static, `catalog.ts`)

```ts
{
  content: ContentId;
  description: string;                 // for contracts/catalog.md and logs
  tags: (params) => string[];          // built from feature-exported constants/helpers
  fixedPages: (params) => string[];    // warmable paths
  families: (params) => string[];      // human-readable non-warmable page families
}
```

Invariant (unit-tested): every tag string returned equals the one the owning feature's `client.ts`
passes to `fetch`, because both come from the same exported constant.

## 6. ResolvedEntry (service input)

`{ key, kind: "content" | "page", tags: string[], paths: string[] (to revalidatePath), fixedPages: string[], families: string[] }`

A `page` entry has `tags: []`, `paths: [path]`, `fixedPages: [path]`, `families: []`.

## 7. PageWarmResult

| Field | Type |
|---|---|
| `path` | string |
| `outcome` | `"regenerated" \| "regeneration_failed"` |
| `cacheStatus` | `"MISS" \| "REVALIDATED" \| "HIT" \| "STALE" \| "DYNAMIC" \| null` |
| `httpStatus` | number \| null |
| `reason` | `served_from_cache \| served_stale \| http_<n> \| timeout \| deadline_exceeded \| network_error` (failures only) |
| `durationMs` | number |

A path shared by several entries is warmed **once** per notification, and its result is attached to
each entry that lists it.

## 8. EntryOutcome (response item / log line)

```ts
{
  key: string;
  outcome: "invalidated" | "regenerated" | "regeneration_failed" | "not_warmable" | "failed";
  reason?: string;
  tags: string[];
  pages?: PageWarmResult[];        // present when warm was requested and the entry has fixed pages
  notWarmable?: string[];          // families (always listed when warm was requested)
  warmSkipped?: "loopback_failed"; // R2 fallback
  durationMs: number;
}
```

### Outcome state machine (per entry)

```text
             invalidate() throws ──────────────────────────────► failed (reason)
                    │ ok
                    ▼
        warm == false ──────────────────────────────────────────► invalidated
                    │ warm == true
                    ▼
        loopback failed ────────────────────────────────────────► invalidated (warmSkipped)
                    │
                    ▼
        fixedPages empty ───────────────────────────────────────► not_warmable
                    │
                    ▼
        all fixed pages regenerated ────────────────────────────► regenerated
        any fixed page failed ──────────────────────────────────► regeneration_failed (first reason)
```

## 9. RevalidationResult (response body)

| Field | Rule |
|---|---|
| `requestId` | UUID v4 (also sent as the `X-Request-Id` header) |
| `timestamp` | ISO-8601 |
| `status` | `"success"` when no entry `failed`; `"partial"` when some (not all) `failed`; `"failure"` when all `failed` |
| `warm` | boolean echo |
| `entries` | `EntryOutcome[]` in request order (targets first, then pages) |

HTTP mapping: `success` → 200, `partial` → 207, `failure` → 500 (`error: "invalidation_failed"`,
retryable). Pre-processing errors use the error shapes in
[contracts/revalidate-api.md](./contracts/revalidate-api.md).

## 10. Ports (service dependencies)

```ts
interface Invalidator { invalidate(entry: ResolvedEntry): void }                 // Next adapter: revalidateTag(t,{expire:0}) + revalidatePath(p)
interface SelfInvalidator { run(body, auth, parentId): Promise<EntryOutcome[]> } // loopback POST warm:false
interface PageFetcher { (url: string, init: RequestInit): Promise<Response> }    // global fetch
interface Clock { now(): number }
interface Logger { info(line: object): void }
```

The `Invalidator` port is the isolated extension point for a future multi-instance or CDN setup
(spec Assumptions).
