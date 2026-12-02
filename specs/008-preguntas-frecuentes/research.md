# Research: Página "Preguntas frecuentes"

**Feature**: `008-preguntas-frecuentes` | **Fecha**: 2026-09-24

Se reutilizan las decisiones ya probadas en `003`, `004` y `007`
(`PageContainer`, `RichText`, limpiador de HTML, `BannerCta`, metadata
estática, `serializeJsonLd`, sitemap, E2E con guardia de llamadas a la API y
caso sin JavaScript). Acá solo se documenta lo nuevo o lo que cambia. Los
valores medidos en producción están en el relevamiento (`facts.md` del
scratchpad, resumido en R10).

## R1. Ruta y nombres

- **Decisión**: `app/(public)/preguntas-frecuentes/page.tsx` con el export
  `FaqPage`. La feature va en `features/faq/` (nombre del módulo Angular
  `faq`). Sin `loading.tsx`, `error.tsx` ni Server Action.
- **Rationale**: ruta en español, identificadores en inglés (Clarificación
  heredada). `features/layout/constants.ts` y
  `shared/components/banner-cta.constants.ts` ya enlazan a
  `/preguntas-frecuentes`; no se tocan.

## R2. Origen del contenido: fijo en el código (sin API)

- **Hallazgo**: la plantilla Angular itera `items = FaqItems` de `data.ts`.
  `FaqService.get()` pide `GET /contact-page/1/` y guarda la respuesta en
  `book`, que ninguna plantilla lee; el resolver resuelve
  `Promise.all([])`; el formulario `name` nunca se renderiza. Producción
  muestra exactamente los 27 títulos de `data.ts`, en el mismo orden.
- **Decisión**: las 27 entradas se transcriben a
  `features/faq/data.ts` (`FAQ_ENTRIES: readonly RawFaqEntry[]`, con
  `question` **sin** el prefijo "N. " y `answerHtml` literal). No hay
  `fetch`, caché, tag ni reintento. La numeración visible se genera a partir
  de la posición (R4).
- **Consecuencias**:
  - La ruta sale estática (`○`) sin revalidación. El Principio VI
    (`"use cache"` opcional para faq) no hace falta: no hay datos remotos.
  - El Principio IV (unión de estados) no aplica: no hay flujo de datos
    remotos. Se documenta en el Constitution Check.
  - FR-013 se cumple por construcción; el E2E lo verifica igual.
- **Alternativas descartadas**:
  - Migrar la llamada a `contact-page/1/`: es código muerto, agrega un
    punto de falla y un estado de error sin contenido que mostrar.
  - Guardar el contenido como JSX por respuesta: 27 componentes sin lógica;
    el HTML literal es más fácil de comparar con producción y alimenta
    también el JSON-LD (R6).
  - Mantener el número dentro del texto de la pregunta: obliga a quitarlo
    con una expresión regular para el JSON-LD; generarlo desde la posición
    no puede desincronizarse.

## R3. Limpieza del HTML de las respuestas

- **Decisión**: `features/faq/lib/get-faq-entries.ts` (`server-only`)
  devuelve `FaqEntry[]` con `number` (1..27), `id` (`faq-{number}`),
  `question`, `answerHtml = sanitizeRichText(raw.answerHtml)` y
  `answerText = toPlainText(raw.answerHtml)`.
- **Rationale**: el perfil base de `core/sanitize-rich-text.ts` ya permite
  todo lo que usan las respuestas (`ul`, `li`, `a` con `href`
  `https`/`mailto`/relativo y `target="_blank"`) y agrega
  `rel="noopener noreferrer"` a cada enlace (Historia 2, escenario 3). Aunque
  el contenido es propio, pasar por el mismo limpiador mantiene una sola
  política de HTML en el sitio y protege ante una edición futura. Se
  verifica con un test que los 15 enlaces sobreviven con su `href` y
  `target` (SC-001).
- **Sin cambios en `core/`**: no hace falta un perfil nuevo. Si un test
  mostrara que el perfil base descarta algo de las respuestas (por ejemplo
  los `href` relativos), se corrige el dato o se amplía el perfil con su
  propio test, sin cambiar el comportamiento para `003`/`004`/`007`.
