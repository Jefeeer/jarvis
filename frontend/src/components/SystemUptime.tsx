import { Activity, Clock } from 'lucide-react';
import type { StatusInfo, SystemInfo } from '../types';
import { ProgressBar } from './ProgressBar';
import styles from './Widget.module.css';

interface Props {
  status: StatusInfo | null;
  system: SystemInfo | null;
  offline: boolean;
}

function fmt(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const sec = String(s % 60).padStart(2, '0');
  return `${h}:${m}:${sec}`;
}

export function SystemUptime({ status, system, offline }: Props) {
  const load = system?.load;
  return (
    <section className={`panel ${styles.widget}`}>
      <header className={styles.header}>
        <span className="panel-title">
          <Clock size={13} /> Uptime
        </span>
      </header>

      {offline || !status ? (
        <p className={styles.empty}>
          {offline ? 'Backend offline' : 'Loading…'}
        </p>
      ) : (
        <div className={styles.body}>
          <div className={styles.big}>{fmt(status.uptime)}</div>
          <div className={styles.kv}>
            <span className={styles.k}>Sessions</span>
            <span className={styles.v}>{status.sessions}</span>
            <span className={styles.k}>Commands</span>
            <span className={styles.v}>{status.commands}</span>
          </div>
          {load && (
            <ProgressBar
              label="System Load"
              value={load.value}
              detail={`${load.label} · ${load.value}%`}
            />
          )}
          <div className={styles.iconRow}>
            <span>
              <Activity size={12} /> {status.status}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
