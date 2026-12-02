import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import styles from './index.module.css';

type IconName = 'business' | 'guide' | 'layers' | 'spec' | 'grid' | 'folder' | 'arrow';

type Section = {
  title: string;
  description: string;
  to: string;
  icon: Exclude<IconName, 'arrow'>;
};

type TourStop = {
  title: string;
  slug: string;
};

/** The guided tour, in order. Slugs match docs/tour/NN-*.md. */
const TOUR_STOPS: TourStop[] = [
  {title: 'Bienvenida', slug: '01-bienvenida'},
  {title: 'Levantar el proyecto', slug: '02-levantar-el-proyecto'},
  {title: 'Mapa del código', slug: '03-mapa-del-codigo'},
  {title: 'Viaje de una petición', slug: '04-viaje-de-una-peticion'},
  {title: 'Sesión y autenticación', slug: '05-sesion-y-autenticacion'},
  {title: 'Subasta en tiempo real', slug: '06-una-subasta-en-tiempo-real'},
  {title: 'Estado, datos y formularios', slug: '07-estado-datos-y-formularios'},
  {title: 'UI y estilos', slug: '08-ui-y-estilos'},
  {title: 'Pruebas y calidad', slug: '09-pruebas-y-calidad'},
  {title: 'Tu primer cambio', slug: '10-tu-primer-cambio'},
];

const SECTIONS: Section[] = [
  {
    title: 'El negocio',
    description: 'Qué es Pasa la Posta, cómo funcionan las subastas y qué problema resuelve el front end.',
    to: '/docs/negocio',
    icon: 'business',
  },
  {
    title: 'Guía de inicio',
    description: 'Requisitos, variables de entorno y estructura del proyecto.',
    to: '/docs/inicio',
    icon: 'guide',
  },
  {
    title: 'Arquitectura',
    description: 'Visión general, convenciones, flujo BFF, caché y tiempo real.',
    to: '/docs/arquitectura/vision-general',
    icon: 'layers',
  },
  {
    title: 'SpecKit',
    description: 'Qué es SpecKit, cómo se trabaja con él y la constitución del proyecto.',
    to: '/docs/speckit/que-es-speckit',
    icon: 'spec',
  },
  {
    title: 'Módulos',
    description: 'Funcionalidades del front end, un documento por módulo y agrupadas por área.',
    to: '/docs/modulos',
    icon: 'grid',
  },
  {
    title: 'Artefactos SpecKit',
    description: 'Especificaciones, planes y tareas de cada cambio, en modo solo lectura.',
    to: '/artefactos',
    icon: 'folder',
  },
];

const STACK = [
  'Next.js 16',
  'React 19',
  'TypeScript 5',
  'Tailwind CSS 4',
  'TanStack Query 5',
  'Zustand 5',
  'Vitest',
  'Playwright',
];

