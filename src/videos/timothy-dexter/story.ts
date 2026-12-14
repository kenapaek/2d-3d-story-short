import { CamKey, Kick, V3, camFromKeys, clamp, easeOut, smooth, smoother } from "./motion";

export const FPS = 30;
export const TOTAL = 2991; // ceil(99.670 * 30)
export const FLASH_AT = 1171; // 6-frame white flash entering Caribbean pivot

export type LightName = "day" | "golden";

export type ShotDef = {
  id: number;
  start: number;
  end: number;
  light: LightName;
  label: string;
};

export const SHOTS: ShotDef[] = [
  { id: 1, start: 0, end: 153, light: "day", label: "Hook: Rivals Plot" },
  { id: 2, start: 153, end: 473, light: "day", label: "Setup: Timothy" },
  { id: 3, start: 473, end: 640, light: "golden", label: "Setup: Evil Plan" },
  { id: 4, start: 640, end: 1001, light: "day", label: "Esc 1: Bed Warmers" },
  { id: 5, start: 1001, end: 1171, light: "golden", label: "Esc 1b: Rivals Laugh" },
  { id: 6, start: 1171, end: 1744, light: "day", label: "Pivot 1: Molasses" },
  { id: 7, start: 1744, end: 2121, light: "golden", label: "Esc 2: Newcastle Coal" },
  { id: 8, start: 2121, end: 2402, light: "golden", label: "Pivot 2: Miners Strike" },
  { id: 9, start: 2402, end: 2555, light: "day", label: "Esc 3: Stray Cats" },
  { id: 10, start: 2555, end: 2991, light: "golden", label: "Payoff: Lord Timothy" },
];

export function shotAt(f: number): ShotDef {
  for (const s of SHOTS) {
    if (f < s.end) return s;
  }
  return SHOTS[SHOTS.length - 1];
}

export function layersAt(f: number): { id: number; alpha: number }[] {
  const s = shotAt(f);
  return [{ id: s.id, alpha: 1 }];
}

const KICKS: Kick[] = [
  { f: 340, amp: 0.14, dur: 7 },
  { f: 670, amp: 0.16, dur: 7 },
  { f: 1171, amp: 0.12, dur: 6 },
  { f: 2200, amp: 0.18, dur: 8 },
  { f: 2555, amp: 0.22, dur: 9 },
];

