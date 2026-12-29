const { app, BrowserWindow } = require('electron'), fs = require('node:fs'), path = require('node:path');
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, webPreferences: { backgroundThrottling: false } }); w.webContents.on('console-message', e => { if (e.level === 'error') console.log(e.message); }); await w.loadURL(process.argv[2]);
  for (let i = 0; !(await w.webContents.executeJavaScript('!!window.klar')); i++) { if (i > 240) { console.log('tidsgräns'); app.exit(1); return; } await new Promise(r => setTimeout(r, 250)); }
  const out = await w.webContents.executeJavaScript('window.out'), dir = path.join(__dirname, '..', 'public', 'thumbs'); fs.mkdirSync(dir, { recursive: true });
  for (const k in out) fs.writeFileSync(path.join(dir, k + '.webp'), Buffer.from(out[k].split(',')[1], 'base64')); console.log(Object.keys(out).length, 'miniatyrer'); app.exit(0);
});
