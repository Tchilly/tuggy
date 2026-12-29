// 8-bitslåtar till dansspelet. Två är skrivna för Tuggy, två är klassiker utan upphovsrätt
// (Grieg 1875 och Offenbach 1858) i eget chip-arrangemang.
export interface Note { t: number; midi: number; len: number }
export interface Song { id: string; name: string; by: string; level: 'Lätt' | 'Medel' | 'Svår'; melody: string; /** en ackordgrundton per fyra slag, m = moll */ chords: string; tempo: [number, number]; gap: number }
export type Lane = 0 | 1 | 2 | 3;
export interface Beat { t: number; lane: Lane; hit: 0 | 1 | 2 | -1 }

const rep = (s: string, up: number) => s.replace(/([A-G]#?)(\d)/g, (_, n, o) => n + (+o + up));
const DISCO_A = 'A4:1 C5:.5 D5:.5 E5:1 D5:1 C5:1 A4:1 G4:1 A4:1 A4:1 C5:.5 D5:.5 E5:1 G5:1 E5:2 D5:2', DISCO_B = 'G5:1 E5:1 D5:1 C5:1 D5:.5 E5:.5 D5:1 C5:1 A4:1 G4:1 A4:1 C5:1 D5:1 E5:3 A4:1';
const FOX_A = 'E5:.5 G5:.5 B5:1 A5:.5 G5:.5 F#5:1 G5:.5 F#5:.5 E5:1 D5:1 B4:1 C5:.5 E5:.5 G5:1 F#5:.5 E5:.5 D5:1 E5:1 B4:1 E5:2', FOX_B = 'B5:1 G5:.5 A5:.5 B5:1 D6:1 C6:.5 B5:.5 A5:1 F#5:1 D5:1 G5:1 E5:.5 F#5:.5 G5:1 B5:1 A5:.5 G5:.5 F#5:1 B4:2';
const KING_1 = 'B3:.5 C#4:.5 D4:.5 E4:.5 F#4:.5 D4:.5 F#4:1 F4:.5 C#4:.5 F4:1 E4:.5 C4:.5 E4:1 B3:.5 C#4:.5 D4:.5 E4:.5 F#4:.5 D4:.5 F#4:.5 B4:.5 A4:.5 F#4:.5 D4:.5 F#4:.5 A4:2', KING_2 = 'F#4:.5 G#4:.5 A#4:.5 B4:.5 C#5:.5 A#4:.5 C#5:1 D5:.5 A#4:.5 D5:1 C#5:.5 A#4:.5 C#5:1 F#4:.5 G#4:.5 A#4:.5 B4:.5 C#5:.5 A#4:.5 C#5:1 D5:.5 A#4:.5 D5:1 C#5:2';
const CAN = 'D5:2 E5:.5 G5:.5 F#5:.5 E5:.5 A5:1 A5:1 A5:.5 B5:.5 F#5:.5 G5:.5 E5:1 E5:1 E5:.5 G5:.5 F#5:.5 E5:.5 D5:.5 D6:.5 C#6:.5 B5:.5 A5:.5 G5:.5 F#5:.5 E5:.5', CAN_END = CAN.replace(/D5:\.5 D6.*$/, 'D5:1 A5:1 D5:2'), CAN_B = 'A5:1 F#5:.5 A5:.5 D6:1 A5:1 B5:1 G5:.5 B5:.5 E6:1 B5:1 A5:.5 B5:.5 A5:.5 G5:.5 F#5:1 D5:1 E5:.5 F#5:.5 G5:.5 F#5:.5 E5:1 A5:1';
export const SONGS: Song[] = [
  { id: 'disko', name: 'Djungeldisko', by: 'Tuggy', level: 'Lätt', tempo: [112, 112], gap: .5, melody: [DISCO_A, DISCO_A, DISCO_B, DISCO_A].join(' '), chords: 'Am F G Am Am F G Am C G F E Am F G Am' },
  { id: 'kungen', name: 'I bergakungens sal', by: 'Edvard Grieg', level: 'Medel', tempo: [104, 176], gap: .33, melody: [KING_1, KING_1, KING_2, rep(KING_1, 1), rep(KING_1, 1)].join(' '), chords: 'Bm Bm Bm D Bm Bm Bm D F# F# F# F# Bm Bm Bm D Bm Bm Bm Bm' },
  { id: 'cancan', name: 'Can-can', by: 'Jacques Offenbach', level: 'Svår', tempo: [138, 150], gap: .25, melody: [CAN, CAN_END, CAN_B, CAN, CAN_END].join(' '), chords: 'D A A D D A A D D Em D A D A A D D A A D' },
  { id: 'raven', name: 'Rymdräven', by: 'Tuggy', level: 'Svår', tempo: [148, 148], gap: .19, melody: [FOX_A, FOX_A, FOX_B, FOX_A, FOX_B].join(' '), chords: 'Em D C Em Em D C Em G D C B Em D C Em G D Em Em' },
];
const SEMI: Record<string, number> = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
export const midi = (n: string) => { const m = /^([A-G]#?)(\d)$/.exec(n)!; return SEMI[m[1]] + 12 * (+m[2] + 1); };
export const chord = (c: string): { root: number; tones: number[] } => { const minor = c.endsWith('m'), r = SEMI[minor ? c.slice(0, -1) : c]; return { root: r + 36, tones: [0, minor ? 3 : 4, 7].map(x => r + x + 60) }; };
const raw = (s: Song) => { let b = 0; return s.melody.split(' ').map(x => { const [n, l] = x.split(':'), o = { beat: b, midi: midi(n), beats: +l }; b += +l; return o; }); };
export const beatsOf = (s: Song) => raw(s).reduce((a, n) => a + n.beats, 0);
/** Slag till sekunder, med låtens tempoökning inräknad. */
export function clock(s: Song): (beat: number) => number {
  const N = beatsOf(s), [a, b] = s.tempo; if (a === b) return x => x * 60 / a;
  const k = (b - a) / N; return x => 60 / k * Math.log((a + k * x) / a);
}
export const notesOf = (s: Song): Note[] => { const at = clock(s); return raw(s).map(n => ({ t: at(n.beat), midi: n.midi, len: at(n.beat + n.beats) - at(n.beat) })); };
export const lengthOf = (s: Song) => clock(s)(beatsOf(s));
/** Sekunder av inräkning innan låten börjar. */
export const LEAD = 2.2;
/** Notbanan: melodin blir pilar, låga toner åt vänster och höga åt höger. */
export function chart(s: Song): Beat[] {
  const at = clock(s), out: Beat[] = [], ns = raw(s); let last = -9, prev: Lane = 1, same = 0;
  ns.forEach((n, i) => {
    const t = at(n.beat); if (t - last < s.gap - .012 || (s.level === 'Lätt' && n.beat % 1)) return;
    const near = ns.slice(Math.max(0, i - 5), i + 6).map(x => x.midi), lo = Math.min(...near), hi = Math.max(...near); let lane = Math.min(3, Math.floor((n.midi - lo) / Math.max(1, hi - lo) * 3.99)) as Lane;
    same = lane === prev ? same + 1 : 0; if (same > 1) { lane = ((lane + (n.midi % 2 ? 1 : 3)) % 4) as Lane; same = 0; } prev = lane; last = t; out.push({ t: t + LEAD, lane, hit: 0 });
    // långa toner i svåra låtar blir dubbeltryck
    if (s.level === 'Svår' && n.beats >= 2) out.push({ t: t + LEAD, lane: ((lane + 2) % 4) as Lane, hit: 0 });
  });
  return out;
}
