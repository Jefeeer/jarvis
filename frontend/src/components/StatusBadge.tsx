import styles from './StatusBadge.module.css';

type Tone = 'green' | 'red' | 'amber' | 'cyan';

interface Props {
  label: string;
  tone?: Tone;
  pulse?: boolean;
}

export function StatusBadge({ label, tone = 'cyan', pulse = false }: Props) {
  return (
    <span className={`${styles.badge} ${styles[tone]}`}>
      <span className={`${styles.dot} ${pulse ? styles.pulse : ''}`} />
      {label}
    </span>
  );
}
