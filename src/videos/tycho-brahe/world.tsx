import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  brickTexture,
  cobbleTexture,
  grassTexture,
  makeTexture,
  waterTexture,
  woodTexture,
} from "./paint";
import { getToonRamp } from "./toon";

const INK = "#14141c";

export type StageId =
  | "hook"
  | "tavern"
  | "alley"
  | "vanity"
  | "court"
  | "coast"
  | "banquet"
  | "guessing"
  | "rooftop"
  | "chamber";

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpHex(hexA: string, hexB: string, t: number): string {
  const c = new THREE.Color(hexA);
  c.lerp(new THREE.Color(hexB), Math.max(0, Math.min(1, t)));
  return `#${c.getHexString()}`;
}

function tileWallTexture(base = "#7ac476", line = "#4c8a48"): THREE.CanvasTexture {
  return makeTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = line;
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
    },
    [3, 2]
  );
}

function ceilingGridTexture(): THREE.CanvasTexture {
  return makeTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#e4eaf7";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#a5b0cc";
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

function SignPlaque({
  pos,
  size,
  text,
  sub,
  bg = "#fff4d2",
  fg = "#14141c",
  border = "#14141c",
  rot,
}: {
  pos: [number, number, number];
  size: [number, number];
  text: string;
  sub?: string;
  bg?: string;
  fg?: string;
  border?: string;
  rot?: [number, number, number];
}) {
  const tex = useMemo(
    () =>
      makeTexture(512, 256, (ctx, w, h) => {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = border;
        ctx.lineWidth = 18;
        ctx.strokeRect(9, 9, w - 18, h - 18);
        ctx.fillStyle = fg;
        ctx.font = "900 52px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, w / 2, sub ? h * 0.38 : h * 0.52, w - 56);
        if (sub) {
          ctx.font = "800 32px sans-serif";
          ctx.fillText(sub, w / 2, h * 0.72, w - 56);
        }
      }),
    [text, sub, bg, fg, border]
  );

  useEffect(() => () => tex.dispose(), [tex]);

  return (
    <mesh position={pos} rotation={rot ?? [0, 0, 0]} castShadow receiveShadow>
      <planeGeometry args={size} />
      <meshBasicMaterial map={tex} />
    </mesh>
  );
}

function WallClock({ pos, frame }: { pos: [number, number, number]; frame: number }) {
  const tex = useMemo(
    () =>
      makeTexture(256, 256, (ctx) => {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(128, 128, 114, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#d93b3b";
        ctx.lineWidth = 18;
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.fillStyle = INK;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(128 + Math.sin(a) * 84, 128 - Math.cos(a) * 84, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }),
    []
  );

  useEffect(() => () => tex.dispose(), [tex]);

  const minAngle = -(frame * 0.08);
  const hourAngle = -(frame * 0.012) - 0.8;
  return (
    <group position={pos}>
      <mesh receiveShadow>
        <circleGeometry args={[0.42, 24]} />
        <meshBasicMaterial map={tex} />
      </mesh>
      {/* Center pivot hub */}
      <mesh position={[0, 0, 0.025]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.03, 12]} />
        <meshBasicMaterial color={INK} />
      </mesh>
      {/* Hour hand anchored at center */}
      <group position={[0, 0, 0.018]} rotation={[0, 0, hourAngle]}>
        <mesh position={[0, 0.09, 0]}>
          <boxGeometry args={[0.042, 0.2, 0.015]} />
          <meshBasicMaterial color={INK} />
        </mesh>
      </group>
      {/* Minute hand anchored at center */}
      <group position={[0, 0, 0.022]} rotation={[0, 0, minAngle]}>
        <mesh position={[0, 0.14, 0]}>
          <boxGeometry args={[0.03, 0.3, 0.015]} />
          <meshBasicMaterial color="#d93b3b" />
        </mesh>
      </group>
    </group>
  );
}

function ToonBox({
  pos,
  size,
  color,
  rot,
  map,
  outline = 0.045,
  castShadow = true,
  receiveShadow = true,
}: {
  pos: [number, number, number];
  size: [number, number, number];
  color: string;
  rot?: [number, number, number];
  map?: THREE.Texture | null;
  outline?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}) {
  const ramp = useMemo(() => getToonRamp(), []);
  return (
    <group position={pos} rotation={rot ?? [0, 0, 0]}>
      <mesh castShadow={castShadow} receiveShadow={receiveShadow}>
        <boxGeometry args={size} />
        <meshToonMaterial color={color} gradientMap={ramp} map={map ?? null} />
      </mesh>
      <mesh
        scale={[
          1 + outline / size[0],
          1 + outline / size[1],
          1 + outline / size[2],
        ]}
      >
        <boxGeometry args={size} />
        <meshBasicMaterial color={INK} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

function ToonCyl({
  pos,
  rTop,
  rBot,
  h,
  color,
  rot,
  map,
  radial = 16,
  castShadow = true,
  receiveShadow = true,
}: {
  pos: [number, number, number];
  rTop: number;
  rBot: number;
  h: number;
  color: string;
  rot?: [number, number, number];
  map?: THREE.Texture | null;
  radial?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}) {
  const ramp = useMemo(() => getToonRamp(), []);
  return (
    <group position={pos} rotation={rot ?? [0, 0, 0]}>
      <mesh castShadow={castShadow} receiveShadow={receiveShadow}>
        <cylinderGeometry args={[rTop, rBot, h, radial]} />
        <meshToonMaterial color={color} gradientMap={ramp} map={map ?? null} />
      </mesh>
      <mesh scale={[1.055, 1.025, 1.055]}>
        <cylinderGeometry args={[rTop, rBot, h, radial]} />
        <meshBasicMaterial color={INK} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

function Chair3D({
  pos,
  rotY = 0,
  woodMap,
}: {
  pos: [number, number, number];
  rotY?: number;
  woodMap?: THREE.Texture | null;
}) {
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* Seat slab at y=0.52 */}
      <ToonBox pos={[0, 0.52, 0]} size={[0.78, 0.08, 0.72]} color="#8d5833" map={woodMap} outline={0.03} />
      {/* Four sturdy legs grounded at y=0 */}
      {[-0.31, 0.31].map((lx) =>
        [-0.28, 0.28].map((lz) => (
          <ToonCyl
            key={`${lx}_${lz}`}
            pos={[lx, 0.24, lz]}
            rTop={0.045}
            rBot={0.04}
            h={0.48}
            color="#6f4122"
          />
        ))
      )}
      {/* Backrest posts + panel */}
      <ToonCyl pos={[-0.31, 0.88, -0.29]} rTop={0.045} rBot={0.045} h={0.72} color="#6f4122" />
      <ToonCyl pos={[0.31, 0.88, -0.29]} rTop={0.045} rBot={0.045} h={0.72} color="#6f4122" />
      <ToonBox pos={[0, 1.04, -0.29]} size={[0.7, 0.42, 0.07]} color="#9e633b" map={woodMap} outline={0.03} />
    </group>
  );
}

function EnclosedRoom({
  wallColor,
  wallMap,
  ceilingMap,
  warmSconces = false,
  centerLamp = false,
  sunbeam = false,
  sunbeamOpacity = 0.4,
}: {
  wallColor: string;
  wallMap?: THREE.Texture | null;
  ceilingMap?: THREE.Texture | null;
  warmSconces?: boolean;
  centerLamp?: boolean;
  sunbeam?: boolean;
  sunbeamOpacity?: number;
}) {
  const ramp = useMemo(() => getToonRamp(), []);
  return (
    <group>
      <mesh position={[0, 3.2, -3.8]} receiveShadow>
        <planeGeometry args={[18, 7.2]} />
        <meshToonMaterial color={wallColor} map={wallMap ?? null} gradientMap={ramp} />
      </mesh>
      <mesh position={[-4.8, 3.2, 1.5]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[14, 7.2]} />
        <meshToonMaterial color={wallColor} map={wallMap ?? null} gradientMap={ramp} />
      </mesh>
      <mesh position={[4.8, 3.2, 1.5]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[14, 7.2]} />
        <meshToonMaterial color={wallColor} map={wallMap ?? null} gradientMap={ramp} />
      </mesh>
      <mesh position={[0, 6.2, 1.5]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[18, 14]} />
        <meshToonMaterial color="#eef2fc" map={ceilingMap ?? null} gradientMap={ramp} />
      </mesh>

      {/* High center sconce cleanly clearing plaques below y=3.35 */}
      {centerLamp && (
        <group position={[0, 4.35, -3.55]}>
          <ToonCyl pos={[0, 0.08, 0]} rTop={0.14} rBot={0.28} h={0.22} color="#f5e6c8" />
          <mesh position={[0, -0.05, 0.05]}>
            <sphereGeometry args={[0.14, 12, 12]} />
            <meshBasicMaterial color="#fff3c4" />
          </mesh>
          <mesh position={[0, -0.28, -0.14]}>
            <circleGeometry args={[1.9, 24]} />
            <meshBasicMaterial color="#ffca4f" transparent opacity={0.22} />
          </mesh>
          <pointLight position={[0, -0.2, 0.9]} intensity={3.1} distance={9} color="#ffd580" />
        </group>
      )}

      {warmSconces &&
        [-2.5, 2.5].map((sx, idx) => (
          <group key={idx} position={[sx, 3.4, -3.58]}>
            <ToonBox pos={[0, -0.18, -0.1]} size={[0.12, 0.3, 0.16]} color="#2b2b36" outline={0.02} />
            <mesh>
              <sphereGeometry args={[0.17, 12, 12]} />
              <meshBasicMaterial color="#ffe082" />
            </mesh>
            <mesh position={[0, 0, -0.06]}>
              <circleGeometry args={[1.15, 20]} />
              <meshBasicMaterial color="#ffca28" transparent opacity={0.22} />
            </mesh>
          </group>
        ))}

      {sunbeam && sunbeamOpacity > 0.01 && (
        <mesh position={[0.2, 2.15, -3.72]} rotation={[0, 0, 0.24]}>
          <planeGeometry args={[10.5, 1.35]} />
          <meshBasicMaterial color="#ffe047" transparent opacity={sunbeamOpacity} />
        </mesh>
      )}
    </group>
  );
}

function Bookshelf({ pos }: { pos: [number, number, number] }) {
  const wood = useMemo(() => woodTexture(), []);
  useEffect(() => () => wood.dispose(), [wood]);
  return (
    <group position={pos}>
      <ToonBox pos={[0, 1.4, 0]} size={[1.5, 2.8, 0.55]} color="#7a4b2a" map={wood} />
      <ToonBox pos={[-0.35, 1.85, 0.12]} size={[0.18, 0.52, 0.4]} color="#d94e4e" />
      <ToonBox pos={[-0.12, 1.85, 0.12]} size={[0.16, 0.5, 0.4]} color="#4e94d9" />
      <ToonBox pos={[0.12, 1.85, 0.12]} size={[0.18, 0.54, 0.4]} color="#e6b83a" />
      <ToonBox pos={[0.36, 1.85, 0.12]} size={[0.18, 0.48, 0.4]} color="#52a868" />
    </group>
  );
}

function BrassOrrery({
  pos,
  frame,
  flipProgress,
}: {
  pos: [number, number, number];
  frame: number;
  flipProgress: number;
}) {
  const ramp = useMemo(() => getToonRamp(), []);
  const angle = frame * 0.05;
  const orbitR = 0.72;
  const ringY = 1.18;

  // Smoothly swap Sun & Earth between center (0) and outer ring (orbitR) across flipProgress [0..1]
  const sunR = lerpNum(orbitR, 0, flipProgress);
  const earthR = lerpNum(0, orbitR, flipProgress);

  const sunPos: [number, number, number] = [
    Math.cos(angle) * sunR,
    ringY,
    Math.sin(angle) * sunR,
  ];
  const earthPos: [number, number, number] = [
    Math.cos(angle) * earthR,
    ringY,
    Math.sin(angle) * earthR,
  ];

  return (
    <group position={pos}>
      {/* Weighted pedestal + vertical central spindle */}
      <ToonCyl pos={[0, 0.25, 0]} rTop={0.28} rBot={0.44} h={0.5} color="#c98e27" />
      <ToonCyl pos={[0, 0.85, 0]} rTop={0.07} rBot={0.1} h={0.75} color="#b88424" />
      {/* Orbit track */}
      <mesh position={[0, ringY, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[orbitR, 0.04, 10, 36]} />
        <meshToonMaterial color="#f5c647" gradientMap={ramp} />
      </mesh>
      {/* Mechanical rotating brass support arm */}
      <group position={[0, ringY - 0.08, 0]} rotation={[0, -angle, 0]}>
        <mesh position={[orbitR * 0.5, 0, 0]} castShadow>
          <boxGeometry args={[orbitR, 0.04, 0.04]} />
          <meshToonMaterial color="#d49b2f" gradientMap={ramp} />
        </mesh>
      </group>
      {/* Glowing Sun */}
      <mesh position={sunPos} castShadow>
        <sphereGeometry args={[0.25, 20, 20]} />
        <meshStandardMaterial
          color="#ffe066"
          emissive="#ff9800"
          emissiveIntensity={1.25}
        />
      </mesh>
      <mesh position={sunPos} scale={1.1}>
        <sphereGeometry args={[0.25, 18, 18]} />
        <meshBasicMaterial color={INK} side={THREE.BackSide} />
      </mesh>
      {/* Blue Earth */}
      <mesh position={earthPos} castShadow>
        <sphereGeometry args={[0.17, 18, 18]} />
        <meshToonMaterial color="#3b8beb" gradientMap={ramp} />
      </mesh>
      <mesh position={earthPos} scale={1.11}>
        <sphereGeometry args={[0.17, 16, 16]} />
        <meshBasicMaterial color={INK} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

function DustBurst({
  origin,
  frame,
  startFrame,
}: {
  origin: [number, number, number];
  frame: number;
  startFrame: number;
}) {
  const age = frame - startFrame;
  if (age < 0 || age > 26) return null;
  const p = age / 26;
  const scale = 0.25 + p * 1.15;
  const fade = Math.max(0, 1 - p);

  return (
    <group position={origin}>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2 + 0.4;
        const r = 0.18 + p * 0.82;
        const y = 0.1 + Math.sin(p * Math.PI) * 0.25 + (i % 2) * 0.08;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * r, y, Math.sin(a) * r * 0.5]}
            scale={scale * fade * (i === 0 ? 1.15 : 0.8)}
          >
            <sphereGeometry args={[0.24, 12, 12]} />
            <meshBasicMaterial color="#f5f7ff" transparent opacity={0.85 * fade} />
          </mesh>
        );
      })}
    </group>
  );
}

export function WorldStage({
  stage,
  frame,
  subMode,
}: {
  stage: StageId;
  frame: number;
  subMode?: string;
}) {
  const cobble = useMemo(() => cobbleTexture(), []);
  const grass = useMemo(() => grassTexture(), []);
  const water = useMemo(() => waterTexture(), []);
  const wood = useMemo(() => woodTexture("#a86336", "#7a4421"), []);
  const brick = useMemo(() => brickTexture(), []);
  const greenTile = useMemo(() => tileWallTexture("#7cc977", "#508f4c"), []);
  const blueWall = useMemo(() => tileWallTexture("#3a5ccc", "#28419c"), []);
  const ceiling = useMemo(() => ceilingGridTexture(), []);
  const ramp = useMemo(() => getToonRamp(), []);

  useEffect(() => {
    return () => {
      cobble.dispose();
      grass.dispose();
      water.dispose();
      wood.dispose();
      brick.dispose();
      greenTile.dispose();
      blueWall.dispose();
      ceiling.dispose();
    };
  }, [cobble, grass, water, wood, brick, greenTile, blueWall, ceiling]);

  // Smooth transition across f=2245..2265 in chamber finale
  const rawFlip = Math.max(0, Math.min(1, (frame - 2245) / 20));
  const flipProgress =
    stage === "chamber" ? rawFlip * rawFlip * (3 - 2 * rawFlip) : 0;

  const skyColor =
    stage === "vanity" || stage === "court" || stage === "coast"
      ? "#75c6ff"
      : stage === "hook" || stage === "tavern" || stage === "banquet"
      ? "#d98b52"
      : stage === "rooftop"
      ? "#141d4a"
      : stage === "alley"
      ? "#152354"
      : stage === "chamber"
      ? lerpHex("#1d389e", "#d98b52", flipProgress)
      : "#1d389e";

  const isDay = stage === "vanity" || stage === "court" || stage === "coast";
  const isWarm = stage === "hook" || stage === "tavern" || stage === "banquet";
  const isNight = stage === "alley" || stage === "rooftop";

  const keyInt = isDay
    ? 2.2
    : isWarm
    ? 2.0
    : stage === "chamber"
    ? lerpNum(1.45, 2.05, flipProgress)
    : isNight
    ? 1.05
    : 1.45;
  const hemiInt = isNight ? 0.42 : 0.78;
  const keyColor = isDay ? "#fff6dc" : "#ffd899";

  const chamberWallColor = lerpHex("#2647bf", "#b86b42", flipProgress);
  const chamberFloorTint = lerpHex("#2240b0", "#ffffff", flipProgress);

  return (
    <>
      <color attach="background" args={[skyColor]} />
      <fog attach="fog" args={[skyColor, 15, 36]} />

      <directionalLight
        position={[6, 10, 8]}
        intensity={keyInt}
        color={keyColor}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.001}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
      />
      <directionalLight position={[-6, 5, -5]} intensity={isNight ? 0.55 : 0.85} color="#7ab4ff" />
      <hemisphereLight args={[skyColor, "#ffe2ba", hemiInt]} />

      {/* Starfield for outdoor night scenes */}
      {isNight && (
        <group>
          {Array.from({ length: 44 }).map((_, i) => {
            const x = ((i * 37) % 24) - 12;
            const y = 3.8 + ((i * 19) % 10);
            const z = -9 - (i % 6);
            const tw = 0.065 + 0.035 * Math.sin(frame * 0.15 + i);
            return (
              <mesh key={i} position={[x, y, z]}>
                <sphereGeometry args={[tw, 8, 8]} />
                <meshBasicMaterial color="#fff8c9" />
              </mesh>
            );
          })}
        </group>
      )}

      {/* Ground */}
      {stage === "coast" ? (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 3.5]} receiveShadow>
            <planeGeometry args={[24, 10]} />
            <meshToonMaterial map={grass} gradientMap={ramp} />
          </mesh>
          <ToonBox pos={[0, 0.12, -1.5]} size={[24, 0.35, 0.7]} color="#9499a6" />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.15, -10]} receiveShadow>
            <planeGeometry args={[36, 17]} />
            <meshToonMaterial map={water} gradientMap={ramp} />
          </mesh>
          {/* Hven island + Uraniborg castle spire */}
          <ToonCyl pos={[0.05, 0.4, -7.2]} rTop={1.35} rBot={2.5} h={1.2} color="#5c9e47" />
          <ToonBox pos={[0.05, 1.32, -7.2]} size={[1.45, 0.85, 1.15]} color="#c46a54" map={brick} />
          <ToonCyl pos={[0.05, 2.05, -7.2]} rTop={0.42} rBot={0.52} h={0.85} color="#c46a54" map={brick} />
          <mesh position={[0.05, 2.6, -7.2]}>
            <sphereGeometry args={[0.45, 14, 14]} />
            <meshToonMaterial color="#f5bd2e" gradientMap={ramp} />
          </mesh>
          <mesh position={[-0.3, 1.38, -6.6]}>
            <planeGeometry args={[0.24, 0.36]} />
            <meshBasicMaterial color="#ffe484" />
          </mesh>
          <mesh position={[0.4, 1.38, -6.6]}>
            <planeGeometry args={[0.24, 0.36]} />
            <meshBasicMaterial color="#ffe484" />
          </mesh>
          <SignPlaque pos={[0.05, 0.95, -5.2]} size={[1.6, 0.7]} text="HVEN" sub="ROYAL GIFT" bg="#fff3cc" />
        </group>
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[28, 28]} />
          <meshToonMaterial
            color={stage === "chamber" ? chamberFloorTint : "#ffffff"}
            map={
              stage === "alley" || stage === "court" || stage === "rooftop"
                ? cobble
                : wood
            }
            gradientMap={ramp}
          />
        </mesh>
      )}

      {/* Shot 1: Warm Wood Observatory Office (Hook — no "1566" spoiler!) */}
      {stage === "hook" && (
        <group>
          <EnclosedRoom wallColor="#b56c3b" wallMap={wood} ceilingMap={ceiling} warmSconces sunbeam />
          <ToonBox pos={[0, 3.35, -3.72]} size={[2.1, 1.25, 0.08]} color="#2b1e16" />
          <SignPlaque pos={[0, 3.35, -3.65]} size={[1.9, 1.05]} text="TYCHO BRAHE" sub="ROYAL STAR MAP" bg="#fff3cc" />
          {/* Foreground Hero Desk with elevated green blotter + gleaming brass stand */}
          <ToonBox pos={[0, 0.38, 1.28]} size={[3.4, 0.76, 1.05]} color="#8d5833" map={wood} />
          <ToonBox pos={[0, 0.785, 1.28]} size={[1.3, 0.04, 0.65]} color="#2d6e4e" outline={0.02} />
          <ToonCyl pos={[0, 0.91, 1.28]} rTop={0.18} rBot={0.26} h={0.2} color="#f5bd2e" />
        </group>
      )}

      {/* Shot 2: Rostock Warm Tavern Hall */}
      {stage === "tavern" && (
        <group>
          <EnclosedRoom wallColor="#c97b4b" wallMap={wood} ceilingMap={ceiling} warmSconces sunbeam />
          <SignPlaque pos={[0, 3.2, -3.68]} size={[2.2, 0.95]} text="ROSTOCK" sub="1566" bg="#fff0c2" />
          <Bookshelf pos={[-2.6, 0, -3.3]} />
          <ToonCyl pos={[2.4, 0.65, -2.9]} rTop={0.44} rBot={0.44} h={1.3} color="#9e6234" map={wood} />
          <ToonBox pos={[0, 0.38, 1.25]} size={[3.4, 0.76, 0.95]} color="#8d5833" map={wood} />
          <ToonCyl pos={[-0.55, 0.91, 1.2]} rTop={0.13} rBot={0.13} h={0.26} color="#b56e38" />
          <ToonCyl pos={[0.55, 0.91, 1.2]} rTop={0.13} rBot={0.13} h={0.26} color="#b56e38" />
        </group>
      )}

      {/* Shots 3 & 4: Closed Moody Cobalt Night Alley + Bracketed Sconces + Clash Sparks + Dust Puff */}
      {stage === "alley" && (
        <group>
          {/* Side buildings + enclosed brick back archway wall */}
          <ToonBox pos={[-3.3, 2.8, -2.8]} size={[3.6, 5.6, 2.2]} color="#9e4d3e" map={brick} />
          <ToonBox pos={[3.3, 2.8, -2.8]} size={[3.6, 5.6, 2.2]} color="#874033" map={brick} />
          <ToonBox pos={[0, 2.6, -4.1]} size={[4.6, 5.2, 0.8]} color="#6f362d" map={brick} />
          <ToonBox pos={[0, 1.25, -3.65]} size={[1.55, 2.5, 0.14]} color="#4e2e1e" map={wood} />
          {[-1.55, 1.55].map((lx, idx) => (
            <group key={idx} position={[lx, 2.75, -2.35]}>
              <ToonBox pos={[0, -0.15, -0.18]} size={[0.14, 0.1, 0.32]} color="#20202a" outline={0.02} />
              <mesh>
                <sphereGeometry args={[0.17, 12, 12]} />
                <meshBasicMaterial color="#ffd56b" />
              </mesh>
              <mesh position={[0, 0, -0.05]}>
                <circleGeometry args={[1.0, 16]} />
                <meshBasicMaterial color="#ffa726" transparent opacity={0.25} />
              </mesh>
              <pointLight position={[0, 0, 0.4]} intensity={1.8} distance={6} color="#ffbe5c" />
            </group>
          ))}
          {/* Sword clash sparks during duel */}
          {subMode === "duel" && (frame >= 448 && frame <= 512) && (
            <group position={[0, 1.82, 0.45]} rotation={[0, 0, frame * 0.35]}>
              <mesh scale={1 + 0.35 * Math.sin(frame * 0.9)}>
                <octahedronGeometry args={[0.25, 0]} />
                <meshBasicMaterial color="#fff3a8" />
              </mesh>
              <pointLight intensity={2.4} distance={4} color="#ffe082" />
            </group>
          )}
          {/* Floor dust puffs when Tycho drops/rebounds at f=516 */}
          <DustBurst origin={[0.2, 0.05, 0.55]} frame={frame} startFrame={516} />
        </group>
      )}

      {/* Shot 5: Sage-Green Tiled Room + Flush Wall Mirror + Clean Paste Jar */}
      {stage === "vanity" && (
        <group>
          <EnclosedRoom wallColor="#82cf7e" wallMap={greenTile} ceilingMap={ceiling} sunbeam />
          <WallClock pos={[-1.45, 3.15, -3.68]} frame={frame} />
          <Bookshelf pos={[-2.7, 0, -3.3]} />
          {/* 3D chair under timid curled-up scholar in S7 */}
          {frame < 712 && <Chair3D pos={[-1.42, 0, -0.15]} rotY={0.45} woodMap={wood} />}
          {/* Mirror anchored flush onto back wall, offset right so cleanly visible next to Tycho */}
          <ToonBox pos={[0.92, 2.32, -3.68]} size={[1.7, 2.0, 0.12]} color="#e8b228" />
          <mesh position={[0.92, 2.32, -3.605]}>
            <planeGeometry args={[1.38, 1.68]} />
            <meshBasicMaterial color="#cceeff" />
          </mesh>
          {/* Vanity desk + clear PASTE jar */}
          <ToonBox pos={[0, 0.38, 1.1]} size={[3.0, 0.76, 0.9]} color="#9e6234" map={wood} />
          <ToonCyl pos={[0.52, 0.92, 1.15]} rTop={0.18} rBot={0.18} h={0.32} color="#f5e6c8" />
          <SignPlaque pos={[0.52, 0.92, 1.35]} size={[0.5, 0.22]} text="PASTE" bg="#ffd24c" />
        </group>
      )}

      {/* Shot 6a: Daytime Medieval Town Court Square (ZERO island yet!) */}
      {stage === "court" && (
        <group>
          <ToonBox pos={[-3.6, 2.5, -3.4]} size={[3.2, 5.0, 2.6]} color="#c46a54" map={brick} />
          <ToonBox pos={[3.6, 2.5, -3.4]} size={[3.2, 5.0, 2.6]} color="#b86b42" map={brick} />
          <ToonBox pos={[0, 2.2, -5.2]} size={[5.0, 4.4, 1.4]} color="#d99a64" map={wood} />
          <SignPlaque pos={[0, 3.05, -4.45]} size={[2.3, 0.85]} text="ROYAL COURT" sub="TOWN SQUARE" bg="#fff3cc" />
          <ToonBox pos={[-1.4, 0.36, -1.8]} size={[1.4, 0.45, 0.6]} color="#8d5833" map={wood} />
          <ToonBox pos={[1.4, 0.36, -1.8]} size={[1.4, 0.45, 0.6]} color="#8d5833" map={wood} />
        </group>
      )}

      {/* Shot 7: Uraniborg Banquet Hall + Chair3D + Grounded Barrel + Spigot + Armillary */}
      {stage === "banquet" && (
        <group>
          <EnclosedRoom wallColor="#c46652" wallMap={brick} ceilingMap={ceiling} warmSconces sunbeam />
          <WallClock pos={[1.35, 3.25, -3.68]} frame={frame} />
          <Bookshelf pos={[-2.55, 0, -3.3]} />
          {/* 3D Chair cleanly under seated Tycho during S12-S14 */}
          {subMode !== "peek" && <Chair3D pos={[-0.68, 0, 0.85]} rotY={0.18} woodMap={wood} />}
          {/* Banquet Table */}
          <ToonBox pos={[-0.25, 0.38, 1.68]} size={[3.0, 0.76, 0.82]} color="#8d5833" map={wood} />
          {/* Grounded Barrel (y=0.6, h=1.2) clearly visible beside Moose + brass spigot + drinking bucket */}
          <ToonCyl pos={[1.32, 0.6, -0.55]} rTop={0.42} rBot={0.42} h={1.2} color="#9e6234" map={wood} />
          <ToonCyl pos={[0.96, 0.45, -0.25]} rTop={0.05} rBot={0.05} h={0.22} color="#f5bd2e" rot={[0.5, 0, 1.2]} />
          <SignPlaque pos={[1.32, 0.68, -0.1]} size={[0.65, 0.32]} text="BEER" bg="#ffd24c" />
          <ToonCyl pos={[0.45, 0.22, 0.92]} rTop={0.24} rBot={0.18} h={0.44} color="#784624" map={wood} />
          {/* Hanging brass armillary sphere */}
          <mesh position={[-1.05, 3.05, -2.1]} rotation={[0.4, frame * 0.03, 0.2]} castShadow>
            <torusGeometry args={[0.78, 0.06, 8, 28]} />
            <meshToonMaterial color="#f5c647" gradientMap={ramp} />
          </mesh>
          {/* Visible dark doorway jamb during Shot 15 doorway peek */}
          {subMode === "peek" && (
            <group position={[-1.48, 0, 1.85]}>
              <ToonBox pos={[-0.58, 1.8, 0]} size={[1.1, 3.6, 0.22]} color="#282b3b" outline={0.025} />
              <ToonBox pos={[-0.02, 1.8, 0.06]} size={[0.14, 3.6, 0.26]} color="#6f4122" outline={0.02} />
            </group>
          )}
        </group>
      )}

      {/* Shot 8a: Dim Scholars Guessing Chamber */}
      {stage === "guessing" && (
        <group>
          <EnclosedRoom wallColor="#2e449e" wallMap={blueWall} ceilingMap={ceiling} warmSconces />
          <SignPlaque pos={[0, 3.05, -3.68]} size={[2.5, 0.9]} text="OTHER SCHOLARS" sub="JUST GUESSING" bg="#dce6f2" />
          <Bookshelf pos={[-2.6, 0, -3.3]} />
          <ToonBox pos={[0, 0.38, 1.2]} size={[3.2, 0.76, 0.9]} color="#6b4428" map={wood} />
        </group>
      )}

      {/* Shot 8b: Rooftop Twilight Observatory + Raised Mounted Plaque + Full Brass Quadrant */}
      {stage === "rooftop" && (
        <group>
          <ToonBox pos={[0, 0.38, 1.28]} size={[3.5, 0.76, 0.9]} color="#6f758a" />
          <group position={[0, 0, -2.7]}>
            <ToonBox pos={[0, 0.45, 0.4]} size={[10, 0.9, 0.6]} color="#7f8599" />
            {/* Tall stone pillars supporting URANIBORG 1576 centered cleanly in 9:16 margins */}
            <ToonBox pos={[-1.62, 1.9, 0.25]} size={[0.32, 2.9, 0.32]} color="#888fa6" />
            <ToonBox pos={[0.04, 1.9, 0.25]} size={[0.32, 2.9, 0.32]} color="#888fa6" />
            <ToonBox pos={[-0.79, 2.92, 0.22]} size={[2.0, 0.9, 0.14]} color="#5f657a" />
            <SignPlaque pos={[-0.79, 2.92, 0.31]} size={[1.82, 0.78]} text="URANIBORG" sub="1576" bg="#ffe6a3" />

            {/* Complete Giant Brass Quadrant with hub, radial spokes, sightline alidade & ink */}
            <group position={[0.98, 1.78, -0.3]} rotation={[0, -0.35, 0]}>
              <ToonCyl pos={[0, -0.88, 0]} rTop={0.14} rBot={0.26} h={1.76} color="#9e6d1c" />
              <mesh castShadow>
                <torusGeometry args={[1.22, 0.085, 10, 28, Math.PI * 0.55]} />
                <meshToonMaterial color="#f5bd2e" gradientMap={ramp} />
              </mesh>
              <mesh scale={1.06}>
                <torusGeometry args={[1.22, 0.085, 10, 28, Math.PI * 0.55]} />
                <meshBasicMaterial color={INK} side={THREE.BackSide} />
              </mesh>
              <ToonCyl pos={[0, 0, 0]} rTop={0.16} rBot={0.16} h={0.18} color="#f5bd2e" rot={[Math.PI / 2, 0, 0]} />
              {[0.15, 0.85, 1.55].map((ang, idx) => (
                <group key={idx} rotation={[0, 0, ang]}>
                  <ToonBox pos={[0.61, 0, 0]} size={[1.22, 0.06, 0.06]} color="#d49b2f" outline={0.02} />
                </group>
              ))}
              {/* Sweeping sightline arm tracking star */}
              <group rotation={[0, 0, 0.55 + Math.sin(frame * 0.04) * 0.28]}>
                <ToonBox pos={[0.68, 0, 0.07]} size={[1.46, 0.08, 0.06]} color="#ffe066" outline={0.025} />
              </group>
            </group>
          </group>
        </group>
      )}

      {/* Shots 9 & 10: Deep Cobalt Precision Chamber -> Smooth Animated Revelation Flip */}
      {stage === "chamber" && (
        <group>
          <EnclosedRoom
            wallColor={chamberWallColor}
            wallMap={flipProgress > 0.5 ? brick : blueWall}
            ceilingMap={ceiling}
            centerLamp
            sunbeam={flipProgress > 0.02}
            sunbeamOpacity={0.42 * flipProgress}
          />
          <Bookshelf pos={[-2.75, 0, -3.3]} />
          <WallClock pos={[2.1, 3.25, -3.68]} frame={frame} />
          <SignPlaque
            pos={[0, 2.92, -3.68]}
            size={[2.5, 0.82]}
            text={flipProgress > 0.5 ? "SUN = CENTER" : "EARTH = CENTER"}
            sub={flipProgress > 0.5 ? "KEPLER PROOF" : "TYCHO MODEL"}
            bg={flipProgress > 0.5 ? "#ffd54f" : "#dce6f2"}
          />
          <BrassOrrery pos={[0.05, 0, 1.12]} frame={frame} flipProgress={flipProgress} />
        </group>
      )}
    </>
  );
}
