# Contract: Server Action (`features/billing-history/actions.ts`)

| Action | Input | Success | Failures |
|---|---|---|---|
| `loadMoreInvoices({ page, search })` | `page` integer >= 2 (<= 999999), `search` string (trimmed, cut to 100) | `{ ok: true, invoices, hasNext }` (validated rows of that page) | `unauthenticated` (no session or 401/403; the session is cleared), `unknown` (invalid input, error, 404, network) |

Re-validates its input, reads the token from the httpOnly cookie, never from the client. Client: `unauthenticated` -> session-expired redirect; `unknown` -> `toast.error("Error al procesar datos")` and the link stays; success -> rows appended, link hidden when `hasNext` is false; a press while loading is ignored.
