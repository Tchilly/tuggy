// Träningsplatsen: rekvisita, figurernas rörelser och övningslistan.
import * as THREE from 'three';
import type { Sound } from './audio';
import { drive, type Creature } from './creature';
import type { Fx } from './fx';
import { barkCylinder, leafMat, plantLeaf, type Jungle } from './jungle';
import type { StatId } from './progress';
import { CatchDrill, ClimbDrill, DrumDrill, HangDrill, HoldDrill, JumpDrill, LiftDrill, RunDrill, StrikeDrill, type Drill } from './training';

export type DrillId = 'lift' | 'strike' | 'hold' | 'hang' | 'climb' | 'catch' | 'run' | 'jump' | 'drum';
export interface DrillInfo { id: DrillId; stat: StatId; name: string; short: string; how: string; /** rnd styr banan, så att två spelare får exakt samma */ make: (rnd: () => number) => Drill }
export const DRILLS: DrillInfo[] = [
  { id: 'lift', stat: 'str', name: 'Lyft stocken', short: 'Spamma så fort du kan', how: 'Spamma vänster och höger så snabbt du kan. Varje lyft blir tyngre.', make: () => new LiftDrill() },
  { id: 'strike', stat: 'str', name: 'Slå på klockan', short: 'Pricka mitten av mätaren', how: 'Tryck när visaren är i mitten. Full träff får klockan att ringa.', make: () => new StrikeDrill() },
  { id: 'hold', stat: 'str', name: 'Håll vikten', short: 'Tryck lagom fort', how: 'Tryck växelvis, lagom fort, så att vikten stannar i det gröna fältet.', make: r => new HoldDrill(r) },
  { id: 'hang', stat: 'grip', name: 'Häng i stången', short: 'Parera vinden', how: 'Vinden knuffar dig. Tryck åt motsatt håll och stanna i mitten.', make: r => new HangDrill(r) },
  { id: 'climb', stat: 'grip', name: 'Klättra i lianen', short: 'Följ tangenterna uppåt', how: 'Tryck tangenterna i rätt ordning. Fel hand och du halkar ner.', make: r => new ClimbDrill(r) },
  { id: 'catch', stat: 'grip', name: 'Fånga frukten', short: 'Spring dit frukten faller', how: 'Flytta dig i sidled och fånga frukten. Akta dig för igelkottarna!', make: r => new CatchDrill(r) },
  { id: 'run', stat: 'end', name: 'Spring på stocken', short: 'Dansa i takt till musiken', how: 'Tryck pilen när den når ringen: vänster, ner, upp eller höger.', make: () => new RunDrill() },
  { id: 'jump', stat: 'end', name: 'Hinderbanan', short: 'Hoppa och ducka', how: 'Höger hoppar över stockar. Vänster duckar för grenar.', make: r => new JumpDrill(r) },
  { id: 'drum', stat: 'end', name: 'Härma trumman', short: 'Lyssna och spela efter', how: 'Lyssna på trummorna och spela sedan samma sak tillbaka.', make: r => new DrumDrill(r) },
];

const V = () => new THREE.Vector3(), SPEED = 5.2, STEP = .085;
const std = (color: number, roughness = .6, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };

interface Station { strike: THREE.Group; puck: THREE.Object3D; bell: THREE.Object3D; hammer: THREE.Group; vine: THREE.Group; basket: THREE.Group; items: THREE.Group[]; hurdles: THREE.Group[]; drums: THREE.Mesh[]; skins: THREE.MeshStandardMaterial[]; drumSet: THREE.Group }
export class Gymnasium {
  private st: Station[] = []; private id: DrillId | null = null; private n = 1; private phase = [0, 0]; private seen = [0, 0]; private climb = [0, 0]; private x = [0, 0];
  constructor(private jungle: Jungle, private fx: Fx, private sound: Sound) { for (let i = 0; i < 2; i++) this.st.push(this.build(i)); this.setup(null, 1); }

