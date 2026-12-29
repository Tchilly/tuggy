// Spelar igenom övningarna automatiskt: import('/dev/bot.js') i konsolen under npm run dev. Sparar inget.
import { DRILLS } from '/src/gymnasium.ts';
import { SONGS } from '/src/songs.ts';
await import('/dev/drive.js');
const g = window.game, K = [['KeyA', 'KeyS', 'KeyW', 'KeyD'], ['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight']], hit = (i, l) => { kd(K[i][l]); ku(K[i][l]); }; g.persist = () => {}; let f = 0;
const PLAY = {
  lift: (d, i, LR) => { if (f % 7 === 0) LR(-(d.last || 1)); }, hang: (d, i, LR) => { const a = d.x + d.v * .5; if (f % 9 === 0 && Math.abs(a) > .1) LR(-a); }, strike: (d, i, LR) => { if (d.state === 'sikta' && Math.abs(d.x) < .08) LR(1); }, hold: (d, i, LR) => { if (f % 6 === 0 && d.level < d.goal) LR(-(d.last || 1)); },
  climb: (d, i, LR) => { if (f % 16 === 0) LR(d.queue[0]); }, catch: (d, i, LR) => { const q = d.items.find(q => !q.state); if (f % 9 || !q) return; if (q.bad) { if (q.lane === d.lane) LR(d.lane === 1 ? -1 : 1); } else if (q.lane !== d.lane) LR(q.lane - d.lane); },
  jump: (d, i, LR) => { const h = d.hurdles.find(h => !h.state); if (h && h.t - d.time < .3 && !d.air && !d.duck) LR(h.high ? -1 : 1); }, drum: (d, i, LR) => { if (d.state === 'spela' && f % 15 === 0) LR(d.seq[d.at]); }, run: (d, i) => { for (const b of d.beats) if (!b.hit && d.time >= b.t) hit(i, b.lane); },
};
/** Startar en övning och spelar tills stop(drills) är sant eller passet är slut. */
window.bot = (id, two = true, stop = () => false, song = 0) => {
  g.trainees = two ? [0, 1] : [0]; g.gym(); g.song = SONGS[song]; const play = g.sound.playSong; g.sound.playSong = () => {}; g.startDrill(DRILLS.find(d => d.id === id)); let s = [];
  for (let n = 0; n < 60 * 60 && g.phase === 'drill' && !(g.count <= 0 && stop(g.drills)); n++) { f++; if (g.count <= 0) g.drills.forEach((d, i) => { if (!d.done) PLAY[id](d, i, x => hit(i, x < 0 ? 0 : 3)); }); s = g.drills.map(d => +d.score.toFixed(2)); g.tick(1 / 60); }
  g.sound.playSong = play; return s;
};
window.botAll = () => Object.fromEntries(DRILLS.flatMap(d => (d.id === 'run' ? SONGS.map((s, k) => [s.name, bot('run', true, undefined, k)]) : [[d.name, bot(d.id)]])));
