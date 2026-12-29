// Bygger mjuka, lerliknande modeller: former smälts ihop i ett distansfält,
// görs till ett nät med surface nets och får benvikter från formerna.
import * as THREE from 'three';

export type V3 = [number, number, number];
export interface Prim {
  bone: string; color: THREE.Color; k: number;
  /** ellipsoid */
  c?: V3; r?: V3; inv?: THREE.Matrix3;
  /** kapsel med två radier */
  a?: V3; b?: V3; ra?: number; rb?: number;
  /** pälslängd, ersätter figurens standard */
  fur?: number;
  /** egenlysande, 0..1 */
  glow?: number;
  /** människans delar, färgas i shadern: 0 bål, 1 arm, 2 ben, 3 hår och skor */
  part?: 0 | 1 | 2 | 3;
}
/** Sätter pälslängd på en form. */
export const glowing = (p: Prim, glow = 1): Prim => ({ ...p, glow });
export const furry = (p: Prim, fur: number): Prim => ({ ...p, fur });
export type Paint = (p: THREE.Vector3, n: THREE.Vector3, col: THREE.Color, bone: string) => void;

const col = (c: number) => new THREE.Color(c);
/** Ellipsoid. rot = euler i radianer. */
export function E(bone: string, c: V3, r: V3, color: number, k = 0.08, rot?: V3): Prim {
  const p: Prim = { bone, c, r, color: col(color), k };
  if (rot) p.inv = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).transpose());
  return p;
}
/** Kapsel från a till b. */
export function C(bone: string, a: V3, b: V3, ra: number, rb: number, color: number, k = 0.08): Prim {
  return { bone, a, b, ra, rb, color: col(color), k };
}

/** Platt, enhetlig form av Prim så att distansberäkningen blir snabb. */
class Flat {
  cone: boolean; rot = false; k: number;
  x: number; y: number; z: number; a: number; b: number; c: number; l = 0; ra = 0; dr = 0;
  e0 = 1; e1 = 0; e2 = 0; e3 = 0; e4 = 1; e5 = 0; e6 = 0; e7 = 0; e8 = 1;
  constructor(p: Prim) {
    this.k = p.k; this.cone = !p.c;
    if (p.c) {
      [this.x, this.y, this.z] = p.c; [this.a, this.b, this.c] = p.r!.map(v => 1 / v) as V3; this.l = -Math.min(...p.r!);
      if (p.inv) { this.rot = true; [this.e0, this.e1, this.e2, this.e3, this.e4, this.e5, this.e6, this.e7, this.e8] = p.inv.elements; }
    } else {
      [this.x, this.y, this.z] = p.a!; this.a = p.b![0] - this.x; this.b = p.b![1] - this.y; this.c = p.b![2] - this.z;
      this.l = 1 / (this.a * this.a + this.b * this.b + this.c * this.c); this.ra = p.ra!; this.dr = p.rb! - p.ra!;
    }
  }
}
function dist(p: Flat, x: number, y: number, z: number): number {
  let dx = x - p.x, dy = y - p.y, dz = z - p.z;
  if (p.cone) {
    let h = (dx * p.a + dy * p.b + dz * p.c) * p.l; h = h < 0 ? 0 : h > 1 ? 1 : h;
    dx -= p.a * h; dy -= p.b * h; dz -= p.c * h;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - p.ra - p.dr * h;
  }
  if (p.rot) {
    const rx = p.e0 * dx + p.e3 * dy + p.e6 * dz, ry = p.e1 * dx + p.e4 * dy + p.e7 * dz;
    dz = p.e2 * dx + p.e5 * dy + p.e8 * dz; dx = rx; dy = ry;
  }
  dx *= p.a; dy *= p.b; dz *= p.c;
  const k0 = Math.sqrt(dx * dx + dy * dy + dz * dz);
  dx *= p.a; dy *= p.b; dz *= p.c;
  const k1 = Math.sqrt(dx * dx + dy * dy + dz * dz);
  return k1 < 1e-6 ? p.l : (k0 * (k0 - 1)) / k1;
}
function field(prims: Flat[], x: number, y: number, z: number): number {
  let d = 1e3;
  for (let i = 0; i < prims.length; i++) {
    const p = prims[i], e = dist(p, x, y, z), g = d > e ? d - e : e - d;
    if (e < d) d = e;
    if (g < p.k) { const h = p.k - g; d -= (h * h * 0.25) / p.k; }
  }
  return d;
}

