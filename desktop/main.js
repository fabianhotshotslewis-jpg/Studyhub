const { app, BrowserWindow, shell, Menu, ipcMain, dialog, net, session } = require('electron');
const path = require('path');
const updater = require('./updater');

if (!app.requestSingleInstanceLock()) { app.quit(); }

let win;
let current = { hash: '' };
let updatePrompted = '';
function createWindow() {
  win = new BrowserWindow({
    width: 1300, height: 860, minWidth: 380, minHeight: 600,
    backgroundColor: '#f7f7fb', title: 'Study Hub',
    icon: path.join(__dirname, 'app', 'icons', 'icon-256.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'preload.js') }
  });
  Menu.setApplicationMenu(null);
  win.maximize();
  current = updater.pickPage(app.getPath('userData'), path.join(__dirname, 'app'));
  win.loadFile(current.file);
  // web links open in the normal browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) { shell.openExternal(url); return { action: 'deny' }; }
    return { action: 'allow' };
  });
  win.webContents.on('will-navigate', (e, url) => { if (/^https?:/i.test(url)) { e.preventDefault(); shell.openExternal(url); } });
}
// microphone for voice notes
app.on('ready', () => {
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(['media', 'notifications', 'clipboard-sanitized-write'].includes(perm)));
});
// download a PDF for the paper importer (desktop app is not limited by cross-site rules)
ipcMain.handle('net:bytes', async (e, url) => {
  if (!/^https:\/\//i.test(url)) throw new Error('bad url');
  const r = await net.fetch(url, { redirect: 'follow' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > 200 * 1024 * 1024) throw new Error('too big');
  return new Uint8Array(buf);
});
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
async function runUpdateCheck() {
  if (!win || win.isDestroyed()) return;
  const res = await updater.checkForUpdate((u) => net.fetch(u), app.getPath('userData'), path.join(__dirname, 'app'), current.hash);
  if (!res.updated || res.hash === updatePrompted || !win || win.isDestroyed()) return;
  updatePrompted = res.hash;
  const r = await dialog.showMessageBox(win, {
    type: 'info', buttons: ['Reload now', 'Later'], defaultId: 0, cancelId: 1, title: 'Study Hub update',
    message: 'A new version of Study Hub has been downloaded.',
    detail: 'Reload now to start using it. Your work is saved and will still be here. Choose Later to keep working; it loads next time you open the app.'
  });
  if (r.response === 0 && !win.isDestroyed()) {
    current = updater.pickPage(app.getPath('userData'), path.join(__dirname, 'app'));
    win.loadFile(current.file);
  }
}
ipcMain.handle('app:updateNow', async () => {
  const res = await updater.checkForUpdate((u) => net.fetch(u), app.getPath('userData'), path.join(__dirname, 'app'), current.hash);
  if (win && !win.isDestroyed()) { current = updater.pickPage(app.getPath('userData'), path.join(__dirname, 'app')); win.loadFile(current.file); }
  return res;
});
app.whenReady().then(() => {
  createWindow();
  setTimeout(runUpdateCheck, 4000);
  setInterval(runUpdateCheck, 30 * 60 * 1000);
});
app.on('window-all-closed', () => app.quit());
