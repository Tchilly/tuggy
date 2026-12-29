// Tre träningspass. Ren logik; ritningen ligger i ui.ts och animationen i game.ts.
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

export interface Beat { t: number; d: Dir; hit: 0 | 1 | 2 | -1 }
/** Uthållighet: spring i takt på stocken. */
export class RunDrill implements Drill {
  readonly duration: number;
  time = 0; done = false;
  beats: Beat[] = []; combo = 0; last: { q: 0 | 1 | 2; t: number; d?: Dir } = { q: 0, t: -9 };
  constructor(rnd: () => number = Math.random) {
    let t = 1.8, gap = 0.56, d: Dir = 1;
    for (let i = 0; i < 28; i++) {
      this.beats.push({ t, d, hit: 0 });
      t += gap; gap = Math.max(0.33, gap * 0.982);
      if (rnd() > 0.14) d = -d as Dir;
    }
    this.duration = t + 0.6;
  }
  get score() {
    const pts = this.beats.reduce((s, b) => s + (b.hit === 2 ? 1 : b.hit === 1 ? 0.7 : 0), 0);
    return clamp01(pts / (this.beats.length * 0.93));
  }
  press(d: Dir) {
    if (this.done) return;
    const b = this.beats.find(b => b.hit === 0 && Math.abs(b.t - this.time) < 0.17);
    if (!b) return;
    const err = Math.abs(b.t - this.time);
    if (b.d !== d) { b.hit = -1; this.combo = 0; this.last = { q: 0, t: this.time }; return; }
    b.hit = err < 0.075 ? 2 : 1;
    this.combo++;
    this.last = { q: b.hit, t: this.time, d };
  }
  update(dt: number) {
    if (this.done) return;
    this.time += dt;
    for (const b of this.beats) if (b.hit === 0 && this.time - b.t > 0.17) { b.hit = -1; this.combo = 0; this.last = { q: 0, t: this.time }; }
    if (this.time >= this.duration) this.done = true;
  }
}
