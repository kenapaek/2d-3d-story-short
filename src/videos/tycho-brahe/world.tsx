import React, { useMemo } from "react";
import * as THREE from "three";
import {
  brickTexture,
  cobbleTexture,
  grassTexture,
  makeTexture,
  waterTexture,
  woodTexture,
} from "./paint";
import { NOINK, getToonRamp } from "./toon";

const INK = "#14141c";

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
        ctx.font = "900 58px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, w / 2, sub ? h * 0.4 : h * 0.52);
        if (sub) {
          ctx.font = "800 36px sans-serif";
          ctx.fillText(sub, w / 2, h * 0.74);
        }
      }),
    [text, sub, bg, fg, border]
  );

  return (
    <mesh position={pos} rotation={rot ?? [0, 0, 0]} userData={{ [NOINK]: true }}>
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
  const secA = -(frame * 0.14);
  return (
    <group position={pos}>
      <mesh userData={{ [NOINK]: true }}>
        <circleGeometry args={[0.42, 24]} />
        <meshBasicMaterial map={tex} />
      </mesh>
      <mesh position={[0, 0, 0.02]} rotation={[0, 0, secA]} userData={{ [NOINK]: true }}>
        <boxGeometry args={[0.035, 0.3, 0.02]} />
        <meshBasicMaterial color="#d93b3b" />
      </mesh>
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
}: {
  pos: [number, number, number];
  size: [number, number, number];
  color: string;
  rot?: [number, number, number];
  map?: THREE.Texture | null;
  outline?: number;
}) {
  const ramp = useMemo(() => getToonRamp(), []);
  return (
    <group position={pos} rotation={rot ?? [0, 0, 0]}>
      <mesh>
        <boxGeometry args={size} />
        <meshToonMaterial color={color} gradientMap={ramp} map={map ?? null} />
      </mesh>
      <mesh
        scale={[
          1 + outline / size[0],
          1 + outline / size[1],
          1 + outline / size[2],
        ]}
        userData={{ [NOINK]: true }}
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
}: {
  pos: [number, number, number];
  rTop: number;
  rBot: number;
  h: number;
  color: string;
  rot?: [number, number, number];
  map?: THREE.Texture | null;
  radial?: number;
}) {
  const ramp = useMemo(() => getToonRamp(), []);
  return (
    <group position={pos} rotation={rot ?? [0, 0, 0]}>
      <mesh>
        <cylinderGeometry args={[rTop, rBot, h, radial]} />
        <meshToonMaterial color={color} gradientMap={ramp} map={map ?? null} />
      </mesh>
      <mesh scale={[1.055, 1.025, 1.055]} userData={{ [NOINK]: true }}>
        <cylinderGeometry args={[rTop, rBot, h, radial]} />
        <meshBasicMaterial color={INK} side={THREE.BackSide} />
      </mesh>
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
}: {
  wallColor: string;
  wallMap?: THREE.Texture | null;
  ceilingMap?: THREE.Texture | null;
  warmSconces?: boolean;
  centerLamp?: boolean;
  sunbeam?: boolean;
}) {
  const ramp = useMemo(() => getToonRamp(), []);
  return (
    <group>
      <mesh position={[0, 3.2, -3.8]}>
        <planeGeometry args={[18, 7.2]} />
        <meshToonMaterial color={wallColor} map={wallMap ?? null} gradientMap={ramp} />
      </mesh>
      <mesh position={[-4.8, 3.2, 1.5]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[14, 7.2]} />
        <meshToonMaterial color={wallColor} map={wallMap ?? null} gradientMap={ramp} />
      </mesh>
      <mesh position={[4.8, 3.2, 1.5]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[14, 7.2]} />
        <meshToonMaterial color={wallColor} map={wallMap ?? null} gradientMap={ramp} />
      </mesh>
      <mesh position={[0, 6.2, 1.5]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[18, 14]} />
        <meshToonMaterial color="#eef2fc" map={ceilingMap ?? null} gradientMap={ramp} />
      </mesh>

      {/* Reference 17_twilight_boss warm overhead sconce casting golden halo! */}
      {centerLamp && (
        <group position={[0, 3.65, -3.55]}>
          <ToonCyl pos={[0, 0.08, 0]} rTop={0.14} rBot={0.26} h={0.22} color="#f5e6c8" />
          <mesh position={[0, -0.05, 0.05]} userData={{ [NOINK]: true }}>
            <sphereGeometry args={[0.14, 12, 12]} />
            <meshBasicMaterial color="#fff3c4" />
          </mesh>
          <mesh position={[0, -0.35, -0.15]} userData={{ [NOINK]: true }}>
            <circleGeometry args={[2.1, 24]} />
            <meshBasicMaterial color="#ffca4f" transparent opacity={0.22} />
          </mesh>
          <pointLight position={[0, -0.2, 0.8]} intensity={3.2} distance={8} color="#ffd580" />
        </group>
      )}

      {warmSconces &&
        [-2.4, 2.4].map((sx, idx) => (
          <group key={idx} position={[sx, 3.3, -3.55]}>
            <mesh userData={{ [NOINK]: true }}>
              <sphereGeometry args={[0.18, 12, 12]} />
              <meshBasicMaterial color="#ffe082" />
            </mesh>
            <mesh position={[0, 0, -0.08]} userData={{ [NOINK]: true }}>
              <circleGeometry args={[1.2, 20]} />
              <meshBasicMaterial color="#ffca28" transparent opacity={0.2} />
            </mesh>
          </group>
        ))}

      {/* Reference 06/07/09/13 bright diagonal golden sunbeam across green/brick walls! */}
      {sunbeam && (
        <mesh position={[0.2, 2.15, -3.72]} rotation={[0, 0, 0.24]} userData={{ [NOINK]: true }}>
          <planeGeometry args={[10.5, 1.35]} />
          <meshBasicMaterial color="#ffe047" transparent opacity={0.42} />
        </mesh>
      )}
    </group>
  );
}

