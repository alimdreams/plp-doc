---
sidebar_position: 2
title: Flujo de trabajo
description: Orden de los pasos de SpecKit en el proyecto, desde la constitución hasta la convergencia, con los skills, scripts y plantillas que intervienen.
---

# Flujo de trabajo

Cada módulo recorre la misma secuencia. Los pasos son **skills** de Claude Code (`.claude/skills/speckit-*`), que llaman a los scripts de `.specify/scripts/bash/` y usan las plantillas de `.specify/templates/`.

```mermaid
flowchart TD
  C["constitution: principios y reglas"] --> S["specify: spec.md"]
  S --> Q["clarify: preguntas a la especificación"]
  Q --> P["plan: plan.md, research, data-model, contracts"]
  P --> T["tasks: tasks.md ordenado por dependencias"]
  T --> A["analyze: revisión cruzada, sin cambios"]
  A --> I["implement: ejecutar tareas"]
  I --> V["converge: añadir tareas pendientes"]
  V --> I
  V --> F["módulo terminado"]
```

## Pasos

| Paso | Skill | Resultado | Notas |
|---|---|---|---|
| 1. Constitución | `speckit-constitution` | `.specify/memory/constitution.md` | Se hace una vez y se enmienda con control de versiones. |
| 2. Especificar | `speckit-specify` | `specs/NNN-nombre/spec.md` | Parte de una descripción en lenguaje natural. El script `create-new-feature.sh` crea la carpeta con el siguiente número y escribe `.specify/feature.json`. |
| 3. Aclarar | `speckit-clarify` | `spec.md` actualizado | Hace como máximo cinco preguntas dirigidas a las partes ambiguas y guarda las respuestas en la especificación. |
| 4. Planificar | `speckit-plan` | `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md` | Los scripts de `.specify/scripts/bash/` (por ejemplo `setup-plan.sh`) preparan las rutas de trabajo. El plan verifica la constitución antes de terminar. |
| 5. Tareas | `speckit-tasks` | `tasks.md` | Divide el trabajo en tareas numeradas con dependencias y paralelismo. |
| 6. Analizar | `speckit-analyze` | Informe, sin cambios | Compara `spec.md`, `plan.md` y `tasks.md` para detectar contradicciones y huecos. No modifica archivos. |
| 7. Implementar | `speckit-implement` | Código y tareas marcadas | Ejecuta las tareas en orden y marca cada una al terminar. Las pruebas se escriben antes o junto con el código (TDD). |
| 8. Converger | `speckit-converge` | Nuevas tareas en `tasks.md` | Compara el código con la especificación, el plan y las tareas, y añade lo que falta para que `implement` pueda terminarlo. |

Otros dos skills apoyan el proceso: `speckit-checklist`, que genera una lista de comprobación de calidad para el módulo, y `speckit-taskstoissues`, que convierte las tareas en incidencias de GitHub.

## Cuándo se considera terminado

Un módulo está terminado cuando:

- todas las tareas de `tasks.md` están marcadas;
- las pruebas unitarias y de componente pasan, con al menos 80% de cobertura de statements y branches;
- los flujos principales tienen pruebas E2E con Playwright, si el módulo tiene un flujo completo;
- el código cumple los principios de la constitución, incluido el de cero advertencias de ESLint;
- se han añadido las variables de entorno nuevas a la tabla de la constitución, si las hubo;
- los cambios de comportamiento tienen una nota fechada en el `spec.md`.

## Dónde mirar cada paso

| Qué | Archivo |
|---|---|
| Plantilla de especificación | `.specify/templates/spec-template.md` |
| Plantilla de plan | `.specify/templates/plan-template.md` |
| Plantilla de tareas | `.specify/templates/tasks-template.md` |
| Módulo activo | `.specify/feature.json` |
| Resolución de plantillas | `.specify/scripts/bash/resolve-template.sh` |

## Notas sobre la carpeta de módulos

- Los números de módulo no se reutilizan: el script calcula el siguiente a partir del más alto que ya existe en `specs/`.
- Un módulo nuevo empieza siempre por la especificación. Si ya existe código sin especificación, se documenta primero con `speckit-specify` y luego se verifica con `speckit-analyze`.