/** Inline stroke icons (24px grid). Decorative: the link text carries the meaning. */
function Icon({name}: {name: IconName}): ReactNode {
  const paths: Record<IconName, ReactNode> = {
    business: (
      <>
        <rect x="3" y="7" width="18" height="13" rx="2" />
        <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
        <path d="M3 12.5h18" />
      </>
    ),
    guide: (
      <>
        <path d="M3 5.5h6.5A2.5 2.5 0 0 1 12 8v12a2 2 0 0 0-2-2H3z" />
        <path d="M21 5.5h-6.5A2.5 2.5 0 0 0 12 8v12a2 2 0 0 1 2-2h7z" />
      </>
    ),
    layers: (
      <>
        <path d="M12 3 3 7.5l9 4.5 9-4.5z" />
        <path d="m3 12.5 9 4.5 9-4.5" />
        <path d="m3 17 9 4.5 9-4.5" />
      </>
    ),
    spec: (
      <>
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
        <path d="M14 3v5h5" />
        <path d="M9 13h6M9 17h4" />
      </>
    ),
    grid: (
      <>
        <rect x="3" y="3" width="7.5" height="7.5" rx="1.75" />
        <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.75" />
        <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.75" />
        <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.75" />
      </>
    ),
    folder: (
      <path d="M3 6.5A2 2 0 0 1 5 4.5h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    ),
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  };

  return (
    <svg
      className={styles.icon}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}

function Hero(): ReactNode {
  // The logo's lime bubble carries its own dark wordmark, so one file serves both modes.
  const logo = useBaseUrl('img/plp-primary-logo.svg');

  return (
    <header className={styles.hero}>
      <div className={styles.heroInner}>
        <div className={styles.heroText}>
          <p className={styles.eyebrow}>Pasa la Posta · Front end de subastas</p>
          <h1 className={styles.title}>Documentación técnica</h1>
          <p className={styles.subtitle}>
            Arquitectura, módulos y flujo SpecKit del front end de subastas de Pasa la Posta, en
            Next.js 16.
          </p>
          <div className={styles.actions}>
            <Link
              className={`${styles.button} ${styles.buttonPrimary}`}
              to="/docs/tour"
            >
              Iniciar el tour guiado
              <Icon name="arrow" />
            </Link>
            <Link
              className={`${styles.button} ${styles.buttonSecondary}`}
              to="/docs/inicio"
            >
              Guía de inicio
            </Link>
          </div>
        </div>
        <div className={styles.heroLogo} aria-hidden="true">
          <img src={logo} alt="" width={220} height={220} />
        </div>
      </div>
    </header>
  );
}

function Tour(): ReactNode {
  return (
    <section className={styles.section} aria-labelledby="tour-title">
      <div className={styles.container}>
        <h2 id="tour-title" className={styles.sectionTitle}>
          El tour en 10 paradas
        </h2>
        <p className={styles.sectionLead}>
          Un recorrido guiado de principio a fin, en este orden.
        </p>
        <ol className={styles.tourList}>
          {TOUR_STOPS.map((stop, index) => (
            <li key={stop.slug} className={styles.tourItem}>
              <Link className={styles.tourStop} to={`/docs/tour/${stop.slug}`}>
                <span className={styles.tourNumber} aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className={styles.tourTitle}>{stop.title}</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Sections(): ReactNode {
  return (
    <section className={styles.section} aria-labelledby="secciones-title">
      <div className={styles.container}>
        <h2 id="secciones-title" className={styles.sectionTitle}>
          Secciones
        </h2>
        <p className={styles.sectionLead}>Todo el contenido, agrupado por tipo de lectura.</p>
        <ul className={styles.cards}>
          {SECTIONS.map((section) => (
            <li key={section.to} className={styles.cardItem}>
              <Link className={styles.card} to={section.to}>
                <span className={styles.cardIcon}>
                  <Icon name={section.icon} />
                </span>
                <h3 className={styles.cardTitle}>{section.title}</h3>
                <span className={styles.cardDescription}>{section.description}</span>
                <span className={styles.cardArrow}>
                  <Icon name="arrow" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Stack(): ReactNode {
  return (
    <section className={styles.stackSection} aria-labelledby="stack-title">
      <div className={styles.container}>
        <p className={styles.stat}>
          <span className={styles.statValue}>46</span>
          <span className={styles.statLabel}>módulos documentados</span>
        </p>
        <h2 id="stack-title" className={styles.stackTitle}>
          Stack del front end
        </h2>
        <ul className={styles.stackList}>
          {STACK.map((item) => (
            <li key={item} className={styles.stackItem}>
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Branded landing page: the documentation entry point of the site. */
export default function Home(): ReactNode {
  return (
    <Layout
      title="Documentación técnica"
      description="Documentación técnica del front end de Pasa la Posta: tour guiado, negocio, arquitectura, módulos y flujo SpecKit."
    >
      <div className={styles.page}>
        <Hero />
        <Tour />
        <Sections />
        <Stack />
      </div>
    </Layout>
  );
}
