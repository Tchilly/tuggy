import { expect, it } from 'vitest';
import { animalDef } from '../src/animals';
import { geometryOf } from '../src/creature';
import { humanDef, LOOKS } from '../src/human';
import { ROSTER } from '../src/roster';

const check = (def: ReturnType<typeof animalDef>) => {
  const t = performance.now(), g = geometryOf(def), p = g.attributes.position.array, w = g.attributes.skinWeight.array;
  expect(p.length).toBeGreaterThan(9000); expect(p.every(Number.isFinite)).toBe(true); expect(g.attributes.color.array.every(Number.isFinite)).toBe(true);
  for (let i = 0; i < w.length; i += 4) expect(Math.abs(w[i] + w[i + 1] + w[i + 2] + w[i + 3] - 1) < 1e-3).toBe(true);
  return performance.now() - t;
};
it.each(ROSTER.map(a => a.id))('modellen %s är hel', id => { const d = animalDef(id); expect(d.legs.length).toBeGreaterThan(0); check(d); }, 20000);
it.each([0, .5, 1])('människa med muskler %s är hel', m => { check(humanDef(m, LOOKS[0], 'test')); }, 20000);
