---
sidebar_position: 1
title: Qué es SpecKit
description: Desarrollo guiado por especificaciones con GitHub Spec Kit, qué es cada artefacto y un ejemplo real del módulo 030.
---

# Qué es SpecKit

**SpecKit** (GitHub Spec Kit) es un método de **desarrollo guiado por especificaciones** (*spec-driven development*). La idea central: antes de escribir código, el comportamiento se describe en documentos cortos y revisables, y el código se verifica contra esos documentos. Cuando cambia el comportamiento, primero cambia el documento.

En este proyecto, SpecKit se usa para construir y documentar el front end módulo por módulo. Cada módulo vive en una carpeta `specs/NNN-nombre/` y el código correspondiente en `features/`.

## Por qué se usa aquí

- Cada módulo migrado desde la aplicación Angular tiene una especificación con su comportamiento esperado, sus historias de usuario y sus criterios de éxito.
- Las decisiones quedan registradas con su motivo y su fuente, así que no hay que recordarlas de memoria.
- La constitución del proyecto fija las reglas que todo módulo debe cumplir, y la verificación de cada módulo comprueba ese cumplimiento.

## Artefactos de un módulo

Cada carpeta `specs/NNN-nombre/` contiene un conjunto de documentos. No todos los módulos tienen todos; los que existen se listan en cada página de módulo.

| Artefacto | Archivo | Para qué sirve |
|---|---|---|
| Especificación | `spec.md` | Qué debe hacer el módulo y para quién: historias de usuario priorizadas (P1, P2, P3), requisitos funcionales (FR-001…), entidades y criterios de éxito medibles. No habla de tecnología. |
| Plan | `plan.md` | Cómo se va a construir: contexto técnico, verificación contra la constitución, estructura de carpetas y decisiones de diseño. |
| Investigación | `research.md` | Decisiones tomadas durante el plan, con alternativas y motivos (R1, R2…). |
| Modelo de datos | `data-model.md` | Entidades, campos, estados y reglas de validación. |
| Contratos | `contracts/*.md` | Interfaces entre partes: endpoints de la API, Route Handlers, Server Actions, canales en tiempo real y las pantallas. |
| Guía rápida | `quickstart.md` | Cómo ejecutar y verificar el módulo a mano. |
| Tareas | `tasks.md` | Lista ordenada de tareas con dependencias, marcadas como hechas al implementarlas. |
| Checklist | `checklists/requirements.md` | Lista de comprobación de calidad de la especificación. |
| Capturas | `capture/` | Capturas de la aplicación Angular usadas como referencia visual (en algunos módulos). |

Además, `specs/_source-maps/` contiene mapas de origen: documentos que relacionan el comportamiento de la aplicación Angular con los módulos, por ejemplo `live-auction.md` o `multiple-auction-room.md`. La constitución los cita como evidencia.

## Ejemplo real: 030 Subasta en vivo

El módulo [030 · Subasta en vivo](/docs/modulos/subastas/030-subasta-en-vivo) tiene estos artefactos:

- `spec.md`: historias de usuario de la sala en vivo y requisitos como FR-001 (reglas de entrada), FR-018 y FR-019 (saldo, falla cerrada) y FR-028 (pantalla activa).
- `plan.md`: estructura de `features/live-auction/` y verificación contra los principios de la constitución.
- `contracts/realtime.md`: mensajes del canal en vivo.
- `contracts/route-handlers.md`: Route Handlers de `app/api/auctions/online/[uid]/`.
- `contracts/pages.md`: la ruta `/en-vivo/{uid}` y sus estados.
- `data-model.md`, `research.md`, `quickstart.md` y `tasks.md`.

Los originales se pueden leer en la sección [Artefactos SpecKit](/artefactos/030-subasta-en-vivo/spec) de este sitio, sin copias.

## Dónde vive cada cosa

| Qué | Dónde |
|---|---|
| Skills de SpecKit | `.claude/skills/speckit-*` (constitution, specify, clarify, plan, tasks, analyze, implement, converge, checklist, taskstoissues) |
| Scripts | `.specify/scripts/bash/` (`create-new-feature.sh`, `check-prerequisites.sh`, `setup-plan.sh`, `setup-tasks.sh`, `resolve-template.sh`, `common.sh`) |
| Plantillas | `.specify/templates/` (`spec-template.md`, `plan-template.md`, `tasks-template.md`, `checklist-template.md`, `constitution-template.md`) |
| Constitución | `.specify/memory/constitution.md` |
| Módulo activo | `.specify/feature.json` (campo `feature_directory`) |

Consulta el [flujo de trabajo](/docs/speckit/flujo-de-trabajo) para ver el orden de los pasos y la [constitución](/docs/speckit/constitucion) para las reglas que aplican a todos los módulos.
