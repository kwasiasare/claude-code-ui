/**
 * Conversation + message IPC handlers — ported from the /conversations and /messages
 * routes in backend/routes.js.
 */
const { randomUUID: uuidv4 } = require('crypto');
const { ipcMain } = require('electron');

function register(db) {
  ipcMain.handle('ipc:conversations:create', (_event, payload) => {
    const { userId, projectId, title } = payload;
    if (!userId) return { error: 'userId required' };
    const id = uuidv4();
    db.prepare(`
      INSERT INTO conversations (id, project_id, user_id, title)
      VALUES (?, ?, ?, ?)
    `).run(id, projectId, userId, title || 'New Conversation');
    return db.prepare('SELECT * FROM conversations WHERE id = ?').get(id);
  });

  ipcMain.handle('ipc:conversations:list', (_event, { userId, projectId }) => {
    if (!userId) return { error: 'userId required' };
    return db.prepare(`
      SELECT * FROM conversations
      WHERE project_id = ? AND user_id = ?
      ORDER BY updated_at DESC
    `).all(projectId, userId);
  });

  ipcMain.handle('ipc:messages:list', (_event, { conversationId }) => {
    return db.prepare(`
      SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC
    `).all(conversationId);
  });
}

module.exports = { register };
