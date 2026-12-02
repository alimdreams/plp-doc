# Research: Página "Cómo participar"

**Feature**: `004-como-participar` | **Fecha**: 2026-09-23

Se reutilizan las decisiones ya probadas en `003-quienes-somos` (research.md
R2, R3, R7, R8, R9). Acá solo se documenta lo nuevo o lo que cambia.

## R1. Ruta y nombres

- **Decisión**: `app/(public)/como-participar/page.tsx` y `loading.tsx`, con
  los exports `ParticipatePage` y `ParticipateLoading`. La feature va en
  `features/participate/`.
- **Rationale**: la ruta va en español y los identificadores en inglés
  (Clarificación heredada de 003).

## R2. Datos, caché y reintento (igual que 003)

- **Decisión**:
  - `fetchParticipateContent()` llama `GET /how-to-take-part/1/` desde el
    servidor, con `revalidate: 3600` y la tag `participate-content`.
  - El reintento es la Server Action `retryParticipateContent()`, que llama
    `updateTag("participate-content")`, y después `router.refresh()`.
- **Rationale**: la ruta también será estática (no usa APIs dinámicas). Es
  el mismo problema de caché de error resuelto en 003 R3.

## R3. Promover lo compartido de 003 a `shared/` y `core/`

Tres piezas de `features/about` ahora las necesita una segunda feature. El
Principio II prohíbe importar internos de otra feature, así que se mueven:

| Pieza | De | A | Motivo |
|---|---|---|---|
| `sanitizeRichText` | `features/about/lib/` | `core/sanitize-rich-text.ts` | Utilidad sin UI ni dominio |
| `RichText` | `features/about/components/` | `shared/components/rich-text.tsx` | UI sin dominio |
| `AboutHero` (picture) | `features/about/components/` | `shared/components/page-banner.tsx` (`PageBanner`) | Mismo banner con corte en 992px |
| `AboutRetryButton` | `features/about/components/` | `shared/components/retry-button.tsx` (`RetryButton`) | Recibe la Server Action como prop |

- **`RetryButton`**: recibe `onRetry: () => Promise<void>`. Pasar una
  Server Action como prop de un Server Component a un Client Component está
  soportado. Cada feature conserva su propia action y su propia tag.
- **`features/about`** se actualiza para usar las piezas movidas. Sus tests
  se mueven junto con cada pieza; la API pública de `@features/about` no
  cambia.
- **Alternativa descartada**: duplicar el código en `participate`. Deja dos
  limpiadores de HTML que tienden a divergir, justo en la pieza de seguridad
  (SC-007).

## R4. El limpiador de HTML conserva `target="_blank"`

- **Hallazgo**: los links "Ver video" de `post_description` llevan
  `target="_blank"`, y el `DomSanitizer` de Angular conserva `target`. El
  limpiador de 003 lo elimina porque solo permite `href` y `rel`.
- **Decisión**:
  - Permitir `target` en `a`, pero solo con el valor `_blank`. Cualquier
    otro valor se descarta en `transformTags`.
  - `rel="noopener noreferrer"` sigue siendo obligatorio en todo link.
- **Efecto en 003**: ninguno, porque el contenido de "Quiénes somos" no
  tiene links. Se agregan tests para ambos casos.

## R5. División en pasos

- **Decisión**: `splitSteps(html)` en `features/participate/lib/`:
  1. Limpia el HTML con `sanitizeRichText`.
  2. Extrae el contenido de cada `<p>…</p>`.
  3. Descarta los párrafos vacíos, es decir sin texto después de quitar
     `&nbsp;`, espacios y etiquetas.
  4. Devuelve como máximo 3 pasos.
- **Rationale**: reproduce el `split('<p>')` de Angular, pero sin romperse
  con atributos en `<p>` ni con párrafos vacíos (Casos Límite). Corre en el
  servidor, así que el texto del primer paso ya viene en el HTML inicial
  (Historia 4).

## R6. Pestañas de pasos

- **Decisión**: Client Component `StepTabs` sobre `components/ui/tabs.tsx`
  (shadcn, base-ui). Recibe los pasos ya limpios desde el servidor; el
  cambio de pestaña es estado local, sin pedidos de red (SC-003).
- **Rationale**: base-ui aporta los roles ARIA `tablist`/`tab`/`tabpanel`,
  la navegación con flechas y `aria-selected` (FR-005). El estilo se
  sobreescribe para igualar `ngx-tabs` de producción (se mide en
  implementación).
- **Detalle del contenido**: el párrafo del paso es un flex en columna con
  32px de separación. El link "Ver video" se ve como botón píldora
  (`btn-secondary`), según el SCSS de Angular.

## R7. Video de YouTube

