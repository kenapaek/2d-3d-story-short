import * as THREE from "three";

export const INK_COLOR = "#14141c";

let cachedRamp: THREE.DataTexture | null = null;

export function getToonRamp(): THREE.DataTexture {
  if (cachedRamp) return cachedRamp;
  const data = new Uint8Array([
    108, 108, 114, 255,
    196, 196, 200, 255,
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
