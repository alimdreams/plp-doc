# Research: Página "Términos y condiciones"

**Feature**: `010-terminos-y-condiciones` | **Fecha**: 2026-09-24

Se reutilizan las decisiones ya probadas en `003` (fetch en servidor con
revalidación + tag, error con reintento vía `updateTag`), `007`/`008` (sin
`loading.tsx`, E2E con guardia de API y caso sin JavaScript) y `009`
(plantilla `LegalDocument`, metadata, JSON-LD `WebPage`, sitemap `yearly`).
Acá solo se documenta lo nuevo. Los valores medidos en producción están en
el relevamiento (`facts.md` del scratchpad `terminos/`, resumido en R9).

## R1. Ruta, nombres y reutilización

- **Decisión**: `app/(public)/terminos-y-condiciones/page.tsx` con el export
  `TermsConditionsPage`. La feature va en `features/terms-conditions/`
  (nombre del módulo Angular, mapeo 1:1 del Principio II). Sin
  `loading.tsx` ni `error.tsx`.
- **Reutiliza sin modificar** (plan de `009`, "Reutilización por `010`"):
  `LegalDocument` (`shared/components/legal-document.tsx`), `RichText`,
  `RetryButton`, `PageContainer`, `BannerCta community`,
  `sanitizeRichText`, `serializeJsonLd`, `SectionState`, `httpClient`.
- **Hallazgo**: la plantilla Angular es la de privacidad con otro `h1`
  ("¡Términos y condiciones!") y el texto desde `GET /terms/`, con un
  esqueleto de 100 líneas mientras carga y sin manejo de error. El
  componente también pide `GET /contact-page/1/` y guarda la respuesta en
  `book`, que la plantilla nunca usa.
- **Alternativa descartada**: importar piezas de `features/privacy-policies`
  (prohibido entre features, Principio II); no hace falta porque todo lo
  común ya está en `shared/`.

## R2. Obtención del texto (servidor, 1 h + tag)

- **Decisión**: `features/terms-conditions/client.ts#fetchTermsContent()`
  usa `httpClient.get("/terms/", { next: { revalidate: 3600, tags:
  ["terms-content"] } })` desde el Server Component de la página. Base
  `NEXT_PUBLIC_API_URL` (`https://api.pasalaposta.com/api`).
- **Rationale**: mismo patrón que `003` (R2): servidor a servidor, sin
  CORS; el navegador nunca llama a la API (FR-008). Texto administrable que
  casi no cambia: una hora basta. La ruta queda prerenderizada con ISR de
  1 h (`○` con revalidación en el build).
- **No se migra** `GET /contact-page/1/` (resultado sin uso).
- **Guía**: `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/fetch.md`
  (`next.revalidate`, `next.tags`).

## R3. Estados y reintento

- **Decisión**: `fetchTermsContent()` nunca lanza y devuelve
  `SectionState<TermsContent>` (Principio IV):
  - `error`: falla HTTP/red/parseo del `httpClient`, o respuesta que no es
    un objeto, o `text` que no es `string` (ni `null`/ausente).
  - `empty`: `text` ausente/`null`, o su HTML limpio sin texto visible
    (sin etiquetas, `&nbsp;` y espacios).
  - `success`: `{ html }` con el HTML limpio y los títulos promovidos (R4,
    R5).
  - `loading` no se produce (el fetch se resuelve en el servidor antes de
    renderizar); el componente lo trata como `empty` por exhaustividad.
- **Presentación** (dentro de `LegalDocument`, así el `h1` está en todos
  los estados, FR-002):
  - error: `p[role=alert]` "No pudimos cargar los términos y condiciones en
    este momento." (`text-sm text-destructive`, como `AboutError`) +
    `RetryButton` con la Server Action `retryTermsContent()` que llama
    `updateTag("terms-content")`, en una columna con `gap-4` alineada a la
    izquierda.
  - empty: `p` "Los términos y condiciones no están disponibles en este
    momento." (tipografía heredada del cuerpo), sin botón.
- **Rationale del reintento**: igual que `003` R3: la ruta es estática, un
  render de error puede quedar en la caché de ruta toda la ventana de
  revalidación; `router.refresh()` solo devolvería ese render. `updateTag`
  expira la tag de inmediato y el siguiente pedido espera datos nuevos.
  Todo en el servidor (sin CORS). Guía:
  `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/updateTag.md`.
- **Alternativa descartada** para "vacío": tratarlo como error con
  reintento. No es una falla del servicio; el reintento no cambiaría nada
  hasta que el negocio publique el texto.

