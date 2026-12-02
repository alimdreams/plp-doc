# Feature Specification: Technical documentation site (Docusaurus)

**Feature Branch**: `047-documentacion-docusaurus`
**Created**: 2026-12-01
**Status**: In progress
**Input**: Owner decision: publish the front end's technical documentation as a Docusaurus site in `documentacion/`, written in Spanish, with Mermaid diagrams, and render the SpecKit artifacts from `specs/` read-only.

## Goal

Give new and existing developers one place to understand the Pasala Posta front end: its architecture, its SpecKit method and the 46 modules. The site must be generated from the repository itself, so the module documentation and the SpecKit artifacts cannot drift apart silently.

## Owner decisions (2026-12-01)

- The site lives in `documentacion/` as a separate Docusaurus 3.10 project. It is not part of the Next.js application and is excluded from the root TypeScript, ESLint, Vitest and Prettier runs.
- The narrative docs are written in neutral, professional Spanish. Technical names (files, functions, endpoints, components) stay as they are in the code.
- Diagrams use Mermaid (`@docusaurus/theme-mermaid`, `markdown.mermaid: true`).
- A second docs instance, `artefactos`, renders `../specs` read-only under `/artefactos`. The SpecKit artifacts are never copied into the site.
- The module and architecture pages are written by parallel Haiku agents, one group of modules per agent, under `documentacion/docs/modulos/<group>/`.

## Structure

| Route | Source | Content |
|---|---|---|
| `/` | `src/pages/index.tsx` | Redirects to `/docs/intro`. |
| `/docs/intro` | `docs/intro.md` | What PLP is, stack, repository layout, how to run the app and the site. |
| `/docs/arquitectura/*` | `docs/arquitectura/` | Layers, BFF flow, authentication and session, cache and revalidation, real-time rooms, tests, conventions. |
| `/docs/speckit/*` | `docs/speckit/` | What SpecKit is, workflow, constitution summary, how to create a module, module index. |
| `/docs/modulos/<group>/<NNN-slug>` | `docs/modulos/` | One page per module (001 to 046), grouped into five areas. |
| `/artefactos/<NNN-slug>/...` | `../specs/` (read-only) | The original SpecKit artifacts of each module. |

Sidebars: `sidebars.ts` autogenerates the `docs` instance; `sidebarsArtefactos.ts` autogenerates the `artefactos` instance. Order comes from `sidebar_position` and `_category_.json` (intro 1, arquitectura 2, speckit 3, modulos 4).

Search: `@easyops-cn/docusaurus-search-local` indexes both `docs` and `artefactos` in Spanish and English.

## Requirements

- **FR-001**: The site builds with `pnpm --dir documentacion build` without errors.
- **FR-002**: The `artefactos` instance renders the files under `specs/` without copying them.
- **FR-003**: Broken links and Markdown link problems are reported as warnings, not build failures, so that module pages still being written do not block the build.
- **FR-004**: The site has no blog, no edit links and no links to upstream Docusaurus or Facebook resources.
- **FR-005**: Light and dark color modes follow the reader's `prefers-color-scheme`.
- **FR-006**: The root project (`tsconfig.json`, `eslint.config.mjs`, `vitest.config.ts`, `.prettierignore`) ignores `documentacion/`, so the application's type-check, lint and tests are unaffected.

## How to run

```bash
pnpm --dir documentacion install   # first time
pnpm --dir documentacion start     # development server with live reload
pnpm --dir documentacion build     # static output in documentacion/build
pnpm --dir documentacion serve     # serves the last build
```

## Out of scope

- Hosting or deployment of the site.
- Versioned documentation.
- Automatic regeneration of module pages from `specs/`. Pages are written by hand and checked against the code.

## Change log

> **Changed 2026-12-01** (owner): Docusaurus site created in `documentacion/` with Spanish docs, Mermaid diagrams and a read-only `artefactos` instance rendering `../specs`. Root TypeScript, ESLint, Vitest and Prettier configurations exclude `documentacion/`. Module pages are written by parallel agents.

> **Changed 2026-12-01** (owner report): hovering a flowchart node crashed the page with "tooltipElem.transition is not a function". Mermaid imports `select` from `d3`, which is marked side-effect free, so the bundler dropped `d3-transition`. Fix: `d3-transition` is a direct dependency, loaded through the client module `src/client-modules/d3-transition.ts` (registered in `clientModules`). Verified with Playwright: 59 pages, 248 diagrams rendered, node hover, 0 runtime errors.

> **Changed 2026-12-01** (owner): site branded with the PLP palette from app/globals.css, Rubik, PLP logos, branded Mermaid theme and a landing page.

> **Changed 2026-12-01** (owner): the site moved out of this repository into the sibling repository `../plp-doc` (layout `plp/plp-fend` + `plp/plp-doc`). The `artefactos` instance now reads `../plp-fend/specs`. The root exclusions of `documentacion/` in `tsconfig.json`, `eslint.config.mjs`, `vitest.config.ts` and `.prettierignore` were reverted, so FR-006 no longer applies. Commands are now `pnpm --dir plp-doc ...` from `plp/`.

> **Changed 2026-12-01** (owner): `plp-doc` is deployed on its own server, without `plp-fend` next to it. The `artefactos` instance now reads a local copy in `plp-doc/specs/`, refreshed with `pnpm sync-specs` (script `scripts/sync-specs.mjs`, default source `../plp-fend/specs`) and committed with the site. This supersedes FR-002's "without copying them": the copy is the deployable snapshot, and `plp-fend/specs/` stays the source of truth.

> **Changed 2026-12-01** (owner): onboarding-grade content and design in `plp-doc`. New sections: "Tour guiado" (10 stops with progress header, checkpoints and next-stop cards, `src/components/Tour/`), "El negocio" (company, auction types, auction lifecycle, actors and permissions, glossary), "Guía de inicio" (requirements and installation, environment variables by name only, scripts, project structure with the global system diagram) and new architecture references (state and data, UI and styles, error handling, security, observability and analytics, performance and SEO, route map). Colorful code blocks (Prism oneLight / nightOwl, editor-style title bar, highlight/error/success magic comments), tour-first navbar and landing page, Mermaid kept on the light theme in dark mode with unclipped labels. All commands unified to pnpm. Verified with Playwright in light and dark mode at 1440 px and 360 px: no page errors, no horizontal overflow, no Mermaid syntax errors.

> **Changed 2026-12-01** (owner): `plp-doc` fixes. Wide doc tables now scroll horizontally (`display: block; overflow-x: auto` instead of `overflow: hidden`, which clipped columns). New `pnpm preview` script (build + serve on port 3001), because the local search plugin only has an index on the built site, not in `pnpm start`.

> **Changed 2026-12-01** (owner): `plp-doc` no longer warns about Markdown links in the artifacts. The `artefactos` instance now includes `_source-maps/` (Docusaurus excludes `_*/` folders by default), and links from specs to backend contracts in `plp-fend/docs/` (not part of the site) are ignored by a custom `onBrokenMarkdownLinks` hook.
