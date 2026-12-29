import * as THREE from 'three';
const N = 64, R = 8;
/** Tvinnat rep mellan två lag, med hängning när det är slakt och darr när det är spänt. */
export class Rope {
  mesh: THREE.Mesh; flag = new THREE.Group(); knot: THREE.Mesh;
  private pos = new Float32Array((N + 1) * (R + 1) * 3); private nor = new Float32Array((N + 1) * (R + 1) * 3); private uv = new Float32Array((N + 1) * (R + 1) * 2);
  private t = 0; private cloth: THREE.Mesh;
  constructor() {
    const g = new THREE.BufferGeometry(), idx: number[] = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(this.uv, 2)); g.setIndex(idx);
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; x.fillStyle = '#d9b578'; x.fillRect(0, 0, 64, 64); x.lineWidth = 9; for (let i = -64; i < 128; i += 32) { x.strokeStyle = '#8f6a38'; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 64); x.stroke(); x.strokeStyle = '#f1d59c'; x.lineWidth = 4; x.beginPath(); x.moveTo(i + 14, 0); x.lineTo(i + 78, 64); x.stroke(); x.lineWidth = 9; }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: .85 });
    this.mesh = new THREE.Mesh(g, m); this.mesh.castShadow = true; this.mesh.frustumCulled = false;
    this.knot = new THREE.Mesh(new THREE.SphereGeometry(.075, 12, 10), m); this.knot.castShadow = true;
    const cg = new THREE.PlaneGeometry(.3, .46, 6, 8); cg.translate(0, -.23, 0); const p = cg.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 + p.getY(i) * 1.7));
    this.cloth = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: 0xe8262d, side: THREE.DoubleSide, roughness: .7 })); this.cloth.castShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.055, .028, 8, 16), new THREE.MeshStandardMaterial({ color: 0xe8262d })); ring.rotation.y = Math.PI / 2; this.flag.add(this.cloth, ring);
  }
  /** left/right: greppunkter bakifrån och fram mot mitten. tension 0..1 */
  update(dt: number, left: THREE.Vector3[], right: THREE.Vector3[], tension: number, flagX: number, loose: [boolean, boolean]) {
    this.t += dt;
    const a = left.at(-1)!, b = right.at(-1)!, pts: THREE.Vector3[] = [];
    const tail = (p: THREE.Vector3, d: number) => [new THREE.Vector3(p.x + d * 1.15, .05, p.z + .32), new THREE.Vector3(p.x + d * .75, .05, p.z + .12), new THREE.Vector3(p.x + d * .33, p.y * .42, p.z)];
    if (loose[0]) pts.push(...tail(left[0], -1)); pts.push(...left);
    const span = Math.abs(b.x - a.x), sag = (1 - tension) * .32 * Math.min(1, span / 3) + .02;
    for (let i = 1; i < 14; i++) { const u = i / 14, s = 4 * u * (1 - u); pts.push(new THREE.Vector3().lerpVectors(a, b, u).add(new THREE.Vector3(0, -sag * s + Math.sin(this.t * 55 + u * 12) * .009 * tension * s, 0))); }
    for (let i = right.length - 1; i >= 0; i--) pts.push(right[i]); if (loose[1]) pts.push(...tail(right[0], 1).reverse());
    const cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), q = new THREE.Vector3(), prev = new THREE.Vector3(), tan = new THREE.Vector3(), n = new THREE.Vector3(), bi = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1); let len = 0;
    for (let i = 0; i <= N; i++) {
      cv.getPoint(i / N, q); cv.getTangent(i / N, tan); if (i) len += q.distanceTo(prev); prev.copy(q); n.crossVectors(Z, tan).normalize(); bi.crossVectors(tan, n).normalize();
      for (let j = 0; j <= R; j++) { const w = (j / R) * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), k = i * (R + 1) + j; const nx = n.x * c + bi.x * s, ny = n.y * c + bi.y * s, nz = n.z * c + bi.z * s; this.nor.set([nx, ny, nz], k * 3); this.pos.set([q.x + nx * .036, q.y + ny * .036, q.z + nz * .036], k * 3); this.uv.set([len * 5, j / R], k * 2); }
    }
    for (const k of ['position', 'normal', 'uv']) this.mesh.geometry.attributes[k].needsUpdate = true;
    this.knot.position.copy(b);
    const u = THREE.MathUtils.clamp((flagX - a.x) / (b.x - a.x || 1), .05, .95); this.flag.position.lerpVectors(a, b, u); this.flag.position.y -= sag * 4 * u * (1 - u);
    this.cloth.rotation.set(Math.sin(this.t * 3) * .12, .35, Math.sin(this.t * 4.3) * .1 + (tension > .5 ? Math.sin(this.t * 30) * .03 : 0));
  }
  get objects() { return [this.mesh, this.flag, this.knot]; }
}
