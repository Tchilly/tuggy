// npm run thumbs: ritar om alla miniatyrer till public/thumbs.
import { spawn } from 'node:child_process';
import electron from 'electron';
import { createServer } from 'vite';
const s = await createServer({ server: { port: 5199 } }); await s.listen();
spawn(electron, ['dev/thumbs-shell.cjs', 'http://localhost:5199/dev/thumbs.html'], { stdio: 'inherit' }).on('exit', async c => { await s.close(); process.exit(c ?? 1); });
