// Programskal för datorversionen. Sparar bredvid exe-filen så att allt följer med på USB-minnet.
const { app, BrowserWindow, Menu, shell } = require('electron');
const fs = require('node:fs'), path = require('node:path');

const beside = process.env.PORTABLE_EXECUTABLE_DIR;
if (beside) {
  const dir = path.join(beside, 'Tuggy-sparning');
  try {
    fs.mkdirSync(dir, { recursive: true });
    const probe = path.join(dir, '.skrivtest');
    fs.writeFileSync(probe, ''); fs.unlinkSync(probe);
    app.setPath('userData', dir);
  } catch { /* skrivskyddat minne: spara i användarens profil i stället */ }
}
app.commandLine.appendSwitch('force_high_performance_gpu');

// Två fönster mot samma sparning kan skriva över varandra.
if (!app.requestSingleInstanceLock()) app.quit();
else {
  let win;
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    win = new BrowserWindow({ width: 1280, height: 760, minWidth: 900, minHeight: 600, show: false, backgroundColor: '#14210f', title: 'Tuggy', webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, autoplayPolicy: 'no-user-gesture-required' } });
    win.once('ready-to-show', () => { win.maximize(); win.show(); });
    win.webContents.on('before-input-event', (e, k) => {
      if (k.type === 'keyDown' && k.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    });
    win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) void shell.openExternal(url); return { action: 'deny' }; });
    win.on('close', () => win.webContents.session.flushStorageData());
    void win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  });
  app.on('window-all-closed', () => app.quit());
}
