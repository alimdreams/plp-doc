# Especificación de Feature: Página "Contacto"

**Feature Branch**: `006-contacto`

**Creado**: 2026-09-23

**Estado**: Borrador

**Input**: Migrar la página de contacto (rutas `/contacto` y
`/contacto/gracias`) desde el módulo Angular
`/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/app/main/modules/front/contact`
a Next.js, con paridad visual y funcional contra producción
(`https://www.pasalaposta.com/contacto`). Es un formulario público de un
solo paso que envía un mensaje de contacto al equipo de Pasa La Posta.

El comportamiento se tomó del código Angular real y de producción
(relevamiento del 2026-09-23):
- `index.component.{html,ts,scss}` (sección con imagen y formulario) y
  `thank/index.component.ts` (página de gracias).
- El formulario `components/form/contact/index.component.{ts,html,scss}`.
- El componente compartido `core/components/thank` (el mismo que usa la
  página de gracias de "Quiero vender").
- El payload real de producción `GET {API}/contact-page/1/` y los metadatos
  del envío (`OPTIONS {API}/contacts/`). El envío `POST {API}/contacts/`
  **no** se ejecutó nunca durante el relevamiento.

## Clarifications

### Session 2026-09-23 (decisiones delegadas)

El usuario delegó todas las decisiones; se registran acá y son finales.

- Heredadas de features anteriores (aplican a todas):
  - La paridad se compara contra producción.
  - El servidor llama directo a `api.pasalaposta.com`; el navegador nunca
    lo hace (CORS).
  - Las rutas van en español (`/contacto`) y los identificadores de código y
    la carpeta de feature en inglés (`features/contact`).
- ¿A qué backend se envían los mensajes mientras se desarrolla y se prueba?
  → Igual que en `005`: fuera de producción, a un backend simulado del lado
  del servidor que responde éxito, rechazo con un mensaje por campo
  (`rechazo@pasalaposta.test`) o error general (`error@pasalaposta.test`).
  Solo el deploy de producción envía a la API real (variable propia de esta
  página). Ninguna prueba crea un mensaje de contacto real.
- ¿Qué opciones tiene "Tipo de documento"? → Las 4 fijas de Angular, en su
  orden y con sus textos: DNI (1), Pasaporte (3), Carnet de extranjería (4)
  y **Otros** (5). No se leen del backend.
- ¿Qué límites de longitud tienen los campos? → Los del backend: nombres,
  apellidos y correo 150; número de documento 20; teléfono 150 (solo
  dígitos); mensaje 500, con el contador "N / 500 caracteres max.".
- ¿Qué mensaje se muestra ante un rechazo del backend? → Mejora sobre
  Angular (que muestra siempre "Error al procesar datos"): un rechazo por
  validación muestra el primer mensaje del backend, como en "Quiero vender";
  un rechazo por autorización muestra el mensaje del backend; cualquier
  otro fallo, "Error al procesar datos".
- ¿Qué texto tiene el botón? → Siempre "Enviar datos". No se replica el
  "ENVIAR DATOS" en mayúsculas que Angular deja después de un error; el
  envío en curso se indica con la capa "Procesando..." sobre el formulario.
- ¿La página de gracias exige haber enviado un mensaje? → No (paridad): se
  puede abrir directamente. No se indexa.
- ¿Qué canónica y Open Graph declara `/contacto`? → Los propios de la página
  (producción apunta la canónica a la home y usa el Open Graph global: es un
  bug que se corrige).
- ¿Qué clave de reCAPTCHA se usa? → La misma site key de producción que
  `005`, con el mismo componente compartido.

## Escenarios de Usuario y Pruebas *(obligatorio)*

### Historia de Usuario 1 - Enviar un mensaje de contacto (Prioridad: P1)

Un visitante, sin necesidad de sesión, tiene dudas sobre las subastas. En
`/contacto` completa sus datos y su mensaje, pasa el reCAPTCHA y envía.
Después ve una página de agradecimiento.

**Por qué esta prioridad**: es el único propósito de la página; sin el envío,
la página no sirve.

**Prueba Independiente**: completar el formulario con datos válidos, enviar y
verificar que el mensaje se envía con los datos correctos y que se muestra la
página de gracias.

**Escenarios de Aceptación**:

1. **Dado** que el visitante abre `/contacto`, **Entonces** ve, dentro del
   header, footer y widget de WhatsApp del sitio:
   - el título y el subtítulo de la página (desde el backend);
   - la imagen de la página (desde el backend), a la derecha en escritorio y
     arriba en móvil;
   - los campos "Nombres", "Apellidos completos", "Tipo de documento",
     "Número de documento", "Correo electrónico", "Teléfono" y "Mensaje",
     sin placeholders;
   - el reCAPTCHA y el botón "Enviar datos";
   - debajo, el banner de comunidad de WhatsApp.
