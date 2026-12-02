# Fase 0 — Research: Layout Compartido (Header, Menú, Footer)

Todas las decisiones de este documento se tomaron leyendo el código
fuente Angular REAL (`/Users/htrigoso/Documents/AlimDreams/2024/pasalaposta-frontend/src/app/layout/components/`),
no infiriendo desde la UI en vivo — a diferencia del punto de partida
original de `001-pagina-inicio`, que tuvo que corregirse después por
inferir sin confirmar (ver su research.md §7).

## 1. Estado compartido de apertura/cierre de menú → Zustand

**Decisión**: el estado de "menú abierto/cerrado" (desktop mega-menú y
menú mobile) vive en un store Zustand (`features/layout/stores/
use-layout-menu-store.ts`) con `isMenuOpen: boolean`,
`activeDropdownId: string | null` (mega-menú desktop), y
`activeMobileSubmenuId: string | null` (submenú mobile).

**Justificación**: el origen Angular coordina `app-toolbar` (dispara la
apertura al tocar el hamburger) y `app-menu-mobile` (se suscribe y se
muestra) a través de un `MenuService` compartido (probable
`BehaviorSubject<boolean>`). La constitución (Principio I) exige
reemplazar exactamente ese patrón (`BehaviorSubject`/`CommonService`) por
Zustand — este es el primer caso real de esta migración donde aplica.

**Alternativas consideradas**: `useState` + Context API — descartado
porque la constitución fija Zustand como el único mecanismo de estado
global de cliente, no deja lugar a Context como alternativa "más simple".

## 2. Header sticky/hide-on-scroll — lógica JS, no CSS puro

**Decisión**: `use-scroll-header.ts` — hook con `useEffect` + listener de
`scroll` que fija el header cuando `scrollY > 154` y lo oculta si el
usuario scrollea hacia abajo más rápido que la posición anterior
(replicando el umbral exacto y la lógica de dirección del origen).

**Justificación**: el origen Angular usa `@HostListener('window:scroll')`
con esa misma lógica (umbral `154`, comparación con `lastScrollTop`) — no
es `position: sticky` puro de CSS, así que un `sticky` simple no
replicaría el comportamiento de ocultarse al scrollear hacia abajo.

**Alternativas consideradas**: `position: sticky` sin JS — descartado,
no replica el ocultamiento direccional del origen. `IntersectionObserver`
— evaluado pero descartado por ser más complejo que un listener de
scroll con throttle para este caso puntual.

## 3. Buscador — reusa `AuctionItem`, debounce 500ms, sin mínimo de caracteres

**Decisión**: `header-search.tsx` dispara `GET /search/?search=<value>`
con `debounceTime` de 500ms (TanStack Query + un debounce manual o
`useDeferredValue`), reusando el tipo `AuctionItem` ya definido en
`features/home/types.ts` (mismo shape confirmado: `warranty_price`,
`total_offers`, `participants`, `date_hour`, `company.logo`,
`base_price`, `currency`, `auction_media.main_image`,
`operation_state`). Mensaje de "sin resultados" literal: `"Sin
resultados"`. Estado de carga: `"Procesando..."` con spinner.

**Justificación**: el origen no tiene mínimo de caracteres — dispara con
cualquier `valueChange`, incluyendo string vacío. Se replica igual para
no introducir un comportamiento no solicitado; si en el futuro se
confirma que dispara requests innecesarios, es un ajuste de UX separado,
no un cambio de esta spec.

**Alternativas consideradas**: tipo `SearchResult` nuevo, separado de
`AuctionItem` — descartado porque el shape real es el mismo objeto,
duplicar el tipo introduciría drift entre dos definiciones del mismo
dato.

## 4. Mega-menú desktop reusa `.category-box`; submenú mobile usa navegación por estado, NO query params

**Decisión**: el mega-menú desktop reutiliza visualmente el mismo patrón
`.category-box`/`.section-categories__tag` ya construido en
`features/home` para el tab "Empresas" (mismo componente visual, datos
distintos). El submenú del menú mobile se maneja con
`activeMobileSubmenuId` en el store Zustand (una vista superpuesta local
al cliente), NO con query params como el origen (`?type=company&id=X`).

