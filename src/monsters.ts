// Elementmonstren: åtta egna familjer som utvecklas i tre steg.
import { C, E, L, S, bigHead, coat, cells, crystal, furry, membrane, glowDot, horn, mix, noise3, quad, ss, type CreatureDef, type Prim, type Raw, type V3 } from './anatomy';
import { ape, cat } from './animals';
import { glowing } from './sdf';

type Stage = 0 | 1 | 2;
const at = <T>(s: Stage, ...v: [T, T, T]) => v[s];
const cute = (d: CreatureDef, s: Stage) => bigHead(d, at(s, 1.42, 1.18, 1.02));
const flame = (p: Prim[], bone: string, at0: V3, dir: V3, len: number, r: number) => {
  const q = (t: number): V3 => [at0[0] + dir[0] * len * t, at0[1] + dir[1] * len * t, at0[2] + dir[2] * len * t];
  p.push(glowing(furry(C(bone, at0, q(.6), r, r * .7, 0xe8420c, r * .6), len * .75), .75), glowing(furry(C(bone, q(.3), q(1), r * .7, r * .25, 0xffa01a, r * .5), len * .8), 1));
};

/** Eld: glödande bock. */
const ember = (id: string, s: Stage) => cute(quad(id, {
  col: 0x2d2322, foot: 0xff6a14, scale: at(s, .5, .95, 1.75), L: .46, yF: .74, yB: .72, f: [.29, .28, .2], m: [.34, .23, .18], h: [.27, .25, .19], neck: [[.7, 1.12]], nr: [.19, .13],
  head: { r: [.17, .145, .125], snout: [.2, .09, .1, .065], snoutCol: 0x54403a, jaw: .035, eye: [.034, 0xff8a1a, .35] }, ear: { kind: 'blad', r: .075 }, leg: { w: .13, r: [.09, .05, .04], foot: [.065, .055, .055], f: [.14, .22, .09], b: [.17, .24, .1] },
  tail: { n: 3, len: .3, r: [.05, .03], drop: -.1, curl: .15 },
  deco: ({ p, ex, hx, hy, tailPts }) => {
    for (let i = 0; i < 5; i++) flame(p, i < 3 ? 'neck' : 'body', [.62 - i * .15, 1.16 - i * .06, 0], [-.55, .8, 0], at(s, .16, .24, .3), .07);
    flame(p, 'tail2', tailPts.at(-1)!, [-.7, .7, 0], at(s, .2, .3, .36), .07); if (s) flame(p, 'head', [hx + .02, hy + .14, 0], [-.5, .85, 0], .2, .06);
    const h = at(s, .35, .8, 1.25); for (const z of S) { ex.push({ bone: 'head', p: [hx - .03, hy + .11, .07 * z], make: horn(s === 2 ? [[0, 0, 0], [-.16 * h, .2 * h, .1 * z], [-.34 * h, .1 * h, .22 * z], [-.24 * h, -.14 * h, .3 * z], [-.02, -.12 * h, .34 * z]] : [[0, 0, 0], [-.12 * h, .2 * h, .06 * z], [-.34 * h, .28 * h, .1 * z]], .05 + .015 * s, 0x6d5548) }); }
  },
  paint: (q, _n, c, bn) => { if (/^(fl|hl)/.test(bn)) mix(c, 0xff5a10, ss(.24, .08, q.y)); if (bn === 'body') { const [a, b] = cells(q.x * 5, q.y * 5, q.z * 5); mix(c, 0xff5a10, ss(.07, .01, b - a) * .8); } }, fur: .045, grain: .1, tufts: 5200, bob: 1.2 }), s);

