# Especificación de Feature: Página "Cómo participar"

**Feature Branch**: `004-como-participar`

**Creado**: 2026-09-23

**Estado**: Borrador

**Input**: Migrar la página "Cómo participar" (ruta `/como-participar`) desde
el módulo Angular
`/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/app/main/modules/front/participate`
a Next.js, con paridad visual y funcional contra producción
(`https://www.pasalaposta.com/como-participar`). Reutiliza el layout
compartido de `002-layout-compartido` y los componentes compartidos de
`003-quienes-somos`, e incluye metadata SEO.

El comportamiento se tomó del código Angular real:
- `index.component.{html,ts,scss}`, `data.ts`, `index.model.ts` e
  `index.service.ts`.
- El modal `components/modal`.
- Los componentes `app-player` (YouTube), `app-social-support-card` y
  `app-banner-cta` (variantes `secondary` y `community`).
- `socialSwiperConfig` y la ruta en `app-routing.module.ts`.
- El payload real de producción `GET {API}/how-to-take-part/1/`.

## Clarifications

### Session 2026-09-23

- Heredadas de `003-quienes-somos` (aplican a todas las features):
  - La paridad se compara contra producción.
  - El servidor llama directo a `api.pasalaposta.com`; el navegador nunca
    lo hace (CORS).
  - La ruta va en español (`/como-participar`) y los identificadores de
    código y la carpeta de feature en inglés (`features/participate`).
- Q: ¿Cómo debe verse el modal de videos? → A: Igual que el MatDialog de
  producción, medido a 1440px y 375px:
  - fondo negro al 60% sin desenfoque y sombra de elevación;
  - 750px de ancho con máximo 95vw y radio de 12px;
  - 24px de padding alrededor de título y video (16px debajo de 576px), así
    que el video queda enmarcado y no de borde a borde;
  - título de 18px medium en `rgba(0,0,0,.87)`, con 15px a la derecha y
    20px de separación con el video;
  - ícono de cerrar de 24px;
  - video de 350px de alto.
  Reportado por el usuario al comparar con producción.

## Escenarios de Usuario y Pruebas *(obligatorio)*

### Historia de Usuario 1 - Aprender los 3 pasos para participar (Prioridad: P1)

Un visitante (con o sin sesión) entra a `/como-participar` y ve:
- Un banner principal.
- El título "¿Cómo participar de nuestras subastas?" y un subtítulo.
- Tres pestañas: "1er. paso", "2do. paso" y "3er. paso". Cada una muestra
  la explicación de su paso.
- Al lado, el video tutorial principal de YouTube.

**Por qué esta prioridad**: es el propósito de la página; explica cómo
convertirse en participante.

**Prueba Independiente**: abrir `/como-participar` con la API respondiendo,
recorrer las tres pestañas y reproducir el video principal.

**Escenarios de Aceptación**:

1. **Dado** que el backend devuelve el contenido, **Cuando** el visitante
   abre la página en escritorio, **Entonces** ve:
   - el banner de escritorio (`banner`);
   - `post_title` como encabezado principal y `post_sub_title` debajo;
   - las tres pestañas, con "1er. paso" activa y el texto del primer paso;
   - el video principal (`post_video_url`) incrustado.
2. **Dado** la página cargada, **Cuando** el visitante pulsa "2do. paso",
   **Entonces** esa pestaña queda activa, las otras inactivas, y el texto
   cambia al segundo párrafo de `post_description`. Lo mismo para "3er.
   paso" con el tercer párrafo.
3. **Dado** el texto de un paso, **Cuando** el visitante pulsa "Ver video",
   **Entonces** el video de YouTube de ese paso se abre en una pestaña
   nueva del navegador.
4. **Dado** un viewport mobile, **Entonces** ve el banner mobile
   (`banner_mobile`) y los bloques apilados: pasos arriba, video abajo.
5. **Dado** el video principal, **Cuando** el visitante pulsa reproducir,
   **Entonces** el video se reproduce dentro de la página, sin navegar.

---

### Historia de Usuario 2 - Ver videos relacionados (Prioridad: P2)

