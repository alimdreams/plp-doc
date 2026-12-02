---
id: 031-paridad-visual-ux
title: 031 · Paridad visual y de UX con la app Angular
sidebar_label: 031 · Paridad visual y UX
description: Revisión de paridad visual y de comportamiento entre la app Angular de QA y la app Next.js, con un arnés de captura y comparación píxel a píxel y un registro por ruta y componente.
---

# 031 · Paridad visual y de UX con la app Angular

> **Estado:** En curso. El arnés y la calibración (slice S0) tienen resultados registrados. Las correcciones de los slices S1 a S7 siguen pendientes, y ningún hallazgo figura todavía como corregido. · **Rutas:** todas las rutas públicas, standalone y de administración ya portadas, más la sala de subasta múltiple y la sala en vivo · **Carpeta de código:** `e2e/parity/` y `playwright.parity.config.ts` (las correcciones se harán en `features/*`, `shared/` y `components/ui`)

## Resumen

Las especificaciones 001 a 030 portaron cada módulo de Angular a Next.js por separado. Cada una verificó el comportamiento de su propio módulo, pero nadie revisó el aspecto y la sensación del conjunto. Modales, botones, formularios y maquetaciones se reconstruyeron módulo a módulo y pueden haberse separado del original, y entre sí.

Este módulo es una revisión y corrección de todo lo ya portado. No añade páginas ni comportamiento de negocio. El objetivo es que la app Next.js se vea y se comporte como la app Angular que el visitante ya conoce. La referencia es el código fuente de Angular (plantillas, estilos y configuración de diálogos) y, para las capturas, el entorno de QA de Angular, que es una copia de producción. La app Next.js se compara contra la misma API de QA para que ambas muestren los mismos datos.

Las desviaciones aprobadas por el propietario se conservan: mejoras de accesibilidad, correcciones aprobadas en especificaciones anteriores y los diseños de página completa ya acordados. Si Angular tiene un defecto visual en algún ancho, se copia su diseño sin el defecto y se registra como desviación aprobada.

## Historias de usuario y requisitos clave

- **US1 (P1) — Diálogos iguales a Angular:** título, texto, botones, ancho, fondo y reglas de cierre (Escape, clic fuera, botón de cerrar y cierre tras una acción) coinciden con Angular.
- **US2 (P1) — Componentes compartidos iguales:** cabecera, pie, menús, botones, campos, tarjetas, tablas, pestañas, paginación, notificaciones, tooltips y cargadores coinciden en sus estados.
- **US3 (P2) — Páginas iguales en cada ancho:** orden de secciones, número de columnas, tamaños de imagen y espaciado en 1440, 1024, 768 y 375 px. A 375 px no hay desplazamiento horizontal.
- **US4 (P2) — Registro de paridad:** por ruta y por componente se ve qué se comparó, qué difería, qué se corrigió y qué se mantuvo a propósito, con su referencia en Angular.

Requisitos clave (condensados de `spec.md`):

| Requisito | Resumen |
| --- | --- |
| FR-001, FR-002 | Revisar todas las rutas del inventario y cada diálogo y componente compartido que usan, en 1440, 1024, 768 y 375 px. |
| FR-003 a FR-006 | Diálogos, componentes compartidos y páginas coinciden con Angular. El texto es el mismo, salvo correcciones aprobadas antes. |
| FR-007, FR-008 | Cada diferencia se clasifica como `visual`, `behavior`, `copy` o `responsive`, con la ubicación en Angular como evidencia, y termina corregida o como desviación aprobada. |
| FR-010, FR-011 | La revisión no cambia el comportamiento de negocio y no envía ofertas, pagos, comentarios ni mensajes reales en ninguna app. |
| FR-012, FR-013 | El registro incluye capturas antes y después. Cada corrección tiene una comprobación automática que impide la regresión. |
| FR-014, FR-015 | Cada par de capturas se compara píxel a píxel. Coincide si como máximo el 1 % de los píxeles difiere. Las zonas que cambian solas (cuentas atrás, fechas, carruseles, contenido de la API) se enmascaran y se listan. |
| FR-016 | Todo el trabajo va en una sola rama `031-paridad-visual-ux`, dividido en slices por área. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Referencia: entorno de QA de Angular (copia de producción) contra la app Next.js conectada a la misma API de QA. | Las dos apps deben mostrar los mismos datos para que la comparación sea justa. | spec, clarificación 2026-11-03 |
| Umbral de 1 % de píxeles distintos por par de capturas. | Equilibrio entre ruido de renderizado de fuentes y diferencias reales. Si el ruido supera el 1 %, se calibra; nunca se sube el umbral en silencio. | spec, FR-014; research R6 |
| Capturas contra `next build` + `next start`, no contra `next dev`. | Mismo modo de ejecución que producción. | research R2 |
| Captura de Angular y de Next en el mismo navegador, tamaño y escala de píxel, y de forma consecutiva. | Solo cuentan las diferencias reales. Los datos de QA cambian en segundos, así que se capturan juntos. | spec, Edge Cases; plan, riesgo K3 |
| Sesiones del propietario guardadas como `storageState` fuera del repositorio. El arnés nunca inicia ni cierra sesión. | Las contraseñas no se escriben en el código ni en el chat. | research R4; plan, Constitución V |
| Un sustituto de reCAPTCHA reemplaza solo el widget de terceros. La carga útil real se envía a QA. | Permite probar formularios sin depender de un servicio externo. | research R5 |
| Las escrituras solo son de los tipos que el propietario autoriza, marcadas con `PARIDAD-031 QA`. | Evita crear registros reales. El registro de cuenta en QA usa datos generados. | plan, riesgo K5; spec, Assumptions |
| El arnés solo se ejecuta con `E2E_PARITY`. Rechaza un host de producción en `PARITY_ANGULAR_URL`. | Es un suite opcional que no corre en la integración continua habitual. | `playwright.parity.config.ts`; `README.md` del registro, validación Q1 y Q2 |

