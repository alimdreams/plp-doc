# Especificación de Feature: Página "Quiénes somos"

**Feature Branch**: `003-quienes-somos`

**Creado**: 2026-09-23

**Estado**: Borrador

**Input**: Migrar la página "Quiénes somos" desde el módulo Angular
`/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/app/main/modules/front/about`
a Next.js, con paridad visual y funcional contra producción
(`https://www.pasalaposta.com/quienes-somos`),
reutilizando el layout compartido de `002-layout-compartido` e incluyendo
metadata SEO. El comportamiento se tomó del código Angular real
(`index.component.{html,ts,scss}`, `index.service.ts`, `index.model.ts`, la
ruta en `app-routing.module.ts`, `SchemaService.addAboutUsSchema`,
`caption-with-image` y `banner-cta` con `type="community"`) y del payload real
de `GET {API}/about-us/1/` en producción (`api.pasalaposta.com`).

## Clarifications

### Session 2026-09-23

- Q: ¿Contra qué entorno se compara la paridad visual y funcional de este
  módulo y de los siguientes? → A: Contra producción
  (`https://www.pasalaposta.com`, API `https://api.pasalaposta.com/api`), ya
  no contra QA. Aplica a esta feature y a todas las siguientes.
- Q: ¿Cómo se accede a la API de producción, que bloquea orígenes ajenos
  (CORS) en el navegador? → A: Mediante el bypass ya existente: las llamadas
  del servidor van directo a `api.pasalaposta.com` (CORS no aplica entre
  servidores) y cualquier llamada desde el navegador pasa por el proxy
  same-origin `/api-proxy/*` de `next.config.ts`. Ninguna llamada del
  navegador va directo al dominio de la API.
- Q: ¿En qué idioma van los nombres del código y las rutas? → A: Las rutas
  públicas (URL y carpetas de `app/`) en español, igual que en Angular
  (`/quienes-somos`). Todo identificador de código (funciones, componentes,
  clases, tipos, variables, constantes y carpetas de `features/`) en inglés.
  Por ejemplo, `AboutPage` y `AboutLoading`, no `QuienesSomosPage`. Aplica a
  esta feature y a todas las siguientes.

## Escenarios de Usuario y Pruebas *(obligatorio)*

### Historia de Usuario 1 - Conocer a la empresa (Prioridad: P1)

Un visitante (con o sin sesión) entra a `/quienes-somos` desde el footer, el
menú o un buscador y lee quién es Pasa La Posta: ve un banner principal, el
título "¿Quiénes somos?" con su texto descriptivo e imagen, y la sección
"Nuestro Propósito" (filosofía) con su texto e imagen.

**Por qué esta prioridad**: es el contenido completo de la página; sin esto
la ruta no tiene valor.

**Prueba Independiente**: abrir `/quienes-somos` con la API respondiendo y
verificar que se ven banner, bloque "Quiénes somos" y bloque de filosofía con
los textos e imágenes devueltos por el backend.

**Escenarios de Aceptación**:

1. **Dado** que el backend devuelve el contenido de "Quiénes somos", **Cuando**
   el visitante abre `/quienes-somos` en escritorio, **Entonces** ve el banner
   de escritorio (`about_us_banner`), el título `about_us_title` como encabezado
   principal de la página, el texto `about_us_description` con formato
   (párrafos) y una imagen institucional a su lado.
2. **Dado** el mismo contenido, **Cuando** lo abre en un viewport mobile,
   **Entonces** ve el banner mobile (`about_us_banner_mobile`) y los bloques
   apilados verticalmente (texto arriba, imagen abajo).
3. **Dado** el mismo contenido, **Cuando** hace scroll bajo el primer bloque,
   **Entonces** ve la sección de filosofía con `philosophy_title` como
   encabezado secundario, `philosophy_description` con formato y la imagen
   `philosophy_photo`.
4. **Dado** que la página se muestra, **Entonces** lleva el header, menú,
   footer y widget de WhatsApp del layout compartido, igual que el resto del
   sitio.

---

### Historia de Usuario 2 - Unirse a la comunidad de WhatsApp (Prioridad: P2)

Al final del contenido, el visitante ve un banner de llamada a la acción
"Únete a nuestra comunidad de WhatsApp!" y puede entrar al canal.

**Por qué esta prioridad**: es la única acción de conversión de la página,
pero es secundaria frente al contenido institucional.

**Prueba Independiente**: abrir la página, ubicar el banner de comunidad y
verificar su texto, imagen y el destino del botón.

**Escenarios de Aceptación**:

1. **Dado** que la página cargó, **Cuando** el visitante llega al final del
   contenido (antes del footer), **Entonces** ve el título "Únete a nuestra
   comunidad de WhatsApp!", el subtítulo "Tu número y datos personales
   permanecerán ocultos y en estricta confidencialidad", una imagen
   ilustrativa y un botón "Click aquí".
