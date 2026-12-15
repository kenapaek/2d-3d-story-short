import React from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, interpolate, staticFile, useVideoConfig } from "remotion";
import { Character3D, DustBurst } from "./Character3D";
import { useSceneFrame } from "./frame";
import { CamKey, CamKick, blinkAt, camFromKeys, clamp01, gestureSnap, impactSquash, smoothstep, stepWalk } from "./motion";
import { SUBTITLES_MS } from "./subtitles";
import { WorldStage } from "./world";

export const TOTAL_FRAMES = 2679;

const DISSOLVE_CUTS = [170, 423, 729, 880, 1139, 1654, 2059, 2510];
const WHIP_PAN_FRAMES = [1282, 1370, 1923];

export function getShotAt20(f: number): number {
  if (f < 170) return 1;
  if (f < 296) return 2;
  if (f < 423) return 3;
  if (f < 570) return 4;
  if (f < 729) return 5;
  if (f < 880) return 6;
  if (f < 1004) return 7;
  if (f < 1139) return 8;
  if (f < 1282) return 9;
  if (f < 1370) return 10;
  if (f < 1513) return 11;
  if (f < 1654) return 12;
  if (f < 1790) return 13;
  if (f < 1923) return 14;
  if (f < 2059) return 15;
  if (f < 2241) return 16;
  if (f < 2399) return 17;
  if (f < 2510) return 18;
  if (f < 2600) return 19;
  return 20;
}

