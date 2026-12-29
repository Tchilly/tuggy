// Människan. Byggs om när musklerna växer.
import * as THREE from 'three';
import type { CreatureDef, Extra, LimbDef } from './creature';
import { dot, eye, std } from './parts';
import { C, E, furry, type V3 } from './sdf';
import { bigHead } from './animals';
import { muscleOf, type Profile } from './progress';

export interface Look { skin: number; hair: number; shirt: number; shorts: number; band: number; style: 'spiky' | 'bun' | 'bald' }
export const LOOKS: Look[] = [
  { skin: 0xe9a878, hair: 0x4a2a18, shirt: 0xe4572e, shorts: 0x5a5436, band: 0xffd23f, style: 'spiky' },
  { skin: 0x9c6240, hair: 0x1d1514, shirt: 0x1fa3b8, shorts: 0x4d4a5c, band: 0xff7ab6, style: 'bun' },
  { skin: 0xd18e63, hair: 0x7d2f16, shirt: 0x7a4fb5, shorts: 0x35402e, band: 0x9be564, style: 'bald' },
];

export function humanDef(m: number, look: Look, tag: string): CreatureDef {
  const q = Math.round(m * 20) / 20, S = [1, -1] as const;
  const g = (a: number, b: number) => a + (b - a) * q;
  const sh = g(.165, .275), arm = g(.042, .108), fore = g(.034, .08), chest = g(.105, .185), wide = g(.145, .265), waist = g(.1, .145), thigh = g(.068, .135), calf = g(.05, .092);
  const sk = look.skin, b: CreatureDef['bones'] = { body: [null, [0, .93, 0]], chest: ['body', [0, 1.1, 0]], head: ['chest', [0, 1.5, 0]] };
  const nose = new THREE.Color(sk).multiplyScalar(.92).getHex();
  const p = [E('body', [0, .92, 0], [waist * 1.02, .12, g(.135, .17)], look.shorts, .06), E('body', [0, 1.06, 0], [waist * .95, .14, g(.12, .16)], look.shirt, .06), E('chest', [0, 1.29, 0], [chest, .19, wide], look.shirt, .08),
    C('chest', [0, 1.42, 0], [.015, 1.55, 0], g(.055, .105), g(.052, .085), sk, .05),
    E('head', [.01, 1.71, 0], [.165, .185, .155], sk, .04), E('head', [.05, 1.61, 0], [.115, .1 + .012 * q, .115 + .02 * q], sk, .05), E('head', [.178, 1.665, 0], [.035, .032, .032], nose, .02)];
  const ex: Extra[] = [];
  const arms: LimbDef[] = [], legs: LimbDef[] = [];
  for (const s of S) {
    const n = s > 0 ? 'L' : 'R', ua = 'ua' + n, fa = 'fa' + n, ha = 'ha' + n, th = 'th' + n, ca = 'ca' + n, ft = 'ft' + n;
    b[ua] = ['chest', [0, 1.4, sh * s]]; b[fa] = [ua, [-.01, 1.17, (sh + .15) * s]]; b[ha] = [fa, [.03, .95, (sh + .25) * s]];
    if (q > .15) p.push(E('chest', [chest * .62, 1.34, wide * .42 * s], [.075 * q + .02, .085, wide * .42], look.shirt, .03));
    p.push(E(ua, [0, 1.39, (sh + .01) * s], [arm * 1.35, arm * 1.3, arm * 1.25], sk, .03), C(ua, [0, 1.39, sh * s], [-.01, 1.17, (sh + .15) * s], arm * .92, arm * .8, sk, .03),
      E(ua, [.012, 1.28, (sh + .078) * s], [arm * 1.12, .1, arm * 1.1], sk, .03, [-.55 * s, 0, 0]),
      C(fa, [-.01, 1.17, (sh + .15) * s], [.03, .95, (sh + .25) * s], fore, fore * .72, sk, .02), E(fa, [0, 1.1, (sh + .185) * s], [fore * 1.18, .085, fore * 1.15], sk, .03, [-.4 * s, 0, 0]), E(ha, [.035, .905, (sh + .262) * s], [.058 + .014 * q, .06 + .014 * q, .046 + .012 * q], sk, .02), C(ha, [.06, .935, (sh + .245) * s], [.1 + .01 * q, .9, (sh + .24) * s], .021, .018, sk, .015));
    arms.push({ root: ua, mid: fa, end: ha, pole: [-.55, -.75, s * .55] });
    const hx = g(.085, .115), kx = g(.1, .15);
    b[th] = ['body', [0, .88, hx * s]]; b[ca] = [th, [.025, .5, kx * s]]; b[ft] = [ca, [0, .085, kx * s]];
    p.push(C(th, [0, .88, hx * s], [.025, .5, kx * s], thigh, thigh * .68, sk, .04), E(th, [.015, .74, (hx + .01) * s], [thigh * 1.1, .15, thigh * 1.06], sk, .04), C(ca, [.025, .5, kx * s], [0, .085, kx * s], calf, calf * .68, sk, .03), E(ca, [-.02, .37, kx * s], [calf * 1.15, .11, calf * 1.05], sk, .03), E(ft, [.055, .05, kx * s], [.135, .055, .065], 0x4c3322, .03), E(ft, [0, .1, kx * s], [.07, .07, .062], 0x4c3322, .03));
    legs.push({ root: th, mid: ca, end: ft, pole: [1, 0, .25 * s], phase: s > 0 ? 0 : .4 });
    p.push(E('head', [-.005, 1.68, .155 * s], [.028, .042, .02], nose, .015));
    ex.push({ bone: 'head', p: [.138, 1.715, .062 * s], make: eye(.028, [1, 0, .18 * s], 0x3f5a3c, sk, .05, false, true), blink: true });
    ex.push({ bone: 'head', p: [.158, 1.772, .062 * s], make: () => { const o = dot([.016, .011, .036], look.hair, .8)(); o.rotation.x = .22 * s; return o; } });
  }
  // hår
  const hr = look.hair;
  if (look.style !== 'bald') p.push(furry(E('head', [-.03, 1.775, 0], [.16, .145, .162], hr, .02), .1));
  if (look.style === 'spiky') for (const [x, y, z, a] of [[.08, 1.88, .05, .5], [.08, 1.89, -.05, .5], [.0, 1.92, 0, .1], [-.08, 1.89, .06, -.5], [-.08, 1.89, -.06, -.5], [-.15, 1.8, 0, -1.1], [.02, 1.9, .09, .2], [.02, 1.9, -.09, .2]] as const) p.push(furry(C('head', [x * .8, y - .06, z], [x + Math.sin(a) * .07, y + .07 * Math.cos(a), z * 1.35], .05, .012, hr, .03), .06));
  if (look.style === 'bun') p.push(furry(E('head', [-.1, 1.93, 0], [.08, .075, .08], hr, .02), .1), furry(C('head', [-.13, 1.7, 0], [-.15, 1.58, 0], .07, .04, hr, .04), .12));
  if (look.style === 'bald') p.push(furry(E('head', [.1, 1.575, 0], [.085, .07, .1], hr, .03), .1));
  ex.push({ bone: 'head', p: [-.012, 1.8, 0], make: () => { const t = new THREE.Mesh(new THREE.TorusGeometry(.158, .02, 8, 36), std(look.band, .7)); t.scale.set(look.style === 'bald' ? .92 : 1.03, look.style === 'bald' ? .86 : 1.0, 1.3); t.rotation.set(Math.PI / 2, -.1, 0); const o = new THREE.Group(); o.add(t); return o; } });
  ex.push({ bone: 'head', p: [.168, 1.6, 0], make: dot([.01, .009, .036], 0x7a2e25, .6) });
  const a: V3 = [.52, 1.06, 0];
  return bigHead({ id: `human-${tag}-${q}`, bones: b, prims: p, extras: ex, legs, arms, anchor: { bone: 'haL', p: a }, height: 1.85, back: .5, lean: .42, crouch: .25, stride: .4, res: 150, skin: .035, grain: .05, hide: 'skin', relief: .7, tufts: 2600,
    paint: (v, _n, c, bn) => { if (bn.startsWith('th')) c.lerp(new THREE.Color(look.shorts), Math.max(0, Math.min(1, (v.y - .585) / .02))); if ((bn === 'body') && v.y < 1.0) c.set(look.shorts); if (bn.startsWith('ca')) c.lerp(new THREE.Color(0xf2ead8), Math.max(0, Math.min(1, (.2 - v.y) / .015))); if (bn === 'chest' && v.y > 1.445) c.set(sk); } }, .82);
}
export const profileDef = (p: Profile, i: number) => humanDef(muscleOf(p), LOOKS[i], 'p' + i);
export const profileScale = (p: Profile) => .96 + .2 * muscleOf(p);
