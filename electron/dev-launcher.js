/**
 * Cross-platform dev launcher.
 *
 * Spawns the Vite dev server, waits for it to come up, then launches Electron.
 * No backend spawn — the Express backend was retired in the IPC refactor;
 * everything that used to live there is now in electron/ipc/*.
 *
 * We invoke node and electron directly (bypassing npm.cmd) so we don't go
 * through cmd.exe on Windows — that avoids the Node 24 shell-spawn deprecation
 * and makes Ctrl+C cleanly tear down the whole process tree via taskkill /T.
 */
const { spawn } = require('child_process');
const path = require('path');
const http = require('http');

const root = path.resolve(__dirname, '..');
const frontendDir = path.join(root, 'frontend');
const electronDir = __dirname;

const isWin = process.platform === 'win32';

const viteEntry = path.join(frontendDir, 'node_modules', 'vite', 'bin', 'vite.js');
const electronBin = require('electron');

const COLORS = {
  frontend: '\x1b[32m',
  electron: '\x1b[35m',
  reset: '\x1b[0m',
};

const children = [];
let shuttingDown = false;

function prefix(name) {
  return `${COLORS[name] || ''}[${name}]${COLORS.reset} `;
}

function pipe(name, stream) {
  let buf = '';
  stream.on('data', (chunk) => {
    buf += chunk.toString();
    let idx;
    while ((idx = buf.indexOf('\n')) !== -1) {
      process.stdout.write(`${prefix(name)}${buf.slice(0, idx)}\n`);
      buf = buf.slice(idx + 1);
    }
  });
  stream.on('end', () => {
    if (buf) process.stdout.write(`${prefix(name)}${buf}\n`);
  });
}

function spawnChild(name, command, args, options = {}) {
  console.log(`${prefix(name)}starting: ${command} ${args.join(' ')} (cwd=${options.cwd || process.cwd()})`);
  const child = spawn(command, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: false,
    windowsHide: true,
    ...options,
  });
  pipe(name, child.stdout);
  pipe(name, child.stderr);
  child.on('exit', (code, signal) => {
    console.log(`${prefix(name)}exited (code=${code}, signal=${signal})`);
    if (!shuttingDown) shutdown(code ?? 0);
  });
  child.on('error', (err) => {
    console.error(`${prefix(name)}spawn error: ${err.message}`);
    if (!shuttingDown) shutdown(1);
  });
  children.push(child);
  return child;
}

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const c of children) {
    try {
      if (isWin && c.pid) {
        spawn('taskkill', ['/pid', String(c.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
      } else {
        c.kill('SIGTERM');
      }
    } catch { /* ignore */ }
  }
  setTimeout(() => process.exit(code), 800);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
process.on('exit', () => {
  if (shuttingDown) return;
  for (const c of children) {
    try {
      if (isWin && c.pid) spawn('taskkill', ['/pid', String(c.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
      else c.kill('SIGTERM');
    } catch { /* ignore */ }
  }
});

function waitForUrl(url, timeoutMs = 60000, intervalMs = 500) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const tick = () => {
      const req = http.get(url, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode < 500) return resolve();
        retry();
      });
      req.on('error', retry);
      req.setTimeout(intervalMs, () => req.destroy());
    };
    const retry = () => {
      if (Date.now() > deadline) return reject(new Error(`Timed out waiting for ${url}`));
      setTimeout(tick, intervalMs);
    };
    tick();
  });
}

(async () => {
  spawnChild('frontend', process.execPath, [viteEntry], { cwd: frontendDir });

  console.log(`${prefix('electron')}waiting for http://localhost:3000 ...`);
  try {
    await waitForUrl('http://localhost:3000');
  } catch (err) {
    console.error(`${prefix('electron')}${err.message}`);
    return shutdown(1);
  }

  spawnChild('electron', electronBin, ['.'], { cwd: electronDir });
})();
