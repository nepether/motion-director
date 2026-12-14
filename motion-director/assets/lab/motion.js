// Motion tokens. Pieces import from /lab/motion.js; no inline easing or duration numbers.
export const BEZIER = {
  enter: [0.16, 1, 0.3, 1],    // ease-out-expo: text and logo reveals
  premium: [0.22, 1, 0.36, 1], // ease-out-quint: premium entrances
  move: [0.76, 0, 0.24, 1],    // ease-in-out-quart: moves and camera pushes
  exit: [0.7, 0, 0.84, 0],     // ease-in-expo: fast exits
  pop: [0.34, 1.56, 0.64, 1],  // ease-out-back: playful overshoot
};
export const EASE = Object.fromEntries(Object.entries(BEZIER).map(([k, v]) => [k, `cubic-bezier(${v.join(', ')})`]));
export const MS = { feedback: 150, move: 400, hero: 750, exit: 320 }; // exit at 80% of a move; 50-60% only for snappy
export const STAGGER = { letter: 30, word: 90, item: 60 };

// Cubic-bezier as a pure function: bezier(BEZIER.enter)(u) for u in 0..1.
export function bezier([x1, y1, x2, y2]) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (s) => ((ax * s + bx) * s + cx) * s, Y = (s) => ((ay * s + by) * s + cy) * s;
  const dX = (s) => (3 * ax * s + 2 * bx) * s + cx;
  return (u) => {
    if (u <= 0) return 0; if (u >= 1) return 1;
    let s = u;
    for (let i = 0; i < 8; i++) { const d = dX(s); if (Math.abs(d) < 1e-6) break; s -= (X(s) - u) / d; }
    let lo = 0, hi = 1; s = Math.min(1, Math.max(0, s));
    for (let i = 0; i < 20 && Math.abs(X(s) - u) > 1e-6; i++) { if (X(s) < u) lo = s; else hi = s; s = (lo + hi) / 2; }
    return Y(s);
  };
}
export const ease = Object.fromEntries(Object.entries(BEZIER).map(([k, v]) => [k, bezier(v)]));

// Progress of a segment: 0 before start, 1 after start + dur, eased in between.
export const seg = (t, start, dur, fn = ease.move) => fn(Math.min(1, Math.max(0, (t - start) / dur)));

// Damping ratio from any library's numbers (stiffness k, damping d, mass m). 1 = no bounce.
export const dampingRatio = (k, d, m = 1) => d / (2 * Math.sqrt(k * m));

// A spring as a pure function of time, 0 -> 1. zeta: 1 none, 0.7-0.85 premium, 0.4-0.6 playful. f in Hz.
export function spring(t, zeta = 0.7, f = 2) {
  if (t <= 0) return 0;
  const w = 2 * Math.PI * f;
  if (zeta >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const wd = w * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + (zeta * w / wd) * Math.sin(wd * t));
}

// The same spring written as duration (s) and bounce (0 none .. 1), the way to choose one by feel:
// bounce 0.15 a hint, 0.3 clearly bouncy (product UI caps here), 0.6 a toy.
export const bounceSpring = (t, duration = 0.5, bounce = 0) => spring(t, 1 - Math.min(Math.max(bounce, 0), 0.99), 1 / duration);

// Beat grid: the frame of beat n, computed from time and rounded per beat (never accumulated).
export const beatFrame = (n, bpm, fps, offsetFrames = 0) => offsetFrames + Math.round((n * 60 / bpm) * fps);

// Seeded random (mulberry32). rand = seeded(42); rand() -> 0..1, same sequence every run.
export function seeded(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Loop helpers: phase 0..1 over the loop, and noise that returns to its start (sampled on a circle).
export const phase = (t, duration) => ((t % duration) + duration) % duration / duration;
export function loopNoise(t, duration, seed = 1, radius = 1) {
  const a = phase(t, duration) * 2 * Math.PI, x = Math.cos(a) * radius + seed * 17.3, y = Math.sin(a) * radius - seed * 9.1;
  // Smooth value noise on a 2D lattice, -1..1.
  const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, sm = (v) => v * v * (3 - 2 * v);
  const u = sm(xf), v = sm(yf);
  return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
}
