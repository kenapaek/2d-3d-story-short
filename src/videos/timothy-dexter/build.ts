import * as THREE from "three";
import { NOINK } from "./ink";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import {
  CLOUD_DAY,
  CLOUD_GOLD,
  beamHD,
  cloudHD,
  cobbleHD,
  ctex,
  facadeHD,
  grassHD,
  planksHD,
  rep,
  rng,
  roofHD,
  stoneHD,
  waterFar,
  waterNear,
} from "./paint";
import { CHAR, TONE, twoTone, untone } from "./shade";
import { WorldState } from "./story";

export type Kit = {
  cobble: THREE.Texture;
  planks: THREE.Texture;
  beam: THREE.Texture;
  stone: THREE.Texture;
  grass: THREE.Texture;
  roofRed: THREE.Texture;
  roofSlate: THREE.Texture;
  facade1: THREE.Texture;
  facade2: THREE.Texture;
  waterN: THREE.Texture;
  waterF: THREE.Texture;
  clouds: THREE.Texture[];
};

export async function loadKit(): Promise<Kit> {
  return {
    cobble: rep(cobbleHD(), 6, 4),
    planks: rep(planksHD(), 4, 2),
    beam: rep(beamHD(), 2, 1),
    stone: rep(stoneHD(), 3, 2),
    grass: rep(grassHD(), 8, 8),
    roofRed: rep(roofHD("#b84b39"), 3, 2),
    roofSlate: rep(roofHD("#4b5a6e", true), 3, 2),
    facade1: facadeHD("fac1", 8, 6, { wall: "#f2e6d0", shutter: "#356859", door: true, timber: true }),
    facade2: facadeHD("fac2", 7, 5, { wall: "#e8d2b8", shutter: "#9c4338", door: true, brick: true }),
    waterN: rep(waterNear(), 10, 4),
    waterF: rep(waterFar(), 6, 3),
    clouds: [cloudHD(1, CLOUD_DAY), cloudHD(2, CLOUD_DAY), cloudHD(3, CLOUD_GOLD)],
  };
}

function makeSignTex(title: string, bg: string, fg: string, border = "#241726"): THREE.CanvasTexture {
  return ctex(`sign_${title}_${bg}`, 512, 256, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = border;
    g.lineWidth = 14;
    g.strokeRect(10, 10, 492, 236);
    g.fillStyle = fg;
    g.font = "900 54px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(title, 256, 128, 460);
  });
}

function mat(col: THREE.ColorRepresentation, map?: THREE.Texture, liftK = 1): THREE.MeshLambertMaterial {
  return twoTone(new THREE.MeshLambertMaterial({ color: col, map: map ?? null }), liftK);
}