**Justificación**: el origen Angular usa query params para el submenú
mobile probablemente porque necesitaba sobrevivir a un refresh de página
completo (patrón típico de apps Angular más viejas) — Next.js con estado
de cliente no tiene esa restricción, y usar la URL para un estado
puramente visual y efímero (qué submenú está abierto) ensuciaría el
historial de navegación del visitante sin beneficio real. Documentado
como decisión intencional de simplificación, no como omisión.

## 5. `MatAutocomplete`/`mat-icon` sin equivalente directo en el stack fijo

**Decisión**: el autocomplete de resultados del buscador se construye
con Radix `Popover` + `Command` (ambos ya parte de shadcn/ui, stack
fijo). Los dos logos (`custom:plp-primary-logo`/`custom:plp-secondary-logo`,
registrados como `mat-icon svgIcon` en Angular) se exportan como assets
SVG estáticos en `public/images/` — no requieren una librería de íconos
nueva.

**Justificación**: Angular Material no está en el stack fijo de la
constitución (§I); Radix + shadcn/ui sí. `mat-icon` con `svgIcon`
registrado es solo un mecanismo de indirección de Angular para SVGs
inline — no aporta nada que un `<Image>`/SVG estático de Next.js no
resuelva igual de bien.

**Alternativas consideradas**: `react-day-picker`/otras libs de
autocomplete de terceros — descartadas, Radix `Command` ya cubre
búsqueda con filtro + lista de resultados sin dependencia nueva.

**Addendum (implementación, 2026-09-23) — simplificado a input + lista
controlada**: el proyecto usa `@base-ui/react` (no `@radix-ui` directo)
para sus primitivos, que sí trae un primitivo `autocomplete`/`combobox`
completo — pero es una API nueva y no verificada en este repo bajo
presión de tiempo. Se implementó en cambio un patrón más simple y
testeable: un `<input>` controlado + `<ul role="listbox">` con los
resultados mostrado condicionalmente según `SearchState`, sin el
primitivo `Autocomplete` completo. Cubre los mismos requisitos
funcionales (FR-003, FR-015); revisitar el primitivo de `@base-ui/react`
en una iteración futura si se necesita comportamiento de combobox más
rico (navegación por teclado tipo ARIA combobox completo).

**Addendum (implementación, 2026-09-23) — bug propio, no del origen**:
el primer intento de "cerrar al navegar" (`useEffect(() => closeAll(),
[pathname])`) se ejecuta también en el MONTAJE inicial del componente
(los efectos de React siempre corren tras el primer render,
independientemente del array de dependencias) — esto borraba
inmediatamente cualquier menú/mega-menú que se abriera antes de que
`nav-menu.tsx`/`mobile-menu.tsx` terminaran de montar. Detectado con un
test que hacía `setState({isMenuOpen:true})` y luego `render()`, viendo
el estado volver a `false` apenas montaba. Arreglado comparando contra
un `useRef` con el pathname anterior, cerrando solo si REALMENTE cambió.

**Addendum (implementación, 2026-09-23) — bug real de stacking
context/z-index**: el mega-menú se renderizaba DETRÁS del hero banner de
`features/home` en el estado inicial (scroll en 0, header no-sticky).
Causa: `<header>` solo recibía `z-30`/`position: sticky` cuando
`isSticky` era `true` — en reposo no tenía `position` propio, así que el
mega-menú (`position: absolute` dentro de un `<li>`) quedaba sujeto al
orden normal del DOM del documento, donde `<main>` (con el swiper del
hero, que crea su propio stacking context vía `transform`) pinta
DESPUÉS del `<header>`. Arreglado dándole al `<header>` `relative z-30`
de forma incondicional, no solo cuando está sticky. Detectado
verificando visualmente en el navegador tras implementar — no lo
capturó ningún test unitario (jsdom no renderiza layout/stacking real).

**Addendum (implementación, 2026-09-23) — bug real de `position: fixed`
atrapado por un `transform` del ancestro**: el menú mobile (`fixed
inset-0`) se abría cubriendo solo una franja angosta arriba de la
pantalla en vez de toda la pantalla. Causa: `<MobileMenu />` se
renderizaba DENTRO de `<header>`, y `<header>` siempre tiene una clase
`translate-y-0`/`-translate-y-full` (para el hide-on-scroll) — Tailwind
`translate-y-0` sigue aplicando `transform: translateY(0)` en el CSS
final, y CUALQUIER `transform` en un ancestro crea un nuevo "containing
block" para descendientes `position: fixed`, atrapándolos dentro de esa
caja en vez de relativo al viewport (spec CSS, no un bug de Tailwind).
Arreglado moviendo `<MobileMenu />` a ser HERMANO de `<header>`, nunca
descendiente — regla general para cualquier overlay full-screen futuro
en este proyecto: nunca anidarlo dentro de un elemento con `transform`.

