import * as THREE from "three";

export interface CamKey {
  f: number;
  pos: [number, number, number];
  look: [number, number, number];
  ease?: "smooth" | "easeOut" | "easeIn" | "linear";
  via?: [number, number, number];
  fov?: number;
}

export interface CamKick {
  f: number;
  dur: number;
  amp: [number, number, number];
}

export const clamp01 = (t: number): number => Math.max(0, Math.min(1, t));

export const smoothstep = (t: number): number => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

export const smootherstep = (t: number): number => {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

export const easeOutCubic = (t: number): number => {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
};

export const easeInQuad = (t: number): number => {
  const x = clamp01(t);
  return x * x;
};

export const easeInOutQuad = (t: number): number => {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};

export const easeOutBack = (t: number, s = 1.70158): number => {
  const x = clamp01(t) - 1;
  return 1 + (s + 1) * x * x * x + s * x * x;
};

/** Damped spring squash/stretch factor after impact at frame f0 (dt in seconds). */
export function impactSquash(f: number, f0: number, amp = 0.14): number {
  if (f < f0) return 1;
  const dt = (f - f0) / 30;
  if (dt > 0.6) return 1;
  return 1 - Math.exp(-10 * dt) * Math.cos(22 * dt) * amp;
}

/** Range progress [0..1] across [f0, f1] with chosen ease. */
export function segProgress(
  f: number,
  f0: number,
  f1: number,
  ease: "smooth" | "easeOut" | "easeIn" | "easeOutBack" | "linear" = "smooth"
): number {
  const t = clamp01((f - f0) / Math.max(1, f1 - f0));
  if (ease === "linear") return t;
  if (ease === "easeOut") return easeOutCubic(t);
  if (ease === "easeIn") return easeInQuad(t);
  if (ease === "easeOutBack") return easeOutBack(t);
  return smoothstep(t);
}

function interpEase(t: number, mode: CamKey["ease"]): number {
  if (mode === "linear") return clamp01(t);
  if (mode === "easeOut") return easeOutCubic(t);
  if (mode === "easeIn") return easeInQuad(t);
  return smoothstep(t);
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
      fov: 45,
    };
  }
  if (f <= keys[0].f) {
    return {
      pos: new THREE.Vector3(...keys[0].pos),
      look: new THREE.Vector3(...keys[0].look),
      fov: keys[0].fov ?? 45,
    };
  }
  const last = keys[keys.length - 1];
  if (f >= last.f) {
    return {
      pos: new THREE.Vector3(...last.pos),
      look: new THREE.Vector3(...last.look),
      fov: last.fov ?? 45,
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
  const fov = THREE.MathUtils.lerp(a.fov ?? 45, b.fov ?? 45, u);

  if (opts?.kicks) {
    for (const k of opts.kicks) {
      if (f >= k.f && f <= k.f + k.dur) {
        const dt = (f - k.f) / 30;
        const decay = Math.exp(-14 * dt) * Math.sin(55 * dt);
        pos.x += k.amp[0] * decay;
        pos.y += k.amp[1] * Math.abs(decay);
        pos.z += k.amp[2] * decay;
      }
    }
  }

  return { pos, look, fov };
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
