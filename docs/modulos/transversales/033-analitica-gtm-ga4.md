---
id: 033-analitica-gtm-ga4
title: 033 · Analítica con Google Tag Manager, GA4 y Meta Pixel
sidebar_label: 033 · Analítica (GTM, GA4)
description: Carga del contenedor de Google Tag Manager solo en producción, envío de pageview en cada navegación interna y evento user-registration en la página de gracias del registro.
---

# 033 · Analítica con Google Tag Manager, GA4 y Meta Pixel

> **Estado:** Implementado (pendiente de configuración del propietario en el contenedor y de la verificación final T021 a T024) · **Rutas:** todas las páginas (el contenedor se carga en el layout raíz), `/registrarse/gracias/{type}` (evento de registro) · **Carpeta de código:** `core/analytics/` y `app/layout.tsx`

## Resumen

El sitio original en Angular medía visitas con tres herramientas de terceros: Google Analytics, el Meta Pixel y un contenedor de Google Tag Manager. El contenedor estaba configurado pero nunca se cargaba. Además, Google Analytics enviaba a una propiedad Universal Analytics que ya no existe. Sin este módulo, el sitio nuevo perdería la atribución de marketing y la conversión de registro desde el primer día.

La decisión acordada con el propietario (2026-11-11) cambia la forma de entrega. El sitio **no** incluye código de GA4 ni del Meta Pixel. Solo carga el contenedor `GTM-NRCGKLM` (el identificador viene de `NEXT_PUBLIC_GTM_ID`), le envía cada navegación interna y le anuncia la conversión de registro. La etiqueta de GA4 y el píxel de Meta se configuran dentro del contenedor, y el propietario los mantiene allí.

Solo se carga en producción. Las compilaciones de QA, de vista previa y locales no cargan GTM ni escriben en la capa de datos.

## Historias de usuario y requisitos clave

- **US1 (P1) — Google Analytics ve cada visita:** cada página se cuenta una vez. La primera página de un documento la cuenta el propio contenedor al cargar. Cada navegación interna posterior genera un `pageview` con la ruta y la query string, después de que el título de la nueva página esté en su sitio.
- **US2 (P1) — Conversión de registro:** al llegar a `/registrarse/gracias/{type}` se envía un único `{event: 'custom', eventName: 'user-registration'}`, sin parámetros. El propietario lo asigna al Meta Pixel dentro del contenedor.
- **US3 (P1) — Verificación de dominio de Facebook:** el `<meta name="facebook-domain-verification">` está en el `<head>` de todas las páginas, generado por el propio sitio y no por GTM.
- **US4 (P1) — Contenedor disponible:** el contenedor se carga una sola vez por documento, de forma diferida (ver Flujos).

Requisitos clave (condensados de `spec.md`):

| Requisito | Resumen |
| --- | --- |
| FR-001, FR-004 | GA4 no se carga desde el sitio. No se usan identificadores `UA-`. |
| FR-002, FR-003 | `pageview` por cada navegación interna completada, con la ruta final y la query string, tras la actualización del título (DV4). |
| FR-005, FR-006, FR-009 | El píxel de Meta no está en el sitio. No se envía `PageView` propio, y `fbq` no se llama. |
| FR-007, FR-008 | `user-registration` una vez por llegada a la página de gracias. Salir de la página no envía más eventos. |
| FR-010 | Meta tag de verificación de dominio en el `<head>` raíz. |
| FR-011, FR-012, FR-012a | Snippet oficial de GTM inerte, con activación diferida. La capa de datos existe desde el inicio. |
| FR-013, FR-014 | Solo se lee `NEXT_PUBLIC_GTM_ID`, y solo en producción. |
| FR-015 a FR-017 | Un bloqueo de GTM no rompe nada. No se envían datos personales. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| El píxel de Meta y GA4 viven en el contenedor de GTM, no en el código del sitio. | El propietario ya configuró el contenedor. Evita duplicar etiquetas. | spec, clarificación 2026-11-11 (AQ1, AQ2, AQ3) |
| Carga diferida: snippet inerte, activación en la primera interacción real, a los 3,5 s o si la pestaña empieza oculta. | Patrón de referencia del propietario (`new-web-aviva`). Reduce el impacto en el primer render. | research R1 y R3 |
| Se porta el cargador `GTMLoader` con la corrección del iOS (toque a clic) y el registro de `pageshow` y `pagehide`. | Solo se toma el mecanismo de carga de la referencia. Sus demás partes (HubSpot, `services/analytics`, UTM en `localStorage`) no se portan. | spec, clarificación 2026-11-11 |
| Los `pageview` se anuncian en `GtmPageView` (cliente) tras esperar el título, con un máximo de 1 s. | El GA4 del contenedor debe informar el título de la página que cuenta. | research R5 (`core/analytics/gtm-page-view.tsx`) |
| La página de llegada no envía `pageview` propio. | El contenedor la cuenta al cargar. Evita contar dos veces. | FR-002 |
| `user-registration` se empuja desde un componente que se monta en la página de gracias, con una guarda de `ref`. | Se dispara una vez por llegada, nunca en navegaciones posteriores (DV3). | research R6 (`core/analytics/data-layer-event.tsx`) |
| El identificador debe cumplir `^GTM-[A-Z0-9]+$` y se comprueba antes de interpolarlo en JavaScript. | Evita inyección en el script inline. | `core/analytics/config.ts`, `core/analytics/gtm-loader.ts` |
| Solo producción: `NODE_ENV === "production"` y un id válido. | `NODE_ENV` excluye `next dev`. QA y vista previa se controlan porque `NEXT_PUBLIC_GTM_ID` queda vacío fuera de producción. | spec, Assumptions |

