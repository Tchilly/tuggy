// Skelett, IK, steg och drag-animation för både människor och djur.
import * as THREE from 'three';
import { markTexture, type Outfit } from './human';
import { buildMesh, type Paint, type Prim, type V3 } from './sdf';

export interface LimbDef { root: string; mid: string; end: string; /** åt vilket håll knät/armbågen pekar */ pole: V3; phase?: number }
export interface Extra { bone: string; p: V3; make: () => THREE.Object3D; blink?: boolean }
export interface CreatureDef {
  id: string;
  /** benets viloläge i modellrymd: [förälder, position] */
  bones: Record<string, [string | null, V3]>;
  prims: Prim[]; extras: Extra[]; paint?: Paint;
  legs: LimbDef[]; arms?: LimbDef[];
  /** var repet fästs: mun/snabel, eller händernas greppunkt för den som har armar */
  anchor: { bone: string; p: V3 };
  tail?: string[]; ears?: string[]; wings?: string[]; trunk?: string[]; jaw?: string;
  /** höjd och ungefärlig längd, för kamera och trofé */
  height: number; back: number;
  lean: number; crouch: number; stride: number; res: number; skin: number;
  bob?: number;
  /** hur långt nacken böjs ner mot repet */
  reach?: number;
  /** pälslängd i meter, 0 = hud */
  fur?: number; tufts?: number;
  /** ytans målade mönster: storlek på pälsslingor/veck/fjäll och hur starkt det syns */
  outfit?: Outfit;
  grain: number; hide?: 'wrinkle' | 'scale' | 'skin'; relief?: number;
}
export type Pose = 'idle' | 'pull' | 'win' | 'lose' | 'lift' | 'hang' | 'run' | 'cheer' | 'climb' | 'carry' | 'drum';
export interface Drive {
  pose: Pose; effort: number; tug: number; surge: number; windup: number; tired: number; brace: number;
  /** -1..1 eller 0..1, används av träningspassen */
  a: number; b: number;
  dragged: boolean;
}
export const drive = (o: Partial<Drive> = {}): Drive => ({ pose: 'idle', effort: 0, tug: 0, surge: 0, windup: 0, tired: 0, brace: 0, a: 0, b: 0, dragged: false, ...o });

const geoCache = new Map<string, THREE.BufferGeometry>();
export const hasGeometry = (id: string) => geoCache.has(id);
export const putGeometry = (id: string, g: THREE.BufferGeometry) => { if (!geoCache.has(id)) geoCache.set(id, g); };
/** Håller minnet nere: äldst först, men aldrig sådant som visas. */
export function trimGeometry(keep: Set<string>, max: number) { for (const [id, g] of geoCache) { if (geoCache.size <= max) break; if (!keep.has(id)) { g.dispose(); geoCache.delete(id); } } }
export const buildGeometry = (def: CreatureDef) => buildMesh(def.prims, new Map(Object.keys(def.bones).map((b, i) => [b, i])), def.res, def.paint, def.skin, { fur: def.fur ?? 0, height: def.height, tufts: def.tufts, flow: flowOf(def) });
export function geometryOf(def: CreatureDef): THREE.BufferGeometry {
  let g = geoCache.get(def.id); if (!g) geoCache.set(def.id, (g = buildGeometry(def))); return g;
}
/** Pälsens naturliga riktning: bakåt längs kroppen, nedåt längs benen, från nosen och bakåt på huvudet. */
function flowOf(def: CreatureDef) {
  const dir = new Map<string, THREE.Vector3>(), nose = new THREE.Vector3(...(def.bones[def.anchor.bone] ? def.anchor.p : def.bones.head[1])); const biped = !!def.arms;
  if (biped) nose.copy(new THREE.Vector3(...def.bones.head[1])).add(new THREE.Vector3(def.height * .12, def.height * .12, 0));
  for (const l of [...def.legs, ...(def.arms ?? [])]) { const [r, m, e] = [l.root, l.mid, l.end].map(b => new THREE.Vector3(...def.bones[b][1])); dir.set(l.root, m.clone().sub(r).normalize().add(new THREE.Vector3(-.25, 0, 0))); dir.set(l.mid, e.clone().sub(m).normalize().add(new THREE.Vector3(-.2, 0, 0))); dir.set(l.end, new THREE.Vector3(1, -.4, 0)); }
  for (const chain of [def.tail, def.trunk]) chain?.forEach((n, i) => { const a = def.bones[n][1], b = def.bones[chain[i + 1]]?.[1]; dir.set(n, b ? new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]) : new THREE.Vector3(-1, -.2, 0)); });
  return (p: THREE.Vector3, bone: string, o: THREE.Vector3) => {
    const d = dir.get(bone); if (d) o.copy(d);
    else if (bone === 'head' || bone === 'jaw') o.copy(p).sub(nose).add(new THREE.Vector3(-def.height * .03, 0, 0));
    else if (bone.startsWith('ear')) o.set(-.3, 1, 0);
    else if (bone.startsWith('w')) o.set(-1, -.9, 0);
    else o.set(biped ? -.25 : -1, biped ? -1 : -.5, 0);
  };
}

