---
id: 002-layout-compartido
title: 002 · Layout compartido
sidebar_label: 002 · Layout compartido
description: Header, menú principal, menú mobile, buscador, footer y widget de WhatsApp que envuelven todas las páginas públicas del sitio.
---

# 002 · Layout compartido

> **Estado:** Implementado · **Rutas:** todas las rutas del grupo `(public)` (`app/(public)/layout.tsx`) · **Carpeta de código:** `features/layout`

## Resumen

El layout compartido es el cromo del sitio: el encabezado con logo, buscador, redes y acceso de sesión; el menú principal de nueve opciones (dos con mega menú); el menú mobile a pantalla completa; el footer con enlaces institucionales, legales y el RUC; y el widget flotante de WhatsApp. Se monta una sola vez para todo el grupo de rutas públicas, de modo que el visitante encuentra la misma navegación en cualquier página.

La especificación lo define para un visitante sin sesión. El código actual ya incorpora la rama con sesión (`HeaderSession`, `UserMenu`) que se describe en `specs/014-auth-login`; por eso el header muestra botones de invitado o el bloque del usuario según el estado de sesión.

El layout no es una página independiente: `app/layout.tsx` aporta el documento, los proveedores y Google Tag Manager, y `app/(public)/layout.tsx` monta el cromo. Las páginas independientes, como la de agradecimiento de "Quiero vender", no muestran este cromo, igual que en producción.

## Historias de usuario y requisitos clave

- **US1 (P1) — Navegar desde el header en escritorio:** el visitante ve el logo, el buscador, las redes y el menú de nueve opciones; "Subastas" y "Vehículos" despliegan un mega menú.
- **US2 (P1) — Navegar desde el menú en mobile:** el visitante abre un menú a pantalla completa con las mismas opciones y un submenú propio.
- **US3 (P2) — Información institucional desde el footer:** enlaces institucionales, legales y el RUC, con redes en un bloque visible según el ancho de pantalla.
- **US4 (P3) — Contactar por WhatsApp:** un widget flotante abre una conversación con el número de soporte.

Requisitos funcionales clave (condensados de `spec.md`):

| ID | Requisito |
| --- | --- |
| FR-001 y FR-002 | Header visible en todas las páginas, con logo enlazado a `/`. |
| FR-003 | Buscador con autocompletado tras una pausa; mensaje explícito si no hay coincidencias. |
| FR-004 y FR-007 | Versión de escritorio con dos filas; versión mobile con hamburguesa y buscador en la segunda fila. |
| FR-005 | "Subastas" y "Vehículos" despliegan submenú; el resto navega directo. |
| FR-006 | La opción que corresponde a la ruta actual se resalta. |
| FR-008 a FR-010 | Menú mobile a pantalla completa, submenú con botón de volver, y cierre automático al navegar. |
| FR-011 | Bloqueo del scroll de fondo mientras hay un menú abierto. |
| FR-012 | Footer con seis enlaces institucionales, cuatro legales, razón social y RUC, y redes. |
| FR-013 y FR-014 | Widget de WhatsApp y redes sociales que abren en pestaña nueva. |
| FR-015 | Si la búsqueda falla, el resto del header sigue usable. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Estado de apertura de menús en un store Zustand (`useLayoutMenuStore`). | Reemplaza el `BehaviorSubject` de Angular compartido entre la hamburguesa y el menú mobile; es el caso previsto por el Principio I. | `research.md` §1, `features/layout/stores/use-layout-menu-store.ts` |
| La búsqueda se ejecuta como Server Action (`searchAuctionsAction`). | El CORS de la API solo permite el origen de producción; desde el navegador la búsqueda fallaba en otros orígenes. | Cambio del 2026-11-25 en `spec.md`, `features/layout/actions.ts` |
| Debounce de 500 ms en el buscador, sin mínimo de caracteres. | Evita una petición por tecla sin bloquear la escritura. | `research.md` §3, `features/layout/components/header-search.tsx` |
| El submenú mobile usa estado de cliente, no query params. | Simplifica la navegación; el origen Angular usaba `?type=company&id=X`. | `research.md` §4 |
| Navegación, redes y footer son constantes tipadas, sin estado de carga. | El contenido no viene del backend. | `research.md` §8, `features/layout/constants.ts` |
| Se omite el componente `auction-menu/` del origen. | Está muerto en el código de producción. | `research.md` §6 |
| El header ya no es sticky ni se oculta al hacer scroll. | Cambio del 2026-11-25 (039): el header se desplaza con la página. | `spec.md`, cambio 039 |
| La capa de oscurecimiento del fondo se implementa con `DIM_LAYER`, igual que `.box-overlay` de producción. | Paridad visual con el sitio anterior. | `features/layout/components/site-header.tsx` |
| Los menús se animan con Motion (`shared/animations`). | Cambio del 2026-11-25 (042): apertura y cierre fluidos. | `spec.md`, cambio 042 |
| El menú "Subastas del día" dentro de "Vehículos" se oculta si no hay subastas del día. | Cambio 041: `hasTodayAuctions()` se consulta en el layout público y se pasa como `hiddenSubmenuIds`. | `app/(public)/layout.tsx`, `features/layout/lib/visible-nav-items.ts` |

