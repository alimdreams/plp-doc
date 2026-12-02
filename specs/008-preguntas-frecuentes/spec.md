# Especificación de Feature: Página "Preguntas frecuentes"

**Feature Branch**: `008-preguntas-frecuentes`

**Creado**: 2026-09-24

**Estado**: Borrador

**Input**: Migrar la página "Preguntas frecuentes" (ruta
`/preguntas-frecuentes`) desde el módulo Angular
`/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/app/main/modules/front/faq`
a Next.js, con paridad visual y funcional contra producción
(`https://www.pasalaposta.com/preguntas-frecuentes`). Es una página de
contenido: un encabezado con título y bajada, una lista de 27 preguntas que
se despliegan para mostrar su respuesta, y el banner de comunidad de
WhatsApp.

El comportamiento se tomó del código Angular real y de producción
(relevamiento del 2026-09-24):
- `index.component.{html,ts,scss}`, `index.module.ts`, `index.service.ts` y
  `data.ts` (las 27 preguntas con su respuesta).
- Los estilos globales del acordeón para esta página
  (`@core/scss/base/_material.scss`, bloque `app-privacy-faq`).
- `SchemaService.addFaqSchema()` y la ruta en `app-routing.module.ts`.
- Producción medida a 1440, 1024, 768 y 375px: estado inicial, una
  respuesta abierta, cambio de respuesta abierta, hover, foco y teclado.

## Clarifications

### Session 2026-09-24 (decisiones delegadas)

El usuario delegó todas las decisiones; se registran acá y son finales.

- Heredadas de features anteriores (aplican a todas):
  - La paridad se compara contra producción.
  - El navegador nunca llama a `api.pasalaposta.com`.
  - La ruta va en español (`/preguntas-frecuentes`) y los identificadores
    de código y la carpeta de feature en inglés (`features/faq`).
- ¿De dónde sale el contenido? → Es fijo, igual que en Angular: las 27
  preguntas y respuestas viven en el código del sitio (`data.ts`). Angular
  además pide al backend los datos de la página de contacto, pero nunca los
  usa; esa llamada no se migra. Consecuencia: la página no tiene estados de
  carga, vacío ni error.
- ¿Cuántas respuestas pueden estar abiertas a la vez? → Una sola, como
  producción: abrir otra cierra la anterior, y pulsar la abierta la cierra.
  Al entrar, todas están cerradas.
- ¿Se agregan categorías, buscador o enlaces directos a una pregunta? → No.
  Producción no los tiene; quedan fuera de alcance.
