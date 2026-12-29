// Limmar ihop allt: scen, kamera, skärmar, matcher, träning och troféer.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { animalDef } from './creatures';
import { Sound } from './audio';
import { Creature, drive, statue, trimGeometry, type CreatureDef } from './creature';
import { forge, ready } from './forge';
import { DRILLS, Gymnasium, type DrillInfo } from './gymnasium';
import { Fx } from './fx';
import { humanDef, JANNE, MARKS, drawMark, outfitOf, profileDef, profileScale, type Hair, type Outfit } from './human';
import { Jungle, podiumPos } from './jungle';
import { Beast, CpuDriver, MATCH_TIME, Puller, TugSim, WIN_DIST, statsOf, type PullerStats } from './match';
import { STAT_INFO, STAT_NEED, addXp, fmt, applyTraining, loadSave, matchXp, muscleOf, newSave, powerOf, storeSave, titleOf, xpNeed, type Profile, type StatId } from './progress';
import { COOP_FACTOR, PER_SEASON, ROSTER, SEASONS, type AnimalInfo } from './roster';
import { Rope } from './rope';
import { SONGS, type Song } from './songs';
import { ClimbDrill, DrumDrill, JumpDrill, RunDrill, type Dir, type Drill } from './training';
import { bar, button, drawDrill, h, miniCanvas } from './ui';

type Mode = 'solo' | 'coop' | 'duel' | 'cpu';
type Phase = 'load' | 'menu' | 'count' | 'pull' | 'ending' | 'drill' | 'trophies';
const HALF = 2.1, FOV = 32;
const KEYS: [string, string, string, string][] = [['A', 'D', 'S', 'W'], ['←', '→', '↓', '↑']];
const NAMES = ['Spelare 1', 'Spelare 2'];
const MAP: Record<string, [0 | 1, 'l' | 'r' | 'brace' | 'heave']> = {
  KeyA: [0, 'l'], KeyD: [0, 'r'], KeyS: [0, 'brace'], KeyW: [0, 'heave'],
  ArrowLeft: [1, 'l'], ArrowRight: [1, 'r'], ArrowDown: [1, 'brace'], ArrowUp: [1, 'heave'],
};

interface Panel { el: HTMLElement; l: HTMLElement; r: HTMLElement; s: HTMLElement; w: HTMLElement; sta: HTMLElement; adr: HTMLElement; staI: HTMLElement; adrI: HTMLElement }

export class Game {
  save = loadSave();
  phase: Phase = 'load';
  mode: Mode = 'solo';
  sound = new Sound();
  private renderer: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(FOV, 1, .1, 160);
  private jungle!: Jungle; private rope = new Rope(); private fx = new Fx(); private last = 0;
  private ticket = 0; private bodies: (CreatureDef | undefined)[] = []; private party = 0;
  private gold = new THREE.MeshStandardMaterial({ color: 0xffb52e, metalness: 1, roughness: .27, envMapIntensity: 1.5 });
  private shade = new THREE.MeshStandardMaterial({ color: 0x1d2a1a, roughness: 1 });
  private players: Creature[] = []; private foe?: Creature; private crowd: Creature[] = []; private statues = new THREE.Group(); private prize?: THREE.Group;
  sim?: TugSim; private cpu?: CpuDriver; private info?: AnimalInfo; private level = 1; private fair = false;
  private held = new Set<string>(); private count = 0; private endT = 0; private panels: Panel[] = []; private hud: Record<string, HTMLElement> = {};
  private camGoal = { p: new THREE.Vector3(0, 2, 12), l: new THREE.Vector3(0, 1.2, 0) }; private camLook = new THREE.Vector3(0, 1.2, 0);
  drills: Drill[] = []; private minis: HTMLCanvasElement[] = []; private drill: DrillInfo = DRILLS[0]; private song: Song = SONGS[0]; private stage!: Gymnasium; private trainees = [0];
  private score = [0, 0]; private lastBeast = ''; private creak = 0; private enter?: () => void; private esc?: () => void; private plates: { el: HTMLElement; p: THREE.Vector3 }[] = [];

  constructor(canvas: HTMLCanvasElement, private ui: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.sound.muted = !!this.save.quiet;
    addEventListener('resize', () => this.resize()); addEventListener('blur', () => this.held.clear());
    addEventListener('keydown', e => this.key(e)); addEventListener('keyup', e => this.held.delete(e.code)); addEventListener('pointerdown', () => this.sound.unlock());
  }