- **Espacios**: el HTML de `data.ts` trae saltos de línea e indentación
  dentro de los párrafos; el navegador los colapsa igual que en producción.
  No se reescribe el texto (Clarificación "sin corregir erratas").

## R4. Acordeón: shadcn `accordion` (base-nova sobre `@base-ui/react`)

- **Hallazgo**: `components/ui/` no tiene acordeón. El proyecto usa shadcn
  estilo `base-nova` (`components.json`), cuyo `accordion` envuelve
  `@base-ui/react/accordion` (ya instalado, 1.8). Su `AccordionTrigger`
  renderiza siempre un `h3` y dos íconos de lucide (chevron abajo/arriba).
- **Decisión**:
  1. `npx shadcn@latest add accordion` genera `components/ui/accordion.tsx`
     (sin dependencias nuevas). No se edita el archivo generado.
  2. `features/faq/components/faq-accordion.tsx` (`"use client"`, hoja)
     usa `Accordion`, `AccordionItem` y `AccordionContent` de
     `@/components/ui/accordion`, y un disparador propio
     (`FaqQuestion`) con `Accordion.Header` + `Accordion.Trigger` de
     `@base-ui/react/accordion`, porque se necesitan:
     - el subtítulo `h2` (h1 → h2 → h3 del `BannerCta`; un `h3` directo
       rompería el orden de encabezados de Lighthouse);
     - la flecha de producción (chevron CSS de 8px con borde de 2px), no el
       ícono de lucide.
  3. Root: `multiple={false}` (una sola abierta, FR-004), sin
     `defaultValue` (todas cerradas), `hiddenUntilFound` (R5).
- **Accesibilidad que aporta base-ui**: botón con `aria-expanded` y
  `aria-controls`, panel `role="region"` con `aria-labelledby`, Enter y
  Espacio. Las flechas/Inicio/Fin ya no mueven el foco (base-ui siguió la
  actualización de la APG que quitó el foco itinerante; `loopFocus` y
  `orientation` están deprecados). Se acepta el desvío respecto de
  producción (Clarificación "¿Qué teclas funcionan?").
- **Alternativas descartadas**:
  - Editar `components/ui/accordion.tsx` para aceptar nivel de encabezado e
    ícono: se aparta del upstream de shadcn y complica futuras
    actualizaciones con `shadcn diff`.
  - `<details>`/`<summary>` nativos: funcionan sin JavaScript, pero la
    exclusión mutua (`name`) no anima la altura, el `summary` no puede ir
    dentro de un encabezado y cambiaría el patrón de UI del proyecto.
  - Radix Accordion: dependencia nueva y segundo sistema de primitivas
    (mismo argumento que el Dialog en `007`, ver Complexity Tracking).

## R5. Contenido completo sin JavaScript (lección de `007`)

- **Decisión**:
  - Sin `loading.tsx` en la ruta: en `007` un `Suspense` de página hizo que
    React 19.2 sacara el contenido prerenderizado (>12,8 KB) a un `<div
    hidden>` detrás del esqueleto, y sin JavaScript solo se veía el
    esqueleto. Esta página es estática y no tiene fase de carga.
  - `hiddenUntilFound` en el Root: los paneles cerrados se renderizan con
    `hidden="until-found"` en vez de desmontarse, así que las 27 respuestas
    están en el HTML inicial (SEO, FR-010) y la búsqueda del navegador puede
    abrirlas (evento `beforematch`, Chromium).
- **Verificación**: test de componente (respuestas en el DOM con `hidden`
  cuando están cerradas) y E2E con `javaScriptEnabled: false` (h1, 27
  preguntas visibles, 27 respuestas en el DOM, sin `[aria-busy]`, sin
  `S:0`). Si el SSR de base-ui no emitiera los paneles cerrados, el E2E lo
  detecta y se usa `keepMounted` con `hidden` controlado por el estado.
- Referencias: `node_modules/next/dist/docs/01-app/03-api-reference/
  03-file-conventions/loading.md` y `specs/007-apoyo-social/tasks.md` (Implementation notes,
  Phase 7).

## R6. SEO y datos estructurados

