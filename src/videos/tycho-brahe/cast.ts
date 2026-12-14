import * as THREE from "three";
import { NOINK } from "./toon";

export type CharRole = "tycho" | "cousin" | "king" | "scholar" | "kepler" | "moose";
export type CharMood = "smug" | "angry" | "shocked" | "happy" | "mocking";
export type NoseMode = "brass" | "real" | "bandage";

export interface CharCardOptions {
  role: CharRole;
  mood: CharMood;
  nose?: NoseMode;
  eyeOpen?: number; // 0..1
  prop?: "quadrant" | "sword" | "scroll" | "deed" | "mug" | "brush" | "none";
  sweat?: boolean;
  seated?: boolean;
}

const INK = "#1b1424";

function drawBeanPerson(
  ctx: CanvasRenderingContext2D,
  opts: CharCardOptions
): void {
  const { role, mood, nose = "real", eyeOpen = 1, prop = "none", sweat = false, seated = false } = opts;

  ctx.clearRect(0, 0, 600, 1000);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const coatTop =
    role === "tycho"
      ? "#9e3363"
      : role === "cousin"
      ? "#3f74ab"
      : role === "king"
      ? "#e0a224"
      : role === "kepler"
      ? "#2d8a78"
      : "#736b87";

  const coatBot =
    role === "tycho"
      ? "#611b3b"
      : role === "cousin"
      ? "#23456b"
      : role === "king"
      ? "#9e690b"
      : role === "kepler"
      ? "#195247"
      : "#484257";

  // Stick legs & shoes (soles at y = 975)
  ctx.strokeStyle = INK;
  ctx.lineWidth = 14;
  if (seated) {
    ctx.beginPath();
    ctx.moveTo(260, 775);
    ctx.lineTo(232, 865);
    ctx.lineTo(232, 952);
    ctx.moveTo(340, 775);
    ctx.lineTo(368, 865);
    ctx.lineTo(368, 952);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(262, 775);
    ctx.lineTo(256, 950);
    ctx.moveTo(338, 775);
    ctx.lineTo(344, 950);
    ctx.stroke();
  }

  ctx.fillStyle = "#261b26";
  ctx.lineWidth = 9;
  for (const lx of seated ? [228, 372] : [250, 350]) {
    ctx.beginPath();
    ctx.ellipse(lx, 958, 34, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Compact rounded pill torso (chibi/reference proportions)
  const bodyGrad = ctx.createLinearGradient(200, 485, 400, 790);
  bodyGrad.addColorStop(0, coatTop);
  bodyGrad.addColorStop(1, coatBot);
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(205, 488, 190, 295, 88);
  ctx.fill();
  ctx.stroke();

  // Clean V-collar + tie/sash (reference style)
  ctx.fillStyle = "#faf5eb";
  ctx.beginPath();
  ctx.moveTo(266, 492);
  ctx.lineTo(300, 542);
  ctx.lineTo(334, 492);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (role === "tycho" || role === "king") {
    ctx.fillStyle = "#ffd54f";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(293, 535);
    ctx.lineTo(307, 535);
    ctx.lineTo(312, 620);
    ctx.lineTo(300, 640);
    ctx.lineTo(288, 620);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 10;
  }

  // Smooth thin black stick arms
  ctx.strokeStyle = INK;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(212, 545);
  ctx.quadraticCurveTo(156, 615, 174, 695);
  if (prop !== "none") {
    ctx.moveTo(388, 545);
    ctx.quadraticCurveTo(456, 545, 456, 465);
  } else {
    ctx.moveTo(388, 545);
    ctx.quadraticCurveTo(444, 615, 426, 695);
  }
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(174, 695, 12, 0, Math.PI * 2);
  ctx.arc(prop !== "none" ? 456 : 426, prop !== "none" ? 465 : 695, 12, 0, Math.PI * 2);
  ctx.fill();

  // Props in hand
  ctx.lineWidth = 9;
  if (prop === "sword") {
    ctx.save();
    ctx.translate(456, 465);
    ctx.rotate(0.28);
    ctx.fillStyle = "#e3eefc";
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(0, -245);
    ctx.lineTo(9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffd24c";
    ctx.fillRect(-34, 0, 68, 16);
    ctx.strokeRect(-34, 0, 68, 16);
    ctx.restore();
  } else if (prop === "quadrant") {
    ctx.save();
    ctx.translate(456, 455);
    ctx.fillStyle = "#ffca3a";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 106, -Math.PI * 0.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (prop === "scroll" || prop === "deed") {
    ctx.save();
    ctx.translate(456, 455);
    ctx.fillStyle = "#fff3d6";
    ctx.fillRect(-44, -74, 88, 112);
    ctx.strokeRect(-44, -74, 88, 112);
    ctx.strokeStyle = "#8a6d4b";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-26, -44);
    ctx.lineTo(26, -44);
    ctx.moveTo(-26, -20);
    ctx.lineTo(22, -20);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    if (prop === "deed") {
      ctx.fillStyle = "#e03e3e";
      ctx.beginPath();
      ctx.arc(16, 16, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  } else if (prop === "mug") {
    ctx.save();
    ctx.translate(460, 455);
    ctx.fillStyle = "#b56e38";
    ctx.fillRect(-26, -42, 52, 68);
    ctx.strokeRect(-26, -42, 52, 68);
    ctx.fillStyle = "#fff9eb";
    ctx.beginPath();
    ctx.ellipse(0, -42, 28, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (prop === "brush") {
    ctx.save();
    ctx.translate(456, 455);
    ctx.rotate(-0.35);
    ctx.fillStyle = "#c98548";
    ctx.fillRect(-7, -90, 14, 105);
    ctx.strokeRect(-7, -90, 14, 105);
    ctx.fillStyle = "#fff6dc";
    ctx.fillRect(-12, -120, 24, 30);
    ctx.strokeRect(-12, -120, 24, 30);
    ctx.restore();
  }

  // Wide chubby circular Bean Head (matches reference proportions!)
  const headGrad = ctx.createRadialGradient(260, 285, 25, 300, 335, 180);
  headGrad.addColorStop(0, "#fff6eb");
  headGrad.addColorStop(0.68, "#ffe5cc");
  headGrad.addColorStop(1, "#e6bfa0");
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.ellipse(300, 335, 162, 148, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Neat Hair Cap / Crown sitting cleanly on top
  if (role === "king") {
    ctx.fillStyle = "#ffd24c";
    ctx.beginPath();
    ctx.moveTo(208, 212);
    ctx.lineTo(222, 128);
    ctx.lineTo(265, 174);
    ctx.lineTo(300, 114);
    ctx.lineTo(335, 174);
    ctx.lineTo(378, 128);
    ctx.lineTo(392, 212);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    const hairColor =
      role === "tycho"
        ? "#8f3d1e"
        : role === "cousin"
        ? "#3d2d28"
        : role === "kepler"
        ? "#2b2833"
        : "#4a4452";
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.ellipse(300, 232, 142, 56, 0, Math.PI, 0);
    ctx.quadraticCurveTo(375, 252, 300, 238);
    ctx.quadraticCurveTo(225, 252, 158, 232);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(300, 236, 102, Math.PI * 1.15, Math.PI * 1.65);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
  }

  // Reference-style Expressive Eyes!
  if (eyeOpen < 0.3) {
    // Blinking closed line
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(234, 312);
    ctx.lineTo(270, 312);
    ctx.moveTo(330, 312);
    ctx.lineTo(366, 312);
    ctx.stroke();
  } else if (mood === "happy" || mood === "mocking") {
    // Cute curved happy eyes (^ ^) like the reference boss & coworker!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    for (const ex of [250, 350]) {
      ctx.beginPath();
      ctx.arc(ex, 316, 20, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  } else if (mood === "shocked") {
    // Big white startled eyes with tiny pinprick pupils (reference shocked style!)
    for (const ex of [248, 352]) {
      ctx.fillStyle = "#ffffff";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(ex, 308, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(ex, 308, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Clean solid black oval eyes (reference smug/angry/neutral style!)
    ctx.fillStyle = INK;
    for (const ex of [250, 350]) {
      ctx.beginPath();
      ctx.ellipse(ex, 308, 12, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Eyebrows
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  if (mood === "angry") {
    ctx.beginPath();
    ctx.moveTo(222, 268);
    ctx.lineTo(274, 288);
    ctx.moveTo(378, 268);
    ctx.lineTo(326, 288);
    ctx.stroke();
  } else if (mood === "shocked") {
    ctx.beginPath();
    ctx.moveTo(220, 260);
    ctx.lineTo(274, 250);
    ctx.moveTo(380, 260);
    ctx.lineTo(326, 250);
    ctx.stroke();
  } else if (mood === "smug") {
    ctx.beginPath();
    ctx.moveTo(226, 276);
    ctx.lineTo(272, 272);
    ctx.moveTo(328, 272);
    ctx.lineTo(374, 276);
    ctx.stroke();
  }

  // Sweat drop
  if (sweat || mood === "shocked") {
    ctx.fillStyle = "#7dd3fc";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(432, 232);
    ctx.quadraticCurveTo(454, 268, 432, 284);
    ctx.quadraticCurveTo(410, 268, 432, 232);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 10;
  }

  // Nose
  if (nose === "brass") {
    const grad = ctx.createLinearGradient(282, 308, 322, 368);
    grad.addColorStop(0, "#fff29e");
    grad.addColorStop(0.5, "#f2b824");
    grad.addColorStop(1, "#9c6506");
    ctx.fillStyle = grad;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(288, 316);
    ctx.lineTo(316, 316);
    ctx.lineTo(322, 364);
    ctx.quadraticCurveTo(300, 376, 278, 364);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(296, 334, 4, 11, 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (nose === "bandage") {
    ctx.fillStyle = "#fcf6eb";
    ctx.lineWidth = 8;
    ctx.save();
    ctx.translate(300, 342);
    ctx.rotate(-0.15);
    ctx.fillRect(-38, -14, 76, 28);
    ctx.strokeRect(-38, -14, 76, 28);
    ctx.restore();
  } else {
    // Subtle tiny nose bump (only for real-nose Tycho/others)
    ctx.strokeStyle = "#b88a68";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(300, 344, 9, -0.5, 1.5);
    ctx.stroke();
  }

  // Mustache for Tycho
  if (role === "tycho") {
    ctx.fillStyle = "#8f3d1e";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(274, 386, 34, 13, -0.14, 0, Math.PI * 2);
    ctx.ellipse(326, 386, 34, 13, 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Reference-style Mouths!
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9;
  if (mood === "shocked") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(270, 412, 60, 30, 14);
    ctx.fill();
    ctx.stroke();
  } else if (mood === "happy" || mood === "mocking") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(300, 412, 34, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (mood === "angry") {
    ctx.beginPath();
    ctx.arc(300, 440, 28, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(276, 420);
    ctx.quadraticCurveTo(300, 434, 328, 414);
    ctx.stroke();
  }
}

function drawMoose(ctx: CanvasRenderingContext2D, eyeOpen = 1): void {
  ctx.clearRect(0, 0, 600, 1000);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.lineJoin = "round";

  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(232, 740);
  ctx.lineTo(228, 965);
  ctx.moveTo(368, 740);
  ctx.lineTo(372, 965);
  ctx.stroke();

  ctx.lineWidth = 10;
  const mGrad = ctx.createRadialGradient(260, 580, 20, 300, 620, 165);
  mGrad.addColorStop(0, "#a87046");
  mGrad.addColorStop(1, "#6b4324");
  ctx.fillStyle = mGrad;
  ctx.beginPath();
  ctx.ellipse(300, 625, 130, 155, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#e3cfa8";
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(300 + dir * 55, 225);
    ctx.quadraticCurveTo(300 + dir * 190, 130, 300 + dir * 205, 215);
    ctx.quadraticCurveTo(300 + dir * 160, 280, 300 + dir * 75, 260);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = "#9c6841";
  ctx.beginPath();
  ctx.ellipse(300, 345, 125, 120, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (eyeOpen < 0.3) {
    ctx.beginPath();
    ctx.moveTo(240, 290);
    ctx.lineTo(270, 290);
    ctx.moveTo(330, 290);
    ctx.lineTo(360, 290);
    ctx.stroke();
  } else {
    for (const ex of [255, 345]) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex, 290, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(ex + 5, 292, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = "#f28b82";
  ctx.beginPath();
  ctx.arc(212, 338, 16, 0, Math.PI * 2);
  ctx.arc(388, 338, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#b57c52";
  ctx.beginPath();
  ctx.ellipse(300, 395, 95, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#e85a70";
  ctx.beginPath();
  ctx.ellipse(320, 444, 20, 26, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

export function createCharacterTexture(opts: CharCardOptions): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 600;
  c.height = 1000;
  const ctx = c.getContext("2d")!;
  if (opts.role === "moose") {
    drawMoose(ctx, opts.eyeOpen ?? 1);
  } else {
    drawBeanPerson(ctx, opts);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function tagNoInk(obj: THREE.Object3D): void {
  obj.userData[NOINK] = true;
}
