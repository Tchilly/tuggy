// Små DOM-hjälpare och ritningen av träningspanelerna.
import { RunDrill, LiftDrill, HangDrill, type Drill } from './training';
type Child = Node | string | null | false | undefined;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k) e.append(k); return e;
}
export function button(cls: string, on: () => void, ...kids: Child[]) { const b = h('button', cls, ...kids); b.type = 'button'; b.addEventListener('click', () => { b.blur(); on(); }); return b; }
export const bar = (v: number, cls = 'bar') => { const i = h('i'); i.style.width = `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`; return h('div', cls, i); };

const DISPLAY = "'Lilita One', sans-serif", W = 460, H = 172, TW = 220, TH = 440;
/** tall = hög panel för övningen där bollarna faller. */
export function miniCanvas(tall = false) {
  const c = h('canvas', 'mini'), r = Math.min(2, devicePixelRatio), [w, hh] = tall ? [TW, TH] : [W, H];
  c.width = w * r; c.height = hh * r; if (tall) c.style.height = `min(${TH}px, 64vh)`; else c.style.width = `min(${W}px, 44vw)`;
  c.getContext('2d')!.scale(r, r); return c;
}
const rr = (c: CanvasRenderingContext2D, x: number, y: number, w: number, hh: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, hh, r); c.fill(); };
const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, f = '#f4e7c8', a: CanvasTextAlign = 'center') => { c.font = `${size}px ${DISPLAY}`; c.textAlign = a; c.textBaseline = 'middle'; c.fillStyle = f; c.fillText(s, x, y); };

export function drawDrill(cv: HTMLCanvasElement, d: Drill, name: string, keys: [string, string]) {
  const c = cv.getContext('2d')!; if (d instanceof RunDrill) return drawRun(c, d, name, keys);
  c.clearRect(0, 0, W, H); rr(c, 0, 0, W, H, 16, 'rgba(20,33,15,.88)');
  text(c, name, 18, 22, 18, '#f4e7c8', 'left'); text(c, `${Math.max(0, Math.ceil(d.duration - d.time))} s`, W - 18, 22, 18, '#dfb873', 'right');
  if (d instanceof LiftDrill) {
    rr(c, 18, 46, W - 36, 34, 17, '#0c150a'); if (d.lift > .02) rr(c, 18, 46, Math.max(34, (W - 36) * d.lift), 34, 17, d.pulse > .4 ? '#ffd968' : '#f0b732');
    const nx = d.last === -1 ? 1 : 0; keys.forEach((k, i) => { const on = d.last === 0 || i === nx; rr(c, 18 + i * 64, 100, 54, 54, 10, on ? '#fff' : '#8f8465'); text(c, k, 45 + i * 64, 128, 25, '#2a1c10'); });
    text(c, `${d.reps} lyft`, W - 20, 128, 38 + d.repFlash * 12, d.repFlash ? '#b9ec6d' : '#f4e7c8', 'right');
  } else if (d instanceof HangDrill) {
    const x0 = 30, w = W - 60; const g = c.createLinearGradient(x0, 0, x0 + w, 0); for (const [p, k] of [[0, '#d8402b'], [.25, '#f0b732'], [.42, '#7fb53f'], [.58, '#7fb53f'], [.75, '#f0b732'], [1, '#d8402b']] as const) g.addColorStop(p, k);
    c.fillStyle = g; c.beginPath(); c.roundRect(x0, 62, w, 30, 15); c.fill(); const mx = x0 + w * (d.x + 1) / 2; rr(c, mx - 7, 50, 14, 54, 7, '#fff');
    const push = d.x + d.v * .4; keys.forEach((k, i) => { const on = i ? push < -.12 : push > .12; rr(c, i ? W - 84 : 30, 112, 54, 48, 10, on ? '#fff' : '#8f8465'); text(c, k, i ? W - 57 : 57, 137, 24, '#2a1c10'); }); text(c, d.fell ? 'Tappade greppet!' : 'Håll dig i mitten', W / 2, 137, 21);
  }
}

/** Bollarna faller i två spår, vänster och höger, ner mot varsin tangent. */
function drawRun(c: CanvasRenderingContext2D, d: RunDrill, name: string, keys: [string, string]) {
  const top = 44, ring = TH - 98, speed = 185, X = [62, TW - 62], col = ['#e4572e', '#1fa3b8'];
  c.clearRect(0, 0, TW, TH); rr(c, 0, 0, TW, TH, 16, 'rgba(20,33,15,.88)');
  text(c, name, 16, 23, 18, '#f4e7c8', 'left'); text(c, `${Math.max(0, Math.ceil(d.duration - d.time))} s`, TW - 16, 23, 18, '#dfb873', 'right');
  const since = d.time - d.last.t, next = d.beats.find(b => b.hit === 0);
  X.forEach((x, i) => {
    rr(c, x - 38, top, 76, ring + 34 - top, 14, '#0c150a');
    const on = !!next && (next.d < 0 ? 0 : 1) === i && next.t - d.time < 0.3;
    rr(c, x - 27, TH - 58, 54, 46, 10, on ? '#fff' : '#8f8465'); text(c, keys[i], x, TH - 34, 24, '#2a1c10');
  });
  c.save(); c.beginPath(); c.rect(0, top, TW, ring + 34 - top); c.clip();
  for (const b of d.beats) {
    const y = ring - (b.t - d.time) * speed; if (b.hit > 0 || y < top - 24 || y > ring + 60) continue;
    const i = b.d < 0 ? 0 : 1; c.fillStyle = b.hit < 0 ? '#5a5242' : col[i]; c.beginPath(); c.arc(X[i], y, 21, 0, 7); c.fill();
  }
  c.restore();
  X.forEach((x, i) => { const hot = since < 0.14 && d.last.q > 0 && d.last.d === (i ? 1 : -1); c.lineWidth = hot ? 7 : 4; c.strokeStyle = hot ? '#b9ec6d' : '#dfb873'; c.beginPath(); c.arc(x, ring, 26, 0, 7); c.stroke(); });
  if (d.combo > 2) text(c, `${d.combo} i rad`, TW / 2, top + 16, 17, '#b9ec6d');
}