2. **Dado** el campo "Tipo de documento", **Cuando** lo abre, **Entonces** ve
   exactamente "DNI", "Pasaporte", "Carnet de extranjería" y "Otros", en ese
   orden.
3. **Dado** el campo "Mensaje", **Cuando** escribe, **Entonces** ve el
   contador "N / 500 caracteres max." y no puede escribir más de 500
   caracteres.
4. **Dado** el formulario completo y válido con el reCAPTCHA resuelto,
   **Cuando** pulsa "Enviar datos", **Entonces**:
   - se envía un único mensaje con los 7 datos y el token del reCAPTCHA, con
     el correo en minúsculas;
   - mientras se envía, el formulario queda cubierto por una capa con un
     indicador de carga y el texto "Procesando...", y no se puede enviar dos
     veces;
   - si el envío se acepta, el visitante llega a `/contacto/gracias`.
5. **Dado** `/contacto/gracias`, **Entonces** ve la página de agradecimiento
   independiente (sin header, footer ni widget de WhatsApp): logo,
   "Visítanos" con las redes, el título y el texto de agradecimiento del
   backend ("¡GRACIAS!" y "Su mensaje ha sido enviado a nuestro equipo de
   Pasa La Posta®.") y el enlace "REGRESAR A INICIO" a `/`.

---

### Historia de Usuario 2 - Ver errores de validación y de envío (Prioridad: P2)

**Por qué esta prioridad**: sin mensajes claros el visitante no sabe por qué
no puede enviar o por qué falló el envío; el envío feliz funciona sin esto.

**Prueba Independiente**: pulsar "Enviar datos" con el formulario vacío o con
datos inválidos, y simular un rechazo y un error del backend.

**Escenarios de Aceptación**:

1. **Dado** el formulario vacío, **Cuando** pulsa "Enviar datos",
   **Entonces**:
   - no se envía nada;
   - se muestran los 8 mensajes de producción, en el orden de los campos:
     Nombres "(*) Campo requerido.", Apellidos "(*) Campo requerido.", Tipo
     de documento "(*) Campo requerido.", Número de documento "(*) Campo
     requerido" (sin punto), Correo electrónico "(*) Campo requerido" (sin
     punto), Teléfono "(*) Campo requerido.", Mensaje "(*) Campo requerido."
     y reCAPTCHA "(*) Campo requerido.";
   - la página se desplaza al primer campo inválido y lo enfoca.
2. **Dado** un correo con formato inválido, **Entonces** se muestra
   "(*) No es un correo válido".
3. **Dado** un número de documento o un teléfono con caracteres no
   numéricos, **Entonces** se muestra "(*) Solo números".
4. **Dado** que el backend rechaza el envío con errores de validación,
   **Entonces** se muestra el primer mensaje del backend en una alerta, el
   reCAPTCHA se reinicia y los datos siguen cargados.
5. **Dado** que el backend rechaza el envío por autorización, **Entonces** se
   muestra el mensaje del backend en una alerta, con el mismo reinicio.
6. **Dado** cualquier otro fallo del envío, **Entonces** se muestra "Error al
   procesar datos" en una alerta, el reCAPTCHA se reinicia y los datos siguen
   cargados.

---

### Historia de Usuario 3 - Ver el contenido de la página y sus estados (Prioridad: P2)

El contenido editorial (título, subtítulo, imagen y textos de
agradecimiento) viene del backend. Mientras carga se ven esqueletos, y si
falla se ofrece reintentar.

**Por qué esta prioridad**: el contenido acompaña al formulario, pero el
visitante puede contactar aunque el contenido no cargue.

**Prueba Independiente**: abrir `/contacto` con el backend de contenido
respondiendo bien, lento o con error.

**Escenarios de Aceptación**:

1. **Dado** que el contenido todavía carga, **Entonces** se ven esqueletos
   con la forma del título (2 líneas), del subtítulo (3 líneas) y de la
   imagen.
2. **Dado** que el contenido falla, **Entonces** en lugar del título y la
   imagen se muestra un error explícito con un botón para reintentar, y el
   formulario sigue disponible y se puede enviar.
3. **Dado** que el título o el subtítulo traen formato (HTML), **Entonces** se
   muestra con su formato, sin ejecutar nada peligroso.
4. **Dado** que el contenido falla en `/contacto/gracias`, **Entonces** se
   muestra el mismo error con reintento.

---

### Historia de Usuario 4 - Encontrar la página desde buscadores (Prioridad: P3)

**Por qué esta prioridad**: requisito constitucional (Principio IX).

**Prueba Independiente**: inspeccionar el HTML servido de `/contacto` y de
`/contacto/gracias`.

**Escenarios de Aceptación**:

