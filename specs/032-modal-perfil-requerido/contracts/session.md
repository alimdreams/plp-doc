# Contract: session cookie and session view

Owner module: `core/auth`. Data shapes: [data-model §2–§3](../data-model.md). Decisions: research R1–R3.

## 1. Login → stored completion (`core/auth/api.ts` `toSession`)

Input: the `POST /auth/` 2xx body (014 `contracts/auth-api.md`), which also carries (never observed, PQ2,
map §2) `missing_fields`, `cell_phone`, `birth_date`, `occupation`.

`readLoginCompletion(body: Record<string, unknown>): ProfileCompletion | undefined`
(`core/auth/profile-completion.ts`, pure, no `server-only`):

| Login body | Result |
| --- | --- |
| `missing_fields` absent, `null`, array or not an object | `undefined` |
| `{ cell_phone: true }` | `{ missing: { cellPhone: true, birthDate: false, occupation: false }, cellPhone, birthDate, occupation }` |
| `{ cell_phone: "true", birth_date: 1, occupation: false }` | `undefined` (strict `=== true`, E3) |
| `{ document_number: true }` only | `undefined` (DV1) |
| `cell_phone: 987654321` (number) | `cellPhone: "987654321"` |
| `occupation: 3` / `"Docente"` / `""` / `null` | `"3"` / `"Docente"` / `null` / `null` |
| `birth_date: "1990-05-10"` / `""` / `123` | `"1990-05-10"` / `null` / `null` |

`toSession` returns `{ token, user, profileCompletion }` when the result is defined, otherwise
`{ token, user }` (no key). Everything else in `toSession` is unchanged.

## 2. Cookie decode (`core/auth/session-cookie.ts` `decodeSession`)

`decodeCompletion(value: unknown): ProfileCompletion | undefined` (same module as §1):

- `undefined` when `value` is not a plain object, when `missing` is not an object with three booleans,
  when any value is neither a string nor `null`, or when no flag is `true`.
- `decodeSession` keeps its current rules for `token` and `user`; it adds `profileCompletion` only when
  `decodeCompletion(parsed.profileCompletion)` is defined. A malformed `profileCompletion` never makes
  `decodeSession` return `null`.
- `encodeSession` is unchanged (it serialises whatever `StoredSession` holds).

## 3. Session view (`core/auth/session-view.ts` `getSessionView`)

Authenticated answer: `{ status: "authenticated", user, balance, profileCompletion }` with
`profileCompletion = toCompletionView(session.profileCompletion)`:

| Stored | View |
| --- | --- |
| `undefined` | `null` |
| `missing = { cellPhone: true, birthDate: false, occupation: true }`, `cellPhone: null`, `occupation: "Docente"` | `{ fields: ["cellPhone", "occupation"], cellPhone: "", birthDate: "", occupation: "Docente" }` |

The guest answer is unchanged (`{ status: "guest" }`). `GET /api/auth/session` stays
`private, no-store`, `dynamic = "force-dynamic"`; the token never appears.

## 4. Client parsing (`core/auth/use-session.ts`)

- `fetchSessionView` keeps `isSessionView` for `status`/`user`/`balance`; for an authenticated body it
  returns `{ ...body, profileCompletion: parseCompletionView(body.profileCompletion) }`.
- `parseCompletionView(value: unknown): ProfileCompletionView | null` — `null` unless `fields` is a
  non-empty array of known `CompletionField`s without duplicates and `cellPhone`, `birthDate`,
  `occupation` are strings. The result keeps `COMPLETION_FIELDS` order.
- `useSessionActions()` gains `setProfileCompletion(view: ProfileCompletionView | null)`: patches the
  cached authenticated view (`queryClient.setQueryData(SESSION_QUERY_KEY, …)`), leaves a guest view
  untouched — same shape as `setAvatar`.

## 5. After a successful save (`completeFields`)

`completeFields(stored: ProfileCompletion, saved: { cellPhone?: string; birthDate?: string; occupation?:
string }): ProfileCompletion | undefined` — for each key present in `saved`: `missing[key] = false` and the
stored value replaced; returns `undefined` when no flag remains `true`. The Server Action then calls
`saveSession({ ...session, profileCompletion })` (key omitted when `undefined`).

## 6. Preservation rule

Every `saveSession` call that rewrites an existing session MUST spread it (`{ ...session, … }`) so the
completion survives. Today only `selectAvatar` (`features/profile/actions.ts:124`) rebuilds the object; it
changes to `{ ...session, user: { ...session.user, avatarUrl } }`.
