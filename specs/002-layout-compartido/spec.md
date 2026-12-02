# Especificación de Feature: Layout Compartido (Header, Menú, Footer)

**Feature Branch**: `002-layout-compartido`

**Creado**: 2026-09-23

**Estado**: Borrador

**Input**: Migrar el módulo de layout compartido (`app-toolbar`, `app-navbar`
+ mega-menú, `app-menu-mobile` + mega-menú mobile, `app-footer`, y el widget
flotante de WhatsApp) de Angular a Next.js, según la constitución. Origen
funcional real:
`/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/app/layout/`
— código Angular real leído a fondo (no inferido de la UI en vivo), a
diferencia del punto de partida de `001-pagina-inicio`. Esta feature se monta
en `app/layout.tsx` (layout raíz), envolviendo TODAS las rutas del sitio, no
solo la home — cierra el placeholder que `001-pagina-inicio` dejó
explícitamente pendiente (ver su Assumptions).

## Clarifications

### Session 2026-09-23

- Q: ¿El estado de sesión iniciada (avatar, saldo, menú de usuario, modal de
  perfil incompleto) se incluye en esta migración? → A: No — el repo no tiene
  módulo de auth (`core/auth`) todavía. Esta feature especifica y construye
  el header/menú/footer para el visitante SIN sesión; el estado "con sesión"
  es una extensión futura sobre esta misma base, no de esta feature (mismo
  criterio que `001-pagina-inicio` ya aplicó al menú).
- Q: ¿La barra de countdown "próxima subasta en vivo" (`app-swiper-top-bar`,
  visible arriba del header en desktop) se incluye? → A: No — depende de un
  endpoint de subastas en vivo (`getProductsTopBar`) ajeno al layout puro;
  queda fuera de esta feature, a especificarse junto con el módulo de
  subastas en vivo cuando exista.
- Q: ¿Dónde vive el widget de WhatsApp en el árbol de la app? → A: Es parte
  del layout compartido (se renderiza junto al footer en el origen Angular,
  pero es un elemento flotante fijo independiente, visible en toda página,
  con o sin scroll hasta el footer) — se especifica acá, no en `home`.
- Q: ¿Contra qué se mide la paridad visual del layout? → A: Contra
  producción (`https://www.pasalaposta.com`), no contra QA. Producción tiene
  un rediseño del header, el menú mobile, el footer y el widget que QA no
  tiene (medido el 2026-09-23 a 1440px y 375px). Donde el código Angular de
  2024 o QA difieren de producción, manda producción. Esto reemplaza lo que
  decían FR-004, FR-006, FR-007, FR-008, FR-012 y FR-013, que se
  reescribieron abajo.

## Escenarios de Usuario y Pruebas *(obligatorio)*

### Historia de Usuario 1 - Navegar el sitio desde el header en escritorio (Prioridad: P1)

Un visitante en un viewport de escritorio ve, en cualquier página del sitio,
un header fijo con el logo, un buscador, los íconos de redes sociales, los
botones de Ingresar/Registrarse, y un menú de navegación principal con 9
opciones — dos de las cuales ("Subastas", "Vehículos") despliegan un
submenú con las categorías de esa sección al pasar el mouse/hacer clic.

**Por qué esta prioridad**: es el mecanismo principal de navegación de TODO
el sitio (no solo de la home) — sin esto, el visitante no puede moverse
entre secciones ni encontrar contenido específico. P1 porque bloquea el
resto de los flujos del sitio si falla.

**Prueba independiente**: se puede probar completamente cargando cualquier
página en un viewport de escritorio y verificando que el header muestra
todos sus elementos, que cada ítem del menú navega a su ruta, y que los dos
ítems con submenú lo despliegan con las categorías correctas.

**Escenarios de Aceptación**:

1. **Given** el visitante está en cualquier página en viewport de
   escritorio, **When** la página carga, **Then** ve el logo (linkeado a
   `/`), el buscador, los 5 íconos de redes sociales, los botones "Ingresar"
   y "¡Regístrate ya!", y el menú principal con sus 9 opciones.