Bajo el título "Quizás te interese", el visitante ve un carrusel de videos
tutoriales. Al pulsar uno, se abre una ventana modal con el video.

**Por qué esta prioridad**: amplía el aprendizaje, pero es secundario a los
3 pasos.

**Prueba Independiente**: abrir la página, desplazarse al carrusel, abrir
un video en el modal, reproducirlo y cerrarlo.

**Escenarios de Aceptación**:

1. **Dado** que el backend devuelve `slider` con N videos, **Entonces** el
   carrusel muestra N tarjetas. Cada tarjeta tiene:
   - una miniatura fija, que alterna entre dos imágenes del sitio;
   - un ícono de reproducción;
   - el título, recortado a 2 líneas;
   - "Fecha de publicación: dd/MM/aaaa", tomada de `created_at`.
2. **Dado** el carrusel, **Entonces** muestra 1 tarjeta y parte de la
   siguiente en mobile, 2 desde 768px, 3 desde 992px y 4 desde 1200px, con
   24px de separación y paginación con puntos clicables.
3. **Dado** una tarjeta, **Cuando** el visitante la pulsa, **Entonces** se
   abre un modal con el título del video y el video de YouTube incrustado,
   sin reproducción automática.
4. **Dado** el modal abierto, **Cuando** el visitante pulsa el botón de
   cerrar, pulsa fuera del modal o presiona Escape, **Entonces** el modal se
   cierra y el video deja de reproducirse.

---

### Historia de Usuario 3 - Ir a preguntas frecuentes o a la comunidad (Prioridad: P3)

Entre los pasos y el carrusel, un banner azul "Respondemos tus dudas" lleva
a las preguntas frecuentes. Antes del footer está el banner de comunidad de
WhatsApp, el mismo de `003-quienes-somos`.

**Por qué esta prioridad**: son accesos de apoyo; la página funciona sin
ellos.

**Prueba Independiente**: verificar el texto y el destino de ambos
banners.

**Escenarios de Aceptación**:

1. **Dado** la página cargada, **Entonces** entre la sección de pasos y el
   carrusel se ve:
   - un banner de fondo azul con el título "Respondemos tus dudas";
   - el subtítulo "Lee nuestra sección de preguntas frecuentes para
     conocer más sobre el proceso de subasta.";
   - un botón "Preguntas frecuentes" que lleva a `/preguntas-frecuentes`
     en la misma pestaña.
2. **Dado** la página cargada, **Entonces** antes del footer se ve el
   banner de comunidad de WhatsApp, idéntico al de `/quienes-somos`.
3. **Dado** que el backend falla, **Entonces** ambos banners se siguen
   mostrando, porque su contenido es fijo.

---

### Historia de Usuario 4 - Encontrar la página desde buscadores y redes (Prioridad: P3)

**Por qué esta prioridad**: requisito constitucional (Principio IX).

**Prueba Independiente**: inspeccionar el HTML servido sin JavaScript.

**Escenarios de Aceptación**:

1. **Dado** que se solicita `/como-participar`, **Entonces** la página
   declara:
   - el título "Como participar | Pasa La Posta";
   - la descripción "Subasta online en Perú de carros, camiones, chatarra,
     maquinaria pesada, etc.";
   - su URL canónica y metadatos Open Graph.
2. **Dado** el mismo HTML, **Entonces** el título, el subtítulo, el texto
   del primer paso y los títulos de los videos ya están en la respuesta
   inicial, sin depender de JavaScript.
3. **Dado** el sitemap del sitio, **Entonces** incluye `/como-participar`.

---

### Casos Límite

- **Error del backend**: la página muestra un estado de error explícito con
  opción de reintentar, en lugar del esqueleto infinito que deja hoy
  Angular. Mantiene el layout, los dos banners fijos y los metadatos. El
  reintento nunca llama a la API desde el navegador.
- **Estado de carga**: se muestran esqueletos con la forma de cada bloque:
  - banner: 370px de alto en escritorio y 210px en mobile;
  - título, subtítulo y 5 líneas del texto del paso;
  - video: 502px de alto en escritorio y 300px en mobile;
  - título del carrusel.
