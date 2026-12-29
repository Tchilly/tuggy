// Djungeln: himmel, berg, träd, blad, mark, lergrop och stämningsljus.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noise3 } from './sdf';
import { rim } from './creature';
import type { Mood } from './roster';

const wind = { value: 0 };
let seed = 7;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };

function windy(mat: THREE.MeshStandardMaterial, amp: number) {
  mat.onBeforeCompile = s => {
    s.uniforms.uT = wind;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; attribute vec2 aLeaf; varying vec2 vLeaf; varying vec3 vO;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvLeaf = aLeaf; vO = position;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 wp = (modelMatrix * instanceMatrix * vec4(0.0,0.0,0.0,1.0)).xyz;
      #else
        vec3 wp = modelMatrix[3].xyz;
      #endif
      float hh = max(transformed.y, 0.0);
      transformed.x += sin(uT * 1.3 + wp.x * 0.7 + wp.z + transformed.z * 1.5) * hh * ${amp.toFixed(3)};
      transformed.z += cos(uT * 1.7 + wp.x + transformed.x * 2.0) * hh * ${(amp * 0.7).toFixed(3)};`);
    // blad släpper igenom lite ljus
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLeaf; varying vec3 vO;' + BRUSH).replace('#include <color_fragment>', `#include <color_fragment>
      { float ac = abs(vLeaf.x), al = vLeaf.y, v = abs(fract(al * 8. - ac * .55) - .5) * 2., on = step(.001, al);
        float vein = smoothstep(.72, .98, v) * .22 + smoothstep(.09, .0, ac) * .3, br = brush(vec3(vLeaf * vec2(3.5, 9.), vO.x * 2.)), edge = smoothstep(.65, 1., ac) * .22;
        diffuseColor.rgb *= mix(1., .8 + .42 * br + vein - edge, on); diffuseColor.rgb += vec3(.05, .045, 0.) * vein * on; }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.16;');
  };
  return mat;
}
const BRUSH = `
  float bh(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float bn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float brush(vec3 p){ return bn(p) * .6 + bn(p * 2.7 + 5.) * .4; }`;
/** Bark, trä och sten med målade penseldrag. */
function brushed(mat: THREE.MeshStandardMaterial, stretch: [number, number, number], amt: number) {
  mat.customProgramCacheKey = () => 'brushed' + stretch + amt;
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; float gB;' + BRUSH).replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q = vO * vec3(${stretch.map(x => x.toFixed(2)).join()}); q.xz += bn(vO * 1.3) * 1.2; gB = brush(q); float cr = smoothstep(.36, .5, bn(q * 1.6 + 3.)); gB = gB * .7 + cr * .5; diffuseColor.rgb *= mix(1., .5 + .85 * gB, ${amt.toFixed(2)}); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec2 dh = clamp(vec2(dFdx(gB), dFdy(gB)), -.12, .12) * ${(.06 * amt).toFixed(4)}; normal = normalize(max(abs(det), 1e-9) * normal - sign(det) * (dh.x * r1 + dh.y * r2)); }`);
  }; return mat;
}
const leafMat = windy(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.62 }), 0.06);
const canopyMat = windy(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 }), 0.025);
const solid = brushed(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), [7, 1.3, 7], 1), stone = brushed(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), [2.2, 3, 2.2], .45);

