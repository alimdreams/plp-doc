# Data Model: Página "Política de privacidad"

No hay datos remotos: el contenido es fijo (research R2). Por eso no hay
`SectionState` ni reglas de estado de carga/vacío/error.

## PrivacyPolicySection (`features/privacy-policies/types.ts`)

| Campo | Tipo | Regla |
|---|---|---|
| `title` | `string` | Título sin el prefijo `"N. "`, en mayúsculas, literal (ej. `"INFORMACIÓN RECOPILADA"`) |
| `paragraphs` | `readonly string[]` | ≥1; una entrada por línea de producción (separadas por `<br>` en Angular). Texto UTF-8 plano, sin HTML ni entidades, sin espacios al inicio/fin |

## PrivacyPolicyDocument

| Campo | Tipo | Regla |
|---|---|---|
| `intro` | `string` | Párrafo de introducción ("PASA LA POSTA (en adelante …") |
| `sections` | `readonly PrivacyPolicySection[]` | Exactamente 15, en el orden de producción |

`PRIVACY_POLICY: PrivacyPolicyDocument` (`data.ts`).

- Líneas por sección: 2, 1, 1, 3, 2, 2, 1, 4, 4, 1, 1, 2, 2, 1, 1 (28).
- Título visible = `` `${index + 1}. ${title}` `` (se genera; nunca se
  guarda el número).
- Invariante de integridad (SC-001): concatenar sin separador `intro` y, por
  sección, el título visible y sus `paragraphs`, colapsar espacios
  (`/\s+/g` → `" "`) y hacer `trim` da 15.551 caracteres con SHA-256
  `bd8efeaf6236787da4d7c0458b4ef239d446f036fac09e93ad99daf23b6279e1`
  (medido sobre producción).

## Constantes (`features/privacy-policies/constants.ts`)

| Nombre | Valor |
|---|---|
| `PRIVACY_POLICY_TITLE` | `"Política de privacidad y tratamiento de datos personales"` |
| `PRIVACY_POLICY_PATH` | `"/politica-de-privacidad"` |

## LegalDocument (props, `shared/components/legal-document.tsx`)

| Prop | Tipo | Regla |
|---|---|---|
| `title` | `string` | Texto del único `h1` |
| `titleId` | `string?` | `id` del `h1` y `aria-labelledby` de la sección; por defecto `"legal-title"` |
| `children` | `ReactNode` | Cuerpo del documento (JSX en `009`; `RichText`/esqueleto/error en `010`) |

Sin estado. No importa de `features/`.

## JSON-LD (`buildPrivacyPolicyJsonLd()`)

Ver `contracts/privacy-policy-page.md` §3.