## Arquitectura del módulo

Archivos reales:

- `app/layout.tsx`: raíz del documento, fuente Rubik, `AppProviders` y GTM (solo en producción).
- `app/(public)/layout.tsx`: monta `SiteHeader`, `ProfileRequiredGate`, `SiteFooter` y `WhatsappWidget` alrededor de `<main>`. Calcula `hiddenSubmenuIds` con `hasTodayAuctions()`.
- `features/layout/index.ts`: punto de entrada público del módulo.
- `features/layout/components/site-header.tsx`: `SiteHeader` (cliente). Compone búsqueda, redes, sesión, hamburguesa, barra de navegación, capas de oscurecimiento y `MobileMenu`.
- `features/layout/components/nav-menu.tsx`: `NavMenu` (cliente), barra de navegación de escritorio con `NavPanel` para los mega menús.
- `features/layout/components/mobile-menu.tsx`: menú mobile a pantalla completa con su submenú.
- `features/layout/components/header-search.tsx`: buscador con debounce y resultados.
- `features/layout/components/header-session.tsx`, `guest-links.tsx`, `user-menu.tsx`: botones de invitado y bloque de usuario con sesión.
- `features/layout/components/social-networks.tsx`: redes sociales (`SOCIAL_NETWORKS`).
- `features/layout/components/site-footer.tsx`: `SiteFooter` (servidor).
- `features/layout/components/whatsapp-widget.tsx`: `WhatsappWidget` (servidor).
- `features/layout/components/layout-icons.tsx`: iconos del header, incluido `HamburgerIcon`.
- `features/layout/components/inline-script.tsx`: script en línea del layout.
- `features/layout/actions.ts`: Server Action `searchAuctionsAction(query)`.
- `features/layout/client.ts`: `searchAuctions(query)` contra `GET /search/?search=...` y el tipo `SearchState`.
- `features/layout/constants.ts`: `NAV_ITEMS`, `FOOTER_LINKS`, `FOOTER_LEGAL_TEXT`, `SOCIAL_NETWORKS`, `WHATSAPP_URL`, `WHATSAPP_MESSAGE`, `USER_MENU`.
- `features/layout/stores/use-layout-menu-store.ts`: store Zustand de menús.
- `features/layout/lib/visible-nav-items.ts`: filtra submenús ocultos.
- `features/layout/types.ts`: `NavItem`, `SubmenuCategory`, `FooterLink`, `SocialNetwork`, `UserMenuItem`.

```mermaid
flowchart TD
  Root["app/layout.tsx"] --> Pub["app/(public)/layout.tsx"]
  Pub --> Today["features/auctions/server hasTodayAuctions"]
  Pub --> Header["components/site-header.tsx"]
  Pub --> Gate["features/profile-required ProfileRequiredGate"]
  Pub --> Footer["components/site-footer.tsx"]
  Pub --> Wa["components/whatsapp-widget.tsx"]
  Header --> Search["components/header-search.tsx"]
  Header --> Nav["components/nav-menu.tsx"]
  Header --> Mobile["components/mobile-menu.tsx"]
  Header --> Session["components/header-session.tsx"]
  Header --> Social["components/social-networks.tsx"]
  Header --> Store["stores/use-layout-menu-store.ts"]
  Nav --> Store
  Mobile --> Store
  Search --> Action["actions.ts searchAuctionsAction"]
  Action --> Client["client.ts searchAuctions"]
  Client --> Http["core/http-client.ts"]
  Http --> Api["API GET /search/"]
  Footer --> Social
  Footer --> Constants["constants.ts FOOTER_LINKS"]
  Nav --> Constants
```