const paintGeo = (g: THREE.BufferGeometry, f: (x: number, y: number, z: number, c: THREE.Color) => void) => {
  const p = g.attributes.position, a = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { f(p.getX(i), p.getY(i), p.getZ(i), c); a.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
};
/** Ett välvt blad som växer uppåt och böjer sig utåt längs +X. */
function leaf(len: number, w: number, up: number, droop: number, base: number, tip: number, segs = 6, notch = false) {
  const pos: number[] = [], col: number[] = [], lf: number[] = [], idx: number[] = [], a = new THREE.Color(base), b = new THREE.Color(tip), c = new THREE.Color();
  let x = 0, y = 0, ang = up; const st = len / segs;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, hw = w * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.93 + 0.05)), 0.75) * (notch && i % 2 ? 0.55 : 1) * (i === segs ? 0.05 : 1);
    pos.push(x, y + hw * 0.32, -hw, x, y, 0, x, y + hw * 0.32, hw);
    lf.push(-1, t + .01, 0, t + .01, 1, t + .01); c.copy(a).lerp(b, t); col.push(c.r * .92, c.g * .92, c.b * .92, c.r * 1.25, c.g * 1.2, c.b * 1.1, c.r, c.g, c.b);
    if (i < segs) { const q = i * 3; idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3, q + 1, q + 2, q + 4, q + 2, q + 5, q + 4); }
    x += Math.cos(ang) * st; y += Math.sin(ang) * st; ang -= droop / segs;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aLeaf', new THREE.Float32BufferAttribute(lf, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const rosette = (n: number, mk: (i: number) => THREE.BufferGeometry, y = 0) => mergeGeometries(Array.from({ length: n }, (_, i) => mk(i).rotateY((i / n) * Math.PI * 2 + rnd(-.3, .3)).translate(0, y, 0)))!;
const plants = () => ({
  fern: rosette(11, i => leaf(1 + (i % 3) * .15, .13, 1.15 - (i % 2) * .3, 1.9, 0x1c4f22, 0x62a238, 16, true)),
  banana: rosette(7, i => leaf(1.7 + (i % 3) * .25, .3, 1.35 - (i % 3) * .2, 1.6, 0x256a2c, 0x7db544, 12)),
  broad: rosette(8, i => leaf(.75, .27, .95 - (i % 2) * .4, 1.2, 0x144427, 0x2a7a40, 9)),
  grass: rosette(9, i => leaf(.34 + (i % 3) * .08, .022, 1.3 - (i % 3) * .2, 1.1, 0x3d7a26, 0xa6cf4d, 3)),
  flower: mergeGeometries([rosette(5, () => leaf(.55, .13, .9, 1.2, 0x1d5a2a, 0x3b9a45, 4)), rosette(6, () => leaf(.2, .07, .7, 1.2, 0xff4d6d, 0xffb347, 3), .5), rosette(2, () => leaf(.5, .012, 1.55, .1, 0x2a6a2a, 0x3b9a45, 2))])!,
});

function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, items: { p: [number, number, number]; s: number; r?: number; tilt?: number; tint?: number }[], shadow = false) {
  const m = new THREE.InstancedMesh(geo, mat, items.length), o = new THREE.Object3D(), c = new THREE.Color();
  items.forEach((it, i) => {
    o.position.set(...it.p); o.rotation.set(it.tilt ?? 0, it.r ?? rnd(0, 6.28), 0); o.scale.setScalar(it.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    const t = it.tint ?? rnd(.75, 1.15); m.setColorAt(i, c.setRGB(t * rnd(.9, 1.1), t, t * rnd(.8, 1.05)));
  });
  m.castShadow = shadow; m.receiveShadow = shadow; m.frustumCulled = false; return m;
}
function trunk(h: number, r: number, bend: number) {
  const g = new THREE.CylinderGeometry(r * .62, r, h, 30, 26, true).translate(0, h / 2, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), low = Math.max(0, 1 - y / (h * .16));
    const f = 1 + low * low * (1.1 + .9 * Math.sin(a * 5 + bend)) + .12 * noise3(Math.cos(a) * 2 + 5, y * 1.3, Math.sin(a) * 2);
    p.setXYZ(i, x * f + Math.sin((y / h) * 2.2) * bend, y, z * f);
  }
  g.computeVertexNormals();
  const A = new THREE.Color(0x5d4430), B = new THREE.Color(0x3c5a2a);
  return paintGeo(g, (x, y, z, c) => { const n = noise3(x * 2, y * .8, z * 2); c.copy(A).lerp(B, n > .52 ? .65 : .1).multiplyScalar(.75 + .5 * noise3(x * 6, y * 1.5, z * 6)); });
}
function canopy() {
  const parts: THREE.BufferGeometry[] = [];
  const core = new THREE.IcosahedronGeometry(.78, 1); paintGeo(core, (_x, y, _z, c) => c.set(0x173d1c).multiplyScalar(.8 + y * .35)); core.deleteAttribute('uv'); core.setAttribute('aLeaf', new THREE.Float32BufferAttribute(new Float32Array(core.attributes.position.count * 2), 2)); core.setIndex([...Array(core.attributes.position.count).keys()]); parts.push(core);
  for (let i = 0; i < 130; i++) {
    const u = rnd(-1, 1), a = rnd(0, 6.28), s = Math.sqrt(1 - u * u), n = new THREE.Vector3(s * Math.cos(a), u, s * Math.sin(a));
    const g = leaf(rnd(.38, .6), rnd(.1, .16), .5, 1.3, 0x1e5f26, u > 0 ? 0x86c43f : 0x3b8a35, 3);
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, .3, 0).normalize(), n))).translate(n.x * .72, n.y * .6, n.z * .72); parts.push(g);
  }
  return mergeGeometries(parts)!;
}

