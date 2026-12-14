import React, { useEffect, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Character3D, Moose3D } from "./Character3D";
import { CamKey, CamKick, blinkAt, camFromKeys } from "./motion";
import { SUBTITLES_MS } from "./subtitles";
import { createInkPass } from "./toon";
import { WorldStage } from "./world";

export const TOTAL_FRAMES = 2422;

const DISSOLVE_CUTS = [173, 636, 1189, 1504, 1882, 2172];
const WHIP_PAN_FRAMES = [872, 1056];

function getShotAt(f: number): number {
  if (f < 173) return 1;
  if (f < 363) return 2;
  if (f < 516) return 3;
  if (f < 636) return 4;
  if (f < 872) return 5;
  if (f < 1189) return 6;
  if (f < 1504) return 7;
  if (f < 1882) return 8;
  if (f < 2172) return 9;
  return 10;
}

const CAM_KEYS: CamKey[] = [
  { f: 0, pos: [0.22, 1.85, 5.1], look: [0, 1.5, -0.3], fov: 45 },
  { f: 168, pos: [-0.08, 1.72, 4.15], look: [0, 1.55, -0.3], ease: "smooth", fov: 43 },
  { f: 173, pos: [-0.75, 1.82, 5.8], look: [0, 1.4, -0.3], ease: "easeOut", fov: 47 },
  { f: 358, pos: [0.15, 1.75, 5.4], look: [0, 1.4, -0.3], ease: "smooth", fov: 47 },
  { f: 363, pos: [0.0, 1.48, 5.6], look: [0, 1.45, -0.3], ease: "easeOut", fov: 48 },
  { f: 512, pos: [0.1, 1.58, 4.9], look: [0, 1.45, -0.3], ease: "smooth", fov: 47 },
  { f: 516, pos: [-0.18, 1.72, 4.0], look: [0.0, 1.52, -0.2], ease: "easeOut", fov: 44 },
  { f: 632, pos: [-0.25, 1.78, 4.5], look: [0.0, 1.5, -0.2], ease: "smooth", fov: 45 },
  { f: 636, pos: [0.75, 1.78, 4.3], look: [0, 1.48, -0.4], ease: "easeOut", fov: 44 },
  { f: 868, pos: [-0.2, 1.72, 3.8], look: [0, 1.52, -0.4], via: [0.25, 1.9, 3.8], ease: "smooth", fov: 43 },
  { f: 872, pos: [-0.45, 1.8, 5.85], look: [0, 1.38, -0.5], ease: "easeOut", fov: 47 },
  { f: 1055, pos: [0.05, 1.82, 5.75], look: [0.0, 1.38, -0.8], via: [-0.1, 2.05, 5.4], ease: "smooth", fov: 47 },
  { f: 1185, pos: [0.2, 1.88, 5.65], look: [0.05, 1.38, -1.2], ease: "easeOut", fov: 47 },
  { f: 1189, pos: [-0.45, 1.95, 5.9], look: [0.05, 1.42, -0.3], ease: "easeOut", fov: 48 },
  { f: 1500, pos: [0.45, 1.82, 5.5], look: [0.08, 1.42, -0.3], via: [0.0, 2.15, 5.6], ease: "smooth", fov: 48 },
  { f: 1504, pos: [-0.55, 1.82, 5.7], look: [0.15, 1.45, -0.4], ease: "easeOut", fov: 47 },
  { f: 1878, pos: [0.45, 1.82, 5.3], look: [0.15, 1.45, -0.4], via: [0.0, 2.05, 5.1], ease: "smooth", fov: 47 },
  { f: 1882, pos: [0.0, 1.92, 5.8], look: [0, 1.38, -0.4], ease: "easeOut", fov: 48 },
  { f: 2168, pos: [0.15, 1.8, 5.35], look: [0, 1.38, -0.4], ease: "smooth", fov: 47 },
  { f: 2172, pos: [-0.15, 1.85, 5.85], look: [0, 1.38, -0.4], ease: "easeOut", fov: 48 },
  { f: 2422, pos: [0.1, 1.9, 6.0], look: [0, 1.4, -0.4], ease: "smooth", fov: 48 },
];

