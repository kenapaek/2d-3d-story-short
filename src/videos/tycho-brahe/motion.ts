import * as THREE from "three";

export interface CamKey {
  f: number;
  pos: [number, number, number];
  look: [number, number, number];
  ease?: "smooth" | "easeOut" | "linear";
  via?: [number, number, number];
  fov?: number;
}

export interface CamKick {
  f: number;
  dur: number;
  amp: [number, number, number];
}

export const clamp01 = (t: number): number => Math.max(0, Math.min(1, t));

export const smootherstep = (t: number): number => {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

export const easeOutCubic = (t: number): number => {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
};

export const easeInOutQuad = (t: number): number => {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};

function interpEase(t: number, mode: CamKey["ease"]): number {
  if (mode === "linear") return clamp01(t);
  if (mode === "easeOut") return easeOutCubic(t);
  return smootherstep(t);
}

export function camFromKeys(
  keys: CamKey[],
  f: number,
  opts?: { kicks?: CamKick[] }
): { pos: THREE.Vector3; look: THREE.Vector3; fov: number } {
  if (keys.length === 0) {
    return {
      pos: new THREE.Vector3(0, 2, 8),
      look: new THREE.Vector3(0, 1.5, 0),
      fov: 42,
    };
  }
  if (f <= keys[0].f) {
    return {
      pos: new THREE.Vector3(...keys[0].pos),
      look: new THREE.Vector3(...keys[0].look),
      fov: keys[0].fov ?? 42,
    };
  }
  const last = keys[keys.length - 1];
  if (f >= last.f) {
    return {
      pos: new THREE.Vector3(...last.pos),
      look: new THREE.Vector3(...last.look),
      fov: last.fov ?? 42,
    };
  }

  let idx = 0;
  for (let i = 0; i < keys.length - 1; i++) {
    if (f >= keys[i].f && f <= keys[i + 1].f) {
      idx = i;
      break;
    }
  }
  const a = keys[idx];
  const b = keys[idx + 1];
  const span = Math.max(1, b.f - a.f);
  const u = interpEase((f - a.f) / span, b.ease ?? "smooth");

  let pos: THREE.Vector3;
  if (b.via) {
    // Quadratic Bezier arc through midpoint `via`
    const p0 = new THREE.Vector3(...a.pos);
    const p1 = new THREE.Vector3(...b.via);
    const p2 = new THREE.Vector3(...b.pos);
    const inv = 1 - u;
    pos = new THREE.Vector3()
      .addScaledVector(p0, inv * inv)
      .addScaledVector(p1, 2 * inv * u)
      .addScaledVector(p2, u * u);
  } else {
    pos = new THREE.Vector3(...a.pos).lerp(new THREE.Vector3(...b.pos), u);
  }

  const look = new THREE.Vector3(...a.look).lerp(new THREE.Vector3(...b.look), u);
  const fov = THREE.MathUtils.lerp(a.fov ?? 42, b.fov ?? 42, u);

  if (opts?.kicks) {
    for (const k of opts.kicks) {
      if (f >= k.f && f <= k.f + k.dur) {
        const t = (f - k.f) / k.dur;
        const env = Math.sin(t * Math.PI) * (1 - t * 0.4);
        const osc = Math.sin(t * Math.PI * 5);
        pos.x += k.amp[0] * env * osc;
        pos.y += k.amp[1] * env * Math.abs(osc);
        pos.z += k.amp[2] * env * osc;
      }
    }
  }

  return { pos, look, fov };
}

export function idle(f: number, seed = 0): {
  bob: number;
  tilt: number;
  sx: number;
  sy: number;
} {
  const t = f * 0.11 + seed * 2.17;
  const bob = Math.sin(t) * 0.045;
  const tilt = Math.sin(t * 0.7 + 0.8) * 0.03;
  const stretch = Math.sin(t) * 0.025;
  return {
    bob,
    tilt,
    sx: 1 - stretch * 0.6,
    sy: 1 + stretch,
  };
}

export function blinkAt(f: number, blinkFrames: number[]): number {
  for (const bf of blinkFrames) {
    const d = Math.abs(f - bf);
    if (d <= 2.5) {
      return Math.max(0.08, d / 2.5);
    }
  }
  return 1;
}
