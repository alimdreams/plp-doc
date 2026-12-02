# Contract: upstream API (server side only)

Base `NEXT_PUBLIC_API_URL` through `core/http-client`; the private call sends `Authorization: Bearer <token>` with `cache: "no-store"`. In mock mode the same shape comes from `features/favorites/mocks`.

| Call | Request | Success | Failure mapping |
|---|---|---|---|
| Favorites | `GET /favorites/?page=N` | `{count, next, previous, results}` (data-model §1) | 401/403 → `unauthenticated`; non-array `results`, other status, network, unreadable body → `error` |

Observed 2026-09-26 without a token (GET): `403 {"detail":"Las credenciales de autenticación no se proveyeron."}`, `allow: GET, POST, HEAD, OPTIONS`. The authenticated payload, the real page size, and the exact location of a `type` discriminator (row-level or nested in `auction`) are unobserved (modelled from the legacy templates and the curated-collection endpoints' convention; lenient parsing, data-model §3). A maintainer checks one real response before enabling `FAVORITES_API_MODE=live`.

Favorite toggle: `POST /favorites/ {auction: id}` / `DELETE /favorites/{id}/`, unchanged, already documented in `specs/_source-maps/auctions.md` and implemented by `features/auctions/actions.ts` under the existing `AUCTIONS_API_MODE` switch — this feature calls it through the reused `FavoriteButton`, it does not gate it under `FAVORITES_API_MODE` (research R8).

Mode: `FAVORITES_API_MODE=live` (list read only) honoured only with `AUTH_API_MODE=live`; otherwise the mock answers.
