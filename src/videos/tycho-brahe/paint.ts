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

export function cobbleTexture(): THREE.CanvasTexture {
  return makeTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#565a68";
      ctx.fillRect(0, 0, w, h);
      const rows = 8;
      const cols = 6;
      const rh = h / rows;
      const cw = w / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * cw + off + 3;
          const y = r * rh + 3;
          const shade = 92 + ((r * 13 + c * 29) % 28);
          ctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 14})`;
          ctx.beginPath();
          ctx.roundRect(x, y, cw - 6, rh - 6, 7);
          ctx.fill();
          ctx.strokeStyle = "#343742";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    },
    [4, 4]
  );
}

export function grassTexture(): THREE.CanvasTexture {
  return makeTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#5c9e47";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 180; i++) {
        const x = (i * 73) % w;
        const y = (i * 137) % h;
        ctx.fillStyle = i % 2 === 0 ? "#6fb356" : "#498537";
        ctx.beginPath();
        ctx.ellipse(x, y, 8 + (i % 7), 4 + (i % 4), 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    [5, 5]
  );
}

export function waterTexture(): THREE.CanvasTexture {
  return makeTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#2b7ec1";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#6cc1f2";
      ctx.lineWidth = 4;
      for (let y = 16; y < h; y += 32) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 32) {
          const dy = Math.sin((x / w) * Math.PI * 4 + y) * 5;
          if (x === 0) ctx.moveTo(x, y + dy);
          else ctx.lineTo(x, y + dy);
        }
        ctx.stroke();
      }
    },
    [4, 4]
  );
}

export function woodTexture(base = "#8d5833", grain = "#653b1e"): THREE.CanvasTexture {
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
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 24; i++) {
        const y = (i * 11) % h;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.3, y + 4, w * 0.7, y - 4, w, y);
        ctx.stroke();
      }
    },
    [1, 1]
  );
}

export function brickTexture(base = "#b85a47", mortar = "#e2d5c4"): THREE.CanvasTexture {
  return makeTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = mortar;
      ctx.fillRect(0, 0, w, h);
      const rows = 8;
      const cols = 4;
      const rh = h / rows;
      const cw = w / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          ctx.fillStyle = (r + c) % 3 === 0 ? "#a44b39" : base;
          ctx.fillRect(c * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
        }
      }
    },
    [2, 2]
  );
}