## Arquitectura del módulo

Este módulo no tiene carpeta de funcionalidad. Tiene un arnés de pruebas y un registro en la especificación.

| Archivo | Función |
| --- | --- |
| `playwright.parity.config.ts` | Configuración del proyecto del arnés. |
| `e2e/parity/calibration.parity.spec.ts` y `e2e/parity/scenarios/calibration.ts` | Calibración con tres rutas (`/preguntas-frecuentes`, `/quienes-somos` y `/auth/login`). |
| `e2e/parity/support/capture.ts` | Captura de página completa y de componente. |
| `e2e/parity/support/compare.ts` | Comparación píxel a píxel y cálculo del porcentaje de diferencia. |
| `e2e/parity/support/calibration.ts` | Puerta de calibración (`threshold-ok`). |
| `e2e/parity/support/guards.ts` | Comprobaciones previas: host de referencia, presencia de sesiones y tipos de escritura permitidos. |
| `e2e/parity/support/run-policy.ts` y `run-area.ts` | Política de ejecución por área y por escenario. |
| `e2e/parity/support/scenario.ts`, `settings.ts`, `types.ts` y `record.ts` | Escenarios, configuración, tipos y escritura del registro. |
| `e2e/parity/support/recaptcha-stub.ts` | Sustituto del widget de reCAPTCHA. |
| `specs/031-paridad-visual-ux/parity/` | Registro para el propietario: `README.md` y un archivo por área (`calibration.md`, `dialogs.md`, `shared.md`, `public.md`, `standalone.md`, `admin.md`, `rooms.md`). |
| `specs/031-paridad-visual-ux/contracts/` | `capture-harness.md`, `dialog-behavior.md` y `parity-record.md`. |

```mermaid
flowchart LR
  A["Angular QA (URL de referencia)"] --> CA["capture.ts"]
  N["Next.js (next build y next start)"] --> CN["capture.ts"]
  CA --> M["Mascaras de contenido variable"]
  CN --> M
  M --> CMP["compare.ts: porcentaje de pixeles distintos"]
  CMP -->|menos de 1 por ciento| OK["Par coincide"]
  CMP -->|1 por ciento o mas| F["Corregir o registrar desviacion"]
  OK --> R["parity/*.md por area"]
  F --> R
  G["guards.ts y run-policy.ts"] -.-> CA
  G -.-> CN
```

## Modelo de datos y contratos

El modelo es el registro de paridad (`contracts/parity-record.md`). Cada elemento tiene un identificador: `D<nn>` para diálogos, `C-<slug>` para componentes compartidos y `R-<slug>` para rutas. Cada elemento lleva:

- ubicación en Angular y en Next (`file:line`);
- rutas, anchos y estados capturados;
- zonas enmascaradas y motivo;
- hallazgos, cada uno con clase, estado y comprobación que lo protege.

Estados permitidos de un hallazgo:

| Estado | Significado |
| --- | --- |
| `fixed` | La corrección está hecha y su comprobación falla antes de la corrección y pasa después. |
| `approved-deviation (<base>)` | Se mantiene a propósito. Las bases son `accessibility`, `earlier-spec`, `angular-breakage`, `standalone-layout` u `owner-decision`. |
| `raised-to-owner` | Requiere decisión del propietario. |
| `open` | Sin clasificar. No puede existir al cerrar un slice. |

Totales actuales (`parity/README.md`):

| Área | Elementos | Pares | Coinciden | Corregidos | Abiertos |
| --- | --- | --- | --- | --- | --- |
| Calibración | 3 rutas | 12 | 12 (puerta `threshold-ok`) | — | — |
| Diálogos | 1 | 0 | 0 | 0 | 0 |
| Componentes compartidos | 2 | 0 | 0 | 0 | 2 |
| Páginas públicas | 2 | 8 | 6 | 0 | 1 |
| Páginas standalone | 1 | 4 | 4 | 0 | 0 |
| Páginas de administración | 0 | 0 | 0 | 0 | 0 |
| Salas de subasta | 0 | 0 | 0 | 0 | 0 |

