import { describe, expect, it } from 'vitest';
import { Beast, CpuDriver, Puller, TugSim, statsOf } from '../src/match';
import { addXp, applyTraining, matchXp, newProfile, powerOf, xpNeed, type Profile, type StatId } from '../src/progress';
import { ROSTER } from '../src/roster';
import { HangDrill, LiftDrill, RunDrill } from '../src/training';

const rng = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);

/** Spelar en match med given trycktakt. Håller emot vid ryck om smart. */
function play(p: Profile, idx: number, rate: number, smart: boolean, seed: number) {
  const me = new Puller(statsOf(p)); const beast = new Beast(ROSTER[idx].ai, rng(seed));
  const sim = new TugSim([me], beast); let next = 0, d: -1 | 1 = 1; const dt = 1 / 60;
  while (!sim.winner) {
    me.bracing = smart && beast.state === 'surge';
    if (smart && me.adrenaline >= 1 && beast.state === 'tired') me.heave();
    next -= dt; if (next <= 0) { next += 1 / rate; me.press(d); d = -d as -1 | 1; }
    sim.update(dt);
  }
  return { won: sim.winner === 'left', time: sim.time };
}

describe('progression', () => {
  it('levlar upp och behåller överskottet', () => {
    const p = newProfile();
    expect(addXp(p, xpNeed(1) + 5)).toBe(1);
    expect([p.level, p.xp]).toEqual([2, 5]);
  });
  it('träning höjer rätt egenskap och dragkraften', () => {
    const p = newProfile(); const before = powerOf(p);
    applyTraining(p, 'str', 1);
    expect(p.stats.str).toBe(3); expect(p.stats.grip).toBe(1);
    expect(powerOf(p)).toBeGreaterThan(before);
  });
});

describe('match', () => {
  it('den som inte trycker förlorar', () => {
    const sim = new TugSim([new Puller(statsOf(newProfile()))], new Beast(ROSTER[0].ai));
    while (!sim.winner) sim.update(1 / 60);
    expect(sim.winner).toBe('right');
  });
  it('samma tangent om och om igen ger ingen kraft', () => {
    const p = new Puller(statsOf(newProfile())); p.press(1); const m = p.momentum;
    expect(p.press(1)).toBe(false); expect(p.momentum).toBeLessThan(m);
  });
  it('nybörjare slår musen men inte elefanten', () => {
    expect(play(newProfile(), 0, 7, false, 1).won).toBe(true);
    expect(play(newProfile(), 23, 12, true, 1).won).toBe(false);
  });
  it('duell mellan två lika datorer avgörs', () => {
    const a = new Puller(statsOf(newProfile())), b = new Puller(statsOf(newProfile()));
    const ca = new CpuDriver(a, 9, .5, rng(3)), cb = new CpuDriver(b, 6, .5, rng(4)); const s = new TugSim([a], [b]);
    while (!s.winner) { ca.update(1 / 60, b); cb.update(1 / 60, a); s.update(1 / 60); }
    expect(s.winner).toBe('left');
  });
});

describe('träningspass', () => {
  it('ger poäng för bra spel och nästan inget för passivitet', () => {
    const lift = new LiftDrill(); let d: -1 | 1 = 1;
    for (let i = 0; !lift.done; i++) { if (i % 8 === 0) { lift.press(d); d = -d as -1 | 1; } lift.update(1 / 60); }
    expect(lift.score).toBeGreaterThan(.5);
    const hang = new HangDrill(rng(2)); while (!hang.done) hang.update(1 / 60);
    expect(hang.fell).toBe(true);
    const hang2 = new HangDrill(rng(2));
    for (let i = 0; !hang2.done; i++) { if (i % 9 === 0) { const a = hang2.x + hang2.v * .5; if (Math.abs(a) > .1) hang2.press(a > 0 ? -1 : 1); } hang2.update(1 / 60); }
    expect(hang2.score).toBe(1);
    const run = new RunDrill(rng(5));
    while (!run.done) { const b = run.beats.find(b => !b.hit); if (b && run.time >= b.t) run.press(b.d); run.update(1 / 60); }
    expect(run.score).toBe(1);
  });
});

describe('balans', () => {
  for (const [label, rate, smart, train, max] of [['barn, 6 tryck/s', 6, false, .5, 330], ['van, 9 tryck/s', 9, true, .8, 230]] as const) {
    it(`${label} kan klara alla tre teman på rimlig tid`, () => {
      const p = newProfile(); let acts = 0; const log: string[] = []; const plan: StatId[] = ['str', 'str', 'end', 'str', 'grip'];
      let k = 0;
      ROSTER.forEach((a, i) => {
        if (i % 24 === 0) log.push(`-- tema ${a.season + 1}, efter ${acts} aktiviteter`);
        let tries = 0, trains = 0;
        for (;;) {
          const r = play(p, i, rate, smart, 10 + i * 7 + tries); acts++; tries++;
          addXp(p, matchXp(i, r.won, true));
          if (r.won) { log.push(`${a.name.padEnd(11)} försök ${tries} pass ${trains} tid ${r.time.toFixed(0)}s lvl ${p.level} str ${p.stats.str} kraft ${powerOf(p).toFixed(0)}/${a.ai.strength.toFixed(0)}`); break; }
          applyTraining(p, plan[k++ % 5], train); trains++; acts++;
          if (tries > 60) throw new Error('fastnade vid ' + a.name + '\n' + log.join('\n'));
        }
      });
      console.log(label, acts, 'aktiviteter\n' + log.join('\n'));
      expect(acts).toBeLessThan(max);
    });
  }
});
