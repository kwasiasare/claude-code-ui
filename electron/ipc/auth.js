/**
 * Auth IPC handlers — ported from backend/auth.js + the auth routes in backend/routes.js.
 *
 * Differences from the spawned-backend version:
 * - No JWT. Renderer is in the same trust boundary as main, so the renderer just keeps
 *   the userId in its store after a successful login. Subsequent IPC calls pass userId
 *   in the payload.
 * - bcryptjs (pure JS) is used directly, same as the original.
 */
const bcrypt = require('bcryptjs');
const { randomUUID: uuidv4 } = require('crypto');
const { ipcMain } = require('electron');

function register(db) {
  ipcMain.handle('ipc:auth:register', (_event, { username, password }) => {
    if (!username || username.trim().length < 3) {
      return { error: 'Username must be at least 3 characters' };
    }
    if (!password || password.length < 6) {
      return { error: 'Password must be at least 6 characters' };
    }
    const id = uuidv4();
    const passwordHash = bcrypt.hashSync(password, 10);
    try {
      db.prepare('INSERT INTO users (id, username, password_hash) VALUES (?, ?, ?)')
        .run(id, username.trim(), passwordHash);
      return { success: true, user: { id, username: username.trim() } };
    } catch (err) {
      if (String(err.message).includes('UNIQUE constraint failed')) {
        return { error: 'Username already exists' };
      }
      return { error: err.message };
    }
  });

  ipcMain.handle('ipc:auth:login', (_event, { username, password }) => {
    const user = db.prepare(
      'SELECT id, username, password_hash FROM users WHERE username = ?'
    ).get(username);
    if (!user) return { error: 'Invalid username or password' };

    const ok = bcrypt.compareSync(password, user.password_hash);
    if (!ok) return { error: 'Invalid username or password' };

    return { success: true, userId: user.id, username: user.username };
  });
}

module.exports = { register };