- ¿Se conserva la numeración? → Sí, se ve igual que en producción ("1.
  ¿Qué significa una subasta online?"). En los datos estructurados las
  preguntas van sin número, como hace producción.
- ¿Se corrigen erratas del texto? → No. Se copia el texto literal de
  producción (por ejemplo, las comillas sobrantes en las respuestas 20 y
  21). Corregirlo es una decisión de contenido; queda como follow-up.
- ¿Adónde van los enlaces de las respuestas? → A los mismos destinos que en
  producción y con la misma pestaña: videos, recuperar contraseña,
  recargar saldo y WhatsApp en una pestaña nueva; el correo con el cliente
  de correo. Mejora: los enlaces a pestaña nueva no le dan acceso a la
  página de origen. Los destinos internos que todavía no se migraron
  ("recuperar contraseña" y "recargar saldo") se dejan igual: los migrará
  su propio módulo.
- ¿Qué teclas funcionan? → Tab y Shift+Tab recorren las preguntas (y los
  enlaces de la respuesta abierta); Enter y Espacio abren o cierran.
  Producción además mueve el foco con las flechas, Inicio y Fin; no se
  replica, porque la guía de accesibilidad vigente para acordeones ya no lo
  recomienda.
- ¿Cómo se ven el hover y el foco? → Igual que producción: fondo gris muy
  tenue (negro al 4%) en la pregunta al pasar el puntero (solo con
  puntero fino) o al enfocarla. Mejora: el foco con teclado además dibuja un
  contorno visible (producción no tiene ninguno).
- ¿Qué encabezados tiene la página? → "¡Preguntas frecuentes!" es el único
  encabezado principal. Mejora: cada pregunta es un subtítulo, así los
  lectores de pantalla pueden saltar entre preguntas (producción no las
  marca como encabezados).
- ¿Qué pasa sin JavaScript? → Se ven el título, la bajada y las 27
  preguntas; las respuestas vienen en la respuesta inicial (para buscadores
  y para la búsqueda del navegador), cerradas. Nunca se muestra un esqueleto
  en lugar del contenido (lección de `007`).
- ¿Qué metadatos se corrigen? → Producción declara la canónica y el Open
  Graph del home. Se usa la canónica propia
  (`https://www.pasalaposta.com/preguntas-frecuentes`) y un Open Graph
  propio con el título y la descripción de la página.
- ¿Se migran los datos estructurados? → Sí, ampliados: producción declara
  una página de preguntas frecuentes con solo 5 de las 27 preguntas. Se
  declaran las 27, con la respuesta en texto plano.
- ¿Se anima el despliegue? → Sí, como producción (unos 225 ms). Si el
  visitante pidió reducir el movimiento, se despliega sin animación.

## Escenarios de Usuario y Pruebas *(obligatorio)*

### Historia de Usuario 1 - Encontrar y leer una respuesta (Prioridad: P1)

Un visitante (con o sin sesión) entra a `/preguntas-frecuentes` desde el
footer o desde el banner "Respondemos tus dudas" de `/como-participar`, ve
el título "¡Preguntas frecuentes!" con su bajada y la lista de preguntas
numeradas, y abre la que le interesa para leer la respuesta.

**Por qué esta prioridad**: es el único propósito de la página.

**Prueba Independiente**: abrir la página, contar las 27 preguntas, abrir
la 1 y leer su respuesta, abrir la 2 y comprobar que la 1 se cerró.

**Escenarios de Aceptación**:

1. **Dado** que el visitante abre la página en escritorio (992px o más),
   **Entonces** ve el título y la bajada en una columna a la izquierda y la
   lista de 27 preguntas a la derecha, todas cerradas, con una flecha hacia
   abajo en cada una.
2. **Dado** un viewport de menos de 992px, **Entonces** el título y la
   bajada van arriba y la lista debajo, a todo el ancho.
3. **Dado** una pregunta cerrada, **Cuando** el visitante la pulsa,
   **Entonces** la respuesta se despliega debajo con su formato (párrafo,
   viñetas, enlaces) y la flecha apunta hacia arriba.
4. **Dado** una respuesta abierta, **Cuando** el visitante pulsa otra
   pregunta, **Entonces** se abre la nueva y se cierra la anterior.
5. **Dado** una respuesta abierta, **Cuando** el visitante pulsa su
   pregunta, **Entonces** se cierra y no queda ninguna abierta.
6. **Dado** la página cargada, **Entonces** después de la lista se ve el
   banner de comunidad de WhatsApp, idéntico al de `/quienes-somos`.

---

### Historia de Usuario 2 - Seguir los enlaces de una respuesta (Prioridad: P2)

Varias respuestas remiten a un video, a WhatsApp, al correo de contacto o a
otra sección del sitio.

**Por qué esta prioridad**: es el siguiente paso del visitante cuando la
respuesta no le alcanza; depende de la Historia 1.

**Prueba Independiente**: abrir las respuestas 2, 6, 8 y 10 y revisar el
destino y la pestaña de cada enlace.

**Escenarios de Aceptación**:

1. **Dado** la respuesta 2 abierta, **Cuando** el visitante pulsa "Ver
   video", **Entonces** el video de YouTube se abre en una pestaña nueva.
2. **Dado** la respuesta 8 abierta, **Entonces** el correo
   `info@pasalaposta.com` abre el cliente de correo y los dos números de
   WhatsApp se abren en una pestaña nueva.
3. **Dado** cualquier enlace que abre una pestaña nueva, **Entonces** esa
   pestaña no tiene acceso a la página de origen.
4. **Dado** las 27 respuestas, **Entonces** tienen los mismos 15 enlaces que
   producción, con los mismos destinos.

---

### Historia de Usuario 3 - Usar la página con teclado o lector de pantalla (Prioridad: P2)

**Por qué esta prioridad**: la lista es interactiva; sin teclado ni lector
de pantalla una parte de los visitantes no puede leer ninguna respuesta.

**Prueba Independiente**: recorrer la página solo con el teclado y con un
lector de pantalla.

**Escenarios de Aceptación**:

1. **Dado** la página, **Cuando** el visitante pulsa Tab, **Entonces** el
   foco pasa por cada pregunta en orden y se ve dónde está.
2. **Dado** una pregunta con el foco, **Cuando** pulsa Enter o Espacio,
   **Entonces** la respuesta se abre (o se cierra si estaba abierta).
3. **Dado** una respuesta abierta, **Cuando** pulsa Tab, **Entonces** el
   foco pasa por sus enlaces antes de la pregunta siguiente.
4. **Dado** un lector de pantalla, **Entonces** cada pregunta se anuncia
   como un botón dentro de un subtítulo, con su estado (abierta o cerrada),
   y la respuesta abierta como una región nombrada por su pregunta.

---

### Historia de Usuario 4 - Encontrar la página desde buscadores y redes (Prioridad: P3)

**Por qué esta prioridad**: requisito constitucional (Principio IX), y
corrige los metadatos que producción copia del home.

**Prueba Independiente**: inspeccionar el HTML servido sin JavaScript.

**Escenarios de Aceptación**:

1. **Dado** que se solicita `/preguntas-frecuentes`, **Entonces** la página
   declara:
   - el título "Preguntas frecuentes | Pasa La Posta";
   - la descripción "Subasta online en Perú de carros, camiones, chatarra,
     maquinaria pesada, etc.";
   - la canónica `https://www.pasalaposta.com/preguntas-frecuentes`;
   - Open Graph con ese mismo título, descripción y URL.
2. **Dado** el mismo HTML, **Entonces** el título, la bajada, las 27
   preguntas y las 27 respuestas ya están en la respuesta inicial, sin
   depender de JavaScript.
3. **Dado** el mismo HTML, **Entonces** incluye los datos estructurados de
   página de preguntas frecuentes con las 27 preguntas y respuestas.
4. **Dado** el sitemap del sitio, **Entonces** incluye
   `/preguntas-frecuentes`.

---

### Casos Límite

- **Sin JavaScript**: se ven el título, la bajada, las 27 preguntas y el
  banner de comunidad. Las respuestas están en el HTML, cerradas; no se
  muestra un esqueleto en lugar del contenido.
- **Búsqueda del navegador** (Ctrl/Cmd+F) de un texto que está en una
  respuesta cerrada: en los navegadores que lo permiten, la respuesta se
  abre al encontrarlo; en el resto, simplemente no se encuentra, como en
  producción.
- **Pregunta de varias líneas** (la 4 y la 8 en escritorio; casi todas a
  375px): la flecha queda centrada en vertical y el texto no se superpone
  con ella.
- **Respuesta más alta que la pantalla**: la página crece y se desplaza con
  normalidad; la respuesta no se recorta.
- **Doble clic rápido** sobre una pregunta: termina abierta o cerrada, sin
  quedar a medio desplegar.
- **Movimiento reducido**: sin animación de despliegue ni de la flecha.
- **Enlaces internos a rutas aún no migradas** (`/auth/forgot-password`,
  `/admin/recargar-saldo`): se conservan igual que en producción.
- **Contenido de las respuestas**: aunque es fijo, pasa por el mismo
  limpiador de HTML que el resto del sitio, y los enlaces llevan siempre
  `rel="noopener noreferrer"`.

## Requisitos *(obligatorio)*

### Requisitos Funcionales

- **FR-001**: El sistema DEBE servir la página en la ruta pública
  `/preguntas-frecuentes`, accesible sin sesión. Los enlaces existentes del
  footer y del banner "Respondemos tus dudas" ya apuntan a esa ruta.
- **FR-002**: La página DEBE mostrar el título "¡Preguntas frecuentes!" como
  su único encabezado principal y la bajada "Encuentra respuestas rápidas a
  las preguntas más comunes. Si necesitas más ayuda, ¡contáctanos!", en una
  columna a la izquierda de la lista desde 992px y arriba de ella por
  debajo.
- **FR-003**: La página DEBE mostrar las 27 preguntas de producción, en su
  orden, con su numeración y su respuesta literal (Clarifications).
- **FR-004**: Como máximo una respuesta DEBE estar abierta a la vez: abrir
  una cierra la anterior; pulsar la abierta la cierra. Al cargar, todas
  están cerradas.
- **FR-005**: Cada pregunta DEBE ser operable con mouse, toque y teclado
  (Tab, Shift+Tab, Enter y Espacio), con foco visible, y anunciar su estado
  abierto/cerrado. La respuesta DEBE estar asociada a su pregunta como
  región. Cada pregunta DEBE ser un subtítulo de la página.
- **FR-006**: La flecha de cada pregunta DEBE apuntar hacia abajo cerrada y
  hacia arriba abierta, con transición; el despliegue DEBE animarse en
  225 ms, como producción, salvo que el visitante haya pedido reducir el
  movimiento (entonces, sin animación).
- **FR-007**: Las respuestas DEBEN conservar el formato de producción
  (párrafo justificado, viñetas y enlaces subrayados en el color de marca).
  Los enlaces DEBEN tener los destinos y la pestaña de producción
  (Historia 2) y llevar `rel="noopener noreferrer"`.
- **FR-008**: Al pasar el puntero (solo con puntero fino) o enfocar una
  pregunta, su fondo DEBE cambiar como en producción (Clarifications).
- **FR-009**: La página DEBE mostrar el banner de comunidad de WhatsApp
  después de la lista, reutilizando el de `003-quienes-somos`.
- **FR-010**: El título, la bajada, las 27 preguntas y las 27 respuestas
  DEBEN estar en el HTML inicial, sin depender de JavaScript; la página NO
  DEBE mostrar un esqueleto en lugar del contenido.
- **FR-011**: La página DEBE declarar título, descripción, canónica propia y
  Open Graph propio (Historia 4), y la ruta DEBE figurar en el sitemap.
- **FR-012**: La página DEBE incluir datos estructurados de página de
  preguntas frecuentes con las 27 preguntas (sin numeración) y sus
  respuestas en texto plano, con la URL canónica.
- **FR-013**: El navegador NO DEBE hacer ninguna llamada a
  `api.pasalaposta.com` al cargar o usar la página (la llamada muerta de
  Angular no se migra).
- **FR-014**: Las medidas, colores, tipografías y espaciados visibles DEBEN
  coincidir con `https://www.pasalaposta.com/preguntas-frecuentes` a 1440,
  1024, 768 y 375px, con todas las respuestas cerradas y con una abierta
  (la 1, de viñetas, y la 10, la más larga).
- **FR-015**: Las páginas ya migradas NO DEBEN cambiar: en particular, el
  banner de comunidad y el texto con formato compartidos siguen iguales en
  `/quienes-somos`, `/como-participar` y `/apoyo-social`.

### Entidades Clave

- **Pregunta frecuente**: número (posición), pregunta, respuesta con formato
  (párrafos, viñetas y enlaces). 27 en total, fijas.
- **Banner CTA community**: contenido fijo, ya existente.

## Criterios de Éxito *(obligatorio)*

### Resultados Medibles

- **SC-001**: El 100% de las 27 preguntas y respuestas de producción aparece
  en `/preguntas-frecuentes` con el mismo texto, orden y enlaces (15).
- **SC-002**: En comparación lado a lado con producción a 1440, 1024, 768 y
  375px, las diferencias de posición y tamaño de cada bloque (incluidas las
  respuestas 1 y 10 abiertas) son de 4px o menos.
- **SC-003**: En el 100% de las pruebas, abrir una pregunta deja
  exactamente una respuesta abierta, y volver a pulsarla deja cero.
- **SC-004**: Un visitante puede abrir y leer cualquier respuesta usando
  solo el teclado, y una auditoría de accesibilidad automática de la página
  no reporta errores propios de la página (los de piezas compartidas con
  otras páginas, como el banner de comunidad, se registran y se resuelven en
  su propia feature).
- **SC-005**: Una auditoría SEO de la página no reporta faltantes de título,
  descripción, canónica ni Open Graph; la canónica y el Open Graph apuntan a
  `/preguntas-frecuentes`, no al home; los datos estructurados declaran las
  27 preguntas.
- **SC-006**: Con JavaScript desactivado, el 100% de las preguntas y
  respuestas está en la página servida.
- **SC-007**: La carga de la página no produce saltos de diseño
  perceptibles (desplazamiento acumulado de 0,1 o menos).
- **SC-008**: `/quienes-somos`, `/como-participar` y `/apoyo-social` no
  muestran diferencias visuales ni de comportamiento después de esta
  feature.

## Supuestos

- Las 27 preguntas y respuestas de producción son las de `data.ts` de
  Angular (verificado el 2026-09-24: mismos títulos, mismo orden). Si el
  negocio cambia el contenido, se edita en el código del sitio, como hoy.
- El título y la descripción de la página son los de la ruta Angular (la
  descripción es la genérica que comparten las páginas de contenido).
- No hay diferencias de contenido entre visitantes con y sin sesión.
- La barra de countdown comentada en la plantilla Angular, el formulario
  sin uso y la llamada sin uso a la página de contacto no se migran.
- El menú mobile, el header y el footer los provee el layout compartido
  (`002-layout-compartido`).
- Que la búsqueda del navegador abra respuestas cerradas depende del
  navegador; no es un requisito.