- **Decisión**:
  - `core/youtube.ts#extractYoutubeId(value)` porta el regex de
    `AppUtils.getYoutubeID`. Acepta `youtu.be/ID`, `watch?v=ID`, `embed/ID`
    o un ID suelto de 11 caracteres, e ignora `?si=`. Devuelve `null` si no
    hay un ID válido.
  - `shared/components/youtube-embed.tsx` es un `<iframe>` de
    `https://www.youtube.com/embed/{id}` con `title` accesible y
    `allowFullScreen`, sin autoplay.
- **Rationale**: Angular usa `@angular/youtube-player`, que carga la IFrame
  API. Para paridad visual alcanza el embed estándar, que no necesita
  script global (Principio VI) y funciona como Server Component.
- **Medidas**: el iframe usa `aspect-[0.79]` en mobile y en ≥992px, con
  radio de 12.7px en mobile y 16px en ≥992px (SCSS). Entre 576 y 991px se
  mide en producción.
- **Alternativa**: `lite-youtube-embed`, una fachada con miniatura. Mejora
  el LCP, pero cambia la paridad visual; se deja como posible mejora.

## R8. Modal de video

- **Decisión**: agregar el componente shadcn `dialog` (estilo base-nova,
  sobre `@base-ui/react/dialog`, ya instalado) en `components/ui/dialog.tsx`,
  y usarlo en el Client Component `VideoDialog`.
- **Rationale**:
  - base-ui aporta foco atrapado, cierre con Escape y con clic afuera, y
    devolución del foco (FR-009).
  - El contenido del diálogo se desmonta al cerrar, así que el `<iframe>`
    desaparece y el video se detiene (SC-004).
- **Medidas**: el diálogo mide 750px de ancho con `max-width: 95vw`, y el
  reproductor 350px de alto (componente modal de Angular).

## R9. Carrusel "Quizás te interese"

- **Decisión**: Client Component `VideoCarousel` con `swiper/react`, que ya
  usa `features/home`. Configuración portada de `socialSwiperConfig`:
  - `slidesPerView: "auto"` en mobile, 2 desde 768px, 3 desde 992px y 4
    desde 1200px;
  - `spaceBetween: 24`;
  - paginación clicable y `a11y` activo.
- **Tarjeta**: `VideoCard`, un botón accesible con:
  - una miniatura fija que alterna `video-1.png` y `video-2.png` por índice,
    copiadas a `public/images/participate/`;
  - el ícono de reproducción (SVG de Angular);
  - el título con `line-clamp-2`;
  - "Fecha de publicación: dd/MM/aaaa".
- **Fecha**: `formatPublicationDate(iso)` toma la parte `YYYY-MM-DD` del
  string y la reordena, sin `new Date()`, para no depender de la zona
  horaria (Supuestos).
- **Filtrado**: los videos sin ID de YouTube válido se descartan en el
  mapper. Si no queda ninguno, la sección no se renderiza.

## R10. Banner CTA variante `secondary`

- **Decisión**: agregar `secondary` a `CONTENT_BY_VARIANT` en
  `shared/components/banner-cta.tsx`:
  - **Contenido**: "Respondemos tus dudas", el subtítulo de preguntas
    frecuentes, el botón "Preguntas frecuentes" hacia
    `/preguntas-frecuentes` y `target` `_self`. Es un link interno, con
    `next/link`.
  - **Colores**: fondo `--bg-brand2` (#3773fa); título y subtítulo blancos;
    botón con fondo lima (`--bg-primary`) y texto oscuro.
  - **Imagen**: sin imagen. Angular no pasa `imageUrl`; se confirma en
    producción.
- **Token nuevo**: `--brand-2: #3773fa` en `app/globals.css`, desde
  `_vars.scss`.

## R11. SEO

- **Decisión**:
  - Metadata con el título "Como participar | Pasa La Posta", la misma
    descripción de la ruta Angular, la canónica `${SITE_URL}/como-participar`
    y Open Graph.
  - Entrada `/como-participar` en `app/sitemap.ts`.
  - Sin JSON-LD, según Supuestos de la spec.

## R12. Paridad y medición

- Mismo método que 003: `getBoundingClientRect` y `getComputedStyle`
  contra producción a 1440, 1024 y 375px, en tamaños y posiciones.
- **Medidas conocidas del SCSS**:
  - **Sección de pasos**: padding vertical de 16px, y 56px en ≥992px;
    `padding-inline` de 162px en ≥1200px.
  - **Columnas**: gap de 50px en ≥992px y 138px en ≥1200px; columna
    izquierda al 49%.
  - **`h1`**: `headline-medium`, y `headline-large` en ≥992px.
  - **Subtítulo**: `body-medium`, `body-large` en ≥992px, con 32px de
    padding abajo.
- **Por medir en vivo**: los estilos de `ngx-tabs`, `.videos-social` y
  `btn-secondary`, que son SCSS globales.
