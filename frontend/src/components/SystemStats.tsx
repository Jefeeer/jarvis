import { Cpu, HardDrive, MemoryStick, RefreshCw } from 'lucide-react';
import type { SystemInfo } from '../types';
import { ProgressBar } from './ProgressBar';
import styles from './Widget.module.css';

interface Props {
  data: SystemInfo | null;
  offline: boolean;
  onRefresh: () => void;
  refreshing?: boolean;
}

export function SystemStats({ data, offline, onRefresh, refreshing }: Props) {
  return (
    <section className={`panel ${styles.widget}`}>
      <header className={styles.header}>
        <span className="panel-title">
          <Cpu size={13} /> System
        </span>
        <button
          className={styles.iconBtn}
          onClick={onRefresh}
          title="Refresh system stats"
          aria-label="Refresh system stats"
        >
          <RefreshCw size={13} className={refreshing ? styles.spin : ''} />
        </button>
      </header>

      {offline || !data ? (
        <p className={styles.empty}>
          {offline ? 'Backend offline — no telemetry' : 'Loading telemetry…'}
        </p>
      ) : (
        <div className={styles.body}>
          <ProgressBar
            label="CPU"
            value={data.cpu.usage}
            detail={`${data.cpu.usage}%`}
          />
          <ProgressBar
            label="Memory"
            value={data.memory.percentage}
            detail={`${data.memory.used} / ${data.memory.total} GB`}
          />
          <ProgressBar
            label="Disk"
            value={data.disk.percentage}
            detail={`${data.disk.used} / ${data.disk.total} GB`}
          />
          <div className={styles.iconRow}>
            <span>
              <MemoryStick size={12} /> {data.memory.percentage}%
            </span>
            <span>
              <HardDrive size={12} /> {data.disk.percentage}%
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
