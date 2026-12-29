// Ren matchlogik utan 3D, så att den går att testa och balansera för sig.
import { powerOf, type Profile } from './progress';

export const WIN_DIST = 1.7;
export const MATCH_TIME = 60;
const TAU = 0.4;
const TAP_GAIN = 1 / (8 * TAU); // 8 växlande tryck/s ger effort 1

export interface PullerStats { power: number; grip: number; end: number }
export const statsOf = (p: Profile): PullerStats => ({ power: powerOf(p), grip: p.stats.grip, end: p.stats.end });

/** En människa i repet, styrd av tangenter eller av datorn. */
export class Puller {
  momentum = 0;
  stamina = 1;
  adrenaline = 0;
  heaveT = 0;
  last: -1 | 0 | 1 = 0;
  bracing = false;
  taps = 0;
  /** ökar vid varje giltigt ryck, driver animationen */
  tugPulse = 0;
  stumble = 0;
  constructor(public stats: PullerStats) {}

  press(dir: -1 | 1): boolean {
    if (this.bracing) return false;
    if (dir === this.last) {
      // samma tangent två gånger: man kommer ur takt
      this.momentum *= 0.93;
      this.stumble = 0.25;
      return false;
    }
    this.last = dir;
    this.taps++;
    this.tugPulse = 1;
    this.momentum += TAP_GAIN;
    this.stamina = Math.max(0, this.stamina - 0.0115 / (1 + 0.07 * (this.stats.end - 1)));
    this.adrenaline = Math.min(1, this.adrenaline + 0.0125);
    return true;
  }
  heave(): boolean {
    if (this.adrenaline < 1 || this.heaveT > 0) return false;
    this.adrenaline = 0;
    this.heaveT = 2.2;
    this.stamina = Math.min(1, this.stamina + 0.25);
    return true;
  }
  update(dt: number) {
    this.momentum *= Math.exp(-dt / TAU);
    this.tugPulse *= Math.exp(-dt / 0.09);
    this.stumble = Math.max(0, this.stumble - dt);
    this.heaveT = Math.max(0, this.heaveT - dt);
    this.stamina = Math.min(1, this.stamina + dt * (this.bracing ? 0.17 : 0.05) * (1 + 0.02 * (this.stats.end - 1)));
  }
  get effort() {
    const m = this.momentum;
    return m < 1 ? m : 1 + Math.min(0.6, (m - 1) * 0.55);
  }
  get fatigue() { return Math.min(1, this.stamina / 0.35); }
  get force() {
    if (this.bracing) return this.stats.power * 0.12;
    return this.stats.power * this.effort * (0.45 + 0.55 * this.fatigue) * (this.heaveT > 0 ? 1.7 : 1);
  }
  /** hur stor del av motståndarens kraft som biter */
  get exposure() {
    return (this.bracing ? 0.3 : 1) / (1 + 0.018 * (this.stats.grip - 1));
  }
}

export interface BeastAI {
  strength: number;
  /** namn på specialattacken */
  move: string;
  surgeMul: number;
  surgeLen: number;
  every: number;
  telegraph: number;
  tired: number;
  /** antal ryck i rad i samma attack */
  repeat?: number;
}
export type BeastState = 'normal' | 'windup' | 'surge' | 'tired';

