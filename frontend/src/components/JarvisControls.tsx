import { Camera, Keyboard, Mic } from 'lucide-react';
import type { MicState } from '../hooks/useSpeech';
import styles from './JarvisControls.module.css';

interface Props {
  micSupported: boolean;
  micState: MicState;
  onMic: () => void;
  onCamera: () => void;
  onKeyboard: () => void;
}

export function JarvisControls({
  micSupported,
  micState,
  onMic,
  onCamera,
  onKeyboard,
}: Props) {
  return (
    <div className={styles.row}>
      <button className={styles.btn} onClick={onCamera} data-tip="Toggle camera">
        <Camera size={18} />
        <span>Camera</span>
      </button>

      <button
        className={`${styles.btn} ${micState === 'listening' ? styles.active : ''}`}
        onClick={onMic}
        disabled={!micSupported}
        data-tip={
          !micSupported
            ? 'Speech recognition unavailable'
            : micState === 'listening'
              ? 'Listening… click to stop'
              : 'Start voice input'
        }
      >
        <Mic size={18} />
        <span>
          {micState === 'listening'
            ? 'Listening'
            : micState === 'processing'
              ? 'Processing'
              : 'Microphone'}
        </span>
      </button>

      <button
        className={styles.btn}
        onClick={onKeyboard}
        data-tip="Focus text input"
      >
        <Keyboard size={18} />
        <span>Keyboard</span>
      </button>
    </div>
  );
}
