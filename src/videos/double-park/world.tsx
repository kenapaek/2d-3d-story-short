import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  asphaltTexture,
  ceilingGridTexture,
  kopitiamTileTexture,
  makeTexture,
  marbleTexture,
  shophousePlasterTexture,
  walkwayTileTexture,
  woodTexture,
} from "./paint";
import { smoothstep } from "./motion";
import { INK_COLOR, getToonRamp } from "./toon";

function ToonBox({
  pos,
  size,
  color,
  rot,
  map,
  outline = 0.045,
  castShadow = true,
}: {
  pos: [number, number, number];
  size: [number, number, number];
  color: string;
  rot?: [number, number, number];
  map?: THREE.Texture | null;
  outline?: number;
  castShadow?: boolean;
}) {
  const ramp = useMemo(() => getToonRamp(), []);
  return (
    <group position={pos} rotation={rot ?? [0, 0, 0]}>
      <mesh castShadow={castShadow} receiveShadow>
        <boxGeometry args={size} />
        <meshToonMaterial color={color} gradientMap={ramp} map={map ?? null} />
      </mesh>
      <mesh
        scale={[
          1 + outline / Math.max(0.05, size[0]),
          1 + outline / Math.max(0.05, size[1]),
          1 + outline / Math.max(0.05, size[2]),
        ]}
      >
        <boxGeometry args={size} />
        <meshBasicMaterial color={INK_COLOR} side={THREE.BackSide} />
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
}) {
  const ramp = useMemo(() => getToonRamp(), []);
  return (
    <group position={pos} rotation={rot ?? [0, 0, 0]}>
      <mesh castShadow={castShadow} receiveShadow>
        <cylinderGeometry args={[rTop, rBot, h, radial]} />
        <meshToonMaterial color={color} gradientMap={ramp} map={map ?? null} />
      </mesh>
      <mesh scale={[1.06, 1.025, 1.06]}>
        <cylinderGeometry args={[rTop, rBot, h, radial]} />
        <meshBasicMaterial color={INK_COLOR} side={THREE.BackSide} />
      </mesh>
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
  glowColor,
}: {
  pos: [number, number, number];
  size: [number, number];
  text: string;
  sub?: string;
  bg?: string;
  fg?: string;
  border?: string;
  rot?: [number, number, number];
  glowColor?: string;
}) {
  const tex = useMemo(
    () =>
      makeTexture(512, 256, (ctx, w, h) => {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = border;
        ctx.lineWidth = 18;
        ctx.strokeRect(10, 10, w - 20, h - 20);
        ctx.fillStyle = fg;
        ctx.font = "900 54px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, w / 2, sub ? h * 0.39 : h * 0.52, w - 64);
        if (sub) {
          ctx.font = "800 34px sans-serif";
          ctx.fillText(sub, w / 2, h * 0.74, w - 64);
        }
      }),
    [text, sub, bg, fg, border]
  );
  useEffect(() => () => tex.dispose(), [tex]);

  return (
    <group position={pos} rotation={rot ?? [0, 0, 0]}>
      {glowColor && (
        <mesh position={[0, 0, -0.04]}>
          <planeGeometry args={[size[0] * 1.18, size[1] * 1.28]} />
          <meshBasicMaterial color={glowColor} transparent opacity={0.35} />
        </mesh>
      )}
      <mesh>
        <planeGeometry args={size} />
        <meshBasicMaterial map={tex} />
      </mesh>
    </group>
  );
}

function SkyGradient({ top, bot }: { top: string; bot: string }) {
  const tex = useMemo(
    () =>
      makeTexture(16, 256, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, top);
        g.addColorStop(1, bot);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }),
    [top, bot]
  );
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh position={[0, 6.5, -18]}>
      <planeGeometry args={[48, 22]} />
      <meshBasicMaterial map={tex} />
    </mesh>
  );
}