- **Metadata** (`export const metadata`, patrón 003/004/007): `title`
  "Preguntas frecuentes | Pasa La Posta", la descripción de la ruta Angular,
  `alternates.canonical` `${SITE_URL}/preguntas-frecuentes` y `openGraph`
  con título, descripción, `url` canónica, `siteName` "Pasa la Posta",
  `locale` "es_PE" y `type` "website". Guía:
  `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/
  generate-metadata.md`.
- **JSON-LD**: `features/faq/json-ld.ts#buildFaqJsonLd(entries)` devuelve
  `{"@context":"https://schema.org","@type":"FAQPage","url":
  "${SITE_URL}/preguntas-frecuentes","mainEntity":[{"@type":"Question",
  "name": question,"acceptedAnswer":{"@type":"Answer","text": answerText}}
  ×27]}`, serializado con `core/json-ld.ts#serializeJsonLd`. Producción
  declara 5; se declaran las 27 (Clarificación). Guía:
  `node_modules/next/dist/docs/01-app/02-guides/json-ld.md`.
  - Google limita desde 2023 los resultados enriquecidos de FAQ a sitios de
    gobierno y salud, así que no se espera un rich result; el marcado sigue
    siendo válido y describe la página para buscadores e IA. Costo bajo
    (sale de los mismos datos).
- **`toPlainText(html)`** (`features/faq/lib/to-plain-text.ts`, pura):
  quita todas las etiquetas (conserva el texto de los enlaces), decodifica
  las entidades HTML básicas y colapsa espacios. Ejemplo: la respuesta 6
  queda `Ingresa al siguiente enlace: "¿Olvidaste tu contraseña?"`. Se queda
  en la feature (un solo consumidor; Principio II).
- **Sitemap**: `/preguntas-frecuentes` (`changeFrequency: "monthly"`,
  `priority: 0.5`). Guía: `.../03-file-conventions/01-metadata/sitemap.md`.

## R7. Layout y tipografía (Server Components)

- `FaqSection` (Server Component) replica `.section-faq`:
  - Wrapper: `pt-8 pb-8`; desde 992px `mx-auto flex max-w-[1116px] gap-10
    pt-20 pb-14`; `min-[1200px]:gap-[100px]`; `min-[1400px]:gap-[138px]`
    (Angular `lg`/`xl`/`xxl`: 992/1200/1400; medido 40 a 1024 y 138 a 1440).
  - Encabezado (`header`, no `aside`: es el encabezado de la página):
    `pb-6`; desde 992px `w-[39%] max-w-[432px] pb-0`.
  - `h1`: 28px / `leading-[1.285]` / 500 / `tracking-[-0.25px]`; desde 992px
    32px / 40px.
  - Bajada: `pt-4 text-sm leading-[1.42] text-text-secondary`.
  - Lista: `min-[992px]:flex-1`.
- Contenedor: `PageContainer` (16/24/48 px, máx. 1440), igual que
  `%section__wrapper`.
- Variantes arbitrarias `min-[Npx]:` únicamente.

## R8. Estilo de cada pregunta (acordeón)

Valores del bloque `app-privacy-faq` de `_material.scss` y medidos:

- **Ítem**: `bg-white border-t border-line`, `last:border-b`, sin radio ni
  sombra. Hay que anular el `not-last:border-b` que trae `AccordionItem` de
  shadcn con `not-last:border-b-0` (si no, entre dos preguntas habría 2px de
  borde en vez de 1). Abierto: `my-4` (`first:mt-0`, `last:mb-0`), como el
  `mat-expansion-panel-spacing` de Material; transición de margen 225ms.
- **Disparador**: `flex w-full items-center px-2 py-2.5 text-left
  cursor-pointer` (alto 44 con una línea: 20 de padding + 24 del
  indicador); hover `bg-black/4` (el `hover:` de Tailwind 4 ya solo aplica
  con `@media (hover: hover)`, igual que producción a 375), foco
  `focus-visible:bg-black/4` + contorno visible de 2px `ring` (mejora).
- **Pregunta**: `mr-6 flex-1 text-sm leading-[1.42] font-normal
  text-text-secondary`.
