# Research: Página "Política de privacidad"

**Feature**: `009-politica-de-privacidad` | **Fecha**: 2026-09-24

Se reutilizan las decisiones ya probadas en `003`, `007` y `008`
(`PageContainer`, `BannerCta`, metadata estática, `serializeJsonLd`,
sitemap, E2E con guardia de llamadas a la API y caso sin JavaScript, sin
`loading.tsx`). Acá solo se documenta lo nuevo o lo que cambia. Los valores
medidos en producción están en el relevamiento (`facts.md` del scratchpad
`privacidad/`, resumido en R8).

## R1. Ruta, nombres y módulo hermano

- **Decisión**: `app/(public)/politica-de-privacidad/page.tsx` con el
  export `PrivacyPolicyPage`. La feature va en `features/privacy-policies/`
  (nombre del módulo Angular, mapeo 1:1 del Principio II). Sin
  `loading.tsx`, `error.tsx`, Server Action ni `client.ts`.
- **Hallazgo (módulo hermano)**: `terminos-y-condiciones` NO comparte módulo
  ni componente con esta ruta en Angular: son dos módulos lazy distintos
  (`front/privacy-policies` y `front/terms-conditions`), cada uno con su
  `IndexComponent`, sin parámetros ni `data` de tipo de página. Lo que sí
  comparten:
  - la misma plantilla (`section.section-legal` → wrapper → header con
    `h1` → content con `div[innerHTML]`, luego `app-banner-cta
    type="community"`);
  - el mismo bloque de estilos global (`_components.scss:179-238`, selector
    `app-terms-conditions, app-privacy-policies { .section-legal … }`);
  - el mismo patrón de `SchemaService` (`WebPage` con nombre y URL, ambas
    URLs mal escritas en Angular).

  Difieren en el origen del texto: la privacidad es fija (`data.ts`), los
  términos vienen de `GET /terms/` (`{ text }`, HTML de un editor, con
  esqueleto mientras carga).
- **Consecuencia de diseño**: como son dos módulos Angular, son dos
  features (`features/privacy-policies` ahora y `features/terms-conditions`
  en `010`); una feature no importa de otra (Principio II). La plantilla
  común, que es solo presentación y no tiene lógica de dominio, va a
  `shared/components/legal-document.tsx` (R4). Ver "Reutilización por
  `010`" en `plan.md`.
- **Alternativa descartada**: una sola `features/legal` con un parámetro de
  tipo de página. Rompe el mapeo 1:1 módulo → feature de la constitución y
  mezclaría un contenido fijo con uno remoto (caché, error, reintento) en
  la misma carpeta.

## R2. Origen del contenido: fijo en el código (sin API)

- **Hallazgo**: `PolicyService.getPolicy()` devuelve `PRIVACY_POLICY_DATA`
  de `data.ts`; el resolver resuelve `Promise.all([])`; `loading = true` se
  asigna de forma síncrona, así que el esqueleto nunca se ve. El navegador
  no hace ningún pedido a la API en esta página (medido: 0). El `innerHTML`
  que muestra producción es byte a byte el HTML de `data.ts` sin el
  atributo `style` (Angular `DomSanitizer` lo descarta).
- **Decisión**: el texto se transcribe a `features/privacy-policies/data.ts`
  como datos estructurados (R3). Sin `fetch`, caché, tag ni reintento. La
  ruta sale estática (`○`).
- **Consecuencias**: el Principio IV (unión de estados) no aplica (no hay
  datos remotos); FR-010 se cumple por construcción y el E2E lo verifica.

## R3. Forma del texto: datos estructurados en lugar de HTML

- **Hallazgo**: el HTML de Angular es un único
  `<p><span style="white-space-collapse: preserve;">…</span></p>` con 58
  `<br>` y 15 `<strong>`: introducción + 15 bloques
  `<br><br><strong>N. TÍTULO</strong><br>línea<br>línea…`. No hay enlaces,
  listas, tablas ni encabezados. Líneas por sección: 2, 1, 1, 3, 2, 2, 1, 4,
  4, 1, 1, 2, 2, 1, 1 (28) más la introducción.
- **Decisión**: `PRIVACY_POLICY: PrivacyPolicyDocument` =
  `{ intro: string; sections: readonly { title: string; paragraphs:
  readonly string[] }[] }` (15 secciones; `title` sin el prefijo "N. ", que
  se genera desde la posición, igual que `008`). Texto en UTF-8 plano, con
  las entidades ya decodificadas y sin cambiar palabras. Se renderiza con
  JSX: `p` para la introducción, `h2` por título (`"{n}. {title}"`) y un `p`
  por línea.
- **Rationale**:
  - Semántica: los 15 títulos pasan a ser `h2` (Clarificación; historia 2) y
    el orden de encabezados queda h1 → h2 → h3 (banner). Producción salta de
    h1 a h3.
  - Seguridad y simplicidad: sin `dangerouslySetInnerHTML` ni limpiador
    (React escapa el texto). No hace falta tocar `core/sanitize-rich-text.ts`.
  - Paridad: un `p` por línea se ve igual que líneas separadas por `<br>`
    (en ambos casos la última línea de cada párrafo no se justifica), los
    `p` no tienen margen (preflight de Tailwind, igual que el reset de
    Angular), y la línea en blanco de `<br><br>` se reproduce con un margen
    superior de una línea en el `h2` (R4).
