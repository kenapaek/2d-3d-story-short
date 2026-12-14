import * as THREE from "three";

export const NOINK = "NOINK";

export const LOOK = {
  night: {
    sky: "#151a30",
    fog: "#1d2442",
    keyColor: "#ffdca8",
    keyInt: 1.55,
    rimColor: "#6da8ff",
    rimInt: 0.9,
    fillColor: "#3a3556",
    fillInt: 0.65,
    sat: 1.15,
  },
  day: {
    sky: "#73c2fb",
    fog: "#a6dcff",
    keyColor: "#fff1d0",
    keyInt: 2.1,
    rimColor: "#89c9ff",
    rimInt: 0.85,
    fillColor: "#ffe0b2",
    fillInt: 0.75,
    sat: 1.24,
  },
  golden: {
    sky: "#f7a45c",
    fog: "#f5be8a",
    keyColor: "#ffd08a",
    keyInt: 2.0,
    rimColor: "#7ea8f8",
    rimInt: 0.75,
    fillColor: "#ffb884",
    fillInt: 0.8,
    sat: 1.22,
  },
} as const;

let cachedRamp: THREE.DataTexture | null = null;
export function getToonRamp(): THREE.DataTexture {
  if (cachedRamp) return cachedRamp;
  // 3-band crisp cel shading ramp
  const data = new Uint8Array([
    105, 105, 105, 255,
    190, 190, 190, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedRamp = tex;
  return tex;
}

export function toonMat(
  color: string | number,
  opts?: { map?: THREE.Texture | null; emissive?: string | number; emissiveIntensity?: number }
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonRamp(),
    map: opts?.map ?? null,
    emissive: opts?.emissive ?? 0x000000,
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
  });
}

export function inkOutlineMat(color = "#1b1424"): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    side: THREE.BackSide,
  });
}

export function addInkHull(mesh: THREE.Mesh, thickness = 1.035, color = "#1b1424"): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh);
  const hull = new THREE.Mesh(mesh.geometry, inkOutlineMat(color));
  hull.scale.setScalar(thickness);
  hull.userData[NOINK] = true;
  g.add(hull);
  return g;
}

export interface InkPassHandle {
  dispose?: () => void;
}

export function createInkPass(): InkPassHandle {
  return {
    dispose: () => {
      // No-op safe handle for CPU SwiftShader compatibility
    },
  };
}
