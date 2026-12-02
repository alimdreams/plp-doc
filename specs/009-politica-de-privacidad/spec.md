# Especificación de Feature: Página "Política de privacidad"

**Feature Branch**: `009-politica-de-privacidad`

**Creado**: 2026-09-24

**Estado**: Borrador

**Input**: Migrar la página "Política de privacidad" (ruta
`/politica-de-privacidad`) desde el módulo Angular
`/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/app/main/modules/front/privacy-policies`
a Next.js, con paridad visual y funcional contra producción
(`https://www.pasalaposta.com/politica-de-privacidad`). Es una página de
texto legal: un título, un párrafo de introducción, 15 secciones numeradas
y el banner de comunidad de WhatsApp. Dejar listas las piezas comunes para
`010-terminos-y-condiciones`, que usa la misma plantilla.

El comportamiento se tomó del código Angular real y de producción
(relevamiento del 2026-09-24):
- `index.component.{html,ts,scss}`, `index.module.ts`, `index.service.ts` y
  `data.ts` (el texto completo de la política).
- Los estilos globales compartidos con Términos y condiciones
  (`@core/scss/base/_components.scss`, bloque `.section-legal`).
- `SchemaService.addPrivacyPolicySchema()` y la ruta en
  `app-routing.module.ts`.
- El módulo hermano `front/terms-conditions` (misma plantilla, texto desde
  la API) para decidir qué se comparte.
- Producción medida a 1440, 1024, 768 y 375px.

## Clarifications

### Session 2026-09-24 (decisiones delegadas)

El usuario delegó todas las decisiones; se registran acá y son finales.

- Heredadas de features anteriores (aplican a todas):
  - La paridad se compara contra producción.
  - El navegador nunca llama a `api.pasalaposta.com`.
  - La ruta va en español (`/politica-de-privacidad`) y los identificadores
    de código y la carpeta de feature en inglés, con el nombre del módulo
    Angular (`features/privacy-policies`).
  - Sin pantalla de carga a nivel de ruta: el contenido completo va en la
    respuesta inicial (lección de `007`).
- ¿De dónde sale el texto? → Es fijo, igual que en Angular: vive en el
  código del sitio (`data.ts`), no en la API. Se verificó que el texto que
  muestra producción es exactamente el de `data.ts`. Consecuencia: la
  página no tiene estados de carga, vacío ni error. Si el negocio cambia la
  política, se edita en el código, como hoy.
- ¿Se corrige el texto? → No. Se copia literal, con sus erratas (por
  ejemplo, el segundo párrafo de la sección 13 repite el de la 14, y
  "subjet"). Corregirlo es una decisión legal/de contenido; queda como
  follow-up.
- ¿Se conserva la numeración de las secciones? → Sí, se ve igual que en
  producción ("1. INFORMACIÓN RECOPILADA").
- ¿Cómo se marcan los títulos de sección? → Mejora: cada uno de los 15
  títulos es un subtítulo de la página (producción los pone en negrita
  dentro de un único párrafo). Se ven igual que en producción, pero los
  lectores de pantalla pueden saltar entre secciones y el orden de
  encabezados de la página queda correcto (título → secciones → banner).
- ¿Se agrega un índice, enlaces a cada sección o un botón para descargar o
  imprimir? → No. Producción no los tiene; quedan fuera de alcance.
- ¿Se enlazan el correo `info@pasalaposta.com`, `www.pasalaposta.com` o
  "Contacto", que aparecen como texto? → No. En producción son texto plano
  y la política se copia literal; queda como follow-up de contenido.
- ¿Se muestra una fecha de vigencia o de última actualización? → No.
  Producción no la tiene y no hay un dato confiable para mostrarla.
- ¿Qué pasa sin JavaScript? → Se ve la página completa (título, las 15
  secciones y el banner). Nunca se muestra un esqueleto en lugar del texto.
  Producción, en cambio, no muestra nada sin JavaScript.
- ¿Qué metadatos se corrigen? → Producción declara la canónica y el Open
  Graph del home. Se usa la canónica propia
  (`https://www.pasalaposta.com/politica-de-privacidad`) y un Open Graph
  propio con el título y la descripción de la página.
- ¿Se migran los datos estructurados? → Sí, corregidos: producción declara
  una página web "Política de Privacidad" con una URL que no existe
  (`/politica-privacidad`). Se declara la misma página con la URL canónica
  real y Pasa la Posta como editor.
- ¿Se indexa? → Sí, como producción, y entra al sitemap con prioridad baja
  y cambio anual (es un texto que casi no cambia).
- ¿Qué se deja listo para Términos y condiciones (`010`)? → La plantilla
  visual de página legal (márgenes, ancho de lectura, título y tipografía
  del texto, subtítulos y enlaces) queda como pieza compartida del sitio,
  sin contenido propio. `010` la reutiliza con su propio título y su texto,
  que viene de la API. Esta feature no implementa nada de `010`.