- **Cantidad de párrafos distinta de 3**: los pasos salen de dividir
  `post_description` por párrafos.
  - Si hay menos de 3 párrafos, las pestañas sin párrafo no se muestran.
  - Si hay más de 3, solo se usan los 3 primeros, porque las etiquetas de
    las pestañas son fijas.
  - Si no hay ninguno, la sección de pasos muestra solo título y
    subtítulo.
- **Párrafos vacíos** (`<p>&nbsp;</p>`): no cuentan como paso.
- **HTML del backend**: se limpia de scripts, manejadores de eventos y URLs
  peligrosas. Se ignoran los estilos en línea (por ejemplo
  `font-family: 'Times New Roman'`). Los links conservan su apertura en
  pestaña nueva y siempre llevan `rel="noopener noreferrer"`.
- **Video principal ausente o inválido**: si `post_video_url` falta o no es
  un ID de YouTube válido, no se muestra el reproductor y los pasos ocupan
  el ancho.
- **Video del carrusel con URL inválida o sin título**: si de `video_url` no
  se puede extraer un ID de YouTube válido, o si `title` viene vacío, esa
  tarjeta no se muestra. Una tarjeta sin título sería un botón sin nombre
  accesible.
- **Formatos de URL de YouTube**: el ID se extrae de `youtu.be/ID`,
  `watch?v=ID`, `embed/ID` o un ID de 11 caracteres suelto. Se ignoran
  parámetros extra como `?si=...`.
- **`slider` vacío o ausente**: no se muestra la sección "Quizás te
  interese" (ni título ni carrusel).
- **Falta el banner mobile o el de escritorio**: se usa el otro.
- **`/preguntas-frecuentes` aún no migrada**: el botón apunta igual a esa
  ruta. Hasta que exista esa feature, el destino mostrará la página 404 del
  sitio.
- **Campos del payload sin uso**: `page_title`, `title`, `sub_title`,
  `register` y `slider[].description` llegan del backend, pero Angular no
  los muestra; tampoco se muestran acá.

## Requisitos *(obligatorio)*

### Requisitos Funcionales

- **FR-001**: El sistema DEBE servir la página en la ruta pública
  `/como-participar`, accesible sin sesión.
- **FR-002**: El sistema DEBE obtener el contenido del recurso
  "how-to-take-part" del backend (registro 1) del lado del servidor. Toda
  llamada originada en el navegador DEBE pasar por el servidor o por el
  proxy same-origin; nunca directo a `api.pasalaposta.com`.
- **FR-003**: La página DEBE mostrar un banner que use la imagen de
  escritorio desde 992px y la mobile por debajo. Solo se descarga la imagen
  del viewport activo.
- **FR-004**: La página DEBE mostrar `post_title` como único encabezado
  principal de la página, y `post_sub_title` debajo.
- **FR-005**: La página DEBE mostrar tres pestañas con las etiquetas fijas
  "1er. paso", "2do. paso" y "3er. paso".
  - Al cargar, la primera está activa.
  - Al seleccionar una, solo esa queda activa y se muestra el párrafo
    correspondiente de `post_description`, con las reglas de los Casos
    Límite.
  - Las pestañas DEBEN poder usarse con teclado y exponer su estado activo a
    tecnologías de asistencia.
- **FR-006**: La página DEBE incrustar el video principal de YouTube
  (`post_video_url`) al lado de los pasos en escritorio y debajo en mobile,
  sin reproducción automática.
- **FR-007**: La página DEBE mostrar el banner "Respondemos tus dudas" en su
  variante azul, con el botón "Preguntas frecuentes" hacia
  `/preguntas-frecuentes` en la misma pestaña, entre los pasos y el
  carrusel.
- **FR-008**: La página DEBE mostrar la sección "Quizás te interese" con un
  carrusel de tarjetas de video, con el contenido, la cantidad por ancho y
  la paginación de la Historia 2.