/** Vatten: fenförsedd sjöorm på fyra ben. */
const tide = (id: string, s: Stage) => cute(quad(id, {
  col: at(s, 0x55b7c9, 0x2f8fb5, 0x1f5f94), scale: at(s, .62, .95, 1.5), L: .5, yF: .5, yB: .48, f: [.3, .25, .24], m: [.4, .26, .25], h: [.3, .23, .22], k: .14, neck: at<[number, number][]>(s, [[.7, .78]], [[.72, .85], [.86, 1.08]], [[.75, .95], [.95, 1.4], [1.18, 1.62]]), nr: [.22, .14],
  head: { r: [.2, .165, .165], snout: [.17, .06, .13, .09], jaw: .055, eye: [.048, 0xffd45a, .15] }, leg: { w: .19, r: [.1, .07, .055], foot: [.13, .035, .1], toes: 0, sprawl: .5 }, tail: { n: 5, len: at(s, .8, 1.1, 1.5), r: [.17, .03], drop: .28, curl: .22 },
  deco: ({ p, ex, hx, hy, tailPts }) => {
    const f = at(s, 0xff9a6a, 0xffb84a, 0x54e6e0); const n = at(s, 5, 7, 9); for (let i = 0; i < n; i++) { const u = i / (n - 1), x = .55 - u * 1.05, h = (.12 + .08 * s) * Math.sin(Math.PI * (.2 + u * .7)); p.push(glowing(C('body', [x, .66, 0], [x - h * .7, .74 + h, 0], .035, .012, f, .09), .25)); }
    for (const z of S) { p.push(glowing(E('head', [hx - .16, hy + .03, .19 * z], [.13 + .04 * s, .1 + .05 * s, .018], f, .04, [.3 * z, .7 * z, 0]), .25)); for (let i = 0; i < 4; i++) ex.push({ bone: 'body', p: [.3 - i * .2, .56, (.235 - Math.abs(i - 1.5) * .008) * z], make: glowDot([.028, .028, .014], 0x7ff6ff) }); if (s === 2) ex.push({ bone: 'head', p: [hx - .02, hy + .14, .08 * z], make: horn([[0, 0, 0], [-.2, .16, .06 * z], [-.42, .22, .16 * z]], .04, 0xbff4ee) }); }
    const e = tailPts.at(-1)!; for (const z of [1, -1]) p.push(glowing(E('tail4', [e[0] - .08, e[1] + .1 * z, 0], [.19 + .06 * s, .08 + .02 * s, .022], f, .05, [0, 0, -.7 * z]), .25));
  }, paint: coat({ belly: 0xf3ecd2, back: at(s, 0x2f8fb5, 0x1b5a86, 0x123a66), backAmt: .7, spot: [0x9be8ee, 6, .2] }), hide: 'skin', grain: .06, relief: 1, lean: .1, bob: 1.2 }), s);

/** Växt: skogsvarelse av ved, mossa och löv. */
const grove = (id: string, s: Stage): CreatureDef => {
  const h = at(s, .8, 1.5, 2.9), d = ape(id, { fur: 0x6b4a2c, skin: 0x8a6a3e, h, bulk: at(s, .95, 1.2, 1.7), tail: false, plain: true, glowEye: 0xd8ff5a, deco: ({ p, ex, e, q, H, w }) => {
    const leaf = at(s, 0x7fbf3a, 0x4f9a34, 0x2f7a38); p.push(furry(e('head', [.03, .95, 0], [.105, .06, .1], leaf, .03), .085 * h), furry(e('chest', [-.07, .68, 0], [.1 * w, .08, .13 * w], leaf, .04), .08 * h));
    for (const z of S) { p.push(furry(e(z > 0 ? 'uaL' : 'uaR', [0, .7, (.15 * w ** .95 + .02) * z], [.06 * w, .045 * w, .06 * w], leaf, .03), .07 * h)); if (s) for (const a of [0, 1]) p.push(q('head', a ? [-.03, 1.08, .13 * z] : [.03, .94, .05 * z], a ? [.02, 1.15 + .04 * s, .2 * z] : [-.04, 1.1 + .06 * s, (.14 + .03 * s) * z], a ? .012 : .02, .008, 0x5b3d22, .01)); }
    for (const [x, y, z, r] of [[-.12, .74, .07, .03], [-.13, .66, -.05, .024], [-.11, .8, -.02, .02]] as const) { ex.push({ bone: 'chest', p: H([x * w ** .7, y, z]), make: glowDot(H([r * 1.3, r * .7, r * 1.3]), 0xff7a5a) }); }
    if (!s) p.push(e('head', [.03, 1.04, 0], [.012, .07, .012], 0x7fbf3a, .01), e('head', [.03, 1.11, .035], [.02, .012, .05], 0x9be04a, .01), e('head', [.03, 1.11, -.035], [.02, .012, .05], 0x9be04a, .01));
  } });
  return cute({ ...d, grain: .09 * h, fur: 0, hide: 'wrinkle', tufts: 5200, paint: (v, n, c, bn) => { const y = v.y / h; mix(c, 0x3a2716, ss(.5, .8, Math.sin((v.x + v.z) / h * 60 + noise3(v.x / h * 9, y * 5, v.z / h * 9) * 6)) * .55); if (bn !== 'head') mix(c, 0x6f9a3a, ss(.45, .9, n.y) * .6); } } as CreatureDef, s);
};

