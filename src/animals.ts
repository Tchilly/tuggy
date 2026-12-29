// Formerna för alla 13 djur. Alla är modellerade vända mot +X, y uppåt, enhet meter.
import * as THREE from 'three';
import type { CreatureDef, Extra, LimbDef } from './creature';
import { dot, eye, horn, tooth, whiskers } from './parts';
import { C, E, cells, furry, noise3, type Prim, type V3 } from './sdf';

type Bones = CreatureDef['bones'];
const S = [1, -1] as const, L = (s: number) => (s > 0 ? 'L' : 'R');
const mix = (c: THREE.Color, h: number, t: number) => c.lerp(_c.set(h), Math.max(0, Math.min(1, t)));
const _c = new THREE.Color();
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

interface LegOpt { x: number; y: number; w: number; knee: V3; ankle: V3; r: [number, number, number]; foot: V3; col: number; footCol?: number; k?: number; pole: V3; bulk?: V3; toes?: number; toeCol?: number; claw?: number }
/** Ett par speglade ben. */
function legs(name: string, o: LegOpt, bones: Bones, prims: Prim[], limbs: LimbDef[], extras: Extra[], phase = 0) {
  for (const s of S) {
    const n = name + L(s), k = o.k ?? o.r[0] * 0.8;
    const kn: V3 = [o.knee[0], o.knee[1], o.knee[2] * s], an: V3 = [o.ankle[0], o.ankle[1], o.ankle[2] * s];
    bones[n] = ['body', [o.x, o.y, o.w * s]]; bones[n + 'k'] = [n, kn]; bones[n + 'f'] = [n + 'k', an];
    if (o.bulk) prims.push(E(n, [o.x, o.y - o.bulk[1] * 0.25, o.w * s], o.bulk, o.col, k * 1.6));
    prims.push(C(n, [o.x, o.y, o.w * s], kn, o.r[0], o.r[1], o.col, k), C(n + 'k', kn, an, o.r[1], o.r[2], o.col, k * 0.6));
    prims.push(furry(E(n + 'f', [an[0] + o.foot[0] * 0.3, Math.max(an[1] * 0.9, o.foot[1] * 0.92), an[2]], o.foot, o.footCol ?? o.col, o.r[2] * 0.5), o.footCol === undefined || o.footCol === o.col ? o.foot[1] * .5 : 0));
    limbs.push({ root: n, mid: n + 'k', end: n + 'f', pole: [o.pole[0], o.pole[1], o.pole[2] * s], phase: phase + (s > 0 ? 0 : 0.5) });
    for (let i = 0; i < (o.toes ?? 0); i++) {
      const a = (i - (o.toes! - 1) / 2) * 0.62;
      if (o.claw) prims.push(E(n + 'f', [an[0] + o.foot[0] * (0.3 + 0.72 * Math.cos(a)), o.foot[1] * 0.75, an[2] + o.foot[2] * 0.85 * Math.sin(a)], [o.foot[0] * 0.36, o.foot[1] * 0.72, o.foot[2] * 0.3], o.footCol ?? o.col, o.foot[2] * 0.12));
      extras.push({ bone: n + 'f', p: [an[0] + o.foot[0] * (0.3 + 0.88 * Math.cos(a)), o.foot[1] * 0.45, an[2] + o.foot[2] * 0.92 * Math.sin(a)], make: o.claw ? horn([[0, 0, 0], [o.claw * .6, o.claw * .12, 0], [o.claw, -o.claw * .3, 0]], o.claw * .24, 0x1f1a18) : dot([o.foot[0] * 0.2, o.foot[1] * 0.42, o.foot[2] * 0.24], o.toeCol ?? 0xe9dcc0, 0.4) });
    }
  }
}
function tail(pts: V3[], r: [number, number], col: number, bones: Bones, prims: Prim[], tip?: { r: V3; col: number }, bare = false): string[] {
  const out: string[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const n = 'tail' + i; out.push(n); bones[n] = [i ? 'tail' + (i - 1) : 'body', pts[i]];
    const f = (j: number) => r[0] + (r[1] - r[0]) * (j / (pts.length - 1));
    prims.push(C(n, pts[i], pts[i + 1], f(i), f(i + 1), col, r[0]));
    if (bare) prims[prims.length - 1].fur = 0;
  }
  if (tip) prims.push(furry(E(out.at(-1)!, pts.at(-1)!, tip.r, tip.col, r[1]), Math.max(...tip.r) * 1.1));
  return out;
}
const eyes = (x: number, y: number, z: number, r: number, look: V3, iris: number, lid: number, angry = 0.3, slit = false): Extra[] =>
  S.map(s => ({ bone: 'head', p: [x, y, z * s] as V3, make: eye(r, [look[0], look[1], look[2] * s], iris, lid, angry, slit), blink: true }));