1. **Dado** `/contacto`, **Entonces** la página declara:
   - el título "Contacto | Pasa La Posta";
   - la descripción "Subasta online en Perú de carros, camiones, chatarra,
     maquinaria pesada, etc.";
   - su propia URL canónica (`https://www.pasalaposta.com/contacto`) y su
     propio Open Graph;
   - y figura en el sitemap.
2. **Dado** `/contacto/gracias`, **Entonces** tiene el título "Contacto | Pasa
   La Posta" y no se indexa.

---

### Casos Límite

- **Error al cargar el contenido**: error explícito con reintento en lugar
  del esqueleto infinito de Angular; el formulario no depende del contenido
  y sigue funcionando.
- **Contenido sin imagen**: la columna de la imagen no se muestra y el
  formulario ocupa su lugar, centrado.
- **Contenido sin título o subtítulo**: el bloque correspondiente no se
  muestra.
- **Número de documento**: acepta lo mismo que Angular (dígitos y puntos, un
  signo inicial y notación exponencial, por ejemplo `1e5`), hasta 20
  caracteres. Cualquier otro carácter muestra "(*) Solo números".
- **Teléfono**: solo dígitos, hasta 150. Angular usa un campo numérico que
  acepta `e`, `.` y `-`; eso no se replica.
- **Mensaje**: máximo 500 caracteres; el campo no deja escribir más y el
  contador lo refleja.
- **Campos con solo espacios**: cuentan como vacíos y muestran
  "(*) Campo requerido." (o su variante sin punto).
- **Mayúsculas en el correo**: se convierten a minúsculas mientras se
  escribe, como en Angular.
- **reCAPTCHA vencido**: vuelve a quedar sin resolver y muestra
  "(*) Campo requerido." al enviar.
- **reCAPTCHA en local**: si `localhost` no está entre los dominios
  permitidos de la site key, el widget muestra un error y no se puede enviar
  a mano en local. No afecta a los tests E2E (backend y reCAPTCHA
  simulados).
- **Doble envío**: mientras hay un envío en curso, pulsar de nuevo no genera
  un segundo envío.
- **Página de gracias sin haber enviado**: se muestra igual (paridad).
- **Visitante con sesión iniciada**: no cambia nada; el envío no necesita
  sesión.

## Requisitos *(obligatorio)*

### Requisitos Funcionales

- **FR-001**: `/contacto` DEBE ser una ruta pública, accesible sin sesión,
  con el header, el footer y el widget de WhatsApp del sitio. Los enlaces
  existentes ("Corporativo" en el menú y "Contacto" en los accesos rápidos)
  DEBEN llevar a ella.
- **FR-002**: El contenido de la página (título, subtítulo, imagen, título y
  texto de agradecimiento) DEBE obtenerse del backend (recurso
  "contact-page", registro 1) desde el servidor. El navegador nunca llama
  directo a `api.pasalaposta.com`.
- **FR-003**: La página DEBE mostrar el título y el subtítulo con su formato
  (HTML limpio) y la imagen a la derecha del formulario en escritorio y
  arriba en móvil.
- **FR-004**: El formulario DEBE tener, en este orden y con estas etiquetas:
  "Nombres", "Apellidos completos", "Tipo de documento" (opciones fijas
  DNI, Pasaporte, Carnet de extranjería y Otros), "Número de documento",
  "Correo electrónico", "Teléfono", "Mensaje" y el reCAPTCHA, más el botón
  "Enviar datos". Ningún campo tiene placeholder.
- **FR-005**: Todos los campos y el reCAPTCHA DEBEN ser obligatorios. El
  correo DEBE cumplir el formato de correo de Angular; el número de
  documento, el patrón numérico de Angular; el teléfono, solo dígitos. Los
  mensajes DEBEN ser exactamente los de la Historia 2.
- **FR-006**: El formulario DEBE limitar nombres, apellidos y correo a 150
  caracteres, número de documento a 20, teléfono a 150 y mensaje a 500, y
  DEBE mostrar bajo el mensaje el contador "N / 500 caracteres max.".
- **FR-007**: El correo DEBE convertirse a minúsculas mientras se escribe.
- **FR-008**: El reCAPTCHA (v2, casilla "No soy un robot", en español) DEBE
  usar la site key de producción de Angular. Sin reCAPTCHA resuelto no se
  puede enviar.
- **FR-009**: Al intentar enviar con errores, el sistema NO DEBE enviar nada,
  DEBE mostrar todos los errores junto a cada campo y DEBE desplazar la
  página al primer campo inválido y enfocarlo.
- **FR-010**: Al enviar, el sistema DEBE mandar una única solicitud con
  nombres, apellidos, tipo de documento, número de documento, correo,
  teléfono, mensaje y el token del reCAPTCHA. Fuera de producción el envío
  DEBE ir a un backend simulado; solo producción envía a la API real
  (Clarificación 2026-09-23).