El registro no tiene correcciones todavía. Las cifras de páginas y de diálogos son el punto de partida de S1 a S6.

## Flujos principales

### Captura y comparación de un par

```mermaid
sequenceDiagram
  participant H as Arnes
  participant A as Angular QA
  participant N as Next local
  participant C as compare.ts
  participant R as Registro
  H->>H: comprueba guardas y sesiones
  H->>A: captura la ruta o el componente en ancho X
  H->>N: captura el mismo estado con los mismos datos
  H->>H: aplica mascaras a zonas de contenido variable
  H->>C: compara ambas capturas
  C-->>H: porcentaje de pixeles distintos
  alt por debajo de 1 por ciento
    H->>R: registra el par como coincide
  else por encima de 1 por ciento
    H->>R: registra hallazgo con clase y evidencia
  end
```

### Calibración antes de comparar

Antes de cualquier revisión, la calibración compara pares de capturas en tres rutas estables para medir el ruido de renderizado (fuentes y similares). Si ese ruido supera el 1 %, la puerta falla y hay que corregir el entorno (research R6). El registro indica 12 de 12 pares dentro del umbral (puerta `threshold-ok`).

### Flujo de trabajo por slices

| Slice | Contenido | Depende de |
| --- | --- | --- |
| S0 | Arnés, calibración e inventario. | — |
| S1 | Diálogos (B1 a B10 y D01 a D34). | S0 |
| S2 | Componentes compartidos: cabecera, pie, menús, botones, campos, tablas, pestañas, paginación, notificaciones, cargadores y fuentes. | S0 |
| S3 | Páginas públicas (22 entradas) en 4 anchos. | S2 |
| S4 | Páginas standalone. | S2 |
| S5 | Páginas de administración (7 rutas y checkout). | S2 |
| S6 | Salas de subasta (`/sala-subasta-multiple/{slug}`, `/en-vivo/{uid}`). | S1 y S2 |
| S7 | Cierre del registro y firma del propietario. | S1 a S6 |

## Estados

El estado del módulo es el del registro: cada elemento pasa de `open` a `fixed`, `approved-deviation` o `raised-to-owner`. No hay estados de interfaz nuevos.

## Pruebas

| Ubicación | Qué cubre |
| --- | --- |
| `e2e/parity/support/__tests__/` (9 archivos) | Pruebas unitarias del arnés: calibración, captura, comparación, guardas, sustituto de reCAPTCHA, registro, política de ejecución, escenarios y configuración. |
| `e2e/parity/calibration.parity.spec.ts` | Suite de calibración en Playwright, opcional (`E2E_PARITY`). |
| Pruebas de cada corrección (futuras) | Cada corrección añadirá una prueba que falle antes y pase después (FR-013). |

Resultados de validación del arnés (`parity/README.md`): Q1, sin `E2E_PARITY`, las 16 pruebas se omiten; Q2, con un host de producción en `PARITY_ANGULAR_URL`, la ejecución no arranca. Q3 y Q5 se verificaron con especificaciones temporales que luego se retiraron.

## Historial de cambios

- **2026-11-03:** especificación creada. Clarificaciones: alcance completo de la aplicación, una sola rama derivada de `030-subasta-en-vivo`, referencia en el entorno de QA de Angular y umbral de 1 %. Propietario: el registro puede enviarse en QA con datos generados marcados como `PARIDAD-031 QA`.
- **2026-11-25 (propietario):** todos los botones muestran el cursor de puntero en toda la aplicación. Regla global en la capa base de `app/globals.css` (`button`, `[role="button"]` e `input` de tipo `button`, `submit` o `reset`). Prueba en `app/__tests__/button-cursor.test.ts`. Esta regla está fuera del registro de paridad.

## Artefactos SpecKit

- [spec.md](/artefactos/031-paridad-visual-ux/spec)
- [plan.md](/artefactos/031-paridad-visual-ux/plan)
- [research.md](/artefactos/031-paridad-visual-ux/research)
- [data-model.md](/artefactos/031-paridad-visual-ux/data-model)
- [quickstart.md](/artefactos/031-paridad-visual-ux/quickstart)
- [tasks.md](/artefactos/031-paridad-visual-ux/tasks)
- [contracts/parity-record.md](/artefactos/031-paridad-visual-ux/contracts/parity-record)
- [contracts/capture-harness.md](/artefactos/031-paridad-visual-ux/contracts/capture-harness)
- [contracts/dialog-behavior.md](/artefactos/031-paridad-visual-ux/contracts/dialog-behavior)
- Registro para el propietario: `specs/031-paridad-visual-ux/parity/README.md` (con sus archivos por área).
