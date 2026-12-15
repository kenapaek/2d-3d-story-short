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

export const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp01((x - edge0) / Math.max(1e-5, edge1 - edge0));
  return t * t * (3 - 2 * t);
};

export const smootherstep = (t: number): number => {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

export const easeOutCubic = (t: number): number => {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
};

export const easeOutBack = (t: number): number => {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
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
      pos: new THREE.Vector3(0, 2, 6.2),
      look: new THREE.Vector3(0, 1.35, 0),
      fov: 46,
    };
  }
  let pos: THREE.Vector3;
  let look: THREE.Vector3;
  let fov: number;

  if (f <= keys[0].f) {
    pos = new THREE.Vector3(...keys[0].pos);
    look = new THREE.Vector3(...keys[0].look);
    fov = keys[0].fov ?? 46;
  } else {
    const last = keys[keys.length - 1];
    if (f >= last.f) {
      pos = new THREE.Vector3(...last.pos);
      look = new THREE.Vector3(...last.look);
      fov = last.fov ?? 46;
    } else {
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
      look = new THREE.Vector3(...a.look).lerp(new THREE.Vector3(...b.look), u);
      fov = THREE.MathUtils.lerp(a.fov ?? 46, b.fov ?? 46, u);
    }
  }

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

export function blinkAt(f: number, blinkFrames: number[]): number {
  for (const bf of blinkFrames) {
    const d = Math.abs(f - bf);
    if (d <= 2.5) {
      return Math.max(0.08, d / 2.5);
    }
  }
  return 1;
}

/**
 * Syncs world X translation with step-by-step stride cycles so each step surges forward cleanly
 * and plants firmly on the stance foot without ice-skating.
 */
export function stepWalk(
  startX: number,
  endX: number,
  frame: number,
  f0: number,
  f1: number,
  steps: number
): { x: number; phase: number; walking: boolean } {
  if (frame <= f0) return { x: startX, phase: 0, walking: false };
  if (frame >= f1) return { x: endX, phase: 0, walking: false };
  const t = clamp01((frame - f0) / Math.max(1, f1 - f0));
  const totalPhase = t * steps * Math.PI;
  // Each half-stride (pi) pushes forward with an ease pulse
  const stepIndex = Math.floor(t * steps);
  const localT = t * steps - stepIndex;
  const surged = (stepIndex + smoothstep(0.08, 0.92, localT)) / steps;
  return {
    x: THREE.MathUtils.lerp(startX, endX, surged),
    phase: totalPhase,
    walking: true,
  };
}

/**
 * Anticipation -> snap arm curve (0.16s = ~5 frames anticipation dip before easeOutBack snap).
 */
export function gestureSnap(frame: number, triggerFrame: number, rest = 0.15, target = 1.25): number {
  const dt = frame - triggerFrame;
  if (dt < -5) return rest;
  if (dt < 0) {
    // 5-frame anticipation dip
    const u = (dt + 5) / 5;
    return rest - 0.18 * Math.sin(u * Math.PI * 0.5);
  }
  if (dt < 10) {
    const u = easeOutBack(dt / 10);
    return THREE.MathUtils.lerp(rest - 0.18, target, u);
  }
  return target;
}

/**
 * Landing squash & rebound on impact frame.
 */
export function impactSquash(frame: number, impactFrame: number, strength = 0.18): { sx: number; sy: number } {
  const dt = frame - impactFrame;
  if (dt < 0 || dt > 12) return { sx: 1, sy: 1 };
  const u = dt / 12;
  const wave = Math.sin(u * Math.PI * 2) * (1 - u);
  return {
    sx: 1 + strength * wave,
    sy: 1 - strength * wave,
  };
}
