import "@fontsource-variable/inter";
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Character3D, Moose3D } from "./Character3D";
import { useSceneFrame } from "./frame";
import {
  CamKey,
  CamKick,
  blinkAt,
  camFromKeys,
  easeInQuad,
  easeOutBack,
  easeOutCubic,
  impactSquash,
  segProgress,
  smoothstep,
} from "./motion";
import { SUBTITLES_MS } from "./subtitles";
import { StageId, WorldStage } from "./world";

export const TOTAL_FRAMES = 2422;

// Cross-dissolve cut points (4 frames before + 4 frames after; both scenes render live frames)
export const DISSOLVE_CUTS = [173, 636, 1189, 1882];

// Rapid directional whip-pan sweeps synced between CameraRig & WhipPanOverlay
export const WHIP_PAN_FRAMES = [872, 1056, 2000];

export interface ShotDef {
  id: number;
  start: number;
  end: number;
  stage: StageId;
  subMode?: string;
}

export const SHOTS: ShotDef[] = [
  { id: 1, start: 0, end: 173, stage: "hook" },
  { id: 2, start: 173, end: 270, stage: "tavern" },
  { id: 3, start: 270, end: 363, stage: "tavern" },
  { id: 4, start: 363, end: 445, stage: "alley" },
  { id: 5, start: 445, end: 516, stage: "alley", subMode: "duel" },
  { id: 6, start: 516, end: 636, stage: "alley" },
  { id: 7, start: 636, end: 712, stage: "vanity" },
  { id: 8, start: 712, end: 872, stage: "vanity" },
  { id: 9, start: 872, end: 965, stage: "court" },
  { id: 10, start: 965, end: 1056, stage: "court" },
  { id: 11, start: 1056, end: 1189, stage: "coast" },
  { id: 12, start: 1189, end: 1330, stage: "banquet" },
  { id: 13, start: 1330, end: 1430, stage: "banquet" },
  { id: 14, start: 1430, end: 1504, stage: "banquet" },
  { id: 15, start: 1504, end: 1581, stage: "banquet", subMode: "peek" },
  { id: 16, start: 1581, end: 1670, stage: "guessing" },
  { id: 17, start: 1670, end: 1882, stage: "rooftop" },
  { id: 18, start: 1882, end: 2000, stage: "chamber" },
  { id: 19, start: 2000, end: 2047, stage: "chamber" },
  { id: 20, start: 2047, end: 2172, stage: "chamber" },
  { id: 21, start: 2172, end: TOTAL_FRAMES, stage: "chamber" },
];

export function getShotDefAt(f: number): ShotDef {
  for (let i = SHOTS.length - 1; i >= 0; i--) {
    if (f >= SHOTS[i].start) return SHOTS[i];
  }
  return SHOTS[0];
}