- **FR-009**: Al pulsar una tarjeta, la página DEBE abrir un modal accesible
  con el título y el video incrustado.
  - Se cierra con el botón de cerrar, con Escape o pulsando fuera.
  - Al cerrarse, el video se detiene.
  - Mientras está abierto, el foco queda dentro del modal y, al cerrarlo,
    vuelve a la tarjeta.
  - Su aspecto visual DEBE coincidir con producción (ver Clarifications).
- **FR-010**: La página DEBE mostrar el banner de comunidad de WhatsApp antes
  del footer, reutilizando el de `003-quienes-somos`.
- **FR-011**: El texto con formato del backend DEBE limpiarse según los
  Casos Límite y mostrarse con la tipografía del sitio.
- **FR-012**: Mientras carga, la página DEBE mostrar esqueletos. Si falla,
  DEBE mostrar un error explícito con reintento, sin afectar layout, banners
  fijos ni metadatos.
- **FR-013**: La página DEBE declarar título, descripción, canónica y Open
  Graph (Historia 4), y la ruta DEBE figurar en el sitemap.
- **FR-014**: Las medidas, colores, tipografías y espaciados visibles DEBEN
  coincidir con `https://www.pasalaposta.com/como-participar` en escritorio
  (1440px) y mobile (375px).

### Entidades Clave

- **Contenido "Cómo participar"**: banner de escritorio, banner mobile,
  título, subtítulo, pasos (hasta 3 textos con formato, derivados de la
  descripción), ID del video principal y lista de videos relacionados.
- **Video relacionado**: título, ID de YouTube (extraído de su URL) y fecha
  de publicación.
- **Paso**: etiqueta fija ("1er. paso", "2do. paso", "3er. paso") y texto con
  formato.
- **Banner CTA**: contenido fijo por variante. `secondary` es "Respondemos
  tus dudas" hacia preguntas frecuentes; `community` es WhatsApp, ya
  existente.

## Criterios de Éxito *(obligatorio)*

### Resultados Medibles

- **SC-001**: El 100% del contenido que Angular muestra desde el payload
  aparece en `/como-participar` con el mismo orden y jerarquía que en
  producción.
- **SC-002**: En comparación lado a lado con producción a 1440px y 375px,
  las diferencias de posición y tamaño de cada bloque son de 4px o menos.
- **SC-003**: Cambiar de pestaña actualiza el texto del paso en menos de
  100ms, sin recargar la página ni hacer pedidos de red.
- **SC-004**: El 100% de las tarjetas del carrusel abren el video correcto
  en el modal, y el 100% de los cierres detienen la reproducción.
- **SC-005**: Con el backend caído, el 100% de las cargas muestran un error
  comprensible en vez de un esqueleto indefinido.
- **SC-006**: Una auditoría SEO de la página no reporta faltantes de título,
  descripción, canónica ni Open Graph.
- **SC-007**: Ningún contenido HTML del backend puede ejecutar código en el
  navegador del visitante.

## Supuestos

- El endpoint de producción es `how-to-take-part/1/` (el mismo que Angular)
  y mantiene los campos observados el 2026-09-23.
- Las miniaturas del carrusel son las dos imágenes fijas de Angular
  (`video-1.png` y `video-2.png`, alternadas por posición), copiadas al
  proyecto. No se usan las miniaturas de YouTube, para mantener la paridad.
- La fecha de las tarjetas se muestra en formato dd/MM/aaaa a partir de la
  fecha del backend, sin conversión de zona horaria.
- No se agregan datos estructurados. Angular define un schema `HowTo` pero
  nunca lo usa en esta página, y Google retiró los resultados enriquecidos
  de `HowTo` en 2023.
- La barra de countdown comentada en la plantilla Angular no se migra.
- No hay diferencias de contenido entre visitantes con y sin sesión.
- La variante `secondary` del banner CTA se agrega al componente compartido
  creado en `003-quienes-somos`.

## Change log

