/**
 * Chat IPC handler — ports the streaming /chat route from backend/routes.js.
 *
 * Streaming pattern: invoke returns immediately with a streamId. Main pushes
 * { chunk } events on that channel; renderer subscribes via window.api.on(streamId, ...).
 * Final event is { done: true } on success or { error } on failure.
 */
const { randomUUID: uuidv4 } = require('crypto');
const { ipcMain } = require('electron');
const {
  BedrockRuntimeClient,
  InvokeModelWithResponseStreamCommand,
} = require('@aws-sdk/client-bedrock-runtime');
const { fromSSO } = require('@aws-sdk/credential-providers');

function buildBedrockClient(creds) {
  const config = { region: creds.aws_region || 'us-east-1' };
  if (creds.use_sso === 1) {
    config.credentials = fromSSO({ profile: creds.sso_profile || 'default' });
  } else if (creds.aws_access_key_id && creds.aws_secret_access_key) {
    config.credentials = {
      accessKeyId: creds.aws_access_key_id,
      secretAccessKey: creds.aws_secret_access_key,
    };
  }
  // else: default credential provider chain (env vars, instance profile, etc.)
  return new BedrockRuntimeClient(config);
}

async function streamClaude({ client, model, messages, onChunk }) {
  const payload = {
    anthropic_version: 'bedrock-2023-05-31',
    max_tokens: 4096,
    temperature: 1.0,
    messages,
  };
  const command = new InvokeModelWithResponseStreamCommand({
    modelId: model || 'us.anthropic.claude-sonnet-4-5-20250929-v1:0',
    contentType: 'application/json',
    accept: 'application/json',
    body: JSON.stringify(payload),
  });
  const response = await client.send(command);
  let full = '';
  for await (const event of response.body) {
    if (!event.chunk) continue;
    const decoded = JSON.parse(new TextDecoder().decode(event.chunk.bytes));
    if (decoded.type === 'content_block_delta' && decoded.delta?.text) {
      const text = decoded.delta.text;
      full += text;
      onChunk(text);
    } else if (decoded.type === 'message_stop') {
      break;
    } else if (decoded.type === 'error') {
      throw new Error(`Bedrock error: ${decoded.error?.message || 'Unknown error'}`);
    }
  }
  return full;
}

function register(db) {
  ipcMain.handle('ipc:chat:send', (event, payload) => {
    const { userId, conversationId, message, model } = payload;
    if (!userId) return { error: 'userId required' };

    const creds = db.prepare(`
      SELECT use_sso, sso_profile, aws_access_key_id, aws_secret_access_key, aws_region
      FROM aws_credentials WHERE user_id = ?
    `).get(userId);
    if (!creds) return { error: 'AWS credentials not configured' };

    const history = db.prepare(`
      SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY created_at ASC
    `).all(conversationId);

    // Persist the user turn before kicking off the stream.
    const userMessageId = uuidv4();
    db.prepare(`
      INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, ?, 'user')
    `).run(userMessageId, conversationId, message);
    history.push({ role: 'user', content: message });

    const streamId = `chat:stream:${uuidv4()}`;
    const sender = event.sender;

    // Fire-and-forget the streaming work; the response of this handler is just the streamId.
    (async () => {
      try {
        const client = buildBedrockClient(creds);
        let assistantResponse = '';
        await streamClaude({
          client,
          model,
          messages: history,
          onChunk: (text) => {
            assistantResponse += text;
            if (!sender.isDestroyed()) sender.send(streamId, { chunk: text });
          },
        });
        const assistantMessageId = uuidv4();
        db.prepare(`
          INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, 'assistant', ?)
        `).run(assistantMessageId, conversationId, assistantResponse);
        db.prepare('UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?')
          .run(conversationId);
        if (!sender.isDestroyed()) sender.send(streamId, { done: true });
      } catch (err) {
        console.error('[chat] stream error:', err);
        if (!sender.isDestroyed()) sender.send(streamId, { error: err.message });
      }
    })();

    return { streamId };
  });
}

module.exports = { register };
