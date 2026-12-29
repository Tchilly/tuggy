// Människan: kroppen byggs om när musklerna växer, kläder och färger målas i shadern.
import * as THREE from 'three';
import { bigHead } from './anatomy';
import type { CreatureDef, Extra, LimbDef } from './creature';
import { dot, eye, std } from './parts';
import { muscleOf, type Profile } from './progress';
import { C, E, furry, type Prim, type V3 } from './sdf';

export type Hair = 'taggig' | 'tofs' | 'lång' | 'tuppkam' | 'lockig' | 'skägg';
export interface Outfit { skin: number; hair: Hair; hairCol: number; band: number; shirt: 0 | 1 | 2; pattern: 0 | 1 | 2 | 3 | 4; mark: string; shirtCol: number; patCol: number; shorts: number }
export const DEFAULT_OUTFITS: [Outfit, Outfit] = [
  { skin: 0xe9a878, hair: 'taggig', hairCol: 0x4a2a18, band: 0xffd23f, shirt: 0, pattern: 0, mark: 'ingen', shirtCol: 0xe4572e, patCol: 0xffe9b8, shorts: 0x5a5436 },
  { skin: 0x9c6240, hair: 'tofs', hairCol: 0x1d1514, band: 0xff7ab6, shirt: 0, pattern: 0, mark: 'ingen', shirtCol: 0x1fa3b8, patCol: 0xf4f7e0, shorts: 0x4d4a5c },
];
export const JANNE: Outfit = { skin: 0xd18e63, hair: 'skägg', hairCol: 0x7d2f16, band: 0x9be564, shirt: 0, pattern: 1, mark: 'ingen', shirtCol: 0x7a4fb5, patCol: 0x5a3590, shorts: 0x35402e };
export const outfitOf = (p: Profile, i: number): Outfit => ({ ...DEFAULT_OUTFITS[i], ...p.outfit });

