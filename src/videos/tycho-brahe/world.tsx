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

function SkyGradient({
  topColor,
  midColor,
  horizonColor,
  pos = [0, 5.2, -16],
  size = [36, 16],
}: {
  topColor: string;
  midColor: string;
  horizonColor: string;
  pos?: [number, number, number];
  size?: [number, number];
}) {
  const tex = useMemo(
    () =>
      makeTexture(64, 256, (ctx, w, h) => {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, topColor);
        grad.addColorStop(0.58, midColor);
        grad.addColorStop(1, horizonColor);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }),
    [topColor, midColor, horizonColor]
  );
  useEffect(() => () => tex.dispose(), [tex]);

  return (
    <mesh position={pos}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={tex} />
    </mesh>
  );
}

function ToonCloud({
  pos,
  scale = 1,
  color = "#ffffff",
  frame = 0,
  drift = 0.008,
}: {
  pos: [number, number, number];
  scale?: number;
  color?: string;
  frame?: number;
  drift?: number;
}) {
  const x = ((pos[0] + frame * drift + 9) % 18) - 9;
  const puffs: [number, number, number, number][] = [
    [0, 0.12, 0, 0.48],
    [-0.44, 0, 0.02, 0.36],
    [0.44, -0.02, 0.02, 0.38],
    [0.16, 0.24, -0.02, 0.32],
  ];
  return (
    <group position={[x, pos[1], pos[2]]} scale={scale}>
      {puffs.map(([px, py, pz, r], i) => (
        <group key={i} position={[px, py, pz]}>
          <mesh>
            <sphereGeometry args={[r, 14, 14]} />
            <meshBasicMaterial color={color} />
          </mesh>
          <mesh scale={1.09}>
            <sphereGeometry args={[r, 12, 12]} />
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function CrescentMoon({ pos, scale = 1 }: { pos: [number, number, number]; scale?: number }) {
  return (
    <group position={pos} scale={scale}>
      <mesh>
        <circleGeometry args={[0.55, 24]} />
        <meshBasicMaterial color="#fff3b0" />
      </mesh>
      <mesh position={[0.24, 0.14, 0.02]}>
        <circleGeometry args={[0.48, 24]} />
        <meshBasicMaterial color="#141d4a" />
      </mesh>
    </group>
  );
}

function Starfield({
  frame,
  count = 48,
  zBase = -11,
  yMin = 3.2,
}: {
  frame: number;
  count?: number;
  zBase?: number;
  yMin?: number;
}) {
  return (
    <group>
      {Array.from({ length: count }).map((_, i) => {
        const x = ((i * 37) % 24) - 12;
        const y = yMin + ((i * 19) % 10);
        const z = zBase - (i % 5);
        const tw = 0.055 + 0.04 * Math.sin(frame * 0.14 + i * 1.7);
        return (
          <mesh key={i} position={[x, y, z]}>
            <sphereGeometry args={[tw, 8, 8]} />
            <meshBasicMaterial color={i % 4 === 0 ? "#ffe066" : "#fff8db"} />
          </mesh>
        );
      })}
    </group>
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

function ArchedWindow({
  pos,
  skyTop,
  skyBottom,
  night = false,
  frame = 0,
}: {
  pos: [number, number, number];
  skyTop: string;
  skyBottom: string;
  night?: boolean;
  frame?: number;
}) {
  const tex = useMemo(
    () =>
      makeTexture(256, 320, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, skyTop);
        g.addColorStop(1, skyBottom);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        if (night) {
          ctx.fillStyle = "#fff4b8";
          ctx.beginPath();
          ctx.arc(185, 78, 28, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = skyTop;
          ctx.beginPath();
          ctx.arc(198, 70, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          for (const [sx, sy] of [
            [62, 65],
            [115, 110],
            [78, 175],
            [170, 185],
            [210, 145],
          ]) {
            ctx.beginPath();
            ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.fillStyle = "rgba(255,255,255,0.9)";
          ctx.beginPath();
          ctx.arc(90, 115, 28, 0, Math.PI * 2);
          ctx.arc(124, 108, 34, 0, Math.PI * 2);
          ctx.arc(158, 118, 26, 0, Math.PI * 2);
          ctx.fill();
        }
      }),
    [skyTop, skyBottom, night]
  );
  useEffect(() => () => tex.dispose(), [tex]);

  return (
    <group position={pos}>
      <ToonBox pos={[0, 0, -0.02]} size={[1.55, 1.95, 0.1]} color="#5c3a21" outline={0.03} />
      <mesh position={[0, 0, 0.04]}>
        <planeGeometry args={[1.28, 1.66]} />
        <meshBasicMaterial map={tex} />
      </mesh>
      {/* Window mullions */}
      <mesh position={[0, 0, 0.055]}>
        <boxGeometry args={[0.07, 1.66, 0.04]} />
        <meshBasicMaterial color="#422814" />
      </mesh>
      <mesh position={[0, 0.08, 0.055]}>
        <boxGeometry args={[1.28, 0.07, 0.04]} />
        <meshBasicMaterial color="#422814" />
      </mesh>
      {!night && (
        <mesh position={[0.02, -0.5 + Math.sin(frame * 0.02) * 0.02, 0.048]}>
          <planeGeometry args={[1.2, 0.25]} />
          <meshBasicMaterial color="#ffe082" transparent opacity={0.25} />
        </mesh>
      )}
    </group>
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
      <mesh position={[0, 0, 0.025]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.03, 12]} />
        <meshBasicMaterial color={INK} />
      </mesh>
      <group position={[0, 0, 0.018]} rotation={[0, 0, hourAngle]}>
        <mesh position={[0, 0.09, 0]}>
          <boxGeometry args={[0.042, 0.2, 0.015]} />
          <meshBasicMaterial color={INK} />
        </mesh>
      </group>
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

function PottedPlant({ pos }: { pos: [number, number, number] }) {
  return (
    <group position={pos}>
      <ToonCyl pos={[0, 0.16, 0]} rTop={0.18} rBot={0.12} h={0.32} color="#c9653b" />
      <mesh position={[0, 0.42, 0]} castShadow>
        <sphereGeometry args={[0.22, 12, 12]} />
        <meshToonMaterial color="#4ca65b" />
      </mesh>
      <mesh position={[0.14, 0.36, 0.08]} castShadow>
        <sphereGeometry args={[0.15, 10, 10]} />
        <meshToonMaterial color="#5ec26e" />
      </mesh>
      <mesh position={[-0.14, 0.38, -0.05]} castShadow>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshToonMaterial color="#3c8a4a" />
      </mesh>
    </group>
  );
}

function Chandelier({ pos, frame }: { pos: [number, number, number]; frame: number }) {
  const ramp = useMemo(() => getToonRamp(), []);
  return (
    <group position={pos} rotation={[0, frame * 0.008, 0]}>
      <ToonCyl pos={[0, 0.48, 0]} rTop={0.03} rBot={0.03} h={0.95} color="#2b2b36" />
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.62, 0.055, 8, 20]} />
        <meshToonMaterial color="#d49b2f" gradientMap={ramp} />
      </mesh>
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * 0.62, 0.12, Math.sin(a) * 0.62]}>
            <ToonCyl pos={[0, 0, 0]} rTop={0.04} rBot={0.04} h={0.18} color="#fff7d6" />
            <mesh position={[0, 0.15, 0]}>
              <sphereGeometry args={[0.075, 10, 10]} />
              <meshBasicMaterial color="#ffe066" />
            </mesh>
          </group>
        );
      })}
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
      <ToonBox pos={[0, 0.52, 0]} size={[0.78, 0.08, 0.72]} color="#8d5833" map={woodMap} outline={0.03} />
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
      <mesh position={[0, 3.4, -3.8]} receiveShadow>
        <planeGeometry args={[18, 7.6]} />
        <meshToonMaterial color={wallColor} map={wallMap ?? null} gradientMap={ramp} />
      </mesh>
      <mesh position={[-4.8, 3.4, 1.5]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[14, 7.6]} />
        <meshToonMaterial color={wallColor} map={wallMap ?? null} gradientMap={ramp} />
      </mesh>
      <mesh position={[4.8, 3.4, 1.5]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[14, 7.6]} />
        <meshToonMaterial color={wallColor} map={wallMap ?? null} gradientMap={ramp} />
      </mesh>
      <mesh position={[0, 6.4, 1.5]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[18, 14]} />
        <meshToonMaterial color="#eef2fc" map={ceilingMap ?? null} gradientMap={ramp} />
      </mesh>

      {centerLamp && (
        <group position={[0, 4.5, -3.55]}>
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
          <group key={idx} position={[sx, 3.65, -3.58]}>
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
        <mesh position={[0.2, 2.3, -3.72]} rotation={[0, 0, 0.24]}>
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
      <ToonCyl pos={[0, 0.25, 0]} rTop={0.28} rBot={0.44} h={0.5} color="#c98e27" />
      <ToonCyl pos={[0, 0.85, 0]} rTop={0.07} rBot={0.1} h={0.75} color="#b88424" />
      <mesh position={[0, ringY, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[orbitR, 0.04, 10, 36]} />
        <meshToonMaterial color="#f5c647" gradientMap={ramp} />
      </mesh>
      <group position={[0, ringY - 0.08, 0]} rotation={[0, -angle, 0]}>
        <mesh position={[orbitR * 0.5, 0, 0]} castShadow>
          <boxGeometry args={[orbitR, 0.04, 0.04]} />
          <meshToonMaterial color="#d49b2f" gradientMap={ramp} />
        </mesh>
      </group>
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

  const rawFlip = Math.max(0, Math.min(1, (frame - 2245) / 20));
  const flipProgress =
    stage === "chamber" ? rawFlip * rawFlip * (3 - 2 * rawFlip) : 0;

  const skyColor =
    stage === "vanity" || stage === "court"
      ? "#75c6ff"
      : stage === "coast"
      ? "#ffa96b"
      : stage === "hook" || stage === "tavern" || stage === "banquet"
      ? "#d98b52"
      : stage === "rooftop"
      ? "#141d4a"
      : stage === "alley"
      ? "#1b2459"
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
    ? 1.1
    : 1.45;
  const hemiInt = isNight ? 0.46 : 0.78;
  const keyColor = stage === "coast" ? "#ffe3b3" : isDay ? "#fff6dc" : "#ffd899";

  const chamberWallColor = lerpHex("#2647bf", "#b86b42", flipProgress);
  const chamberFloorTint = lerpHex("#2240b0", "#ffffff", flipProgress);

  return (
    <>
      <color attach="background" args={[skyColor]} />
      <fog attach="fog" args={[skyColor, 18, 42]} />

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
      <directionalLight position={[-6, 5, -5]} intensity={isNight ? 0.58 : 0.85} color="#7ab4ff" />
      <hemisphereLight args={[skyColor, "#ffe2ba", hemiInt]} />

      {/* Rich Sunset / Twilight / Day Sky & Celestial Props for Outdoor Shots */}
      {stage === "court" && (
        <>
          <SkyGradient topColor="#3f9bff" midColor="#7ecbff" horizonColor="#d8f3ff" />
          <mesh position={[2.8, 5.2, -13.8]}>
            <circleGeometry args={[0.72, 24]} />
            <meshBasicMaterial color="#ffe57f" />
          </mesh>
          <ToonCloud pos={[-3.2, 4.9, -11.5]} scale={1.1} frame={frame} drift={0.012} />
          <ToonCloud pos={[1.6, 5.5, -12.5]} scale={0.9} frame={frame} drift={0.009} />
          <ToonCloud pos={[5.2, 4.4, -10.8]} scale={0.8} frame={frame} drift={0.015} />
        </>
      )}

      {stage === "coast" && (
        <>
          {/* Warm Golden Sunset Sky & Setting Sun */}
          <SkyGradient topColor="#3e6ec9" midColor="#f58a66" horizonColor="#ffe07d" />
          <mesh position={[-2.2, 3.2, -14.2]}>
            <circleGeometry args={[1.05, 28]} />
            <meshBasicMaterial color="#ffe680" />
          </mesh>
          <mesh position={[-2.2, 3.2, -14.3]}>
            <circleGeometry args={[1.6, 28]} />
            <meshBasicMaterial color="#ffb74d" transparent opacity={0.32} />
          </mesh>
          <ToonCloud pos={[-4.5, 4.8, -11.5]} scale={1.05} color="#ffe4d6" frame={frame} drift={0.01} />
          <ToonCloud pos={[2.4, 5.2, -12]} scale={0.95} color="#fff1dc" frame={frame} drift={0.008} />
        </>
      )}

      {stage === "alley" && (
        <>
          {/* Sunset dusk gradient behind back alley + stars + crescent moon */}
          <SkyGradient topColor="#0e163d" midColor="#2d3b7d" horizonColor="#e87954" />
          <Starfield frame={frame} count={40} zBase={-11.5} yMin={4.0} />
          <CrescentMoon pos={[-1.9, 5.7, -12]} scale={0.85} />
          <ToonCloud pos={[2.2, 5.3, -11.2]} scale={0.85} color="#3a457a" frame={frame} drift={0.006} />
        </>
      )}

      {stage === "rooftop" && (
        <>
          {/* Sunset-to-Starry Twilight Sky + Crescent Moon + Ringed Planet + Clouds + Stars */}
          <SkyGradient topColor="#0c1238" midColor="#233378" horizonColor="#e07458" />
          <Starfield frame={frame} count={56} zBase={-11.5} yMin={2.4} />
          <CrescentMoon pos={[-2.4, 5.4, -12.2]} scale={0.95} />
          {/* Distant Ringed Planet */}
          <group position={[2.6, 5.0, -11.8]} rotation={[0.45, 0.2, 0.35]}>
            <mesh>
              <sphereGeometry args={[0.32, 16, 16]} />
              <meshBasicMaterial color="#ffd57a" />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.55, 0.045, 8, 24]} />
              <meshBasicMaterial color="#ffecb3" />
            </mesh>
          </group>
          <ToonCloud pos={[-4.2, 2.9, -10.8]} scale={0.9} color="#585d96" frame={frame} drift={0.007} />
          <ToonCloud pos={[3.5, 3.2, -11.0]} scale={0.8} color="#6b689e" frame={frame} drift={0.005} />
        </>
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
          {/* Harbor wooden pilings + tiny sailboat in mid-sea */}
          {[-2.2, -1.6].map((px, i) => (
            <ToonCyl key={i} pos={[px, 0.4, -2.0]} rTop={0.1} rBot={0.11} h={1.0} color="#6e4323" />
          ))}
          <group position={[-2.3 + Math.sin(frame * 0.03) * 0.25, 0.08, -5.8]}>
            <ToonBox pos={[0, 0, 0]} size={[0.85, 0.22, 0.32]} color="#8f542c" outline={0.02} />
            <ToonCyl pos={[0, 0.55, 0]} rTop={0.025} rBot={0.025} h={0.95} color="#4e2e1a" />
            <mesh position={[0.18, 0.58, 0]}>
              <planeGeometry args={[0.45, 0.65]} />
              <meshBasicMaterial color="#fff8e1" side={THREE.DoubleSide} />
            </mesh>
          </group>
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

      {/* Shot 1: Warm Wood Observatory Office + Window Sunset + Bookshelf + Plant + Desk Clutter */}
      {stage === "hook" && (
        <group>
          <EnclosedRoom wallColor="#b56c3b" wallMap={wood} ceilingMap={ceiling} warmSconces sunbeam />
          <ArchedWindow pos={[-2.1, 2.85, -3.72]} skyTop="#3b5ec2" skyBottom="#ff9c66" frame={frame} />
          <Bookshelf pos={[2.25, 0, -3.3]} />
          <WallClock pos={[2.25, 3.35, -3.68]} frame={frame} />
          <Chandelier pos={[0, 4.95, -0.4]} frame={frame} />
          <ToonBox pos={[0, 3.45, -3.72]} size={[2.1, 1.25, 0.08]} color="#2b1e16" />
          <SignPlaque pos={[0, 3.45, -3.65]} size={[1.9, 1.05]} text="TYCHO BRAHE" sub="ROYAL STAR MAP" bg="#fff3cc" />
          {/* Foreground Hero Desk with green blotter + gleaming brass nose stand + potted plant */}
          <ToonBox pos={[0, 0.38, 1.35]} size={[3.4, 0.76, 1.0]} color="#8d5833" map={wood} />
          <ToonBox pos={[0, 0.785, 1.35]} size={[1.3, 0.04, 0.65]} color="#2d6e4e" outline={0.02} />
          <ToonCyl pos={[0, 0.91, 1.35]} rTop={0.18} rBot={0.26} h={0.2} color="#f5bd2e" />
          <PottedPlant pos={[-1.25, 0.76, 1.3]} />
          <ToonCyl pos={[1.15, 0.88, 1.32]} rTop={0.07} rBot={0.09} h={0.24} color="#fff3cc" />
        </group>
      )}

      {/* Shot 2-3: Rostock Warm Tavern Hall + Sunset Window + Chandelier + Barrels */}
      {stage === "tavern" && (
        <group>
          <EnclosedRoom wallColor="#c97b4b" wallMap={wood} ceilingMap={ceiling} warmSconces sunbeam />
          <ArchedWindow pos={[2.15, 2.85, -3.72]} skyTop="#2d499e" skyBottom="#ff9e68" frame={frame} />
          <Chandelier pos={[0, 4.95, -0.3]} frame={frame} />
          <SignPlaque pos={[0, 3.25, -3.68]} size={[2.2, 0.95]} text="ROSTOCK" sub="1566" bg="#fff0c2" />
          <Bookshelf pos={[-2.5, 0, -3.3]} />
          <ToonCyl pos={[2.35, 0.65, -2.9]} rTop={0.44} rBot={0.44} h={1.3} color="#9e6234" map={wood} />
          <ToonCyl pos={[1.65, 0.45, -3.0]} rTop={0.34} rBot={0.34} h={0.9} color="#8a5229" map={wood} />
          <ToonBox pos={[0, 0.38, 1.35]} size={[3.4, 0.76, 0.95]} color="#8d5833" map={wood} />
          <ToonCyl pos={[-0.55, 0.91, 1.3]} rTop={0.13} rBot={0.13} h={0.26} color="#b56e38" />
          <ToonCyl pos={[0.55, 0.91, 1.3]} rTop={0.13} rBot={0.13} h={0.26} color="#b56e38" />
        </group>
      )}

      {/* Shots 4-6: Closed Moody Dusk Night Alley + Glowing Windows + Lanterns + Crates + Clash + Dust */}
      {stage === "alley" && (
        <group>
          <ToonBox pos={[-3.35, 2.8, -2.8]} size={[3.6, 5.6, 2.4]} color="#9e4d3e" map={brick} />
          <ToonBox pos={[3.35, 2.8, -2.8]} size={[3.6, 5.6, 2.4]} color="#874033" map={brick} />
          {/* Rooftop chimneys on upper alley houses */}
          <ToonBox pos={[-2.6, 6.0, -2.8]} size={[0.65, 1.0, 0.65]} color="#6f362d" map={brick} />
          <ToonBox pos={[2.8, 5.95, -2.9]} size={[0.65, 0.9, 0.65]} color="#5e2e26" map={brick} />
          {/* Enclosed brick archway wall */}
          <ToonBox pos={[0, 2.1, -4.1]} size={[4.6, 4.2, 0.8]} color="#6f362d" map={brick} />
          <ToonBox pos={[0, 1.25, -3.65]} size={[1.55, 2.5, 0.14]} color="#4e2e1e" map={wood} />
          {/* Glowing tavern windows on alley buildings */}
          <mesh position={[-1.53, 3.9, -2.2]}>
            <planeGeometry args={[0.75, 0.9]} />
            <meshBasicMaterial color="#ffd56b" />
          </mesh>
          <mesh position={[1.53, 3.9, -2.2]}>
            <planeGeometry args={[0.75, 0.9]} />
            <meshBasicMaterial color="#ffca5c" />
          </mesh>
          {/* Side street crates */}
          <ToonBox pos={[-1.4, 0.35, -2.6]} size={[0.7, 0.7, 0.7]} color="#8d5833" map={wood} />
          <ToonCyl pos={[1.38, 0.45, -2.7]} rTop={0.34} rBot={0.34} h={0.9} color="#784624" map={wood} />
          {[-1.55, 1.55].map((lx, idx) => (
            <group key={idx} position={[lx, 2.75, -2.2]}>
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
          {subMode === "duel" && frame >= 448 && frame <= 512 && (
            <group position={[0, 1.82, 0.45]} rotation={[0, 0, frame * 0.35]}>
              <mesh scale={1 + 0.35 * Math.sin(frame * 0.9)}>
                <octahedronGeometry args={[0.25, 0]} />
                <meshBasicMaterial color="#fff3a8" />
              </mesh>
              <pointLight intensity={2.4} distance={4} color="#ffe082" />
            </group>
          )}
          <DustBurst origin={[0.2, 0.05, 0.55]} frame={frame} startFrame={516} />
        </group>
      )}

      {/* Shot 7-8: Sage-Green Tiled Room + Bright Sky Window + Mirror + Plant + Chair + Paste */}
      {stage === "vanity" && (
        <group>
          <EnclosedRoom wallColor="#82cf7e" wallMap={greenTile} ceilingMap={ceiling} sunbeam />
          <ArchedWindow pos={[-1.7, 2.7, -3.72]} skyTop="#4ea7ff" skyBottom="#cfeeff" frame={frame} />
          <WallClock pos={[-0.25, 3.65, -3.68]} frame={frame} />
          <Bookshelf pos={[-2.95, 0, -3.3]} />
          <PottedPlant pos={[2.35, 0.76, -3.2]} />
          <ToonBox pos={[2.35, 0.38, -3.2]} size={[0.7, 0.76, 0.7]} color="#8d5833" map={wood} />
          {frame < 712 && <Chair3D pos={[-1.15, 0, -0.15]} rotY={0.45} woodMap={wood} />}
          <ToonBox pos={[1.05, 2.38, -3.68]} size={[1.7, 2.0, 0.12]} color="#e8b228" />
          <mesh position={[1.05, 2.38, -3.605]}>
            <planeGeometry args={[1.38, 1.68]} />
            <meshBasicMaterial color="#cceeff" />
          </mesh>
          <ToonBox pos={[0, 0.38, 1.25]} size={[3.2, 0.76, 0.9]} color="#9e6234" map={wood} />
          <ToonCyl pos={[0.58, 0.92, 1.28]} rTop={0.18} rBot={0.18} h={0.32} color="#f5e6c8" />
          <SignPlaque pos={[0.58, 0.92, 1.48]} size={[0.5, 0.22]} text="PASTE" bg="#ffd24c" />
        </group>
      )}

      {/* Shot 9-10: Daytime Medieval Town Court Square + Bunting Flags + Clouds + Sun + Plaza */}
      {stage === "court" && (
        <group>
          <ToonBox pos={[-3.5, 2.5, -3.4]} size={[3.2, 5.0, 2.6]} color="#c46a54" map={brick} />
          <ToonBox pos={[3.5, 2.5, -3.4]} size={[3.2, 5.0, 2.6]} color="#b86b42" map={brick} />
          <ToonBox pos={[0, 2.2, -5.2]} size={[5.0, 4.4, 1.4]} color="#d99a64" map={wood} />
          <SignPlaque pos={[0, 3.15, -4.45]} size={[2.3, 0.85]} text="ROYAL COURT" sub="TOWN SQUARE" bg="#fff3cc" />
          {/* Overhead festival pennant bunting */}
          {[-1.5, -0.75, 0, 0.75, 1.5].map((bx, i) => (
            <mesh key={i} position={[bx, 4.15 - Math.abs(bx) * 0.12, -2.5]} rotation={[0, 0, Math.PI]}>
              <coneGeometry args={[0.2, 0.42, 3]} />
              <meshToonMaterial color={i % 2 === 0 ? "#e84855" : "#ffd23f"} gradientMap={ramp} />
            </mesh>
          ))}
          <ToonBox pos={[-1.4, 0.36, -1.8]} size={[1.4, 0.45, 0.6]} color="#8d5833" map={wood} />
          <ToonBox pos={[1.4, 0.36, -1.8]} size={[1.4, 0.45, 0.6]} color="#8d5833" map={wood} />
          <PottedPlant pos={[-1.7, 0.58, -1.8]} />
          <PottedPlant pos={[1.7, 0.58, -1.8]} />
        </group>
      )}

      {/* Shot 12-15: Uraniborg Banquet Hall + Starry Window + Chandelier + Chair3D + Beer Barrel */}
      {stage === "banquet" && (
        <group>
          <EnclosedRoom wallColor="#c46652" wallMap={brick} ceilingMap={ceiling} warmSconces sunbeam />
          <ArchedWindow pos={[0, 3.05, -3.72]} skyTop="#0f1847" skyBottom="#263d8a" night frame={frame} />
          <Chandelier pos={[0, 5.05, -0.35]} frame={frame} />
          <WallClock pos={[1.7, 3.35, -3.68]} frame={frame} />
          <Bookshelf pos={[-2.55, 0, -3.3]} />
          {subMode !== "peek" && <Chair3D pos={[-0.68, 0, 0.85]} rotY={0.18} woodMap={wood} />}
          <ToonBox pos={[-0.25, 0.38, 1.68]} size={[3.0, 0.76, 0.82]} color="#8d5833" map={wood} />
          <ToonCyl pos={[1.32, 0.6, -0.55]} rTop={0.42} rBot={0.42} h={1.2} color="#9e6234" map={wood} />
          <ToonCyl pos={[0.96, 0.45, -0.25]} rTop={0.05} rBot={0.05} h={0.22} color="#f5bd2e" rot={[0.5, 0, 1.2]} />
          <SignPlaque pos={[1.32, 0.68, -0.1]} size={[0.65, 0.32]} text="BEER" bg="#ffd24c" />
          <ToonCyl pos={[0.45, 0.22, 0.92]} rTop={0.24} rBot={0.18} h={0.44} color="#784624" map={wood} />
          <mesh position={[-1.45, 3.25, -2.1]} rotation={[0.4, frame * 0.03, 0.2]} castShadow>
            <torusGeometry args={[0.72, 0.06, 8, 28]} />
            <meshToonMaterial color="#f5c647" gradientMap={ramp} />
          </mesh>
          {subMode === "peek" && (
            <group position={[-1.48, 0, 1.85]}>
              <ToonBox pos={[-0.58, 1.8, 0]} size={[1.1, 3.6, 0.22]} color="#282b3b" outline={0.025} />
              <ToonBox pos={[-0.02, 1.8, 0.06]} size={[0.14, 3.6, 0.26]} color="#6f4122" outline={0.02} />
            </group>
          )}
        </group>
      )}

      {/* Shot 16: Dim Scholars Guessing Chamber + Chalkboard + Twilight Window + Stacked Books */}
      {stage === "guessing" && (
        <group>
          <EnclosedRoom wallColor="#2e449e" wallMap={blueWall} ceilingMap={ceiling} warmSconces />
          <ArchedWindow pos={[2.1, 2.85, -3.72]} skyTop="#19286e" skyBottom="#e07458" frame={frame} />
          <Chandelier pos={[0, 5.05, -0.4]} frame={frame} />
          <SignPlaque pos={[0, 3.25, -3.68]} size={[2.5, 0.9]} text="OTHER SCHOLARS" sub="JUST GUESSING ???" bg="#dce6f2" />
          <Bookshelf pos={[-2.6, 0, -3.3]} />
          <ToonBox pos={[0, 0.38, 1.25]} size={[3.2, 0.76, 0.9]} color="#6b4428" map={wood} />
          <ToonBox pos={[-0.9, 0.9, 1.2]} size={[0.45, 0.28, 0.35]} color="#d94e4e" />
          <ToonBox pos={[0.95, 0.88, 1.25]} size={[0.42, 0.24, 0.35]} color="#e6b83a" />
        </group>
      )}

      {/* Shot 17: Rooftop Twilight Observatory + Sunset/Stars/Moon + Castle Turrets + Brass Quadrant */}
      {stage === "rooftop" && (
        <group>
          <ToonBox pos={[0, 0.38, 1.32]} size={[3.5, 0.76, 0.9]} color="#6f758a" />
          <group position={[0, 0, -2.7]}>
            <ToonBox pos={[0, 0.45, 0.4]} size={[10, 0.9, 0.6]} color="#7f8599" />
            {/* Castle turret domes flanking rooftop */}
            <ToonCyl pos={[-3.3, 1.8, -0.5]} rTop={0.75} rBot={0.85} h={3.6} color="#9e4d3e" map={brick} />
            <mesh position={[-3.3, 3.7, -0.5]}>
              <sphereGeometry args={[0.78, 16, 16]} />
              <meshToonMaterial color="#f5bd2e" gradientMap={ramp} />
            </mesh>
            <ToonCyl pos={[3.3, 1.8, -0.5]} rTop={0.75} rBot={0.85} h={3.6} color="#9e4d3e" map={brick} />
            <mesh position={[3.3, 3.7, -0.5]}>
              <sphereGeometry args={[0.78, 16, 16]} />
              <meshToonMaterial color="#f5bd2e" gradientMap={ramp} />
            </mesh>
            {/* Stone pillars supporting URANIBORG 1576 cleanly above Tycho's head */}
            <ToonBox pos={[-1.62, 1.9, 0.25]} size={[0.32, 2.9, 0.32]} color="#888fa6" />
            <ToonBox pos={[0.04, 1.9, 0.25]} size={[0.32, 2.9, 0.32]} color="#888fa6" />
            <ToonBox pos={[-0.79, 2.92, 0.22]} size={[2.0, 0.9, 0.14]} color="#5f657a" />
            <SignPlaque pos={[-0.79, 2.92, 0.31]} size={[1.82, 0.78]} text="URANIBORG" sub="1576" bg="#ffe6a3" />

            {/* Complete Giant Brass Quadrant */}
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
              <group rotation={[0, 0, 0.55 + Math.sin(frame * 0.04) * 0.28]}>
                <ToonBox pos={[0.68, 0, 0.07]} size={[1.46, 0.08, 0.06]} color="#ffe066" outline={0.025} />
              </group>
            </group>
          </group>
        </group>
      )}

      {/* Shots 18-21: Precision Chamber -> Smooth Animated Revelation Flip + Window Night/Sunrise */}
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
          <ArchedWindow
            pos={[2.35, 2.75, -3.72]}
            skyTop={flipProgress > 0.5 ? "#57a8ff" : "#0e1747"}
            skyBottom={flipProgress > 0.5 ? "#ffe29a" : "#223b8f"}
            night={flipProgress <= 0.5}
            frame={frame}
          />
          <Bookshelf pos={[-2.65, 0, -3.3]} />
          <WallClock pos={[-1.4, 3.6, -3.68]} frame={frame} />
          <SignPlaque
            pos={[0, 3.15, -3.68]}
            size={[2.5, 0.82]}
            text={flipProgress > 0.5 ? "SUN = CENTER" : "EARTH = CENTER"}
            sub={flipProgress > 0.5 ? "KEPLER PROOF" : "TYCHO MODEL"}
            bg={flipProgress > 0.5 ? "#ffd54f" : "#dce6f2"}
          />
          <BrassOrrery pos={[0.05, 0, 1.15]} frame={frame} flipProgress={flipProgress} />
        </group>
      )}
    </>
  );
}
