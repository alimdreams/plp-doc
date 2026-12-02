# Contract: upstream API (server side only)

Base `NEXT_PUBLIC_API_URL` through `core/http-client`; the private call sends `Authorization: Bearer <token>` with `cache: "no-store"`. In mock mode the same shape comes from `features/my-auctions/mocks`.

| Call | Request | Success | Failure mapping |
|---|---|---|---|
| My auctions | `GET /my-auctions/` (no query params) | plain array (data-model §1) | 401/403 → `unauthenticated`; non-array body, other status, network, unreadable body → `error` |

Observed 2026-09-26 without a token (GET): `403 {"detail":"Las credenciales de autenticación no se proveyeron."}`, `allow: GET, HEAD, OPTIONS`. The authenticated payload is unobserved (modelled from the legacy templates; lenient parsing, data-model §4). A maintainer checks one real response — in particular whether `is_winner`/`last_offer` distinguish a finished auction from an in-progress one — before `MY_AUCTIONS_API_MODE=live`.

Favorite toggle: `POST /favorites/ {auction: id}` / `DELETE /favorites/{id}/`, unchanged contract already documented in `specs/_source-maps/auctions.md` and implemented by `features/auctions/actions.ts` — this feature calls the existing actions through the reused `FavoriteButton`, it does not define its own.

Mode: `MY_AUCTIONS_API_MODE=live` honoured only with `AUTH_API_MODE=live`; otherwise the mock answers (research.md R6: 6 fixed rows covering every kind, both outcomes, an empty gallery and a defensive-mapper case).