## Flujos principales

### Carga del layout en una página pública

```mermaid
sequenceDiagram
  participant V as Visitante
  participant L as PublicLayout
  participant TA as hasTodayAuctions
  participant H as SiteHeader
  participant F as SiteFooter
  participant W as WhatsappWidget
  V->>L: Solicita una ruta del grupo public
  L->>TA: hasTodayAuctions()
  TA-->>L: true o false
  L->>H: hiddenSubmenuIds vacio o con subastas-del-dia
  L->>F: Renderiza el footer en el servidor
  L->>W: Renderiza el widget flotante
  L-->>V: Header, contenido de la página, footer y widget
```

Si `hasTodayAuctions()` no puede leer la colección, devuelve `true` y el submenú "Subastas del día" permanece visible.

### Búsqueda en el header

```mermaid
sequenceDiagram
  participant V as Visitante
  participant S as HeaderSearch
  participant A as searchAuctionsAction
  participant C as searchAuctions
  participant API as API GET /search/
  V->>S: Escribe texto
  S->>S: Espera 500 ms de debounce
  S->>A: searchAuctionsAction(query)
  A->>A: Recorta espacios y limita a 100 caracteres
  alt Consulta vacía
    A-->>S: status empty
  else Consulta válida
    A->>C: searchAuctions(term)
    C->>API: GET /search/?search=term
    API-->>C: Lista de subastas o error
    C-->>A: SearchState
    A-->>S: success, empty o error
  end
  S-->>V: Lista navegable, mensaje sin resultados o mensaje de error
```

Las respuestas de una consulta que ya no es la actual se descartan en el cliente. Un error del backend se muestra dentro del desplegable sin bloquear el header (FR-015).

### Abrir y cerrar el menú mobile

```mermaid
sequenceDiagram
  participant V as Visitante
  participant H as SiteHeader
  participant St as useLayoutMenuStore
  participant M as MobileMenu
  V->>H: Pulsa la hamburguesa
  H->>St: openMenu()
  St-->>M: isMenuOpen true
  M-->>V: Menú a pantalla completa y scroll bloqueado
  V->>M: Elige Vehículos
  M->>St: setActiveMobileSubmenu("vehiculos")
  St-->>M: Muestra el submenú con botón de volver
  V->>M: Elige una categoría
  M->>St: closeAll()
  St-->>M: Menús cerrados y scroll restaurado
```

## Modelo de datos y contratos

El layout consume un único endpoint del backend. Los datos de navegación, redes y footer son constantes del código.

| Método y ruta | Uso | Respuesta relevante |
| --- | --- | --- |
| `GET {NEXT_PUBLIC_API_URL}/search/?search=<query>` | Resultados del buscador del header. | Lista de subastas; cada resultado se resuelve a un tipo (`kind`) a partir del campo `type`. |

Mapeo del campo `type` a la ruta de detalle, según `contracts/layout-api.md`:

| Valor de `type` | Tipo de subasta | Ruta |
| --- | --- | --- |
| `1` | `auctions` | `/subastas/:uid` |
| `2` | `sealed` | `/subastas-sobre-cerrado/:uid` |
| `3` | `multiple` | `/subastas-multiples/:uid` |

Modelo de navegación (`features/layout/constants.ts`):

- `NAV_ITEMS` tiene nueve opciones: Inicio, Quienes somos, Subastas (submenú con las rutas `/subastas` y `/subastas-multiples`), Vehículos (submenú con seminuevos, siniestrados y "Subastas del día"), Cómo participar, Quiero vender, Corporativo (apunta a `/contacto`), Noticias (apunta a `/blog`) y Apoyo Social.
- `FOOTER_LINKS` tiene seis enlaces `institutional` y cuatro `policy`. "Preguntas frecuentes" va marcado como destacado.
- `SOCIAL_NETWORKS` define Facebook, YouTube, LinkedIn, Instagram y TikTok. Todas abren en pestaña nueva (FR-014).

