---
id: 001-pagina-inicio
title: 001 · Página de inicio
sidebar_label: 001 · Página de inicio
description: Home pública en la ruta raíz que muestra banners, listados de subastas, categorías, CTA de registro, marcas y el flujo de activación de cuenta.
---

# 001 · Página de inicio

> **Estado:** Implementado · **Rutas:** `/` · **Carpeta de código:** `features/home` (ruta en `app/(public)/page.tsx`)

## Resumen

La home es la primera pantalla del sitio para visitantes con o sin sesión. Su función de negocio es mostrar la oferta vigente de subastas (destacadas, múltiples y a sobre cerrado) para convertir la visita en registro, puja o contacto.

La página se compone en un **Server Component** (`app/(public)/page.tsx`) que obtiene todos los datos en servidor con `fetchHomeData`. Solo las piezas que necesitan interacción (tabs de categorías, revalidación al volver a la pestaña y activación de cuenta) son **Client Components**. Cada sección tiene estados explícitos de carga, vacío, error y éxito, de modo que un fallo del backend en una sección no deja la página en blanco.

El menú y el footer **no** pertenecen a este módulo: viven en el layout compartido (`app/(public)/layout.tsx` y `features/layout`), tal como se decidió en la clarificación de la especificación. Este módulo solo consume su comportamiento desde la home.

## Historias de usuario y requisitos clave

- **US1 (P1) — Ver la oferta de subastas al entrar:** el visitante ve banners, subastas destacadas, múltiples y a sobre cerrado, o un estado de vacío o carga si no hay datos.
- **US2 (P1) — Navegar y filtrar por categoría:** el visitante usa el menú compartido y los tabs Empresas, Seminuevos, Siniestrados y Subastas del día sin recargar la página.
- **US3 (P2) — Acceder a información institucional desde el footer:** el footer compartido enlaza a páginas legales y de contacto y muestra logos de empresas asociadas.
- **US4 (P3) — Confirmar la activación de cuenta:** la home detecta `?activated=<token>`, confirma la activación y muestra un mensaje de éxito o error.

Requisitos funcionales clave (condensados de `spec.md`):

| ID | Requisito |
| --- | --- |
| FR-001 | Mostrar banners promocionales vigentes desde el backend. |
| FR-002 a FR-004 | Mostrar tres listados de subastas (destacadas, múltiples, sobre cerrado) con estados carga, vacío y datos. |
| FR-005 | Tabs de categorías; el tab inicial es el primero que devuelve el backend, sin valor fijo en el código. |
| FR-006 | Cada tarjeta navega a su detalle según el tipo de subasta o a un listado filtrado por empresa. |
| FR-007 y FR-008 | Menú y footer se implementan en el layout compartido, no en este módulo. |
| FR-009 | CTA de registro de nuevos usuarios. |
| FR-010 y FR-011 | Procesar el token de activación y limpiar el parámetro de la URL. |
| FR-012 | Degradación no bloqueante: una sección con error no impide usar el resto de la home. |
| FR-013 | Los enlaces externos dinámicos se abren en una pestaña nueva. |
| FR-014 | Revalidar los datos al volver a la pestaña tras un periodo largo de inactividad, sin recargar el documento. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Contenido inicial en Server Component, con `fetchHomeData`. | Principio III de la constitución; el contenido no necesita JavaScript de cliente para renderizar. | `plan.md` (Constitution Check), `research.md` §2 |
| Revalidación de datos cada 60 segundos (`HOME_REVALIDATE_SECONDS = 60`) con la etiqueta de caché `HOME_LISTINGS_TAG`. | Listados "vigentes" que cambian con frecuencia moderada; la misma entrada de caché se comparte con `fetchHomeCta`. | `research.md` §2, `features/home/client.ts` |
| `/home/1/` y `/menu-filter/` se piden en paralelo (`Promise.all`). | Reduce la latencia de la primera pintura. | `features/home/client.ts` |
| El endpoint `/menu-filter/` devuelve las cuatro listas completas; el cambio de tab no hace refetch. | El contrato real confirmado en QA devuelve todas las listas en una sola respuesta. | `research.md` §7, `contracts/home-api.md` |
| Las etiquetas de los tabs son fijas en el cliente; solo las listas son dinámicas. | La respuesta real no trae `label` ni `order` por tab. | `contracts/home-api.md`, `features/home/components/category-tabs.tsx` |
| Cada sección se modela con `SectionState<T>` (loading, empty, error, success). | Principio IV de la constitución; evita banderas booleanas sueltas. | `core/section-state.ts` |
| Revalidación al volver a la pestaña con `router.refresh()` y no con `location.reload()`. | Reemplaza el comportamiento de Angular sin recargar el documento. El umbral por defecto es 60 segundos. | `research.md` §3, `shared/hooks/use-revalidate-on-visible.ts` |
| La activación se hace con una Server Action (`activateAccount`) que nunca lanza excepciones. | Cualquier fallo HTTP se traduce en un resultado de error con mensaje para el usuario. | `features/home/actions.ts` |
| Las descripciones de empresas se sanean en servidor y se muestran como texto, dividiendo por `/`. | El HTML del backend no debe renderizarse crudo; el texto se separa en líneas con icono. | `features/home/client.ts` (`sanitizeRichText`), `features/home/lib/description-lines.ts` |
| Las tarjetas de subasta del home usan `FilterCard`, separado de `AuctionCard`. | Paridad visual con el sitio anterior. | `research.md` §8 |
| Las imágenes del banner y de las marcas usan `unoptimized` en `next/image`. | Pedido explícito durante la paridad visual. | `research.md` §8 |