- **FR-011**: Mientras el envío está en curso, el formulario DEBE quedar
  cubierto por una capa con indicador de carga y el texto "Procesando...",
  y DEBE impedir un segundo envío. El botón conserva el texto "Enviar datos".
- **FR-012**: Tras un envío aceptado, el sistema DEBE llevar al visitante a
  `/contacto/gracias`.
- **FR-013**: Ante un rechazo, el sistema DEBE mostrar el mensaje según la
  Historia 2 en una alerta, reiniciar el reCAPTCHA y conservar los datos.
- **FR-014**: `/contacto/gracias` DEBE ser una página independiente (sin
  header, footer ni widget de WhatsApp), accesible sin haber enviado, con el
  título y el texto de agradecimiento del backend y el enlace "REGRESAR A
  INICIO" a `/`, igual a la página de gracias de "Quiero vender".
- **FR-015**: Mientras el contenido carga, la página DEBE mostrar esqueletos;
  si falla, DEBE mostrar un error explícito con reintento sin bloquear el
  formulario (Historia 3).
- **FR-016**: Debajo de la sección de contacto DEBE mostrarse el banner de
  comunidad de WhatsApp, reutilizando el de las páginas anteriores.
- **FR-017**: `/contacto` DEBE declarar título, descripción, canónica propia y
  Open Graph propio, y figurar en el sitemap. `/contacto/gracias` DEBE
  marcarse como no indexable.
- **FR-018**: Las medidas, colores, tipografías y espaciados visibles DEBEN
  coincidir con `https://www.pasalaposta.com/contacto` y
  `https://www.pasalaposta.com/contacto/gracias` a 1440, 1024, 768 y 375px.
- **FR-019**: Los campos de formulario, el desplazamiento al primer campo
  inválido, la lectura de errores del backend y la página de agradecimiento
  DEBEN compartirse con "Quiero vender" sin cambiar su comportamiento ni su
  aspecto en esa página.

### Entidades Clave

- **Contenido de contacto**: título y subtítulo (con formato), imagen,
  título y texto de agradecimiento.
- **Tipo de documento**: identificador y nombre; lista fija de 4 opciones.
- **Mensaje de contacto**: nombres, apellidos, tipo y número de documento,
  correo, teléfono, mensaje y el token del reCAPTCHA.
- **Resultado del envío**: aceptado, o rechazado con un mensaje para
  mostrar (validación, autorización o general).

## Criterios de Éxito *(obligatorio)*

### Resultados Medibles

- **SC-001**: Un visitante completa y envía el formulario en menos de 2
  minutos.
- **SC-002**: El 100% de los intentos de enviar el formulario vacío muestran
  los 8 mensajes con el texto exacto de producción y llevan al visitante al
  primer campo inválido, sin enviar nada.
- **SC-003**: Durante el desarrollo y las pruebas se crean 0 mensajes de
  contacto reales.
- **SC-004**: Ningún doble clic ni reintento durante un envío en curso genera
  un segundo mensaje.
- **SC-005**: En comparación lado a lado con producción a 1440, 1024, 768 y
  375px, cada bloque de `/contacto` y `/contacto/gracias` difiere en 4px o
  menos.
- **SC-006**: El 100% de los envíos rechazados muestran un mensaje
  comprensible y mantienen los datos cargados.
- **SC-007**: Después de compartir los campos y la página de gracias, "Quiero
  vender" conserva el 100% de sus verificaciones automáticas en verde.

## Supuestos

- La página es pública; no hace falta sesión (igual que Angular). El envío no
  lleva credenciales de sesión.
- El endpoint de contenido es `contact-page/1/` y el de envío `contacts/`,
  los mismos que Angular, con los campos observados en producción el
  2026-09-23. Se ignoran `page_title` y `register`.
- El tipo de documento se envía como texto (`"1"`, `"3"`, `"4"` o `"5"`) y el
  teléfono como texto de dígitos, que es lo que declara el backend.
- Un rechazo por validación (400) viene como un objeto campo → mensajes,
  igual que en "Quiero vender"; un rechazo por autorización (401) trae un
  `message`. No se verificó con un envío real.
- El token del reCAPTCHA se entrega al backend, que se asume lo verifica
  (misma consulta pendiente con backend que en `005`).
- Las alertas usan el sistema de notificaciones del sitio (esquina superior
  derecha), no el aviso de Angular que dura 100 segundos.
- La página de gracias es la misma de "Quiero vender" con otros textos.
- No se agregan datos estructurados (Angular no los tiene en esta página).

## Change log

- **2026-11-25** (043): the route `loading.tsx` is removed, so `/contacto` (heading, copy and form) is in the initial HTML and is visible without JavaScript; before, the shell had 15 skeletons. `features/contact/components/contact-skeleton.tsx` is deleted: its only user was that file. See `specs/043-contenido-sin-javascript/`.