export interface MoodDef { sky: [number, number, number]; fog: number; sun: number; sunI: number; sunPos: [number, number, number]; hemiSky: number; hemiGround: number; hemiI: number; hills: [number, number]; rim: number; rays: number; flies: number; exposure: number }
export const MOODS: Record<Mood, MoodDef> = {
  morning: { sky: [0x6fc3e8, 0xc9ecdf, 0xfff3cf], fog: 0xbfe3cf, sun: 0xfff0cc, sunI: 3.2, sunPos: [-6, 11, 7], hemiSky: 0xcdeeff, hemiGround: 0x5d7a35, hemiI: 1.25, hills: [0x8fc7b4, 0x66a98c], rim: 0xfff0c0, rays: .13, flies: .25, exposure: 1.0 },
  day: { sky: [0x3aa6dd, 0x9fdcf0, 0xe9f7d8], fog: 0xa3d6b8, sun: 0xfffbe6, sunI: 3.5, sunPos: [3, 13, 7], hemiSky: 0xbfe6ff, hemiGround: 0x587a30, hemiI: 1.2, hills: [0x76bba6, 0x4a9676], rim: 0xeaffd0, rays: .1, flies: .1, exposure: 1.0 },
  sunset: { sky: [0x5b4a9c, 0xf58a5b, 0xffd27a], fog: 0xe39a6a, sun: 0xffb066, sunI: 3.3, sunPos: [-9, 7, 6], hemiSky: 0xffc9a8, hemiGround: 0x5a4a35, hemiI: 1.05, hills: [0xc9766a, 0x8a4f63], rim: 0xffb45e, rays: .2, flies: .7, exposure: 1.02 },
  volcano: { sky: [0x150f33, 0x4a1f4f, 0xd8492f], fog: 0x55284a, sun: 0xb9b4ff, sunI: 2.3, sunPos: [5, 12, 8], hemiSky: 0x9a88d8, hemiGround: 0x6b2f2a, hemiI: 1.25, hills: [0x5a2445, 0x331a38], rim: 0xff6a3d, rays: .05, flies: 1, exposure: 1.15 },
};

export class Jungle {
  group = new THREE.Group();
  pit = new THREE.Group();
  gym = new THREE.Group();
  podium = new THREE.Group();
  frame = new THREE.Group();
  sun = new THREE.DirectionalLight(0xffffff, 3);
  hemi = new THREE.HemisphereLight(0xffffff, 0x556633, 1.2);
  private sky: THREE.ShaderMaterial; private hills: THREE.MeshBasicMaterial[] = []; private rays: THREE.MeshBasicMaterial;
  private flies: THREE.Points; private lava: THREE.Group; private mudMat: THREE.MeshStandardMaterial; private birds: THREE.Group;
  runLogs: THREE.Mesh[] = []; bars: THREE.Group; lifts: THREE.Group[] = [];