// Per-shot independent camera keyframes (no cross-shot interpolation leak!)
const SHOT_CAMS: Record<number, { keys: CamKey[]; kicks?: CamKick[] }> = {
  1: {
    keys: [
      { f: 0, pos: [0.0, 1.92, 5.4], look: [0.0, 1.38, 0.25] },
      { f: 173, pos: [0.16, 1.72, 4.18], look: [0.0, 1.38, 0.35] },
    ],
    kicks: [{ f: 32, dur: 12, amp: [0.02, 0.05, 0] }],
  },
  2: {
    keys: [
      { f: 173, pos: [0.0, 2.05, 5.55], look: [0.0, 1.38, 0.25] },
      { f: 270, pos: [-0.25, 1.92, 4.95], look: [-0.12, 1.36, 0.25] },
    ],
  },
  3: {
    keys: [
      { f: 270, pos: [0.1, 1.78, 3.85], look: [0.0, 1.44, 0.4] },
      { f: 363, pos: [-0.08, 1.72, 3.35], look: [0.0, 1.48, 0.4] },
    ],
    kicks: [{ f: 320, dur: 12, amp: [0.04, 0.05, 0] }],
  },
  4: {
    keys: [
      { f: 363, pos: [0.0, 2.0, 5.75], look: [0.0, 1.3, 0.2] },
      { f: 445, pos: [0.0, 1.85, 5.1], look: [0.0, 1.35, 0.3] },
    ],
  },
  5: {
    keys: [
      { f: 445, pos: [0.18, 1.62, 4.25], look: [0.0, 1.42, 0.45] },
      { f: 516, pos: [-0.15, 1.58, 3.8], look: [0.0, 1.46, 0.45] },
    ],
    kicks: [
      { f: 458, dur: 14, amp: [0.11, 0.09, 0.04] },
      { f: 492, dur: 14, amp: [0.13, 0.1, 0.05] },
    ],
  },
  6: {
    keys: [
      { f: 516, pos: [0.25, 1.78, 4.45], look: [0.22, 1.35, 0.4] },
      { f: 636, pos: [0.52, 1.68, 3.55], look: [0.5, 1.42, 0.42] },
    ],
    kicks: [{ f: 516, dur: 16, amp: [0.14, 0.12, 0.06] }],
  },
  7: {
    keys: [
      { f: 636, pos: [-0.2, 1.9, 5.35], look: [-0.25, 1.25, 0.2] },
      { f: 712, pos: [0.2, 1.82, 4.65], look: [0.18, 1.35, 0.25] },
    ],
  },
  8: {
    keys: [
      { f: 712, pos: [-0.1, 1.72, 3.9], look: [0.05, 1.38, 0.45] },
      { f: 872, pos: [-0.22, 1.66, 3.35], look: [-0.1, 1.44, 0.4] },
    ],
    kicks: [{ f: 795, dur: 12, amp: [0.06, 0.08, 0] }],
  },
  9: {
    keys: [
      { f: 872, pos: [0.0, 2.02, 5.65], look: [0.0, 1.3, 0.3] },
      { f: 965, pos: [0.08, 1.88, 5.1], look: [0.0, 1.35, 0.35] },
    ],
  },
  10: {
    keys: [
      { f: 965, pos: [0.08, 1.68, 3.4], look: [0.0, 1.45, 0.35] },
      { f: 1056, pos: [-0.08, 1.64, 3.0], look: [0.0, 1.48, 0.35] },
    ],
  },
  11: {
    keys: [
      { f: 1056, pos: [-0.2, 2.1, 5.7], look: [0.25, 1.35, -0.5] },
      { f: 1189, pos: [0.1, 1.88, 4.95], look: [0.15, 1.38, -0.35] },
    ],
    kicks: [{ f: 1125, dur: 12, amp: [0.05, 0.07, 0] }],
  },
  12: {
    keys: [
      { f: 1189, pos: [0.02, 2.02, 5.6], look: [0.0, 1.22, 0.65] },
      { f: 1330, pos: [0.1, 1.92, 5.2], look: [0.05, 1.24, 0.7] },
    ],
  },
  13: {
    keys: [
      { f: 1330, pos: [0.04, 1.75, 4.72], look: [0.04, 1.18, 0.76] },
      { f: 1430, pos: [0.12, 1.7, 4.45], look: [0.08, 1.16, 0.76] },
    ],
  },
  14: {
    keys: [
      { f: 1430, pos: [-0.15, 2.0, 5.4], look: [0.05, 1.25, 0.65] },
      { f: 1504, pos: [0.1, 1.95, 5.1], look: [0.08, 1.25, 0.65] },
    ],
  },
  15: {
    keys: [
      { f: 1504, pos: [-0.5, 1.75, 4.85], look: [-0.25, 1.35, 0.95] },
      { f: 1581, pos: [-0.38, 1.72, 4.45], look: [-0.15, 1.36, 0.95] },
    ],
  },
  16: {
    keys: [
      { f: 1581, pos: [0.0, 1.95, 5.15], look: [0.0, 1.32, 0.3] },
      { f: 1670, pos: [0.15, 1.88, 4.65], look: [0.0, 1.35, 0.3] },
    ],
  },
  17: {
    keys: [
      { f: 1670, pos: [-0.25, 2.08, 5.75], look: [0.12, 1.52, -0.35] },
      { f: 1882, pos: [0.12, 1.95, 5.15], look: [0.22, 1.52, -0.3] },
    ],
  },
  18: {
    keys: [
      { f: 1882, pos: [-0.15, 1.96, 5.25], look: [-0.25, 1.32, 0.55] },
      { f: 2000, pos: [-0.3, 1.82, 4.55], look: [-0.22, 1.35, 0.62] },
    ],
  },
  19: {
    keys: [
      { f: 2000, pos: [-0.62, 1.78, 4.15], look: [-0.65, 1.42, 0.42] },
      { f: 2047, pos: [-0.72, 1.74, 3.72], look: [-0.75, 1.44, 0.4] },
    ],
  },
  20: {
    keys: [
      { f: 2047, pos: [0.05, 1.92, 5.05], look: [0.05, 1.3, 0.5] },
      { f: 2172, pos: [0.18, 1.84, 4.6], look: [0.12, 1.34, 0.52] },
    ],
  },
  21: {
    keys: [
      { f: 2172, pos: [0.15, 1.88, 4.85], look: [0.0, 1.32, 0.55] },
      { f: 2245, pos: [0.22, 1.82, 4.55], look: [0.1, 1.32, 0.65] },
      { f: 2275, pos: [-0.18, 1.72, 4.15], look: [-0.22, 1.38, 0.5] },
      { f: 2422, pos: [-0.08, 1.76, 4.55], look: [0.0, 1.35, 0.5] },
    ],
    kicks: [{ f: 2265, dur: 15, amp: [0.11, 0.1, 0.04] }],
  },
};