  // ------------------------------------------------------------ uppstart
  async start() {
    const fill = h('i'); fill.style.width = '15%';
    this.show(h('div', 'screen load', h('h1', '', 'Tuggy'), h('div', 'track', fill), h('p', '', 'Djuren vaknar …')));
    const tick = () => new Promise<void>(res => setTimeout(res, 0)); await tick();
    const bodies = forge(this.save.players.map(profileDef)); this.jungle = new Jungle(this.scene); this.stage = new Gymnasium(this.jungle, this.fx, this.sound); fill.style.width = '70%'; await tick(); await bodies; fill.style.width = '100%';
    const pm = new THREE.PMREMGenerator(this.renderer); this.scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; this.scene.environmentIntensity = .22;
    this.scene.add(...this.rope.objects, this.fx.points, this.statues, this.cam); this.cam.add(this.jungle.frame);
    this.resize(); this.home(); this.snapCam(); this.sound.unlock();
    this.renderer.setAnimationLoop(t => this.frame(t));
  }
  private resize() { const w = innerWidth, hh = innerHeight; this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * this.quality); this.renderer.setSize(w, hh, false); this.cam.aspect = w / hh; this.cam.updateProjectionMatrix(); this.jungle?.fitFrame(this.cam); }
  private persist() { storeSave(this.save); }

  // ------------------------------------------------------------ tangenter
  private key(e: KeyboardEvent) {
    this.sound.unlock();
    const m = MAP[e.code]; if (m && this.phase !== 'menu') e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'Escape') { this.esc?.(); return; }
    if (e.code === 'KeyM') { this.toggleSound(); return; }
    if ((e.code === 'Enter' || e.code === 'Space') && this.enter && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); this.enter(); return; }
    if (!m) return;
    this.held.add(e.code);
    const dir: Dir | 0 = m[1] === 'l' ? -1 : m[1] === 'r' ? 1 : 0;
    if (this.phase === 'pull') {
      const p = this.puller(m[0]); if (!p) return;
      if (dir) { if (p.press(dir)) this.sound.tap(m[0]); else if (!p.bracing) this.sound.miss(); }
      else if (m[1] === 'heave' && p.heave()) { this.sound.heave(); this.call('HIIIV!', 'good', 700); this.fx.shake = .25; }
    } else if (this.phase === 'drill' && this.count <= 0) {
      const i = this.drills.length > 1 ? m[0] : 0, d = this.drills[i]; if (!d || d.done) return;
      if (d instanceof RunDrill) { d.tap(({ l: 0, brace: 1, heave: 2, r: 3 } as const)[m[1]]); if (!d.last.q) this.sound.tap(i); return; }
      // i hinderbanan funkar även upp och ner
      const way: Dir | 0 = dir || (d instanceof JumpDrill ? (m[1] === 'heave' ? 1 : -1) : 0); if (!way) return; const slip = d instanceof ClimbDrill ? d.slip : 0; d.press(way);
      if (d instanceof ClimbDrill && d.slip > slip) this.sound.miss(); else if (!(d instanceof DrumDrill)) this.sound.tap(i);
    }
  }
  /** Ensam vid tangentbordet får använda båda tangentparen. */
  private puller(k: 0 | 1): Puller | undefined { if (this.mode === 'duel') return k ? (this.sim!.right as Puller[])[0] : this.sim!.left[0]; return this.mode === 'coop' ? this.sim!.left[k] : this.sim!.left[0]; }
  private isHeld(k: 0 | 1, what: string) { const solo = this.mode === 'solo' || this.mode === 'cpu'; return Object.entries(MAP).some(([c, [p, w]]) => w === what && (solo || p === k) && this.held.has(c)); }

  // ------------------------------------------------------------ skärmar
  private show(el: HTMLElement) { this.ui.replaceChildren(el); this.plates = []; this.enter = this.esc = undefined; this.held.clear(); }
  private paintSound = () => {};
  private toggleSound() { this.save.quiet = !this.save.quiet; this.sound.setMuted(this.save.quiet); if (!this.save.quiet) this.sound.level(); this.paintSound(); this.persist(); }
  private corner(back?: () => void) {
    // knappen säger vad som händer när man trycker, inte vilket läge det är
    const m = button('pill sound', () => this.toggleSound()), paint = () => { const q = !!this.save.quiet; m.classList.toggle('off', q); m.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9z" fill="currentColor"/><path d="${q ? 'M16 9l6 6M22 9l-6 6' : 'M15.5 8.5a5 5 0 010 7M18 6a8.500 8.500 0 010 12'}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>${q ? 'Slå på ljudet' : 'Stäng av ljudet'}`; }; this.paintSound = paint; paint();
    let armed = false; const wipe: HTMLButtonElement = button('pill', () => { if (!armed) { armed = true; wipe.textContent = 'Radera allt? Klicka igen'; setTimeout(() => { armed = false; wipe.textContent = 'Börja om'; }, 3000); } else this.resetSave(); }, 'Börja om');
    return h('div', 'corner', !back && wipe, back && button('pill', () => { this.sound.click(); back(); }, 'Tillbaka'), m);
  }
  private profileCard(i: number, wide = false) {
    const p = this.save.players[i];
    return h('div', `card ${wide ? '' : 'profile '}p${i + 1}`, h('header', '', h('h3', '', NAMES[i]), h('span', 'lvl', `Level ${p.level}`)), h('p', '', `${titleOf(p.level)}, dragkraft ${fmt(powerOf(p))}`), bar(p.xp / xpNeed(p.level)), this.stats(p));
  }
  private stats(p: Profile) { const g = h('div', 'stats'); for (const s of ['str', 'grip', 'end'] as StatId[]) g.append(h('span', '', STAT_INFO[s].name), bar(p.statXp[s] / STAT_NEED), h('b', 'num', String(p.stats[s]))); return g; }
  private won(i: number) { return ROSTER[i].id in this.save.trophies; }
  private seasonWins(s: number) { let n = 0; for (let i = s * PER_SEASON; i < (s + 1) * PER_SEASON; i++) n += +this.won(i); return n; }
  private seasonOpen(s: number): boolean { return s === 0 || (this.seasonOpen(s - 1) && this.seasonWins(s - 1) === PER_SEASON); }
  /** Öppen om djuret före är slaget, eller om man redan kommit längre i samma tema. */
  private isOpen(i: number) { const s = Math.floor(i / PER_SEASON); if (this.won(i)) return true; if (!this.seasonOpen(s)) return false; if (i % PER_SEASON === 0) return true; for (let k = i - 1; k < (s + 1) * PER_SEASON; k++) if (this.won(k)) return true; return false; }
  private get next() { const i = ROSTER.findIndex((_, k) => !this.won(k) && this.isOpen(k)); return i < 0 ? ROSTER.length : i; }
  private get done() { return ROSTER.every((_, i) => this.won(i)); }

  home() {
    this.phase = 'menu'; this.setMode('solo'); this.trainees = [0]; this.clearActors(); const n = this.next, a = ROSTER[Math.min(n, ROSTER.length - 1)];
    this.jungle.show('camp'); this.jungle.setMood(a.mood); this.sound.intensity = 0;
    this.campActors(); this.look(1.1, 1.12, 7.4);
    const go = (f: () => void) => () => { this.sound.click(); f(); };
    const won = ROSTER.filter((_, i) => this.won(i)).length;
    this.show(h('div', 'screen home', h('h1', '', 'Tuggy', h('small', '', this.done ? 'Världens starkaste' : `Tema ${a.season + 1}: ${SEASONS[a.season].name}`)),
      h('div', 'modes',
        button('mode main', go(() => { this.setMode('solo'); this.ladder(); }), h('b', '', 'Dra mot djuren'), h('span', '', n < ROSTER.length ? `Nästa motståndare: ${a.the}` : 'Alla besegrade. Försvara dina troféer.'), h('em', '', '1 spelare')),
        button('mode', go(() => { this.setMode('coop'); this.ladder(); }), h('b', '', 'Dra tillsammans'), h('span', '', 'Två i samma rep mot djuren'), h('em', '', '2 spelare')),
        h('div', 'duo',
          button('mode', go(() => { this.setMode('duel'); this.duelSetup(); }), h('b', '', 'Duell'), h('span', '', '2 spelare, mot varann')),
          button('mode', go(() => { this.setMode('cpu'); this.duelSetup(); }), h('b', '', 'Mot datorn'), h('span', '', '1 spelare'))),
        h('div', 'duo trio',
          button('mode', go(() => this.gym()), h('b', '', 'Träna'), h('span', '', 'Bli starkare')),
          button('mode', go(() => this.wardrobe(0)), h('b', '', 'Garderob'), h('span', '', 'Byt stil')),
          button('mode', go(() => this.trophies()), h('b', '', 'Troféer'), h('span', '', `${won} av ${ROSTER.length}`)))),
      this.corner(), h('div', 'profiles', this.profileCard(0), this.profileCard(1))));
  }
  private setMode(m: Mode) { this.mode = m; }

  ladder(season?: number) {
    this.phase = 'menu'; const co = this.mode === 'coop', ps = co ? this.save.players : [this.save.players[0]], n = this.next, sea = season ?? ROSTER[Math.min(n, ROSTER.length - 1)].season, S = SEASONS[sea], open = this.seasonOpen(sea);
    const force = ps.reduce((s, p) => s + powerOf(p), 0) / (co ? COOP_FACTOR : 1);
    if (n < ROSTER.length) void forge([animalDef(ROSTER[n].id)], true); this.jungle.setMood(S.moods[0]);
    const grid = h('div', 'ladder');
    for (let i = sea * PER_SEASON; i < (sea + 1) * PER_SEASON; i++) {
      const a = ROSTER[i], lock = !this.isOpen(i), q = force / a.ai.strength, [c, t] = q > 1.35 ? ['easy', 'Lätt'] : q > .92 ? ['even', 'Jämnt'] : ['hard', 'Svårt'], best = this.save.trophies[a.id];
      const img = h('img'); img.src = `thumbs/${a.id}.webp`; img.alt = ''; img.loading = 'lazy';
      const b = button(`beast${lock ? ' locked' : ''}${i === n ? ' next' : ''}`, () => { this.sound.click(); void this.startMatch(i); }, img, h('b', '', lock ? '???' : a.name), lock ? h('span', '', i % PER_SEASON ? 'Slå den före först' : 'Låst') : h('span', '', `Kraft ${fmt(a.ai.strength)}. `, h('span', `odds ${c}`, t)), best !== undefined && h('i', 'won', `${best.toFixed(1).replace('.', ',')} s`));
      b.disabled = lock; grid.append(b);
    }
    this.show(h('div', 'screen sheet', this.corner(() => this.home()), this.seasonTabs(sea, s => this.ladder(s)),
      h('header', '', h('div', '', h('h2', '', S.name), h('p', '', open ? `${S.intro} ${co ? 'Er' : 'Din'} dragkraft är ${fmt(force)}. Är det för svårt? Träna först.` : `Slå alla 24 i ${SEASONS[sea - 1].short} för att öppna porten hit.`))),
      grid, h('div', 'foot', button('btn', () => { this.sound.click(); this.gym(); }, 'Träna'))));
    this.esc = () => this.home();
  }
  private seasonTabs(cur: number, go: (s: number) => void) {
    return h('div', 'seg tabs', ...SEASONS.map((S, s) => { const b = button('', () => { this.sound.click(); go(s); }, S.name, h('small', '', this.seasonOpen(s) ? `${this.seasonWins(s)} av ${PER_SEASON}` : 'Låst')); b.setAttribute('aria-pressed', String(s === cur)); return b; }));
  }

  private duelSetup() {
    this.phase = 'menu'; const cpu = this.mode === 'cpu';
    const seg = (opts: string[], cur: () => number, set: (i: number) => void) => { const s = h('div', 'seg'); const paint = () => [...s.children].forEach((c, i) => c.setAttribute('aria-pressed', String(i === cur()))); opts.forEach((o, i) => s.append(button('', () => { set(i); this.sound.click(); paint(); }, o))); paint(); return s; };
    this.show(h('div', 'screen home', h('h1', '', cpu ? 'Mot datorn' : 'Duell'),
      h('p', '', cpu ? 'Djungel-Janne har dragit rep i trettio år. Hur bra form ska han vara i?' : 'Spelare 1 drar med A och D. Spelare 2 drar med vänster- och högerpil.'),
      cpu ? seg(['Lätt', 'Normal', 'Svår'], () => this.level, i => { this.level = i; }) : seg(['Våra tränade kroppar', 'Lika starka'], () => +this.fair, i => { this.fair = !!i; }),
      h('div', 'foot', button('btn go', () => void this.startMatch(-1), 'Börja dra'), button('btn', () => { this.sound.click(); this.home(); }, 'Tillbaka')), this.corner()));
    this.score = [0, 0]; this.enter = () => void this.startMatch(-1); this.esc = () => this.home();
  }

  gym() {
    this.phase = 'menu'; this.clearActors(); this.jungle.show('gym'); this.jungle.setMood('day'); this.sound.intensity = 0; this.drills = [];
    if (this.mode === 'coop' || this.mode === 'duel') this.trainees = [0, 1];
    this.placeTrainees(null); this.look(...this.stage.view);
    const paint = () => this.gym(), who = h('div', 'seg');
    for (const [t, v] of [['Spelare 1', [0]], ['Spelare 2', [1]], ['Båda samtidigt', [0, 1]]] as [string, number[]][]) { const b = button('', () => { this.sound.click(); if (v.length < 2) this.mode = 'solo'; this.trainees = v; paint(); }, t); b.setAttribute('aria-pressed', String(String(v) === String(this.trainees))); who.append(b); }
    this.show(h('div', 'screen sheet gym', this.corner(() => this.home()), h('header', '', h('div', '', h('h2', '', 'Träna'), h('p', '', 'Varje pass ger styrka och XP. Musklerna syns på kroppen.')), who),
      h('div', 'drills', ...(['str', 'grip', 'end'] as StatId[]).map(st => h('div', 'card drillset', h('header', '', h('h3', '', STAT_INFO[st].name), h('span', '', this.trainees.map(k => this.save.players[k].stats[st]).join(' och '))), h('p', '', STAT_INFO[st].desc),
        ...DRILLS.filter(d => d.stat === st).map(d => { const best = this.trainees.map(k => this.save.players[k].best?.[d.id]); return button('drill', () => { this.sound.click(); d.id === 'run' ? this.pickSong(d) : this.startDrill(d); }, h('b', '', d.name), h('span', '', d.short), h('em', '', best.some(b => b !== undefined) ? `Rekord ${best.map(b => b === undefined ? '–' : `${Math.round(b * 100)} %`).join(' och ')}` : 'Ny')); })))),
      h('div', 'foot', button('btn go', () => { this.sound.click(); if (this.mode !== 'coop') this.mode = 'solo'; this.ladder(); }, 'Till djuren'))));
    this.esc = () => this.home();
  }

  trophies(season?: number) {
    const sea = season ?? ROSTER[Math.min(this.next, ROSTER.length - 1)].season, n = this.seasonWins(sea);
    this.phase = 'trophies'; this.clearActors(); this.jungle.show('trophies'); this.jungle.setMood(SEASONS[sea].moods[sea === 0 ? 2 : 1]); this.sound.intensity = 0;
    const el = h('div', 'screen trophies', h('header', '', h('h2', '', 'Trofésamlingen'), h('p', '', n === 0 ? `Inga troféer från ${SEASONS[sea].short} än.` : n === PER_SEASON ? `Alla ${PER_SEASON} från ${SEASONS[sea].short} är dina.` : `${n} av ${PER_SEASON} från ${SEASONS[sea].short}.`)), this.corner(() => this.home()), h('div', 'foot', button('btn go', () => { this.sound.click(); this.ladder(this.seasonOpen(sea) ? sea : undefined); }, 'Vinn fler'), this.seasonTabs(sea, s => this.trophies(s))));
    this.show(el); this.esc = () => this.home(); const my = this.ticket;
    for (let k = 0; k < PER_SEASON; k++) {
      const i = sea * PER_SEASON + k, a = ROSTER[i], def = animalDef(a.id), has = this.won(i), pos = podiumPos(k);
      void forge([def]).then(() => { if (my !== this.ticket) return; const g = statue(def, has ? this.gold : this.shade, true); this.fitStatue(g, 1.5, 1.12); g.position.add(pos); g.userData.y = g.rotation.y; this.statues.add(g); });
      const pl = h('div', `plate${has ? ' got' : ''}`, has || this.isOpen(i) ? a.name : '???'); el.append(pl); this.plates.push({ el: pl, p: pos.clone().add(new THREE.Vector3(0, -.1, .64)) });
    }
    this.look(0, 1.75, 0); const d = Math.max(8, 15.6 / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * this.cam.aspect) + 1); this.camGoal.p.set(0, 2.1 + d * .13, d);
  }
  private fitStatue(g: THREE.Group, w: number, hh: number) { g.rotation.y = Math.PI + .5; const b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3()), k = Math.min(w / s.x, hh / s.y); g.scale.setScalar(k); const c = b.getCenter(new THREE.Vector3()); g.position.set(-c.x * k, -b.min.y * k, -c.z * k); }

  // ------------------------------------------------------------ figurer
  private human(i: number) {
    const p = this.save.players[i]; let def = profileDef(p, i); const old = this.bodies[i];
    // en nyvuxen kropp byggs i bakgrunden, den gamla visas så länge
    if (!ready([def]) && old && ready([old]) && old.outfit!.hair === def.outfit!.hair) { void forge([def]); def = { ...old, outfit: def.outfit, extras: def.extras }; } else this.bodies[i] = def;
    return this.actor(def, profileScale(p));
  }
  private actor(def: CreatureDef, scale = 1) { const c = new Creature(def, scale); this.scene.add(c.root); c.onStep = p => { if (this.phase === 'pull') { this.fx.dust(p, 3, Math.min(2, def.height * .5)); if (def.height > 1.8 && !def.arms) { this.fx.shake = Math.max(this.fx.shake, .03 * def.height); this.sound.step_(); } } }; return c; }
  private clearActors() {
    this.sound.playing = true; this.sound.stopSong();
    this.ticket++; this.party = 0; const old = [...this.players, ...(this.foe ? [this.foe] : []), ...this.crowd]; old.forEach(c => c.dispose()); this.players = []; this.foe = undefined; this.crowd = []; this.statues.clear(); this.prize?.removeFromParent(); this.prize = undefined; this.sim = undefined; this.cpu = undefined;
    trimGeometry(new Set([...this.save.players.map((p, i) => profileDef(p, i).id), ...this.bodies.map(b => b?.id ?? '')]), 36);
    for (const o of this.rope.objects) o.visible = false;
  }
  /** Besegrade djur blir vänner och hejar från kanten. */
  private addCrowd(spots: [number, number][], not = '', season = -1) {
    if (this.tier >= 4) return;
    const fit = ROSTER.filter((a, i) => this.won(i) && a.id !== not && animalDef(a.id).height < 2.05), same = fit.filter(a => a.season === season), my = this.ticket;
    (same.length >= 2 ? same : fit).slice(-spots.length).forEach((a, i) => { const def = animalDef(a.id); void forge([def], true).then(() => { if (my !== this.ticket) return; const c = this.actor(def, def.height < .6 ? 1.3 : 1); c.yaw = .75; c.place(spots[i][0], spots[i][1], spots[i][0] > 0 ? -1 : 1); this.crowd.push(c); }); });
  }

  // ------------------------------------------------------------ match
  async startMatch(idx: number) {
    const S0 = this.save.players, need = [...(this.mode === 'coop' || (idx < 0 && this.mode === 'duel') ? [0, 1] : [0]).map(i => profileDef(S0[i], i)), idx < 0 ? this.rival() : animalDef(ROSTER[idx].id)];
    if (!ready(need)) { const my = ++this.ticket; this.phase = 'menu'; this.show(h('div', 'screen wait', h('p', '', idx < 0 ? 'Gör er redo …' : `${cap(ROSTER[idx].the)} är på väg …`))); await forge(need); if (my !== this.ticket) return; }
    this.beginMatch(idx);
  }
  private rival() { return humanDef(Math.min(1, muscleOf(this.save.players[0]) + [.1, .2, .35][this.level]), JANNE); }
  private beginMatch(idx: number) {
    this.clearActors(); this.fx.shake = 0; const S = this.save.players, duel = idx < 0; this.info = duel ? undefined : ROSTER[idx]; this.lastBeast = '';
    this.jungle.show('match'); this.jungle.setMood(this.info?.mood ?? ROSTER[Math.min(this.next, ROSTER.length - 1)].mood);
    const mk = (i: number) => new Puller(statsOf(S[i]));
    if (duel) {
      this.players = [this.human(0)]; let L = statsOf(S[0]), R: PullerStats;
      if (this.mode === 'duel') { R = statsOf(S[1]); if (this.fair) L = R = { power: 40, grip: 8, end: 8 }; this.foe = this.human(1); }
      else { R = { ...L, power: L.power * [.78, .98, 1.2][this.level] }; this.foe = this.actor(this.rival(), profileScale(S[0]) + .04); }
      const r = new Puller(R); this.sim = new TugSim([new Puller(L)], [r]); if (this.mode === 'cpu') this.cpu = new CpuDriver(r, [5.2, 7, 8.8][this.level], [.2, .6, 1][this.level]);
    } else {
      const co = this.mode === 'coop', a = this.info!; this.players = co ? [this.human(0), this.human(1)] : [this.human(0)]; const def = animalDef(a.id); this.foe = this.actor(def); this.foe.yaw = def.height > 3 ? .22 : .32;
      this.sim = new TugSim(co ? [mk(0), mk(1)] : [mk(0)], new Beast({ ...a.ai, strength: a.ai.strength * (co ? COOP_FACTOR : 1) }));
      this.addCrowd([[-5.2, -3], [-3.4, -3.4], [-1.4, -3.7], [.8, -4]], a.id, a.season); const nx = ROSTER[idx + 1]; if (nx) void forge([animalDef(nx.id)], true);
    }
    this.players.forEach(c => c.place(0, 0, 1)); this.foe!.place(0, 0, -1); for (const o of this.rope.objects) o.visible = true;
    this.placeTeams(); this.frameMatch(); this.buildHud(); this.phase = 'count'; this.count = 3.2; this.sound.click();
    if (this.info) this.sound.roar(this.info.voice, .35);
  }
  private placeTeams() {
    const x = this.sim!.pos, f = this.foe!, ax = f.def.anchor.p[0] * f.scale;
    this.players.forEach((c, i) => { c.root.position.x = x - HALF - c.def.anchor.p[0] * c.scale * Math.cos(c.yaw) - i * 1.2; c.root.position.z = i * -.16; });
    f.root.position.x = x + HALF + ax * Math.cos(f.yaw); f.root.position.z = f.def.arms ? 0 : -ax * Math.sin(f.yaw);
  }
  private look(x: number, y: number, d: number) { this.camGoal.l.set(x, y, 0); this.camGoal.p.set(x, y + d * .11, d); }
  private frameMatch() {
    const f = this.foe!, d = f.def, left = -HALF - 2.0 - (this.players.length - 1) * 1.2, right = HALF + (d.anchor.p[0] + d.back) * f.scale + .55, top = Math.max(2.15, d.height * f.scale), tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const dist = Math.max((right - left) / (2 * tan * this.cam.aspect) + .8, (top + .35) / .64 / (2 * tan)); const vis = dist * 2 * tan;
    this.look((left + right) / 2, vis * .5 - vis * .19, dist);
  }
  private snapCam() { this.cam.position.copy(this.camGoal.p); this.camLook.copy(this.camGoal.l); }

  private buildHud() {
    const duel = !this.info, right = this.mode === 'duel' ? NAMES[1] : this.mode === 'cpu' ? 'Djungel-Janne' : this.info!.name;
    const flag = h('i'), clock = h('div', 'clock num', String(MATCH_TIME)), call = h('div', 'call'); this.hud = { flag, clock, call };
    const left = this.mode === 'coop' ? 'Ni två' : NAMES[0];
    const el = h('div', 'screen hud', h('div', 'top', h('div', 'names', h('div', '', left, h('small', '', `Kraft ${fmt(this.sim!.left.reduce((s, p) => s + p.stats.power, 0))}`)), clock, h('div', '', right, h('small', '', duel ? (this.mode === 'duel' ? `Kraft ${fmt((this.sim!.right as Puller[])[0].stats.power)}` : ['Lätt', 'Normal', 'Svår'][this.level]) : `Kraft ${fmt((this.sim!.right as Beast).ai.strength)}, ${this.info!.size}`))), h('div', 'tug', flag)), call);
    this.panels = []; const add = (i: number, cls: string) => { const p = this.panel(i); p.el.className = `pull ${cls}`; el.append(p.el); this.panels.push(p); };
    add(0, 'left'); if (this.mode === 'coop') add(1, 'left second'); if (this.mode === 'duel') add(1, 'right');
    el.append(button('pill corner', () => this.quit(), 'Ge upp (Esc)')); this.show(el); this.esc = () => this.quit();
    if (duel && this.score[0] + this.score[1]) this.call(`${this.score[0]} – ${this.score[1]}`, '', 900);
  }
  private quit() { this.sound.click(); this.phase = 'menu'; if (this.info) { this.home(); this.setMode(this.players.length ? this.mode : 'solo'); this.ladder(); } else this.home(); }
  private panel(i: number): Panel {
    const K = KEYS[i], l = h('div', 'key', K[0]), r = h('div', 'key', K[1]), s = h('div', 'key sm', K[2]), w = h('div', 'key sm', K[3]), staI = h('i'), adrI = h('i');
    const sta = h('div', 'meter', staI, h('span', '', 'Ork')), adr = h('div', 'meter adr', adrI, h('span', '', 'Adrenalin'));
    return { el: h('div', '', h('h3', '', NAMES[i]), sta, adr, h('div', 'keys', l, r, h('div', 'gap'), s, h('div', 'lab', 'Håll emot'), w, h('div', 'lab', 'Hiv!'))), l, r, s, w, sta, adr, staI, adrI };
  }
  private callT = 0;
  private call(t: string, cls = '', ms = 1000, sub = '') { const c = this.hud.call; if (!c) return; c.className = `call pop ${cls}`; c.replaceChildren(t, ...(sub ? [h('small', '', sub)] : [])); c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; this.callT = ms / 1000; }

  private stepMatch(dt: number) {
    const sim = this.sim!, L = sim.left, f = this.foe!;
    if (this.phase === 'count') {
      const a = Math.ceil(this.count); this.count -= dt; const b = Math.ceil(this.count);
      if (a !== b && b > 0 && b <= 3) { this.call(String(b), 'big', 800); this.sound.count(); }
      if (this.count <= 0) { this.phase = 'pull'; this.call('DRA!', 'big good', 700); this.sound.count(true); }
    } else if (this.phase === 'pull') {
      L.forEach((p, i) => { p.bracing = this.isHeld(i as 0 | 1, 'brace'); }); if (this.mode === 'duel') (sim.right as Puller[])[0].bracing = this.isHeld(1, 'brace');
      this.cpu?.update(dt, L[0]); sim.update(dt); this.sound.intensity = Math.min(1, .3 + Math.abs(sim.pos) / WIN_DIST * .7);
      if (sim.right instanceof Beast) {
        const B = sim.right, key = B.state + B.left; if (key !== this.lastBeast) {
          this.lastBeast = key; const v = this.info!.voice, brace = this.mode === 'coop' ? 'Håll emot: S och ↓' : 'Håll emot: S eller ↓';
          if (B.state === 'windup' && B.left === (B.ai.repeat ?? 1)) { this.call(`${B.ai.move}!`, 'warn', 1100, brace); this.sound.roar([v[0], v[1] * .5, v[2]], .25); }
          if (B.state === 'surge') { this.sound.roar(v, .55); this.fx.roar(f.anchorW, -1); this.fx.shake = Math.max(this.fx.shake, .12 + f.def.height * .05); }
          if (B.state === 'tired') this.call(B.blocked ? 'Snyggt hållet!' : `${cap(this.info!.the)} är trött`, 'good', 900, 'Dra nu!');
        }
      }
      this.creak -= dt * (.5 + Math.abs(sim.vel) * 3); if (this.creak < 0) { this.creak = .5 + Math.random(); this.sound.creak(); }
      if (sim.winner) this.finish();
    }
    if (this.phase === 'ending') return this.stepEnding(dt);
    this.placeTeams();
    const live = this.phase === 'pull', hd = (p: Puller, dragged: boolean) => drive({ pose: 'pull', effort: live ? Math.min(1.3, p.effort) : .25, tug: p.tugPulse, brace: +p.bracing, surge: +(p.heaveT > 0), tired: 1 - p.fatigue, dragged });
    this.players.forEach((c, i) => { c.update(dt, hd(L[i], sim.vel > .03)); if (live && Math.random() < dt * 5 * L[i].effort) this.fx.sweat(c.bones.head.getWorldPosition(new THREE.Vector3())); });
    if (sim.right instanceof Beast) { const s = sim.right.state; f.update(dt, drive({ pose: 'pull', effort: live ? (s === 'tired' ? .25 : .8) : .3, surge: +(live && s === 'surge'), windup: +(live && s === 'windup'), tired: +(s === 'tired'), tug: live ? Math.max(0, Math.sin(sim.time * 7)) * .5 : 0, dragged: sim.vel < -.03 })); }
    else f.update(dt, hd(sim.right[0], sim.vel < -.03));
    for (const c of [...this.players, f]) if (c.slide && live && Math.random() < dt * 22) { const l = c.legs[Math.floor(Math.random() * c.legs.length)]; this.fx.dust(l.planted, 1, Math.min(2.2, .6 + c.def.height * .4)); }
    this.crowd.forEach(c => c.update(dt, drive({ pose: live && sim.pos < -.5 ? 'cheer' : 'idle' })));
    this.updateRope(dt, live ? .55 + .45 * Math.min(1, L.reduce((s, p) => s + p.effort, 0)) : .3);
    this.updateHud(dt);
  }
  private updateRope(dt: number, tension: number) {
    const f = this.foe!, lp = [...this.players].reverse().flatMap(c => [c.grabR.clone(), c.grabF.clone()]), rp = f.def.arms ? [f.grabR.clone(), f.grabF.clone()] : [f.anchorW.clone().add(new THREE.Vector3(.12, 0, 0)), f.anchorW.clone()];
    this.rope.update(dt, lp, rp, tension, this.sim!.pos, [true, !!f.def.arms]); this.rope.knot.visible = !f.def.arms && this.rope.mesh.visible;
  }
  private updateHud(dt: number) {
    const s = this.sim!; this.hud.flag.style.left = `${50 + (s.pos / WIN_DIST) * 48}%`; this.hud.clock.textContent = String(Math.max(0, Math.ceil(MATCH_TIME - s.time)));
    if (this.callT > 0 && (this.callT -= dt) <= 0) this.hud.call.replaceChildren();
    const ps = this.mode === 'duel' ? [s.left[0], (s.right as Puller[])[0]] : s.left;
    this.panels.forEach((q, i) => {
      const p = ps[i], k = i as 0 | 1; q.staI.style.transform = `scaleX(${p.stamina})`; q.adrI.style.transform = `scaleX(${p.adrenaline})`; q.sta.classList.toggle('low', p.stamina < .35);
      q.l.className = `key${p.last !== -1 ? ' on' : ''}${this.isHeld(k, 'l') ? ' down' : ''}`; q.r.className = `key${p.last !== 1 ? ' on' : ''}${this.isHeld(k, 'r') ? ' down' : ''}`;
      const danger = s.right instanceof Beast && (s.right.state === 'windup' || s.right.state === 'surge'); q.s.className = `key sm${p.bracing ? ' down' : ''}${danger && !p.bracing ? ' ready' : ''}`; q.w.className = `key sm${p.adrenaline >= 1 ? ' ready' : ''}`;
    });
  }
  private finish() {
    this.phase = 'ending'; this.endT = 0; const won = this.sim!.winner === 'left'; this.esc = undefined; this.sound.intensity = 0; this.splashed = false;
    const hum = !this.info; this.call(hum ? (won ? `${NAMES[0]} vinner!` : this.mode === 'duel' ? `${NAMES[1]} vinner!` : 'Janne vinner!') : won ? 'Vinst!' : 'I leran!', won || this.mode === 'duel' ? 'good' : 'bad', 2200);
  }
  private splashed = false;
  private stepEnding(dt: number) {
    this.endT += dt; const t = this.endT, won = this.sim!.winner === 'left', losers = won ? [this.foe!] : this.players, winners = won ? this.players : [this.foe!];
    if (this.callT > 0 && (this.callT -= dt) <= 0) this.hud.call.replaceChildren();
    const u = Math.min(1, t / .55), e = u * u;
    losers.forEach((c, i) => {
      const hum = !!c.def.arms, fr = hum ? .35 : (c.legs[0].rest.x - .05) * .8; const gx = c.facing > 0 ? -fr - i * .9 : fr; c.root.position.x += (gx - c.root.position.x) * Math.min(1, dt * 7 * e);
      if (hum && c.def.height < 3) { c.root.rotation.z = -1.25 * e; c.root.position.y = .28 * e + Math.sin(u * Math.PI) * .35 - Math.min(.3, Math.max(0, t - .5) * 2); } else { c.root.rotation.z = -.1 * e; c.root.position.y = -Math.min(.3, c.def.height * .14) * e; }
      if (t > .5) c.setMud(Math.min(.8, (t - .5) * 4)); c.update(dt, drive({ pose: 'lose', dragged: true }));
    });
    if (t > .5 && !this.splashed) { this.splashed = true; const s = Math.min(1.7, .7 + losers[0].def.height * .3); this.fx.mud(new THREE.Vector3(0, 0, 0), 110, s); this.sound.splash(); setTimeout(() => won ? this.sound.win() : this.mode === 'duel' ? this.sound.win() : this.sound.lose(), 350); }
    if (t > .5 && t < 2.4 && Math.random() < dt * 10) this.fx.mud(new THREE.Vector3((Math.random() - .5) * 1.4, 0, (Math.random() - .5)), 3, .4);
    winners.forEach(c => c.update(dt, drive({ pose: t > .9 ? 'win' : 'pull', effort: .3 }))); this.crowd.forEach(c => c.update(dt, drive({ pose: won ? 'cheer' : 'idle' })));
    if (t < .85) this.updateRope(dt, .1); else for (const o of this.rope.objects) o.visible = false;
    if (t > .9 && t - dt <= .9) { if (won || this.mode === 'duel') this.fx.confetti(winners[0].root.position.x); if (!won && this.info) { this.sound.roar(this.info.voice, .5); } }
    if (t > 2.7 && t - dt <= 2.7) this.result(won);
  }

  // ------------------------------------------------------------ resultat
  private gainRow(i: number, before: { level: number; xp: number }, xp: number, extra = '') {
    const p = this.save.players[i], up = p.level - before.level, b = bar(up ? 0 : before.xp / xpNeed(p.level)); setTimeout(() => { (b.firstChild as HTMLElement).style.width = `${(p.xp / xpNeed(p.level)) * 100}%`; }, 120);
    return h('div', 'gainrow', h('div', '', h('span', '', `${NAMES[i]}${extra}`), h('span', '', `+${xp} XP`)), b, h('div', up ? 'up' : '', up ? `Level ${p.level}! ${titleOf(p.level)}` : `Level ${p.level}`));
  }
  private result(won: boolean) {
    const S = this.save.players, rows: HTMLElement[] = [], idx = this.info ? ROSTER.indexOf(this.info) : -1; let ups = 0, trophy: HTMLElement | false = false, title: string, line: string; const time = this.sim!.time;
    const give = (i: number, xp: number) => { const b = { level: S[i].level, xp: S[i].xp }; ups += addXp(S[i], xp); rows.push(this.gainRow(i, b, xp)); };
    if (this.info) {
      const a = this.info, first = won && !(a.id in this.save.trophies); if (won) this.save.trophies[a.id] = Math.min(time, this.save.trophies[a.id] ?? 1e9);
      this.players.forEach((_, i) => { if (won) S[i].wins++; give(i, matchXp(idx, won, first)); });
      title = won ? 'Vinst!' : 'I leran!'; line = won ? `${cap(a.the)} blev besegrad på ${time.toFixed(1).replace('.', ',')} sekunder.` : `${a.fact} Träna och försök igen.`;
      if (first) { const im = h('img'); im.src = `thumbs/${a.id}-g.webp`; im.alt = ''; trophy = h('div', 'trophy', im, h('div', '', h('b', '', 'Ny trofé!'), `Du har vunnit ${a.the}.`)); this.dropPrize(a.id); }
    } else {
      this.score[won ? 0 : 1]++; const xp = (i: number, w: boolean) => Math.round((w ? 70 : 40) * (1 + S[i].level * .08)); give(0, xp(0, won)); if (this.mode === 'duel') give(1, xp(1, !won));
      title = won ? `${NAMES[0]} vinner` : this.mode === 'duel' ? `${NAMES[1]} vinner` : 'Janne vinner'; line = `Ställning ${this.score[0]} – ${this.score[1]}`;
    }
    this.persist(); if (ups) setTimeout(() => this.sound.level(), 500);
    const last = !!this.info && won && idx % PER_SEASON === PER_SEASON - 1 && this.seasonWins(this.info.season) === PER_SEASON, fresh = trophy !== false;
    const cont = this.info && won && idx + 1 < ROSTER.length && this.isOpen(idx + 1) && !last ? ROSTER[idx + 1] : undefined;
    const again = () => { this.sound.click(); void this.startMatch(idx); }, final = last && this.info!.season === SEASONS.length - 1, main = last && (fresh || final) ? () => { this.sound.click(); final ? this.victory() : this.seasonGate(this.info!.season + 1); } : cont ? () => { this.sound.click(); void this.startMatch(idx + 1); } : again;
    this.show(h('div', `screen result${won ? '' : ' flip'}`, h('div', 'card', h('h2', '', title), h('p', '', line), trophy, ...rows,
      h('div', 'foot', button('btn go', main, last && final ? 'Till segerfesten' : last && fresh ? `Vidare till ${SEASONS[this.info!.season + 1].short}` : cont ? `Möt ${cont.the}` : 'Dra igen'), (cont || (last && (fresh || final))) && button('btn', again, 'Dra igen'), button('btn', () => { this.sound.click(); this.gym(); }, 'Träna'), button('btn', () => { this.sound.click(); if (this.info) { const m = this.mode; this.home(); this.mode = m; this.ladder(); } else this.home(); }, this.info ? 'Motståndare' : 'Meny')))));
    // vänta lite så att spammade tangenter inte hoppar förbi resultatet
    setTimeout(() => { if (this.phase === 'ending') { this.enter = main; this.esc = () => this.home(); } }, 700);
    const f = won ? this.players[0] : this.foe!, w = won ? 0 : Math.max(0, f.def.height - 1.8); this.look(won ? -.9 : 1.9 + w * .9, 1.1 + w * .3, 8.2 + w * 2.4);
  }
  /** Porten till nästa tema. */
  private seasonGate(s: number) {
    const S = SEASONS[s], first = ROSTER[s * PER_SEASON]; this.phase = 'menu'; this.clearActors(); this.jungle.show('camp'); this.jungle.setMood(S.moods[0]); this.sound.intensity = .2; this.sound.trophy(); void forge([animalDef(first.id)], true);
    this.campActors(); this.party = 3; this.look(1.1, 1.3, 9);
    const go = () => { this.sound.click(); this.ladder(s); }; this.show(h('div', 'screen home gate', h('h1', '', S.name, h('small', '', `Tema ${s + 1} av ${SEASONS.length}`)), h('p', 'lead', SEASONS[s - 1].done), h('p', 'lead', S.intro), h('div', 'foot', button('btn go', go, 'Gå in'), button('btn', () => { this.sound.click(); this.home(); }, 'Meny')), this.corner()));
    setTimeout(() => { if (this.ui.querySelector('.lead')) { this.enter = go; this.esc = () => this.home(); } }, 700);
  }
  /** Hela spelet är klarat. */
  victory() {
    this.phase = 'menu'; this.clearActors(); this.jungle.show('camp'); this.jungle.setMood('cosmos'); this.sound.intensity = .6; this.sound.win(); setTimeout(() => this.sound.trophy(), 900);
    this.campActors(); this.party = 1e9; this.look(1.1, 1.3, 8.6); const [a, b] = this.save.players;
    this.show(h('div', 'screen home gate', h('h1', '', 'Ni klarade spelet!', h('small', '', 'Världens starkaste')), h('p', 'lead', `${SEASONS[2].done} Alla ${ROSTER.length} motståndare står nu som guldstatyer i er samling.`),
      h('p', 'lead', `Spelare 1 nådde level ${a.level} och spelare 2 level ${b.level}.`), h('div', 'foot', button('btn go', () => { this.sound.click(); this.trophies(2); }, 'Se troféerna'), button('btn', () => { this.sound.click(); this.home(); }, 'Meny')), this.corner())); this.esc = () => this.home();
  }
  private campActors() { this.players = [0, 1].map(i => this.human(i)); this.players.forEach((c, i) => { c.yaw = .95 - i * .1; c.place(1.35 + i * 1.35, i * -.35, i ? -1 : 1); }); this.addCrowd([[3.9, -2.6], [.2, -3], [5.6, -3.2], [2.2, -3.6]], '', ROSTER[Math.min(this.next, ROSTER.length - 1)].season); }

  // ------------------------------------------------------------ garderob
  wardrobe(i: number, keep = false) {
    this.phase = 'menu'; const p = this.save.players[i], o = outfitOf(p, i);
    if (!keep) { this.clearActors(); this.jungle.show('camp'); this.sound.intensity = 0; this.look(.35, 1.02, 5.2); }
    const wear = () => { const my = ++this.ticket, def = profileDef(p, i); void forge([def]).then(() => { if (my !== this.ticket) return; const t = this.players[0]?.t; this.players.forEach(c => c.dispose()); const c = this.human(i); c.yaw = 1.15; c.place(1.45, 0, 1); if (t) c.t = t; this.players = [c]; }); };
    const set = (x: Partial<Outfit>) => { p.outfit = { ...p.outfit, ...x }; this.persist(); this.sound.click(); const y = this.ui.querySelector('.closet')?.scrollTop ?? 0; this.wardrobe(i, true); this.ui.querySelector('.closet')!.scrollTop = y; };
    const row = (t: string, ...k: HTMLElement[]) => h('div', 'pick', h('span', '', t), h('div', '', ...k));
    const opts = <T,>(names: string[], vals: T[], cur: T, f: (v: T) => void) => names.map((n, k) => { const b = button('chip', () => f(vals[k]), n); b.setAttribute('aria-pressed', String(vals[k] === cur)); return b; });
    const cols = (list: number[], cur: number, f: (v: number) => void) => list.map(c => { const b = button('swatch', () => f(c)); b.style.background = c < 0 ? 'linear-gradient(135deg, #fff 46%, #d8402b 46% 54%, #fff 54%)' : `#${c.toString(16).padStart(6, '0')}`; b.setAttribute('aria-pressed', String(c === cur)); b.title = c < 0 ? 'Inget' : ''; b.setAttribute('aria-label', c < 0 ? 'Inget' : `Färg ${c.toString(16)}`); return b; });
    const C = [0xe4572e, 0xc4231d, 0xff7ab6, 0xf0b732, 0xffe14a, 0x6fb83c, 0x1f7a4a, 0x1fa3b8, 0x2b5fd0, 0x7a4fb5, 0xf4f1e6, 0x24242b];
    const badge = (m: string) => { const c = h('canvas'); c.width = c.height = 128; drawMark(c.getContext('2d')!, m, '#2a1c10'); const b = button('chip mark', () => set({ mark: m }), m === 'ingen' ? 'Inget' : c); b.setAttribute('aria-pressed', String(m === o.mark)); b.setAttribute('aria-label', m); return b; };
    const who = h('div', 'seg', ...NAMES.map((n, k) => { const b = button('', () => { this.sound.click(); this.wardrobe(k, true); }, n); b.setAttribute('aria-pressed', String(k === i)); return b; }));
    this.show(h('div', 'screen wardrobe', this.corner(() => this.home()), h('div', 'card closet', h('header', '', h('h2', '', 'Garderob'), who),
      row('Tröja', ...opts(['Linne', 'T-shirt', 'Långärmad'], [0, 1, 2] as Outfit['shirt'][], o.shirt, v => set({ shirt: v }))), row('Tröjfärg', ...cols(C, o.shirtCol, v => set({ shirtCol: v }))),
      row('Mönster', ...opts(['Slät', 'Randig', 'Prickig', 'Kamouflage', 'Band'], [0, 1, 2, 3, 4] as Outfit['pattern'][], o.pattern, v => set({ pattern: v }))), row('Märke', ...MARKS.map(badge)), row('Mönsterfärg', ...cols(C, o.patCol, v => set({ patCol: v }))),
      row('Byxor', ...cols([0x5a5436, 0x4d4a5c, 0x24242b, 0x2f4a78, 0x7a2a24, 0x2f6a45, 0xb08a4a, 0xe8e2d2], o.shorts, v => set({ shorts: v }))),
      row('Frisyr', ...opts(['Taggig', 'Tofs', 'Lång', 'Tuppkam', 'Lockig', 'Skägg'], ['taggig', 'tofs', 'lång', 'tuppkam', 'lockig', 'skägg'] as Hair[], o.hair, v => set({ hair: v }))), row('Hårfärg', ...cols([0x1d1514, 0x4a2a18, 0x7d2f16, 0xb5652a, 0xe2b85a, 0xe9e4da, 0xd8402b, 0x3a7be0, 0x6fc04a, 0xd860b4], o.hairCol, v => set({ hairCol: v }))),
      row('Hud', ...cols([0xf6cfae, 0xe9a878, 0xd18e63, 0xb0764c, 0x9c6240, 0x74452c, 0x4f2e20], o.skin, v => set({ skin: v }))), row('Pannband', ...cols([-1, 0xffd23f, 0xff7ab6, 0xe4572e, 0x1fa3b8, 0x9be564, 0xf4f1e6, 0x24242b], o.band, v => set({ band: v }))),
      h('div', 'foot', button('btn go', () => { this.sound.click(); this.home(); }, 'Klar')))));
    this.esc = () => this.home(); wear();
  }

  private dropPrize(id: string) { const g = statue(animalDef(id), this.gold); this.fitStatue(g, 1.7, 1.5); const o = new THREE.Group(); o.add(g); o.position.set(-.75, 6, 1.1); o.userData.v = 0; this.scene.add(o); this.prize = o; this.sound.trophy(); }

  // ------------------------------------------------------------ träning
  private pickSong(d: DrillInfo) {
    const list = h('div', 'modes'); SONGS.forEach(s => { const best = this.trainees.map(k => this.save.players[k].best?.[`run-${s.id}`]); list.append(button('mode', () => { this.sound.click(); this.song = s; this.startDrill(d); }, h('b', '', s.name), h('span', '', `${s.by}. ${s.level}`), h('em', '', best.some(b => b !== undefined) ? best.map(b => b === undefined ? '–' : `${Math.round(b * 100)} %`).join(' och ') : 'Ny'))); });
    this.show(h('div', 'screen home gate', h('h1', '', 'Välj låt'), h('p', 'lead', 'Fyra spår: vänster, ner, upp och höger. Spelare 1 har A, S, W och D. Spelare 2 har pilarna.'), list, h('div', 'foot', button('btn', () => { this.sound.click(); this.gym(); }, 'Tillbaka')), this.corner(() => this.gym()))); this.esc = () => this.gym();
  }
  private placeTrainees(d: DrillInfo | null) {
    this.stage.setup(d?.id ?? null, this.trainees.length); this.players.forEach(c => c.dispose()); this.players = this.trainees.map(i => this.human(i)); this.players.forEach((c, i) => this.stage.place(c, i));
  }
  private drillLook() { const [x, y, d] = this.stage.view; this.look(x, y, Math.max(d, this.stage.span / (Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * this.cam.aspect))); }
  startDrill(info: DrillInfo) {
    this.drill = info; this.placeTrainees(info); this.phase = 'drill'; this.count = 2.4; const two = this.trainees.length > 1, tall = info.id === 'run';
    this.sound.stopSong(); const seed = Math.random(); this.drills = this.trainees.map(() => { let s = Math.floor(seed * 2147483646) + 1; return tall ? new RunDrill(this.song) : info.make(() => (s = (s * 48271) % 2147483647) / 2147483647); }); this.minis = this.drills.map(() => miniCanvas(tall));
    const call = h('div', 'call'); this.hud = { call }; const el = h('div', 'screen hud', call, button('pill corner', () => { this.sound.click(); this.gym(); }, 'Avbryt (Esc)'));
    this.minis.forEach((m, i) => { if (two) m.style[i ? 'right' : 'left'] = '3vw'; else if (tall) m.style.left = 'calc(50% + 17vh)'; else { m.style.left = '50%'; m.style.transform = 'translateX(-50%)'; } el.append(m); });
    this.show(el); this.esc = () => this.gym(); this.drillLook(); this.call(info.name, '', 2000, info.how);
  }
  private stepDrill(dt: number) {
    if (this.callT > 0 && (this.callT -= dt) <= 0) this.hud.call.replaceChildren();
    if (this.count > 0) { this.count -= dt; if (this.count <= 0) { this.call('KÖR!', 'big good', 600); if (this.drill.id === 'run') this.sound.playSong(this.song); else this.sound.count(true); } }
    // trummorna ska höras, och dansspelet har egen musik
    this.sound.intensity = .5; this.sound.playing = this.drill.id !== 'drum' && this.drill.id !== 'run';
    const [a, b] = this.drills; if (a instanceof DrumDrill && b instanceof DrumDrill) { a.hold = b.round < a.round; b.hold = a.round < b.round; }
    this.drills.forEach((d, i) => { this.stage.step(d, this.players[i], i, dt, this.count <= 0); drawDrill(this.minis[i], d, NAMES[this.trainees[i]], this.drills.length > 1 && i ? ['←', '→'] : ['A', 'D']); });
    if (this.drill.id === 'climb') this.drillLook();
    if (this.drills.length && this.drills.every(d => d.done)) { this.endT += dt; if (this.endT > .9) this.drillResult(); } else this.endT = 0;
  }
  private drillResult() {
    const k = this.drill, rows: HTMLElement[] = [], sc2 = this.drills.map(d => d.score); let ups = 0;
    this.trainees.forEach((i, j) => { const p = this.save.players[i], b = { level: p.level, xp: p.xp }, sc = this.drills[j].score, g = applyTraining(p, k.stat, sc), key = k.id === 'run' ? `run-${this.song.id}` : k.id, old = p.best?.[key] ?? 0, rec = sc > old && sc > 0; if (rec) p.best = { ...p.best, [key]: sc, ...(k.id === 'run' ? { run: Math.max(sc, p.best?.run ?? 0) } : {}) }; ups += g.levelUps; const w = sc > .9 ? 'Perfekt' : sc > .65 ? 'Starkt' : sc > .35 ? 'Bra kämpat' : 'En början'; rows.push(h('div', 'gainrow', h('div', '', h('span', '', `${NAMES[i]}: ${w}`), h('span', '', `${Math.round(sc * 100)} %${rec ? ', nytt rekord!' : ''}`)), h('div', 'up', g.statUps ? `${STAT_INFO[k.stat].name} +${g.statUps} (nu ${p.stats[k.stat]})` : `${STAT_INFO[k.stat].name} ${p.statXp[k.stat]} av ${STAT_NEED}`)), this.gainRow(i, b, g.xp)); });
    this.persist(); this.phase = 'menu'; this.drills = []; this.sound.playing = true; this.sound.stopSong(); this.placeTrainees(null); this.players.forEach(c => { c.t = Math.random(); }); this.cheer = 2.4; ups ? this.sound.level() : this.sound.win(); if (ups) this.fx.confetti(this.trainees.length > 1 ? 0 : -1.5);
    const again = () => { this.sound.click(); this.startDrill(this.drill); };
    this.show(h('div', 'screen result', h('div', 'card', h('h2', '', k.id === 'run' ? this.song.name : k.name), sc2.length > 1 && h('p', '', Math.round(sc2[0] * 100) === Math.round(sc2[1] * 100) ? 'Oavgjort!' : `${NAMES[this.trainees[sc2[0] > sc2[1] ? 0 : 1]]} vann passet.`), ...rows, h('div', 'foot', button('btn go', again, 'En gång till'), k.id === 'run' && button('btn', () => { this.sound.click(); this.gym(); this.pickSong(k); }, 'Byt låt'), button('btn', () => { this.sound.click(); this.gym(); }, 'Annan övning'), button('btn', () => { this.sound.click(); if (this.mode !== 'coop') this.mode = 'solo'; this.ladder(); }, 'Till djuren'))))); this.look(this.trainees.length > 1 ? 1.4 : -.3, 1.05, 7);
    setTimeout(() => { if (this.phase === 'menu' && this.ui.querySelector('.result')) { this.enter = again; this.esc = () => this.gym(); } }, 700);
  }
  private cheer = 0;
  private resetSave() { this.save = newSave(); this.persist(); this.home(); }

  // ------------------------------------------------------------ bildruta
  private frame(now: number) { const dt = Math.min(.05, (now - this.last) / 1000 || .016); this.last = now; this.tick(dt); this.adapt(dt); }
  private slow = 0; private tier = 0;
  private get quality() { return [1, .75, .5][Math.min(2, this.tier)]; }
  /** Långsam dator: sänk först upplösningen, sedan skuggorna och till sist publiken. */
  private adapt(dt: number) {
    if (document.hidden || !document.hasFocus()) { this.slow = 0; return; }
    this.slow = Math.max(0, this.slow + (dt > 1 / 42 ? dt : -dt)); if (this.slow < 2.5 || this.tier >= 4) return;
    this.tier++; this.slow = 0; this.resize(); this.jungle.sun.castShadow = this.tier < 3; if (this.tier === 4) { this.crowd.forEach(c => c.dispose()); this.crowd = []; }
  }
  tick(dt: number) {
    if (this.phase === 'count' || this.phase === 'pull' || this.phase === 'ending') this.stepMatch(dt);
    else if (this.phase === 'drill') this.stepDrill(dt);
    else { if (this.party > 0 && this.phase === 'menu') { this.party -= dt; this.cheer = .3; if (Math.random() < dt * 1.4) this.fx.confetti(1 + Math.random() * 3); } this.cheer = Math.max(0, this.cheer - dt); for (const c of [...this.players, ...this.crowd]) c.update(dt, drive({ pose: this.cheer > 0 ? 'win' : 'idle' })); if (this.foe) this.foe.update(dt, drive()); }
    if (this.prize) { const p = this.prize; p.userData.v -= 16 * dt; p.position.y += p.userData.v * dt; if (p.position.y < 0) { p.position.y = 0; if (p.userData.v < -2) { this.fx.dust(p.position, 14, 1.3); this.fx.spark(new THREE.Vector3(p.position.x, .8, 1.2)); this.fx.shake = .25; this.sound.count(); } p.userData.v *= -.32; } p.rotation.y = Math.sin(now() * .8) * .35; if (Math.random() < dt * 5) this.fx.spark(new THREE.Vector3(p.position.x + (Math.random() - .5) * 1.2, .3 + Math.random(), 1.5), 0xfff0b0, 1); }
    this.statues.children.forEach((g, i) => { g.rotation.y = Math.PI + .5 + Math.sin(now() * .5 + i) * .12; });
    this.jungle.update(dt); this.fx.update(dt, this.renderer.domElement.height);
    const k = 1 - Math.exp(-dt * 3.2), off = this.sim && !this.ui.querySelector('.result') ? this.sim.pos * .62 : 0; const tgt = this.camGoal.p.clone(), lk = this.camGoal.l.clone(); tgt.x += off; lk.x += off; this.cam.position.lerp(tgt, k); this.camLook.lerp(lk, k);
    const s = this.fx.shake * .16, sx = (Math.random() - .5) * s, sy = (Math.random() - .5) * s; this.cam.position.x += sx; this.cam.position.y += sy; this.cam.lookAt(this.camLook); this.renderer.toneMappingExposure = this.jungle.exposure;
    this.jungle.sun.target.position.x = this.camLook.x; this.renderer.render(this.scene, this.cam); this.cam.position.x -= sx; this.cam.position.y -= sy;
    for (const { el, p } of this.plates) { const v = p.clone().project(this.cam); el.style.left = `${(v.x + 1) * 50}%`; el.style.top = `${(1 - v.y) * 50}%`; }
  }
}
const now = () => performance.now() / 1000;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
