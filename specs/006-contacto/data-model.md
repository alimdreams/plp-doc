# Data Model: Página "Contacto"

## ContactContent (mapeado, `features/contact/types.ts`)

Resultado de `fetchContactContent()`, envuelto en
`SectionState<ContactContent>` (`@core/section-state`).

| Campo | Tipo | Origen (raw) |
|---|---|---|
| `titleHtml` | `string \| null` | `title` (HTML limpio; `""` → `null`) |
| `subtitleHtml` | `string \| null` | `sub_title` (HTML limpio; `""` → `null`) |
| `image` | `string \| null` | `image` (URL absoluta) |
| `thanks.title` | `string \| null` | `thanks_title` |
| `thanks.descriptionHtml` | `string` | `thanks_description` (HTML limpio; `""` si falta) |

**Estado**:
- `error` si falla el HTTP o si el cuerpo no es un objeto.
- `success` en cualquier otro caso; los campos faltantes quedan `null` y su
  bloque no se muestra (sin `empty`).

Se ignoran `page_title` y `register`.

## DocumentTypeOption (constante, `features/contact/constants.ts`)

`DOCUMENT_TYPE_OPTIONS: Option[]` (`Option = { id: number; name: string }`,
`@shared/types/option`), en este orden:

| `id` | `name` |
|---|---|
| 1 | DNI |
| 3 | Pasaporte |
| 4 | Carnet de extranjería |
| 5 | Otros |

## ContactFormValues (RHF + Zod, `features/contact/schemas.ts`)

Estado del formulario en el cliente; no se persiste (sin borrador).

| Campo | Tipo | Regla | Mensajes |
|---|---|---|---|
| `name` | `string` | obligatorio (trim); máx 150 | `(*) Campo requerido.` |
| `lastName` | `string` | obligatorio (trim); máx 150 | `(*) Campo requerido.` |
| `documentType` | `number \| null` | obligatorio; uno de `1, 3, 4, 5` | `(*) Campo requerido.` |
| `documentNumber` | `string` | obligatorio (trim); `/^-?[\d.]+(?:e-?\d+)?$/`; máx 20 | `(*) Campo requerido` / `(*) Solo números` |
| `email` | `string` | obligatorio (trim); `EMAIL_PATTERN` de Angular; máx 150; se escribe en minúsculas | `(*) Campo requerido` / `(*) No es un correo válido` |
| `phone` | `string` | obligatorio (trim); `/^\d+$/`; máx 150 | `(*) Campo requerido.` / `(*) Solo números` |
| `message` | `string` | obligatorio (trim); máx 500; contador `N / 500 caracteres max.` | `(*) Campo requerido.` |
| `recaptcha` | `string` | no vacío; se vacía al vencer o tras un error | `(*) Campo requerido.` |

**Valores iniciales**: strings vacíos y `documentType: null`.

**Constantes** (`constants.ts`): `NAME_MAX_LENGTH = 150`,
`DOCUMENT_NUMBER_MAX_LENGTH = 20`, `EMAIL_MAX_LENGTH = 150`,
`PHONE_MAX_LENGTH = 150`, `MESSAGE_MAX_LENGTH = 500`.

`ContactSubmitInput` = `ContactFormValues` (lo que el cliente pasa a la
Server Action).

## ContactPayload (`POST /contacts/`)

Ver `contracts/contact-api.md` §2. Lo arma `buildContactPayload(values)`:

| Payload | Desde | Transformación |
|---|---|---|
| `name` | `name` | tal cual |
| `last_name` | `lastName` | tal cual |
| `document_type` | `documentType` | `String(id)` (`"1"`) |
| `document_number` | `documentNumber` | tal cual |
| `email` | `email` | `toLowerCase()` |
| `phone` | `phone` | tal cual (string de dígitos) |
| `message` | `message` | tal cual |
| `recaptcha` | `recaptcha` | tal cual |

## ContactSubmitResult (Server Action → cliente)

```ts
type ContactSubmitResult =
  | { ok: true }
  | { ok: false; kind: "validation"; message: string }   // 400 con mensaje por campo
  | { ok: false; kind: "unauthorized"; message: string } // 401 con `message`
  | { ok: false; kind: "unknown" };                      // resto → "Error al procesar datos"
```

**Transiciones del formulario**:

| Estado | Evento | Siguiente |
|---|---|---|
| editando | enviar con errores | editando (errores visibles, foco al primer inválido) |
| editando | enviar válido | enviando (capa "Procesando...", botón deshabilitado) |
| enviando | `ok: true` | navega a `/contacto/gracias` |
| enviando | `ok: false` | editando (toast, reCAPTCHA reiniciado, datos intactos) |
| enviando | otro clic | enviando (se ignora) |

## Tipos movidos a `shared/` (R2 de research)

| Tipo / módulo | Nuevo lugar | Consumidores |
|---|---|---|
| `Option` | `shared/types/option.ts` | `features/want-to-sell` (re-export en `types.ts`), `features/contact` |
| `ThanksProps` (+ `socials?: ReactNode`) | `shared/components/thanks.tsx` | las dos páginas de gracias |
| mensajes `ERROR_*` y patrones | `shared/lib/form-rules.ts` | los dos esquemas Zod |
