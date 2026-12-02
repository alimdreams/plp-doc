# Contract: Server Action (`features/account-statement/actions.ts`)

| Action | Input | Success | Failures |
|---|---|---|---|
| `loadMoreOperations({ page, search })` | `page` integer >= 2 (<= 999999), `search` string (trimmed, cut to 100) | `{ ok: true, operations, hasNext }` (sanitised rows of that page) | `unauthenticated` (no session or 401/403; the session is cleared), `unknown` (invalid input, error, 404, network) |

Re-validates its input (a Server Action is a public POST endpoint), reads the token from the httpOnly cookie, never from the client.

Client behaviour: `unauthenticated` → `router.push(loginHref(pathname+search))`; `unknown` → `toast.error("Error al procesar datos")` and the "Ver más" link stays; success → rows appended, `nextPage += 1`, link hidden when `hasNext` is false. A press while loading is ignored.