/** Åska: pansrad skalbagge med blixthorn. */
const volt = (id: string, s: Stage) => cute(quad(id, {
  col: 0x2b3048, foot: 0x1c2032, scale: at(s, .72, 1.05, 1.85), L: .5, yF: .42, yB: .42, f: [.28, .2, .27], m: [.36, .22, .31], h: [.33, .22, .3], neck: [[.68, .46]], nr: [.17, .15],
  head: { r: [.17, .14, .17], snout: [.09, .05, .1, .07], jaw: .04, eye: [.05, 0xffe14a, .2], glowEye: 0xffe14a, eyeAt: [.76, .5, .135] }, leg: { w: .25, r: [.05, .04, .026], foot: [.07, .025, .045], sprawl: 1.1, three: true, xF: .42, xB: -.42 },
  deco: ({ p, ex, b, hx, hy, wings }) => {
    const shell = at(s, 0x3d6fd0, 0x4a4ec4, 0x3a2a8a); for (const z of S) { const w = 'w' + L(z); b[w] = ['body', [.16, .62, .06 * z]]; wings.push(w); p.push(E(w, [-.16, .52, .155 * z], [.47, .23, .19], shell, .02, [0, 0, .04])); for (let i = 0; i < 3; i++) p.push(glowing(C(w, [.08 - i * .2, .66 - i * .02, .2 * z], [-.04 - i * .2, .62 - i * .02, .3 * z], .02, .012, 0xffe14a, .01), 1)); }
    const H = at(s, .45, .85, 1.25), ye = 0xffd21a, z3: [number, number][] = [[0, .1], [.16, .26], [.1, .34], [.34, .56]]; for (let i = 0; i < 3; i++) p.push(glowing(C('head', [hx + .06 + z3[i][0] * H, hy + z3[i][1] * H, 0], [hx + .06 + z3[i + 1][0] * H, hy + z3[i + 1][1] * H, 0], .045 - i * .009, .036 - i * .01, ye, .012), .8));
    for (const z of S) { if (s) p.push(glowing(C('head', [hx + .06 + .34 * H, hy + .56 * H, 0], [hx + .06 + .5 * H, hy + .66 * H, .16 * H * z], .02, .007, ye, .01), .9)); ex.push({ bone: 'head', p: [hx + .1, hy + .08, .07 * z], make: horn([[0, 0, 0], [.1, .16, .08 * z], [.24, .2, .18 * z]], .012, 0x1c2032) }); if (s === 2) ex.push({ bone: 'jaw', p: [hx + .16, hy - .1, .08 * z], make: horn([[0, 0, 0], [.16, .0, .08 * z], [.28, .04, -.01 * z]], .035, 0xffd21a) }); }
  }, paint: coat({ belly: 0x5a5f7e }), hide: 'skin', grain: .06, relief: .4, lean: .08, bob: 1.3, height: at(s, .82, .95, 1.1) }), s);

