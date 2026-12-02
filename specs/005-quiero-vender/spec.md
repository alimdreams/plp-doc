# Especificación de Feature: Wizard "Quiero vender"

**Feature Branch**: `005-quiero-vender`

**Creado**: 2026-09-23

**Estado**: Borrador

**Input**: Migrar el wizard "Quiero vender" (rutas `/quiero-vender`,
`/quiero-vender/paso/1..3` y `/quiero-vender/gracias/:tipo`) desde el módulo
Angular
`/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/app/main/modules/front/want-to-sell`
a Next.js, con paridad visual y funcional contra producción
(`https://www.pasalaposta.com/quiero-vender/paso/1`). Es un formulario público
de 3 pasos que envía una solicitud de venta al backend.

El comportamiento se tomó del código Angular real:
- `index.component.{html,ts}`, `index.service.ts`, `index.model.ts`,
  `sell-guard.guard.ts` y `thank/`.
- Los formularios `component/form/account` y
  `component/form/personal-information`.
- El componente compartido `core/components/forms/person-type` y el
  stepper `app-step-component`.
- El payload real de producción `GET {API}/want-to-sell-page/1/` y el envío
  `POST {API}/want_to_sell/`.

## Clarifications

### Session 2026-09-23

- Heredadas de features anteriores (aplican a todas):
  - La paridad se compara contra producción.
  - El servidor llama directo a `api.pasalaposta.com`; el navegador nunca
    lo hace (CORS).
  - Las rutas van en español (`/quiero-vender/...`) y los identificadores
    de código y la carpeta de feature en inglés (`features/want-to-sell`).
- Q: ¿A qué backend se envían las solicitudes mientras se desarrolla y se
  prueba? → A: En desarrollo y tests, el envío va a un backend simulado del
  lado del servidor, que responde éxito, rechazo con errores de validación o
  error general. Solo el deploy de producción envía a la API real. Así
  ninguna prueba crea una solicitud de venta real.
- Q: ¿Qué clave de reCAPTCHA se usa? → A: La site key de producción del
  Angular (`6Lcb1YAaAAAAADS6FcR_ch2qa-QnggBTa8-3KGZE`). Consecuencia: si
  `localhost` no está entre sus dominios permitidos, el widget no funciona
  en local. Los tests E2E no dependen de él, porque con el backend simulado
  el reCAPTCHA también se simula.

## Escenarios de Usuario y Pruebas *(obligatorio)*

### Historia de Usuario 1 - Enviar una solicitud de venta como persona natural (Prioridad: P1)

Un visitante, sin necesidad de sesión, quiere que Pasa La Posta subaste sus
bienes. En 3 pasos elige "Persona Natural", marca qué bienes quiere vender
con su valor estimado y un mensaje, completa sus datos de contacto, pasa el
reCAPTCHA y envía la solicitud. Después ve una página de agradecimiento.

**Por qué esta prioridad**: es el flujo principal de captación de
vendedores; sin él la página no cumple su propósito comercial.

**Prueba Independiente**: completar los 3 pasos como persona natural y
verificar que la solicitud se envía con los datos correctos y que se muestra
la página de gracias.

**Escenarios de Aceptación**:

1. **Dado** que el visitante abre `/quiero-vender`, **Entonces** es
   redirigido a `/quiero-vender/paso/1`.
2. **Dado** el paso 1, **Entonces** ve:
   - el título "Quiero vender" con su subtítulo;
   - un indicador de 3 pasos con el 1 activo;
   - el título y el subtítulo del paso 1 (desde el backend);
   - dos opciones con ícono, "Persona Natural" y "Persona Jurídica";
   - el botón "Siguiente", deshabilitado hasta elegir una opción.
3. **Dado** que elige "Persona Natural" y pulsa "Siguiente", **Entonces**
   pasa al paso 2 y la URL cambia a `/quiero-vender/paso/2`.
4. **Dado** el paso 2, **Entonces** ve:
   - la lista de tipos de bienes como casillas de selección (desde el
     backend);
   - el campo "Valor estimado de los activos a subastar (USD)", con formato
     de moneda;
   - el campo "Mensaje", con un contador "N / 500 caracteres max.";
   - los botones "Anterior" y "Siguiente".
