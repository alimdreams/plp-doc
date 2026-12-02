# T050 Evidence: Manual Quickstart Run

**Date**: 2026-11-24
**Setup**: fresh `pnpm build`, then `pnpm exec next start -p 3101` with `PORT=3101`,
`REVALIDATE_WARM_ORIGIN=http://127.0.0.1:3101` and a throwaway 64-hex `REVALIDATE_SECRET`, against the
configured real backend. Port 3101 because 3100 was held by an unrelated process.

## §3 Manual flow

| Step | Response | `x-nextjs-cache` after |
|---|---|---|
| Prime `/terminos-y-condiciones`, `/quienes-somos` | — | both `HIT` |
| `{"targets":[{"content":"terms"}]}` | 200, `terms` → `invalidated` | terms `MISS`, about `HIT` (SC-003) |
| `{"targets":[{"content":"about"}],"warm":true}` | 200, `about` → `regenerated`, page `/quienes-somos` `cacheStatus: MISS` | about `HIT` (SC-002) |
| `{"targets":[{"content":"auction-testimonials"}],"warm":true}` | 200, `not_warmable` | — |

## §4 Rejections

| Request | Status |
|---|---|
| No `Authorization` | 401 |
| `Bearer wrong` | 401 |
| Unknown identifier `nope` | 400, `targets.0.content` |
| `/admin/perfil` | 400, "Admin paths are never revalidated" |
| `/en-vivo/{uid}` | 400, "Live room paths are excluded from revalidation" |
| `/sala-subasta-multiple/abc` | 400, same message |
| `profile-avatars` (removed identifier) | 400, `targets.0.content` |
| Unknown field `extra` | 400, `targets.0.extra` "Unknown field" |
| 17 KB body | 413 |
| `GET /api/revalidate` | 405, `allow: POST` |

After the rejections `/quienes-somos` still answered `HIT`.

## Sample log lines

```json
{"event":"revalidation.entry","requestId":"860c31a3-cee8-4d1c-8a37-586496b4487f","key":"terms","outcome":"invalidated","tags":["terms-content"],"durationMs":1}
{"event":"revalidation.request","requestId":"860c31a3-cee8-4d1c-8a37-586496b4487f","status":200,"result":"success","warm":false,"entries":1,"durationMs":1}
{"event":"revalidation.entry","requestId":"d264d7a5-01cd-44b3-a79c-a08076729016","parentRequestId":"4f5b1588-a820-4ee5-8cad-8aae37a01f3d","key":"about","outcome":"invalidated","tags":["about-content"],"durationMs":0}
```

The third line is the loopback invalidation of a `warm: true` request: it carries the outer request id as
`parentRequestId`. The secret does not appear anywhere in the server log (checked).
