import * as THREE from "three";

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const c = clamp(t);
  return c * c * (3 - 2 * c);
};
export const smoother = (t: number) => {
  const c = clamp(t);
  return c * c * c * (c * (c * 6 - 15) + 10);
};
export const easeOut = (t: number) => {
  const c = clamp(t);
  return 1 - (1 - c) * (1 - c) * (1 - c);
};
export const back = (t: number, s = 1.70158) => {
  const c = clamp(t) - 1;
  return 1 + c * c * ((s + 1) * c + s);
};
export const spring = (t: number) => {
  const c = clamp(t);
  return 1 - Math.exp(-6 * c) * Math.cos(c * Math.PI * 3.5);
};

export type V3 = [number, number, number];

export type CamKey = {
  f: number;
  pos: V3;
  look: V3;
  roll?: number; // degrees
  ease?: "smooth" | "smoother" | "out" | "linear";
  via?: V3; // optional Catmull-Rom midpoint for curved 3D camera arcs
};

export type Kick = {
  f: number;
  amp: number;
  dur?: number;
};

const v3lerp = (a: V3, b: V3, t: number): V3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

const catmull = (p0: V3, p1: V3, p2: V3, t: number): V3 => {
  // Quadratic Bezier / smooth via-point arc
  const u = 1 - t;
  return [
    u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
    u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
    u * u * p0[2] + 2 * u * t * p1[2] + t * t * p2[2],
  ];
};

export function camFromKeys(
  keys: CamKey[],
  f: number,
  opts?: { kicks?: Kick[] }
): { pos: V3; look: V3; roll: number } {
  if (keys.length === 0) return { pos: [0, 2, 6], look: [0, 1.2, 0], roll: 0 };
  if (f <= keys[0].f) {
    return { pos: [...keys[0].pos], look: [...keys[0].look], roll: keys[0].roll ?? 0 };
  }
  const last = keys[keys.length - 1];
  if (f >= last.f) {
    return { pos: [...last.pos], look: [...last.look], roll: last.roll ?? 0 };
  }

  let idx = 0;
  for (let i = 0; i < keys.length - 1; i++) {
    if (f >= keys[i].f && f <= keys[i + 1].f) {
      idx = i;
      break;
    }
  }
  const k0 = keys[idx];
  const k1 = keys[idx + 1];
  const raw = (f - k0.f) / Math.max(1, k1.f - k0.f);
  const mode = k1.ease ?? "smoother";
  const t =
    mode === "linear" ? raw : mode === "out" ? easeOut(raw) : mode === "smooth" ? smooth(raw) : smoother(raw);

  const pos = k1.via ? catmull(k0.pos, k1.via, k1.pos, t) : v3lerp(k0.pos, k1.pos, t);
  const look = v3lerp(k0.look, k1.look, t);
  let roll = lerp(k0.roll ?? 0, k1.roll ?? 0, t);

  if (opts?.kicks) {
    for (const k of opts.kicks) {
      const dt = f - k.f;
      const dur = k.dur ?? 8;
      if (dt >= 0 && dt < dur) {
        const decay = 1 - dt / dur;
        const osc = Math.sin(dt * 2.4) * k.amp * decay;
        pos[0] += osc * 0.6;
        pos[1] += osc * 0.4;
        roll += osc * 2.5;
      }
    }
  }

  return { pos, look, roll: THREE.MathUtils.degToRad(roll) };
}

/** Buoyant idle bounce + subtle squash-and-stretch so characters never freeze */
export function idle(f: number, seed = 0, amp = 0.035): { dy: number; sx: number; sy: number; tilt: number } {
  const ph = f * 0.14 + seed * 1.9;
  const s = Math.sin(ph);
  const dy = (s * 0.5 + 0.5) * amp;
  const stretch = s * 0.025;
  return {
    dy,
    sx: 1 - stretch * 0.6,
    sy: 1 + stretch,
    tilt: Math.sin(ph * 0.5 + 0.7) * 0.025,
  };
}

/** Periodic natural blink (returns 0..1) */
export function blinkAt(f: number, seed = 0): number {
  const period = 95 + (Math.abs(seed * 29) % 45);
  const m = (f + Math.abs(seed * 17)) % period;
  if (m < 4) return Math.sin((m / 4) * Math.PI);
  return 0;
}

/** Walk cycle helper */
export function walk(f: number, f0: number, f1: number, x0: number, x1: number) {
  const t = clamp((f - f0) / Math.max(1, f1 - f0));
  const x = lerp(x0, x1, smooth(t));
  const active = f >= f0 && f <= f1;
  const phase = active ? (f - f0) * 0.35 : 0;
  const bob = active ? Math.abs(Math.sin(phase)) * 0.06 : 0;
  return { x, bob, phase, active };
}