5. **Dado** el paso 2 con al menos un bien marcado, un valor y un mensaje,
   **Cuando** pulsa "Siguiente", **Entonces** pasa al paso 3
   (`/quiero-vender/paso/3`).
6. **Dado** el paso 3 como persona natural, **Entonces** ve:
   - Nombres, Apellidos, Tipo de documento (desde el backend), Nro.
     Documento, Correo electrónico y Teléfono;
   - el reCAPTCHA;
   - los botones "Anterior" y "Enviar datos".
7. **Dado** el paso 3 completo y válido con el reCAPTCHA resuelto,
   **Cuando** pulsa "Enviar datos", **Entonces**:
   - la solicitud se envía con los datos de los 3 pasos (los bienes, como
     la lista de los marcados);
   - mientras se envía, el formulario queda bloqueado con un indicador de
     carga y no se puede enviar dos veces;
   - si el envío se acepta, el borrador se borra y el visitante llega a
     `/quiero-vender/gracias/1`, con el título y el texto de agradecimiento
     del backend.

---

### Historia de Usuario 2 - Enviar una solicitud como persona jurídica (Prioridad: P1)

Una empresa hace lo mismo, pero en el paso 3 también completa los datos de
la empresa.

**Por qué esta prioridad**: las empresas son una parte central de los
vendedores; el flujo es el mismo con campos adicionales obligatorios.

**Prueba Independiente**: completar los 3 pasos como persona jurídica y
verificar que los datos de empresa se exigen y se envían.

**Escenarios de Aceptación**:

1. **Dado** que eligió "Persona Jurídica", **Cuando** llega al paso 3,
   **Entonces** además de los datos de contacto ve la sección con el título
   y el subtítulo de empresa (desde el backend): Razón social, RUC, Rubro
   (desde el backend) y Dirección, todos obligatorios.
2. **Dado** el envío como persona jurídica, **Entonces** la solicitud incluye
   los datos de empresa y el visitante llega a `/quiero-vender/gracias/2`.
3. **Dado** que eligió "Persona Natural", **Entonces** la sección de empresa
   no se muestra y sus datos no se envían.

---

### Historia de Usuario 3 - Volver atrás y retomar sin perder datos (Prioridad: P2)

El visitante puede volver a pasos anteriores con "Anterior". Si recarga la
página o vuelve más tarde, conserva lo que ya completó y no puede saltar a
un paso cuyos anteriores no terminó.

**Por qué esta prioridad**: evita perder datos y frustración en un formulario
largo, pero el envío funciona sin esto.

**Prueba Independiente**: completar el paso 1 y parte del 2, recargar, volver
atrás y verificar que los datos siguen; intentar abrir el paso 3 directo por
URL sin completar el 2.

**Escenarios de Aceptación**:

1. **Dado** el paso 2 o el 3, **Cuando** pulsa "Anterior", **Entonces** vuelve
   al paso previo con sus datos cargados, y lo que escribió en el paso actual
   se conserva para cuando regrese.
2. **Dado** que completó pasos, **Cuando** recarga la página, **Entonces**
   sigue en el mismo paso con los datos cargados.
3. **Dado** que no completó el paso 1, **Cuando** abre
   `/quiero-vender/paso/2` directamente, **Entonces** es redirigido a
   `/quiero-vender/paso/1`. Lo mismo para el paso 3 sin haber completado
   el 2: se redirige al paso 2.
4. **Dado** un número de paso inválido (por ejemplo `/quiero-vender/paso/9`
   o `/quiero-vender/paso/abc`), **Entonces** es redirigido a
   `/quiero-vender/paso/1`.

---

### Historia de Usuario 4 - Ver errores de validación y de envío (Prioridad: P2)

**Por qué esta prioridad**: sin mensajes claros el visitante no sabe por qué
no avanza o por qué falló el envío.

**Prueba Independiente**: intentar avanzar con campos vacíos o inválidos y
simular un rechazo del backend.

**Escenarios de Aceptación**:

1. **Dado** un campo obligatorio vacío, **Cuando** el visitante intenta
   avanzar, **Entonces** el campo muestra el mensaje de Angular ("(*) Campo
   requerido." o, en valor estimado, correo y número de documento,
   "(*) Campo requerido") y la página
   se desplaza al primer campo inválido.