type Raw = Omit<CreatureDef, 'grain'>;
/** Yta per djur: pälslängd, testar, storlek på slingor/veck/fjäll. */
const SURFACE: Record<string, Pick<CreatureDef, 'grain' | 'fur' | 'tufts' | 'hide' | 'relief'>> = {
  mouse: { fur: .035, grain: .05, tufts: 5200 }, frog: { grain: .045, hide: 'skin', relief: 1 }, parrot: { fur: .05, grain: .06, tufts: 3600 },
  monkey: { fur: .06, grain: .085, tufts: 6000 }, gorilla: { fur: .1, grain: .16, tufts: 7000 }, boar: { fur: .1, grain: .13, tufts: 6500 },
  jaguar: { fur: .035, grain: .085, tufts: 5000 }, lion: { fur: .045, grain: .11, tufts: 7500 }, croc: { grain: .07, hide: 'scale' },
  hippo: { grain: .3, hide: 'wrinkle', relief: .5 }, rhino: { grain: .24, hide: 'wrinkle', relief: .9 }, elephant: { grain: .36, hide: 'wrinkle', relief: .65 }, trex: { grain: .12, hide: 'scale', relief: .8 },
};
const defs: Record<string, () => Raw> = {
  mouse() {
    const g = 0x85746a, pink = 0xd9958f, b: Bones = { body: [null, [0, .2, 0]], neck: ['body', [.12, .26, 0]], head: ['neck', [.17, .29, 0]] };
    const p = [E('body', [-.07, .21, 0], [.22, .17, .16], g), E('neck', [.1, .25, 0], [.13, .12, .11], g), E('head', [.22, .31, 0], [.13, .12, .115], g, .05), C('head', [.28, .29, 0], [.38, .265, 0], .065, .03, 0x9c8b80, .05)];
    const ex: Extra[] = [{ bone: 'head', p: [.41, .272, 0], make: dot(.024, 0xe8707e) }, ...eyes(.3, .355, .074, .023, [.7, .1, .7], 0x33211c, g, -.1)];
    for (const s of S) { b['ear' + L(s)] = ['head', [.17, .4, .08 * s]]; p.push(E('ear' + L(s), [.17, .47, .12 * s], [.025, .1, .095], g, .03, [0, -.4 * s, 0]), E('ear' + L(s), [.19, .47, .122 * s], [.018, .072, .068], pink, .01, [0, -.4 * s, 0])); ex.push({ bone: 'head', p: [.37, .265, .025 * s], make: whiskers(.16, s) }, { bone: 'head', p: [.375, .232, .009 * s], make: dot([.006, .02, .008], 0xfffbf0) }); }
    const l: LimbDef[] = [];
    legs('fl', { x: .08, y: .17, w: .07, knee: [.06, .1, .09], ankle: [.1, .025, .09], r: [.05, .03, .02], foot: [.04, .02, .026], col: g, footCol: pink, pole: [-1, 0, .3] }, b, p, l, ex);
    legs('hl', { x: -.16, y: .17, w: .09, knee: [-.09, .1, .13], ankle: [-.16, .025, .13], r: [.08, .05, .024], foot: [.065, .02, .03], col: g, footCol: pink, pole: [1, .2, .3] }, b, p, l, ex, .3);
    const t = tail([[-.27, .15, 0], [-.4, .1, 0], [-.54, .09, 0], [-.68, .15, 0], [-.78, .25, 0]], [.024, .009], pink, b, p, undefined, true);
    return { id: 'mouse', bones: b, prims: p, extras: ex, legs: l, tail: t, ears: ['earL', 'earR'], anchor: { bone: 'head', p: [.38, .235, 0] }, height: .55, back: .85, lean: .2, crouch: .04, stride: .12, res: 96, skin: .02,
      paint: (q, n, c, bn) => { if (bn === 'body' || bn === 'neck') mix(c, 0xcfc2b4, ss(-.2, -.7, n.y)); void q; } };
  },
  frog() {
    const g = 0x5c7634, b: Bones = { body: [null, [0, .22, 0]], head: ['body', [.12, .28, 0]] };
    const p = [E('body', [-.06, .23, 0], [.27, .17, .2], g, .08, [0, 0, .3]), E('head', [.17, .31, 0], [.2, .13, .2], g, .1), E('head', [.21, .245, 0], [.17, .07, .17], 0xe6e39a, .03)];
    const ex: Extra[] = [];
    for (const s of S) { p.push(E('head', [.18, .43, .12 * s], [.068, .06, .058], g, .06)); ex.push({ bone: 'head', p: [.36, .345, .035 * s], make: dot(.008, 0x1d3a15) }); }
    ex.push(...eyes(.22, .45, .138, .04, [.65, .1, .75], 0xb08a2a, 0x4a6f28, 0, false));
    const l: LimbDef[] = [];
    legs('fl', { x: .13, y: .2, w: .15, knee: [.1, .13, .24], ankle: [.17, .03, .22], r: [.055, .04, .026], foot: [.085, .02, .07], col: g, footCol: 0x9a8a45, pole: [-1, 0, .8] }, b, p, l, ex);
    legs('hl', { x: -.2, y: .19, w: .15, knee: [.02, .22, .3], ankle: [-.16, .03, .3], r: [.085, .055, .03], foot: [.13, .02, .085], col: g, footCol: 0x9a8a45, pole: [1, .7, .5] }, b, p, l, ex, .3);
    return { id: 'frog', bones: b, prims: p, extras: ex, legs: l, anchor: { bone: 'head', p: [.37, .285, 0] }, height: .52, back: .4, lean: .18, crouch: .05, stride: .16, res: 84, skin: .03, bob: 2.4,
      paint: (q, n, c, bn) => { if (bn === 'body') mix(c, 0xe6e39a, ss(-.25, -.6, n.y)); if (bn !== 'head' || q.y > .3) { const [d] = cells(q.x * 9, q.y * 9, q.z * 9); if (n.y > .1) mix(c, 0x33521d, ss(.36, .28, d) * .8); } if (bn === 'head') mix(c, 0x27531c, ss(.012, .004, Math.abs(q.y - .283)) * ss(.1, .16, q.x)); } };
  },
  parrot() {
    const r = 0xc4231d, b: Bones = { body: [null, [0, .42, 0]], neck: ['body', [.04, .56, 0]], head: ['neck', [.07, .66, 0]] };
    const p = [E('body', [0, .4, 0], [.15, .22, .14], r, .08, [0, 0, -.35]), E('neck', [.05, .57, 0], [.11, .13, .105], r, .06), E('head', [.09, .69, 0], [.125, .115, .105], r, .05), furry(E('head', [.15, .69, 0], [.07, .062, .09], 0xf0e2d2, .02), .001), furry(C('head', [.2, .72, 0], [.285, .665, 0], .052, .03, 0x2a2527, .02), 0), furry(C('head', [.285, .665, 0], [.292, .605, 0], .03, .008, 0x2a2527, .02), 0), furry(C('head', [.2, .645, 0], [.25, .625, 0], .035, .016, 0x2a2527, .02), 0)];
    const ex: Extra[] = eyes(.14, .722, .085, .018, [.5, .1, .85], 0xf5d23c, r, -.1), l: LimbDef[] = [];
    for (const s of S) { const w = 'w' + L(s); b[w] = ['body', [.03, .54, .12 * s]]; p.push(E(w, [-.02, .47, .145 * s], [.1, .13, .032], r, .03, [0, 0, -.4]), E(w, [-.09, .37, .15 * s], [.1, .11, .026], 0xffc928, .01, [0, 0, -.6]), E(w, [-.18, .26, .145 * s], [.085, .17, .022], 0x1f63d1, .01, [0, 0, -.75])); }
    legs('hl', { x: 0, y: .27, w: .07, knee: [.03, .15, .08], ankle: [0, .03, .08], r: [.05, .03, .018], foot: [.075, .018, .035], col: r, footCol: 0x4a4346, pole: [1, 0, .1] }, b, p, l, ex);
    const t = tail([[-.13, .24, 0], [-.27, .13, 0], [-.45, .06, 0]], [.05, .022], 0xd8281f, b, p, { r: [.1, .02, .035], col: 0x1f63d1 });
    return { id: 'parrot', bones: b, prims: p, extras: ex, legs: l, tail: t, wings: ['wL', 'wR'], anchor: { bone: 'head', p: [.27, .645, 0] }, height: .85, back: .55, lean: .3, crouch: .04, stride: .16, res: 96, skin: .02, bob: 1.4 };
  },
  monkey: () => ape('monkey', { fur: 0x6b4527, skin: 0xb98d6c, h: 1.12, bulk: 1, tail: true }),
  gorilla: () => ape('gorilla', { fur: 0x2c2826, skin: 0x3a3433, h: 1.9, bulk: 1.55, tail: false }),
  boar() {
    const g = 0x5e4030, b: Bones = { body: [null, [0, .62, 0]], neck: ['body', [.38, .68, 0]], head: ['neck', [.52, .66, 0]], jaw: ['head', [.66, .54, 0]] };
    const p = [E('body', [.18, .68, 0], [.36, .36, .28], g, .1), E('body', [-.28, .6, 0], [.36, .3, .25], g, .1), E('neck', [.44, .68, 0], [.24, .27, .22], g, .1), E('head', [.64, .63, 0], [.22, .19, .165], g, .08), C('head', [.76, .57, 0], [.96, .5, 0], .115, .085, 0x7a5642, .06), furry(E('head', [1.02, .49, 0], [.03, .085, .09], 0xa8736a, .015), 0), C('jaw', [.7, .47, 0], [.92, .42, 0], .065, .04, 0x7a5642, .03)];
    for (let i = 0; i < 8; i++) p.push(C(i > 5 ? 'neck' : 'body', [-.3 + i * .12, .9 + Math.sin(i * .45) * .08, 0], [-.4 + i * .12, 1.03 + Math.sin(i * .45) * .1, 0], .05, .012, 0x2d1d16, .04));
    const ex: Extra[] = eyes(.79, .69, .125, .021, [.6, .1, .8], 0xb3541e, 0x4a3024, .55);
    for (const s of S) { b['ear' + L(s)] = ['head', [.55, .8, .11 * s]]; p.push(E('ear' + L(s), [.52, .88, .16 * s], [.05, .11, .06], 0x4a3024, .03, [.5 * s, 0, .4])); ex.push({ bone: 'head', p: [.9, .46, .085 * s], make: horn([[0, 0, 0], [.05, .02, .05 * s], [.06, .1, .075 * s], [.02, .17, .07 * s]], .024) }, { bone: 'head', p: [1.045, .5, .032 * s], make: dot([.01, .024, .015], 0x4a2222) }); }
    const l: LimbDef[] = [];
    legs('fl', { x: .3, y: .5, w: .17, knee: [.27, .28, .17], ankle: [.31, .06, .17], bulk: [.17, .22, .1], r: [.11, .06, .038], foot: [.065, .05, .05], col: g, footCol: 0x2a1d18, pole: [-1, 0, 0] }, b, p, l, ex);
    legs('hl', { x: -.4, y: .52, w: .16, knee: [-.33, .3, .17], ankle: [-.42, .06, .17], bulk: [.2, .22, .11], r: [.13, .06, .036], foot: [.065, .05, .05], col: g, footCol: 0x2a1d18, pole: [1, 0, 0] }, b, p, l, ex, .3);
    const t = tail([[-.62, .68, 0], [-.72, .62, 0], [-.78, .5, 0]], [.025, .012], g, b, p, { r: [.03, .06, .03], col: 0x2d1d16 });
    return { id: 'boar', bones: b, prims: p, extras: ex, legs: l, tail: t, ears: ['earL', 'earR'], jaw: 'jaw', anchor: { bone: 'head', p: [.93, .425, 0] }, height: 1.12, back: .8, lean: .14, crouch: .09, stride: .3, res: 100, skin: .04,
      paint: (q, n, c, bn) => { if (bn === 'body') { mix(c, 0x3a261d, ss(.3, .8, n.y) * .6); mix(c, 0x8a6a52, ss(-.3, -.8, n.y) * .6); } void q; } };
  },
  jaguar: () => cat('jaguar', { fur: 0xc98a3c, belly: 0xe6d6b8, s: 1, mane: false }),
  lion: () => cat('lion', { fur: 0xb98a52, belly: 0xd9c098, s: 1.32, mane: true }),
  croc() {
    const g = 0x565c38, bel = 0xd9d49a, b: Bones = { body: [null, [0, .38, 0]], neck: ['body', [.62, .4, 0]], head: ['neck', [.86, .42, 0]], jaw: ['head', [.95, .36, 0]] };
    const p = [E('body', [.1, .4, 0], [.75, .23, .36], g, .12), E('body', [-.55, .38, 0], [.45, .2, .28], g, .12), E('neck', [.7, .4, 0], [.3, .19, .25], g, .1), E('head', [1.03, .44, 0], [.27, .15, .22], g, .08), C('head', [1.2, .44, 0], [1.82, .42, 0], .12, .085, g, .06), E('head', [1.86, .47, 0], [.1, .075, .11], g, .05), C('jaw', [1.0, .3, 0], [1.8, .3, 0], .1, .06, bel, .03)];
    for (let i = 0; i < 12; i++) for (const s of S) { const x = .68 - i * .15, z = .1 * s; p.push(C('body', [x, .56 - Math.max(0, i - 7) * .022, z], [x - .05, .68 - Math.max(0, i - 7) * .025, z * 1.15], .045, .01, 0x34371f, .03)); }
    const ex: Extra[] = [];
    for (const s of S) { p.push(E('head', [1.08, .57, .11 * s], [.09, .07, .06], g, .04)); ex.push({ bone: 'head', p: [1.9, .545, .045 * s], make: dot([.02, .01, .014], 0x1c2a14) });
      for (let i = 0; i < 9; i++) { const x = 1.2 + i * .077; ex.push({ bone: 'head', p: [x, .385, (.118 - i * .0045) * s], make: tooth(.017, .075 + .02 * (i % 2)) }); if (i < 8) ex.push({ bone: 'jaw', p: [x + .038, .33, (.098 - i * .006) * s], make: tooth(.015, .065, [0, 1, 0]) }); } }
    ex.push(...eyes(1.115, .592, .13, .036, [.5, .1, .85], 0xe8c62a, 0x3c4028, .45, true));
    const l: LimbDef[] = [];
    legs('fl', { x: .48, y: .36, w: .28, knee: [.42, .25, .5], ankle: [.54, .05, .48], r: [.12, .08, .055], foot: [.12, .04, .09], col: g, pole: [-1, .3, .8], toes: 4, claw: .06 }, b, p, l, ex);
    legs('hl', { x: -.55, y: .35, w: .24, knee: [-.42, .26, .47], ankle: [-.58, .05, .46], r: [.14, .09, .055], foot: [.13, .04, .09], col: g, pole: [1, .3, .8], toes: 4, claw: .06 }, b, p, l, ex, .3);
    const t = tail([[-.85, .37, 0], [-1.2, .3, 0], [-1.55, .22, 0], [-1.9, .15, 0], [-2.25, .1, 0]], [.19, .03], g, b, p);
    t.forEach((n, i) => { for (let j = 0; j < 3; j++) { const x = -.92 - i * .35 - j * .115, y = .53 - (i + j / 3) * .087; p.push(C(n, [x, y, 0], [x - .06, y + .12 - i * .012, 0], .045, .01, 0x34371f, .03)); } });
    return { id: 'croc', bones: b, prims: p, extras: ex, legs: l, tail: t, jaw: 'jaw', anchor: { bone: 'head', p: [1.8, .355, 0] }, height: .75, back: 2.3, lean: .07, crouch: .07, stride: .34, res: 170, skin: .05,
      paint: (q, n, c, bn) => { if (bn === 'body' || bn.startsWith('tail') || bn === 'neck') { mix(c, bel, ss(-.3, -.6, n.y)); mix(c, 0x35391f, ss(.05, .3, Math.sin(q.x * 9 + noise3(q.x * 4, 1, q.z * 4) * 3)) * .5 * ss(-.2, .2, n.y)); } const [d1, d2] = cells(q.x * 15, q.y * 15, q.z * 15); mix(c, 0x1f2214, ss(.1, .02, d2 - d1) * .4); } };
  },
  hippo() {
    const g = 0x74646a, pk = 0xb98583, b: Bones = { body: [null, [0, 1.05, 0]], neck: ['body', [.8, 1.2, 0]], head: ['neck', [1.1, 1.25, 0]], jaw: ['head', [1.25, 1.0, 0]] };
    const p = [E('body', [.25, 1.1, 0], [.95, .68, .66], g, .2), E('body', [-.55, 1.08, 0], [.75, .66, .64], g, .2), E('neck', [.92, 1.22, 0], [.48, .5, .46], g, .2), E('head', [1.35, 1.32, 0], [.42, .34, .34], g, .16), E('head', [1.86, 1.2, 0], [.36, .26, .4], g, .14), E('jaw', [1.72, .9, 0], [.48, .17, .35], 0xa07a7c, .05)];
    const ex: Extra[] = eyes(1.44, 1.6, .25, .045, [.5, .1, .85], 0x4a2f22, 0x5f5056, .35);
    for (const s of S) { p.push(E('head', [1.4, 1.58, .22 * s], [.12, .11, .1], g, .06), E('head', [2.02, 1.42, .17 * s], [.1, .08, .09], g, .06)); b['ear' + L(s)] = ['head', [1.12, 1.6, .25 * s]]; p.push(E('ear' + L(s), [1.1, 1.7, .3 * s], [.05, .1, .08], pk, .04)); ex.push({ bone: 'head', p: [2.07, 1.485, .17 * s], make: dot([.04, .02, .03], 0x3a2630) }, { bone: 'jaw', p: [2.05, .98, .2 * s], make: horn([[0, 0, 0], [.03, .1, .01 * s], [.01, .21, .02 * s]], .05, 0xfff0cf) }, { bone: 'jaw', p: [2.12, .98, .07 * s], make: tooth(.035, .11, [.3, 1, 0], 0xfff0cf) }); }
    const l: LimbDef[] = [];
    legs('fl', { x: .62, y: .8, w: .4, knee: [.58, .46, .42], ankle: [.63, .12, .42], bulk: [.38, .4, .25], k: .14, r: [.28, .2, .17], foot: [.22, .12, .2], col: g, pole: [-1, 0, 0], toes: 3 }, b, p, l, ex);
    legs('hl', { x: -.8, y: .82, w: .38, knee: [-.7, .46, .42], ankle: [-.8, .12, .42], bulk: [.42, .44, .27], k: .14, r: [.3, .2, .17], foot: [.22, .12, .2], col: g, pole: [1, 0, 0], toes: 3 }, b, p, l, ex, .3);
    const t = tail([[-1.27, 1.2, 0], [-1.4, 1.05, 0], [-1.45, .85, 0]], [.06, .03], g, b, p, { r: [.04, .08, .04], col: 0x4a3a44 });
    return { id: 'hippo', bones: b, prims: p, extras: ex, legs: l, tail: t, ears: ['earL', 'earR'], jaw: 'jaw', anchor: { bone: 'head', p: [2.1, 1.02, 0] }, height: 1.85, back: 1.5, lean: .1, crouch: .14, stride: .42, res: 105, skin: .08,
      paint: (q, n, c, bn) => { if (bn !== 'jaw') mix(c, pk, ss(-.2, -.75, n.y) * .85); if (bn === 'head') mix(c, pk, ss(1.7, 2.15, q.x) * .55); void q; } };
  },
  rhino() {
    const g = 0x92918f, dk = 0x64656c, b: Bones = { body: [null, [0, 1.15, 0]], neck: ['body', [.85, 1.25, 0]], head: ['neck', [1.2, 1.15, 0]], jaw: ['head', [1.45, .82, 0]] };
    const p = [E('body', [.42, 1.28, 0], [.75, .7, .6], g, .12), E('body', [-.55, 1.16, 0], [.75, .64, .58], g, .12), E('body', [.6, 1.62, 0], [.45, .32, .3], g, .2), E('neck', [1.02, 1.24, 0], [.42, .42, .36], g, .1), E('head', [1.42, 1.1, 0], [.4, .3, .26], g, .12), C('head', [1.6, 1.02, 0], [1.98, .84, 0], .23, .18, g, .1), C('jaw', [1.55, .8, 0], [1.93, .7, 0], .13, .1, dk, .04)];
    p.push(C('head', [2.0, .98, 0], [2.14, 1.28, 0], .13, .085, 0xd8c9ac, .05), C('head', [2.14, 1.28, 0], [2.17, 1.68, 0], .085, .012, 0xe9ddc4, .03), C('head', [1.7, 1.18, 0], [1.76, 1.52, 0], .1, .015, 0xd8c9ac, .04));
    const ex: Extra[] = eyes(1.62, 1.17, .225, .03, [.5, .05, .85], 0x3b2718, dk, .6);
    for (const s of S) { b['ear' + L(s)] = ['head', [1.2, 1.38, .17 * s]]; p.push(E('ear' + L(s), [1.17, 1.53, .22 * s], [.05, .17, .08], dk, .04, [.35 * s, 0, .15])); ex.push({ bone: 'head', p: [2.1, .86, .1 * s], make: dot([.03, .035, .025], 0x3a3a40) }); }
    const l: LimbDef[] = [];
    legs('fl', { x: .7, y: .9, w: .36, knee: [.65, .5, .37], ankle: [.7, .12, .37], bulk: [.32, .42, .2], k: .1, r: [.25, .17, .145], foot: [.2, .12, .18], col: g, pole: [-1, 0, 0], toes: 3, toeCol: 0xcfc6b2 }, b, p, l, ex);
    legs('hl', { x: -.82, y: .95, w: .34, knee: [-.7, .52, .36], ankle: [-.84, .12, .36], bulk: [.4, .46, .23], k: .1, r: [.3, .18, .145], foot: [.2, .12, .18], col: g, pole: [1, 0, 0], toes: 3, toeCol: 0xcfc6b2 }, b, p, l, ex, .3);
    const t = tail([[-1.27, 1.35, 0], [-1.42, 1.15, 0], [-1.46, .85, 0]], [.05, .025], g, b, p, { r: [.04, .1, .04], col: 0x35353a });
    return { id: 'rhino', bones: b, prims: p, extras: ex, legs: l, tail: t, ears: ['earL', 'earR'], jaw: 'jaw', anchor: { bone: 'head', p: [1.98, .7, 0] }, height: 2.0, back: 1.5, lean: .1, crouch: .14, stride: .45, res: 115, skin: .07,
      // pansarveck
      paint: (q, n, c, bn) => { if (bn === 'body' || bn === 'neck') { for (const x0 of [.92, .08, -.52]) mix(c, 0x4a4b52, ss(.05, .012, Math.abs(q.x - x0 - .12 * Math.sin(q.y * 3))) * .75); mix(c, 0xa9a4a0, ss(-.4, -.9, n.y) * .5); } const [d1, d2] = cells(q.x * 8, q.y * 8, q.z * 8); mix(c, 0x55565c, ss(.08, .01, d2 - d1) * .22); } };
  },
  elephant() {
    const g = 0x9a948f, b: Bones = { body: [null, [0, 2.0, 0]], neck: ['body', [1.0, 2.45, 0]], head: ['neck', [1.3, 2.75, 0]], jaw: ['head', [1.55, 2.25, 0]] };
    const p = [E('body', [.4, 2.1, 0], [1.1, .98, .88], g, .3), E('body', [-.7, 2.05, 0], [1.0, .95, .86], g, .3), E('neck', [1.15, 2.5, 0], [.55, .62, .55], g, .25), E('head', [1.55, 2.85, 0], [.6, .66, .56], g, .2), E('head', [1.5, 3.2, 0], [.42, .32, .42], g, .2), C('jaw', [1.6, 2.25, 0], [1.95, 2.0, 0], .2, .1, g, .08)];
    const tr: V3[] = [[1.98, 2.62, 0], [2.32, 2.12, 0], [2.52, 1.62, 0], [2.78, 1.22, 0], [3.16, 1.06, 0], [3.5, 1.16, 0]], rr = [.31, .245, .2, .165, .135, .12];
    const trunk: string[] = [];
    for (let i = 0; i < 5; i++) { const n = 'tr' + i; trunk.push(n); b[n] = [i ? 'tr' + (i - 1) : 'head', tr[i]]; p.push(C(n, tr[i], tr[i + 1], rr[i], rr[i + 1], g, i ? .05 : .22)); }
    const ex: Extra[] = eyes(1.98, 2.86, .43, .05, [.6, 0, .8], 0x6b431f, 0x605b58, .2);
    for (const s of S) { const n = 'ear' + L(s); b[n] = ['head', [1.35, 3.0, .5 * s]]; p.push(E(n, [.98, 2.78, .82 * s], [.56, .72, .06], g, .06, [.12 * s, .62 * s, 0]), E(n, [.93, 2.32, .8 * s], [.34, .42, .055], g, .1, [.1 * s, .62 * s, 0]));
      ex.push({ bone: 'head', p: [1.88, 2.35, .3 * s], make: horn([[0, 0, 0], [.38, -.28, .1 * s], [.78, -.3, .14 * s], [1.08, -.08, .12 * s]], .095, 0xfff3d6) }); }
    const l: LimbDef[] = [];
    legs('fl', { x: .85, y: 1.6, w: .5, knee: [.8, .88, .5], ankle: [.85, .2, .5], bulk: [.52, .68, .33], k: .16, r: [.36, .27, .25], foot: [.3, .18, .29], col: g, pole: [-1, 0, 0], toes: 4 }, b, p, l, ex);
    legs('hl', { x: -1.05, y: 1.6, w: .48, knee: [-.94, .88, .5], ankle: [-1.05, .2, .5], bulk: [.6, .7, .36], k: .16, r: [.4, .27, .24], foot: [.3, .18, .29], col: g, pole: [1, 0, 0], toes: 4 }, b, p, l, ex, .3);
    const t = tail([[-1.66, 2.3, 0], [-1.86, 1.95, 0], [-1.92, 1.5, 0], [-1.9, 1.15, 0]], [.08, .03], g, b, p, { r: [.06, .17, .06], col: 0x35353d });
    return { id: 'elephant', bones: b, prims: p, extras: ex, legs: l, tail: t, ears: ['earL', 'earR'], jaw: 'jaw', trunk, anchor: { bone: 'tr4', p: [3.5, 1.16, 0] }, height: 3.6, back: 2.0, lean: .09, crouch: .2, stride: .6, res: 125, skin: .1,
      paint: (q, n, c, bn) => { if (bn.startsWith('ear')) mix(c, 0xb08a80, ss(.2, .7, n.x * .8 + .1) * .7); if (bn.startsWith('tr')) mix(c, 0x55504d, ss(.55, .95, Math.sin((q.x - q.y) * 26)) * .5); else { const w = noise3(q.x * 5, q.y * 12, q.z * 5); mix(c, 0x716c68, ss(.55, .8, w) * .45); } mix(c, 0xa7a3a4, ss(-.4, -.9, n.y) * .4); } };
  },
  trex() {
    const g = 0x6b6a42, dk = 0x2f3322, bel = 0xcbb27e, b: Bones = { body: [null, [0, 2.45, 0]], neck: ['body', [.95, 3.0, 0]], head: ['neck', [1.4, 3.75, 0]], jaw: ['head', [1.55, 3.55, 0]] };
    const p = [E('body', [.35, 2.6, 0], [.95, .75, .6], g, .25, [0, 0, .3]), E('body', [-.35, 2.4, 0], [.85, .68, .58], g, .25), C('neck', [.95, 3.0, 0], [1.35, 3.7, 0], .52, .42, g, .25), E('head', [1.62, 3.98, 0], [.55, .42, .4], g, .2), C('head', [1.8, 3.95, 0], [2.65, 3.85, 0], .34, .27, g, .15), C('jaw', [1.6, 3.5, 0], [2.6, 3.36, 0], .23, .16, g, .06), E('jaw', [2.1, 3.52, 0], [.55, .06, .17], 0xb8434c, .02)];
    for (let i = 0; i < 13; i++) { const u = i / 12, x = 1.35 - u * 2.4, y = 4.32 - 1.25 * ss(0, .55, u) - .15 * u; p.push(C(i < 3 ? 'neck' : 'body', [x, y - .12, 0], [x - .13, y + .16, 0], .09, .02, 0x7a3b22, .05)); }
    const ex: Extra[] = eyes(1.98, 4.18, .31, .065, [.62, 0, .78], 0xffb300, dk, .65, true);
    for (const s of S) { p.push(E('head', [1.92, 4.27, .25 * s], [.22, .1, .12], dk, .08, [0, 0, -.2])); ex.push({ bone: 'head', p: [2.86, 4.02, .1 * s], make: dot([.03, .04, .025], 0x17302a) });
      for (let i = 0; i < 9; i++) { const x = 1.88 + i * .105, z = (.29 - i * .012) * s; ex.push({ bone: 'head', p: [x, 3.72 - i * .004, z], make: tooth(.036, .16 + .06 * ((i * 7) % 3) / 2) }); if (i < 8) ex.push({ bone: 'jaw', p: [x + .03, 3.52 - i * .014, (.2 - i * .009) * s], make: tooth(.03, .12, [0, 1, 0]) }); }
      const n = 'ar' + L(s); b[n] = ['body', [1.0, 2.5, .42 * s]]; p.push(C(n, [1.0, 2.5, .42 * s], [1.12, 2.2, .5 * s], .13, .09, g, .1), C(n, [1.12, 2.2, .5 * s], [1.38, 2.18, .46 * s], .085, .05, g, .03)); for (const d of [-.5, .4]) ex.push({ bone: n, p: [1.4, 2.17, (.46 + d * .06) * s], make: tooth(.025, .12, [1, -.6, d * .3]) }); }
    const l: LimbDef[] = [];
    legs('hl', { x: -.3, y: 2.15, w: .42, knee: [.18, 1.25, .5], ankle: [-.22, .22, .5], r: [.5, .28, .19], foot: [.42, .15, .27], col: g, pole: [1, 0, .1], bulk: [.52, .74, .34], toes: 3, k: .18, claw: .3 }, b, p, l, ex);
    const t = tail([[-1.05, 2.4, 0], [-1.65, 2.35, 0], [-2.25, 2.35, 0], [-2.85, 2.45, 0], [-3.4, 2.65, 0]], [.46, .05], g, b, p);
    return { id: 'trex', bones: b, prims: p, extras: ex, legs: l, tail: t, ears: ['arL', 'arR'], jaw: 'jaw', anchor: { bone: 'head', p: [2.62, 3.6, 0] }, height: 4.5, back: 3.4, lean: .16, crouch: .25, stride: .85, res: 165, skin: .1, bob: .5, reach: .5,
      paint: (q, n, c, bn) => { const st = Math.sin(q.x * 5.5 + noise3(q.x * 2, q.y * 2, 3) * 4); if (bn !== 'jaw' && !bn.startsWith('ar')) mix(c, dk, ss(.3, .75, st) * ss(-.15, .5, n.y) * .85); if (['body', 'neck', 'jaw'].includes(bn) || bn.startsWith('tail')) mix(c, bel, ss(-.25, -.65, n.y - (bn === 'neck' ? n.x * .5 : 0))); const [d1, d2] = cells(q.x * 6, q.y * 6, q.z * 6); mix(c, 0x1d2016, ss(.1, .02, d2 - d1) * .22); } };
  },
};

