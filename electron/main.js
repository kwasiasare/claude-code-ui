const { app, BrowserWindow, ipcMain, protocol } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const Store = require('electron-store');
const fs = require('fs');
const ipcDb = require('./ipc/db');

const store = new Store();
let mainWindow;
let backendProcess;

// Backend server management
function startBackend() {
  const isDev = !app.isPackaged;
  const backendPath = isDev
    ? path.join(__dirname, '../backend')
    : path.join(process.resourcesPath, 'backend');

  console.log('Starting backend from:', backendPath);

  // Get or generate JWT secret
  let jwtSecret = store.get('jwtSecret');
  if (!jwtSecret) {
    jwtSecret = require('crypto').randomBytes(64).toString('hex');
    store.set('jwtSecret', jwtSecret);
  }

  // Use Electron's bundled Node (process.execPath + ELECTRON_RUN_AS_NODE) so the
  // packaged installer doesn't require the user to have Node.js installed.
  backendProcess = spawn(process.execPath, ['server.js'], {
    cwd: backendPath,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      PORT: '3001',
      NODE_ENV: isDev ? 'development' : 'production',
      JWT_SECRET: jwtSecret,
      DATABASE_PATH: path.join(app.getPath('userData'), 'database.sqlite')
    },
    stdio: 'inherit',
    windowsHide: true
  });

  backendProcess.on('error', (err) => {
    console.error('Failed to start backend:', err);
  });

  backendProcess.on('exit', (code) => {
    console.log(`Backend exited with code ${code}`);
  });
}

function stopBackend() {
  if (backendProcess) {
    backendProcess.kill();
    backendProcess = null;
  }
}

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

  // Load the frontend
  const isDev = !app.isPackaged;

  // Open DevTools in dev only — packaged users shouldn't see the inspector by default.
  if (!app.isPackaged) {
    mainWindow.webContents.openDevTools();
  }

  // Log paths for debugging
  console.log('App path:', app.getAppPath());
  console.log('Resources path:', process.resourcesPath);
  console.log('__dirname:', __dirname);
  console.log('Is packaged:', app.isPackaged);

  if (isDev) {
    // Development: use Vite dev server
    console.log('Loading from dev server: http://localhost:3000');
    mainWindow.loadURL('http://localhost:3000').catch(err => {
      console.error('Failed to load dev server:', err);
    });
  } else {
    // Production: try multiple possible paths
    const possiblePaths = [
      path.join(__dirname, 'frontend/dist/index.html'),
      path.join(__dirname, '../frontend/dist/index.html'),
      path.join(process.resourcesPath, 'app/frontend/dist/index.html'),
      path.join(process.resourcesPath, 'frontend/dist/index.html'),
      path.join(app.getAppPath(), 'frontend/dist/index.html')
    ];

    console.log('Trying frontend paths:');
    possiblePaths.forEach(p => {
      const exists = fs.existsSync(p);
      console.log(`  ${exists ? '✓' : '✗'} ${p}`);
    });

    // Find first existing path
    const frontendPath = possiblePaths.find(p => fs.existsSync(p));

    if (frontendPath) {
      console.log('Loading frontend from:', frontendPath);
      mainWindow.loadFile(frontendPath).catch(err => {
        console.error('Failed to load frontend:', err);
        mainWindow.loadURL(`data:text/html,<h1 style="color:white;font-family:sans-serif;padding:40px;">Error loading app</h1><pre style="color:#ccc;font-family:monospace;padding:20px;background:#222;">${err.message}\n\nPath: ${frontendPath}</pre>`);
      });
    } else {
      console.error('Frontend not found in any expected location!');
      mainWindow.loadURL(`data:text/html,<h1 style="color:white;font-family:sans-serif;padding:40px;">Frontend Not Found</h1><pre style="color:#ccc;font-family:monospace;padding:20px;background:#222;line-height:1.5;">Searched paths:\n${possiblePaths.join('\n')}\n\nResources: ${process.resourcesPath}\n__dirname: ${__dirname}\nApp path: ${app.getAppPath()}</pre>`);
    }
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// App lifecycle
app.on('ready', () => {
  // Open the in-process database and register all IPC handlers. This is the
  // primary code path now — the renderer talks to main via IPC, not HTTP.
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

  // In dev (run via dev-launcher.js), the backend is already managed by the launcher.
  // Only spawn it ourselves in packaged builds.
  const shouldStartBackend = app.isPackaged && !process.env.SKIP_BACKEND_SPAWN;
  if (shouldStartBackend) {
    startBackend();
    // Wait a bit for backend to start before opening the window.
    setTimeout(() => {
      createWindow();
    }, 2000);
  } else {
    createWindow();
  }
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

app.on('before-quit', () => {
  stopBackend();
});

// Handle app quit
app.on('will-quit', () => {
  stopBackend();
  ipcDb.close();
});

// IPC handlers
ipcMain.handle('get-app-path', () => {
  return app.getPath('userData');
});

ipcMain.handle('get-version', () => {
  return app.getVersion();
});
