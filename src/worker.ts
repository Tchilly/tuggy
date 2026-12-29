// Bygger 3D-nät i bakgrunden så att spelet aldrig hackar.
import { buildGeometry } from './creature';
import { animalDef } from './creatures';
import { humanFromId } from './human';
const post = postMessage as unknown as (m: unknown, t: Transferable[]) => void;
onmessage = (e: MessageEvent<string>) => {
  const id = e.data, g = buildGeometry(id.startsWith('human-') ? humanFromId(id) : animalDef(id)), attrs: Record<string, [ArrayBufferView, number]> = {}, moved: Transferable[] = [];
  for (const [n, a] of Object.entries(g.attributes)) { attrs[n] = [a.array, a.itemSize]; moved.push(a.array.buffer as ArrayBuffer); }
  const index = g.getIndex()!.array; moved.push(index.buffer as ArrayBuffer); post({ id, attrs, index, core: g.userData.core }, moved);
};
