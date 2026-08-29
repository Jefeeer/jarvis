import { useEffect, useRef } from 'react';
import type { AssistantState } from '../types';
import styles from './JarvisCore.module.css';

interface Props {
  state: AssistantState;
  size?: number;
}

interface Node {
  a: number; // angle on sphere (azimuth)
  r: number; // normalized radius 0..1 from center
  phase: number; // twinkle phase
  base: number; // base brightness
}

const CORE = {
  hot: [255, 247, 230],
  gold: [255, 210, 127],
  amber: [255, 157, 47],
  orange: [255, 106, 0],
  ember: [194, 65, 12],
};

function rgba(c: number[], a: number) {
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

/**
 * Warm energy "brain" per docs/CORE-VISUAL.md.
 * Canvas draws: radial glow, node/particle field mapped to a sphere, radial
 * spokes, and a hot vortex core. Ring arcs + rim equalizer are CSS/SVG overlay.
 * Animation intensity varies by assistant state.
 */
export function JarvisCore({ state, size = 300 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const reduce = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    // Build a node field, denser toward center (city-lights-on-a-globe look).
    const nodes: Node[] = [];
    const N = 260;
    for (let i = 0; i < N; i++) {
      const r = Math.pow(Math.random(), 0.6); // bias inward
      nodes.push({
        a: Math.random() * Math.PI * 2,
        r,
        phase: Math.random() * Math.PI * 2,
        base: 0.35 + Math.random() * 0.65,
      });
    }
    const SPOKES = 26;
    const spokes = Array.from({ length: SPOKES }, (_, i) => ({
      a: (i / SPOKES) * Math.PI * 2 + Math.random() * 0.1,
      len: 0.55 + Math.random() * 0.4,
      flick: Math.random() * Math.PI * 2,
    }));

    const cx = size / 2;
    const cy = size / 2;
    const R = size / 2 - 6;

    let raf = 0;
    let t = 0;

    const params = (s: AssistantState) => {
      switch (s) {
        case 'listening':
          return { spin: 0.35, twinkle: 3.2, spoke: 1.2, pulse: 0.15, sat: 1 };
        case 'thinking':
          return { spin: 0.9, twinkle: 2.2, spoke: 3.5, pulse: 0.1, sat: 1 };
        case 'speaking':
          return { spin: 0.5, twinkle: 2.6, spoke: 1.6, pulse: 0.45, sat: 1 };
        case 'offline':
          return { spin: 0.05, twinkle: 0.5, spoke: 0.3, pulse: 0.04, sat: 0.2 };
        case 'error':
          return { spin: 0.4, twinkle: 2, spoke: 2, pulse: 0.3, sat: 1 };
        default: // idle
          return { spin: 0.18, twinkle: 1, spoke: 0.8, pulse: 0.12, sat: 1 };
      }
    };

    const desat = (c: number[], sat: number, errorFlash: number) => {
      if (sat >= 1 && errorFlash === 0) return c;
      // toward grey-amber for offline; toward red for error
      const grey = (c[0] + c[1] + c[2]) / 3;
      let out = [
        c[0] * sat + grey * (1 - sat) * 1.1,
        c[1] * sat + grey * (1 - sat) * 0.8,
        c[2] * sat + grey * (1 - sat) * 0.5,
      ];
      if (errorFlash > 0) {
        out = [
          Math.min(255, out[0] + 120 * errorFlash),
          out[1] * (1 - 0.5 * errorFlash),
          out[2] * (1 - 0.6 * errorFlash),
        ];
      }
      return out;
    };

    const draw = () => {
      const s = stateRef.current;
      const p = params(s);
      t += reduce ? 0 : 0.016;
      const errorFlash =
        s === 'error' ? Math.max(0, Math.sin(t * 6)) * 0.8 : 0;
      const breathe = 1 + Math.sin(t * (s === 'speaking' ? 7 : 1.6)) * p.pulse;

      ctx.clearRect(0, 0, size, size);
      ctx.globalCompositeOperation = 'lighter';

      // 1. Radial glow / bloom behind sphere
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.15);
      const gc = desat(CORE.orange, p.sat, errorFlash);
      glow.addColorStop(0, rgba(desat(CORE.amber, p.sat, errorFlash), 0.35 * breathe));
      glow.addColorStop(0.4, rgba(gc, 0.16));
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Faint darker limb on one side (spherical terminator)
      ctx.globalCompositeOperation = 'source-over';
      const limb = ctx.createRadialGradient(
        cx - R * 0.35,
        cy - R * 0.3,
        R * 0.2,
        cx,
        cy,
        R,
      );
      limb.addColorStop(0, 'rgba(0,0,0,0)');
      limb.addColorStop(1, 'rgba(0,0,0,0.45)');
      ctx.fillStyle = limb;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';

      const rot = t * p.spin;

      // 2. Radial spokes (dendrites)
      for (const sp of spokes) {
        const flick =
          0.55 + Math.sin(t * p.spoke * 2 + sp.flick) * 0.45;
        const a = sp.a + rot * 0.3;
        const x2 = cx + Math.cos(a) * R * sp.len;
        const y2 = cy + Math.sin(a) * R * sp.len * 0.92;
        const grad = ctx.createLinearGradient(cx, cy, x2, y2);
        grad.addColorStop(0, rgba(desat(CORE.gold, p.sat, errorFlash), 0.5 * flick));
        grad.addColorStop(1, rgba(desat(CORE.ember, p.sat, errorFlash), 0));
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // 3. Node / particle field mapped to sphere
      for (const n of nodes) {
        const a = n.a + rot;
        // fake sphere projection: y compressed slightly + inward brighten
        const px = cx + Math.cos(a) * n.r * R;
        const py = cy + Math.sin(a) * n.r * R * 0.94;
        const tw =
          n.base *
          (0.55 + Math.sin(t * p.twinkle + n.phase) * 0.45);
        const inward = 1 - n.r * 0.5;
        const alpha = Math.min(1, tw * inward);
        const col =
          n.r < 0.3
            ? CORE.gold
            : n.r < 0.6
              ? CORE.amber
              : CORE.orange;
        ctx.fillStyle = rgba(desat(col, p.sat, errorFlash), alpha);
        const rad = n.r < 0.3 ? 1.6 : 1.1;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Hot vortex core
      const coreR = R * 0.22 * breathe;
      const hot = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR);
      hot.addColorStop(0, rgba(desat(CORE.hot, p.sat, errorFlash), 0.95));
      hot.addColorStop(0.35, rgba(desat(CORE.gold, p.sat, errorFlash), 0.85));
      hot.addColorStop(0.7, rgba(desat(CORE.amber, p.sat, errorFlash), 0.4));
      hot.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hot;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.fill();

      // tiny spinning spiral arm on the core
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * (p.spin * 4 + 0.4));
      ctx.strokeStyle = rgba(desat(CORE.hot, p.sat, errorFlash), 0.6);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let k = 0; k < 40; k++) {
        const ang = k * 0.4;
        const rr = k * 0.09;
        const x = Math.cos(ang) * rr;
        const y = Math.sin(ang) * rr;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      if (!reduce) raf = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(raf);
  }, [size]);

  const arcClass = `${styles.arcs} ${styles['arc_' + state] ?? ''}`;

  return (
    <div className={styles.wrap} style={{ width: size, height: size }}>
      <canvas ref={canvasRef} className={styles.canvas} />
      {/* Orbital ring arcs (partial rings) — CSS overlay */}
      <svg className={arcClass} viewBox="0 0 100 100" aria-hidden="true">
        <circle
          className={styles.arcA}
          cx="50"
          cy="50"
          r="47"
          pathLength={100}
        />
        <circle
          className={styles.arcB}
          cx="50"
          cy="50"
          r="42"
          pathLength={100}
        />
      </svg>
      {state === 'speaking' && (
        <div className={styles.eq} aria-hidden="true">
          {Array.from({ length: 24 }).map((_, i) => (
            <span key={i} style={{ ['--i' as string]: i }} />
          ))}
        </div>
      )}
    </div>
  );
}
