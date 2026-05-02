/**
 * AWS credentials IPC handlers — ported from the /aws-credentials routes in backend/routes.js.
 * Stores either an SSO profile reference or a manual access key pair.
 */
const { randomUUID: uuidv4 } = require('crypto');
const { ipcMain } = require('electron');

function register(db) {
  ipcMain.handle('ipc:aws:save', (_event, payload) => {
    const { userId, useSSO, ssoProfile, accessKeyId, secretAccessKey, region } = payload;
    if (!userId) return { error: 'userId required' };

    db.prepare('DELETE FROM aws_credentials WHERE user_id = ?').run(userId);
    const id = uuidv4();
    if (useSSO) {
      db.prepare(`
        INSERT INTO aws_credentials (id, user_id, use_sso, sso_profile, aws_region)
        VALUES (?, ?, 1, ?, ?)
      `).run(id, userId, ssoProfile || 'default', region || 'us-east-1');
    } else {
      db.prepare(`
        INSERT INTO aws_credentials
          (id, user_id, use_sso, aws_access_key_id, aws_secret_access_key, aws_region)
        VALUES (?, ?, 0, ?, ?, ?)
      `).run(id, userId, accessKeyId, secretAccessKey, region || 'us-east-1');
    }
    return { success: true };
  });

  ipcMain.handle('ipc:aws:get', (_event, { userId }) => {
    if (!userId) return { error: 'userId required' };
    const row = db.prepare(`
      SELECT use_sso, sso_profile, aws_region, created_at
      FROM aws_credentials WHERE user_id = ?
    `).get(userId);
    return {
      hasCredentials: !!row,
      useSSO: row?.use_sso === 1,
      ssoProfile: row?.sso_profile,
      region: row?.aws_region
    };
  });
}

module.exports = { register };
