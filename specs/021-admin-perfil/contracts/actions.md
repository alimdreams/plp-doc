# Contract: Server Actions (`features/profile/actions.ts`)

All three: re-validate input with the shared Zod schema, read the session cookie (none -> `unauthenticated`), never accept a token from the client.

| Action | Input | Success | Failures |
|---|---|---|---|
| `updateProfile(values)` | `PersonalFormValues` | `{ ok: true, firstName, lastName }` (from the response, else the submitted values) | `validation{message}` (400), `unauthenticated` (401/403, session cleared), `unknown` |
| `changePassword(values)` | `AccountFormValues` | `{ ok: true }` | same |
| `selectAvatar(avatarId)` | positive integer, must exist in the cached avatar list | `{ ok: true, avatarUrl }` (response `avatar`, else the catalog image; session cookie rewritten) | `unknown` for an id not in the list; same others |

Client behaviour: `unauthenticated` -> `router.push(loginHref(pathname+search))` (session already cleared, so the proxy lets it through); `validation` -> `toast.error(message)`; `unknown` -> `toast.error("Error al procesar datos")`; success -> `toast.success("Datos actualizados")`.
