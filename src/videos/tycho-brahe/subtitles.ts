export interface SubtitleCue {
  startFrame: number;
  endFrame: number;
  ms: string;
}

const PHRASES: Array<{ start: number; end: number; ms: string }> = [
  { start: 0, end: 173, ms: "Ahli astronomi terhebat hilang separuh hidungnya dalam pertarungan pedang kerana matematik." },
  { start: 173, end: 363, ms: "Tahun 1566, Tycho Brahe bertengkar dengan sepupunya di Jerman." },
  { start: 363, end: 516, ms: "Mereka keluar dalam gelap gelita dengan pedang terhunus." },
  { start: 516, end: 636, ms: "Beberapa minit kemudian, Tycho kehilangan batang hidungnya." },
  { start: 636, end: 712, ms: "Kebanyakan orang pasti bersembunyi selamanya." },
  { start: 712, end: 872, ms: "Tycho menempa hidung loyang dan melekatkannya setiap pagi." },
  { start: 872, end: 1056, ms: "Ramai mentertawakan dia apabila mendakwa mampu memeta langit tanpa teleskop." },
  { start: 1056, end: 1189, ms: "Namun raja Denmark menghadiahkannya sebuah pulau." },
  { start: 1189, end: 1504, ms: "Tycho membina istana balai cerap dengan rusa kutub yang minum bir." },
  { start: 1504, end: 1581, ms: "Semua menyangka dia hanya bahan jenaka." },
  { start: 1581, end: 1882, ms: "Namun Tycho mengukur setiap planet bagaikan GPS manusia." },
  { start: 1882, end: 2000, ms: "Datanya begitu tepat hingga mengubah sains selamanya." },
  { start: 2000, end: 2047, ms: "Inilah kejutan terbesarnya." },
  { start: 2047, end: 2172, ms: "Tycho cuba membuktikan Matahari mengelilingi Bumi." },
  { start: 2172, end: 2422, ms: "Akhirnya pembantunya guna data Tycho untuk buktikan sebaliknya." },
];

// Split into punchy 2-word chunks just like the reference Shorts style
export const SUBTITLES_MS: SubtitleCue[] = PHRASES.flatMap((p) => {
  const words = p.ms.split(/\s+/);
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += 2) {
    chunks.push(words.slice(i, i + 2).join(" "));
  }
  const total = Math.max(1, p.end - p.start);
  return chunks.map((text, idx) => ({
    startFrame: p.start + Math.floor((idx * total) / chunks.length),
    endFrame: p.start + Math.floor(((idx + 1) * total) / chunks.length),
    ms: text,
  }));
});

export function getSubtitleAt(frame: number): string {
  for (const cue of SUBTITLES_MS) {
    if (frame >= cue.startFrame && frame < cue.endFrame) {
      return cue.ms;
    }
  }
  return "";
}
