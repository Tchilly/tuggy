// Nio träningspass. Ren logik; panelerna ritas i ui.ts och 3D-delen ligger i gymnasium.ts.
import { LEAD, SONGS, chart, lengthOf, type Beat, type Lane, type Song } from './songs';

export type Dir = -1 | 1;
export interface Drill {
  readonly duration: number;
  time: number;
  done: boolean;
  score: number;
  press(d: Dir): void;
  update(dt: number): void;
}
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Styrka: spamma vänster/höger för att lyfta stocken om och om igen. */
export class LiftDrill implements Drill {
  readonly duration = 12;
  time = 0; done = false;
  lift = 0; reps = 0; last: Dir | 0 = 0; pulse = 0; repFlash = 0;
  get need() { return 9 + this.reps * 2; }
  get score() { return clamp01((this.reps + this.lift * 0.8) / 6); }
  press(d: Dir) {
    if (this.done || d === this.last) return;
    this.last = d; this.pulse = 1;
    this.lift += 1 / this.need;
    if (this.lift >= 1) { this.lift = 0; this.reps++; this.repFlash = 1; }
  }
  update(dt: number) {
    if (this.done) return;
    this.time += dt;
    this.pulse *= Math.exp(-dt / 0.1);
    this.repFlash = Math.max(0, this.repFlash - dt * 2);
    this.lift = Math.max(0, this.lift - dt * 0.16);
    if (this.time >= this.duration) this.done = true;
  }
}

/** Grepp: häng i stången och parera svajet. */
export class HangDrill implements Drill {
  readonly duration = 15;
  time = 0; done = false; fell = false;
  x = 0; v = 0;
  private gust = 0; private gustT = 0.8;
  constructor(private rnd: () => number = Math.random) { this.v = rnd() < 0.5 ? 0.15 : -0.15; }
  get score() { return clamp01(this.time / this.duration); }
  press(d: Dir) { if (!this.done) this.v += d * 0.34; }
  update(dt: number) {
    if (this.done) return;
    this.time += dt;
    const hard = 1 + this.time / this.duration;
    this.gustT -= dt;
    if (this.gustT <= 0) { this.gust = (this.rnd() * 2 - 1) * 0.75 * hard; this.gustT = 0.5 + this.rnd() * 0.7; }
    this.v += (this.x * 1.7 * hard + this.gust) * dt;
    this.v *= Math.exp(-dt * 0.9);
    this.x += this.v * dt;
    if (Math.abs(this.x) >= 1) { this.fell = true; this.done = true; }
    if (this.time >= this.duration) this.done = true;
  }
}

/** Uthållighet: dansspelet. Fyra spår i takt med musiken: vänster, ner, upp, höger. */
export class RunDrill implements Drill {
  readonly duration: number; readonly beats: Beat[];
  time = 0; done = false; combo = 0; stray = 0; last: { q: 0 | 1 | 2; t: number; lane: Lane } = { q: 0, t: -9, lane: 0 };
  constructor(readonly song: Song = SONGS[0]) { this.beats = chart(song); this.duration = LEAD + lengthOf(song) + 0.4; }
  get score() {
    const pts = this.beats.reduce((s, b) => s + (b.hit === 2 ? 1 : b.hit === 1 ? 0.75 : 0), 0);
    return clamp01((pts - Math.max(0, this.stray - 3) * 0.4) / (this.beats.length * 0.92));
  }
  press(d: Dir) { this.tap(d < 0 ? 0 : 3); }
  tap(lane: Lane) {
    if (this.done) return;
    const b = this.beats.find(b => b.hit === 0 && b.lane === lane && Math.abs(b.t - this.time) < 0.17);
    if (!b) { if (this.time > LEAD - 0.6) { this.stray++; this.combo = 0; } this.last = { q: 0, t: this.time, lane }; return; }
    b.hit = Math.abs(b.t - this.time) < 0.08 ? 2 : 1; this.combo++; this.last = { q: b.hit, t: this.time, lane };
  }
  update(dt: number) {
    if (this.done) return;
    this.time += dt;
    for (const b of this.beats) if (b.hit === 0 && this.time - b.t > 0.17) { b.hit = -1; this.combo = 0; }
    if (this.time >= this.duration) this.done = true;
  }
}

