// The desktop window for the game: full screen, no menu bar, the game's own files from ./app
const { app, BrowserWindow, Menu, shell, ipcMain } = require('electron');
const path = require('path');

// keep the frame rate up: no throttling when the window is behind another one, no vsync cap from Chromium's side
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('ignore-gpu-blocklist');

function createWindow() {
  const win = new BrowserWindow({
    width: 1600, height: 900, fullscreen: true, backgroundColor: '#000000', title: 'AFGHAN 1979-1989',
    autoHideMenuBar: true, icon: path.join(__dirname, 'icon', 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, preload: path.join(__dirname, 'preload.js') }
  });
  Menu.setApplicationMenu(null);
  // F11 toggles full screen, F12 opens the developer tools for bug reports
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    // a browser frees the mouse on Esc by itself and the game then pauses; Electron does not, so free it here
    if (input.key === 'Escape') win.webContents.executeJavaScript('document.pointerLockElement && document.exitPointerLock()').catch(() => {});
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    if (input.key === 'F12') { win.webContents.toggleDevTools(); e.preventDefault(); }
  });
  // links out of the game open in the normal browser
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
}

ipcMain.on('quit', () => app.quit());   // the "Quit game" button in the game's menus
app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
