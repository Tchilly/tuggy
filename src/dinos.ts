// Dinosaurietiden: 23 nya figurer (T-Rex ligger kvar i animals.ts).
import { C, E, L, S, coat, cells, dot, eyes, furry, horn, legs, mix, plate, quad, scaleDef, ss, tail, tooth, type Bones, type CreatureDef, type Extra, type LimbDef, type Paint, type Prim, type QuadOpt, type Raw, type V3 } from './anatomy';
import { bird } from './animals';

interface Thero {
  col: number; dk: number; bel: number; s: number; bulk: number;
  /** huvudets mitt, skallradie, noslängd, nosens tjocklek fram */
  head: [number, number]; hr: number; sl: number; sn: number; drop?: number; nr: [number, number];
  leg?: number; foot?: number; arm: number; armR?: number; claw?: number; teeth?: number; iris: number; slit?: boolean; beak?: number;
  tail?: [number, number]; fur?: number; paint?: Paint; reach?: number; hide?: CreatureDef['hide']; grain?: number;
  deco?: (c: { p: Prim[]; ex: Extra[]; b: Bones; hx: number; hy: number; hr: number }) => void;
}
/** Tvåbent dinosaurie, från liten rovödla till ankfågel. Höfthöjden är cirka 2,2 innan skalning. */
function thero(id: string, o: Thero): CreatureDef {
  const g = o.col, k = o.bulk, [hx, hy] = o.head, hr = o.hr, hw = hr * .92, x0 = hx + hr * .4, x1 = x0 + o.sl, y1 = hy - (o.drop ?? .12), r1 = o.sn, jr = r1 * .55, ny = 2.45 + .32 * k + .1;
  const b: Bones = { body: [null, [0, 2.4, 0]], neck: ['body', [.75 * k + .15, ny, 0]], head: ['neck', [hx - hr * .5, hy - hr * .3, 0]], jaw: ['head', [x0 - .05, hy - hr * .55, 0]] };
  const p: Prim[] = [E('body', [.35 * k + .1, 2.52, 0], [.95 * k ** .7, .74 * k, .58 * k], g, .2, [0, 0, .25]), E('body', [-.35, 2.38, 0], [.8 * k ** .5, .64 * k, .54 * k], g, .2), C('neck', [.75 * k + .15, ny, 0], [hx - hr * .35, hy - hr * .35, 0], o.nr[0], o.nr[1], g, .15),
    E('head', [hx, hy, 0], [hr * 1.25, hr, hw], g, .1), C('head', [x0, hy - hr * .12, 0], [x1, y1, 0], hr * .74, r1, o.beak ?? g, .08), C('jaw', [x0 - .05, hy - hr * .72, 0], [x1 - r1 * .5, y1 - r1 * .95, 0], jr * 1.5, jr, o.beak ?? g, .03)];
  if (o.beak) p.at(-1)!.fur = p.at(-2)!.fur = 0;
  const ex: Extra[] = eyes(hx + hr * .62, hy + hr * .42, hw * .76, hr * .17, [.62, 0, .78], o.iris, o.dk, .5, o.slit ?? true);
  const n = o.teeth ?? 0;
  for (const s of S) {
    ex.push({ bone: 'head', p: [x1 + r1 * .72, y1 + r1 * .45, r1 * .4 * s], make: dot([r1 * .1, r1 * .14, r1 * .1], 0x14100c) });
    for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = x0 + (x1 - x0) * u, y = hy - hr * .12 + (y1 - hy + hr * .12) * u, r = hr * .74 + (r1 - hr * .74) * u; ex.push({ bone: 'head', p: [x, y - r * .82, r * .72 * s], make: tooth(hr * .075, hr * (.3 + .12 * (i % 2))) }); if (i < n - 1) ex.push({ bone: 'jaw', p: [x + .03, y - r * 1.08, r * .5 * s], make: tooth(hr * .06, hr * .24, [0, 1, 0]) }); }
    const a = 'ar' + L(s), A = o.arm, R = (o.armR ?? .11) * (k * .5 + .5), sx = .7 * k + .2, sz = .42 * k + .06; b[a] = ['body', [sx, 2.42, sz * s]];
    p.push(C(a, [sx, 2.42, sz * s], [sx - .02 + .08 * A, 2.42 - .42 * A, (sz + .1) * s], R * 1.2, R * .8, g, .06), C(a, [sx - .02 + .08 * A, 2.42 - .42 * A, (sz + .1) * s], [sx + .42 * A, 2.42 - .52 * A, (sz + .06) * s], R * .8, R * .5, g, .03));
    for (const d of [-1, 0, 1]) ex.push({ bone: a, p: [sx + .44 * A, 2.42 - .53 * A, (sz + .06 + d * R * .4) * s], make: horn([[0, 0, 0], [(o.claw ?? .12) * .6, -(o.claw ?? .12) * .15, 0], [(o.claw ?? .12), -(o.claw ?? .12) * .6, 0]], (o.claw ?? .12) * .16 + .012, 0x2a2420) });
  }
  const l: LimbDef[] = [], t = o.leg ?? 1, T = o.tail ?? [2.4, .42], F = o.foot ?? 1;
  legs('hl', { x: -.28, y: 2.12, w: .16 + .26 * k, knee: [.2, 1.25, .2 + .3 * k], ankle: [-.24, .2, .2 + .3 * k], r: [.46 * t, .24 * t, .15 * t], foot: [.36 * F, .13, .22 * F], col: g, pole: [1, 0, .1], bulk: [.48 * t, .7 * t ** .5, .32 * t], toes: 3, k: .14, claw: .22 * F }, b, p, l, ex);
  const tp: V3[] = Array.from({ length: 6 }, (_, i) => [-.75 - .2 * k - T[0] * (i / 5), 2.42 - .1 * Math.sin(i * .8) + i * i * .012, 0]), tl = tail(tp, [T[1], T[1] * .1], g, b, p);
  o.deco?.({ p, ex, b, hx, hy, hr });
  const height = hy + hr * 1.1;
  return scaleDef({ id, bones: b, prims: p, extras: ex, legs: l, tail: tl, ears: ['arL', 'arR'], jaw: 'jaw', anchor: { bone: 'head', p: [x1 - r1 * .3, y1 - r1 * .85, 0] }, height, back: .95 + T[0] * .92, lean: .16, crouch: .24, stride: .8, res: 150, skin: .09, bob: .7, reach: o.reach ?? .3,
    fur: o.fur, tufts: o.fur ? 5200 : 0, grain: o.grain ?? (o.fur ? .2 : .12), hide: o.fur ? undefined : o.hide ?? 'scale', relief: .8, paint: o.paint ?? coat({ belly: o.bel, stripe: [o.dk, 5.5, .85], back: o.dk, backAmt: .35 }) }, o.s);
}
/** Segel eller ryggkam av strålar med hud emellan. */
const sail = (p: Prim[], x0: number, x1: number, y: (u: number) => number, h: number, col: number, w = .045, n = 13) => { for (let i = 0; i < n; i++) { const u = i / (n - 1), x = x0 + (x1 - x0) * u, H = h * Math.sin(Math.PI * (.08 + u * .84)) ** .7; p.push(C('body', [x, y(u) - .1, 0], [x + (u - .5) * h * .25, y(u) + H, 0], w * 1.35, w * .7, col, Math.abs(x1 - x0) / n * 1.1)); } };