- **2026-11-27** (owner): The shared animated accent bar (`shared/lib/accent-bar.ts`) is absolutely positioned over the card's top edge (`absolute inset-x-0 top-0 z-10`, `pointer-events-none`), so growing from 3 to 5 px on hover no longer pushes the content and the card keeps its height ("el borde animado que aparece en la parte superior debe ser con posición absoluta para que cuando se aplique el hover no se hinche la tarjeta"). Every card using it is `relative` (the auction card gained it). Files: shared/lib/accent-bar.ts, features/auctions/components/auction-card.tsx, features/blog/components/post-header.tsx, shared/lib/__tests__/accent-bar.test.ts.
- **2026-11-27** (owner): The step change no longer glitches ("al mostrar la descripción hay mucho glitch, todo el bloque del body"): every step is also drawn invisibly (`aria-hidden`, `invisible`) in the same grid cell as the active panel, so the slot is always as tall as the longest step and neither the card nor the vertically centred video jumps; the active step only fades in (opacity, 250 ms, no movement). The "Ver video" pill gets a white play icon ("el botón ver video debe tener un ícono de play"), drawn with `::before` from a `--play-icon` data-URI in app/globals.css because the link comes from the CMS HTML. Files: features/participate/components/step-tabs.tsx, app/globals.css, features/participate/__tests__/step-tabs.test.tsx.
- **2026-11-27** (owner): The step tabs move fluidly ("el cambio de tab es muy brusco, debe ser más fluido; el tab activo debe pasar de uno al otro cuando paso el mouse, y al mostrar el siguiente paso debe ser fluido"): one white active pill (base-ui `Tabs.Indicator`, positioned by `--active-tab-left/width`) slides between the tabs over 300 ms, hovering a tab with the mouse selects that step, and each step card fades and rises in (`step-in` keyframe, 300 ms). No motion with reduced motion; click, keyboard arrows and roles are unchanged. Files: features/participate/components/step-tabs.tsx, app/globals.css, features/participate/__tests__/step-tabs.test.tsx.
- **2026-11-27** (owner): The steps section after the hero is redesigned ("ahora mejora esta página /como-participar, esta es la segunda sección después del hero"): full container width (the 114 px side padding is gone), a bold title (28/36 px), a left-aligned 16 px subtitle, the step tabs as a segmented control (muted track, raised white active pill), each step in a soft light-blue card with a "Paso X de Y" gradient pill and left-aligned 16 px text whose "Ver video" link is a filled primary pill, and the main video in a `rounded-3xl` frame on an offset lime → light-blue backing with a soft shadow. Tabs keep their roles and arrow-key navigation. Files: features/participate/components/participate-steps.tsx, features/participate/components/step-tabs.tsx, and their tests.
- **2026-11-27** (owner): The `MediaCard` pills no longer cover the thumbnail, since many thumbnails are designed artwork with text ("hay que plantear otra distribución porque como las imágenes tienen un diseño los tags tapan la imagen"): the image is clean, and a meta row under it holds the date (light-blue pill with a calendar icon) on the left and the kind (gradient pill with its icon) on the right, above the bold title. Files: shared/components/media-card.tsx, shared/components/__tests__/media-card.test.tsx.
- **2026-11-27** (owner): The shared `MediaCard` ("Nuestra labor social en Pasa La Posta" grid and the "Quizás te interese" carousel) takes the blog and auction card look ("en apoyo-social también mejora los cards"): a `rounded-3xl` card with a soft `border-line` frame and diffuse shadow (deeper on hover), the shared animated accent bar on top, a full-bleed 1.75 image, the publication date as a white pill with a calendar icon at the image's bottom-left (the time keeps "Fecha de publicación: …" as its accessible name), the kind ("Video"/"Artículo" with its icon) as a gradient pill at the bottom-right, and a bold, left-aligned, two-line title in a padded body. The whole card stays clickable through the title button's overlay. Files: shared/components/media-card.tsx, shared/components/__tests__/media-card.test.tsx.
- **2026-11-25** (043): the route `loading.tsx` is removed, so the page content is in the initial HTML and is visible without JavaScript (the skeleton had been the shell). `features/participate/components/participate-skeleton.tsx` is deleted: its only user was that file. See `specs/043-contenido-sin-javascript/`.