/** Is: lurvig glaciärbjässe med snabel och kristaller. */
const frost = (id: string, s: Stage) => {
  const c = at(s, 0xe4f1f7, 0xbcdcec, 0x8fb9d6), d = quad(id, {
    col: c, foot: 0x6f93ad, scale: at(s, .72, 1.25, 2.3), L: .5, yF: .82, yB: .74, f: [.38, .4, .33], m: [.42, .36, .32], h: [.34, .34, .3], k: .14, neck: [[.72, 1.12]], nr: [.29, .25],
    head: { r: [.25, .27, .23], snout: [.1, .1, .15, .11], jaw: .05, eye: [.034, 0x2a7fd0, .15], eyeAt: [.9, 1.17, .17] }, ear: { kind: 'rund', r: .13, at: [.62, 1.14, .21] }, leg: { w: .2, r: [.15, .12, .11], foot: [.13, .07, .125], toes: 3, toeCol: 0xf3fbff, f: [.18, .28, .13], b: [.2, .28, .14] }, tail: { n: 2, len: .14, r: [.05, .03], drop: .3 },
    deco: ({ p, ex, hx, hy }) => { p.push(furry(E('head', [hx, hy + .25, 0], [.17, .12, .16], 0xffffff, .05), .16)); for (const z of S) { ex.push({ bone: 'head', p: [hx + .15, hy - .18, .13 * z], make: horn(s ? [[0, 0, 0], [.18, -.14, .06 * z], [.4, -.1, .1 * z], [.5, .1 * s, .06 * z]] : [[0, 0, 0], [.08, -.05, .02 * z], [.15, -.02, .03 * z]], .04 + .012 * s, 0xbdf0ff) }); }
      const n = at(s, 3, 6, 10); for (let i = 0; i < n; i++) { const u = i / Math.max(1, n - 1), z = i % 2 ? .1 : -.1; ex.push({ bone: 'body', p: [.38 - u * .8, 1.12 - u * .14, s ? z : 0], make: crystal(.045 + .015 * s, .16 + .1 * s * (.6 + Math.sin(u * 3.1) * .7), [-.35, 1, z * 2.4], 0x6fd8ff) }); } },
    paint: (q, n, k, bn) => { mix(k, 0x5f8fb8, ss(.7, .25, q.y) * .5); if (bn === 'body') mix(k, 0xffffff, ss(.3, .9, n.y) * .6); }, fur: .13, grain: .15, tufts: 8000, lean: .1 });
  const k = at(s, .72, 1.25, 2.3), tr: V3[] = ([[.98, 1.0, 0], [1.13, .82, 0], [1.22, .64, 0], [1.34, .52, 0], [1.48, .54, 0]] as V3[]).map(v => v.map(x => x * k) as V3), r = [.115, .09, .075, .062, .052].map(x => x * k), names: string[] = [];
  for (let i = 0; i < 4; i++) { const n = 'tr' + i; names.push(n); d.bones[n] = [i ? 'tr' + (i - 1) : 'head', tr[i]]; d.prims.push(furry(C(n, tr[i], tr[i + 1], r[i], r[i + 1], c, .04 * k), .03 * k)); }
  d.trunk = names; d.anchor = { bone: 'tr3', p: tr[4] }; return cute(d, s);
};

/** Sten: vandrande berg med glödande sprickor. */
const boulder = (id: string, s: Stage): CreatureDef => {
  const h = at(s, .85, 1.65, 3.2), d = ape(id, { fur: 0x77746c, skin: 0x8f8a7e, h, bulk: at(s, 1.2, 1.7, 2.1), tail: false, plain: true, glowEye: 0xffa53a, deco: ({ p, ex, e, H, w }) => {
    const R = (i: number) => .5 + .5 * Math.sin(i * 12.9898); for (let i = 0; i < 9 + s * 3; i++) p.push(e('chest', [-.1 + R(i) * .16 - .05 * w, .5 + R(i + 9) * .27, (R(i + 21) - .5) * .3 * w], [.05 + R(i + 3) * .04 * w, .045 + R(i + 5) * .035 * w, .05 + R(i + 7) * .04 * w], i % 3 ? 0x67645d : 0x8d887c, .012, [R(i), R(i + 1), R(i + 2)]));
    for (const z of S) { const n = z > 0 ? 'L' : 'R', sx = .13 * w ** .95; p.push(e('ua' + n, [0, .7, (sx + .03) * z], [.08 * w, .07 * w, .07 * w], 0x6b675f, .012, [.4 * z, .3, 0]), e('fa' + n, [.0, .37, (sx + .17) * z], [.062 * w, .085 * w ** .6, .06 * w], 0x7d796f, .012, [0, .4, .2])); if (s === 2) ex.push({ bone: 'ua' + n, p: H([-.02, .77, (sx + .04) * z]), make: crystal(.035 * h, .2 * h, [-.3, 1, .5 * z], 0xffb24a) }); }
    p.push(e('head', [.02, .95, 0], [.1, .05, .09], 0x5f7f3a, .02), e('head', [.12, .905, 0], [.05, .025, .09], 0x5a574f, .012)); if (s) p.push(e('chest', [-.08, .76, 0], [.1 * w, .04, .14 * w], 0x5f7f3a, .02));
  } });
  return cute({ ...d, grain: .11 * h, fur: 0, hide: 'wrinkle', tufts: 0, relief: 1, paint: (v, n, c) => { const f = 7 / h, [a, b] = cells(v.x * f, v.y * f, v.z * f); mix(c, 0x35322d, ss(.12, .03, b - a) * .8); if (s) mix(c, 0xff7a1a, ss(.035, .005, b - a) * ss(.62, .5, noise3(v.x * f * .6, v.y * f * .6, v.z * f * .6))); mix(c, 0x6b8a3e, ss(.55, .95, n.y) * .6); } } as CreatureDef, s);
};