## Arquitectura del módulo

Archivos reales de `features/home` y de la ruta:

- `app/(public)/page.tsx`: ruta `/`, Server Component. Llama a `fetchHomeData` y compone las secciones. Exporta `metadata` con título, descripción y `canonical`.
- `features/home/index.ts`: punto de entrada público del módulo.
- `features/home/client.ts`: `fetchHomeData` (llama a `/home/1/` y `/menu-filter/`), `fetchHomeCta` (register y marcas para otras páginas) y los mapeos de respuesta a tipos de la aplicación.
- `features/home/actions.ts`: Server Action `activateAccount(token)` que llama a `httpClient.post("/activate", ...)`.
- `features/home/types.ts`: tipos `Banner`, `AuctionSectionContent`, `RegisterCtaContent`, `BrandLogo`, `MenuCompany`, `MenuFiltersResponse`, `AccountActivation` y `HomeData`.
- `features/home/constants.ts`: constantes del módulo.
- `features/home/components/hero-banner.tsx`: carrusel de banners (Swiper).
- `features/home/components/category-tabs.tsx`: Client Component con los cuatro tabs y la grilla de empresas.
- `features/home/components/filter-card.tsx`: tarjeta de subasta usada en los tabs y en los listados.
- `features/home/components/auctions-section.tsx`: listado reutilizable para destacadas, múltiples y sobre cerrado.
- `features/home/components/register-cta.tsx`: CTA de registro.
- `features/home/components/brands-section.tsx`: strip de logos de empresas.
- `features/home/components/account-activation-handler.tsx`: Client Component que lee `?activated=` y muestra el resultado.
- `features/home/components/home-visibility-revalidation.tsx`: wrapper cliente que activa `useRevalidateOnVisible`.
- `features/home/components/section-skeleton.tsx`: skeleton de carga por sección.
- `features/home/lib/description-lines.ts`: divide la descripción de la empresa en líneas.
- `shared/hooks/use-revalidate-on-visible.ts`: hook compartido de revalidación por visibilidad.
- `core/http-client.ts`: cliente HTTP tipado usado por `client.ts` y `actions.ts`.
- `core/section-state.ts`: tipo `SectionState<T>`.
- `features/layout`: menú y footer, consumidos por el layout compartido (fuera de este módulo).

```mermaid
flowchart LR
  subgraph Ruta["app/(public)/page.tsx"]
    P["Home (Server Component)"]
  end
  subgraph Home["features/home"]
    C["client.ts fetchHomeData"]
    A["actions.ts activateAccount"]
    T["components/category-tabs.tsx"]
    S["components/auctions-section.tsx"]
    H["components/hero-banner.tsx"]
    R["components/register-cta.tsx"]
    B["components/brands-section.tsx"]
    AC["components/account-activation-handler.tsx"]
    V["components/home-visibility-revalidation.tsx"]
  end
  Shared["shared/hooks/use-revalidate-on-visible.ts"]
  Http["core/http-client.ts"]
  Api["API REST externa"]
  Layout["Layout compartido (features/layout)"]

  P --> C
  P --> H
  P --> T
  P --> S
  P --> R
  P --> B
  P --> AC
  P --> V
  V --> Shared
  C --> Http
  A --> Http
  AC --> A
  Http --> Api
  Layout -. "envuelve la home" .-> P
```

## Flujos principales

### Carga inicial de la home