2. **Dado** el paso 2 sin ningún bien marcado, **Entonces** se muestra
   "(*) Campo requerido." bajo la lista.
3. **Dado** un correo con formato inválido o un número de documento con
   caracteres no numéricos, **Entonces** se muestra el error correspondiente.
4. **Dado** que el backend rechaza el envío con errores de validación,
   **Entonces** se muestran esos mensajes en una alerta, el reCAPTCHA se
   reinicia y los datos siguen cargados.
5. **Dado** cualquier otro fallo del envío, **Entonces** se muestra "Error al
   procesar datos", el reCAPTCHA se reinicia y los datos siguen cargados.

---

### Historia de Usuario 5 - Encontrar la página desde buscadores (Prioridad: P3)

**Por qué esta prioridad**: requisito constitucional (Principio IX).

**Prueba Independiente**: inspeccionar el HTML servido de
`/quiero-vender/paso/1`.

**Escenarios de Aceptación**:

1. **Dado** `/quiero-vender/paso/1`, **Entonces** la página declara:
   - el título "Quiero vender | Pasa La Posta";
   - la descripción "Subasta online en Perú de carros, camiones, chatarra,
     maquinaria pesada, etc.";
   - su URL canónica (`/quiero-vender/paso/1`) y Open Graph.
2. **Dado** los pasos 2 y 3 y la página de gracias, **Entonces** no se
   indexan, porque dependen del avance del visitante.

---

### Casos Límite

- **Error al cargar el contenido del backend** (títulos, bienes, tipos de
  documento, rubros): se muestra un error explícito con opción de
  reintentar, en lugar del esqueleto infinito de Angular. No se puede
  avanzar sin esas listas.
- **Estado de carga**: esqueletos con la forma del título, 2 líneas de texto
  y las 2 opciones de tipo de persona, como en Angular.
- **Lista de bienes, tipos de documento o rubros vacía**: el paso muestra un
  error explícito; no se puede completar un campo obligatorio sin opciones.
- **Valor estimado**: se escribe con formato de moneda (separadores de
  miles) y se envía como número. Un valor que no es numérico muestra
  "(*) Solo números".
- **Teléfono y RUC**: solo aceptan dígitos.
- **Mensaje**: máximo 500 caracteres; el contador lo refleja.
- **El visitante cambia de tipo de persona** después de haber completado el
  paso 3: los campos de empresa aparecen o desaparecen según el nuevo tipo,
  y su obligatoriedad cambia con él.
- **reCAPTCHA en local**: si `localhost` no está entre los dominios
  permitidos de la site key, el widget muestra un error y no se puede enviar
  a mano en local. No afecta a los tests E2E (backend y reCAPTCHA simulados).
- **Doble envío**: mientras hay un envío en curso, pulsar de nuevo no genera
  un segundo envío.
- **Página de gracias sin haber enviado**: se muestra igual; su contenido
  viene del backend según el tipo de persona.
- **Tipo de persona en la página de gracias**: `1` muestra el agradecimiento
  de persona natural y `2` el de persona jurídica. Angular tiene un bug que
  siempre muestra el de jurídica; hoy los dos textos son iguales, así que no
  se ve diferencia.
- **Bienes, documentos y rubros**: se muestran en el orden del backend.

## Requisitos *(obligatorio)*

### Requisitos Funcionales

- **FR-001**: `/quiero-vender` DEBE redirigir a `/quiero-vender/paso/1`. Los
  pasos DEBEN ser rutas públicas, accesibles sin sesión.
- **FR-002**: El contenido del wizard (títulos, subtítulos, bienes, tipos de
  documento, rubros y textos de agradecimiento) DEBE obtenerse del backend
  (recurso "want-to-sell-page", registro 1) desde el servidor. El navegador
  nunca llama directo a `api.pasalaposta.com`.
