# Especificación de Feature: Página "Términos y condiciones"

**Feature Branch**: `010-terminos-y-condiciones`

**Creado**: 2026-09-24

**Estado**: Borrador

**Input**: Migrar la página "Términos y condiciones" (ruta
`/terminos-y-condiciones`) desde el módulo Angular
`/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/app/main/modules/front/terms-conditions`
a Next.js, con paridad visual y funcional contra producción
(`https://www.pasalaposta.com/terminos-y-condiciones`). Es una página de
texto legal con la misma plantilla que "Política de privacidad" (`009`):
un título, el texto de los términos y el banner de comunidad de WhatsApp.
A diferencia de `009`, el texto lo administra el negocio desde el panel y
llega de la API (`GET /terms/`).

El comportamiento se tomó del código Angular real y de producción
(relevamiento del 2026-09-24):
- `index.component.{html,ts,scss}`, `index.module.ts` e `index.service.ts`.
- Los estilos globales compartidos con la política de privacidad
  (`@core/scss/base/_components.scss`, bloque `.section-legal`), ya
  replicados en la plantilla compartida de `009`.
- `SchemaService.addTermsConditionsSchema()` y la ruta en
  `app-routing.module.ts`.
- La respuesta real de `GET https://api.pasalaposta.com/api/terms/`.
- Producción medida a 1440, 1024, 768 y 375px.

## Clarifications

### Session 2026-09-24 (decisiones delegadas)

El usuario delegó todas las decisiones; se registran acá y son finales.

- Heredadas de features anteriores (aplican a todas):
  - La paridad se compara contra producción.
  - El navegador nunca llama a `api.pasalaposta.com`: el texto se pide
    desde el servidor del sitio.
  - La ruta va en español (`/terminos-y-condiciones`) y los identificadores
    de código y la carpeta de feature en inglés, con el nombre del módulo
    Angular (`features/terms-conditions`).
  - Sin pantalla de carga a nivel de ruta: el contenido completo va en la
    respuesta inicial (lección de `007`).
  - Contenido administrable con una hora de actualización y reintento ante
    error, como `003-quienes-somos`.
- ¿De dónde sale el texto? → De la API, igual que en Angular (`GET
  /terms/`, un único campo con el texto en HTML). El título de la página
  ("¡Términos y condiciones!") es fijo, como en la plantilla Angular; la
  API no lo envía.
- ¿Cada cuánto se actualiza? → Los cambios del panel se ven en una hora
  como máximo (mismo criterio que `003`).
- ¿Se corrige el texto? → No. Se muestra tal cual lo publica el negocio,
  con su numeración (no hay títulos "10." ni "11." y hay dos "14.") y sus
  erratas. Corregirlo es una decisión legal/de contenido; queda como
  follow-up.
- ¿Se conserva el formato del texto? → Sí: párrafos, negritas, líneas en
  blanco entre bloques y los dos enlaces de correo, con la tipografía de
  producción. Como en producción, se ignoran los estilos en línea del
  editor: "Opción 1/2/3" no se ven subrayadas.
- ¿Cómo se marcan los títulos de sección? → Mejora (mismo criterio que
  `009`): cada párrafo que solo contiene un título numerado en negrita
  ("1. INTRODUCCIÓN" … "15. DATOS PERSONALES"; hoy son 14) pasa a ser un
  subtítulo de la página. Se ve igual que en producción, pero los lectores
  de pantalla pueden saltar entre secciones y el orden de encabezados queda
  correcto (título → secciones → banner). Los apartados numerados que
  empiezan con negrita y siguen con texto en el mismo párrafo ("2.1 …",
  "10. EL PROPIETARIO…") quedan como párrafos, igual que en producción.
- ¿Qué pasa si la API falla? → Mejora: producción deja el esqueleto para
  siempre. Acá se muestra el título de la página, un mensaje de error y un
  botón "Reintentar" que vuelve a pedir el texto sin esperar la hora de
  actualización; el banner de comunidad se sigue viendo.
- ¿Qué pasa si la API responde sin texto? → Se muestra el título y un
  mensaje neutro ("Los términos y condiciones no están disponibles en este
  momento."), sin botón (no es una falla; el texto aparecerá cuando el
  negocio lo publique, dentro de la hora de actualización).
