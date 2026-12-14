import * as THREE from "three";
import {
  Pen,
  bodyFront,
  Outfit,
  Expr,
  fxBurst,
  fxNote,
  fxBlob,
  OFFICER,
  townsfolk,
  SKINS,
} from "./toon";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { idle, blinkAt, walk, clamp } from "./motion";
import { worldAt } from "./story";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };

const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { cv, tex, w, h };
};

export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) {
      const l = want.get(r.key);
      if (l) l.push(r);
      else want.set(r.key, [r]);
    }
    for (const [key, e] of this.live) {
      if (!want.has(key)) {
        this.live.delete(key);
        this.free.push(e);
      }
    }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0];
        const i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, e.w, e.h);
        g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

const blank = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 2;
  return new THREE.CanvasTexture(c);
})();

export const SU = 0.00216;
const BODY = (() => {
  const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU);
  g.translate(0, (975 - 500) * SU, 0);
  return g;
})();
const CARD = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh;
  mat: THREE.MeshLambertMaterial;
  dmat: THREE.MeshDepthMaterial;
  r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: blank,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(BODY, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => {
      const rt = r.getRenderTarget();
      CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920;
    };
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = true;
    this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ";
    this.mesh.renderOrder = 1;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() {
    const t = this.r?.tex;
    if (t) {
      this.mat.map = t;
      this.dmat.map = t;
    }
  }
}

export class Fx {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  soft: THREE.MeshBasicMaterial;
  blob: THREE.MeshBasicMaterial;
  r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) {
    this.mesh.material = soft ? this.soft : this.mat;
  }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) {
        t.generateMipmaps = false;
        t.minFilter = THREE.LinearFilter;
        t.needsUpdate = true;
      }
      this.blob.map = t;
      this.mesh.material = this.blob;
      this.mesh.renderOrder = 0.5;
    } else {
      this.mat.map = t;
      this.soft.map = t;
      this.mesh.renderOrder = 0;
    }
  }
}

// ---------------- outfits ----------------
const TIMOTHY: Outfit = {
  ...OFFICER,
  jacket: "#1d4ed8",
  pants: "#f5efe0",
  boots: "#241726",
  hat: "shako_tall",
  buttons: "#facc15",
  sash: "#dc2626",
  sword: false,
  moustache: undefined,
  build: "adult",
};

const RIVAL1: Outfit = {
  ...townsfolk(0),
  jacket: "#1f513b",
  pants: "#2e2e38",
  hat: "shako",
  moustache: "#3b2718",
  build: "stout",
};

const RIVAL2: Outfit = {
  ...townsfolk(1),
  jacket: "#5b2149",
  pants: "#2d2a3a",
  hat: "hair",
  hair: "#6b7280",
  build: "adult",
};

const ISLANDER1: Outfit = { ...townsfolk(2), jacket: "#f59e0b", pants: "#f4efe6", hat: "cap", cap: "#eab308" };
const ISLANDER2: Outfit = { ...townsfolk(4), jacket: "#0ea5e9", pants: "#f4efe6", hat: "hair", hair: "#241726" };
const MINER1: Outfit = { ...townsfolk(3), jacket: "#475569", pants: "#1e293b", hat: "cap", cap: "#334155" };
const MINER2: Outfit = { ...townsfolk(5), jacket: "#52525b", pants: "#18181b", hat: "cap", cap: "#27272a" };

export type Place = {
  key: string;
  draw: (p: Pen) => void;
  x: number;
  y: number;
  z: number;
  sx?: number;
  sy?: number;
  mirror?: boolean;
  roll?: number;
};

export type FxPlace = {
  key: string;
  cw: number;
  ch: number;
  draw: (p: Pen) => void;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  flat?: boolean;
  rot?: number;
  soft?: boolean;
};

export type Stage = { places: Place[]; fx: FxPlace[] };

const tier = (d: number): [number, number, number] =>
  d < 4.5 ? [1080, 1800, 1.8] : d < 12 ? [600, 1000, 1.0] : [360, 600, 0.6];