**Addendum (implementación, 2026-09-23) — lint estricto de React 19 en
`header-search.tsx`**: `npm run lint` rechazó dos patrones que parecían
razonables: (1) `setState` síncrono dentro del cuerpo de un `useEffect`
(incluso condicional, para marcar "loading") — regla
`react-hooks/set-state-in-effect`; (2) leer `ref.current` durante el
render para derivar un valor — regla `react-hooks/refs`. Se resolvió
sin refs ni `setState` síncrono en el efecto: `resolvedQuery` es
`useState` (no `useRef`), actualizado solo dentro del callback async de
`searchAuctions(query).then(...)`, y el estado "loading" mostrado en
pantalla se DERIVA comparando `query` contra `resolvedQuery` en cada
render, en vez de guardarse como estado propio.

**Addendum (implementación, 2026-09-23) — íconos**: `lucide-react` v1.x (la
versión instalada en este proyecto) eliminó los íconos de marca/redes
sociales — `Facebook`/`Youtube`/`Linkedin`/`Instagram` resuelven a
`undefined` en tiempo de ejecución. `social-networks.tsx` usa 5 SVGs
inline en vez de depender de `lucide-react` para estos 5 casos
puntuales; el resto de los íconos de esta feature (chevrons, hamburger,
X de cierre) sí son de `lucide-react`, que cubre bien íconos genéricos
de UI.

## 6. Excluido: `auction-menu/` — componente muerto en el origen

**Decisión**: `auction-menu/` NO se migra.

**Justificación**: el propio código fuente lo marca como no usado
(`"TODO: remove this component if not used in the project. This
component is not used in the project."`, comentario del 2024-10-23) y no
aparece montado en ningún template de layout real. Sus datos
(`categories`, `companies` hardcoded con URLs de S3) no reflejan nada en
producción — migrarlo introduciría contenido fantasma.

## 7. Bug conocido en el origen — NO replicar

**Hallazgo**: en `menu-mobile/index.component.ts`, el ítem "Vehículos"
tiene las rutas de "Vehículos seminuevos" y "Vehículos siniestrados"
INVERTIDAS respecto al navbar desktop:

| Categoría | Desktop (correcto) | Mobile (bug) |
|---|---|---|
| Vehículos seminuevos | `/vehiculos-seminuevos` | `/vehiculos-siniestrados` |
| Vehículos siniestrados | `/vehiculos-siniestrados` | `/vehiculos-seminuevos` |

**Decisión**: la migración usa el mapeo del desktop como única fuente de
verdad para ambos (desktop y mobile) — un solo array `NAV_ITEMS` en
`constants.ts` compartido por `nav-menu.tsx` y `mobile-menu.tsx`, así el
bug estructuralmente no puede reaparecer (no hay dos fuentes de datos
que puedan divergir).

## 8. Datos estáticos confirmados — no vienen del backend

**Decisión**: `NAV_ITEMS` (9 ítems + submenús), `FOOTER_LINKS` (6
institucionales + 4 de políticas), `SOCIAL_NETWORKS` (5 redes),
`WHATSAPP_URL` y el texto de invitación viven como constantes tipadas en
`features/layout/constants.ts` — no hay `SectionState` de carga/error
para ellos porque el origen tampoco los trae de una API.

**Justificación**: confirmado contra el código fuente real —
`NAVBAR_ITEMS` es un array TypeScript local (`mock/navbar.ts`), las
redes y el número de WhatsApp están hardcodeados en sus respectivos
componentes, y el footer arma sus links directamente en el template. No
hay estado "loading"/"error" posible para datos que nunca se piden a un
endpoint — sería un estado que la UI nunca puede alcanzar, en contra del
Principio IV (constitución) de no modelar estados imposibles.

**Alternativas consideradas**: modelar estos datos como
`SectionState<NavItem[]>` igual que el contenido de `features/home` por
consistencia — descartado porque violaría el Principio IV en la
dirección contraria (modelar loading/error para algo que nunca carga
asíncronamente es tan incorrecto como no modelarlo cuando sí lo hace).