/** Färgar hud, hår, tröja, byxor och skor utifrån kroppsdel och viloläge. */
const CLOTHES = `
  varying vec4 vPart; uniform vec3 uSkin, uHair, uShirt, uPat, uShorts, uKit; uniform sampler2D uMark;
  float sn(vec3 p){ return sin(p.x*21.+sin(p.y*17.)*2.) * sin(p.y*23.+sin(p.z*19.)*2.) * sin(p.z*22.+sin(p.x*13.)*2.); }
  vec3 dress(){
    vec3 r = vR; float y = r.y, w = max(fwidth(y), .001); vec3 col = uSkin;
    float torso = smoothstep(.4, .6, vPart.x), arm = smoothstep(.4, .6, vPart.y), leg = smoothstep(.4, .6, vPart.z), top = smoothstep(.4, .6, vPart.w);
    float cut = uKit.x < .5 ? 9. : uKit.x < 1.5 ? 1.225 : .985, on = max(torso * smoothstep(1.455 + w, 1.455 - w, y), smoothstep(.4, .6, vPart.x * step(1.1, y) + vPart.y) * smoothstep(cut - w, cut + w, y) * max(smoothstep(1.455 + w, 1.455 - w, y), smoothstep(.15, .3, vPart.y)));
    vec3 cloth = uShirt; float a = atan(r.z, r.x), k = 0.;
    if (uKit.y > .5 && uKit.y < 1.5) { float f = fract(y * 9.5), e = w * 9.5; k = smoothstep(.5 - e, .5 + e, f) * smoothstep(1., 1. - e, f); }
    else if (uKit.y < 2.5 && uKit.y > 1.5) { vec2 q = vec2(arm > .5 ? r.z : a * .17, y) / .062; q.x += step(1., mod(floor(q.y), 2.)) * .5; float d = length(fract(q) - .5); k = smoothstep(.3, .24, d); }
    else if (uKit.y < 3.5 && uKit.y > 2.5) { float n = sn(r * .62), n2 = sn(r.zxy * .7 + 4.); cloth = mix(cloth, cloth * .42, smoothstep(.04, .08, n2)); k = smoothstep(.06, .1, n); }
    else if (uKit.y > 3.5) { float d = y - 1.2 + r.z * .85; k = smoothstep(.055 + w, .055 - w, abs(d)) * (1. - arm); }
    cloth = mix(cloth, uPat, k);
    if (uKit.z > .5 && torso > .5 && abs(vRn.x) > .25) { vec2 m = vec2(.5 - sign(vRn.x) * r.z / .2, (y - 1.2) / .2); if (all(greaterThan(m, vec2(0.))) && all(lessThan(m, vec2(1.)))) { if (uKit.y > .5) cloth = mix(cloth, uShirt, smoothstep(.72, .68, length(m - .5) * 1.4142)); cloth = mix(cloth, uPat, smoothstep(.4, .6, texture2D(uMark, m).r)); } }
    col = mix(col, cloth, on);
    float hem = smoothstep(.985 + w, .985 - w, y); col = mix(col, uShorts, smoothstep(.4, .6, vPart.x + vPart.z) * hem * smoothstep(.585 - w, .585 + w, y));
    col = mix(col, vec3(.86, .82, .74), leg * smoothstep(.2 + w, .2 - w, y));
    return mix(col, y < 1. ? vec3(.075, .034, .016) : uHair, top);
  }`;
