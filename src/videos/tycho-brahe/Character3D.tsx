import React, { useMemo } from "react";
import * as THREE from "three";
import { getToonRamp, NOINK } from "./toon";

export type CharRole = "tycho" | "cousin" | "king" | "scholar" | "kepler";
export type CharMood = "smug" | "angry" | "shocked" | "happy" | "excited" | "mocking";
export type NoseMode = "none" | "brass" | "bandage";
export type PropType = "none" | "quadrant" | "sword" | "scroll" | "deed" | "mug" | "brush";

const INK = "#14141c";

const faceCache = new Map<string, THREE.CanvasTexture>();

function getFaceTex(opts: {
  mood: CharMood;
  eyeOpen: boolean;
  mustache: boolean;
  sweat: boolean;
  bandage: boolean;
}): THREE.CanvasTexture {
  const key = `${opts.mood}:${opts.eyeOpen ? 1 : 0}:${opts.mustache ? 1 : 0}:${opts.sweat ? 1 : 0}:${opts.bandage ? 1 : 0}`;
  const hit = faceCache.get(key);
  if (hit) return hit;

  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 512);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;

  const { mood, eyeOpen, mustache, sweat, bandage } = opts;

  // EYES — matched directly to char_details_fullres.jpg
  if (!eyeOpen) {
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(156, 224);
    ctx.lineTo(208, 224);
    ctx.moveTo(304, 224);
    ctx.lineTo(356, 224);
    ctx.stroke();
  } else if (mood === "happy" || mood === "mocking") {
    // Reference boss & cozy coworker curved ^ ^ eyes
    ctx.lineWidth = 15;
    for (const ex of [184, 328]) {
      ctx.beginPath();
      ctx.arc(ex, 236, 30, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  } else if (mood === "shocked") {
    // Reference shocked big white circles + tiny black pinprick pupils
    for (const ex of [184, 328]) {
      ctx.fillStyle = "#ffffff";
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.arc(ex, 224, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(ex, 224, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Reference clean solid black vertical ovals (excited / smug / angry)
    ctx.fillStyle = INK;
    for (const ex of [186, 326]) {
      ctx.beginPath();
      ctx.ellipse(ex, 224, 19, 27, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // EYEBROWS (minimal floating curved strokes like reference)
  ctx.strokeStyle = INK;
  ctx.lineWidth = 12;
  if (mood === "angry") {
    ctx.beginPath();
    ctx.moveTo(148, 160);
    ctx.lineTo(222, 190);
    ctx.moveTo(364, 160);
    ctx.lineTo(290, 190);
    ctx.stroke();
  } else if (mood === "shocked") {
    ctx.beginPath();
    ctx.moveTo(148, 152);
    ctx.quadraticCurveTo(184, 136, 220, 152);
    ctx.moveTo(292, 152);
    ctx.quadraticCurveTo(328, 136, 364, 152);
    ctx.stroke();
  } else if (mood === "happy" || mood === "mocking") {
    ctx.beginPath();
    ctx.moveTo(154, 174);
    ctx.quadraticCurveTo(184, 162, 214, 174);
    ctx.moveTo(298, 174);
    ctx.quadraticCurveTo(328, 162, 358, 174);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(158, 174);
    ctx.lineTo(214, 170);
    ctx.moveTo(298, 170);
    ctx.lineTo(354, 174);
    ctx.stroke();
  }

  // Sweat drop (blue glossy teardrop on upper temple like reference 02_shocked_char)
  if (sweat || mood === "shocked") {
    ctx.fillStyle = "#7dd3fc";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(410, 128);
    ctx.quadraticCurveTo(442, 182, 410, 206);
    ctx.quadraticCurveTo(378, 182, 410, 128);
    ctx.fill();
    ctx.stroke();
  }

  // Bandage across nose bridge (Shot 4)
  if (bandage) {
    ctx.save();
    ctx.translate(256, 272);
    ctx.rotate(-0.14);
    ctx.fillStyle = "#fcf8f0";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(-64, -22, 128, 44, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e8dcc8";
    ctx.fillRect(-20, -16, 40, 32);
    ctx.restore();
  }

  // Subtle neat Tycho mustache (kept compact so it doesn't clutter the clean face)
  if (mustache) {
    ctx.fillStyle = "#8c3d1e";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(222, 308, 38, 14, -0.15, 0, Math.PI * 2);
    ctx.ellipse(290, 308, 38, 14, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // MOUTH — matched directly to char_details_fullres.jpg
  ctx.strokeStyle = INK;
  ctx.lineWidth = 13;
  if (mood === "shocked") {
    // Clenched white teeth grid rounded rect (reference 02_shocked_char)
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(198, 336, 116, 56, 22);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(202, 364);
    ctx.lineTo(310, 364);
    ctx.moveTo(232, 338);
    ctx.lineTo(232, 390);
    ctx.moveTo(256, 338);
    ctx.lineTo(256, 390);
    ctx.moveTo(280, 338);
    ctx.lineTo(280, 390);
    ctx.stroke();
  } else if (mood === "excited") {
    // Wide clean D-shaped white grin with subtle teeth lines (reference 09_happy_closeup)
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(166, 328);
    ctx.quadraticCurveTo(256, 344, 346, 328);
    ctx.quadraticCurveTo(256, 412, 166, 328);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 5;
    for (const tx of [214, 256, 298]) {
      ctx.beginPath();
      ctx.moveTo(tx, 336);
      ctx.lineTo(tx, 368);
      ctx.stroke();
    }
  } else if (mood === "mocking") {
    // Boss-style toothy grin box (reference 03_boss_closeup / 17_twilight_boss)
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(202, 332, 108, 54, 20);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(206, 359);
    ctx.lineTo(306, 359);
    ctx.moveTo(234, 334);
    ctx.lineTo(234, 384);
    ctx.moveTo(256, 334);
    ctx.lineTo(256, 384);
    ctx.moveTo(278, 334);
    ctx.lineTo(278, 384);
    ctx.stroke();
  } else if (mood === "happy") {
    // Clean sweet smile arc (reference 15_two_drinks_closeup)
    ctx.beginPath();
    ctx.arc(256, 324, 46, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();
  } else if (mood === "angry") {
    ctx.beginPath();
    ctx.arc(256, 384, 42, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  } else {
    // Smug curved smile
    ctx.beginPath();
    ctx.moveTo(212, 346);
    ctx.quadraticCurveTo(258, 368, 304, 336);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  faceCache.set(key, tex);
  return tex;
}

const hairCache = new Map<string, THREE.CanvasTexture>();
function getHairTex(base: string, stripe: string): THREE.CanvasTexture {
  const key = `${base}:${stripe}`;
  const hit = hairCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = stripe;
  ctx.lineWidth = 6;
  for (let y = 18; y < 120; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(128, y - 10, 256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  hairCache.set(key, tex);
  return tex;
}

function Outlined({
  geo,
  color,
  map,
  pos = [0, 0, 0],
  rot = [0, 0, 0],
  scale = [1, 1, 1],
  outline = 1.065,
}: {
  geo: React.ReactNode;
  color: string;
  map?: THREE.Texture | null;
  pos?: [number, number, number];
  rot?: [number, number, number];
  scale?: [number, number, number];
  outline?: number;
}) {
  const ramp = useMemo(() => getToonRamp(), []);
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <mesh>
        {geo}
        <meshToonMaterial color={color} gradientMap={ramp} map={map ?? null} />
      </mesh>
      <mesh scale={[outline, outline, outline]} userData={{ [NOINK]: true }}>
        {geo}
        <meshBasicMaterial color={INK} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

function Prop3D({ type }: { type: PropType }) {
  const ramp = useMemo(() => getToonRamp(), []);
  if (type === "none") return null;
  if (type === "sword") {
    return (
      <group rotation={[0.2, 0, -0.35]} position={[0, 0.35, 0.1]}>
        <Outlined geo={<boxGeometry args={[0.055, 0.92, 0.025]} />} color="#e2ebf5" pos={[0, 0.42, 0]} outline={1.15} />
        <Outlined geo={<boxGeometry args={[0.26, 0.055, 0.055]} />} color="#f4c542" pos={[0, -0.02, 0]} outline={1.12} />
      </group>
    );
  }
  if (type === "quadrant") {
    return (
      <group rotation={[0, 0, 0.25]} position={[0.08, 0.12, 0.12]}>
        <mesh>
          <cylinderGeometry args={[0.34, 0.34, 0.045, 20, 1, false, 0, Math.PI * 0.5]} />
          <meshToonMaterial color="#f5bd2e" gradientMap={ramp} />
        </mesh>
        <mesh scale={[1.07, 1.3, 1.07]} userData={{ [NOINK]: true }}>
          <cylinderGeometry args={[0.34, 0.34, 0.045, 20, 1, false, 0, Math.PI * 0.5]} />
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </mesh>
      </group>
    );
  }
  if (type === "scroll" || type === "deed") {
    return (
      <group rotation={[0.15, -0.2, 0.12]} position={[0.05, 0.14, 0.14]}>
        <Outlined geo={<boxGeometry args={[0.34, 0.42, 0.03]} />} color="#fff2d4" outline={1.1} />
        {type === "deed" && (
          <mesh position={[0.08, -0.08, 0.025]}>
            <cylinderGeometry args={[0.065, 0.065, 0.02, 16]} />
            <meshBasicMaterial color="#e03a3a" />
          </mesh>
        )}
      </group>
    );
  }
  if (type === "mug") {
    return (
      <group position={[0.05, 0.1, 0.12]}>
        <Outlined geo={<cylinderGeometry args={[0.13, 0.12, 0.26, 16]} />} color="#b56c35" outline={1.09} />
        <mesh position={[0, 0.14, 0]}>
          <sphereGeometry args={[0.13, 12, 12]} />
          <meshToonMaterial color="#fff9eb" gradientMap={ramp} />
        </mesh>
      </group>
    );
  }
  if (type === "brush") {
    return (
      <group rotation={[0, 0, 0.4]} position={[0, 0.18, 0.12]}>
        <Outlined geo={<cylinderGeometry args={[0.028, 0.028, 0.38, 10]} />} color="#c98548" outline={1.2} />
        <Outlined geo={<boxGeometry args={[0.07, 0.1, 0.04]} />} color="#fff5d6" pos={[0, 0.22, 0]} outline={1.15} />
      </group>
    );
  }
  return null;
}

export const Character3D: React.FC<{
  role: CharRole;
  mood: CharMood;
  nose?: NoseMode;
  prop?: PropType;
  sweat?: boolean;
  pos: [number, number, number];
  rotY?: number;
  scale?: number;
  frame: number;
  seed?: number;
  eyeOpen?: boolean;
  seated?: boolean;
  headYaw?: number;
  leanX?: number;
  rightArmRaise?: number;
  leftArmRaise?: number;
}> = ({
  role,
  mood,
  nose = "none",
  prop = "none",
  sweat = false,
  pos,
  rotY = 0,
  scale = 1,
  frame,
  seed = 0,
  eyeOpen = true,
  seated = false,
  headYaw = 0,
  leanX = 0,
  rightArmRaise = prop !== "none" ? 1.15 : 0.15,
  leftArmRaise = 0.15,
}) => {
  const ramp = useMemo(() => getToonRamp(), []);

  const shirtColor =
    role === "tycho"
      ? "#8f2c56"
      : role === "cousin"
      ? "#2b6cb0"
      : role === "king"
      ? "#d99a1e"
      : role === "kepler"
      ? "#1e7c6c"
      : "#5b627a";

  const skinColor = role === "cousin" ? "#f7e8d8" : "#f7f3ed";

  const hairColors: [string, string] =
    role === "tycho"
      ? ["#8c3d1e", "#b85c34"]
      : role === "cousin"
      ? ["#29242c", "#4b4552"]
      : role === "king"
      ? ["#6e6e78", "#a0a0ad"]
      : role === "kepler"
      ? ["#22222c", "#444454"]
      : ["#3b3842", "#615c6b"];

  const hairTex = useMemo(() => getHairTex(hairColors[0], hairColors[1]), [hairColors[0], hairColors[1]]);

  const faceTex = useMemo(
    () =>
      getFaceTex({
        mood,
        eyeOpen,
        mustache: role === "tycho",
        sweat,
        bandage: nose === "bandage",
      }),
    [mood, eyeOpen, role, sweat, nose]
  );

  // Alive rhythmic breathing + subtle squash/stretch
  const t = frame * 0.11 + seed * 2.13;
  const bob = Math.sin(t) * 0.032;
  const tilt = Math.sin(t * 0.65) * 0.025;
  const sy = 1 + Math.sin(t) * 0.018;
  const sx = 1 - Math.sin(t) * 0.012;

  return (
    <group position={[pos[0], pos[1], pos[2]]} rotation={[0, rotY, 0]} scale={scale}>
      {/* Contact shadow blob */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} userData={{ [NOINK]: true }}>
        <circleGeometry args={[0.42, 20]} />
        <meshBasicMaterial color="#120e1c" transparent opacity={0.34} />
      </mesh>

      <group position={[0, bob, 0]} rotation={[leanX, 0, tilt]} scale={[sx, sy, 1]}>
        {/* LONG THIN 3D BLACK STICK LEGS (reference style!) */}
        {seated ? (
          <>
            {[-0.14, 0.14].map((lx, i) => (
              <group key={i} position={[lx, 0.72, 0.12]} rotation={[1.38, 0, 0]}>
                <mesh position={[0, 0.38, 0]}>
                  <cylinderGeometry args={[0.036, 0.036, 0.76, 10]} />
                  <meshBasicMaterial color={INK} />
                </mesh>
                {/* 3D Wedge Shoe */}
                <Outlined
                  geo={<boxGeometry args={[0.16, 0.24, 0.11]} />}
                  color="#5c4236"
                  pos={[0, 0.78, -0.04]}
                  outline={1.12}
                />
              </group>
            ))}
          </>
        ) : (
          <>
            {[-0.14, 0.14].map((lx, i) => (
              <group key={i} position={[lx, 0.44, 0]}>
                <mesh>
                  <cylinderGeometry args={[0.034, 0.034, 0.88, 10]} />
                  <meshBasicMaterial color={INK} />
                </mesh>
                <mesh position={[0, -0.42, 0.04]} scale={[1, 0.55, 1.4]}>
                  <sphereGeometry args={[0.068, 10, 10]} />
                  <meshBasicMaterial color={INK} />
                </mesh>
              </group>
            ))}
          </>
        )}

        {/* COMPACT 3D CAPSULE TORSO (narrower than the big round head — exact 1.55:1 ratio!) */}
        <Outlined
          geo={<capsuleGeometry args={[0.31, 0.42, 10, 18]} />}
          color={shirtColor}
          pos={[0, 1.15, 0]}
          outline={1.07}
        />

        {/* Crisp 3D Collar & Tie/Gold Chain */}
        <mesh position={[0, 1.43, 0.25]} rotation={[0.25, 0, 0]}>
          <coneGeometry args={[0.14, 0.16, 3]} />
          <meshToonMaterial color="#ffffff" gradientMap={ramp} />
        </mesh>
        {(role === "tycho" || role === "king") && (
          <Outlined
            geo={<boxGeometry args={[0.075, 0.34, 0.04]} />}
            color={role === "tycho" ? "#f5c236" : "#d93838"}
            pos={[0, 1.24, 0.31]}
            outline={1.15}
          />
        )}

        {/* THIN 3D BLACK STICK ARMS + ROUND HANDS + 3D PROPS */}
        {/* Left arm (-Z swings outward left & up) */}
        <group position={[-0.31, 1.32, 0.08]} rotation={[-leftArmRaise * 0.45, 0, -(0.28 + leftArmRaise * 0.65)]}>
          <mesh position={[0, -0.26, 0]}>
            <cylinderGeometry args={[0.033, 0.033, 0.52, 10]} />
            <meshBasicMaterial color={INK} />
          </mesh>
          <mesh position={[0, -0.52, 0]}>
            <sphereGeometry args={[0.064, 10, 10]} />
            <meshBasicMaterial color={INK} />
          </mesh>
        </group>

        {/* Right arm (+Z swings outward right & up, holding 3D prop clearly!) */}
        <group position={[0.31, 1.32, 0.08]} rotation={[-rightArmRaise * 0.45, 0, 0.28 + rightArmRaise * 0.72]}>
          <mesh position={[0, -0.26, 0]}>
            <cylinderGeometry args={[0.033, 0.033, 0.52, 10]} />
            <meshBasicMaterial color={INK} />
          </mesh>
          <group position={[0, -0.52, 0]}>
            <mesh>
              <sphereGeometry args={[0.064, 10, 10]} />
              <meshBasicMaterial color={INK} />
            </mesh>
            <group rotation={[0, 0, -(0.28 + rightArmRaise * 0.72)]}>
              <Prop3D type={prop} />
            </group>
          </group>
        </group>

        {/* BIG ROUND 3D BEAN HEAD SPHERE (no gap on top of torso!) */}
        <group position={[0, 1.94, 0]} rotation={[0, headYaw, 0]}>
          <Outlined
            geo={<sphereGeometry args={[0.48, 24, 24]} />}
            color={skinColor}
            scale={[1.06, 0.96, 0.96]}
            outline={1.065}
          />

          {/* SEAMLESS 3D HAIR CAP hugging upper sphere hemisphere (or Crown for King) */}
          {role === "king" ? (
            <group position={[0, 0.44, 0]}>
              <Outlined
                geo={<cylinderGeometry args={[0.32, 0.28, 0.24, 8]} />}
                color="#f5c236"
                outline={1.08}
              />
              {[-0.18, 0, 0.18].map((cx, idx) => (
                <Outlined
                  key={idx}
                  geo={<coneGeometry args={[0.08, 0.16, 4]} />}
                  color="#ffd54f"
                  pos={[cx, 0.18, 0.16]}
                  outline={1.1}
                />
              ))}
            </group>
          ) : (
            <group rotation={[-0.28, 0, 0.06]} scale={[1.075, 0.985, 0.985]}>
              <mesh>
                <sphereGeometry args={[0.486, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.44]} />
                <meshToonMaterial map={hairTex} gradientMap={ramp} />
              </mesh>
              <mesh scale={1.05} userData={{ [NOINK]: true }}>
                <sphereGeometry args={[0.486, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.44]} />
                <meshBasicMaterial color={INK} side={THREE.BackSide} />
              </mesh>
            </group>
          )}

          {/* SNUG CURVED 2D FACE OVERLAY on front of 3D head */}
          <mesh position={[0, -0.02, 0.468]} userData={{ [NOINK]: true }}>
            <planeGeometry args={[0.74, 0.74]} />
            <meshBasicMaterial map={faceTex} transparent alphaTest={0.08} />
          </mesh>

          {/* SCULPTED 3D GLEAMING BRASS NOSE (ONLY on Tycho!) */}
          {nose === "brass" && (
            <group position={[0, -0.04, 0.495]} rotation={[0.18, 0, 0]}>
              <mesh>
                <cylinderGeometry args={[0.036, 0.062, 0.15, 6]} />
                <meshStandardMaterial
                  color="#ffd54f"
                  metalness={0.55}
                  roughness={0.28}
                  emissive="#c9840a"
                  emissiveIntensity={0.35}
                />
              </mesh>
              <mesh scale={[1.18, 1.1, 1.18]} userData={{ [NOINK]: true }}>
                <cylinderGeometry args={[0.036, 0.062, 0.15, 6]} />
                <meshBasicMaterial color={INK} side={THREE.BackSide} />
              </mesh>
            </group>
          )}
        </group>
      </group>
    </group>
  );
};

export const Moose3D: React.FC<{
  pos: [number, number, number];
  rotY?: number;
  scale?: number;
  frame: number;
}> = ({ pos, rotY = -0.3, scale = 1, frame }) => {
  const bob = Math.sin(frame * 0.13) * 0.035;
  const sway = Math.sin(frame * 0.09) * 0.05;

  return (
    <group position={pos} rotation={[0, rotY, sway]} scale={scale}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} userData={{ [NOINK]: true }}>
        <circleGeometry args={[0.52, 20]} />
        <meshBasicMaterial color="#120e1c" transparent opacity={0.34} />
      </mesh>
      <group position={[0, bob, 0]}>
        {/* 4 thin stick legs */}
        {[
          [-0.22, 0.46, 0.14],
          [0.22, 0.46, 0.14],
          [-0.22, 0.46, -0.14],
          [0.22, 0.46, -0.14],
        ].map((p, i) => (
          <mesh key={i} position={p as [number, number, number]}>
            <cylinderGeometry args={[0.038, 0.034, 0.92, 10]} />
            <meshBasicMaterial color={INK} />
          </mesh>
        ))}

        {/* 3D plump body */}
        <Outlined
          geo={<capsuleGeometry args={[0.38, 0.44, 10, 18]} />}
          color="#8a5a36"
          pos={[0, 1.15, 0]}
          outline={1.065}
        />

        {/* 3D Moose Head + Snout + Antlers */}
        <group position={[0, 1.88, 0.1]}>
          <Outlined geo={<sphereGeometry args={[0.42, 20, 20]} />} color="#9e6a42" outline={1.065} />
          <Outlined
            geo={<capsuleGeometry args={[0.24, 0.22, 10, 16]} />}
            color="#b88156"
            pos={[0, -0.12, 0.34]}
            rot={[0, 0, Math.PI / 2]}
            outline={1.07}
          />
          {/* Cute goofy eyes */}
          {[-0.16, 0.16].map((ex, i) => (
            <group key={i} position={[ex, 0.14, 0.37]}>
              <mesh>
                <sphereGeometry args={[0.085, 12, 12]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
              <mesh position={[0.02, 0, 0.065]}>
                <sphereGeometry args={[0.036, 10, 10]} />
                <meshBasicMaterial color={INK} />
              </mesh>
            </group>
          ))}
          {/* Happy pink tongue */}
          <Outlined
            geo={<capsuleGeometry args={[0.065, 0.1, 8, 12]} />}
            color="#f06277"
            pos={[0.06, -0.3, 0.44]}
            rot={[0.2, 0, -0.2]}
            outline={1.15}
          />
          {/* Giant 3D Antlers */}
          {[-1, 1].map((dir) => (
            <group key={dir} position={[dir * 0.34, 0.34, 0]} rotation={[0, 0, -dir * 0.55]}>
              <Outlined geo={<capsuleGeometry args={[0.06, 0.42, 8, 12]} />} color="#e8d5b0" pos={[0, 0.2, 0]} outline={1.12} />
              <Outlined geo={<capsuleGeometry args={[0.045, 0.24, 8, 10]} />} color="#e8d5b0" pos={[dir * 0.12, 0.32, 0.04]} rot={[0, 0, -dir * 0.5]} outline={1.14} />
            </group>
          ))}
        </group>
      </group>
    </group>
  );
};
