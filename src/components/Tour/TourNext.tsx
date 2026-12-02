import Link from '@docusaurus/Link';
import styles from './TourNext.module.css';

export interface TourNextProps {
  /** Ruta de la siguiente parada, por ejemplo `/docs/tour/02-levantar-el-proyecto`. */
  to: string;
  /** Título de la siguiente parada. */
  title: string;
  /** Resumen de una línea de la siguiente parada. */
  summary?: string;
}

/**
 * Tarjeta grande al final de cada parada que lleva a la siguiente.
 */
export function TourNext({ to, title, summary }: TourNextProps) {
  return (
    <Link to={to} className={styles.card}>
      <span className={styles.kicker}>Siguiente parada</span>
      <span className={styles.title}>{title}</span>
      {summary ? <span className={styles.summary}>{summary}</span> : null}
      <span className={styles.cta} aria-hidden="true">
        Continuar →
      </span>
    </Link>
  );
}

export default TourNext;
