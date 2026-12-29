// Stegen av motståndare, från minst till störst.
import type { BeastAI } from './match';
export type Mood = 'morning' | 'day' | 'sunset' | 'volcano';
export interface AnimalInfo {
  id: string; name: string; the: string; size: string; fact: string;
  mood: Mood; ai: BeastAI;
  /** ljud: grundton Hz, längd s, råhet 0..1 */
  voice: [number, number, number];
}
const A = (id: string, name: string, the: string, size: string, fact: string, mood: Mood, voice: [number, number, number], ai: BeastAI): AnimalInfo =>
  ({ id, name, the, size, fact, mood, voice, ai });

export const ROSTER: AnimalInfo[] = [
  A('mouse', 'Mus', 'musen', '30 gram', 'Liten men envis. Perfekt att börja mot.', 'morning', [1500, .16, .05],
    { strength: 6.5, move: 'Pipryck', surgeMul: 1.3, surgeLen: .7, every: 5, telegraph: .9, tired: 1.6 }),
  A('frog', 'Groda', 'grodan', '400 gram', 'Hoppar bakåt i korta, snabba ryck.', 'morning', [210, .28, .5],
    { strength: 9, move: 'Trippelhopp', surgeMul: 1.55, surgeLen: .4, every: 4.2, telegraph: .8, tired: 1.6, repeat: 3 }),
  A('parrot', 'Papegoja', 'papegojan', '1 kilo', 'Flaxar för allt den är värd.', 'morning', [900, .4, .6],
    { strength: 12.5, move: 'Vingstorm', surgeMul: 1.45, surgeLen: 1.4, every: 4.5, telegraph: .8, tired: 1.6 }),
  A('monkey', 'Apa', 'apan', '12 kilo', 'Har händer. Fuskar gärna.', 'day', [620, .5, .45],
    { strength: 17, move: 'Apryck', surgeMul: 1.6, surgeLen: .8, every: 3.8, telegraph: .6, tired: 1.5, repeat: 2 }),
  A('boar', 'Vildsvin', 'vildsvinet', '90 kilo', 'Låg tyngdpunkt och dåligt humör.', 'day', [130, .5, .9],
    { strength: 23, move: 'Grymtrusning', surgeMul: 1.6, surgeLen: 1.6, every: 4.6, telegraph: .8, tired: 1.8 }),
  A('jaguar', 'Jaguar', 'jaguaren', '100 kilo', 'Blixtsnabba dubbelryck.', 'day', [150, .8, .8],
    { strength: 31, move: 'Dubbelklo', surgeMul: 1.8, surgeLen: .7, every: 3.8, telegraph: .55, tired: 1.6, repeat: 2 }),
  A('croc', 'Krokodil', 'krokodilen', '500 kilo', 'Håll emot när dödsrullningen kommer!', 'day', [75, .9, 1],
    { strength: 41, move: 'Dödsrullning', surgeMul: 2.1, surgeLen: 1.4, every: 5, telegraph: .9, tired: 2.1 }),
  A('lion', 'Lejon', 'lejonet', '190 kilo', 'Djungelns kung ger sig inte frivilligt.', 'sunset', [105, 1.4, .85],
    { strength: 54, move: 'Kungavrål', surgeMul: 1.8, surgeLen: 1.7, every: 4.4, telegraph: .9, tired: 1.7 }),
  A('gorilla', 'Gorilla', 'gorillan', '200 kilo', 'Lyfter tio gånger sin egen vikt.', 'sunset', [95, .8, .7],
    { strength: 71, move: 'Bröstbult', surgeMul: 1.9, surgeLen: 1.5, every: 4.2, telegraph: 1, tired: 1.8 }),
  A('hippo', 'Flodhäst', 'flodhästen', '1,5 ton', 'Ser snäll ut. Är det inte.', 'sunset', [70, 1, .75],
    { strength: 93, move: 'Jättegap', surgeMul: 1.8, surgeLen: 1.9, every: 4.6, telegraph: .8, tired: 1.8 }),
  A('rhino', 'Noshörning', 'noshörningen', '2 ton', 'När den väl fått fart går den inte att stoppa.', 'sunset', [88, .9, .9],
    { strength: 121, move: 'Pansarryck', surgeMul: 1.9, surgeLen: 2, every: 4.4, telegraph: .8, tired: 1.8 }),
  A('elephant', 'Elefant', 'elefanten', '6 ton', 'Störst på land. Drar med snabeln.', 'volcano', [260, 1.3, .7],
    { strength: 157, move: 'Snabelslungan', surgeMul: 2.1, surgeLen: 1.8, every: 5, telegraph: 1, tired: 2 }),
  A('trex', 'T-Rex', 'T-Rexen', '8 ton', 'Borde vara utdöd. Ingen har sagt det till den.', 'volcano', [58, 1.8, 1],
    { strength: 205, move: 'Urtidsvrål', surgeMul: 2, surgeLen: 1.2, every: 3.8, telegraph: .8, tired: 1.8, repeat: 2 }),
];
export const animalIndex = (id: string) => ROSTER.findIndex(a => a.id === id);
export const COOP_FACTOR = 1.6;
