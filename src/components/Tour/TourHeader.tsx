import styles from './TourHeader.module.css';

export interface TourHeaderProps {
  /** Número de la parada actual (1 a `total`). */
  step: number;
  /** Número total de paradas del tour. */
  total: number;
  /** Tiempo de lectura estimado, en minutos. */
  minutes: number;
  /** Nivel orientativo: Básico, Intermedio o Avanzado. */
  level?: string;
  /** Lo que el lector conseguirá al terminar la parada. */
  objectives: string[];
}

/**
 * Cabecera de cada parada del tour: progreso, tiempo de lectura, nivel y
 * objetivos de aprendizaje.
 */
export function TourHeader({ step, total, minutes, level, objectives }: TourHeaderProps) {
  const percent = Math.min(100, Math.max(0, Math.round((step / total) * 100)));

  return (
    <section className={styles.header} aria-label={`Parada ${step} de ${total}`}>
      <div className={styles.meta}>
        <span className={styles.step}>
          Parada {step} de {total}
        </span>
        <span className={styles.time}>{minutes} min de lectura</span>
        {level ? <span className={styles.level}>{level}</span> : null}
      </div>

      <div
        className={styles.track}
        role="progressbar"
        aria-label="Progreso del tour"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={step}
      >
        <div className={styles.fill} style={{ width: `${percent}%` }} />
      </div>

      <p className={styles.label}>Qué aprenderás</p>
      <ul className={styles.objectives}>
        {objectives.map((objective) => (
          <li key={objective}>{objective}</li>
        ))}
      </ul>
    </section>
  );
}

export default TourHeader;