2. **Dado** el banner visible, **Cuando** el visitante pulsa "Click aquí",
   **Entonces** se abre el canal de WhatsApp de Pasa La Posta
   (`https://whatsapp.com/channel/0029Va9suSRLY6d6iCnCLm0u`) en una pestaña
   nueva, sin salir del sitio.
3. **Dado** que el backend de "Quiénes somos" falla, **Entonces** el banner de
   comunidad se sigue mostrando, porque su contenido es fijo y no depende de
   esa respuesta.

---

### Historia de Usuario 3 - Encontrar la página desde buscadores y redes (Prioridad: P3)

Un buscador o una red social que indexa o comparte `/quienes-somos` obtiene
título, descripción, URL canónica, vista previa social y los datos
estructurados de la organización.

**Por qué esta prioridad**: requisito constitucional (Principio IX) para
páginas públicas; no afecta la experiencia directa del visitante.

**Prueba Independiente**: inspeccionar el HTML servido de `/quienes-somos` sin
ejecutar JavaScript y verificar metadatos y datos estructurados.

**Escenarios de Aceptación**:

1. **Dado** que se solicita `/quienes-somos`, **Entonces** la página declara
   el título "Quienes somos | Pasa La Posta", la descripción "Subasta online
   en Perú de carros, camiones, chatarra, maquinaria pesada, etc.", la URL
   canónica de la página y metadatos Open Graph.
2. **Dado** el mismo HTML, **Entonces** incluye datos estructurados de tipo
   Organización con nombre "Pasa la Posta", URL de la página, logo y los 5
   perfiles sociales (Facebook, Instagram, LinkedIn, YouTube, TikTok) que hoy
   declara el sitio Angular.
3. **Dado** el mismo HTML, **Entonces** el título, el texto descriptivo y el
   de filosofía ya están presentes en la respuesta inicial (no dependen de
   JavaScript en el navegador).

---

### Casos Límite

- **El backend falla o no responde**: la página muestra un estado de error
  explícito en el área de contenido (no un esqueleto de carga infinito, como
  pasa hoy en Angular) y mantiene layout, banner de comunidad y metadatos SEO.
  El visitante puede reintentar.
- **Estado de carga**: si el contenido todavía no llegó, se muestran
  esqueletos con la forma de cada bloque (banner, título, cinco líneas de
  texto, imagen), como en Angular.
- **HTML del backend con estilos en línea**: las descripciones vienen de un
  editor enriquecido con `style="font-size: 24pt"`, clases `MsoNormal`,
  `<blockquote>` y entidades HTML. El texto debe verse con la tipografía del
  sitio (secundaria, justificada), no con los tamaños en línea. Esto coincide
  con lo que muestra hoy producción, porque Angular descarta los estilos en
  línea al inyectar HTML.
- **HTML potencialmente peligroso**: cualquier script, manejador de eventos
  o URL `javascript:` presente en las descripciones se elimina antes de
  mostrarse.
- **Falta el banner mobile**: si `about_us_banner_mobile` viene vacío, se usa
  `about_us_banner` en mobile (y viceversa), en lugar de mostrar una imagen
  rota.
- **Falta un texto o imagen del bloque**: el bloque correspondiente omite el
  elemento vacío sin romper el diseño; si faltan título y descripción de
  filosofía, esa sección no se muestra.
- **Reintento tras un error**: el reintento vuelve a pedir el contenido por
  el servidor o por el proxy same-origin, nunca con una llamada directa del
  navegador a `api.pasalaposta.com`, que fallaría por CORS.
- **Imágenes en otro host**: en producción las imágenes del payload se
  sirven desde `plp-statics.s3.amazonaws.com` (en QA venían de
  `qa-api.pasalaposta.com/media`). La página debe mostrarlas sin importar el
  host que devuelva el backend. Hoy la configuración de imágenes del
  proyecto solo admite `*.pasalaposta.com`, así que `plp-statics.s3.amazonaws.com`
  debe quedar habilitado; si no, las imágenes de producción no se muestran.
- **SEO de producción es genérico**: el HTML inicial de producción declara el
  título, la descripción y la canónica de la home (`/`). No se copia eso: la
  página nueva declara sus propios metadatos (Historia 3), como exige el
  Principio IX.
- **Campos del payload no usados**: `page_title`, `icons` y `register` llegan
  del backend pero Angular no los muestra; tampoco se muestran acá.

## Requisitos *(obligatorio)*

### Requisitos Funcionales

- **FR-001**: El sistema DEBE servir la página en la ruta pública
  `/quienes-somos`, accesible sin sesión.
- **FR-002**: El sistema DEBE obtener el contenido de la página del recurso
  "about-us" del backend (registro 1), del lado del servidor, para el render
  inicial. Toda llamada originada en el navegador (p. ej. el reintento de
  FR-009) DEBE pasar por el servidor o por el proxy same-origin
  `/api-proxy/*`, nunca directo a `api.pasalaposta.com`.
- **FR-003**: La página DEBE mostrar un banner principal que use la imagen de
  escritorio en viewports de escritorio y la imagen mobile en viewports
  mobile, con esquinas redondeadas (24px escritorio / 16px mobile).