function cat(id: string, o: { fur: number; belly: number; s: number; mane: boolean }): Raw {
  const g = o.fur, k = o.s, lion = o.mane, m = (v: V3): V3 => [v[0] * k, v[1] * k, v[2] * k];
  const b: Bones = { body: [null, m([0, .72, 0])], neck: ['body', m([.46, .82, 0])], head: ['neck', m([.68, .96, 0])], jaw: ['head', m([.78, .9, 0])] };
  const c = (bn: string, p: V3, r: V3, co: number, kk = .08, rot?: V3) => E(bn, m(p), m(r), co, kk * k, rot), q = (bn: string, a: V3, d: V3, r0: number, r1: number, co: number, kk = .08) => C(bn, m(a), m(d), r0 * k, r1 * k, co, kk * k);
  const p = [c('body', [.25, .73, 0], [.33, .25, .19], g), c('body', [-.12, .73, 0], [.36, .19, .16], g, .1), c('body', [-.46, .76, 0], [.25, .19, .165], g, .08), c('body', [.3, .93, 0], [.2, .07, .09], g, .08), c('body', [.42, .66, 0], [.15, .19, .15], g, .06),
    q('neck', [.4, .8, 0], [.66, .95, 0], .175, .125, g, .08),
    c('head', [.73, 1.0, 0], [.145, .125, .125], g, .05), q('head', [.78, 1.02, 0], [.95, .975, 0], .07, .046, g, .04), c('head', [.91, .935, 0], [.082, .055, .066], o.belly, .035), c('jaw', [.88, .882, 0], [.095, .035, .05], o.belly, .02)];
  const ex: Extra[] = [{ bone: 'head', p: m([.995, .975, 0]), make: dot(m([.016, .019, .032]), 0x2a1916, .35) }, ...eyes(.855 * k, 1.028 * k, .07 * k, .02 * k, [.72, .05, .68], lion ? 0xb27a1e : 0xa9a02e, g, .35)];
  for (const s of S) {
    p.push(c('head', [.94, .94, .034 * s], [.05, .042, .038], o.belly, .015), c('head', [.79, .955, .085 * s], [.075, .06, .04], g, .04), q('head', [.79, 1.075, .05 * s], [.885, 1.05, .055 * s], .026, .02, g, .025));
    p.push(c('head', [.67, 1.115, .1 * s], [.032, .055, .05], g, .03, [.35 * s, -.45 * s, 0]), c('head', [.69, 1.115, .105 * s], [.02, .036, .033], 0x4a2f25, .008, [.35 * s, -.45 * s, 0]));
    ex.push({ bone: 'head', p: m([.955, .935, .06 * s]), make: whiskers(.13 * k, s) }, { bone: 'head', p: m([.955, .915, .034 * s]), make: tooth(.009 * k, .045 * k) });
  }
  if (lion) {
    const d1 = 0x7d4a22, d2 = 0x3f2413, d3 = 0xa8692f;
    p.push(furry(c('neck', [.5, .86, 0], [.22, .31, .24], d1, .05), .2), furry(c('body', [.42, .62, 0], [.16, .24, .15], d2, .05), .22), furry(c('neck', [.62, .98, 0], [.13, .23, .2], d3, .04), .17), furry(c('head', [.64, 1.09, 0], [.09, .08, .12], d3, .03), .12));
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283, cy = Math.cos(a), cz = Math.sin(a); p.push(furry(q('neck', [.62, .96 + cy * .15, cz * .14], [.46, .86 + cy * (cy < 0 ? .4 : .27), cz * .25], .08, .035, i % 3 ? d1 : d2, .03), .2)); }
  }
  const l: LimbDef[] = [], sc = (v: LegOpt): LegOpt => ({ ...v, x: v.x * k, y: v.y * k, w: v.w * k, knee: m(v.knee), ankle: m(v.ankle), r: v.r.map(x => x * k) as V3, foot: m(v.foot), bulk: v.bulk && m(v.bulk), claw: v.claw! * k, k: v.k && v.k * k });
  legs('fl', sc({ x: .36, y: .68, w: .115, knee: [.29, .4, .135], ankle: [.36, .06, .13], r: [.1, .066, .046], foot: [.088, .046, .062], col: g, footCol: g, pole: [-1, 0, 0], bulk: [.125, .2, .075], k: .055, toes: 4, claw: .035 }), b, p, l, ex);
  legs('hl', sc({ x: -.5, y: .7, w: .11, knee: [-.35, .42, .14], ankle: [-.54, .06, .13], r: [.13, .062, .04], foot: [.09, .046, .06], col: g, footCol: g, pole: [1, 0, 0], bulk: [.17, .22, .085], k: .055, toes: 4, claw: .03 }), b, p, l, ex, .3);
  const t = tail([m([-.68, .84, 0]), m([-.88, .72, 0]), m([-1.04, .52, 0]), m([-1.22, .44, 0]), m([-1.4, .52, 0])], [.042 * k, .026 * k], g, b, p, lion ? { r: m([.07, .05, .045]), col: 0x3a2214 } : undefined);
  return { id, bones: b, prims: p, extras: ex, legs: l, tail: t, jaw: 'jaw', anchor: { bone: 'head', p: m([.93, .893, 0]) }, height: 1.2 * k, back: 1.4 * k, lean: .17, crouch: .12 * k, stride: .34 * k, res: 150, skin: .04 * k,
    paint: (v, n, co, bn) => {
      if (bn === 'body') mix(co, o.belly, ss(-.35, -.8, n.y) * .8); if (lion) { if (bn === 'body') mix(co, 0x8f5f2c, ss(.3, .9, n.y) * .4); return; }
      const face = bn === 'head' || bn === 'jaw'; if (face && v.x > .86) return;
      const f = face ? 17 : /^(fl|hl|tail)/.test(bn) ? 11 : 7.5, [d] = cells(v.x * f, v.y * f, v.z * f);
      if (n.y > -.6) { if (face || f === 11) mix(co, 0x1c120c, ss(.36, .26, d)); else { mix(co, 0x9a5a1e, ss(.4, .3, d) * .7); mix(co, 0x1c120c, ss(.22, .28, d) * ss(.5, .43, d)); } }
    } };
}

