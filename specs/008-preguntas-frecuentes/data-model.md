# Data Model: Página "Preguntas frecuentes"

No hay datos remotos: el contenido es fijo (research R2). Por eso no hay
`SectionState` ni reglas de estado de carga/vacío/error.

## RawFaqEntry (`features/faq/types.ts`, datos de `features/faq/data.ts`)

| Campo | Tipo | Origen | Regla |
|---|---|---|---|
| `question` | `string` | `data.ts` Angular, `title` | Sin el prefijo `"N. "` (se quita al transcribir). Texto literal, sin `trim` interno |
| `answerHtml` | `string` | `data.ts` Angular, `description` | HTML literal (erratas incluidas). Solo `ul`, `li`, `a` y texto |

`FAQ_ENTRIES: readonly RawFaqEntry[]` — 27 elementos, en el orden de
producción.

## FaqEntry (resultado de `getFaqEntries()`, `server-only`)

| Campo | Tipo | Regla |
|---|---|---|
| `id` | `string` | `"faq-{number}"`; valor del ítem del acordeón y `key` |
| `number` | `number` | Posición 1..27 |
| `question` | `string` | `RawFaqEntry.question` |
| `label` | `string` | `"{number}. {question}"`; texto visible del disparador (igual a producción) |
| `answerHtml` | `string` | `sanitizeRichText(raw.answerHtml)` (perfil base de `core`); todos los `a` con `rel="noopener noreferrer"`, `target="_blank"` solo si venía |
| `answerText` | `string` | `toPlainText(raw.answerHtml)`; solo para el JSON-LD |

`FaqAccordion` recibe `Pick<FaqEntry, "id" | "label" | "answerHtml">[]`
(props serializables; `answerText` no viaja al cliente).

## Constantes (`features/faq/constants.ts`)

| Nombre | Valor |
|---|---|
| `FAQ_TITLE` | `"¡Preguntas frecuentes!"` |
| `FAQ_INTRO` | `"Encuentra respuestas rápidas a las preguntas más comunes. Si necesitas más ayuda, ¡contáctanos!"` |
| `FAQ_PATH` | `"/preguntas-frecuentes"` |

## Estado de interacción (cliente)

| Estado | Valor del Root | Transición |
|---|---|---|
| Todas cerradas (inicial) | `[]` | Pulsar/Enter/Espacio en X → `[X]` |
| X abierta | `[X]` | En Y → `[Y]`; en X → `[]` |

Nunca hay más de un valor (`multiple={false}`). El estado vive en el Root de
base-ui (no controlado); no se persiste ni se refleja en la URL.

## JSON-LD (`buildFaqJsonLd(entries)`)

Ver `contracts/faq-page.md` §3.
