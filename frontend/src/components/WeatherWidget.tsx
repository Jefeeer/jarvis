import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudRain,
  CloudSnow,
  Droplets,
  Sun,
  Thermometer,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { Weather, WeatherIcon } from '../types';
import styles from './Widget.module.css';
import wx from './WeatherWidget.module.css';

const ICONS: Record<WeatherIcon, LucideIcon> = {
  clear: Sun,
  clouds: Cloud,
  rain: CloudRain,
  drizzle: CloudDrizzle,
  thunderstorm: Zap,
  snow: CloudSnow,
  mist: CloudFog,
};

interface Props {
  data: Weather | null;
  offline: boolean;
}

export function WeatherWidget({ data, offline }: Props) {
  const Icon = data ? ICONS[data.icon] ?? Cloud : Cloud;
  return (
    <section className={`panel ${styles.widget}`}>
      <header className={styles.header}>
        <span className="panel-title">
          <Cloud size={13} /> Weather
        </span>
      </header>

      {offline || !data ? (
        <p className={styles.empty}>
          {offline ? 'Backend offline — no weather' : 'Loading weather…'}
        </p>
      ) : (
        <div className={styles.body}>
          <div className={wx.top}>
            <Icon size={40} className={wx.wicon} />
            <div>
              <div className={wx.temp}>{Math.round(data.temperature)}°</div>
              <div className={wx.loc}>{data.location}</div>
            </div>
          </div>
          <div className={wx.cond}>{data.condition}</div>
          <div className={styles.kv}>
            <span className={styles.k}>
              <Thermometer size={11} /> Feels
            </span>
            <span className={styles.v}>{Math.round(data.feelsLike)}°</span>
            <span className={styles.k}>
              <Droplets size={11} /> Humidity
            </span>
            <span className={styles.v}>{data.humidity}%</span>
            <span className={styles.k}>
              <Wind size={11} /> Wind
            </span>
            <span className={styles.v}>{data.windSpeed} m/s</span>
          </div>
        </div>
      )}
    </section>
  );
}
