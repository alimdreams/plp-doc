# Contract: upstream API (server side only)

Base: `NEXT_PUBLIC_API_URL`. All calls go through `core/http-client`; private ones carry `Authorization: Bearer <token>` and `cache: "no-store"`.

| Call | Auth | Cache | Success | Failure mapping |
|---|---|---|---|---|
| `GET /profile/` | Bearer | no-store | object (data-model §1) -> `Profile` | 401/403 -> `unauthorized`; other/parse -> `error` |
| `GET /occupations/` | none | ISR 1 h, tag `register-occupations` | `[{id,name}]` (via `@features/register`) | error/empty -> `error` state of the page |
| `GET /avatars/` | none | ISR 1 h, tag `profile-avatars` | `[{id,name,image}]` -> `Avatar[]` (invalid items dropped) | error -> `SectionState.error`; empty -> `empty` |
| `POST /profile/info/` | Bearer | - | 2xx; body may carry `first_name`, `last_name`, `avatar` | 400 -> first field message; 401/403 -> unauthenticated; other -> unknown |
| `POST /profile/user/` | Bearer | - | 2xx | same |

> **Changed 2026-11-25** (owner): `GET /avatars/` is read on every dialog open with `cache: "no-store"` (no ISR, no tag); it is not part of the page load. Original row kept above. See Change log of `spec.md`.

Mock (`PROFILE_API_MODE` not `live`): the same paths, catalogs included, answered in memory by `features/profile/mocks/mock-backend.ts` (see data-model §7). Live requires `AUTH_API_MODE=live` too.