/** Apa och gorilla: två ben, långa armar som greppar repet. */
function ape(id: string, o: { fur: number; skin: number; h: number; bulk: number; tail: boolean }): Raw {
  const h = o.h, w = o.bulk, f = o.fur, sk = o.skin, big = !o.tail;
  const H = (v: V3): V3 => [v[0] * h, v[1] * h, v[2] * h];
  const b: Bones = { body: [null, H([0, .38, 0])], chest: ['body', H([.01, .52, 0])], head: ['chest', H([.06, .74, 0])], jaw: ['head', H([.1, .77, 0])] };
  const e = (bn: string, p: V3, r: V3, c: number, k = .05, rot?: V3) => E(bn, H(p), H(r), c, k * h, rot), q = (bn: string, a: V3, d: V3, r0: number, r1: number, c: number, k = .04) => C(bn, H(a), H(d), r0 * h, r1 * h, c, k * h);
  const p = [e('body', [-.01, .4, 0], [.11 * w ** .7, .11, .115 * w ** .7], f), e('body', [.02, .47, 0], [.105 * w ** .8, .1, .11 * w ** .8], f), e('chest', [.02, .6, 0], [.115 * w ** .9, .135, .125 * w], f, .06), e('chest', [-.03, .69, 0], [.09 * w, .07, .13 * w], f, .05),
    e('head', [.06, .87, 0], [.095, .1, .088], f, .03), furry(e('head', [.125, .855, 0], [.05, .06, .066], sk, .012), 0), furry(e('head', [.16, .81, 0], [.058, .042, .056], sk, .025), 0), furry(e('jaw', [.145, .778, 0], [.055, .024, .046], sk, .012), 0), furry(e('head', [.135, .893, 0], [.035, .015, .066], new THREE.Color(sk).multiplyScalar(.7).getHex(), .02), 0)];
  if (big) p.push(e('head', [.015, .955, 0], [.075, .075, .045], f, .05), e('chest', [-.1, .6, 0], [.075, .15, .15], 0x57555a, .05), q('chest', [-.02, .72, 0], [.05, .83, 0], .105, .08, f, .05));
  else p.push(e('head', [.05, .955, 0], [.055, .03, .05], 0x3a2416, .03), q('chest', [0, .7, 0], [.045, .82, 0], .075, .062, f, .05));
  const ex: Extra[] = eyes(.163 * h, .868 * h, .029 * h, (big ? .0125 : .0165) * h, [1, .02, .3], big ? 0x4a2712 : 0x5a3215, sk, .25);
  const arms: LimbDef[] = [], l: LimbDef[] = [];
  for (const s of S) {
    const a = 'ua' + L(s), fo = 'fa' + L(s), ha = 'ha' + L(s), sx = .13 * w ** .95;
    b[a] = ['chest', H([0, .67, sx * s])]; b[fo] = [a, H([-.02, .47, (sx + .13) * s])]; b[ha] = [fo, H([.03, .27, (sx + .2) * s])];
    if (big) p.push(furry(e('chest', [.1, .64, .085 * s], [.06, .075, .085], 0x3d393d, .025), .02));
    p.push(e(a, [0, .665, (sx + .02) * s], [.064 * w, .07 * w, .056 * w], f, .035), q(a, [0, .67, sx * s], [-.02, .47, (sx + .13) * s], .044 * w, .037 * w, f), e(a, [.01, .57, (sx + .07) * s], [.045 * w, .08, .042 * w], f, .025, [-.55 * s, 0, 0]), q(fo, [-.02, .47, (sx + .13) * s], [.03, .27, (sx + .2) * s], .042 * w, .027 * w, f), e(fo, [-.005, .41, (sx + .15) * s], [.046 * w, .07, .044 * w], f, .02), furry(e(ha, [.035, .235, (sx + .21) * s], [.036 * w ** .6, .045 * w ** .5, .028 * w ** .6], sk, .015), 0));
    for (let i = 0; i < 4; i++) p.push(furry(q(ha, [.02 + i * .012, .215, (sx + .19 + i * .012) * s], [.055 + i * .008, .185, (sx + .185 + i * .014) * s], .011 * w ** .5, .009 * w ** .5, sk, .006), 0));
    arms.push({ root: a, mid: fo, end: ha, pole: [-.5, -.7, s * .7] });
    p.push(furry(e('head', [.045, .86, .095 * s], [.016, big ? .022 : .036, big ? .012 : .028], sk, .012), 0)); ex.push({ bone: 'head', p: H([.216, .823, .012 * s]), make: dot(H([.004, .007, .008]), 0x120c0a) });
  }
  legs('hl', { x: 0, y: .37 * h, w: .075 * h * w ** .5, knee: H([.06, .2, .115 * w ** .5]), ankle: H([0, .035, .105 * w ** .5]), r: [.062 * h * w ** .8, .042 * h * w ** .7, .03 * h * w ** .5], bulk: H([.06 * w ** .8, .1, .05 * w ** .8]), foot: H([.085, .03, .042]), col: f, footCol: sk, pole: [1, 0, .5] }, b, p, l, ex);
  const t = o.tail ? tail([H([-.09, .38, 0]), H([-.22, .27, 0]), H([-.38, .24, 0]), H([-.52, .33, 0]), H([-.56, .5, 0]), H([-.47, .6, 0])], [.024 * h, .016 * h], f, b, p) : undefined;
  return { id, bones: b, prims: p, extras: ex, legs: l, arms, tail: t, jaw: 'jaw', anchor: { bone: 'ha', p: H([.36, .5, 0]) }, height: h, back: (o.tail ? .55 : .35) * h, lean: .32, crouch: .08 * h, stride: .2 * h, res: 130, skin: .02 * h };
}

