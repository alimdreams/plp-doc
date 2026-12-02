# Data Model: Auction Preferences (046)

Types are TypeScript; wire shapes follow [`docs/frontend-auction-preferences.md`](../../docs/frontend-auction-preferences.md). Decisions in [research.md](./research.md).

## §1 AuctionPreference (catalog option) — `features/auction-preferences/types.ts`

```ts
interface AuctionPreference {
  id: number;   // positive integer
  name: string; // trimmed, non-blank
}
```

- Wire: `GET /auction-preferences/` → `[{ "id": 3, "name": "Autos" }, …]`, alphabetical, unpaginated, public.
- Mapping (lenient, `lib/catalog-mapper.ts`): items that are not objects, have a non-positive/non-integer `id` or a blank `name` are dropped; duplicates by `id` keep the first. Order kept as received (FR-001).
- Structurally identical to `Option` (`shared/types/option.ts`); declared as its own name for readability and re-exported as a type alias of `Option`.

## §2 AuctionPreferencesState — `features/auction-preferences/types.ts`

```ts
type AuctionPreferencesState = SectionState<AuctionPreference[]>; // core/section-state.ts
// { status: "loading" } | { status: "empty" } | { status: "error"; error: string } | { status: "success"; data: AuctionPreference[] }
```

| From | To | When |
|---|---|---|
| (query enabled) | `loading` | first fetch or retry in flight |
| `loading` | `success` | 200 with ≥ 1 valid option |
| `loading` | `empty` | 200 with 0 valid options |
| `loading` | `error` | non-200, network error, malformed body |
| `error` | `loading` | "Reintentar" |

`success.data` is never empty.

## §3 Effective minimum and selection — `features/auction-preferences/lib/rules.ts`

| Name | Definition |
|---|---|
| `MIN_PREFERENCES` | `3` (`constants.ts`) |
| `effectiveMinimum(size)` | `Math.min(3, size)`; `0` → group not shown and not required |
| `sanitizeSelection(ids, catalog)` | ids in the catalog, no duplicates, catalog order |
| `preferencesIssue(ids, catalog)` | `null` if catalog empty or `sanitizeSelection(ids, catalog).length >= effectiveMinimum`; else `minimumMessage(min)` |
| `minimumMessage(n)` | `n === 1` → "Selecciona al menos 1 preferencia."; else "Selecciona al menos {n} preferencias." |
| `hintText(n)` | `n === 1` → "Elige al menos 1 tipo de subasta que te interesa."; else "Elige al menos {n} tipos de subasta que te interesan." |

Validation rules (FR-003, FR-004, FR-005, FR-011): stale ids (not in the catalog) never count, never render, never leave the browser or the server; no maximum.

## §4 User preferences

- Wire, read: `GET /profile/` → `auction_preferences: number[]` (may be missing on older backends).
- Wire, login: `POST /auth/` → `auction_preferences: number[]` (not stored, research R1).
- Wire, write: `POST /profile/info/` and `POST /users/` → `auction_preferences: number[]` (JSON). The save **replaces** the whole set.
- `readPreferenceIds(raw: unknown): number[]` (`lib/catalog-mapper.ts`): array → positive integers (numbers or numeric strings), deduped, original order; anything else → `[]`.
- `Profile` (`features/profile/types.ts:13-33`) gains `auctionPreferences: number[]`.

## §5 Missing fields in the session — `core/auth/types.ts`

```ts
type CompletionField = "cellPhone" | "birthDate" | "occupation" | "auctionPreferences";
type CompletionValueField = Exclude<CompletionField, "auctionPreferences">;

interface ProfileCompletion {           // stored in the httpOnly cookie
  missing: Record<CompletionField, boolean>;
  cellPhone: string | null;
  birthDate: string | null;
  occupation: string | null;            // no value for auctionPreferences (flag only)
}

interface ProfileCompletionView {       // GET /api/auth/session; unchanged shape
  fields: CompletionField[];            // may now include "auctionPreferences"
  cellPhone: string;
  birthDate: string;
  occupation: string;
}
```

`COMPLETION_FIELDS = ["cellPhone", "birthDate", "occupation", "auctionPreferences"]` (display order; preferences last).

| Input | `missing.auctionPreferences` |
|---|---|
| Login `missing_fields.auction_preferences === true` | `true` |
| Login flag `false`, absent, or not a boolean | `false` |
| Cookie without the key (written before 046) | `false` |
| Cookie with a non-boolean key | whole completion dropped (strict, as today) |

State transitions of the flag: `true` (login) → `false` after a successful modal save that sent preferences (`completeFields(…, ["auctionPreferences"])`). An empty catalog never clears it. The profile page never touches it (spec Assumptions). Logout/expiry removes the cookie.

## §6 Form values

| Form | New field | Default | Validated when |
|---|---|---|---|
| `ProfileRequiredFormValues` (`features/profile-required/types.ts:7-13`) | `auctionPreferences: number[]` | `[]` | flagged **and** catalog `success` |
| `PersonalFormInput/Values` (`features/profile/schemas.ts:7-18`) | `auctionPreferences: number[]` | `profile.auctionPreferences`, then sanitized when the catalog loads | catalog `success` |
| `RegisterFormInput/Values` (`features/register/schemas.ts:24-43`) | `auctionPreferences: number[]` | `[]` | catalog `success` |

Schema options gain the catalog: `createProfileRequiredSchema({ …, preferences: AuctionPreference[] })`, `createPersonalSchema({ …, preferences })`, `createRegisterSchema(otherIds, documentTypes, preferences)`. An empty array (catalog empty or not loaded) skips the rule; submission while not loaded is blocked by the form's submit guard (FR-013).

## §7 Submit inputs and payloads

| Place | Server Action input | Upstream body |
|---|---|---|
| Modal | `ProfileRequiredSubmitInput` + `auctionPreferences?: number[]` (only when flagged) | `ProfileInfoPayload` + `auction_preferences?: number[]` |
| Profile | `PersonalFormInput` + `auctionPreferences: number[]` | `PersonalPayload` + `auction_preferences: number[]` |
| Register | `RegisterFormValues` + `auctionPreferences: number[]` | `RegisterPayload` + `auction_preferences: number[]` |

All ids pass `sanitizeSelection` against the catalog the action just read.

## §8 Action results

```ts
// features/profile-required/types.ts
type ProfileRequiredResult =
  | { ok: true; profileCompletion: ProfileCompletionView | null }
  | { ok: false; kind: "unauthenticated" }
  | { ok: false; kind: "failed"; message: string; field?: "auctionPreferences" };

// features/profile/types.ts
type ProfileActionFailure =
  | { ok: false; kind: "validation"; message: string; field?: "auctionPreferences" }
  | { ok: false; kind: "unauthenticated" }
  | { ok: false; kind: "unknown" };

// features/register/types.ts
type RegisterSubmitResult =
  | { ok: true; personType: PersonType }
  | { ok: false; kind: "validation"; message: string; field?: "auctionPreferences" }
  | { ok: false; kind: "unknown" };
```

`field` is set only when the backend 400 carries `auction_preferences` (research R10); all existing results keep their meaning.
