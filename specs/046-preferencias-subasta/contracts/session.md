# Contract: Session flag and completion view (046)

Extends 032 `contracts/session.md`. All functions in `core/auth/profile-completion.ts` stay pure (no `server-only`).

## 1. Login → `readLoginCompletion(body)` (`profile-completion.ts:32-47`)

```ts
missing = {
  cellPhone: flags.cell_phone === true,
  birthDate: flags.birth_date === true,
  occupation: flags.occupation === true,
  auctionPreferences: flags.auction_preferences === true, // new
}
```

- Returns `undefined` when no flag is `true` (now over four flags), so a user missing only preferences **does** get a completion.
- The login's `auction_preferences` ids are ignored (research R1).

## 2. Cookie → `decodeCompletion(value)` (`profile-completion.ts:50-68`)

| `missing.auctionPreferences` in the cookie | Result |
|---|---|
| absent | decoded as `false` (old cookie, FR-006) |
| `true` / `false` | as is |
| anything else | `undefined` (whole completion dropped; session kept, `session-cookie.ts:38`) |

The three existing keys stay strictly required booleans. If all four flags are `false` → `undefined`.

## 3. View → `toCompletionView(stored)` (`:71-81`) and `parseCompletionView(value)` (`:84-98`)

- `fields` lists the flagged fields in `COMPLETION_FIELDS` order; it may include `"auctionPreferences"`.
- `cellPhone`, `birthDate`, `occupation` unchanged. No preferences value in the view.
- `parseCompletionView` accepts `"auctionPreferences"` (via `isCompletionField`), still rejects duplicates and unknown names.
- `GET /api/auth/session` (`core/auth/session-view.ts`) and `useSession` (`core/auth/use-session.ts:38`) need no change beyond the types.

## 4. After a save → `completeFields(stored, saved, cleared = [])` (`:104-118`)

```ts
function completeFields(
  stored: ProfileCompletion,
  saved: Partial<Record<CompletionValueField, string>>,
  cleared?: CompletionField[],            // new: flag-only fields to clear, e.g. ["auctionPreferences"]
): ProfileCompletion | undefined
```

- Value fields behave as today. Each field in `cleared` gets `missing[field] = false`.
- Returns `undefined` when no flag remains.
- `saveProfileRequired` passes `["auctionPreferences"]` only when it sent `auction_preferences` (non-empty catalog).

## 5. Invariants

- The session token never reaches the browser; the view carries flags and the three text values only.
- A user whose session says "not missing" never sees the group in the modal (FR-009, SC-003).
- The profile page never edits the completion (spec Assumptions).
