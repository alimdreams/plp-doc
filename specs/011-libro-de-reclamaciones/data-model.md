# Data Model: "Libro de reclamaciones" page

## ComplaintOption (`Option`, `@shared/types/option`)

Result of `fetchComplaintOptions()`, wrapped in `SectionState<Option[]>`
(`@core/section-state`).

| Field | Type | Raw source (`GET /complaint-book/option/`) |
|---|---|---|
| `id` | `number` | `id` (finite positive integer) |
| `name` | `string` | `name` (trimmed, non-empty) |

**Mapping and state**:
- `error`: HTTP failure (message propagated) or a body that is not an array.
- `empty`: an array with no valid item (`[]`, or only items without a
  numeric `id` / string `name`).
- `success`: the valid items, in the backend's order (today
  `[{ id: 1, name: "Reclamo" }, { id: 2, name: "Queja" }]`).
- `loading` is never produced (server fetch); if it ever reaches the section
  it is rendered like `empty`.

Cache: `revalidate: 3600`, tag `complaints-book-options`.

## DocumentTypeOption (`@shared/lib/document-types`, promoted from `features/contact`)

`DOCUMENT_TYPE_OPTIONS: Option[]`, in this order:

| `id` | `name` |
|---|---|
| 1 | DNI |
| 3 | Pasaporte |
| 4 | Carnet de extranjería |
| 5 | Otros |

## ComplaintsBookFormValues (RHF + Zod, `features/complaints-book/schemas.ts`)

Client form state; never persisted (no draft, no storage).

| Field | Type (input → parsed) | Rule | Messages |
|---|---|---|---|
| `code` | `string` | required (trim); max 150 | `(*) Campo requerido.` |
| `complaintOption` | `number \| null` → `number` | positive integer | `(*) Campo requerido.` |
| `name` | `string` | required (trim); max 150 | `(*) Campo requerido.` |
| `lastName` | `string` | required (trim); max 150 | `(*) Campo requerido.` |
| `documentType` | `number \| null` → `number` | one of `1, 3, 4, 5` | `(*) Campo requerido.` |
| `documentNumber` | `string` | required (trim); `/^-?[\d.]+(?:e-?\d+)?$/`; max 20 | `(*) Campo requerido` / `(*) Solo números` |
| `phone` | `string` | required (trim); `/^\d+$/`; max 20 | `(*) Campo requerido.` / `(*) Solo números` |
| `email` | `string` | required (trim); Angular `EMAIL_PATTERN`; max 150; typed as-is | `(*) Campo requerido` / `(*) No es un correo válido` |
| `businessNumber` | `string` | optional (trim; `""` allowed); if non-empty `/^\d+$/`; max 11 | `(*) Solo números` |
| `businessName` | `string` | optional (trim); max 150 | — |
| `department` | `string` | required (trim); max 150 | `(*) Campo requerido.` |
| `province` | `string` | required (trim); max 150 | `(*) Campo requerido.` |
| `district` | `string` | required (trim); max 150 | `(*) Campo requerido.` |
| `detail` | `string` | required (trim); max 2000 | `(*) Campo requerido.` |
| `recaptcha` | `string` | non-empty; emptied on expiry and after a failed submit | `(*) Campo requerido.` |

**Defaults** (`COMPLAINTS_BOOK_FORM_DEFAULTS`): empty strings,
`complaintOption: null`, `documentType: null`.

**Constants** (`features/complaints-book/constants.ts`):
`TEXT_MAX_LENGTH = 150`, `DOCUMENT_NUMBER_MAX_LENGTH = 20`,
`PHONE_MAX_LENGTH = 20`, `BUSINESS_NUMBER_MAX_LENGTH = 11`,
`DETAIL_MAX_LENGTH = 2000`, `DETAIL_ROWS = 5`.

`ComplaintSubmitInput` = `ComplaintsBookFormValues` (what the client passes
to the Server Action; re-validated there).

## ComplaintPayload (`POST /complaint-book/`, `lib/submit-payload.ts`)

Built by `buildComplaintPayload(values)` from schema-parsed (trimmed) values.

| Key | Type | From |
|---|---|---|
| `code` | `string` | `code` |
| `complaint_book_option` | `number` | `complaintOption` |
| `name` | `string` | `name` |
| `last_name` | `string` | `lastName` |
| `document_type` | `string` | `String(documentType)` |
| `document_number` | `string` | `documentNumber` |
| `phone` | `string` | `phone` (digits) |
| `email` | `string` | `email` (as typed, trimmed) |
| `business_number` | `string` | `businessNumber` (digits or `""`) |
| `business_name` | `string` | `businessName` (or `""`) |
| `department` | `string` | `department` |
| `province` | `string` | `province` |
| `district` | `string` | `district` |
| `detail` | `string` | `detail` |
| `recaptcha` | `string` | `recaptcha` |

Exactly these 15 keys, nothing else.

## MockResponse (`lib/mock-backend.ts`)

`{ status: number; body?: unknown }` — also the normalized shape of the live
response inside `actions.ts`.

| Payload `email` | Response |
|---|---|
| `rechazo@pasalaposta.test` | `{ status: 400, body: { email: ["Introduzca una dirección de correo electrónico válida."] } }` |
| `error@pasalaposta.test` | `{ status: 500 }` |
| anything else | `{ status: 201, body: {} }` |

## ComplaintSubmitResult (`types.ts`)

```ts
type ComplaintSubmitResult =
  | { ok: true }
  | { ok: false; kind: "validation"; message: string }
  | { ok: false; kind: "unknown" };
```

| Response | Result |
|---|---|
| 2xx | `{ ok: true }` |
| 400 with a readable first field message | `{ ok: false, kind: "validation", message }` |
| anything else (unreadable 400, 401, 403, 5xx, network, invalid input) | `{ ok: false, kind: "unknown" }` → "Error al procesar datos" |

## Fixed copy (`constants.ts`)

| Constant | Value |
|---|---|
| `COMPLAINTS_BOOK_TITLE` | `Libro de reclamaciones Virtual` |
| `COMPLAINTS_BOOK_INTRO` | 2 paragraphs (contracts pages §2) |
| `COMPLAINTS_BOOK_NOTE` | 2 lines starting with `* ` (contracts pages §2) |
| `SUBMIT_LABEL` / `SUBMITTING_LABEL` | `Enviar solicitud` / `Procesando...` |
| `OPTIONS_ERROR_MESSAGE` | `No pudimos cargar el formulario del libro de reclamaciones en este momento.` |
| `THANKS_TITLE` | `MUCHAS GRACIAS POR ESCRIBIRNOS` |
| `THANKS_DESCRIPTION` | `Revisaremos tu caso a la brevedad y nos pondremos en contacto contigo para ayudarte a resolver tu queja o reclamo.` |
| `THANKS_BACK_LABEL` | `Regresar a inicio` |
| `COMPLAINTS_BOOK_PATH` / `COMPLAINTS_BOOK_THANKS_PATH` | `/libro-de-reclamaciones` / `/libro-de-reclamaciones/gracias` |
| `COMPLAINT_OPTIONS_TAG` / `REVALIDATE_SECONDS` | `complaints-book-options` / `3600` |
| `MOCK_REJECT_EMAIL` / `MOCK_ERROR_EMAIL` / `MOCK_REJECT_MESSAGE` | `rechazo@pasalaposta.test` / `error@pasalaposta.test` / `Introduzca una dirección de correo electrónico válida.` |