## 9. Ítems del menú con label/ruta que no coinciden textualmente

**Hallazgo**: dos ítems de `NAVBAR_ITEMS` tienen un label que no
corresponde literalmente a su ruta:

| Label mostrado | Ruta real |
|---|---|
| Corporativo | `/contacto` |
| Noticias | `/blog` |

**Decisión**: se replican tal cual (label y ruta reales confirmados
contra el código fuente) — no es un bug, es contenido de negocio
intencional (ej. "Corporativo" probablemente enlaza a una página de
contacto corporativo, "Noticias" a un blog). Cualquier corrección de
copy es una decisión de producto fuera del alcance de esta migración
técnica.

## 10. `<app-social-networks>` duplicado en el footer

**Hallazgo**: el footer origen monta `<app-social-networks>` dos veces
(una arriba, una abajo del bloque de links) — probablemente una se
oculta por CSS en cierto breakpoint (mobile muestra una, desktop la
otra, o viceversa).

**Decisión**: se implementa una sola instancia de redes sociales en
`site-footer.tsx`, con Tailwind responsive (`hidden md:flex` /
`flex md:hidden` si al verificar visualmente contra QA se confirma que
son realmente dos posiciones distintas por breakpoint) en vez de
literalmente duplicar el DOM — a verificar en vivo contra QA durante
`/speckit-tasks`/implementación antes de decidir si hace falta la
duplicación real o una sola instancia responsive basta.

## Addendum (2026-09-23) — mega-menú angosto en vez de ancho completo

**Bug real, encontrado por el usuario comparando contra `qa.pasalaposta.com`**:
el mega-menú de "Subastas"/"Vehículos" se renderizaba con `w-max` y
`position: absolute` anclado al `<li>` del ítem que lo disparaba, así
que solo era tan ancho como sus cards en fila (~550px), no el
contenedor de 1344px que usa QA. Además el borde de las cards
(`border border-border`) ya existía en el código pero quedaba poco
visible al lado del contenedor angosto.

**Fix (1ra pasada)**: en `nav-menu.tsx`, el dropdown dejó de renderizarse
por cada `<li>` y pasó a un único bloque fuera del `<ul>`, posicionado
`absolute inset-x-0 top-full` relativo al `<nav>` (que ya es
`position: relative` y ocupa el 100% del contenedor `max-w-[1344px]`
por ser un elemento de bloque).

**Corrección (2da pasada, tras inspeccionar QA en vivo con
`getBoundingClientRect`)**: el usuario señaló que las cards seguían
"sin ocupar todo el ancho" — al medir el DOM real de
`qa.pasalaposta.com` (`.nav-business__content`, clase real del panel)
se confirmó que el PANEL sí mide 1344px y llega de borde a borde del
contenedor, pero las CARDS (`.companies-box`) tienen ancho fijo
(244px medidos, `gap: 20px`) y quedan alineadas a la izquierda —
dejan espacio en blanco a la derecha cuando hay menos de 5-6 items.
Mi primer fix las había puesto en `flex-1`, estirándolas para llenar
todo el panel, lo cual NO es el comportamiento real de QA. Corregido
a `w-60` (240px, el valor estándar de Tailwind más cercano a los
244px medidos) en vez de `flex-1`, manteniendo el panel padre en
`inset-x-0` (que sí es correcto).

**Corrección (3ra pasada) — faltaba el tag de tipo de operación**:
`SubmenuCategory.operationType` ya existía en `types.ts` y `constants.ts`
(con los valores correctos por card) pero `nav-menu.tsx` nunca lo
renderizaba. Se agregó `operationTag()`, reutilizando el mismo patrón
visual de `menuTypeTag()`/`.section-categories__tag` en
`features/home/components/category-tabs.tsx`: fondo `#EFF5FF` +
borde `#D6D8E1` + texto `text-primary` para "individual", y
`bg-accent`/`text-accent-foreground` (el lime `#e1fe2f`, ya definido
como `--color-accent` en `globals.css`) para "multiple". Verificado
en vivo contra QA.

## Addendum (2026-09-23) — quitar scroll-lock, cerrar en click afuera, animar apertura

**Feedback del usuario, 3 puntos concretos sobre el mega-menú desktop
(Subastas/Vehículos)**, sin ambigüedad de spec (resuelto directo, sin
preguntas de `/speckit-clarify`):

