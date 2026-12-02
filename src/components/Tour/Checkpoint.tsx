import type { ReactNode } from 'react';
import styles from './Checkpoint.module.css';

export interface CheckpointProps {
  /** Pregunta de comprobación que el lector responde antes de ver la respuesta. */
  question: string;
  /** Respuesta, visible al desplegar el bloque. */
  children: ReactNode;
}

/**
 * Bloque plegable «Comprueba lo aprendido». La respuesta va dentro del
 * elemento `<details>`, así que no se muestra hasta que el lector la pide.
 */
export function Checkpoint({ question, children }: CheckpointProps) {
  return (
    <details className={styles.checkpoint}>
      <summary className={styles.summary}>
        <span className={styles.label}>Comprueba lo aprendido</span>
        <span className={styles.question}>{question}</span>
      </summary>
      <div className={styles.answer}>{children}</div>
    </details>
  );
}

export default Checkpoint;