interface Cera { s: number; col: number; dk: number; bel: number; frill: number; frillCol: number; brow: number; nose: number; spikes?: number; spot?: [number, number, number] }
/** Behornade dinosaurier med nackkrage. */
const cera = (id: string, c: Cera) => quad(id, {
  col: c.col, scale: c.s, L: .74, yF: .86, yB: 1.02, f: [.46, .4, .36], m: [.58, .44, .42], h: [.48, .42, .38], k: .16, neck: [[1.18, .98]], nr: [.32, .28],
  head: { r: [.28, .23, .21], snout: [.42, .2, .19, .085], snoutCol: undefined, jaw: .07, eye: [.03, 0xc98a1c, .5, true] }, leg: { w: .27, r: [.19, .13, .115], foot: [.15, .085, .13], toes: 4, toeCol: 0xc9bb98, f: [.23, .3, .15], b: [.3, .38, .18] }, tail: { n: 4, len: 1.0, r: [.24, .04], drop: .62 },
  deco: ({ p, ex, hx, hy }) => {
    const F = c.frill, fx = hx - .22, fy = hy + .16; p.push(E('head', [fx - F * .28, fy + F * .32, 0], [.075, F * .72, F * .68], c.frillCol, .07, [0, 0, .62]), E('head', [fx - F * .24, fy + F * .28, 0], [.06, F * .5, F * .5], c.dk, .02, [0, 0, .62]), C('head', [hx + .5, hy - .14, 0], [hx + .6, hy - .3, 0], .1, .035, 0x4a4234, .04));
    const n = c.spikes ? 9 : 13; for (let i = 0; i < n; i++) { const a = ((i / (n - 1)) - .5) * 3.5, ry = Math.cos(a), rz = Math.sin(a), bx = fx - F * .28 - ry * F * .4, by = fy + F * .32 + ry * F * .57, bz = rz * F * .66, h = c.spikes ? c.spikes * (1 - Math.abs(a) * .28) : .06; ex.push({ bone: 'head', p: [bx, by, bz], make: tooth(c.spikes ? .055 : .045, h, [-.55 * ry - .15, .85 * ry + .1, rz], 0xe6d8b6) }); }
    for (const s of S) { if (c.brow) ex.push({ bone: 'head', p: [hx + .12, hy + .17, .12 * s], make: horn([[0, 0, 0], [.16 * c.brow, .28 * c.brow, .04 * s], [.46 * c.brow, .5 * c.brow, .07 * s], [.86 * c.brow, .56 * c.brow, .07 * s]], .075, 0xeadfc2) }); p.push(E('head', [hx - .02, hy - .13, .19 * s], [.08, .07, .07], c.col, .05)); }
    if (c.nose) ex.push({ bone: 'head', p: [hx + .43, hy - .02, 0], make: horn([[0, 0, 0], [.05, .2 * c.nose, 0], [.12, .42 * c.nose, 0]], .07, 0xeadfc2) });
  }, paint: coat({ belly: c.bel, back: c.dk, backAmt: .5, spot: c.spot, crack: [c.dk, 6, .3] }), hide: 'scale', grain: .075, relief: .75, height: 1.7, lean: .1 });

