# Fase 0 — Investigación: Página de Inicio (Home)

Este documento resuelve los puntos técnicos no fijados por la constitución
para el módulo `pagina-inicio`. La constitución (`.specify/memory/constitution.md`)
ya fija el stack base (Next.js 16, React 19, TS strict, shadcn/ui+Tailwind,
Zustand, RHF+Zod, TanStack Query, sonner+Radix Dialog); aquí solo se
resuelven decisiones específicas de este módulo que la constitución deja
abiertas.

## 1. Librería de carrusel para el tab "Empresas"

> **Nota 2026-11-12 (supera esta sección para el tab "Empresas")**: el Angular
> real renderiza las empresas como una grilla CSS en todos los anchos, no como
> carrusel (`index.component.html` `section-categories__swiper` →
> `__container`: 2 columnas, 4 desde 768px, 5 desde 1200px, gap `rem(10)`).
> El tab "Empresas" se implementa como grilla (`CompaniesGrid` en
> `category-tabs.tsx`), tal cual Angular. `swiper` sigue en uso para
> `hero-banner.tsx` y `brands-section.tsx`; la decisión de abajo se mantiene
> solo para esos componentes.

**Decisión (original, vigente solo para hero y marcas)**: `swiper` (paquete `swiper`, import `swiper/react`).

**Justificación**: el Angular actual ya usa `swiper` con una configuración
propia (`config-swiper.ts`) para el carrusel de compañías. Su versión
moderna expone componentes React (`Swiper`, `SwiperSlide`) vía ESM, es
compatible con Turbopack (sin dependencias CommonJS-only problemáticas) y
mantiene paridad de comportamiento/config con el Angular actual, reduciendo
riesgo de regresión visual/UX en el único carrusel de esta página. El
componente que lo usa se marca `"use client"` en el archivo más específico
posible (Principio III), nunca en el layout.

**Alternativas consideradas**:
- `embla-carousel-react`: más liviano, pero exige reconstruir la
  configuración de swipe/breakpoints desde cero sin referencia 1:1 al
  comportamiento actual.
- `keen-slider`: similar a Embla, mismo costo de reconstrucción sin
  beneficio claro sobre mantener `swiper`.

## 2. Estrategia de cache/freshness para los listados de la home

**Decisión**: fetch inicial en Server Component con `fetch(url, { next: {
revalidate: 60, tags: ['home-listings'] } })` (revalidación por tiempo, 60s)
para banners, subastas destacadas/múltiples/sobre-cerrado y categorías. Sin
`"use cache"` explícito en esta primera iteración (queda como mejora futura
si se agrega revalidación por tag desde el backend).

**Justificación**: la constitución (§11, Principio VI) permite `"use
cache"` para "listados de subastas próximas" con revalidación por tiempo o
tag, pero exige frescura para "estado de subasta en vivo". Los listados de
la home no son subasta-en-vivo (eso es el módulo `live`), así que califican
para revalidación por tiempo; se opta por `revalidate: 60` explícito en vez
de `"use cache"` porque es más simple de razonar en la primera iteración y
ya cumple SC-001 (contenido visible en <3s) sin comprometer frescura
(60s es aceptable para "subastas vigentes", no para saldo/sesión).

**Alternativas consideradas**:
- `"use cache"` con tag: más idiomático a largo plazo, se revisará cuando
  el backend soporte invalidación por webhook/tag.
- Sin cache (`revalidate: 0`): descartado, generaría carga innecesaria al
  backend en cada request sin beneficio de frescura perceptible (SC-001 ya
  exige <3s, no tiempo real).

## 3. Revalidación al volver de inactividad (Clarifications, spec FR-014)

**Decisión**: hook cliente `useRevalidateOnVisible(thresholdMs = 60_000)`
que escucha `visibilitychange`, mide cuánto tiempo estuvo oculta la pestaña,
y si supera el umbral llama `queryClient.invalidateQueries` (TanStack
Query) sobre las queries de la home — nunca `location.reload()`.

**Justificación**: decisión ya tomada en `/speckit-clarify` (spec
FR-014); TanStack Query ya es el mecanismo de fetch client-side elegido por
la constitución (Principio I), así que reusar su `invalidateQueries` evita
introducir un segundo mecanismo de revalidación.

**Alternativas consideradas**: `router.refresh()` de Next.js (recarga
datos del Server Component) — descartada porque perdería el estado de tab
seleccionado y de scroll, contradiciendo el motivo de esta decisión.

## 4. Flujo de activación de cuenta

**Decisión**: componente cliente `AccountActivationHandler` (montado en la
página de home) que lee el parámetro `activated` con `useSearchParams`,
llama a una Server Action `activateAccount(token)` que golpea el backend,
muestra el resultado con `sonner` (éxito/error), y limpia la URL con
`router.replace('/')` sin recargar la página.