## Arquitectura del módulo

| Archivo | Función |
| --- | --- |
| `core/analytics/config.ts` | `GTM_ID_PATTERN` y `getGtmId()`. Devuelve `null` fuera de producción o si el id no es válido. |
| `core/analytics/gtm-loader.ts` | `buildGtmSnippet(gtmId)` (snippet oficial, inerte) y `buildGtmLoaderScript(gtmId)` (clase `GTMLoader`). |
| `core/analytics/gtm-script.tsx` | `GtmScript`: Server Component que emite dos `<Script strategy="beforeInteractive">`, el snippet y el cargador. |
| `core/analytics/gtm-noscript.tsx` | `GtmNoScript`: iframe de `ns.html` dentro de `<noscript>`. Se renderiza al inicio de `<body>`. |
| `core/analytics/gtm-page-view.tsx` | `GtmPageView`: cliente. Anuncia cada navegación interna tras esperar el título. |
| `core/analytics/data-layer.ts` | `pushPageView(page)` y `pushCustomEvent(eventName, params)`. No hace nada si la capa de datos no existe. |
| `core/analytics/data-layer-event.tsx` | `DataLayerEvent`: cliente. Empuja un evento personalizado al montarse, una sola vez por llegada. |
| `app/layout.tsx` | Monta `GtmNoScript`, `GtmScript` y `GtmPageView` solo si `getGtmId()` devuelve un id. Incluye el meta `facebook-domain-verification`. |
| `app/(standalone)/registrarse/gracias/[type]/page.tsx` | Monta `<DataLayerEvent key={type} eventName="user-registration" />`. |

```mermaid
flowchart LR
  E["NEXT_PUBLIC_GTM_ID y NODE_ENV"] --> C["core/analytics/config.ts getGtmId"]
  C -->|id valido en produccion| L["app/layout.tsx"]
  L --> S["GtmScript (snippet y cargador)"]
  L --> N["GtmNoScript (iframe)"]
  L --> P["GtmPageView (cliente)"]
  P --> D["core/analytics/data-layer.ts pushPageView"]
  T["app/(standalone)/registrarse/gracias/[type]/page.tsx"] --> E2["core/analytics/data-layer-event.tsx"]
  E2 --> D2["data-layer.ts pushCustomEvent"]
  D --> DL["window.dataLayer"]
  D2 --> DL
  S --> G["Contenedor GTM-NRCGKLM (en Google)"]
  DL --> G
```

## Modelo de datos y contratos

Los datos que salen del sitio son solo estos (`core/analytics/data-layer.ts`):

| Forma | Cuándo | Contenido |
| --- | --- | --- |
| `{event: "pageview", page: string}` | Cada navegación interna completada. | Ruta y query string, por ejemplo `/subastas-sobre-cerrado?type=company&id=3`. Sin datos personales. |
| `{event: "custom", eventName: "user-registration"}` | Cada llegada a `/registrarse/gracias/{type}`. | Sin parámetros. |

Se usa `DataLayerParamValue = string | number | boolean` para los parámetros personalizados. Ninguno de los eventos del sitio lleva datos personales (FR-017).

No hay endpoints propios. El módulo no llama al backend ni a ningún servicio del sitio. Todo el tráfico de analítica sale desde el navegador del visitante.

Variables de entorno: solo `NEXT_PUBLIC_GTM_ID`, que ya figura en la tabla de la constitución. El módulo no añade variables. `NEXT_PUBLIC_GA4_MEASUREMENT_ID` sigue en `env.example`, pero este módulo no la lee.

## Flujos principales

### Carga del contenedor en la primera página

El snippet oficial de GTM y el cargador van en `<head>` con `beforeInteractive`, en ese orden. El snippet no se ejecuta por sí mismo: el cargador lo activa cuando se cumple una de las condiciones.

```mermaid
sequenceDiagram
  participant V as Visitante
  participant L as Layout raiz
  participant C as Cargador GTMLoader
  participant G as Contenedor GTM
  L->>V: HTML con snippet inerte y cargador
  L->>V: noscript iframe al inicio de body
  C->>C: arma temporizador de 3,5 s y escucha interacciones
  alt primera interaccion real
    V->>C: keydown mousedown touchend wheel click input
    C->>G: inserta gtm.js una sola vez
  else sin interaccion
    C->>C: temporizador de 3,5 s
    C->>G: inserta gtm.js una sola vez
  else pestaña oculta al iniciar
    C->>G: inserta gtm.js de inmediato
  end
  G-->>V: el contenedor cuenta la pagina de llegada
```