export function buildMesh(src: Prim[], boneIndex: Map<string, number>, res: number, paint?: Paint, smooth = 0.05, look: { fur: number; height: number; flow: (p: THREE.Vector3, bone: string, out: THREE.Vector3) => void; tufts?: number } = { fur: 0, height: 1, flow: (_p, _b, o) => o.set(-1, -.4, 0) }): THREE.BufferGeometry {
  const prims = src.map(p => new Flat(p)), box = new THREE.Box3();
  for (const p of src) {
    if (p.c) { const m = p.inv ? Math.max(...p.r!) : 0; const r = p.inv ? [m, m, m] : p.r!; box.expandByPoint(new THREE.Vector3(p.c[0] - r[0], p.c[1] - r[1], p.c[2] - r[2])); box.expandByPoint(new THREE.Vector3(p.c[0] + r[0], p.c[1] + r[1], p.c[2] + r[2])); }
    else for (const [q, r] of [[p.a!, p.ra!], [p.b!, p.rb!]] as [V3, number][]) { box.expandByPoint(new THREE.Vector3(q[0] - r, q[1] - r, q[2] - r)); box.expandByPoint(new THREE.Vector3(q[0] + r, q[1] + r, q[2] + r)); }
  }
  const size = box.getSize(new THREE.Vector3());
  const h = Math.max(size.x, size.y, size.z) / res;
  box.expandByScalar(h * 2.5);
  const o = box.min, s = box.getSize(new THREE.Vector3());
  const nx = Math.ceil(s.x / h) + 1, ny = Math.ceil(s.y / h) + 1, nz = Math.ceil(s.z / h) + 1;
  const F = new Float32Array(nx * ny * nz).fill(1);
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const local = new Map<number, Flat[]>(), maxK = Math.max(...prims.map(p => p.k));
  const B = 4, half = (B * h * Math.sqrt(3)) / 2;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const cx = o.x + (i + B / 2) * h, cy = o.y + (j + B / 2) * h, cz = o.z + (k + B / 2) * h, c = field(prims, cx, cy, cz);
    const skip = Math.abs(c) > half * 2.2;
    const near = skip ? prims : prims.filter(p => dist(p, cx, cy, cz) < Math.max(c, 0) + maxK + half * 3.2);
    local.set(id(i, j, k), near);
    for (let kk = k; kk < Math.min(nz, k + B); kk++) for (let jj = j; jj < Math.min(ny, j + B); jj++) for (let ii = i; ii < Math.min(nx, i + B); ii++)
      F[id(ii, jj, kk)] = skip ? c : field(near, o.x + ii * h, o.y + jj * h, o.z + kk * h);
  }
  const at = (x: number, y: number, z: number) => { const q = (v: number, m: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor((v - m) / h / B) * B)); return local.get(id(q(x, o.x, nx), q(y, o.y, ny), q(z, o.z, nz))) ?? prims; };
  const vid = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [], idx: number[] = [];
  const cor = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0;
    for (let q = 0; q < 8; q++) { v[q] = F[id(i + cor[q][0], j + cor[q][1], k + cor[q][2])]; if (v[q] < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of edges) {
      if ((v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]);
      x += cor[a][0] + (cor[b][0] - cor[a][0]) * t; y += cor[a][1] + (cor[b][1] - cor[a][1]) * t; z += cor[a][2] + (cor[b][2] - cor[a][2]) * t; n++;
    }
    vid[id(i, j, k)] = pos.length / 3;
    pos.push(o.x + (i + x / n) * h, o.y + (j + y / n) * h, o.z + (k + z / n) * h);
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const f = F[id(i, j, k)] < 0;
    if (f !== F[id(i + 1, j, k)] < 0) quad(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j, k)], vid[id(i, j - 1, k)], !f);
    if (f !== F[id(i, j + 1, k)] < 0) quad(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], vid[id(i, j, k - 1)], !f);
    if (f !== F[id(i, j, k + 1)] < 0) quad(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i, j, k)], vid[id(i - 1, j, k)], !f);
  }

  const N = pos.length / 3;
  const nor = new Float32Array(N * 3), colr = new Float32Array(N * 3), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4);
  const flow = new Float32Array(N * 3), furA = new Float32Array(N * 3), partA = src.some(p => p.part !== undefined) ? new Float32Array(N * 4) : undefined, names = [...boneIndex.keys()], Fl = new THREE.Vector3(), F1 = new THREE.Vector3(), rAo = [0.025, 0.07, 0.15].map(r => r * look.height);
  const P = new THREE.Vector3(), Nn = new THREE.Vector3(), Cc = new THREE.Color();
  const ds = new Float32Array(prims.length), bw = new Float32Array(boneIndex.size), e = h * 0.6, cs = h * 0.55;
  for (let i = 0; i < N; i++) {
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    const near = at(x, y, z); Nn.set(field(near, x + e, y, z) - field(near, x - e, y, z), field(near, x, y + e, z) - field(near, x, y - e, z), field(near, x, y, z + e) - field(near, x, y, z - e)).normalize();
    const d = Math.max(-h, Math.min(h, field(near, x, y, z))) * 0.8;
    x -= Nn.x * d; y -= Nn.y * d; z -= Nn.z * d;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    nor[i * 3] = Nn.x; nor[i * 3 + 1] = Nn.y; nor[i * 3 + 2] = Nn.z;
    let dm = 1e9, own = 0;
    for (let q = 0; q < prims.length; q++) { ds[q] = dist(prims[q], x, y, z); if (ds[q] < dm) { dm = ds[q]; own = q; } }
    Cc.setRGB(0, 0, 0); let tw = 0, fur = 0, gl = 0; bw.fill(0);
    for (let q = 0; q < prims.length; q++) {
      const w = Math.exp(-(ds[q] - dm) / cs);
      if (w > 0.001) { const c = src[q].color; Cc.r += c.r * w; Cc.g += c.g * w; Cc.b += c.b * w; tw += w; fur += w * (src[q].fur ?? look.fur); gl += w * (src[q].glow ?? 0); if (partA && src[q].part !== undefined) partA[i * 4 + src[q].part!] += w; }
      const bi = boneIndex.get(src[q].bone)!;
      bw[bi] = Math.max(bw[bi], Math.exp(-(ds[q] - dm) / smooth));
    }
    Cc.multiplyScalar(1 / tw);
    paint?.(P.set(x, y, z), Nn, Cc, src[own].bone);
    // målad skugga: veck mörknar, ovansidan ljusnar, fötterna blir jordiga
    let occ = 0; rAo.forEach((r, q) => { occ += Math.max(0, 1 - field(prims, x + Nn.x * r, y + Nn.y * r, z + Nn.z * r) / r) * [0.3, 0.4, 0.35][q]; });
    const blot = noise3(x / look.height * 7, y / look.height * 7, z / look.height * 7), ao = Math.max(0.3, 1 - occ * 1.15), top = 0.84 + 0.2 * Nn.y + 0.22 * (blot - 0.5);
    const n = ao * top, dirt = Math.max(0, 1 - y / (look.height * 0.16)) * 0.3 + (1 - ao) * 0.35;
    colr[i * 3] = Cc.r * n * (1 + dirt * 0.12); colr[i * 3 + 1] = Cc.g * n * (1 - dirt * 0.2); colr[i * 3 + 2] = Cc.b * n * (1 - dirt * 0.42);
    // pälsens riktning, blandad mellan skelettdelar
    Fl.set(0, 0, 0); for (let b = 0; b < bw.length; b++) if (bw[b] > 0.02) { look.flow(P, names[b], F1); Fl.addScaledVector(F1.normalize(), bw[b]); }
    Fl.addScaledVector(Nn, -Fl.dot(Nn)); if (Fl.lengthSq() < 1e-5) Fl.set(-Nn.y, Nn.x, 0.01); Fl.normalize();
    flow[i * 3] = Fl.x; flow[i * 3 + 1] = Fl.y; flow[i * 3 + 2] = Fl.z; furA[i * 3] = fur / tw; furA[i * 3 + 2] = gl / tw; if (partA) for (let q = 0; q < 4; q++) partA[i * 4 + q] /= tw;
    let sum = 0;
    for (let s4 = 0; s4 < 4; s4++) {
      let best = 0; for (let b = 1; b < bw.length; b++) if (bw[b] > bw[best]) best = b;
      si[i * 4 + s4] = best; sw[i * 4 + s4] = bw[best]; sum += bw[best]; bw[best] = 0;
    }
    for (let s4 = 0; s4 < 4; s4++) sw[i * 4 + s4] /= sum;
  }
  const g = new THREE.BufferGeometry();
  const core = idx.length;
  // pälstestar som bryter siluetten: smala blad som ärver färg och benvikter
  const cand: number[] = []; for (let i = 0; i < N; i++) if (furA[i * 3] > 0.004) cand.push(i);
  const M = Math.min(look.tufts ?? 5200, Math.floor(cand.length * 0.6)), T = N + M * 5, grow = <A extends Float32Array | Uint16Array>(a: A, w: number): A => { const o = new (a.constructor as new (n: number) => A)(T * w); o.set(a as never); return o; };
  const p2 = grow(new Float32Array(pos), 3), n2 = grow(nor, 3), c2 = grow(colr, 3), s2 = grow(si, 4), w2 = grow(sw, 4), f2 = grow(flow, 3), u2 = grow(furA, 3), pt = partA && grow(partA, 4);
  let sd = 9; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, D = new THREE.Vector3(), Si = new THREE.Vector3(), Q = new THREE.Vector3();
  for (let m = 0; m < M; m++) {
    const i = cand[Math.floor(rnd() * cand.length)], long = Math.min(1, furA[i * 3] / (look.height * 0.07)), len = furA[i * 3] * (0.7 + 0.7 * rnd()), wd = Math.min(len * (0.11 + 0.05 * long), h * 1.4) * (0.7 + 0.6 * rnd()), v0 = N + m * 5, tone = 1 + (rnd() - 0.5) * (0.12 + 0.2 * long);
    Nn.fromArray(nor, i * 3); Fl.fromArray(flow, i * 3); Si.crossVectors(Nn, Fl); D.copy(Fl).addScaledVector(Nn, (0.16 + 0.12 * long) + 0.26 * rnd()).addScaledVector(Si, (rnd() - 0.5) * 0.6).normalize(); Si.crossVectors(Nn, D).normalize(); P.fromArray(pos, i * 3).addScaledVector(Nn, -h * 0.25);
    for (let q = 0; q < 5; q++) {
      const t = q < 2 ? 0 : q < 4 ? 0.5 : 1, side = q === 4 ? 0 : (q % 2 ? 1 : -1) * wd * (t ? 0.8 : 1), v = v0 + q, k = tone * (0.92 - 0.06 * long + (0.14 + 0.2 * long) * t);
      Q.copy(P).addScaledVector(D, len * t).addScaledVector(Nn, -len * 0.26 * t * t).addScaledVector(Si, side);
      p2.set([Q.x, Q.y, Q.z], v * 3); n2.set([Nn.x, Nn.y, Nn.z], v * 3); f2.set([Fl.x, Fl.y, Fl.z], v * 3); c2.set([colr[i * 3] * k, colr[i * 3 + 1] * k, colr[i * 3 + 2] * k], v * 3);
      u2.set([furA[i * 3], 0.15 + 0.85 * t, furA[i * 3 + 2]], v * 3); if (pt) for (let e4 = 0; e4 < 4; e4++) pt[v * 4 + e4] = partA![i * 4 + e4]; for (let e4 = 0; e4 < 4; e4++) { s2[v * 4 + e4] = si[i * 4 + e4]; w2[v * 4 + e4] = sw[i * 4 + e4]; }
    }
    for (const [a, b, c] of [[0, 1, 2], [1, 3, 2], [2, 3, 4]]) idx.push(v0 + a, v0 + b, v0 + c, v0 + a, v0 + c, v0 + b);
  }
  g.setAttribute('position', new THREE.BufferAttribute(p2, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n2, 3)); g.setAttribute('color', new THREE.BufferAttribute(c2, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(s2, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w2, 4));
  g.setAttribute('aFlow', new THREE.BufferAttribute(f2, 3)); g.setAttribute('aFur', new THREE.BufferAttribute(u2, 3)); if (pt) g.setAttribute('aPart', new THREE.BufferAttribute(pt, 4));
  g.setIndex(idx); g.userData.core = core;
  return g;
}

const hash = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function noise3(x: number, y: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = x - i, v = y - j, w = z - k, f = (t: number) => t * t * (3 - 2 * t), a = f(u), b = f(v), c = f(w);
  const L = (p: number, q: number, t: number) => p + (q - p) * t;
  return L(L(L(hash(i, j, k), hash(i + 1, j, k), a), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b),
    L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), a), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), a), b), c);
}
/** Avstånd till närmaste och näst närmaste cellpunkt, för fläckar. */
export function cells(x: number, y: number, z: number): [number, number] {
  let d1 = 9, d2 = 9; const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) {
    const X = i + a, Y = j + b, Z = k + c;
    const d = Math.hypot(X + hash(X, Y, Z) - x, Y + hash(Y, Z, X) - y, Z + hash(Z, X, Y) - z);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return [d1, d2];
}
