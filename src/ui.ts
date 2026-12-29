// Små DOM-hjälpare och ritningen av träningspanelerna.
import { CatchDrill, ClimbDrill, DrumDrill, HangDrill, HoldDrill, JumpDrill, LiftDrill, RunDrill, StrikeDrill, type Drill } from './training';
type Child = Node | string | null | false | undefined;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k) e.append(k); return e;
}
export function button(cls: string, on: () => void, ...kids: Child[]) { const b = h('button', cls, ...kids); b.type = 'button'; b.addEventListener('click', () => { b.blur(); on(); }); return b; }
export const bar = (v: number, cls = 'bar') => { const i = h('i'); i.style.width = `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`; return h('div', cls, i); };

const DISPLAY = "'Lilita One', sans-serif", W = 460, H = 172, TW = 300, TH = 460;
/** tall = hög panel för övningen där bollarna faller. */
export function miniCanvas(tall = false) {
  // panelen växer med skärmen, och ritas lika skarpt oavsett storlek
  const c = h('canvas', 'mini'), [w, hh] = tall ? [TW, TH] : [W, H], k = tall ? Math.max(.7, innerHeight * .64 / TH) : Math.max(1, innerWidth * .27 / W), r = Math.min(4, Math.max(1, k) * Math.min(2, devicePixelRatio));
  c.width = Math.round(w * r); c.height = Math.round(hh * r); if (tall) c.style.height = '64vh'; else c.style.width = `min(max(${W}px, 27vw), 44vw)`;
  c.getContext('2d')!.scale(r, r); return c;
}
const rr = (c: CanvasRenderingContext2D, x: number, y: number, w: number, hh: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, hh, r); c.fill(); };
const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, f = '#f4e7c8', a: CanvasTextAlign = 'center') => { c.font = `${size}px ${DISPLAY}`; c.textAlign = a; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(s, x, y); };