  constructor(public scene: THREE.Scene) {
    scene.add(this.group); scene.add(this.sun, this.sun.target, this.hemi);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -11, right: 11, top: 10, bottom: -6, near: 1, far: 40 }); this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .03;
    scene.fog = new THREE.Fog(0xffffff, 14, 58);
    const G = this.group;

    this.sky = new THREE.ShaderMaterial({ depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, s: { value: new THREE.Vector2(.3, .5) } },
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 a,b,c; uniform vec2 s; varying vec2 v; void main(){ vec3 k = mix(c,b,smoothstep(.22,.42,v.y)); k = mix(k,a,smoothstep(.4,.8,v.y));
        float d = distance(v*vec2(2.4,1.0), s*vec2(2.4,1.0)); k += c*(.35*exp(-d*7.)+ .8*smoothstep(.05,.044,d)); gl_FragColor = vec4(k,1.0);
 #include <tonemapping_fragment>\n #include <colorspace_fragment>\n }` });
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(210, 90), this.sky); sky.position.set(0, 24, -62); G.add(sky);

    for (const [z, h, f, sd] of [[-54, 15, .09, 3], [-44, 9, .13, 11]] as const) {
      const s = new THREE.Shape(); s.moveTo(-90, -5); for (let x = -90; x <= 90; x += 1.5) s.lineTo(x, h * (.35 + noise3(x * f, sd, 0) * .8 + noise3(x * f * 4, sd, 5) * .12)); s.lineTo(90, -5);
      const m = new THREE.MeshBasicMaterial({ fog: false }); this.hills.push(m); const o = new THREE.Mesh(new THREE.ShapeGeometry(s), m); o.position.z = z; G.add(o);
    }
    // vulkan för de sista motståndarna
    this.lava = new THREE.Group();
    { const s = new THREE.Shape(); s.moveTo(-22, -2); s.bezierCurveTo(-10, 3, -6, 12, -3.4, 18); s.lineTo(-1.5, 17.2); s.lineTo(1.2, 17.6); s.lineTo(3.2, 18.2); s.bezierCurveTo(6, 11, 11, 3, 24, -2);
      const v = new THREE.Mesh(new THREE.ShapeGeometry(s, 20), new THREE.MeshBasicMaterial({ color: 0x2a1430, fog: false })); this.lava.add(v);
      const l = new THREE.MeshBasicMaterial({ color: 0xff6a22, fog: false });
      for (const pts of [[[-.8, 17.4], [-.4, 13], [-2.2, 9], [-1.2, 5], [-3, 1]], [[1, 17.5], [1.6, 14.5], [1, 12], [2.8, 8]]]) { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], .1))), 30, .26, 5), l); this.lava.add(t); }
      const gl = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ map: glow(), color: 0xff5a2a, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); gl.position.set(0, 18, -.2); this.lava.add(gl);
      this.lava.position.set(13, 0, -50); G.add(this.lava); }

    // mark
    const gr = new THREE.PlaneGeometry(120, 70, 200, 120).rotateX(-Math.PI / 2).translate(0, 0, -20), gp = gr.attributes.position;
    for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i); gp.setY(i, z < -5 ? (noise3(x * .2, 0, z * .2) - .35) * Math.min(1, (-5 - z) / 6) * 1.6 : z > 3.2 ? -.02 * (z - 3.2) : 0); }
    gr.computeVertexNormals();
    const g1 = new THREE.Color(0x5b9434), g2 = new THREE.Color(0x3f7528), d1 = new THREE.Color(0xb08552), d2 = new THREE.Color(0x8e673e), tc = new THREE.Color();
    paintGeo(gr, (x, _y, z, c) => { const n = noise3(x * .6, 1, z * .6), e = 1.75 + (noise3(x * .8, 4, 0) - .5) * 1.1; c.copy(g1).lerp(g2, n); const t = THREE.MathUtils.smoothstep(e - Math.abs(z + .15), -.25, .35); c.lerp(tc.copy(d1).lerp(d2, noise3(x * 2, 7, z * 3)), t); });
    const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, map: speckle() }); brushed(gm, [2.2, 1, 5], .55); const ground = new THREE.Mesh(gr, gm); ground.receiveShadow = true; G.add(ground);

    // växter
    const P = plants(), T: { p: [number, number, number]; s: number }[] = [];
    const place = (n: number, z0: number, z1: number, s0: number, s1: number, spread = 30) => Array.from({ length: n }, (_, i) => ({ p: [-spread + ((i + rnd()) / n) * spread * 2, 0, rnd(z0, z1)] as [number, number, number], s: rnd(s0, s1) }));
    G.add(instanced(P.grass, leafMat, [...place(420, -5, -1.95, .6, 1.2, 18), ...place(300, 1.85, 4.5, .6, 1.2, 14).filter(o => Math.abs(o.p[0]) > 2.3 || o.p[2] > 2.7), ...place(70, -1.8, -1.45, .4, .7, 15)]));
    G.add(instanced(P.fern, leafMat, [...place(46, -6.2, -3.6, .8, 1.5, 20), ...place(46, -12, -6, 1.2, 2.4)], true));
    G.add(instanced(P.banana, leafMat, [...place(22, -8.5, -5.4, 1, 1.7, 22), ...place(34, -18, -8, 1.6, 2.8, 34)], true));
    G.add(instanced(P.broad, leafMat, [...place(44, -6, -3.3, .7, 1.3, 20), ...place(40, -13, -6, 1.5, 2.6)], true));
    G.add(instanced(P.flower, leafMat, [...place(20, -4.6, -2.6, .8, 1.3, 14).map(o => ({ ...o, tint: 1.1 }))]));
    // träd med rötter och kronor
    const cg = canopy(), blobs: { p: [number, number, number]; s: number }[] = [], vines: THREE.BufferGeometry[] = [];
    const trees: [number, number, number][] = [[-9.5, -6.5, 1], [-4.2, -9.5, 1.15], [3.2, -8.6, .95], [9.4, -6.8, 1.1], [-14.5, -9, 1.2], [15, -9.5, 1.25], [-1, -15, 1.4], [7, -14.5, 1.3], [-8.5, -15.5, 1.4], [-18, -16, 1.5], [18, -17, 1.6], [12.5, -20, 1.6], [-13, -22, 1.7], [2.5, -23, 1.8], [24, -13, 1.5], [-24, -12, 1.5]];
    trees.forEach(([x, z, s], i) => {
      const h = rnd(8.5, 11) * s, bend = rnd(-.9, .9), t = new THREE.Mesh(trunk(h, .55 * s, bend), solid); t.position.set(x, -.1, z); t.castShadow = t.receiveShadow = i < 5; G.add(t);
      const tx = x + Math.sin(2.2) * bend; T.push({ p: [tx, h, z], s });
      for (let k = 0; k < 7; k++) { const a = (k / 6) * 6.28, r = k ? rnd(1.6, 2.6) * s : 0; blobs.push({ p: [tx + Math.cos(a) * r, h + (k ? rnd(-.9, .6) : 1.2) * s, z + Math.sin(a) * r * .7], s: rnd(1.7, 2.4) * s }); }
      for (let k = 0; k < 3; k++) { const vx = tx + rnd(-3, 3) * s, vz = z + rnd(.5, 1.6), len = rnd(2.5, 5.5), y0 = h - .3; const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(vx, y0, vz), new THREE.Vector3(vx + rnd(-.3, .3), y0 - len * .5, vz), new THREE.Vector3(vx + rnd(-.4, .4), y0 - len, vz)]), 8, .045, 5); paintGeo(g, (_x, y, _z, c) => c.set(0x3f6a2a).multiplyScalar(.7 + .5 * noise3(0, y * 5, 0))); vines.push(g); }
    });
    for (let i = 0; i < 38; i++) blobs.push({ p: [rnd(-36, 36), rnd(8, 14), rnd(-32, -20)], s: rnd(3, 5) });
    for (let i = 0; i < 40; i++) blobs.push({ p: [rnd(-40, 40), rnd(-.4, 2.2), rnd(-34, -21)], s: rnd(2.4, 4.6) });
    G.add(instanced(cg, canopyMat, blobs)); G.add(new THREE.Mesh(mergeGeometries(vines)!, solid));
    // stenar
    const rk = new THREE.IcosahedronGeometry(1, 3), rp = rk.attributes.position;
    for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), f = .75 + .5 * noise3(x * 1.4 + 3, y * 1.4, z * 1.4); rp.setXYZ(i, x * f, y * f * .7, z * f); } rk.computeVertexNormals();
    paintGeo(rk, (x, y, z, c) => c.set(0x8a8d86).lerp(tc.set(0x5c8a3a), y > .25 ? .7 : 0).multiplyScalar(.8 + .4 * noise3(x * 4, y * 4, z * 4)));
    G.add(instanced(rk, stone, [[-6.8, -2.9, .55], [-6, -3.3, .35], [5.6, -3, .5], [11, -3.6, .8], [-11.5, -3.4, .9], [2, -3.9, .4], [-2.6, -3.8, .3], [7.5, 2.7, .3], [-7.4, 2.6, .35]].map(([x, z, s]) => ({ p: [x, 0, z] as [number, number, number], s, tint: 1 })), true));

    // solstrålar
    this.rays = new THREE.MeshBasicMaterial({ map: rayTex(), transparent: true, opacity: .15, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(rnd(1.4, 3.2), 17), this.rays); m.position.set(-12 + i * 4 + rnd(-1, 1), 6, rnd(-7.5, -3)); m.rotation.z = -.42; G.add(m); }
    // eldflugor/pollen
    const fp = new Float32Array(140 * 3); for (let i = 0; i < 140; i++) fp.set([rnd(-12, 12), rnd(.2, 5.5), rnd(-7, 2.5)], i * 3);
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    this.flies = new THREE.Points(fg, new THREE.PointsMaterial({ size: .11, map: glow(), color: 0xfff2a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); G.add(this.flies);
    // fågelflock i fjärran
    this.birds = new THREE.Group(); const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -.9, .35, 0, -.35, .02, .1, 0, 0, 0, .35, .02, .1, .9, .35, 0], 3));
    for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0x2b3a40, side: THREE.DoubleSide, fog: false })); b.position.set(-Math.abs(i - 3) * 1.4, Math.abs(i - 3) * .3, (i - 3) * .2 + (i - 3) * 1.1 * 0); b.position.y += (i - 3) * .8; b.scale.setScalar(.6); this.birds.add(b); } this.birds.position.set(-30, 13, -34); G.add(this.birds);

    // lergropen
    this.mudMat = new THREE.MeshStandardMaterial({ color: 0x55351c, roughness: .16, metalness: .05, normalMap: ripple(), normalScale: new THREE.Vector2(.5, .5) });
    const mg = new THREE.CircleGeometry(1, 64), mp = mg.attributes.position; for (let i = 1; i < mp.count; i++) { const a = Math.atan2(mp.getY(i), mp.getX(i)), f = 1 + .07 * Math.sin(a * 3 + 1) + .05 * Math.sin(a * 7); mp.setXY(i, mp.getX(i) * f, mp.getY(i) * f); }
    const mud = new THREE.Mesh(mg, this.mudMat); mud.rotation.x = -Math.PI / 2; mud.scale.set(1.12, 1.35, 1); mud.position.set(0, .022, .05); mud.receiveShadow = true; this.pit.add(mud);
    const lump = Array.from({ length: 44 }, (_, i) => { const a = (i / 44) * 6.28, r = rnd(.98, 1.1); return { p: [Math.cos(a) * 1.15 * r, -.03, .05 + Math.sin(a) * 1.38 * r] as [number, number, number], s: rnd(.1, .19) }; });
    const lg = new THREE.SphereGeometry(1, 10, 7).scale(1.2, .62, 1); paintGeo(lg, (_x, y, _z, c) => c.set(0x6b4526).multiplyScalar(.8 + .4 * y)); const lumps = instanced(lg, solid, lump, true); this.pit.add(lumps);
    G.add(this.pit);

    // gym: stång, stock att lyfta och stockar att springa på
    const wood = (l: number, r: number) => { const g = new THREE.CylinderGeometry(r, r, l, 18, 1); return paintGeo(g, (x, y, z, c) => { const cap = Math.abs(y) > l / 2 - .001 && Math.hypot(x, z) < r * .999; c.set(cap ? 0xd9ab6c : 0x6f4a2c).multiplyScalar(.85 + .3 * noise3(x * 20, y * 3, z * 20)); }); };
    const cyl = (l: number, r: number) => { const m = new THREE.Mesh(wood(l, r), solid); m.castShadow = m.receiveShadow = true; return m; };
    this.bars = new THREE.Group();
    { const b = cyl(6.4, .06); b.rotation.z = Math.PI / 2; b.position.y = 2.75; this.bars.add(b); for (const x of [-3, 0, 3]) { const p = cyl(2.95, .09); p.position.set(x, 1.45, -.0); this.bars.add(p); } this.gym.add(this.bars); }
    for (let i = 0; i < 2; i++) {
      const L = new THREE.Group(), a = cyl(2.1, .055); a.rotation.x = Math.PI / 2; L.add(a);
      for (const s of [1, -1]) { const st = new THREE.Mesh(rk, stone); st.scale.setScalar(.4); st.position.z = s * .86; st.castShadow = true; L.add(st); } this.lifts.push(L); this.gym.add(L);
      const r = cyl(2.2, .34); r.rotation.x = Math.PI / 2; r.position.y = .34; this.runLogs.push(r); this.gym.add(r);
    }
    G.add(this.gym);

    // trofépall: två stenrader
    const slab = (w: number, h: number, d: number) => { const g = new THREE.BoxGeometry(w, h, d, 10, 4, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + (noise3(p.getX(i) * 2, p.getY(i) * 3, p.getZ(i) * 3) - .5) * .1, p.getY(i) + (p.getY(i) < h / 2 - .01 ? 0 : (noise3(p.getX(i) * 3, 1, p.getZ(i) * 3) - .5) * .03), p.getZ(i) + (noise3(p.getZ(i) * 2, p.getY(i) * 3, p.getX(i) * 3) - .5) * .08); g.computeVertexNormals(); paintGeo(g, (x, y, z, c) => c.set(0xa29c8c).lerp(tc.set(0x5f8a3f), Math.max(0, noise3(x * 1.5, y * 3, z * 2) - .5) * 1.6).multiplyScalar(.8 + .35 * noise3(x * 7, y * 7, z * 7))); return g; };
    for (let i = 0; i < 13; i++) { const b = i >= 7, m = new THREE.Mesh(slab(b ? 2.0 : 1.72, b ? 1.5 : .5, 1.3), stone); m.position.copy(podiumPos(i)); m.position.y -= b ? .75 : .25; m.castShadow = m.receiveShadow = true; this.podium.add(m); }
    G.add(this.podium);

    // förgrundsblad som ramar in bilden, följer kameran
    const dark = windy(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .8, color: 0x46603f, fog: false }), .04);
    for (const [x, y, r, s] of [[-1, -1, .5, 1], [1, -1, 1.1, 1], [-1, 1, 3.4, .9], [1, 1, 2.7, .9]] as const) { const m = new THREE.Mesh(y < 0 ? P.fern : P.banana, dark); m.userData = { x, y, s }; m.rotation.set(0, r, y > 0 ? Math.PI : 0); this.frame.add(m); }
    this.setMood('morning'); this.show('match');
  }
  show(what: 'match' | 'gym' | 'trophies' | 'camp') { this.pit.visible = what === 'match'; this.gym.visible = what === 'gym'; this.podium.visible = what === 'trophies'; }
  setMood(m: Mood) {
    const d = MOODS[m], f = this.scene.fog as THREE.Fog; f.color.set(d.fog); this.scene.background = f.color;
    (['a', 'b', 'c'] as const).forEach((k, i) => this.sky.uniforms[k].value.set(d.sky[i])); this.sky.uniforms.s.value.set(m === 'volcano' ? .37 : .4, m === 'sunset' ? .37 : .5);
    this.sun.color.set(d.sun); this.sun.intensity = d.sunI; this.sun.position.set(...d.sunPos); this.hemi.color.set(d.hemiSky); this.hemi.groundColor.set(d.hemiGround); this.hemi.intensity = d.hemiI;
    this.hills.forEach((h, i) => h.color.set(d.hills[i])); rim.color.value.set(d.rim); this.rays.opacity = d.rays; this.rays.color.set(d.sun); (this.flies.material as THREE.PointsMaterial).opacity = d.flies; this.lava.visible = m === 'volcano'; this.birds.visible = m !== 'volcano'; this.exposure = d.exposure;
  }
  exposure = 1;
  /** Placerar förgrundsbladen i bildens hörn. */
  fitFrame(cam: THREE.PerspectiveCamera) {
    const z = 3.2, h = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * z, w = h * cam.aspect;
    for (const m of this.frame.children) { const { x, y, s } = m.userData; m.position.set(x * w * 1.03, y * h * (y > 0 ? 1.12 : 1.3), -z); m.scale.setScalar(s * .5); }
  }
  update(dt: number) {
    wind.value += dt; const t = wind.value, p = this.flies.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) + Math.sin(t * .7 + i) * dt * .22); p.setY(i, p.getY(i) + Math.cos(t * .9 + i * 1.7) * dt * .18); }
    p.needsUpdate = true;
    this.mudMat.normalMap!.offset.set(t * .012, Math.sin(t * .3) * .02);
    this.birds.position.x += dt * 1.6; if (this.birds.position.x > 45) this.birds.position.x = -45;
    this.birds.children.forEach((b, i) => { b.scale.y = .6 * Math.sin(t * 7 + i); });
  }
}
export const podiumPos = (i: number) => (i < 7 ? new THREE.Vector3((i - 3) * 1.9, .5, .3) : new THREE.Vector3((i - 9.5) * 2.2, 1.5, -1.6));

