/**
 * Cross-platform dev launcher for Claude Code UI desktop.
 *
 * Spawns backend (Express on :3001), Vite dev server (frontend on :3000),
 * waits for Vite to be ready, then launches Electron pointed at the dev server.
 * Forwards stdio with a colored prefix; kills the whole tree on Ctrl+C / Electron exit.
 *
 * We invoke node and electron directly (bypassing npm.cmd) so we don't go through a
 * cmd.exe shell on Windows — that avoids both the Node 24 shell-spawn deprecation and
 * orphan-child issues on shutdown.
 */
const { spawn } = require('child_process');
const path = require('path');
const http = require('http');

const root = path.resolve(__dirname, '..');
const backendDir = path.join(root, 'backend');
const frontendDir = path.join(root, 'frontend');
const electronDir = __dirname;

const isWin = process.platform === 'win32';

const backendEntry = path.join(backendDir, 'server.js');
const viteEntry = path.join(frontendDir, 'node_modules', 'vite', 'bin', 'vite.js');
// require.resolve('electron') returns the path to the Electron binary string.
const electronBin = require('electron');

const COLORS = {
  backend: '\x1b[34m',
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
      const line = buf.slice(0, idx);
      buf = buf.slice(idx + 1);
      process.stdout.write(`${prefix(name)}${line}\n`);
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
  child._name = name;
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
        // Kill the whole process tree (vite forks workers, etc).
        spawn('taskkill', ['/pid', String(c.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
      } else {
        c.kill('SIGTERM');
      }
    } catch {
      /* ignore */
    }
  }
  setTimeout(() => process.exit(code), 800);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
process.on('exit', () => {
  // Best-effort cleanup if the launcher dies abruptly.
  if (!shuttingDown) {
    for (const c of children) {
      try {
        if (isWin && c.pid) spawn('taskkill', ['/pid', String(c.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
        else c.kill('SIGTERM');
      } catch { /* ignore */ }
    }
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
  spawnChild('backend', process.execPath, [backendEntry], { cwd: backendDir });
  spawnChild('frontend', process.execPath, [viteEntry], { cwd: frontendDir });

  console.log(`${prefix('electron')}waiting for http://localhost:3000 ...`);
  // Use 'localhost' (not 127.0.0.1): Vite binds to ::1 by default on Windows, and localhost
  // resolves to whichever address family the OS prefers, so both Electron and the poller agree.
  try {
    await waitForUrl('http://localhost:3000');
  } catch (err) {
    console.error(`${prefix('electron')}${err.message}`);
    return shutdown(1);
  }

  spawnChild('electron', electronBin, ['.'], { cwd: electronDir });
})();
