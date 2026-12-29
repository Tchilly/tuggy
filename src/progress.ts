// Spelarprofiler, levels, träning och sparning.
export type StatId = 'str' | 'grip' | 'end';
export const STAT_INFO: Record<StatId, { name: string; desc: string }> = {
  str: { name: 'Styrka', desc: 'Varje ryck drar hårdare' },
  grip: { name: 'Grepp', desc: 'Motståndarens ryck biter mindre' },
  end: { name: 'Uthållighet', desc: 'Du orkar spamma längre' },
};

import type { Outfit } from './human';

export interface Profile {
  outfit?: Partial<Outfit>;
  /** bästa resultat per övning, 0..1 */
  best?: Record<string, number>;
  level: number;
  xp: number;
  stats: Record<StatId, number>;
  statXp: Record<StatId, number>;
  wins: number;
}
export interface Save {
  v: 1;
  players: [Profile, Profile];
  /** djur-id -> bästa tid i sekunder */
  trophies: Record<string, number>;
  /** ljudet avstängt av spelaren (ersätter gamla fältet muted, som var lätt att slå av av misstag) */
  quiet?: boolean;
}

export const MAX_LEVEL = 99;
export const STAT_NEED = 100;

export const newProfile = (): Profile => ({
  level: 1, xp: 0, stats: { str: 1, grip: 1, end: 1 }, statXp: { str: 0, grip: 0, end: 0 }, wins: 0,
});
export const newSave = (): Save => ({ v: 1, players: [newProfile(), newProfile()], trophies: {} });

export const xpNeed = (level: number) => 80 + 22 * (level - 1);

/** Dragkraft – samma skala som djurens styrka. */
export const powerOf = (p: Profile) => 10 * Math.pow(1.07, p.stats.str - 1) * Math.pow(1.06, p.level - 1);
/** 0..1, hur muskulös kroppen ser ut. */
export const muscleOf = (p: Profile) => {
  // växer snabbt i början och sedan långsammare, så att kroppen förändras genom alla tre teman
  const x = (p.level - 1) / 26 * 0.6 + (p.stats.str + p.stats.grip * 0.4 - 1.4) / 34 * 0.55;
  return x < 0.45 ? x : 0.45 + 0.55 * (1 - Math.exp(-(x - 0.45) / 0.9));
};
export const fmt = (n: number) => Math.round(n).toLocaleString('sv-SE');

const TITLES: [number, string][] = [
  [1, 'Spinkis'], [3, 'Nybörjare'], [5, 'Repdragare'], [8, 'Djungelkämpe'], [11, 'Muskelknutte'],
  [14, 'Björntämjare'], [18, 'Djungelns skräck'], [22, 'Titan'], [27, 'Urkraft'], [34, 'Legend'], [42, 'Dinotämjare'], [50, 'Jättedräpare'], [58, 'Monstermästare'], [68, 'Halvgud'], [80, 'Odödlig'],
];
export const titleOf = (level: number) => TITLES.filter(([l]) => l <= level).at(-1)![1];

/** Lägger på XP och returnerar antal nya levels. */
export function addXp(p: Profile, amount: number): number {
  let ups = 0;
  p.xp += Math.round(amount);
  while (p.level < MAX_LEVEL && p.xp >= xpNeed(p.level)) {
    p.xp -= xpNeed(p.level);
    p.level++;
    ups++;
  }
  if (p.level >= MAX_LEVEL) p.xp = 0;
  return ups;
}

/** score 0..1 från ett träningspass. */
export function applyTraining(p: Profile, stat: StatId, score: number) {
  const s = Math.max(0, Math.min(1, score));
  p.statXp[stat] += Math.round(50 + 190 * s);
  let statUps = 0;
  while (p.statXp[stat] >= STAT_NEED && p.stats[stat] < 99) {
    p.statXp[stat] -= STAT_NEED;
    p.stats[stat]++;
    statUps++;
  }
  const xp = Math.round((25 + 45 * s) * (1 + p.level * 0.08));
  return { statUps, xp, levelUps: addXp(p, xp) };
}

export function matchXp(animalIndex: number, won: boolean, firstWin: boolean) {
  const base = 90 * (1 + 0.28 * animalIndex);
  return Math.round(base * (won ? (firstWin ? 1 : 0.5) : 0.3));
}

const KEY = 'tuggy-save-v1';
export function loadSave(): Save {
  const fresh = newSave();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (raw?.v !== 1) return fresh;
    const merge = (p?: Partial<Profile>): Profile => {
      const n = newProfile();
      return { ...n, ...p, stats: { ...n.stats, ...p?.stats }, statXp: { ...n.statXp, ...p?.statXp } };
    };
    return { v: 1, players: [merge(raw.players?.[0]), merge(raw.players?.[1])], trophies: raw.trophies ?? {}, quiet: !!raw.quiet };
  } catch {
    return fresh;
  }
}
export function storeSave(s: Save) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* privat läge */ }
}
