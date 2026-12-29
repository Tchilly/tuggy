// Hjälpare för speltest i konsolen: import('/dev/drive.js')
window.kd = c => dispatchEvent(new KeyboardEvent('keydown', { code: c })); window.ku = c => dispatchEvent(new KeyboardEvent('keyup', { code: c }));
window.play = (sec, rate = 9, sets = [['KeyA', 'KeyD']]) => { const g = window.game, st = sets.map(() => [0, 0]); for (let t = 0; t < sec; t += 1 / 60) { if (rate) sets.forEach((ks, j) => { const s = st[j]; s[0] -= 1 / 60; if (s[0] <= 0) { s[0] += 1 / rate; const k = ks[s[1]++ % 2]; kd(k); ku(k); } }); g.tick(1 / 60); } return JSON.stringify({ phase: g.phase, pos: g.sim?.pos, t: g.sim?.time, w: g.sim?.winner, beast: g.sim?.right.state }); };
window.lvl = (l, s) => { for (const p of window.game.save.players) { p.level = l; p.stats = { str: s, grip: s, end: s }; } };
