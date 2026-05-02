/**
 * Renderer-side API surface.
 *
 * The renderer now talks to the Electron main process over IPC (window.api.invoke)
 * instead of HTTP. Export names are kept identical to the previous axios-based version
 * so components don't change.
 *
 * If window.api isn't present (e.g. running in a plain browser without preload),
 * every call rejects with a clear error rather than silently failing.
 */
import { useStore } from '../store/useStore';

function ipc() {
  if (typeof window !== 'undefined' && window.api) return window.api;
  throw new Error('window.api is not available — open the app through Electron, not a plain browser.');
}

function currentUserId() {
  // Pulled fresh on every call so we always pick up post-login state.
  return useStore.getState().userId;
}

function unwrap(result) {
  if (result && typeof result === 'object' && result.error) {
    throw new Error(result.error);
  }
  return result;
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
export const register = async (username, password) => {
  const result = unwrap(await ipc().invoke('ipc:auth:register', { username, password }));
  // Match the prior axios shape so existing components see { data: { success, user } }.
  return { data: result };
};

export const login = async (username, password) => {
  const result = unwrap(await ipc().invoke('ipc:auth:login', { username, password }));
  return { data: result };
};

// ---------------------------------------------------------------------------
// AWS Credentials — SSO-only. Claude Code via Bedrock uses the AWS CLI's
// cached SSO tokens (~/.aws/sso/cache); we just record the profile name.
// ---------------------------------------------------------------------------
export const saveAwsCredentials = async (_useSSO, ssoProfile, _accessKeyId, _secretAccessKey, region) => {
  const result = unwrap(await ipc().invoke('ipc:aws:save', {
    userId: currentUserId(), ssoProfile, region,
  }));
  return { data: result };
};

export const getAwsCredentials = async () => {
  const result = unwrap(await ipc().invoke('ipc:aws:get', { userId: currentUserId() }));
  return { data: result };
};

// ---------------------------------------------------------------------------
// Native dialogs
// ---------------------------------------------------------------------------

/** Opens a folder-picker dialog. Returns the chosen absolute path or null if cancelled. */
export const pickFolder = async (options = {}) => {
  const result = unwrap(await ipc().invoke('ipc:dialog:pickFolder', options));
  return result.cancelled ? null : result.path;
};

export const listAwsProfiles = async () => {
  const result = unwrap(await ipc().invoke('ipc:aws:listProfiles'));
  return result.profiles || [];
};

/** Drives `aws sso login`. onLine(text, kind) called for each stdout/stderr line. */
export const startAwsSsoLogin = async (ssoProfile, onLine, onDone, onError) => {
  try {
    const result = unwrap(await ipc().invoke('ipc:aws:login', { ssoProfile }));
    const { streamId } = result;
    const off = ipc().on(streamId, (data) => {
      if (data.error)     { off(); onError(data.error); }
      else if (data.done) { off(); onDone(); }
      else if (data.line) onLine(data.line, data.kind || 'stdout');
    });
  } catch (err) {
    onError(err.message);
  }
};

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------
export const createProject = async (name, folderPath, description) => {
  const result = unwrap(await ipc().invoke('ipc:projects:create', {
    userId: currentUserId(), name, folderPath, description,
  }));
  return { data: result };
};

export const getProjects = async () => {
  const result = unwrap(await ipc().invoke('ipc:projects:list', { userId: currentUserId() }));
  return { data: result };
};

export const updateProject = async (id, name, description) => {
  const result = unwrap(await ipc().invoke('ipc:projects:update', {
    userId: currentUserId(), id, name, description,
  }));
  return { data: result };
};

export const deleteProject = async (id) => {
  const result = unwrap(await ipc().invoke('ipc:projects:delete', {
    userId: currentUserId(), id,
  }));
  return { data: result };
};

// ---------------------------------------------------------------------------
// Conversations + Messages
// ---------------------------------------------------------------------------
export const createConversation = async (projectId, title) => {
  const result = unwrap(await ipc().invoke('ipc:conversations:create', {
    userId: currentUserId(), projectId, title,
  }));
  return { data: result };
};

export const getConversations = async (projectId) => {
  const result = unwrap(await ipc().invoke('ipc:conversations:list', {
    userId: currentUserId(), projectId,
  }));
  return { data: result };
};

export const getMessages = async (conversationId) => {
  const result = unwrap(await ipc().invoke('ipc:messages:list', { conversationId }));
  return { data: result };
};

// ---------------------------------------------------------------------------
// Chat — IPC streaming via a per-call streamId channel
// ---------------------------------------------------------------------------
export const streamChat = async (conversationId, message, model, onChunk, onDone, onError) => {
  try {
    const result = unwrap(await ipc().invoke('ipc:chat:send', {
      userId: currentUserId(),
      conversationId, message, model,
    }));
    const { streamId } = result;
    const off = ipc().on(streamId, (data) => {
      if (data.error)      { off(); onError(data.error); }
      else if (data.done)  { off(); onDone(); }
      else if (data.chunk) onChunk(data.chunk);
    });
  } catch (err) {
    onError(err.message);
  }
};

// Legacy default export — some callers may import this. Kept as a no-op object.
export default {};