/** Mjukt motljus längs kanterna, så att figurerna lyfter från bakgrunden. */
export const rim = { color: { value: new THREE.Color(0xffe2a8) }, power: { value: 0.55 }, time: { value: 0 } };
/** Handmålad yta: överlappande pälsslingor, hudveck eller fjäll, ritade i figurens viloläge så att de följer med rörelsen. */
export function painted<T extends THREE.MeshStandardMaterial>(m: T, def: CreatureDef, albedo = 1): T {
  const kind = def.hide === 'scale' ? 1 : def.hide === 'wrinkle' ? 0 : 2;
  const O = def.outfit; m.customProgramCacheKey = () => 'painted' + !!O;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { rimColor: rim.color, rimPower: rim.power, uTime: rim.time, uGrain: { value: def.grain }, uKind: { value: kind }, uRelief: { value: def.relief ?? 1 }, uAlb: { value: albedo } });
    if (O) { const c = (h: number) => ({ value: new THREE.Color(h) }); Object.assign(s.uniforms, { uSkin: c(O.skin), uHair: c(O.hairCol), uShirt: c(O.shirtCol), uPat: c(O.patCol), uShorts: c(O.shorts), uKit: { value: new THREE.Vector3(O.shirt, O.pattern, O.mark === 'ingen' ? 0 : 1) }, uMark: { value: markTexture(O.mark) } }); }
    s.vertexShader = s.vertexShader.replace('#include <common>', (O ? '#include <common>\nattribute vec4 aPart; varying vec4 vPart;' : '#include <common>')).replace('#include <begin_vertex>', O ? 'vPart = aPart;\n#include <begin_vertex>' : '#include <begin_vertex>').replace('#include <common>', '#include <common>\nattribute vec3 aFlow, aFur; varying vec3 vR, vRn, vF, vFur;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vR = position; vRn = normal; vF = aFlow; vFur = aFur;');
    if (O) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + CLOTHES).replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= dress();');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 rimColor; uniform float rimPower, uTime, uGrain, uKind, uRelief, uAlb; varying vec3 vR, vRn, vF, vFur; float gTone = 1.0;
      vec3 h3(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
      float locks(vec3 q, vec3 f, vec3 b, vec3 n){
        vec3 c = floor(q); float best = -1., aa = dot(q,b), al = dot(q,f), tone = .84 + .1 * sin(aa * 9. + sin(al * 1.3) * 1.5) * sin(aa * 4.1 + al * .7) + .05 * sin(aa * 31. + al * 2.);
        for (int i=-1;i<2;i++) for (int j=-1;j<2;j++) for (int k=-1;k<2;k++) {
          vec3 g = c + vec3(i,j,k), r = h3(g + 7.), d = q - g - r; float a = dot(d,f), w = dot(d,b), t = (a + .75) / 1.6;
          if (t < 0. || t > 1. || abs(dot(d,n)) > .75) continue;
          w += (r.x - .5) * .9 * a + sin(a * 3. + r.z * 6.) * .06;
          float hw = .52 * smoothstep(0., .3, t) * (1. - t * t * .9), e = 1. - abs(w) / hw; if (e < 0.) continue;
          float pr = t + r.y * .55; if (pr > best) { float base = tone; best = pr; float st = sin(w * 34. + r.x * 40. + a * 2.) * .5 + .5, st2 = sin(w * 71. + r.y * 20. - a * 3.) * .5 + .5;
            float lk = mix(.76, 1.15, smoothstep(.1, .95, t)) * mix(.86, 1.03, smoothstep(0., .5, e)) * (.91 + .18 * r.z) * (.92 + .1 * st + .06 * st2);
            tone = mix(base, lk, smoothstep(0., .16, e) * smoothstep(0., .3, t)); }
        } return tone; }
      vec2 vor(vec3 q){ vec3 c = floor(q); float a = 9., b2 = 9.; for (int i=-1;i<2;i++) for (int j=-1;j<2;j++) for (int k=-1;k<2;k++) { vec3 g = c + vec3(i,j,k), d = g + h3(g + 3.) - q; float l = dot(d,d); if (l < a) { b2 = a; a = l; } else if (l < b2) b2 = l; } return sqrt(vec2(a, b2)); }
      float surf(){
        if (vFur.y > .01) return 1.;
        vec3 n = normalize(vRn), f = normalize(vF - n * dot(vF, n)), b = cross(n, f), q = vR / uGrain;
        float hide;
        if (uKind < .5) { vec3 w = q + .35 * sin(q.yzx * 1.7); vec2 v = vor(vec3(dot(w,f) * 2.1, dot(w,b) * .8, dot(w,n) * .8)), u = vor(w * 3.1 + 9.); hide = .8 + .19 * smoothstep(0., .3, v.y - v.x) + .07 * smoothstep(0., .3, u.y - u.x) - .03; }
        else if (uKind < 1.5) { vec2 v = vor(q); float e = v.y - v.x; hide = (.7 + .36 * smoothstep(.0, .42, e)) * (1.06 - .14 * v.x); }
        else { vec2 v = vor(q * 1.6 + .5 * sin(q.zxy * 2.)); hide = .95 + .07 * smoothstep(0., .6, v.y - v.x); }
        float k = smoothstep(.002, .01, vFur.x);
        return mix(mix(hide, k > 0. ? locks(q, f, b, n) : 1., k), .96, smoothstep(.12, .45, length(fwidth(vR)) / uGrain));
      }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        gTone = mix(1., surf(), uRelief);
        { vec3 warm = diffuseColor.rgb * vec3(.92,.78,.62); vec3 painted = mix(warm * gTone, diffuseColor.rgb * gTone, smoothstep(.55, 1., gTone)); painted += diffuseColor.rgb * max(0., gTone - 1.) * .5; diffuseColor.rgb = mix(diffuseColor.rgb, painted, uAlb); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
          vec2 dh = clamp(vec2(dFdx(gTone), dFdy(gTone)), -.08, .08) * uGrain * .22; vec3 gr = sign(det) * (dh.x * r1 + dh.y * r2); normal = normalize(max(abs(det), 1e-9) * normal - gr); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rimF = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
        totalEmissiveRadiance += diffuseColor.rgb * vFur.z * (1.1 + .35 * sin(uTime * 2.6 + vR.y * 4.)) * uAlb;
        totalEmissiveRadiance += rimColor * rimF * rimPower * smoothstep(-0.4, 0.9, normal.y) * (0.12 + diffuseColor.rgb);`);
  };
  return m;
}

const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

interface Limb {
  root: THREE.Bone; mid: THREE.Bone; end: THREE.Bone; pole: THREE.Vector3;
  ru: THREE.Vector3; rl: THREE.Vector3; l1: number; l2: number; rest: THREE.Vector3;
  planted: THREE.Vector3; from: THREE.Vector3; step: number; phase: number;
}

export class Creature {
  root = new THREE.Group();
  bones: Record<string, THREE.Bone> = {};
  rest: Record<string, THREE.Vector3> = {};
  mat: THREE.MeshStandardMaterial;
  mesh: THREE.SkinnedMesh;
  legs: Limb[]; arms: Limb[];
  facing: 1 | -1 = 1;
  yaw = 0.32;
  t = Math.random() * 10;
  private d = drive();
  private blink = 2; private blinkers: THREE.Object3D[] = [];
  private mud = 0;
  /** hjälpvärden som mjukas ut mellan lägen */
  private s = { effort: 0, surge: 0, windup: 0, tired: 0, brace: 0, pull: 0, win: 0, lose: 0, lift: 0, hang: 0, run: 0, climb: 0, carry: 0, drum: 0, a: 0, b: 0, tug: 0 };
  grabF = new THREE.Vector3(); grabR = new THREE.Vector3(); anchorW = new THREE.Vector3();
  /** fötter som slirar just nu, för dammet */
  slide = 0;
  onStep?: (p: THREE.Vector3) => void;

  constructor(public def: CreatureDef, public scale = 1) {
    const names = Object.keys(def.bones), list: THREE.Bone[] = [];
    for (const n of names) { const b = new THREE.Bone(); b.name = n; this.bones[n] = b; this.rest[n] = new THREE.Vector3(...def.bones[n][1]); list.push(b); }
    for (const n of names) {
      const par = def.bones[n][0], b = this.bones[n];
      b.position.copy(this.rest[n]);
      if (par) { b.position.sub(this.rest[par]); this.bones[par].add(b); }
    }
    this.mat = painted(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: def.hide === 'scale' ? 0.5 : def.fur ? 0.85 : 0.66 }), def);
    this.mesh = new THREE.SkinnedMesh(geometryOf(def), this.mat);
    this.mesh.add(this.bones[names[0]]);
    this.mesh.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(list));
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    for (const e of def.extras) {
      const o = e.make(); o.position.set(...e.p).sub(this.rest[e.bone]);
      o.traverse(c => { c.castShadow = false; });
      this.bones[e.bone].add(o); if (e.blink) this.blinkers.push(o);
    }
    this.root.add(this.mesh); this.root.rotation.order = 'YXZ';
    this.root.scale.setScalar(scale);
    const limb = (l: LimbDef): Limb => {
      const r = this.rest[l.root], m = this.rest[l.mid], e = this.rest[l.end];
      const u = m.clone().sub(r), w = e.clone().sub(m);
      return { root: this.bones[l.root], mid: this.bones[l.mid], end: this.bones[l.end], pole: new THREE.Vector3(...l.pole).normalize(), l1: u.length(), l2: w.length(), ru: u.normalize(), rl: w.normalize(), rest: e.clone(), planted: new THREE.Vector3(1e9), from: new THREE.Vector3(), step: 1, phase: l.phase ?? 0 };
    };
    this.legs = def.legs.map(limb); this.arms = (def.arms ?? []).map(limb);
  }

  place(x: number, z: number, facing: 1 | -1, y = 0) {
    this.facing = facing;
    this.root.position.set(x, y, z);
    this.root.rotation.set(0, facing > 0 ? -this.yaw : Math.PI + this.yaw, 0);
    for (const l of this.legs) { l.planted.set(1e9, 0, 0); l.step = 1; }
  }
  setMud(m: number) { this.mud = m; this.mat.color.setRGB(1, 1, 1).lerp(new THREE.Color(0x5a3a1e), m); }

  /** Vinklar två ben så att änden når målet (världskoordinater). */
  private solve(l: Limb, target: THREE.Vector3, flat = true) {
    const par = l.root.parent!;
    par.updateWorldMatrix(true, false);
    const t = _v.copy(target).applyMatrix4(_m.copy(par.matrixWorld).invert()).sub(l.root.position);
    const d = Math.max(Math.abs(l.l1 - l.l2) + 1e-3, Math.min(l.l1 + l.l2 - 1e-3, t.length()));
    const dir = t.normalize();
    // pol från modellrymd till förälderns rymd
    par.getWorldQuaternion(_q); this.root.getWorldQuaternion(_q2);
    const toPar = _q.invert().multiply(_q2);
    const pole = _w.copy(l.pole).applyQuaternion(toPar);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const ca = Math.max(-1, Math.min(1, (l.l1 * l.l1 + d * d - l.l2 * l.l2) / (2 * l.l1 * d))), sa = Math.sqrt(1 - ca * ca);
    const mid = new THREE.Vector3().addScaledVector(dir, ca * l.l1).addScaledVector(pole, sa * l.l1);
    const low = new THREE.Vector3().copy(dir).multiplyScalar(d).sub(mid).normalize();
    l.root.quaternion.setFromUnitVectors(l.ru, mid.normalize());
    low.applyQuaternion(_q2.copy(l.root.quaternion).invert());
    l.mid.quaternion.setFromUnitVectors(l.rl, low);
    if (flat) l.end.quaternion.copy(l.root.quaternion).multiply(l.mid.quaternion).invert().multiply(toPar);
    else l.end.quaternion.identity();
  }
  toWorld(p: THREE.Vector3) { return this.root.localToWorld(p); }

  update(dt: number, d: Drive) {
    this.d = d; this.t += dt;
    const { def, s, bones, rest, t } = this, H = def.height;
    const k = 1 - Math.exp(-dt * 9), ks = 1 - Math.exp(-dt * 6);
    const go = (key: keyof typeof s, v: number, kk = k) => { s[key] += (v - s[key]) * kk; };
    go('effort', d.effort); go('surge', d.surge); go('windup', d.windup); go('tired', d.tired); go('brace', d.brace);
    go('pull', +(d.pose === 'pull'), ks); go('win', +(d.pose === 'win' || d.pose === 'cheer')); go('lose', +(d.pose === 'lose')); go('lift', +(d.pose === 'lift')); go('hang', +(d.pose === 'hang')); go('run', +(d.pose === 'run')); go('climb', +(d.pose === 'climb')); go('carry', +(d.pose === 'carry')); go('drum', +(d.pose === 'drum'));
    go('a', d.a, 1 - Math.exp(-dt * 16)); go('b', d.b, 1 - Math.exp(-dt * 12)); go('tug', d.tug, 1 - Math.exp(-dt * 26));
    const pull = s.pull, humanoid = this.arms.length > 0;

    // ---- kropp
    const body = bones.body, breathe = Math.sin(t * 2.2) * 0.008 * H * (1 + s.tired * 2.5);
    const power = Math.min(1.3, s.effort * 0.8 + s.surge * 0.7);
    const leanZ = pull * (def.lean * (0.55 + 0.45 * power) + s.brace * 0.12 - s.windup * def.lean * 0.9 + s.tug * 0.05 - s.tired * def.lean * 0.4);
    const jump = s.win * Math.abs(Math.sin(t * 6)) * 0.11 * H * (def.bob ?? 1);
    body.position.copy(rest.body);
    body.position.x += pull * (-def.stride * (0.25 + 0.35 * power + s.brace * 0.25) - s.tug * 0.03 * H + s.windup * 0.05 * H);
    body.position.y += breathe + jump - pull * def.crouch * (0.55 + 0.45 * power + s.brace * 0.7 + s.windup * 0.4);
    // ducka: djupt böjda knän och framåtlutad rygg
    const duck = s.run * Math.max(0, -s.a); body.position.y -= duck * 0.3 * H; body.position.x -= duck * 0.05 * H;
    if (s.drum > 0.01) body.position.y -= s.drum * (0.03 + 0.02 * Math.max(s.a, s.b)) * H;
    if (s.lift > 0.01) body.position.y -= s.lift * (1 - s.a) * 0.09 * H;
    body.rotation.set(0, 0, -duck * 0.75 - s.climb * 0.04 + leanZ + s.win * Math.sin(t * 6) * 0.05);
    if (pull > 0.01) body.rotation.x = pull * (Math.sin(t * 9) * 0.03 * power + s.surge * Math.sin(t * 21) * 0.05);

    // ---- huvud
    const head = bones.head;
    const shake = s.surge * Math.sin(t * 19) * 0.22 * (humanoid ? 0.4 : 1);
    head.rotation.set(shake * 0.5, shake + (humanoid ? 0 : 0) - 0.0, -leanZ * 0.75 + Math.sin(t * 1.3) * 0.03 * (1 - pull) + s.tired * 0.12 * Math.sin(t * 4) + s.win * 0.18);
    head.rotation.z += pull * (def.reach ?? 0) * 0.8;
    // titta lite mot kameran
    head.rotation.y += -this.facing * 0.25 * (1 - pull * 0.5);
    if (bones.neck) bones.neck.rotation.z = -leanZ * 0.35 + s.surge * Math.sin(t * 10) * 0.05 - pull * (def.reach ?? 0);
    if (bones.chest) bones.chest.rotation.set(0, 0, pull * (s.tug * 0.06) - s.lift * 0.1 + breathe * 0.6);
    if (def.jaw) bones[def.jaw].rotation.z = -(s.win * (0.28 + 0.12 * Math.sin(t * 5)) + s.lose * 0.3 + (1 - pull) * 0.03 + s.windup * 0.3);

    // ---- svans, öron, vingar, snabel
    def.tail?.forEach((n, i) => {
      const amp = 0.16 + 0.22 * s.win + 0.12 * power;
      bones[n].rotation.set(0, Math.sin(t * (2.4 + 5 * s.win + 3 * power) - i * 0.7) * amp, pull * 0.05 + Math.sin(t * 1.4 - i * 0.5) * 0.06 - leanZ * (i === 0 ? 0.6 : 0));
    });
    def.ears?.forEach((n, i) => { const sgn = i % 2 ? 1 : -1; bones[n].rotation.y = sgn * (0.1 + 0.14 * Math.sin(t * (1.6 + 4 * s.surge)) + s.surge * 0.35 + s.win * 0.25 * Math.sin(t * 9)); });
    def.wings?.forEach((n, i) => {
      const sgn = i % 2 ? 1 : -1, flap = Math.max(s.surge, s.win, power * 0.45 * pull);
      bones[n].rotation.set(-sgn * flap * (0.95 + 0.75 * Math.sin(t * (13 + 9 * s.surge))), 0, 0);
    });
    def.trunk?.forEach((n, i) => { bones[n].rotation.z = Math.sin(t * 1.8 - i * 0.6) * 0.05 * (1 - pull) + s.win * (0.42 - i * 0.02) + pull * (s.surge * Math.sin(t * 9 - i) * 0.06 + (i ? 0.02 : -leanZ * 0.4)); });

    // ---- blinkning
    this.blink -= dt; if (this.blink < -0.13) this.blink = 1.5 + Math.random() * 3.5;
    const shut = this.blink < 0 || s.lose > 0.6 ? 0.12 : 1 - 0.35 * Math.max(power * pull, s.tired) * (humanoid ? 1 : 0.7);
    for (const b of this.blinkers) b.scale.y += (shut - b.scale.y) * Math.min(1, dt * 30);

    this.root.updateMatrixWorld(true);
    this.feet(dt);
    if (humanoid) this.hands(dt);
    this.root.updateMatrixWorld(true);
    this.anchorW.set(...def.anchor.p);
    if (humanoid) this.anchorW.copy(this.grabF);
    else bones[def.anchor.bone].localToWorld(this.anchorW.sub(rest[def.anchor.bone]));
  }

  private feet(dt: number) {
    const { s, def, t } = this, sc = this.scale, y0 = this.root.position.y;
    const fx = this.facing; let slide = 0;
    this.legs.forEach((l, i) => {
      const home = new THREE.Vector3().copy(l.rest);
      const front = l.rest.x > this.rest.body.x + 0.02 * def.height;
      const pair = this.legs.length > 2;
      if (s.pull > 0.3) {
        // bred, stadig bredd: framben sträcks fram, bakben hugger in
        if (pair) home.x += def.stride * (front ? 0.35 : 0.12);
        else home.x += (i % 2 ? 1 : -1) * def.stride * 0.55 + def.stride * 0.35;
      }
      if (s.lift > 0.3) home.z *= 1.5;
      this.toWorld(home);
      if (s.climb > 0.3) {
        const ph = this.d.b * Math.PI + i * Math.PI; home.set(0.13 * def.height, l.rest.y + (0.13 + 0.06 * Math.cos(ph)) * def.height, l.rest.z * 0.55); this.toWorld(home); l.planted.copy(home); this.solve(l, home); return;
      }
      if (s.run > 0.3 || (s.carry > 0.3 && Math.abs(this.d.a) > 0.06)) {
        const ph = t * 0 + this.d.b * Math.PI + i * Math.PI;
        home.x += fx * Math.cos(ph) * (s.carry > 0.3 ? 0.16 : 0.3) * sc; home.y = y0 + (l.rest.y + Math.max(0, Math.sin(ph)) * 0.32) * sc;
        l.planted.copy(home); l.step = 1; this.solve(l, home); return;
      }
      if (s.hang > 0.3) {
        home.set(l.rest.x - 0.05 - 0.25 * Math.abs(this.d.a), l.rest.y, l.rest.z); this.toWorld(home);
        home.x -= this.d.a * 0.55 * sc; home.x += Math.sin(t * 3 + i * 2) * 0.03; home.y += 0.14 * i * sc;
        l.planted.copy(home); this.solve(l, home); return;
      }
      const air = this.bones.body.position.y - this.rest.body.y;
      if (s.win > 0.4) { home.y += Math.max(0, air) * sc * 0.9; l.planted.copy(home); this.solve(l, home); return; }
      if (s.lose > 0.3 && this.arms.length) { l.planted.copy(home); this.solve(l, home); return; }
      if (l.planted.x > 1e8) l.planted.copy(home);
      if (l.step >= 1) {
        const dx = home.x - l.planted.x, lim = def.stride * 0.55 * sc;
        if (this.d.dragged) {
          // släpas med: foten plöjer fram genom jorden
          const over = Math.max(0, Math.abs(dx) - lim * 0.5);
          l.planted.x += Math.sign(dx) * Math.min(over, dt * 4 * sc + over * 0.5); if (over > 0.004) slide = 1;
          l.planted.z += (home.z - l.planted.z) * Math.min(1, dt * 5);
        } else if (Math.hypot(dx, home.z - l.planted.z) > lim * (0.75 + 0.5 * l.phase) && !this.legs.some((o, j) => o !== l && o.step < 0.6 && (this.legs.length === 2 || (j >> 1) === (i >> 1)))) {
          l.from.copy(l.planted); l.step = 0;
        }
      }
      if (l.step < 1) {
        l.step = Math.min(1, l.step + dt / 0.17);
        const e = l.step * l.step * (3 - 2 * l.step);
        const over = home.clone(); over.x += (home.x - l.from.x) * 0.35;
        l.planted.lerpVectors(l.from, over, e);
        if (l.step >= 1) this.onStep?.(l.planted);
      }
      _w.copy(l.planted); _w.y = y0 + l.rest.y * sc + (l.step < 1 ? Math.sin(l.step * Math.PI) * 0.16 * def.stride * sc : 0);
      this.solve(l, _w.clone());
    });
    this.slide = slide;
  }

  private hands(_dt: number) {
    const { s, def, t } = this;
    const a = def.anchor.p, H = def.height, rear = this.facing > 0 ? 1 : -1;
    // greppunkter i modellrymd (x framåt) räknat från kroppens läge
    const off = this.bones.body.position.clone().sub(this.rest.body);
    const gx = a[0] + off.x * 0.8 - s.tug * 0.05 * H + s.windup * 0.05 * H, gy = a[1] + off.y * 0.6 + s.tug * 0.012 * H;
    this.toWorld(this.grabF.set(gx, gy, 0)); this.toWorld(this.grabR.set(gx - 0.17 * H, gy - 0.012 * H, 0));
    this.grabF.z = this.grabR.z = this.root.position.z;
    for (const l of this.arms) {
      const side = Math.sign(l.rest.z), tgt = new THREE.Vector3(), alt = new THREE.Vector3();
      // vila
      this.toWorld(tgt.set(l.rest.x + 0.06 * H + Math.sin(t * 1.7 + side) * 0.012 * H, l.rest.y + off.y, l.rest.z * 0.72));
      tgt.lerp(side === rear ? this.grabR : this.grabF, Math.min(1, s.pull * 1.2));
      if (s.win > 0.01) tgt.lerp(this.toWorld(alt.set(0.05 * H, H * (0.98 + 0.05 * Math.sin(t * 12 + side)) + off.y, side * H * 0.27)), s.win);
      if (s.lift > 0.01) {
        const u = s.a, e = u * u * (3 - 2 * u);
        tgt.lerp(this.toWorld(alt.set(H * (0.27 - 0.2 * e), H * (0.44 + 0.62 * e) + off.y * 0.4, side * H * (0.17 + 0.03 * e))), s.lift);
      }
      if (s.hang > 0.01) { alt.set(this.root.position.x, 0, 0); this.toWorld(alt.set(0, H * 1.02, side * H * 0.17)); alt.x = this.root.position.x + this.d.b + 0; tgt.lerp(alt, s.hang); }
      if (s.climb > 0.01) { const ph = this.d.b * Math.PI + (side > 0 ? Math.PI : 0); tgt.lerp(this.toWorld(alt.set(0.145 * H, H * (0.9 + 0.09 * Math.cos(ph)) - this.d.tug * 0.1 * H, side * 0.025 * H)), s.climb); }
      if (s.carry > 0.01) tgt.lerp(this.toWorld(alt.set(0.24 * H, H * (0.52 - 0.1 * this.d.tug), side * H * 0.15)), s.carry);
      if (s.drum > 0.01) tgt.lerp(this.toWorld(alt.set(0.24 * H, H * (0.62 - 0.155 * (side > 0 ? s.a : s.b)), side * H * 0.18)), s.drum);
      if (s.run > 0.01) { const ph = this.d.b * Math.PI + (side > 0 ? Math.PI : 0); tgt.lerp(this.toWorld(alt.set(H * (0.08 + 0.17 * Math.cos(ph)), H * (0.56 + 0.06 * Math.cos(ph)), side * H * 0.17)), s.run); }
      if (s.lose > 0.01) tgt.lerp(this.toWorld(alt.set(0.22 * H, H * 0.55, side * H * 0.34)), s.lose);
      this.solve(l, tgt, false);
    }
  }
  dispose() { this.mat.dispose(); this.mesh.skeleton.dispose(); this.root.removeFromParent(); }
}

/** Stillastående guldstaty av ett djur. */
export function statue(def: CreatureDef, base: THREE.MeshStandardMaterial, simple = false): THREE.Group {
  const g = new THREE.Group(), mat = simple ? base : painted(base.clone(), def, .5), thin = base.clone(); thin.side = THREE.DoubleSide;
  const src = geometryOf(def), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', src.getAttribute('position')); for (const k of ['normal', 'aFlow', 'aFur', 'aPart']) if (src.hasAttribute(k)) geo.setAttribute(k, src.getAttribute(k)); geo.setIndex(src.getIndex());
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = !simple; if (simple) geo.setDrawRange(0, src.userData.core ?? Infinity); g.add(m);
  for (const e of def.extras) { const o = e.make(); o.position.set(...e.p); o.traverse(c => { if (c instanceof THREE.Mesh) c.material = (c.material as THREE.Material).side === THREE.DoubleSide ? thin : base; }); g.add(o); }
  return g;
}
void UP;