interface Sauro { s: number; col: number; dk: number; bel: number; up: number; neck: [number, number][]; tail: number; front: number; stripe?: boolean; crest?: number }
/** Långhalsar. */
const sauro = (id: string, c: Sauro) => quad(id, {
  col: c.col, scale: c.s, L: .92, yF: 1.45 * c.front, yB: 1.4, f: [.56, .5, .44], m: [.74, .54, .5], h: [.58, .52, .45], k: .17, neck: c.neck, nr: [.3, .1],
  head: { r: [.19, .125, .12], snout: [.2, .06, .1, .075], jaw: .045, eye: [.028, 0x3a2412, .15] }, leg: { w: .36, r: [.24, .175, .155], foot: [.2, .11, .18], toes: 4, toeCol: 0xcabd9c, f: [.3, .48, .2], b: [.36, .5, .22] }, tail: { n: 7, len: c.tail, r: [.27, .015], drop: .8, curl: .35 },
  deco: ({ p, hx, hy }) => { if (c.crest) p.push(E('head', [hx + .02, hy + .13, 0], [.13, .1, .06], c.crest, .05)); }, paint: coat({ belly: c.bel, back: c.dk, backAmt: .55, stripe: c.stripe ? [c.dk, 6, .6] : undefined, crack: [c.dk, 5, .22] }), hide: 'wrinkle', grain: .22, relief: .65, res: 170, lean: .07, height: Math.max(...c.neck.map(n => n[1])) + .2, reach: c.up ? .42 : .1 });

