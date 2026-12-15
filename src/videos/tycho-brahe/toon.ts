import * as THREE from "three";

export const INK_COLOR = "#14141c";

let cachedRamp: THREE.DataTexture | null = null;

/** 3-band crisp cel-shading gradient map for MeshToonMaterial. */
export function getToonRamp(): THREE.DataTexture {
  if (cachedRamp) return cachedRamp;
  const data = new Uint8Array([
    110, 110, 110, 255,
    192, 192, 192, 255,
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