```mermaid
classDiagram
  class NavItem {
    id string
    label string
    href string
    submenu SubmenuCategory[]
  }
  class SubmenuCategory {
    id string
    label string
    href string
  }
  class FooterLink {
    label string
    href string
    emphasized boolean
    group string
  }
  class SocialNetwork {
    id SocialNetworkId
    url string
  }
  class SearchState {
    status string
  }
  NavItem --> SubmenuCategory
  SearchState --> SearchResult
```

## Estados

Estado del store de menús (`useLayoutMenuStore`):

```mermaid
stateDiagram-v2
  [*] --> Cerrado
  Cerrado --> MenuMobileAbierto: openMenu
  MenuMobileAbierto --> SubmenuMobile: setActiveMobileSubmenu
  SubmenuMobile --> MenuMobileAbierto: volver
  Cerrado --> MegaMenuAbierto: setActiveDropdown
  MegaMenuAbierto --> Cerrado: closeAll
  MegaMenuAbierto --> MegaMenuAbierto: setActiveDropdown con otro id
  MenuMobileAbierto --> Cerrado: closeMenu o closeAll
  SubmenuMobile --> Cerrado: closeAll
  Cerrado --> [*]
```

Estado del buscador (`SearchState`):

```mermaid
stateDiagram-v2
  [*] --> Inactivo
  Inactivo --> Buscando: texto con debounce
  Buscando --> Exito: resultados
  Buscando --> SinResultados: lista vacía
  Buscando --> Error: fallo del backend
  Buscando --> Inactivo: texto vacío
  Exito --> Buscando: nuevo texto
  SinResultados --> Buscando: nuevo texto
  Error --> Buscando: nuevo texto
```

## Pruebas

Archivos en `features/layout/__tests__/`:

- `site-header.test.tsx`, `nav-menu.test.tsx` y `mobile-menu.test.tsx`: estructura, submenús y cierre de menús.
- `header-search.test.tsx` y `actions.test.ts`: debounce, estados del buscador y saneado de la Server Action.
- `client.test.ts`: cliente de búsqueda.
- `site-footer.test.tsx`, `social-networks.test.tsx` y `whatsapp-widget.test.tsx`: enlaces, redes y widget.
- `visible-nav-items.test.ts`: filtrado de submenús ocultos.
- `balance-tooltip.test.tsx`, `format-balance.test.ts` e `inline-script.test.tsx`: piezas de sesión y script.

No existe, en `e2e/`, una prueba E2E de navegación del header o del menú mobile. El plan la exigía. Ver la sección de dudas.

## Historial de cambios

- **2026-09-23:** especificación, plan, investigación y contrato. Se definen nueve opciones de menú, footer y widget de WhatsApp.
- **2026-11-25 (owner):** el buscador pasa a Server Action por el CORS. Se elimina el sticky y el ocultamiento al hacer scroll (039). Se añade el oscurecimiento del fondo con bloqueo de scroll. Se anima el menú con Motion (042). "Subastas del día" se oculta sin subastas (041). Las tarjetas del mega menú adoptan la banda de color animada.
- **2026-11-27 (owner):** las tarjetas de "Subastas" y "Vehículos" del mega menú siguen la nueva línea visual de tarjetas: fondo blanco, banda superior animada, pastilla de tipo en el pie y enlace "Ver subastas".

## Artefactos SpecKit

- [spec.md](/artefactos/002-layout-compartido/spec)
- [plan.md](/artefactos/002-layout-compartido/plan)
- [research.md](/artefactos/002-layout-compartido/research)
- [data-model.md](/artefactos/002-layout-compartido/data-model)
- [contracts/layout-api.md](/artefactos/002-layout-compartido/contracts/layout-api)
- [quickstart.md](/artefactos/002-layout-compartido/quickstart)
- [tasks.md](/artefactos/002-layout-compartido/tasks)
- [checklists/requirements.md](/artefactos/002-layout-compartido/checklists/requirements)

## Dudas abiertas

- La especificación dice que el layout es solo para visitantes sin sesión, pero el código incluye `HeaderSession` y `UserMenu`. Se documenta el código actual.
- El `data-model.md` y el contrato describen campos de `GET /search/`; no se verificó contra QA en esta documentación.
- No hay E2E de navegación del layout en `e2e/`; el plan la exigía.
- Algunas partes de la especificación (sticky, mezcla de rutas del origen Angular) quedaron superadas por cambios posteriores. Esta página sigue el estado actual del código.
