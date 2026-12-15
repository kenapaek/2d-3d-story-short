export interface SubtitleCue {
  startFrame: number;
  endFrame: number;
  ms: string;
}

const PHRASES: Array<{ start: number; end: number; ms: string }> = [
  { start: 0, end: 170, ms: "Di Malaysia, parkir berlapis ada satu hukum wajib: turunkan brek tangan." },
  { start: 170, end: 296, ms: "Tulis nombor telefon atas resit, dan doa tiada siapa nak keluar." },
  { start: 296, end: 423, ms: "Amir bersumpah nak beli nasi ayam lima minit sahaja." },
  { start: 423, end: 570, ms: "Pukul dua belas setengah hari Selasa, jalan kopitiam memang sesak habis." },
  { start: 570, end: 729, ms: "Amir pusing tiga kali, berpeluh satu badan, lalu nampak satu ruang kecil." },
  { start: 729, end: 880, ms: "Dia berhenti sebelah sedan hitam berkilat, turunkan brek, dan terus lari masuk." },
  { start: 880, end: 1004, ms: "Bungkus cepat-cepat je, bisiknya sambil beratur belakang enam makcik." },
  { start: 1004, end: 1139, ms: "Lima minit jadi dua belas bila pakcik gerai mula potong ayam perlahan-lahan." },
  { start: 1139, end: 1282, ms: "Tiba-tiba, telefon Amir bergetar, berdering, lalu bunyi hon kereta meletup di luar." },
  { start: 1282, end: 1370, ms: "Ada orang cuba undur keluar dari petak parkir itu sekarang juga." },
  { start: 1370, end: 1513, ms: "Amir sambar beg plastik, lompat longkang, dan pecut di kaki lima." },
  { start: 1513, end: 1654, ms: "Selipar jepunnya menampar simen sambil hon terus menjerit tanpa henti." },
  { start: 1654, end: 1790, ms: "Dia sampai ke sedan hitam, melambai tangan sambil jerit, \"Maaf, bos!\"" },
  { start: 1790, end: 1923, ms: "Tingkap gelap pemandu turun perlahan, seinci demi seinci." },
  { start: 1923, end: 2059, ms: "Senyuman Amir terus beku, beg nasi ayam hampir terlepas ke jalan." },
  { start: 2059, end: 2241, ms: "Yang duduk di tempat pemandu, merenung tajam ke arahnya, ialah pengurusnya sendiri, Encik Razak." },
  { start: 2241, end: 2399, ms: "Encik Razak mengeluh, tunjuk resit di cermin kereta Amir, lalu geleng kepala." },
  { start: 2399, end: 2510, ms: "\"Saya datang sini nak belanja satu pasukan makan tengah hari,\" katanya selamba." },
  { start: 2510, end: 2600, ms: "\"Teka siapa belanja teh ais semua orang hari ini?\"" },
  { start: 2600, end: 2679, ms: "Amir angguk diam lalu serah nasi ayamnya." },
];

// Split into punchy 2-3 word chunks synced to voiceover timing
export const SUBTITLES_MS: SubtitleCue[] = PHRASES.flatMap((p) => {
  const words = p.ms.split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += 2) {
    // Merge trailing 1-word orphan into previous chunk if needed
    if (i + 3 === words.length) {
      chunks.push(words.slice(i, i + 3).join(" "));
      break;
    }
    chunks.push(words.slice(i, i + 2).join(" "));
  }
  const total = Math.max(1, p.end - p.start);
  return chunks.map((text, idx) => ({
    startFrame: p.start + Math.floor((idx * total) / chunks.length),
    endFrame: p.start + Math.floor(((idx + 1) * total) / chunks.length),
    ms: text,
  }));
});
