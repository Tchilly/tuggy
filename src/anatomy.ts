// Gemensamma byggklossar för alla figurer: ben, svans, ögon, skalning och en allmän fyrfoting.
import * as THREE from 'three';
import type { CreatureDef, Extra, LimbDef } from './creature';
import { eye, horn, dot, tooth } from './parts';
import { C, E, cells, furry, noise3, type Paint, type Prim, type V3 } from './sdf';

export type Bones = CreatureDef['bones'];
export type Raw = Omit<CreatureDef, 'grain'>;
export const S = [1, -1] as const , L = (s: number) => (s > 0 ? 'L' : 'R');
export const mix = (c: THREE.Color, h: number, t: number) => c.lerp(_c.set(h), Math.max(0, Math.min(1, t)));
const _c = new THREE.Color();
export const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export interface LegOpt { x: number; y: number; w: number; knee: V3; ankle: V3; r: [number, number, number]; foot: V3; col: number; footCol?: number; k?: number; pole: V3; bulk?: V3; toes?: number; toeCol?: number; claw?: number }
/** Ett par speglade ben. */
export function legs(name: string, o: LegOpt, bones: Bones, prims: Prim[], limbs: LimbDef[], extras: Extra[], phase = 0) {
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
export function tail(pts: V3[], r: [number, number], col: number, bones: Bones, prims: Prim[], tip?: { r: V3; col: number }, bare = false): string[] {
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
export const eyes = (x: number, y: number, z: number, r: number, look: V3, iris: number, lid: number, angry = 0.3, slit = false): Extra[] =>
  S.map(s => ({ bone: 'head', p: [x, y, z * s] as V3, make: eye(r, [look[0], look[1], look[2] * s], iris, lid, angry, slit), blink: true }));

/** Skalar huvudet och allt som sitter på det. */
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

const scaledMake = (mk: () => THREE.Object3D, s: number) => () => { const g = new THREE.Group(); g.add(mk()); g.scale.setScalar(s); const o = new THREE.Group(); o.add(g); return o; };
/** Skalar en hel figur. Målningen räknar kvar i ursprungliga mått. */
export function scaleDef<T extends Raw & { grain?: number }>(d: T, s: number): T {
  if (s === 1) return d;
  const mv = (p: V3): V3 => [p[0] * s, p[1] * s, p[2] * s], paint = d.paint, v = new THREE.Vector3();
  if (paint) d.paint = (p, n, c, b) => paint(v.copy(p).divideScalar(s), n, c, b);
  for (const b in d.bones) d.bones[b][1] = mv(d.bones[b][1]);
  for (const p of d.prims) { p.k *= s; if (p.fur) p.fur *= s; if (p.c) { p.c = mv(p.c); p.r = mv(p.r!); } else { p.a = mv(p.a!); p.b = mv(p.b!); p.ra! *= s; p.rb! *= s; } }
  for (const e of d.extras) { e.p = mv(e.p); e.make = scaledMake(e.make, s); }
  d.anchor.p = mv(d.anchor.p); d.height *= s; d.back *= s; d.crouch *= s; d.stride *= s; d.skin *= s; if (d.fur) d.fur *= s; if (d.grain) d.grain *= s;
  return d;
}

export interface PaintOpt { belly?: number; bellyAmt?: number; back?: number; backAmt?: number; stripe?: [number, number, number]; spot?: [number, number, number]; sock?: [number, number]; crack?: [number, number, number]; face?: number }
/** Vanlig teckning: ljus mage, mörk rygg, ränder, fläckar, strumpor och fjällkanter. */
export const coat = (o: PaintOpt): Paint => (q, n, c, bn) => {
  const trunk = bn === 'body' || bn.startsWith('tail') || bn === 'neck' || bn.startsWith('nk') || bn === 'chest', head = bn === 'head' || bn === 'jaw';
  if (o.back !== undefined && !head) mix(c, o.back, ss(.1, .85, n.y) * (o.backAmt ?? .7));
  if (o.stripe && !head) { const [h, f, a] = o.stripe, w = Math.sin(q.x * f + noise3(q.x * f * .35, q.y * f * .3, 3) * 4); mix(c, h, ss(.3, .7, w) * ss(-.35, .3, n.y + (trunk ? 0 : .3)) * a); }
  if (o.spot && !head) { const [h, f, t] = o.spot, [d] = cells(q.x * f, q.y * f, q.z * f); mix(c, h, ss(t, t - .08, d) * ss(-.5, 0, n.y)); }
  if (o.belly !== undefined && (trunk || bn === 'jaw')) mix(c, o.belly, ss(-.2, -.7, n.y - (bn === 'neck' || bn.startsWith('nk') ? n.x * .5 : 0)) * (o.bellyAmt ?? .9));
  if (o.sock && /^(fl|hl|ml)/.test(bn)) mix(c, o.sock[0], ss(o.sock[1] + .04, o.sock[1] - .04, q.y));
  if (o.crack) { const [h, f, a] = o.crack, [d1, d2] = cells(q.x * f, q.y * f, q.z * f); mix(c, h, ss(.1, .02, d2 - d1) * a); }
};

export interface QuadOpt {
  col: number; foot?: number; scale: number;
  /** halva kroppslängden, kroppens mitthöjd fram och bak */
  L: number; yF: number; yB: number; f: V3; m: V3; h: V3; k?: number;
  /** nackens punkter fram till huvudets mitt */
  neck: [number, number][]; nr: [number, number];
  head: { r: V3; col?: number; snout: [number, number, number, number]; snoutCol?: number; snoutR?: number; jaw?: number; eye: [number, number, number?, boolean?]; eyeAt?: V3; glowEye?: number; beak?: boolean };
  ear?: { kind: 'rund' | 'blad' | 'lång'; r: number; col?: number; at?: [number, number, number] };
  leg: { w: number; r: V3; foot: V3; toes?: number; toeCol?: number; claw?: number; f?: V3; b?: V3; sprawl?: number; xF?: number; xB?: number; three?: boolean };
  tail?: { n?: number; len: number; r: [number, number]; drop: number; curl?: number; tip?: { r: V3; col: number }; bare?: boolean };
  paint?: Paint; deco?: (c: Deco) => void;
  fur?: number; tufts?: number; grain?: number; hide?: CreatureDef['hide']; relief?: number; res?: number;
  lean?: number; height?: number; bob?: number; reach?: number;
}
export interface Deco { p: Prim[]; ex: Extra[]; b: Bones; hx: number; hy: number; o: QuadOpt; wings: string[]; tailPts: V3[] }
/** Allmän fyrfoting. Mått i ungefär meter innan scale. */
export function quad(id: string, o: QuadOpt): CreatureDef {
  const g = o.col, k = o.k ?? .1, sx = o.L * .8, H = o.head, [hx, hy] = o.neck.at(-1)!, n0: [number, number] = [sx + o.f[0] * .35, o.yF + o.f[1] * .3], pts = [n0, ...o.neck];
  const b: Bones = { body: [null, [0, (o.yF + o.yB) / 2, 0]], neck: ['body', [n0[0], n0[1], 0]] };
  const p: Prim[] = [E('body', [sx * .85, o.yF, 0], o.f, g, k), E('body', [0, (o.yF + o.yB) / 2, 0], o.m, g, k), E('body', [-sx * .85, o.yB, 0], o.h, g, k)], ex: Extra[] = [], l: LimbDef[] = [];
  let last = 'neck';
  for (let i = 0; i < pts.length - 1; i++) {
    const nm = i ? 'nk' + i : 'neck'; if (i) { b[nm] = [last, [pts[i][0], pts[i][1], 0]]; last = nm; }
    const R = (j: number) => o.nr[0] + (o.nr[1] - o.nr[0]) * (j / (pts.length - 1)); p.push(C(nm, [pts[i][0], pts[i][1], 0], [pts[i + 1][0], pts[i + 1][1], 0], R(i), R(i + 1), g, k));
  }
  b.head = [last, [hx - H.r[0] * .5, hy, 0]];
  const [sl, sd, r0, r1] = H.snout, x0 = hx + H.r[0] * .45, x1 = x0 + sl, y1 = hy - sd, hc = H.col ?? g, sc = H.snoutCol ?? hc, jr = H.jaw ?? r1 * .6, jy = -Math.min(r0, r1) * .75 - jr * .35;
  b.jaw = ['head', [x0 - sl * .1, hy + jy * .7, 0]];
  p.push(E('head', [hx, hy, 0], H.r, hc, k * .6)); const sn = C('head', [x0, hy - H.r[1] * .15, 0], [x1, y1, 0], r0, r1, sc, k * .5), jw = C('jaw', [x0, hy - H.r[1] * .15 + jy, 0], [x1 - r1 * .4, y1 + jy, 0], jr * 1.15, jr * .8, sc, k * .18);
  if (H.beak) { sn.fur = jw.fur = 0; } p.push(sn, jw);
  const E3 = H.eyeAt ?? [hx + H.r[0] * .6, hy + H.r[1] * .32, H.r[2] * .76];
  if (H.glowEye) for (const s of S) ex.push({ bone: 'head', p: [E3[0], E3[1], E3[2] * s], make: glowDot([H.eye[0], H.eye[0] * .55, H.eye[0]], H.glowEye), blink: true });
  else ex.push(...eyes(E3[0], E3[1], E3[2], H.eye[0], [.62, .05, .78], H.eye[1], hc, H.eye[2] ?? .3, H.eye[3]));
  for (const s of S) { ex.push({ bone: 'head', p: [x1 + r1 * .8, y1 + r1 * .45, r1 * .42 * s], make: dot([r1 * .12, r1 * .15, r1 * .12], 0x17100e, .5) }); }
  const ears: string[] = [];
  if (o.ear) for (const s of S) {
    const n = 'ear' + L(s), [ax, ay, az] = o.ear.at ?? [hx - H.r[0] * .35, hy + H.r[1] * .75, H.r[2] * .7], r = o.ear.r, c = o.ear.col ?? hc; ears.push(n); b[n] = ['head', [ax, ay, az * s]];
    const sz: V3 = o.ear.kind === 'rund' ? [r * .28, r, r * .95] : o.ear.kind === 'blad' ? [r * .3, r * 1.25, r * .6] : [r * .28, r * 2.2, r * .5];
    p.push(E(n, [ax - r * .1, ay + sz[1] * .7, (az + r * .3) * s], sz, c, r * .3, [.45 * s, -.35 * s, .15]), E(n, [ax + r * .1, ay + sz[1] * .7, (az + r * .32) * s], [sz[0] * .7, sz[1] * .68, sz[2] * .62], new THREE.Color(c).multiplyScalar(.55).getHex(), r * .08, [.45 * s, -.35 * s, .15]));
  }
  const q = o.leg, sp = q.sprawl ?? 0, fy = q.foot[1] * 1.05, xf = q.xF ?? sx, xb = q.xB ?? -sx;
  const side = (nm: string, x: number, y: number, kn: number, bulk: V3 | undefined, th: number, pole: number, ph: number) => legs(nm, { x, y: y * (sp ? .9 : .86), w: q.w, knee: [x + kn, y * (sp ? .72 : .47), q.w * (1 + sp * .9) + .01], ankle: [x + kn * -.15, fy, q.w * (1 + sp * .8) + .005], r: [q.r[0] * th, q.r[1], q.r[2]], foot: q.foot, col: g, footCol: o.foot ?? g, pole: [pole, sp ? .4 : 0, sp ? .8 : 0], bulk, toes: q.toes, toeCol: q.toeCol, claw: q.claw, k: k * .7 }, b, p, l, ex, ph);
  side('fl', xf, o.yF, -.07 * o.yF, q.f, 1, -1, 0); side('hl', xb, o.yB, .13 * o.yB, q.b, 1.15, 1, .3); if (q.three) side('ml', (xf + xb) / 2, (o.yF + o.yB) / 2, .02, undefined, 1, 1, .5);
  let t: string[] | undefined; const tp: V3[] = [];
  if (o.tail) { const T = o.tail, n = T.n ?? 4, x = -sx * .85 - o.h[0] * .8, y = o.yB + o.h[1] * .35; for (let i = 0; i <= n; i++) { const u = i / n; tp.push([x - T.len * u, Math.max(T.r[1] * 1.2, y - T.drop * Math.sin(u * Math.PI * .5) + (T.curl ?? 0) * u * u), 0]); } t = tail(tp, T.r, g, b, p, T.tip, T.bare); }
  const wings: string[] = []; const height = o.height ?? Math.max(hy + H.r[1] * 1.15, o.yF + o.f[1], o.yB + o.h[1]);
  o.deco?.({ p, ex, b, hx, hy, o, wings, tailPts: tp });
  return scaleDef({ id, bones: b, prims: p, extras: ex, legs: l, tail: t, ears: ears.length ? ears : undefined, wings: wings.length ? wings : undefined, jaw: 'jaw', anchor: { bone: 'head', p: [x1 - r1 * .1, y1 + jy * .55, 0] },
    height, back: sx * .85 + o.h[0] + (o.tail?.len ?? 0) * .85, lean: o.lean ?? .12, crouch: height * .075, stride: o.yF * .32, res: o.res ?? 130, skin: height * .034, bob: o.bob, reach: o.reach, paint: o.paint, fur: o.fur, tufts: o.tufts, grain: o.grain ?? height * .08, hide: o.hide, relief: o.relief }, o.scale);
}
/** Lysande prick, för ögon och magiska detaljer. */
export function glowDot(r: number | V3, c: number) {
  return () => { const m = dot(r, c)(); (m as THREE.Mesh).material = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.6) }); const g = new THREE.Group(); g.add(m); return g; };
}
/** Ryggplatta: tunn, spetsig drake-form. */
export const plate = (w: number, h: number, dir: V3, c: number) => () => {
  const s = new THREE.Shape(); s.moveTo(-w * .45, -h * .12); s.quadraticCurveTo(-w * 1.05, h * .4, 0, h); s.quadraticCurveTo(w * .95, h * .36, w * .45, -h * .12); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w * .1, bevelEnabled: true, bevelSize: w * .08, bevelThickness: w * .08, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -w * .05), p = g.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(c), b = new THREE.Color(c).multiplyScalar(.32), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const u = Math.max(0, Math.min(1, p.getY(i) / h)); k.copy(b).lerp(a, Math.sin(Math.min(1, u * 1.15) * Math.PI) * .9 + .1); col.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 })); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize()); const o = new THREE.Group(); o.add(m); return o;
};
/** Vinghud spänd mellan fingrar som utgår från hub, med bågformad bakkant. */
export const membrane = (hub: V3, tips: V3[], c: number, glow = 0) => () => {
  const pos: number[] = [], col: number[] = [], idx: number[] = [], A = new THREE.Color(c), D = new THREE.Color(c).multiplyScalar(.45), k = new THREE.Color(), H = new THREE.Vector3(...hub), R = 6, N = 8;
  for (let f = 0; f < tips.length - 1; f++) for (let i = 0; i <= N; i++) for (let j = 0; j <= R; j++) {
    const u = i / N, a = new THREE.Vector3(...tips[f]).lerp(new THREE.Vector3(...tips[f + 1]), u), r = (j / R) * (1 - .24 * Math.sin(u * Math.PI)), v = H.clone().lerp(a, r); v.z += Math.sin(u * Math.PI) * Math.sin((j / R) * Math.PI) * .03; pos.push(v.x, v.y, v.z);
    k.copy(D).lerp(A, .35 + .65 * Math.sin(u * Math.PI)).multiplyScalar(.75 + .35 * (j / R)); col.push(k.r, k.g, k.b); const q = (f * (N + 1) + i) * (R + 1) + j; if (i < N && j < R) idx.push(q, q + 1, q + R + 1, q + 1, q + R + 2, q + R + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const o = new THREE.Group(); o.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .6, emissive: c, emissiveIntensity: glow }))); return o;
};
export const crystal = (r: number, h: number, dir: V3, c: number) => () => {
  const g = new THREE.CylinderGeometry(r * .72, r, h * .72, 6, 1).translate(0, h * .36, 0), t = new THREE.ConeGeometry(r * .72, h * .28, 6).translate(0, h * .86, 0), m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .55, roughness: .15, flatShading: true });
  const o = new THREE.Group(); o.add(new THREE.Mesh(g, m), new THREE.Mesh(t, m)); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize()); return o;
};
export { C, E, cells, furry, noise3, horn, dot, tooth, eye };
export type { Paint, Prim, V3, Extra, LimbDef, CreatureDef };
