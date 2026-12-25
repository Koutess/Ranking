import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import { load, save } from './storage';

function open() {
  const win = new BrowserWindow({ width: 1280, height: 820, minWidth: 900, minHeight: 600, title: 'Ranking Studio', backgroundColor: '#1b1d23',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.loadFile(path.join(__dirname, '../../dist/index.html'));
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { w.restore(); w.focus(); } });
  app.whenReady().then(() => {
    ipcMain.handle('load', () => load(app.getPath('userData')));
    ipcMain.handle('save', (_e, d: unknown) => save(app.getPath('userData'), d));
    open();
  });
  app.on('window-all-closed', () => app.quit());
}