**Justificación**: mantiene el mismo flujo funcional que Angular
(`IndexComponent` detecta el query param al cargar, llama a
`activateAccount`, muestra alert, redirige a `/`), usando Server Action en
vez de llamada HTTP directa desde cliente (Principio IV/VI) y `sonner` en
vez de `AlertService` (Principio I).

**Alternativas consideradas**: procesar la activación enteramente en el
servidor antes de renderizar (Server Component) — descartado porque el
resultado (toast) es inherentemente una notificación transitoria de
cliente; mezclar esa lógica en el Server Component complicaría el Principio
III sin beneficio.

## 5. Loading skeletons

**Decisión**: reemplazar `ngx-skeleton-loader` por componentes `Skeleton`
de shadcn/ui, usados dentro de `React.Suspense` boundaries por sección
(banners, destacadas, múltiples, sobre-cerrado, categorías).

**Justificación**: shadcn/ui ya es la librería de componentes elegida
(Principio I); su primitivo `Skeleton` cubre el mismo caso de uso sin
dependencia adicional.

## 6. Prerrequisito no resuelto por esta feature: layout compartido y cliente HTTP base

**Nota, no bloqueante para este plan**: al momento de este plan, el
proyecto Next.js aún no tiene scaffold (`package.json` no existe), ni
`app/layout.tsx` con menú/footer (Clarifications: se resolvió como layout
compartido, fuera de esta feature), ni `core/http-client.ts`. Estas piezas
son prerrequisitos técnicos de cualquier feature, no solo de esta. Se
documentan aquí para que `/speckit-tasks` las incluya como tareas de
bootstrap antes de las tareas propias de `features/home`, en vez de asumir
que ya existen.

## 7. Corrección post-producción (2026-09-22): contrato real vs. inferido, y fin del refetch por tab

**Contexto**: el contrato original (`contracts/home-api.md`,
`data-model.md`) fue una inferencia del código Angular fuente, nunca
confirmada contra el backend real. Causó una cadena de runtime errors en
producción (campos que no existían: `Auction.detailUrl`,
`Auction.externalButtonUrl` por tarjeta, `CategoryFilter.label/order`,
anidamiento incorrecto de `register`/secciones de subastas). Se
confirmaron las respuestas reales con `curl` contra QA y se reescribió
el contrato entero contra esas respuestas (fuente de verdad, no
inferencia).

**Decisión — se elimina TanStack Query de `features/home`**: el
`GET /menu-filter/` real devuelve las 4 listas del tab de categorías
(`companies`, `seminuevos`, `siniestrados`, `today`) YA COMPLETAS en una
sola respuesta, no solo etiquetas de filtro a re-consultar por tab como
se había asumido. El diseño original de `useHomeCategoriesQuery`
(refetch a `/api/home/categories` al cambiar de tab) no tiene sentido
contra este contrato real — esa ruta ni siquiera existe. `category-tabs.tsx`
pasó a mostrar/ocultar con estado local (`useState<CategoryTabKey>`) la
lista ya cargada en memoria desde el único fetch inicial de
`fetchHomeData`.

Como consecuencia, `useRevalidateOnVisible` (FR-014) dejó de invalidar
un query cache de TanStack y pasó a llamar `router.refresh()` — el
equivalente directo para un Server Component sin capa de queries
cliente. `@tanstack/react-query` no se usa en ningún otro lugar del
proyecto (verificado), así que se retiró por completo de
`features/home` en vez de mantenerla sin uso real. Si una futura
sección de la home sí necesita refetch client-side (ej. paginación
infinita de un listado), se puede reintroducir puntualmente para ese
caso, no como capa general de esta feature.

**Decisión — campos HTML no se renderizan**: `banners[].description`,
`details`, `purchase_condition` y `comments[].message` vienen con tags
HTML del backend. Ninguno se renderiza en la UI actual de la home, así
que no hay `dangerouslySetInnerHTML` en el código — se evita el riesgo
de XSS por diseño (no hay superficie que sanitizar todavía) en vez de
agregar una dependencia de sanitización sin un consumidor real. Ver
`contracts/home-api.md` para la nota completa.

## 8. Paridad visual pixel-a-pixel con qa.pasalaposta.com (2026-09-23)

Tras el cierre inicial de la feature (§7), el usuario pidió que la UI
quedara visualmente idéntica a qa.pasalaposta.com — no solo funcional.
Esto llevó a varias correcciones y decisiones nuevas, todas verificadas
en vivo contra QA con Claude-in-Chrome (`getComputedStyle`,
`getBoundingClientRect`) en vez de solo por inspección visual:

- **Tokens de marca reales**: `app/globals.css` nunca había definido
  `--color-primary`/`--color-foreground`/etc. bajo `@theme`, así que
  cada clase `bg-primary`/`text-foreground` de shadcn compilaba a nada
  — botones y tabs se veían sin estilo desde el principio de la
  feature. Se agregó la paleta real de QA: azul `#2556F0`, navy
  `#23252E`, lima `#E1FE2F`, tipografía **Rubik** (no Geist).
- **Campos de `AuctionItem` reactivados**: `warranty_price`,
  `operation_state`, `visits`, `total_offers`, `participants`,
  `company.logo` estaban descartados como "no consumidos" (§ decisión
  original) — se reconfirmaron reales con `curl` contra `/home/1/` y
  se activó su consumo porque la paridad visual sí los necesita. Ver
  `data-model.md` y `contracts/home-api.md`.
- **`FilterCard` como componente nuevo, separado de `AuctionCard`**:
  `section-categories` en QA (tabs seminuevos/siniestrados/subastas del
  día) usa una card horizontal (`.filter-card`, 130px/1fr) totalmente
  distinta de la card vertical de `section-f-auctions` (`.auction`).
  Inicialmente se asumió (incorrectamente) que compartían componente;
  el usuario lo corrigió y se separó en
  `features/home/components/filter-card.tsx`.
- **Bug real de Chromium, no solo CSS mal copiado**: `.swiper-wrapper`
  (el elemento que Swiper transforma con `translate3d` en cada cambio
  de slide) NUNCA debe tener `overflow`/`border-radius` propios —
  causa que slides más allá del primero pinten en blanco pese a que su
  estado DOM sea 100% correcto (`complete`, `opacity: 1`, posición
  correcta). El clip de esquinas redondeadas debe vivir en `.swiper`
  (la raíz estática, que Swiper ya deja `overflow: hidden` por CSS
  base) o en un wrapper no transformado.
- **Autoplay de Swiper se resetea con objetos inline**: pasar
  `autoplay={{ delay: 5000, ... }}`/`navigation={{ prevEl, nextEl }}`
  como literales inline (identidad nueva en cada render) hace que
  `swiper/react` destruya y reinicie esos módulos en cada render,
  bloqueando el autoplay para siempre. Se resolvió con constantes a
  nivel de módulo (`AUTOPLAY_OPTIONS`) y `useMemo` para los que
  dependen de estado (`navigationOptions`). Mismo bug corregido en el
  marquee de `brands-section.tsx`.
- **`banner.imageMobile` activado**: existía en el tipo desde el
  principio pero nunca se usaba — el hero renderizaba siempre
  `banner.image` (desktop) sin importar el viewport. Ahora se renderiza
  con `<Image>` condicional `sm:hidden`/`sm:block`. Nota: los assets
  `image_mobile` de QA están rotos (404) en su propio sitio al momento
  de esta verificación — el mecanismo quedó implementado correctamente
  pero sin referencia visual funcional para verificar el recorte exacto.
- **`unoptimized` en `next/image`**: por pedido explícito, todas las
  `<Image>` de esta feature usan la prop `unoptimized` — evita el
  proxy `/_next/image` y el `srcset` automático, sirviendo el `src`
  original tal cual (así se comporta QA, que no usa Next.js).
- **Grillas en 4 columnas** (no 3) en `auctions-section.tsx`, y la
  barra de tabs de categorías con `overflow-x-auto` para scroll
  horizontal en mobile en vez de recortar los tabs que no entran.

Todo verificado con `tsc --noEmit` limpio y el suite de Vitest en
verde (51 tests) al cierre de cada cambio de este bloque.

## Addendum (2026-09-23) — un tab sin items no debe mostrarse

**Feedback del usuario**: en `category-tabs.tsx`, los 4 tabs
(Empresas/Seminuevos/Siniestrados/Subastas del día) se mostraban
siempre, incluso cuando su lista venía vacía — Empresas mostraba un
mensaje "No hay empresas disponibles", y Siniestrados/Subastas del
día simplemente quedaban en blanco al seleccionarlos.

**Fix**: `CategoryTabs` ahora filtra `TABS` contra la longitud real de
cada lista (`data.companies/seminuevos/siniestrados/today`) antes de
renderizar `TabsList` — un tab con 0 items no aparece. Si el tab
activo por defecto ("Empresas") queda vacío, cae al primer tab visible
con datos (no requiere un `useEffect`, se calcula en cada render). Si
las 4 listas vienen vacías, el componente entero retorna `null` (igual
que el estado `status: "empty"` ya existente). Actualizados los tests
que asumían el comportamiento anterior (mensaje de vacío / tab en
blanco) para reflejar que esos tabs simplemente no existen en el DOM.
