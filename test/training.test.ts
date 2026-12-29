import { describe, expect, it } from 'vitest';
import { CatchDrill, ClimbDrill, DrumDrill, HoldDrill, JumpDrill, StrikeDrill, RunDrill, type Dir, type Drill } from '../src/training';
import { LEAD, SONGS, chart, chord, lengthOf, notesOf, type Lane } from '../src/songs';

const rng = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32), DT = 1 / 60;
/** Kör ett pass; spelaren får agera var n:te bildruta. */
const run = <T extends Drill>(d: T, act: (d: T, frame: number) => void) => { let f = 0; for (; !d.done && f < 60 * 90; f++) { act(d, f); d.update(DT); } expect(d.done).toBe(true); expect(d.score).toBeGreaterThanOrEqual(0); expect(d.score).toBeLessThanOrEqual(1); return d; };
const idle = () => {};

const cases: [string, (r: () => number) => Drill, (d: never, f: number) => void][] = [
  ['klockan', () => new StrikeDrill(), (d: StrikeDrill) => { if (d.state === 'sikta' && Math.abs(d.x) < .08) d.press(1); }],
  ['håll vikten', r => new HoldDrill(r), (d: HoldDrill, f) => { if (f % 6 === 0 && d.level < d.goal) d.press(-(d.last || 1) as Dir); }],
  ['klättra', r => new ClimbDrill(r), (d: ClimbDrill, f) => { if (f % 16 === 0) d.press(d.queue[0]); }],
  ['frukt', r => new CatchDrill(r), (d: CatchDrill, f) => { if (f % 9) return; const n = d.items.find(i => !i.state)!; if (!n) return; if (n.bad) { if (n.lane === d.lane) d.press(d.lane === 1 ? -1 : 1); } else if (n.lane !== d.lane) d.press(n.lane > d.lane ? 1 : -1); }],
  ['hinder', r => new JumpDrill(r), (d: JumpDrill) => { const n = d.hurdles.find(h => !h.state); if (n && n.t - d.time < .3 && !d.air && !d.duck) d.press(n.high ? -1 : 1); }],
  ['trummor', r => new DrumDrill(r), (d: DrumDrill, f) => { if (d.state === 'spela' && f % 15 === 0) d.press(d.seq[d.at]); }],
];
describe('nya minispel', () => {
  for (const [name, make, play] of cases) {
    it(`${name}: bra spel ger högt, stillastående ger lågt`, () => {
      for (let s = 1; s < 12; s++) expect(run(make(rng(s)), play as never).score).toBeGreaterThan(.85);
      expect(run(make(rng(3)), idle).score).toBeLessThan(.35);
    });
    it(`${name}: tar lagom lång tid`, () => { const d = run(make(rng(5)), play as never); expect(d.time).toBeGreaterThan(9); expect(d.time).toBeLessThan(45); });
  }
  it('att bara spamma lönar sig inte', () => {
    const spam = (d: Drill, f: number) => { if (f % 7 === 0) d.press(f % 14 ? 1 : -1); };
    for (const [, make] of cases) expect(run(make(rng(4)), spam).score).toBeLessThan(.75);
  });
});

describe('dansspelet', () => {
  it.each(SONGS)('$name går att spela', song => {
    const c = chart(song), len = lengthOf(song); expect(len).toBeGreaterThan(24); expect(len).toBeLessThan(40);
    expect(c.length).toBeGreaterThan(40); expect(new Set(c.map(b => b.lane)).size).toBe(4); expect(song.chords.split(' ').length).toBe(Math.round(song.melody.split(' ').reduce((s, n) => s + +n.split(':')[1], 0) / 4)); song.chords.split(' ').forEach(x => expect(Number.isFinite(chord(x).root)).toBe(true));
    const ts = [...new Set(c.map(b => b.t))]; for (let i = 1; i < ts.length; i++) expect(ts[i] - ts[i - 1]).toBeGreaterThan(song.gap - .02);
    // varje pil ligger exakt på en ton i melodin
    const tones = notesOf(song).map(n => n.t + LEAD); for (const b of c) expect(tones.some(t => Math.abs(t - b.t) < 1e-6)).toBe(true);
    const play = (act: (d: RunDrill, f: number) => void) => run(new RunDrill(song), act).score;
    expect(play(d => { for (const b of d.beats) if (!b.hit && d.time >= b.t) d.tap(b.lane); })).toBe(1); expect(play(idle)).toBe(0);
    expect(play((d, f) => { if (f % 4 === 0) d.tap((f / 4) % 4 as Lane); })).toBeLessThan(.45);
  });
  it('svårare låtar har fler pilar per sekund', () => { const r = SONGS.map(s => chart(s).length / lengthOf(s)); expect(r[0]).toBeLessThan(r[1]); expect(r[1]).toBeLessThan(r[3]); });
});