2. **Given** el visitante hace clic en "Subastas" en el menú principal,
   **When** el clic se procesa, **Then** se despliega un submenú con 2
   categorías ("Subastas Online - Individual", "Subastas Online -
   Múltiple"), cada una navegable a su ruta.
3. **Given** el visitante hace clic en "Vehículos" en el menú principal,
   **When** el clic se procesa, **Then** se despliega un submenú con 3
   categorías ("Vehículos seminuevos", "Vehículos siniestrados", "Subastas
   del día"), cada una navegable a su ruta.
4. **Given** un submenú está desplegado, **When** el visitante hace clic
   fuera del submenú o navega a otra ruta, **Then** el submenú se cierra.
5. **Given** el visitante escribe en el buscador, **When** deja de escribir
   por un momento breve, **Then** ve una lista de resultados de subastas
   coincidentes (o un mensaje de "sin resultados"), y al elegir uno navega
   a su detalle.

---

### Historia de Usuario 2 - Navegar el sitio desde el menú en mobile (Prioridad: P1)

Un visitante en un viewport mobile abre el menú de navegación mediante el
ícono de hamburguesa, ve las mismas 9 opciones adaptadas a pantalla
completa, puede desplegar el submenú de las 2 opciones que lo tienen, y
puede cerrar el menú para volver al contenido.

**Por qué esta prioridad**: gran parte del tráfico del sitio es mobile; sin
un menú funcional en ese viewport, esos visitantes no pueden navegar el
sitio en absoluto. Misma prioridad que la Historia 1 por ser la contraparte
mobile del mismo mecanismo crítico.

**Prueba independiente**: se puede probar completamente en un viewport
mobile, abriendo el menú, navegando por sus opciones (incluyendo las que
despliegan submenú), y cerrándolo.

**Escenarios de Aceptación**:

1. **Given** el visitante está en un viewport mobile, **When** toca el
   ícono de hamburguesa, **Then** se abre un menú a pantalla completa con
   el logo, un botón "Cerrar", las 9 opciones de navegación, accesos
   rápidos (Apoyo social/Contacto/Blog) y los íconos de redes sociales.
2. **Given** el menú mobile está abierto, **When** el visitante toca
   "Subastas" o "Vehículos", **Then** se muestra una vista de submenú con
   las mismas categorías que en escritorio, con una opción de "Regresar"
   al menú principal.
3. **Given** el visitante toca una opción de navegación sin submenú (o una
   categoría dentro de un submenú), **When** el toque se procesa, **Then**
   el menú se cierra y el sitio navega a la ruta correspondiente.
4. **Given** el menú mobile está abierto, **When** el visitante toca
   "Cerrar", **Then** el menú se cierra sin navegar.
5. **Given** el visitante está en un viewport mobile, **When** la página
   carga, **Then** ve el header en dos filas: logo con "Ingresar" y
   "¡Regístrate ya!" arriba, y el ícono de hamburguesa a la izquierda del
   buscador abajo. Los íconos de redes sociales no se muestran en el
   header; están dentro del menú mobile.

---

### Historia de Usuario 3 - Acceder a información institucional desde el footer (Prioridad: P2)

Un visitante hace scroll hasta el final de cualquier página del sitio y ve
un footer con el logo, links institucionales, links legales/de soporte, la
razón social/RUC de la empresa, e íconos de redes sociales — visible en
toda página, no solo en la home.

**Por qué esta prioridad**: necesario para cumplimiento legal y confianza
del usuario, pero no bloquea la navegación primaria del sitio — por eso es
P2. (Ya especificado parcialmente en `001-pagina-inicio` Historia 3 como
comportamiento visible desde la home; acá se especifica su implementación
real como parte del layout, disponible en TODAS las rutas.)

**Prueba independiente**: se puede probar completamente haciendo scroll
hasta el footer en cualquier página y verificando que cada link navega
correctamente.

**Escenarios de Aceptación**:

1. **Given** el visitante hace scroll hasta el final de cualquier página,
   **When** llega al footer, **Then** ve el logo, 6 links institucionales
   ("Inicio", "Quiénes somos", "Cómo participar", "Apoyo social", "Quiero
   vender", "Blog"), 4 links de políticas/legal ("Preguntas frecuentes",
   "Políticas de privacidad", "Términos y condiciones", "Libro de
   reclamaciones"), la razón social/RUC de la empresa, e íconos de redes
   sociales.
2. **Given** el visitante hace clic en cualquier link del footer, **When**
   el clic se procesa, **Then** navega a la página correspondiente.

---

### Historia de Usuario 4 - Contactar por WhatsApp desde cualquier página (Prioridad: P3)

Un visitante ve, en cualquier página del sitio y en cualquier momento del
scroll, un botón flotante de WhatsApp con un mensaje de invitación a
contactar, que lo lleva a iniciar una conversación de WhatsApp con el
número de soporte del negocio.

**Por qué esta prioridad**: es un canal de contacto adicional, útil pero no
crítico para completar los flujos primarios del sitio (navegar, ver
subastas, registrarse) — por eso P3.

**Prueba independiente**: se puede probar completamente cargando cualquier
página y verificando que el widget de WhatsApp es visible y que al hacer
clic abre una conversación de WhatsApp con el número correcto.

**Escenarios de Aceptación**:

1. **Given** el visitante está en cualquier página del sitio, **When** la
   página carga (independientemente de la posición del scroll), **Then**
   ve un botón flotante de WhatsApp con el mensaje "¡Hola! Estoy aquí para
   ayudarte."
2. **Given** el visitante hace clic en el widget de WhatsApp, **When** el
   clic se procesa, **Then** se abre (en una pestaña/app nueva) una
   conversación de WhatsApp dirigida al número de soporte del negocio.

---

### Casos Límite

- ¿Qué pasa si el buscador no devuelve resultados? Debe mostrarse un mensaje
  explícito de "sin resultados", no una lista vacía sin explicación.
- ¿Qué pasa si falla la búsqueda contra el backend? Debe mostrarse un
  mensaje de error entendible, sin romper el resto del header.
- ¿Qué pasa si el visitante navega mientras un submenú (desktop o mobile)
  está abierto? El submenú DEBE cerrarse automáticamente tras la navegación.
- ¿Qué pasa con el scroll del body mientras el menú mobile o un submenú
  desktop está abierto? El scroll de la página de fondo DEBE bloquearse
  mientras el menú/submenú está abierto, y restaurarse al cerrarlo.
- ¿Qué pasa si el visitante ya tiene sesión iniciada? Fuera de scope de
  esta feature (ver Clarifications) — el header debe seguir siendo
  funcional para un visitante sin sesión; el estado "con sesión" es una
  extensión futura.

## Requisitos *(obligatorio)*

### Requisitos Funcionales

- **FR-001**: El sistema DEBE mostrar un header, visible en toda página del
  sitio (no solo la home), con versión adaptada para viewport de escritorio
  y para viewport mobile.
- **FR-002**: El header DEBE incluir el logo del sitio, enlazado a la ruta
  raíz (`/`).
- **FR-003**: El header DEBE incluir un buscador con autocompletado: al
  escribir, tras una breve pausa, DEBE consultar el backend y mostrar
  resultados coincidentes (subastas), cada uno navegable a su detalle; si
  no hay coincidencias, DEBE mostrar un mensaje explícito de "sin
  resultados" en vez de una lista vacía.

> **Changed 2026-11-25** (owner): the header search now runs through a Server Action (`searchAuctionsAction` in `features/layout/actions.ts`), not from the browser. The API's CORS only allows the production origin, so the browser call failed on every other origin (localhost, QA, previews, the apex domain). The endpoint is unchanged. See Change log.
- **FR-004**: El header en viewport de escritorio DEBE mostrar, en la fila
  superior, el logo, un buscador ancho de fondo gris con ícono de lupa, los
  íconos de redes sociales dentro de círculos con borde, y los botones
  "Ingresar" (píldora con borde) y "¡Regístrate ya!" (píldora rellena). En
  la fila inferior, el menú de navegación con sus 9 opciones centrado.
- **FR-005**: Dos opciones del menú principal ("Subastas", "Vehículos")
  DEBEN desplegar un submenú con las categorías de esa sección al
  interactuar con ellas, sin navegar directamente. El resto de las
  opciones DEBEN navegar directamente a su ruta.

> **Changed 2026-11-25** (owner): while a mega-menu is open, the page dims with production's `.box-overlay` (`rgba(0,0,0,0.1)`, 0.3s fade). The nav bar and the mega-menu panel stay above the dim; the upper header row is dimmed too. Clicking the dim closes the menu, and the page scroll is locked (`overflow: hidden` on `<html>`) until it closes. See Change log.
- **FR-006**: El sistema DEBE resaltar la opción del menú que corresponde a
  la ruta actual con texto azul sobre un fondo celeste en forma de píldora,
  tanto en el menú de escritorio como en el mobile.
- **FR-007**: El header en viewport mobile DEBE mostrarse en dos filas:
  arriba, el logo y los botones "Ingresar" (píldora con borde) y
  "¡Regístrate ya!" (píldora rellena); abajo, el ícono de hamburguesa a la
  izquierda y el buscador de fondo gris con lupa. NO muestra los íconos de
  redes sociales, que quedan dentro del menú mobile.
- **FR-008**: El sistema DEBE proveer un menú mobile a pantalla completa,
  abierto desde el ícono de hamburguesa, con el logo y un botón "Cerrar ✕"
  arriba, las mismas 9 opciones de navegación que en escritorio centradas,
  y abajo, tras un separador, accesos rápidos con ícono a Apoyo social,
  Contacto y Blog, más la sección "Visítanos". En producción los íconos de
  redes de esa sección no se ven debajo de 992px (el `:host` de
  `app-social-networks` los oculta y el menú no lo pisa), así que en mobile
  solo aparece el texto "Visítanos"; se replica igual.
- **FR-009**: Las 2 opciones con submenú DEBEN, en el menú mobile, mostrar
  una vista de submenú con las mismas categorías que en escritorio y una
  opción para volver al menú principal, en vez de navegar directamente.
- **FR-010**: Al navegar a una nueva ruta desde cualquier menú/submenú
  (desktop o mobile), el sistema DEBE cerrar automáticamente el menú/
  submenú abierto.
- **FR-011**: El sistema DEBE bloquear el scroll de la página de fondo
  mientras un menú o submenú está abierto, y restaurarlo al cerrarse.
- **FR-012**: El sistema DEBE mostrar un footer, visible en toda página del
  sitio, con: el logo oscuro del sitio, 6 links institucionales, 4 links de
  políticas/legal, la razón social y RUC de la empresa, e íconos de redes
  sociales dentro de círculos con borde.
  - **Escritorio**: una fila con logo a la izquierda, los 6 links centrados
    y las redes a la derecha; debajo, tras un separador, el RUC a la
    izquierda y los 4 links legales a la derecha.
  - **Mobile**: logo; los 6 links en lista vertical con texto grande; tras
    un separador, los 4 links legales en 2 columnas; tras otro separador,
    el RUC centrado y las redes centradas debajo.
- **FR-013**: El sistema DEBE mostrar un widget flotante de WhatsApp,
  visible en toda página y en toda posición de scroll, que al hacer clic
  abra una conversación de WhatsApp con el número de soporte del negocio.
  Se ve como un círculo lima de 50px con el ícono de WhatsApp. En escritorio
  lleva a su izquierda, siempre visible, una burbuja lima con flecha y el
  texto "¡Hola! Estoy aquí para ayudarte."; en mobile se muestra solo el
  círculo, y el texto queda como nombre accesible.
- **FR-014**: Los íconos de redes sociales (header, footer, menú mobile)
  DEBEN abrir cada red social en una pestaña nueva.
- **FR-015**: El sistema DEBE degradar de forma visible pero no bloqueante
  cuando la búsqueda del header falla contra el backend — el resto del
  header/menú sigue siendo usable.

### Entidades Clave

- **Ítem de navegación**: opción del menú principal (desktop) y del menú
  mobile; tiene una etiqueta, una ruta, y opcionalmente un submenú de
  categorías.
- **Categoría de submenú**: ítem dentro del submenú de "Subastas" o
  "Vehículos"; tiene nombre, descripción, un tipo de operación (individual/
  múltiple/sobre cerrado) que determina su etiqueta visual, y una ruta.
- **Resultado de búsqueda**: una subasta coincidente con el término
  buscado, con datos suficientes para mostrarse en la lista de resultados
  y navegar a su detalle.
- **Link de footer**: entrada institucional o de política/legal, con
  etiqueta y ruta.
- **Red social**: entrada con ícono y URL externa (Facebook, YouTube,
  LinkedIn, Instagram, TikTok).

## Criterios de Éxito *(obligatorio)*

### Resultados Medibles

- **SC-001**: El 100% de los links de navegación del header/menú y del
  footer llevan a una página válida (sin rutas rotas) tras la migración.
- **SC-002**: Un visitante puede llegar desde cualquier página del sitio a
  cualquier otra sección principal (subastas, vehículos, quiénes somos,
  cómo participar, quiero vender, corporativo, noticias, apoyo social) en
  2 clics o menos, en escritorio y en mobile.
- **SC-003**: El menú mobile se percibe como instantáneo al abrir/cerrar
  (sin recarga de página ni parpadeo de contenido).
- **SC-004**: Un visitante puede encontrar una subasta específica usando el
  buscador del header sin necesidad de navegar manualmente por el menú.
- **SC-005**: El widget de WhatsApp es alcanzable con un clic desde
  cualquier punto de scroll de cualquier página.
- **SC-006**: Comparado lado a lado con producción a 1440px y 375px, cada
  bloque del header, el menú mobile abierto, el footer y el widget difiere
  en 4px o menos de posición y tamaño.

## Supuestos

- El estado de sesión iniciada (avatar, saldo, menú de usuario, modal de
  "completa tu perfil") queda fuera de scope de esta feature — depende de
  un módulo de auth (`core/auth`) que no existe todavía en este repo; el
  header/menú se especifican y construyen para el visitante sin sesión
  (ver Clarifications, mismo criterio que `001-pagina-inicio`).
- La barra de countdown "próxima subasta en vivo" (visible arriba del
  header en escritorio en el origen Angular) queda fuera de scope — depende
  de un endpoint de subastas en vivo ajeno al layout puro (ver
  Clarifications).
- El contenido de las secciones de destino (subastas, vehículos, quiénes
  somos, etc.) no es responsabilidad de esta feature — cada ruta destino
  se especifica en su propia feature; acá solo se especifica que el
  header/footer naveguen correctamente hacia ellas.
- Las 5 redes sociales, sus URLs, y los 10 links de footer (6
  institucionales + 4 de políticas) se toman como referencia estable del
  origen funcional real (no hardcodeados por decisión de negocio de esta
  spec, sino confirmados contra el código fuente Angular real) — un cambio
  de esos links en el futuro es una actualización de contenido, no un
  cambio de este spec.
- El número de WhatsApp y el texto de invitación del widget se toman igual
  del origen funcional real.
- Se asume que el header queda fijo (`sticky`/`fixed`) al hacer scroll en
  escritorio, replicando el comportamiento del origen Angular — el detalle
  exacto de cuándo se fija/oculta es una decisión de diseño técnico
  (`/speckit-plan`), no vinculante en este spec.

> **Changed 2026-11-25** (owner, 039): superseded. The header no longer pins, hides or slides on scroll: no `sticky`, no `data-pinned`, no `--site-header-height`. It scrolls away with the page on mobile and desktop. See Change log.

> **Changed 2026-11-25** (owner): the sticky header now works on desktop (the body overflow fix). It publishes its height (--site-header-height) and pinned state (data-pinned). See Change log.

## Change log

- **2026-11-27** (owner): The shared animated accent bar (`shared/lib/accent-bar.ts`) is absolutely positioned over the card's top edge (`absolute inset-x-0 top-0 z-10`, `pointer-events-none`), so growing from 3 to 5 px on hover no longer pushes the content and the card keeps its height ("el borde animado que aparece en la parte superior debe ser con posición absoluta para que cuando se aplique el hover no se hinche la tarjeta"). Every card using it is `relative` (the auction card gained it). Files: shared/lib/accent-bar.ts, features/auctions/components/auction-card.tsx, features/blog/components/post-header.tsx, shared/lib/__tests__/accent-bar.test.ts.
- **2026-11-27** (owner): The "Subastas" and "Vehículos" mega-menu cards follow the new card line ("mejora estos cards con la misma línea que vamos trabajando"): a `rounded-2xl` white card with a soft border that lifts on hover, the shared animated kind bar on top, a bold title, the description in secondary text, and a footer with a short kind pill ("Individual" on light blue, "Múltiple" on the lime → light-blue gradient, "Sobre cerrado" dark; full name as `title`) and "Ver subastas" with an arrow circle that fills blue on hover. Files: features/layout/components/nav-menu.tsx, features/layout/__tests__/nav-menu.test.tsx.
- **2026-11-25** (041, owner): "Subastas del día" is hidden under "Vehículos" in both menus while the "today" collection has no auctions ("Si no existen subastas del día en /subastas-del-día, en el menú Vehículos no se debe mostrar el menú."). The public and admin layouts await `hasTodayAuctions()` (the cached `fetchAuctionCollection("today")`, which returns `true` on a failed read) and pass `hiddenSubmenuIds` to `SiteHeader`, which passes it to `NavMenu` and `MobileMenu`. `visibleNavItems` drops hidden submenu entries and emptied items. Files: features/auctions/has-today-auctions.ts, features/auctions/server.ts, features/layout/lib/visible-nav-items.ts, features/layout/constants.ts, features/layout/components/site-header.tsx, features/layout/components/nav-menu.tsx, features/layout/components/mobile-menu.tsx, app/(public)/layout.tsx, app/(admin)/layout.tsx, and their tests. Spec: specs/041-menu-subastas-del-dia/spec.md.
- **2026-11-25** (owner): Header search runs through a Server Action. The browser call to `GET /search/` failed with a CORS error on every origin except `https://www.pasalaposta.com`, so the dropdown always showed the error message outside production. `features/layout/actions.ts` exports `searchAuctionsAction(query)`: it trims the query, returns `empty` for a blank one, caps it at 100 characters, calls `searchAuctions` on the server and never throws. `header-search.tsx` calls the action and ignores responses for a query that is no longer current. The endpoint is unchanged. Files: features/layout/actions.ts, features/layout/components/header-search.tsx, features/layout/__tests__/actions.test.ts, features/layout/__tests__/header-search.test.tsx, specs/002-layout-compartido/spec.md, specs/002-layout-compartido/contracts/layout-api.md.
- **2026-11-25** (owner): Header sticky now actually works: body overflow-x hidden had made body a scroll container and broke position: sticky, so the change uses clip. The header publishes --site-header-height and data-pinned, so the online detail column can sit below it. Commit 7cf8ae1. Files: app/globals.css, features/layout/components/site-header.tsx.
- **2026-11-25** (owner): Mega-menu dims the page like production's `.box-overlay` (rgba(0,0,0,0.1), opacity .3s ease-in-out). The nav bar and the mega-menu panel stay above it, and the upper header row is dimmed too. Clicking the dim closes the menu. While open, `<html>` gets `overflow: hidden` (scroll lock), restored on close. FR-005. Files: features/layout/components/site-header.tsx, features/layout/components/nav-menu.tsx, features/layout/__tests__/nav-menu.test.tsx, features/layout/__tests__/site-header.test.tsx.
- **2026-11-25** (owner, 039): Header scroll effects removed. The header no longer pins (`sticky`, `data-pinned`, `--site-header-height`) or hides and slides on scroll; it scrolls with the page on mobile and desktop. Removed the `useScrollHeader` hook and the `body:has(header[data-pinned])` offset rule in `app/globals.css`. Files: features/layout/components/site-header.tsx, features/layout/hooks/use-scroll-header.ts (deleted), features/layout/__tests__/use-scroll-header.test.ts (deleted), features/layout/__tests__/site-header.test.tsx, app/globals.css.
- **2026-11-25** (042): The mega-menu and the mobile menu animate fluidly (owner request: "que el submenú se anime para que no sea tan tosco o brusco"). The motion lives in the shared module `shared/animations/` (presets and `staggerDelay`), so other parts of the page can reuse it. Desktop: the panel fades and drops in over 300ms (200ms out), the cards stagger 50ms apart, and the chevron turns 180 degrees; switching items crossfades without closing. Mobile: the submenu slides in from the right and "Regresar" slides the list back from the left; the dialog fades in. All transitions are off under `prefers-reduced-motion`. See `specs/042-animaciones/`.
- **2026-11-25** (042, Motion): The engine of the menu motion is now Motion (`motion` 14.14.0). `MotionProvider` (LazyMotion strict, domAnimation; reduced motion through MotionConfig) is mounted in `AppProviders`. The desktop panel and the mobile dialog exit through AnimatePresence, so closing animates out; switching items fades the old cards and cascades the new ones. The mobile views slide with a 32px offset and fade. The CSS presets and the stagger helper were removed. Open decision: the card row's width does not animate (needs `domMax`, +15.3 KB gzip). See `specs/042-animaciones/research.md` R1 to R8.
