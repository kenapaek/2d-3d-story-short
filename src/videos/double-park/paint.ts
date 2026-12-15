import * as THREE from "three";

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return [c, ctx];
}

export function makeTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeat: [number, number] = [1, 1]
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(w, h);
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.needsUpdate = true;
  return tex;
}

export function asphaltTexture(): THREE.CanvasTexture {
  return makeTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#3f4452";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) {
        const x = (i * 73) % w;
        const y = (i * 139) % h;
        ctx.fillStyle = i % 2 === 0 ? "#4c5262" : "#343844";
        ctx.fillRect(x, y, 4 + (i % 4), 3 + (i % 3));
      }
      // Subtle painted yellow parking stripe
      ctx.fillStyle = "#f2c144";
      ctx.fillRect(0, 12, w, 8);
    },
    [4, 4]
  );
}

export function walkwayTileTexture(): THREE.CanvasTexture {
  return makeTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#d9c3a5";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#9c8368";
      ctx.lineWidth = 4;
      for (let i = 0; i <= 4; i++) {
        const p = (i * w) / 4;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, h);
        ctx.moveTo(0, p);
        ctx.lineTo(w, p);
        ctx.stroke();
      }
    },
    [4, 4]
  );
}

export function kopitiamTileTexture(base = "#e7f3eb", accent = "#5da882"): THREE.CanvasTexture {
  return makeTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#b5ccbe";
      ctx.lineWidth = 3;
      for (let y = 0; y < h; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      for (let r = 0; r < 8; r++) {
        const off = (r % 2) * 32;
        for (let x = off; x < w; x += 64) {
          ctx.beginPath();
          ctx.moveTo(x, r * 32);
          ctx.lineTo(x, (r + 1) * 32);
          ctx.stroke();
        }
      }
      ctx.fillStyle = accent;
      ctx.fillRect(0, h - 42, w, 42);
    },
    [3, 1]
  );
}

export function shophousePlasterTexture(base = "#f5d79b", trim = "#d89c4c"): THREE.CanvasTexture {
  return makeTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = trim;
      ctx.fillRect(0, 0, w, 24);
      ctx.fillRect(0, h - 28, w, 28);
      ctx.strokeStyle = "rgba(80,55,30,0.16)";
      ctx.lineWidth = 3;
      for (let y = 48; y < h - 30; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    },
    [2, 1]
  );
}

export function woodTexture(base = "#9c6239", grain = "#693e20"): THREE.CanvasTexture {
  return makeTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = grain;
      ctx.lineWidth = 3;
      for (let y = 0; y < h; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    },
    [1, 1]
  );
}

export function marbleTexture(): THREE.CanvasTexture {
  return makeTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#f7f3ea";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#cfd6d2";
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(0, (i * 45) % h);
        ctx.bezierCurveTo(85, i * 35 + 20, 170, i * 40 - 15, w, (i * 50 + 30) % h);
        ctx.stroke();
      }
    },
    [1, 1]
  );
}

export function ceilingGridTexture(): THREE.CanvasTexture {
  return makeTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#f2efe4";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#c2baa8";
      ctx.lineWidth = 4;
      for (let i = 0; i <= 4; i++) {
        const p = (i * w) / 4;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, h);
        ctx.moveTo(0, p);
        ctx.lineTo(w, p);
        ctx.stroke();
      }
    },
    [4, 4]
  );
}
