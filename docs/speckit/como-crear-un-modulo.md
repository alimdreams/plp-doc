---
sidebar_position: 4
title: Cómo crear un módulo
description: Guía paso a paso para añadir un módulo nuevo con SpecKit, con la numeración NNN, la estructura de carpetas, las pruebas y la nota de cambio.
---

# Cómo crear un módulo

Esta guía es para quien hace su primer módulo. Sigue los pasos en orden. Si algo no encaja, consulta el [flujo de trabajo](/docs/speckit/flujo-de-trabajo) y la [constitución](/docs/speckit/constitucion).

## Antes de empezar

1. Lee la [introducción](/docs/intro) y la sección de [arquitectura](/docs/arquitectura/vision-general).
2. Confirma que el cambio pertenece a un módulo nuevo y no a uno existente. Si modifica un módulo, se edita su `spec.md` con una nota de cambio (paso 7).
3. Revisa el [índice de módulos](/docs/speckit/indice-de-modulos) para ver si ya existe algo parecido.

## Paso 1. Elegir el número y el nombre

El número tiene tres cifras (`NNN`) y se toma del siguiente libre. El script `create-new-feature.sh` lo calcula a partir del más alto de `specs/`. El nombre va en `kebab-case` y describe el módulo:

```text
specs/047-documentacion-docusaurus/
```

El número de carpeta es el identificador del módulo y también el nombre de su página en la documentación (`/docs/modulos/<grupo>/047-documentacion-docusaurus`).

## Paso 2. Escribir la especificación

Ejecuta el skill `speckit-specify` con una descripción en lenguaje natural. El resultado es `specs/NNN-nombre/spec.md`, con:

- historias de usuario priorizadas (P1 es la más importante);
- requisitos funcionales numerados (`FR-001`, `FR-002`…);
- criterios de éxito medibles;
- supuestos.

Escribe el comportamiento, no la tecnología. Si la especificación nombra un archivo, es porque ya existe.

## Paso 3. Aclarar

Ejecuta `speckit-clarify`. Responderá hasta cinco preguntas. Contesta con decisiones concretas; las respuestas se guardan en `spec.md`. No avances mientras queden preguntas sin respuesta.

## Paso 4. Planificar

Ejecuta `speckit-plan`. Genera:

- `plan.md`: contexto técnico, verificación contra la constitución y estructura de carpetas;
- `research.md`: decisiones con alternativas;
- `data-model.md`: entidades y reglas;
- `contracts/`: endpoints, Route Handlers, Server Actions y pantallas;
- `quickstart.md`: cómo probar el módulo a mano.

Si el plan contradice la constitución, el módulo no puede seguir hasta resolverlo.

## Paso 5. Dividir en tareas

Ejecuta `speckit-tasks`. Se genera `tasks.md` con tareas numeradas, dependencias y las que pueden hacerse en paralelo. Revisa que cada requisito `FR` tenga al menos una tarea.

## Paso 6. Implementar

Ejecuta `speckit-implement`. Para cada tarea:

1. Escribe primero la prueba que describe el comportamiento (TDD).
2. Escribe el código en la carpeta de la feature, `features/<nombre>/`, con un único `index.ts`.
3. Importa solo con alias (`@features/…`, `@core/…`, `@shared/…`, `@app/…` o `@/…`).
4. Marca la tarea como hecha en `tasks.md`.

Ejecuta las pruebas y el lint con frecuencia:

```bash
pnpm test
pnpm lint
```

Si al final aparecen tareas que faltan, `speckit-converge` las añade a `tasks.md`.

## Paso 7. Registrar los cambios

Cada cambio de comportamiento se anota en el `spec.md` con una nota fechada, justo debajo de la sección afectada:

```md
> **Changed YYYY-MM-DD** (owner): qué cambió y por qué.
```

La nota dice qué regla sustituye a la anterior. La regla antigua no se borra, para que quede el historial. Así, quien lea el módulo dentro de un año puede ver cómo llegó a ser lo que es.

## Paso 8. Documentar el módulo en este sitio

Crea la página en `plp-doc/docs/modulos/<grupo>/NNN-nombre.md`, en el grupo que corresponda (paginas-institucionales, cuentas-y-acceso, subastas, administracion o transversales). Su `id` debe ser igual al nombre de la carpeta de `specs/`, y se añade una fila al índice de módulos.

## Paso 9. Comprobar la definición de terminado

Antes de dar el módulo por terminado, revisa:

- [ ] Todas las tareas de `tasks.md` están marcadas.
- [ ] Cada `FR` de `spec.md` se puede verificar con una prueba o con `quickstart.md`.
- [ ] Hay pruebas unitarias y de componente, con cobertura de al menos 80% de statements y branches.
- [ ] Los flujos completos tienen prueba E2E con Playwright.
- [ ] `pnpm lint` no reporta advertencias.
- [ ] Las variables de entorno nuevas están en la tabla de la constitución.
- [ ] La nota de cambio está en `spec.md`.

## Errores frecuentes

| Error | Cómo evitarlo |
|---|---|
| Importar con rutas relativas que suben carpetas | Usar siempre alias. ESLint lo marca como error. |
| Guardar el token en `localStorage` | La sesión vive en cookies `httpOnly` (véase [Autenticación y sesión](/docs/arquitectura/autenticacion-sesion)). |
| Simular la API con un mock dentro del repositorio | No hay mocks. Las pruebas de integración usan un servidor real o se omiten. |
| Editar una spec sin nota de cambio | Añadir siempre la nota `> **Changed YYYY-MM-DD**`. |
| Reutilizar un número de módulo | El número es único; el script calcula el siguiente. |
