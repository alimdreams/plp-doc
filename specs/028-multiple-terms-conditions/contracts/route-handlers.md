# Contract: internal Route Handlers (028)

Browser-facing, same-origin only (the terms PDF aside, §3); conventions as
`specs/015-subastas/contracts/route-handlers.md` and
`specs/017-subastas-multiples/contracts/route-handlers.md` (JSON, session
from `core/auth/session.ts`, 401/403 upstream → `clearSession()` + guest
shape, token never in a response). No Server Action is added.

## 1. `GET /api/auctions/company/[id]`

`app/api/auctions/company/[id]/route.ts` (public; **not** `force-dynamic`).

| Case | Response |
| ---- | -------- |
| `id` not a positive integer | 404 `{"error":"not-found"}` (no upstream) |
| company found | 200 `CompanyTerms` JSON (data-model §1) — `Cache-Control: public, s-maxage=300, stale-while-revalidate=60` |
| upstream 404 | 404 `{"error":"not-found"}` |
| other failure / timeout | 502 `{"error":"upstream"}`, `Cache-Control: no-store` |

Terms are sanitised before they leave the server. Consumers:
`useCompanyTerms(id)` (header, participation flow).

## 2. `GET /api/auctions/multiple-rooms/[slug]/allowed`

`app/api/auctions/multiple-rooms/[slug]/allowed/route.ts`,
`dynamic = "force-dynamic"`, `Cache-Control: private, no-store`.

Why not under `multiple/[uid]/…`: that segment is already named `uid`
(viewer, visit); Next rejects different names for the same dynamic path, and
this value is a company slug.

| Case | Response |
| ---- | -------- |
| slug fails `/^[a-z0-9][a-z0-9-]{0,99}$/` | 404 `{"error":"not-found"}` (no upstream) |
| no session | 200 `{"status":"guest"}` |
| session, upstream ok | 200 `{"status":"ok","hasBalance":true\|false}` |
| upstream 401/403 | `clearSession()`, 200 `{"status":"guest"}` |
| other failure / timeout | 502 `{"error":"upstream"}` |

## 3. Terms PDF — no handler (decision)

There is no PDF route: the browser downloads `terms_pdf` directly, as
Angular does (research R1). Where the host refuses the origin (CORS) or the
download fails for any reason, the dialog treats it as a failed load.

## 4. Client query keys (TanStack Query)

| Key | Source | Options |
| --- | ------ | ------- |
| `["auctions", "company", id]` | §1 | `staleTime: 300_000`, `retry: false`; shared by header and participation flow |
| mutation `["auctions", "multiple-rooms", slug, "allowed"]` | §2 | `useMutation`, no retry, never cached |
| `SESSION_QUERY_KEY` (014) | `/api/auth/session` | `reset()` when §2 answers `guest` |

The PDF bytes are **not** in TanStack Query: `lib/terms-pdf-cache.ts`
(module cache, R8, direct `fetch`) holds `ArrayBuffer`s because pdf.js transfers them to its
worker and every consumer needs its own copy.
