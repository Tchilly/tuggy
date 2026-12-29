import * as THREE from 'three';
import { glow } from './jungle';
interface P { p: THREE.Vector3; v: THREE.Vector3; life: number; max: number; size: number; grow: number; g: number; c: THREE.Color; a: number; floor: boolean }
const MAX = 500;
/** Partiklar: damm, lera, svett, konfetti och gnistor. */
export class Fx {
  private list: P[] = []; points: THREE.Points; shake = 0;
  private pos = new Float32Array(MAX * 3); private col = new Float32Array(MAX * 4); private siz = new Float32Array(MAX);
  constructor() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('aSize', new THREE.BufferAttribute(this.siz, 1));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: glow() }, h: { value: 800 } },
      vertexShader: 'attribute vec4 aCol; attribute float aSize; uniform float h; varying vec4 c; void main(){ c=aCol; vec4 m = modelViewMatrix*vec4(position,1.); gl_PointSize = aSize*h/-m.z; gl_Position = projectionMatrix*m; }',
      fragmentShader: 'varying vec4 c; void main(){ float d = length(gl_PointCoord-.5); float a = c.a*smoothstep(.5,.5-.22/max(c.a,.3),d); if(a<.01) discard; gl_FragColor = vec4(c.rgb,a);\n #include <colorspace_fragment>\n }' }));
    this.points.frustumCulled = false; this.points.renderOrder = 5;
  }
  add(p: THREE.Vector3, v: [number, number, number], c: number, o: Partial<P> = {}) { if (this.list.length >= MAX) this.list.shift(); const life = o.life ?? .8; this.list.push({ p: p.clone(), v: new THREE.Vector3(...v), c: new THREE.Color(c), size: .12, grow: 0, g: 0, a: 1, floor: false, ...o, life, max: life }); }
  dust(p: THREE.Vector3, n = 4, s = 1) { for (let i = 0; i < n; i++) this.add(p, [(Math.random() - .5) * 1.2 * s, Math.random() * .7 * s, (Math.random() - .2) * .7], 0xcaa574, { life: .5 + Math.random() * .5, size: .13 * s, grow: .4 * s, a: .3 }); }
  mud(p: THREE.Vector3, n = 60, s = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.random() * 2.3 * s; this.add(new THREE.Vector3(p.x + Math.cos(a) * .4 * s, .1, p.z + Math.sin(a) * .4 * s), [Math.cos(a) * r, 2.2 + Math.random() * 4 * s, Math.sin(a) * r], i % 3 ? 0x5a381d : 0x7a4f2b, { life: 1.2 + Math.random() * .6, size: .025 + Math.random() ** 2 * .1 * s, g: 11, floor: true }); } this.shake = Math.max(this.shake, .5 * s); }
  sweat(p: THREE.Vector3) { this.add(p, [(Math.random() - .5) * 1.6, 1 + Math.random(), Math.random() * .6], 0xbfeaff, { life: .5, size: .045, g: 7, a: .9 }); }
  confetti(x: number, y = 4.6) { const C = [0xffd23f, 0xe4572e, 0x1fa3b8, 0x9be564, 0xff7ab6, 0xffffff]; for (let i = 0; i < 90; i++) this.add(new THREE.Vector3(x + (Math.random() - .5) * 5, y + Math.random() * 1.5, (Math.random() - .5) * 2 + .8), [(Math.random() - .5) * 2, 1 - Math.random() * 1.5, (Math.random() - .5)], C[i % 6], { life: 2.5 + Math.random() * 1.5, size: .075, g: 1.5, floor: true }); }
  spark(p: THREE.Vector3, c = 0xffd23f, n = 14) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 1 + Math.random() * 2; this.add(p, [Math.cos(a) * r, Math.sin(a) * r + 1, Math.random()], c, { life: .5 + Math.random() * .3, size: .06, g: 4 }); } }
  roar(p: THREE.Vector3, dir: number) { for (let i = 0; i < 16; i++) this.add(p, [dir * (2 + Math.random() * 3), (Math.random() - .4) * 1.5, Math.random()], 0xffffff, { life: .5, size: .12, grow: .7, a: .18 }); this.shake = Math.max(this.shake, .3); }
  update(dt: number, h: number) {
    this.shake *= Math.exp(-dt * 4); let n = 0;
    this.list = this.list.filter(q => (q.life -= dt) > 0);
    for (const q of this.list) {
      q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); q.size += q.grow * dt; if (!q.g) q.v.multiplyScalar(Math.exp(-dt * 2)); if (q.g === 1.5) q.v.y = Math.max(q.v.y, -1.3);
      if (q.floor && q.p.y < .04) { q.p.y = .04; q.v.set(0, 0, 0); }
      this.pos.set([q.p.x, q.p.y, q.p.z], n * 3); this.col.set([q.c.r, q.c.g, q.c.b, q.a * Math.min(1, (q.life / q.max) * 2.5)], n * 4); this.siz[n] = q.size * 2; n++;
    }
    const g = this.points.geometry; g.setDrawRange(0, n); for (const k of ['position', 'aCol', 'aSize']) g.attributes[k].needsUpdate = true;
    (this.points.material as THREE.ShaderMaterial).uniforms.h.value = h * 1.6;
  }
}
