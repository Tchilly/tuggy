// De tre temana med 24 motståndare var, från minst till störst.
import type { BeastAI } from './match';
export type Mood = 'morning' | 'day' | 'sunset' | 'dino1' | 'dino2' | 'volcano' | 'magic1' | 'magic2' | 'cosmos';
export interface AnimalInfo {
  id: string; name: string; the: string; size: string; fact: string; season: number;
  mood: Mood; ai: BeastAI;
  /** ljud: grundton Hz, längd s, råhet 0..1 */
  voice: [number, number, number];
}
export interface Season { name: string; short: string; intro: string; done: string; moods: [Mood, Mood, Mood]; from: number; step: number }
export const PER_SEASON = 24;
export const SEASONS: Season[] = [
  { name: 'Djungeln', short: 'djungeln', intro: 'Djungelns djur, från mus till elefant.', done: 'Elefanten är slagen. Marken skakar, och något mycket äldre vaknar.', moods: ['morning', 'day', 'sunset'], from: 6.5, step: 1.1485 },
  { name: 'Dinosaurierna', short: 'dinosaurietiden', intro: 'Urtidens jättar. T-Rex väntar sist.', done: 'T-Rexen är slagen. Vulkanen öppnar en port till monstrens värld.', moods: ['dino1', 'dino2', 'volcano'], from: 178, step: 1.128 },
  { name: 'Elementmonstren', short: 'monstervärlden', intro: 'Åtta monsterfamiljer som utvecklas i tre steg.', done: 'Stjärndraken är slagen. Ni är världens starkaste.', moods: ['magic1', 'magic2', 'cosmos'], from: 3150, step: 1.118 },
];

