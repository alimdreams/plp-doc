# Documentación del proyecto

Sitio de documentación del front end de PLP (subastas en línea), construido con [Docusaurus](https://docusaurus.io/) 3.10. Describe la arquitectura, las convenciones y cada módulo funcional del proyecto, con diagramas Mermaid y búsqueda local.

## Requisitos

- Node.js y [pnpm](https://pnpm.io/).

## Instalación

Desde la raíz del repositorio:

```bash
pnpm --dir plp-doc install
```

## Comandos

| Comando | Qué hace |
|---|---|
| `pnpm --dir plp-doc start` | Servidor de desarrollo con recarga en vivo. El buscador no funciona en este modo: el índice solo se genera en el build. |
| `pnpm --dir plp-doc preview` | Compila y sirve el sitio en `localhost:3001`, con el buscador funcionando. |
| `pnpm --dir plp-doc build` | Genera el sitio estático en `plp-doc/build`. |
| `pnpm --dir plp-doc serve` | Sirve el resultado de `build` en local para revisarlo. |

## Estructura

- `docs/`: contenido curado y escrito a mano. Es la instancia `docs`, servida en `/docs`. Incluye `arquitectura/`, `modulos/` (una página por módulo, agrupadas en cinco áreas) y `speckit/`.
- Artefactos: la instancia `artefactos` renderiza la carpeta local `specs/` (los `spec.md`, `plan.md`, `tasks.md` y demás artefactos de cada módulo) en modo solo lectura, servida en `/artefactos`. Es una copia de `plp-fend/specs/`: los archivos se editan allí y se traen con `pnpm sync-specs` (por defecto desde `../plp-fend/specs`, o desde la ruta que se pase como argumento). Después de sincronizar, commitea la carpeta `specs/` para que el despliegue no dependa de `plp-fend`.
- `src/` y `static/`: página de inicio, estilos y recursos estáticos.
- `docusaurus.config.ts`, `sidebars.ts` y `sidebarsArtefactos.ts`: configuración del sitio, de la instancia `docs` y de la instancia `artefactos`.

## Añadir una página de módulo

Cada módulo nuevo se documenta con una página en `docs/modulos/<grupo>/NNN-nombre.md`, siguiendo la plantilla y los pasos de [Cómo crear un módulo](docs/speckit/como-crear-un-modulo.md). Tras añadirla, revisa que el front matter sea válido y que los diagramas Mermaid se rendericen con `pnpm --dir plp-doc start`.
