# Contract: BFF route and upstream calls (046)

## 1. `GET /api/auction-preferences` (site Route Handler)

File: `app/api/auction-preferences/route.ts`. Pattern: `app/api/occupations/route.ts`.

- `export const dynamic = "force-dynamic"`.
- No session needed; no cookie read (FR-001).
- Headers on every answer: `Cache-Control: private, no-store`.

| Upstream result (`fetchAuctionPreferences`) | Status | Body |
|---|---|---|
| `success` | 200 | `{ "preferences": [{ "id": 3, "name": "Autos" }, …] }` |
| `empty` | 200 | `{ "preferences": [] }` |
| `error` | 502 | `{ "error": "upstream" }` |

Only `GET` is exported. The body never carries backend fields beyond `id` and `name`.

## 2. `fetchAuctionPreferences()` — `features/auction-preferences/client.ts` (server-only)

Exported through `@features/auction-preferences/server`.

```ts
function fetchAuctionPreferences(): Promise<SectionState<AuctionPreference[]>>
```

- `httpClient.get<unknown>("/auction-preferences/", { next: { revalidate: 3600, tags: ["auction-preferences"] } })`.
- Never throws (Principle IV).
- `!result.ok` → `{ status: "error", error }`; body not an array → `error`; mapped list empty → `{ status: "empty" }`; else `success`.

## 3. Upstream calls changed by this feature

| Call | Who | Change |
|---|---|---|
| `GET /auction-preferences/` | `fetchAuctionPreferences` | new |
| `POST /auth/` | `core/auth/api.ts:34-43` → `readLoginCompletion` | reads `missing_fields.auction_preferences` (see [session.md](./session.md)) |
| `GET /profile/` | `fetchProfile` → `mapProfile` | maps `auction_preferences` |
| `POST /profile/info/` | `saveProfileRequired`, `updateProfile` (`postProfileInfo`, `features/profile/client.ts:48`) | body may carry `auction_preferences: number[]` (JSON) |
| `POST /users/` | `submitRegistration` (`features/register/actions.ts:59-63`) | body carries `auction_preferences: number[]` |
| `POST /profile/user/` | — | unchanged; does not handle preferences |

Upstream errors relevant to this feature:

| Case | Status | Body | Site handling |
|---|---|---|---|
| Unknown id / wrong type | 400 | `{"auction_preferences": ["…"]}` | message under the group (`preferencesErrorOf`) |
| No token on `/profile/*` | 401 | `{"detail": "…"}` | existing `handleUnauthorized` |

## 4. Client hook — `useAuctionPreferences`

```ts
function useAuctionPreferences(options: { enabled: boolean; endpoint?: string }):
  { state: AuctionPreferencesState; retry: () => void }
```

- `queryKey: ["auction-preferences"]`, `fetch(endpoint, { cache: "no-store", credentials: "same-origin", signal })`.
- `retry: false`, `staleTime: 5 * 60 * 1000`, `refetchOnWindowFocus: false`.
- Non-OK status or a body without an array `preferences` of valid options → `error`. `[]` → `empty`.
- Disabled → `loading` (callers only read the state when enabled).