function talkActive(frame: number, speaking: boolean): boolean {
  if (!speaking) return false;
  return Math.floor(frame / 4) % 2 === 0;
}

function gestureSnap(
  frame: number,
  t0: number,
  tHold: number,
  rest: number,
  peak: number
): number {
  if (frame < t0 - 5) return rest;
  if (frame < t0) {
    const p = (frame - (t0 - 5)) / 5;
    return rest - p * 0.22; // 0.16s anticipation pull-back
  }
  if (frame < t0 + 9) {
    const p = (frame - t0) / 9;
    return rest + (peak - rest) * easeOutBack(p);
  }
  if (frame < tHold) return peak;
  const p = smoothstep((frame - tHold) / 10);
  return peak + (rest - peak) * p;
}

function CameraRig({ shotId, frame }: { shotId: number; frame: number }) {
  const { camera } = useThree();
  const targetVec = useMemo(() => new THREE.Vector3(), []);

  const applyCam = () => {
    const cfg = SHOT_CAMS[shotId] ?? SHOT_CAMS[1];
    const { pos, look } = camFromKeys(cfg.keys, frame, { kicks: cfg.kicks });

    let whipOffset = 0;
    for (const wf of WHIP_PAN_FRAMES) {
      if (frame >= wf - 4 && frame < wf) {
        whipOffset += easeInQuad((frame - (wf - 4)) / 4) * 3.8;
      } else if (frame >= wf && frame <= wf + 4) {
        whipOffset -= (1 - easeOutCubic((frame - wf) / 4)) * 3.8;
      }
    }

    camera.position.set(pos.x + whipOffset, pos.y, pos.z);
    targetVec.set(look.x + whipOffset, look.y, look.z);
    camera.lookAt(targetVec);
  };

  applyCam();
  useFrame(() => {
    applyCam();
  });

  return null;
}

