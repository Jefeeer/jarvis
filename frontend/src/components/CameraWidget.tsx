import { Camera, CameraOff, Video } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import styles from './Widget.module.css';
import cam from './CameraWidget.module.css';

// Local preview only. NEVER sends frames to the backend.
type CamState = 'off' | 'starting' | 'on' | 'denied' | 'nocam' | 'unsupported';

export function CameraWidget() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const supported =
    typeof navigator.mediaDevices?.getUserMedia === 'function';
  const [state, setState] = useState<CamState>(() =>
    supported ? 'off' : 'unsupported',
  );

  const stop = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setState('off');
  };

  useEffect(() => () => stop(), []);

  const start = async () => {
    if (!supported) {
      setState('unsupported');
      return;
    }
    setState('starting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setState('on');
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'SecurityError')
        setState('denied');
      else if (name === 'NotFoundError' || name === 'OverconstrainedError')
        setState('nocam');
      else setState('denied');
    }
  };

  const message: Record<Exclude<CamState, 'on' | 'starting'>, string> = {
    off: 'Camera idle',
    denied: 'Camera access denied',
    nocam: 'No camera detected',
    unsupported: 'Camera not supported',
  };

  return (
    <section className={`panel ${styles.widget}`}>
      <header className={styles.header}>
        <span className="panel-title">
          <Video size={13} /> Camera
        </span>
      </header>

      <div className={cam.stage}>
        <video
          ref={videoRef}
          className={cam.video}
          muted
          playsInline
          style={{ display: state === 'on' ? 'block' : 'none' }}
        />
        {state !== 'on' && (
          <div className={cam.placeholder}>
            {state === 'starting' ? (
              'Starting…'
            ) : (
              <>
                <CameraOff size={26} />
                <span>{message[state]}</span>
              </>
            )}
          </div>
        )}
        {state === 'on' && <span className={cam.live}>● LIVE</span>}
      </div>

      <button
        className={cam.btn}
        disabled={state === 'unsupported' || state === 'starting'}
        onClick={state === 'on' ? stop : start}
        title={
          state === 'unsupported'
            ? 'getUserMedia unavailable in this browser'
            : state === 'on'
              ? 'Stop camera'
              : 'Start camera'
        }
      >
        <Camera size={13} />
        {state === 'on' ? 'Stop' : 'Start'} Camera
      </button>
    </section>
  );
}
