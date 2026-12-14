import * as THREE from "three";
import { buildWorld, BuiltWorld, Kit, loadKit } from "./build";
import { Actor, Fx, Pool, cardTier, stage } from "./cast";
import { camAt, shotAt, worldAt } from "./story";

export { loadKit };

const look = new THREE.Vector3();
const right = new THREE.Vector3();

export class World {
  root: THREE.Group;
  private built: BuiltWorld;
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];

  constructor(kit: Kit) {
    this.built = buildWorld(kit);
    this.root = this.built.root;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera): THREE.Vector3 {
    const c = camAt(id, f);
    cam.position.set(...c.pos);
    look.set(...c.look);
    cam.lookAt(look);
    if (c.roll !== 0) cam.rotateZ(c.roll);
    cam.updateMatrixWorld();

    const s = shotAt(f);
    this.built.applyLight(s.light, cam);
    this.built.updateWorld(worldAt(f), f);

    const st = stage(id, f, cam.position);
    right.setFromMatrixColumn(cam.matrixWorld, 0).normalize();

    // Sync actors
    while (this.actors.length < st.places.length) this.actors.push(new Actor(this.root));
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i];
      if (i >= st.places.length) {
        a.mesh.visible = false;
        continue;
      }
      const p = st.places[i];
      const dist = cam.position.distanceTo(look.set(p.x, p.y + 1.0, p.z));
      const [cw, ch, k] = cardTier(dist);
      a.r = this.pool.req(p.key, cw, ch, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      const sx = (p.sx ?? 1) * (p.mirror ? -1 : 1);
      const sy = p.sy ?? 1;
      a.mesh.scale.set(sx, sy, 1);
      // Yaw-only billboard toward camera
      const dx = cam.position.x - p.x;
      const dz = cam.position.z - p.z;
      a.mesh.rotation.set(0, Math.atan2(dx, dz), p.roll ?? 0);
    }

    // Sync FX cards
    while (this.fxs.length < st.fx.length) this.fxs.push(new Fx(this.root));
    for (let i = 0; i < this.fxs.length; i++) {
      const fx = this.fxs[i];
      if (i >= st.fx.length) {
        fx.mesh.visible = false;
        continue;
      }
      const p = st.fx[i];
      fx.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      fx.use(!!p.soft);
      fx.mesh.visible = true;
      fx.mesh.position.set(p.x, p.y, p.z);
      fx.mesh.scale.set(p.w, p.h, 1);
      if (p.flat) {
        fx.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      } else {
        const dx = cam.position.x - p.x;
        const dz = cam.position.z - p.z;
        fx.mesh.rotation.set(0, Math.atan2(dx, dz), p.rot ?? 0);
      }
    }

    this.pool.flush();
    for (let i = 0; i < st.places.length; i++) this.actors[i].bind();
    for (let i = 0; i < st.fx.length; i++) this.fxs[i].bind();

    return look.set(...c.look);
  }
}
