// Register: slår upp vilken figur som helst på id.
import { SURFACE, jungle } from './animals';
import { bigHead } from './anatomy';
import type { CreatureDef } from './creature';
import { dinos } from './dinos';
import { monsters } from './monsters';

const HEAD: Record<string, number> = { lion: 1.14, jaguar: 1.1, panther: 1.1, tiger: 1.14, boar: 1.08, croc: 1.04, mouse: 1.04, hippo: 1.04, elephant: 1.02, trex: 1.06 };
const cache = new Map<string, CreatureDef>();
export function animalDef(id: string): CreatureDef {
  let d = cache.get(id); if (d) return d;
  const raw = (jungle[id] ?? dinos[id] ?? monsters[id])?.(); if (!raw) throw new Error(`Okänd figur: ${id}`);
  d = { ...raw, ...SURFACE[id] } as CreatureDef; if (HEAD[id]) d = bigHead(d, HEAD[id]); cache.set(id, d); return d;
}