- ¿Se migra el pedido a `contact-page/1/` que hace Angular? → No: su
  resultado nunca se usa en la página.
- ¿Se agrega un índice, anclas, fecha de vigencia o un botón para
  descargar/imprimir? → No. Producción no los tiene y la API no envía fecha.
- ¿Qué pasa sin JavaScript? → Se ve la página completa (título, texto
  completo y banner). Producción no muestra nada sin JavaScript.
- ¿Qué metadatos se corrigen? → Producción declara la canónica y el Open
  Graph del home. Se usa la canónica propia
  (`https://www.pasalaposta.com/terminos-y-condiciones`) y un Open Graph
  propio con el título y la descripción de la página.
- ¿Se migran los datos estructurados? → Sí, corregidos: producción declara
  una página web "Términos y Condiciones" con una URL que no existe
  (`/terminos-condiciones`). Se declara la misma página con la URL canónica
  real y Pasa la Posta como editor, como en `009`.
- ¿Se indexa? → Sí, como producción, y entra al sitemap con prioridad baja
  y cambio anual (mismo criterio que `009`).
- ¿Se modifica la plantilla de página legal de `009`? → No; se reutiliza
  sin cambios con su propio título y el texto de la API.

## Escenarios de Usuario y Pruebas *(obligatorio)*

### Historia de Usuario 1 - Leer los términos y condiciones (Prioridad: P1)

Un visitante (con o sin sesión) entra a `/terminos-y-condiciones` desde el
footer ("Términos y condiciones"), desde el registro o desde un enlace
externo, y lee las condiciones de uso de las subastas.

**Por qué esta prioridad**: es el único propósito de la página; los
usuarios aceptan estos términos al registrarse y al pujar.

**Prueba Independiente**: abrir la página, leer el título, recorrer las
secciones y comprobar el primer y el último párrafo y los enlaces de correo.

**Escenarios de Aceptación**:

1. **Dado** que el visitante abre la página, **Entonces** ve el título
   "¡Términos y condiciones!" y el texto completo publicado por el negocio,
   en su orden, justificado, con sus negritas y sus líneas en blanco entre
   bloques.
2. **Dado** un viewport de 992px o más, **Entonces** el texto ocupa una
   columna centrada de 888px de ancho como máximo, con el título en tamaño
   grande; por debajo de 992px ocupa todo el ancho disponible, con el
   título más chico.
3. **Dado** el texto, **Entonces** cada título de sección numerado es un
   subtítulo de la página, en negrita, del mismo tamaño y color que el
   texto, y la página no tiene saltos de nivel entre el título, las
   secciones y el banner.
4. **Dado** un correo enlazado en el texto (`info@pasalaposta.com`),
   **Entonces** se ve en el color de marca, subrayado, y al pulsarlo abre
   el cliente de correo.
5. **Dado** la página cargada, **Entonces** después del texto se ve el
   banner de comunidad de WhatsApp, idéntico al de `/politica-de-privacidad`.
6. **Dado** el footer de cualquier página, **Cuando** el visitante pulsa
   "Términos y condiciones", **Entonces** llega a esta página.

---

### Historia de Usuario 2 - Texto no disponible (Prioridad: P2)

Si el servicio de contenidos falla o no devuelve texto, el visitante lo
entiende y puede reintentar, en lugar de ver un esqueleto eterno.

**Por qué esta prioridad**: producción queda cargando para siempre ante una
falla; es la principal mejora funcional sobre producción.

**Prueba Independiente**: simular una falla y una respuesta vacía del
servicio y observar la página.

**Escenarios de Aceptación**:

1. **Dado** que el servicio falla, **Entonces** se ve el título, el mensaje
   "No pudimos cargar los términos y condiciones en este momento." anunciado
   como alerta, un botón "Reintentar" y el banner de comunidad.
2. **Dado** el error, **Cuando** el visitante pulsa "Reintentar",
   **Entonces** el sitio vuelve a pedir el texto al servicio (sin esperar la
   hora de actualización) y, si responde, muestra los términos.
