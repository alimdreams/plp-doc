# Especificación de Feature: Página de Inicio (Home)

**Feature Branch**: `001-pagina-inicio`

**Creado**: 2026-09-22

**Estado**: Borrador

**Input**: Migrar el módulo inicio (página) —
`/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/app/main/modules/front/index` —
de Angular a Next.js, según la constitución. La página inicio incluye menú,
footer y contenido principal.

**Origen funcional**: comportamiento actual del módulo `front/index` de
Angular (ver mapeo de referencia abajo). No se especifica una réplica pixel
a pixel del diseño visual (fuera de alcance de la constitución, §1), sino el
comportamiento y contenido que el usuario debe poder ver y usar.

## Change log

- **2026-11-27** (owner): Online and multiple auction cards share the blue top bar (light blue ↔ primary) used by the home company cards ("ese mismo color de borde aplicar a los cards de subastas online y múltiples"); sealed cards keep their dark bar. Files: features/auctions/components/auction-card.tsx, features/auctions/__tests__/auction-card.test.tsx.
- **2026-11-27** (owner): Every Empresas card's top bar uses the blue gradient (light blue ↔ primary) of "Subastas Online - Individual", whatever the company's kind ("en la sección empresas el borde que sea azul, como lo aplicaste en subastas online - individual"); the kind still shows in the footer pill. Files: features/home/components/category-tabs.tsx, features/home/__tests__/category-tabs.test.tsx.
- **2026-11-27** (owner): The shared animated accent bar (`shared/lib/accent-bar.ts`) is absolutely positioned over the card's top edge (`absolute inset-x-0 top-0 z-10`, `pointer-events-none`), so growing from 3 to 5 px on hover no longer pushes the content and the card keeps its height ("el borde animado que aparece en la parte superior debe ser con posición absoluta para que cuando se aplique el hover no se hinche la tarjeta"). Every card using it is `relative` (the auction card gained it). Files: shared/lib/accent-bar.ts, features/auctions/components/auction-card.tsx, features/blog/components/post-header.tsx, shared/lib/__tests__/accent-bar.test.ts.
- **2026-11-27** (owner): Auction card titles are bold ("los títulos de los cards de subastas en bold"); was `font-normal`. Shared by every list card. Files: features/auctions/components/auction-card.tsx, features/auctions/__tests__/auction-card.test.tsx.
- **2026-11-27** (owner): In the company card's top row the name now comes first (left) and the logo last (right) ("invertir el logo a la derecha y título a la izquierda"). Files: features/home/components/category-tabs.tsx, features/home/__tests__/category-tabs.test.tsx.
- **2026-11-27** (owner): The company description is stacked one segment per line, split on `/` ("así viene el texto: 30 DE NOVIEMBRE / 3:00 PM / TERRENO, necesito que se vea en vertical ... usar como separador el /"). The sanitized HTML is read as plain text (tags stripped, common entities decoded), split and trimmed, empty parts dropped; the first line gets a calendar icon, a line with an `h:mm` time a clock, and the rest a tag icon. The full text stays as the list's `title`. The three-line clamp is gone. Files: features/home/lib/description-lines.ts, features/home/components/category-tabs.tsx, features/home/__tests__/description-lines.test.ts, features/home/__tests__/category-tabs.test.tsx.
- **2026-11-27** (owner): Auction cards get the same animated kind bar as the home company cards ("esa misma animación y degradado aplicar a las tarjetas de subastas"): a 3 px looping gradient along the top (online light blue ↔ blue, multiple lime ↔ light blue, sealed dark ↔ light blue) that slides and grows to 5 px while the card is hovered; no motion with reduced motion. Shared classes in `shared/lib/accent-bar.ts`. Files: features/auctions/components/auction-card.tsx, shared/lib/accent-bar.ts, features/auctions/__tests__/auction-card.test.tsx.
- **2026-11-27** (owner): The top bar's gradient animates on hover ("alguna animación al momento de pasar el mouse, que se anime el degradado"): it loops A → B → A at double width (`bg-size-[200%_100%]`) and slides from left to right over 700 ms while thickening from 3 to 5 px; no animation with reduced motion. Files: features/home/components/category-tabs.tsx, features/home/__tests__/category-tabs.test.tsx.
- **2026-11-27** (owner): The corner glow is removed ("color de fondo no, pero sí conserva el borde"); the card stays white and keeps the 3 px kind-coloured top bar and the arrow circle. Files: features/home/components/category-tabs.tsx, features/home/__tests__/category-tabs.test.tsx.
- **2026-11-27** (owner): Company logos are larger so they read better ("los logos de las empresas son muy pequeños, un poco más grande"): the logo slot goes from 40×56 px (64 px wide from 992 px) to 48×80 px (96 px wide from 992 px), still `object-contain`. Files: features/home/components/category-tabs.tsx, features/home/__tests__/category-tabs.test.tsx.
- **2026-11-27** (owner): The Empresas cards get more life ("me gusta cómo está quedando pero podrías darle un poco más de vida a la tarjeta"): a 3 px kind-coloured gradient bar along the top (multiple lime → light blue, online light blue → blue, sealed dark → light blue), a soft blurred glow in the bottom-right corner that grows on hover (behind the footer, never behind the white logos), and the arrow of "Ver subastas" inside a light-blue circle that fills blue on hover. Unknown kinds get neither bar nor glow. Motion respects reduced-motion. Files: features/home/components/category-tabs.tsx, features/home/__tests__/category-tabs.test.tsx.
- **2026-11-27** (owner): Second pass on the Empresas cards. The tinted header band was dropped because the company logos come on white ("el degradado no funciona, los logos tienen fondo blanco ... juega con los colores y reduce espacios"). Each card is now white and compact: the kind is a small pill in the footer, left of "Ver subastas" (corner tabs top-left and top-right were tried first; the owner chose: "mejor en el lado izquierdo del link"; like the auction cards' time badge: multiple uses the lime → light-blue gradient with deep-blue text, online light blue, sealed dark), the logo (`max-h-10`, contain) and the name (two lines) share one row ("coloca al costado del logo el título y así reducimos altura"), the description follows with its calendar icon, and the footer (no top border) holds the pill on the left and "Ver subastas →" on the right. Files: features/home/components/category-tabs.tsx, features/home/__tests__/category-tabs.test.tsx.
- **2026-11-27** (owner): rediseño de las tarjetas de empresas del tab "Empresas".
  Pedido del owner: "puedes mejorar esta sección así como hicimos con los cards de
  subastas, tenemos mucha invasión de color amarillo; organiza mejor, distribuye las
  posiciones, juega con los degradados". La etiqueta amarilla sólida ("SUBASTA ONLINE:
  …") pasa a un chip suave en la esquina de una banda de cabecera con degradado
  (Múltiple / Individual / Sobre cerrado), y el llamado a la acción pasa a "Ver subastas"
  en el pie de la tarjeta. La rejilla (2 / 4 desde 768px / 5 desde 1200px), las rutas y
  el comportamiento sin enlace se mantienen.

## Clarifications

### Session 2026-09-22

- Q: ¿El menú y el footer deben migrarse como parte de este módulo `pagina-inicio`, o como un layout compartido independiente (`app/layout.tsx` + `shared/`) del que este módulo solo depende? → A: Opción B — layout compartido (`app/layout.tsx` + `shared/`), independiente de esta feature; el módulo `pagina-inicio` solo consume su comportamiento.
- Q: ¿Qué tab de categoría debe estar seleccionado por defecto al entrar a la home? → A: El primer tab que devuelve el backend en el listado de categorías (hoy es "Empresas" en producción/QA, pero el sistema no debe hardcodear ese valor — debe seguir el orden que provee el backend).
- Q: Cuando el visitante vuelve a la home tras dejarla inactiva por un rato largo, ¿cómo debe actualizarse el contenido? → A: Opción B — revalidación de datos en cliente (refetch), sin recargar la página completa; se reemplaza el `location.reload()` actual de Angular.

## Escenarios de Usuario y Pruebas *(obligatorio)*

### Historia de Usuario 1 - Ver la oferta de subastas al entrar al sitio (Prioridad: P1)

Un visitante (con o sin sesión iniciada) entra a la URL raíz del sitio y ve,
sin necesidad de scroll excesivo ni de iniciar sesión, los banners
promocionales vigentes y los listados de subastas destacadas, subastas
múltiples y subastas a sobre cerrado que están actualmente activas.

**Por qué esta prioridad**: es el propósito central de la home — mostrar la
oferta vigente de subastas es lo que convierte una visita en una
conversión (registro, puja, contacto). Sin esto, la página no cumple su
función de negocio.

**Prueba independiente**: se puede probar completamente cargando la home
sin sesión iniciada y verificando que aparecen banners y al menos un
listado de subastas con datos reales (o el estado vacío/skeleton
correspondiente si no hay datos).

**Escenarios de Aceptación**:

1. **Given** el visitante entra a `/` sin sesión iniciada, **When** la página
   termina de cargar, **Then** ve el banner principal, la sección de
   subastas destacadas, la sección de subastas múltiples y la sección de
   subastas a sobre cerrado, cada una con sus datos vigentes.
2. **Given** no hay subastas destacadas activas en un momento dado, **When**
   la sección correspondiente termina de cargar, **Then** se muestra un
   mensaje de "no hay subastas" en lugar de un listado vacío sin
   explicación.
3. **Given** los datos de una sección aún no llegaron del backend, **When**
   la página está renderizando esa sección, **Then** se muestra un estado
   de carga (skeleton) en vez de contenido en blanco o un error.

---

### Historia de Usuario 2 - Navegar el sitio desde el menú y filtrar por categoría (Prioridad: P1)

Un visitante usa el menú de navegación (en escritorio y en mobile) para ir a
otras secciones del sitio, y usa los tabs de categorías de la home
(Empresas, Seminuevos, Siniestrados, Subastas del día) para explorar
distintos tipos de oferta sin salir de la página.

**Por qué esta prioridad**: el menú es el mecanismo principal de
navegación del sitio completo, no solo de la home; y los tabs de
categorías son la forma en que el usuario filtra la oferta según su
interés antes de entrar al detalle. Ambos son P1 porque bloquean el resto
de los flujos del sitio si fallan.

**Prueba independiente**: se puede probar completamente abriendo el menú
(desktop y mobile) y verificando que cada opción navega a la ruta
correspondiente, y haciendo clic en cada tab de categoría y verificando
que el contenido mostrado cambia sin recargar la página.

**Escenarios de Aceptación**:

1. **Given** el visitante está en la home en un viewport de escritorio,
   **When** hace clic en una opción del menú principal, **Then** navega a
   la sección correspondiente del sitio.
2. **Given** el visitante está en la home en un viewport mobile, **When**
   abre el menú mobile, **Then** ve las mismas opciones de navegación
   adaptadas al formato mobile.
3. **Given** el visitante está viendo el tab "Empresas" (grilla de tarjetas, nota 2026-11-12), **When**
   hace clic en el tab "Subastas del día", **Then** el contenido de la
   sección cambia a un listado filtrado por esa categoría sin recargar la
   página completa.
4. **Given** el visitante hace clic en una tarjeta de subasta o de empresa,
   **When** el clic se procesa, **Then** navega al detalle correspondiente
   según el tipo (subasta online, subasta múltiple, subasta a sobre
   cerrado, o listado filtrado por esa empresa).

---

### Historia de Usuario 3 - Acceder a información institucional y de soporte desde el footer (Prioridad: P2)

Un visitante usa el footer, visible en toda la home, para llegar a
contenido institucional, legal o de contacto (términos y condiciones,
política de privacidad, libro de reclamaciones, contacto, etc.) y para ver
los logos de las empresas asociadas.

**Por qué esta prioridad**: es necesario para cumplimiento y confianza del
usuario, pero no bloquea la conversión primaria de la home (ver subastas
y navegar), por eso es P2 y no P1.

**Prueba independiente**: se puede probar completamente haciendo scroll
hasta el footer y verificando que cada link institucional navega
correctamente, sin depender de las otras historias.

**Escenarios de Aceptación**:

1. **Given** el visitante hace scroll hasta el final de la home, **When**
   llega al footer, **Then** ve los links institucionales/legales y la
   sección de logos de empresas asociadas.
2. **Given** el visitante hace clic en un link del footer, **When** el clic
   se procesa, **Then** navega a la página correspondiente.

---

### Historia de Usuario 4 - Confirmar la activación de cuenta al volver desde el email (Prioridad: P3)

Un usuario que se registró recibe un email con un link de activación que lo
trae de vuelta a la home con un parámetro de activación; la home debe
detectar ese parámetro, confirmar la activación y mostrarle un mensaje
claro de éxito o error.

**Por qué esta prioridad**: es un flujo real y necesario, pero de baja
frecuencia frente a las visitas normales a la home, por eso es P3.

**Prueba independiente**: se puede probar completamente entrando a la home
con el parámetro de activación en la URL (válido e inválido) y verificando
el mensaje mostrado y la limpieza del parámetro de la URL.

**Escenarios de Aceptación**:

1. **Given** un usuario entra a la home con un token de activación válido en
   la URL, **When** la página procesa el token, **Then** ve un mensaje de
   confirmación de cuenta activada y la URL queda limpia (sin el
   parámetro).
2. **Given** un usuario entra a la home con un token de activación inválido
   o expirado, **When** la página procesa el token, **Then** ve un mensaje
   claro de error, sin que esto bloquee el resto del contenido de la home.

---

### Casos Límite

- ¿Qué pasa si el backend no responde o responde con error al pedir los
  datos de la home (banners, subastas, categorías)? El usuario no debe ver
  una pantalla en blanco ni un error técnico crudo.
- ¿Qué pasa si el usuario deja la pestaña de la home abierta e inactiva por
  un período largo y vuelve a ella? El sistema DEBE revalidar (refetch) los
  datos de la home en cliente al volver a la pestaña, sin recargar la
  página completa (ver Clarifications; reemplaza el `location.reload()`
  actual de Angular).
- ¿Qué pasa si una categoría de tabs no tiene ningún resultado? Debe
  mostrarse un estado vacío explícito, igual que para las secciones de
  subastas.
- ¿Qué pasa si el visitante ya tiene sesión iniciada? El contenido
  principal de subastas/banners no depende de sesión, pero el menú
  (fuera del scope de contenido propio de esta feature, ver Assumptions)
  sí debe reflejar el estado de sesión.

## Requisitos *(obligatorio)*

### Requisitos Funcionales

- **FR-001**: El sistema DEBE mostrar, en la ruta raíz del sitio, banners
  promocionales vigentes obtenidos del backend.
- **FR-002**: El sistema DEBE mostrar un listado de subastas destacadas
  vigentes, con su estado de carga (skeleton), estado vacío ("no hay
  subastas") y estado con datos.
- **FR-003**: El sistema DEBE mostrar un listado de subastas múltiples
  vigentes, con los mismos tres estados que FR-002.
- **FR-004**: El sistema DEBE mostrar un listado de subastas a sobre
  cerrado vigentes, con los mismos tres estados que FR-002.
- **FR-005**: El sistema DEBE mostrar una sección de categorías con al
  menos cuatro filtros (Empresas, Seminuevos, Siniestrados, Subastas del
  día), donde cambiar de filtro actualiza el contenido mostrado sin
  recargar la página completa. El tab seleccionado por defecto al cargar
  la home DEBE ser el primero de la lista de categorías tal como la
  devuelve el backend (no un valor fijo en el código).

  > **Changed 2026-11-27** (owner): las tarjetas del tab "Empresas" usan una
  > banda de cabecera con degradado suave (pastel lima → azul claro), un chip de
  > tipo de subasta ("Múltiple", "Individual", "Sobre cerrado") en lugar de la
  > etiqueta amarilla sólida, y "Ver subastas" como llamado a la acción en el pie
  > de cada tarjeta enlazada. Se mantienen la rejilla, las rutas y el
  > comportamiento sin enlace.
- **FR-006**: El sistema DEBE permitir navegar desde cualquier tarjeta de
  subasta o de empresa mostrada en la home hacia la página de detalle
  correspondiente (subasta online, subasta múltiple, subasta a sobre
  cerrado, o listado filtrado por empresa).
- **FR-007**: El sistema DEBE mostrar un menú de navegación principal,
  visible en toda la home, con versión adaptada para viewport mobile.
  Se implementa como parte del layout compartido de la aplicación
  (`app/layout.tsx` + `shared/`), no como código propio de este módulo.
- **FR-008**: El sistema DEBE mostrar un footer, visible en toda la home,
  con links institucionales/legales y logos de empresas asociadas.
  Se implementa como parte del layout compartido de la aplicación
  (`app/layout.tsx` + `shared/`), no como código propio de este módulo.
- **FR-009**: El sistema DEBE mostrar una sección de llamado a la acción
  (CTA) que invite al registro de nuevos usuarios.
- **FR-010**: El sistema DEBE detectar un parámetro de activación de
  cuenta en la URL de la home al cargar, procesar la activación contra el
  backend, y mostrar al usuario un mensaje de éxito o de error según el
  resultado.
- **FR-011**: El sistema DEBE limpiar el parámetro de activación de la URL
  después de procesarlo, para evitar reprocesarlo en recargas posteriores.
- **FR-012**: El sistema DEBE degradar de forma visible pero no bloqueante
  cuando el backend no responde para una sección de la home (esa sección
  específica muestra un estado de error o vacío, el resto de la home sigue
  siendo usable).
- **FR-013**: Los links "ver más"/enlaces externos provistos dinámicamente
  por el backend (ej. `auction_button_url`) DEBEN abrirse en una pestaña
  nueva.
- **FR-014**: El sistema DEBE revalidar (refetch) los datos de la home
  cuando el visitante vuelve a la pestaña tras un período largo de
  inactividad, sin recargar la página completa.

### Entidades Clave

- **Banner**: pieza promocional mostrada en el hero de la home; tiene
  imagen/contenido y puede enlazar a una URL.
- **Subasta (destacada / múltiple / sobre cerrado)**: representa una
  subasta activa mostrada en un listado de la home; incluye datos
  suficientes para mostrarse en una tarjeta (identificador, tipo,
  información resumida) y para navegar a su detalle.
- **Categoría/Filtro**: agrupador usado en los tabs de la home (Empresas,
  Seminuevos, Siniestrados, Subastas del día) que determina qué contenido
  se muestra en la sección de categorías.
- **Empresa**: entidad asociada mostrada como logo (sección de marcas) y
  como tarjeta filtrable en el tab "Empresas".
- **Activación de cuenta**: proceso disparado por un token recibido vía
  URL que confirma el registro de un usuario.

## Criterios de Éxito *(obligatorio)*

### Resultados Medibles

- **SC-001**: Un visitante puede ver contenido de subastas vigente (o el
  estado vacío/carga correcto) dentro de los primeros 3 segundos de
  entrar a la home en una conexión estándar.
- **SC-002**: El 100% de los links de navegación del menú y del footer
  llevan a una página válida (sin rutas rotas) tras la migración.
- **SC-003**: Un usuario puede completar el flujo de activación de cuenta
  (entrar con el link del email y ver el mensaje de confirmación) sin
  pasos adicionales no presentes en el comportamiento actual.
- **SC-004**: Ninguna sección de la home queda en blanco de forma
  indefinida cuando el backend falla — siempre muestra carga, vacío, o un
  mensaje de error entendible.
- **SC-005**: La navegación entre tabs de categorías no recarga la página
  (se percibe como instantánea, sin parpadeo de página completa).

## Supuestos

- El menú (toolbar + menú mobile) y el footer se especifican aquí como
  parte de lo que el usuario ve y usa en la home (según lo indicado: "la
  página inicio incluye menú, footer y contenido principal"), pero se
  migran como parte del layout compartido de la aplicación
  (`app/layout.tsx` + `shared/`), no como código propio de este módulo
  (ver Clarifications). Esta especificación cubre su comportamiento tal
  como se ve desde la home; los detalles técnicos de esa implementación
  compartida se definen en la fase de diseño (`/speckit-plan`).
- El estado de sesión (mostrar login vs. perfil en el menú) no forma parte
  del contenido propio de esta feature — pertenece al módulo de auth — pero
  el menú debe reflejarlo correctamente como parte de la experiencia de
  home; se asume que el módulo de auth (`core/auth`, Principio V de la
  constitución) provee ese estado.
- El umbral de tiempo exacto de inactividad que dispara la revalidación
  (hoy 60s en Angular) se mantiene como referencia por defecto; el valor
  final es una decisión de diseño técnico (`/speckit-plan`), no de este
  spec — lo que sí es vinculante aquí es que la actualización es una
  revalidación de datos, no una recarga completa (ver Clarifications).
- El "banner CTA" de registro, los tabs de categorías y las tres secciones
  de subastas se asumen como contenido obtenido del backend (no
  hardcodeado), preservando el modelo actual de una API central para la
  home.
- No se especifican aquí los datos que debe exponer el backend a nivel de
  contrato técnico (eso corresponde a `/speckit-plan`); solo se especifica
  qué debe poder ver y hacer el usuario.