/** Sätt att dra: [ryckstyrka, rycklängd, tid mellan, förvarning, trötthet, antal ryck] */
const STYLE = {
  lugn: [1.35, .8, 5, .9, 1.6, 1], hopp: [1.55, .4, 4.2, .8, 1.6, 3], snabb: [1.7, .7, 3.9, .6, 1.5, 2], jämn: [1.55, 1.4, 4.6, .8, 1.7, 1],
  tung: [1.8, 1.9, 4.6, .85, 1.8, 1], brutal: [2.1, 1.5, 5, .95, 2.1, 1], vild: [1.95, 1.1, 4, .75, 1.8, 2],
} as const;
type Row = [id: string, name: string, the: string, size: string, fact: string, move: string, style: keyof typeof STYLE, hz: number];
const JUNGLE: Row[] = [
  ['mouse', 'Mus', 'musen', '30 gram', 'Liten men envis. Perfekt att börja mot.', 'Pipryck', 'lugn', 1500],
  ['frog', 'Groda', 'grodan', '400 gram', 'Hoppar bakåt i korta, snabba ryck.', 'Trippelhopp', 'hopp', 210],
  ['gecko', 'Gecko', 'geckon', '300 gram', 'Fötterna klistrar sig fast i marken.', 'Klistergrepp', 'jämn', 1100],
  ['parrot', 'Papegoja', 'papegojan', '1 kilo', 'Flaxar för allt den är värd.', 'Vingstorm', 'jämn', 900],
  ['toucan', 'Tukan', 'tukanen', '700 gram', 'Näbben är större än tålamodet.', 'Näbbknyck', 'snabb', 700],
  ['turtle', 'Sköldpadda', 'sköldpaddan', '15 kilo', 'Långsam, men backar aldrig.', 'Sköldlås', 'tung', 160],
  ['monkey', 'Apa', 'apan', '12 kilo', 'Har händer. Fuskar gärna.', 'Apryck', 'snabb', 620],
  ['sloth', 'Sengångare', 'sengångaren', '8 kilo', 'Rycker sällan, men då rejält.', 'Slowmotion', 'brutal', 330],
  ['armadillo', 'Bältdjur', 'bältdjuret', '30 kilo', 'Rullar ihop sig när det blir jobbigt.', 'Pansarrull', 'jämn', 260],
  ['anteater', 'Myrslok', 'myrsloken', '40 kilo', 'Tungan är 60 centimeter lång.', 'Tungsnärt', 'snabb', 240],
  ['capybara', 'Kapybara', 'kapybaran', '60 kilo', 'Alla gillar den. Dra ändå.', 'Lugnets kraft', 'tung', 280],
  ['boar', 'Vildsvin', 'vildsvinet', '90 kilo', 'Låg tyngdpunkt och dåligt humör.', 'Grymtrusning', 'tung', 130],
  ['panther', 'Panter', 'pantern', '80 kilo', 'Du hör den inte förrän det är för sent.', 'Nattsprång', 'snabb', 170],
  ['jaguar', 'Jaguar', 'jaguaren', '100 kilo', 'Blixtsnabba dubbelryck.', 'Dubbelklo', 'snabb', 150],
  ['tapir', 'Tapir', 'tapiren', '250 kilo', 'Ser ut som två djur. Drar som tre.', 'Snabelstöt', 'jämn', 420],
  ['orangutan', 'Orangutang', 'orangutangen', '90 kilo', 'Armarna är längre än du.', 'Långarmslyft', 'vild', 140],
  ['croc', 'Krokodil', 'krokodilen', '500 kilo', 'Håll emot när dödsrullningen kommer!', 'Dödsrullning', 'brutal', 75],
  ['tiger', 'Tiger', 'tigern', '220 kilo', 'Största katten i djungeln.', 'Tigersprång', 'vild', 112],
  ['lion', 'Lejon', 'lejonet', '190 kilo', 'Kungen ger sig inte frivilligt.', 'Kungavrål', 'tung', 105],
  ['gorilla', 'Gorilla', 'gorillan', '200 kilo', 'Lyfter tio gånger sin egen vikt.', 'Bröstbult', 'tung', 95],
  ['buffalo', 'Vattenbuffel', 'vattenbuffeln', '900 kilo', 'Tjurig på riktigt.', 'Hornkast', 'tung', 90],
  ['hippo', 'Flodhäst', 'flodhästen', '1,5 ton', 'Ser snäll ut. Är det inte.', 'Jättegap', 'tung', 70],
  ['rhino', 'Noshörning', 'noshörningen', '2 ton', 'När den fått fart går den inte att stoppa.', 'Pansarryck', 'tung', 88],
  ['elephant', 'Elefant', 'elefanten', '6 ton', 'Störst på land. Drar med snabeln.', 'Snabelslungan', 'brutal', 260],
];
const DINO: Row[] = [
  ['compy', 'Compsognathus', 'compsognathusen', '3 kilo', 'Liten som en höna, arg som en gås.', 'Småbett', 'hopp', 1200],
  ['microraptor', 'Microraptor', 'microraptorn', '1 kilo', 'Fyra vingar och noll respekt.', 'Fyrvingeflax', 'snabb', 950],
  ['protoceratops', 'Protoceratops', 'protoceratopsen', '80 kilo', 'Liten krage, stort hjärta.', 'Kragstöt', 'jämn', 300],
  ['oviraptor', 'Oviraptor', 'oviraptorn', '35 kilo', 'Vaktar sina ägg med näbb och klor.', 'Äggvrål', 'snabb', 640],
  ['velociraptor', 'Velociraptor', 'velociraptorn', '15 kilo', 'Smart. Räknar dina ryck.', 'Skärklo', 'vild', 520],
  ['pteranodon', 'Pteranodon', 'pteranodonten', '30 kilo', 'Flygödla. Försöker lyfta med repet.', 'Störtdykning', 'jämn', 780],
  ['pachy', 'Pachycephalosaurus', 'pachycephalosaurusen', '450 kilo', 'Skallen är 25 centimeter tjock.', 'Skallbank', 'brutal', 190],
  ['dilophosaurus', 'Dilophosaurus', 'dilophosaurusen', '400 kilo', 'Två kammar, dubbelt så stroppig.', 'Dubbelkam', 'vild', 230],
  ['gallimimus', 'Gallimimus', 'gallimimusen', '440 kilo', 'Springer i 60 knutar. Baklänges också.', 'Spurten', 'snabb', 410],
  ['dimetrodon', 'Dimetrodon', 'dimetrodonten', '250 kilo', 'Egentligen ingen dinosaurie. Säg inget.', 'Solsegel', 'jämn', 150],
  ['iguanodon', 'Iguanodon', 'iguanodonten', '4 ton', 'Tummen upp, med en tagg.', 'Tumtagg', 'tung', 170],
  ['parasaurolophus', 'Parasaurolophus', 'parasaurolophusen', '3 ton', 'Tutar som en trombon.', 'Trombonstöt', 'tung', 220],
  ['styracosaurus', 'Styracosaurus', 'styracosaurusen', '3 ton', 'Mer taggar än en kaktus.', 'Taggkrans', 'tung', 120],
  ['carnotaurus', 'Carnotaurus', 'carnotaurusen', '2 ton', 'Pyttesmå armar. Skratta inte.', 'Köttjuren', 'vild', 110],
  ['ankylosaurus', 'Ankylosaurus', 'ankylosaurusen', '6 ton', 'En stridsvagn med klubba.', 'Svansklubba', 'brutal', 85],
  ['allosaurus', 'Allosaurus', 'allosaurusen', '2,5 ton', 'Var skräcken innan T-Rex fanns.', 'Yxbett', 'vild', 98],
  ['stegosaurus', 'Stegosaurus', 'stegosaurusen', '5 ton', 'Hjärna som en valnöt. Rygg som ett berg.', 'Plattstorm', 'tung', 92],
  ['baryonyx', 'Baryonyx', 'baryonyxen', '1,7 ton', 'Fiskar med klorna. I dag är du fisken.', 'Krokklo', 'snabb', 125],
  ['therizinosaurus', 'Therizinosaurus', 'therizinosaurusen', '5 ton', 'Meterlånga klor. Äter bara blad.', 'Liesvep', 'brutal', 145],
  ['triceratops', 'Triceratops', 'triceratopsen', '9 ton', 'Tre horn och noll broms.', 'Trehornsryck', 'tung', 80],
  ['spinosaurus', 'Spinosaurus', 'spinosaurusen', '7 ton', 'Längre än T-Rex och vet om det.', 'Seglets vrede', 'vild', 72],
  ['diplodocus', 'Diplodocus', 'diplodocusen', '15 ton', 'Svansen smäller högre än en piska.', 'Pisksvans', 'tung', 62],
  ['brachiosaurus', 'Brachiosaurus', 'brachiosaurusen', '40 ton', 'Störst av alla. Märker knappt att du drar.', 'Jordskalv', 'brutal', 55],
  ['trex', 'T-Rex', 'T-Rexen', '8 ton', 'Dinosauriernas kung. Slutboss i dinosaurietiden.', 'Urtidsvrål', 'vild', 58],
];
const MONSTER: Row[] = [
  ['ember1', 'Glödis', 'Glödis', 'Eld, steg 1', 'Hovarna bränner märken i marken.', 'Gnistspark', 'hopp', 760],
  ['tide1', 'Plaskis', 'Plaskis', 'Vatten, steg 1', 'Skvätter mest av alla.', 'Plaskattack', 'jämn', 820],
  ['grove1', 'Kvistling', 'Kvistling', 'Växt, steg 1', 'Rötterna håller den kvar.', 'Rotgrepp', 'tung', 480],
  ['volt1', 'Gnistbagge', 'Gnistbagge', 'Åska, steg 1', 'Repet kittlar när den drar.', 'Stötryck', 'snabb', 1300],
  ['frost1', 'Snöling', 'Snöling', 'Is, steg 1', 'Kramgo och iskall.', 'Halkbana', 'jämn', 540],
  ['boulder1', 'Grusling', 'Grusling', 'Sten, steg 1', 'Väger mer än den ser ut.', 'Stenstopp', 'tung', 200],
  ['shade1', 'Skymling', 'Skymling', 'Skugga, steg 1', 'Finns bara när du tittar bort.', 'Skuggsteg', 'snabb', 440],
  ['drake1', 'Fjällunge', 'Fjällungen', 'Drake, steg 1', 'Kan inte flyga än. Är sur för det.', 'Drakhicka', 'vild', 600],
  ['ember2', 'Flambock', 'Flambocken', 'Eld, steg 2', 'Manen brinner när den blir arg.', 'Eldmane', 'snabb', 330],
  ['tide2', 'Vågling', 'Våglingen', 'Vatten, steg 2', 'Rider på sina egna vågor.', 'Bakvåg', 'jämn', 380],
  ['grove2', 'Snårbjässe', 'Snårbjässen', 'Växt, steg 2', 'Svamparna på ryggen är inte ätliga.', 'Snårfälla', 'tung', 210],
  ['volt2', 'Voltbagge', 'Voltbaggen', 'Åska, steg 2', 'Tusen volt per ryck.', 'Kortslutning', 'vild', 620],
  ['frost2', 'Frostbjässe', 'Frostbjässen', 'Is, steg 2', 'Betarna är av evig is.', 'Snöstorm', 'tung', 240],
  ['boulder2', 'Klippknut', 'Klippknuten', 'Sten, steg 2', 'Lavan syns i sprickorna.', 'Stenskred', 'brutal', 110],
  ['shade2', 'Nattklo', 'Nattklon', 'Skugga, steg 2', 'Släcker ljuset innan den rycker.', 'Mörkerhugg', 'vild', 190],
  ['drake2', 'Vindvinge', 'Vindvingen', 'Drake, steg 2', 'Nu kan den flyga. Och det visar den.', 'Vingorkan', 'vild', 230],
  ['ember3', 'Infernobock', 'Infernobocken', 'Eld, steg 3', 'Hornen är smidda i en vulkan.', 'Eldhav', 'vild', 130],
  ['tide3', 'Tsunadon', 'Tsunadonen', 'Vatten, steg 3', 'Har dränkt en hel kust av misstag.', 'Flodvåg', 'tung', 120],
  ['grove3', 'Urskogsanden', 'Urskogsanden', 'Växt, steg 3', 'Tusen år gammal och aldrig flyttad.', 'Tusen rötter', 'brutal', 90],
  ['volt3', 'Åskhorn', 'Åskhornet', 'Åska, steg 3', 'Hornet drar till sig blixten.', 'Åskslag', 'snabb', 260],
  ['frost3', 'Glaciären', 'Glaciären', 'Is, steg 3', 'Ett vandrande isberg.', 'Istid', 'tung', 78],
  ['boulder3', 'Bergakungen', 'Bergakungen', 'Sten, steg 3', 'Berget är inte bakom den. Det är den.', 'Jordbävning', 'brutal', 60],
  ['shade3', 'Månskuggan', 'Månskuggan', 'Skugga, steg 3', 'Äter ljus till frukost.', 'Total förmörkelse', 'vild', 100],
  ['drake3', 'Stjärndraken', 'Stjärndraken', 'Drake, steg 3', 'Sista motståndaren. Har aldrig förlorat.', 'Stjärnfall', 'brutal', 66],
];
export const ROSTER: AnimalInfo[] = [JUNGLE, DINO, MONSTER].flatMap((rows, season) => rows.map(([id, name, the, size, fact, move, style, hz], i) => {
  const S = SEASONS[season], [surgeMul, surgeLen, every, telegraph, tired, repeat] = STYLE[style], boss = i === PER_SEASON - 1;
  return { id, name, the, size, fact, season, mood: S.moods[Math.floor(i / 8)], voice: [hz, hz > 500 ? .35 : hz > 180 ? .7 : boss ? 1.8 : 1.1, hz > 900 ? .1 : hz > 500 ? .45 : .85] as [number, number, number],
    ai: { strength: S.from * S.step ** i * (boss ? 1.06 : 1), move, surgeMul, surgeLen, every, telegraph, tired, repeat: boss ? 2 : repeat } };
}));
export const COOP_FACTOR = 1.6;
