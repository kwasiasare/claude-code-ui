/**
 * Chat IPC handler — wraps the Claude Code CLI.
 *
 * Spawns `claude --output-format stream-json -p "<message>" --resume <sessionId>?` in
 * the project's folder, with CLAUDE_CODE_USE_BEDROCK=1 + AWS_PROFILE so Claude Code
 * uses the user's already-cached AWS SSO tokens. Parses the line-delimited JSON
 * events on stdout and pushes them to the renderer through a per-call streamId.
 *
 * Renderer protocol kept compatible with the prior Bedrock-direct implementation:
 *   { chunk: <text> }   — incremental assistant text (concatenate in renderer)
 *   { done: true }      — stream complete
 *   { error: <message> } — fatal failure
 *
 * For visibility into Claude Code's tool usage we also emit { event: <raw> } so a
 * future renderer pass can render tool_use / tool_result blocks distinctly without
 * a protocol change. Existing renderer ignores unknown keys.
 */
const { spawn } = require('child_process');
const { randomUUID } = require('crypto');
const { ipcMain } = require('electron');

const isWin = process.platform === 'win32';

function findClaudeBin() {
  // Honour an explicit override (useful for users whose PATH doesn't include claude
  // in the GUI process — Electron on macOS in particular doesn't inherit shell PATH).
  if (process.env.CLAUDE_CLI_PATH) return process.env.CLAUDE_CLI_PATH;
  return 'claude';
}

function buildEnv(creds) {
  const env = {
    ...process.env,
    CLAUDE_CODE_USE_BEDROCK: '1',
  };
  if (creds.aws_region)  env.AWS_REGION = creds.aws_region;
  if (creds.sso_profile) env.AWS_PROFILE = creds.sso_profile;
  return env;
}

function register(db) {
  ipcMain.handle('ipc:chat:send', (event, payload) => {
    const { userId, conversationId, message, model } = payload;
    if (!userId)         return { error: 'userId required' };
    if (!conversationId) return { error: 'conversationId required' };
    if (!message)        return { error: 'message required' };

    const conv = db.prepare(
      'SELECT id, project_id, claude_session_id FROM conversations WHERE id = ? AND user_id = ?'
    ).get(conversationId, userId);
    if (!conv) return { error: 'Conversation not found' };

    const project = db.prepare(
      'SELECT folder_path FROM projects WHERE id = ? AND user_id = ?'
    ).get(conv.project_id, userId);
    if (!project) return { error: 'Project not found' };
    if (!project.folder_path) return { error: 'Project has no folder_path set' };

    const creds = db.prepare(`
      SELECT use_sso, sso_profile, aws_region
      FROM aws_credentials WHERE user_id = ?
    `).get(userId);
    if (!creds) return { error: 'AWS not configured. Click Connect AWS first.' };

    // Persist the user's turn before kicking off claude — if the spawn fails we still
    // want the user's message in history.
    db.prepare(
      `INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, 'user', ?)`
    ).run(randomUUID(), conversationId, message);

    const args = ['--output-format', 'stream-json', '--verbose', '-p', message];
    if (conv.claude_session_id) args.push('--resume', conv.claude_session_id);
    if (model)                  args.push('--model', model);

    const streamId = `chat:stream:${randomUUID()}`;
    const sender   = event.sender;
    const send     = (data) => { if (!sender.isDestroyed()) sender.send(streamId, data); };

    let claudeBin;
    try {
      claudeBin = findClaudeBin();
    } catch (err) {
      return { error: err.message };
    }

    const child = spawn(claudeBin, args, {
      cwd: project.folder_path,
      env: buildEnv(creds),
      // On Windows, `claude` is a .cmd shim; spawning .cmd files requires a shell.
      shell: isWin,
      windowsHide: true,
    });

    let assistantText = '';
    let claudeSessionId = null;
    let stdoutBuf = '';
    let stderrBuf = '';

    child.stdout.on('data', (chunk) => {
      stdoutBuf += chunk.toString();
      let nl;
      while ((nl = stdoutBuf.indexOf('\n')) !== -1) {
        const line = stdoutBuf.slice(0, nl).trim();
        stdoutBuf = stdoutBuf.slice(nl + 1);
        if (!line) continue;

        let evt;
        try { evt = JSON.parse(line); }
        catch { console.warn('[chat] non-JSON stdout line:', line); continue; }

        // Forward raw event for richer rendering later.
        send({ event: evt });

        // Capture session id from the first system/init event so we can --resume next turn.
        if (evt.type === 'system' && evt.subtype === 'init' && evt.session_id && !claudeSessionId) {
          claudeSessionId = evt.session_id;
        }

        // Extract assistant text + tool-use markers and emit as chunks for the existing UI.
        if (evt.type === 'assistant' && evt.message && Array.isArray(evt.message.content)) {
          for (const block of evt.message.content) {
            if (block.type === 'text' && block.text) {
              assistantText += block.text;
              send({ chunk: block.text });
            } else if (block.type === 'tool_use' && block.name) {
              const marker = `\n\n*[${block.name}]*\n\n`;
              assistantText += marker;
              send({ chunk: marker });
            }
          }
        }
      }
    });

    child.stderr.on('data', (chunk) => {
      const text = chunk.toString();
      stderrBuf += text;
      // Don't surface every stderr write to the renderer — claude prints a lot of
      // diagnostics. We surface stderr only on non-zero exit (below).
      console.warn('[chat] claude stderr:', text.trimEnd());
    });

    child.on('error', (err) => {
      console.error('[chat] spawn error:', err);
      const hint = err.code === 'ENOENT'
        ? `Couldn't find the "claude" command on PATH. Install Claude Code (https://docs.anthropic.com/claude/claude-code) and ensure it's on PATH, or set CLAUDE_CLI_PATH.`
        : err.message;
      send({ error: hint });
    });

    child.on('exit', (code, signal) => {
      if (code !== 0) {
        const detail = stderrBuf.trim() || `claude exited (code=${code}, signal=${signal})`;
        send({ error: detail });
        return;
      }

      try {
        if (assistantText) {
          db.prepare(
            `INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, 'assistant', ?)`
          ).run(randomUUID(), conversationId, assistantText);
        }
        if (claudeSessionId && !conv.claude_session_id) {
          db.prepare(`
            UPDATE conversations
            SET claude_session_id = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).run(claudeSessionId, conversationId);
        } else {
          db.prepare(
            'UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?'
          ).run(conversationId);
        }
      } catch (dbErr) {
        console.error('[chat] failed to persist assistant turn:', dbErr);
        send({ error: `Persistence error: ${dbErr.message}` });
        return;
      }

      send({ done: true });
    });

    return { streamId };
  });
}

module.exports = { register };