function Scene({
  frame,
  forcedShotId,
}: {
  frame: number;
  forcedShotId?: number;
}) {
  const shotDef = forcedShotId
    ? SHOTS.find((s) => s.id === forcedShotId) ?? getShotDefAt(frame)
    : getShotDefAt(frame);
  const sId = shotDef.id;
  const eyeTycho =
    blinkAt(frame, [
      58, 125, 232, 395, 662, 790, 825, 1005, 1245, 1745, 1935, 2262, 2282,
    ]) > 0.45;
  const eyeOther =
    blinkAt(frame, [205, 310, 680, 915, 1110, 1620, 2110, 2340]) > 0.45;

  return (
    <>
      <CameraRig shotId={sId} frame={frame} />
      <WorldStage stage={shotDef.stage} frame={frame} subMode={shotDef.subMode} />

      {/* S1: Hook (0..173) */}
      {sId === 1 && (() => {
        const walkP = segProgress(frame, 0, 32, "easeOut");
        const isWalking = frame < 32;
        const lean = 0.25 + segProgress(frame, 28, 65, "easeOut") * 0.2;
        return (
          <Character3D
            role="tycho"
            mood={frame > 110 ? "shocked" : "smug"}
            nose="brass"
            prop="quadrant"
            pos={[-1.4 + walkP * 1.3, 0, 0.28]}
            rotY={0.18}
            frame={frame}
            eyeOpen={eyeTycho}
            talkActive={talkActive(frame, true)}
            walkPhase={isWalking ? frame * 0.2 : 0}
            squashY={impactSquash(frame, 32, 0.12)}
            leanX={lean}
            headPitch={-0.52 * lean}
            rightArmPitch={gestureSnap(frame, 48, 125, 0.35, 1.08)}
            leftArmPitch={0.28 + Math.sin(frame * 0.14) * 0.16}
          />
        );
      })()}

      {/* S2: Tavern wide (173..270) */}
      {sId === 2 && (
        <>
          <Character3D
            role="tycho"
            mood="angry"
            nose="none"
            leftProp="scroll"
            pos={[-1.08, 0, 0.3]}
            rotY={0.55}
            frame={frame}
            eyeOpen={eyeTycho}
            talkActive={talkActive(frame, frame < 235)}
            leanX={0.26}
            headPitch={-0.14}
            rightArmPitch={gestureSnap(frame, 195, 245, 0.25, 1.18)}
            leftArmPitch={0.55}
          />
          <Character3D
            role="cousin"
            mood="mocking"
            prop="mug"
            pos={[1.08, 0, 0.3]}
            rotY={-0.55}
            frame={frame}
            seed={9}
            eyeOpen={eyeOther}
            talkActive={talkActive(frame, frame >= 220)}
            leanX={0.22}
            headPitch={-0.12}
            rightArmPitch={0.82 + Math.sin(frame * 0.16) * 0.2}
            leftArmPitch={gestureSnap(frame, 230, 265, 0.18, 0.95)}
          />
        </>
      )}

      {/* S3: Tavern tight reaction (270..363) */}
      {sId === 3 && (
        <>
          <Character3D
            role="tycho"
            mood={frame > 320 ? "glare" : "angry"}
            nose="none"
            leftProp="scroll"
            pos={[-0.82, 0, 0.38]}
            rotY={0.85}
            frame={frame}
            eyeOpen={eyeTycho}
            talkActive={talkActive(frame, frame > 300)}
            leanX={0.38}
            headPitch={-0.2}
            squashY={impactSquash(frame, 320, 0.1)}
            rightArmPitch={gestureSnap(frame, 285, 345, 0.35, 1.28)}
            leftArmPitch={0.62}
          />
          <Character3D
            role="cousin"
            mood="mocking"
            prop="mug"
            pos={[0.82, 0, 0.38]}
            rotY={-0.85}
            frame={frame}
            seed={9}
            eyeOpen={eyeOther}
            talkActive={talkActive(frame, frame <= 320)}
            leanX={0.34}
            headPitch={-0.18}
            rightArmPitch={0.95}
            leftArmPitch={gestureSnap(frame, 295, 340, 0.2, 1.1)}
          />
        </>
      )}

      {/* S4: Night alley entrance (363..445) */}
      {sId === 4 && (() => {
        const enterP = segProgress(frame, 363, 415, "easeOut");
        const walking = frame < 415;
        return (
          <>
            <Character3D
              role="tycho"
              mood="glare"
              nose="none"
              prop="sword"
              pos={[-1.95 + enterP * 1.12, 0, 0.42]}
              rotY={1.12}
              frame={frame}
              eyeOpen={eyeTycho}
              walkPhase={walking ? (frame - 363) * 0.18 : 0}
              leanX={0.2}
              rightArmPitch={0.65 + segProgress(frame, 405, 440) * 0.45}
            />
            <Character3D
              role="cousin"
              mood="angry"
              prop="sword"
              pos={[1.95 - enterP * 1.12, 0, 0.42]}
              rotY={-1.12}
              frame={frame}
              seed={9}
              eyeOpen={eyeOther}
              walkPhase={walking ? (frame - 363) * 0.18 + Math.PI : 0}
              leanX={0.2}
              rightArmPitch={0.6 + segProgress(frame, 410, 442) * 0.5}
            />
          </>
        );
      })()}

      {/* S5: Sword clash (445..516) */}
      {sId === 5 && (() => {
        const clash1 = Math.sin(Math.max(0, Math.min(Math.PI, (frame - 450) * 0.24)));
        const clash2 = Math.sin(Math.max(0, Math.min(Math.PI, (frame - 484) * 0.24)));
        const swing = Math.max(clash1, clash2);
        return (
          <>
            <Character3D
              role="tycho"
              mood="angry"
              nose="none"
              prop="sword"
              pos={[-0.76, 0, 0.45]}
              rotY={1.18}
              frame={frame}
              eyeOpen={eyeTycho}
              squashY={Math.min(
                impactSquash(frame, 458, 0.12),
                impactSquash(frame, 492, 0.13)
              )}
              leanX={-0.15 + swing * 0.42}
              headPitch={-0.12}
              rightArmPitch={0.75 + swing * 0.72}
              rightArmOut={-0.25 + swing * 0.3}
              leftArmPitch={-0.25}
            />
            <Character3D
              role="cousin"
              mood="glare"
              prop="sword"
              pos={[0.76, 0, 0.45]}
              rotY={-1.18}
              frame={frame}
              seed={9}
              eyeOpen={eyeOther}
              squashY={Math.min(
                impactSquash(frame, 458, 0.1),
                impactSquash(frame, 492, 0.12)
              )}
              leanX={-0.12 + swing * 0.4}
              headPitch={-0.1}
              rightArmPitch={0.8 + swing * 0.72}
              rightArmOut={-0.22 + swing * 0.28}
              leftArmPitch={-0.2}
            />
          </>
        );
      })()}

      {/* S6: Nose cut aftermath + dust puff + bandage stagger (516..636) */}
      {sId === 6 && (() => {
        const staggerP = segProgress(frame, 550, 628, "smooth");
        const retreatP = segProgress(frame, 516, 585, "easeOut");
        return (
          <>
            <Character3D
              role="cousin"
              mood="shocked"
              prop="sword"
              pos={[-0.95 - retreatP * 1.8, 0, 0.2]}
              rotY={-1.55}
              frame={frame}
              seed={9}
              eyeOpen={eyeOther}
              walkPhase={(frame - 516) * 0.22}
              leanX={0.28}
            />
            <Character3D
              role="tycho"
              mood={frame < 562 ? "shocked" : "glare"}
              nose="bandage"
              sweat
              pos={[0.18 + staggerP * 0.55, 0, 0.5]}
              rotY={-0.2 + staggerP * 0.4}
              frame={frame}
              eyeOpen={frame >= 516 && frame < 556 ? true : eyeTycho}
              squashY={impactSquash(frame, 516, 0.16)}
              walkPhase={frame >= 550 ? (frame - 550) * 0.16 : 0}
              leanX={frame < 550 ? -0.32 : 0.16}
              headPitch={frame < 550 ? 0.12 : -0.06}
              rightArmPitch={1.58}
              rightArmOut={-0.28}
              rightElbow={1.15}
              leftArmPitch={0.35}
            />
          </>
        );
      })()}

      {/* S7: Most would hide indoors forever (636..712) */}
      {sId === 7 && (
        <>
          <Character3D
            role="scholar"
            mood="half_lid"
            pos={[-1.42, 0, -0.15]}
            rotY={0.45}
            frame={frame}
            seed={14}
            eyeOpen={eyeOther}
            seated
            feetUp
            leanX={-0.28}
            headYaw={0.25}
            rightArmPitch={0.8}
            leftArmPitch={0.75}
          />
          <Character3D
            role="tycho"
            mood="glare"
            nose="bandage"
            pos={[0.48, 0, 0.35]}
            rotY={-0.42}
            frame={frame}
            eyeOpen={eyeTycho}
            talkActive={talkActive(frame, true)}
            leanX={0.22}
            headPitch={-0.1}
            rightArmPitch={gestureSnap(frame, 650, 700, 0.25, 0.92)}
            leftArmPitch={0.28}
          />
        </>
      )}

      {/* S8: Forged brass nose & glued with paste (712..872) */}
      {sId === 8 && (() => {
        const hasBrass = frame >= 795;
        const dip = segProgress(frame, 720, 755, "smooth");
        const lift = segProgress(frame, 755, 792, "smooth");
        const armPitch =
          frame < 755
            ? 0.45 + dip * 0.55
            : frame < 795
            ? 1.0 + lift * 0.65
            : gestureSnap(frame, 796, 860, 1.45, 0.35);
        return (
          <Character3D
            role="tycho"
            mood={hasBrass ? "smug" : "glare"}
            nose={hasBrass ? "brass" : "bandage"}
            prop={hasBrass && frame > 815 ? "none" : "brush"}
            pos={[-0.42, 0, 0.4]}
            rotY={0.22}
            frame={frame}
            eyeOpen={eyeTycho}
            talkActive={talkActive(frame, frame > 805)}
            squashY={impactSquash(frame, 795, 0.13)}
            leanX={hasBrass ? -0.24 : 0.32}
            headPitch={hasBrass ? -0.1 : -0.15}
            rightArmPitch={armPitch}
            rightElbow={frame >= 755 && frame < 795 ? 1.05 : 0.35}
            leftArmPitch={0.22}
          />
        );
      })()}

      {/* S9 & S10: Town Square mocking (NO island!) */}
      {(sId === 9 || sId === 10) && (
        <>
          <Character3D
            role="scholar"
            mood="mocking"
            pos={[-1.28, 0, 0.2]}
            rotY={0.72}
            frame={frame}
            seed={14}
            eyeOpen={eyeOther}
            talkActive={talkActive(frame, sId === 9)}
            leanX={0.42}
            headPitch={-0.18}
            rightArmPitch={1.25 + Math.sin(frame * 0.25) * 0.18}
          />
          <Character3D
            role="tycho"
            mood="smug"
            nose="brass"
            prop="quadrant"
            pos={[0, 0, 0.35]}
            rotY={sId === 10 ? 0.08 * Math.sin(frame * 0.08) : 0}
            frame={frame}
            eyeOpen={eyeTycho}
            talkActive={talkActive(frame, sId === 10)}
            leanX={-0.14}
            headPitch={-0.12}
            rightArmPitch={0.88}
            leftArmPitch={0.15}
          />
          <Character3D
            role="cousin"
            mood="mocking"
            leftProp="scroll"
            pos={[1.28, 0, 0.2]}
            rotY={-0.72}
            frame={frame}
            seed={9}
            eyeOpen={eyeOther}
            talkActive={talkActive(frame, sId === 9)}
            leanX={0.38}
            headPitch={-0.16}
            leftArmPitch={1.15 + Math.cos(frame * 0.24) * 0.16}
          />
        </>
      )}

      {/* S11: Coastal shore & King hands Tycho Hven Island (1056..1189) */}
      {sId === 11 && (() => {
        const kingWalk = segProgress(frame, 1056, 1096, "easeOut");
        return (
          <>
            <Character3D
              role="king"
              mood="excited"
              leftProp="deed"
              pos={[-1.9 + kingWalk * 1.05, 0, 0.46]}
              rotY={0.62}
              frame={frame}
              seed={5}
              eyeOpen={eyeOther}
              talkActive={talkActive(frame, frame < 1140)}
              walkPhase={frame < 1096 ? (frame - 1056) * 0.19 : 0}
              leanX={0.22}
              rightArmPitch={gestureSnap(frame, 1098, 1175, 0.3, 1.32)}
              leftArmPitch={0.85}
            />
            <Character3D
              role="tycho"
              mood={frame > 1125 ? "happy" : "excited"}
              nose="brass"
              prop="quadrant"
              pos={[0.86, 0, 0.48]}
              rotY={-0.62}
              frame={frame}
              eyeOpen={eyeTycho}
              squashY={impactSquash(frame, 1125, 0.13)}
              leanX={0.24}
              headPitch={-0.1}
              rightArmPitch={0.82}
              leftArmPitch={gestureSnap(frame, 1125, 1175, 0.2, 0.92)}
            />
          </>
        );
      })()}

      {/* S12, S13, S14, S15: Uraniborg Banquet Hall + Chair3D + Beer-Drinking Moose + Peek */}
      {(sId === 12 || sId === 13 || sId === 14 || sId === 15) && (() => {
        const tychoPos: [number, number, number] =
          sId === 15 ? [0.42, 0, 0.45] : [-0.68, 0, 0.85];
        const moosePos: [number, number, number] =
          sId === 15 ? [1.28, 0, 0.35] : [0.76, 0, 0.72];

        const drink1 =
          segProgress(frame, 1240, 1280, "smooth") *
          (1 - segProgress(frame, 1285, 1320, "smooth"));
        const drink2 =
          segProgress(frame, 1345, 1375, "smooth") *
          (1 - segProgress(frame, 1395, 1425, "smooth"));
        const drinkBlend = sId === 13 ? drink2 : sId === 12 ? drink1 : 0.15;

        return (
          <>
            <Character3D
              role="tycho"
              mood="happy"
              nose="brass"
              prop="mug"
              pos={tychoPos}
              rotY={sId === 15 ? -0.35 : 0.28}
              frame={frame}
              eyeOpen={eyeTycho}
              talkActive={talkActive(frame, true)}
              seated={sId !== 15}
              leanX={sId === 15 ? 0.1 : -0.14 + Math.sin(frame * 0.12) * 0.06}
              rightArmPitch={1.18 + Math.sin(frame * 0.18) * 0.24}
              leftArmPitch={0.45 + Math.cos(frame * 0.18) * 0.2}
            />
            <Moose3D
              pos={moosePos}
              rotY={-0.62}
              frame={frame}
              drinkBlend={drinkBlend}
              eyeOpen={eyeOther}
            />
            {sId === 15 && (
              <Character3D
                role="scholar"
                mood="mocking"
                prop="phone"
                pos={[-0.88, 0, 1.65]}
                rotY={0.95}
                frame={frame}
                seed={14}
                eyeOpen={eyeOther}
                talkActive={talkActive(frame, true)}
                leanX={0.36}
                leanZ={0.32}
                headYaw={-0.25}
                rightArmPitch={0.92}
                rightElbow={0.95}
              />
            )}
          </>
        );
      })()}

      {/* S16: Other scholars just guessing (1581..1670) */}
      {sId === 16 && (
        <>
          <Character3D
            role="scholar"
            mood="half_lid"
            pos={[-0.95, 0, 0.3]}
            rotY={0.4}
            frame={frame}
            seed={14}
            eyeOpen={eyeOther}
            talkActive={talkActive(frame, true)}
            leanX={-0.18}
            headRoll={Math.sin(frame * 0.22) * 0.14}
            rightArmPitch={0.65}
            rightArmOut={-0.55}
            leftArmPitch={0.65}
            leftArmOut={0.55}
          />
          <Character3D
            role="cousin"
            mood="shocked"
            leftProp="scroll"
            pos={[0.95, 0, 0.3]}
            rotY={-0.4}
            frame={frame}
            seed={9}
            eyeOpen={eyeOther}
            leanX={0.25}
            rightArmPitch={1.15 + Math.sin(frame * 0.25) * 0.25}
            leftArmPitch={0.95}
          />
        </>
      )}

      {/* S17: Rooftop Twilight Observatory ("Human GPS") (1670..1882) */}
      {sId === 17 && (() => {
        const walkP = segProgress(frame, 1670, 1712, "easeOut");
        return (
          <Character3D
            role="tycho"
            mood="glare"
            nose="brass"
            prop="quadrant"
            leftProp="key"
            pos={[-1.45 + walkP * 0.85, 0, 0.42]}
            rotY={0.32}
            frame={frame}
            eyeOpen={eyeTycho}
            talkActive={talkActive(frame, frame > 1715)}
            walkPhase={frame < 1712 ? (frame - 1670) * 0.18 : 0}
            leanX={0.24}
            headPitch={-0.18}
            rightArmPitch={1.08 + Math.sin(frame * 0.06) * 0.18}
            leftArmPitch={0.45}
          />
        );
      })()}

      {/* S18 & S19: Cobalt Chamber precision data + Twist fast push-in (1882..2047) */}
      {(sId === 18 || sId === 19) && (
        <Character3D
          role="tycho"
          mood={sId === 19 ? "glare" : "excited"}
          nose="brass"
          leftProp="scroll"
          pos={[-0.95, 0, 0.38]}
          rotY={0.42}
          frame={frame}
          eyeOpen={eyeTycho}
          talkActive={talkActive(frame, true)}
          leanX={sId === 19 ? 0.44 : 0.18}
          headPitch={sId === 19 ? -0.22 : -0.08}
          rightArmPitch={gestureSnap(
            frame,
            sId === 19 ? 2005 : 1915,
            2040,
            0.35,
            1.25
          )}
          leftArmPitch={0.75}
        />
      )}

      {/* S20: Tycho insists Earth = Center while Kepler peeks over ledger (2047..2172) */}
      {sId === 20 && (
        <>
          <Character3D
            role="tycho"
            mood="angry"
            nose="brass"
            pos={[-0.95, 0, 0.38]}
            rotY={0.48}
            frame={frame}
            eyeOpen={eyeTycho}
            talkActive={talkActive(frame, true)}
            leanX={0.3}
            headPitch={-0.14}
            rightArmPitch={1.05 + Math.sin(frame * 0.25) * 0.25}
            leftArmPitch={0.45}
          />
          <Character3D
            role="kepler"
            mood="half_lid"
            leftProp="scroll"
            pos={[1.08, 0, 0.42]}
            rotY={-0.55}
            frame={frame}
            seed={22}
            eyeOpen={eyeOther}
            leanX={0.28}
            headRoll={0.12}
            leftArmPitch={0.82}
          />
        </>
      )}

      {/* S21: Finale — Kepler flips Sun/Earth + Tycho double-blink/shocked recoil/deadpan stare (2172..2422) */}
      {sId === 21 && (() => {
        const keplerWalk = segProgress(frame, 2172, 2215, "easeOut");
        const flipped = frame >= 2255;
        const tychoMood =
          frame < 2262
            ? "smug"
            : frame < 2335
            ? "shocked"
            : "half_lid";
        return (
          <>
            <Character3D
              role="tycho"
              mood={tychoMood}
              nose="brass"
              pos={[-0.98, 0, 0.38]}
              rotY={0.4}
              frame={frame}
              eyeOpen={frame >= 2265 && frame < 2325 ? true : eyeTycho}
              talkActive={talkActive(frame, frame < 2245 || frame > 2350)}
              squashY={impactSquash(frame, 2265, 0.14)}
              leanX={flipped ? -0.32 : 0.18}
              headPitch={flipped ? 0.16 : -0.08}
              headYaw={frame >= 2335 ? -0.35 : 0.15}
              rightArmPitch={flipped ? 0.28 : 0.85}
              leftArmPitch={0.22}
            />
            <Character3D
              role="kepler"
              mood={flipped ? "happy" : "excited"}
              leftProp="scroll"
              pos={[1.2 - keplerWalk * 0.28, 0, 0.45]}
              rotY={-0.5}
              frame={frame}
              seed={22}
              eyeOpen={eyeOther}
              talkActive={talkActive(frame, flipped && frame < 2350)}
              walkPhase={frame < 2215 ? (frame - 2172) * 0.16 : 0}
              squashY={impactSquash(frame, 2265, 0.12)}
              leanX={frame >= 2215 && frame < 2255 ? 0.4 : -0.1}
              rightArmPitch={
                frame >= 2215 && frame < 2255
                  ? 1.18
                  : gestureSnap(frame, 2265, 2390, 0.35, 1.38)
              }
              leftArmPitch={0.92}
            />
          </>
        );
      })()}
    </>
  );
}

