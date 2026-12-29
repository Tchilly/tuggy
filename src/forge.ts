// Smedjan: ser till att figurernas nät finns innan de ska visas.
import * as THREE from 'three';
import { buildGeometry, hasGeometry, putGeometry, type CreatureDef } from './creature';
import Builder from './worker?worker&inline';

interface Job { id: string; def: CreatureDef; done: () => void }
const waiting = new Map<string, Promise<void>>(), queue: Job[] = [], idle: Worker[] = [], busy = new Map<Worker, Job>();
let started = false, broken = false;
function start() {
  started = true;
  try { for (let i = 0; i < Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)); i++) {
    const w = new Builder(); idle.push(w);
    w.onmessage = e => { const { id, attrs, index, core } = e.data as { id: string; core: number; attrs: Record<string, [Float32Array, number]>; index: Uint32Array }, g = new THREE.BufferGeometry(); for (const n in attrs) g.setAttribute(n, new THREE.BufferAttribute(attrs[n][0], attrs[n][1])); g.setIndex(new THREE.BufferAttribute(index, 1)); g.userData.core = core; putGeometry(id, g); finish(w); };
    w.onerror = () => { broken = true; const j = busy.get(w); if (j) { busy.delete(w); local(j); } for (const q of queue.splice(0)) local(q); };
  } } catch { broken = true; }
}
const local = (j: Job) => { if (!hasGeometry(j.id)) putGeometry(j.id, buildGeometry(j.def)); j.done(); };
function finish(w: Worker) { const j = busy.get(w); busy.delete(w); idle.push(w); j?.done(); pump(); }
function pump() { while (idle.length && queue.length) { const w = idle.pop()!, j = queue.shift()!; busy.set(w, j); w.postMessage(j.id); } }
/** Bygger näten som saknas. soon = lågt prioriterat förarbete. */
export function forge(defs: CreatureDef[], soon = false): Promise<unknown> {
  if (!started) start();
  return Promise.all(defs.map(def => {
    const { id } = def; if (hasGeometry(id)) return; let p = waiting.get(id);
    if (p) { const i = queue.findIndex(j => j.id === id); if (i > 0 && !soon) queue.unshift(...queue.splice(i, 1)); return p; }
    p = new Promise<void>(res => { const j: Job = { id, def, done: () => { waiting.delete(id); res(); } }; if (broken) setTimeout(() => local(j), 0); else { soon ? queue.push(j) : queue.unshift(j); pump(); } }); waiting.set(id, p); return p;
  }));
}
export const ready = (defs: CreatureDef[]) => defs.every(d => hasGeometry(d.id));