```mermaid
sequenceDiagram
  participant V as Visitante
  participant P as Home Server Component
  participant F as fetchHomeData
  participant H as httpClient
  participant API as API externa
  V->>P: GET /
  P->>F: fetchHomeData()
  par Datos de la home
    F->>H: get /home/1/ con revalidate 60
    H->>API: GET /home/1/
    API-->>H: banners, auctions, multiple, sealed, register, companies
  and Categorías
    F->>H: get /menu-filter/ con revalidate 60
    H->>API: GET /menu-filter/
    API-->>H: companies, seminuevos, siniestrados, today
  end
  H-->>F: resultados tipados
  F-->>P: HomeData con un SectionState por sección
  P-->>V: HTML con secciones en éxito, vacío o error
```

Si `/home/1/` falla, las secciones `banners`, `featured`, `multiple`, `sealed`, `register` y `companies` pasan a `status: "error"`, pero `categories` se resuelve por separado. Si `/menu-filter/` falla, solo los tabs quedan en error.

### Cambio de categoría

```mermaid
sequenceDiagram
  participant V as Visitante
  participant T as CategoryTabs cliente
  participant S as Estado local del componente
  V->>T: Clic en el tab Seminuevos
  T->>S: setActiveTab("seminuevos")
  S-->>T: Renderiza la lista ya cargada en memoria
  T-->>V: Muestra las tarjetas sin recargar el documento
```

No hay petición de red al cambiar de tab. Los conteos por tab se calculan a partir de las mismas listas que muestra el componente.

### Activación de cuenta

```mermaid
sequenceDiagram
  participant U as Usuario desde el email
  participant AC as AccountActivationHandler
  participant SA as activateAccount Server Action
  participant H as httpClient
  participant API as API externa
  participant R as Router
  U->>AC: Entra a /?activated=token
  AC->>AC: searchParams.get("activated")
  AC->>SA: activateAccount(token)
  SA->>H: post /activate con token
  H->>API: POST /activate
  API-->>H: status success o error y message
  H-->>SA: resultado
  SA-->>AC: AccountActivation
  AC->>U: toast.success o toast.error con el mensaje
  AC->>R: router.replace("/")
  R-->>U: URL sin el parámetro
```

Si el token no existe o está vacío, `activateAccount` devuelve error sin llamar a la API. Si la llamada HTTP falla, se muestra un mensaje genérico de reintento. El componente guarda el último token procesado en un `ref`, así que el mismo token no se procesa dos veces en la misma sesión de montaje.

### Revalidación al volver a la pestaña

```mermaid
sequenceDiagram
  participant V as Visitante
  participant D as document
  participant Hk as useRevalidateOnVisible
  participant R as router
  V->>D: Cambia a otra pestaña
  D->>Hk: visibilitychange hidden, guarda hora
  V->>D: Vuelve a la pestaña
  D->>Hk: visibilitychange visible
  Hk->>Hk: tiempo oculto mayor o igual a 60 segundos
  Hk->>R: router.refresh()
  R-->>V: Árbol Server Component renovado sin recargar el documento
```

## Modelo de datos y contratos

Endpoints consumidos. El contrato fue confirmado con `curl` contra QA, según `contracts/home-api.md`:

| Método y ruta | Uso | Respuesta relevante |
| --- | --- | --- |
| `GET {NEXT_PUBLIC_API_URL}/home/1/` | Banners, tres secciones de subastas, CTA de registro, logos de marcas. | `banners[]`, `auctions`, `multiple`, `sealed`, `register`, `companies.logos[]`. |
| `GET {NEXT_PUBLIC_API_URL}/menu-filter/` | Cuatro listas de los tabs. | `companies[]`, `seminuevos[]`, `siniestrados[]`, `today[]`. |
| `POST {NEXT_PUBLIC_API_URL}/activate` | Confirma la activación con el campo `token`. | `{ status: "success" o "error", message }`. |

Notas del contrato:

- El botón "ver más" existe a nivel de sección (`auction_button_url`, `sealed_button_url`, `multiple_button_url` y sus variantes `_bottom_`), no por tarjeta. La ruta de detalle se arma en el cliente combinando el tipo de sección con el `uid` de la subasta.
- La ruta `/activate` figura en el contrato como **no verificada contra QA**. El código la usa tal cual. Ver la sección de dudas.
- Los campos HTML (`banners[].description`, `comments[].message`) no se renderizan crudos. Los datos de empresas sí se sanean con `sanitizeRichText` en servidor.

