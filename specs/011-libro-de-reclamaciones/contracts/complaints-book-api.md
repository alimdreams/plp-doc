# Contract: complaints book API (consumed by the site's server)

Base URL: `NEXT_PUBLIC_API_URL` (`https://api.pasalaposta.com/api`). No
authentication. The browser never calls these endpoints: the options are
fetched by Server Components and the submission goes through a Server
Action.

## 1. `GET /complaint-book/option/`

- Allow: `GET, HEAD, OPTIONS`. `200 application/json`.
- Body observed on 2026-09-24 (also on the earlier survey):

```json
[{ "id": 1, "name": "Reclamo" }, { "id": 2, "name": "Queja" }]
```

- Called with `{ next: { revalidate: 3600, tags: ["complaints-book-options"] } }`.
- Mapping and states: `data-model.md` (ComplaintOption).

## 2. `POST /complaint-book/`

- Allow: `POST, OPTIONS`. `GET` → `405 {"detail":"Método \"GET\" no permitido."}`.
- `OPTIONS` → `{"name":"Complaint Book List","description":"","renders":["application/json"],"parses":["application/json","application/x-www-form-urlencoded","multipart/form-data"]}`
  — **no `actions`**: field types and lengths are not published.
- **Never executed** during the survey, the parity or the tests. Only sent
  when `COMPLAINTS_BOOK_SUBMIT_MODE === "live"` (production deploy).
- Request: `Content-Type: application/json`, `cache: "no-store"`, body built
  by `buildComplaintPayload` (keys and order of Angular's
  `form.getRawValue()`):

```json
{
  "code": "U-12345",
  "name": "Ana",
  "last_name": "Pérez Soto",
  "document_type": "1",
  "document_number": "45678912",
  "business_name": "",
  "business_number": "",
  "email": "ana@example.com",
  "phone": "987654321",
  "department": "Lima",
  "province": "Lima",
  "district": "Miraflores",
  "complaint_book_option": 1,
  "detail": "Texto del reclamo…",
  "recaptcha": "<reCAPTCHA v2 token>"
}
```

  Differences from Angular's body: `phone` and `business_number` are digit
  strings (Angular: numbers from `type="number"`, or `""` when untouched,
  `null` when cleared); every string is trimmed.
- Responses (assumed, DRF conventions — not verified with a real call):

| Status | Body | Handling |
|---|---|---|
| 201 / 2xx | created object | `{ ok: true }` → navigate to `/libro-de-reclamaciones/gracias` |
| 400 | `{ "<field>": ["<message>", …] }` or `{ "<field>": "<message>" }` | first message of the first field (`firstErrorMessage`) → `validation`; unreadable → `unknown` |
| 401 / 403 / 5xx / network | any | `unknown` → "Error al procesar datos" |

## 3. Server Actions (the site's own interface)

```ts
// features/complaints-book/actions.ts — "use server"
submitComplaint(input: ComplaintSubmitInput): Promise<ComplaintSubmitResult>;
retryComplaintOptions(): Promise<void>; // updateTag("complaints-book-options")
```

- `submitComplaint` re-validates with `complaintsBookFormSchema` (a Server
  Action is a public POST endpoint); invalid input → `{ ok: false, kind: "unknown" }`
  and nothing is sent.
- Mode: `COMPLAINTS_BOOK_SUBMIT_MODE === "live"` → real API; any other value
  or unset → `mockSubmitComplaint` (`data-model.md` MockResponse).

## 4. Validation messages (client, exact text)

Empty submit, in DOM order (13 messages; RUC and Razón social have none):

```jsonc
[
  "(*) Campo requerido.",  // Código de usuario
  "(*) Campo requerido.",  // Tipo de reclamo
  "(*) Campo requerido.",  // Nombres
  "(*) Campo requerido.",  // Apellidos
  "(*) Campo requerido.",  // Tipo de documento
  "(*) Campo requerido",   // Nro. de documento (no dot)
  "(*) Campo requerido.",  // Teléfono
  "(*) Campo requerido",   // Correo electrónico (no dot)
  "(*) Campo requerido.",  // Departamento
  "(*) Campo requerido.",  // Provincia
  "(*) Campo requerido.",  // Distrito
  "(*) Campo requerido.",  // Comentario
  "(*) Campo requerido."   // reCAPTCHA
]
```

Pattern errors: document number `abc` → `(*) Solo números`; email `foo@` →
`(*) No es un correo válido`; phone `98-76` / RUC `20a` → `(*) Solo números`
(port only; production's numeric inputs never show a pattern message).
Matches production's `errors-{375,768,1024,1440}.json` and
`errors-pattern-*.json`.