const CAM_KEYS: CamKey[] = [
  // Shot 1: Hook MCU on rivals whispering in harbour quay (z=3..9)
  { f: 0, pos: [0.3, 1.85, 8.6], look: [0.0, 1.45, 3.2], roll: 0 },
  { f: 152, pos: [-0.2, 1.75, 7.6], look: [0.0, 1.48, 3.2], roll: 1.2, ease: "smoother" },

  // Shot 2: Wide harbour reveal -> crane glide to Timothy on crate
  { f: 153, pos: [-5.8, 4.2, 12.2], look: [0.5, 1.6, 2.0], roll: 0, ease: "out" },
  { f: 310, pos: [-1.4, 2.4, 8.8], look: [0.2, 1.65, 2.8], via: [-3.8, 3.2, 10.5], ease: "smoother" },
  { f: 472, pos: [0.4, 1.85, 7.2], look: [0.2, 1.68, 2.8], roll: -1.5, ease: "smoother" },

  // Shot 3: Rivals plotting behind crates (3 deg Dutch roll)
  { f: 473, pos: [-1.6, 1.75, 7.5], look: [-0.9, 1.45, 3.2], roll: 2.8, ease: "out" },
  { f: 639, pos: [-1.1, 1.68, 6.6], look: [-0.9, 1.45, 3.2], roll: 3.4, ease: "smoother" },

  // Shot 4: Whip-pan to brass bed-warmers -> Caribbean sunny beach (x=24..34)
  { f: 640, pos: [18.5, 2.2, 8.8], look: [21.5, 1.35, 3.0], roll: -2.0, ease: "out" },
  { f: 790, pos: [26.0, 2.5, 9.6], look: [27.5, 1.45, 2.5], via: [22.0, 2.9, 9.5], roll: 0, ease: "smoother" },
  { f: 1000, pos: [28.4, 1.9, 7.8], look: [28.2, 1.42, 2.8], roll: 0.8, ease: "smoother" },

  // Shot 5: Whip-pan back to rivals belly-laughing at harbour
  { f: 1001, pos: [-1.4, 1.8, 7.8], look: [-0.8, 1.48, 3.2], roll: -2.5, ease: "out" },
  { f: 1170, pos: [-0.6, 1.95, 8.4], look: [-0.7, 1.48, 3.2], roll: 2.0, ease: "smoother" },

  // Shot 6: 6-frame flash -> Caribbean sugar mill dock (molasses cauldrons + gold!)
  { f: 1171, pos: [28.5, 2.8, 10.6], look: [30.0, 1.5, 2.8], roll: 0, ease: "out" },
  { f: 1450, pos: [30.8, 2.05, 7.4], look: [31.2, 1.35, 2.6], via: [29.6, 2.5, 8.8], ease: "smoother" },
  { f: 1743, pos: [32.6, 2.15, 8.6], look: [32.0, 1.55, 2.8], roll: -1.5, ease: "smoother" },

  // Shot 7: Whip-pan to Newcastle coal dock (x=-34..-24)
  { f: 1744, pos: [-26.5, 2.3, 9.2], look: [-28.0, 1.55, 2.8], roll: 3.5, ease: "out" },
  { f: 2120, pos: [-28.4, 1.9, 7.5], look: [-28.5, 1.5, 2.8], roll: 4.0, ease: "smoother" },

  // Shot 8: Newcastle miners on strike! Crane reveal to rising $$$ board
  { f: 2121, pos: [-30.2, 1.9, 8.6], look: [-29.2, 1.55, 2.6], roll: -1.5, ease: "out" },
  { f: 2401, pos: [-27.8, 2.6, 9.4], look: [-28.4, 2.1, 2.5], via: [-29.0, 2.3, 9.2], roll: 0, ease: "smoother" },

  // Shot 9: Whip-pan to tropical dock with cats chasing rats (x=25..31)
  { f: 2402, pos: [23.8, 1.6, 7.8], look: [25.2, 1.15, 2.8], roll: 1.5, ease: "out" },
  { f: 2554, pos: [26.8, 1.75, 7.6], look: [26.2, 1.25, 2.8], roll: -1.0, ease: "smoother" },

  // Shot 10: Twist sting on stunned rivals -> crane up to Lord Timothy's Mansion (z=-18)
  { f: 2555, pos: [-1.2, 1.7, 7.2], look: [-0.8, 1.45, 3.2], roll: -3.5, ease: "out" },
  { f: 2651, pos: [-0.8, 1.75, 6.8], look: [-0.8, 1.45, 3.2], roll: -2.0, ease: "smoother" },
  { f: 2820, pos: [0.0, 3.4, -4.5], look: [0.0, 2.6, -21.0], via: [-0.4, 3.2, 1.5], roll: 0, ease: "smoother" },
  { f: 2990, pos: [0.2, 4.2, -7.8], look: [0.0, 3.1, -21.0], roll: 0, ease: "smoother" },
];

export function camAt(_id: number, f: number): { pos: V3; look: V3; roll: number } {
  return camFromKeys(CAM_KEYS, f, { kicks: KICKS });
}

export function dofAt(f: number): { cInf: number; focus?: (fr: number) => V3 } {
  if (f < 153) return { cInf: 10, focus: () => [-0.8, 1.5, 3.2] };
  if (f >= 473 && f < 640) return { cInf: 11, focus: () => [-0.9, 1.5, 3.2] };
  if (f >= 1001 && f < 1171) return { cInf: 9, focus: () => [-0.8, 1.5, 3.2] };
  if (f >= 2555 && f < 2655) return { cInf: 12, focus: () => [-0.8, 1.5, 3.2] };
  return { cInf: 4 }; // wides stay crisp
}

export type WorldState = {
  shipProgress: number;     // 0..1 ship sailing out of harbour
  molassesBubble: number;   // 0..1 cauldron stir/bubble phase
  coinPile: number;         // 0..1 gold coin stack growth
  strikeBoard: number;      // 0..1 Newcastle $$$ board rise
  catChase: number;         // 0..1 cat-and-rat chase progress
  mansionRise: number;      // 0..1 mansion banner & celebration
};

export function worldAt(f: number): WorldState {
  return {
    shipProgress: smooth((f - 640) / 520),
    molassesBubble: clamp((f - 1171) / 573),
    coinPile: easeOut((f - 1300) / 380),
    strikeBoard: easeOut((f - 2160) / 140),
    catChase: clamp((f - 2402) / 153),
    mansionRise: easeOut((f - 2680) / 220),
  };
}