const SHOT_CAMS: Record<number, CamKey[]> = {
  1: [
    { f: 0, pos: [0.35, 1.95, 6.8], look: [0.05, 1.35, 0.2], fov: 46 },
    { f: 169, pos: [0.15, 1.85, 6.25], look: [0.05, 1.35, 0.2], ease: "smooth", fov: 46 },
  ],
  2: [
    { f: 170, pos: [-0.15, 1.85, 5.95], look: [0.08, 1.38, 0.3], fov: 46 },
    { f: 295, pos: [0.18, 1.8, 5.55], look: [0.08, 1.42, 0.3], ease: "smooth", fov: 46 },
  ],
  3: [
    { f: 296, pos: [-0.35, 1.85, 6.1], look: [0, 1.35, 0.2], fov: 46 },
    { f: 422, pos: [0.22, 1.82, 5.75], look: [0, 1.38, 0.2], ease: "smooth", fov: 46 },
  ],
  4: [
    { f: 423, pos: [-0.4, 2.35, 7.25], look: [0, 1.35, -0.3], fov: 47 },
    { f: 569, pos: [0.55, 2.25, 6.85], look: [0.1, 1.35, -0.3], ease: "smooth", fov: 47 },
  ],
  5: [
    { f: 570, pos: [0.22, 2.12, 5.35], look: [0, 1.35, 0.1], fov: 46 },
    { f: 728, pos: [-0.18, 2.08, 5.1], look: [0, 1.35, 0.1], ease: "smooth", fov: 46 },
  ],
  6: [
    { f: 729, pos: [-0.45, 2.0, 6.8], look: [0, 1.35, 0.2], fov: 46 },
    { f: 879, pos: [0.4, 1.92, 6.35], look: [0.15, 1.35, 0.2], ease: "smooth", fov: 46 },
  ],
  7: [
    { f: 880, pos: [-0.3, 1.88, 6.5], look: [0, 1.35, 0.2], fov: 46 },
    { f: 1003, pos: [0.25, 1.84, 6.1], look: [0, 1.35, 0.2], ease: "smooth", fov: 46 },
  ],
  8: [
    { f: 1004, pos: [0.2, 1.88, 6.0], look: [0.05, 1.35, 0.1], fov: 46 },
    { f: 1138, pos: [-0.12, 1.84, 5.65], look: [0.05, 1.38, 0.1], ease: "smooth", fov: 46 },
  ],
  9: [
    { f: 1139, pos: [0.0, 1.88, 5.65], look: [0, 1.42, 0.2], fov: 46 },
    { f: 1281, pos: [0.15, 1.84, 5.05], look: [0, 1.45, 0.2], ease: "easeOut", fov: 45 },
  ],
  10: [
    { f: 1282, pos: [-0.65, 1.9, 6.6], look: [-0.2, 1.15, 0.0], fov: 46 },
    { f: 1369, pos: [0.25, 1.85, 6.2], look: [-0.2, 1.15, 0.0], ease: "smooth", fov: 46 },
  ],
  11: [
    { f: 1370, pos: [-0.3, 1.9, 6.65], look: [0, 1.35, 0.3], fov: 46 },
    { f: 1512, pos: [0.35, 1.88, 6.4], look: [0.1, 1.35, 0.3], ease: "linear", fov: 46 },
  ],
  12: [
    { f: 1513, pos: [0.25, 1.85, 6.35], look: [0, 1.35, 0.3], fov: 46 },
    { f: 1653, pos: [-0.25, 1.82, 5.95], look: [0.1, 1.35, 0.3], ease: "linear", fov: 46 },
  ],
  13: [
    { f: 1654, pos: [0.2, 1.92, 6.45], look: [0.15, 1.35, 0.3], fov: 46 },
    { f: 1789, pos: [0.05, 1.86, 6.05], look: [0.15, 1.35, 0.3], ease: "smooth", fov: 46 },
  ],
  14: [
    { f: 1790, pos: [-0.4, 1.78, 5.5], look: [-0.25, 1.25, -0.2], fov: 45 },
    { f: 1922, pos: [-0.45, 1.72, 5.05], look: [-0.35, 1.25, -0.2], ease: "smooth", fov: 44 },
  ],
  15: [
    { f: 1923, pos: [0.42, 1.85, 5.55], look: [0.38, 1.38, 0.45], fov: 45 },
    { f: 2058, pos: [0.38, 1.8, 5.15], look: [0.38, 1.35, 0.45], ease: "easeOut", fov: 45 },
  ],
  16: [
    { f: 2059, pos: [-0.35, 1.8, 5.65], look: [-0.2, 1.3, -0.15], fov: 45 },
    { f: 2240, pos: [-0.28, 1.78, 5.25], look: [-0.2, 1.3, -0.15], ease: "smooth", fov: 45 },
  ],
  17: [
    { f: 2241, pos: [0.2, 1.92, 6.55], look: [0.1, 1.35, 0.3], fov: 46 },
    { f: 2398, pos: [-0.1, 1.88, 6.2], look: [0.1, 1.35, 0.3], ease: "smooth", fov: 46 },
  ],
  18: [
    { f: 2399, pos: [-0.15, 1.88, 5.85], look: [0, 1.4, 0.35], fov: 46 },
    { f: 2509, pos: [0.05, 1.86, 5.55], look: [0, 1.4, 0.35], ease: "smooth", fov: 46 },
  ],
  19: [
    { f: 2510, pos: [0.0, 1.95, 6.15], look: [0.05, 1.42, 0.35], fov: 46 },
    { f: 2599, pos: [0.12, 1.9, 5.85], look: [0.05, 1.42, 0.35], ease: "smooth", fov: 46 },
  ],
  20: [
    { f: 2600, pos: [0.1, 1.92, 6.2], look: [0.05, 1.38, 0.35], fov: 46 },
    { f: 2679, pos: [0.22, 1.98, 6.75], look: [0.05, 1.38, 0.35], ease: "smooth", fov: 46 },
  ],
};

const CAM_KICKS: CamKick[] = [
  { f: 1195, dur: 14, amp: [0.16, 0.12, 0.08] },
  { f: 1295, dur: 14, amp: [0.18, 0.14, 0.08] },
  { f: 1455, dur: 10, amp: [0.1, 0.14, 0.06] },
  { f: 1660, dur: 10, amp: [0.12, 0.08, 0.06] },
  { f: 1945, dur: 14, amp: [0.16, 0.12, 0.08] },
];

function CameraRig({
  pos,
  look,
  fov,
  width,
  height,
}: {
  pos: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
  width: number;
  height: number;
}) {
  const { camera, gl } = useThree();
  React.useLayoutEffect(() => {
    gl.setSize(width, height, false);
    gl.setViewport(0, 0, width, height);
    gl.setScissor(0, 0, width, height);
    gl.setScissorTest(false);
    camera.position.copy(pos);
    camera.lookAt(look);
    if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
      const pc = camera as THREE.PerspectiveCamera;
      pc.aspect = width / height;
      pc.fov = fov;
      pc.updateProjectionMatrix();
    }
  }, [camera, gl, pos, look, fov, width, height]);
  return null;
}