const cache = new Map<string, CreatureDef>();
export function animalDef(id: string): CreatureDef {
  let d = cache.get(id); if (!d) cache.set(id, (d = bigHead({ ...defs[id](), ...SURFACE[id] }, HEAD[id] ?? 1))); return d;
}
/** Skalar huvudet och allt som sitter på det. */
const HEAD: Record<string, number> = { lion: 1.14, jaguar: 1.1, boar: 1.08, croc: 1.04, mouse: 1.04, hippo: 1.04, elephant: 1.02, trex: 1.06 };
export function bigHead(d: CreatureDef, s: number): CreatureDef {
  const o = d.bones.head[1], on = (b: string | null): boolean => !!b && !!d.bones[b] && (b === 'head' || on(d.bones[b][0]));
  const mv = (p: V3): V3 => [o[0] + (p[0] - o[0]) * s, o[1] + (p[1] - o[1]) * s, o[2] + (p[2] - o[2]) * s];
  // målningen räknar i ursprungliga mått
  const paint = d.paint, inv = new THREE.Vector3(), O = new THREE.Vector3(...o);
  if (paint) d.paint = (p, n, c, b) => paint(on(b) ? inv.copy(p).sub(O).divideScalar(s).add(O) : p, n, c, b);
  for (const b in d.bones) if (b !== 'head' && on(b)) d.bones[b][1] = mv(d.bones[b][1]);
  for (const p of d.prims) if (on(p.bone)) { if (p.c) { p.c = mv(p.c); p.r = p.r!.map(x => x * s) as V3; } else { p.a = mv(p.a!); p.b = mv(p.b!); p.ra! *= s; p.rb! *= s; } }
  for (const e of d.extras) if (on(e.bone)) { e.p = mv(e.p); const mk = e.make; e.make = () => { const m = mk(); if (m.type === 'Group') { const g = new THREE.Group(); m.scale.setScalar(s); g.add(m); return g; } m.scale.multiplyScalar(s); return m; }; }
  if (on(d.anchor.bone)) d.anchor.p = mv(d.anchor.p);
  return d;
}
