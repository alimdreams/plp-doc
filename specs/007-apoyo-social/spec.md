# Especificación de Feature: Página "Apoyo social"

**Feature Branch**: `007-apoyo-social`

**Creado**: 2026-09-24

**Estado**: Borrador

**Input**: Migrar la página "Apoyo social" (ruta `/apoyo-social`) desde el
módulo Angular
`/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/app/main/modules/front/social-support`
a Next.js, con paridad visual y funcional contra producción
(`https://www.pasalaposta.com/apoyo-social`). Es una página de contenido:
banner con el lema de la marca, un bloque "Apoyo social" con texto e imagen,
la grilla de iniciativas sociales (videos y artículos) que se abren en un
modal, y el banner de comunidad de WhatsApp.

El comportamiento se tomó del código Angular real y de producción
(relevamiento del 2026-09-24):
- `index.component.{html,ts,scss}`, `index.model.ts`, `index.service.ts` y
  el modal `components/modal`.
- Los componentes compartidos `app-caption-with-text`,
  `app-social-support-card`, `app-player` y `app-banner-cta`
  (`type="community"`).
- Los estilos globales `.social-hero`, `.section-videos` y
  `.social-support-modal` de `@core/scss/base/_components.scss`.
- `SchemaService.addSocialSupportSchema()` y la ruta en
  `app-routing.module.ts`.
- El payload real de producción `GET {API}/social-support/1/` (24
  iniciativas: 18 videos y 6 artículos).

## Clarifications

### Session 2026-09-24 (decisiones delegadas)

El usuario delegó todas las decisiones; se registran acá y son finales.

- Heredadas de features anteriores (aplican a todas):
  - La paridad se compara contra producción.
  - El servidor llama directo a `api.pasalaposta.com`; el navegador nunca
    lo hace (CORS).
  - La ruta va en español (`/apoyo-social`) y los identificadores de código
    y la carpeta de feature en inglés (`features/social-support`).
- ¿Carrusel o grilla? → Grilla, como producción: columnas de 310px como
  mínimo que se reparten el ancho (4 a 1440px, 2 a 1024px y 768px, 1 a
  375px). No es el carrusel de "Cómo participar".
- ¿En qué orden van las iniciativas? → Todas juntas (artículos y videos),
  de la fecha de publicación más reciente a la más antigua. Ante fechas
  iguales se conserva el orden del backend: primero los artículos, después
  los videos. Las iniciativas con fecha inválida van al final.
- ¿Cuándo una iniciativa es "video"? → Cuando su URL es un video de YouTube
  válido. Si no, es "artículo". Angular solo mira si la URL no está vacía;
  el resultado es el mismo con los datos actuales.
- ¿Qué muestra el modal de un artículo? → Lo mismo que producción: título y
  descripción, sin imagen. Angular intentó mostrar una foto del artículo,
  pero ese código nunca se ejecuta; la foto (`photo`) no se muestra.
- ¿Cómo se ve el modal? → Igual que el de producción (medido a 1440, 1024,
  768 y 375px):
  - fondo negro al 60% y sombra de elevación;
  - 650px de ancho con máximo 80% del viewport y radio de 12px;
  - pantalla completa por debajo de 576px;
  - 16px de padding (24px desde 992px);
  - título de 18px medium con 15px a la derecha y 20px abajo, e ícono de
    cerrar de 24px;
  - video de 350px de alto;
  - alto máximo del 85% del viewport, con scroll interno cuando la
    descripción es larga.
- ¿Qué formato se conserva en las descripciones? → El que producción
  muestra: párrafos, bloques, subtítulos (`h4`), negritas, links (misma
  pestaña) y los emojis que vienen como imagen (cada uno en su propia línea,
  como en producción). Se descartan estilos en línea y todo lo que pueda
  ejecutar código.
- ¿Qué pasa si no hay iniciativas? → La sección "Nuestra labor social en
  Pasa La Posta" no se muestra (ni título ni grilla). Producción muestra el
  título fijo sobre una grilla vacía; se descarta porque deja un título sin
  contenido (mismo criterio que "Quizás te interese" en `004`).