> **Changed 2026-11-27** (owner): the wizard gets a visual refresh. The title is bold; the stepper shows a label under each circle ("Tipo de persona", "Bienes", "Contacto"), a check on completed steps, a ring on the current one and muted upcoming steps, with a lime-to-blue fill on the lines. The stepper and the step content sit in one plain white area with rounded corners, with no border, no box-shadow and no accent bar. The person type cards are bordered tiles with a helper line ("Vendo a título personal" / "Vendo como empresa"), a tinted, check-marked selected state and a lift on hover. The footer buttons carry arrow icons.

- **FR-003**: Cada paso DEBE mostrar el indicador de 3 pasos con el paso
  actual y los ya completados marcados.
- **FR-004**: El paso 1 DEBE permitir elegir exactamente un tipo de persona
  ("Persona Natural" o "Persona Jurídica"); "Siguiente" queda deshabilitado
  hasta elegir.
- **FR-005**: El paso 2 DEBE exigir al menos un bien marcado, el valor
  estimado en USD (numérico, con formato de moneda) y un mensaje de hasta 500
  caracteres con contador.
- **FR-006**: El paso 3 DEBE exigir nombres, apellidos, tipo y número de
  documento (numérico), correo con formato válido, teléfono (numérico) y el
  reCAPTCHA resuelto. Para persona jurídica DEBE exigir además razón social,
  RUC (numérico), rubro y dirección.

> **Changed 2026-11-25** (owner): the document number follows the rule of the selected document type, shared with `/registrarse` (`shared/lib/document-rules.ts`): DNI 8 digits; carnet de extranjería 9–12 digits; pasaporte 6–12 uppercase alphanumeric; otro 4–20 alphanumeric. The input filters as it is typed and the server re-validates with the CMS types. If the CMS types can't be read, only "required" and a 20-character cap apply, with the message "(*) El número de documento no puede tener más de 20 caracteres." The phone is exactly 9 digits (`ERROR_PHONE_DIGITS`), filtered as typed, with the required message kept as is.

- **FR-007**: El sistema DEBE guardar el avance del visitante (tipo de
  persona y datos de cada paso) para que "Anterior", recargar la página o
  volver más tarde no pierdan datos, y DEBE borrarlo tras un envío aceptado.
- **FR-008**: El sistema DEBE impedir el acceso a un paso cuyos pasos previos
  no se completaron, y a números de paso inválidos, redirigiendo según la
  Historia 3. Esta validación DEBE ocurrir antes de mostrar la página.
- **FR-009**: Al enviar, el sistema DEBE mandar una única solicitud con: los
  datos de los 3 pasos; los bienes como la lista de los marcados; el valor
  como número; `person_type`; `auction_qty = 1`; `terms_conditions = true`;
  y el token del reCAPTCHA. Para persona natural NO DEBE incluir los datos de
  empresa. Fuera de producción el envío DEBE ir a un backend simulado; solo
  producción envía a la API real (Clarificación 2026-09-23).
- **FR-010**: Mientras el envío está en curso, el formulario DEBE mostrar un
  indicador de carga e impedir un segundo envío.
- **FR-011**: Tras un envío aceptado, el sistema DEBE llevar al visitante a
  `/quiero-vender/gracias/{tipo}` y mostrar el título y el texto de
  agradecimiento del backend correspondientes al tipo de persona.

> **Changed 2026-11-27** (owner): the thank-you page is redesigned like the approved `/registrarse/gracias` page. It uses the shared `ThanksCard` (`shared/components/thanks-card.tsx`) with a lime wash, the standalone header with the dark logo and the "Visítanos" socials on mobile, a top-aligned card with a pulsing lime `Handshake` icon, the CMS title and text (as they come), the three next steps under "Próximos pasos", a tip ("Mantén tu teléfono y tu correo disponibles para que podamos contactarte."), and the actions "Ir al inicio" (`/`, primary) and "Ver subastas" (`/subastas`, outline). On a CMS failure the card shows the same error and actions. The route and the `"1"` / otherwise copy selection are unchanged.
- **FR-012**: Ante un rechazo del backend, el sistema DEBE mostrar los
  mensajes según la Historia 4, reiniciar el reCAPTCHA y conservar los
  datos.
- **FR-013**: Los errores de validación DEBEN mostrarse junto a cada campo, y
  al intentar avanzar con errores la página DEBE desplazarse al primer campo
  inválido.
