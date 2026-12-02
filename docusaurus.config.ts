import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

const config: Config = {
  title: 'PLP · Documentación técnica',
  tagline:
    'Arquitectura, módulos y flujo SpecKit del front end de subastas de Pasa la Posta',
  favicon: 'img/favicon.ico',

  // Rubik is the front end's font (app/layout.tsx loads it through next/font).
  stylesheets: [
    {
      href: 'https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;600;700&display=swap',
      type: 'text/css',
    },
  ],

  // Future flags, see https://docusaurus.io/docs/api/docusaurus-config#future
  future: {
    v4: true, // Improve compatibility with the upcoming Docusaurus v4
  },

  url: 'http://localhost:3000',
  baseUrl: '/',

  onBrokenLinks: 'warn',

  markdown: {
    format: 'detect',
    mermaid: true,
    hooks: {
      // SpecKit artifacts also link to backend contracts in plp-fend/docs, which are not
      // part of this site; those links stay as plain text. Any other broken link warns.
      onBrokenMarkdownLinks: ({ sourceFilePath, url }) => {
        if (sourceFilePath.startsWith('specs/') && /(^|\/)docs\//.test(url)) return;
        console.warn(`[WARNING] Broken Markdown link ${url} in ${sourceFilePath}`);
      },
    },
  },

  i18n: {
    defaultLocale: 'es',
    locales: ['es'],
  },

  // Mermaid imports `select` from "d3", which is marked side-effect free, so the
  // bundler drops d3-transition and the flowchart tooltip crashes on hover
  // ("tooltipElem.transition is not a function"). Loading it here restores it.
  clientModules: ['./src/client-modules/d3-transition.ts'],

  themes: [
    '@docusaurus/theme-mermaid',
    [
      '@easyops-cn/docusaurus-search-local',
      {
        hashed: true,
        language: ['es', 'en'],
        docsRouteBasePath: ['docs', 'artefactos'],
        indexBlog: false,
      },
    ],
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          routeBasePath: 'docs',
          sidebarPath: './sidebars.ts',
          numberPrefixParser: false,
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  plugins: [
    // Read-only view of the SpecKit artifacts copied into ./specs by `pnpm sync-specs` (spec, plan, research...).
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'artefactos',
        path: './specs',
        routeBasePath: 'artefactos',
        sidebarPath: './sidebarsArtefactos.ts',
        numberPrefixParser: false,
        // Default excludes drop every `_*/` folder; keep `_source-maps/`, which the plans link to.
        exclude: ['**/_*.{js,jsx,ts,tsx,md,mdx}', '**/*.test.{js,jsx,ts,tsx}', '**/__tests__/**'],
      },
    ],
  ],

  themeConfig: {
    colorMode: {
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: 'Documentación técnica',
      logo: {
        alt: 'Pasa la Posta',
        src: 'img/plp-primary-logo.svg',
        width: 36,
        height: 36,
      },
      items: [
        {to: '/docs/tour', label: 'Tour guiado', position: 'left'},
        {to: '/docs/negocio', label: 'El negocio', position: 'left'},
        {to: '/docs/inicio', label: 'Guía de inicio', position: 'left'},
        {type: 'doc', docId: 'arquitectura/vision-general', label: 'Arquitectura', position: 'left'},
        {type: 'doc', docId: 'speckit/que-es-speckit', label: 'SpecKit', position: 'left'},
        {to: '/docs/modulos', label: 'Módulos', position: 'left'},
        {
          type: 'docSidebar',
          sidebarId: 'artefactosSidebar',
          docsPluginId: 'artefactos',
          label: 'Artefactos SpecKit',
          position: 'left',
        },
      ],
    },
    footer: {
      style: 'dark',
      logo: {
        alt: 'Pasa la Posta',
        src: 'img/plp-secondary-logo.svg',
        width: 56,
        height: 56,
      },
      links: [
        {
          title: 'Recorrido',
          items: [
            {label: 'Tour guiado', to: '/docs/tour'},
            {label: 'El negocio', to: '/docs/negocio'},
            {label: 'Guía de inicio', to: '/docs/inicio'},
          ],
        },
        {
          title: 'Referencia',
          items: [
            {label: 'Arquitectura', to: '/docs/arquitectura/vision-general'},
            {label: 'SpecKit', to: '/docs/speckit/que-es-speckit'},
            {label: 'Módulos', to: '/docs/modulos'},
            {label: 'Artefactos SpecKit', to: '/artefactos'},
          ],
        },
      ],
      copyright: `© 2026 Pasa la Posta · Documentación técnica del front end`,
    },
    // Brand palette from app/globals.css. Mermaid applies `options` to both
    // themes, so in dark mode the diagrams keep their light brand surfaces.
    mermaid: {
      theme: {light: 'base', dark: 'base'},
      options: {
        themeVariables: {
          primaryColor: '#eff5ff',
          primaryBorderColor: '#2556f0',
          primaryTextColor: '#23252e',
          lineColor: '#545c75',
          secondaryColor: '#e1fe2f',
          tertiaryColor: '#f6f7f9',
          fontFamily: 'Rubik, "Helvetica Neue", Arial, sans-serif',
          actorBkg: '#eff5ff',
          actorBorder: '#2556f0',
          signalColor: '#23252e',
          noteBkgColor: '#e1fe2f',
          noteTextColor: '#23252e',
        },
      },
    },
    // oneLight and nightOwl are the most saturated bundled pair: blue keywords,
    // green strings and orange numbers in light; cyan, lime and violet in dark.
    prism: {
      theme: prismThemes.oneLight,
      darkTheme: prismThemes.nightOwl,
      // json, yaml, tsx, typescript and css are already bundled by prism-react-renderer.
      additionalLanguages: ['bash', 'diff'],
      // The first entry is the one Docusaurus uses for {1,3-5} metastring ranges.
      magicComments: [
        {
          className: 'theme-code-block-highlighted-line',
          line: 'highlight-next-line',
          block: {start: 'highlight-start', end: 'highlight-end'},
        },
        {className: 'code-block-error-line', line: 'error-next-line'},
        {className: 'code-block-success-line', line: 'success-next-line'},
      ],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