- **Integridad del texto (SC-001)**: el `textContent` del contenido de
  producción, con espacios colapsados (`/\s+/g` → `" "`, `trim`), mide
  15.551 caracteres y su SHA-256 es
  `bd8efeaf6236787da4d7c0458b4ef239d446f036fac09e93ad99daf23b6279e1`.
  Como `<br>` y las etiquetas no aportan texto, concatenar sin separador
  `intro`, y por sección `"{n}. {title}"` y sus `paragraphs`, y colapsar
  espacios, debe dar el mismo hash. Lo prueban el test de datos y el test
  del componente (sobre el `textContent` renderizado).
- **Transcripción**: con un script descartable (scratchpad) que parte el
  HTML de `data.ts` por `<br><br>`/`<br>`, quita `<strong>` y decodifica
  entidades en un DOM; el hash confirma la copia.
- **Alternativas descartadas**:
  - Copiar el HTML literal y pasarlo por `sanitizeRichText` + `RichText`
    (patrón de `008`): conserva el párrafo único sin encabezados (sin
    navegación por secciones y con el salto h1 → h3 que marca Lighthouse).
  - HTML reescrito con `h2` y `sanitizeArticleHtml`: mismo resultado visual
    pero con `dangerouslySetInnerHTML` para un texto que no viene de un
    editor; los datos tipados son más simples de probar.
  - Enlazar correos y URL del texto: cambia el texto legal (Clarificación).

## R4. Plantilla compartida `LegalDocument` (`shared/`)

- **Decisión**: `shared/components/legal-document.tsx`, Server Component
  sin estado ni datos, que replica `.section-legal`:

  ```text
  section[aria-labelledby={titleId}]  pt-8 pb-8 · ≥992: pt-16 pb-16
  └── div (wrapper)                   mx-auto · ≥992: max-w-[888px]
      ├── header                      mb-6
      │   └── h1#{titleId}            28px/35.84px 500 -0.25px foreground · ≥992: 45px/52px
      └── div[data-slot=legal-body]   text-justify text-sm leading-[1.42] text-text-secondary · ≥992: leading-normal
          {children}                  [&_h2]:mt-[1lh] [&_h2]:font-bold
                                      [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-3
  ```

  Props: `{ title: string; titleId?: string; children: ReactNode }`
  (`titleId` por defecto `"legal-title"`).
- **Rationale**:
  - `shared/` es "UI reutilizable sin lógica de dominio" (Principio II): la
    plantilla no conoce el texto ni su origen.
  - La tipografía del cuerpo son los mismos valores de `RichText`
    (`body-medium` → `body-large`: 14px/19.88px → 14px/21px) aplicados al
    contenedor, así valen para los `p`/`h2` en JSX de esta feature y para
    el HTML de la API que `010` pondrá dentro con `RichText`.
  - `[&_h2]:mt-[1lh]`: una línea exacta del interlineado heredado (19.88px
    por debajo de 992px, 21px desde 992px), la línea en blanco de
    `<br><br>`. El `h2` hereda tamaño, peso base y color (preflight), así
    que solo necesita `font-bold` (700, como `strong`).
  - Los estilos de enlace son del bloque SCSS compartido (`a`: color de
    marca, subrayado, offset 3px). Esta página no tiene enlaces; se
    incluyen para `010` (sus dos `mailto:`) y se prueban por clase. `010`
    verifica el color computado en su paridad.
  - Variantes arbitrarias `min-[992px]:` únicamente (Angular `lg`).
- **Tests**: `shared/components/__tests__/legal-document.test.tsx` (h1
  único con `id`, sección nombrada por el título, `children` dentro del
  cuerpo, clases de R4).
- **Alternativa descartada**: dejar la plantilla dentro de
  `features/privacy-policies` y copiarla en `010`: duplica el SCSS
  compartido en dos lugares que tienen que coincidir al píxel.

## R5. Contenido completo sin JavaScript (lección de `007`)

- Sin `loading.tsx` ni `Suspense` en la ruta: en `007` un `Suspense` de
  página hizo que React 19.2 sacara el contenido prerenderizado a un `<div
  hidden>` detrás del esqueleto. Esta página no tiene fase de carga y su
  texto supera ese tamaño (≈16 KB).
- Toda la página es Server Component (sin `"use client"`): cero JavaScript
  propio.
- Verificación: test de sistema de archivos (no existe `loading.tsx`) y E2E
  con `javaScriptEnabled: false` (h1, 15 `h2`, último párrafo visible, sin
  `[aria-busy]`, sin `S:0`).
- Referencia: `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/loading.md`.

## R6. SEO y datos estructurados

