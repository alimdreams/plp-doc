# Contract: `POST /api/revalidate`

Machine-to-machine endpoint. The only intended caller is the backend.

## Request

```http
POST /api/revalidate HTTP/1.1
Host: <site>
Authorization: Bearer <REVALIDATE_SECRET>
Content-Type: application/json
```

```json
{
  "targets": [
    { "content": "terms" },
    { "content": "auction-detail", "family": "online", "uid": "3f0c2a8e-5b1d-4c6f-9a7e-2d4b8c1e0f9a" },
    { "content": "auction-list", "family": "online" }
  ],
  "pages": ["/quienes-somos"],
  "warm": false
}
```

| Field | Type | Required | Rules |
|---|---|---|---|
| `targets` | array of ContentTarget | one of `targets`/`pages` non-empty | identifiers and params: [catalog.md](./catalog.md) |
| `pages` | array of string | " | allow-list: [catalog.md § Allowed pages](./catalog.md#allowed-pages) |
| `warm` | boolean | no (default `false`) | rebuild affected fixed pages before answering |

Limits: ≤ 50 unique items in total, body ≤ 16 KB, no unknown fields anywhere. Duplicates are merged.

## Processing order

1. Method is not `POST` → **405**
2. Secret missing, < 32 chars, or invalid warm origin → **500** `misconfigured`
3. Missing or wrong Bearer → **401**
4. `Content-Length` > 16 384 or streamed body > 16 384 bytes → **413**
5. Not `application/json`, not JSON, or schema violation → **400**
6. Invalidate every entry (each one isolated). If `warm`, first a loopback self-call with
   `warm: false`, then bounded warming: concurrency 3, 10 s per page, 25 s total.

Nothing is invalidated on steps 1–5.

## Responses

All bodies are JSON. Every response carries `X-Request-Id` and `Cache-Control: no-store`.

### 200: all entries succeeded (`warm: false`)

```json
{
  "requestId": "6b1e9f0c-2c4a-4d0e-9a1b-7f3e5d2c8a41",
  "timestamp": "2026-11-24T15:04:05.123Z",
  "status": "success",
  "warm": false,
  "entries": [
    { "key": "terms", "outcome": "invalidated", "tags": ["terms-content"], "durationMs": 1 },
    { "key": "auction-detail:online:3f0c2a8e-5b1d-4c6f-9a7e-2d4b8c1e0f9a", "outcome": "invalidated",
      "tags": ["auction:online:3f0c2a8e-5b1d-4c6f-9a7e-2d4b8c1e0f9a"], "durationMs": 0 },
    { "key": "auction-list:online", "outcome": "invalidated", "tags": ["auctions:online:list"], "durationMs": 0 },
    { "key": "page:/quienes-somos", "outcome": "invalidated", "tags": [], "durationMs": 0 }
  ]
}
```

### 200: with warming (`warm: true`)

`regeneration_failed` and `not_warmable` do **not** degrade the status. The invalidation stood (FR-010).

```json
{
  "requestId": "…", "timestamp": "…", "status": "success", "warm": true,
  "entries": [
    { "key": "about", "outcome": "regenerated", "tags": ["about-content"],
      "pages": [{ "path": "/quienes-somos", "outcome": "regenerated", "cacheStatus": "MISS",
                  "httpStatus": 200, "durationMs": 812 }],
      "notWarmable": [], "durationMs": 815 },
    { "key": "home-listings", "outcome": "regeneration_failed", "reason": "timeout", "tags": ["home-listings"],
      "pages": [
        { "path": "/", "outcome": "regenerated", "cacheStatus": "MISS", "httpStatus": 200, "durationMs": 1430 },
        { "path": "/subastas", "outcome": "regenerated", "cacheStatus": "DYNAMIC", "httpStatus": 200, "durationMs": 990 },
        { "path": "/subastas-del-dia", "outcome": "regeneration_failed", "reason": "timeout",
          "cacheStatus": null, "httpStatus": null, "durationMs": 10000 }
      ], "notWarmable": [], "durationMs": 10012 },
    { "key": "auction-testimonials", "outcome": "not_warmable", "tags": ["auctions:comments"],
      "notWarmable": ["every auction detail page"], "durationMs": 0 }
  ]
}
```