function WhipPanOverlay({ frame }: { frame: number }) {
  const wf = WHIP_PAN_FRAMES.find((f) => frame >= f - 4 && frame <= f + 4);
  if (wf === undefined) return null;
  const p = interpolate(frame, [wf - 4, wf + 4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const opacity = Math.sin(p * Math.PI) * 0.72;
  const shift = interpolate(p, [0, 1], [130, -130]);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: -160,
          opacity,
          transform: `translateX(${shift}px) skewX(-14deg)`,
          background:
            "repeating-linear-gradient(90deg, rgba(255,255,255,0) 0px, rgba(255,255,255,0.58) 28px, rgba(15,23,42,0.45) 56px, rgba(255,255,255,0) 96px)",
          filter: "blur(8px)",
        }}
      />
    </AbsoluteFill>
  );
}

export const TychoShort: React.FC<{ withAudio?: boolean }> = ({
  withAudio = false,
}) => {
  const frame = useSceneFrame();
  const { width, height } = useVideoConfig();

  const halfDissolve = 4;
  const dissolveCut = DISSOLVE_CUTS.find(
    (c) => frame >= c - halfDissolve && frame < c + halfDissolve
  );
  const dissolveMix =
    dissolveCut !== undefined
      ? interpolate(
          frame,
          [dissolveCut - halfDissolve, dissolveCut + halfDissolve],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : 1;

  const activeCue = SUBTITLES_MS.find(
    (c) => frame >= c.startFrame && frame < c.endFrame
  );
  const cueAge = activeCue ? Math.max(0, frame - activeCue.startFrame) : 0;
  const popScale = interpolate(cueAge, [0, 3], [0.86, 1], {
    extrapolateRight: "clamp",
  });

  const incomingShotId =
    dissolveCut !== undefined ? getShotDefAt(dissolveCut).id : undefined;
  const outgoingShotId =
    dissolveCut !== undefined ? getShotDefAt(dissolveCut - 1).id : undefined;

  return (
    <AbsoluteFill style={{ backgroundColor: "#141830" }}>
      {/* Incoming / Main 3D Scene (live frame!) */}
      <ThreeCanvas
        shadows
        width={width}
        height={height}
        style={{ width, height, position: "absolute", inset: 0 }}
        camera={{ fov: 46, near: 0.1, far: 100 }}
        gl={{ antialias: true }}
      >
        <Scene frame={frame} forcedShotId={incomingShotId} />
      </ThreeCanvas>

      {/* Outgoing 3D Scene fading smoothly over live frames */}
      {dissolveCut !== undefined && outgoingShotId !== undefined && (
        <AbsoluteFill style={{ opacity: 1 - dissolveMix }}>
          <ThreeCanvas
            shadows
            width={width}
            height={height}
            style={{ width, height, position: "absolute", inset: 0 }}
            camera={{ fov: 46, near: 0.1, far: 100 }}
            gl={{ antialias: true }}
          >
            <Scene frame={frame} forcedShotId={outgoingShotId} />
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
              fontFamily: "'Inter Variable', Inter, Arial Black, sans-serif",
              fontWeight: 900,
              fontSize: 48,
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