function box(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  m: THREE.Material,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export type BuiltWorld = {
  root: THREE.Group;
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  rim: THREE.DirectionalLight;
  skyMat: THREE.ShaderMaterial;
  waterMat: THREE.MeshLambertMaterial;
  shipGroup: THREE.Group;
  cauldronSteam: THREE.Group;
  coinGroup: THREE.Group;
  priceBoard: THREE.Group;
  mansionBanner: THREE.Mesh;
  applyLight: (light: "day" | "golden", cam: THREE.PerspectiveCamera) => void;
  updateWorld: (w: WorldState, f: number) => void;
};

export function buildWorld(kit: Kit): BuiltWorld {
  const root = new THREE.Group();

  // --- Lights (3-point: warm key sun + cool sky rim + warm bounce hemi) ---
  const sun = new THREE.DirectionalLight("#fff3e0", 2.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 140;
  sun.shadow.camera.left = -28;
  sun.shadow.camera.right = 28;
  sun.shadow.camera.top = 28;
  sun.shadow.camera.bottom = -28;
  root.add(sun);
  root.add(sun.target);

  const hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
  root.add(hemi);

  const rim = new THREE.DirectionalLight("#a8d0ff", 0.65);
  rim.position.set(-20, 18, -25);
  root.add(rim);

  // --- Sky dome (NOINK layer) ---
  const skyGeo = new THREE.SphereGeometry(520, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: untone("#3373cc") },
      uMid: { value: untone("#6a9fe0") },
      uHor: { value: untone("#b8d0ec") },
    },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vW; uniform vec3 uTop, uMid, uHor;
      void main(){
        float h = clamp(normalize(vW).y, 0.0, 1.0);
        vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.18, h));
        col = mix(col, uTop, smoothstep(0.18, 0.65, h));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.layers.set(NOINK);
  root.add(sky);

  // --- Clouds (NOINK) ---
  const r = rng(1747);
  for (let i = 0; i < 14; i++) {
    const cm = new THREE.MeshBasicMaterial({
      map: kit.clouds[i % 2],
      transparent: true,
      depthWrite: false,
      opacity: 0.92,
    });
    const cl = new THREE.Mesh(new THREE.PlaneGeometry(24 + r() * 14, 12 + r() * 6), cm);
    cl.position.set(-70 + i * 12 + r() * 6, 20 + r() * 12, -75 - r() * 45);
    cl.layers.set(NOINK);
    root.add(cl);
  }

  // --- Ocean Water Plane (z = -18 to z = 2.0, clearly visible behind quay) ---
  const waterMat = mat("#2bb8c9", undefined, 1.25);
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(220, 26), waterMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(0, -0.18, -11);
  ocean.receiveShadow = true;
  root.add(ocean);

  // Far ocean strip
  const oceanFar = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 140),
    mat("#1c8fc4", undefined, 1.15)
  );
  oceanFar.rotation.x = -Math.PI / 2;
  oceanFar.position.set(0, -0.22, -92);
  root.add(oceanFar);

  // --- Distant Hills & Snow-capped Mountains (behind ocean) ---
  const hillMat = mat("#5b8c5a", undefined, 0.8);
  const mtnMat = mat("#6f7d8c", undefined, 0.8);
  const snowMat = mat("#f2f6fa", undefined, 0.9);
  for (let i = 0; i < 9; i++) {
    const hx = -90 + i * 24 + (r() - 0.5) * 8;
    const hz = -68 - r() * 25;
    const hr = 16 + r() * 12;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(hr, 18, 12), hillMat);
    hill.scale.set(1.4, 0.55, 1.0);
    hill.position.set(hx, -2, hz);
    root.add(hill);
  }
  for (let i = 0; i < 6; i++) {
    const mx = -80 + i * 32;
    const mz = -110 - r() * 20;
    const mh = 28 + r() * 14;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(18, mh, 7), mtnMat);
    cone.position.set(mx, mh * 0.42, mz);
    root.add(cone);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(6.5, mh * 0.36, 7), snowMat);
    cap.position.set(mx, mh * 0.74, mz);
    root.add(cap);
  }

  // ============================================================
  // ZONE 1: NEW ENGLAND HARBOUR QUAY (x = -12..12, z = 1.5..13)
  // ============================================================
  const quayGroup = new THREE.Group();
  root.add(quayGroup);
  const cobbleMat = mat("#ffffff", kit.cobble);
  const plankMat = mat("#ffffff", kit.planks);
  const beamMat = mat("#ffffff", kit.beam);
  const stoneMat = mat("#ffffff", kit.stone);

  // Cobble quay deck (stops cleanly at z = 1.5 so water is visible behind!)
  box(quayGroup, 26, 0.9, 12, cobbleMat, 0, -0.45, 7.5);
  // Timber dock edge & pilings
  box(quayGroup, 26, 0.35, 1.4, plankMat, 0, 0.05, 1.6);
  for (let px = -11; px <= 11; px += 2.75) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.45, 10), beamMat);
    post.position.set(px, 0.35, 1.15);
    post.castShadow = true;
    quayGroup.add(post);
  }
  // Harbour warehouses (left & right background framing)
  const wh1 = new THREE.Group();
  wh1.position.set(-7.5, 0, 6.2);
  box(wh1, 4.8, 3.6, 4.2, mat("#ffffff", kit.facade1), 0, 1.8, 0);
  const roof1 = new THREE.Mesh(new THREE.ConeGeometry(3.8, 2.1, 4), mat("#ffffff", kit.roofRed));
  roof1.position.set(0, 4.65, 0);
  roof1.rotation.y = Math.PI / 4;
  roof1.castShadow = true;
  wh1.add(roof1);
  quayGroup.add(wh1);

  const wh2 = new THREE.Group();
  wh2.position.set(7.8, 0, 6.5);
  box(wh2, 4.4, 3.2, 4.0, mat("#ffffff", kit.facade2), 0, 1.6, 0);
  const roof2 = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.9, 4), mat("#ffffff", kit.roofSlate));
  roof2.position.set(0, 4.15, 0);
  roof2.rotation.y = Math.PI / 4;
  roof2.castShadow = true;
  wh2.add(roof2);
  quayGroup.add(wh2);

  // Crates & ledger table for Shot 1 & Shot 3
  box(quayGroup, 1.1, 0.75, 0.75, plankMat, -0.8, 0.375, 3.8);
  box(quayGroup, 0.85, 0.85, 0.85, plankMat, 0.25, 0.425, 2.8);
  box(quayGroup, 0.7, 0.55, 0.7, plankMat, -2.1, 0.275, 3.4);
  // Ledger paper on table
  box(quayGroup, 0.55, 0.04, 0.4, mat("#f9f2dc"), -0.8, 0.77, 3.8, 0, 0.15, 0);

  // ============================================================
  // TALL WOODEN SHIP (sails from harbour x=2.5 -> Caribbean x=28)
  // ============================================================
  const shipGroup = new THREE.Group();
  shipGroup.position.set(3.2, 0.0, -2.5);
  root.add(shipGroup);
  box(shipGroup, 5.2, 1.2, 1.8, beamMat, 0, 0.4, 0);
  box(shipGroup, 1.4, 0.65, 1.7, plankMat, -1.9, 1.2, 0);
  box(shipGroup, 1.2, 0.55, 1.7, plankMat, 1.9, 1.15, 0);
  // Masts & billowing sails
  for (const mx of [-1.2, 0.4, 1.7]) {
    const mh = mx === 0.4 ? 4.8 : 3.8;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, mh, 8), beamMat);
    mast.position.set(mx, 1.0 + mh / 2, 0);
    shipGroup.add(mast);
    const sail = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, mh * 0.55),
      mat("#faf4e4", undefined, 0.9)
    );
    sail.position.set(mx, 1.2 + mh * 0.58, 0.15);
    sail.rotation.y = 0.2;
    shipGroup.add(sail);
  }

  // ============================================================
  // ZONE 2: CARIBBEAN TROPICAL QUAY & SUGAR MILL (x = 18..38)
  // ============================================================
  const caribGroup = new THREE.Group();
  caribGroup.position.set(28, 0, 0);
  root.add(caribGroup);

  const sandMat = mat("#f0d399");
  box(caribGroup, 22, 0.85, 12, sandMat, 0, -0.42, 7.5);
  box(caribGroup, 10, 0.28, 2.2, plankMat, 1.5, 0.12, 1.8);

  // WEST INDIES Sign (planar UV, readable front-on)
  const wiPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.4, 8), beamMat);
  wiPost.position.set(-2.2, 1.2, 2.2);
  caribGroup.add(wiPost);
  const wiSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.1),
    mat("#ffffff", makeSignTex("WEST INDIES", "#fce8b2", "#241726"))
  );
  wiSign.position.set(-2.2, 2.2, 2.32);
  caribGroup.add(wiSign);

  // Palm trees
  const palmLeavesMat = mat("#3b9c4a");
  for (const [px, pz, h] of [[-5.5, 4.5, 4.4], [5.8, 4.2, 4.8], [7.5, 6.8, 3.9]]) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, h, 8), beamMat);
    trunk.position.set(px, h / 2, pz);
    trunk.rotation.z = px < 0 ? 0.12 : -0.14;
    caribGroup.add(trunk);
    for (let a = 0; a < 5; a++) {
      const frond = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.48), palmLeavesMat);
      const ang = (a / 5) * Math.PI * 2;
      frond.position.set(px + Math.cos(ang) * 0.8, h + 0.1, pz + Math.sin(ang) * 0.8);
      frond.rotation.set(0.25, -ang, -0.25);
      caribGroup.add(frond);
    }
  }

  // Stack of brass bed-warming pans (at x = 20..22 relative -> carib x = -7)
  const brassMat = mat("#e3a83b", undefined, 1.1);
  for (let i = 0; i < 6; i++) {
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.12, 14), brassMat);
    pan.position.set(-6.5 + (i % 2) * 0.65, 0.25 + Math.floor(i / 2) * 0.2, 2.9);
    pan.castShadow = true;
    caribGroup.add(pan);
    box(caribGroup, 0.08, 0.08, 1.1, beamMat, -6.5 + (i % 2) * 0.65, 0.25 + Math.floor(i / 2) * 0.2, 3.65);
  }

  // Copper Molasses Cauldrons + bubbling syrup + steam (at carib x = 2..4.5)
  const copperMat = mat("#c96b3b");
  const syrupMat = mat("#6b2f10");
  for (const cx of [1.8, 4.0]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.72, 1.05, 16), copperMat);
    pot.position.set(cx, 0.55, 2.8);
    pot.castShadow = true;
    caribGroup.add(pot);
    const syrup = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.08, 16), syrupMat);
    syrup.position.set(cx, 1.06, 2.8);
    caribGroup.add(syrup);
  }

  const cauldronSteam = new THREE.Group();
  cauldronSteam.position.set(2.9, 1.3, 2.8);
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.22 + (i % 3) * 0.08, 10, 8),
      new THREE.MeshBasicMaterial({ color: "#fff8ee", transparent: true, opacity: 0.75 })
    );
    puff.position.set((i - 2.5) * 0.35, (i % 3) * 0.35, 0);
    puff.layers.set(NOINK);
    cauldronSteam.add(puff);
  }
  caribGroup.add(cauldronSteam);

  // Gold coin treasure chest
  const coinGroup = new THREE.Group();
  coinGroup.position.set(3.2, 0.1, 4.2);
  box(coinGroup, 1.1, 0.65, 0.75, beamMat, 0, 0.32, 0);
  const goldMat = mat("#ffd538", undefined, 1.2);
  for (let i = 0; i < 10; i++) {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 10), goldMat);
    coin.position.set((i % 5 - 2) * 0.18, 0.68 + Math.floor(i / 5) * 0.08, (i % 2 - 0.5) * 0.2);
    coinGroup.add(coin);
  }
  caribGroup.add(coinGroup);

  // ============================================================
  // ZONE 3: NEWCASTLE COAL DOCK (x = -38..-20)
  // ============================================================
  const ncGroup = new THREE.Group();
  ncGroup.position.set(-28.5, 0, 0);
  root.add(ncGroup);

  box(ncGroup, 20, 0.85, 12, stoneMat, 0, -0.42, 7.5);
  box(ncGroup, 18, 0.28, 1.8, plankMat, 0, 0.1, 1.6);

  // NEWCASTLE sign
  const ncPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.5, 8), beamMat);
  ncPost.position.set(-2.5, 1.25, 2.2);
  ncGroup.add(ncPost);
  const ncSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 1.0),
    mat("#ffffff", makeSignTex("NEWCASTLE", "#d8e2ec", "#1e293b"))
  );
  ncSign.position.set(-2.5, 2.35, 2.32);
  ncGroup.add(ncSign);

  // Coal mounds
  const coalMat = mat("#262930");
  for (const [cx, cz, s] of [[2.2, 3.2, 1.1], [3.5, 3.8, 0.85], [-1.0, 4.2, 0.9]]) {
    const mound = new THREE.Mesh(new THREE.ConeGeometry(s, s * 0.85, 9), coalMat);
    mound.position.set(cx, s * 0.4, cz);
    mound.castShadow = true;
    ncGroup.add(mound);
  }

  // Rising $$$ Price Board
  const priceBoard = new THREE.Group();
  priceBoard.position.set(1.2, 0.2, 2.6);
  const pbPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 8), beamMat);
  pbPost.position.set(0, 1.2, 0);
  priceBoard.add(pbPost);
  const pbSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 1.05),
    mat("#ffffff", makeSignTex("ARANG $$$", "#fef08a", "#991b1b"))
  );
  pbSign.position.set(0, 2.25, 0.1);
  priceBoard.add(pbSign);
  ncGroup.add(priceBoard);

  // ============================================================
  // ZONE 4: LORD TIMOTHY'S MANSION (x = 0, z = -22, raised green lawn)
  // ============================================================
  const mansionGroup = new THREE.Group();
  mansionGroup.position.set(0, 0, -23);
  root.add(mansionGroup);

  const grassMat = mat("#ffffff", kit.grass);
  // Green lawn island behind the bay
  box(mansionGroup, 26, 0.9, 16, grassMat, 0, -0.35, 2);
  // Stone walkway
  box(mansionGroup, 3.8, 0.12, 10, stoneMat, 0, 0.14, 4.5);

  // White Georgian mansion body
  const whiteWall = mat("#f7f4ec");
  box(mansionGroup, 10.5, 4.8, 5.2, whiteWall, 0, 2.5, -2.2);
  const mRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.5, 4), mat("#ffffff", kit.roofSlate));
  mRoof.position.set(0, 6.1, -2.2);
  mRoof.rotation.y = Math.PI / 4;
  mRoof.castShadow = true;
  mansionGroup.add(mRoof);

  // 4 grand front columns + balcony
  for (const cx of [-3.4, -1.2, 1.2, 3.4]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.6, 12), whiteWall);
    col.position.set(cx, 2.4, 0.7);
    col.castShadow = true;
    mansionGroup.add(col);
  }
  box(mansionGroup, 8.2, 0.35, 1.8, stoneMat, 0, 3.1, 0.8);

  // LORD TIMOTHY DEXTER banner
  const mansionBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 1.25),
    mat("#ffffff", makeSignTex("LORD TIMOTHY DEXTER", "#fde047", "#1e1b4b"))
  );
  mansionBanner.position.set(0, 5.25, 0.8);
  mansionGroup.add(mansionBanner);

  // Painted wooden statues on stone pedestals lining the walkway!
  for (const sx of [-2.8, 2.8]) {
    for (const sz of [3.2, 6.2]) {
      box(mansionGroup, 0.85, 1.0, 0.85, stoneMat, sx, 0.55, sz);
      const stat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.35, 10), mat("#d97706"));
      stat.position.set(sx, 1.7, sz);
      stat.castShadow = true;
      mansionGroup.add(stat);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), mat("#fde68a"));
      head.position.set(sx, 2.5, sz);
      mansionGroup.add(head);
    }
  }

  // --- Apply lighting preset ---
  const applyLight = (light: "day" | "golden", cam: THREE.PerspectiveCamera) => {
    const L: LightPreset = LIGHTS[light];
    const lk = LOOK[light];

    TONE.uLitCol.value.set(...L.lit);
    TONE.uShadeCol.value.set(...L.shade);
    TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK;
    TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...lk.bounce);
    TONE.uSat.value = lk.sat;

    CHAR.uCharTint.value.set(...L.charTint);
    CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad;
    CHAR.uSideTint.value.set(...L.sideTint);

    sun.color.set(L.sunCol);
    sun.intensity = L.sunI;
    sun.shadow.bias = L.bias;
    sun.shadow.normalBias = L.normalBias;
    hemi.color.set(L.sky);
    hemi.groundColor.set(L.ground);
    hemi.intensity = L.hemiI;

    // Camera-relative sun direction
    const fwd = new THREE.Vector3();
    cam.getWorldDirection(fwd);
    fwd.y = 0;
    if (fwd.lengthSq() < 1e-4) fwd.set(0, 0, -1);
    fwd.normalize();
    const azR = THREE.MathUtils.degToRad(L.az);
    const elR = THREE.MathUtils.degToRad(L.el);
    const dir = fwd.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), azR);
    dir.multiplyScalar(Math.cos(elR));
    dir.y = Math.sin(elR);
    const focus = cam.position.clone().addScaledVector(fwd, 7);
    sun.target.position.copy(focus);
    sun.position.copy(focus).addScaledVector(dir, 40);

    skyMat.uniforms.uTop.value.copy(untone(lk.sky.c[4]));
    skyMat.uniforms.uMid.value.copy(untone(lk.sky.c[2]));
    skyMat.uniforms.uHor.value.copy(untone(lk.sky.c[0]));
  };

  const updateWorld = (w: WorldState, f: number) => {
    // Ship sails from harbour (x=3.2) to Caribbean (x=25)
    shipGroup.position.x = THREE.MathUtils.lerp(3.2, 24.5, w.shipProgress);
    shipGroup.position.y = Math.sin(f * 0.08) * 0.08;
    shipGroup.rotation.z = Math.sin(f * 0.06) * 0.03;

    // Molasses steam bob
    cauldronSteam.position.y = 1.25 + Math.sin(f * 0.12) * 0.15;
    cauldronSteam.rotation.y = f * 0.02;

    // Coin chest scale
    const cs = 0.25 + 0.85 * w.coinPile;
    coinGroup.scale.set(cs, cs, cs);

    // Newcastle price board rises
    priceBoard.position.y = -1.2 + w.strikeBoard * 1.4;

    // Mansion banner subtle wave
    mansionBanner.rotation.z = Math.sin(f * 0.07) * 0.015;
  };

  return {
    root,
    sun,
    hemi,
    rim,
    skyMat,
    waterMat,
    shipGroup,
    cauldronSteam,
    coinGroup,
    priceBoard,
    mansionBanner,
    applyLight,
    updateWorld,
  };
}