No cuentan como interacción el primer `mousemove`, ni `keyup`, `mouseover` o `mouseout`. Al activarse, se quitan los escuchadores y el temporizador.

### Navegación interna

```mermaid
sequenceDiagram
  participant V as Visitante
  participant R as Router de Next
  participant P as GtmPageView
  participant H as Titulo del documento
  participant DL as dataLayer
  V->>R: clic en un enlace interno
  R->>P: usePathname y useSearchParams cambian
  alt titulo ya distinto
    P->>DL: pushPageView ruta con query
  else titulo todavia igual
    P->>H: observa cambios en head hasta 1 s
    H-->>P: el titulo cambia o vence el plazo
    P->>DL: pushPageView ruta con query
  end
  Note over P,DL: si la navegacion vuelve atras o cambia, se empuja de nuevo
```

Dos casos especiales:

- Las redirecciones no generan `pageview` intermedios: el efecto solo observa la ruta final que se muestra (por ejemplo `/quiero-vender` a `/quiero-vender/paso/1`).
- Si el visitante sale de la página antes de que se resuelva el título, `flushPending` empuja el `pageview` pendiente al desmontar. Así no se pierde ninguna navegación.

### Registro: página de gracias

```mermaid
sequenceDiagram
  participant V as Visitante
  participant GP as Pagina gracias
  participant DE as DataLayerEvent
  participant DL as dataLayer
  V->>GP: llega a /registrarse/gracias/type
  GP->>DE: monta con eventName user-registration
  DE->>DL: pushCustomEvent sin parametros
  Note over DE,DL: la guarda de ref impide un segundo envio en StrictMode o re-render
  V->>GP: navega a otra pagina
  Note over DL: no se envian mas user-registration
```

## Pruebas

| Ubicación | Qué cubre |
| --- | --- |
| `core/analytics/__tests__/config.test.ts` | Validación del identificador y la regla de producción. |
| `core/analytics/__tests__/gtm-loader.test.ts` | Forma del snippet y del cargador, y rechazo de identificadores inválidos. |
| `core/analytics/__tests__/gtm-components.test.tsx` | `GtmScript`, `GtmNoScript` y la presencia de los scripts. |
| `core/analytics/__tests__/gtm-page-view.test.tsx` | Un `pageview` por navegación, espera del título y vaciado al desmontar. |
| `core/analytics/__tests__/data-layer.test.ts` y `data-layer-event.test.tsx` | Forma de los eventos y envío una sola vez por llegada. |
| `app/__tests__/root-layout.test.tsx` | Con producción y un id válido, se montan `GtmNoScript`, `GtmScript` y `GtmPageView`. Con id vacío, id inválido o desarrollo, no se montan. |
| `e2e/analytics.spec.ts` | Prueba opcional (`E2E_ANALYTICS=1`) contra una compilación con `NEXT_PUBLIC_GTM_ID=GTM-TEST000`, para interceptar las peticiones al contenedor. |

## Estados

No hay estados de interfaz. El ciclo del cargador tiene tres estados: **inerte** (snippet presente, sin activar), **activado** (`gtm.js` insertado) y **completado** (escuchadores y temporizador retirados). No se repite la carga en navegaciones internas.

## Historial de cambios

- **2026-11-11:** especificación creada y aclarada. Decisiones del propietario: el contenedor es el único canal de GA4 y del Meta Pixel; carga diferida según el patrón de referencia; `user-registration` como evento de capa de datos; verificación de dominio en el sitio; analítica solo en producción (DV1 a DV6).
- **Pendiente (T021 a T024):** cobertura y lint, verificación con el modo de depuración del contenedor, y configuración del propio contenedor y de `NEXT_PUBLIC_GTM_ID` en producción (tareas del propietario).

## Artefactos SpecKit

- [spec.md](/artefactos/033-analitica-gtm-ga4/spec)
- [plan.md](/artefactos/033-analitica-gtm-ga4/plan)
- [research.md](/artefactos/033-analitica-gtm-ga4/research)
- [data-model.md](/artefactos/033-analitica-gtm-ga4/data-model)
- [quickstart.md](/artefactos/033-analitica-gtm-ga4/quickstart)
- [tasks.md](/artefactos/033-analitica-gtm-ga4/tasks)
- [contracts/data-layer.md](/artefactos/033-analitica-gtm-ga4/contracts/data-layer)
- [contracts/gtm-loading.md](/artefactos/033-analitica-gtm-ga4/contracts/gtm-loading)
- Mapa de origen del comportamiento de Angular: `specs/_source-maps/analytics.md` (citado como «map §n» en la especificación; no se publica como artefacto de este módulo).