## R4. Limpieza del HTML (sin cambios en `core/`)

- **Hallazgo** (sobre la respuesta real, `terms.json`): `p`×208,
  `strong`×88, `span`×3, `a`×2 `mailto:info@pasalaposta.com`; atributos
  `style="text-align: justify;"`, `class="MsoNormal"`×2 y
  `style="text-decoration: underline;"` en "Opción 1/2/3". Producción
  (Angular `DomSanitizer`) descarta los `style` (las opciones no se ven
  subrayadas) y conserva `class` (sin CSS asociado, sin efecto visual).
- **Decisión**: `sanitizeRichText` (perfil base, sin cambios) cubre todo:
  conserva `p`/`strong`/`span`/`a[href]`, descarta `style`/`class`, agrega
  `rel="noopener noreferrer"` a los enlaces y decodifica entidades
  (`&nbsp;` → U+00A0). Resultado: 29.396 caracteres, 2 enlaces, 90 párrafos
  vacíos (una línea cada uno, igual que en producción).
- **FR-011**: scripts, imágenes y esquemas distintos de `http(s)`/`mailto`
  se descartan (ya probado en `core/__tests__/sanitize-rich-text.test.ts`);
  la feature lo verifica con un caso propio en `client.test.ts`.

## R5. Títulos de sección → `h2`

- **Hallazgo**: 14 párrafos contienen solo un `<strong>` con un título de
  primer nivel (`^\d+\.\s`): 1. INTRODUCCIÓN … 15. DATOS PERSONALES
  (sin "10."/"11." como títulos; "14." dos veces). Los apartados "2.1 …",
  "10. EL PROPIETARIO…" y "11. …" empiezan con negrita y siguen con texto en
  el mismo párrafo: no son títulos. Cada título, salvo el primero, va
  precedido por un párrafo vacío (`<p>&nbsp;</p>`), que ya es la línea en
  blanco.
- **Decisión**: función pura
  `features/terms-conditions/lib/promote-section-titles.ts`:
  sobre el HTML ya limpio, reemplaza
  `/<p>\s*<strong>(\d+\.\s[^<]*)<\/strong>\s*<\/p>/g` por `<h2>$1</h2>`.
  Solo mueve texto de etiqueta (sin HTML nuevo con atributos), así que la
  salida sigue siendo segura.
- **Espaciado**: `LegalDocument` da `[&_h2]:mt-[1lh]` (línea en blanco de
  `009`, que en privacidad no existe como párrafo). Acá la línea en blanco
  ya la da el párrafo vacío, así que el cuerpo de términos anula el margen
  con `[&_h2]:mt-0!` (en el `RichText`). `!important` evita depender del
  orden de las utilidades en la hoja generada (misma especificidad). No se
  modifica `LegalDocument` (FR-014).
- **Integridad (SC-001)**: el `textContent` del HTML promovido, con
  espacios colapsados (`/\s+/g` → `" "`, `trim`), es idéntico al de
  producción: 25.906 caracteres, SHA-256
  `707a274b90afb1379c328884bd21162b693267f9db42392bdeadc7f19c77b07a`
  (prototipo `terminos/proto.cjs` contra `prod-content.html`). Como el texto
  es administrable, este hash no va en tests unitarios: la paridad (T-parity)
  lo compara en vivo contra producción.
- **Alternativas descartadas**:
  - Dejar `p > strong`: sin navegación por secciones y con el salto h1 → h3
    que marca Lighthouse (`heading-order`), igual que producción.
  - Parsear a un DOM en el servidor: una dependencia o `jsdom` en runtime
    para una regla que cabe en una expresión sobre la salida normalizada de
    `sanitize-html`.
  - Quitar el párrafo vacío y conservar el margen de `LegalDocument`: el
    primer título quedaría con una línea de más arriba.

## R6. Contenido completo sin JavaScript (lección de `007`)

- Sin `loading.tsx` ni `Suspense` en la ruta. La página es un Server
  Component `async` que espera el fetch; en el build (y en cada
  revalidación) el HTML sale completo. Con `Suspense` de página, React 19.2
  sacaría el texto grande (≈30 KB) a un segmento oculto detrás del
  esqueleto.
- JavaScript propio solo en el estado de error (`RetryButton`, compartido).
- Verificación: test de sistema de archivos (no existe `loading.tsx`) y E2E
  con `javaScriptEnabled: false`.
- Guía: `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/loading.md`.

