import axios from 'axios';

// In dev (Vite-served), use the relative '/api' so Vite's proxy handles forwarding to :3001.
// In packaged builds the renderer runs from file:// where '/api' would resolve to file:///api,
// so point directly at the local backend that the Electron main process spawns.
const API_BASE = window.location.protocol === 'http:' || window.location.protocol === 'https:'
  ? '/api'
  : 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE,
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth
export const register = (username, password) =>
  api.post('/auth/register', { username, password });

export const login = (username, password) =>
  api.post('/auth/login', { username, password });

// AWS Credentials
export const saveAwsCredentials = (useSSO, ssoProfile, accessKeyId, secretAccessKey, region) =>
  api.post('/aws-credentials', { useSSO, ssoProfile, accessKeyId, secretAccessKey, region });

export const getAwsCredentials = () => api.get('/aws-credentials');

// Projects
export const createProject = (name, folderPath, description) =>
  api.post('/projects', { name, folderPath, description });

export const getProjects = () => api.get('/projects');

export const updateProject = (id, name, description) =>
  api.put(`/projects/${id}`, { name, description });

export const deleteProject = (id) => api.delete(`/projects/${id}`);

// Conversations
export const createConversation = (projectId, title) =>
  api.post('/conversations', { projectId, title });

export const getConversations = (projectId) =>
  api.get(`/conversations/${projectId}`);

export const getMessages = (conversationId) =>
  api.get(`/messages/${conversationId}`);

// Chat with streaming
export const streamChat = async (conversationId, message, model, onChunk, onDone, onError) => {
  try {
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_BASE}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ conversationId, message, model }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = JSON.parse(line.substring(6));

          if (data.error) {
            onError(data.error);
            return;
          } else if (data.done) {
            onDone();
            return;
          } else if (data.chunk) {
            onChunk(data.chunk);
          }
        }
      }
    }
  } catch (error) {
    onError(error.message);
  }
};

export default api;