export function drawDrill(cv: HTMLCanvasElement, d: Drill, name: string, keys: [string, string]) {
  const c = cv.getContext('2d')!; if (d instanceof RunDrill) return drawRun(c, d, name, keys);
  c.clearRect(0, 0, W, H); rr(c, 0, 0, W, H, 16, 'rgba(20,33,15,.88)');
  text(c, name, 18, 22, 18, '#f4e7c8', 'left'); const key = (k: string, x: number, y: number, on: boolean, s = 54) => { rr(c, x, y, s, s, 10, on ? '#fff' : '#8f8465'); text(c, k, x + s / 2, y + s / 2 + 1, s * .46, '#2a1c10'); };
  const rounds = d instanceof StrikeDrill || d instanceof DrumDrill; text(c, rounds ? `${Math.min(d.duration, d.round + 1)} av ${d.duration}` : `${Math.max(0, Math.ceil(d.duration - d.time))} s`, W - 18, 22, 18, '#dfb873', 'right');
  if (d instanceof StrikeDrill) {
    const x0 = 24, w = W - 48, g = c.createLinearGradient(x0, 0, x0 + w, 0); for (const [p, k] of [[0, '#5a2a1c'], [.28, '#d8402b'], [.4, '#f0b732'], [.47, '#8fd04a'], [.53, '#8fd04a'], [.6, '#f0b732'], [.72, '#d8402b'], [1, '#5a2a1c']] as const) g.addColorStop(p, k);
    c.fillStyle = g; c.beginPath(); c.roundRect(x0, 52, w, 40, 12); c.fill(); const mx = x0 + w * (d.x + 1) / 2; rr(c, mx - 6, 42, 12, 60, 6, '#fff');
    if (d.state === 'slag' && d.t > .16) text(c, d.last > .93 ? 'Pling! Full träff' : d.last > .7 ? 'Bra slag' : d.last > .35 ? 'Lite snett' : 'Miss', W / 2, 134, 27, d.last > .7 ? '#b9ec6d' : '#ffb08a'); else { key(keys[0], W / 2 - 62, 110, true, 50); key(keys[1], W / 2 + 12, 110, true, 50); }
    d.hits.forEach((p, i) => { c.fillStyle = p > .93 ? '#f0b732' : p > .7 ? '#8fd04a' : p > .35 ? '#c98a4a' : '#6b5a48'; c.beginPath(); c.arc(28 + (i % 4) * 22, 122 + Math.floor(i / 4) * 24, 8, 0, 7); c.fill(); });
  } else if (d instanceof HoldDrill) {
    const x0 = 24, w = W - 48; rr(c, x0, 48, w, 42, 12, '#0c150a'); rr(c, x0 + w * (d.goal - d.half), 48, w * d.half * 2, 42, 10, d.ok ? '#8fd04a' : '#4f7a34'); rr(c, x0 + w * d.level - 6, 40, 12, 58, 6, d.pulse > .4 ? '#ffd968' : '#fff');
    key(keys[0], 24, 108, d.last !== -1); key(keys[1], 86, 108, d.last !== 1); text(c, d.time < d.warm ? 'Hitta fältet' : d.ok ? 'Perfekt, håll kvar' : d.level > d.goal ? 'Lugnare!' : 'Fortare!', W - 22, 136, 23, d.ok ? '#b9ec6d' : '#ffd38a', 'right');
  } else if (d instanceof ClimbDrill) {
    d.queue.slice(0, 7).forEach((q, i) => { const s = i ? 44 : 66, x = i ? 104 + (i - 1) * 55 : 22, y = i ? 58 : 47; c.globalAlpha = i ? 1 - i * .11 : 1; rr(c, x, y, s, s, 11, d.slip > 0 && !i ? '#6b5a48' : q < 0 ? '#e4572e' : '#1fa3b8'); text(c, keys[q < 0 ? 0 : 1], x + s / 2, y + s / 2 + 1, s * .5, '#fff'); }); c.globalAlpha = 1;
    rr(c, 22, 132, W - 44, 18, 9, '#0c150a'); rr(c, 22, 132, Math.max(18, (W - 44) * d.steps / d.top), 18, 9, '#8fd04a'); if (d.slip > 0) text(c, 'Halk!', W / 2, 141, 17, '#ffb08a'); else if (d.combo > 5) text(c, `${d.combo} i rad`, W / 2, 22, 18, '#b9ec6d');
  } else if (d instanceof CatchDrill) {
    key(keys[0], 24, 82, d.lane > -1); key(keys[1], W - 78, 82, d.lane < 1); text(c, `${d.caught}`, W / 2, 92, 58, d.time - d.last.t < .3 ? (d.last.good ? '#b9ec6d' : '#ff8565') : '#f4e7c8'); text(c, d.ouch ? `frukter, ${d.ouch} stick` : 'frukter', W / 2, 140, 19, '#cbd6b4');
  } else if (d instanceof JumpDrill) {
    key(keys[0], 24, 70, d.duck > 0 || !d.air); key(keys[1], W - 78, 70, !d.air); text(c, 'Ducka', 51, 142, 18); text(c, 'Hoppa', W - 51, 142, 18); const n = d.hurdles.find(q => !q.state), soon = n && n.t - d.time < .75; text(c, soon ? (n.high ? 'Ducka!' : 'Hoppa!') : `${d.clean} av ${d.hurdles.length}`, W / 2, 88, soon ? 36 : 32, soon ? '#ffd968' : d.hurt ? '#ff8565' : '#f4e7c8'); if (soon) text(c, `${d.clean} av ${d.hurdles.length}`, W / 2, 130, 18, '#cbd6b4');
  } else if (d instanceof DrumDrill) {
    const lit = d.time - d.beat.t < .2, col = ['#e4572e', '#1fa3b8']; [0, 1].forEach(i => { const on = lit && (d.beat.d < 0 ? 0 : 1) === i, x = i ? W - 62 : 62; c.fillStyle = on ? '#fff' : col[i]; c.globalAlpha = d.state === 'spela' || on ? 1 : .5; c.beginPath(); c.arc(x, 100, on ? 40 : 36, 0, 7); c.fill(); text(c, keys[i], x, 101, 30, on ? '#2a1c10' : '#fff'); c.globalAlpha = 1; });
    text(c, d.verdict > 0 ? 'Rätt!' : d.verdict < 0 ? 'Fel slag' : d.state === 'spela' ? 'Din tur' : 'Lyssna', W / 2, 84, 30, d.verdict > 0 ? '#b9ec6d' : d.verdict < 0 ? '#ff8565' : d.state === 'spela' ? '#ffd968' : '#f4e7c8');
    d.seq.forEach((_, i) => { c.fillStyle = d.verdict ? '#6b5a48' : i < d.at ? (d.state === 'spela' ? '#8fd04a' : '#f0b732') : '#0c150a'; c.beginPath(); c.arc(W / 2 + (i - (d.seq.length - 1) / 2) * 26, 126, 9, 0, 7); c.fill(); });
  } else if (d instanceof LiftDrill) {
    rr(c, 18, 46, W - 36, 34, 17, '#0c150a'); if (d.lift > .02) rr(c, 18, 46, Math.max(34, (W - 36) * d.lift), 34, 17, d.pulse > .4 ? '#ffd968' : '#f0b732');
    const nx = d.last === -1 ? 1 : 0; keys.forEach((k, i) => { const on = d.last === 0 || i === nx; rr(c, 18 + i * 64, 100, 54, 54, 10, on ? '#fff' : '#8f8465'); text(c, k, 45 + i * 64, 128, 25, '#2a1c10'); });
    text(c, `${d.reps} lyft`, W - 20, 128, 38 + d.repFlash * 12, d.repFlash ? '#b9ec6d' : '#f4e7c8', 'right');
  } else if (d instanceof HangDrill) {
    const x0 = 30, w = W - 60; const g = c.createLinearGradient(x0, 0, x0 + w, 0); for (const [p, k] of [[0, '#d8402b'], [.25, '#f0b732'], [.42, '#7fb53f'], [.58, '#7fb53f'], [.75, '#f0b732'], [1, '#d8402b']] as const) g.addColorStop(p, k);
    c.fillStyle = g; c.beginPath(); c.roundRect(x0, 62, w, 30, 15); c.fill(); const mx = x0 + w * (d.x + 1) / 2; rr(c, mx - 7, 50, 14, 54, 7, '#fff');
    const push = d.x + d.v * .4; keys.forEach((k, i) => { const on = i ? push < -.12 : push > .12; rr(c, i ? W - 84 : 30, 112, 54, 48, 10, on ? '#fff' : '#8f8465'); text(c, k, i ? W - 57 : 57, 137, 24, '#2a1c10'); }); text(c, d.fell ? 'Tappade greppet!' : 'Håll dig i mitten', W / 2, 137, 21);
  }
}