function canvasTex(s: number, f: (c: CanvasRenderingContext2D, s: number) => void, repeat = 0) {
  const c = document.createElement('canvas'); c.width = c.height = s; f(c.getContext('2d')!, s); const t = new THREE.CanvasTexture(c); if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); } t.anisotropy = 4; return t;
}
let _glow: THREE.Texture;
export const glow = () => (_glow ??= canvasTex(64, (c, s) => { const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, '#fff'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); }));
const rayTex = () => canvasTex(128, (c, s) => { const g = c.createLinearGradient(0, 0, s, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); c.globalCompositeOperation = 'destination-in'; const v = c.createLinearGradient(0, 0, 0, s); v.addColorStop(0, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = v; c.fillRect(0, 0, s, s); });
const speckle = () => { const t = canvasTex(512, (c, s) => { c.fillStyle = '#e8e8e8'; c.fillRect(0, 0, s, s); for (let i = 0; i < 5200; i++) { const v = Math.floor(rnd(150, 255)); c.fillStyle = `rgba(${v},${v},${v},.5)`; c.beginPath(); c.ellipse(rnd(0, s), rnd(0, s), rnd(.6, 3.4), rnd(.5, 1.8), rnd(0, 3), 0, 7); c.fill(); } }, 1); t.repeat.set(34, 20); t.colorSpace = THREE.SRGBColorSpace; return t; };
const ripple = () => canvasTex(256, (c, s) => { const d = c.createImageData(s, s), H = (x: number, y: number) => { const u = x / s * 6.2832, v = y / s * 6.2832; return Math.sin(u * 3 + Math.sin(v * 2) * 1.6) + Math.sin(v * 4 + Math.cos(u * 2) * 1.8) * .8 + Math.sin((u + v) * 7) * .25; }; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const i = (y * s + x) * 4; d.data[i] = 128 + (H(x + 1, y) - H(x - 1, y)) * 420; d.data[i + 1] = 128 + (H(x, y + 1) - H(x, y - 1)) * 420; d.data[i + 2] = 235; d.data[i + 3] = 255; } c.putImageData(d, 0, 0); }, 1);
