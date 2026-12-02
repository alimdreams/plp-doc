# Contract: `AuctionPreferencesField` UI (046)

File: `features/auction-preferences/components/auction-preferences-field.tsx` (`"use client"`). Exported from `@features/auction-preferences`. Same component in the three places (FR-018).

## 1. Props

```ts
interface AuctionPreferencesFieldProps {
  id: string;                          // prefix for ids, e.g. "profile-required-auction-preferences"
  state: AuctionPreferencesState;      // loading | empty | error | success
  value: number[];
  onChange: (value: number[]) => void; // new array; checked ids in catalog order
  onBlur?: () => void;
  onRetry: () => void;
  error?: string;                      // min message or backend message
  disabled?: boolean;                  // while a save is pending
}
```

## 2. States

| `state.status` | Renders |
|---|---|
| `empty` | nothing (`null`) — FR-014 |
| `loading` | fieldset with legend + hint + skeleton rows; `aria-busy="true"`; an `sr-only` `role="status"` "Cargando preferencias…" |
| `error` | fieldset with legend; `role="alert"` block: "No pudimos cargar las preferencias." + button "Reintentar" (`type="button"`, calls `onRetry`) |
| `success` | fieldset with legend, hint, one checkbox per option (catalog order), error line when `error` |

Only ids present in `state.data` render as checked; stale ids in `value` are ignored (FR-011).

## 3. Markup and accessibility (FR-016)

- `<fieldset id={id} aria-describedby="{id}-hint {id}-error?" aria-invalid={!!error}>` with a visible `<legend>` "Preferencias de subasta".
- Hint `<p id="{id}-hint">` = `hintText(effectiveMinimum(size))`.
- Each option: `<label>` wrapping `CheckboxBox` (`name={id}`, `value={option.id}`, `id="{id}-{option.id}"`) and the option name; native checkbox, so Tab/Space work.
- Error `<p id="{id}-error" role="alert">` under the list.
- Grid: 1 column below 480 px, 2 columns from 480 px (same as `AssetCheckboxList`), labels wrap; no horizontal scroll at 375 px.
- Contrast: text tokens already used by the forms (`text-text-secondary`, error red) meet WCAG 2.1 AA; verified by axe (SC-006).

## 4. Copy (Spanish; proposed, owner may adjust)

| Key | Text |
|---|---|
| `title` | Preferencias de subasta |
| `hint(n)` | Elige al menos {n} tipos de subasta que te interesan. / (n = 1) Elige al menos 1 tipo de subasta que te interesa. |
| `minimum(n)` | Selecciona al menos {n} preferencias. / (n = 1) Selecciona al menos 1 preferencia. |
| `loadError` | No pudimos cargar las preferencias. |
| `retry` | Reintentar |
| `loading` (sr-only) | Cargando preferencias… |

## 5. Wiring per form

| Form | Where | Controller | Submit guard |
|---|---|---|---|
| Modal (`profile-required-modal.tsx`) | after the occupation fields (`:229-263`), before the server error (`:264`) | `Controller name="auctionPreferences"`, shown when `shows("auctionPreferences")` and `preferences.status !== "empty"` | `onFormSubmit` (`:152-160`): when the group is shown and the catalog is not `success`, prevent and `trigger()` |
| Profile preferences tab (`preferences-form.tsx`, own tab and own save since 2026-12-01; not on the personal tab) | own `STEP_TITLE_CLASS` `<h2>` "Preferencias de subasta" above the field; the field is `hideLegend` (the hint states the minimum) | `Controller`, default `profile.auctionPreferences`, re-set to the sanitized ids when the catalog loads unless touched | button "Guardar cambios" disabled while `!isValid`, pending, or catalog `loading`/`error` |
| Register (`register-form.tsx`) | after the company block (`:414`), before reCAPTCHA (`:416`) | `Controller`, default `[]` | `onSubmit`: when the catalog is `loading`/`error`, prevent and `trigger()`; `focusFirstInvalid` (`:144-149`) reaches the first checkbox |

Modal initial focus (`:114-118`, `:168`): first flagged field as today; when preferences are the only field, the first checkbox, else the "Reintentar" button.

## 6. Test ids

None needed: tests query by role (`group` named "Preferencias de subasta", `checkbox` by option name, `alert`, `button` "Reintentar").
