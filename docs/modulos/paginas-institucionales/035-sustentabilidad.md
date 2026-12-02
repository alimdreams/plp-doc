---
id: 035-sustentabilidad
title: 035 · Sustentabilidad (retirada)
sidebar_label: 035 · Sustentabilidad (retirada)
description: La página Sustentabilidad de Angular se retiró. La ruta /sustentabilidad responde con una redirección permanente 308 a /apoyo-social.
---

# 035 · Sustentabilidad (retirada)

> **Estado:** Retirado (redirección permanente 308) · **Rutas:** `/sustentabilidad` redirige a `/apoyo-social` · **Carpeta de código:** no tiene carpeta de feature; la regla vive en `next.config.ts`

## Resumen

La página **Sustentabilidad** existía en el sitio Angular, en la ruta `/sustentabilidad`. Mostraba el mismo contenido que "Apoyo social" (007), pero con otro diseño: hero, bloque amarillo, carrusel de fotos, grilla de videos y banner de comunidad. Nada del sitio enlazaba a ella. Solo llegaba desde el sitemap de producción y desde buscadores.

El **propietario decidió retirarla** el 2026-11-11. Solo debe existir "Apoyo social". Por eso plp-fend no migra la página. La ruta `/sustentabilidad` responde con una **redirección permanente (308)** a `/apoyo-social`, para que los buscadores transfieran la URL a la página que tiene el mismo contenido.

Esta es una desviación aprobada de la paridad con Angular (DV1). El análisis histórico de la página Angular sigue en `specs/_source-maps/sustainability.md`, pero queda fuera de alcance.

## Historias de usuario y requisitos clave

- **US1 (P1) — Un enlace antiguo llega a Apoyo social:** un visitante o un buscador que pide `/sustentabilidad` termina en `/apoyo-social` en lugar de recibir un 404.

Requisitos funcionales (`spec.md`):

| Requisito | Resumen |
| --- | --- |
| FR-001 | Responder `/sustentabilidad` con una redirección 308 a `/apoyo-social`. No servir ninguna página en esa ruta. |
| FR-002 | Conservar la cadena de consulta y aplicar también con barra final, mediante la normalización por defecto de Next. |
| FR-003 | Declarar la regla junto a las demás redirecciones heredadas, con un comentario que explique por qué es permanente. |
| FR-004 | Cubrir la regla con pruebas de configuración. |
| FR-005 | El sitemap no lista `/sustentabilidad`. |
| FR-006 | No hay página, componente, pedido de contenido ni cambio en 007 para esta ruta. |

## Decisiones de diseño

| Decisión | Motivo | Fuente |
| --- | --- | --- |
| Redirección con `permanent: true` (308). | La página está retirada y el ranking debe pasar a `/apoyo-social`. Las demás redirecciones del sitio son temporales (307) porque imitan comodines de Angular, no páginas retiradas. | Research R1, `next.config.ts` |
| Sin `has` ni `missing`, y sin cambio en `trailingSlash`. | Next conserva la cadena de consulta y ya normaliza la barra final. | Research R2 |
| El sitemap no cambia. | Ya lista `/apoyo-social` y nunca listó `/sustentabilidad`. | Research R3, `app/sitemap.ts` |
| No se crea una ruta `app/**/sustentabilidad` con `permanentRedirect()`. | Crearía una ruta y trabajo de renderizado sin ganancia. | Research R1 (alternativas descartadas) |
| La prueba usa el mismo emparejador que Next (`pathToRegexp`) sobre la regla. | Es la técnica que usan los demás casos de la prueba de configuración. | Research R4 |

## Arquitectura del módulo

- `next.config.ts`: función `redirects()`. Contiene la regla `{ source: "/sustentabilidad", destination: "/apoyo-social", permanent: true }`, con un comentario que explica por qué es permanente y no temporal.
- `app/__tests__/next-config.test.ts`: caso de prueba que verifica la forma de la regla, que `/sustentabilidad` coincide y que `/sustentabilidad/x` no coincide.
- `app/sitemap.ts`: sin cambios. Lista `/apoyo-social`.
- `features/social-support` (007): sin cambios. Es la página de destino.

```mermaid
flowchart LR
  N["Navegador o buscador"] -->|GET /sustentabilidad| NX["Next redirects en next.config.ts"]
  NX -->|308 Location /apoyo-social| D["app/(public)/apoyo-social/page.tsx"]
  NX -.->|no se sirve pagina| X["/sustentabilidad sin ruta propia"]
```

## Flujos principales

### Petición a /sustentabilidad

```mermaid
sequenceDiagram
  participant B as Navegador
  participant N as Next
  participant D as apoyo-social
  B->>N: GET /sustentabilidad
  N-->>B: 308 con Location /apoyo-social
  B->>N: GET /apoyo-social
  N-->>B: 200 pagina Apoyo social
```

Casos del contrato (`contracts/redirect.md`):

| Caso | Petición | Respuesta esperada |
| --- | --- | --- |
| C1 | `GET /sustentabilidad` | 308 con `Location: /apoyo-social` |
| C2 | `GET /sustentabilidad?utm_source=x` | 308 con `Location: /apoyo-social?utm_source=x` |
| C3 | `GET /sustentabilidad/` | 308 a `/sustentabilidad`, luego 308 a `/apoyo-social` y 200 |
| C4 | `GET /sustentabilidad/x` | No la maneja esta regla. Aplica el comportamiento general de URL desconocida. |
| C5 | `GET /sitemap.xml` | Contiene `/apoyo-social` y no contiene `/sustentabilidad` |

## Modelo de datos y contratos

No hay datos ni entidades. La única interfaz es la respuesta HTTP de la tabla anterior.

La regla debe declararse en `next.config.ts` exactamente así, con su comentario:

```ts
// Angular's /sustentabilidad page is retired (specs/035-sustentabilidad, DV1): permanent (308), unlike
// the temporary wildcard rules above, so search engines move the URL to /apoyo-social.
{ source: "/sustentabilidad", destination: "/apoyo-social", permanent: true },
```

## Pruebas

- `app/__tests__/next-config.test.ts`: prueba que la regla exacta existe, que `/sustentabilidad` coincide, que `/sustentabilidad/x` no coincide y que la regla no crea un bucle con `/apoyo-social`.
- Comprobación manual del contrato: `quickstart.md` describe las peticiones HTTP de C1 a C5 contra un servidor en marcha. No hay prueba automática de la respuesta HTTP real.

## Historial de cambios

- **2026-11-11** (propietario): se decide retirar la página. Solo debe existir "Apoyo social" y `/sustentabilidad` solo redirige a `/apoyo-social`. Se fija la redirección permanente 308 (Clarifications de `spec.md`).
- **2026-11-11**: el estado de la especificación pasa a borrador aclarado. Sin cambios posteriores registrados.

## Artefactos SpecKit

- [spec.md](/artefactos/035-sustentabilidad/spec)
- [plan.md](/artefactos/035-sustentabilidad/plan)
- [research.md](/artefactos/035-sustentabilidad/research)
- [data-model.md](/artefactos/035-sustentabilidad/data-model)
- [contracts/redirect.md](/artefactos/035-sustentabilidad/contracts/redirect)
- [quickstart.md](/artefactos/035-sustentabilidad/quickstart)
- [checklists/requirements.md](/artefactos/035-sustentabilidad/checklists/requirements)
