# Data Model: Página "Términos y condiciones"

## Respuesta del servicio (wire, `GET /terms/`)

| Campo | Tipo | Regla |
|---|---|---|
| `text` | `string \| null` (puede faltar) | HTML de editor. Único campo que se usa. |

Cualquier otro campo se ignora. Contrato completo en
`contracts/terms-conditions-page.md` §5.

## TermsContent (`features/terms-conditions/types.ts`)

| Campo | Tipo | Regla |
|---|---|---|
| `html` | `string` | `text` pasado por `sanitizeRichText` (perfil base) y `promoteSectionTitles`. Nunca vacío (sin texto visible → estado `empty`). |

## Estado (`SectionState<TermsContent>`, `core/section-state.ts`)

| Estado | Cuándo | UI (dentro de `LegalDocument`, con el `h1`) |
|---|---|---|
| `success` | `text` con texto visible tras limpiar | `RichText` con `html` |
| `empty` | `text` ausente, `null`, o sin texto visible (solo etiquetas, `&nbsp;`, espacios) | `p` "Los términos y condiciones no están disponibles en este momento." |
| `error` | falla de red/HTTP/parseo; respuesta que no es objeto; `text` de otro tipo | `p[role=alert]` "No pudimos cargar los términos y condiciones en este momento." + botón "Reintentar" |
| `loading` | nunca (fetch en servidor) | igual que `empty` (exhaustividad) |

## promoteSectionTitles(html)

- Entrada: HTML ya limpio (salida de `sanitizeRichText`).
- Regla: cada `<p>` cuyo único contenido es un `<strong>` sin etiquetas
  internas cuyo texto empieza con `\d+\.\s` (número de primer nivel, punto
  y espacio, incluido U+00A0) → `<h2>` con ese mismo texto.
- No cambia nada más (ni el texto, ni otros párrafos, ni los vacíos).
- Sobre la respuesta real: 14 `h2`; `textContent` idéntico antes y después.

## Constantes (`features/terms-conditions/constants.ts`)

| Nombre | Valor |
|---|---|
| `TERMS_CONDITIONS_TITLE` | `"¡Términos y condiciones!"` |
| `TERMS_CONDITIONS_PATH` | `"/terminos-y-condiciones"` |
| `TERMS_CONTENT_TAG` | `"terms-content"` |
| `TERMS_REVALIDATE_SECONDS` | `3600` |

## JSON-LD (`buildTermsConditionsJsonLd()`)

Ver `contracts/terms-conditions-page.md` §3.