const CAM_KICKS: CamKick[] = [
  { f: 420, dur: 14, amp: [0.18, 0.12, 0.08] },
  { f: 475, dur: 14, amp: [0.22, 0.14, 0.1] },
  { f: 2245, dur: 16, amp: [0.2, 0.16, 0.12] },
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
  useLayoutEffect(() => {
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
  const shot = forcedShot ?? getShotAt(frame);
  const cam = camFromKeys(CAM_KEYS, frame, { kicks: CAM_KICKS });
  const fx = useMemo(() => ({ ink: createInkPass() }), []);

  useEffect(
    () => () => {
      (fx.ink as { dispose?: () => void }).dispose?.();
    },
    [fx]
  );

  const blinks = [45, 130, 220, 310, 410, 560, 690, 810, 940, 1110, 1260, 1410, 1590, 1740, 1930, 2090, 2290];
  const eyeOpen = blinkAt(frame, blinks) > 0.35;

  return (
    <>
      <CameraRig pos={cam.pos} look={cam.look} fov={cam.fov} width={width} height={height} />
      <WorldStage shot={shot} frame={frame} />

      {shot === 1 && (
        <Character3D
          role="tycho"
          mood="excited"
          nose="brass"
          prop="quadrant"
          pos={[0, 0, -0.25]}
          rotY={0.08}
          scale={1.06}
          frame={frame}
          eyeOpen={eyeOpen}
        />
      )}

      {shot === 2 && (
        <>
          <Character3D
            role="tycho"
            mood="angry"
            nose="none"
            prop="scroll"
            pos={[-0.78, 0, -0.15]}
            rotY={0.28}
            seed={1}
            frame={frame}
            eyeOpen={eyeOpen}
          />
          <Character3D
            role="cousin"
            mood="angry"
            pos={[0.78, 0, -0.25]}
            rotY={-0.32}
            seed={2}
            frame={frame}
            eyeOpen={eyeOpen}
          />
        </>
      )}

      {shot === 3 && (
        <>
          <Character3D
            role="tycho"
            mood="angry"
            nose="none"
            prop="sword"
            pos={[-0.65 + Math.sin(frame * 0.22) * 0.22, 0, -0.1]}
            rotY={0.35}
            seed={3}
            frame={frame}
            eyeOpen={eyeOpen}
            rightArmRaise={1.45}
          />
          <Character3D
            role="cousin"
            mood="angry"
            prop="sword"
            pos={[0.75 - Math.sin(frame * 0.22) * 0.22, 0, -0.2]}
            rotY={-0.45}
            seed={4}
            frame={frame}
            eyeOpen={eyeOpen}
            rightArmRaise={1.45}
          />
        </>
      )}

      {shot === 4 && (
        <>
          <Character3D
            role="tycho"
            mood="shocked"
            nose="bandage"
            sweat
            pos={[-0.12, 0, 0.15]}
            rotY={0.05}
            scale={1.08}
            seed={5}
            frame={frame}
            eyeOpen={eyeOpen}
            leftArmRaise={1.1}
            rightArmRaise={1.1}
          />
          <Character3D
            role="cousin"
            mood="shocked"
            pos={[1.3 + (frame - 516) * 0.018, 0, -1.7]}
            rotY={-0.6}
            scale={0.85}
            seed={6}
            frame={frame}
            eyeOpen={eyeOpen}
          />
        </>
      )}

      {shot === 5 && (
        <Character3D
          role="tycho"
          mood="excited"
          nose={frame > 725 ? "brass" : "bandage"}
          prop={frame > 725 ? "none" : "brush"}
          pos={[0, 0, -0.3]}
          scale={1.08}
          seed={7}
          frame={frame}
          eyeOpen={eyeOpen}
        />
      )}

      {shot === 6 && (
        <>
          {frame < 1056 ? (
            <>
              <Character3D
                role="tycho"
                mood="smug"
                nose="brass"
                prop="quadrant"
                pos={[-0.68, 0, 0.1]}
                rotY={0.22}
                seed={8}
                frame={frame}
                eyeOpen={eyeOpen}
              />
              <Character3D
                role="scholar"
                mood="mocking"
                pos={[0.75, 0, -0.05]}
                rotY={-0.25}
                seed={9}
                frame={frame}
                eyeOpen={eyeOpen}
              />
            </>
          ) : (
            <>
              <Character3D
                role="tycho"
                mood="happy"
                nose="brass"
                pos={[-0.68, 0, 0.1]}
                rotY={0.22}
                seed={10}
                frame={frame}
                eyeOpen={eyeOpen}
              />
              <Character3D
                role="king"
                mood="happy"
                prop="deed"
                pos={[0.75, 0, 0.0]}
                rotY={-0.28}
                seed={11}
                frame={frame}
                eyeOpen={eyeOpen}
              />
            </>
          )}
        </>
      )}

      {shot === 7 && (
        <>
          <Character3D
            role="tycho"
            mood="happy"
            nose="brass"
            prop="mug"
            seated
            pos={[-0.78, 0.15, -0.15]}
            rotY={0.2}
            seed={12}
            frame={frame}
            eyeOpen={eyeOpen}
          />
          <Moose3D pos={[0.82, 0, -0.25]} rotY={-0.35} scale={1.08} frame={frame} />
        </>
      )}

      {shot === 8 && (
        <>
          <Character3D
            role="tycho"
            mood="smug"
            nose="brass"
            prop="quadrant"
            pos={[-0.45, 0, -0.05]}
            rotY={0.18}
            seed={14}
            frame={frame}
            eyeOpen={eyeOpen}
          />
          <Character3D
            role="scholar"
            mood="mocking"
            pos={[0.92, 0, -0.45]}
            rotY={-0.3}
            scale={0.92}
            seed={15}
            frame={frame}
            eyeOpen={eyeOpen}
          />
        </>
      )}

      {shot === 9 && (
        <Character3D
          role="tycho"
          mood="excited"
          nose="brass"
          prop="scroll"
          pos={[-0.75, 0, -0.45]}
          rotY={0.24}
          seed={16}
          frame={frame}
          eyeOpen={eyeOpen}
        />
      )}

      {shot === 10 && (
        <>
          <Character3D
            role="kepler"
            mood="happy"
            prop="scroll"
            pos={[-0.78, 0, -0.45]}
            rotY={0.25}
            seed={17}
            frame={frame}
            eyeOpen={eyeOpen}
          />
          <Character3D
            role="tycho"
            mood={frame > 2245 ? "shocked" : "smug"}
            nose="brass"
            sweat={frame > 2245}
            pos={[0.82, 0, -0.5]}
            rotY={-0.28}
            scale={0.96}
            seed={18}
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

export const TychoShort: React.FC<{ withAudio?: boolean }> = ({
  withAudio = false,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  // Check if we're inside an 8-frame optical cross-dissolve window (matching reference!)
  const halfDissolve = 4;
  const dissolveCut = DISSOLVE_CUTS.find((c) => frame >= c - halfDissolve && frame < c + halfDissolve);
  const dissolveMix =
    dissolveCut !== undefined
      ? interpolate(frame, [dissolveCut - halfDissolve, dissolveCut + halfDissolve], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;

  // Caption cue + 3-frame pop-in scale matching reference video (top: 68%, paintOrder: stroke fill)
  const activeCue = SUBTITLES_MS.find((c) => frame >= c.startFrame && frame < c.endFrame);
  const cueAge = activeCue ? Math.max(0, frame - activeCue.startFrame) : 0;
  const popScale = interpolate(cueAge, [0, 3], [0.86, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ backgroundColor: "#141830" }}>
      {/* Incoming / Main 3D Scene */}
      <ThreeCanvas
        width={width}
        height={height}
        style={{ width, height, position: "absolute", inset: 0 }}
        camera={{ fov: 46, near: 0.1, far: 100 }}
        gl={{ antialias: true }}
      >
        <Scene
          frame={dissolveCut !== undefined ? Math.max(frame, dissolveCut) : frame}
          forcedShot={dissolveCut !== undefined ? getShotAt(dissolveCut) : undefined}
          width={width}
          height={height}
        />
      </ThreeCanvas>

      {/* Outgoing 3D Scene fading out ONLY during 8-frame cross-dissolve */}
      {dissolveCut !== undefined && (
        <AbsoluteFill style={{ opacity: 1 - dissolveMix }}>
          <ThreeCanvas
            width={width}
            height={height}
            style={{ width, height, position: "absolute", inset: 0 }}
            camera={{ fov: 46, near: 0.1, far: 100 }}
            gl={{ antialias: true }}
          >
            <Scene
              frame={dissolveCut - 1}
              forcedShot={getShotAt(dissolveCut - 1)}
              width={width}
              height={height}
            />
          </ThreeCanvas>
        </AbsoluteFill>
      )}

      {/* Directional Whip-Pan Blur Overlay on rapid location sweeps */}
      <WhipPanOverlay frame={frame} />

      {/* Optional audio track when mix.m4a is present */}
      {withAudio && <Audio src={staticFile("mix.m4a")} />}

      {/* Reference-matched Captions: 68% height, chunky white with OUTSIDE black stroke */}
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
              fontFamily: "Inter, Arial Black, sans-serif",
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