3. **Dado** que el servicio responde sin texto (vacío o solo espacios),
   **Entonces** se ve el título y el mensaje "Los términos y condiciones no
   están disponibles en este momento.", sin botón.

---

### Historia de Usuario 3 - Encontrar la página desde buscadores y redes (Prioridad: P3)

**Por qué esta prioridad**: requisito constitucional (Principio IX), y
corrige los metadatos y los datos estructurados que producción tiene mal.

**Prueba Independiente**: inspeccionar el HTML servido sin JavaScript.

**Escenarios de Aceptación**:

1. **Dado** que se solicita `/terminos-y-condiciones`, **Entonces** la
   página declara:
   - el título "Términos y condiciones | Pasa La Posta";
   - la descripción "Subasta online en Perú de carros, camiones, chatarra,
     maquinaria pesada, etc.";
   - la canónica `https://www.pasalaposta.com/terminos-y-condiciones`;
   - Open Graph con ese mismo título, descripción y URL.
2. **Dado** el mismo HTML, **Entonces** el título y el texto completo ya
   están en la respuesta inicial, sin depender de JavaScript.
3. **Dado** el mismo HTML, **Entonces** incluye los datos estructurados de
   página web "Términos y Condiciones" con la URL canónica.
4. **Dado** el sitemap del sitio, **Entonces** incluye
   `/terminos-y-condiciones`.

---

### Casos Límite

- **Sin JavaScript**: se ve la página completa (título, texto, banner); no
  se muestra un esqueleto.
- **Pantalla angosta (375px) y zoom 200%**: el texto justificado se
  reacomoda sin desplazamiento lateral; las direcciones web y de correo
  largas no lo provocan.
- **Numeración irregular del texto** (sin "10."/"11." como títulos, "14."
  repetido): se muestra tal cual; solo los párrafos que son únicamente un
  título numerado pasan a subtítulos.
- **Estilos del editor** (subrayados, clases, alineación en línea): se
  ignoran, como en producción; manda la tipografía del sitio.
- **HTML no permitido en el texto** (scripts, imágenes, enlaces
  `javascript:`): se descarta; solo se conserva el formato de texto y los
  enlaces `http(s)`/`mailto`.
- **El negocio cambia el texto**: se ve en una hora como máximo, con la
  misma presentación.
- **Falla del servicio durante la actualización**: la página muestra el
  error con reintento (Historia 2); nunca un esqueleto.

## Requisitos *(obligatorio)*

### Requisitos Funcionales

- **FR-001**: El sistema DEBE servir la página en la ruta pública
  `/terminos-y-condiciones`, accesible sin sesión. El enlace existente del
  footer ya apunta a esa ruta.
- **FR-002**: La página DEBE mostrar el título "¡Términos y condiciones!"
  como su único encabezado principal, en todos los estados (texto, error o
  vacío).
- **FR-003**: La página DEBE mostrar el texto publicado por el negocio
  (servicio de términos) sin cambiar ninguna palabra, conservando párrafos,
  negritas, líneas en blanco y enlaces de correo, e ignorando los estilos
  en línea del editor, como producción.
- **FR-004**: Cada párrafo que solo contiene un título de sección numerado
  en negrita DEBE ser un subtítulo de la página y verse como en producción
  (negrita, mismo tamaño y color que el texto, sin espacio adicional).
- **FR-005**: El texto DEBE ir justificado, en el color secundario del
  sitio, con el tamaño y el interlineado de producción por debajo y desde
  992px; el bloque DEBE tener 888px de ancho máximo centrado desde 992px.
  Los enlaces DEBEN verse en el color de marca, subrayados.
- **FR-006**: La página DEBE mostrar el banner de comunidad de WhatsApp
  después del texto (también en los estados de error y vacío).
- **FR-007**: El título y el texto completo DEBEN estar en el HTML inicial,
  sin depender de JavaScript; la página NO DEBE mostrar un esqueleto en
  lugar del contenido.
- **FR-008**: El texto DEBE pedirse desde el servidor del sitio y
  actualizarse en una hora como máximo; el navegador NO DEBE hacer ninguna
  llamada a `api.pasalaposta.com`, tampoco al reintentar.