- ¿Y si una iniciativa no tiene título? → No se muestra: sería una tarjeta
  sin nombre accesible. Sin miniatura se usa la imagen genérica de
  producción (`video-1.png`). Sin fecha válida se omite la línea de fecha.
- ¿Qué encabezado principal tiene la página? → El lema del banner ("PASA LA
  POSTA" / "UNA MARCA CON PROPÓSITO"), igual que producción, superpuesto al
  banner desde 992px. Mejora: por debajo de 992px producción lo oculta del
  todo y la página queda sin encabezado principal; acá queda oculto a la
  vista pero disponible para lectores de pantalla y buscadores.
- ¿Qué metadatos se corrigen? → Producción declara la canónica y el Open
  Graph del home. Se usa la canónica propia
  (`https://www.pasalaposta.com/apoyo-social`) y un Open Graph propio con el
  título y la descripción de la página.
- ¿Se migran los datos estructurados? → Sí, con una corrección: producción
  declara la página como una segunda "organización" llamada "Apoyo Social –
  Pasa la Posta", lo que confunde a los buscadores sobre la identidad de la
  empresa. Se declara como página web ("Apoyo Social – Pasa la Posta", la
  misma URL y descripción) publicada por la organización Pasa la Posta.
- ¿Qué pasa si el backend falla? → Error explícito con reintento (mejora
  sobre el esqueleto infinito de Angular), como en `003`/`004`.

## Escenarios de Usuario y Pruebas *(obligatorio)*

### Historia de Usuario 1 - Conocer el compromiso social de la marca (Prioridad: P1)

Un visitante (con o sin sesión) entra a `/apoyo-social` desde el menú, el
footer o los accesos de contacto, y ve:
- Un banner con el lema "PASA LA POSTA / UNA MARCA CON PROPÓSITO".
- El bloque "Apoyo social": un texto que explica las actividades de labor
  social (con el correo de contacto) y una foto en escritorio.
- El banner de comunidad de WhatsApp antes del footer.

**Por qué esta prioridad**: es el mensaje principal de la página; sin él la
página no cumple su propósito.

**Prueba Independiente**: abrir `/apoyo-social` con la API respondiendo y
leer el banner y el bloque "Apoyo social" en escritorio y mobile.

**Escenarios de Aceptación**:

1. **Dado** que el backend devuelve el contenido, **Cuando** el visitante
   abre la página en escritorio (992px o más), **Entonces** ve:
   - el banner de escritorio (`banner_image`) con el lema en dos líneas
     blancas en mayúsculas, superpuesto a la izquierda y centrado en
     vertical;
   - debajo, el título "Apoyo social" (`post_title`) y el texto
     (`post_description`) a la izquierda, y la foto (`post_photo`) a la
     derecha.
2. **Dado** un viewport de menos de 992px, **Entonces** ve el banner mobile
   (`banner_image_mobile`) sin el lema visible, y el bloque "Apoyo social"
   solo con título y texto, sin la foto.
3. **Dado** la página cargada, **Entonces** antes del footer se ve el banner
   de comunidad de WhatsApp, idéntico al de `/quienes-somos`.
4. **Dado** que el backend falla, **Entonces** la página muestra un error
   comprensible con un botón "Reintentar", y el banner de comunidad se sigue
   viendo.
5. **Dado** que el contenido todavía se está obteniendo, **Entonces** se ven
   esqueletos con la forma del banner, del bloque "Apoyo social" y de 4
   tarjetas, sin saltos de diseño al llegar el contenido.

---

### Historia de Usuario 2 - Explorar las iniciativas sociales (Prioridad: P2)

Bajo el título "Nuestra labor social en Pasa La Posta" y su bajada, el
visitante ve una grilla con todas las iniciativas (videos y artículos),
de la más reciente a la más antigua.

**Por qué esta prioridad**: muestra la evidencia concreta de la labor
social; es el bloque más grande de la página, pero depende del mensaje de la
Historia 1 para tener sentido.

**Prueba Independiente**: abrir la página y comparar la grilla con el
payload: cantidad, orden, títulos, fechas e íconos.

**Escenarios de Aceptación**:

1. **Dado** que el backend devuelve 6 artículos y 18 videos, **Entonces** la
   grilla muestra 24 tarjetas ordenadas por fecha de publicación
   descendente, con los empates en el orden del backend (primero artículos,
   después videos).
2. **Dado** una tarjeta, **Entonces** muestra:
   - la miniatura de la iniciativa (o la imagen genérica si no tiene);
   - un ícono de reproducción si es un video, o un ícono de expandir si es
     un artículo;
   - el título, recortado a 2 líneas;
   - "Fecha de publicación: dd/MM/aaaa".
3. **Dado** el ancho del viewport, **Entonces** la grilla muestra 4 columnas
   a 1440px, 2 a 1024px y 768px, y 1 a 375px, con 24px entre columnas y
   32px entre filas.
4. **Dado** que el backend no devuelve iniciativas, **Entonces** la sección
   completa (título, bajada y grilla) no se muestra y el resto de la página
   sí.

---

### Historia de Usuario 3 - Ver el detalle de una iniciativa (Prioridad: P2)

Al pulsar una tarjeta se abre un modal con el título de la iniciativa, el
video (si es un video) y su descripción completa.

**Por qué esta prioridad**: es la única forma de ver los videos y de leer
el relato de cada donación.

**Prueba Independiente**: abrir un video y un artículo desde la grilla,
reproducir el video, recorrer la descripción y cerrar el modal de las tres
formas.

**Escenarios de Aceptación**:

1. **Dado** una tarjeta de video, **Cuando** el visitante la pulsa (con
   mouse o con teclado), **Entonces** se abre un modal con el título, el
   video de YouTube incrustado sin reproducción automática y, debajo, la
   descripción con formato.
2. **Dado** una tarjeta de artículo, **Cuando** el visitante la pulsa,
   **Entonces** el modal muestra el título y la descripción, sin
   reproductor ni imagen.
3. **Dado** una descripción más alta que el modal, **Entonces** el contenido
   se desplaza dentro del modal y el título queda visible arriba.
4. **Dado** el modal abierto, **Cuando** el visitante pulsa el botón de
   cerrar, pulsa fuera del modal o presiona Escape, **Entonces** el modal se
   cierra, el video deja de reproducirse y el foco vuelve a la tarjeta.
5. **Dado** un viewport de menos de 576px, **Entonces** el modal ocupa la
   pantalla completa.
6. **Dado** un link dentro de la descripción, **Cuando** el visitante lo
   pulsa, **Entonces** se abre en la misma pestaña, como en producción.

---

### Historia de Usuario 4 - Encontrar la página desde buscadores y redes (Prioridad: P3)

**Por qué esta prioridad**: requisito constitucional (Principio IX), y
corrige los metadatos que producción copia del home.

**Prueba Independiente**: inspeccionar el HTML servido sin JavaScript.

**Escenarios de Aceptación**:

1. **Dado** que se solicita `/apoyo-social`, **Entonces** la página
   declara:
   - el título "Apoyo Social | Pasa La Posta";
   - la descripción "Subasta online en Perú de carros, camiones, chatarra,
     maquinaria pesada, etc.";
   - la canónica `https://www.pasalaposta.com/apoyo-social`;
   - Open Graph con ese mismo título, descripción y URL.
2. **Dado** el mismo HTML, **Entonces** el lema del banner, el texto de
   "Apoyo social" y los títulos de todas las iniciativas ya están en la
   respuesta inicial, sin depender de JavaScript.
3. **Dado** el mismo HTML, **Entonces** incluye los datos estructurados de
   la página (ver Clarifications).
4. **Dado** el sitemap del sitio, **Entonces** incluye `/apoyo-social`.

---

### Casos Límite

- **Error del backend**: error explícito con opción de reintentar, en lugar
  del esqueleto infinito de Angular. Se mantienen el layout, el banner de
  comunidad, los metadatos y los datos estructurados. El reintento nunca
  llama a la API desde el navegador.
- **Contenido vacío** (sin banner, lema, título, texto, foto ni
  iniciativas): solo se ve el banner de comunidad.
- **Falta el banner mobile o el de escritorio**: se usa el otro. Si faltan
  los dos, no se muestra el banner; el lema sigue presente como encabezado
  principal, oculto a la vista.
- **Falta una de las dos líneas del lema**: se muestra solo la que existe.
  Si faltan las dos, la página no tiene lema; el título "Apoyo social"
  sigue siendo un subtítulo.
- **Falta la foto de "Apoyo social"**: el texto ocupa todo el ancho.
- **Faltan título y texto de "Apoyo social"** (y la foto): el bloque no se
  muestra.
- **HTML del backend** (texto de "Apoyo social" y descripciones): se limpia
  de scripts, manejadores de eventos, `iframe`, estilos en línea y URLs
  peligrosas. Las imágenes solo se aceptan con URL `https`. Los links llevan
  siempre `rel="noopener noreferrer"`.
- **Iniciativa sin título**: no se muestra.
- **Iniciativa sin miniatura**: usa la imagen genérica de producción.
- **URL de video inválida o de otro proveedor**: la iniciativa se trata como
  artículo (ícono de expandir, sin reproductor).
- **Formatos de URL de YouTube**: `youtu.be/ID`, `watch?v=ID` (con
  parámetros extra como `&t=12s`), `embed/ID`, `shorts/ID` o un ID de 11
  caracteres suelto; se ignora `?si=...`.
- **Fecha de publicación inválida o ausente**: no se muestra la línea de
  fecha y la iniciativa va al final de la grilla.
- **Descripción vacía**: el modal muestra solo el título (y el video, si
  tiene).
- **Listas de iniciativas ausentes o que no son listas**: se tratan como
  vacías, sin invalidar el resto de la página.
- **Campos del payload sin uso**: `page_title`, `register`,
  `slider*[].photo` y `slider*[].created_at` llegan del backend, pero
  producción no los muestra; tampoco se muestran acá.

## Requisitos *(obligatorio)*

### Requisitos Funcionales

- **FR-001**: El sistema DEBE servir la página en la ruta pública
  `/apoyo-social`, accesible sin sesión. Los enlaces existentes del menú,
  del footer y de los accesos de contacto ya apuntan a esa ruta.
- **FR-002**: El sistema DEBE obtener el contenido del recurso
  "social-support" del backend (registro 1) del lado del servidor. Ninguna
  llamada del navegador DEBE ir directo a `api.pasalaposta.com`.
- **FR-003**: La página DEBE mostrar un banner que use la imagen de
  escritorio desde 992px y la mobile por debajo, descargando solo la imagen
  del viewport activo, con las reglas de los Casos Límite.
- **FR-004**: La página DEBE mostrar el lema (`banner_title` y
  `banner_sub_title`) como su único encabezado principal: visible sobre el
  banner desde 992px y oculto a la vista, pero accesible, por debajo.
- **FR-005**: La página DEBE mostrar el bloque "Apoyo social" con
  `post_title` como subtítulo, `post_description` como texto con formato y
  `post_photo` a la derecha desde 992px (oculta por debajo).
- **FR-006**: La página DEBE mostrar la sección "Nuestra labor social en
  Pasa La Posta" con su bajada fija ("Lleva tu negocio más lejos con
  nuestras subastas online. Conecta con más compradores y amplía tus
  oportunidades de venta.") y la grilla de iniciativas, con el contenido,
  el orden y las columnas de la Historia 2.
- **FR-007**: Cada tarjeta DEBE poder activarse con mouse y teclado, tener
  como nombre accesible el título de la iniciativa y distinguir video de
  artículo por su ícono.
- **FR-008**: Al activar una tarjeta, la página DEBE abrir un modal
  accesible con el título, el video incrustado (solo si es un video) y la
  descripción.
  - Se cierra con el botón de cerrar, con Escape o pulsando fuera (por
    debajo de 576px el modal ocupa toda la pantalla y no hay área exterior:
    quedan el botón y Escape).
  - Al cerrarse, el video se detiene.
  - Mientras está abierto, el foco queda dentro del modal y, al cerrarlo,
    vuelve a la tarjeta.
  - Su aspecto DEBE coincidir con producción (ver Clarifications).
- **FR-009**: La página DEBE mostrar el banner de comunidad de WhatsApp
  antes del footer, reutilizando el de `003-quienes-somos`, en todos los
  estados (éxito, vacío y error).
- **FR-010**: El texto con formato del backend DEBE limpiarse según los
  Casos Límite y mostrarse con la tipografía del sitio. El texto de "Apoyo
  social" conserva el formato permitido en `003`/`004`; las descripciones
  del modal además conservan bloques, subtítulos e imágenes `https`.
- **FR-011**: Mientras carga, la página DEBE mostrar esqueletos con la forma
  de cada bloque (Historia 1, escenario 5). Si falla, DEBE mostrar un error
  explícito con reintento (Historia 1, escenario 4).
- **FR-012**: La página DEBE declarar título, descripción, canónica propia y
  Open Graph propio (Historia 4), y la ruta DEBE figurar en el sitemap.
- **FR-013**: La página DEBE incluir datos estructurados de página web
  publicada por la organización Pasa la Posta (ver Clarifications), en
  todos los estados.
- **FR-014**: Las medidas, colores, tipografías y espaciados visibles DEBEN
  coincidir con `https://www.pasalaposta.com/apoyo-social` a 1440, 1024, 768
  y 375px, incluido el modal abierto (video y artículo).
- **FR-015**: Las páginas ya migradas que comparten piezas con esta
  (`/quienes-somos` y `/como-participar`) DEBEN seguir viéndose y
  funcionando igual.

### Entidades Clave

- **Contenido "Apoyo social"**: banner de escritorio, banner mobile, lema
  (dos líneas), título, texto con formato, foto y lista de iniciativas.
- **Iniciativa social**: título, miniatura, fecha de publicación, tipo
  (video o artículo), video de YouTube (solo si es video) y descripción con
  formato. Proviene de dos listas del backend que se unen y ordenan.
- **Banner CTA community**: contenido fijo, ya existente.

## Criterios de Éxito *(obligatorio)*

### Resultados Medibles

- **SC-001**: El 100% del contenido que producción muestra desde el payload
  aparece en `/apoyo-social` con el mismo orden y jerarquía (incluidas las
  24 tarjetas en el orden de producción).
- **SC-002**: En comparación lado a lado con producción a 1440, 1024, 768 y
  375px, las diferencias de posición y tamaño de cada bloque (y del modal
  abierto) son de 4px o menos.
- **SC-003**: El 100% de las tarjetas abren el detalle de su propia
  iniciativa, y el 100% de los cierres detienen la reproducción.
- **SC-004**: Con el backend caído, el 100% de las cargas muestran un error
  comprensible en vez de un esqueleto indefinido.
- **SC-005**: Una auditoría SEO de la página no reporta faltantes de título,
  descripción, canónica ni Open Graph, y la canónica y el Open Graph apuntan
  a `/apoyo-social`, no al home.
- **SC-006**: Ningún contenido HTML del backend puede ejecutar código en el
  navegador del visitante.
- **SC-007**: El paso de esqueleto a contenido no produce saltos de diseño
  perceptibles (desplazamiento acumulado de 0,1 o menos).
- **SC-008**: `/quienes-somos` y `/como-participar` no muestran diferencias
  visuales ni de comportamiento después de esta feature.

## Supuestos

- El endpoint de producción es `social-support/1/` (el mismo que Angular) y
  mantiene los campos observados el 2026-09-24.
- La fecha de publicación (`published`, "AAAA-MM-DD") se muestra en formato
  dd/MM/aaaa sin conversión de zona horaria, igual que producción.
- La imagen genérica de las tarjetas sin miniatura es la `video-1.png` de
  Angular, la misma que ya usa `/como-participar`.
- La barra de countdown comentada en la plantilla Angular y los datos de
  ejemplo de `data.ts` no se migran.
- No hay diferencias de contenido entre visitantes con y sin sesión.
- El título y la descripción de la página son los de la ruta Angular (la
  descripción es la genérica que comparten las páginas de contenido).
- Las miniaturas y fotos se sirven desde el almacenamiento público del
  backend, como en producción.

## Change log

- **2026-11-27** (owner): The shared animated accent bar (`shared/lib/accent-bar.ts`) is absolutely positioned over the card's top edge (`absolute inset-x-0 top-0 z-10`, `pointer-events-none`), so growing from 3 to 5 px on hover no longer pushes the content and the card keeps its height ("el borde animado que aparece en la parte superior debe ser con posición absoluta para que cuando se aplique el hover no se hinche la tarjeta"). Every card using it is `relative` (the auction card gained it). Files: shared/lib/accent-bar.ts, features/auctions/components/auction-card.tsx, features/blog/components/post-header.tsx, shared/lib/__tests__/accent-bar.test.ts.
- **2026-11-27** (owner): The initiative dialog is redesigned ("mejorar también el modal de las tarjetas de nuestra labor social"): a 720 px card (`rounded-3xl`, soft deep shadow) with the shared animated accent bar, a fixed header holding the bold title, the date (light-blue pill with calendar) and kind (gradient pill with play/document icon) pills and a 40 px close button, and a scrolling body with the YouTube player in a rounded 16:9 frame followed by the description (16 px, relaxed leading, left-aligned, paragraph spacing, bold subtitles). Below 768px it is a bottom sheet (92dvh, rounded top). Articles no longer render the empty player block. Focus trap, Escape/outside close and unmount-on-close are unchanged. Files: features/social-support/components/support-item-dialog.tsx, features/social-support/__tests__/support-item-dialog.test.tsx.
- **2026-11-27** (owner): The "Escríbenos" button is removed too ("elimina el botón escríbenos también"); the contact email stays inside the CMS text. Files: features/social-support/components/support-intro.tsx, features/social-support/__tests__/support-intro.test.tsx.
- **2026-11-27** (owner): The "Labor social" eyebrow pill and the mail icon of "Escríbenos" are removed ("no colocar el ícono de escríbenos ni el tag de labor social"); the button stays as text only. Files: features/social-support/components/support-intro.tsx, features/social-support/__tests__/support-intro.test.tsx.
- **2026-11-27** (owner): The "Apoyo social" block after the hero is redesigned ("esta es la segunda sección, también puedes mejorar"): full container width (the 50/114 px side paddings are gone), a "Labor social" eyebrow pill (lime → light-blue gradient with a heart-handshake icon), a bold title (28/36 px), the CMS text left-aligned at 16 px with relaxed leading, and a "Escríbenos" primary button that mails the first address found in the text (no button without one). The photo sits on an offset lime → light-blue frame with a soft shadow and now also shows below 992px, stacked under the text (still lazy). Files: features/social-support/components/support-intro.tsx, features/social-support/__tests__/support-intro.test.tsx.
- **2026-11-27** (owner): The `MediaCard` pills no longer cover the thumbnail, since many thumbnails are designed artwork with text ("hay que plantear otra distribución porque como las imágenes tienen un diseño los tags tapan la imagen"): the image is clean, and a meta row under it holds the date (light-blue pill with a calendar icon) on the left and the kind (gradient pill with its icon) on the right, above the bold title. Files: shared/components/media-card.tsx, shared/components/__tests__/media-card.test.tsx.
- **2026-11-27** (owner): The shared `MediaCard` ("Nuestra labor social en Pasa La Posta" grid and the "Quizás te interese" carousel) takes the blog and auction card look ("en apoyo-social también mejora los cards"): a `rounded-3xl` card with a soft `border-line` frame and diffuse shadow (deeper on hover), the shared animated accent bar on top, a full-bleed 1.75 image, the publication date as a white pill with a calendar icon at the image's bottom-left (the time keeps "Fecha de publicación: …" as its accessible name), the kind ("Video"/"Artículo" with its icon) as a gradient pill at the bottom-right, and a bold, left-aligned, two-line title in a padded body. The whole card stays clickable through the title button's overlay. Files: shared/components/media-card.tsx, shared/components/__tests__/media-card.test.tsx.
- **2026-11-25** (owner): Modern Web Guidance legacy-scan refactor, no behaviour change: the social support sort uses toSorted() instead of an in-place sort. Commit 49b3878. Files: features/social-support/lib/sort-items.ts.