  private build(i: number): Station {
    const G = this.jungle.gym, add = <T extends THREE.Object3D>(o: T) => { G.add(o); return o; }, team = i ? 0x1fa3b8 : 0xe4572e;
    // klocktorn och klubba
    const strike = add(new THREE.Group()), post = barkCylinder(3.2, .1); post.position.set(0, 1.6, -.12); const board = mesh(new THREE.BoxGeometry(.34, 2.75, .07), std(0xe9d9ae, .8), 0, 1.55, 0), pad = mesh(new THREE.CylinderGeometry(.3, .36, .2, 20), std(0x8a8d86, .95), .0, .1, .32);
    for (let k = 0; k < 7; k++) strike.add(mesh(new THREE.BoxGeometry(.34, .035, .02), std(k > 4 ? 0xd8402b : k > 2 ? 0xf0b732 : 0x6f9b3a), 0, .55 + k * .36, .045));
    const puck = mesh(new THREE.CylinderGeometry(.13, .13, .1, 18), std(team, .4), 0, .32, .09); puck.rotation.x = Math.PI / 2;
    const bell = new THREE.Group(); bell.add(mesh(new THREE.LatheGeometry([[.02, .3], [.1, .28], [.15, .16], [.19, .04], [.25, 0]].map(p => new THREE.Vector2(...p as [number, number])), 24), std(0xf0b32a, .25, { metalness: .9, side: THREE.DoubleSide })), mesh(new THREE.SphereGeometry(.05, 12, 8), std(0x7a5418), 0, -.02, 0)); bell.position.set(0, 3.0, .06); strike.add(post, board, pad, puck, bell);
    const hammer = add(new THREE.Group()), shaft = barkCylinder(1.05, .035); shaft.rotation.z = Math.PI / 2; shaft.position.x = .42; const head = barkCylinder(.42, .15); head.position.x = .92; hammer.add(shaft, head);
    // lian
    const vine = add(new THREE.Group()), stem = barkCylinder(11, .05); stem.position.y = 5.5; vine.add(stem);
    for (let k = 0; k < 26; k++) { const l = new THREE.Mesh(plantLeaf(), leafMat); l.position.y = .8 + k * .38; l.rotation.y = k * 2.4; l.scale.setScalar(.75 + (k % 3) * .15); l.castShadow = true; vine.add(l); }
    // korg och fallande saker
    const basket = add(new THREE.Group()); basket.add(mesh(new THREE.LatheGeometry([[0, 0], [.24, .01], [.34, .3], [.37, .3], [.27, -.02], [0, -.03]].map(p => new THREE.Vector2(...p as [number, number])), 24), std(0xb98545, .9, { side: THREE.DoubleSide })), mesh(new THREE.TorusGeometry(.355, .03, 8, 28).rotateX(Math.PI / 2), std(0x8a5a2a, .9), 0, .3, 0));
    const items: THREE.Group[] = []; for (let k = 0; k < 5; k++) items.push(add(this.fruit()));
    // hinder
    const hurdles: THREE.Group[] = []; for (let k = 0; k < 5; k++) { const h = add(new THREE.Group()), low = new THREE.Group(), high = new THREE.Group(), a = barkCylinder(1.5, .2); a.rotation.x = Math.PI / 2; a.position.y = .2; low.add(a);
      const b = barkCylinder(1.7, .1); b.rotation.x = Math.PI / 2; b.position.y = 1.62; high.add(b); for (const z of [-.7, .7]) { const r = barkCylinder(6, .025); r.position.set(0, 4.6, z); high.add(r); } for (let q = 0; q < 7; q++) { const l = new THREE.Mesh(plantLeaf(), leafMat); l.position.set(0, 1.6, -.6 + q * .2); l.rotation.set(Math.PI, q * 1.9, 0); l.scale.setScalar(.7); high.add(l); } h.add(low, high); hurdles.push(h); }
    // trummor
    const drumSet = add(new THREE.Group()), drums: THREE.Mesh[] = [], skins: THREE.MeshStandardMaterial[] = [];
    for (const s of [-1, 1]) { const sk = std(0xf0dfb8, .7, { emissive: s < 0 ? 0xe4572e : 0x1fa3b8, emissiveIntensity: 0 }), body = mesh(new THREE.LatheGeometry([[.2, 0], [.3, .25], [.3, .5], [.24, .78]].map(p => new THREE.Vector2(...p as [number, number])), 24), std(s < 0 ? 0xb8472a : 0x1c7f90, .7, { side: THREE.DoubleSide }), s * .33, 0, .5), top = mesh(new THREE.CylinderGeometry(.25, .25, .05, 24), sk, 0, .78, 0); for (const y of [.12, .68]) body.add(mesh(new THREE.TorusGeometry(y > .5 ? .27 : .25, .02, 6, 24).rotateX(Math.PI / 2), std(0xe2bd7c, .9), 0, y, 0)); body.add(top); drumSet.add(body); drums.push(body); skins.push(sk); }
    return { strike, puck, bell, hammer, vine, basket, items, hurdles, drums, skins, drumSet };
  }
  private fruit() {
    const g = new THREE.Group(), S = new THREE.SphereGeometry(1, 20, 14), leaf = std(0x4f9a34), A = new THREE.Group(), B = new THREE.Group(), C = new THREE.Group(), D = new THREE.Group();
    const mango = mesh(S, std(0xf08a2a, .4)); mango.scale.set(.17, .21, .16); A.add(mango); const ml = mesh(S, leaf, .05, .22, 0); ml.scale.set(.1, .02, .05); A.add(ml);
    for (let k = -1; k < 2; k++) { const b = mesh(new THREE.TorusGeometry(.2, .05, 8, 14, 2), std(0xf5d02e, .5), -.12, -.02, k * .07); b.rotation.set(0, k * .3, -1); B.add(b); }
    const melon = mesh(S, std(0xd8402b, .4)); melon.scale.setScalar(.19); C.add(melon); for (let k = 0; k < 5; k++) { const t = mesh(new THREE.ConeGeometry(.035, .16, 5), leaf, Math.cos(k * 1.26) * .06, .22, Math.sin(k * 1.26) * .06); t.rotation.z = -Math.cos(k * 1.26) * .5; C.add(t); }
    const hog = mesh(S, std(0x4a3324, .9)); hog.scale.set(.2, .18, .18); D.add(hog); const sp = new THREE.ConeGeometry(.022, .16, 5), sm = std(0xe8dcc0, .7), up = new THREE.Vector3(0, 1, 0); for (let k = 0; k < 60; k++) { const y = 1 - (k + .5) / 30, r = Math.sqrt(1 - y * y), a = k * 2.4, d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), t = mesh(sp, sm, d.x * .24, d.y * .22, d.z * .22); if (d.z > .72) continue; t.quaternion.setFromUnitVectors(up, d); D.add(t); }
    for (const s of [-1, 1]) D.add(mesh(new THREE.SphereGeometry(.028, 8, 6), std(0x120c0a, .2), s * .06, .05, .17)); D.add(mesh(new THREE.SphereGeometry(.035, 8, 6), std(0x1a1210, .3), 0, -.02, .2));
    g.add(A, B, C, D); return g;
  }

  /** Grundläge i sidled och djupled för varje spelare. */
  private spot(i: number): [number, number] {
    if (this.id === 'jump') return this.n > 1 ? (i ? [-.7, -1.15] : [-2.5, .55]) : [-1.6, 0];
    return [this.n > 1 && i ? 1.5 : -1.5, 0];
  }
  /** Kamera: mitt, höjd och avstånd. */
  get view(): [number, number, number] {
    const two = this.n > 1, x = two ? 0 : -1.5;
    switch (this.id) {
      case null: return [x, .75, 7.2];
      case 'strike': return [x + .45, 1.12, two ? 9 : 8.2];
      case 'climb': { const c = this.climb.slice(0, this.n), hi = Math.max(...c), lo = Math.min(...c); return [x, .85 + (hi + lo) / 2, (two ? 8.4 : 7.6) + (hi - lo) * 1.9]; }
      case 'catch': return [x, 1.15, two ? 8.8 : 8.2];
      case 'jump': return [two ? .5 : .4, .95, 8.4];
      case 'run': return [x, .95, two ? 9 : 7.4];
      default: return [x, .95, two ? 8 : 7];
    }
  }
  /** Halva bredden som måste synas, för smala fönster. */
  get span() { return this.id === 'jump' ? 3.6 : this.n > 1 ? 3.4 : 2.4; }

  setup(id: DrillId | null, n: number) {
    this.id = id; this.n = n; this.phase = [0, 0]; this.seen = [0, 0]; this.climb = [0, 0]; this.x = [0, 0]; const J = this.jungle;
    J.bars.visible = id === null || id === 'hang';
    this.st.forEach((s, i) => {
      const on = i < n, [x, z] = this.spot(i); J.lifts[i].visible = on && (id === 'lift' || id === 'hold'); J.runLogs[i].visible = on && id === 'run'; J.runLogs[i].position.x = x;
      s.strike.visible = s.hammer.visible = on && id === 'strike'; s.strike.position.set(x + 1.3, 0, -.32); s.puck.position.y = .32;
      s.vine.visible = on && id === 'climb'; s.vine.position.set(x + .27, 0, .08); s.basket.visible = on && id === 'catch'; s.items.forEach(o => { o.visible = false; }); s.hurdles.forEach(o => { o.visible = false; o.position.z = z; }); s.drumSet.visible = on && id === 'drum'; s.drumSet.position.set(x, 0, .1);
    });
  }
  place(c: Creature, i: number) {
    const [x, z] = this.spot(i), yaw: Partial<Record<DrillId, number>> = { lift: .85, hold: .85, strike: .3, hang: 1.5, climb: .3, catch: 1.4, run: .4, jump: .3, drum: 1.5 }; c.yaw = this.id ? yaw[this.id]! : 1.05; c.place(x, z, 1);
    if (this.id === 'hang') c.root.position.y = 2.75 - c.def.height * 1.02 * c.scale; if (this.id === 'run') c.root.position.y = .68;
  }

  /** Uppdaterar en spelares övning, figur och rekvisita. */
  step(d: Drill, c: Creature, i: number, dt: number, live: boolean) {
    const { fx, sound } = this;
    const was = d.done, reps = d instanceof LiftDrill ? d.reps : 0;
    // pilarna följer musikens klocka, inte bildens
    if (live) { const m = d instanceof RunDrill ? sound.songTime : undefined, e = m === undefined ? 0 : m - (d.time + dt); d.update(Math.max(0, dt + (Math.abs(e) > .1 ? e : e * .12))); }
    const o = drive(), s = this.st[i], [x0, z0] = this.spot(i), head = () => c.bones.head.getWorldPosition(V()), hands = () => c.bones.haL.getWorldPosition(V()).lerp(c.bones.haR.getWorldPosition(V()), .5), root = c.root.position;
    if (d instanceof LiftDrill || d instanceof HoldDrill) {
      const L = this.jungle.lifts[i]; o.pose = 'lift';
      if (d instanceof LiftDrill) { o.a = d.repFlash > .5 ? 1 : d.lift; if (d.repFlash > .97 && reps) { sound.hit(2); fx.spark(L.position, 0xffd23f, 10); fx.dust(root, 5); d.repFlash = .96; } } else { o.a = d.level; if (d.ok && live && Math.random() < dt * 5) fx.spark(L.position, 0xb9ec6d, 1); }
      o.tug = d.pulse * .4; c.update(dt, o); L.position.copy(hands()).add(new THREE.Vector3(.02, -.04, 0)); L.rotation.y = -c.yaw; if (d.pulse > .9 && Math.random() < .3) fx.sweat(head());
    } else if (d instanceof StrikeDrill) {
      const u = d.state === 'slag' ? d.t : -1, hit = .16, a = u < 0 ? 1 + .03 * Math.sin(d.time * 3) : u < hit ? 1 - (u / hit) ** 2 : u < .75 ? 0 : Math.min(1, (u - .75) / .5); o.pose = 'lift'; o.a = a; c.update(dt, o);
      s.hammer.position.copy(hands()); s.hammer.rotation.set(0, -c.yaw, -.42 + 2.5 * a, 'YXZ'); const p = d.last, T = .2 + .3 * p, f = u - hit; s.puck.position.y = .32 + (f > 0 ? Math.max(0, f < T ? Math.sin((f / T) * Math.PI / 2) : 1 - ((f - T) / .4) ** 2) * 2.55 * p : 0);
      if (u >= hit && u - dt < hit) { const w = s.strike.position; fx.dust(new THREE.Vector3(w.x, .25, w.z + .35), 8, 1); fx.shake = .12 + .2 * p; sound.thump(); }
      const ring = p > .93 && f >= T; if (ring && f - dt < T) { sound.bell(); fx.spark(new THREE.Vector3(s.strike.position.x, 3.1, 0), 0xffe14a, 26); } s.bell.rotation.z = ring ? Math.sin(f * 32) * .3 * Math.exp(-(f - T) * 3) : 0;
    } else if (d instanceof HangDrill) {
      if (d.fell) { root.y = Math.max(0, root.y - dt * 4); if (!was) { sound.miss(); setTimeout(() => fx.dust(root, 16, 1.4), 150); } c.update(dt, drive()); }
      else { o.pose = 'hang'; root.x = x0 + d.x * .18; o.a = d.x; o.b = -d.x * .18; c.update(dt, o); }
    } else if (d instanceof ClimbDrill) {
      const k = 1 - Math.exp(-dt * 13); this.climb[i] += (d.steps * STEP - this.climb[i]) * k; this.phase[i] += (d.steps - this.phase[i]) * k; root.y = this.climb[i] + .08; o.pose = d.done && d.steps >= d.top ? 'cheer' : 'climb'; o.b = this.phase[i]; o.tug = d.slip; c.update(dt, o);
      s.vine.rotation.z = Math.sin(d.time * 2.4 + i) * .012; if (d.slip > .42 && this.seen[i] !== d.time) { this.seen[i] = d.time; fx.dust(c.grabF.clone().setY(root.y + 1.4), 3, .6); }
    } else if (d instanceof CatchDrill) {
      const tx = x0 + d.lane * .82, v = tx - this.x[i] - x0; this.x[i] += v * (1 - Math.exp(-dt * 15)); root.x = x0 + this.x[i]; this.phase[i] += Math.abs(v) * dt * 14; o.pose = 'carry'; o.a = Math.max(-1, Math.min(1, v)); o.b = this.phase[i]; o.tug = d.stun; c.update(dt, o); const h = hands(); s.basket.position.set(h.x, h.y - .02, h.z + .05); s.basket.rotation.z = -v * .25;
      const act = d.items.filter(t => d.time > t.born && d.time < t.land + .5); s.items.forEach((m, k) => { const t = act[k]; m.visible = !!t && t.state !== 1; if (!m.visible) return; const u = (d.time - t.born) / (t.land - t.born), y = 5.4 - (5.4 - h.y - .2) * u * u; m.position.set(x0 + t.lane * .82, Math.max(.16, t.state === -1 ? y - 1.6 * (u - 1) * 6 : y), h.z + .05); m.children.forEach((q, j) => { q.visible = j === (t.bad ? 3 : t.kind); }); m.rotation.set(t.bad ? 0 : u * 3, 0, t.bad ? Math.sin(u * 14) * .3 : u * 2); m.scale.setScalar(1.25); });
      if (d.last.t !== this.seen[i] && d.last.t > 0) { this.seen[i] = d.last.t; if (d.last.good) { sound.hit(2); fx.spark(s.basket.position, 0xffd23f, 10); } else { sound.miss(); fx.spark(s.basket.position, 0xd8402b, 14); fx.shake = .15; } }
    } else if (d instanceof RunDrill) {
      const n = d.beats.findIndex(b => b.t > d.time), prev = n > 0 ? d.beats[n - 1].t : d.time - .56, nx = n >= 0 ? d.beats[n].t : d.time + 1, target = n < 0 ? d.beats.length : n + (d.time - prev) / Math.max(.2, nx - prev); if (live && d.time > 1) this.phase[i] += (target - this.phase[i]) * Math.min(1, dt * 12);
      o.pose = 'run'; o.b = this.phase[i]; c.update(dt, o); this.jungle.runLogs[i].rotation.y = this.phase[i] * 1.2;
    } else if (d instanceof JumpDrill) {
      if (live && !d.air && !d.done) this.phase[i] += dt * 5; root.y = d.height * .78; o.pose = 'run'; o.b = this.phase[i]; o.a = d.duck > 0 ? -Math.min(1, d.duck * 6, (JumpDrill.DUCK - d.duck) * 14) : 0; o.tired = d.hurt * 2; c.update(dt, o); root.x = x0 - Math.sin(d.hurt * 6.3) * .25;
      const act = d.hurdles.filter(q => q.t - d.time < 1.9 && q.t - d.time > -.8); s.hurdles.forEach((m, k) => { const q = act[k]; m.visible = !!q; if (!q) return; m.position.set(x0 + .1 + (q.t - d.time) * SPEED, 0, z0); m.children[0].visible = !q.high; m.children[1].visible = q.high; m.children[0].children[0].rotation.y = d.time * -9; });
      if (d.last.t !== this.seen[i] && d.last.t > 0) { this.seen[i] = d.last.t; if (d.last.good) sound.hit(1); else { sound.miss(); fx.dust(new THREE.Vector3(root.x, .3, z0), 12, 1.2); fx.shake = .2; } } if (live && !d.air && Math.random() < dt * 7) fx.dust(new THREE.Vector3(root.x - .1, .05, z0), 1, .7);
    } else if (d instanceof DrumDrill) {
      const age = d.time - d.beat.t, p = Math.max(0, 1 - age / .22), L = d.beat.d < 0; o.pose = d.done && d.score > .9 ? 'cheer' : 'drum'; if (d.beat.mine) { o.a = L ? p : 0; o.b = L ? 0 : p; } c.update(dt, o);
      s.skins.forEach((m, k) => { m.emissiveIntensity = (k === 0) === L ? p * 1.5 : 0; s.drums[k].scale.y = 1 - ((k === 0) === L ? p * .07 : 0); }); if (d.beat.t !== this.seen[i] && d.beat.t > 0) { this.seen[i] = d.beat.t; sound.drum(d.beat.d); fx.spark(new THREE.Vector3(x0 + d.beat.d * .33, .9, .6), L ? 0xff8a5a : 0x7fe0f0, 5); }
      if (d.verdict && d.state === 'paus' && this.phase[i] !== d.round) { this.phase[i] = d.round; if (d.verdict > 0) { sound.hit(2); fx.spark(head(), 0xffd23f, 12); } else sound.miss(); }
    }
  }
}
