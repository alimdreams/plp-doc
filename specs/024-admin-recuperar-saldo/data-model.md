# Data model: Recuperar saldo

## Static lists (`constants.ts`)

- `BANKS: {id, name}[]` (ten, map §2); `BCP_BANK_ID = 1`.
- `ACCOUNT_TYPES: {id, name}[]` = `1 Ahorros`, `2 Cuenta Corriente`.
- `CURRENCIES` = `Dólares` (USD), `Soles` (S/.).
- Limits: `ACCOUNT_NUMBER_MIN/MAX = 6/20`, `CCI_LENGTH = 20`, `MIN_AMOUNT = 1`, `MAX_AMOUNT = 9_999_999_999`, `AMOUNT_MAX_DIGITS = 10`, `DUPLICATE_WINDOW_MS = 30_000`, `MESSAGE_MAX_LENGTH = 200`.

## RecoverFormInput (form and action input)

| Field | Type | Rule |
|---|---|---|
| `accountTypeId` | `number \| null` | 1 or 2, else required |
| `currency` | `"Dólares" \| "Soles"` | default `Dólares`; `Soles` only when `bankId === 1` |
| `bankId` | `number \| null` | one of the ten ids |
| `accountNumber` | string | spaces and hyphens removed, digits only, 6-20 |
| `cci` | string | spaces and hyphens removed, digits only, exactly 20 |
| `amount` | string | form: masked text `USD 1,234`; action: digits only, 1..9,999,999,999 |

Errors: empty -> `(*) Campo requerido.`; wrong shape -> `(*) Formato no válido.`

## RecoverPayload (wire)

`{ account_type: string, currency: string, bank: string, account_number: string, cci: string, amount: string }`

## RecoverResult (action output)

`{ ok: true }` | `{ ok: false, kind: "unauthenticated" | "invalid" | "unknown" }` | `{ ok: false, kind: "message", message: string }`. Never carries request fields.

## Transitions of the form

`idle` -> (valid submit) `confirming` -> (Aceptar) `sending` -> `success` (dialog, then reset to `idle`) | `failed` (toast, back to `idle` with the data kept) | `expired` (navigate away). Cancel returns to `idle`.

## Mock state

`Map<token, { accepted: number[] }>` on `globalThis`; remaining = `floor(available) - sum(accepted)`. Only amounts are stored.