```mermaid
classDiagram
  class SectionState {
    <<type>>
    loading
    empty
    error
    success
  }
  class HomeData {
    banners SectionState
    featured SectionState
    multiple SectionState
    sealed SectionState
    register SectionState
    companies SectionState
    categories SectionState
  }
  class AuctionSectionContent {
    title string
    subtitle string
    buttonText string
    buttonUrl string
    items AuctionItem[]
  }
  class MenuFiltersResponse {
    companies MenuCompany[]
    seminuevos AuctionItem[]
    siniestrados AuctionItem[]
    today AuctionItem[]
  }
  class AccountActivation {
    token string
    status string
    message string
  }
  HomeData --> SectionState
  HomeData --> AuctionSectionContent
  HomeData --> MenuFiltersResponse
  HomeData --> AccountActivation
```

## Estados

La home no tiene un único estado global. Cada sección tiene su propio `SectionState`. Este diagrama describe el ciclo de una sección de subastas y el de la activación de cuenta:

```mermaid
stateDiagram-v2
  [*] --> Cargando
  Cargando --> Vacio: lista sin elementos
  Cargando --> Exito: datos válidos
  Cargando --> Error: respuesta no válida o HTTP fallido
  Error --> Cargando: revalidación o recarga
  Exito --> Cargando: router.refresh tras inactividad
  Vacio --> [*]
  Exito --> [*]
```

```mermaid
stateDiagram-v2
  [*] --> SinToken
  SinToken --> Procesando: ?activated presente
  Procesando --> Exitosa: status success
  Procesando --> Fallida: status error
  Exitosa --> Limpia: router.replace("/")
  Fallida --> Limpia: router.replace("/")
  Limpia --> [*]
```

## Pruebas

Archivos de prueba existentes en `features/home/__tests__/`:

- `auctions-section.test.tsx`: estados de carga, vacío y datos de las secciones de subastas.
- `hero-banner.test.tsx`: banners con y sin datos.
- `category-tabs.test.tsx`: tabs, conteos y grilla de empresas.
- `card-navigation.test.tsx`: rutas de navegación desde las tarjetas.
- `description-lines.test.ts`: división de la descripción de empresas por `/`.
- `filter-card.test.tsx`: tarjeta de subasta.
- `brands-section.test.tsx`: strip de marcas.
- `register-cta.test.tsx`: CTA de registro.
- `home-visibility-revalidation.test.tsx`: revalidación por visibilidad.

También existe `shared/hooks/__tests__/use-revalidate-on-visible.test.tsx`.

No se encontraron, en el repositorio actual, pruebas para `account-activation-handler.tsx` ni para `features/home/actions.ts`. Tampoco hay una prueba E2E de la activación en `e2e/`, aunque el plan la exigía. Ver la sección de dudas.

## Historial de cambios

- **2026-09-22:** especificación, plan, investigación, modelo de datos y contrato inicial de la home.
- **2026-09-23:** corrección del contrato con respuestas reales de QA. Se elimina el refetch por tab y los tabs usan las listas ya cargadas. Se activan `warranty_price`, `operation_state`, `visits`, `total_offers`, `participants` y `company.logo`. Se añade `FilterCard` para la paridad visual.
- **2026-11-12:** la pestaña Empresas pasa de carrusel a grilla CSS de 2, 4 y 5 columnas.
- **2026-11-27 (owner):** rediseño de las tarjetas de empresas (banda superior con degradado animado, chip de tipo de subasta en el pie, logo y nombre en una fila, descripción dividida por `/`). Las tarjetas de subasta comparten la misma barra animada desde `shared/lib/accent-bar.ts`.

## Artefactos SpecKit

- [spec.md](/artefactos/001-pagina-inicio/spec)
- [plan.md](/artefactos/001-pagina-inicio/plan)
- [research.md](/artefactos/001-pagina-inicio/research)
- [data-model.md](/artefactos/001-pagina-inicio/data-model)
- [contracts/home-api.md](/artefactos/001-pagina-inicio/contracts/home-api)
- [quickstart.md](/artefactos/001-pagina-inicio/quickstart)
- [tasks.md](/artefactos/001-pagina-inicio/tasks)
- [checklists/requirements.md](/artefactos/001-pagina-inicio/checklists/requirements)

## Dudas abiertas

- El contrato marca `POST /activate` como no verificado contra QA. Confirmar la ruta antes de dar la activación por validada.
- La especificación y el plan piden pruebas de `account-activation-handler` y de `actions.ts`, y una E2E de Playwright. No aparecen en `features/home/__tests__/` ni en `e2e/`.
- La especificación menciona `location.reload()` y refetch; el código usa `router.refresh()`. Se documenta el comportamiento real.
