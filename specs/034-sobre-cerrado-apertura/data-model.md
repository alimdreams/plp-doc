# Data Model: Sealed-envelope opening page

All types live in `features/sealed-envelope/types.ts` unless noted.

## 1. Opening token

`string` from `?token=`. Valid when non-empty after reading the first value. Sent URL-encoded as one path
segment. Server re-checks: non-empty, ≤ 512 chars (research R4).

## 2. `OpenFormValues` (form + Server Action input)

| Field | Type | Rule (schema `openFormSchema`) |
| --- | --- | --- |
| `email` | string | required; `EMAIL_PATTERN`; sent as typed |
| `pin` | string | required; any characters; sent as typed |
| `recaptcha` | string | required (token); `""` when unsolved/expired/reset |

Defaults: all `""`.

## 3. Upstream payload / answer (`POST /sealed/{token}/open/`)

Body: `{ email, pin, recaptcha }`.

Answer (inferred from Angular templates, SQ2): `{ name, currency, base_price, media: { images: [{ image }] },
envelopes: [{ user_full_name, user_code, user_alias, currency, amount, created_at }] }`.

## 4. `OpenedLot` (mapped, `mapOpenedLot(body: unknown): OpenedLot | null`)

| Field | Type | From | Fallback |
| --- | --- | --- | --- |
| `name` | string | `name` | `""` |
| `currency` | string | `currency` | `""` |
| `basePrice` | number \| null | `base_price` (number or numeric string) | `null` |
| `images` | string[] | `media.images[].image` (non-empty strings only) | `[]` |
| `offers` | `ReceivedOffer[]` | `envelopes[]` (objects only) | `[]` |

`null` only when the body is not an object (→ `unknown` failure).

## 5. `ReceivedOffer`

| Field | Type | From | Fallback |
| --- | --- | --- | --- |
| `fullName` | string | `user_full_name` | `""` |
| `code` | string | `user_code` (string or number → string) | `""` |
| `alias` | string | `user_alias` | `""` |
| `currency` | string | `currency` | `""` |
| `amount` | number \| null | `amount` (number or numeric string) | `null` |
| `createdAt` | string \| null | `created_at` | `null` |

Display: `"{code} | {alias}"`, `formatMoney(currency, amount)`, `Fecha: formatOfferDate(createdAt)`,
`formatOfferTime(createdAt)` (research R8).

## 6. `OpenResult` (Server Action output)

```ts
type OpenResult =
  | { ok: true; lot: OpenedLot }
  | { ok: false; kind: "validation"; message: string }
  | { ok: false; kind: "unknown" };
```

## 7. View state (`useOpenEnvelopes`)

```ts
type OpenView = { step: "form" } | { step: "sending" } | { step: "result"; lot: OpenedLot };
```

Transitions: `form` →submit(valid)→ `sending` →ok (+1000 ms)→ `result`; `sending` →failure→ `form`
(toast, values kept, reCAPTCHA reset); `result` →back→ `form` (new `formKey`, empty values, new
reCAPTCHA). A submit while `sending` is ignored. Reload → `form` (nothing stored).
