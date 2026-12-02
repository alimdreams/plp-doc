# Contract: upstream endpoints (029)

Base `NEXT_PUBLIC_API_URL` (prod `https://api.pasalaposta.com/api`, QA
`https://qa-api.pasalaposta.com/api`). Called **only** from the server
(Route Handlers). **Status: verified on QA, 2026-11-02 (bid/close frames
code-derived, open)** — through the local Route Handlers only; raw
upstream bodies were not captured (session token is server-side), so field
names stay code-derived (map §2.2–§2.3). Evidence:
[../capture/](../capture/README.md), research R15-result.
Production is GET-only in every automated or parity step; no automated test
calls production (SC-009).

| # | Method + path | Auth | Fields read | Status |
| --- | --- | --- | --- | --- |
| E1 | `GET /multiple/{slug}/allowed/` | Bearer | `has_balance` (missing → false) | 028; handler output `{"status":"ok","hasBalance":true}` on QA (C1); no-balance **open** |
| E2 | `GET /multiple/{slug}/room/` | Bearer | array of lots: `id, uid, name, lot_number, auction_state, date_hour, end_hour, base_price, warranty_price, fee.name, auction_media.main_image, company.logo, streaming_url` | mapper output verified on QA (3 live lots, C2); raw body **open**; `end_hour` of one lot disagrees with `bid.time` (R15-result Q-time, **open**) |
| E3 | `GET /multiple/{uid}/token/` | Bearer | `token` | verified via the `channel` handler (C3): fresh token per call, 56 chars, not a JWT; raw body **open** |
| E4 | `GET /multiple/{uid}/` | public | `name, lot_number, details, auction_media.{data_sheet, video_url, images[].image}` | 017 detail, verified; not re-captured (C4) |
| E5 | `GET /multiple/{slug}/online/` | Bearer | `[{user, online, bids}]` (`online` ignored) | **open** (C4) |
| WS | `{NEXT_PUBLIC_SOCKET_URL}/multiple/{slug}/?token={token}` | token in query | [realtime.md](./realtime.md) | verified on QA (C5, C6); bad token → close 1006, no reason |

Unused and not ported: `/multiple/{slug}/company/`,
`/multiple/{slug}/can-participate/`, the comments endpoint (map §2.2).

## Error handling per endpoint

| # | 401/403 | Other failure |
| --- | --- | --- |
| E1 | session cleared, `guest` | 502 → silent redirect |
| E2 | session cleared → login | empty screen (MR17, reproduced) |
| E3 | session cleared → login | attempt failure (bounded retries) |
| E4 | n/a (public) | alert "Error al procesar los datos" |
| E5 | session cleared → login | shown as empty, polling continues |

The legacy 403 behaviour (logout + `storage.clear()` + go home, MR18) is
**not** reproduced (Q17, fixed): acceptance records survive.