/** Skugga: nattkatt med lysande ränder. */
const shade = (id: string, s: Stage): CreatureDef => {
  const k = at(s, .5, 1.0, 1.95), gl = at(s, 0xb98aff, 0x9a6bff, 0x62e8ff), d = cat(id, { fur: 0x2a2140, belly: 0x3f3160, s: k, mane: false, pattern: 'ingen', glowEye: at(s, 0xffe06a, 0xff7adf, 0x62e8ff), deco: ({ p, ex, m }) => {
    const c = (bn: string, a: V3, b: V3, r0: number, r1: number) => p.push(glowing(furry(C(bn, m(a), m(b), r0 * k, r1 * k, gl, .012 * k), 0), 1));
    for (const z of S) { for (let i = 0; i < 4; i++) { const x = .34 - i * .22; c('body', [x, .9, .1 * z], [x - .07, .72, .185 * z], .013, .007); } c('head', [.9, 1.075, .05 * z], [.72, 1.1, .1 * z], .009, .005); p.push(furry(C('head', m([.68, 1.13, .1 * z]), m([.56 - .05 * s, 1.27 + .06 * s, .15 * z]), .04 * k, .01 * k, 0x2a2140, .03 * k), .06 * k)); if (s === 2) ex.push({ bone: 'head', p: m([.72, 1.12, .05 * z]), make: horn([m([0, 0, 0]), m([-.12, .16, .05 * z]), m([-.32, .22, .1 * z])], .03 * k, 0x8d7bd0) }); }
    if (s) for (let i = 0; i < 4; i++) p.push(furry(C(i < 2 ? 'neck' : 'body', m([.56 - i * .16, 1.02 - i * .03, 0]), m([.42 - i * .16, 1.13 - i * .03, 0]), .07 * k, .02 * k, 0x4a3478, .04 * k), .2 * k)); ex.push({ bone: 'head', p: m([.87, 1.1, 0]), make: glowDot(m([.012, .024, .014]), gl) });
  } });
  d.prims.push(glowing(furry(E('tail3', [-1.4 * k, .54 * k, 0], [.09 * k, .07 * k, .06 * k], gl, .03 * k), .2 * k), .7));
  return cute({ ...d, fur: .05 * k, grain: .1 * k, tufts: 5600 } as CreatureDef, s);
};