/** Djurets hjärna: drar jämnt, varnar, rycker till och blir sedan trött. */
export class Beast {
  state: BeastState = 'normal';
  t: number;
  clock = 0;
  left = 0;
  blocked = false;
  constructor(public ai: BeastAI, private rnd: () => number = Math.random) {
    this.t = ai.every * 0.8;
  }
  update(dt: number, defended: boolean) {
    this.clock += dt;
    this.t -= dt;
    if (this.state === 'surge' && defended) this.blocked = true;
    if (this.t > 0) return;
    const { ai } = this;
    switch (this.state) {
      case 'normal':
        this.state = 'windup'; this.t = ai.telegraph; this.left = ai.repeat ?? 1; this.blocked = false; break;
      case 'windup':
        this.state = 'surge'; this.t = ai.surgeLen; this.left--; break;
      case 'surge':
        if (this.left > 0) { this.state = 'windup'; this.t = 0.35; break; }
        // lyckas man hålla emot blir djuret tröttare
        this.state = 'tired'; this.t = ai.tired * (this.blocked ? 1.5 : 1); break;
      case 'tired':
        this.state = 'normal'; this.t = ai.every * (0.75 + this.rnd() * 0.5); break;
    }
  }
  get force() {
    const ramp = Math.min(1, this.clock / 1.2);
    const wave = 1 + 0.1 * Math.sin(this.clock * 2.3) + 0.05 * Math.sin(this.clock * 5.1);
    const mul = { normal: 1, windup: 0.75, surge: this.ai.surgeMul, tired: 0.5 }[this.state];
    return this.ai.strength * ramp * wave * mul;
  }
}

/** Datorstyrd människa som trycker på samma "tangenter" som en spelare. */
export class CpuDriver {
  private next = 0.3;
  private dir: -1 | 1 = 1;
  private braceT = 0;
  constructor(public puller: Puller, private rate: number, private smart: number, private rnd: () => number = Math.random) {}
  update(dt: number, foe: Puller) {
    const p = this.puller;
    if (this.braceT > 0) { this.braceT -= dt; p.bracing = this.braceT > 0; return; }
    if (foe.heaveT > 1.6 && this.rnd() < this.smart * dt * 6) { this.braceT = 1.1; p.bracing = true; return; }
    if (p.adrenaline >= 1 && this.rnd() < this.smart * dt * 2) p.heave();
    this.next -= dt;
    if (this.next <= 0) {
      this.next += (1 / this.rate) * (0.75 + this.rnd() * 0.5) * (p.stamina < 0.25 ? 1.35 : 1);
      p.press(this.dir);
      this.dir = -this.dir as -1 | 1;
    }
  }
}

export type Winner = 'left' | 'right' | null;

export class TugSim {
  /** Repets läge. Negativt = vänster lag vinner mark. */
  pos = 0;
  vel = 0;
  time = 0;
  winner: Winner = null;
  /** -1..1, vem som har övertaget just nu (positivt = vänster) */
  advantage = 0;
  constructor(public left: Puller[], public right: Puller[] | Beast) {}

  private teamForce(t: Puller[]) { return t.reduce((s, p) => s + p.force, 0); }
  private teamExposure(t: Puller[]) { return t.reduce((s, p) => s + p.exposure, 0) / t.length; }

  update(dt: number) {
    if (this.winner) return;
    this.time += dt;
    this.left.forEach(p => p.update(dt));
    const lf = this.teamForce(this.left);
    let rf: number, ref: number, rExp = 1;
    if (this.right instanceof Beast) {
      this.right.update(dt, this.left.every(p => p.bracing));
      rf = this.right.force;
      ref = this.right.ai.strength;
    } else {
      this.right.forEach(p => p.update(dt));
      rf = this.teamForce(this.right);
      rExp = this.teamExposure(this.right);
      ref = this.right.reduce((s, p) => s + p.stats.power, 0);
    }
    const lp = this.left.reduce((s, p) => s + p.stats.power, 0);
    const net = (lf * rExp - rf * this.teamExposure(this.left)) / (0.5 * (lp + ref));
    this.advantage = Math.max(-1, Math.min(1, net));
    const target = -Math.max(-1.6, Math.min(1.6, net)) * 0.5;
    this.vel += (target - this.vel) * Math.min(1, dt * 5);
    this.pos += this.vel * dt;
    if (this.pos <= -WIN_DIST) this.winner = 'left';
    else if (this.pos >= WIN_DIST) this.winner = 'right';
    else if (this.time >= MATCH_TIME) this.winner = this.pos <= 0 ? 'left' : 'right';
  }
}
