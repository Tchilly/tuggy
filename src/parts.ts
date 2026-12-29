// Blanka smådetaljer: ögon, tänder, horn.
import * as THREE from 'three';
import type { V3 } from './sdf';
const sph = new THREE.SphereGeometry(1, 20, 14);
const lidGeo = new THREE.SphereGeometry(1.1, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
const mats = new Map<string, THREE.MeshStandardMaterial>();
export const std = (c: number, rough = 0.5, extra: THREE.MeshStandardMaterialParameters = {}) => {
  const k = c + '|' + rough + JSON.stringify(extra);
  let m = mats.get(k); if (!m) mats.set(k, (m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, ...extra }))); return m;
};
const ball = (r: number | V3, m: THREE.Material, p: V3 = [0, 0, 0]) => { const o = new THREE.Mesh(sph, m); typeof r === 'number' ? o.scale.setScalar(r) : o.scale.set(...r); o.position.set(...p); return o; };
export const dot = (r: number | V3, c: number, rough = 0.25) => () => ball(r, std(c, rough));
/** Naturligt öga: mörk glob, färgad iris och ögonlock som ramar in. human ger ögonvita. */
export function eye(r: number, look: V3, iris: number, lid: number, angry = 0.3, slit = false, human = false) {
  return () => {
    const g = new THREE.Group(), inner = new THREE.Group(), z = new THREE.Vector3(0, 0, 1), L = new THREE.Vector3(...look).normalize();
    inner.add(ball(r, std(human ? 0xe9e2d8 : 0x1a100b, 0.12)));
    const ir = human ? 0.52 : 0.8;
    inner.add(ball([r * ir, r * ir, r * 0.32], std(iris, 0.12), [0, 0, r * 0.72]));
    inner.add(ball([r * (slit ? 0.13 : 0.4) * (human ? .7 : 1), r * (slit ? 0.62 : 0.4) * (human ? .7 : 1), r * 0.16], std(0x050404, 0.05), [0, 0, r * 0.93]));
    inner.add(ball(r * 0.13, new THREE.MeshBasicMaterial({ color: 0xffffff }), [-r * 0.24, r * 0.3, r * 0.98]));
    inner.quaternion.setFromUnitVectors(z, L); g.add(inner);
    // övre och undre ögonlock
    const rimC = new THREE.Color(lid).multiplyScalar(human ? .85 : .45).getHex();
    for (const [up, k] of [[1, 1.16], [-1, 1.1]] as const) {
      const l = new THREE.Mesh(lidGeo, std(rimC, 0.75)); l.scale.setScalar((r * k) / 1.1);
      l.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-L.x * (up > 0 ? 0.42 : 0.75), up, -L.z * (up > 0 ? 0.42 : 0.75)).normalize()); if (up > 0) l.rotateOnWorldAxis(L, angry * Math.sign(look[2] || 1)); g.add(l);
    }
    return g;
  };
}
export const tooth = (r: number, h: number, dir: V3 = [0, -1, 0], c = 0xfff6df) => () => {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), std(c, 0.3)); m.geometry.translate(0, h / 2, 0);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize()); return m;
};
/** Böjd bete/horn längs en kurva. */
export const horn = (pts: V3[], r0: number, c = 0xf3e6c8) => () => {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(cv, 18, r0, 10, false), pos = g.attributes.position, a = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { const t = Math.floor(i / 11) / 18; cv.getPointAt(t, q); a.fromBufferAttribute(pos, i).sub(q).multiplyScalar(Math.max(0.03, 1 - Math.pow(t, 1.6))).add(q); pos.setXYZ(i, a.x, a.y, a.z); }
  g.computeVertexNormals(); return new THREE.Mesh(g, std(c, 0.35));
};
export const whiskers = (len: number, side: number) => () => {
  const g = new THREE.Group();
  for (let i = -1; i < 2; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(len * 0.006, len * 0.012, len, 4), std(0xf5efe6)); m.geometry.translate(0, len / 2, 0); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.1, i * 0.22 + 0.05, side).normalize()); g.add(m); }
  return g;
};
