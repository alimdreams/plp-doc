# Data Model: Wizard "Quiero vender"

## WantToSellContent (mapeado, `features/want-to-sell/types.ts`)

Resultado de `fetchWantToSellContent()`, envuelto en
`SectionState<WantToSellContent>`.

| Campo | Tipo | Origen (raw) |
|---|---|---|
| `title` / `subtitle` | `string \| null` | `want_to_sell_title` / `want_to_sell_sub_title` |
| `steps[1..3]` | `{ title: string \| null; subtitle: string \| null }` | `stepN_title` / `stepN_sub_title` |
| `businessTitle` / `businessSubtitle` | `string \| null` | `step3_business_title` / `step3_business_sub_title` |
| `thanks.natural` / `thanks.legal` | `{ title: string \| null; descriptionHtml: string }` | `thanks1_*` / `thanks2_*` (HTML limpio) |
| `interests` | `Option[]` | `interests` |
| `documentTypes` | `Option[]` | `document_types` |
| `businessAreas` | `Option[]` | `business_areas` |

`Option = { id: number; name: string }`, en el orden del backend.

**Estado**:
- `error` si falla el HTTP, si el cuerpo no es un objeto, o si
  `interests` o `documentTypes` vienen vacíos.
- `businessAreas` vacío solo bloquea a persona jurídica: el paso 3
  jurídico muestra un error.

Se ignoran `page_title` y `register`.

## WantToSellDraft (Zustand + persist, clave `wts_draft`)

| Campo | Tipo | Regla |
|---|---|---|
| `personType` | `"1" \| "2" \| null` | `"1"` natural, `"2"` jurídica |
| `assets.interests` | `number[]` | ids marcados; al menos 1 al avanzar |
| `assets.activePrice` | `string` | con máscara `USD 1,250` (solo enteros, máximo 10 dígitos); obligatorio |
| `assets.description` | `string` | 1 a 500 caracteres |
| `contact.name`, `contact.lastName` | `string` | obligatorios |
| `contact.documentType` | `number \| null` | obligatorio; id de `documentTypes` |
| `contact.documentNumber` | `string` | obligatorio; `/^-?[\d.]+(?:e-?\d+)?$/` (Angular) |
| `contact.email` | `string` | obligatorio; regex de correo de Angular |
| `contact.cellPhone` | `string` | obligatorio; solo dígitos |
| `contact.businessName`, `contact.businessAddress` | `string` | obligatorios si `personType = "2"` |
| `contact.businessNumber` | `string` | obligatorio si `"2"`; solo dígitos |
| `contact.businessArea` | `number \| null` | obligatorio si `"2"` |

El `recaptcha` **no** se persiste: es de un solo uso y se pide en cada
envío.

**Vencimiento**: el store guarda `savedAt` (epoch ms) en cada cambio. Al
hidratarse, si pasaron más de 30 días, descarta el borrador, igual que vence
la cookie `wts_progress`. Así los datos personales no quedan indefinidamente
en una computadora compartida.

**Acciones**: `setPersonType`, `saveAssets`, `saveContact` (parcial, para
"Anterior") y `reset`, que se llama tras un envío aceptado.

## WizardProgress (cookie `wts_progress`)

| Valor | Significado | Pasos accesibles |
|---|---|---|
| ausente / `0` | nada completo | 1 |
| `1` | paso 1 completo | 1, 2 |
| `2` | pasos 1 y 2 completos | 1, 2, 3 |

- **Transiciones**: `completeStep(1)` guarda `max(actual, 1)` y
  `completeStep(2)` guarda `max(actual, 2)`. Un envío aceptado borra la
  cookie.
- **Valor inválido** (no numérico o fuera de 0–2): se trata como `0`.

## PersonTypeHint (cookie `wts_person`)

- **Valor**: `1` (natural) o `2` (jurídica). `httpOnly`, `sameSite=lax`,
  `path=/quiero-vender`, `secure` en producción, 30 días (igual que
  `wts_progress`).
- **Transiciones**: `completeStep(1, personType)` la guarda; un envío
  aceptado la borra.
- **Uso**: solo dimensiona el placeholder del paso 3 en el servidor
  (`personTypeHint` de `ContactStep`). El borrador es la fuente de verdad.
- **Valor inválido**: se ignora (`null`), y el placeholder es el de persona
  natural.

## SubmitPayload (`POST /want_to_sell/`)

Ver `contracts/want-to-sell-api.md`. Lo arma `buildSubmitPayload(draft,
recaptcha)`.

## SubmitResult (Server Action → cliente)

```ts
type SubmitResult =
  | { ok: true; personType: "1" | "2" }
  | { ok: false; kind: "validation"; message: string }
  | { ok: false; kind: "unknown" };
```