- **FR-009**: Si el servicio falla, la página DEBE mostrar un mensaje de
  error anunciado como alerta y un botón "Reintentar" que vuelve a pedir el
  texto sin esperar la actualización (Historia 2).
- **FR-010**: Si el servicio responde sin texto, la página DEBE mostrar un
  mensaje neutro sin botón (Historia 2).
- **FR-011**: El HTML del texto DEBE limpiarse antes de mostrarse: solo
  formato de texto y enlaces `http(s)`/`mailto`; nada ejecutable.
- **FR-012**: La página DEBE declarar título, descripción, canónica propia y
  Open Graph propio (Historia 3), incluir datos estructurados de página web
  "Términos y Condiciones" con la URL canónica real y Pasa la Posta como
  editor, y figurar en el sitemap.
- **FR-013**: Las medidas, colores, tipografías y espaciados visibles DEBEN
  coincidir con `https://www.pasalaposta.com/terminos-y-condiciones` a
  1440, 1024, 768 y 375px, incluidos el título, los párrafos, los títulos
  de sección y los enlaces.
- **FR-014**: Las páginas ya migradas NO DEBEN cambiar: en particular,
  `/politica-de-privacidad` (que comparte la plantilla de página legal) y
  las que usan el banner de comunidad.

### Entidades Clave

- **Términos y condiciones (contenido)**: un texto con formato (HTML de
  editor) administrado por el negocio; puede faltar o fallar.
- **Estado del contenido**: texto disponible, vacío o error.
- **Página legal (plantilla)**: título y cuerpo, ya existente (`009`).
- **Banner CTA community**: contenido fijo, ya existente.

## Criterios de Éxito *(obligatorio)*

### Resultados Medibles

- **SC-001**: El 100% del texto que muestra producción aparece en
  `/terminos-y-condiciones` sin cambios: la comparación del texto completo
  (sin tener en cuenta espacios) con el de producción da igual, con los
  mismos títulos de sección en orden.
- **SC-002**: En comparación lado a lado con producción a 1440, 1024, 768 y
  375px, las diferencias de posición y tamaño de cada bloque (título,
  texto, primer y último título de sección, enlaces, banner de comunidad)
  son de 4px o menos, con los mismos cortes de línea.
- **SC-003**: Una auditoría de accesibilidad automática de la página no
  reporta errores propios de la página, incluido el orden de encabezados
  (los de piezas compartidas, como el banner de comunidad, se registran y
  se resuelven en su propia feature).
- **SC-004**: Una auditoría SEO de la página no reporta faltantes de título,
  descripción, canónica ni Open Graph; la canónica y el Open Graph apuntan
  a `/terminos-y-condiciones`, no al home.
- **SC-005**: Con JavaScript desactivado, el 100% del texto está en la
  página servida y visible; el navegador hace 0 pedidos a
  `api.pasalaposta.com`.
- **SC-006**: La carga de la página no produce saltos de diseño
  perceptibles (desplazamiento acumulado de 0,1 o menos).
- **SC-007**: Ante una falla del servicio, el 100% de las visitas ve el
  título, el mensaje de error y el botón "Reintentar" (nunca un esqueleto
  ni una página en blanco).
- **SC-008**: `/politica-de-privacidad` y las páginas con el banner de
  comunidad no muestran diferencias visuales ni de comportamiento después
  de esta feature.

## Supuestos

- La respuesta del servicio es la de producción del 2026-09-24: un único
  campo `text` con HTML de un editor (párrafos, negritas, tres textos con
  subrayado en línea que Angular descarta, dos enlaces `mailto:`, 90
  párrafos vacíos como separadores).
- El título y la descripción de la página son los de la ruta Angular (la
  descripción es la genérica que comparten las páginas de contenido).
- No hay diferencias de contenido entre visitantes con y sin sesión.
- La barra de countdown comentada en la plantilla Angular, el esqueleto y
  el pedido sin uso a `contact-page/1/` no se migran.
- El menú mobile, el header y el footer los provee el layout compartido
  (`002-layout-compartido`).
- La plantilla de página legal (`009`) ya replica al píxel el bloque de
  estilos que comparten ambas páginas en Angular.