## Escenarios de Usuario y Pruebas *(obligatorio)*

### Historia de Usuario 1 - Leer la política de privacidad (Prioridad: P1)

Un visitante (con o sin sesión) entra a `/politica-de-privacidad` desde el
footer ("Políticas de privacidad") o desde un enlace externo, y lee cómo
Pasa La Posta trata sus datos personales.

**Por qué esta prioridad**: es el único propósito de la página, y es un
texto que la ley exige tener publicado.

**Prueba Independiente**: abrir la página, leer el título, contar las 15
secciones y comprobar el primer y el último párrafo.

**Escenarios de Aceptación**:

1. **Dado** que el visitante abre la página, **Entonces** ve el título
   "Política de privacidad y tratamiento de datos personales", el párrafo
   de introducción y las 15 secciones en orden, cada una con su título
   numerado en negrita y su texto justificado.
2. **Dado** un viewport de 992px o más, **Entonces** el texto ocupa una
   columna centrada de 888px de ancho como máximo, con el título en tamaño
   grande; por debajo de 992px ocupa todo el ancho disponible, con el
   título más chico.
3. **Dado** dos secciones consecutivas, **Entonces** entre el final de una
   y el título de la siguiente hay una línea en blanco, como en producción.
4. **Dado** la página cargada, **Entonces** después del texto se ve el
   banner de comunidad de WhatsApp, idéntico al de `/quienes-somos`.
5. **Dado** el footer de cualquier página, **Cuando** el visitante pulsa
   "Políticas de privacidad", **Entonces** llega a esta página.

---

### Historia de Usuario 2 - Ubicar una sección con lector de pantalla o búsqueda (Prioridad: P2)

Un visitante que usa lector de pantalla, o que busca un tema puntual
(por ejemplo, sus derechos de acceso), quiere llegar directo a la sección.

**Por qué esta prioridad**: el texto es largo (unas 15.500 letras); sin
estructura, un lector de pantalla lo lee como un único bloque.

**Prueba Independiente**: recorrer los encabezados de la página con un
lector de pantalla y buscar un texto con la búsqueda del navegador.

**Escenarios de Aceptación**:

1. **Dado** un lector de pantalla, **Entonces** la página tiene un único
   encabezado principal (el título) y 15 subtítulos, uno por sección, en
   orden, seguidos del encabezado del banner de comunidad, sin saltos de
   nivel.
2. **Dado** la búsqueda del navegador (Ctrl/Cmd+F) de "DERECHOS DE
   ACCESO", **Entonces** encuentra el título de la sección 8.

---

### Historia de Usuario 3 - Encontrar la página desde buscadores y redes (Prioridad: P3)

**Por qué esta prioridad**: requisito constitucional (Principio IX), y
corrige los metadatos y los datos estructurados que producción tiene mal.

**Prueba Independiente**: inspeccionar el HTML servido sin JavaScript.

**Escenarios de Aceptación**:

1. **Dado** que se solicita `/politica-de-privacidad`, **Entonces** la
   página declara:
   - el título "Política de privacidad | Pasa La Posta";
   - la descripción "Subasta online en Perú de carros, camiones, chatarra,
     maquinaria pesada, etc.";
   - la canónica `https://www.pasalaposta.com/politica-de-privacidad`;
   - Open Graph con ese mismo título, descripción y URL.
2. **Dado** el mismo HTML, **Entonces** el título, la introducción y las 15
   secciones completas ya están en la respuesta inicial, sin depender de
   JavaScript.
3. **Dado** el mismo HTML, **Entonces** incluye los datos estructurados de
   página web "Política de Privacidad" con la URL canónica.
4. **Dado** el sitemap del sitio, **Entonces** incluye
   `/politica-de-privacidad`.

---

### Casos Límite

- **Sin JavaScript**: se ve la página completa (título, 15 secciones,
  banner de comunidad); no se muestra un esqueleto.
- **Pantalla angosta (375px)**: el título ocupa tres líneas y el texto
  justificado no desborda horizontalmente; las palabras largas
  ("confidencialidad", direcciones de correo) no provocan desplazamiento
  lateral.
- **Texto repetido**: el segundo párrafo de la sección 13 es igual al de la
  sección 14; se muestra así (literal).
- **Direcciones y correos en el texto**: se muestran como texto, sin
  enlace, como en producción.
- **Zoom del navegador al 200%**: el texto se reacomoda sin desplazamiento
  lateral.
- **Pantalla de carga**: no existe; ni siquiera en navegación interna desde
  el footer se muestra un esqueleto en lugar del texto.

## Requisitos *(obligatorio)*

### Requisitos Funcionales

- **FR-001**: El sistema DEBE servir la página en la ruta pública
  `/politica-de-privacidad`, accesible sin sesión. El enlace existente del
  footer ya apunta a esa ruta.