function Scene({
  frame,
  forcedShot,
  width,
  height,
}: {
  frame: number;
  forcedShot?: number;
  width: number;
  height: number;
}) {
  const shot = forcedShot ?? getShotAt20(frame);
  const camKeys = SHOT_CAMS[shot] ?? SHOT_CAMS[1];
  const cam = camFromKeys(camKeys, frame, { kicks: CAM_KICKS });

  const blinks = [45, 130, 210, 340, 480, 620, 770, 920, 1060, 1200, 1410, 1580, 1710, 1840, 1932, 1940, 2120, 2290, 2450, 2630];
  const eyeOpen = blinkAt(frame, blinks) > 0.35;

  const s6Walk = stepWalk(-0.6, 0.85, frame, 775, 876, 6);
  const s11Walk = stepWalk(-1.15, 1.15, frame, 1372, 1510, 6);
  const s11Air = frame >= 1418 && frame <= 1455 ? Math.sin(clamp01((frame - 1418) / 37) * Math.PI) * 0.82 : 0;
  const s12Walk = stepWalk(-1.1, 1.1, frame, 1515, 1650, 7);

  return (
    <>
      <CameraRig pos={cam.pos} look={cam.look} fov={cam.fov} width={width} height={height} />
      <WorldStage shot={shot} frame={frame} />

      {/* SHOT 1: Amir standing cleanly IN FRONT of cars (z=0.72, x=0.58) */}
      {shot === 1 && (
        <Character3D
          role="amir"
          mood="smug"
          prop="receipt"
          pos={[0.58, 0, 0.72]}
          rotY={-0.18}
          frame={frame}
          eyeOpen={eyeOpen}
          rightArmRaise={gestureSnap(frame, 48, 0.25, 1.15)}
        />
      )}

      {/* SHOT 2: Writing phone number on receipt & praying */}
      {shot === 2 && (
        <Character3D
          role="amir"
          mood={frame > 240 ? "nervous" : "happy"}
          prop="receipt"
          leftProp="pen"
          pos={[0.52, 0, 0.72]}
          rotY={-0.18}
          frame={frame}
          eyeOpen={eyeOpen}
          rightArmRaise={1.0}
          leftArmRaise={frame > 240 ? 1.15 : 0.85}
        />
      )}

      {/* SHOT 3: Swearing 5 minutes flat outside kopitiam */}
      {shot === 3 && (
        <Character3D
          role="amir"
          mood="excited"
          pos={[0, 0, 0.45]}
          rotY={0.05}
          frame={frame}
          eyeOpen={eyeOpen}
          talkActive={frame >= 305 && frame <= 410}
          rightArmRaise={gestureSnap(frame, 320, 0.2, 1.35)}
        />
      )}

      {/* SHOT 4: 12:30 Tuesday packed street */}
      {shot === 4 && (
        <>
          <Character3D
            role="auntie"
            mood="happy"
            prop="tapau_bag"
            pos={[-0.78, 0, 0.45]}
            rotY={0.22}
            frame={frame}
            seed={1}
            eyeOpen={eyeOpen}
          />
          <Character3D
            role="uncle"
            mood="smug"
            pos={[0.78, 0, 0.5]}
            rotY={-0.25}
            frame={frame}
            seed={2}
            eyeOpen={eyeOpen}
          />
        </>
      )}

      {/* SHOT 5: Amir sweating in car cabin cutaway */}
      {shot === 5 && (
        <Character3D
          role="amir"
          mood={frame > 685 ? "excited" : "nervous"}
          sweat={frame <= 685}
          seated
          pos={[0, 0.12, -0.05]}
          rotY={0}
          frame={frame}
          eyeOpen={eyeOpen}
          headYaw={Math.sin(frame * 0.12) * 0.28}
          rightArmRaise={0.85}
          leftArmRaise={0.85}
        />
      )}

      {/* SHOT 6: Pulls alongside black sedan & dashes inside */}
      {shot === 6 && (
        <>
          <Character3D
            role="amir"
            mood="excited"
            pos={[s6Walk.x, 0, 0.68]}
            rotY={0.45}
            walkPhase={s6Walk.walking ? s6Walk.phase : undefined}
            frame={frame}
            eyeOpen={eyeOpen}
          />
          <DustBurst pos={[-0.6, 0, 0.68]} frame={frame} triggerFrame={775} />
        </>
      )}

      {/* SHOT 7: Well-spaced queue behind aunties inside kopitiam */}
      {shot === 7 && (
        <>
          <Character3D
            role="auntie"
            mood="happy"
            pos={[-0.88, 0, 0.18]}
            rotY={0.35}
            frame={frame}
            seed={3}
            eyeOpen={eyeOpen}
          />
          <Character3D
            role="auntie"
            mood="smug"
            pos={[-0.18, 0, 0.38]}
            rotY={0.3}
            frame={frame}
            seed={4}
            eyeOpen={eyeOpen}
          />
          <Character3D
            role="amir"
            mood="nervous"
            sweat
            pos={[0.68, 0, 0.58]}
            rotY={-0.32}
            frame={frame}
            seed={5}
            eyeOpen={eyeOpen}
            talkActive={frame >= 890 && frame <= 965}
          />
        </>
      )}

      {/* SHOT 8: Stall uncle BEHIND counter chopping chicken slowly */}
      {shot === 8 && (
        <>
          <Character3D
            role="uncle"
            mood="half_lid"
            prop="cleaver"
            pos={[-0.38, 0, -0.58]}
            rotY={0.18}
            frame={frame}
            seed={6}
            eyeOpen={eyeOpen}
            rightArmRaise={0.75 + Math.sin(frame * 0.12) * 0.45}
          />
          <Character3D
            role="amir"
            mood="nervous"
            sweat
            pos={[0.78, 0, 0.62]}
            rotY={-0.38}
            frame={frame}
            seed={7}
            eyeOpen={eyeOpen}
            leanX={0.15}
          />
        </>
      )}

      {/* SHOT 9: Phone buzzes + car horn blasts outside */}
      {shot === 9 && (
        <Character3D
          role="amir"
          mood={frame > 1195 ? "shocked" : "nervous"}
          prop="phone"
          leftProp="tapau_bag"
          sweat
          pos={[0.05, 0, 0.5]}
          rotY={0.05}
          frame={frame}
          eyeOpen={eyeOpen}
          leanX={frame > 1195 ? -0.22 : 0.08}
          rightArmRaise={1.2}
          leftArmRaise={0.55}
        />
      )}

      {/* SHOT 10: Black sedan reversing & honking furiously (no face spoiler!) */}
      {shot === 10 && null}

      {/* SHOT 11: Amir leaps cleanly over monsoon drain */}
      {shot === 11 && (
        <>
          <Character3D
            role="amir"
            mood="shocked"
            prop="tapau_bag"
            sweat
            pos={[s11Walk.x, s11Air, 0.45]}
            rotY={0.65}
            feetUp={s11Air > 0.05}
            walkPhase={s11Air <= 0.05 && s11Walk.walking ? s11Walk.phase : undefined}
            squash={impactSquash(frame, 1455, 0.18)}
            leanX={0.22}
            frame={frame}
            eyeOpen={eyeOpen}
            rightArmRaise={0.9}
            leftArmRaise={1.15}
          />
          <DustBurst pos={[-0.35, 0, 0.45]} frame={frame} triggerFrame={1418} />
          <DustBurst pos={[0.45, 0, 0.45]} frame={frame} triggerFrame={1455} />
        </>
      )}

      {/* SHOT 12: Flip-flops slapping concrete while sprinting */}
      {shot === 12 && (
        <>
          <Character3D
            role="amir"
            mood="shocked"
            prop="tapau_bag"
            sweat
            pos={[s12Walk.x, 0, 0.55]}
            rotY={0.68}
            walkPhase={s12Walk.phase}
            leanX={0.28}
            frame={frame}
            eyeOpen={eyeOpen}
            rightArmRaise={0.85}
            leftArmRaise={1.1}
          />
          <DustBurst pos={[s12Walk.x - 0.15, 0, 0.55]} frame={frame} triggerFrame={1545} />
          <DustBurst pos={[s12Walk.x - 0.15, 0, 0.55]} frame={frame} triggerFrame={1595} />
        </>
      )}

      {/* SHOT 13: Reaches black sedan, waving both arms "Sorry, boss!" */}
      {shot === 13 && (
        <>
          <Character3D
            role="amir"
            mood="excited"
            leftProp="tapau_bag"
            sweat
            pos={[0.48, 0, 0.62]}
            rotY={-0.35}
            squash={impactSquash(frame, 1660, 0.18)}
            talkActive={frame >= 1700 && frame <= 1780}
            frame={frame}
            eyeOpen={eyeOpen}
            rightArmRaise={1.3 + Math.sin(frame * 0.45) * 0.3}
            leftArmRaise={1.15 - Math.sin(frame * 0.45) * 0.25}
          />
          <DustBurst pos={[0.48, 0, 0.62]} frame={frame} triggerFrame={1660} />
        </>
      )}

      {/* SHOT 14: Tinted window rolling down inch by inch */}
      {shot === 14 && (
        <Character3D
          role="amir"
          mood="nervous"
          leftProp="tapau_bag"
          sweat
          pos={[0.62, 0, 0.65]}
          rotY={-0.42}
          frame={frame}
          eyeOpen={eyeOpen}
          rightArmRaise={0.4}
          leftArmRaise={0.45}
        />
      )}

      {/* SHOT 15: Smile freezes solid & chicken rice bag drops near asphalt */}
      {shot === 15 && (
        <Character3D
          role="amir"
          mood={frame >= 1945 ? "shocked" : "excited"}
          rightArmRaise={frame >= 1945 ? 0.05 : 1.0}
          leftArmRaise={0.12}
          prop="tapau_bag"
          sweat={frame >= 1945}
          leanX={frame >= 1945 ? -0.24 * smoothstep(1945, 1958, frame) : 0}
          pos={[0.45, 0, 0.62]}
          rotY={-0.2}
          frame={frame}
          eyeOpen={eyeOpen}
        />
      )}

      {/* SHOT 16: Encik Razak sitting cleanly INSIDE the hollow sedan cabin! */}
      {shot === 16 && (
        <>
          <Character3D
            role="razak"
            mood="angry"
            seated
            scale={0.72}
            pos={[-0.6, -0.05, -0.78]}
            rotY={0.35}
            frame={frame}
            eyeOpen={eyeOpen}
            leanX={0.1}
            rightArmRaise={0.55}
            leftArmRaise={0.55}
          />
          <Character3D
            role="amir"
            mood="shocked"
            prop="tapau_bag"
            pos={[0.65, 0, 0.65]}
            rotY={-0.42}
            frame={frame}
            eyeOpen={eyeOpen}
            rightArmRaise={0.1}
          />
        </>
      )}

      {/* SHOT 17: Encik Razak steps beside sedan, points at receipt, shakes head */}
      {shot === 17 && (
        <>
          <Character3D
            role="razak"
            mood="half_lid"
            pos={[-0.48, 0, 0.62]}
            rotY={0.28}
            headYaw={Math.sin((frame - 2241) * 0.22) * 0.25}
            rightArmRaise={gestureSnap(frame, 2275, 0.2, 1.15)}
            frame={frame}
            eyeOpen={eyeOpen}
          />
          <Character3D
            role="amir"
            mood="nervous"
            prop="tapau_bag"
            sweat
            pos={[0.55, 0, 0.65]}
            rotY={-0.32}
            frame={frame}
            eyeOpen={eyeOpen}
            rightArmRaise={0.15}
          />
        </>
      )}

      {/* SHOT 18: "I drove over to treat the whole team to lunch" */}
      {shot === 18 && (
        <>
          <Character3D
            role="razak"
            mood="half_lid"
            pos={[-0.45, 0, 0.62]}
            rotY={0.22}
            leanX={0.26}
            talkActive={frame >= 2404 && frame <= 2495}
            rightArmRaise={gestureSnap(frame, 2415, 0.2, 1.05)}
            frame={frame}
            eyeOpen={eyeOpen}
          />
          <Character3D
            role="amir"
            mood="half_lid"
            prop="tapau_bag"
            pos={[0.58, 0, 0.65]}
            rotY={-0.3}
            leanX={0.14}
            frame={frame}
            eyeOpen={eyeOpen}
            rightArmRaise={0.12}
          />
        </>
      )}

      {/* SHOT 19: "Guess who's buying everyone's teh ais today?" */}
      {shot === 19 && (
        <>
          <Character3D
            role="razak"
            mood="mocking"
            prop="teh_ais"
            pos={[-0.48, 0, 0.62]}
            rotY={0.25}
            talkActive={frame >= 2514 && frame <= 2592}
            rightArmRaise={gestureSnap(frame, 2520, 0.3, 1.25)}
            frame={frame}
            eyeOpen={eyeOpen}
          />
          <Character3D
            role="amir"
            mood="shocked"
            leftProp="tapau_bag"
            sweat
            pos={[0.56, 0, 0.65]}
            rotY={-0.3}
            leanX={-0.18}
            frame={frame}
            eyeOpen={eyeOpen}
          />
        </>
      )}

      {/* SHOT 20: Amir nods silently and hands over his lunch */}
      {shot === 20 && (
        <>
          <Character3D
            role="razak"
            mood="happy"
            pos={[-0.42, 0, 0.62]}
            rotY={0.28}
            rightArmRaise={0.85}
            frame={frame}
            eyeOpen={eyeOpen}
          />
          <Character3D
            role="amir"
            mood="half_lid"
            prop="tapau_bag"
            pos={[0.46, 0, 0.65]}
            rotY={-0.35}
            leanX={0.18 + Math.sin((frame - 2600) * 0.25) * 0.08}
            rightArmRaise={0.95}
            leftArmRaise={0.65}
            frame={frame}
            eyeOpen={eyeOpen}
          />
        </>
      )}
    </>
  );
}

