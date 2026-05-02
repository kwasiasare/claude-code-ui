/**
 * AWS credential IPC handlers.
 *
 * The user runs the AWS CLI on their own machine. We orchestrate `aws sso login`
 * for them — spawn the CLI, surface its stdout/stderr (including the verification
 * URL it prints) to the renderer, and let the CLI handle the browser flow + token
 * caching to ~/.aws/sso/cache/. Once tokens are cached there, every `claude`
 * invocation picks them up via the standard AWS credential chain.
 *
 * We don't store any credentials ourselves — only the user's choice of profile
 * name and region, so we know what to pass to `aws` and `claude`.
 */
const { spawn } = require('child_process');
const { randomUUID } = require('crypto');
const { ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');
const os = require('os');

const isWin = process.platform === 'win32';

function findAwsBin() {
  if (process.env.AWS_CLI_PATH) return process.env.AWS_CLI_PATH;
  return 'aws';
}

/**
 * Read available SSO profiles from ~/.aws/config to populate a picker in the UI.
 * Format reminder:
 *   [profile myname]
 *   sso_session = corp
 *   sso_account_id = ...
 *   sso_role_name = ...
 *   region = ...
 */
function listSsoProfiles() {
  const configPath = path.join(os.homedir(), '.aws', 'config');
  if (!fs.existsSync(configPath)) return [];

  const text = fs.readFileSync(configPath, 'utf8');
  const profiles = [];
  let current = null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith(';')) continue;
    const sectionMatch = line.match(/^\[(.+)\]$/);
    if (sectionMatch) {
      const name = sectionMatch[1];
      if (current) profiles.push(current);
      // [profile foo] in the config file; [foo] in credentials. Both legal here.
      const profileName = name.startsWith('profile ') ? name.slice('profile '.length) : name;
      current = { name: profileName, isSso: false, region: null };
      continue;
    }
    if (!current) continue;
    const eq = line.indexOf('=');
    if (eq < 0) continue;
    const key = line.slice(0, eq).trim();
    const value = line.slice(eq + 1).trim();
    if (key === 'sso_start_url' || key === 'sso_session') current.isSso = true;
    if (key === 'region') current.region = value;
  }
  if (current) profiles.push(current);
  return profiles.filter((p) => p.isSso);
}

function register(db) {
  /** Persist the user's chosen profile + region. No credentials stored. */
  ipcMain.handle('ipc:aws:save', (_event, payload) => {
    const { userId, ssoProfile, region } = payload;
    if (!userId) return { error: 'userId required' };
    if (!ssoProfile) return { error: 'ssoProfile required' };

    db.prepare('DELETE FROM aws_credentials WHERE user_id = ?').run(userId);
    db.prepare(`
      INSERT INTO aws_credentials (id, user_id, use_sso, sso_profile, aws_region)
      VALUES (?, ?, 1, ?, ?)
    `).run(randomUUID(), userId, ssoProfile, region || 'us-east-1');
    return { success: true };
  });

  ipcMain.handle('ipc:aws:get', (_event, { userId }) => {
    if (!userId) return { error: 'userId required' };
    const row = db.prepare(`
      SELECT sso_profile, aws_region, created_at
      FROM aws_credentials WHERE user_id = ?
    `).get(userId);
    return {
      hasCredentials: !!row,
      ssoProfile: row?.sso_profile,
      region: row?.aws_region,
    };
  });

  ipcMain.handle('ipc:aws:listProfiles', () => {
    try {
      return { profiles: listSsoProfiles() };
    } catch (err) {
      return { error: err.message, profiles: [] };
    }
  });

  /**
   * Kick off `aws sso login --profile <name>`. Returns a streamId immediately;
   * stdout/stderr lines are forwarded as { line } events on that channel.
   * Final event: { done: true } on success or { error } on non-zero exit /
   * spawn failure.
   *
   * AWS CLI handles opening the browser to the SSO verification URL itself.
   * We don't try to suppress that — the user's existing `aws sso login` flow
   * works the same way; we just surface the progress in-app instead of in a
   * terminal window.
   */
  ipcMain.handle('ipc:aws:login', (event, payload) => {
    const { ssoProfile } = payload || {};
    if (!ssoProfile) return { error: 'ssoProfile required' };

    const streamId = `aws:login:${randomUUID()}`;
    const sender = event.sender;
    const send = (data) => { if (!sender.isDestroyed()) sender.send(streamId, data); };

    const child = spawn(findAwsBin(), ['sso', 'login', '--profile', ssoProfile], {
      env: process.env,
      shell: isWin, // aws is a .cmd shim on Windows
      windowsHide: true,
    });

    function pipe(stream, kind) {
      let buf = '';
      stream.on('data', (chunk) => {
        buf += chunk.toString();
        let nl;
        while ((nl = buf.indexOf('\n')) !== -1) {
          const line = buf.slice(0, nl).trimEnd();
          buf = buf.slice(nl + 1);
          if (line) send({ line, kind });
        }
      });
      stream.on('end', () => {
        if (buf.trim()) send({ line: buf.trim(), kind });
      });
    }
    pipe(child.stdout, 'stdout');
    pipe(child.stderr, 'stderr');

    child.on('error', (err) => {
      const hint = err.code === 'ENOENT'
        ? 'Could not find the "aws" command. Install the AWS CLI v2 (https://aws.amazon.com/cli/) and ensure it is on PATH, or set AWS_CLI_PATH.'
        : err.message;
      send({ error: hint });
    });

    child.on('exit', (code, signal) => {
      if (code === 0) send({ done: true });
      else send({ error: `aws sso login exited (code=${code}, signal=${signal})` });
    });

    return { streamId };
  });
}

module.exports = { register };