- **FR-004**: La página DEBE mostrar el bloque "Quiénes somos" con
  `about_us_title` como único encabezado de nivel principal de la página,
  `about_us_description` renderizado como texto con formato, y la imagen
  institucional fija del sitio (hoy `/assets/images/about/about.jpg`).
- **FR-005**: En escritorio, el bloque "Quiénes somos" DEBE mostrarse en una
  tarjeta de fondo neutro con esquinas redondeadas de 32px, imagen a la
  izquierda y texto a la derecha (máx. 55% del ancho; verificado contra
  producción el 2026-09-23); en mobile, texto arriba e imagen abajo, sin
  tarjeta.
- **FR-006**: La página DEBE mostrar la sección de filosofía con
  `philosophy_title` como encabezado secundario, `philosophy_description`
  como texto con formato y `philosophy_photo` como imagen.
- **FR-007**: La página DEBE mostrar, después de la sección de filosofía y
  antes del footer, el banner de comunidad de WhatsApp con título, subtítulo,
  imagen y botón "Click aquí" que abre el canal en una pestaña nueva,
  según la Historia 2.
- **FR-008**: El texto con formato proveniente del backend DEBE sanearse
  (sin scripts, manejadores de eventos ni URLs peligrosas) y mostrarse con la
  tipografía del sitio, ignorando tamaños y estilos en línea.
- **FR-009**: Mientras el contenido carga, la página DEBE mostrar esqueletos
  con la forma de cada bloque; si la carga falla, DEBE mostrar un estado de
  error explícito con opción de reintentar, sin afectar el resto de la página.
- **FR-010**: La página DEBE declarar título, descripción, URL canónica y
  metadatos Open Graph según el Escenario 1 de la Historia 3.
- **FR-011**: La página DEBE incluir los datos estructurados de Organización
  descritos en el Escenario 2 de la Historia 3, y solo en esta página.
- **FR-012**: La página DEBE renderizarse dentro del layout compartido
  (header, menú mobile, footer, widget de WhatsApp) de
  `002-layout-compartido`, sin duplicarlo.
- **FR-013**: Las medidas, colores, tipografías y espaciados visibles DEBEN
  coincidir con `https://www.pasalaposta.com/quienes-somos` en escritorio (1440px) y
  mobile (375px).

### Entidades Clave

- **Contenido "Quiénes somos"**: textos e imágenes editables desde el backend.
  Atributos usados: banner de escritorio, banner mobile, título, descripción
  (HTML), foto de filosofía, título de filosofía y descripción de filosofía
  (HTML). Atributos recibidos sin uso: título de página, íconos y datos de
  registro.
- **Banner de comunidad**: contenido fijo (título, subtítulo, imagen, texto y
  URL del botón), compartido con otras páginas que usen la variante
  "comunidad".

## Criterios de Éxito *(obligatorio)*

### Resultados Medibles

- **SC-001**: El 100% de los textos e imágenes del payload usados en Angular
  se muestran en `/quienes-somos` con el mismo orden y jerarquía que en producción.
- **SC-002**: En capturas lado a lado contra producción a 1440px y 375px, las
  diferencias de posición y tamaño de cada bloque son de 4px o menos.
- **SC-003**: El contenido principal (título y texto de "Quiénes somos") es
  visible en menos de 2,5 segundos en una conexión móvil típica.
- **SC-004**: Con el backend caído, el 100% de las cargas muestran un estado de
  error comprensible en vez de un esqueleto indefinido.
- **SC-005**: Una auditoría SEO de la página no reporta faltantes de título,
  descripción, canónica, Open Graph ni datos estructurados.
- **SC-006**: Ningún contenido HTML del backend puede ejecutar código en el
  navegador del visitante.

## Supuestos

- El endpoint de producción es el mismo que en Angular (`about-us/1/`) y
  mantiene los campos observados en producción el 2026-09-23 (idénticos a
  QA salvo el host de las imágenes).
- Las imágenes estáticas `about.jpg` y `whatsapp-group.png` se copian del
  repositorio Angular (`src/assets/images/`) al proyecto nuevo.
- El banner de comunidad se implementa como un componente reutilizable,
  porque otras páginas estáticas (p. ej. responsabilidad social) usan la misma
  variante en Angular.
- La barra de countdown comentada en la plantilla Angular (`app-countdown`)
  está desactivada y no se migra.
- El esquema de Organización mantiene los valores actuales de Angular (URL de
  `www.pasalaposta.com` y redes sociales), tomando la URL base del sitio de la
  configuración central (Principio IX). La excepción es el logo: el
  `/logo.png` de Angular devuelve HTML en producción, así que se usa
  `/images/logo/plp-primary-logo.svg`.
- No hay diferencias de contenido entre visitantes con y sin sesión.

## Change log

- **2026-11-25** (043): the route `loading.tsx` is removed, so the page content is in the initial HTML and is visible without JavaScript (the skeleton had been the shell). `features/about/components/about-skeleton.tsx` is deleted: its only user was that file. See `specs/043-contenido-sin-javascript/`.
