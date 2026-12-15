import React, { useMemo } from "react";
import * as THREE from "three";
import { getToonRamp, INK_COLOR } from "./toon";

export type CharRole = "tycho" | "cousin" | "king" | "scholar" | "kepler";
export type CharMood =
  | "smug"
  | "angry"
  | "shocked"
  | "happy"
  | "excited"
  | "mocking"
  | "glare"
  | "half_lid";
export type NoseMode = "none" | "brass" | "bandage";
export type PropType =
  | "none"
  | "quadrant"
  | "sword"
  | "scroll"
  | "deed"
  | "mug"
  | "brush"
  | "key"
  | "phone";

const faceCache = new Map<string, THREE.CanvasTexture>();

function getFaceTex(opts: {
  mood: CharMood;
  eyeOpen: boolean;
  mustache: boolean;
  sweat: boolean;
  bandage: boolean;
  mouthStep: number; // 0..3 for talking lip-sync cadence
}): THREE.CanvasTexture {
  const key = `${opts.mood}:${opts.eyeOpen ? 1 : 0}:${opts.mustache ? 1 : 0}:${opts.sweat ? 1 : 0}:${opts.bandage ? 1 : 0}:${opts.mouthStep}`;
  const hit = faceCache.get(key);
  if (hit) return hit;

  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 512);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = INK_COLOR;
  ctx.fillStyle = INK_COLOR;

  const { mood, eyeOpen, mustache, sweat, bandage, mouthStep } = opts;

  // EYES — matched to reference video states
  if (!eyeOpen) {
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(154, 224);
    ctx.lineTo(210, 224);
    ctx.moveTo(302, 224);
    ctx.lineTo(358, 224);
    ctx.stroke();
  } else if (mood === "happy" || mood === "mocking") {
    ctx.lineWidth = 15;
    for (const ex of [184, 328]) {
      ctx.beginPath();
      ctx.arc(ex, 236, 30, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  } else if (mood === "shocked") {
    for (const ex of [184, 328]) {
      ctx.fillStyle = "#ffffff";
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.arc(ex, 224, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK_COLOR;
      ctx.beginPath();
      ctx.arc(ex, 224, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mood === "glare" || mood === "half_lid") {
    // Half-lidded suspicious eyes (reference seq6 f818 / seq8 f1200)
    for (const ex of [186, 326]) {
      ctx.fillStyle = INK_COLOR;
      ctx.beginPath();
      ctx.ellipse(ex, 228, 18, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(ex - 26, 214);
      ctx.lineTo(ex + 26, 214);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = INK_COLOR;
    for (const ex of [186, 326]) {
      ctx.beginPath();
      ctx.ellipse(ex, 224, 19, 27, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // EYEBROWS
  ctx.strokeStyle = INK_COLOR;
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
    ctx.quadraticCurveTo(184, 134, 220, 152);
    ctx.moveTo(292, 152);
    ctx.quadraticCurveTo(328, 134, 364, 152);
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

  // Sweat drop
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

  // Bandage across nose bridge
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

  // Compact Tycho mustache
  if (mustache) {
    ctx.fillStyle = "#8c3d1e";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(222, 308, 38, 14, -0.15, 0, Math.PI * 2);
    ctx.ellipse(290, 308, 38, 14, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // MOUTH — crisp state swaps + talking lip-sync cadence
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = 13;
  if (mouthStep === 2) {
    // Open talking oval (seq5 f468 / seq7 f948)
    ctx.fillStyle = "#7a1d2b";
    ctx.beginPath();
    ctx.ellipse(256, 362, 34, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mouthStep === 1 || mood === "excited") {
    // Wide D-shaped white grin (seq7 f957 / seq8 f1258)
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(168, 330);
    ctx.quadraticCurveTo(256, 344, 344, 330);
    ctx.quadraticCurveTo(256, 412, 168, 330);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 5;
    for (const tx of [214, 256, 298]) {
      ctx.beginPath();
      ctx.moveTo(tx, 338);
      ctx.lineTo(tx, 368);
      ctx.stroke();
    }
  } else if (mood === "shocked" || mood === "mocking" || mouthStep === 3) {
    // Clenched white teeth grid box
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(198, 334, 116, 54, 22);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(202, 361);
    ctx.lineTo(310, 361);
    ctx.moveTo(232, 336);
    ctx.lineTo(232, 386);
    ctx.moveTo(256, 336);
    ctx.lineTo(256, 386);
    ctx.moveTo(280, 336);
    ctx.lineTo(280, 386);
    ctx.stroke();
  } else if (mood === "happy") {
    ctx.beginPath();
    ctx.arc(256, 326, 44, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();
  } else if (mood === "angry") {
    ctx.beginPath();
    ctx.arc(256, 384, 42, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  } else if (mood === "glare" || mood === "half_lid") {
    // Skeptical flat/wavy line
    ctx.beginPath();
    ctx.moveTo(214, 356);
    ctx.lineTo(298, 356);
    ctx.stroke();
  } else {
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
      <mesh castShadow receiveShadow>
        {geo}
        <meshToonMaterial color={color} gradientMap={ramp} map={map ?? null} />
      </mesh>
      <mesh scale={[outline, outline, outline]}>
        {geo}
        <meshBasicMaterial color={INK_COLOR} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

function Prop3D({ type, frame }: { type: PropType; frame: number }) {
  const ramp = useMemo(() => getToonRamp(), []);
  if (type === "none") return null;
  if (type === "sword") {
    return (
      <group rotation={[0.35, 0, 0]} position={[0, 0.02, 0.08]}>
        <Outlined geo={<boxGeometry args={[0.055, 0.96, 0.025]} />} color="#e2ebf5" pos={[0, 0.48, 0]} outline={1.15} />
        <Outlined geo={<boxGeometry args={[0.26, 0.055, 0.055]} />} color="#f4c542" pos={[0, 0.0, 0]} outline={1.12} />
      </group>
    );
  }
  if (type === "quadrant") {
    return (
      <group rotation={[0, 0, 0.25]} position={[0, 0.04, 0.08]}>
        <mesh>
          <cylinderGeometry args={[0.32, 0.32, 0.045, 20, 1, false, 0, Math.PI * 0.5]} />
          <meshToonMaterial color="#f5bd2e" gradientMap={ramp} />
        </mesh>
        <mesh scale={[1.07, 1.3, 1.07]}>
          <cylinderGeometry args={[0.32, 0.32, 0.045, 20, 1, false, 0, Math.PI * 0.5]} />
          <meshBasicMaterial color={INK_COLOR} side={THREE.BackSide} />
        </mesh>
      </group>
    );
  }
  if (type === "scroll" || type === "deed") {
    return (
      <group rotation={[0.15, -0.2, 0.12]} position={[0, 0.08, 0.1]}>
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
    // Counter-balanced mug with foam top
    return (
      <group position={[0, 0.08, 0.1]}>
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
      <group rotation={[0.2, 0, -0.35]} position={[0, 0.06, 0.1]}>
        <Outlined geo={<cylinderGeometry args={[0.026, 0.026, 0.38, 10]} />} color="#c98548" pos={[0, 0.15, 0]} outline={1.2} />
        <Outlined geo={<boxGeometry args={[0.07, 0.1, 0.04]} />} color="#fff5d6" pos={[0, 0.36, 0]} outline={1.15} />
      </group>
    );
  }
  if (type === "key") {
    // Gravity-stabilized swinging keytag (reference seq2 STORAGE key!)
    const swing = Math.sin(frame * 0.18) * 0.12;
    return (
      <group rotation={[0, 0, swing]} position={[0, -0.04, 0.08]}>
        <mesh position={[0, -0.02, 0]}>
          <torusGeometry args={[0.045, 0.012, 8, 16]} />
          <meshBasicMaterial color="#cbd5e1" />
        </mesh>
        <Outlined geo={<boxGeometry args={[0.08, 0.22, 0.025]} />} color="#f4c542" pos={[0, -0.15, 0]} outline={1.15} />
      </group>
    );
  }
  if (type === "phone") {
    return (
      <group position={[0, 0.06, 0.1]}>
        <Outlined geo={<boxGeometry args={[0.2, 0.34, 0.025]} />} color="#1e293b" outline={1.1} />
        <mesh position={[0, 0, 0.015]}>
          <planeGeometry args={[0.16, 0.28]} />
          <meshBasicMaterial color="#7dd3fc" />
        </mesh>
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
  leftProp?: PropType;
  sweat?: boolean;
  pos: [number, number, number];
  rotY?: number;
  scale?: number;
  frame: number;
  seed?: number;
  eyeOpen?: boolean;
  talkActive?: boolean;
  seated?: boolean;
  feetUp?: boolean;
  walkPhase?: number;
  bowLeg?: number;
  squashY?: number;
  leanX?: number;
  leanZ?: number;
  headYaw?: number;
  headPitch?: number;
  headRoll?: number;
  rightArmPitch?: number;
  rightArmOut?: number;
  rightElbow?: number;
  leftArmPitch?: number;
  leftArmOut?: number;
  leftElbow?: number;
}> = ({
  role,
  mood,
  nose = "none",
  prop = "none",
  leftProp = "none",
  sweat = false,
  pos,
  rotY = 0,
  scale = 1,
  frame,
  seed = 0,
  eyeOpen = true,
  talkActive = false,
  seated = false,
  feetUp = false,
  walkPhase = 0,
  bowLeg = 0,
  squashY = 1,
  leanX = 0,
  leanZ = 0,
  headYaw = 0,
  headPitch = 0,
  headRoll = 0,
  rightArmPitch,
  rightArmOut,
  rightElbow,
  leftArmPitch,
  leftArmOut,
  leftElbow,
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

  // Continuous 3-frame lip-sync cadence (talkActive stays constant while speaking -> ZERO head twitch!)
  const mouthStep = talkActive ? Math.floor(frame / 3) % 4 : 0;

  const faceTex = useMemo(
    () =>
      getFaceTex({
        mood,
        eyeOpen,
        mustache: role === "tycho",
        sweat,
        bandage: nose === "bandage",
        mouthStep,
      }),
    [mood, eyeOpen, role, sweat, nose, mouthStep]
  );

  // Reference step-by-step walk cycle with mathematical floor grounding (ZERO floating!)
  const isWalking = Math.abs(walkPhase) > 0.001;
  const strideSin = isWalking ? Math.sin(walkPhase) : 0;
  const walkRoll = isWalking ? strideSin * 0.04 : 0;
  const walkLean = isWalking ? 0.075 : 0;

  // Dual-arm asymmetry: resting arm tucks softly or swings opposite leg
  const rOut = rightArmOut ?? (prop !== "none" ? 0.85 : 0.24);
  const rPitch = rightArmPitch ?? (prop !== "none" ? 0.55 : isWalking ? strideSin * 0.42 : 0.06);
  const rElb = rightElbow ?? (prop !== "none" ? 0.72 : 0.35);

  const lOut = leftArmOut ?? (leftProp !== "none" ? 0.85 : 0.2);
  const lPitch = leftArmPitch ?? (leftProp !== "none" ? 0.55 : isWalking ? -strideSin * 0.42 : -0.04);
  const lElb = leftElbow ?? (leftProp !== "none" ? 0.72 : 0.45);

  // Smooth continuous idle breath (never snaps frequency on talkActive!)
  const t = frame * 0.09 + seed * 2.13;
  const breath = Math.sin(t) * 0.015;
  const headBreathPitch = Math.sin(t * 0.85) * 0.016;
  const bodySy = squashY * (1 + breath * 0.35);
  const bodySx = 1 / Math.sqrt(Math.max(0.6, bodySy));

  // Negative hipX swings foot forward (+Z); positive kneeX bends shin back (-Z) during swing
  const rLegHipX = isWalking ? -strideSin * 0.44 : 0;
  const lLegHipX = isWalking ? strideSin * 0.44 : 0;
  const rKneeX = isWalking ? Math.max(0, strideSin) * 0.62 : 0;
  const lKneeX = isWalking ? Math.max(0, -strideSin) * 0.62 : 0;

  const baseHipY = seated ? 0.66 : 0.84 - bowLeg * 0.12;
  const rTipY = baseHipY - 0.42 * Math.cos(rLegHipX) - 0.42 * Math.cos(rLegHipX + rKneeX);
  const lTipY = baseHipY - 0.42 * Math.cos(lLegHipX) - 0.42 * Math.cos(lLegHipX + lKneeX);
  // Pin the lower (stance) foot strictly at y=0.0 while the swing foot lifts off floor
  const groundFixY = !seated && !feetUp ? -Math.min(rTipY, lTipY) : 0;
  const hipY = baseHipY + groundFixY;

  return (
    <group position={[pos[0], pos[1], pos[2]]} rotation={[0, rotY, 0]} scale={scale}>
      {/* Contact shadow blob strictly at y=0.015 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <circleGeometry args={[0.42, 20]} />
        <meshBasicMaterial color="#120e1c" transparent opacity={0.34} />
      </mesh>

      {/* LEGS: Articulated 2-segment Hip -> Thigh -> Knee -> Shin -> Shoe (planted foot grounded at y=0!) */}
      {feetUp ? (
        <>
          {[-0.14, 0.14].map((lx, i) => (
            <group key={i} position={[lx, 0.68, 0.12]} rotation={[-1.35, 0, 0]}>
              <mesh position={[0, -0.38, 0]}>
                <cylinderGeometry args={[0.036, 0.034, 0.76, 10]} />
                <meshBasicMaterial color={INK_COLOR} />
              </mesh>
              <Outlined
                geo={<boxGeometry args={[0.16, 0.24, 0.12]} />}
                color="#5c4236"
                pos={[0, -0.78, 0.05]}
                outline={1.12}
              />
            </group>
          ))}
        </>
      ) : seated ? (
        <>
          {[-0.15, 0.15].map((lx, i) => (
            <group key={i} position={[lx, 0.68, 0.06]} rotation={[-1.42, 0, 0]}>
              {/* Thigh forward */}
              <mesh position={[0, -0.22, 0]}>
                <cylinderGeometry args={[0.036, 0.034, 0.44, 10]} />
                <meshBasicMaterial color={INK_COLOR} />
              </mesh>
              {/* Knee joint + Shin hanging down to floor */}
              <group position={[0, -0.44, 0]} rotation={[1.42, 0, 0]}>
                <mesh>
                  <sphereGeometry args={[0.038, 8, 8]} />
                  <meshBasicMaterial color={INK_COLOR} />
                </mesh>
                <mesh position={[0, -0.26, 0]}>
                  <cylinderGeometry args={[0.034, 0.032, 0.52, 10]} />
                  <meshBasicMaterial color={INK_COLOR} />
                </mesh>
                <mesh position={[0, -0.52, 0.04]} scale={[1, 0.5, 1.4]}>
                  <sphereGeometry args={[0.066, 10, 10]} />
                  <meshBasicMaterial color={INK_COLOR} />
                </mesh>
              </group>
            </group>
          ))}
        </>
      ) : (
        <>
          {/* Right Leg (-X) */}
          <group position={[-0.14, hipY, 0]} rotation={[rLegHipX, 0, -bowLeg * 0.26]}>
            <mesh position={[0, -0.21, 0]}>
              <cylinderGeometry args={[0.035, 0.033, 0.42, 10]} />
              <meshBasicMaterial color={INK_COLOR} />
            </mesh>
            <group position={[0, -0.42, 0]} rotation={[rKneeX, 0, bowLeg * 0.45]}>
              <mesh>
                <sphereGeometry args={[0.036, 8, 8]} />
                <meshBasicMaterial color={INK_COLOR} />
              </mesh>
              <mesh position={[0, -0.19, 0]}>
                <cylinderGeometry args={[0.033, 0.031, 0.38, 10]} />
                <meshBasicMaterial color={INK_COLOR} />
              </mesh>
              <mesh position={[0, -0.385, 0.045]} scale={[1, 0.52, 1.45]}>
                <sphereGeometry args={[0.068, 10, 10]} />
                <meshBasicMaterial color={INK_COLOR} />
              </mesh>
            </group>
          </group>

          {/* Left Leg (+X) */}
          <group position={[0.14, hipY, 0]} rotation={[lLegHipX, 0, bowLeg * 0.26]}>
            <mesh position={[0, -0.21, 0]}>
              <cylinderGeometry args={[0.035, 0.033, 0.42, 10]} />
              <meshBasicMaterial color={INK_COLOR} />
            </mesh>
            <group position={[0, -0.42, 0]} rotation={[lKneeX, 0, -bowLeg * 0.45]}>
              <mesh>
                <sphereGeometry args={[0.036, 8, 8]} />
                <meshBasicMaterial color={INK_COLOR} />
              </mesh>
              <mesh position={[0, -0.19, 0]}>
                <cylinderGeometry args={[0.033, 0.031, 0.38, 10]} />
                <meshBasicMaterial color={INK_COLOR} />
              </mesh>
              <mesh position={[0, -0.385, 0.045]} scale={[1, 0.52, 1.45]}>
                <sphereGeometry args={[0.068, 10, 10]} />
                <meshBasicMaterial color={INK_COLOR} />
              </mesh>
            </group>
          </group>
        </>
      )}

      {/* UPPER BODY RIG (pivots at grounded hipY for lean-in / drag-back / squash!) */}
      <group
        position={[0, hipY, 0]}
        rotation={[leanX + walkLean, 0, leanZ + walkRoll]}
        scale={[bodySx, bodySy, bodySx]}
      >
        {/* COMPACT 3D CAPSULE TORSO */}
        <Outlined
          geo={<capsuleGeometry args={[0.31, 0.42, 10, 18]} />}
          color={shirtColor}
          pos={[0, 0.31, 0]}
          outline={1.07}
        />

        {/* Lowered Collar & Tie/Chain (zero head clipping!) */}
        <mesh position={[0, 0.55, 0.24]} rotation={[0.28, 0, 0]} scale={[1, 0.72, 1]}>
          <coneGeometry args={[0.14, 0.14, 3]} />
          <meshToonMaterial color="#ffffff" gradientMap={ramp} />
        </mesh>
        {(role === "tycho" || role === "king") && (
          <Outlined
            geo={<boxGeometry args={[0.075, 0.32, 0.04]} />}
            color={role === "tycho" ? "#f5c236" : "#d93838"}
            pos={[0, 0.38, 0.31]}
            outline={1.15}
          />
        )}

        {/* RIGHT ARM (Anatomical Right at -0.31 X, 2-segment articulated!) */}
        <group position={[-0.31, 0.48, 0.04]} rotation={[-rPitch, 0, -rOut]}>
          <mesh position={[0, -0.14, 0]}>
            <cylinderGeometry args={[0.032, 0.03, 0.28, 10]} />
            <meshBasicMaterial color={INK_COLOR} />
          </mesh>
          <group position={[0, -0.28, 0]} rotation={[-rElb, 0, 0]}>
            <mesh>
              <sphereGeometry args={[0.034, 8, 8]} />
              <meshBasicMaterial color={INK_COLOR} />
            </mesh>
            <mesh position={[0, -0.13, 0]}>
              <cylinderGeometry args={[0.03, 0.028, 0.26, 10]} />
              <meshBasicMaterial color={INK_COLOR} />
            </mesh>
            <group position={[0, -0.26, 0]}>
              <mesh>
                <sphereGeometry args={[0.064, 10, 10]} />
                <meshBasicMaterial color={INK_COLOR} />
              </mesh>
              <group rotation={[rPitch + rElb, 0, rOut]}>
                <Prop3D type={prop} frame={frame} />
              </group>
            </group>
          </group>
        </group>

        {/* LEFT ARM (Anatomical Left at +0.31 X, 2-segment articulated!) */}
        <group position={[0.31, 0.48, 0.04]} rotation={[-lPitch, 0, lOut]}>
          <mesh position={[0, -0.14, 0]}>
            <cylinderGeometry args={[0.032, 0.03, 0.28, 10]} />
            <meshBasicMaterial color={INK_COLOR} />
          </mesh>
          <group position={[0, -0.28, 0]} rotation={[-lElb, 0, 0]}>
            <mesh>
              <sphereGeometry args={[0.034, 8, 8]} />
              <meshBasicMaterial color={INK_COLOR} />
            </mesh>
            <mesh position={[0, -0.13, 0]}>
              <cylinderGeometry args={[0.03, 0.028, 0.26, 10]} />
              <meshBasicMaterial color={INK_COLOR} />
            </mesh>
            <group position={[0, -0.26, 0]}>
              <mesh>
                <sphereGeometry args={[0.064, 10, 10]} />
                <meshBasicMaterial color={INK_COLOR} />
              </mesh>
              <group rotation={[lPitch + lElb, 0, -lOut]}>
                <Prop3D type={leftProp} frame={frame} />
              </group>
            </group>
          </group>
        </group>

        {/* BIG ROUND 3D BEAN HEAD + FOLLOW-THROUGH COUNTER-PITCH */}
        <group
          position={[0, 1.09, 0]}
          rotation={[headPitch + headBreathPitch - leanX * 0.55, headYaw, headRoll]}
        >
          <Outlined
            geo={<sphereGeometry args={[0.48, 24, 24]} />}
            color={skinColor}
            scale={[1.06, 0.96, 0.96]}
            outline={1.065}
          />

          {/* SEAMLESS 3D HAIR CAP (or Crown for King) */}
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
              <mesh scale={1.05}>
                <sphereGeometry args={[0.486, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.44]} />
                <meshBasicMaterial color={INK_COLOR} side={THREE.BackSide} />
              </mesh>
            </group>
          )}

          {/* CONFORMAL CURVED SPHERICAL FACE OVERLAY (zero corner floating on yaw!) */}
          <mesh scale={[1.06, 0.96, 0.96]}>
            <sphereGeometry
              args={[0.488, 24, 18, Math.PI * 0.24, Math.PI * 0.52, Math.PI * 0.22, Math.PI * 0.58]}
            />
            <meshBasicMaterial map={faceTex} transparent alphaTest={0.06} depthWrite={false} />
          </mesh>

          {/* SCULPTED 3D GLEAMING BRASS NOSE (ONLY on Tycho!) */}
          {nose === "brass" && (
            <group position={[0, -0.02, 0.49]} rotation={[0.18, 0, 0]}>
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
              <mesh scale={[1.18, 1.1, 1.18]}>
                <cylinderGeometry args={[0.036, 0.062, 0.15, 6]} />
                <meshBasicMaterial color={INK_COLOR} side={THREE.BackSide} />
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
  walkPhase?: number;
  drinkBlend?: number; // 0..1 head dipping down to drink from beer barrel
  eyeOpen?: boolean;
}> = ({ pos, rotY = -0.35, scale = 1, frame, walkPhase = 0, drinkBlend = 0, eyeOpen = true }) => {
  const bob = Math.abs(Math.sin(walkPhase)) * 0.04 + Math.sin(frame * 0.12) * 0.015;
  const legSwing = Math.sin(walkPhase) * 0.32;
  const headDip = drinkBlend * 0.65;
  const headY = 0.72 - drinkBlend * 0.22;

  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={scale}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <circleGeometry args={[0.52, 20]} />
        <meshBasicMaterial color="#120e1c" transparent opacity={0.34} />
      </mesh>

      {/* 4 grounded stick legs with alternating gait */}
      {[
        { p: [-0.22, 0.92, 0.14], s: legSwing },
        { p: [0.22, 0.92, 0.14], s: -legSwing },
        { p: [-0.22, 0.92, -0.14], s: -legSwing },
        { p: [0.22, 0.92, -0.14], s: legSwing },
      ].map((leg, i) => (
        <group key={i} position={leg.p as [number, number, number]} rotation={[leg.s, 0, 0]}>
          <mesh position={[0, -0.46, 0]}>
            <cylinderGeometry args={[0.038, 0.034, 0.92, 10]} />
            <meshBasicMaterial color={INK_COLOR} />
          </mesh>
          <mesh position={[0, -0.9, 0.02]}>
            <cylinderGeometry args={[0.055, 0.06, 0.04, 10]} />
            <meshBasicMaterial color="#2b1e16" />
          </mesh>
        </group>
      ))}

      {/* Plump 3D Body + Neck-Dipping Head */}
      <group position={[0, 1.15 + bob, 0]}>
        <Outlined
          geo={<capsuleGeometry args={[0.38, 0.44, 10, 18]} />}
          color="#8a5a36"
          outline={1.065}
        />

        <group position={[0, headY, 0.12 + drinkBlend * 0.18]} rotation={[headDip, 0, Math.sin(frame * 0.14) * 0.06]}>
          <Outlined geo={<sphereGeometry args={[0.42, 20, 20]} />} color="#9e6a42" outline={1.065} />
          <Outlined
            geo={<capsuleGeometry args={[0.24, 0.22, 10, 16]} />}
            color="#b88156"
            pos={[0, -0.12, 0.34]}
            rot={[0, 0, Math.PI / 2]}
            outline={1.07}
          />
          {[-0.16, 0.16].map((ex, i) => (
            <group key={i} position={[ex, 0.14, 0.37]}>
              {eyeOpen ? (
                <>
                  <mesh>
                    <sphereGeometry args={[0.085, 12, 12]} />
                    <meshBasicMaterial color="#ffffff" />
                  </mesh>
                  <mesh position={[0.02, 0, 0.065]}>
                    <sphereGeometry args={[0.036, 10, 10]} />
                    <meshBasicMaterial color={INK_COLOR} />
                  </mesh>
                </>
              ) : (
                <mesh position={[0, 0, 0.04]}>
                  <boxGeometry args={[0.14, 0.025, 0.02]} />
                  <meshBasicMaterial color={INK_COLOR} />
                </mesh>
              )}
            </group>
          ))}
          <Outlined
            geo={<capsuleGeometry args={[0.065, 0.1, 8, 12]} />}
            color="#f06277"
            pos={[0.06, -0.3, 0.44]}
            rot={[0.2, 0, -0.2]}
            outline={1.15}
          />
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
