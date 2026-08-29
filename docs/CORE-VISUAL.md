# JARVIS Core — Central "Brain" Visual Reference (AUTHORITATIVE)

The user supplied a reference image for the CENTER core ("the brain of JARVIS").
Build the central visualization to match THIS, not a plain cyan ring.

## The reference
A glowing **fiery orange / amber / gold energy sphere** on a near-black background —
looks like a neural map or a city seen from orbit at night, wrapped onto a globe.

Key visual elements to reproduce (animated):
1. **Bright hot core** at center — a small intense white-gold spiral/vortex, the brightest point.
2. **Radial spokes** — thin bright lines emanating from the core outward toward the rim,
   like spokes / dendrites of a neuron.
3. **Particle clusters / nodes** — many small glowing dots and clumps scattered across the
   sphere surface (like city lights / a starfield mapped to a globe). Denser near paths.
4. **Spherical shading** — the whole thing reads as a 3D sphere: brighter toward center,
   the outer edge implies curvature. A faint darker limb/terminator on one side.
5. **Concentric orbital ring arcs** — a couple of thin bright arc segments sweeping around
   the outside of the sphere (partial rings, not full circles), suggesting orbiting HUD rings.
6. **Radial glow** — soft orange bloom/halo behind the sphere fading into black.

## Palette (CENTER ONLY)
- Core white-hot: `#fff7e6` / `#ffd27f`
- Primary amber: `#ff9d2f`
- Deep orange: `#ff6a00`
- Ember red-orange edge: `#c2410c`
- Background: near-black `#050505` with a radial `#1a0d00` bloom.

The surrounding dashboard panels stay dark-navy with **cyan** borders/accents (per spec).
Only the central core uses this warm amber/orange energy palette. The contrast
(cyan HUD frame around a warm energy brain) is intentional and looks great.

## Animation by assistant state
- **idle**: slow overall rotation of the ring arcs + gentle breathing pulse of the core glow; particles twinkle faintly.
- **listening**: particles shimmer faster; a subtle expanding pulse ripple from center.
- **thinking**: ring arcs rotate faster; radial spokes flicker/redraw; core spiral spins.
- **speaking**: core brightness pulses in a waveform rhythm; equalizer-style radial bars around the rim react.
- **offline**: desaturate to dim grey-amber, slow everything down, lower opacity.
- **error**: brief red-shift flashes.

## Implementation guidance
- SVG + CSS animation, or `<canvas>` for the particle field — either is fine.
- Canvas is recommended for the particle/node field (hundreds of dots) + radial spokes;
  overlay SVG/CSS ring arcs and glow on top. Keep it smooth (requestAnimationFrame, ~30-60fps)
  and restrained — no seizure-inducing strobe. Respect `prefers-reduced-motion`.
- Below the core: label `J.A.R.V.I.S` and a status line `● Listening for wake word...`
  driven by assistant state.