1. **Scroll bloqueado con el menú abierto**: FR-011 original bloqueaba
   `document.documentElement.style.overflow` mientras el mega-menú
   desktop estaba abierto. Se quitó ese `useEffect` de `nav-menu.tsx` —
   ese bloqueo tiene sentido para `mobile-menu.tsx` (overlay full-screen,
   FR-011 sigue aplicando ahí), pero no para un dropdown flotante de
   desktop, donde el usuario espera poder seguir scrolleando la página
   detrás.
2. **Cierre al hacer click afuera**: no existía ningún listener para
   esto (solo se cerraba tocando el mismo botón trigger o navegando).
   Agregado un `ref` en `<nav>` + listener de `mousedown` en
   `document` que llama `closeAll()` si el click no fue dentro del nav.
3. **Animación de apertura**: el panel pasó de montarse/desmontarse
   condicionalmente (aparición instantánea, sin transición posible) a
   quedar siempre montado tras la primera apertura, alternando
   `opacity`/`translate-y` vía Tailwind `transition-all duration-200`.
   Para no perder de vista qué cards mostrar mientras se anima el
   cierre, el ítem activo se "recuerda" en un `useState` ajustado
   durante el render (patrón oficial de React para estado derivado,
   ver https://react.dev/learn/you-might-not-need-an-effect) en vez de
   en un `useEffect`, evitando el error de lint
   `react-hooks/set-state-in-effect` ya visto antes en
   `header-search.tsx`.

Verificado en vivo con Claude-in-Chrome: scroll funciona con el menú
abierto, un click fuera lo cierra, y la apertura/cierre ahora anima.

## Addendum (2026-09-23) — hitbox de click limitado al texto en vez de toda la fila

**Feedback del usuario**: en `nav-menu.tsx` y `mobile-menu.tsx`, los
triggers de nivel superior (ítems del nav, botones "Subastas"/
"Vehículos") solo respondían al click si caía justo sobre el texto —
el `<button>`/`<Link>` no tenía padding propio, así que su caja de
click era del tamaño exacto del texto (line-height), no de la fila
completa del header/menú.

**Fix**: se agregó `py-2.5` (mobile: igual) a cada trigger y una
`margin` negativa equivalente (`-my-2.5`) en el `<ul>` contenedor para
que el padding extra NO cambie la altura visual de la fila — solo
extiende el área clicable verticalmente. Aplicado en ambos:
`nav-menu.tsx` (triggers desktop) y `mobile-menu.tsx` (ítems de nivel
superior del menú mobile). Verificado en vivo con Claude-in-Chrome
midiendo el `getBoundingClientRect()` real del botón y haciendo click
deliberadamente en el borde del padding (no sobre el texto) — el
submenú abrió correctamente.

## Addendum (2026-09-23) — logo a 40×40 (debía ser 90×94) y altura del nav sin ajustar contra QA

**Feedback del usuario**: el logo del header debía medir 90×94 (no
40×40) y la altura de la fila del nav (Subastas/Vehículos/etc.) debía
igualar la de QA.

**Medido en vivo contra `qa.pasalaposta.com`** con `getBoundingClientRect()`:
- `.x-logo` (logo real): exactamente **90×94px**.
- `.toolbar__content__upper` (fila superior: logo+buscador+iconos+
  botones): **104px** de alto (94px del logo + 5px de padding arriba
  y abajo).
- `.navbar` (fila del nav): **~55px** de alto, `padding: 6px 48px`.

**Fix**:
1. `site-header.tsx` — el `<Image>` del logo pasó de `width={40}
   height={40}` a `width={90} height={94}`; el `py-3` del contenedor
   de la fila superior pasó a `py-[5px]` para reproducir los 104px
   totales de QA.
2. `nav-menu.tsx` — se quitó el `-my-2.5` que se había agregado en el
   addendum anterior para "cancelar" la altura extra del hitbox de
   click. Ese hack ya no aplica: ahora la fila SÍ debe ser más alta
   (para igualar a QA), así que dejar el `py-2.5` de cada trigger sin
   cancelar produce ~57px de alto — casi idéntico a los ~55px medidos
   en QA, sin ningún cambio adicional.

Verificado en vivo con Claude-in-Chrome (`getBoundingClientRect()` en
ambos sitios): logo 90×94 en los dos, fila superior 104px en los dos,
fila de nav 57px (nuestro) vs 55px (QA) — diferencia de 2px,
aceptable.
