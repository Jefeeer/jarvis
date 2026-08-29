import { Settings } from 'lucide-react';
import type { Weather } from '../types';
import { StatusBadge } from './StatusBadge';
import styles from './Header.module.css';

interface Props {
  now: Date;
  backendOnline: boolean;
  weather: Weather | null;
  onSettings: () => void;
}

const TIME_FMT: Intl.DateTimeFormatOptions = {
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
};
const DATE_FMT: Intl.DateTimeFormatOptions = {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
};

export function Header({ now, backendOnline, weather, onSettings }: Props) {
  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <span className={styles.brand}>J.A.R.V.I.S</span>
        {backendOnline ? (
          <StatusBadge label="Online" tone="green" pulse />
        ) : (
          <StatusBadge label="Backend offline" tone="red" pulse />
        )}
      </div>

      <div className={styles.center}>
        <span className={styles.time}>
          {now.toLocaleTimeString([], TIME_FMT)}
        </span>
        <span className={styles.sep}>|</span>
        <span className={styles.date}>{now.toLocaleDateString([], DATE_FMT)}</span>
      </div>

      <div className={styles.right}>
        {weather && (
          <span className={styles.wx}>
            {Math.round(weather.temperature)}° · {weather.location}
          </span>
        )}
        <button
          className={styles.settings}
          onClick={onSettings}
          title="Settings"
          aria-label="Settings"
        >
          <Settings size={16} />
        </button>
      </div>
    </header>
  );
}