`cacheStatus` meaning: `MISS`/`REVALIDATED` = rendered now and stored. `DYNAMIC` = page has no ISR
entry; its data was refetched and stored. `HIT`/`STALE` = could not prove a fresh render (reported as
`regeneration_failed`). Note: `regenerated` means a fresh render was stored. If the backend was
failing at that moment, the stored render is the page's error state (research R3).

When the loopback invalidation fails, entries are still invalidated in-process and reported as
`{ "outcome": "invalidated", "warmSkipped": "loopback_failed" }`.

### 207: partial (some entries `failed`)

```json
{ "requestId": "…", "timestamp": "…", "status": "partial", "warm": false,
  "entries": [
    { "key": "terms", "outcome": "invalidated", "tags": ["terms-content"], "durationMs": 0 },
    { "key": "about", "outcome": "failed", "reason": "invalidate_error", "tags": ["about-content"], "durationMs": 0 }
  ] }
```

### 400: invalid input

```json
{ "requestId": "…", "timestamp": "…", "error": "invalid_request",
  "issues": [{ "path": "targets.1.uid", "message": "Expected a lowercase UUID" }] }
```

### 401: unauthorized

```json
{ "requestId": "…", "timestamp": "…", "error": "unauthorized" }
```

Sent with `WWW-Authenticate: Bearer`. The body never mentions the catalog.

### 405: method not allowed

```json
{ "requestId": "…", "timestamp": "…", "error": "method_not_allowed" }
```

Sent with `Allow: POST`.

### 413: payload too large

```json
{ "requestId": "…", "timestamp": "…", "error": "payload_too_large", "limitBytes": 16384 }
```

### 500: misconfigured, all entries failed, or unexpected

```json
{ "requestId": "…", "timestamp": "…", "error": "misconfigured" }
```

`error` ∈ `misconfigured` (secret or warm origin; not retryable until fixed), `invalidation_failed`
(every entry `failed`, body also has `entries`; retryable), `internal_error` (unexpected; retryable).

## Status summary

| Status | When | Backend should retry? |
|---|---|---|
| 200 | No entry `failed` | No |
| 207 | Some entries `failed` | Yes, only the failed entries |
| 400 | Invalid input | No (fix the caller) |
| 401 | Bad or missing secret | No (fix the secret) |
| 405 | Wrong method | No |
| 413 | Body too large | No (split the notification) |
| 500 | Misconfigured / all failed / unexpected | Yes (with backoff, bounded) |
| network error / timeout | — | Yes (with backoff, bounded) |

## Idempotency

Every operation is idempotent. Repeating a notification expires the same tags again and, with
`warm: true`, renders the pages again. A retry after a timeout is always safe.

## Log lines (server stdout, one JSON object per line)

```json
{"event":"revalidation.entry","requestId":"…","key":"terms","outcome":"invalidated","tags":["terms-content"],"durationMs":0}
{"event":"revalidation.request","requestId":"…","status":200,"result":"success","warm":false,"entries":1,"durationMs":3}
{"event":"revalidation.rejected","requestId":"…","status":401,"reason":"unauthorized"}
```

The secret and the Authorization header are never logged.

## curl examples

```bash
SITE=https://www.pasalaposta.com   # or http://127.0.0.1:3000 inside the container

# Invalidate terms (no warming)
curl -sS -X POST "$SITE/api/revalidate" \
  -H "Authorization: Bearer $REVALIDATE_SECRET" -H "Content-Type: application/json" \
  --data '{"targets":[{"content":"terms"}]}'

# Invalidate one online auction + its list, and warm
curl -sS -X POST "$SITE/api/revalidate" \
  -H "Authorization: Bearer $REVALIDATE_SECRET" -H "Content-Type: application/json" \
  --max-time 35 \
  --data '{"targets":[{"content":"auction-detail","family":"online","uid":"3f0c2a8e-5b1d-4c6f-9a7e-2d4b8c1e0f9a"},{"content":"auction-list","family":"online"}],"warm":true}'

# Expect 401
curl -sS -o /dev/null -w '%{http_code}\n' -X POST "$SITE/api/revalidate" \
  -H "Authorization: Bearer wrong" -H "Content-Type: application/json" --data '{"targets":[{"content":"terms"}]}'
```
