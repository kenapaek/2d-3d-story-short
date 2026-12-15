import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { INK_COLOR, getToonRamp } from "./toon";

export type CharRole = "amir" | "razak" | "uncle" | "auntie";
export type CharMood =
  | "smug"
  | "angry"
  | "shocked"
  | "happy"
  | "excited"
  | "mocking"
  | "half_lid"
  | "nervous";
export type PropType =
  | "none"
  | "tapau_bag"
  | "phone"
  | "receipt"
  | "cleaver"
  | "teh_ais"
  | "handbrake"
  | "pen";

function buildFaceTexture(opts: {
  mood: CharMood;
  eyeOpen: boolean;
  mustache: boolean;
  glasses: boolean;
  sweat: boolean;
  mouthStep: number;
  talkActive: boolean;
}): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 512);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = INK_COLOR;
  ctx.fillStyle = INK_COLOR;

  const { mood, eyeOpen, mustache, glasses, sweat, mouthStep, talkActive } = opts;

  // EYES
  if (!eyeOpen) {
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(156, 224);
    ctx.lineTo(208, 224);
    ctx.moveTo(304, 224);
    ctx.lineTo(356, 224);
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
  } else if (mood === "half_lid") {
    // Dry unimpressed half-lidded eyes
    for (const ex of [184, 328]) {
      ctx.fillStyle = "#ffffff";
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(ex, 224, 30, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK_COLOR;
      ctx.beginPath();
      ctx.arc(ex, 234, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = INK_COLOR;
    for (const ex of [186, 326]) {
      ctx.beginPath();
      ctx.ellipse(ex, 224, 19, 27, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Rim Glasses (Encik Razak)
  if (glasses) {
    ctx.strokeStyle = "#1d2230";
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.roundRect(128, 178, 112, 90, 22);
    ctx.roundRect(272, 178, 112, 90, 22);
    ctx.moveTo(240, 220);
    ctx.lineTo(272, 220);
    ctx.stroke();
  }

  // EYEBROWS
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = 12;
  if (mood === "angry") {
    ctx.beginPath();
    ctx.moveTo(148, 154);
    ctx.lineTo(222, 188);
    ctx.moveTo(364, 154);
    ctx.lineTo(290, 188);
    ctx.stroke();
  } else if (mood === "shocked" || mood === "nervous") {
    ctx.beginPath();
    ctx.moveTo(146, 152);
    ctx.quadraticCurveTo(184, 132, 220, 154);
    ctx.moveTo(292, 154);
    ctx.quadraticCurveTo(328, 132, 366, 152);
    ctx.stroke();
  } else if (mood === "half_lid") {
    ctx.beginPath();
    ctx.moveTo(150, 174);
    ctx.lineTo(216, 174);
    ctx.moveTo(296, 174);
    ctx.lineTo(362, 174);
    ctx.stroke();
  } else if (mood === "happy" || mood === "mocking") {
    ctx.beginPath();
    ctx.moveTo(154, 172);
    ctx.quadraticCurveTo(184, 158, 214, 172);
    ctx.moveTo(298, 172);
    ctx.quadraticCurveTo(328, 158, 358, 172);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(158, 174);
    ctx.lineTo(214, 168);
    ctx.moveTo(298, 168);
    ctx.lineTo(354, 174);
    ctx.stroke();
  }

  // Sweat drop
  if (sweat || mood === "shocked" || mood === "nervous") {
    ctx.fillStyle = "#7dd3fc";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(412, 126);
    ctx.quadraticCurveTo(444, 180, 412, 206);
    ctx.quadraticCurveTo(380, 180, 412, 126);
    ctx.fill();
    ctx.stroke();
  }

  // Mustache (Encik Razak / Uncle)
  if (mustache) {
    ctx.fillStyle = "#3c3b46";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(226, 304, 34, 12, -0.12, 0, Math.PI * 2);
    ctx.ellipse(286, 304, 34, 12, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // MOUTH (lip-sync step when talkActive is true)
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = 13;
  if (talkActive && mouthStep > 0 && mood !== "shocked") {
    ctx.fillStyle = "#912936";
    const h = mouthStep === 1 ? 36 : 54;
    ctx.beginPath();
    ctx.ellipse(256, 352, 34, h * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Upper teeth glimpse
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(256, 352 - h * 0.25, 22, 9, 0, 0, Math.PI);
    ctx.fill();
  } else if (mood === "shocked") {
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
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(166, 328);
    ctx.quadraticCurveTo(256, 344, 346, 328);
    ctx.quadraticCurveTo(256, 412, 166, 328);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (mood === "mocking") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(202, 332, 108, 52, 20);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(206, 358);
    ctx.lineTo(306, 358);
    ctx.stroke();
  } else if (mood === "nervous") {
    // Wavy nervous grin
    ctx.beginPath();
    ctx.moveTo(198, 352);
    ctx.bezierCurveTo(226, 334, 286, 370, 314, 350);
    ctx.stroke();
  } else if (mood === "happy") {
    ctx.beginPath();
    ctx.arc(256, 324, 46, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();
  } else if (mood === "angry" || mood === "half_lid") {
    ctx.beginPath();
    ctx.arc(256, 384, 40, Math.PI * 1.18, Math.PI * 1.82);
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
  return tex;
}

function buildHairTexture(base: string, stripe: string): THREE.CanvasTexture {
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
  castShadow = true,
}: {
  geo: React.ReactNode;
  color: string;
  map?: THREE.Texture | null;
  pos?: [number, number, number];
  rot?: [number, number, number];
  scale?: [number, number, number];
  outline?: number;
  castShadow?: boolean;
}) {
  const ramp = useMemo(() => getToonRamp(), []);
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <mesh castShadow={castShadow} receiveShadow>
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

function Prop3D({ type }: { type: PropType }) {
  if (type === "none") return null;
  if (type === "tapau_bag") {
    return (
      <group position={[0.04, -0.08, 0.1]} rotation={[0.1, 0, -0.15]}>
        {/* Red plastic tapau bag with white chicken rice foam box inside */}
        <Outlined
          geo={<boxGeometry args={[0.26, 0.24, 0.2]} />}
          color="#ef4444"
          pos={[0, -0.12, 0]}
          outline={1.1}
        />
        <Outlined
          geo={<torusGeometry args={[0.085, 0.018, 8, 16, Math.PI]} />}
          color="#ef4444"
          pos={[0, 0.01, 0]}
          outline={1.15}
        />
      </group>
    );
  }
  if (type === "phone") {
    return (
      <group position={[0.02, 0.08, 0.1]} rotation={[-0.25, 0, 0.1]}>
        <Outlined geo={<boxGeometry args={[0.14, 0.24, 0.024]} />} color="#1f2937" outline={1.14} />
        <mesh position={[0, 0, 0.014]}>
          <planeGeometry args={[0.11, 0.19]} />
          <meshBasicMaterial color="#93c5fd" />
        </mesh>
      </group>
    );
  }
  if (type === "receipt") {
    return (
      <group position={[0.04, 0.08, 0.12]} rotation={[0.1, -0.15, 0.08]}>
        <Outlined geo={<boxGeometry args={[0.26, 0.34, 0.02]} />} color="#fffbeb" outline={1.12} />
        <mesh position={[0, 0.04, 0.012]}>
          <boxGeometry args={[0.18, 0.03, 0.005]} />
          <meshBasicMaterial color="#1f2937" />
        </mesh>
        <mesh position={[0, -0.04, 0.012]}>
          <boxGeometry args={[0.16, 0.025, 0.005]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
      </group>
    );
  }
  if (type === "cleaver") {
    return (
      <group position={[0.05, 0.18, 0.1]} rotation={[0.1, 0, -0.25]}>
        <Outlined geo={<boxGeometry args={[0.04, 0.22, 0.035]} />} color="#854d0e" pos={[0, -0.12, 0]} outline={1.15} />
        <Outlined geo={<boxGeometry args={[0.18, 0.28, 0.02]} />} color="#e2e8f0" pos={[0, 0.12, 0]} outline={1.12} />
      </group>
    );
  }
  if (type === "teh_ais") {
    return (
      <group position={[0.04, 0.08, 0.1]}>
        <Outlined geo={<cylinderGeometry args={[0.095, 0.075, 0.24, 14]} />} color="#d98a47" outline={1.1} />
        <Outlined geo={<cylinderGeometry args={[0.015, 0.015, 0.16, 8]} />} color="#ef4444" pos={[0.02, 0.16, 0]} rot={[0, 0, -0.18]} outline={1.2} />
      </group>
    );
  }
  if (type === "pen") {
    return (
      <group position={[0.02, 0.08, 0.1]} rotation={[0.2, 0, -0.4]}>
        <Outlined geo={<cylinderGeometry args={[0.018, 0.014, 0.28, 8]} />} color="#2563eb" outline={1.2} />
      </group>
    );
  }
  return null;
}

export const Character3D: React.FC<{
  role: CharRole;
  mood: CharMood;
  prop?: PropType;
  leftProp?: PropType;
  sweat?: boolean;
  talkActive?: boolean;
  pos: [number, number, number];
  rotY?: number;
  scale?: number;
  frame: number;
  seed?: number;
  eyeOpen?: boolean;
  seated?: boolean;
  feetUp?: boolean;
  walkPhase?: number;
  headYaw?: number;
  leanX?: number;
  squash?: { sx: number; sy: number };
  rightArmRaise?: number;
  leftArmRaise?: number;
}> = ({
  role,
  mood,
  prop = "none",
  leftProp = "none",
  sweat = false,
  talkActive = false,
  pos,
  rotY = 0,
  scale = 1,
  frame,
  seed = 0,
  eyeOpen = true,
  seated = false,
  feetUp = false,
  walkPhase,
  headYaw = 0,
  leanX = 0,
  squash,
  rightArmRaise = prop !== "none" ? 1.05 : 0.15,
  leftArmRaise = leftProp !== "none" ? 1.05 : 0.15,
}) => {
  const ramp = useMemo(() => getToonRamp(), []);

  const shirtColor =
    role === "amir"
      ? "#1f8a7d"
      : role === "razak"
      ? "#2b3f63"
      : role === "uncle"
      ? "#eab308"
      : "#8b4f9e";

  const skinColor = role === "uncle" ? "#f4dfc9" : role === "razak" ? "#eec9aa" : "#f1cfb0";

  const hairColors: [string, string] =
    role === "amir"
      ? ["#261d19", "#42342d"]
      : role === "razak"
      ? ["#4c4e5c", "#7b7f91"]
      : role === "uncle"
      ? ["#7c808f", "#b2b6c4"]
      : ["#cf5d76", "#f08da3"];

  const hairTex = useMemo(
    () => buildHairTexture(hairColors[0], hairColors[1]),
    [hairColors[0], hairColors[1]]
  );
  useEffect(() => () => hairTex.dispose(), [hairTex]);

  // Separate continuous talkActive boolean from internal 3-frame mouthStep lip-sync
  const mouthStep = talkActive ? Math.floor(frame / 3) % 3 : 0;

  const faceTex = useMemo(
    () =>
      buildFaceTexture({
        mood,
        eyeOpen,
        mustache: role === "razak" || role === "uncle",
        glasses: role === "razak",
        sweat,
        mouthStep,
        talkActive,
      }),
    [mood, eyeOpen, role, sweat, mouthStep, talkActive]
  );
  useEffect(() => () => faceTex.dispose(), [faceTex]);

  // Continuous slow sine breathing & subtle squash (no head jitter while talking!)
  const t = frame * 0.1 + seed * 2.13;
  const breathY = seated || walkPhase !== undefined ? 0 : Math.sin(t) * 0.022;
  const headBreathPitch = Math.sin(frame * 0.08 + seed * 1.7) * 0.035;
  const tilt = walkPhase !== undefined ? Math.sin(walkPhase) * 0.035 : Math.sin(t * 0.65) * 0.02;
  const sy = (squash?.sy ?? 1) * (1 + Math.sin(t) * 0.015);
  const sx = (squash?.sx ?? 1) * (1 - Math.sin(t) * 0.01);

  // Grounded 2-segment walking rig: stance shoe ALWAYS stays flat on y=0!
  const isWalking = walkPhase !== undefined;
  const strideSin = isWalking ? Math.sin(walkPhase) : 0;
  const rThighX = isWalking ? -strideSin * 0.44 : 0;
  const rKneeX = isWalking ? Math.max(0, strideSin) * 0.62 : 0;
  const lThighX = isWalking ? strideSin * 0.44 : 0;
  const lKneeX = isWalking ? Math.max(0, -strideSin) * 0.62 : 0;

  const legTipY = (thighA: number, kneeA: number) =>
    0.88 - 0.44 * Math.cos(thighA) - 0.44 * Math.cos(thighA + kneeA);

  const groundFixY = !seated && !feetUp ? -Math.min(legTipY(rThighX, rKneeX), legTipY(lThighX, lKneeX)) : 0;

  // Arm swing during walking unless raised
  const armSwingR = isWalking && prop === "none" ? strideSin * 0.45 : 0;
  const armSwingL = isWalking && leftProp === "none" ? -strideSin * 0.45 : 0;

  return (
    <group position={[pos[0], pos[1], pos[2]]} rotation={[0, rotY, 0]} scale={scale}>
      {/* Contact shadow blob grounded at y=0.015 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <circleGeometry args={[0.42, 20]} />
        <meshBasicMaterial color="#120e1c" transparent opacity={0.34} />
      </mesh>

      <group position={[0, groundFixY + breathY, 0]} rotation={[leanX, 0, tilt]} scale={[sx, sy, 1]}>
        {/* 2-SEGMENT ARTICULATED STICK LEGS */}
        {seated ? (
          <>
            {[-0.14, 0.14].map((lx, i) => (
              <group key={i} position={[lx, 0.72, 0.1]} rotation={[1.38, 0, 0]}>
                <mesh position={[0, 0.38, 0]} castShadow>
                  <cylinderGeometry args={[0.036, 0.036, 0.76, 10]} />
                  <meshBasicMaterial color={INK_COLOR} />
                </mesh>
                <Outlined
                  geo={<boxGeometry args={[0.16, 0.24, 0.11]} />}
                  color="#262836"
                  pos={[0, 0.76, -0.04]}
                  outline={1.12}
                />
              </group>
            ))}
          </>
        ) : (
          <>
            {[
              { lx: -0.14, thighX: lThighX, kneeX: lKneeX },
              { lx: 0.14, thighX: rThighX, kneeX: rKneeX },
            ].map((leg, i) => (
              <group key={i} position={[leg.lx, 0.88, 0]} rotation={[leg.thighX, 0, 0]}>
                {/* Upper thigh */}
                <mesh position={[0, -0.22, 0]} castShadow>
                  <cylinderGeometry args={[0.036, 0.034, 0.44, 10]} />
                  <meshBasicMaterial color={INK_COLOR} />
                </mesh>
                {/* Knee joint + shin */}
                <group position={[0, -0.44, 0]} rotation={[leg.kneeX, 0, 0]}>
                  <mesh position={[0, -0.22, 0]} castShadow>
                    <cylinderGeometry args={[0.034, 0.032, 0.44, 10]} />
                    <meshBasicMaterial color={INK_COLOR} />
                  </mesh>
                  {/* Flip-flop / shoe at bottom of shin */}
                  <mesh position={[0, -0.42, 0.05]} scale={[1.05, 0.5, 1.45]}>
                    <sphereGeometry args={[0.068, 10, 10]} />
                    <meshBasicMaterial color={role === "amir" ? "#1d4ed8" : INK_COLOR} />
                  </mesh>
                </group>
              </group>
            ))}
          </>
        )}

        {/* COMPACT 3D CAPSULE TORSO */}
        <Outlined
          geo={<capsuleGeometry args={[0.31, 0.42, 10, 18]} />}
          color={shirtColor}
          pos={[0, 1.15, 0]}
          outline={1.07}
        />

        {/* Crisp Collar & Tie / Apron */}
        <mesh position={[0, 1.43, 0.25]} rotation={[0.25, 0, 0]}>
          <coneGeometry args={[0.14, 0.16, 3]} />
          <meshToonMaterial color="#ffffff" gradientMap={ramp} />
        </mesh>
        {role === "razak" && (
          <Outlined
            geo={<boxGeometry args={[0.075, 0.34, 0.04]} />}
            color="#b91c1c"
            pos={[0, 1.24, 0.31]}
            outline={1.15}
          />
        )}
        {role === "uncle" && (
          <Outlined
            geo={<boxGeometry args={[0.42, 0.48, 0.14]} />}
            color="#f8fafc"
            pos={[0, 1.08, 0.24]}
            outline={1.08}
          />
        )}

        {/* 2-SEGMENT ARTICULATED STICK ARMS */}
        {/* Left arm */}
        <group
          position={[-0.31, 1.32, 0.06]}
          rotation={[-(leftArmRaise * 0.45) + armSwingL, 0, -(0.28 + leftArmRaise * 0.65)]}
        >
          <mesh position={[0, -0.13, 0]} castShadow>
            <cylinderGeometry args={[0.032, 0.032, 0.26, 10]} />
            <meshBasicMaterial color={INK_COLOR} />
          </mesh>
          <group position={[0, -0.26, 0]} rotation={[-0.25 - leftArmRaise * 0.2, 0, 0]}>
            <mesh position={[0, -0.13, 0]} castShadow>
              <cylinderGeometry args={[0.03, 0.03, 0.26, 10]} />
              <meshBasicMaterial color={INK_COLOR} />
            </mesh>
            <group position={[0, -0.26, 0]}>
              <mesh>
                <sphereGeometry args={[0.064, 10, 10]} />
                <meshBasicMaterial color={INK_COLOR} />
              </mesh>
              <group rotation={[0, 0, 0.28 + leftArmRaise * 0.65]}>
                <Prop3D type={leftProp} />
              </group>
            </group>
          </group>
        </group>

        {/* Right arm */}
        <group
          position={[0.31, 1.32, 0.06]}
          rotation={[-(rightArmRaise * 0.45) + armSwingR, 0, 0.28 + rightArmRaise * 0.72]}
        >
          <mesh position={[0, -0.13, 0]} castShadow>
            <cylinderGeometry args={[0.032, 0.032, 0.26, 10]} />
            <meshBasicMaterial color={INK_COLOR} />
          </mesh>
          <group position={[0, -0.26, 0]} rotation={[-0.25 - rightArmRaise * 0.2, 0, 0]}>
            <mesh position={[0, -0.13, 0]} castShadow>
              <cylinderGeometry args={[0.03, 0.03, 0.26, 10]} />
              <meshBasicMaterial color={INK_COLOR} />
            </mesh>
            <group position={[0, -0.26, 0]}>
              <mesh>
                <sphereGeometry args={[0.064, 10, 10]} />
                <meshBasicMaterial color={INK_COLOR} />
              </mesh>
              <group rotation={[0, 0, -(0.28 + rightArmRaise * 0.72)]}>
                <Prop3D type={prop} />
              </group>
            </group>
          </group>
        </group>

        {/* BIG ROUND 3D BEAN HEAD WITH COUNTER-PITCH & BREATHING */}
        <group position={[0, 1.94, 0]} rotation={[-0.55 * leanX + headBreathPitch, headYaw, 0]}>
          <Outlined
            geo={<sphereGeometry args={[0.48, 24, 24]} />}
            color={skinColor}
            scale={[1.06, 0.96, 0.96]}
            outline={1.065}
          />

          {/* Hair Cap / Tudung for Auntie */}
          {role === "auntie" ? (
            <group scale={[1.1, 1.03, 1.04]}>
              <mesh>
                <sphereGeometry args={[0.488, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
                <meshToonMaterial map={hairTex} gradientMap={ramp} />
              </mesh>
              <mesh scale={1.055}>
                <sphereGeometry args={[0.488, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
                <meshBasicMaterial color={INK_COLOR} side={THREE.BackSide} />
              </mesh>
            </group>
          ) : (
            <group rotation={[-0.28, 0, 0.06]} scale={[1.075, 0.985, 0.985]}>
              <mesh castShadow>
                <sphereGeometry args={[0.486, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.44]} />
                <meshToonMaterial map={hairTex} gradientMap={ramp} />
              </mesh>
              <mesh scale={1.05}>
                <sphereGeometry args={[0.486, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.44]} />
                <meshBasicMaterial color={INK_COLOR} side={THREE.BackSide} />
              </mesh>
            </group>
          )}

          {/* SNUG 2D FACE PATCH */}
          <mesh position={[0, -0.02, 0.47]}>
            <planeGeometry args={[0.74, 0.74]} />
            <meshBasicMaterial map={faceTex} transparent alphaTest={0.08} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

export const DustBurst: React.FC<{
  pos: [number, number, number];
  frame: number;
  triggerFrame: number;
}> = ({ pos, frame, triggerFrame }) => {
  const dt = frame - triggerFrame;
  if (dt < 0 || dt > 14) return null;
  const p = dt / 14;
  const spread = p * 0.65;
  const s = Math.sin(p * Math.PI) * 0.24;
  if (s <= 0.01) return null;
  return (
    <group position={pos}>
      {[-1, 0, 1].map((dir, i) => (
        <mesh key={i} position={[dir * spread, 0.08 + p * 0.22, (i - 1) * 0.1]}>
          <sphereGeometry args={[s, 10, 10]} />
          <meshBasicMaterial color="#f5ebd6" transparent opacity={1 - p} />
        </mesh>
      ))}
    </group>
  );
};
