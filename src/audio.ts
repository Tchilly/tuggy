import { LEAD, beatsOf, chord, clock, notesOf, type Song } from './songs';

// Allt ljud syntetiseras i webbläsaren: djungeltrummor, marimba, vrål och plask.
export class Sound {
  private ctx?: AudioContext; private out!: GainNode; private music!: GainNode; private noise!: AudioBuffer; private next = 0; private step = 0;
  muted = false; intensity = 0; playing = true;
  /** Startar ljudet. Webbläsare väntar med det till första klicket, exe-versionen gör det direkt. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    const c = (this.ctx = new AudioContext()); this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : .8; const comp = c.createDynamicsCompressor(); this.out.connect(comp).connect(c.destination);
    this.music = c.createGain(); this.music.gain.value = .42; this.music.connect(this.out);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (c.state === 'suspended') void c.resume(); this.next = c.currentTime + .1; setInterval(() => this.schedule(), 40);
  }
  setMuted(m: boolean) { this.muted = m; if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : .8, this.ctx.currentTime, .03); }
  private env(t: number, a: number, d: number, v: number, to: AudioNode) { const g = this.ctx!.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0006, t + a + d); g.connect(to); return g; }
  private tone(f: number, t: number, d: number, v: number, type: OscillatorType = 'sine', f2 = f, to: AudioNode = this.out, a = .004) { const o = this.ctx!.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); o.connect(this.env(t, a, d, v, to)); o.start(t); o.stop(t + a + d + .05); }
  private hiss(t: number, d: number, v: number, f: number, q = 1, type: BiquadFilterType = 'bandpass', f2 = f, to: AudioNode = this.out, a = .003) { const s = this.ctx!.createBufferSource(); s.buffer = this.noise; s.loop = true; const b = this.ctx!.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + d); s.connect(b).connect(this.env(t, a, d, v, to)); s.start(t, Math.random()); s.stop(t + a + d + .05); }
  private schedule() {
    const c = this.ctx!; if (c.state !== 'running') return; if (this.next < c.currentTime - .3) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .15) {
      const i = this.step % 32, t = this.next, k = this.intensity, m = this.music, b = i % 16;
      if (this.playing) {
        const drum = (f: number, v: number) => this.tone(f * 1.6, t, .22, v, 'sine', f, m);
        if (b === 0 || b === 6 || b === 10 || (k > .5 && b === 13)) drum(68, .9);
        if ([3, 5, 8, 11, 14].includes(b) || (k > .35 && b % 2 === 1)) drum(b % 3 ? 190 : 240, .22 + .2 * k);
        if (b === 4 || b === 12) this.hiss(t, .09, .28, 1800, 1.2, 'bandpass', 900, m);
        if (b % 2 === 0) this.hiss(t, .035, .07 + .07 * k, 7000, .8, 'highpass', 7000, m);
        const scale = [0, 3, 5, 7, 10, 12, 15], A = [0, -1, 2, -1, 3, -1, 2, 4, -1, 3, -1, 1, 2, -1, 1, -1, 0, -1, 3, -1, 5, -1, 4, 3, -1, 2, -1, 3, 1, -1, 0, -1], n = A[i], bar = Math.floor(this.step / 32) % 4;
        if (n >= 0 && (bar !== 3 || i % 3)) { const f = 220 * 2 ** ((scale[n] + (bar === 2 ? 5 : 0)) / 12); this.tone(f, t, .28, .24, 'sine', f, m); this.tone(f * 4, t, .07, .06, 'sine', f * 4, m); }
        if (b === 0) this.tone(55 * 2 ** ((bar === 2 ? 5 : 0) / 12), t, .7, .4, 'triangle', undefined, m);
      }
      this.next += 60 / (104 + 46 * k) / 4; this.step++;
    }
  }
  private get t() { return this.ctx!.currentTime; }
  private ok() { return !!this.ctx && this.ctx.state === 'running'; }
  tap(p = 0) { if (!this.ok()) return; this.hiss(this.t, .05, .16, 420 + p * 140 + Math.random() * 60, 3); }
  miss() { if (this.ok()) this.tone(140, this.t, .12, .2, 'square', 90); }
  step_() { if (this.ok()) this.hiss(this.t, .08, .1, 260, 1, 'lowpass', 120); }
  /** Spelar en 8-bitslåt: två pulsvågor, triangelbas och brustrummor. */
  private song?: { bus: GainNode; at: number }; private pulse?: PeriodicWave;
  playSong(s: Song) {
    this.stopSong(); if (!this.ok()) return; const c = this.ctx!, bus = c.createGain(); bus.gain.value = .62; bus.connect(this.out); const at = c.currentTime + .05, T0 = at + LEAD, beat = clock(s), N = beatsOf(s), hz = (m: number) => 440 * 2 ** ((m - 69) / 12); this.song = { bus, at };
    if (!this.pulse) { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * .25); this.pulse = c.createPeriodicWave(re, im); }
    const blip = (f: number, t: number, d: number, v: number, type: OscillatorType | 'pulse', slide = f) => { const o = c.createOscillator(), g = c.createGain(); if (type === 'pulse') o.setPeriodicWave(this.pulse!); else o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== f) o.frequency.exponentialRampToValueAtTime(slide, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.setValueAtTime(v * .8, t + d * .6); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(bus); o.start(t); o.stop(t + d + .02); };
    for (let k = 1; k < 4; k++) blip(k > 1 ? 880 : 1320, T0 - (4 - k) * beat(1), .06, .22, 'square');
    for (const n of notesOf(s)) { const d = Math.min(n.len * .9, .9); blip(hz(n.midi), T0 + n.t, d, .26, 'pulse'); blip(hz(n.midi) * 1.004, T0 + n.t + beat(.25), d * .8, .07, 'pulse'); }
    const ch = s.chords.split(' ').map(chord);
    for (let b = 0; b < N; b += .5) { const t = T0 + beat(b), d = beat(b + .5) - beat(b), q = ch[Math.min(ch.length - 1, Math.floor(b / 4))], k = b * 2 % 8; blip(hz(q.root + (k % 2 ? 12 : 0)), t, d * .85, .42, 'triangle'); for (let a = 0; a < 2; a++) blip(hz(q.tones[(k + a) % 3]), t + d * a / 2, d * .4, .055, 'square');
      if (b % 1 === 0) { if (b % 2 === 0) blip(150, t, .12, .6, 'sine', 45); else this.hiss(t, .13, .34, 1800, .7, 'bandpass', 900, bus); } this.hiss(t, .03, b % 1 ? .13 : .07, 8000, .8, 'highpass', 8000, bus); }
    const end = T0 + beat(N); for (const m of ch.at(-1)!.tones) blip(hz(m), end, .5, .14, 'pulse');
  }
  stopSong() { const s = this.song; if (!s) return; this.song = undefined; s.bus.gain.setTargetAtTime(0, this.ctx!.currentTime, .03); setTimeout(() => s.bus.disconnect(), 250); }
  /** Var i låten vi hör just nu, eller undefined om ljudet inte är igång. */
  get songTime() { return this.song && this.ok() ? this.ctx!.currentTime - this.song.at - (this.ctx!.outputLatency || 0) : undefined; }

  /** Träningsplatsens ljud. */
  drum(d: -1 | 1) { if (this.ok()) { const f = d < 0 ? 120 : 215; this.tone(f * 1.5, this.t, .28, .75, 'sine', f); this.hiss(this.t, .05, .25, d < 0 ? 900 : 1700, 1); } }
  thump() { if (this.ok()) { this.tone(120, this.t, .25, .8, 'sine', 45); this.hiss(this.t, .1, .4, 700, 1, 'lowpass', 200); } }
  bell() { if (this.ok()) for (const [k, v] of [[1, .3], [2.01, .16], [2.99, .1], [4.2, .05]]) this.tone(784 * k, this.t, 1.3 / k + .3, v, 'sine'); }
  creak() { if (this.ok()) { const f = 90 + Math.random() * 60; this.tone(f, this.t, .25, .05, 'sawtooth', f * 1.35); } }
  click() { if (this.ok()) { this.tone(520, this.t, .07, .2, 'triangle', 780); } }
  hit(q: number) { if (this.ok()) { const f = q > 1 ? 880 : 660; this.tone(f, this.t, .14, .22, 'triangle', f); } }
  count(go = false) { if (this.ok()) { this.tone(go ? 740 : 440, this.t, go ? .5 : .18, .32, 'triangle', go ? 760 : 440); this.tone(70, this.t, .25, .8, 'sine', 45); } }
  heave() { if (this.ok()) { this.tone(110, this.t, .5, .35, 'sawtooth', 330); this.hiss(this.t, .5, .3, 500, 1, 'bandpass', 2600); } }
  splash() { if (this.ok()) { this.hiss(this.t, .7, .9, 900, .7, 'lowpass', 160); this.tone(120, this.t, .35, .8, 'sine', 40); for (let i = 0; i < 6; i++) this.tone(200 + Math.random() * 300, this.t + .15 + i * .07, .08, .15, 'sine', 500 + Math.random() * 300); } }
  roar([f, d, rough]: [number, number, number], v = .5) {
    if (!this.ok()) return; const c = this.ctx!, t = this.t, g = this.env(t, .06, d, v, this.out), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 5, t); lp.frequency.linearRampToValueAtTime(f * 11, t + d * .3); lp.frequency.linearRampToValueAtTime(f * 4, t + d); lp.Q.value = 4; lp.connect(g);
    for (const k of [1, 1.013, .5]) { const o = c.createOscillator(); o.type = rough > .3 ? 'sawtooth' : 'triangle'; o.frequency.setValueAtTime(f * k * .8, t); o.frequency.linearRampToValueAtTime(f * k * 1.25, t + d * .25); o.frequency.exponentialRampToValueAtTime(f * k * .6, t + d); const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 24 + Math.random() * 12; lg.gain.value = f * rough * .28; l.connect(lg).connect(o.frequency); const og = c.createGain(); og.gain.value = .33; o.connect(og).connect(lp); o.start(t); l.start(t); o.stop(t + d + .2); l.stop(t + d + .2); }
    this.hiss(t, d, v * rough * .5, f * 6, 1.2, 'bandpass', f * 3, this.out, .05);
  }
  private melody(n: number[], gap: number, type: OscillatorType = 'triangle') { if (this.ok()) n.forEach((s, i) => { const f = 330 * 2 ** (s / 12); this.tone(f, this.t + i * gap, .35, .26, type); this.tone(f * 2, this.t + i * gap, .2, .08, 'sine'); }); }
  win() { this.melody([0, 4, 7, 12, 7, 12, 16], .11); }
  lose() { this.melody([0, -1, -3, -7], .22, 'sawtooth'); }
  level() { this.melody([0, 5, 9, 12, 17, 21, 24], .075); }
  trophy() { this.melody([12, 16, 19, 24, 28, 24, 28, 31], .1, 'sine'); }
}