- **Metadata** (`export const metadata`, patrón `008`): `title` "Política de
  privacidad | Pasa La Posta", la descripción de la ruta Angular,
  `alternates.canonical` `${SITE_URL}/politica-de-privacidad` y
  `openGraph` con título, descripción, `url` canónica, `siteName` "Pasa la
  Posta", `locale` "es_PE" y `type` "website". Guía:
  `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md`.
- **JSON-LD**: `features/privacy-policies/json-ld.ts#buildPrivacyPolicyJsonLd()`
  → `{"@context":"https://schema.org","@type":"WebPage","name":"Política de
  Privacidad","url":"${SITE_URL}/politica-de-privacidad","publisher":
  {"@type":"Organization","name":"Pasa la Posta","url": SITE_URL}}`,
  serializado con `core/json-ld.ts#serializeJsonLd`. Mismo patrón que
  `buildSocialSupportJsonLd` (`007`). Corrige la URL de producción
  (`/politica-privacidad`, inexistente). Valor: bajo pero real (identifica
  la página y su editor); costo mínimo. Guía:
  `node_modules/next/dist/docs/01-app/02-guides/json-ld.md`.
- **Sitemap**: `/politica-de-privacidad` con `changeFrequency: "yearly"` y
  `priority: 0.3` (texto legal que casi no cambia; las páginas de contenido
  usan `monthly`/`0.5`). Guía:
  `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/sitemap.md`.
- Indexable (sin `robots` propio), como producción.

## R7. Composición

- `PrivacyPolicySection` (Server Component, feature):
  `<LegalDocument title={PRIVACY_POLICY_TITLE} titleId="privacy-policy-title">`
  con `p` (intro) y, por sección, `h2` + `p` por línea. Sin clases propias
  de tipografía (las pone `LegalDocument`).
- Página: `PageContainer` > script JSON-LD + `PrivacyPolicySection` +
  `BannerCta variant="community"`. `PageContainer` = `%section__wrapper`
  (16/24/48px, máx. 1440px), igual que en `008`.
- `shared/` y `core/`: solo se agrega `legal-document.tsx`; nada existente
  cambia (FR-013).

## R8. Paridad y medición (resumen del relevamiento)

- **Método**: el de `003`/`007`/`008` (`getBoundingClientRect` +
  `getComputedStyle`) a 1440, 1024, 768 y 375px; posiciones relativas al
  inicio de la sección (el header del layout difiere). Tolerancia 4px.
  Abortar todo pedido no-GET a la API. Harness base:
  `privacidad/capture.cjs` (acepta URL y prefijo; para local hay que mapear
  los selectores `.section-legal*` a `section[aria-labelledby]`, `h1`,
  `[data-slot=legal-body]`, `h2`).
- **Referencias medidas en producción** (y relativa al inicio de la sección):

| Bloque | 1440 | 1024 | 768 | 375 |
|---|---|---|---|---|
| Sección (alto, pt/pb) | 3553, 64/64 | 3553, 64/64 | 3876.3, 32/32 | 7191.5, 32/32 |
| Wrapper (x, ancho) | 276, 888 | 68, 888 | 24, 720 | 16, 343 |
| `h1` (alto, fuente) | 104 (2 líneas), 45/52 | 104, 45/52 | 71.7 (2), 28/35.84 | 107.5 (3), 28/35.84 |
| Cuerpo (y, alto) | 192, 3297 | 192, 3297 | 127.7, 3716.6 | 163.5, 6996 |
| Título sección 1 (y) | 362 | 362 | 327.4 | 542.2 |
| Título sección 15 (y) | 3428 | 3428 | 3765.8 | 7041.3 |
| Banner comunidad (y, alto) | 3553, 389 | 3553, 462 | 3876.3, 303.7 | 7191.5, 363.6 |

- Tipografía: Rubik; `h1` `#23252e` 500, tracking -0.25px en todos los
  anchos; texto `#545c75` 14px, 19.88px (<992) / 21px (≥992), justificado;
  títulos de sección 700 en el mismo color.
- Nota: el `strong` de producción es inline (su caja mide 17px de alto);
  se compara la `y` del `h2` con la del `strong` (±4px) y la `y` de la
  línea siguiente.

## R9. Pruebas

- Unitarias (Vitest + RTL, test primero): datos (15 secciones, títulos en
  orden, 28 párrafos, hash de texto), `LegalDocument`,
  `PrivacyPolicySection` (h1, 15 h2, hash del texto renderizado),
  `buildPrivacyPolicyJsonLd`, metadata, página (JSON-LD, `BannerCta`, sin
  `loading.tsx`) y sitemap.
- E2E `e2e/politica-de-privacidad.spec.ts` con `afterEach` que falla ante
  cualquier pedido del navegador a `api.pasalaposta.com`, caso sin
  JavaScript, orden de encabezados, enlace del footer y sin desplazamiento
  lateral a 375px.

## R10. Rendimiento

- Sin imágenes propias ni JavaScript propio; LCP = `h1` o el primer
  párrafo. CLS: todo el contenido está en el HTML, sin fuentes ni imágenes
  que lo desplacen (la fuente es la de `next/font` del layout).
- Lighthouse mobile y desktop contra el build y contra producción, como
  `008` T033.
