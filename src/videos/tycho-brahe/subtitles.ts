export interface SubtitleCue {
  startFrame: number;
  endFrame: number;
  ms: string;
}

const PHRASES: Array<{ start: number; end: number; ms: string }> = [
  { start: 0, end: 173, ms: "Seorang ahli astronomi terhebat hilang separuh hidungnya dalam pertarungan pedang kerana matematik." },
  { start: 173, end: 363, ms: "Pada tahun 1566, Tycho Brahe bertengkar dengan sepupunya di sebuah parti di Jerman." },
  { start: 363, end: 516, ms: "Tiada yang mengalah, lalu mereka keluar dalam gelap gelita dengan pedang terhunus." },
  { start: 516, end: 636, ms: "Beberapa minit kemudian, Tycho pulang tanpa batang hidungnya." },
  { start: 636, end: 712, ms: "Kebanyakan orang pasti bersembunyi di rumah selamanya." },
  { start: 712, end: 872, ms: "Tycho pula menempa hidung loyang dan melekatkannya dengan gam setiap pagi." },
  { start: 872, end: 1056, ms: "Ramai mentertawakan bangsawan berhidung logam itu bila mendakwa mampu memeta langit tanpa teleskop." },
  { start: 1056, end: 1189, ms: "Namun raja Denmark menyukai keberaniannya dan menghadiahkannya sebuah pulau." },
  { start: 1189, end: 1504, ms: "Tycho membina istana balai cerap penuh alat loyang gergasi serta jamuan liar bersama rusa besarnya yang minum bir." },
  { start: 1504, end: 1581, ms: "Semua orang menyangka dia hanyalah bahan jenaka." },
  { start: 1581, end: 1882, ms: "Ketika sarjana lain hanya meneka langit, Tycho mengukur setiap planet setiap malam bagaikan GPS manusia sebelum elektrik wujud." },
  { start: 1882, end: 2000, ms: "Datanya begitu tepat sehingga mengubah dunia sains selamanya." },
  { start: 2000, end: 2047, ms: "Namun inilah kejutan terbesarnya." },
  { start: 2047, end: 2172, ms: "Tycho menghabiskan seluruh hidupnya cuba membuktikan Matahari mengelilingi Bumi." },
  { start: 2172, end: 2422, ms: "Selepas dia meninggal, pembantunya guna data Tycho untuk buktikan sebaliknya, dan hidung loyangnya tidak pernah menghidu kebenaran." },
];

// Group cleanly into 2-3 word chunks with ZERO orphan 1-word cues, proportional to character length
function chunkSentence(sentence: string): string[] {
  const words = sentence.trim().split(/\s+/);
  const chunks: string[] = [];
  let i = 0;
  while (i < words.length) {
    const rem = words.length - i;
    if (rem <= 3) {
      chunks.push(words.slice(i).join(" "));
      break;
    }
    if (rem === 4) {
      chunks.push(words.slice(i, i + 2).join(" "));
      chunks.push(words.slice(i + 2).join(" "));
      break;
    }
    chunks.push(words.slice(i, i + 2).join(" "));
    i += 2;
  }
  return chunks;
}

export const SUBTITLES_MS: SubtitleCue[] = PHRASES.flatMap((p) => {
  const chunks = chunkSentence(p.ms);
  const weights = chunks.map((c) => Math.max(4, c.replace(/\W+/g, "").length));
  const totalW = weights.reduce((a, b) => a + b, 0);
  const totalF = Math.max(1, p.end - p.start);
  let acc = 0;
  return chunks.map((text, idx) => {
    const f0 = p.start + Math.round((acc / totalW) * totalF);
    acc += weights[idx];
    const f1 = idx === chunks.length - 1 ? p.end : p.start + Math.round((acc / totalW) * totalF);
    return { startFrame: f0, endFrame: f1, ms: text };
  });
});