function ToonCloud({ pos, scale = 1 }: { pos: [number, number, number]; scale?: number }) {
  const ramp = useMemo(() => getToonRamp(), []);
  return (
    <group position={pos} scale={scale}>
      {[
        [0, 0, 0, 0.72],
        [-0.65, -0.1, 0, 0.52],
        [0.65, -0.12, 0, 0.55],
        [0.25, 0.25, 0, 0.48],
      ].map(([x, y, z, r], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh>
            <sphereGeometry args={[r, 14, 14]} />
            <meshToonMaterial color="#ffffff" gradientMap={ramp} />
          </mesh>
          <mesh scale={1.06}>
            <sphereGeometry args={[r, 14, 14]} />
            <meshBasicMaterial color={INK_COLOR} side={THREE.BackSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function TropicalTree({ pos, scale = 1 }: { pos: [number, number, number]; scale?: number }) {
  const ramp = useMemo(() => getToonRamp(), []);
  return (
    <group position={pos} scale={scale}>
      <ToonCyl pos={[0, 1.35, 0]} rTop={0.14} rBot={0.22} h={2.7} color="#8a5a36" />
      {[
        [0, 2.95, 0, 0.92],
        [-0.58, 2.55, 0.15, 0.65],
        [0.58, 2.6, -0.1, 0.68],
      ].map(([x, y, z, r], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh castShadow>
            <sphereGeometry args={[r, 14, 14]} />
            <meshToonMaterial color={i === 0 ? "#49a854" : "#3a8f44"} gradientMap={ramp} />
          </mesh>
          <mesh scale={1.06}>
            <sphereGeometry args={[r, 14, 14]} />
            <meshBasicMaterial color={INK_COLOR} side={THREE.BackSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Chair3D({ pos, rotY = 0 }: { pos: [number, number, number]; rotY?: number }) {
  const wood = useMemo(() => woodTexture("#a86538", "#73401f"), []);
  useEffect(() => () => wood.dispose(), [wood]);
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <ToonBox pos={[0, 0.52, 0]} size={[0.56, 0.08, 0.54]} color="#b86f3d" map={wood} />
      {[
        [-0.22, 0.25, -0.2],
        [0.22, 0.25, -0.2],
        [-0.22, 0.25, 0.2],
        [0.22, 0.25, 0.2],
      ].map(([lx, ly, lz], i) => (
        <ToonBox key={i} pos={[lx, ly, lz]} size={[0.07, 0.5, 0.07]} color="#7a4522" />
      ))}
      <ToonBox pos={[0, 0.88, -0.23]} size={[0.52, 0.66, 0.07]} color="#a86538" map={wood} />
    </group>
  );
}

function WallClock({ pos, frame, startMin = 30 }: { pos: [number, number, number]; frame: number; startMin?: number }) {
  const tex = useMemo(
    () =>
      makeTexture(256, 256, (ctx) => {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(128, 128, 114, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#dc2626";
        ctx.lineWidth = 18;
        ctx.stroke();
        ctx.strokeStyle = INK_COLOR;
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.fillStyle = INK_COLOR;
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
  const minA = -((startMin / 60) * Math.PI * 2 + frame * 0.008);
  return (
    <group position={pos}>
      <mesh>
        <circleGeometry args={[0.42, 24]} />
        <meshBasicMaterial map={tex} />
      </mesh>
      <mesh position={[0, 0.09, 0.015]}>
        <boxGeometry args={[0.045, 0.18, 0.015]} />
        <meshBasicMaterial color={INK_COLOR} />
      </mesh>
      <mesh position={[Math.sin(-minA) * 0.11, Math.cos(-minA) * 0.11, 0.02]} rotation={[0, 0, minA]}>
        <boxGeometry args={[0.032, 0.26, 0.015]} />
        <meshBasicMaterial color="#dc2626" />
      </mesh>
    </group>
  );
}

function ArchedWindow({ pos, skyColor = "#7ecbff" }: { pos: [number, number, number]; skyColor?: string }) {
  return (
    <group position={pos}>
      <ToonBox pos={[0, 0, -0.03]} size={[1.75, 2.15, 0.12]} color="#5e3a20" />
      <mesh position={[0, 0.02, 0.04]}>
        <planeGeometry args={[1.45, 1.85]} />
        <meshBasicMaterial color={skyColor} />
      </mesh>
      <mesh position={[-0.35, -0.58, 0.05]}>
        <circleGeometry args={[0.48, 16]} />
        <meshBasicMaterial color="#49a854" />
      </mesh>
      <mesh position={[0.38, -0.62, 0.05]}>
        <circleGeometry args={[0.42, 16]} />
        <meshBasicMaterial color="#3a8f44" />
      </mesh>
      <mesh position={[0.18, 0.45, 0.05]}>
        <circleGeometry args={[0.26, 14]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <ToonBox pos={[0, 0, 0.07]} size={[0.06, 1.85, 0.04]} color="#5e3a20" castShadow={false} />
      <ToonBox pos={[0, 0.05, 0.07]} size={[1.45, 0.06, 0.04]} color="#5e3a20" castShadow={false} />
    </group>
  );
}

export function Car3D({
  pos,
  rotY = 0,
  color = "#2563eb",
  windowDrop = 0,
  hollowCabin = false,
  reverseLights = false,
  honking = false,
  receiptOnWindshield = false,
  plate = "WXY 8421",
  frame = 0,
}: {
  pos: [number, number, number];
  rotY?: number;
  color?: string;
  windowDrop?: number;
  hollowCabin?: boolean;
  reverseLights?: boolean;
  honking?: boolean;
  receiptOnWindshield?: boolean;
  plate?: string;
  frame?: number;
}) {
  const plateTex = useMemo(
    () =>
      makeTexture(256, 80, (ctx, w, h) => {
        ctx.fillStyle = "#111827";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "#f8fafc";
        ctx.lineWidth = 6;
        ctx.strokeRect(4, 4, w - 8, h - 8);
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 38px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(plate, w / 2, h / 2, w - 24);
      }),
    [plate]
  );
  useEffect(() => () => plateTex.dispose(), [plateTex]);

  const honkVib = honking ? Math.sin(frame * 1.4) * 0.025 : 0;

  return (
    <group position={[pos[0], pos[1] + honkVib, pos[2]]} rotation={[0, rotY, 0]}>
      {/* Ground shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <planeGeometry args={[3.1, 1.65]} />
        <meshBasicMaterial color="#0f121f" transparent opacity={0.35} />
      </mesh>

      {/* Lower car chassis */}
      <ToonBox pos={[0, 0.56, 0]} size={[2.75, 0.58, 1.38]} color={color} />

      {/* Cabin roof & pillars: hollow when showing driver inside! */}
      {hollowCabin ? (
        <group>
          {/* Roof */}
          <ToonBox pos={[-0.08, 1.38, 0]} size={[1.75, 0.14, 1.28]} color={color} />
          {/* Rear cabin back panel */}
          <ToonBox pos={[-0.84, 1.08, 0]} size={[0.18, 0.56, 1.24]} color={color} />
          {/* Front A-pillars */}
          <ToonBox pos={[0.72, 1.08, 0.56]} size={[0.14, 0.56, 0.12]} color={color} />
          <ToonBox pos={[0.72, 1.08, -0.56]} size={[0.14, 0.56, 0.12]} color={color} />
          {/* Back window wall */}
          <mesh position={[-0.08, 1.08, -0.62]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[1.45, 0.48]} />
            <meshBasicMaterial color="#111622" />
          </mesh>
          {/* Sliding tinted driver glass on front side */}
          {windowDrop < 0.96 && (
            <mesh position={[0.05, 1.08 - windowDrop * 0.25, 0.635]}>
              <planeGeometry args={[1.38, Math.max(0.02, 0.46 * (1 - windowDrop))]} />
              <meshBasicMaterial color="#111622" />
            </mesh>
          )}
        </group>
      ) : (
        <group>
          <ToonBox pos={[-0.08, 1.05, 0]} size={[1.65, 0.48, 1.24]} color={color} />
          <mesh position={[0.75, 1.02, 0]} rotation={[0, Math.PI / 2, 0.25]}>
            <planeGeometry args={[1.12, 0.42]} />
            <meshBasicMaterial color="#1b2234" />
          </mesh>
          <mesh position={[-0.91, 1.02, 0]} rotation={[0, -Math.PI / 2, -0.25]}>
            <planeGeometry args={[1.12, 0.42]} />
            <meshBasicMaterial color="#1b2234" />
          </mesh>
          <mesh position={[0.15, 1.03 - windowDrop * 0.36, 0.635]}>
            <planeGeometry args={[0.88, Math.max(0.02, 0.36 * (1 - windowDrop * 0.92))]} />
            <meshBasicMaterial color="#111622" />
          </mesh>
          <mesh position={[0.15, 1.03, -0.635]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.88, 0.36]} />
            <meshBasicMaterial color="#111622" />
          </mesh>
        </group>
      )}

      {/* Windshield phone receipt */}
      {receiptOnWindshield && (
        <mesh position={[0.68, 0.98, 0.24]} rotation={[-0.35, Math.PI / 2, 0]}>
          <planeGeometry args={[0.26, 0.32]} />
          <meshBasicMaterial color="#fef3c7" />
        </mesh>
      )}

      {/* Headlights & Reverse Taillights */}
      {[-0.45, 0.45].map((lz, i) => (
        <React.Fragment key={i}>
          <mesh position={[1.38, 0.58, lz]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.22, 0.16]} />
            <meshBasicMaterial color="#fef08a" />
          </mesh>
          <mesh position={[-1.38, 0.58, lz]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[0.22, 0.16]} />
            <meshBasicMaterial color={reverseLights && Math.floor(frame / 4) % 2 === 0 ? "#ffffff" : "#ef4444"} />
          </mesh>
        </React.Fragment>
      ))}

      {/* License plate */}
      <mesh position={[1.385, 0.4, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.48, 0.15]} />
        <meshBasicMaterial map={plateTex} />
      </mesh>

      {/* 4 Wheels strictly grounded at y = 0.28 */}
      {[
        [-0.82, 0.28, 0.68],
        [0.82, 0.28, 0.68],
        [-0.82, 0.28, -0.68],
        [0.82, 0.28, -0.68],
      ].map(([wx, wy, wz], i) => (
        <group key={i} position={[wx, wy, wz]} rotation={[Math.PI / 2, 0, 0]}>
          <ToonCyl pos={[0, 0, 0]} rTop={0.28} rBot={0.28} h={0.18} color="#1f2937" />
          <mesh position={[0, 0.095 * Math.sign(wz), 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.02, 12]} />
            <meshBasicMaterial color="#cbd5e1" />
          </mesh>
        </group>
      ))}

      {/* Honk shockwave rings */}
      {honking && (
        <group position={[0.4, 1.55, 0.5]}>
          {[0, 1].map((ri) => {
            const p = ((frame + ri * 7) % 14) / 14;
            return (
              <mesh key={ri} position={[0, p * 0.5, 0]} scale={0.6 + p * 1.4}>
                <torusGeometry args={[0.35, 0.04, 8, 20]} />
                <meshBasicMaterial color="#ef4444" transparent opacity={1 - p} />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
}

function ShophouseStreet({
  asphalt,
  walkway,
  plasterMint,
  plasterOchre,
  frame,
  golden = false,
}: {
  asphalt: THREE.Texture;
  walkway: THREE.Texture;
  plasterMint: THREE.Texture;
  plasterOchre: THREE.Texture;
  frame: number;
  golden?: boolean;
}) {
  const cloudDrift = (frame * 0.014) % 16;
  return (
    <group>
      <SkyGradient top={golden ? "#f28c4b" : "#3a96e8"} bot={golden ? "#ffe1a6" : "#a8e3ff"} />
      <ToonCloud pos={[-6 + cloudDrift, 6.2, -13]} scale={1.15} />
      <ToonCloud pos={[4 - cloudDrift * 0.5, 7.1, -14]} scale={0.95} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1.2]} receiveShadow>
        <planeGeometry args={[32, 14]} />
        <meshToonMaterial map={asphalt} gradientMap={getToonRamp()} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, -3.4]} receiveShadow>
        <planeGeometry args={[28, 3.8]} />
        <meshToonMaterial map={walkway} gradientMap={getToonRamp()} />
      </mesh>
      <ToonBox pos={[0, 0.06, -1.55]} size={[28, 0.14, 0.35]} color="#facc15" />

      <ToonBox pos={[-3.2, 2.7, -6.2]} size={[5.8, 5.4, 2.2]} color="#9ae3c4" map={plasterMint} />
      <ToonBox pos={[3.0, 2.7, -6.2]} size={[6.2, 5.4, 2.2]} color="#f5cf87" map={plasterOchre} />
      {[-5.2, -2.0, 1.0, 4.4].map((px, i) => (
        <ToonBox key={i} pos={[px, 1.8, -4.7]} size={[0.38, 3.6, 0.38]} color="#fff7ed" />
      ))}
      <ToonBox pos={[0.2, 3.2, -4.4]} size={[8.6, 0.22, 1.4]} rot={[0.25, 0, 0]} color="#dc2626" />
      <SignPlaque
        pos={[0.2, 3.85, -4.95]}
        size={[3.2, 0.95]}
        text="KOPITIAM BAHAGIA"
        sub="NASI AYAM & TEH AIS"
        bg="#fef08a"
        fg="#991b1b"
        border="#991b1b"
      />
      <TropicalTree pos={[-5.6, 0, -2.6]} scale={0.95} />
      <TropicalTree pos={[5.4, 0, -2.8]} scale={1.05} />
    </group>
  );
}

export function WorldStage({ shot, frame }: { shot: number; frame: number }) {
  const asphalt = useMemo(() => asphaltTexture(), []);
  const walkway = useMemo(() => walkwayTileTexture(), []);
  const kopitiamWall = useMemo(() => kopitiamTileTexture(), []);
  const plasterMint = useMemo(() => shophousePlasterTexture("#9ae3c4", "#5eb591"), []);
  const plasterOchre = useMemo(() => shophousePlasterTexture("#f5cf87", "#c99642"), []);
  const wood = useMemo(() => woodTexture("#9c6239", "#693e20"), []);
  const marble = useMemo(() => marbleTexture(), []);
  const ceiling = useMemo(() => ceilingGridTexture(), []);
  const ramp = useMemo(() => getToonRamp(), []);

  useEffect(() => {
    return () => {
      asphalt.dispose();
      walkway.dispose();
      kopitiamWall.dispose();
      plasterMint.dispose();
      plasterOchre.dispose();
      wood.dispose();
      marble.dispose();
      ceiling.dispose();
    };
  }, [asphalt, walkway, kopitiamWall, plasterMint, plasterOchre, wood, marble, ceiling]);

  const isKopitiamInside = shot === 7 || shot === 8 || shot === 9;
  const isCarInside = shot === 5;
  const isGoldenFinale = shot >= 18;
  const twistProgress = shot === 19 ? smoothstep(2510, 2530, frame) : shot === 20 ? 1 : 0;

  const skyColor = isGoldenFinale ? "#f59e56" : "#67c3ff";
  const keyColor = isGoldenFinale ? "#ffd194" : "#fff5db";
  const keyInt = isKopitiamInside ? 1.85 : 2.15;

  const windowDrop =
    shot === 14
      ? smoothstep(1795, 1915, frame)
      : shot >= 15
      ? 1
      : 0;

  return (
    <>
      <color attach="background" args={[skyColor]} />
      <fog attach="fog" args={[skyColor, 18, 42]} />

      <directionalLight
        position={[6, 11, 7]}
        intensity={keyInt}
        color={keyColor}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.001}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-3}
      />
      <directionalLight position={[-6, 5, -5]} intensity={0.85} color="#80bdff" />
      <hemisphereLight args={[skyColor, "#ffe2ba", 0.78]} />

      {/* SHOT 1: Cars neatly behind/beside Amir (zero occlusion of Amir's body!) */}
      {shot === 1 && (
        <group>
          <ShophouseStreet
            asphalt={asphalt}
            walkway={walkway}
            plasterMint={plasterMint}
            plasterOchre={plasterOchre}
            frame={frame}
          />
          <Car3D pos={[-1.05, 0, -1.45]} rotY={0.04} color="#181b24" plate="VIP 77" frame={frame} />
          <Car3D pos={[-1.05, 0, 0.25]} rotY={0.02} color="#2563eb" receiptOnWindshield plate="JKL 4092" frame={frame} />
          <SignPlaque
            pos={[0.0, 2.75, -0.5]}
            size={[1.55, 0.68]}
            text="RULE #1"
            sub="HANDBRAKE DOWN"
            bg="#fef08a"
            glowColor="#facc15"
          />
        </group>
      )}

      {/* SHOT 2: Receipt & praying beside blue car (car cleanly on left, plaque centered!) */}
      {shot === 2 && (
        <group>
          <ShophouseStreet
            asphalt={asphalt}
            walkway={walkway}
            plasterMint={plasterMint}
            plasterOchre={plasterOchre}
            frame={frame}
          />
          <Car3D pos={[-1.15, 0, -0.35]} rotY={0.22} color="#2563eb" receiptOnWindshield plate="JKL 4092" frame={frame} />
          <SignPlaque
            pos={[0.0, 2.78, -0.45]}
            size={[1.5, 0.72]}
            text="012-345-8899"
            sub="5 MIN ONLY!"
            bg="#fffbeb"
          />
        </group>
      )}

      {/* SHOT 3: Outside Kopitiam entrance ("5 minutes flat") */}
      {shot === 3 && (
        <group>
          <ShophouseStreet
            asphalt={asphalt}
            walkway={walkway}
            plasterMint={plasterMint}
            plasterOchre={plasterOchre}
            frame={frame}
          />
          <SignPlaque
            pos={[0, 2.9, -2.3]}
            size={[1.8, 0.76]}
            text="NASI AYAM"
            sub="5 MINIT JE"
            bg="#fef08a"
            fg="#991b1b"
          />
        </group>
      )}

      {/* SHOT 4: Packed 12:30 Tuesday street */}
      {shot === 4 && (
        <group>
          <ShophouseStreet
            asphalt={asphalt}
            walkway={walkway}
            plasterMint={plasterMint}
            plasterOchre={plasterOchre}
            frame={frame}
          />
          <Car3D pos={[-2.6, 0, -0.85]} rotY={0.02} color="#ef4444" plate="WAA 112" frame={frame} />
          <Car3D pos={[0.55, 0, -0.85]} rotY={0.0} color="#10b981" plate="VBB 903" frame={frame} />
          <Car3D pos={[3.5, 0, -0.85]} rotY={-0.02} color="#f59e0b" plate="PQQ 551" frame={frame} />
          <WallClock pos={[0, 3.05, -2.1]} frame={frame} startMin={30} />
          <SignPlaque pos={[0, 2.35, -2.1]} size={[1.45, 0.48]} text="12:30 PM" bg="#fee2e2" fg="#991b1b" />
        </group>
      )}

      {/* SHOT 5: Amir driving inside bright open car cabin cutaway */}
      {shot === 5 && (
        <group>
          <SkyGradient top="#3a96e8" bot="#a8e3ff" />
          {/* Scrolling buildings outside rear window */}
          <group position={[((frame * 0.14) % 10) - 5, 0, -4.5]}>
            <ToonBox pos={[-3, 2.4, 0]} size={[3.2, 4.8, 1]} color="#9ae3c4" map={plasterMint} />
            <ToonBox pos={[1, 2.6, 0]} size={[3.2, 5.2, 1]} color="#f5cf87" map={plasterOchre} />
            <ToonBox pos={[5, 2.4, 0]} size={[3.2, 4.8, 1]} color="#fca5a5" />
          </group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
            <planeGeometry args={[12, 12]} />
            <meshToonMaterial color="#475569" gradientMap={ramp} />
          </mesh>
          <Chair3D pos={[0, 0, -0.15]} />
          {/* Lower dashboard + visible steering wheel */}
          <ToonBox pos={[0, 0.55, 1.15]} size={[3.4, 0.52, 0.55]} color="#334155" />
          <group position={[0, 1.05, 0.85]} rotation={[0.4, 0, Math.sin(frame * 0.14) * 0.65]}>
            <mesh>
              <torusGeometry args={[0.3, 0.045, 10, 24]} />
              <meshToonMaterial color="#0f172a" gradientMap={ramp} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.56, 0.05, 0.03]} />
              <meshBasicMaterial color="#0f172a" />
            </mesh>
          </group>
          {/* Side door frames + roof bar */}
          <ToonBox pos={[-1.45, 1.9, 0.35]} size={[0.2, 3.4, 0.25]} color="#2563eb" />
          <ToonBox pos={[1.45, 1.9, 0.35]} size={[0.2, 3.4, 0.25]} color="#2563eb" />
          <ToonBox pos={[0, 3.25, 0.35]} size={[3.1, 0.2, 1.5]} color="#2563eb" />
        </group>
      )}

      {/* SHOT 6: Pulls alongside black sedan & dashes inside */}
      {shot === 6 && (
        <group>
          <ShophouseStreet
            asphalt={asphalt}
            walkway={walkway}
            plasterMint={plasterMint}
            plasterOchre={plasterOchre}
            frame={frame}
          />
          <Car3D pos={[-1.25, 0, -1.4]} rotY={0.02} color="#181b24" plate="VIP 77" frame={frame} />
          <Car3D
            pos={[-1.35 + smoothstep(729, 770, frame) * 0.35, 0, -0.05]}
            rotY={0.0}
            color="#2563eb"
            receiptOnWindshield
            plate="JKL 4092"
            frame={frame}
          />
        </group>
      )}

      {/* SHOTS 7, 8, 9: Inside Kopitiam */}
      {isKopitiamInside && (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
            <planeGeometry args={[24, 24]} />
            <meshToonMaterial color="#ede4d3" map={walkway} gradientMap={ramp} />
          </mesh>
          <mesh position={[0, 3.2, -3.8]} receiveShadow>
            <planeGeometry args={[18, 7.2]} />
            <meshToonMaterial color="#effaf3" map={kopitiamWall} gradientMap={ramp} />
          </mesh>
          <mesh position={[-4.8, 3.2, 1.5]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[14, 7.2]} />
            <meshToonMaterial color="#effaf3" map={kopitiamWall} gradientMap={ramp} />
          </mesh>
          <mesh position={[4.8, 3.2, 1.5]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[14, 7.2]} />
            <meshToonMaterial color="#effaf3" map={kopitiamWall} gradientMap={ramp} />
          </mesh>
          <mesh position={[0, 6.0, 1.5]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[18, 14]} />
            <meshToonMaterial color="#f5efe2" map={ceiling} gradientMap={ramp} />
          </mesh>

          <ArchedWindow pos={[-2.15, 2.75, -3.72]} />
          <ArchedWindow pos={[2.15, 2.75, -3.72]} />

          <mesh position={[0.2, 2.15, -3.62]} rotation={[0, 0, 0.25]}>
            <planeGeometry args={[10.5, 1.35]} />
            <meshBasicMaterial color="#ffe047" transparent opacity={0.4} />
          </mesh>

          <group position={[0, 5.4, -1.2]} rotation={[0, frame * 0.24, 0]}>
            <ToonCyl pos={[0, 0.25, 0]} rTop={0.08} rBot={0.08} h={0.5} color="#475569" />
            <ToonBox pos={[0, 0, 0]} size={[2.2, 0.05, 0.22]} color="#78350f" />
            <ToonBox pos={[0, 0, 0]} size={[0.22, 0.05, 2.2]} color="#78350f" />
          </group>

          <SignPlaque
            pos={[0, 3.55, -3.68]}
            size={[2.15, 0.85]}
            text="NASI AYAM RM8"
            sub="TAPAU / DINE IN"
            bg="#fef08a"
            fg="#991b1b"
          />
          <WallClock pos={[0, 2.45, -3.68]} frame={frame} startMin={shot === 7 ? 32 : 42} />

          {/* Shot 8: Chicken rice stall counter IN FRONT of uncle (z=0.08) so uncle stands behind it! */}
          {shot === 8 ? (
            <group position={[-0.38, 0, 0.08]}>
              <ToonBox pos={[0, 0.45, 0]} size={[1.65, 0.9, 0.85]} color="#d97706" map={wood} />
              <ToonBox pos={[0, 0.94, 0.08]} size={[0.85, 0.1, 0.55]} color="#b45309" map={wood} />
              <ToonBox pos={[0, 1.07, 0.08]} size={[0.42, 0.16, 0.3]} color="#c2410c" />
            </group>
          ) : (
            <group position={[1.4, 0, -1.7]}>
              <ToonCyl pos={[0, 0.72, 0]} rTop={0.55} rBot={0.55} h={0.08} color="#f8fafc" map={marble} />
              <ToonCyl pos={[0, 0.36, 0]} rTop={0.08} rBot={0.22} h={0.72} color="#334155" />
              <Chair3D pos={[-0.78, 0, 0]} rotY={0.5} />
            </group>
          )}

          {shot === 9 && frame > 1190 && (
            <group position={[0, 2.7, -3.3]}>
              {[0, 1, 2].map((ri) => {
                const p = ((frame + ri * 5) % 15) / 15;
                return (
                  <mesh key={ri} scale={0.6 + p * 2.1}>
                    <torusGeometry args={[0.45, 0.045, 8, 22]} />
                    <meshBasicMaterial color="#ef4444" transparent opacity={1 - p} />
                  </mesh>
                );
              })}
              <SignPlaque pos={[0, 0.8, 0.2]} size={[1.3, 0.5]} text="HONK!!" bg="#fee2e2" fg="#dc2626" />
            </group>
          )}
        </group>
      )}

      {/* SHOT 10: Black sedan reversing & honking (dark tinted window, no spoiler!) */}
      {shot === 10 && (
        <group>
          <ShophouseStreet
            asphalt={asphalt}
            walkway={walkway}
            plasterMint={plasterMint}
            plasterOchre={plasterOchre}
            frame={frame}
          />
          <Car3D
            pos={[-0.75 + Math.sin(frame * 0.35) * 0.08, 0, -1.0]}
            rotY={0.12}
            color="#181b24"
            reverseLights
            honking
            plate="VIP 77"
            frame={frame}
          />
          <Car3D pos={[0.25, 0, 0.75]} rotY={0.02} color="#2563eb" receiptOnWindshield plate="JKL 4092" frame={frame} />
        </group>
      )}

      {/* SHOTS 11 & 12: Prominent Monsoon Drain Leap + Five-Foot-Way Sprint */}
      {(shot === 11 || shot === 12) && (
        <group>
          <ShophouseStreet
            asphalt={asphalt}
            walkway={walkway}
            plasterMint={plasterMint}
            plasterOchre={plasterOchre}
            frame={frame}
          />
          {shot === 11 && (
            <group position={[0.0, 0.02, 0.45]}>
              <ToonBox pos={[0, 0.02, 0]} size={[1.05, 0.06, 2.2]} color="#0f172a" />
              {/* Drain grate bars */}
              {[-0.3, 0, 0.3].map((gx, i) => (
                <ToonBox key={i} pos={[gx, 0.06, 0]} size={[0.07, 0.04, 2.1]} color="#64748b" />
              ))}
              <ToonBox pos={[-0.58, 0.1, 0]} size={[0.16, 0.18, 2.2]} color="#facc15" />
              <ToonBox pos={[0.58, 0.1, 0]} size={[0.16, 0.18, 2.2]} color="#facc15" />
            </group>
          )}
          {shot === 12 && (
            <Car3D pos={[2.2, 0, -0.35]} rotY={0.0} color="#181b24" honking plate="VIP 77" frame={frame} />
          )}
        </group>
      )}

      {/* SHOTS 13–20: Confrontation beside Black Sedan & Twist */}
      {shot >= 13 && (
        <group>
          <ShophouseStreet
            asphalt={asphalt}
            walkway={walkway}
            plasterMint={plasterMint}
            plasterOchre={plasterOchre}
            frame={frame}
            golden={isGoldenFinale}
          />
          <Car3D
            pos={[-0.65, 0, -0.85]}
            rotY={0.06}
            color="#181b24"
            hollowCabin={shot === 14 || shot === 16}
            windowDrop={windowDrop}
            plate="VIP 77"
            frame={frame}
          />
          {/* Amir's blue double-parked car pushed slightly further right/back so it NEVER blocks characters! */}
          {(shot === 13 || shot === 17 || shot === 20) && (
            <Car3D
              pos={[1.85, 0, -0.45]}
              rotY={-0.18}
              color="#2563eb"
              receiptOnWindshield
              plate="JKL 4092"
              frame={frame}
            />
          )}
          {/* Shot 19: Animated Teh Ais Tab Reveal centered cleanly inside safe margins */}
          {shot === 19 && (
            <group
              position={[0.0, 2.78, 0.05]}
              scale={[twistProgress, twistProgress, twistProgress]}
            >
              <SignPlaque
                pos={[0, 0, 0]}
                size={[1.6, 0.72]}
                text="TEH AIS x 12"
                sub="AMIR PAYS!"
                bg="#fef08a"
                fg="#b91c1c"
                glowColor="#f59e0b"
              />
            </group>
          )}
        </group>
      )}
    </>
  );
}