export const MARKS = ['ingen', 'stjärna', 'blixt', 'hjärta', 'tass', 'krona', '1', '7', '10'];
const marks = new Map<string, THREE.Texture>();
/** Märket på bröstet, ritat vitt på svart. */
export function markTexture(name: string): THREE.Texture {
  let t = marks.get(name); if (t) return t;
  const c = document.createElement('canvas'); c.width = c.height = 128; drawMark(c.getContext('2d')!, name, '#fff', '#000'); t = new THREE.CanvasTexture(c); t.anisotropy = 4; marks.set(name, t); return t;
}
export function drawMark(x: CanvasRenderingContext2D, name: string, ink: string, back?: string) {
  if (back) { x.fillStyle = back; x.fillRect(0, 0, 128, 128); } x.fillStyle = ink; x.beginPath();
  if (name === 'stjärna') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 23 : 54; x.lineTo(64 + Math.cos(a) * r, 68 + Math.sin(a) * r); } x.fill(); }
  else if (name === 'blixt') { for (const [a, b] of [[74, 8], [28, 72], [58, 72], [48, 120], [100, 50], [68, 50], [90, 8]]) x.lineTo(a, b); x.fill(); }
  else if (name === 'hjärta') { x.moveTo(64, 112); x.bezierCurveTo(-14, 58, 26, -4, 64, 36); x.bezierCurveTo(102, -4, 142, 58, 64, 112); x.fill(); }
  else if (name === 'tass') { x.ellipse(64, 84, 30, 24, 0, 0, 7); x.fill(); for (const [a, b] of [[24, 54], [48, 28], [80, 28], [104, 54]]) { x.beginPath(); x.ellipse(a, b, 12, 16, (a - 64) / 90, 0, 7); x.fill(); } }
  else if (name === 'krona') { for (const [a, b] of [[16, 100], [10, 36], [40, 66], [64, 20], [88, 66], [118, 36], [112, 100]]) x.lineTo(a, b); x.fill(); }
  else if (name !== 'ingen') { x.font = `900 ${name.length > 1 ? 92 : 112}px "Lilita One", Impact, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, 64, 70); }
}

const part = (n: 0 | 1 | 2 | 3, ...ps: Prim[]) => ps.map(p => ({ ...p, part: n }));
const W = 0xffffff;
/** Kroppens form beror bara på muskler och frisyr, så att klädbyten går direkt. */
export function humanDef(m: number, o: Outfit): CreatureDef {
  const q = Math.round(m * 20) / 20, S = [1, -1] as const, g = (a: number, b: number) => a + (b - a) * q;
  const sh = g(.165, .275), arm = g(.042, .108), fore = g(.034, .08), chest = g(.105, .185), wide = g(.145, .265), waist = g(.1, .145), thigh = g(.068, .135), calf = g(.05, .092);
  const b: CreatureDef['bones'] = { body: [null, [0, .93, 0]], chest: ['body', [0, 1.1, 0]], head: ['chest', [0, 1.5, 0]] };
  const p: Prim[] = [...part(0, E('body', [0, .92, 0], [waist * 1.02, .12, g(.135, .17)], W, .06), E('body', [0, 1.06, 0], [waist * .95, .14, g(.12, .16)], W, .06), E('chest', [0, 1.29, 0], [chest, .19, wide], W, .08)),
    C('chest', [0, 1.42, 0], [.015, 1.55, 0], g(.055, .105), g(.052, .085), W, .05),
    E('head', [.01, 1.71, 0], [.165, .185, .155], W, .04), E('head', [.05, 1.61, 0], [.115, .1 + .012 * q, .115 + .02 * q], W, .05), E('head', [.178, 1.665, 0], [.035, .032, .032], 0xf2ecea, .02)];
  const ex: Extra[] = [], arms: LimbDef[] = [], legs: LimbDef[] = [], lid = o.skin;
  for (const s of S) {
    const n = s > 0 ? 'L' : 'R', ua = 'ua' + n, fa = 'fa' + n, ha = 'ha' + n, th = 'th' + n, ca = 'ca' + n, ft = 'ft' + n;
    b[ua] = ['chest', [0, 1.4, sh * s]]; b[fa] = [ua, [-.01, 1.17, (sh + .15) * s]]; b[ha] = [fa, [.03, .95, (sh + .25) * s]];
    if (q > .15) p.push(...part(0, E('chest', [chest * .62, 1.34, wide * .42 * s], [.075 * q + .02, .085, wide * .42], W, .03)));
    p.push(...part(1, E(ua, [0, 1.39, (sh + .01) * s], [arm * 1.35, arm * 1.3, arm * 1.25], W, .03), C(ua, [0, 1.39, sh * s], [-.01, 1.17, (sh + .15) * s], arm * .92, arm * .8, W, .03),
      E(ua, [.012, 1.28, (sh + .078) * s], [arm * 1.12, .1, arm * 1.1], W, .03, [-.55 * s, 0, 0]),
      C(fa, [-.01, 1.17, (sh + .15) * s], [.03, .95, (sh + .25) * s], fore, fore * .72, W, .02), E(fa, [0, 1.1, (sh + .185) * s], [fore * 1.18, .085, fore * 1.15], W, .03, [-.4 * s, 0, 0]),
      E(ha, [.035, .905, (sh + .262) * s], [.058 + .014 * q, .06 + .014 * q, .046 + .012 * q], W, .02), C(ha, [.06, .935, (sh + .245) * s], [.1 + .01 * q, .9, (sh + .24) * s], .021, .018, W, .015)));
    arms.push({ root: ua, mid: fa, end: ha, pole: [-.55, -.75, s * .55] });
    const hx = g(.085, .115), kx = g(.1, .15);
    b[th] = ['body', [0, .88, hx * s]]; b[ca] = [th, [.025, .5, kx * s]]; b[ft] = [ca, [0, .085, kx * s]];
    p.push(...part(2, C(th, [0, .88, hx * s], [.025, .5, kx * s], thigh, thigh * .68, W, .04), E(th, [.015, .74, (hx + .01) * s], [thigh * 1.1, .15, thigh * 1.06], W, .04), C(ca, [.025, .5, kx * s], [0, .085, kx * s], calf, calf * .68, W, .03), E(ca, [-.02, .37, kx * s], [calf * 1.15, .11, calf * 1.05], W, .03)),
      ...part(3, E(ft, [.055, .05, kx * s], [.135, .055, .065], W, .03), E(ft, [0, .1, kx * s], [.07, .07, .062], W, .03)));
    legs.push({ root: th, mid: ca, end: ft, pole: [1, 0, .25 * s], phase: s > 0 ? 0 : .4 });
    p.push(E('head', [-.005, 1.68, .155 * s], [.028, .042, .02], 0xf2ecea, .015));
    ex.push({ bone: 'head', p: [.138, 1.715, .062 * s], make: eye(.028, [1, 0, .18 * s], 0x3f5a3c, lid, .05, false, true), blink: true });
    ex.push({ bone: 'head', p: [.158, 1.772, .062 * s], make: () => { const e = dot([.016, .011, .036], o.hairCol, .8)(); e.rotation.x = .22 * s; return e; } });
  }
  const hair = (x: Prim, fur: number) => p.push({ ...furry(x, fur), part: 3 });
  if (o.hair !== 'skägg') hair(E('head', [-.03, 1.775, 0], [.16, .145, .162], W, .02), o.hair === 'lång' ? .16 : o.hair === 'tuppkam' ? .015 : .1);
  if (o.hair === 'taggig') for (const [x, y, z, a] of [[.08, 1.88, .05, .5], [.08, 1.89, -.05, .5], [.0, 1.92, 0, .1], [-.08, 1.89, .06, -.5], [-.08, 1.89, -.06, -.5], [-.15, 1.8, 0, -1.1], [.02, 1.9, .09, .2], [.02, 1.9, -.09, .2]] as const) hair(C('head', [x * .8, y - .06, z], [x + Math.sin(a) * .07, y + .07 * Math.cos(a), z * 1.35], .05, .012, W, .03), .06);
  if (o.hair === 'tofs') { hair(E('head', [-.1, 1.93, 0], [.08, .075, .08], W, .02), .1); hair(C('head', [-.13, 1.7, 0], [-.15, 1.58, 0], .07, .04, W, .04), .12); }
  if (o.hair === 'lång') { for (const z of [-.13, -.045, .045, .13]) hair(C('head', [-.09, 1.76, z], [-.15, 1.4, z * 1.15], .06, .035, W, .04), .16); for (const s of S) hair(C('head', [-.02, 1.78, .14 * s], [-.03, 1.5, .175 * s], .04, .025, W, .03), .13); }
  if (o.hair === 'tuppkam') for (let i = 0; i < 6; i++) { const a = -.7 + i * .42; hair(C('head', [Math.sin(-a) * .13 - .02, 1.78 + Math.cos(a) * .13, 0], [Math.sin(-a) * .24 - .03, 1.78 + Math.cos(a) * .27, 0], .042, .014, W, .03), .13); }
  if (o.hair === 'lockig') for (let i = 0; i < 22; i++) { const a = i * 2.4, u = .12 + (i / 22) * .95, r = Math.sqrt(Math.max(0, 1 - (u - .1) ** 2)); const x = -.05 + Math.cos(a) * r * .15; if (x > .1 && u < .55) continue; hair(E('head', [x, 1.74 + u * .19, Math.sin(a) * r * .17], [.062, .06, .062], W, .015), .05); }
  if (o.hair === 'skägg') hair(E('head', [.1, 1.575, 0], [.085, .07, .1], W, .03), .1);
  if (o.band >= 0) ex.push({ bone: 'head', p: [-.012, 1.8, 0], make: () => { const bald = o.hair === 'skägg', k = o.hair === 'lockig' ? 1.1 : bald ? .92 : 1.03, t = new THREE.Mesh(new THREE.TorusGeometry(.158, .02, 8, 36), std(o.band, .7)); t.scale.set(k, bald ? .86 : k * .97, 1.3); t.rotation.set(Math.PI / 2, -.1, 0); const r = new THREE.Group(); r.add(t); return r; } });
  ex.push({ bone: 'head', p: [.168, 1.6, 0], make: dot([.01, .009, .036], 0x7a2e25, .6) });
  const a: V3 = [.52, 1.06, 0];
  return bigHead({ id: `human-${o.hair}-${q}`, bones: b, prims: p, extras: ex, legs, arms, anchor: { bone: 'haL', p: a }, height: 1.85, back: .5, lean: .42, crouch: .25, stride: .4, res: 150, skin: .035, grain: .05, hide: 'skin', relief: .7, tufts: 2600, outfit: o }, .82);
}
/** Återskapar en kropp från dess id, för bakgrundsbygget. */
export function humanFromId(id: string): CreatureDef { const [, hair, m] = id.split('-'); return humanDef(+m, { ...DEFAULT_OUTFITS[0], hair: hair as Hair }); }
export const profileDef = (p: Profile, i: number) => humanDef(muscleOf(p), outfitOf(p, i));
export const profileScale = (p: Profile) => .96 + .2 * muscleOf(p);