/** Drake: från snubblande unge till Stjärndraken. */
const drake = (id: string, s: Stage) => {
  const col = at(s, 0xc9574a, 0x9a3558, 0x2b2a6a), mem = at(s, 0xf2b56a, 0xf08a5a, 0x7a5cff), d = quad(id, {
    col, scale: at(s, .68, 1.3, 2.05), L: .5, yF: .72, yB: .68, f: [.31, .3, .24], m: [.38, .26, .22], h: [.3, .26, .23], k: .12, neck: at<[number, number][]>(s, [[.72, 1.02]], [[.72, 1.05], [.92, 1.28]], [[.72, 1.1], [.88, 1.42], [1.12, 1.56]]), nr: [.2, .13],
    head: { r: [.19, .15, .14], snout: [.24, .07, .115, .075], jaw: .05, eye: [.038, 0xffd23a, .45, true], glowEye: s === 2 ? 0xfff0a0 : undefined }, leg: { w: .17, r: [.12, .075, .06], foot: [.11, .05, .085], toes: 3, claw: .07, f: [.17, .25, .11], b: [.2, .27, .12] }, tail: { n: 6, len: at(s, .8, 1.15, 1.5), r: [.17, .025], drop: .35, curl: .3 },
    deco: ({ p, ex, b, hx, hy, wings, tailPts }) => {
      const W = at(s, .45, 1.0, 1.35); for (const z of S) { const w = 'w' + L(z), o: V3 = [.12, .95, .12 * z]; b[w] = ['body', o]; wings.push(w); const tip = (a: number, r: number): V3 => [o[0] - Math.cos(a) * r * W, o[1] + Math.sin(a) * r * W, o[2] + .3 * r * W * z], el: V3 = tip(1.5, .62); p.push(C(w, o, el, .05, .035, col, .03));
        const F = [2.0, 1.15, .7, .25].map((a, i) => tip(a, 1.28 - i * .09)); F.forEach(f => p.push(C(w, el, f, .028, .01, col, .012)));
        const rel = (v: V3): V3 => [v[0] - o[0], v[1] - o[1], v[2] - o[2]]; ex.push({ bone: w, p: o, make: membrane(rel(el), [...F.map(rel), [-.38, .02, .03 * z]], mem, s === 2 ? .35 : .05) }); 
        ex.push({ bone: 'head', p: [hx - .06, hy + .1, .08 * z], make: horn([[0, 0, 0], [-.14, .12 + .05 * s, .04 * z], [-.24 - .12 * s, .14 + .12 * s, .07 * z]], .035 + .008 * s, s === 2 ? 0xd9d2ff : 0xeadcb8) }); }
      const n = at(s, 6, 8, 11); for (let i = 0; i < n; i++) { const u = i / (n - 1), x = .6 - u * 1.2; p.push(s === 2 ? glowing(C('body', [x, 1.0 - u * .12, 0], [x - .07, 1.17 - u * .14, 0], .045, .01, 0x9a8aff, .03), .6) : C('body', [x, 1.0 - u * .12, 0], [x - .06, 1.12 - u * .12, 0], .04, .01, mem, .03)); }
      const e = tailPts.at(-1)!; p.push(E('tail5', [e[0] - .06, e[1] + .02, 0], [.15 + .03 * s, .08 + .03 * s, .03], mem, .04));
      if (s === 2) for (let i = 0; i < 30; i++) { const a = i * 2.4, x = .45 - (i / 30) * 1.0, y = .78 + Math.sin(a) * .17, z = (.215 - Math.abs(y - .74) * .25) * (i % 2 ? 1 : -1); ex.push({ bone: 'body', p: [x, y, z], make: glowDot(.009 + (i % 5) * .0035, i % 3 ? 0xffffff : 0x9fe0ff) }); }
    }, paint: coat({ belly: at(s, 0xffe3a8, 0xf6c08a, 0x8f7ae0), back: at(s, 0x8a2f34, 0x4f1838, 0x12113a), backAmt: .6 }), hide: 'scale', grain: .055, relief: .7, res: 160, lean: .12, height: at(s, 1.25, 1.75, 2.2), reach: s ? .2 : 0 });
  return cute(d, s);
};

const FAMILIES: [string, (id: string, s: Stage) => CreatureDef][] = [['ember', ember], ['tide', tide], ['grove', grove], ['volt', volt], ['frost', frost], ['boulder', boulder], ['shade', shade], ['drake', drake]];
export const monsters: Record<string, () => Raw> = Object.fromEntries(FAMILIES.flatMap(([n, f]) => ([0, 1, 2] as const).map(s => [n + (s + 1), () => f(n + (s + 1), s)])));