function person(
  places: Place[],
  fx: FxPlace[],
  id: string,
  o: Outfit,
  seed: number,
  skin: string,
  expr: Expr,
  armL: string,
  armR: string,
  x: number,
  y: number,
  z: number,
  f: number,
  opts?: { mirror?: boolean; roll?: number; scale?: number; bounceAmp?: number }
) {
  const b = idle(f, seed, opts?.bounceAmp ?? 0.04);
  const bl = blinkAt(f, seed);
  const sc = opts?.scale ?? 1.0;
  const key = `p_${id}_${expr}_${armL}_${armR}_${Math.round(bl * 2)}`;
  places.push({
    key,
    draw: (p) =>
      bodyFront(p, { ...o, skin }, {
        seed,
        expr,
        mode: "stand",
        blink: bl,
      }),
    x,
    y: y + b.dy,
    z,
    sx: b.sx * sc,
    sy: b.sy * sc,
    mirror: opts?.mirror,
    roll: (opts?.roll ?? 0) + b.tilt,
  });
  fx.push({
    key: `|blob|_${id}`,
    cw: 128,
    ch: 128,
    draw: (p) => fxBlob(p, "#999999"),
    x,
    y: y + 0.02,
    z,
    w: 1.15 * sc,
    h: 1.15 * sc,
    flat: true,
  });
}