/** Styrka: träffa mitten av mätaren och slå pucken till klockan. */
export class StrikeDrill implements Drill {
  readonly rounds = 8;
  time = 0; done = false; round = 0; phase = 0; hits: number[] = [];
  /** 'sikta' tills man trycker, sedan slår och väntar man */
  state: 'sikta' | 'slag' = 'sikta'; t = 0;
  get duration() { return this.rounds; }
  get x() { return Math.sin(this.phase); }
  get last() { return this.hits.at(-1) ?? 0; }
  get score() { return clamp01(this.hits.reduce((s, h) => s + h, 0) / this.rounds / 0.92); }
  press(_d: Dir) { if (!this.done && this.state === 'sikta' && this.t > 0.15) this.hit(clamp01(1.06 - Math.abs(this.x) ** 1.15 * 1.05)); }
  private hit(p: number) { this.hits.push(p); this.state = 'slag'; this.t = 0; }
  update(dt: number) {
    if (this.done) return;
    this.time += dt; this.t += dt;
    if (this.state === 'sikta') { this.phase += dt * (2.3 + this.round * 0.36); if (this.t > 6) this.hit(0); }
    else if (this.t > 1.35) { this.round++; this.state = 'sikta'; this.t = 0; this.phase = this.round * 1.7 + Math.PI / 2; if (this.round >= this.rounds) this.done = true; }
  }
}

/** Styrka: tryck lagom fort så att vikten håller sig i det rörliga fältet. */
export class HoldDrill implements Drill {
  readonly duration = 16;
  time = 0; done = false; level = 0.2; last: Dir | 0 = 0; inside = 0; pulse = 0;
  readonly warm = 2;
  constructor(private rnd: () => number = Math.random) { this.a = this.rnd() * 6; }
  private a: number;
  get half() { return 0.15 - 0.035 * (this.time / this.duration); }
  get goal() { const u = Math.min(1, this.time / this.warm); return 0.5 + u * (0.2 * Math.sin(this.time * 0.75 + this.a) + 0.07 * Math.sin(this.time * 1.7 + this.a * 2)); }
  get ok() { return Math.abs(this.level - this.goal) < this.half; }
  get score() { return clamp01(this.inside / (this.duration - this.warm) / 0.88); }
  press(d: Dir) { if (this.done || d === this.last) return; this.last = d; this.pulse = 1; this.level = Math.min(1, this.level + 0.085); }
  update(dt: number) {
    if (this.done) return;
    this.time += dt; this.pulse *= Math.exp(-dt / 0.1);
    this.level = Math.max(0, this.level - dt * (0.34 + 0.3 * this.level));
    if (this.time > this.warm && this.ok) this.inside += dt;
    if (this.time >= this.duration) this.done = true;
  }
}

/** Grepp: klättra i lianen genom att följa pilarna. Fel hand och du halkar. */
export class ClimbDrill implements Drill {
  readonly duration = 15; readonly top = 48;
  time = 0; done = false; steps = 0; combo = 0; slip = 0; queue: Dir[] = [];
  constructor(private rnd: () => number = Math.random) { for (let i = 0; i < 8; i++) this.grow(); }
  private grow() { const n = this.queue.length, same = n > 1 && this.queue[n - 1] === this.queue[n - 2]; this.queue.push(same ? -this.queue[n - 1] as Dir : this.rnd() < 0.5 ? -1 : 1); }
  get score() { return clamp01(this.steps / this.top); }
  press(d: Dir) {
    if (this.done || this.slip > 0) return;
    if (d === this.queue[0]) { this.queue.shift(); this.grow(); this.steps++; this.combo++; if (this.steps >= this.top) this.done = true; }
    else { this.steps = Math.max(0, this.steps - 2); this.combo = 0; this.slip = 0.45; }
  }
  update(dt: number) { if (this.done) return; this.time += dt; this.slip = Math.max(0, this.slip - dt); if (this.time >= this.duration) this.done = true; }
}

export interface Falling { lane: number; born: number; land: number; bad: boolean; kind: number; state: 0 | 1 | -1 }
/** Grepp: spring mellan tre rutor, fånga frukten och undvik igelkottarna. */
export class CatchDrill implements Drill {
  readonly duration: number;
  time = 0; done = false; lane = 0; caught = 0; ouch = 0; stun = 0; items: Falling[] = []; last: { good: boolean; t: number } = { good: true, t: -9 };
  constructor(rnd: () => number = Math.random) {
    let land = 2.2, gap = 0.95, lane = 0;
    for (let i = 0; i < 24; i++) { const bad = i > 2 && rnd() < 0.27; const next = Math.floor(rnd() * 3) - 1; lane = bad ? (rnd() < 0.6 ? lane : next) : next; this.items.push({ lane, born: land - 1.5, land, bad, kind: Math.floor(rnd() * 3), state: 0 }); land += gap; gap = Math.max(0.56, gap * 0.97); }
    this.duration = land + 0.3;
  }
  get fruits() { return this.items.filter(i => !i.bad).length; }
  get score() { return clamp01((this.caught - this.ouch) / (this.fruits * 0.95)); }
  press(d: Dir) { if (!this.done && this.stun <= 0) this.lane = Math.max(-1, Math.min(1, this.lane + d)); }
  update(dt: number) {
    if (this.done) return;
    this.time += dt; this.stun = Math.max(0, this.stun - dt);
    for (const i of this.items) if (!i.state && this.time >= i.land) { if (i.lane === this.lane) { i.state = 1; if (i.bad) { this.ouch++; this.stun = 0.4; } else this.caught++; this.last = { good: !i.bad, t: this.time }; } else i.state = -1; }
    if (this.time >= this.duration) this.done = true;
  }
}

