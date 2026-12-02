# Contract: pre-offer live channel (015)

Source: map §6.1 (legacy `pages/online/single`, `reconnecting-websocket.ts`).
Unverified beyond these shapes (R4).

## 1. Endpoint and credential

- Live: `{NEXT_PUBLIC_SOCKET_URL}/preoffer/{auction.id}/?token={token}`
  — **numeric** `id`, not the uid; the channel handler derives it
  server-side from `fetchAuctionDetail(uid)` (no `?id` param). Token from
  upstream `GET /products/{uid}/token/` fetched by `GET
  /api/auctions/online/[uid]/channel` (route-handlers.md §4), called from
  the browser via `queryClient.fetchQuery(["auctions", "online", uid,
  "channel"], staleTime 0, retry false)`. Re-requested before every
  (re)connect.
- Opened only for authenticated, non-sanctioned viewers, before and after
  the countdown flip (legacy keeps the socket open; counters keep
  updating, only sending is disabled once started). Never for guests
  (FR-018) or sanctioned users (FR-019; their card shows no countdown and
  never flips, as production).

## 2. Messages server → client

Envelope: `{"type": string, "message": unknown}` (JSON text frame).

| `type` | `message` | Reducer effect |
|---|---|---|
| `preoffer.amount` | number | `nextAmount = message` |
| `preoffer.total` | number | `totalOffers = message` |
| `preoffer.participants` | number | `participants = message` |
| `preoffer.current` | `{amount: number, user: string}` | `current = {alias: user, amount}` |
| `preoffer.created` | any | `placed = true`, `request = "idle"`, refresh balance |
| `preoffer.error` | `{error: string, message: string}` | `request = "idle"`, `lastError = {code: error === "insufficient_balance" ? "insufficient_balance" : "other", message}`, refresh balance |
| anything else / invalid JSON / wrong payload type | — | ignored (state unchanged) |

Numbers may arrive as numeric strings → coerced; non-finite → ignored.

## 3. Messages client → server

| When | Frame |
|---|---|
| Eligible user presses "Haz tu pre-oferta" with terms accepted, channel `open`, `request = "idle"`, not started | `{"type":"preoffer.create"}` (no amount) |

## 4. Mock channel script (`mock-preoffer-channel.ts`)

Same `PreofferChannel` interface: `connect()`, `send(frame)`,
`onMessage(cb)`, `onStatus(cb)`, `dispose()`. Timers run in the browser.

| Scenario | Script |
|---|---|
| `default` | on open (+100 ms): `participants 3`, `total 5`, `current {amount: base+500, user: "postor-7"}`, `amount base+600`. At +3 s: another bidder → `current {base+600, "postor-9"}`, `total 6`, `amount base+700`. On `preoffer.create`: +300 ms `created`, `current {nextAmount, "postor"}`, `total +1`, `participants +1` (first time), `amount +100`. |
| `insufficient-balance` | as default, but `preoffer.create` → `error {error: "insufficient_balance", message: "Saldo insuficiente"}` |
| `error-other` (fixture uid `…-0000000000e1`) | `preoffer.create` → `error {error: "invalid", message: "La subasta no acepta pre-ofertas."}` |
| `drop` | as default; at +4 s the channel closes abnormally; the next 2 connects fail; the 3rd succeeds and replays the open messages |

## 5. Connection lifecycle (`core/realtime/reconnecting-socket.ts`)

```ts
interface ReconnectingSocketOptions {
  getUrl: () => Promise<string | null>;      // null → stay idle (e.g. 403)
  maxAttempts?: number;                       // default 6
  baseDelayMs?: number;                       // default 1000
  maxDelayMs?: number;                        // default 8000
  jitterMs?: number;                          // default 500
  WebSocketImpl?: typeof WebSocket;           // injected in tests
}
```
Events: `status` (data-model §9), `message` (raw string). Reconnect on
any close not initiated by `dispose()`; attempt counter resets on
`open`; `offline` pauses, `online` reconnects now; `retry()` from
`failed`. The wrapper never calls `location.reload()`.

## 6. Unmount / navigation

`dispose()` on unmount of `OnlineCard` (and on route change). A pending
`sending` request is dropped silently.
