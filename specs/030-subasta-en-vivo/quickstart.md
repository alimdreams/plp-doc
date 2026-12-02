# Quickstart: Subasta en vivo

Contracts: [pages](./contracts/pages.md), [route handlers](./contracts/route-handlers.md),
[api](./contracts/api.md), [realtime](./contracts/realtime.md),
[capture gate](./contracts/contract-capture.md). Data: [data-model](./data-model.md).
Decisions: [research](./research.md). Evidence: [capture](./capture/README.md).

## 0. Gate LQ13 — before any realtime task

Run `contracts/contract-capture.md` with the owner's **single logged-in
session** (local app `http://localhost:3000` against QA) and a QA online
auction followed from before its start to its close. **Bids and the comment
are placed by the owner by hand** (C8, C9, C11 own place, C13); nothing
automated ever sends `bid.create` or `POST /comment/`. Pass = R15-result in
research.md, contracts/data-model updated, sanitized frames under
`features/live-auction/__tests__/fixtures/live-frames.ts`, the C12 fallback
and C13 comment decisions recorded, owner sign-off. Until then only the
non-realtime slices (tasks.md: S01–S05, S09–S11) and the parser tests with
code-derived frames (S06 T062–T063) may be implemented.

## 1. Tests (no network beyond 127.0.0.1)

```bash
npx vitest run --project unit features/live-auction 'app/api/auctions/online/[uid]/live-channel' 'app/api/auctions/online/[uid]/allowed' 'app/api/auctions/online/[uid]/comment' 'app/(standalone)/en-vivo' features/auctions shared features/multiple-auction-room
npx vitest run --project tz-lima --project tz-tokyo --project tz-new-york   # pre-start countdown (Lima time)
npx vitest run --coverage                                                     # live-auction module ≥ 80 %
npx tsc --noEmit
npm run lint -- --max-warnings=0
```

Expected: Route Handler and client-helper tests run against `startLocalApi`;
socket tests use the wrapper's `WebSocketImpl` seam; reducer tests replay the
gate's frames (one test per data-model §6 row); the 029 suites stay green
after the result-view extraction; nothing mocks `fetch` or
`core/http-client`.

## 2. E2E — opt-in live spec on QA

`e2e/en-vivo-live.spec.ts`, skipped unless opted in (pattern of
`e2e/sala-subasta-multiple-live.spec.ts`). It reuses the developer's
logged-in session and a QA online auction; never production, never CI.
**It never bids**: a `framesent` guard fails the test if any `bid.create`
leaves the page.

### 2.1 Session export

As 029 quickstart §2.1 (cookies `plp_session`, `plp_signed_in`; file outside
the repo or under the git-ignored `e2e/.auth/`, `chmod 600`). For the terms
scenario the spec removes `pasalaposta-storage.online.{companySlug}` with
`addInitScript`; no terms record needs exporting.

### 2.2 Run

```bash
# local app wired to QA (NEXT_PUBLIC_API_URL / NEXT_PUBLIC_SOCKET_URL → QA)
E2E_LIVE_AUCTION=1 E2E_LIVE_UID=<qa-online-auction-uid> \
E2E_LIVE_STORAGE_STATE="$HOME/.config/plp-fend/room-state.json" \
  npx playwright test e2e/en-vivo-live.spec.ts --headed
```

Guards: skip unless the env vars are set; abort if a socket host is not
`qa-api.pasalaposta.com`; fail on any `bid.create`; skip (not fail) when the
auction is not in the state a scenario needs.

| # | Scenario | Live e2e | Expected |
| --- | --- | --- | --- |
| E1 | guest (empty `storageState`) opens `/en-vivo/{uid}` | yes | `/auth/login?returnUrl=/en-vivo/{uid}`; no `/live-channel` or `/allowed` request |
| E2 | malformed uid / `/en-vivo` | yes | not-found page |
| E3 | admitted | yes | mask "Procesando datos..." → room after the first frame (pre-start countdown or "Comenzó la subasta") |
| E4 | frames | observed only; full matrix unit | visible change per US1 5–8 |
| E5 | 375 / 768 / 1024 / 1440 | yes | mobile column below 992, desktop card from 992; users panel opens/closes |
| E6 | press rules without bidding | yes | pre-start or offline press sends nothing; with the `online` terms record removed and no pre-offer, a press opens "Términos y condiciones" and its "X" sends nothing |
| E7 | close | observed only (when the auction ends during the run) | mask after stop; result modal; "X" → `/` |
| E8 | keyboard only | yes | users panel, close, bid button focusable (no bid) |
| E9 | connection lost (`context.setOffline(true)` then back) | yes | "Reconectando…" then the room again; feed kept |
| — | sanctioned / no balance / `bid.error` / silent server / 1st–2nd–other result copy / 60 s re-check | unit | proven by Route Handler, hook and reducer suites |

## 3. Manual parity (SC-006) and QA smoke — owner

- Side by side with the Angular QA room at 1440/1024/768/375: desktop card,
  mobile column, users panel, terms dialog, alerts, balance dialog, result
  modal (≤ 4 px).
- With the owner's session on the local app wired to QA: enter from the
  online detail's "Ingresar a subasta en vivo" (≤ 60 s before start); watch
  the countdown end (start sound, "Comenzó la subasta"); **the owner bids by
  hand** once (terms dialog on the first press of the day unless a pre-offer
  exists; lock and release); watch "a la 1... / a las 2... / a las 3...";
  watch the close and the result modal; on 1st place, send a comment and
  check it in the QA backoffice.
- Device clock in Lima, Tokyo and New York zones: the pre-start countdown
  matches the true Lima time within 1 s (SC-005).