const LANE = ['#e4572e', '#f0b732', '#7fbf3a', '#1fa3b8'], TURN = [Math.PI, Math.PI / 2, -Math.PI / 2, 0];
function arrow(c: CanvasRenderingContext2D, x: number, y: number, lane: number, r: number, fill: string, line = '') {
  c.save(); c.translate(x, y); c.rotate(TURN[lane]); c.beginPath(); for (const [a, b] of [[1, 0], [.1, -.95], [.1, -.42], [-.9, -.42], [-.9, .42], [.1, .42], [.1, .95]]) c.lineTo(a * r, b * r); c.closePath(); c.lineJoin = 'round';
  if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = 4; c.stroke(); } c.restore();
}
/** Dansspelet: pilar faller i fyra spår ner mot ringarna. */
function drawRun(c: CanvasRenderingContext2D, d: RunDrill, name: string, two: [string, string]) {
  const keys = two[0] === 'A' ? ['A', 'S', 'W', 'D'] : ['←', '↓', '↑', '→'], top = 66, ring = TH - 98, speed = d.song.level === 'Lätt' ? 175 : d.song.level === 'Medel' ? 205 : 240, X = [48, 116, 184, 252];
  c.clearRect(0, 0, TW, TH); rr(c, 0, 0, TW, TH, 16, 'rgba(20,33,15,.88)');
  text(c, name, 16, 22, 18, '#f4e7c8', 'left'); text(c, `${Math.max(0, Math.ceil(d.duration - d.time))} s`, TW - 16, 22, 18, '#dfb873', 'right'); text(c, d.combo > 3 ? `${d.combo} i rad` : d.song.name, TW / 2, 48, 17, d.combo > 3 ? '#b9ec6d' : '#cbd6b4');
  const since = d.time - d.last.t;
  X.forEach((x, i) => { const hot = since < .13 && d.last.lane === i; rr(c, x - 31, top, 62, ring + 36 - top, 12, hot && d.last.q ? '#26401b' : '#0c150a'); rr(c, x - 24, TH - 56, 48, 44, 9, hot ? '#fff' : '#8f8465'); text(c, keys[i], x, TH - 33, 22, '#2a1c10'); arrow(c, x, ring, i, hot ? 27 : 24, hot && d.last.q ? 'rgba(185,236,109,.45)' : '', hot ? (d.last.q ? '#b9ec6d' : '#ff8565') : '#dfb873'); });
  c.save(); c.beginPath(); c.rect(0, top, TW, ring + 36 - top); c.clip();
  for (const b of d.beats) { const y = ring - (b.t - d.time) * speed; if (b.hit > 0 || y < top - 30 || y > ring + 66) continue; arrow(c, X[b.lane], y, b.lane, 22, b.hit < 0 ? '#5a5242' : LANE[b.lane]); }
  c.restore(); if (since < .4 && d.last.q) text(c, d.last.q > 1 ? 'Perfekt!' : 'Bra', TW / 2, ring - 62, 25, d.last.q > 1 ? '#ffd968' : '#f4e7c8');
}