function Bookshelf({ pos }: { pos: [number, number, number] }) {
  const wood = useMemo(() => woodTexture(), []);
  return (
    <group position={pos}>
      <ToonBox pos={[0, 1.4, 0]} size={[1.5, 2.8, 0.55]} color="#7a4b2a" map={wood} />
      <ToonBox pos={[-0.35, 1.85, 0.08]} size={[0.18, 0.52, 0.4]} color="#d94e4e" />
      <ToonBox pos={[-0.12, 1.85, 0.08]} size={[0.16, 0.5, 0.4]} color="#4e94d9" />
      <ToonBox pos={[0.12, 1.85, 0.08]} size={[0.18, 0.54, 0.4]} color="#e6b83a" />
      <ToonBox pos={[0.36, 1.85, 0.08]} size={[0.18, 0.48, 0.4]} color="#52a868" />
    </group>
  );
}

function BrassOrrery({
  pos,
  frame,
  heliocentric,
}: {
  pos: [number, number, number];
  frame: number;
  heliocentric: boolean;
}) {
  const ramp = useMemo(() => getToonRamp(), []);
  const angle = frame * 0.05;
  const orbitR = 1.45;
  const sunPos: [number, number, number] = heliocentric
    ? [0, 1.28, 0]
    : [Math.cos(angle) * orbitR, 1.28, Math.sin(angle) * orbitR];
  const earthPos: [number, number, number] = heliocentric
    ? [Math.cos(angle) * orbitR, 1.28, Math.sin(angle) * orbitR]
    : [0, 1.28, 0];

  return (
    <group position={pos}>
      <ToonCyl pos={[0, 0.35, 0]} rTop={0.36} rBot={0.55} h={0.7} color="#c98e27" />
      <mesh position={[0, 1.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[orbitR, 0.045, 10, 40]} />
        <meshToonMaterial color="#f5c647" gradientMap={ramp} />
      </mesh>
      {/* Glowing Sun */}
      <mesh position={sunPos}>
        <sphereGeometry args={[0.38, 20, 20]} />
        <meshStandardMaterial
          color="#ffe066"
          emissive="#ff9800"
          emissiveIntensity={1.3}
        />
      </mesh>
      <mesh position={sunPos} scale={1.08} userData={{ [NOINK]: true }}>
        <sphereGeometry args={[0.38, 20, 20]} />
        <meshBasicMaterial color={INK} side={THREE.BackSide} />
      </mesh>
      {/* Blue Earth */}
      <mesh position={earthPos}>
        <sphereGeometry args={[0.24, 20, 20]} />
        <meshToonMaterial color="#3b8beb" gradientMap={ramp} />
      </mesh>
      <mesh position={earthPos} scale={1.09} userData={{ [NOINK]: true }}>
        <sphereGeometry args={[0.24, 20, 20]} />
        <meshBasicMaterial color={INK} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

export function WorldStage({
  shot,
  frame,
}: {
  shot: number;
  frame: number;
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

  const isTwistLit = shot === 10 && frame > 2245;

  // Match exact reference palettes:
  // S1/S2/S7/S10b: warm golden sunlit / wood office (03_boss_closeup)
  // S3/S4/S9/S10a: rich cobalt blue + amber sconces (17_twilight_boss)
  // S5/S6: bright crisp daylight (06_feet_up_chair / 04_two_chars_office)
  // S8: deep twilight night + glowing warm stars (14_building_ext)
  const skyColor =
    shot === 5 || shot === 6
      ? "#75c6ff"
      : shot === 1 || shot === 2 || shot === 7 || isTwistLit
      ? "#d98b52"
      : shot === 8
      ? "#182359"
      : "#1d389e";

  const keyInt = shot === 5 || shot === 6 ? 2.2 : shot === 1 || shot === 2 || shot === 7 || isTwistLit ? 2.0 : 1.45;
  const keyColor = shot === 5 || shot === 6 ? "#fff6dc" : "#ffd899";

  const isCoast = shot === 6;
  const isOutdoorNight = shot === 3 || shot === 4 || shot === 8;

  return (
    <>
      <color attach="background" args={[skyColor]} />
      <fog attach="fog" args={[skyColor, 15, 35]} />

      <directionalLight position={[6, 10, 8]} intensity={keyInt} color={keyColor} />
      <directionalLight position={[-6, 5, -5]} intensity={0.85} color="#7ab4ff" />
      <hemisphereLight args={[skyColor, "#ffe2ba", 0.78]} />

      {/* Starfield for outdoor night shots */}
      {isOutdoorNight && (
        <group>
          {Array.from({ length: 40 }).map((_, i) => {
            const x = ((i * 37) % 24) - 12;
            const y = 3.8 + ((i * 19) % 10);
            const z = -9 - (i % 6);
            const tw = 0.06 + 0.035 * Math.sin(frame * 0.15 + i);
            return (
              <mesh key={i} position={[x, y, z]}>
                <sphereGeometry args={[tw, 8, 8]} />
                <meshBasicMaterial color="#fff8c9" />
              </mesh>
            );
          })}
        </group>
      )}

      {/* Ground / Shoreline Discipline */}
      {isCoast ? (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 3.5]}>
            <planeGeometry args={[24, 10]} />
            <meshToonMaterial map={grass} gradientMap={ramp} />
          </mesh>
          <ToonBox pos={[0, 0.12, -1.5]} size={[24, 0.35, 0.7]} color="#9499a6" />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.15, -10]}>
            <planeGeometry args={[36, 17]} />
            <meshToonMaterial map={water} gradientMap={ramp} />
          </mesh>
          <ToonCyl pos={[2.0, 0.4, -7.2]} rTop={1.2} rBot={2.4} h={1.2} color="#5c9e47" />
          <ToonCyl pos={[2.0, 1.5, -7.2]} rTop={0.45} rBot={0.55} h={1.3} color="#c46a54" map={brick} />
        </group>
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[28, 28]} />
          <meshToonMaterial
            color={shot === 9 || (shot === 10 && !isTwistLit) ? "#2240b0" : "#ffffff"}
            map={shot === 3 || shot === 4 || shot === 8 ? cobble : wood}
            gradientMap={ramp}
          />
        </mesh>
      )}

      {/* Shot 1: Warm Wood Observatory Office (reference 03_boss_closeup vibe!) */}
      {shot === 1 && (
        <group>
          <EnclosedRoom wallColor="#b56c3b" wallMap={wood} ceilingMap={ceiling} warmSconces sunbeam />
          {/* Framed Star Plaque cleanly above Tycho's head */}
          <ToonBox pos={[0, 3.35, -3.72]} size={[1.85, 1.25, 0.08]} color="#2b1e16" />
          <SignPlaque pos={[0, 3.35, -3.66]} size={[1.65, 1.05]} text="TYCHO" sub="1566" bg="#fff3cc" />
          {/* Foreground Hero Desk with Green Blotter + Brass Prop */}
          <ToonBox pos={[0, 0.38, 1.25]} size={[3.4, 0.76, 1.05]} color="#8d5833" map={wood} />
          <ToonBox pos={[0, 0.78, 1.25]} size={[1.3, 0.04, 0.65]} color="#2d6e4e" />
          <ToonCyl pos={[0, 0.9, 1.25]} rTop={0.2} rBot={0.28} h={0.2} color="#f5bd2e" />
        </group>
      )}

      {/* Shot 2: Rostock Warm Tavern Hall */}
      {shot === 2 && (
        <group>
          <EnclosedRoom wallColor="#c97b4b" wallMap={wood} ceilingMap={ceiling} warmSconces sunbeam />
          <SignPlaque pos={[0, 3.15, -3.68]} size={[2.2, 0.95]} text="ROSTOCK" sub="1566" bg="#fff0c2" />
          <Bookshelf pos={[-2.6, 0, -3.3]} />
          <ToonCyl pos={[2.4, 0.65, -2.9]} rTop={0.44} rBot={0.44} h={1.3} color="#9e6234" map={wood} />
          <ToonBox pos={[0, 0.38, 1.25]} size={[3.4, 0.76, 0.95]} color="#8d5833" map={wood} />
          <ToonCyl pos={[-0.55, 0.9, 1.2]} rTop={0.13} rBot={0.13} h={0.26} color="#b56e38" />
          <ToonCyl pos={[0.55, 0.9, 1.2]} rTop={0.13} rBot={0.13} h={0.26} color="#b56e38" />
        </group>
      )}

      {/* Shot 3 & 4: Moody Cobalt-Blue Night Alley + Amber Wall Sconces + Sword Clash Sparks */}
      {(shot === 3 || shot === 4) && (
        <group>
          <ToonBox pos={[-3.3, 2.8, -3.2]} size={[3.8, 5.6, 1.6]} color="#9e4d3e" map={brick} />
          <ToonBox pos={[3.3, 2.8, -3.4]} size={[3.8, 5.6, 1.6]} color="#874033" map={brick} />
          {[-1.5, 1.5].map((lx, idx) => (
            <group key={idx} position={[lx, 2.85, -2.2]}>
              <mesh>
                <sphereGeometry args={[0.18, 12, 12]} />
                <meshBasicMaterial color="#ffd56b" />
              </mesh>
              <mesh userData={{ [NOINK]: true }}>
                <circleGeometry args={[0.95, 16]} />
                <meshBasicMaterial color="#ffa726" transparent opacity={0.24} />
              </mesh>
            </group>
          ))}
          {shot === 3 && (
            <group position={[0, 1.85, 0.45]} rotation={[0, 0, frame * 0.25]}>
              <mesh userData={{ [NOINK]: true }}>
                <octahedronGeometry args={[0.24, 0]} />
                <meshBasicMaterial color="#fff3a8" />
              </mesh>
            </group>
          )}
        </group>
      )}

      {/* Shot 5: Sage-Green Tiled Room + Golden Sunbeam + Clock + Mirror (reference 06/09 vibe!) */}
      {shot === 5 && (
        <group>
          <EnclosedRoom wallColor="#82cf7e" wallMap={greenTile} ceilingMap={ceiling} sunbeam />
          <WallClock pos={[1.35, 3.1, -3.68]} frame={frame} />
          <Bookshelf pos={[-2.5, 0, -3.3]} />
          <ToonBox pos={[0, 2.15, -2.5]} size={[1.7, 2.0, 0.14]} color="#e8b228" />
          <mesh position={[0, 2.15, -2.41]}>
            <planeGeometry args={[1.38, 1.68]} />
            <meshBasicMaterial color="#cceeff" />
          </mesh>
          <ToonBox pos={[0, 0.38, 1.1]} size={[3.0, 0.76, 0.9]} color="#9e6234" map={wood} />
          <ToonCyl pos={[0.48, 0.92, 1.15]} rTop={0.18} rBot={0.18} h={0.32} color="#f5e6c8" />
          <SignPlaque pos={[0.48, 0.92, 1.36]} size={[0.55, 0.25]} text="PASTE" bg="#ffd24c" />
        </group>
      )}

      {/* Shot 7: Uraniborg Banquet Hall + Golden Sunbeam + Clock + Beer Barrel + Armillary Sphere */}
      {shot === 7 && (
        <group>
          <EnclosedRoom wallColor="#c46652" wallMap={brick} ceilingMap={ceiling} warmSconces sunbeam />
          <WallClock pos={[1.5, 3.2, -3.68]} frame={frame} />
          <Bookshelf pos={[-2.7, 0, -3.3]} />
          <ToonBox pos={[-0.25, 0.38, 1.2]} size={[3.6, 0.76, 0.95]} color="#8d5833" map={wood} />
          <ToonCyl pos={[1.35, 0.75, 0.35]} rTop={0.42} rBot={0.42} h={1.2} color="#9e6234" map={wood} />
          <SignPlaque pos={[1.35, 0.75, 0.82]} size={[0.68, 0.34]} text="BEER" bg="#ffd24c" />
          <mesh position={[-1.25, 2.95, -2.1]} rotation={[0.4, frame * 0.03, 0.2]}>
            <torusGeometry args={[0.8, 0.06, 8, 28]} />
            <meshToonMaterial color="#f5c647" gradientMap={ramp} />
          </mesh>
        </group>
      )}

      {/* Shot 8: Rooftop Twilight Observatory + Giant Brass Quadrant */}
      {shot === 8 && (
        <group>
          <ToonBox pos={[0, 0.38, 1.25]} size={[3.5, 0.76, 0.9]} color="#6f758a" />
          <group position={[0, 0, -2.8]}>
            <ToonBox pos={[0, 0.45, 0.4]} size={[10, 0.9, 0.6]} color="#7f8599" />
            <SignPlaque pos={[-1.25, 2.35, 0.1]} size={[1.95, 0.85]} text="URANIBORG" sub="1576" bg="#ffe6a3" />
            <group position={[1.25, 1.8, -0.4]} rotation={[0, -0.35, 0]}>
              <mesh>
                <torusGeometry args={[1.3, 0.09, 10, 28, Math.PI * 0.65]} />
                <meshToonMaterial color="#f5bd2e" gradientMap={ramp} />
              </mesh>
              <ToonCyl pos={[0, -0.9, 0]} rTop={0.14} rBot={0.25} h={1.8} color="#9e6d1c" />
            </group>
          </group>
        </group>
      )}

      {/* Shot 9 & 10: Reference 17_twilight_boss Deep Cobalt Chamber -> Golden Revelation Flip */}
      {(shot === 9 || shot === 10) && (
        <group>
          <EnclosedRoom
            wallColor={isTwistLit ? "#b86b42" : "#2647bf"}
            wallMap={isTwistLit ? brick : blueWall}
            ceilingMap={ceiling}
            centerLamp
            sunbeam={isTwistLit}
          />
          <Bookshelf pos={[-2.7, 0, -3.3]} />
          <WallClock pos={[2.1, 3.2, -3.68]} frame={frame} />
          <SignPlaque
            pos={[0, 3.1, -3.68]}
            size={[2.6, 0.85]}
            text={isTwistLit ? "SUN = CENTER" : "EARTH = CENTER"}
            sub={isTwistLit ? "KEPLER PROOF" : "TYCHO MODEL"}
            bg={isTwistLit ? "#ffd54f" : "#dce6f2"}
          />
          <BrassOrrery pos={[0, 0, 0.8]} frame={frame} heliocentric={isTwistLit} />
        </group>
      )}
    </>
  );
}
