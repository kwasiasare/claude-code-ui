import express from 'express';
import { body, validationResult } from 'express-validator';
import { v4 as uuidv4 } from 'uuid';
import { registerUser, loginUser, authMiddleware } from './auth.js';
import { BedrockClient } from './bedrock-client.js';
import db from './database.js';

const router = express.Router();

// Validation middleware
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

// Auth routes
router.post(
  '/auth/register',
  [
    body('username').trim().isLength({ min: 3 }).withMessage('Username must be at least 3 characters'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  validate,
  async (req, res) => {
    try {
      const { username, password } = req.body;
      const user = await registerUser(username, password);
      res.json({ success: true, user });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.post('/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const result = await loginUser(username, password);
    res.json(result);
  } catch (error) {
    res.status(401).json({ error: error.message });
  }
});

// AWS Credentials routes
router.post('/aws-credentials', authMiddleware, async (req, res) => {
  try {
    const { useSSO, ssoProfile, accessKeyId, secretAccessKey, region } = req.body;
    const id = uuidv4();

    // Delete existing credentials for this user
    await db.runAsync('DELETE FROM aws_credentials WHERE user_id = ?', [req.user.userId]);

    if (useSSO) {
      // Store SSO configuration
      await db.runAsync(
        'INSERT INTO aws_credentials (id, user_id, use_sso, sso_profile, aws_region) VALUES (?, ?, ?, ?, ?)',
        [id, req.user.userId, 1, ssoProfile || 'default', region || 'us-east-1']
      );
    } else {
      // Store manual credentials
      await db.runAsync(
        'INSERT INTO aws_credentials (id, user_id, use_sso, aws_access_key_id, aws_secret_access_key, aws_region) VALUES (?, ?, ?, ?, ?, ?)',
        [id, req.user.userId, 0, accessKeyId, secretAccessKey, region || 'us-east-1']
      );
    }

    res.json({ success: true, message: 'AWS credentials saved successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/aws-credentials', authMiddleware, async (req, res) => {
  try {
    const creds = await db.getAsync(
      'SELECT use_sso, sso_profile, aws_region, created_at FROM aws_credentials WHERE user_id = ?',
      [req.user.userId]
    );

    res.json({
      hasCredentials: !!creds,
      useSSO: creds?.use_sso === 1,
      ssoProfile: creds?.sso_profile,
      region: creds?.aws_region
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Project routes
router.post('/projects', authMiddleware, async (req, res) => {
  try {
    const { name, folderPath, description } = req.body;
    const id = uuidv4();

    await db.runAsync(
      'INSERT INTO projects (id, user_id, name, folder_path, description) VALUES (?, ?, ?, ?, ?)',
      [id, req.user.userId, name, folderPath, description || '']
    );

    const project = await db.getAsync('SELECT * FROM projects WHERE id = ?', [id]);
    res.json(project);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/projects', authMiddleware, async (req, res) => {
  try {
    const projects = await db.allAsync(
      'SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC',
      [req.user.userId]
    );
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/projects/:id', authMiddleware, async (req, res) => {
  try {
    const { name, description } = req.body;
    await db.runAsync(
      'UPDATE projects SET name = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?',
      [name, description, req.params.id, req.user.userId]
    );

    const project = await db.getAsync('SELECT * FROM projects WHERE id = ?', [req.params.id]);
    res.json(project);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/projects/:id', authMiddleware, async (req, res) => {
  try {
    await db.runAsync(
      'DELETE FROM projects WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.userId]
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Conversation routes
router.post('/conversations', authMiddleware, async (req, res) => {
  try {
    const { projectId, title } = req.body;
    const id = uuidv4();

    await db.runAsync(
      'INSERT INTO conversations (id, project_id, user_id, title) VALUES (?, ?, ?, ?)',
      [id, projectId, req.user.userId, title || 'New Conversation']
    );

    const conversation = await db.getAsync('SELECT * FROM conversations WHERE id = ?', [id]);
    res.json(conversation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/conversations/:projectId', authMiddleware, async (req, res) => {
  try {
    const conversations = await db.allAsync(
      'SELECT * FROM conversations WHERE project_id = ? AND user_id = ? ORDER BY updated_at DESC',
      [req.params.projectId, req.user.userId]
    );
    res.json(conversations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/messages/:conversationId', authMiddleware, async (req, res) => {
  try {
    const messages = await db.allAsync(
      'SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC',
      [req.params.conversationId]
    );
    res.json(messages);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Chat route with streaming
router.post('/chat', authMiddleware, async (req, res) => {
  try {
    const { conversationId, message, model } = req.body;

    // Get AWS credentials
    const creds = await db.getAsync(
      'SELECT use_sso, sso_profile, aws_access_key_id, aws_secret_access_key, aws_region FROM aws_credentials WHERE user_id = ?',
      [req.user.userId]
    );

    if (!creds) {
      return res.status(400).json({ error: 'AWS credentials not configured' });
    }

    // Get conversation history
    const messages = await db.allAsync(
      'SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY created_at ASC',
      [conversationId]
    );

    // Add user message
    const userMessageId = uuidv4();
    await db.runAsync(
      'INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, ?, ?)',
      [userMessageId, conversationId, 'user', message]
    );

    messages.push({ role: 'user', content: message });

    // Initialize Bedrock client based on credential type
    let bedrockClient;
    if (creds.use_sso === 1) {
      // Use SSO credentials
      bedrockClient = new BedrockClient(null, null, creds.aws_region, creds.sso_profile);
    } else {
      // Use manual credentials
      bedrockClient = new BedrockClient(
        creds.aws_access_key_id,
        creds.aws_secret_access_key,
        creds.aws_region
      );
    }

    // Set up SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    let assistantResponse = '';

    // Stream response
    await bedrockClient.streamClaude(
      messages,
      (chunk) => {
        assistantResponse += chunk;
        res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
      },
      { model }
    );

    // Save assistant message
    const assistantMessageId = uuidv4();
    await db.runAsync(
      'INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, ?, ?)',
      [assistantMessageId, conversationId, 'assistant', assistantResponse]
    );

    // Update conversation timestamp
    await db.runAsync(
      'UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [conversationId]
    );

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (error) {
    console.error('Chat error:', error);
    res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
    res.end();
  }
});

export default router;
