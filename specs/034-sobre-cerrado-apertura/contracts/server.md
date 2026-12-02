# Contract: `openSealedEnvelopes` ↔ `POST /sealed/{token}/open/`

File: `features/sealed-envelope/actions.ts` (`"use server"`).

```ts
export async function openSealedEnvelopes(token: string, input: OpenFormValues): Promise<OpenResult>;
```

## 1. Validation (before any request)

| Input | Result | Request sent |
| --- | --- | --- |
| token empty, not a string, > 512 chars | `{ ok: false, kind: "unknown" }` | no |
| `openFormSchema.safeParse(input)` fails | `{ ok: false, kind: "unknown" }` | no |

## 2. Request

`httpClient.post(`/sealed/${encodeURIComponent(token)}/open/`, { email, pin, recaptcha }, { cache: "no-store" })`

- Values exactly as typed; no extra keys; no `Authorization` header; exactly one request per call.
- Never logs `pin`, `email`, `recaptcha` or the token.

## 3. Answer mapping

| Upstream | Result |
| --- | --- |
| 2xx, object body | `{ ok: true, lot: mapOpenedLot(body) }` |
| 2xx, non-object body | `{ ok: false, kind: "unknown" }` |
| 400 `{ field: ["msg", …] }` | `{ ok: false, kind: "validation", message: "msg" }` |
| 400 `{ detail: "msg" }` | `{ ok: false, kind: "validation", message: "msg" }` (whole text, DV1) |
| 400 unreadable / empty | `{ ok: false, kind: "unknown" }` |
| 401, 403, 404, 5xx, network, parse error | `{ ok: false, kind: "unknown" }` |

Client mapping: `validation` → `toast.error(message)`; `unknown` → `toast.error("Error al procesar datos")`.

## 4. Tests (against `startLocalApi`, no `fetch` mock)

Records method, path (encoded token), body equality, and no `authorization` header; one case per row of §1
and §3.