- **FR-002**: La página DEBE mostrar el título "Política de privacidad y
  tratamiento de datos personales" como su único encabezado principal.
- **FR-003**: La página DEBE mostrar el texto literal de producción: el
  párrafo de introducción y las 15 secciones en su orden, con sus títulos
  numerados y sus 28 párrafos, sin cambiar ninguna palabra (Clarifications).
- **FR-004**: Cada título de sección DEBE ser un subtítulo de la página y
  verse como en producción (negrita, mismo tamaño y color que el texto),
  con una línea en blanco antes.
- **FR-005**: El texto DEBE ir justificado, en el color secundario del
  sitio, con el tamaño y el interlineado de producción por debajo y desde
  992px; el bloque DEBE tener 888px de ancho máximo centrado desde 992px.
- **FR-006**: La página DEBE mostrar el banner de comunidad de WhatsApp
  después del texto, reutilizando el de `003-quienes-somos`.
- **FR-007**: El título y el texto completo DEBEN estar en el HTML inicial,
  sin depender de JavaScript; la página NO DEBE mostrar un esqueleto en
  lugar del contenido.
- **FR-008**: La página DEBE declarar título, descripción, canónica propia y
  Open Graph propio (Historia 3), y la ruta DEBE figurar en el sitemap.
- **FR-009**: La página DEBE incluir datos estructurados de página web
  "Política de Privacidad" con la URL canónica real y Pasa la Posta como
  editor.
- **FR-010**: El navegador NO DEBE hacer ninguna llamada a
  `api.pasalaposta.com` al cargar la página.
- **FR-011**: Las medidas, colores, tipografías y espaciados visibles DEBEN
  coincidir con `https://www.pasalaposta.com/politica-de-privacidad` a
  1440, 1024, 768 y 375px, incluidos el título, los párrafos y los títulos
  de sección.
- **FR-012**: La plantilla visual de página legal (espaciado de la sección,
  ancho de lectura, título, tipografía del texto, subtítulos y enlaces)
  DEBE quedar como pieza compartida sin contenido propio, reutilizable por
  `010-terminos-y-condiciones` con otro título y otro texto.
- **FR-013**: Las páginas ya migradas NO DEBEN cambiar: en particular, el
  banner de comunidad sigue igual en `/quienes-somos`, `/como-participar`,
  `/apoyo-social` y `/preguntas-frecuentes`.

### Entidades Clave

- **Política de privacidad**: título, párrafo de introducción y 15
  secciones; cada sección tiene número (posición), título y uno o más
  párrafos. Contenido fijo.
- **Página legal (plantilla)**: título y cuerpo; sin contenido propio.
  La usan esta página y, en `010`, Términos y condiciones.
- **Banner CTA community**: contenido fijo, ya existente.

## Criterios de Éxito *(obligatorio)*

### Resultados Medibles

- **SC-001**: El 100% del texto de producción aparece en
  `/politica-de-privacidad` sin cambios: la comparación del texto completo
  (sin tener en cuenta espacios) con el de producción da igual, y están los
  15 títulos en orden.
- **SC-002**: En comparación lado a lado con producción a 1440, 1024, 768 y
  375px, las diferencias de posición y tamaño de cada bloque (título,
  texto, primer y último título de sección, banner de comunidad) son de 4px
  o menos.
- **SC-003**: Una auditoría de accesibilidad automática de la página no
  reporta errores propios de la página, incluido el orden de encabezados
  (los de piezas compartidas con otras páginas, como el banner de
  comunidad, se registran y se resuelven en su propia feature).
- **SC-004**: Una auditoría SEO de la página no reporta faltantes de título,
  descripción, canónica ni Open Graph; la canónica y el Open Graph apuntan
  a `/politica-de-privacidad`, no al home.
- **SC-005**: Con JavaScript desactivado, el 100% del texto está en la
  página servida y visible.
- **SC-006**: La carga de la página no produce saltos de diseño
  perceptibles (desplazamiento acumulado de 0,1 o menos).
- **SC-007**: `/quienes-somos`, `/como-participar`, `/apoyo-social` y
  `/preguntas-frecuentes` no muestran diferencias visuales ni de
  comportamiento después de esta feature.

## Supuestos

- El texto de producción es el de `data.ts` de Angular (verificado el
  2026-09-24: el contenido que muestra producción es idéntico, sin el
  estilo en línea que Angular descarta).
- El título y la descripción de la página son los de la ruta Angular (la
  descripción es la genérica que comparten las páginas de contenido).
- No hay diferencias de contenido entre visitantes con y sin sesión.
- La barra de countdown comentada en la plantilla Angular y el esqueleto
  (que en esta página nunca se ve) no se migran.
- El menú mobile, el header y el footer los provee el layout compartido
  (`002-layout-compartido`).
- Términos y condiciones (`010`) es otro módulo Angular con la misma
  plantilla y los mismos estilos, pero con el texto desde la API; se
  especifica y se implementa en su propia feature.
