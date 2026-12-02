# Contract: Route Handler and Server Action

Decisions: research R8–R10. Shapes: [data-model §4, §6–§8](../data-model.md).

## 1. `GET /api/occupations` (`app/api/occupations/route.ts`)

- `export const dynamic = "force-dynamic"` (same as `app/api/auth/session/route.ts`).
- Calls `fetchOccupations()` from `@features/register` (server read, Data Cache 1 h). No session, no
  query params.

| `fetchOccupations()` | Status | Body | Headers |
| --- | --- | --- | --- |
| `{ status: "success", data }` | 200 | `{ "occupations": [{ "id": 3, "name": "Otro" }, …] }` (backend order) | `Cache-Control: private, no-store` |
| `{ status: "empty" }` or `{ status: "error" }` | 502 | `{ "error": "upstream" }` | same |

## 2. `useOccupations({ enabled, endpoint = "/api/occupations" })` (`features/profile-required/hooks/use-occupations.ts`)

- TanStack Query, key `["profile-required", "occupations"]`, `enabled`, `retry: false`,
  `staleTime: Infinity`, `refetchOnWindowFocus: false`.
- `fetch(endpoint, { cache: "no-store", credentials: "same-origin" })`; non-OK status, network error or a
  body whose `occupations` is not an array of `{ id: positive integer, name: non-blank string }` → error.
- Returns `{ state: OccupationsState; retry: () => void }` — `state` is `loading` while pending,
  `error` on failure, `success` with the list; `retry` = `refetch()`.

## 3. `saveProfileRequired(input)` (`features/profile-required/actions.ts`, `"use server"`)

Input: `ProfileRequiredSubmitInput` (data-model §6). Output: `ProfileRequiredResult` (§8).

| # | Condition | Upstream call | Result | Session effect |
| --- | --- | --- | --- | --- |
| 1 | no session cookie | none | `{ ok: false, kind: "unauthenticated" }` | none |
| 2 | session without `profileCompletion` | none | `{ ok: true, profileCompletion: null }` | none |
| 3 | input has a key outside `cellPhone`/`birthDate`/`occupation`/`occupationOther`, a key whose field is not flagged (`occupationOther` counts as `occupation`), or lacks a flagged field's key | none | `failed` + "No se pudieron actualizar los datos." | none |
| 4 | `occupation` flagged and `fetchOccupations()` not `success` | none | `failed` + generic | none |
| 5 | `createProfileRequiredSchema(...)` rejects | none | `failed` + generic | none |
| 6 | valid | `POST /profile/info/` (Bearer from cookie) with data-model §7 body | — | — |
| 6a | upstream 401 or 403 | | `{ ok: false, kind: "unauthenticated" }` | `handleUnauthorized()` clears the session |
| 6b | upstream other non-2xx or status 0 (no answer) | | `failed` + body `detail` if a non-blank string, else generic | none |
| 6c | upstream 2xx | | `{ ok: true, profileCompletion: toCompletionView(next) }` | `saveSession({ ...session, profileCompletion: next })` with `next = completeFields(...)`; key omitted when `undefined` |

The action never throws to the client; it never trusts client-sent flags or catalog data.

## 4. Exposing `postProfileInfo`

`features/profile/server.ts` (server-only entry point) adds `export { postProfileInfo } from "./client";`.
`features/profile-required/actions.ts` imports it from `@features/profile/server` (never from
`@features/profile/client`).