function drawCat(p: Pen, col = "#f97316") {
  const g = p.g;
  g.fillStyle = col;
  g.strokeStyle = "#241726";
  g.lineWidth = 10;
  g.beginPath(); g.ellipse(210, 255, 85, 50, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(295, 195, 48, 44, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  p.poly([[260, 165], [275, 120], [295, 160]], col);
  p.poly([[305, 160], [325, 120], [338, 168]], col);
  p.stroke([[125, 250], [75, 190], [95, 150]], 14, "#241726");
}

function drawRat(p: Pen) {
  const g = p.g;
  g.fillStyle = "#64748b";
  g.strokeStyle = "#241726";
  g.lineWidth = 8;
  g.beginPath(); g.ellipse(200, 260, 70, 40, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(265, 250, 36, 26, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = "#f472b6";
  g.beginPath(); g.ellipse(245, 224, 14, 16, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  p.stroke([[130, 265], [70, 240], [50, 265]], 8, "#f472b6");
}

export function stage(shotId: number, f: number, camPos: THREE.Vector3): Stage {
  const places: Place[] = [];
  const fx: FxPlace[] = [];
  const w = worldAt(f);

  // Harbour quay actors (Shots 1, 2, 3, 5, 10)
  if (shotId === 1) {
    person(places, fx, "r1", RIVAL1, 2, SKINS[0], "grin", "hip", "point", -0.85, 0.0, 3.2, f);
    person(places, fx, "r2", RIVAL2, 4, SKINS[1], "stern", "cross", "hip", 0.45, 0.0, 3.3, f, { mirror: true });
    // Timothy struts across background tossing a coin!
    const wk = walk(f, 15, 140, -2.5, 2.2);
    person(places, fx, "tim_bg", TIMOTHY, 1, SKINS[0], "laugh", "up", "wave", wk.x, wk.bob, 5.2, f, { scale: 0.92 });
  } else if (shotId === 2) {
    // Timothy standing proudly on crate
    person(places, fx, "tim", TIMOTHY, 1, SKINS[0], "grin", "hip", "up", 0.25, 0.85, 2.8, f, { bounceAmp: 0.06 });
    fx.push({
      key: `burst_s2_${Math.floor(f / 3) % 6}`,
      cw: 300,
      ch: 300,
      draw: (p) => fxBurst(p, ((f % 30) / 30), "#fde047", 8, 30, 120),
      x: 0.25,
      y: 2.35,
      z: 2.5,
      w: 1.4,
      h: 1.4,
      soft: true,
    });
  } else if (shotId === 3) {
    person(places, fx, "r1", RIVAL1, 2, SKINS[0], "stern", "temple", "point", -1.15, 0.0, 3.2, f);
    person(places, fx, "r2", RIVAL2, 4, SKINS[1], "grin", "hip", "belly", -0.25, 0.0, 3.3, f, { mirror: true });
  } else if (shotId === 4) {
    // Sweating islander on Caribbean beach next to bed-warmer stack
    person(places, fx, "isl1", ISLANDER1, 5, SKINS[3], "nervous", "temple", "wave", 28.2, 0.0, 2.8, f);
    fx.push({
      key: `note_s4_${Math.floor(f / 6) % 4}`,
      cw: 200,
      ch: 200,
      draw: (p) => fxNote(p, 0, "#38bdf8"),
      x: 28.7,
      y: 1.95 + Math.sin(f * 0.2) * 0.1,
      z: 2.9,
      w: 0.55,
      h: 0.55,
      soft: true,
    });
  } else if (shotId === 5) {
    // Rivals belly-laughing at harbour
    const laughTilt = Math.sin(f * 0.45) * 0.08;
    person(places, fx, "r1", RIVAL1, 2, SKINS[0], "laugh", "belly", "belly", -1.1, 0.0, 3.2, f, {
      roll: laughTilt,
      bounceAmp: 0.08,
    });
    person(places, fx, "r2", RIVAL2, 4, SKINS[1], "laugh", "belly", "up", -0.1, 0.0, 3.3, f, {
      mirror: true,
      roll: -laughTilt,
      bounceAmp: 0.08,
    });
  } else if (shotId === 6) {
    // Caribbean sugar mill pivot: Islanders scooping molasses + Timothy cheering!
    person(places, fx, "isl1", ISLANDER1, 5, SKINS[3], "laugh", "lift", "reach", 29.4, 0.0, 2.8, f, { bounceAmp: 0.06 });
    person(places, fx, "isl2", ISLANDER2, 6, SKINS[2], "grin", "reach", "lift", 32.3, 0.0, 2.8, f, { mirror: true, bounceAmp: 0.06 });
    person(places, fx, "tim", TIMOTHY, 1, SKINS[0], "laugh", "up", "up", 31.1, 0.0, 4.1, f, { bounceAmp: 0.07 });
    if (f > 1450) {
      fx.push({
        key: `burst_s6_${Math.floor(f / 3) % 8}`,
        cw: 300,
        ch: 300,
        draw: (p) => fxBurst(p, ((f % 24) / 24), "#facc15", 10, 30, 130),
        x: 31.2,
        y: 1.5,
        z: 4.3,
        w: 1.6,
        h: 1.6,
        soft: true,
      });
    }
  } else if (shotId === 7) {
    // Rivals smugly pointing at Newcastle coal
    person(places, fx, "r1", RIVAL1, 2, SKINS[0], "grin", "point", "hip", -29.0, 0.0, 2.8, f);
    person(places, fx, "r2", RIVAL2, 4, SKINS[1], "laugh", "hip", "up", -27.8, 0.0, 2.9, f, { mirror: true });
  } else if (shotId === 8) {
    // Newcastle miners on strike + Timothy cheering!
    person(places, fx, "m1", MINER1, 3, SKINS[1], "stern", "cross", "cross", -29.6, 0.0, 2.8, f);
    person(places, fx, "m2", MINER2, 7, SKINS[0], "stern", "up", "cross", -28.6, 0.0, 3.0, f, { mirror: true });
    person(places, fx, "tim", TIMOTHY, 1, SKINS[0], "laugh", "thumb", "up", -27.4, 0.0, 3.2, f, { bounceAmp: 0.07 });
  } else if (shotId === 9) {
    // Cats chasing rats across tropical dock!
    const t = w.catChase;
    const ratX = 24.5 + t * 5.2;
    const catX = 23.4 + t * 5.4;
    fx.push({
      key: "rat_1",
      cw: 360,
      ch: 360,
      draw: drawRat,
      x: ratX,
      y: 0.45 + Math.abs(Math.sin(f * 0.5)) * 0.14,
      z: 2.8,
      w: 0.85,
      h: 0.85,
    });
    fx.push({
      key: "cat_1",
      cw: 400,
      ch: 400,
      draw: (p) => drawCat(p, "#f97316"),
      x: catX,
      y: 0.55 + Math.abs(Math.sin(f * 0.42)) * 0.25,
      z: 2.9,
      w: 1.05,
      h: 1.05,
    });
    person(places, fx, "isl2", ISLANDER2, 6, SKINS[2], "laugh", "wave", "up", 26.8, 0.0, 3.4, f);
    person(places, fx, "tim", TIMOTHY, 1, SKINS[0], "grin", "hip", "thumb", 27.9, 0.0, 3.5, f);
  } else if (shotId === 10) {
    if (f < 2675) {
      // Stunned rivals on harbour quay
      person(places, fx, "r1", RIVAL1, 2, SKINS[0], "shock", "cheek", "cheek", -1.15, 0.0, 3.2, f, { bounceAmp: 0.01 });
      person(places, fx, "r2", RIVAL2, 4, SKINS[1], "dazed", "temple", "hang", -0.25, 0.0, 3.3, f, { mirror: true, bounceAmp: 0.01 });
    }
    // Lord Timothy on mansion balcony!
    person(places, fx, "tim_lord", TIMOTHY, 1, SKINS[0], "laugh", "up", "wave", 0.0, 3.25, -21.4, f, { bounceAmp: 0.06, scale: 1.15 });
    fx.push({
      key: `burst_s10_${Math.floor(f / 3) % 8}`,
      cw: 300,
      ch: 300,
      draw: (p) => fxBurst(p, ((f % 20) / 20), "#fde047", 12, 35, 140),
      x: 0.0,
      y: 4.8,
      z: -22.6,
      w: 2.2,
      h: 2.2,
      soft: true,
    });
  }

  void camPos;
  return { places, fx };
}

export function cardTier(d: number) {
  return tier(d);
}