- **FR-014**: El reCAPTCHA (v2, casilla "No soy un robot", en español) DEBE
  validar que quien envía es una persona, con la site key de producción del
  Angular (Clarificación 2026-09-23). Sin reCAPTCHA resuelto no se puede
  enviar.
- **FR-015**: `/quiero-vender/paso/1` DEBE declarar título, descripción,
  canónica y Open Graph, y figurar en el sitemap. Los pasos 2 y 3 y la página
  de gracias DEBEN marcarse como no indexables.
- **FR-016**: Debajo del wizard DEBE mostrarse el banner de comunidad de
  WhatsApp, reutilizando el de las páginas anteriores.
- **FR-017**: Las medidas, colores, tipografías y espaciados visibles DEBEN
  coincidir con `https://www.pasalaposta.com/quiero-vender/paso/1` (y los
  pasos 2 y 3) a 1440px y 375px.

### Entidades Clave

- **Contenido del wizard**: título y subtítulo general; título y subtítulo
  de cada paso y de la sección de empresa; textos de agradecimiento para
  persona natural y jurídica; listas de bienes, tipos de documento y rubros
  (cada ítem con id y nombre).
- **Borrador de solicitud**: tipo de persona; bienes marcados, valor
  estimado y mensaje; datos de contacto; datos de empresa (solo persona
  jurídica); y qué pasos están completos.
- **Solicitud de venta**: el borrador completo, más la cantidad de subastas
  (1), la aceptación de términos y el token del reCAPTCHA.

## Criterios de Éxito *(obligatorio)*

### Resultados Medibles

- **SC-001**: Un visitante completa el wizard y envía la solicitud en menos
  de 3 minutos.
- **SC-002**: El 100% de los intentos de abrir un paso sin haber completado
  los previos terminan en el paso correcto, sin mostrar el formulario
  bloqueado.
- **SC-003**: El 100% de los datos ya completados se conservan al volver
  atrás o recargar, hasta que el envío se acepta.
- **SC-004**: Ningún doble clic ni reintento durante un envío en curso
  genera una segunda solicitud.
- **SC-005**: En comparación lado a lado con producción a 1440px y 375px,
  cada bloque de los 3 pasos difiere en 4px o menos.
- **SC-006**: El 100% de los envíos rechazados por el backend muestran un
  mensaje comprensible y mantienen los datos cargados.

## Supuestos

- El wizard es público; no hace falta sesión (igual que Angular).
- El endpoint de contenido es `want-to-sell-page/1/` y el de envío
  `want_to_sell/`, los mismos que Angular, con los campos observados en
  producción el 2026-09-23.
- El envío agrega `auction_qty = 1` y `terms_conditions = true`, igual que
  Angular.
- Los errores de validación que devuelve el backend (400) vienen como un
  objeto de campo → mensajes, que se muestran en una alerta; Angular los
  formatea con `AppUtils.showErrors`.
- La página de gracias es pública y no necesita haber pasado por el envío.
- Debajo del wizard se muestra el banner de comunidad, como en Angular.
- La barra de countdown comentada en Angular no se migra.
- El schema `WantToSell` que Angular agrega (`addWantToSellSchema`) se
  evalúa en el plan.

## Change log