function WhipPanOverlay({ frame }: { frame: number }) {
  const half = 4;
  const hit = WHIP_PAN_FRAMES.find((wf) => Math.abs(frame - wf) <= half);
  if (hit === undefined) return null;
  const p = (frame - (hit - half)) / (half * 2);
  const opacity = interpolate(p, [0, 0.5, 1], [0, 0.85, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const shift = interpolate(p, [0, 1], [120, -120]);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: -160,
          opacity,
          transform: `translateX(${shift}px) skewX(-14deg)`,
          background:
            "repeating-linear-gradient(90deg, rgba(255,255,255,0) 0px, rgba(255,255,255,0.55) 28px, rgba(15,23,42,0.45) 56px, rgba(255,255,255,0) 96px)",
          filter: "blur(8px)",
        }}
      />
    </AbsoluteFill>
  );
}

export const DoubleParkShort: React.FC<{ withAudio?: boolean }> = ({
  withAudio = false,
}) => {
  const frame = useSceneFrame();
  const { width, height } = useVideoConfig();

  const halfDissolve = 4;
  const dissolveCut = DISSOLVE_CUTS.find((c) => frame >= c - halfDissolve && frame < c + halfDissolve);
  const dissolveMix =
    dissolveCut !== undefined
      ? interpolate(frame, [dissolveCut - halfDissolve, dissolveCut + halfDissolve], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;

  const activeCue = SUBTITLES_MS.find((c) => frame >= c.startFrame && frame < c.endFrame);
  const cueAge = activeCue ? Math.max(0, frame - activeCue.startFrame) : 0;
  const popScale = interpolate(cueAge, [0, 3], [0.86, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: "#141830" }}>
      <ThreeCanvas
        shadows
        width={width}
        height={height}
        style={{ width, height, position: "absolute", inset: 0 }}
        camera={{ fov: 46, near: 0.1, far: 100 }}
        gl={{ antialias: true }}
      >
        <Scene
          frame={frame}
          forcedShot={dissolveCut !== undefined ? getShotAt20(dissolveCut) : undefined}
          width={width}
          height={height}
        />
      </ThreeCanvas>

      {dissolveCut !== undefined && (
        <AbsoluteFill style={{ opacity: 1 - dissolveMix }}>
          <ThreeCanvas
            shadows
            width={width}
            height={height}
            style={{ width, height, position: "absolute", inset: 0 }}
            camera={{ fov: 46, near: 0.1, far: 100 }}
            gl={{ antialias: true }}
          >
            <Scene
              frame={frame}
              forcedShot={getShotAt20(dissolveCut - 1)}
              width={width}
              height={height}
            />
          </ThreeCanvas>
        </AbsoluteFill>
      )}

      <WhipPanOverlay frame={frame} />

      {withAudio && <Audio src={staticFile("mix.m4a")} />}

      {activeCue && (
        <div
          style={{
            position: "absolute",
            top: "68%",
            left: "6%",
            right: "6%",
            transform: `translateY(-50%) scale(${popScale})`,
            textAlign: "center",
            pointerEvents: "none",
            overflow: "visible",
          }}
        >
          <span
            style={{
              fontFamily: "'Inter Variable', Inter, sans-serif",
              fontWeight: 900,
              fontSize: 46,
              lineHeight: 1.12,
              color: "#ffffff",
              WebkitTextStroke: "9px #000000",
              paintOrder: "stroke fill",
              textShadow: "0 5px 0 #000000",
            }}
          >
            {activeCue.ms}
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
};