export interface Hurdle { t: number; high: boolean; state: 0 | 1 | -1 }
/** Uthållighet: hoppa över stockar och ducka för grenar. */
export class JumpDrill implements Drill {
  readonly duration: number; static readonly AIR = 0.62; static readonly DUCK = 0.6;
  time = 0; done = false; air = 0; duck = 0; hurdles: Hurdle[] = []; hurt = 0; clean = 0; last: { good: boolean; t: number } = { good: true, t: -9 };
  constructor(rnd: () => number = Math.random) { let t = 2.4, gap = 1.25; for (let i = 0; i < 18; i++) { this.hurdles.push({ t, high: rnd() < 0.42, state: 0 }); t += gap * (0.92 + rnd() * 0.25); gap = Math.max(0.8, gap * 0.965); } this.duration = t; }
  get score() { return clamp01(this.clean / this.hurdles.length); }
  /** hopphöjd 0..1 */
  get height() { const u = 1 - this.air / JumpDrill.AIR; return this.air > 0 ? 4 * u * (1 - u) : 0; }
  press(d: Dir) { if (this.done || this.air > 0) return; if (d > 0) { this.air = JumpDrill.AIR; this.duck = 0; } else this.duck = JumpDrill.DUCK; }
  update(dt: number) {
    if (this.done) return;
    this.time += dt; this.air = Math.max(0, this.air - dt); this.duck = Math.max(0, this.duck - dt); this.hurt = Math.max(0, this.hurt - dt);
    for (const h of this.hurdles) if (!h.state && this.time >= h.t) { const ok = h.high ? this.duck > 0 : this.height > 0.3; h.state = ok ? 1 : -1; if (ok) this.clean++; else this.hurt = 0.5; this.last = { good: ok, t: this.time }; }
    if (this.time >= this.duration) this.done = true;
  }
}

/** Uthållighet: lyssna på trummorna och spela samma sak tillbaka. */
export class DrumDrill implements Drill {
  readonly lengths = [3, 3, 4, 5, 5, 6];
  time = 0; done = false; round = 0; seq: Dir[] = []; state: 'lyssna' | 'spela' | 'paus' = 'paus'; t = 0; at = 0; right = 0;
  /** senaste slaget, för ljus och ljud */
  beat: { d: Dir; t: number; mine: boolean } = { d: 1, t: -9, mine: false }; verdict: 0 | 1 | -1 = 0;
  /** väntar in den andra spelaren mellan rundorna */
  hold = false;
  constructor(private rnd: () => number = Math.random) { this.deal(); }
  private deal() { this.seq = Array.from({ length: this.lengths[this.round] }, () => (this.rnd() < 0.5 ? -1 : 1) as Dir); if (new Set(this.seq).size === 1) this.seq[1] = -this.seq[1] as Dir; }
  get pace() { return 0.5 - this.round * 0.03; }
  get duration() { return this.lengths.length; }
  get score() { return clamp01(this.right / this.lengths.reduce((a, b) => a + b, 0)); }
  press(d: Dir) {
    if (this.done || this.state !== 'spela') return; this.beat = { d, t: this.time, mine: true }; this.t = 0;
    if (d === this.seq[this.at]) { this.at++; this.right++; if (this.at === this.seq.length) this.end(1); } else this.end(-1);
  }
  private end(v: 1 | -1) { this.verdict = v; this.state = 'paus'; this.t = 0; this.round++; if (this.round < this.lengths.length) this.deal(); }
  update(dt: number) {
    if (this.done) return; this.time += dt; this.t += dt;
    if (this.state === 'paus') { if (this.hold) this.t = 0; if (this.t > 0.85) { if (this.round >= this.lengths.length) { this.done = true; return; } this.state = 'lyssna'; this.t = 0; this.at = 0; this.verdict = 0; } }
    else if (this.state === 'lyssna') { if (this.at < this.seq.length) { if (this.t >= this.pace) { this.beat = { d: this.seq[this.at], t: this.time, mine: false }; this.at++; this.t = 0; } } else if (this.t > this.pace * 0.8) { this.state = 'spela'; this.at = 0; this.t = 0; } }
    else if (this.t > 2.2) this.end(-1);
  }
}
