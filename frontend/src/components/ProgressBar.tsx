import styles from './ProgressBar.module.css';

interface Props {
  value: number; // 0-100
  label?: string;
  detail?: string;
  tone?: 'cyan' | 'amber' | 'red';
}

export function ProgressBar({ value, label, detail, tone = 'cyan' }: Props) {
  const pct = Math.max(0, Math.min(100, value));
  // Auto-escalate tone by severity unless caller forced one.
  const effective =
    tone === 'cyan' ? (pct >= 90 ? 'red' : pct >= 70 ? 'amber' : 'cyan') : tone;
  return (
    <div className={styles.row}>
      {(label || detail) && (
        <div className={styles.head}>
          <span className={styles.label}>{label}</span>
          <span className={styles.detail}>{detail ?? `${pct}%`}</span>
        </div>
      )}
      <div className={styles.track}>
        <div
          className={`${styles.fill} ${styles[effective]}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
