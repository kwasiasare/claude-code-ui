const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const ipcDb = require('./ipc/db');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    icon: path.join(__dirname, 'icon.png'),
    title: 'Claude Code UI',
    backgroundColor: '#1a1a1a',
  });

  if (!app.isPackaged) {
    mainWindow.webContents.openDevTools();
  }

  if (!app.isPackaged) {
    // Dev: Vite dev server.
    mainWindow.loadURL('http://localhost:3000').catch(err => {
      console.error('Failed to load dev server:', err);
    });
  } else {
    // Packaged: frontend lives in extraResources.
    const frontendPath = path.join(process.resourcesPath, 'frontend', 'dist', 'index.html');
    if (fs.existsSync(frontendPath)) {
      mainWindow.loadFile(frontendPath).catch(err => {
        console.error('Failed to load frontend:', err);
      });
    } else {
      console.error('Frontend not found at:', frontendPath);
      mainWindow.loadURL(
        `data:text/html,<h1 style="color:white;font-family:sans-serif;padding:40px;">Frontend not found</h1>` +
        `<pre style="color:#ccc;padding:20px;background:#222;">Expected: ${frontendPath}</pre>`
      );
    }
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('ready', () => {
  try {
    const db = ipcDb.open();
    require('./ipc/auth').register(db);
    require('./ipc/aws').register(db);
    require('./ipc/projects').register(db);
    require('./ipc/conversations').register(db);
    require('./ipc/chat').register(db);
    console.log('[ipc] handlers registered');
  } catch (err) {
    console.error('[ipc] failed to initialize:', err);
  }

  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

app.on('will-quit', () => {
  ipcDb.close();
});

// Small utility surface for the legacy preload contextBridge.
ipcMain.handle('get-app-path', () => app.getPath('userData'));
ipcMain.handle('get-version', () => app.getVersion());

// Native folder picker. Returns { path } on selection or { cancelled: true } if dismissed.
ipcMain.handle('ipc:dialog:pickFolder', async (_event, payload = {}) => {
  const win = BrowserWindow.getFocusedWindow() || mainWindow;
  const result = await dialog.showOpenDialog(win, {
    title: payload.title || 'Select project folder',
    defaultPath: payload.defaultPath,
    properties: ['openDirectory', 'createDirectory'],
  });
  if (result.canceled || result.filePaths.length === 0) return { cancelled: true };
  return { path: result.filePaths[0] };
});
