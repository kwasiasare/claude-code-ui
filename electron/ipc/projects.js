/**
 * Project CRUD IPC handlers — ported from the /projects routes in backend/routes.js.
 */
const { randomUUID: uuidv4 } = require('crypto');
const { ipcMain } = require('electron');

function register(db) {
  ipcMain.handle('ipc:projects:list', (_event, { userId }) => {
    if (!userId) return { error: 'userId required' };
    return db.prepare(
      'SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC'
    ).all(userId);
  });

  ipcMain.handle('ipc:projects:create', (_event, payload) => {
    const { userId, name, folderPath, description } = payload;
    if (!userId) return { error: 'userId required' };
    const id = uuidv4();
    db.prepare(`
      INSERT INTO projects (id, user_id, name, folder_path, description)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, userId, name, folderPath, description || '');
    return db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  });

  ipcMain.handle('ipc:projects:update', (_event, payload) => {
    const { userId, id, name, description } = payload;
    if (!userId) return { error: 'userId required' };
    db.prepare(`
      UPDATE projects
      SET name = ?, description = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(name, description, id, userId);
    return db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  });

  ipcMain.handle('ipc:projects:delete', (_event, { userId, id }) => {
    if (!userId) return { error: 'userId required' };
    db.prepare('DELETE FROM projects WHERE id = ? AND user_id = ?').run(id, userId);
    return { success: true };
  });
}

module.exports = { register };