- **2026-11-27** (owner): "puedes mejorar visualmente también" (step 1: title, stepper, "Tipo de persona", the two person cards and "Siguiente"), then "pero no coloques un borde ni box-shadow". The wizard gets a visual refresh that keeps the vertical spacing above: bold page title; a stepper with a label under each circle ("Tipo de persona", "Bienes", "Contacto"), a check on completed steps, a ring on the current one, muted upcoming steps and lime-to-blue line fills (500 ms, motion-safe); the stepper and the step content in one plain white, rounded area with no border, no box-shadow and no accent bar (owner: "la línea que está encima de los tabs eliminar"); the stepper separator is a `pb-6 mb-6 border-b` line instead of the old 20 px band; person cards are `rounded-2xl border-2` tiles with an icon circle holding a lucide icon (`UserRound` for Persona Natural, `Building2` for Persona Jurídica; owner: "mejorar el ícono de Tipo de persona para persona natural y jurídica"; the legacy Angular paths are removed), the circle turning lime with dark icon when selected, a helper line, a selected state (brand border, tint, lime icon circle and check badge) and a lift on hover, in one column and two from 640 px; bold section titles (xl → 2xl); arrow icons on "Siguiente" and "Anterior". Step 2: the interests checkbox grid is one column below 480 px and two from 480 px, with labels that wrap, so "Vehículos pesados" no longer runs past the 660 px column (noticed by the owner in the browser, not requested). Radio semantics, keyboard, validation, draft and navigation are unchanged. Files: app/(public)/quiero-vender/paso/[step]/page.tsx, features/want-to-sell/constants.ts, features/want-to-sell/components/{wizard-stepper,step-form-layout,person-type-step,assets-step,contact-step}.tsx, features/want-to-sell/components/fields/asset-checkbox-list.tsx, and the want-to-sell tests (wizard-stepper, step-form-layout, person-type-step, step-buttons, asset-checkbox-list).
- **2026-11-27** (owner): The wizard's vertical gaps are tighter ("en quiero-vender reduce los espacios verticales"): the page section goes from 32/80 px to 24/32 px top and bottom (which also shrinks the gap before the community banner), the heading block keeps 24 px below at every width (was 64 px from 992 px), the stepper band's padding goes from 32 to 20 px, and the footer keeps 24 px above the buttons (was 40 px from 992 px). Files: app/(public)/quiero-vender/paso/[step]/page.tsx, features/want-to-sell/components/wizard-stepper.tsx, features/want-to-sell/components/step-form-layout.tsx, features/want-to-sell/__tests__/wizard-stepper.test.tsx, features/want-to-sell/__tests__/step-form-footer.test.tsx.
- **2026-11-27** (owner): "ahora mejora esta página /quiero-vender/gracias/1", following the approved register thank-you redesign. The page moves to the shared `ThanksCard` (`shared/components/thanks-card.tsx`), which `RegisterThanks` now also uses: lime wash, standalone header with the dark logo and mobile socials, top-aligned card with a pulsing lime `Handshake` icon, the CMS title and text, the three next steps ("Próximos pasos"), a tip, and the actions "Ir al inicio" and "Ver subastas". The copy constants are in `features/want-to-sell/constants.ts`; the error branch keeps its retry inside the same card. The legacy `Thanks` used by `/contacto`, `/auth/*` gracias pages is unchanged. Files: `shared/components/thanks-card.tsx`, `shared/components/__tests__/thanks-card.test.tsx` (new), `app/(standalone)/quiero-vender/gracias/[type]/page.tsx`, `app/(standalone)/quiero-vender/gracias/[type]/__tests__/page.test.tsx` (new), `features/want-to-sell/constants.ts`, `features/register/components/register-thanks.tsx`, `app/globals.css` (`thanks-pop` keyframe, renamed from `register-pop`).
- **2026-11-25** (owner): the document number follows the rule of the selected document type (DNI 8 digits; carnet de extranjería 9–12; pasaporte 6–12 alphanumeric; otro 4–20 alphanumeric), shared with `/registrarse` through `shared/lib/document-rules.ts`. Server re-validation uses the CMS types, with a 20-character fallback. The phone is exactly 9 digits. Files: `features/want-to-sell/{schemas,actions,constants}.ts`, `features/want-to-sell/components/contact-step.tsx`, `features/want-to-sell/__tests__/` (schemas, actions, contact-step).
- **2026-11-25** (043): the route `loading.tsx` is removed. The want-to-sell steps render their real forms on the server and on the first client render (no placeholder), and the saved draft is applied after hydration with `reset`, so the forms are visible without JavaScript and the draft still restores on reload. The placeholder helpers (`FieldSkeleton`, `StepFormPlaceholder`, `AssetCheckboxListSkeleton`) are deleted; `WantToSellSkeleton` stays for the step page's loading state. Files: `features/want-to-sell/components/{contact-step,assets-step,step-form-layout}.tsx`, `features/want-to-sell/components/fields/asset-checkbox-list.tsx`, `app/(public)/quiero-vender/paso/[step]/`, `features/want-to-sell/__tests__/no-js-render.test.tsx`. See `specs/043-contenido-sin-javascript/`.