const plates = (q: { ex: Extra[] }, col: number) => { for (let i = 0; i < 9; i++) for (const s of S) { const x = .72 - i * .2 - (s > 0 ? 0 : .1), u = (x + 1) / 1.8, y = 1.18 + .34 * Math.sin(Math.PI * Math.min(1, u + .12)), h = .13 + .19 * Math.sin(Math.PI * Math.min(1, Math.max(0, (i + .7) / 9.4))); if (i < 8) q.ex.push({ bone: 'body', p: [x, y - .06, .1 * s], make: plate(h * .78, h * 2.1, [-.12, 1, .22 * s], col) }); } };

export const dinos: Record<string, () => Raw> = {
  compy: () => thero('compy', { col: 0x7f8a3e, dk: 0x3c4a22, bel: 0xe0d29a, s: .215, bulk: .5, head: [1.25, 3.5], hr: .26, sl: .42, sn: .1, nr: [.24, .16], leg: .62, foot: .8, arm: .8, teeth: 5, iris: 0xe8b62a, tail: [2.9, .24] }),
  microraptor: () => thero('microraptor', { col: 0x23283d, dk: 0x101420, bel: 0x3a4668, s: .235, bulk: .52, head: [1.2, 3.35], hr: .27, sl: .4, sn: .09, nr: [.25, .18], leg: .62, foot: .8, arm: 1.1, claw: .16, teeth: 5, iris: 0xffc02e, tail: [2.9, .2], fur: .3, paint: coat({ back: 0x2d5a86, backAmt: .5 }),
    deco: ({ p, hx, hy }) => { for (const s of S) { const a = 'ar' + L(s); p.push(furry(E(a, [.55, 2.05, .5 * s], [.42, .3, .05], 0x1d3f66, .06, [.25 * s, 0, -.5]), .5)); } p.push(furry(E('tail4', [-3.55, 2.65, 0], [.5, .05, .28], 0x1d3f66, .05), .5), furry(C('head', [hx - .1, hy + .2, 0], [hx - .4, hy + .42, 0], .08, .03, 0x2d6fa8, .05), .3)); } }),
  protoceratops: () => cera('protoceratops', { s: .62, col: 0xa98558, dk: 0x6b4a2c, bel: 0xe4d2a8, frill: .5, frillCol: 0xc26a34, brow: 0, nose: .25 }),
  oviraptor: () => thero('oviraptor', { col: 0xa8593a, dk: 0x4d2a22, bel: 0xe9d3ae, s: .37, bulk: .62, head: [1.2, 3.5], hr: .34, sl: .22, sn: .15, drop: .16, nr: [.28, .2], leg: .68, foot: .85, arm: 1.2, claw: .2, iris: 0xf0c040, slit: false, beak: 0x4e6f86, tail: [1.7, .26], fur: .24, paint: coat({ belly: 0xe9d3ae, back: 0x4d2a22, backAmt: .6 }),
    deco: ({ p, hx, hy }) => { p.push(furry(E('head', [hx + .1, hy + .38, 0], [.27, .24, .06], 0x3f7fa0, .05), 0)); for (const s of S) p.push(furry(E('ar' + L(s), [.72, 2.0, .52 * s], [.34, .26, .05], 0x4d2a22, .06, [.2 * s, 0, -.5]), .4)); p.push(furry(E('tail4', [-2.4, 2.65, 0], [.34, .06, .32], 0x4d2a22, .05), .4)); } }),
  velociraptor: () => thero('velociraptor', { col: 0x9a7040, dk: 0x3b2618, bel: 0xe8d6b0, s: .42, bulk: .6, head: [1.35, 3.35], hr: .32, sl: .66, sn: .12, nr: [.3, .22], leg: .72, foot: .95, arm: 1.2, claw: .24, teeth: 7, iris: 0xf2c21a, tail: [2.9, .25], fur: .17, paint: coat({ belly: 0xe8d6b0, stripe: [0x3b2618, 7, .85] }),
    deco: ({ p, ex, hx, hy }) => { p.push(furry(C('head', [hx - .05, hy + .24, 0], [hx - .42, hy + .38, 0], .07, .03, 0x8e2a1c, .05), .3)); for (const s of S) ex.push({ bone: 'hl' + L(s) + 'f', p: [-.02, .27, .3 * s], make: horn([[0, 0, 0], [.14, .16, 0], [.3, .02, 0]], .055, 0x1c1713) }); } }),
  pteranodon: () => bird('pteranodon', { body: 0x9b8a72, wing: [0xb06a4c, 0, 0], foot: 0x6a5644, tail: 0x9b8a72, tip: 0, s: 1.95, iris: 0xe6a820, beak: 'flyg', beakCol: 0xd9b26a, crest: 0xb8392a }),
  pachy: () => thero('pachy', { col: 0x6f7d5a, dk: 0x3b4530, bel: 0xdccfa6, s: .56, bulk: .72, head: [1.2, 3.35], hr: .36, sl: .3, sn: .15, drop: .18, nr: [.36, .28], leg: .78, arm: .95, iris: 0xd9902a, slit: false, tail: [2.1, .36],
    deco: ({ p, ex, hx, hy }) => { p.push(E('head', [hx - .02, hy + .28, 0], [.37, .32, .3], 0xb06a3a, .04)); for (let i = 0; i < 9; i++) { const a = -2.2 + i * .55, bx = hx - .02 - Math.cos(a) * .34, bz = Math.sin(a) * .3; if (bx < hx + .22) ex.push({ bone: 'head', p: [bx, hy + .14, bz], make: tooth(.06, .15, [-Math.cos(a), .35, Math.sin(a)], 0xe3cfa2) }); } } }),
  dilophosaurus: () => thero('dilophosaurus', { col: 0x4f7a52, dk: 0x1f3a2c, bel: 0xe2d58e, s: .56, bulk: .72, head: [1.45, 3.55], hr: .36, sl: .66, sn: .14, nr: [.36, .26], leg: .8, arm: .95, claw: .18, teeth: 8, iris: 0xffd21e, tail: [2.7, .33],
    deco: ({ p, hx, hy }) => { for (const s of S) p.push(E('head', [hx + .14, hy + .38, .12 * s], [.4, .3, .035], 0xd1452a, .03, [.22 * s, 0, 0])); } }),
  gallimimus: () => thero('gallimimus', { col: 0xb08a5c, dk: 0x6a4a30, bel: 0xf0e2c0, s: .66, bulk: .66, head: [1.55, 4.15], hr: .24, sl: .34, sn: .09, nr: [.3, .13], leg: .74, foot: .9, arm: 1.2, armR: .08, claw: .16, iris: 0x3a2412, slit: false, beak: 0x6d5a48, tail: [2.4, .28], fur: .14, paint: coat({ belly: 0xf0e2c0, back: 0x6a4a30, backAmt: .7 }), reach: .5 }),
  dimetrodon: () => quad('dimetrodon', {
    col: 0x8a5a38, scale: .98, L: .74, yF: .46, yB: .44, f: [.4, .24, .27], m: [.55, .24, .28], h: [.4, .23, .25], k: .12, neck: [[1.05, .56]], nr: [.22, .19], head: { r: [.24, .18, .15], snout: [.36, .06, .15, .1], jaw: .06, eye: [.032, 0xe8b020, .5, true] }, leg: { w: .24, r: [.12, .085, .06], foot: [.13, .045, .1], toes: 4, claw: .07, sprawl: 1 }, tail: { n: 5, len: 1.35, r: [.18, .025], drop: .32 },
    deco: ({ p, ex, hx, hy }) => { sail(p, .75, -.75, () => .62, .95, 0xc4512c, .035, 15); for (const s of S) for (let i = 0; i < 6; i++) ex.push({ bone: 'head', p: [hx + .12 + i * .065, hy - .15, (.12 - i * .008) * s], make: tooth(.018, .085 + (i === 2 ? .06 : 0)) }); },
    paint: (q, n, c, bn) => { if (bn === 'body' && q.y > .72) { mix(c, 0xf0b542, ss(.3, .8, Math.sin(q.y * 17 + q.x * 2)) * .6); mix(c, 0x5a2016, ss(1.25, 1.6, q.y) * .7); } else coat({ belly: 0xe6cf9c, stripe: [0x4a2a1c, 9, .7] })(q, n, c, bn); }, hide: 'scale', grain: .07, relief: .7, height: 1.45, lean: .06 }),
  iguanodon: () => thero('iguanodon', { col: 0x76804a, dk: 0x414a2c, bel: 0xdcd0a0, s: .8, bulk: .92, head: [1.55, 3.35], hr: .36, sl: .52, sn: .19, drop: .2, nr: [.48, .32], leg: .95, foot: 1, arm: 1.55, armR: .17, claw: .2, iris: 0x4a2f16, slit: false, beak: 0x8a7a58, tail: [2.5, .46], hide: 'scale', reach: .25,
    deco: ({ ex }) => { for (const s of S) ex.push({ bone: 'ar' + L(s), p: [1.45, 1.66, .5 * s], make: tooth(.07, .3, [.2, 1, .1 * s], 0xe8dcbc) }); } }),
  parasaurolophus: () => thero('parasaurolophus', { col: 0x5f8a86, dk: 0x284a55, bel: 0xeadfb8, s: .84, bulk: .92, head: [1.6, 3.4], hr: .33, sl: .54, sn: .2, drop: .24, nr: [.46, .28], leg: .95, arm: 1.5, armR: .16, claw: .08, iris: 0x6b3a18, slit: false, beak: 0xb59a68, tail: [2.6, .46], reach: .25,
    deco: ({ p, hx, hy }) => { p.push(C('head', [hx + .1, hy + .22, 0], [hx - .55, hy + .62, 0], .15, .12, 0xc8542e, .08), C('head', [hx - .55, hy + .62, 0], [hx - 1.1, hy + .72, 0], .12, .07, 0xc8542e, .06)); } }),
  styracosaurus: () => cera('styracosaurus', { s: 1.12, col: 0x9a5f42, dk: 0x5a2f24, bel: 0xe6cda0, frill: .56, frillCol: 0xd08a3a, brow: 0, nose: 1.25, spikes: .55 }),
  carnotaurus: () => thero('carnotaurus', { col: 0xa03a28, dk: 0x3f1814, bel: 0xe4c49a, s: .84, bulk: .84, head: [1.45, 3.6], hr: .45, sl: .46, sn: .25, drop: .08, nr: [.5, .4], leg: .95, arm: .32, armR: .09, claw: .07, teeth: 8, iris: 0xffcf30, tail: [2.6, .42], paint: coat({ belly: 0xe4c49a, back: 0x3f1814, backAmt: .6, spot: [0x3f1814, 3, .3] }),
    deco: ({ ex, hx, hy }) => { for (const s of S) ex.push({ bone: 'head', p: [hx + .12, hy + .32, .24 * s], make: horn([[0, 0, 0], [.04, .18, .12 * s], [.16, .32, .24 * s]], .11, 0xd9c49a) }); } }),
  ankylosaurus: () => quad('ankylosaurus', {
    col: 0x7a6a4c, scale: 1.25, L: .72, yF: .66, yB: .74, f: [.48, .34, .46], m: [.62, .4, .58], h: [.5, .37, .5], k: .16, neck: [[1.1, .62]], nr: [.28, .24], head: { r: [.25, .17, .22], snout: [.22, .09, .16, .12], jaw: .065, eye: [.027, 0xc26a1c, .6, true] }, leg: { w: .36, r: [.17, .13, .11], foot: [.14, .08, .13], toes: 4, toeCol: 0xc7b68c }, tail: { n: 5, len: 1.35, r: [.24, .09], drop: .4 },
    deco: ({ p, ex, tailPts, hx, hy }) => { const e = tailPts.at(-1)!; p.push(E('tail4', [e[0] - .05, e[1] + .04, .13], [.24, .16, .17], 0x56482f, .06), E('tail4', [e[0] - .05, e[1] + .04, -.13], [.24, .16, .17], 0x56482f, .06));
      for (let i = 0; i < 8; i++) for (const [z, r] of [[0, .085], [.24, .08], [.44, .08]] as const) for (const s of z ? S : [1] as const) { const x = .72 - i * .2, y = .72 + Math.sqrt(Math.max(.01, 1 - (z / .6) ** 2)) * (.32 + .1 * Math.sin((i + 1) / 9 * Math.PI)); p.push(E('body', [x, y, z * s], [r, .055, r * .85], 0x4f432d, .02)); if (z > .4) ex.push({ bone: 'body', p: [x, y - .14, (z + .08) * s], make: tooth(.07, .28, [-.15, .15, s], 0xdccba0) }); }
      for (const s of S) ex.push({ bone: 'head', p: [hx - .16, hy + .1, .18 * s], make: tooth(.06, .2, [-.8, .5, s * .8], 0xdccba0) }, { bone: 'head', p: [hx - .12, hy - .1, .19 * s], make: tooth(.055, .17, [-.5, -.4, s], 0xdccba0) }); },
    paint: coat({ belly: 0xd8c594, back: 0x5a4c33, crack: [0x2f2618, 6, .5] }), hide: 'scale', grain: .085, height: 1.25, lean: .07 }),
  allosaurus: () => thero('allosaurus', { col: 0x5d6f7c, dk: 0x25303c, bel: 0xdfd3b4, s: .92, bulk: .88, head: [1.55, 3.75], hr: .42, sl: .82, sn: .24, nr: [.5, .38], leg: .95, arm: .95, claw: .22, teeth: 9, iris: 0xff9a1e, tail: [2.6, .42],
    deco: ({ p, hx, hy }) => { for (const s of S) p.push(E('head', [hx + .2, hy + .34, .2 * s], [.2, .13, .06], 0xb23a2a, .04, [0, 0, -.2])); } }),
  stegosaurus: () => quad('stegosaurus', {
    col: 0x7d7a48, scale: 1.4, L: .72, yF: .78, yB: 1.05, f: [.42, .36, .32], m: [.6, .46, .4], h: [.5, .46, .38], k: .16, neck: [[1.12, .66], [1.32, .62]], nr: [.24, .12], head: { r: [.16, .11, .1], snout: [.2, .05, .09, .05], jaw: .035, eye: [.02, 0x5a3416, .2], beak: false }, leg: { w: .25, r: [.18, .12, .105], foot: [.14, .08, .13], toes: 3, toeCol: 0xc9bb98, f: [.2, .28, .14], b: [.3, .42, .18] }, tail: { n: 6, len: 1.45, r: [.28, .05], drop: .5 },
    deco: q => { plates(q, 0xc7602c); q.tailPts.slice(1, 4).forEach((t, i) => q.ex.push({ bone: 'tail' + i, p: [t[0] + .06, t[1] + .16 - i * .03, .05 * (i % 2 ? 1 : -1)], make: plate(.14 - i * .025, .34 - i * .06, [-.25, 1, 0], 0xc7602c) })); const e = q.tailPts.at(-2)!; for (const s of S) for (const d of [0, .2]) q.ex.push({ bone: 'tail5', p: [e[0] - d, e[1], .04 * s], make: horn([[0, 0, 0], [-.08, .14, .2 * s], [-.22, .3, .36 * s]], .05, 0xeadfc0) }); },
    paint: (q, n, c, bn) => { coat({ belly: 0xe0d2a0, back: 0x46482a, crack: [0x3a3a22, 6, .3] })(q, n, c, bn); if (bn === 'body' && Math.abs(n.z) > .7 && q.y > 1.5) mix(c, 0x7c2a18, ss(1.6, 1.95, q.y) * .7); }, hide: 'scale', grain: .08, height: 1.95, lean: .08 }),
  baryonyx: () => thero('baryonyx', { col: 0x4b6f78, dk: 0x1f343c, bel: 0xe6dcc0, s: .98, bulk: .86, head: [1.6, 3.5], hr: .34, sl: 1.12, sn: .14, drop: .16, nr: [.48, .32], leg: .92, arm: 1.35, armR: .17, claw: .42, teeth: 12, iris: 0xe8d23a, tail: [2.7, .42],
    deco: ({ p, hx, hy }) => { p.push(E('head', [hx + .22, hy + .28, 0], [.18, .1, .04], 0xb8452e, .04)); for (let i = 0; i < 12; i++) p.push(C('body', [.7 - i * .15, 3.02 - Math.max(0, i - 5) * .035, 0], [.62 - i * .15, 3.18 - Math.max(0, i - 5) * .035, 0], .06, .015, 0x1f343c, .04)); } }),
  therizinosaurus: () => thero('therizinosaurus', { col: 0x6e5a4a, dk: 0x35281f, bel: 0xd9c49c, s: 1.02, bulk: 1.0, head: [1.35, 4.15], hr: .27, sl: .3, sn: .11, nr: [.42, .17], leg: .95, arm: 2.0, armR: .17, claw: 1.05, iris: 0x7a4a1c, slit: false, beak: 0x8b7a5e, tail: [1.7, .4], fur: .24, paint: coat({ belly: 0xd9c49c, back: 0x35281f, backAmt: .7 }), reach: .5 }),
  triceratops: () => cera('triceratops', { s: 1.42, col: 0x7c7a5c, dk: 0x474632, bel: 0xdcd0a6, frill: .72, frillCol: 0xa85a34, brow: 1.05, nose: .5 }),
  spinosaurus: () => thero('spinosaurus', { col: 0x5f6650, dk: 0x2c3226, bel: 0xe2d4ac, s: 1.12, bulk: .95, head: [1.75, 3.35], hr: .36, sl: 1.15, sn: .16, drop: .14, nr: [.52, .34], leg: .85, arm: 1.2, armR: .16, claw: .32, teeth: 12, iris: 0xffb21e, tail: [2.7, .48], reach: .2,
    deco: ({ p, hx, hy }) => { sail(p, 1.1, -1.45, u => 2.95 - Math.abs(u - .4) * .45, 1.3, 0xb5492c, .055, 19); p.push(E('head', [hx + .24, hy + .28, 0], [.16, .12, .04], 0xb5492c, .04)); },
    paint: (q, n, c, bn) => { if (bn === 'body' && q.y > 3.15 && Math.abs(q.z) < .12) { mix(c, 0xf0b84a, ss(.35, .85, Math.sin(q.y * 9 + q.x)) * .55); mix(c, 0x3b1812, ss(3.9, 4.4, q.y) * .7); } else coat({ belly: 0xe2d4ac, stripe: [0x2c3226, 5, .8] })(q, n, c, bn); } }),
  diplodocus: () => sauro('diplodocus', { s: 1.25, col: 0x7f8a72, dk: 0x47503f, bel: 0xdcd3b2, up: 0, neck: [[1.5, 1.85], [2.2, 2.2], [2.95, 2.25]], tail: 3.0, front: .95, stripe: true }),
  brachiosaurus: () => sauro('brachiosaurus', { s: 1.38, col: 0x8d8468, dk: 0x5a523e, bel: 0xddd0a8, up: 1, neck: [[1.35, 2.45], [1.62, 3.2], [2.0, 3.7]], tail: 1.7, front: 1.18, crest: 0xa8573a }),
};
void cells; void ({} as QuadOpt);