## R7. SEO y datos estructurados

- **Metadata** (`export const metadata`, patrón `009`): título "Términos y
  condiciones | Pasa La Posta", descripción de la ruta Angular,
  `alternates.canonical` `${SITE_URL}/terminos-y-condiciones`, `openGraph`
  (título, descripción, `url` canónica, `siteName` "Pasa la Posta",
  `locale` "es_PE", `type` "website"). Guía: `generate-metadata.md`.
- **JSON-LD**: `buildTermsConditionsJsonLd()` → `WebPage` "Términos y
  Condiciones", URL canónica real (producción: `/terminos-condiciones`,
  inexistente) y `publisher` Pasa la Posta, serializado con
  `serializeJsonLd`. Guía: `02-guides/json-ld.md`.
- **Sitemap**: `/terminos-y-condiciones`, `yearly`, `0.3` (como `009`).
- Indexable, como producción.

## R8. Composición

- `TermsConditionsSection({ state })` (Server Component, feature):
  `<LegalDocument title="¡Términos y condiciones!" titleId="terms-conditions-title">`
  con el cuerpo según el estado (R3). Sin clases de tipografía propias salvo
  la anulación de margen del `h2` (R5).
- Página: `PageContainer` > script JSON-LD + `TermsConditionsSection` +
  `BannerCta variant="community"` (fuera de la rama de estado: se ve
  también con error/vacío, FR-006).

## R9. Paridad y medición (resumen del relevamiento)

- **Método**: el de `009` (harness `privacidad/priv-parity.mjs`,
  `priv-diff.mjs`, `priv-comp.py`, adaptados en `terminos/`): posiciones
  relativas al inicio de la sección, bloques de texto con su `y`, número de
  líneas y cortes de línea (primera palabra de cada línea), estilos
  computados, título 1 y último, banner y footer; 1440, 1024, 768 y 375px;
  tolerancia 4px; abortar todo no-GET a la API. Producción se renderiza en
  el cliente: esperar `.section-legal__content strong`.
- **Referencias de producción**:

| Bloque | 1440 | 1024 | 768 | 375 |
|---|---|---|---|---|
| Sección (alto) | 7491 | 7491 | 7954.6 | 13499.7 |
| Wrapper (x, ancho) | 276, 888 | 68, 888 | 24, 720 | 16, 343 |
| `h1` (alto, líneas) | 52, 1 | 52, 1 | 35.8, 1 | 35.8, 1 |
| Banner comunidad (alto) | 389 | 462 | 303.7 | 363.6 |

- Tipografía: texto 14px Rubik `#545c75`, 21px (≥992) / 19.88px (<992),
  justificado; párrafos sin margen; párrafo vacío = una línea; títulos 700
  en el mismo color. Enlaces `rgb(37, 86, 240)` (`text-primary`), subrayado,
  offset 3px, `cursor: pointer`, sin cambio en hover.
- El `strong` de producción es inline (caja de 17px): su `y` difiere de la
  del `h2` ~1,5–2px por construcción (como en `009`); se compara también la
  `y` de la línea.

## R10. Pruebas

- Unitarias (Vitest + RTL, test primero): `promoteSectionTitles`,
  `fetchTermsContent` (pedido, mapeo, limpieza, estados), `retryTermsContent`
  (`updateTag`), `TermsConditionsSection` (tres estados), JSON-LD, metadata,
  página (JSON-LD, banner en todos los estados, sin `loading.tsx`) y sitemap.
- E2E `e2e/terminos-y-condiciones.spec.ts` contra el build: guardia
  `afterEach` (0 pedidos del navegador a la API), `h1`, títulos `h2`,
  enlace `mailto`, orden de encabezados, banner, enlace del footer, sin
  desplazamiento lateral a 375/320px y caso sin JavaScript. Usa el texto
  real de la API vía el servidor (como `003`), así que solo afirma
  estructura estable (primer título, enlaces de correo), no el texto
  completo.
- **Estado de error en E2E**: no es factible sin tocar el runtime (el fetch
  ocurre en el servidor de Next, fuera del alcance de `page.route`, y la
  página se prerenderiza en el build). Se cubre a nivel unitario
  (`client.test.ts` con `httpClient` simulado, componente y página con el
  estado `error`), igual que `003`.

## R11. Rendimiento

- Sin imágenes propias; LCP = `h1` o el primer párrafo. CLS: todo el texto
  está en el HTML. Lighthouse mobile y desktop contra el build y contra
  producción (CLS ≤ 0,1).
