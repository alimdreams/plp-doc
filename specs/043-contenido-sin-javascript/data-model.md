# Data Model: Public Content in the Initial HTML (No JavaScript)

**Date**: 2026-11-25

This feature adds no persisted data, no API field and no cookie. It changes which values the want-to-sell forms render on the server and on the first client render, and when the saved draft is applied.

## Values used (unchanged)

| Source | Field | Used for |
|---|---|---|
| `WantToSellDraft` (`features/want-to-sell/types.ts`) | `personType`, `assets`, `contact` | The draft applied after hydration |
| `EMPTY_DRAFT` (`features/want-to-sell/stores/use-want-to-sell-draft.ts`) | `assets`, `contact` | The neutral defaults of every first render |
| `wts_person` cookie (`PERSON_TYPE_COOKIE`) | `"1"` or `"2"` | The person type the server renders for step 3 (`parsePersonTypeHint`) |
| `wts_progress` cookie (`PROGRESS_COOKIE`) | `0`, `1` or `2` | The step guard in `proxy.ts` (unchanged) |

## Render states of a want-to-sell step form

| State | `useDraftHydrated()` | Draft | Rendered |
|---|---|---|---|
| Server HTML | `false` | not visible | The form with empty values, or the individual form for step 3 without a hint |
| First client render (hydration pass) | `false` (server snapshot) | not visible | Identical to the server HTML |
| After hydration, draft with a person type | `true` | `personType` set | The form for the draft's type; saved values applied by `reset` |
| After hydration, no person type, no submit in this mount | `true` | `personType` null | Nothing; the visitor is replaced to step 1 |
| After a successful submit | `true` | reset (`personType` null) | The form the visitor opened with (kept in component state) |

## Person type of the contact form

Resolved on each render of `ContactStep`:

1. `openedWith`: the draft's person type, latched once after hydration (so a submit's draft reset does not change the form).
2. `personTypeHint`: the cookie hint, from the server.
3. `"1"`: the default.

`ContactForm` is keyed by this type, so a change remounts it with the matching schema and fields.

## Rules

- The first render never reads the store's values into the form; `EMPTY_DRAFT` is the only source of defaults before hydration.
- The draft is applied once per hydration (`hydrated` flips to `true`), by `reset`, with the draft's `contact` (plus `recaptcha: ""`) or `assets`.
- Typing is saved only when the visitor leaves the step ("Anterior") or submits ("Siguiente", "Enviar datos"), as before.