- **Flecha**: caja `size-6` centrada; `after:` con `content-['']
  inline-block p-[3px] border-solid border-r-2 border-b-2 border-terciary
  rotate-45`; abierto `rotate-[225deg]` (atributo `data-panel-open` del
  trigger); `transition-transform duration-200`; `motion-reduce:` sin
  transición. Se oculta a lectores de pantalla (`aria-hidden`).
- **Panel**: `AccordionContent` con `className="px-6 pb-4"` (pisa el
  `pb-2.5` de shadcn vía `cn`), altura animada con
  `--accordion-panel-height` en 225ms `cubic-bezier(0.4,0,0.2,1)`,
  `motion-reduce:transition-none`.
- **Respuesta**: `RichText` (shared) con `className` que fija
  `leading-[1.42]` también desde 992px (producción usa `body-medium` en
  todos los anchos), `tracking-[0.25px]`, y estilos de lista/enlace:
  `[&_ul]:mt-2.5 [&_ul]:list-disc [&_li]:ml-[25px] [&_li]:mb-2.5
  [&_li:last-child]:mb-0 [&_a]:text-primary [&_a]:underline
  [&_a]:underline-offset-3`. `RichText` no cambia (FR-015).

## R9. Pruebas

- Unitarias (Vitest + RTL, test primero): `data` (27, sin prefijo numérico,
  ids únicos), `toPlainText`, `getFaqEntries` (limpieza, 15 enlaces con
  `rel`), `buildFaqJsonLd`, `FaqSection`, `FaqAccordion` (una abierta,
  cierre, teclado, ARIA, `hidden` en cerradas), metadata y página (JSON-LD,
  `BannerCta`), sitemap.
- E2E `e2e/preguntas-frecuentes.spec.ts` con `afterEach` que falla ante
  cualquier pedido del navegador a `api.pasalaposta.com`, y caso sin
  JavaScript.

## R10. Paridad y medición (resumen del relevamiento)

- **Método**: el de 003/004/007 (`getBoundingClientRect` +
  `getComputedStyle` contra producción) a 1440, 1024, 768 y 375px, con todo
  cerrado, con la 1 abierta (viñetas) y con la 10 abierta (la más larga), y
  hover/foco de un disparador. Posiciones relativas al inicio de la
  sección (el header del layout difiere). Tolerancia 4px. Abortar todo
  pedido no-GET a la API.
- **Referencias medidas en producción**:

| Bloque | 1440 | 1024 | 768 | 375 |
|---|---|---|---|---|
| Wrapper | x162 w1116, gap 138, pt80 pb56 | x24 w976, gap 40 | w720, pt32 pb32 | w343, pt32 pb32 |
| Encabezado (w) | 432 | 380.6 | 720 (pb24) | 343 (pb24) |
| `h1` | 32/40 | 32/40 | 28/35.84 | 28/35.84 |
| Bajada (alto) | 55.8 | 55.8 | 35.9 | 55.8 |
| Lista (x, w) | 732, 546 | 445, 555.4 | 24, 720 | 16, 343 |
| Ítem cerrado | 44 + 1 | 44 + 1 | 44 + 1 | 44 + 1 (2 líneas ≈ 60) |
| Sección cerrada (alto) | 1462.3 | 1430.8 | 1391.5 | 1770.2 |
| Sección con la 1 abierta | 1732.9 | — | — | 2219.7 (cuerpo 433.5) |

- Colores: pregunta y respuesta `#545c75`, bordes `#ecedf2`, flecha
  `#8890a8`, enlaces `#2556f0` subrayados con offset 3px; hover/foco
  `rgba(0,0,0,.04)`.

## R11. Rendimiento

- Sin imágenes propias; el LCP es el `h1` o el primer bloque de texto. El
  único JavaScript nuevo es el acordeón de base-ui (compartido con el resto
  de primitivas base-ui ya en uso).
- CLS: el contenido está completo en el HTML y no hay fuentes ni imágenes
  que desplacen la lista; abrir una respuesta es interacción del usuario
  (no cuenta para CLS).
- Lighthouse mobile y desktop contra el build y contra producción, como
  `007` T048.
